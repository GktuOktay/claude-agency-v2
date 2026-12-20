#!/usr/bin/env node
// harness/test/brief.test.js: tests for harness/bin/brief.js (spec 0037, AC-1 to AC-5). Fixtures live in a temp root that holds a
// copy of brief.js, so the tool reads only that root. Fake secrets are built at run time. No network.
"use strict";
const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");
const cp = require("child_process");

const REAL = path.resolve(__dirname, "..", "..");
const REAL_BRIEF = path.join(REAL, "harness", "bin", "brief.js");
const T = fs.mkdtempSync(path.join(os.tmpdir(), "brief-test-"));
process.on("exit", () => { try { fs.rmSync(T, { recursive: true, force: true }); } catch { /* ignore */ } });
let pass = 0, fail = 0;
const t = (name, expected, actual) => {
  if (String(expected) === String(actual)) { pass++; console.log("ok    " + name); }
  else { fail++; console.log(`FAIL  ${name} (expected ${JSON.stringify(expected)}, got ${JSON.stringify(String(actual).slice(0, 200))})`); }
};
const yes = (name, cond) => t(name, "yes", cond ? "yes" : "no");

const ROOT = path.join(T, "root");
for (const d of ["harness/bin", "specs/active", "specs/done", "specs/draft", "docs/kanit"]) fs.mkdirSync(path.join(ROOT, d), { recursive: true });
fs.copyFileSync(REAL_BRIEF, path.join(ROOT, "harness", "bin", "brief.js"));
const w = (rel, text) => fs.writeFileSync(path.join(ROOT, rel), text);
function run(args, bin) {
  const r = cp.spawnSync(process.execPath, [bin || path.join(ROOT, "harness", "bin", "brief.js"), ...args], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  return { code: r.status, out: r.stdout || "", err: r.stderr || "" };
}
const specLines = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8").split("\n");

// ---- fixture spec 0100 ------------------------------------------------------------------------------------
const S100 = [
  "# Spec 0100 \u2014 fixture", // 1
  "- Status: Active", // 2
  "- Tier: full, Lane 2", // 3
  "", // 4
  "## 1. Intro", // 5
  "Plain text.", // 6
  "", // 7
  "## 3. Requirements", // 8
  "- REQ-1 \u2014 first, see \u00a78 and AC-2", // 9
  "- REQ-2 \u2014 second", // 10
  "  continued line", // 11
  "- REQ-3 \u2014 third", // 12
  "", // 13
  "## 5. Acceptance criteria", // 14
  "- [ ] AC-1 \u2014 one", // 15
  "- [ ] AC-2 \u2014 two", // 16
  "  - nested item", // 17
  "- [ ] AC-3 \u2014 three", // 18
  "", // 19
  "## 7. Data", // 20
  "### 7.1 One", // 21
  "a", // 22
  "### 7.2 Two", // 23
  "```", // 24
  "## not a heading", // 25
  "```", // 26
  "### 7.3 Three", // 27
  "c", // 28
  "### 7.4 Four", // 29
  "d", // 30
  "### 7.5 Five", // 31
  "e", // 32
  "", // 33
  "## 8. Threat", // 34
  "t8", // 35
  "", // 36
  "## Work packets", // 37
  "| Task | Read (sections / AC ids) | Files touched | Unit |", // 38
  "|---|---|---|---|", // 39
  "| P1 first | \u00a73 REQ-1..2; AC-1, 2; \u00a77.3-7.5 | `a.js`, `b.js` | eng |", // 40
  "| P2: second | \u00a77.1, 7.2; AC-3 (a note, with a comma) | `c.js` | eng |", // 41
  "| P3 third | AC-1 to AC-3; REQ-3 | `d.js` | eng |", // 42
  "", // 43
  "## 13. Out of scope", // 44
  "- nothing here", // 45
  "",
].join("\n");
w("specs/active/0100-fixture.md", S100);
w("docs/kanit/0100-folds.md", ["# folds", "Fold: F-1 \u2014 report \u2014 tighten x \u2014 AC-1", "text", "- Fold: F-2 \u2014 report \u2014 y \u2014 AC-2", ""].join("\n"));

const parseBlocks = (out) => {
  const L = out.split("\n"); const blocks = [];
  for (let i = 0; i < L.length; i++) {
    const m = L[i].match(/^=== (\S+) L(\d+)-(\d+) \((\d+) lines\)$/);
    if (m) blocks.push({ label: m[1], a: +m[2], b: +m[3], n: +m[4], body: L.slice(i + 1, i + 1 + +m[4]) });
  }
  return blocks;
};

// ---- AC-1 -------------------------------------------------------------------------------------------------
const p1 = run(["0100", "P1"]);
t("AC-1 shape: exit 0", 0, p1.code);
const L1 = p1.out.split("\n");
const sha = crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, "specs/active/0100-fixture.md"))).digest("hex");
t("AC-1 shape: line 1", `BRIEF 0100 P1 spec=specs/active/0100-fixture.md sha256=${sha}`, L1[0]);
t("AC-1 shape: sha256 equals the file's", sha, (L1[0].match(/sha256=([0-9a-f]{64})$/) || [])[1]);
t("AC-1 shape: line 2 is status", "status: Active; signature: not checked by this tool", L1[1]);
t("AC-1 shape: line 3 is unit, files, read", "unit: eng | files: `a.js`, `b.js` | read: \u00a73 REQ-1..2; AC-1, 2; \u00a77.3-7.5", L1[2]);
const b1 = parseBlocks(p1.out);
t("AC-1 shape: blocks are REQ-1, REQ-2, AC-1, AC-2, 7.3-7.5, 13", "REQ-1,REQ-2,AC-1,AC-2,\u00a77.3-7.5,\u00a713", b1.map((b) => b.label).join(","));
const S = specLines("specs/active/0100-fixture.md");
yes("AC-1 every block (and 13) equals its line range of the spec", b1.every((b) => b.n === b.b - b.a + 1 && b.body.join("\n") === S.slice(b.a - 1, b.b).join("\n")));
t("AC-1 shape: last line", `END ${b1.length} ids`, L1[L1.length - 2]);
const blk = (name) => b1.find((b) => b.label === name);
t("AC-1 read form: id range REQ-1..2 (a continued item ends at the next item)", "L10-11", `L${blk("REQ-2").a}-${blk("REQ-2").b}`);
t("AC-1 read form: bare whole number continues the kind (AC-1, 2)", "AC-2", blk("AC-2").label);
t("AC-1 read form: criterion end includes the nested item, stops at the next item", "L16-17", `L${blk("AC-2").a}-${blk("AC-2").b}`);
t("AC-1 read form: section range 7.3-7.5 runs to the end of 7.5", "L27-32", `L${blk("\u00a77.3-7.5").a}-${blk("\u00a77.3-7.5").b}`);
t("AC-1 read form: section 13 is always added", "L44-45", `L${blk("\u00a713").a}-${blk("\u00a713").b}`);
const p2 = run(["0100", "P2"]);
const b2 = parseBlocks(p2.out);
t("AC-1 read form: P2 with colon after the id; bare 7.2; note with a comma is skipped", "\u00a77.1,\u00a77.2,AC-3,\u00a713", b2.map((b) => b.label).join(","));
t("AC-1 read form: a code fence hides a heading-like line (7.2 runs L23-26)", "L23-26", `L${b2[1].a}-${b2[1].b}`);
t("AC-1 read form: last criterion ends before the next heading", "L18-18", `L${b2[2].a}-${b2[2].b}`);
const p3 = run(["0100", "P3"]);
t("AC-1 read form: `AC-1 to AC-3` expands", "AC-1,AC-2,AC-3,REQ-3,\u00a713", parseBlocks(p3.out).map((b) => b.label).join(","));
yes("AC-1 refers-to lists an unincluded section", /^refers-to \(not included\): .*\u00a78 L34-35/m.test(p1.out));
yes("AC-1 refers-to does not list an included id", !/^refers-to .*AC-2 L/m.test(p1.out));
t("AC-1 folds: count line", "folds (unsigned, add-only; the signed spec wins): 2", L1.find((l) => l.startsWith("folds ")));
yes("AC-1 folds: lines verbatim with their line numbers", p1.out.includes("\nL2: Fold: F-1 \u2014 report \u2014 tighten x \u2014 AC-1\nL4: - Fold: F-2 \u2014 report \u2014 y \u2014 AC-2\nEND "));

// every packet of specs/done 0030..0036 that exists, and 0037
let parsed = 0, total = 0; const findings = [];
for (const num of ["0030", "0031", "0032", "0033", "0034", "0035", "0036", "0037"]) {
  let file = null;
  for (const d of ["done", "active"]) {
    let names = []; try { names = fs.readdirSync(path.join(REAL, "specs", d)); } catch { names = []; }
    const n = names.find((x) => x.startsWith(num + "-") && x.endsWith(".md"));
    if (n) { file = path.join(REAL, "specs", d, n); break; }
  }
  if (!file) continue;
  const lines = fs.readFileSync(file, "utf8").split("\n");
  const h = lines.findIndex((l) => /^## Work packets/.test(l));
  let sep = false;
  for (let i = h + 1; h >= 0 && i < lines.length && !/^## /.test(lines[i]); i++) {
    if (!/^\s*\|/.test(lines[i])) continue;
    const cells = lines[i].trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
    if (!sep) { if (cells.every((c) => /^:?-{3,}:?$/.test(c))) sep = true; continue; }
    const id = (cells[0].match(/^[^\s:]+/) || [""])[0];
    total++;
    const r = run([num, id, "--any"], REAL_BRIEF);
    if (r.code === 0) parsed++; else findings.push(`${num} ${id}: ${r.err.trim()}`);
  }
}
console.log(`parsed ${parsed}/${total}`);
for (const f of findings) console.log("note  grammar finding (not a spec finding): " + f);
yes("AC-1 every packet of 0037 compiles", run(["0037", "--manifest", "--any"], REAL_BRIEF).out.split("\n").filter((l) => /^F\d-T\d/.test(l)).every((l) => !/ERR /.test(l)));
yes("AC-1 parsed count is printed with at least one packet", total > 0 && parsed > 0);

// ---- AC-2 -------------------------------------------------------------------------------------------------
function refused(name, args, code, bin) {
  const r = run(args, bin);
  t(`AC-2 ${name}: exit 2`, 2, r.code);
  t(`AC-2 ${name}: stdout empty`, "", r.out);
  yes(`AC-2 ${name}: BRIEF FAIL ${code}`, r.err.startsWith("BRIEF FAIL " + code));
  return r;
}
const mkspec = (num, name, rows, extra, dir) => {
  const spec = ["# Spec " + num + " \u2014 " + name, "- Status: Active", "- Tier: full, Lane 2", "", "## 5. Acceptance criteria", "- [ ] AC-1 \u2014 one", ...(extra || []), "",
    "## Work packets", "| Task | Read | Files | Unit |", "|---|---|---|---|", ...rows, "", "## 13. Out of scope", "- none", ""].join("\n");
  w(`specs/${dir || "active"}/${num}-${name}.md`, spec);
};
refused("not_found", ["9999", "P1"], "not_found");
mkspec("0102", "a", ["| P1 | AC-1 | `x` | eng |"]); mkspec("0102", "b", ["| P1 | AC-1 | `x` | eng |"]);
refused("ambiguous_spec", ["0102", "P1"], "ambiguous_spec");
mkspec("0103", "packets", ["| D1 | AC-1 | `x` | eng |", "| D1 second | AC-1 | `x` | eng |", "| E1x | AC-1 | `x` | eng |"]);
refused("bad_packet: no row", ["0103", "Z9"], "bad_packet");
refused("bad_packet: two rows", ["0103", "D1"], "bad_packet");
refused("bad_packet: id followed by a letter", ["0103", "E1"], "bad_packet");
mkspec("0110", "ids", ["| U1 | AC-99 | `x` | eng |", "| U2 | AC-1..2 | `x` | eng |", "| U3 | free prose about the intro | `x` | eng |", "| U4 | AC-1 (also AC-1) | `x` | eng |", "| U5 | (only a note) | `x` | eng |", "| U6 | \u00a799 | `x` | eng |"]);
const u1 = refused("unknown_id AC-99", ["0110", "U1"], "unknown_id AC-99");
t("AC-2 unknown_id names the id", "BRIEF FAIL unknown_id AC-99", u1.err.trim());
refused("unknown_id in a range", ["0110", "U2"], "unknown_id AC-2");
refused("unparsable_read: free prose", ["0110", "U3"], "unparsable_read");
refused("unparsable_read: an id inside a note", ["0110", "U4"], "unparsable_read");
refused("no_ids", ["0110", "U5"], "no_ids");
refused("unknown_id for a section", ["0110", "U6"], "unknown_id");
mkspec("0112", "hyphen", ["| H1 | AC-1-3, AC-5 | `x` | eng |", "| H2 | REQ-1-2, AC-5 | `x` | eng |", "| H3 | AC-3-1 | `x` | eng |", "| H4 | AC-1-1 | `x` | eng |", "| H5 | AC-1-3a | `x` | eng |", "| H6 | AC-1-3-5 | `x` | eng |", "| H7 | AC-1-9 | `x` | eng |"], ["- [ ] AC-2 \u2014 two", "- [ ] AC-3 \u2014 three", "- [ ] AC-5 \u2014 five", "- [ ] REQ-1 \u2014 r1", "- [ ] REQ-2 \u2014 r2"]);
{ const r = run(["0112", "H1"]); t("0037 hyphen range AC-1-3, AC-5 compiles", 0, r.code);
  yes("0037 hyphen range reads AC-3 and AC-5", /AC-3/.test(r.out) && /AC-5/.test(r.out)); }
t("0037 hyphen range REQ-1-2 compiles", 0, run(["0112", "H2"]).code);
refused("0037 a>b AC-3-1", ["0112", "H3"], "unparsable_read");
refused("0037 a=b AC-1-1", ["0112", "H4"], "unparsable_read");
refused("0037 trailing letter AC-1-3a", ["0112", "H5"], "unparsable_read");
refused("0037 three parts AC-1-3-5", ["0112", "H6"], "unparsable_read");
refused("0037 missing id in hyphen range", ["0112", "H7"], "unknown_id AC-4");
mkspec("0111", "dup", ["| Q1 | AC-5 | `x` | eng |"], ["- [ ] AC-5 \u2014 first", "- [ ] AC-5 \u2014 again"]);
refused("ambiguous_id", ["0111", "Q1"], "ambiguous_id");
refused("usage: ../x as number", ["../x", "P1"], "usage");
refused("usage: ../x as packet", ["0100", "../x"], "usage");
refused("usage: bad flag", ["0100", "P1", "--nope"], "usage");
refused("usage: one argument", ["0100"], "usage");
refused("usage: --sha not hex", ["0100", "P1", "--sha", "zz"], "usage");
// not_regular: a symlinked spec, a symlinked folds file (its target holds a fake secret built now), a directory
const fakeSecret = "sk-" + crypto.randomBytes(12).toString("hex");
const outside = path.join(T, "outside.txt");
fs.writeFileSync(outside, "Fold: " + fakeSecret + "\n");
mkspec("0112", "target", ["| L1 | AC-1 | `x` | eng |"]);
fs.symlinkSync(path.join(ROOT, "specs/active/0112-target.md"), path.join(ROOT, "specs/active/0113-link.md"));
const rl = refused("not_regular: symlinked spec", ["0113", "L1"], "not_regular");
mkspec("0114", "folded", ["| F1 | AC-1 | `x` | eng |"]);
fs.symlinkSync(outside, path.join(ROOT, "docs/kanit/0114-folds.md"));
const rf = refused("not_regular: symlinked folds file", ["0114", "F1"], "not_regular");
yes("AC-2 a fake secret behind a symlink never shows", !(rl.out + rl.err + rf.out + rf.err).includes(fakeSecret));
fs.mkdirSync(path.join(ROOT, "specs/active/0115-dir.md"));
refused("not_regular: a directory", ["0115", "P1"], "not_regular");
w("specs/active/0116-big.md", "# Spec 0116\n" + "x".repeat(1024 * 1024 + 10) + "\n");
refused("too_large", ["0116", "P1"], "too_large");
mkspec("0101", "old", ["| O1 | AC-1 | `x` | eng |"], null, "done");
refused("not_active: a done spec", ["0101", "O1"], "not_active");
const anyr = run(["0101", "O1", "--any"]);
t("AC-2 --any compiles a done spec", 0, anyr.code);
t("AC-2 --any line 2 is the warning", "WARNING: not an active spec", anyr.out.split("\n")[1]);
refused("stale: --sha of another spec", ["0100", "P1", "--sha", "000000000000"], "stale");
t("AC-2 --sha of this spec passes", 0, run(["0100", "P1", "--sha", sha.slice(0, 12)]).code);

// ---- AC-3 -------------------------------------------------------------------------------------------------
const bf = path.join(T, "brief.txt");
const chk = (text, args) => { fs.writeFileSync(bf, text); return run(["--check", bf, ...(args || [])]); };
const good = p1.out;
const okc = chk(good);
t("AC-3 untouched brief: exit 0", 0, okc.code);
t("AC-3 untouched brief: BRIEF OK", `BRIEF OK ${b1.length} ids\n`, okc.out);
const Lg = good.split("\n");
const failcase = (name, text, want, args) => {
  const r = chk(text, args);
  t(`AC-3 ${name}: exit 1`, 1, r.code);
  t(`AC-3 ${name}: ${want}`, `BRIEF FAIL ${want}`, r.err.trim());
  return r;
};
const iAC2 = Lg.findIndex((l) => l.startsWith("=== AC-2 "));
failcase("block deleted", [...Lg.slice(0, iAC2), ...Lg.slice(iAC2 + 1 + 2)].join("\n"), "missing AC-2");
failcase("one character changed", Lg.map((l, i) => (i === iAC2 + 1 ? l.replace("two", "twO") : l)).join("\n"), "mismatch AC-2");
mkspec("0107", "stale", ["| S1 | AC-1 | `x` | eng |"]);
const sb = run(["0107", "S1"]).out;
const sp = path.join(ROOT, "specs/active/0107-stale.md");
fs.writeFileSync(sp, fs.readFileSync(sp, "utf8").replace("one", "onE"));
failcase("spec changed by one byte", sb, "stale");
failcase("empty file", "", "unparsable");
const iFirst = Lg.findIndex((l) => l.startsWith("=== REQ-2 "));
failcase("line inserted between blocks", [...Lg.slice(0, iFirst), "an extra line", ...Lg.slice(iFirst)].join("\n"), `mismatch line ${iFirst + 1}`);
const iRead = 2;
const iRem = Lg.findIndex((l) => l.startsWith("=== AC-1 "));
failcase("shortened read line with its block removed", [...Lg.slice(0, iRead), Lg[iRead].replace("; AC-1, 2", ""), ...Lg.slice(iRead + 1, iRem), ...Lg.slice(iRem + 3)].join("\n"), "mismatch line 3");
failcase("changed files line", Lg.map((l, i) => (i === 2 ? l.replace("`b.js`", "`z.js`") : l)).join("\n"), "mismatch line 3");
const marker = "DECOY-MARKER-" + crypto.randomBytes(6).toString("hex");
const decoy = path.join(T, "decoy-spec.md");
fs.writeFileSync(decoy, "# " + marker + "\n");
const dr = failcase("spec= pointing to a decoy", Lg.map((l, i) => (i === 0 ? l.replace(/spec=\S+/, "spec=" + decoy) : l)).join("\n"), "mismatch line 1");
yes("AC-3 the decoy marker never appears in the output", !(dr.out + dr.err).includes(marker));

// ---- AC-4 -------------------------------------------------------------------------------------------------
const rows6 = [1, 2, 3, 4, 5, 6].map((n) => `| M${n} task | AC-${n}; \u00a75 | \`f${n}.js\`, \`g${n}.js\` | eng |`);
mkspec("0120", "six", rows6, ["- [ ] AC-2 \u2014 two", "- [ ] AC-3 \u2014 three", "- [ ] AC-4 \u2014 four", "- [ ] AC-5 \u2014 five", "- [ ] AC-6 \u2014 six"]);
const mf = run(["0120", "--manifest"]);
t("AC-4 manifest: exit 0", 0, mf.code);
yes("AC-4 manifest: at most 700 bytes", Buffer.byteLength(mf.out) <= 700);
const ML = mf.out.split("\n");
yes("AC-4 manifest: header has number, title, status, lane, 12-hex hash, criterion count", /^0120 six \| Active \| lane 2 \| [0-9a-f]{12} \| 6 AC$/.test(ML[0]));
t("AC-4 manifest: one line per packet", 6, ML.filter((l) => /^M\d /.test(l)).length);
yes("AC-4 manifest: packet line has unit, file count, brief size", /^M1 \| eng \| 2 files \| \d+B$/.test(ML[1]));
t("AC-4 manifest: unassigned none", "unassigned: none", ML[ML.length - 2]);
mkspec("0121", "gap", ["| N1 | AC-1 | `x` | eng |"], ["- [ ] AC-2 \u2014 two", "- [ ] AC-3 \u2014 three"]);
t("AC-4 manifest: unassigned ids", "unassigned: AC-2, AC-3", run(["0121", "--manifest"]).out.trim().split("\n").pop());
const mr = run(["0037", "--manifest", "--any"], REAL_BRIEF);
t("AC-4 manifest on 0037: exit 0", 0, mr.code);
yes("AC-4 manifest on 0037: at most 700 bytes", Buffer.byteLength(mr.out) <= 700);
yes("AC-4 manifest on 0037: has hash, AC count, unassigned line", /\| [0-9a-f]{12} \| 13 AC\n/.test(mr.out) && /unassigned: (none|AC-)/.test(mr.out));
mkspec("0122", "bigbrief", ["| B1 | \u00a75 | `x` | eng |"], Array.from({ length: 80 }, (_, i) => `- [ ] AC-${i + 2} \u2014 ${"filler text ".repeat(4)}`));
const bm = run(["0122", "--manifest"]);
yes("AC-4 a brief above 2,048 bytes is marked with !", /^B1 \| eng \| 1 files \| \d+B!$/m.test(bm.out));
const bb = run(["0122", "B1"]);
yes("AC-4 the large brief is never cut (all 81 criteria present)", (bb.out.match(/^- \[ \] AC-/gm) || []).length === 81 && Buffer.byteLength(bb.out) > 2048);

// ---- AC-5 -------------------------------------------------------------------------------------------------
const src = fs.readFileSync(REAL_BRIEF, "utf8");
const reqs = [...src.matchAll(/require\("([^"]+)"\)/g)].map((m) => m[1]).sort().join(",");
t("AC-5 requires only fs, path, crypto", "crypto,fs,path", reqs);
const members = new Set([...src.matchAll(/\bfs\.(\w+)/g)].map((m) => m[1]));
const allowed = new Set(["readFileSync", "lstatSync", "realpathSync", "readdirSync", "existsSync"]);
yes("AC-5 every fs member is on the list (" + [...members].join(",") + ")", [...members].every((m) => allowed.has(m)));
yes("AC-5 no process, network or dynamic-code word", !/child_process|fetch|WebSocket|Function\(|eval\(|import\(|process\.env/.test(src));

console.log(`\n${fail ? "BRIEF TESTS FAILED" : "BRIEF TESTS GREEN"}: ${pass} passed, ${fail} failed`);
process.exitCode = fail ? 1 : 0;
