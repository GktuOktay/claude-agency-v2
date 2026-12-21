"use strict";
// Spec 0038 AC-1..AC-5, AC-7: budget brake and model floor of harness/loop.js, run as a process with a payload on stdin.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const cp = require("child_process");

const LOOP = path.join(__dirname, "..", "..", "..", "loop.js");
const loop = require(LOOP);
const ROOT = fs.mkdtempSync(path.join(os.tmpdir(), "budget-test-"));
process.on("exit", () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { /* ignore */ } });
const STATE = path.join(ROOT, "state");
const PROJ = path.join(ROOT, "proj");
const REPO = path.join(ROOT, "repo");
const SCRATCH = path.join(ROOT, "scratch");
for (const d of [STATE, PROJ, REPO, SCRATCH]) fs.mkdirSync(d, { recursive: true });

let uniq = 0;
const u = () => ++uniq;

function world(brief, agents = ["A"]) {
  const sid = `s${u()}`;
  const dir = path.join(PROJ, sid, "subagents");
  fs.mkdirSync(dir, { recursive: true });
  for (const a of agents) {
    const rec = { type: "user", message: { role: "user", content: brief } };
    fs.writeFileSync(path.join(dir, `agent-${a}.jsonl`), JSON.stringify(rec) + "\n");
  }
  return sid;
}
function payload(sid, tool, input, agent) {
  const p = { session_id: sid, transcript_path: path.join(PROJ, `${sid}.jsonl`), cwd: REPO, scratchpad_dir: SCRATCH, tool_name: tool, tool_input: input };
  if (agent !== null) p.agent_id = agent === undefined ? "A" : agent;
  return p;
}
function run(p, env = {}, stdin) {
  const r = cp.spawnSync("node", [LOOP], { input: stdin === undefined ? JSON.stringify(p) : stdin, env: { ...process.env, COMPANY_LOOP_DIR: STATE, ...env }, encoding: "utf8", timeout: 5000 });
  return { code: r.status, err: r.stderr };
}
const hook = (sid, tool, input, agent, env) => run(payload(sid, tool, input, agent), env);
const bash = (sid, agent) => hook(sid, "Bash", { command: `c${u()}` }, agent);
const read = (sid, agent) => hook(sid, "Read", { file_path: `/x/${u()}` }, agent);
const edit = (sid, file, agent) => hook(sid, "Edit", { file_path: file || path.join(REPO, `f${u()}`), new_string: `n${u()}` }, agent);
const many = (n, fn) => { for (let i = 0; i < n; i++) { const r = fn(); assert.strictEqual(r.code, 0, `call ${i + 1} should pass: ${r.err}`); } };

test("AC-1 agents are counted apart; main session and save calls are not counted", () => {
  const sid = world("Budget: 20 tool calls", ["A", "B"]);
  many(15, () => bash(sid, "A"));
  many(15, () => bash(sid, "B"));
  many(30, () => bash(sid, null));
  many(30, () => hook(sid, "mcp__desk__save_work_summary", { s: `s${u()}` }, "A"));
  const w = read(sid, "A");
  assert.strictEqual(w.code, 2);
  assert.match(w.err, /BUDGET WARNING \(16\/20 tool calls\)/);
});

test("AC-1 refused calls are not counted", () => {
  const sid = world("Budget: 20 tool calls");
  many(15, () => bash(sid));
  const call = { file_path: "/x/same" };
  assert.strictEqual(hook(sid, "Read", call).code, 2);
  assert.strictEqual(hook(sid, "Read", call).code, 0);
  many(4, () => bash(sid)); // calls 17..20
  const s = bash(sid);
  assert.strictEqual(s.code, 2);
  assert.match(s.err, /BUDGET STOP \(21\/20 tool calls\)/);
});

test("AC-1 five processes at once leave a count of 5", async () => {
  const sid = world("Budget: 20 tool calls");
  await Promise.all([1, 2, 3, 4, 5].map((i) => new Promise((res) => {
    const c = cp.spawn("node", [LOOP], { env: { ...process.env, COMPANY_LOOP_DIR: STATE } });
    c.on("close", res);
    c.stdin.end(JSON.stringify(payload(sid, "Bash", { command: `par${i}` })));
  })));
  many(10, () => bash(sid)); // 15 in total
  assert.strictEqual(read(sid).code, 2, "call 16 must get the warning");
});

test("AC-2 warning once at call 16", () => {
  const sid = world("Budget: 20 tool calls");
  many(15, () => bash(sid));
  const call = { file_path: "/x/w" };
  const r = hook(sid, "Read", call);
  assert.strictEqual(r.code, 2);
  assert.match(r.err, /^BUDGET WARNING \(16\/20 tool calls\): finish the current edit and its check, then report done and left\. This call was not run; repeat it only if you need it to finish\./);
  assert.strictEqual(hook(sid, "Read", call).code, 0);
  many(3, () => bash(sid));
});

test("AC-2 edits at 16 and 17 pass, the next other call gets the warning, no second warning", () => {
  const sid = world("Budget: 20 tool calls");
  many(15, () => bash(sid));
  many(2, () => edit(sid));
  const w = bash(sid);
  assert.strictEqual(w.code, 2);
  assert.match(w.err, /BUDGET WARNING \(18\/20/);
  const again = { command: "again" };
  assert.strictEqual(hook(sid, "Bash", again).code, 0);
  many(2, () => bash(sid)); // 19, 20
});

test("AC-3 call 21 is refused for Read, Bash, Grep and Agent, also after edits without a warning", () => {
  const sid = world("Budget: 20 tool calls");
  many(15, () => bash(sid));
  many(5, () => edit(sid));
  for (const [t, i] of [["Read", { file_path: "/a" }], ["Bash", { command: "a" }], ["Grep", { pattern: "a" }], ["Agent", { subagent_type: "ux-writer", prompt: "a" }]]) {
    const r = hook(sid, t, i);
    assert.strictEqual(r.code, 2, t);
    assert.match(r.err, /BUDGET STOP \(21\/20 tool calls\): only 10 more file edits and saving state are open\. Report done, left and any check not run; a review is INCOMPLETE, not PASS; a fresh agent continues\./);
  }
  many(10, () => edit(sid));
  assert.strictEqual(edit(sid).code, 2, "the 11th edit is refused");
  assert.strictEqual(hook(sid, "SubagentHandback", { message: "m" }).code, 0);
});

test("AC-3 30 save calls pass past the limit, the 31st is refused; a refused call uses no allowance", () => {
  const sid = world("Budget: 20 tool calls");
  many(15, () => bash(sid));
  many(5, () => edit(sid));
  assert.strictEqual(bash(sid).code, 2);
  assert.strictEqual(bash(sid).code, 2);
  many(10, () => edit(sid)); // all 10 edits still open
  many(20, () => hook(sid, "mcp__desk__update_issue", { s: `s${u()}` }));
  many(10, () => hook(sid, "Write", { file_path: path.join(SCRATCH, `n${u()}.md`), content: `c${u()}` }));
  const r = hook(sid, "Edit", { file_path: path.join(REPO, "STATE.md"), new_string: `x${u()}` });
  assert.strictEqual(r.code, 2, "31st save call");
  assert.strictEqual(hook(sid, "SubagentHandback", { message: "m" }).code, 0);
});

test("AC-3 scratchpad escapes are not save calls; brake state files are never editable", () => {
  const sid = world("Budget: 20 tool calls");
  many(15, () => bash(sid));
  assert.strictEqual(edit(sid, path.join(REPO, "STATE.md")).code, 0, "STATE.md is a save call");
  many(5, () => edit(sid));
  many(10, () => edit(sid));
  assert.strictEqual(edit(sid, path.join(SCRATCH, "ok.md")).code, 0, "real scratchpad file is a save call");
  assert.strictEqual(edit(sid, path.join(SCRATCH, "..", "..", "repo", "x")).code, 2, "dotdot escape");
  fs.symlinkSync(REPO, path.join(SCRATCH, "link"));
  assert.strictEqual(edit(sid, path.join(SCRATCH, "link", "y")).code, 2, "symlink escape");
  const names = fs.readdirSync(STATE).filter((n) => n.startsWith("company-budget-"));
  assert.ok(names.length > 0);
  const fresh = world("Budget: 20 tool calls");
  assert.strictEqual(edit(fresh, path.join(STATE, names[0])).code, 2, "state file at count 0");
});

test("AC-4 brief reader", () => {
  const f = (text) => { const p = path.join(ROOT, `r${u()}.jsonl`); fs.writeFileSync(p, text); return p; };
  const rec = (c) => JSON.stringify({ type: "user", message: { role: "user", content: c } }) + "\n";
  const lim = (p) => loop.limitFrom(loop.readBrief(p).n);
  assert.strictEqual(lim(f(rec("Budget: 20 tool calls"))), 20);
  assert.strictEqual(lim(f(rec("x\nBudget: 1 tool calls"))), 20);
  assert.strictEqual(lim(f(rec("x\n- Budget: 40 tool calls; y"))), 40);
  assert.strictEqual(lim(f(rec("Intro. Budget: 30 tool calls"))), 30);
  assert.strictEqual(lim(f(rec("Budget: 500 tool calls"))), loop.CEILING);
  assert.strictEqual(lim(f(rec("see Budget: 40 tool calls here"))), loop.CEILING, "mid-sentence");
  assert.strictEqual(lim(f(rec("no number"))), loop.CEILING);
  assert.strictEqual(lim(f(rec("Budget: 30 tool calls\nBudget: 50 tool calls"))), 50, "last valid one");
  assert.strictEqual(lim(f(rec("Budget: 30 tool calls") + rec("Budget: 25 tool calls"))), 30, "later record ignored");
  assert.strictEqual(lim(f("{not json\n")), loop.CEILING);
  assert.strictEqual(lim(f(rec("Budget: 30 tool calls".padEnd(300 * 1024, " ")))), loop.CEILING, "first record above 256 KB");
  assert.strictEqual(lim(path.join(ROOT, "missing.jsonl")), loop.CEILING);
  assert.strictEqual(loop.readBrief(path.join(ROOT, "missing.jsonl")).ok, false);
  const real = f(rec("Budget: 30 tool calls"));
  const ln = path.join(ROOT, `ln${u()}.jsonl`);
  fs.symlinkSync(real, ln);
  assert.strictEqual(loop.readBrief(ln).ok, false, "symlink");
  const fifo = path.join(ROOT, `fifo${u()}`);
  assert.strictEqual(cp.spawnSync("mkfifo", [fifo]).status, 0);
  const t0 = Date.now();
  assert.strictEqual(loop.readBrief(fifo).ok, false, "FIFO");
  assert.ok(Date.now() - t0 < 1000, "FIFO answers within 1 s");
});

test("AC-4 an agent_id with dots and slashes opens nothing outside the subagents folder", () => {
  const p = loop.briefPath(path.join(PROJ, "sess.jsonl"), "../../x");
  assert.strictEqual(path.dirname(p), path.join(PROJ, "sess", "subagents"));
});

test("AC-4 no environment name but COMPANY_LOOP_MAX=0 changes the limit", () => {
  const env = { COMPANY_LOOP_LIMIT: "999", COMPANY_BUDGET_MAX: "999", COMPANY_LOOP_BUDGET: "999", BUDGET: "999" };
  const sid = world("Budget: 20 tool calls");
  many(15, () => run(payload(sid, "Bash", { command: `e${u()}` }), env));
  assert.strictEqual(run(payload(sid, "Read", { file_path: "/w" }), env).code, 2);
  many(5, () => run(payload(sid, "Bash", { command: `e${u()}` }), env));
  assert.strictEqual(run(payload(sid, "Bash", { command: "over" }), env).code, 2);
  assert.strictEqual(run(payload(sid, "Bash", { command: "over" }), { COMPANY_LOOP_MAX: "0" }).code, 0);
});

test("AC-5 fail open", () => {
  assert.strictEqual(run(null, {}, "not json").code, 0);
  const sid = world("Budget: 20 tool calls");
  assert.strictEqual(run(payload(sid, "Bash", { command: "x" }), { COMPANY_LOOP_DIR: "/nonexistent/dir" }).code, 0);
  const sid2 = world("Budget: 20 tool calls");
  const files = loop.stateFiles(STATE, sid2, "A");
  fs.mkdirSync(files.cnt);
  assert.strictEqual(bash(sid2).code, 0, "exception in the budget step");
});

test("AC-5 repeat guard still blocks the 5th identical call under the limit", () => {
  const sid = world("Budget: 20 tool calls");
  const same = { command: "same" };
  many(4, () => hook(sid, "Bash", same));
  assert.strictEqual(hook(sid, "Bash", same).code, 2);
});

test("AC-7 floor", () => {
  const ag = (type, model, agent, tool = "Agent") => {
    const inp = { subagent_type: type, prompt: "p" };
    if (model !== undefined) inp.model = model;
    return hook("floor", tool, inp, agent);
  };
  for (const agent of [undefined, null]) {
    for (const m of ["haiku", "claude-haiku-4-5", "Haiku", "fable"]) {
      const r = ag("appsec", m, agent);
      assert.strictEqual(r.code, 2, `${m} ${agent}`);
      assert.match(r.err, /^MODEL FLOOR: appsec needs sonnet or above\./);
    }
    assert.strictEqual(ag(" AppSec ", "haiku", agent).code, 2);
    assert.strictEqual(ag("appsec", "sonnet", agent).code, 0);
    assert.strictEqual(ag("appsec", "opus", agent).code, 0);
    assert.strictEqual(ag("appsec", undefined, agent).code, 0);
    assert.strictEqual(ag("ux-writer", "haiku", agent).code, 0);
  }
  assert.strictEqual(ag("qa-engineer", "haiku", null, "Task").code, 2);
});

test("S-01 state file edits are refused whatever the case of the name (case-insensitive file systems)", { skip: process.platform !== "darwin" && process.platform !== "win32" }, () => {
  const sid = world("Budget: 20 tool calls");
  bash(sid);
  const names = fs.readdirSync(STATE).filter((n) => n.startsWith("company-budget-"));
  assert.ok(names.length > 0);
  const name = names[0];
  const cases = {
    "upper-case basename": path.join(STATE, name.toUpperCase()),
    "upper-case directory part": path.join(STATE.toUpperCase(), name),
    "mixed case": path.join(STATE.toUpperCase(), name.replace(/^company/, "CoMpAnY").toUpperCase().replace(/^COMPANY-B/, "Company-b")),
  };
  for (const [what, file] of Object.entries(cases)) {
    const r = edit(world("Budget: 20 tool calls"), file);
    assert.strictEqual(r.code, 2, what);
    assert.match(r.err, /brake state files are not editable/, what);
  }
});

test("S-03 an invalid COMPANY_LOOP_MAX does not turn the hook off; only exactly 0 does", () => {
  for (const v of ["", "abc", "-1", "1.5", " 0", "00"]) {
    const r = hook("floor", "Agent", { subagent_type: "appsec", model: "haiku", prompt: "p" }, null, { COMPANY_LOOP_MAX: v });
    assert.strictEqual(r.code, 2, `floor refuses with COMPANY_LOOP_MAX=${JSON.stringify(v)}`);
    const sid = world("Budget: 20 tool calls");
    many(15, () => run(payload(sid, "Bash", { command: `m${u()}` }), { COMPANY_LOOP_MAX: v }));
    const w = run(payload(sid, "Bash", { command: "over" }), { COMPANY_LOOP_MAX: v });
    assert.strictEqual(w.code, 2, `brake stays on with ${JSON.stringify(v)}`);
    assert.match(w.err, /BUDGET WARNING \(16\/20/);
    const rep = world("Budget: 20 tool calls");
    const same = { command: "same" };
    many(4, () => run(payload(rep, "Bash", same), { COMPANY_LOOP_MAX: v }));
    assert.strictEqual(run(payload(rep, "Bash", same), { COMPANY_LOOP_MAX: v }).code, 2, `repeat guard defaults to 5 with ${JSON.stringify(v)}`);
  }
  const off = hook("floor", "Agent", { subagent_type: "appsec", model: "haiku", prompt: "p" }, null, { COMPANY_LOOP_MAX: "0" });
  assert.strictEqual(off.code, 0, "exactly 0 turns the hook off");
});

test("AC-7 the floor still refuses when the budget step throws", () => {
  const sid = world("Budget: 20 tool calls");
  fs.mkdirSync(loop.stateFiles(STATE, sid, "A").cnt);
  const r = hook(sid, "Agent", { subagent_type: "appsec", model: "haiku", prompt: "p" });
  assert.strictEqual(r.code, 2);
});
