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
