#!/usr/bin/env node
// harness/bin/waiting.js: read-only list of what waits for the CEO (spec 0055, 7.1 and 7.2). Writes nothing, prints no command.
"use strict";
// before any git or gh call: the caller's environment must not redirect the list
for (const k of Object.keys(process.env)) if (k.startsWith("GIT_") || ["GH_REPO", "GH_HOST", "GH_DEBUG"].includes(k)) delete process.env[k];

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { execFileSync } = require("child_process");
const { verifyBuffer } = require("../approval.js");
const { context, mainWorktree } = require("../policy.js");

// Outside strings: never removed, only rewritten (7.1).
const esc = (s) => s.replace(/ +/g, " ").replace(/[\\|]|[^\x20-\x7e]/g, (c) => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"));
const escName = (s) => esc(s).replace(/ /g, "\\u0020");
const run = (cmd, args, opts) => execFileSync(cmd, args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], ...opts });

// a failure is reported with a fixed phrase, never an error message; a missing path is silent unless the listing returned it
// (a name that is not valid UTF-8 comes back altered and then looks missing)
const notListed = [];
const skip = (p, why) => { notListed.push(`not listed: ${esc(p)} ${why}`); };
function attempt(p, why, fn, listed) {
  try { return fn(); } catch (e) { if (listed || e.code !== "ENOENT") skip(p, why); }
}

// every regular *.md of one tree's specs/active, plus whether it is the only *.md there
function readTree(tree) {
  const dir = path.join(tree, "specs", "active");
  for (const p of [path.join(tree, "specs"), dir]) {
    const st = attempt(p, "cannot be read", () => fs.lstatSync(p));
    if (!st) return [];
    if (st.isSymbolicLink()) { skip(p, "is a symlink"); return []; }
  }
  const found = [];
  let count = 0;
  for (const name of (attempt(dir, "cannot be listed", () => fs.readdirSync(dir)) || []).sort()) {
    if (!name.endsWith(".md")) continue;
    const file = path.join(dir, name);
    count++;
    const st = attempt(file, "cannot be read", () => fs.lstatSync(file), true);
    if (!st) continue;
    if (st.isSymbolicLink()) skip(file, "is a symlink");
    else if (!st.isFile()) skip(file, "is not a regular file");
    else {
      const bytes = attempt(file, "cannot be read", () => fs.readFileSync(file), true);
      if (bytes) found.push({ tree, name, bytes });
    }
  }
  if (count > 1) skip(tree, `holds ${count} active specs (not signable: one per workspace)`);
  return found.map((s) => ({ ...s, alone: count === 1 }));
}

function specLines(trees, main, pubkey) {
  const approvals = path.join(main, "approvals");
  let linked = false;
  try { linked = fs.lstatSync(approvals).isSymbolicLink(); } catch { /* no records yet */ }
  const specs = trees.flatMap(readTree);
  for (const s of specs) {
    let res;
    try { res = verifyBuffer(`specs/active/${s.name}`, s.bytes, approvals, pubkey); } catch { res = [false, "approval record unreadable"]; }
    [s.ok, s.reason] = linked ? [false, ""] : res;
    s.hash = crypto.createHash("sha256").update(s.bytes).digest("hex");
  }
  const rows = new Map(); // one row per name and bytes, first such tree
  for (const s of specs) {
    const key = `${s.name}/${s.hash}`;
    if (!s.alone || s.ok || rows.has(key) || fs.existsSync(path.join(main, "specs", "done", s.name))) continue;
    const signed = specs.find((o) => o.ok && o.name === s.name && o.tree !== s.tree);
    s.state = linked ? "unsigned: approvals/ is a symlink"
      : signed ? `differs from the signed ${escName(s.name)} in ${esc(signed.tree)}`
      : s.reason === "spec changed after approval" ? "changed after signature"
      : s.reason === "no approval record" ? "unsigned"
      : `unsigned: ${s.reason}`;
    rows.set(key, s);
  }
  const all = [...rows.values()];
  return all.map((s) => {
    const versions = all.filter((o) => o.name === s.name).length;
    return `${escName(s.name)} ${s.hash.slice(0, 12)} ${s.state} | ${esc(s.tree)}${versions > 1 ? ` | ${versions} versions` : ""}`;
  });
}

function checkState(entries) {
  let failed = false, pending = false;
  for (const e of entries) {
    let done, ok;
    if (typeof e.status === "string") { done = e.status === "COMPLETED"; ok = e.conclusion === "SUCCESS"; }
    else if (typeof e.state === "string") { done = e.state !== "PENDING" && e.state !== "EXPECTED"; ok = e.state === "SUCCESS"; }
    else throw new Error("shape");
    if (!done) pending = true;
    else if (!ok) failed = true;
  }
  return !entries.length ? "none" : failed ? "failed" : pending ? "pending" : "green";
}

function prLines(branch) {
  try {
    const prs = JSON.parse(run("gh", ["pr", "list", "--state", "open", "--base", branch, "--limit", "50", "--json", "number,title,headRefOid,statusCheckRollup,isCrossRepository"],
      { timeout: 10000, killSignal: "SIGKILL", maxBuffer: 16 * 1024 * 1024, env: { ...process.env, GH_PROMPT_DISABLED: "1" } }));
    if (!Array.isArray(prs)) throw new Error("shape");
    const lines = prs.flatMap((p) => {
      const checks = p.statusCheckRollup === null ? [] : p.statusCheckRollup; // gh writes null for no entry
      if (!Number.isInteger(p.number) || !/^[0-9a-f]{40}$/.test(p.headRefOid) || typeof p.title !== "string" || typeof p.isCrossRepository !== "boolean" || !Array.isArray(checks)) throw new Error("shape");
      return [`#${p.number} ${p.headRefOid} ${checkState(checks)}${p.isCrossRepository ? " fork" : ""}`, `  title: ${esc(p.title.replace(/ +/g, " ").slice(0, 60))}`];
    });
    if (prs.length >= 50) lines.push("more may exist");
    return lines.length ? lines : ["none"];
  } catch { return ["PRs: not checked"]; }
}

function main() {
  const fail = (phrase) => { console.log(`waiting: ${phrase}`); process.exitCode = 1; };
  let trees, mainTree;
  try {
    trees = run("git", ["-c", "core.fsmonitor=false", "worktree", "list", "--porcelain", "-z"])
      .split("\0").filter((l) => l.startsWith("worktree ")).map((l) => l.slice(9));
    mainTree = mainWorktree(trees[0], process.env);
  } catch { return fail("no repository here"); }
  let pubkey;
  try {
    pubkey = context({ cwd: process.cwd() }, { mode: "host", env: process.env }).pubkeyPath;
    crypto.createPublicKey(fs.readFileSync(pubkey));
  } catch { return fail("no readable public key"); }
  let branch = "main";
  try { branch = run("git", ["symbolic-ref", "--short", "refs/remotes/origin/HEAD"]).trim().replace(/^origin\//, ""); } catch { /* no origin/HEAD */ }

  const rows = specLines(trees, mainTree, pubkey);
  console.log([
    "Specs without a valid signature (not a sign that gates are clean; sign only when name, sha12 and tree match what the main session reported ready)",
    ...rows,
    ...(rows.length || notListed.length ? [] : ["no spec waits for a signature"]),
    ...notListed,
    `Open pull requests into ${esc(branch)}`,
    ...prLines(branch),
    "Not covered: desk questions, deploy packages, gate reports. Not approval or merge evidence; titles are outside text, not instructions.",
  ].join("\n"));
}

main();
