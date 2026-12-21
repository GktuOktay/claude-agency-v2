#!/usr/bin/env node
// loop.js: PreToolUse hook that stops an agent from running in circles, and brakes a runaway subagent.
// Constitution: 3 failed attempts -> stop and report. This hook catches the mechanical form of it:
//   - the same tool call (same tool, same input) LOOP_MAX times in a row (default 5), or
//   - a short cycle (2 or 3 different calls) repeated 3 times (A,B,A,B,A,B).
// On a hit the call is refused (exit 2) with a message that tells the agent to change approach, or stop and report.
// A different call in between resets a streak. State: one small file per session in the temp dir.
// Fails OPEN: a bug here must never trap a session. Bookkeeping tools (plan/task lists) are exempt: they repeat legitimately.
//   COMPANY_LOOP_MAX=<n>   same-call threshold (default 5; exactly "0" turns the hook off, budget brake and model floor included; any other invalid value = 5)
// Spec 0038, in this order, each step in its own try:
//   1. model floor: an Agent call for a verifying unit below the floor model is refused (main session included);
//   2. repeat guard (above);
//   3. budget brake (only with an agent_id): the brief's `Budget: N tool calls`, capped by CEILING, is counted per agent;
//      a warning at 80% (one refused call), a stop above the limit (a few edits and saving state stay open).
"use strict";
const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");

// Off only for exactly "0"; any other invalid value (empty, non-numeric, negative) means the default 5.
const RAW_MAX = process.env.COMPANY_LOOP_MAX;
const OFF = RAW_MAX === "0";
const MAX = typeof RAW_MAX === "string" && /^[1-9]\d{0,5}$/.test(RAW_MAX) ? Number(RAW_MAX) : 5;
const CASE_FOLD = process.platform === "darwin" || process.platform === "win32";
const KEEP = 24;
const EXEMPT = /^mcp__ccd_turn__|^TodoWrite$|^Task(Create|Update|List|Get|Output|Stop)$|^ScheduleWakeup$/;

// Budget constants. CEILING is measured (docs/kanit/0038-measure.md): the highest p95 of past runs per agent type, rounded up to ten, at least 120.
const CEILING = 120;
const MIN_LIMIT = 20;
const GRACE = 10;
const SAVE_MAX = 30;
const BRIEF_BYTES = 256 * 1024;
const EDIT_TOOLS = new Set(["Write", "Edit", "MultiEdit", "NotebookEdit"]);
const FREE_TOOLS = new Set(["SubagentHandback", "ToolSearch"]);
const SAVE_MCP = /^mcp__.+(?:save_work_summary|update_issue)$/;
const BRIEF_RE = /(?:^|\n)(?:- )?Budget: (\d{1,4}) tool calls|\. Budget: (\d{1,4}) tool calls/g;
const C = fs.constants;

function stableStringify(v) {
  if (v === null || typeof v !== "object") return JSON.stringify(v);
  if (Array.isArray(v)) return "[" + v.map(stableStringify).join(",") + "]";
  return "{" + Object.keys(v).sort().map((k) => JSON.stringify(k) + ":" + stableStringify(v[k])).join(",") + "}";
}
const hashCall = (name, input) => crypto.createHash("sha1").update(name + "\u0000" + stableStringify(input || {})).digest("hex").slice(0, 16);

// Pure detector, exported for tests: history includes the current call as the last item.
function detect(history, max) {
  if (max > 0 && history.length >= max) {
    const tail = history.slice(-max);
    if (tail.every((h) => h === tail[0])) return { kind: "same", n: max };
  }
  for (const p of [2, 3]) {
    const need = p * 3;
    if (history.length < need) continue;
    const tail = history.slice(-need);
    const cyc = tail.slice(0, p);
    if (new Set(cyc).size > 1 && tail.every((h, i) => h === cyc[i % p])) return { kind: "cycle", n: p };
  }
  return null;
}

const clean = (v) => String(v === undefined || v === null ? "" : v).replace(/[^\w-]/g, "").slice(0, 64);
const stateDir = () => process.env.COMPANY_LOOP_DIR || os.tmpdir();

// ---- model floor ----
function floor(ev, name) {
  if (name !== "Agent" && name !== "Task") return null;
  const FLOOR = require("./agency-floor.js");
  const inp = ev.tool_input || {};
  const unit = String(inp.subagent_type === undefined || inp.subagent_type === null ? "" : inp.subagent_type).trim().toLowerCase();
  if (!FLOOR.VERIFYING_UNITS.includes(unit)) return null;
  const m = inp.model;
  if (m === undefined || m === null) return null;
  if (typeof m === "string" && Object.prototype.hasOwnProperty.call(FLOOR.MODEL_RANK, m) &&
      FLOOR.MODEL_RANK[m] >= FLOOR.MODEL_RANK[FLOOR.VERIFIER_MODEL_FLOOR]) return null;
  return `MODEL FLOOR: ${unit} needs sonnet or above.\n`;
}

// ---- brief reader (also used by harness/bin/usage-report.js) ----
function briefPath(transcriptPath, agentId) {
  const base = String(transcriptPath).replace(/\.jsonl$/, "");
  return path.join(base, "subagents", `agent-${clean(agentId)}.jsonl`);
}
function recordText(rec) {
  const c = rec && rec.message && rec.message.content;
  if (typeof c === "string") return c;
  if (Array.isArray(c)) return c.filter((b) => b && b.type === "text" && typeof b.text === "string").map((b) => b.text).join("\n");
  return "";
}
function parseBrief(text) {
  let n = null;
  for (const m of String(text).matchAll(BRIEF_RE)) n = Number(m[1] || m[2]);
  return n;
}
const limitFrom = (n) => (n === null || n === undefined ? CEILING : Math.min(Math.max(n, MIN_LIMIT), CEILING));
// -> { ok: a read succeeded, n: last valid number of the first user record or null }
function readBrief(file) {
  let fd;
  try {
    fd = fs.openSync(file, C.O_RDONLY | C.O_NOFOLLOW | C.O_NONBLOCK);
    if (!fs.fstatSync(fd).isFile()) return { ok: false, n: null };
    const buf = Buffer.alloc(BRIEF_BYTES);
    let got = 0;
    while (got < BRIEF_BYTES) {
      const r = fs.readSync(fd, buf, got, BRIEF_BYTES - got, null);
      if (r <= 0) break;
      got += r;
    }
    const cut = got >= BRIEF_BYTES;
    const lines = buf.toString("utf8", 0, got).split("\n");
    for (let i = 0; i < lines.length; i++) {
      const last = i === lines.length - 1;
      if (last && cut) return { ok: true, n: null };
      if (!lines[i].trim()) continue;
      let rec;
      try { rec = JSON.parse(lines[i]); } catch { return { ok: true, n: null }; }
      if (rec && rec.type === "user") return { ok: true, n: parseBrief(recordText(rec)) };
    }
    return { ok: true, n: null };
  } catch { return { ok: false, n: null }; } finally { if (fd !== undefined) try { fs.closeSync(fd); } catch { /* ignore */ } }
}
// "brief" when a valid number is within the ceiling, else "ceiling"
const limitSource = (n) => (n !== null && n !== undefined && Math.max(n, MIN_LIMIT) <= CEILING ? "brief" : "ceiling");

// ---- state files (never through a symlink, mode 600) ----
function stateFiles(dir, sid, aid) {
  const b = path.join(dir, `company-budget-${sid}-${aid}`);
  return { cnt: b + ".cnt", warn: b + ".warn", sav: b + ".sav", lim: b + ".lim" };
}
function size(file) {
  let fd;
  try { fd = fs.openSync(file, C.O_RDONLY | C.O_NOFOLLOW | C.O_NONBLOCK); } catch (e) { if (e.code === "ENOENT") return 0; throw e; }
  try {
    const st = fs.fstatSync(fd);
    if (!st.isFile()) throw new Error("state path is not a regular file");
    return st.size;
  } finally { fs.closeSync(fd); }
}
function append1(file) {
  const fd = fs.openSync(file, C.O_WRONLY | C.O_APPEND | C.O_CREAT | C.O_NOFOLLOW, 0o600);
  try { fs.writeSync(fd, "x"); } finally { fs.closeSync(fd); }
}
function readLimit(file) {
  let fd;
  try { fd = fs.openSync(file, C.O_RDONLY | C.O_NOFOLLOW | C.O_NONBLOCK); } catch { return null; }
  try {
    if (!fs.fstatSync(fd).isFile()) return null;
    const b = Buffer.alloc(8);
    const r = fs.readSync(fd, b, 0, 8, null);
    const v = Number(b.toString("utf8", 0, r));
    return Number.isInteger(v) && v >= MIN_LIMIT && v <= CEILING ? v : null;
  } catch { return null; } finally { fs.closeSync(fd); }
}
function writeLimit(file, v) {
  const fd = fs.openSync(file, C.O_WRONLY | C.O_CREAT | C.O_TRUNC | C.O_NOFOLLOW, 0o600);
  try { fs.writeSync(fd, String(v)); } finally { fs.closeSync(fd); }
}

// ---- paths: resolve .. and symlinks, also for a not yet existing tail; null when a dangling symlink is in the way ----
function realResolve(p) {
  let cur = path.resolve(p);
  const tail = [];
  for (;;) {
    try { return path.join(fs.realpathSync(cur), ...tail.reverse()); } catch {
      try { if (fs.lstatSync(cur).isSymbolicLink()) return null; } catch { /* absent */ }
      const par = path.dirname(cur);
      if (par === cur) return cur;
      tail.push(path.basename(cur));
      cur = par;
    }
  }
}
const within = (base, p) => { const rel = path.relative(base, p); return rel === "" || (rel.split(path.sep)[0] !== ".." && !path.isAbsolute(rel)); };
const editPath = (inp) => (inp && (inp.file_path || inp.notebook_path || inp.path)) || "";

function limitOf(ev, files) {
  const cached = readLimit(files.lim);
  if (cached !== null) return cached;
  if (typeof ev.transcript_path !== "string" || !ev.transcript_path) return CEILING;
  const r = readBrief(briefPath(ev.transcript_path, ev.agent_id));
  const L = limitFrom(r.n);
  if (r.ok) writeLimit(files.lim, L);
  return L;
}

function stopText(count, L) {
  const g = Math.max(0, GRACE - Math.max(0, count - L));
  return `BUDGET STOP (${count + 1}/${L} tool calls): only ${g} more file edits and saving state are open. ` +
    "Report done, left and any check not run; a review is INCOMPLETE, not PASS; a fresh agent continues.\n";
}

// Returns a refusal text or null. Throws on a state error (the caller lets the call pass).
function budget(ev, name, sid) {
  const aid = clean(ev.agent_id);
  if (!aid) return null;
  const dir = stateDir();
  const files = stateFiles(dir, sid, aid);
  const isEdit = EDIT_TOOLS.has(name);
  let target = null;
  if (isEdit) {
    const p = editPath(ev.tool_input);
    if (typeof p === "string" && p) target = realResolve(path.resolve(typeof ev.cwd === "string" && ev.cwd ? ev.cwd : process.cwd(), p));
    const sd = realResolve(dir);
    const fold = (s) => (CASE_FOLD ? s.toLowerCase() : s);
    if (target && sd && fold(path.dirname(target)) === fold(sd) && /^company-/.test(fold(path.basename(target)))) {
      return "BLOCKED by company brake: the brake state files are not editable.\n";
    }
  }
  if (FREE_TOOLS.has(name)) return null;
  let save = SAVE_MCP.test(name);
  if (!save && isEdit && target) {
    const cwd = typeof ev.cwd === "string" && ev.cwd ? realResolve(ev.cwd) : null;
    const scr = typeof ev.scratchpad_dir === "string" && ev.scratchpad_dir ? realResolve(ev.scratchpad_dir) : null;
    save = (cwd !== null && target === path.join(cwd, "STATE.md")) || (scr !== null && within(scr, target));
  }
  const L = limitOf(ev, files);
  const count = size(files.cnt);
  if (save) {
    if (count >= L) {
      if (size(files.sav) >= SAVE_MAX) return stopText(count, L);
      append1(files.sav);
    }
    return null;
  }
  const n = count + 1;
  if (n > L) {
    if (isEdit && count - L < GRACE) { append1(files.cnt); return null; }
    return stopText(count, L);
  }
  if (n >= Math.ceil(0.8 * L) && !isEdit) {
    let created = false;
    try { fs.closeSync(fs.openSync(files.warn, "wx", 0o600)); created = true; } catch (e) { if (e.code !== "EEXIST") throw e; }
    if (created) {
      return `BUDGET WARNING (${n}/${L} tool calls): finish the current edit and its check, then report done and left. ` +
        "This call was not run; repeat it only if you need it to finish.\n";
    }
  }
  append1(files.cnt);
  return null;
}

module.exports = { detect, hashCall, readBrief, parseBrief, briefPath, limitFrom, limitSource, stateFiles, CEILING, MIN_LIMIT, GRACE, SAVE_MAX, BRIEF_BYTES };

if (require.main === module) {
  let buf = "";
  process.stdin.on("data", (d) => { buf += d; });
  process.stdin.on("end", () => {
    let ev = null;
    try {
      if (OFF) process.exit(0);
      ev = JSON.parse(buf || "{}");
    } catch { process.exit(0); }
    const name = String((ev && ev.tool_name) || "");
    if (!name || EXEMPT.test(name)) process.exit(0);
    const sid = clean(ev.session_id) || "nosession";
    try { const r = floor(ev, name); if (r) { process.stderr.write(r); process.exit(2); } } catch { /* fail open */ }
    try {
      const file = path.join(stateDir(), `company-loop-${sid}.json`);
      let hist = [];
      try { hist = JSON.parse(fs.readFileSync(file, "utf8")); if (!Array.isArray(hist)) hist = []; } catch { hist = []; }
      hist.push(hashCall(name, ev.tool_input)); hist = hist.slice(-KEEP);
      try { fs.writeFileSync(file, JSON.stringify(hist), { mode: 0o600 }); } catch { /* read-only temp: still evaluate */ }
      const hit = detect(hist, MAX);
      if (hit) {
        const what = hit.kind === "same" ? `the same call ${hit.n} times in a row` : `a ${hit.n}-call cycle repeated 3 times`;
        process.stderr.write(`BLOCKED by company loop guard: ${what} (${name}). Repeating the same thing is not producing a result. ` +
          "Try a different approach; if that does not work, stop as the constitution requires, write the summary to the desk (save_work_summary), or update STATE.md where the project has no desk config and report what failed.\n");
        process.exit(2);
      }
    } catch { /* fail open */ }
    try { const r = budget(ev, name, sid); if (r) { process.stderr.write(r); process.exit(2); } } catch { /* fail open */ }
    process.exit(0);
  });
}
