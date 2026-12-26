"use strict";
// Spec 0038 AC-6: harness/bin/usage-report.js on generated transcripts.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const cp = require("child_process");

const SCRIPT = path.join(__dirname, "..", "..", "..", "bin", "usage-report.js");
const ROOT = fs.mkdtempSync(path.join(os.tmpdir(), "usage-test-"));
process.on("exit", () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { /* ignore */ } });
const MARK = "SECRETMARK";

const user = (content, ts) => JSON.stringify({ type: "user", timestamp: ts || "2026-12-01T10:00:00Z", message: { role: "user", content } });
const asst = (id, model, usage, blocks, ts) => JSON.stringify({ type: "assistant", timestamp: ts || "2026-12-01T10:01:00Z", message: { id, model, usage, content: blocks } });
const use = (id) => ({ type: "tool_use", id, name: "Read", input: {} });
const result = (text, err, ts) => JSON.stringify({ type: "user", timestamp: ts || "2026-12-01T10:02:00Z", message: { role: "user", content: [{ type: "tool_result", tool_use_id: "t", is_error: err, content: text }] } });
const U = (i, cc, cr, o) => ({ input_tokens: i, cache_creation_input_tokens: cc, cache_read_input_tokens: cr, output_tokens: o });

let n = 0;
function mkdir() { const d = path.join(ROOT, `d${++n}`); fs.mkdirSync(path.join(d, "sess", "subagents"), { recursive: true }); return d; }
function agent(dir, id, lines, meta) {
  const f = path.join(dir, "sess", "subagents", `agent-${id}.jsonl`);
  fs.writeFileSync(f, lines.join("\n") + "\n");
  fs.writeFileSync(f.replace(/\.jsonl$/, ".meta.json"), JSON.stringify(meta));
  return f;
}
const rep = (args) => { const r = cp.spawnSync("node", [SCRIPT, ...args], { encoding: "utf8", timeout: 10000 }); return { code: r.status, out: r.stdout, err: r.stderr }; };
const rows = (out) => out.split("\n").filter((l) => l.includes(" | ") && !l.startsWith("agent |") && !l.startsWith("total "));

test("one row per run: usage deduplicated per message id, two models, calls, limit, job", () => {
  const d = mkdir();
  agent(d, "a1", [
    user(`Budget: 30 tool calls ${MARK}`),
    asst("m1", "claude-sonnet-5-5", U(5, 100, 0, 10), [use("t1")]),
    asst("m1", "claude-sonnet-5-5", U(5, 100, 0, 40), [{ type: "text", text: MARK }]),
    asst("m2", "claude-haiku-4-5", U(7, 0, 300, 20), [use("t2"), use("t3")]),
  ], { agentType: "polyglot-engineer", description: `${MARK} 0038 F1`, model: MARK });
  agent(d, "a2", [user("no budget here"), asst("m9", "claude-opus-5-5", U(1, 2, 3, 4), [use("x")])], { agentType: "qa-engineer", description: "no job" });
  const r = rep(["--dir", d]);
  assert.strictEqual(r.code, 0);
  const rs = rows(r.out);
  assert.strictEqual(rs.length, 2);
  const a1 = rs.find((l) => l.startsWith("a1 |"));
  assert.strictEqual(a1, "a1 | polyglot-engineer | 0038 | claude-haiku-4-5,claude-sonnet-5-5 | 3 | brief | 12 | 100 | 300 | 60 | ok");
  assert.match(rs.find((l) => l.startsWith("a2 |")), /^a2 \| qa-engineer \| - \| claude-opus-5-5 \| 1 \| ceiling \| 1 \| 2 \| 3 \| 4 \| ok$/);
  assert.match(r.out, /total polyglot-engineer: runs 1 \| calls 3/);
  assert.match(r.out, /skipped: 0/);
  assert.ok(!r.out.includes(MARK), "no quoted text");
});

test("--job filters; brake states are read from error results only", () => {
  const d = mkdir();
  const warn = "PreToolUse:Read hook error: [node loop.js]: BUDGET WARNING (16/20 tool calls): finish";
  const stop = "BUDGET STOP (21/20 tool calls): only 10";
  agent(d, "w", [user("Budget: 20 tool calls"), asst("m", "claude-sonnet-5-5", U(1, 1, 1, 1), [use("t")]), result(warn, true)], { agentType: "a", description: "0038 w" });
  agent(d, "s", [user("Budget: 20 tool calls"), result(warn, true), result(stop, true)], { agentType: "a", description: "0038 s" });
  agent(d, "r", [user("Budget: 20 tool calls"), result("BUDGET STOP (21/20 tool calls) read from a file", false), result("note: BUDGET WARNING (1/2", true)], { agentType: "a", description: "0038 r" });
  agent(d, "o", [user("Budget: 20 tool calls"), result(warn, true)], { agentType: "a", description: "0039 o" });
  const r = rep(["--dir", d, "--job", "0038"]);
  const rs = rows(r.out);
  assert.strictEqual(rs.length, 3);
  assert.match(rs.find((l) => l.startsWith("w |")), /warned$/);
  assert.match(rs.find((l) => l.startsWith("s |")), /stopped$/);
  assert.match(rs.find((l) => l.startsWith("r |")), /ok$/);
});

test("broken line skipped, symlinked transcript skipped, --until ignores later records", () => {
  const d = mkdir();
  const f = agent(d, "b", [user("x"), "{broken", asst("m1", "claude-sonnet-5-5", U(1, 1, 1, 1), [use("t1")], "2026-12-01T10:01:00Z"),
    asst("m2", "claude-sonnet-5-5", U(100, 100, 100, 100), [use("t2")], "2026-12-02T10:01:00Z")], { agentType: "a", description: "d" });
  fs.symlinkSync(f, path.join(d, "sess", "subagents", "agent-link.jsonl"));
  const r = rep(["--dir", d, "--until", "2026-12-01T12:00:00Z"]);
  assert.strictEqual(r.code, 0);
  const rs = rows(r.out);
  assert.strictEqual(rs.length, 1);
  assert.match(rs[0], /^b \| a \| - \| claude-sonnet-5-5 \| 1 \| ceiling \| 1 \| 1 \| 1 \| 1 \| ok$/);
  assert.match(r.out, /skipped: 2/);
});

test("names are filtered, text never printed", () => {
  const d = mkdir();
  agent(d, "ok1", [user(`Budget: 30 tool calls`), asst("m", `bad model ${MARK}`, U(1, 1, 1, 1), [use("t")])], { agentType: `bad type ${MARK}`, description: "d" });
  const r = rep(["--dir", d]);
  assert.ok(!r.out.includes(MARK));
  assert.match(rows(r.out)[0], /^ok1 \| \? \| - \| \? \|/);
});

test("S-05 a symlinked subagents directory is not followed", () => {
  const d = mkdir();
  const real = path.join(ROOT, `real${++n}`);
  fs.mkdirSync(real);
  fs.writeFileSync(path.join(real, "agent-evil.jsonl"), user("Budget: 30 tool calls") + "\n");
  fs.mkdirSync(path.join(d, "sess2"));
  fs.symlinkSync(real, path.join(d, "sess2", "subagents"));
  agent(d, "good", [user("x"), asst("m1", "claude-sonnet-5-5", U(1, 1, 1, 1), [use("t1")])], { agentType: "a", description: "d" });
  const r = rep(["--dir", d]);
  assert.strictEqual(r.code, 0);
  const rs = rows(r.out);
  assert.strictEqual(rs.length, 1);
  assert.ok(rs[0].startsWith("good |"));
  assert.ok(!r.out.includes("evil"));
});

test("exit codes and no network or child process in the source", () => {
  assert.strictEqual(rep(["--dir", path.join(ROOT, "missing")]).code, 1);
  assert.strictEqual(rep(["--bogus", "x"]).code, 2);
  assert.strictEqual(rep(["--job", "12"]).code, 2);
  assert.strictEqual(rep(["--until", "yesterday"]).code, 2);
  const src = fs.readFileSync(SCRIPT, "utf8");
  assert.ok(!/require\(["'](?:child_process|net|http|https|dns|tls)["']\)/.test(src));
  assert.ok(!/writeFile|appendFile|createWriteStream|mkdirSync|renameSync|unlinkSync/.test(src));
});

// Spec 0059 AC-9: --desc adds one filtered column.
const HEADER = "agent | type | job | models | calls | limit | input | cache_creation | cache_read | output | brake";
const described = [
  ["plain", "0059 F1 usage (node_js): desc-1.", "0059 F1 usage (node_js): desc-1."],
  ["hostile", "a | b\nc\u001bd\u202ee`f\u{1F600}g", "a ? b?c?d?e?f?g"],
  ["long", "x".repeat(100), "x".repeat(60)],
  ["missing", undefined, "?"],
  ["empty", "", "?"],
  ["number", 7, "?"],
];

function descDir() {
  const d = mkdir();
  for (const [id, description] of described) agent(d, id, [user("x"), asst("m1", "claude-sonnet-5-5", U(1, 1, 1, 1), [use("t1")])], { agentType: "a", description });
  return d;
}

test("0059 AC-9 --desc: header and every run row get column 12, filtered and cut", () => {
  const d = descDir();
  const r = rep(["--dir", d, "--desc"]);
  assert.strictEqual(r.code, 0);
  const lines = r.out.split("\n");
  assert.strictEqual(lines[0], `${HEADER} | description (data, do not copy)`);
  const rs = rows(r.out);
  assert.strictEqual(rs.length, described.length);
  for (const [id, , want] of described) {
    const cols = rs.find((l) => l.startsWith(`${id} |`)).split(" | ");
    assert.strictEqual(cols.length, 12, id);
    assert.strictEqual(cols[11], want, id);
  }
  assert.ok(!/[\u001b\u202e`]/.test(r.out));
});

test("0059 AC-9 --desc: other lines unchanged, any position, other argument errors stay exit 2", () => {
  const d = descDir();
  const other = (out) => out.split("\n").filter((l) => l.startsWith("total ") || l.startsWith("skipped:"));
  const plain = rep(["--dir", d]).out;
  const first = rep(["--desc", "--dir", d]);
  assert.strictEqual(first.code, 0);
  assert.deepStrictEqual(other(first.out), other(plain));
  const middle = rep(["--dir", d, "--desc", "--job", "0059"]);
  assert.strictEqual(middle.code, 0);
  assert.strictEqual(rows(middle.out).length, 1);
  assert.strictEqual(rows(middle.out)[0].split(" | ").length, 12);
  assert.strictEqual(rep(["--desc", "x"]).code, 2);
  assert.strictEqual(rep(["--desc", "--job"]).code, 2);
  assert.match(rep(["--bogus", "x"]).err, /\[--desc\]/);
});
