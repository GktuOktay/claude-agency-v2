#!/usr/bin/env node
// Company approval tool: ed25519 signature bound to the spec's exact content.
// keygen <dir> [--no-passphrase]     create a private key (encrypted unless --no-passphrase) + public key
// sign   <spec> <approvalsDir> <key> [--expect <sha12>]  CEO signs (needs a terminal and a passphrase); --expect refuses other bytes (exit 5)
// verify <spec> <approvalsDir> <pub> prints APPROVED / NOT APPROVED, exit 0 / 1
"use strict";
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const readline = require("readline");

const sha256 = (buf) => crypto.createHash("sha256").update(buf).digest("hex");
const message = (rel, hash) => Buffer.from(`company-approval-v1\n${rel}\n${hash}\n`);
const sigFile = (dir, rel) => path.join(dir, rel.replace(/[\\/]/g, "__") + ".sig.json");

function askPassphrase() {
  if (process.env.COMPANY_TEST_MODE === "1" && process.env.COMPANY_TEST_PASSPHRASE) {
    return Promise.resolve(process.env.COMPANY_TEST_PASSPHRASE);
  }
  if (!process.stdin.isTTY) {
    console.error("REFUSED: signing needs an interactive terminal (no TTY here).");
    process.exit(3);
  }
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = () => {};
    process.stdout.write("Passphrase: ");
    rl.question("", (p) => { rl.close(); process.stdout.write("\n"); resolve(p); });
  });
}

function verify(spec, dir, pubPath, root) {
  const rel = path.relative(root, path.resolve(spec));
  let content;
  try { content = fs.readFileSync(spec); } catch { return [false, "spec not readable"]; }
  return verifyBuffer(rel, content, dir, pubPath);
}

// Verifies bytes the caller already holds, so the caller can parse exactly what was verified (spec 0004 Ruling R-9).
function verifyBuffer(rel, content, dir, pubPath) {
  let rec;
  try { rec = JSON.parse(fs.readFileSync(sigFile(dir, rel), "utf8")); } catch { return [false, "no approval record"]; }
  const hash = sha256(content);
  if (rec.sha256 !== hash) return [false, "spec changed after approval"];
  if (rec.spec !== rel) return [false, "approval is for another path"];
  try {
    const ok = crypto.verify(null, message(rel, hash), crypto.createPublicKey(fs.readFileSync(pubPath)), Buffer.from(rec.signature, "base64"));
    return ok ? [true, "valid signature"] : [false, "signature invalid"];
  } catch { return [false, "signature malformed"]; }
}

async function main() {
  const [cmd, a, b, c] = process.argv.slice(2);
  if (cmd === "keygen") {
    const plain = process.argv.includes("--no-passphrase") || process.env.COMPANY_NO_PASSPHRASE === "1";
    const pass = plain ? null : await askPassphrase();
    const { publicKey, privateKey } = crypto.generateKeyPairSync("ed25519", {
      publicKeyEncoding: { type: "spki", format: "pem" },
      privateKeyEncoding: plain ? { type: "pkcs8", format: "pem" } : { type: "pkcs8", format: "pem", cipher: "aes-256-cbc", passphrase: pass },
    });
    fs.mkdirSync(a, { recursive: true });
    fs.writeFileSync(path.join(a, "ceo.key.pem"), privateKey, { mode: 0o600 });
    fs.writeFileSync(path.join(a, "ceo.pub.pem"), publicKey);
    console.log("keys written to", a);
  } else if (cmd === "sign") {
    const root = process.cwd();
    const rel = path.relative(root, path.resolve(a));
    const content = fs.readFileSync(a);
    const hash = sha256(content);
    // --expect <sha12> binds the signature to the bytes the CEO previewed (spec 0004 §7.5): the file is read once, compared, and that buffer is signed.
    const ei = process.argv.indexOf("--expect", 5);
    if (ei >= 0) {
      const expect = process.argv[ei + 1];
      if (!expect) { console.error("usage: sign <spec> <approvalsDir> <key> [--expect <sha12>]"); process.exit(2); }
      if (hash.slice(0, 12) !== expect) { console.error("REFUSED: file changed since preview"); process.exit(5); }
    }
    // An unencrypted key signs without a prompt: the CEO's click on the app's permission dialog (guard.js) is the presence proof.
    const pem = fs.readFileSync(c, "utf8");
    const encrypted = /ENCRYPTED/.test(pem);
    const pass = encrypted ? await askPassphrase() : undefined;
    let key;
    try { key = crypto.createPrivateKey(encrypted ? { key: pem, passphrase: pass } : { key: pem }); }
    catch { console.error("REFUSED: wrong passphrase"); process.exit(4); }
    const signature = crypto.sign(null, message(rel, hash), key).toString("base64");
    fs.mkdirSync(b, { recursive: true });
    fs.writeFileSync(sigFile(b, rel), JSON.stringify({ version: 1, spec: rel, sha256: hash, signature, signedAt: new Date().toISOString() }, null, 2));
    console.log("signed", rel, hash.slice(0, 12));
  } else if (cmd === "verify") {
    const [ok, why] = verify(a, b, c, process.cwd());
    console.log(ok ? "APPROVED" : "NOT APPROVED: " + why);
    process.exit(ok ? 0 : 1);
  } else if (cmd === "sign-event") {
    // sign-event <eventFile> <key>: signs a desk event (spec 0016 AC-11); prints the base64 signature. Same key and passphrase rules as sign.
    let ev;
    try { ev = JSON.parse(fs.readFileSync(a, "utf8")); } catch { console.error("REFUSED: event not readable"); process.exit(2); }
    const pem = fs.readFileSync(b, "utf8");
    const encrypted = /ENCRYPTED/.test(pem);
    const pass = encrypted ? await askPassphrase() : undefined;
    try { process.stdout.write(signEvent(ev, pem, pass) + "\n"); } catch { console.error("REFUSED: wrong passphrase"); process.exit(4); }
  } else if (cmd === "verify-event") {
    // verify-event <eventFile> <pub>: prints VALID / INVALID, exit 0 / 1.
    let ev; try { ev = JSON.parse(fs.readFileSync(a, "utf8")); } catch { ev = null; }
    const ok = ev !== null && verifyEvent(ev, b);
    console.log(ok ? "VALID" : "INVALID");
    process.exit(ok ? 0 : 1);
  } else if (cmd === "sign-deploy") {
    await dpSign(process.argv.slice(3)); // spec 0043: deploy approval; no environment variable is read
  } else if (cmd === "verify-deploy") {
    dpVerify(process.argv.slice(3));
  } else if (cmd === "signed-deploy") {
    dpUse(process.argv.slice(3));
  } else if (cmd === "used-deploy") {
    dpUsed(process.argv.slice(3)); // spec 0051: reads only, no terminal needed
  } else {
    console.error("usage: keygen|sign|verify");
    process.exit(2);
  }
}
if (require.main === module) main();

module.exports = { verify, verifyBuffer };
// ---- desk events (spec 0016 AC-11): own domain prefix, so an event signature is never a spec approval and the reverse ----
function eventPrefix() { return "company-desk-event-v1\n"; } // a function: main() runs before the consts below are initialised
const EVENT_PREFIX = eventPrefix();
function canonicalJson(o) {
  if (Array.isArray(o)) return "[" + o.map(canonicalJson).join(",") + "]";
  if (o !== null && typeof o === "object") return "{" + Object.keys(o).sort().filter((k) => o[k] !== undefined).map((k) => JSON.stringify(k) + ":" + canonicalJson(o[k])).join(",") + "}";
  return JSON.stringify(o);
}
function eventMessage(ev) { const c = Object.assign({}, ev); delete c.sig; return Buffer.from(eventPrefix() + canonicalJson(c)); }
function signEvent(ev, pem, passphrase) {
  const key = crypto.createPrivateKey(/ENCRYPTED/.test(pem) ? { key: pem, passphrase } : { key: pem });
  return crypto.sign(null, eventMessage(ev), key).toString("base64");
}
function verifyEvent(ev, pubPath) {
  try {
    if (!ev || typeof ev.sig !== "string") return false;
    return crypto.verify(null, eventMessage(ev), crypto.createPublicKey(fs.readFileSync(pubPath)), Buffer.from(ev.sig, "base64"));
  } catch { return false; }
}
Object.assign(module.exports, { canonicalJson, signEvent, verifyEvent, EVENT_PREFIX });

// ---- deploy approval (spec 0043): sign-deploy, verify-deploy, signed-deploy ----
// Function declarations only: main() runs before the consts above are initialised. No environment variable, option or clock override is read here (REQ-7).
function dpRe(k) { return { name: /^[a-z0-9][a-z0-9.+_-]{0,63}$/, hex40: /^[0-9a-f]{40}$/, hex64: /^[0-9a-f]{64}$/, hex32: /^[0-9a-f]{32}$/, path: /^[A-Za-z0-9._\/+-]+$/ }[k]; }
function dpName(s) { return typeof s === "string" && dpRe("name").test(s) && !s.includes("__"); }
function dpPath(s) { return typeof s === "string" && s.length > 0 && s.length <= 512 && dpRe("path").test(s) && s[0] !== "-" && s[0] !== "/" && !s.split("/").includes(".."); }
function dpDie(code, msg) { console.error(msg); process.exit(code); }
function dpUsage() { dpDie(2, "REFUSED: bad arguments or package (nothing printed from the input)"); }
function dpPrefix() { return "company-deploy-approval-v1\n"; }
function dpFieldNames() { return ["format", "app", "version", "target", "commit", "package", "packageSha256", "signedAt", "expiresAt", "nonce"]; }
function dpQ(s) { return /^[A-Za-z0-9_@%+=:,.\/-]+$/.test(s) ? s : "'" + s.replace(/'/g, "'\\''") + "'"; }
function dpScript() { return path.join(__dirname, "approval.js"); }
function dpArgs(rest, nPos, opts) {
  const pos = [], opt = Object.create(null);
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i];
    if (a.startsWith("--")) { if (!opts.includes(a) || a in opt || i + 1 >= rest.length) dpUsage(); opt[a] = rest[++i]; } else pos.push(a);
  }
  if (pos.length !== nPos || opts.some((o) => !(o in opt))) dpUsage();
  return { pos, opt };
}
// true if a component of rel below the current directory is a symlink
function dpSymlinkBelow(rel) {
  let p = process.cwd();
  for (const seg of rel.split("/")) {
    if (!seg || seg === ".") continue;
    p = path.join(p, seg);
    let st; try { st = fs.lstatSync(p); } catch { return false; }
    if (st.isSymbolicLink()) return true;
  }
  return false;
}
// Buffer, "missing" or "bad" (symlink, not a regular file, too big, unreadable)
function dpRead(rel, max) {
  if (dpSymlinkBelow(rel)) return "bad";
  let fd;
  try {
    fd = fs.openSync(path.join(process.cwd(), rel), fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW);
    const st = fs.fstatSync(fd);
    if (!st.isFile() || st.size > max) return "bad";
    const b = Buffer.alloc(st.size); let n = 0;
    while (n < st.size) { const r = fs.readSync(fd, b, n, st.size - n, n); if (r <= 0) break; n += r; }
    return b.subarray(0, n);
  } catch (e) { return e && e.code === "ENOENT" ? "missing" : "bad"; } finally { if (fd !== undefined) try { fs.closeSync(fd); } catch {} }
}
function dpLoad(arg) {
  if (!dpPath(arg)) dpUsage();
  const rel = path.posix.normalize(arg);
  const buf = dpRead(rel, 1024 * 1024);
  if (typeof buf === "string") dpUsage();
  const lines = buf.toString("utf8").split("\n");
  const m1 = /^Deploy package: (\S+) (\S+) \| Target: (\S+) \| Prepared by: devops-sre \| Base: (\S+)$/.exec(lines[0]);
  const m2 = /^Build checkout: (\S+)$/.exec(lines[1] === undefined ? "" : lines[1]);
  if (!m1 || !m2) dpUsage();
  if (!dpName(m1[1]) || !dpName(m1[2]) || !dpName(m1[3]) || !dpRe("hex40").test(m1[4])) dpUsage();
  if (m2[1] !== "none" && !dpPath(m2[1])) dpUsage();
  return { rel, buf, hash: sha256(buf), app: m1[1], version: m1[2], target: m1[3], commit: m1[4], checkout: m2[1] };
}
function dpRecFile(p) { return "approvals/deploy__" + p.app + "__" + p.version + "__" + p.target + ".sig.json"; }
function dpDeployPub() {
  const load = (f) => { try { const k = crypto.createPublicKey(fs.readFileSync(path.join(__dirname, "keys", f))); return k.asymmetricKeyType === "ed25519" ? k : null; } catch { return null; } };
  const d = load("deploy.pub.pem"); if (!d) return null;
  const c = load("ceo.pub.pem");
  if (c && c.export({ type: "spki", format: "der" }).equals(d.export({ type: "spki", format: "der" }))) return null;
  return d;
}
function dpDate(s) { if (typeof s !== "string") return false; try { return new Date(s).toISOString() === s; } catch { return false; } }
function dpRecord(raw) {
  let o; try { o = JSON.parse(raw); } catch { return null; }
  if (!o || typeof o !== "object" || Array.isArray(o)) return null;
  const want = dpFieldNames().concat(["signature"]).sort();
  if (Object.keys(o).sort().join() !== want.join()) return null;
  if (o.format !== 1 || !dpName(o.app) || !dpName(o.version) || !dpName(o.target) || !dpRe("hex40").test(o.commit)) return null;
  if (!dpPath(o.package) || !dpRe("hex64").test(o.packageSha256) || !dpDate(o.signedAt) || !dpDate(o.expiresAt) || !dpRe("hex32").test(o.nonce)) return null;
  if (typeof o.signature !== "string") return null;
  const sb = Buffer.from(o.signature, "base64");
  if (sb.length !== 64 || sb.toString("base64") !== o.signature) return null;
  return o;
}
function dpMessage(rec) { const f = {}; for (const k of dpFieldNames()) f[k] = rec[k]; return Buffer.from(dpPrefix() + canonicalJson(f)); }
function dpUsedByHash(pkg) {
  let names; try { names = fs.readdirSync(path.join(process.cwd(), "approvals")); } catch { return false; }
  for (const n of names) {
    if (!n.startsWith(pkg.app + "__") || !n.endsWith(".used.sig.json")) continue;
    const b = dpRead("approvals/" + n, 65536); if (typeof b === "string") continue;
    try { if (JSON.parse(b.toString("utf8")).packageSha256 === pkg.hash) return true; } catch {}
  }
  return false;
}
// first failing reason, in the order of spec 0043 7.2; args = {version, commit, target} or null
function dpCheck(pkg, args) {
  const pub = dpDeployPub(); if (!pub) return { why: "no deploy key" };
  const raw = dpRead(dpRecFile(pkg), 65536);
  if (raw === "missing") return { why: dpUsedByHash(pkg) ? "already used" : "no approval record" };
  if (raw === "bad") return { why: "record malformed" };
  const rec = dpRecord(raw.toString("utf8")); if (!rec) return { why: "record malformed" };
  let sigOk = false; try { sigOk = crypto.verify(null, dpMessage(rec), pub, Buffer.from(rec.signature, "base64")); } catch {}
  if (!sigOk) return { why: "signature invalid" };
  if (rec.package !== pkg.rel || rec.app !== pkg.app || rec.version !== pkg.version || rec.target !== pkg.target) return { why: "approval is for another path" };
  if (rec.packageSha256 !== pkg.hash) return { why: "package changed" };
  if (args) {
    if (rec.version !== args.version) return { why: "version differs" };
    if (rec.commit !== args.commit) return { why: "commit differs" };
    if (rec.target !== args.target) return { why: "target differs" };
  }
  const s = Date.parse(rec.signedAt), e = Date.parse(rec.expiresAt), now = Date.now();
  if (e - s !== 24 * 3600 * 1000) return { why: "window is not 24 hours" };
  if (now < s) return { why: "not yet valid" };
  if (now > e) return { why: "expired" };
  let used = false; try { fs.lstatSync(path.join(process.cwd(), "approvals", rec.app + "__" + rec.nonce + ".used.sig.json")); used = true; } catch {}
  if (used) return { why: "already used" };
  return { rec, raw };
}
function dpApproved(rec) { return "DEPLOY APPROVED " + rec.app + " " + rec.version + " " + rec.target + " " + rec.commit + " until " + rec.expiresAt; }
function dpVerify(rest) {
  const a = dpArgs(rest, 1, []);
  const pkg = dpLoad(a.pos[0]);
  const r = dpCheck(pkg, null);
  if (r.rec) {
    const commit = pkg.checkout === "none" ? r.rec.commit : '"$(git -C ' + pkg.checkout + " rev-parse HEAD)\"";
    console.log(dpApproved(r.rec));
    console.log("node " + dpQ(dpScript()) + " signed-deploy " + dpQ(pkg.rel) + " --version " + r.rec.version + " --commit " + commit + " --target " + r.rec.target);
    process.exit(0);
  }
  console.log("DEPLOY NOT APPROVED: " + r.why);
  if (r.why === "already used") console.log("deployed or failed; a repeat needs a new signature");
  else {
    console.log("app: " + pkg.app + "\nversion: " + pkg.version + "\ntarget: " + pkg.target + "\ncommit: " + pkg.commit + "\ncheckout: " + pkg.checkout + "\npackage: " + pkg.rel + "\nsha256: " + pkg.hash);
    console.log("read the package, then sign:");
    console.log("node " + dpQ(dpScript()) + " sign-deploy " + dpQ(pkg.rel) + ' "$HOME/.company/deploy-keys/ceo.key.pem" --expect ' + pkg.hash);
  }
  process.exit(1);
}
function dpUse(rest) {
  const a = dpArgs(rest, 1, ["--version", "--commit", "--target"]);
  const pkg = dpLoad(a.pos[0]);
  const args = { version: a.opt["--version"], commit: a.opt["--commit"], target: a.opt["--target"] };
  if (!dpName(args.version) || !dpRe("hex40").test(args.commit) || !dpName(args.target)) dpUsage();
  if (!process.stdin.isTTY || !process.stdout.isTTY) dpDie(3, "REFUSED: using an approval needs an interactive terminal (no TTY here).");
  const r = dpCheck(pkg, args);
  const no = (why) => { console.log("DEPLOY NOT APPROVED: " + why); process.exit(1); };
  if (!r.rec) no(r.why);
  const mark = path.join(process.cwd(), "approvals", r.rec.app + "__" + r.rec.nonce + ".used.sig.json");
  r.raw = dpMark(r.raw, "signed-deploy");
  try { const fd = fs.openSync(mark, "wx", 0o600); try { fs.writeSync(fd, r.raw); } finally { fs.closeSync(fd); } }
  catch (e) { no(e && e.code === "EEXIST" ? "already used" : "the use could not be recorded"); }
  try { fs.unlinkSync(path.join(process.cwd(), dpRecFile(pkg))); } catch { no("the record could not be removed"); }
  console.log(dpApproved(r.rec));
  process.exit(0);
}
function dpEscape(s) {
  // S-07: every control (Cc) and format (Cf) character, U+2028 and U+2029; only \n stays
  return s.replace(/[\p{Cc}\p{Cf}\u2028\u2029]/gu, (c) => { if (c === "\n") return c; const n = c.codePointAt(0); return n < 256 ? "\\x" + n.toString(16).padStart(2, "0") : n < 0x10000 ? "\\u" + n.toString(16).padStart(4, "0") : "\\u{" + n.toString(16) + "}"; });
}
async function dpSign(rest) {
  const a = dpArgs(rest, 2, ["--expect"]);
  const pkg = dpLoad(a.pos[0]);
  const expect = a.opt["--expect"];
  if (!dpRe("hex64").test(expect)) dpUsage();
  const recRel = dpRecFile(pkg);
  if (dpSymlinkBelow("approvals") || dpSymlinkBelow(recRel)) dpUsage();
  if (expect !== pkg.hash) dpDie(5, "REFUSED: the package changed since it was read");
  if (!process.stdin.isTTY || !process.stdout.isTTY) dpDie(3, "REFUSED: signing needs an interactive terminal (no TTY here).");
  const pub = dpDeployPub(); if (!pub) dpDie(2, "REFUSED: no deploy key");
  let pem; try { pem = fs.readFileSync(a.pos[1], "utf8"); } catch { dpDie(2, "REFUSED: private key not readable"); }
  if (!/ENCRYPTED/.test(pem)) dpDie(7, "REFUSED: the private key is not passphrase-protected");
  // S-05: the word ENCRYPTED in the text proves nothing; a key that opens without a passphrase is refused
  let open = false; try { crypto.createPrivateKey({ key: pem }); open = true; } catch {}
  if (open) dpDie(7, "REFUSED: the private key is not passphrase-protected");
  console.log("----- package " + pkg.rel + " (control characters escaped) -----");
  console.log(dpEscape(pkg.buf.toString("utf8")));
  console.log("----- end of package -----");
  console.log("app: " + pkg.app + "\nversion: " + pkg.version + "\ntarget: " + pkg.target + "\ncommit: " + pkg.commit + "\ncheckout: " + pkg.checkout + "\nsha256: " + pkg.hash);
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  const orig = rl._writeToOutput.bind(rl); let muted = false;
  rl._writeToOutput = (s) => { if (!muted) orig(s); };
  const ask = (q, mute) => new Promise((resolve) => {
    process.stdout.write(q); muted = mute;
    rl.once("close", () => resolve(""));
    rl.question("", (v) => { muted = false; if (mute) process.stdout.write("\n"); resolve(v); });
  });
  const typed = await ask("Type the version to confirm: ", false);
  if (typed !== pkg.version) { rl.close(); dpDie(6, "REFUSED: the typed version does not match"); }
  const pass = await ask("Passphrase: ", true);
  rl.close();
  if (pass === "") dpDie(7, "REFUSED: an empty passphrase");
  let key; try { key = crypto.createPrivateKey({ key: pem, passphrase: pass }); } catch { dpDie(4, "REFUSED: wrong passphrase"); }
  let match = false; try { match = crypto.createPublicKey(key).export({ type: "spki", format: "der" }).equals(pub.export({ type: "spki", format: "der" })); } catch {}
  if (!match) dpDie(4, "REFUSED: the key does not match the deploy public key");
  const start = Date.now();
  const rec = { format: 1, app: pkg.app, version: pkg.version, target: pkg.target, commit: pkg.commit, package: pkg.rel, packageSha256: pkg.hash,
    signedAt: new Date(start).toISOString(), expiresAt: new Date(start + 24 * 3600 * 1000).toISOString(), nonce: crypto.randomBytes(16).toString("hex") };
  rec.signature = crypto.sign(null, dpMessage(rec), key).toString("base64");
  const dir = path.join(process.cwd(), "approvals");
  fs.mkdirSync(dir, { recursive: true });
  if (dpSymlinkBelow("approvals") || dpSymlinkBelow(recRel)) dpUsage();
  const tmp = path.join(dir, ".deploy-" + crypto.randomBytes(8).toString("hex") + ".tmp");
  try {
    fs.writeFileSync(tmp, JSON.stringify(rec, null, 2) + "\n", { flag: "wx", mode: 0o600 });
    // S-03: a record this one replaces is marked used first (exclusive create), so a put-back older record stays dead
    let old = null, oldRaw = null; try { oldRaw = fs.readFileSync(path.join(process.cwd(), recRel), "utf8"); old = JSON.parse(oldRaw); } catch {}
    if (old && typeof old.app === "string" && typeof old.nonce === "string" && /^[0-9a-f]{32}$/.test(old.nonce) && dpName(old.app)) {
      oldRaw = dpMark(oldRaw, "sign-deploy");
      try { const fd = fs.openSync(path.join(dir, old.app + "__" + old.nonce + ".used.sig.json"), "wx", 0o600); try { fs.writeSync(fd, oldRaw); } finally { fs.closeSync(fd); } } catch (e) { if (!e || e.code !== "EEXIST") throw e; }
    }
    fs.renameSync(tmp, path.join(process.cwd(), recRel));
  }
  catch { try { fs.unlinkSync(tmp); } catch {} dpDie(2, "REFUSED: the record could not be written"); }
  console.log("signed " + pkg.app + " " + pkg.version + " " + pkg.target + " until " + rec.expiresAt);
}

// ---- used deploy records (spec 0051 7.1, 7.2): the usedBy note of a mark, and used-deploy ----
function dpMark(raw, usedBy) { return JSON.stringify(Object.assign(JSON.parse(String(raw)), { usedBy }), null, 2) + "\n"; }
// the one digest line of the package: { value } or { why }
function dpDigest(buf) {
  // search then slice: one pass per line, however often the words repeat
  const lines = buf.toString("utf8").split("\n").filter((l) => { const w = /release[\W_]*digest/i.exec(l); return w !== null && /[:\uff1a]|[0-9a-f]{64}/i.test(l.slice(w.index + w[0].length)); });
  if (lines.length > 1) return { why: "several Release digest: lines, compare by hand (REL-5)" };
  const m = /^Release digest: ((?:[A-Za-z0-9._\/:-]{1,255}@)?(?:sha256:)?[0-9a-f]{64})$/.exec(lines[0] || "");
  return m ? { value: m[1] } : { why: 'the package needs one line "Release digest: <SHA-256 value>"' };
}
// the first state that holds for a mark o (file name n) with this package's hash
function dpMarkState(n, o, pkg, pub) {
  const { usedBy, ...body } = o; // usedBy is outside the signature
  let rec = null; try { rec = dpRecord(JSON.stringify(body)); } catch {}
  if (!rec || n !== rec.app + "__" + rec.nonce + ".used.sig.json" || rec.package !== pkg.rel || rec.app !== pkg.app || rec.version !== pkg.version || rec.target !== pkg.target || rec.commit !== pkg.commit ||
    (usedBy !== undefined && usedBy !== "signed-deploy" && usedBy !== "sign-deploy")) return { at: "-", state: "record malformed" };
  const at = (state) => ({ at: rec.signedAt, state });
  let signed = false; try { signed = crypto.verify(null, dpMessage(rec), pub, Buffer.from(rec.signature, "base64")); } catch {}
  if (!signed) return at("signature invalid");
  if (usedBy === undefined) return at("use not recorded (mark older than spec 0051)");
  if (usedBy === "sign-deploy") return at("replaced by sign-deploy, not used");
  // lstat first: opening a FIFO would block
  let st = null; try { st = fs.lstatSync(path.join(process.cwd(), dpRecFile(pkg))); } catch {}
  if (st && !st.isFile()) return at("live record still present, approval not released");
  const live = dpRead(dpRecFile(pkg), 65536);
  const cur = typeof live === "string" ? null : dpRecord(live.toString("utf8"));
  if (live !== "missing" && (!cur || cur.nonce === rec.nonce)) return at("live record still present, approval not released");
  return at("used by signed-deploy");
}
function dpMarks(pkg, pub) {
  let names; try { names = fs.readdirSync(path.join(process.cwd(), "approvals")); } catch { return []; }
  const out = [];
  for (const n of names.sort()) {
    if (!n.startsWith(pkg.app + "__") || !n.endsWith(".used.sig.json")) continue;
    let o = null;
    try {
      if (!fs.lstatSync(path.join(process.cwd(), "approvals", n)).isFile()) continue;
      const b = dpRead("approvals/" + n, 65536); if (typeof b !== "string") o = JSON.parse(b.toString("utf8"));
    } catch {}
    if (!o || o.packageSha256 !== pkg.hash) continue;
    const file = /^[0-9a-f]{32}\.used\.sig\.json$/.test(n.slice(pkg.app.length + 2)) ? n : "(unexpected file name)";
    out.push(Object.assign({ file }, dpMarkState(n, o, pkg, pub)));
  }
  return out;
}
function dpUsed(rest) {
  const pkg = dpLoad(dpArgs(rest, 1, []).pos[0]);
  const digest = dpDigest(pkg.buf);
  const pub = dpDeployPub();
  const marks = digest.value && pub ? dpMarks(pkg, pub) : [];
  const has = (state) => marks.some((m) => m.state === state);
  const valid = has("used by signed-deploy");
  const worst = ["live record still present, approval not released", "use not recorded (mark older than spec 0051)", "replaced by sign-deploy, not used", "signature invalid", "record malformed"].find(has);
  console.log(valid ? "USED DEPLOY RECORD VALID " + pkg.app + " " + pkg.version + " " + pkg.target + " " + pkg.commit
    : "NO VALID USED DEPLOY RECORD: " + (digest.why || (!pub ? "no deploy key" : worst || "no used record")));
  if (valid) console.log("release digest: " + digest.value);
  for (const m of marks) console.log("record: " + m.file + " | " + m.at + " | " + m.state);
  if (valid) console.log("note: the signature proves the CEO approved this package; the use is an unsigned note and does not prove a deploy");
  process.exitCode = valid ? 0 : 1;
}
