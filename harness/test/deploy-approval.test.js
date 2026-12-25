#!/usr/bin/env node
// Spec 0043 AC-1..11: sign-deploy, verify-deploy, signed-deploy of harness/approval.js.
// Temporary repositories that hold a copy of harness/, throwaway keys, never ~/.company, harness/keys or the real approvals/.
// Terminal cases drive a pseudo-terminal with inline python3; a missing python3 is a failure, not a skip.
"use strict";
const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");
const { spawnSync } = require("child_process");

const SRC = path.resolve(__dirname, "..");
const TMP = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "deploy-approval-")));
process.on("exit", () => { try { spawnSync("chflags", ["-R", "nouchg", TMP]); fs.chmodSync(TMP, 0o700); fs.rmSync(TMP, { recursive: true, force: true }); } catch {} });

let pass = 0, fail = 0, cur = "AC-?";
const perAc = {};
function ok(name, cond, detail) {
  perAc[cur] = perAc[cur] || { pass: 0, fail: 0 };
  if (cond) { pass++; perAc[cur].pass++; console.log("ok    " + cur + " " + name); }
  else { fail++; perAc[cur].fail++; console.log("FAIL  " + cur + " " + name + (detail !== undefined ? " :: " + String(detail).slice(0, 400) : "")); }
}

// ---- keys (throwaway) ----
const PASS = "throwaway-deploy-pass-1";
function genKey(pass) {
  const { publicKey, privateKey } = crypto.generateKeyPairSync("ed25519", {
    publicKeyEncoding: { type: "spki", format: "pem" },
    privateKeyEncoding: pass ? { type: "pkcs8", format: "pem", cipher: "aes-256-cbc", passphrase: pass } : { type: "pkcs8", format: "pem" },
  });
  return { pub: publicKey, priv: privateKey };
}
const DEP = genKey(PASS), CEO = genKey("ceo-pass"), OTHER = genKey("other-pass"), PLAIN = genKey(null);
const depKey = crypto.createPrivateKey({ key: DEP.priv, passphrase: PASS });
const keyDir = path.join(TMP, "keydir"); fs.mkdirSync(keyDir);
const KEY_DEP = path.join(keyDir, "deploy.key.pem"); fs.writeFileSync(KEY_DEP, DEP.priv);
const KEY_OTHER = path.join(keyDir, "other.key.pem"); fs.writeFileSync(KEY_OTHER, OTHER.priv);
const KEY_PLAIN = path.join(keyDir, "plain.key.pem"); fs.writeFileSync(KEY_PLAIN, PLAIN.priv);

// ---- helpers ----
const COMMIT = "a".repeat(40);
const sha = (b) => crypto.createHash("sha256").update(b).digest("hex");
function canon(o) {
  if (Array.isArray(o)) return "[" + o.map(canon).join(",") + "]";
  if (o !== null && typeof o === "object") return "{" + Object.keys(o).sort().map((k) => JSON.stringify(k) + ":" + canon(o[k])).join(",") + "}";
  return JSON.stringify(o);
}
const PFX = { spec: "company-approval-v1\n", event: "company-desk-event-v1\n", deploy: "company-deploy-approval-v1\n" };
let seq = 0;
function mkrepo() {
  const root = path.join(TMP, "r" + (++seq));
  fs.mkdirSync(path.join(root, "harness", "keys"), { recursive: true });
  fs.copyFileSync(path.join(SRC, "approval.js"), path.join(root, "harness", "approval.js"));
  fs.writeFileSync(path.join(root, "harness", "keys", "ceo.pub.pem"), CEO.pub);
  fs.writeFileSync(path.join(root, "harness", "keys", "deploy.pub.pem"), DEP.pub);
  fs.mkdirSync(path.join(root, "docs", "ops"), { recursive: true });
  fs.mkdirSync(path.join(root, "approvals"));
  return root;
}
const PKG = "docs/ops/deploy-1.2.3-prod.md";
const line1 = (o = {}) => `Deploy package: ${o.app || "demo"} ${o.version || "1.2.3"} | Target: ${o.target || "prod"} | Prepared by: devops-sre | Base: ${o.commit || COMMIT}`;
function pkgText(o = {}) { return line1(o) + "\nBuild checkout: " + (o.checkout || "none") + "\nSteps: 1. run it\nRollback: 1. undo\n"; }
function putPkg(root, text, rel = PKG) { const p = path.join(root, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, text); return rel; }
const script = (root) => path.join(root, "harness", "approval.js");
function run(root, args, env) {
  const r = spawnSync("node", [script(root), ...args], { cwd: root, encoding: "utf8", input: "", env: Object.assign({ PATH: process.env.PATH }, env || {}) });
  return { code: r.status, out: (r.stdout || "") + (r.stderr || ""), stdout: r.stdout || "" };
}
const recPath = (root, app = "demo", v = "1.2.3", t = "prod") => path.join(root, "approvals", `deploy__${app}__${v}__${t}.sig.json`);
const FIELDS = ["format", "app", "version", "target", "commit", "package", "packageSha256", "signedAt", "expiresAt", "nonce"];
// own record builder (not the tool's code)
function buildRec(root, pkgRel, over = {}, o = {}) {
  const buf = fs.readFileSync(path.join(root, pkgRel));
  const m = /^Deploy package: (\S+) (\S+) \| Target: (\S+) \| Prepared by: devops-sre \| Base: ([0-9a-f]{40})/.exec(buf.toString("utf8"));
  const start = o.start !== undefined ? o.start : Date.now() - 60000;
  const f = { format: 1, app: m[1], version: m[2], target: m[3], commit: m[4], package: pkgRel, packageSha256: sha(buf),
    signedAt: new Date(start).toISOString(), expiresAt: new Date(start + 24 * 3600 * 1000).toISOString(), nonce: crypto.randomBytes(16).toString("hex") };
  Object.assign(f, over);
  const body = canon(f);
  f.signature = crypto.sign(null, Buffer.from((o.prefix || PFX.deploy) + body), o.key || depKey).toString("base64");
  return f;
}
function writeRec(root, rec, name) { const p = name || recPath(root, rec.app, rec.version, rec.target); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, JSON.stringify(rec, null, 2)); return p; }
function treeHash(root) {
  const h = crypto.createHash("sha256");
  (function walk(d) { for (const n of fs.readdirSync(d).sort()) { const p = path.join(d, n); const st = fs.lstatSync(p); h.update(p + ":" + st.mode + ":"); if (st.isDirectory()) walk(p); else if (st.isSymbolicLink()) h.update(fs.readlinkSync(p)); else h.update(fs.readFileSync(p)); } })(root);
  return h.digest("hex");
}
const verify = (root, pkg = PKG) => run(root, ["verify-deploy", pkg]);
const reason = (r) => { const m = /^DEPLOY NOT APPROVED: (.*)$/m.exec(r.out); return m ? m[1] : null; };
const marks = (root) => fs.readdirSync(path.join(root, "approvals")).filter((n) => n.endsWith(".used.sig.json"));
function shq(s) { return /^[A-Za-z0-9_@%+=:,.\/-]+$/.test(s) ? s : "'" + s.replace(/'/g, "'\\''") + "'"; }

// ---- pseudo terminal (inline python3) ----
const PY = `
import sys,json,os,pty,select,subprocess,time
cfg=json.loads(sys.argv[1])
env={k:v for k,v in os.environ.items() if not k.startswith("COMPANY_")}
env.update(cfg.get("env",{}))
mode=cfg.get("mode","tty")
procs=[]
for i in range(cfg.get("copies",1)):
    m,s=pty.openpty()
    if mode=="stdout-pipe":
        p=subprocess.Popen(cfg["argv"],cwd=cfg["cwd"],env=env,stdin=s,stdout=subprocess.PIPE,stderr=subprocess.PIPE,start_new_session=True)
    else:
        p=subprocess.Popen(cfg["argv"],cwd=cfg["cwd"],env=env,stdin=s,stdout=s,stderr=s,start_new_session=True)
    os.close(s)
    procs.append((p,m))
def pump(m,buf,t):
    r,_,_=select.select([m],[],[],t)
    if r:
        try:
            d=os.read(m,4096)
            if not d: return buf,True
            return buf+d,False
        except OSError: return buf,True
    return buf,False
res=[]
for p,m in procs:
    buf=b""
    if mode=="stdout-pipe":
        o,e=p.communicate(timeout=30)
        res.append({"code":p.returncode,"out":(o+e).decode("utf-8","replace")}); continue
    for st in cfg.get("steps",[]):
        end=time.time()+20
        while st["wait"].encode() not in buf and time.time()<end:
            buf,eof=pump(m,buf,0.1)
            if eof: break
        if "write" in st:
            open(st["write"][0],"w").write(st["write"][1])
        os.write(m,st["send"].encode())
    end=time.time()+30
    while time.time()<end:
        buf,eof=pump(m,buf,0.1)
        if eof or p.poll() is not None:
            if p.poll() is not None:
                while True:
                    buf,e2=pump(m,buf,0.05)
                    if e2: break
                    r,_,_=select.select([m],[],[],0.05)
                    if not r: break
            break
    try: p.wait(timeout=10)
    except Exception: p.kill()
    res.append({"code":p.returncode,"out":buf.decode("utf-8","replace")})
print(json.dumps(res))
`;
let pyOk = null;
function tty(root, args, o = {}) {
  const cfg = { cwd: root, argv: ["node", script(root), ...args], env: o.env || {}, steps: o.steps || [], copies: o.copies || 1, mode: o.mode || "tty" };
  const r = spawnSync("python3", ["-I", "-c", PY, JSON.stringify(cfg)], { encoding: "utf8" });
  if (r.error || r.status !== 0) { if (pyOk === null) { pyOk = false; ok("python3 pseudo-terminal driver works", false, (r.error && r.error.message) || r.stderr); } return (o.copies || 1) > 1 ? [{ code: -1, out: "" }, { code: -1, out: "" }] : { code: -1, out: "" }; }
  const list = JSON.parse(r.stdout);
  return (o.copies || 1) > 1 ? list : list[0];
}
const VP = "Type the version to confirm: ", PP = "Passphrase: ";
const steps = (ver, pw) => [{ wait: VP, send: ver + "\r" }, { wait: PP, send: pw + "\r" }];
function signCli(root, pkg = PKG, o = {}) {
  const buf = fs.readFileSync(path.join(root, pkg));
  return tty(root, ["sign-deploy", pkg, o.key || KEY_DEP, "--expect", o.expect || sha(buf)], { steps: o.steps || steps("1.2.3", PASS), env: o.env });
}
const signedArgs = (pkg = PKG, v = "1.2.3", c = COMMIT, t = "prod") => ["signed-deploy", pkg, "--version", v, "--commit", c, "--target", t];

// ================= AC-1 =================
cur = "AC-1";
{
  const root = mkrepo(); putPkg(root, pkgText());
  const rec = buildRec(root, PKG); writeRec(root, rec);
  const r = verify(root);
  ok("verify-deploy prints DEPLOY APPROVED, exit 0", r.code === 0 && r.out.startsWith(`DEPLOY APPROVED demo 1.2.3 prod ${COMMIT} until ${rec.expiresAt}\n`), r.out);
  const cmd = `node ${shq(script(root))} signed-deploy ${PKG} --version 1.2.3 --commit ${COMMIT} --target prod`;
  ok("signed-deploy command with Build checkout: none", r.out.split("\n")[1] === cmd, r.out);
  const root2 = mkrepo(); putPkg(root2, pkgText({ checkout: "build/co" })); writeRec(root2, buildRec(root2, PKG));
  const r2 = verify(root2);
  ok("signed-deploy command with a checkout path uses git rev-parse", r2.code === 0 && r2.out.split("\n")[1] === `node ${shq(script(root2))} signed-deploy ${PKG} --version 1.2.3 --commit "$(git -C build/co rev-parse HEAD)" --target prod`, r2.out);
  ok("verify-deploy ignores COMPANY_* variables (REQ-7)", run(root, ["verify-deploy", PKG], { COMPANY_PUBKEY: path.join(root, "nope"), COMPANY_TEST_MODE: "1" }).code === 0);
}

// ================= AC-2 =================
cur = "AC-2";
{
  const base = () => { const root = mkrepo(); putPkg(root, pkgText()); return root; };
  let root = base(); writeRec(root, buildRec(root, PKG));
  fs.rmSync(path.join(root, "harness", "keys", "deploy.pub.pem"));
  let r = verify(root); ok("no deploy key (missing)", r.code === 1 && reason(r) === "no deploy key", r.out);
  fs.writeFileSync(path.join(root, "harness", "keys", "deploy.pub.pem"), CEO.pub.replace(/\n/g, "\r\n") + "\n");
  r = verify(root); ok("no deploy key (same key as ceo.pub.pem, other bytes)", r.code === 1 && reason(r) === "no deploy key", r.out);
  root = base(); r = verify(root); ok("no approval record", r.code === 1 && reason(r) === "no approval record", r.out);
  ok("not-approved output: fields, 64-hex hash, sign command", /sha256: [0-9a-f]{64}/.test(r.out) && /read the package, then sign:/.test(r.out) && r.out.includes(`sign-deploy ${PKG} "$HOME/.company/deploy-keys/ceo.key.pem" --expect ${sha(Buffer.from(pkgText()))}`) && r.out.includes("demo") && r.out.includes("prod"), r.out);
  const good = buildRec(root, PKG);
  const mut = { format: 2, app: "other", version: "9.9.9", target: "stage", commit: "b".repeat(40), package: "docs/x.md", packageSha256: "c".repeat(64), signedAt: new Date(Date.now() - 1000).toISOString(), expiresAt: new Date(Date.now() + 99).toISOString(), nonce: "d".repeat(32) };
  for (const f of FIELDS) {
    writeRec(root, Object.assign({}, good, { [f]: mut[f] }), recPath(root));
    r = verify(root); const why = reason(r);
    ok(`changed ${f}: not approved with signature invalid or record malformed`, r.code === 1 && (why === "signature invalid" || why === "record malformed") && (f !== "nonce" || why === "signature invalid"), r.out);
  }
  writeRec(root, buildRec(root, PKG, { package: "docs/ops/other.md" }), recPath(root));
  r = verify(root); ok("validly signed record for another path", r.code === 1 && reason(r) === "approval is for another path", r.out);
  writeRec(root, good, recPath(root));
  fs.appendFileSync(path.join(root, PKG), "x");
  r = verify(root); ok("one changed package byte", r.code === 1 && reason(r) === "package changed", r.out);
  const now = Date.now(), H = 3600 * 1000;
  const win = (over) => { const rt = base(); writeRec(rt, buildRec(rt, PKG, over), recPath(rt)); return verify(rt); };
  r = win({ signedAt: new Date(now - 60000).toISOString(), expiresAt: new Date(now - 60000 + 25 * H).toISOString() });
  ok("window of 25 hours", r.code === 1 && reason(r) === "window is not 24 hours", r.out);
  r = win({ signedAt: new Date(now + H).toISOString(), expiresAt: new Date(now + 25 * H).toISOString() });
  ok("future start", r.code === 1 && reason(r) === "not yet valid", r.out);
  r = win({ signedAt: new Date(now - 48 * H).toISOString(), expiresAt: new Date(now - 24 * H).toISOString() });
  ok("past end", r.code === 1 && reason(r) === "expired", r.out);
  const rt = base(); writeRec(rt, buildRec(rt, PKG, { signedAt: new Date(now - 48 * H).toISOString(), expiresAt: new Date(now - 24 * H).toISOString() }), recPath(rt));
  fs.appendFileSync(path.join(rt, PKG), "x");
  r = verify(rt); ok("two faults: the first in order is printed", r.code === 1 && reason(r) === "package changed", r.out);
}

// ================= AC-3 =================
cur = "AC-3";
{
  const root = mkrepo(); putPkg(root, pkgText());
  const good = buildRec(root, PKG);
  const t3 = (name, rec) => { writeRec(root, rec, recPath(root)); const r = verify(root); ok(name, r.code === 1 && reason(r) === "record malformed", r.out); };
  t3("unknown field", Object.assign({}, good, { extra: 1 }));
  const miss = Object.assign({}, good); delete miss.nonce; t3("missing field", miss);
  t3("wrongly typed format", Object.assign({}, good, { format: "1" }));
  t3("wrongly typed app", Object.assign({}, good, { app: 5 }));
  t3("format 2", Object.assign({}, good, { format: 2 }));
  t3("nonce uppercase", Object.assign({}, good, { nonce: good.nonce.toUpperCase().replace(/[0-9]/g, "A") }));
  t3("nonce too short", Object.assign({}, good, { nonce: "ab" }));
  t3("signature without padding", Object.assign({}, good, { signature: good.signature.replace(/=+$/, "") }));
  t3("signature with trailing space", Object.assign({}, good, { signature: good.signature + " " }));
  const AB = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  const s = good.signature, li = s.indexOf("=") - 1; const flipped = s.slice(0, li) + AB[AB.indexOf(s[li]) ^ 1] + s.slice(li + 1);
  ok("spare-bit re-encoding decodes to the same bytes (test premise)", Buffer.from(flipped, "base64").equals(Buffer.from(s, "base64")));
  t3("signature with changed spare bits", Object.assign({}, good, { signature: flipped }));
  fs.writeFileSync(recPath(root), "not json"); let r = verify(root); ok("not JSON", r.code === 1 && reason(r) === "record malformed", r.out);
  fs.writeFileSync(recPath(root), "[1]"); r = verify(root); ok("JSON array", r.code === 1 && reason(r) === "record malformed", r.out);
}

// ================= AC-4 =================
cur = "AC-4";
{
  const root = mkrepo(); putPkg(root, pkgText());
  const good = buildRec(root, PKG);
  const cases = [() => {}, () => writeRec(root, good, recPath(root)), () => fs.appendFileSync(path.join(root, PKG), "x"), () => writeRec(root, Object.assign({}, good, { format: 2 }), recPath(root)),
    () => { fs.rmSync(path.join(root, "harness", "keys", "deploy.pub.pem")); }];
  let same = true, detail = "";
  for (const c of cases) { c(); const a = treeHash(root); verify(root); verify(root, "docs/ops/missing.md"); if (a !== treeHash(root)) { same = false; detail = "differs"; } }
  ok("tree hash equal before and after every verify-deploy case", same, detail);
}

// ================= AC-5 =================
cur = "AC-5";
{
  const root = mkrepo(); putPkg(root, pkgText());
  const rec = buildRec(root, PKG); const rp = writeRec(root, rec); const saved = fs.readFileSync(rp, "utf8");
  const mk = path.join(root, "approvals", `demo__${rec.nonce}.used.sig.json`);
  let r = tty(root, signedArgs());
  ok("signed-deploy passes once", r.code === 0 && r.out.includes(`DEPLOY APPROVED demo 1.2.3 prod ${COMMIT}`), r.out + r.code);
  ok("mark left, record gone", fs.existsSync(mk) && !fs.existsSync(rp));
  ok("mark holds the record", fs.existsSync(mk) && JSON.parse(fs.readFileSync(mk, "utf8")).nonce === rec.nonce);
  r = tty(root, signedArgs()); ok("second call not approved", r.code === 1 && /DEPLOY NOT APPROVED/.test(r.out), r.out);
  let v = verify(root); ok("verify-deploy then says already used, no sign command", v.code === 1 && reason(v) === "already used" && !/sign-deploy/.test(v.out) && v.out.includes("deployed or failed; a repeat needs a new signature"), v.out);
  fs.writeFileSync(rp, saved); r = tty(root, signedArgs()); ok("old record put back is not approved", r.code === 1 && /DEPLOY NOT APPROVED: already used/.test(r.out), r.out);
  v = verify(root); ok("verify-deploy: put-back record says already used", v.code === 1 && reason(v) === "already used", v.out);
  const re = JSON.parse(saved); re.signature = re.signature.replace(/=+$/, ""); fs.writeFileSync(rp, JSON.stringify(re));
  r = tty(root, signedArgs()); ok("old record with re-encoded signature is not approved", r.code === 1 && /DEPLOY NOT APPROVED/.test(r.out), r.out);
  // new signature works again
  const rec2 = buildRec(root, PKG); writeRec(root, rec2);
  v = verify(root); ok("a new signature works again (verify)", v.code === 0, v.out);
  r = tty(root, signedArgs()); ok("a new signature works again (use)", r.code === 0, r.out);
  // concurrency
  const rec3 = buildRec(root, PKG); writeRec(root, rec3);
  const two = tty(root, signedArgs(), { copies: 2 });
  ok("of two calls started together exactly one passes", two.filter((x) => x.code === 0).length === 1 && two.filter((x) => x.code === 1).length === 1, JSON.stringify(two));
  // mark cannot be written
  const rec4 = buildRec(root, PKG); const p4 = writeRec(root, rec4);
  fs.chmodSync(path.join(root, "approvals"), 0o500);
  r = tty(root, signedArgs()); fs.chmodSync(path.join(root, "approvals"), 0o700);
  ok("mark that cannot be written: not approved, record stays", r.code === 1 && !/^DEPLOY APPROVED/m.test(r.out) && fs.existsSync(p4), r.out);
  // record cannot be removed (macOS immutable flag)
  if (process.platform === "darwin") {
    spawnSync("chflags", ["uchg", p4]);
    r = tty(root, signedArgs()); spawnSync("chflags", ["nouchg", p4]);
    ok("record that cannot be removed: not approved", r.code === 1 && !/^DEPLOY APPROVED/m.test(r.out), r.out);
  } else console.log("note  AC-5 record-removal case needs chflags (macOS); not run here");
}

// ================= AC-6 =================
cur = "AC-6";
{
  const root = mkrepo(); putPkg(root, pkgText()); writeRec(root, buildRec(root, PKG));
  const cases = [["version differs", signedArgs(PKG, "1.2.4")], ["commit differs", signedArgs(PKG, "1.2.3", "b".repeat(40))], ["target differs", signedArgs(PKG, "1.2.3", COMMIT, "stage")]];
  for (const [why, a] of cases) { const r = tty(root, a); ok(why, r.code === 1 && r.out.includes("DEPLOY NOT APPROVED: " + why), r.out); }
  ok("no mark after the differs cases", marks(root).length === 0);
  ok("record still there", fs.existsSync(recPath(root)));
}

// ================= AC-7 =================
cur = "AC-7";
{
  const root = mkrepo(); putPkg(root, pkgText());
  const A = require(path.join(root, "harness", "approval.js"));
  const kinds = ["spec", "event", "deploy"];
  const depPub = path.join(root, "harness", "keys", "deploy.pub.pem");
  const specRel = "specs/active/0001.md", specBuf = Buffer.from("# spec\n");
  const evBody = { id: 1, kind: "x" };
  const target = {
    spec: (sigb64) => { const d = path.join(TMP, "sp" + (++seq)); fs.mkdirSync(d); fs.writeFileSync(path.join(d, specRel.replace(/\//g, "__") + ".sig.json"), JSON.stringify({ version: 1, spec: specRel, sha256: sha(specBuf), signature: sigb64 })); const r = A.verifyBuffer(specRel, specBuf, d, depPub); return r[0]; },
    event: (sigb64) => A.verifyEvent(Object.assign({}, evBody, { sig: sigb64 }), depPub),
    deploy: (sigb64) => { const rt = mkrepo(); putPkg(rt, pkgText()); const g = buildRec(rt, PKG); const body = Object.assign({}, g); delete body.signature; const rec = Object.assign(body, { signature: sigb64 }); writeRec(rt, rec); return verify(rt).code === 0; },
  };
  const g = buildRec(root, PKG); const gb = Object.assign({}, g); delete gb.signature;
  // payload each target would sign, so a signature of kind X over Y's payload must fail as Y
  const payload = { spec: `${specRel}\n${sha(specBuf)}\n`, event: canon(evBody), deploy: canon(gb) };
  // deploy target needs the record's own fields to match the signature body: rebuild per call
  target.deploy = (kind) => { const rt = mkrepo(); putPkg(rt, pkgText()); const f = buildRec(rt, PKG); const b = Object.assign({}, f); delete b.signature; const sig = crypto.sign(null, Buffer.from(PFX[kind] + canon(b)), depKey).toString("base64"); writeRec(rt, Object.assign(b, { signature: sig })); return verify(rt).code === 0; };
  const sign = (kind, body) => crypto.sign(null, Buffer.from(PFX[kind] + body), depKey).toString("base64");
  ok("control: own kind verifies (spec)", target.spec(sign("spec", payload.spec)));
  ok("control: own kind verifies (event)", target.event(sign("event", payload.event)));
  ok("control: own kind verifies (deploy)", target.deploy("deploy"));
  for (const x of kinds) for (const y of kinds) if (x !== y) {
    const accepted = y === "deploy" ? target.deploy(x) : target[y](sign(x, payload[y]));
    ok(`${x} signature fails as ${y}`, accepted === false);
  }
}

// ================= AC-8 =================
cur = "AC-8";
{
  const root = mkrepo(); putPkg(root, pkgText()); const rec = buildRec(root, PKG); writeRec(root, rec);
  const env = { COMPANY_TEST_MODE: "1", COMPANY_TEST_PASSPHRASE: PASS, COMPANY_PUBKEY: path.join(root, "harness", "keys", "ceo.pub.pem") };
  const h0 = treeHash(root), hash = sha(fs.readFileSync(path.join(root, PKG)));
  let r = run(root, ["sign-deploy", PKG, KEY_DEP, "--expect", hash], env); ok("sign-deploy, no terminal: exit 3", r.code === 3, r.out);
  r = run(root, signedArgs(), env); ok("signed-deploy, no terminal: exit 3", r.code === 3, r.out);
  r = tty(root, ["sign-deploy", PKG, KEY_DEP, "--expect", hash], { mode: "stdout-pipe", env }); ok("sign-deploy, stdout not a terminal: exit 3", r.code === 3, r.out);
  r = tty(root, signedArgs(), { mode: "stdout-pipe", env }); ok("signed-deploy, stdout not a terminal: exit 3", r.code === 3, r.out);
  ok("no file changed", treeHash(root) === h0);
  r = tty(root, ["sign-deploy", PKG, KEY_DEP, "--expect", hash], { steps: [{ wait: VP, send: "1.2.3\r" }, { wait: PP, send: "\r" }], env });
  ok("in a terminal COMPANY_TEST_PASSPHRASE changes nothing (empty typed passphrase: exit 7)", r.code === 7, r.out);
  ok("in a terminal COMPANY_PUBKEY changes nothing (record unchanged)", treeHash(root) === h0);
}

// ================= AC-9 =================
cur = "AC-9";
{
  const root = mkrepo(); putPkg(root, pkgText()); const before = () => fs.existsSync(recPath(root));
  let r = signCli(root, PKG, { key: KEY_PLAIN, steps: [] }); ok("unencrypted key: exit 7", r.code === 7 && !before(), r.out);
  r = signCli(root, PKG, { steps: steps("1.2.3", "") }); ok("empty passphrase: exit 7", r.code === 7 && !before(), r.out);
  r = signCli(root, PKG, { steps: [{ wait: VP, send: "9.9.9\r" }] }); ok("wrong typed version: exit 6", r.code === 6 && !before(), r.out);
  r = signCli(root, PKG, { steps: steps("1.2.3", "wrong-pass") }); ok("wrong passphrase: exit 4", r.code === 4 && !before(), r.out);
  r = signCli(root, PKG, { key: KEY_OTHER, steps: steps("1.2.3", "other-pass") }); ok("key that does not match deploy.pub.pem: exit 4", r.code === 4 && !before(), r.out);
  r = run(root, ["sign-deploy", PKG, KEY_DEP, "--expect", "0".repeat(64)]); ok("wrong --expect: exit 5", r.code === 5 && !before(), r.out);
  // package holding an escape byte
  const esc = pkgText() + "evil \u001b[2J end\n"; putPkg(root, esc);
  r = signCli(root, PKG, { steps: [{ wait: VP, send: "9.9.9\r" }] });
  ok("package text printed with control characters escaped", r.code === 6 && r.out.includes("evil \\x1b[2J end") && !r.out.includes("evil \u001b"), r.out);
  ok("fields printed before the version prompt", r.out.indexOf("Steps: 1. run it") < r.out.indexOf(VP) && r.out.includes("sha256"), r.out);
  putPkg(root, pkgText());
  r = signCli(root); ok("right input signs: exit 0", r.code === 0 && before(), r.out);
  ok("record accepted by verify-deploy", verify(root).code === 0, verify(root).out);
  const rec = JSON.parse(fs.readFileSync(recPath(root), "utf8"));
  ok("record has exactly the spec fields, 24 hours", Object.keys(rec).sort().join() === [...FIELDS, "signature"].sort().join() && Date.parse(rec.expiresAt) - Date.parse(rec.signedAt) === 86400000 && rec.format === 1 && rec.package === PKG && /^[0-9a-f]{32}$/.test(rec.nonce));
  ok("no passphrase or key in the output", !r.out.includes(PASS));
  const old = rec.nonce; const oldRaw = fs.readFileSync(recPath(root), "utf8");
  r = signCli(root); ok("a second signature replaces the older record", r.code === 0 && JSON.parse(fs.readFileSync(recPath(root), "utf8")).nonce !== old, r.out);
  // S-03: the replaced record is marked used, so putting it back does not make it usable again
  ok("S-03 replaced record has its used mark", fs.existsSync(path.join(root, "approvals", `demo__${old}.used.sig.json`)), r.out);
  fs.writeFileSync(recPath(root), oldRaw);
  const back = verify(root); ok("S-03 put-back superseded record: not approved", back.code === 1, back.out);
  // S-05: the word ENCRYPTED in the text does not make an open key count as protected
  const KEY_FAKE = path.join(keyDir, "fake.key.pem"); fs.writeFileSync(KEY_FAKE, "# ENCRYPTED\n" + PLAIN.priv);
  const root5 = mkrepo(); putPkg(root5, pkgText());
  r = signCli(root5, PKG, { key: KEY_FAKE, steps: [] }); ok("S-05 key with the word ENCRYPTED but no passphrase: exit 7", r.code === 7 && !fs.existsSync(recPath(root5)), r.out);
  // S-07: Cf characters (U+200B, U+061C) are escaped like controls
  const root7 = mkrepo(); putPkg(root7, pkgText() + "zero\u200bwidth arabic\u061cmark\n");
  r = signCli(root7, PKG, { steps: [{ wait: VP, send: "9.9.9\r" }] });
  ok("S-07 U+200B and U+061C printed escaped", r.out.includes("zero\\u200bwidth") && r.out.includes("arabic\\u061cmark") && !r.out.includes("\u200b") && !r.out.includes("\u061c"), r.out);
}

// ================= AC-10 =================
cur = "AC-10";
{
  const root = mkrepo(); putPkg(root, pkgText());
  const r = signCli(root, PKG, { steps: [{ wait: VP, send: "1.2.3\r", write: [path.join(root, PKG), pkgText() + "Steps: replaced\n"] }, { wait: PP, send: PASS + "\r" }] });
  ok("package replaced during the prompt still signs the first bytes", r.code === 0, r.out);
  const v = verify(root); ok("verify-deploy says package changed", v.code === 1 && reason(v) === "package changed", v.out);
  // symlinks
  const mkl = () => { const rt = mkrepo(); putPkg(rt, pkgText(), "real/deploy.md"); return rt; };
  let rt = mkl(); fs.symlinkSync("real/deploy.md", path.join(rt, "docs", "ops", "link.md"));
  const lp = "docs/ops/link.md", h = sha(fs.readFileSync(path.join(rt, "real", "deploy.md")));
  ok("symlinked package: verify-deploy exit 2", run(rt, ["verify-deploy", lp]).code === 2);
  ok("symlinked package: sign-deploy exit 2", run(rt, ["sign-deploy", lp, KEY_DEP, "--expect", h]).code === 2);
  ok("symlinked package: signed-deploy exit 2", tty(rt, signedArgs(lp)).code === 2);
  rt = mkl(); fs.symlinkSync("../real", path.join(rt, "docs", "ops", "d"));
  const dp = "docs/ops/d/deploy.md";
  ok("package under a symlinked parent: verify-deploy exit 2", run(rt, ["verify-deploy", dp]).code === 2);
  ok("package under a symlinked parent: sign-deploy exit 2", run(rt, ["sign-deploy", dp, KEY_DEP, "--expect", h]).code === 2);
  ok("package under a symlinked parent: signed-deploy exit 2", tty(rt, signedArgs(dp)).code === 2);
  // approvals/ symlink
  rt = mkrepo(); putPkg(rt, pkgText()); fs.mkdirSync(path.join(rt, "elsewhere")); fs.rmdirSync(path.join(rt, "approvals")); fs.symlinkSync("elsewhere", path.join(rt, "approvals"));
  writeRec(rt, buildRec(rt, PKG), path.join(rt, "elsewhere", "deploy__demo__1.2.3__prod.sig.json"));
  const ph = sha(fs.readFileSync(path.join(rt, PKG)));
  let x = verify(rt); ok("symlinked approvals/: verify-deploy says record malformed", x.code === 1 && reason(x) === "record malformed", x.out);
  x = tty(rt, signedArgs()); ok("symlinked approvals/: signed-deploy not approved", x.code === 1 && /record malformed/.test(x.out), x.out);
  x = run(rt, ["sign-deploy", PKG, KEY_DEP, "--expect", ph]); ok("symlinked approvals/: sign-deploy exit 2", x.code === 2, x.out);
  ok("symlinked approvals/: nothing written through it", fs.readdirSync(path.join(rt, "elsewhere")).length === 1);
  // record symlink
  rt = mkrepo(); putPkg(rt, pkgText()); const rr = buildRec(rt, PKG); writeRec(rt, rr, path.join(rt, "real-rec.json")); fs.symlinkSync("../real-rec.json", recPath(rt));
  x = verify(rt); ok("symlinked record: verify-deploy says record malformed", x.code === 1 && reason(x) === "record malformed", x.out);
  x = tty(rt, signedArgs()); ok("symlinked record: signed-deploy not approved", x.code === 1 && /record malformed/.test(x.out), x.out);
  x = run(rt, ["sign-deploy", PKG, KEY_DEP, "--expect", sha(fs.readFileSync(path.join(rt, PKG)))]); ok("symlinked record: sign-deploy exit 2", x.code === 2, x.out);
  ok("symlinked record: target file untouched", JSON.parse(fs.readFileSync(path.join(rt, "real-rec.json"), "utf8")).nonce === rr.nonce);
}

// ================= AC-11 =================
cur = "AC-11";
{
  const root = mkrepo(); const H64 = "1".repeat(64);
  const bad = {
    "first line outside 7.1": "Hello\nBuild checkout: none\n",
    "second line outside 7.1": line1() + "\nSomething else\n",
    "uppercase app": pkgText({ app: "Demo" }),
    "uppercase version": pkgText({ version: "1.2.3-RC" }),
    "double underscore in target": pkgText({ target: "pr__od" }),
    "uppercase hex in Base": pkgText({ commit: "A".repeat(40) }),
    "short Base": pkgText({ commit: "a".repeat(39) }),
    "checkout with $(": pkgText({ checkout: "b/$(id)" }),
    "checkout with a space": pkgText({ checkout: "b/c d" }),
    "checkout with ..": pkgText({ checkout: "b/../c" }),
    "checkout with leading -": pkgText({ checkout: "-rf" }),
    "checkout with leading /": pkgText({ checkout: "/abs/path" }),
    "newline in line 1": "Deploy package: demo 1.2.3\n| Target: prod | Prepared by: devops-sre | Base: " + COMMIT + "\nBuild checkout: none\n",
    "empty file": "",
  };
  let i = 0;
  for (const [name, text] of Object.entries(bad)) {
    const rel = `docs/ops/bad${++i}.md`; putPkg(root, text, rel); const h0 = treeHash(root);
    const r = run(root, ["verify-deploy", rel]), r2 = run(root, ["sign-deploy", rel, KEY_DEP, "--expect", H64]);
    ok(`${name}: verify-deploy exit 2, sign-deploy exit 2, no file change`, r.code === 2 && r2.code === 2 && treeHash(root) === h0, r.out + r2.out);
    ok(`${name}: the refused text is not printed`, !/Demo|1\.2\.3-RC|pr__od|\$\(id\)|b\/c d|abs\/path|-rf/.test(r.out + r2.out), r.out + r2.out);
  }
  putPkg(root, pkgText());
  for (const p of ["/etc/passwd", "../x.md", "docs/../x.md", "-x.md", "docs/o p.md", "docs/$(id).md", "docs/x\ny.md"]) {
    const r = run(root, ["verify-deploy", p]); ok(`package path ${JSON.stringify(p)}: exit 2`, r.code === 2, r.out);
  }
  const h0 = treeHash(root);
  const optCases = {
    "sign-deploy: missing --expect": ["sign-deploy", PKG, KEY_DEP],
    "sign-deploy: --expect without value": ["sign-deploy", PKG, KEY_DEP, "--expect"],
    "sign-deploy: repeated --expect": ["sign-deploy", PKG, KEY_DEP, "--expect", H64, "--expect", H64],
    "sign-deploy: unknown option": ["sign-deploy", PKG, KEY_DEP, "--expect", H64, "--force", "1"],
    "sign-deploy: short --expect": ["sign-deploy", PKG, KEY_DEP, "--expect", "abc"],
    "sign-deploy: uppercase --expect": ["sign-deploy", PKG, KEY_DEP, "--expect", "A".repeat(64)],
    "verify-deploy: extra option": ["verify-deploy", PKG, "--x"],
    "verify-deploy: no package": ["verify-deploy"],
    "signed-deploy: missing --target": ["signed-deploy", PKG, "--version", "1.2.3", "--commit", COMMIT],
    "signed-deploy: repeated --version": ["signed-deploy", PKG, "--version", "1.2.3", "--version", "1.2.3", "--commit", COMMIT, "--target", "prod"],
    "signed-deploy: unknown option": ["signed-deploy", PKG, "--version", "1.2.3", "--commit", COMMIT, "--target", "prod", "--force", "x"],
    "signed-deploy: uppercase version": ["signed-deploy", PKG, "--version", "V1", "--commit", COMMIT, "--target", "prod"],
    "signed-deploy: short commit": ["signed-deploy", PKG, "--version", "1.2.3", "--commit", "abc", "--target", "prod"],
  };
  for (const [name, a] of Object.entries(optCases)) { const r = run(root, a); ok(`${name}: exit 2`, r.code === 2, r.out); }
  ok("no file changed by the option cases", treeHash(root) === h0);
  const big = path.join(root, "docs", "ops", "big.md"); fs.writeFileSync(big, pkgText() + "x".repeat(1024 * 1024));
  ok("package over 1 MB: exit 2", run(root, ["verify-deploy", "docs/ops/big.md"]).code === 2);
  fs.mkdirSync(path.join(root, "docs", "ops", "adir.md"));
  ok("package that is a directory: exit 2", run(root, ["verify-deploy", "docs/ops/adir.md"]).code === 2);
  ok("missing package: exit 2", run(root, ["verify-deploy", "docs/ops/none.md"]).code === 2);
}

// ================= spec 0051: used-deploy (notes 8.3) =================
const HX = "0123456789abcdef".repeat(4);
const DLINE = "Release digest: " + HX;
const NOTE = "note: the signature proves the CEO approved this package; the use is an unsigned note and does not prove a deploy";
const SEVERAL = "several Release digest: lines, compare by hand (REL-5)";
const NEEDS = 'the package needs one line "Release digest: <SHA-256 value>"';
const mkName = (rec) => `${rec.app}__${rec.nonce}.used.sig.json`;
// a repository whose package carries the given digest lines
function urepo(lines = DLINE) { const root = mkrepo(); putPkg(root, pkgText() + lines + "\n"); return root; }
function writeMark(root, rec, usedBy, name) { return writeRec(root, usedBy === undefined ? rec : Object.assign({}, rec, { usedBy }), path.join(root, "approvals", name || mkName(rec))); }
// every used-deploy run goes through here: no terminal, and the AC-11 invariants are collected
let usedRuns = 0; const usedBad = [];
function used(root, pkg = PKG) {
  const h = treeHash(root), r = run(root, ["used-deploy", pkg]); usedRuns++;
  if (treeHash(root) !== h) usedBad.push("tree changed: " + r.out);
  if (r.out.includes("DEPLOY APPROVED")) usedBad.push("DEPLOY APPROVED printed: " + r.out);
  return r;
}
const no = (r, why) => r.code === 1 && r.out.split("\n")[0] === "NO VALID USED DEPLOY RECORD: " + why;
const yes = (r) => r.code === 0 && r.out.startsWith(`USED DEPLOY RECORD VALID demo 1.2.3 prod ${COMMIT}\nrelease digest: ${HX}\n`) && r.out.endsWith(NOTE + "\n");
const recLine = (rec, state) => `record: ${mkName(rec)} | ${state === "record malformed" ? "-" : rec.signedAt} | ${state}`;
const liveRec = (root) => JSON.parse(fs.readFileSync(recPath(root), "utf8"));

// ----- AC-8: rows of notes 8.3 (a) -----
cur = "0051 AC-8";
{
  let root = urepo(); let r = signCli(root);
  const rec = liveRec(root);
  const u = tty(root, signedArgs()); r = used(root);
  ok("signed and used through the terminal: the whole output", u.code === 0 && r.code === 0 && r.out === `USED DEPLOY RECORD VALID demo 1.2.3 prod ${COMMIT}\nrelease digest: ${HX}\n${recLine(rec, "used by signed-deploy")}\n${NOTE}\n`, u.out + r.out);
  const mf = path.join(root, "approvals", mkName(rec));
  ok("signed-deploy mark: the record plus usedBy, mode 600", JSON.stringify(JSON.parse(fs.readFileSync(mf, "utf8"))) === JSON.stringify(Object.assign({}, rec, { usedBy: "signed-deploy" })) && (fs.statSync(mf).mode & 0o777) === 0o600);

  root = urepo(); signCli(root); const a = liveRec(root); signCli(root); const b = liveRec(root);
  r = used(root);
  ok("signed twice, not used", no(r, "replaced by sign-deploy, not used") && r.out.includes(recLine(a, "replaced by sign-deploy, not used")), r.out);
  tty(root, signedArgs()); r = used(root);
  const both = [recLine(a, "replaced by sign-deploy, not used"), recLine(b, "used by signed-deploy")].sort();
  ok("signed twice, then used: both record lines, sorted by file name", yes(r) && r.out.includes("\n" + both.join("\n") + "\n"), r.out);

  root = urepo(); let m = buildRec(root, PKG); writeMark(root, m, undefined);
  r = used(root); ok("a mark without usedBy", no(r, "use not recorded (mark older than spec 0051)"), r.out);
  root = urepo(); r = used(root); ok("no mark", no(r, "no used record") && !/^record:/m.test(r.out), r.out);
  putPkg(root, pkgText() + DLINE + "\nother\n", "docs/ops/other.md"); writeMark(root, buildRec(root, "docs/ops/other.md"), "signed-deploy");
  r = used(root); ok("only a mark of another package", no(r, "no used record") && !/^record:/m.test(r.out), r.out);

  const LIVE = "live record still present, approval not released";
  root = urepo(); m = buildRec(root, PKG); writeMark(root, m, "signed-deploy"); writeRec(root, m);
  r = used(root); ok("valid mark, live record with the same nonce", no(r, LIVE), r.out);
  fs.writeFileSync(recPath(root), "not json");
  r = used(root); ok("valid mark, live record that is not JSON", no(r, LIVE), r.out);
  writeRec(root, buildRec(root, PKG));
  r = used(root); ok("valid mark, live record with another nonce", yes(r) && r.out.includes("| used by signed-deploy"), r.out);

  root = urepo(); m = buildRec(root, PKG, {}, { start: Date.now() - 48 * 3600 * 1000 }); writeMark(root, m, "signed-deploy");
  r = used(root); ok("valid mark signed 48 hours ago", yes(r), r.out);
  const inv = buildRec(root, PKG, {}, { key: crypto.createPrivateKey({ key: OTHER.priv, passphrase: "other-pass" }) }); writeMark(root, inv, "signed-deploy");
  r = used(root); ok("valid mark beside an invalid signature: both listed", yes(r) && r.out.includes(recLine(m, "used by signed-deploy")) && r.out.includes(recLine(inv, "signature invalid")), r.out);
  writeMark(root, m, "sign-deploy");
  r = used(root); ok("replaced mark beside an invalid signature: both listed", no(r, "replaced by sign-deploy, not used") && r.out.includes(recLine(m, "replaced by sign-deploy, not used")) && r.out.includes(recLine(inv, "signature invalid")), r.out);

  // order of the reasons (spec 7.2), one pair per neighbour; replaced before signature invalid is the case above
  const UNREC = "use not recorded (mark older than spec 0051)";
  const otherKey = () => ({ key: crypto.createPrivateKey({ key: OTHER.priv, passphrase: "other-pass" }) });
  const pair = (name, why, fn) => { const rt = urepo(); fn(rt); const p = used(rt); ok(name, no(p, why) && p.out.split("\n").filter((l) => l.startsWith("record: ")).length === 2, p.out); };
  pair("order: not recorded before replaced", UNREC, (rt) => { writeMark(rt, buildRec(rt, PKG), undefined); writeMark(rt, buildRec(rt, PKG), "sign-deploy"); });
  pair("order: live record before not recorded", LIVE, (rt) => { const l = buildRec(rt, PKG); writeMark(rt, l, "signed-deploy"); writeRec(rt, l); writeMark(rt, buildRec(rt, PKG), undefined); });
  pair("order: signature invalid before record malformed", "signature invalid", (rt) => { writeMark(rt, buildRec(rt, PKG, {}, otherKey()), "signed-deploy"); writeMark(rt, buildRec(rt, PKG), "x"); });

  // a live record entry that is not a regular file
  root = urepo(); m = buildRec(root, PKG); writeMark(root, m, "signed-deploy"); fs.mkdirSync(recPath(root));
  r = used(root); ok("valid mark, live record that is a directory", no(r, LIVE), r.out);
  root = urepo(); m = buildRec(root, PKG); writeMark(root, m, "signed-deploy"); spawnSync("mkfifo", [recPath(root)]);
  // no used() here: hashing the tree would open the FIFO
  const f = spawnSync("node", [script(root), "used-deploy", PKG], { cwd: root, encoding: "utf8", input: "", timeout: 10000, env: { PATH: process.env.PATH } });
  ok("valid mark, live record that is a FIFO: answers, no hang", fs.lstatSync(recPath(root)).isFIFO() && f.status === 1 && f.stdout.startsWith("NO VALID USED DEPLOY RECORD: " + LIVE + "\n"), String(f.error || f.stdout + f.stderr));
}

// ----- AC-9: rows of notes 8.3 (b) -----
cur = "0051 AC-9";
{
  const row = (name, why, fn) => {
    const root = urepo(); const m = buildRec(root, PKG); const pkg = fn(root, m) || PKG; const r = used(root, pkg);
    ok(name, no(r, why), r.out); return r;
  };
  const MAL = "record malformed", NONE = "no used record";
  row("changed expiresAt", "signature invalid", (root, m) => { writeMark(root, Object.assign({}, m, { expiresAt: new Date(Date.parse(m.expiresAt) + 1000).toISOString() }), "signed-deploy"); });
  row("mark signed with another key", "signature invalid", (root) => { writeMark(root, buildRec(root, PKG, {}, { key: crypto.createPrivateKey({ key: OTHER.priv, passphrase: "other-pass" }) }), "signed-deploy"); });
  row("copied under another nonce's name", MAL, (root, m) => { writeMark(root, m, "signed-deploy", `demo__${"e".repeat(32)}.used.sig.json`); });
  row("same package bytes at another path", MAL, (root, m) => { writeMark(root, m, "signed-deploy"); return putPkg(root, pkgText() + DLINE + "\n", "docs/ops/copy.md"); });
  row('usedBy "x"', MAL, (root, m) => { writeMark(root, m, "x"); });
  row("format 2", MAL, (root) => { writeMark(root, buildRec(root, PKG, { format: 2 }), "signed-deploy"); });
  row("one more unknown field", MAL, (root, m) => { writeMark(root, Object.assign({}, m, { extra: 1 }), "signed-deploy"); });
  const r = row("file name with ESC and a newline", MAL, (root, m) => { writeMark(root, m, "signed-deploy", "demo__\u001b\nUSED DEPLOY RECORD VALID.used.sig.json"); });
  ok("unexpected file name: fixed text, no name, no 0x1b", r.out.includes("record: (unexpected file name) | - | record malformed") && !r.out.includes("\u001b") && !/^USED DEPLOY RECORD VALID/m.test(r.out), JSON.stringify(r.out));
  const e = row("file name with ESC before 32 hex", MAL, (root, m) => { writeMark(root, m, "signed-deploy", `demo__\u001b${"e".repeat(32)}.used.sig.json`); });
  ok("ESC before 32 hex: fixed text, no 0x1b", e.out.includes("record: (unexpected file name) | - | record malformed") && !e.out.includes("\u001b"), JSON.stringify(e.out));
  row("mark under another app's prefix", NONE, (root, m) => { writeMark(root, m, "signed-deploy", `other__${m.nonce}.used.sig.json`); });
  row("mark that is a symlink", NONE, (root, m) => { writeRec(root, Object.assign({}, m, { usedBy: "signed-deploy" }), path.join(root, "real-mark.json")); fs.symlinkSync("../real-mark.json", path.join(root, "approvals", mkName(m))); });
  row("one package byte changed after use", NONE, (root, m) => { writeMark(root, m, "signed-deploy"); fs.appendFileSync(path.join(root, PKG), "x"); });
  row("no deploy.pub.pem", "no deploy key", (root, m) => { writeMark(root, m, "signed-deploy"); fs.rmSync(path.join(root, "harness", "keys", "deploy.pub.pem")); });
}

// ----- AC-10: rows of notes 8.3 (c) -----
cur = "0051 AC-10";
{
  const signedUsed = (lines) => { const root = urepo(lines); writeMark(root, buildRec(root, PKG), "signed-deploy"); return used(root); };
  const need = {
    "no digest line": "", "the value none": "Release digest: none", "63 hex characters": "Release digest: " + HX.slice(1), "upper-case hex": "Release digest: " + HX.toUpperCase(),
    "text after the value": DLINE + " (api)", "a list item alone": "- " + DLINE,
  };
  for (const [name, lines] of Object.entries(need)) { const r = signedUsed(lines); ok(name, no(r, NEEDS), r.out); }
  const several = {
    "an equal line": DLINE, "another value": "Release digest: " + "f".repeat(64), "a list item": "- release digest: x", "a numbered item": "1. Release digest: x",
    "a table cell": "| Release digest: x |", "a named service": "Release digest (api): x", "64 hex without a colon": "release digest " + HX,
    "two spaces between the words": "Release  digest: x", "a no-break space between the words": "Release\u00a0digest: x", "a full-width colon": "Release digest\uff1a x",
  };
  for (const [name, second] of Object.entries(several)) { const r = signedUsed(DLINE + "\n" + second); ok("a correct line plus " + name, no(r, SEVERAL), r.out); }
  for (const v of [HX, "sha256:" + HX, "reg.example/app@sha256:" + HX]) {
    const r = signedUsed("Release digest: " + v); ok("one line: " + v.replace(HX, "<hex>"), r.code === 0 && r.out.split("\n")[1] === "release digest: " + v, r.out);
  }
}

// ----- AC-11 -----
cur = "0051 AC-11";
{
  const root = urepo(); const h0 = treeHash(root);
  for (const [name, a] of [["bad package path", ["used-deploy", "../secret-input.md"]], ["extra argument", ["used-deploy", PKG, "secret-input"]], ["unknown option", ["used-deploy", PKG, "--secret-input", "x"]], ["missing argument", ["used-deploy"]]]) {
    const r = run(root, a); ok(name + ": exit 2, input not printed", r.code === 2 && !r.out.includes("secret-input") && !r.out.includes(PKG), r.out);
  }
  ok("no file changed by the refused calls", treeHash(root) === h0);
  for (const by of ["signed-deploy", undefined]) {
    const rt = urepo(); writeMark(rt, buildRec(rt, PKG), by); const v = verify(rt);
    ok(`verify-deploy says already used for a ${by ? "new" : "old"} mark`, v.code === 1 && reason(v) === "already used", v.out);
  }
  for (const by of ["signed-deploy", "sign-deploy"]) {
    const rt = urepo(); signCli(rt); const old = liveRec(rt);
    if (by === "signed-deploy") tty(rt, signedArgs()); else { signCli(rt); fs.rmSync(recPath(rt)); }
    const mf = path.join(rt, "approvals", mkName(old));
    ok(`${by} mark names its writer`, JSON.parse(fs.readFileSync(mf, "utf8")).usedBy === by);
    fs.renameSync(mf, recPath(rt));
    const v = verify(rt), u = tty(rt, signedArgs());
    ok(`${by} mark moved to the live name: record malformed on both`, v.code === 1 && reason(v) === "record malformed" && u.code === 1 && u.out.includes("DEPLOY NOT APPROVED: record malformed"), v.out + u.out);
  }
}

// ----- AC-12: one check switched off at a time (notes 8.3 (d)) -----
cur = "0051 AC-12";
{
  const off = (name, from, to, lines, setup, wrong) => {
    const root = urepo(lines); setup(root, buildRec(root, PKG));
    const src = fs.readFileSync(script(root), "utf8");
    fs.writeFileSync(script(root), src.replace(from, () => to));
    const r = used(root);
    ok(name + " off: the wrong answer appears", src.split(from).length === 2 && from !== to && wrong(r), r.out);
  };
  const zero = (r) => r.code === 0;
  off("signature", "if (!signed)", "if (false)", DLINE, (root, m) => writeMark(root, Object.assign({}, m, { expiresAt: new Date(Date.parse(m.expiresAt) + 1000).toISOString() }), "signed-deploy"), zero);
  off("usedBy value", 'if (usedBy === "sign-deploy")', "if (false)", DLINE, (root, m) => { writeMark(root, m, "sign-deploy"); writeRec(root, buildRec(root, PKG)); }, zero);
  off("absent usedBy", "if (usedBy === undefined)", "if (false)", DLINE, (root, m) => writeMark(root, m, undefined), zero);
  off("file name", 'n !== rec.app + "__" + rec.nonce + ".used.sig.json"', "false", DLINE, (root, m) => writeMark(root, m, "signed-deploy", `demo__${"e".repeat(32)}.used.sig.json`), zero);
  off("live record", 'if (live !== "missing" &&', "if (false &&", DLINE, (root, m) => { writeMark(root, m, "signed-deploy"); writeRec(root, m); }, zero);
  off("digest count", "if (lines.length > 1)", "if (false)", DLINE + "\nRelease digest: " + "f".repeat(64), (root, m) => writeMark(root, m, "signed-deploy"), zero);
  off("printed name", ': "(unexpected file name)"', ": n", DLINE, (root, m) => writeMark(root, m, "signed-deploy", "demo__\u001b.used.sig.json"), (r) => r.out.includes("\u001b"));
}

cur = "0051 AC-11";
ok(`tree hash equal and no DEPLOY APPROVED over all ${usedRuns} used-deploy runs`, usedRuns > 30 && usedBad.length === 0, usedBad.join("\n"));

console.log("\nper criterion: " + Object.keys(perAc).map((k) => `${k} ${perAc[k].pass} ok/${perAc[k].fail} fail`).join(", "));
console.log(fail === 0 ? `DEPLOY APPROVAL TESTS GREEN: ${pass} passed, 0 failed` : `DEPLOY APPROVAL TESTS FAILED: ${pass} passed, ${fail} failed`);
process.exit(fail === 0 ? 0 : 1);
