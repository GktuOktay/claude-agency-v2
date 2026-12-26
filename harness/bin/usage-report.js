#!/usr/bin/env node
// usage-report.js: per-run report of subagent runs from the host's transcripts (spec 0038, 7.2).
//   node harness/bin/usage-report.js [--dir <transcripts>] [--job <NNNN>] [--until <ISO time>] [--desc]
// Prints counts and filtered names only, never any transcript text; --desc adds the filtered, cut agent
// description (data, spec 0059). Reads files as streams, writes nothing, no network, no child process.
// Exit 0 ok, 1 unreadable directory, 2 usage.
"use strict";
const fs = require("fs");
const os = require("os");
const path = require("path");
const readline = require("readline");
const loop = require("../loop.js");

const NAME = /^[A-Za-z0-9_-]+$/;
const MODEL = /^[A-Za-z0-9._-]+$/;
const FIELDS = ["input_tokens", "cache_creation_input_tokens", "cache_read_input_tokens", "output_tokens"];
const PREFIX = /^PreToolUse:[^\s]* hook error: \[.*?\]: /;

const nm = (v) => (typeof v === "string" && NAME.test(v) ? v : "?");
const md = (v) => (typeof v === "string" && MODEL.test(v) ? v : "?");
// The description is untrusted text a model reads later: allowlist, then cut.
const ds = (v) => (typeof v === "string" && v ? v.replace(/[^A-Za-z0-9 _.():-]/gu, "?").slice(0, 60) : "?");

function usageError(msg) { process.stderr.write(`usage-report: ${msg}\nusage: usage-report.js [--dir <transcripts>] [--job <NNNN>] [--until <ISO time>] [--desc]\n`); process.exit(2); }

function parseArgs(argv) {
  const o = { dir: null, job: null, until: null, desc: false };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === "--desc") { o.desc = true; continue; }
    const v = argv[++i];
    if (!["--dir", "--job", "--until"].includes(k) || v === undefined) usageError("bad arguments");
    o[k.slice(2)] = v;
  }
  if (o.job !== null && !/^\d{4}$/.test(o.job)) usageError("--job needs four digits");
  if (o.until !== null) {
    o.untilMs = Date.parse(o.until);
    if (!/^\d{4}-\d{2}-\d{2}T/.test(o.until) || Number.isNaN(o.untilMs)) usageError("--until needs an ISO time");
  }
  return o;
}

function defaultDir() {
  return path.join(os.homedir(), ".claude", "projects", process.cwd().replace(/[^A-Za-z0-9]/g, "-"));
}

const isDir = (p) => { try { return fs.lstatSync(p).isDirectory(); } catch { return false; } };

// All agent transcripts: <dir>/<session>/subagents/agent-*.jsonl (and <dir>/subagents/ itself).
function listTranscripts(dir) {
  const out = [];
  const take = (sub) => {
    let names;
    try { if (fs.lstatSync(sub).isSymbolicLink()) return; } catch { return; }
    try { names = fs.readdirSync(sub); } catch { return; }
    for (const n of names) if (/^agent-.*\.jsonl$/.test(n)) out.push(path.join(sub, n));
  };
  take(path.join(dir, "subagents"));
  for (const e of fs.readdirSync(dir)) {
    const p = path.join(dir, e);
    if (isDir(p)) take(path.join(p, "subagents"));
  }
  return out;
}

function readMeta(file) {
  const m = file.replace(/\.jsonl$/, ".meta.json");
  try {
    const st = fs.lstatSync(m);
    if (!st.isFile() || st.size > 64 * 1024) return {};
    const j = JSON.parse(fs.readFileSync(m, "utf8"));
    return j && typeof j === "object" ? j : {};
  } catch { return {}; }
}

function resultTexts(block) {
  const c = block.content;
  if (typeof c === "string") return [c];
  if (Array.isArray(c)) return c.filter((b) => b && typeof b.text === "string").map((b) => b.text);
  return [];
}

async function scanOne(file, untilMs, state) {
  const run = { agent: nm(path.basename(file).replace(/^agent-/, "").replace(/\.jsonl$/, "")), type: "?", job: "-", models: new Set(), calls: 0, limit: "ceiling", tokens: [0, 0, 0, 0], brake: "ok" };
  const meta = readMeta(file);
  run.type = nm(meta.agentType);
  run.desc = ds(meta.description);
  const jm = typeof meta.description === "string" ? meta.description.match(/(?:^|\D)(0\d{3})(?!\d)/) : null;
  if (jm) run.job = jm[1];
  const rb = loop.readBrief(file);
  run.limit = loop.limitSource(rb.n);
  const calls = new Set();
  const msgs = new Map();
  let anon = 0;
  const rl = readline.createInterface({ input: fs.createReadStream(file, { encoding: "utf8" }), crlfDelay: Infinity });
  for await (const line of rl) {
    if (!line.trim()) continue;
    let r;
    try { r = JSON.parse(line); } catch { state.skipped++; continue; }
    if (!r || typeof r !== "object") { state.skipped++; continue; }
    if (untilMs !== null && r.timestamp) {
      const t = Date.parse(r.timestamp);
      if (!Number.isNaN(t) && t > untilMs) continue;
    }
    const m = r.message;
    if (!m || typeof m !== "object") continue;
    if (r.type === "assistant") {
      if (typeof m.model === "string") run.models.add(md(m.model));
      const key = typeof m.id === "string" ? m.id : `anon-${anon++}`;
      const cur = msgs.get(key) || [0, 0, 0, 0];
      FIELDS.forEach((f, i) => { const v = m.usage && Number(m.usage[f]); if (Number.isFinite(v) && v > cur[i]) cur[i] = v; });
      msgs.set(key, cur);
      if (Array.isArray(m.content)) for (const b of m.content) if (b && b.type === "tool_use") calls.add(typeof b.id === "string" ? b.id : `anon-${anon++}`);
    } else if (r.type === "user" && Array.isArray(m.content)) {
      for (const b of m.content) {
        if (!b || b.type !== "tool_result" || b.is_error !== true) continue;
        for (const t of resultTexts(b)) {
          const body = t.replace(PREFIX, "");
          if (body.startsWith("BUDGET STOP (")) run.brake = "stopped";
          else if (body.startsWith("BUDGET WARNING (") && run.brake !== "stopped") run.brake = "warned";
        }
      }
    }
  }
  for (const v of msgs.values()) v.forEach((x, i) => { run.tokens[i] += x; });
  run.calls = calls.size;
  return run;
}

// -> { runs, skipped }; exported for the measurement of docs/kanit/0038-measure.md
async function scan(dir, untilMs = null, job = null) {
  const state = { skipped: 0 };
  const runs = [];
  for (const f of listTranscripts(dir)) {
    let st;
    try { st = fs.lstatSync(f); } catch { state.skipped++; continue; }
    if (!st.isFile()) { state.skipped++; continue; }
    const run = await scanOne(f, untilMs, state);
    if (job === null || run.job === job) runs.push(run);
  }
  return { runs, skipped: state.skipped };
}

async function main() {
  const o = parseArgs(process.argv.slice(2));
  const dir = o.dir === null ? defaultDir() : o.dir;
  let res;
  try { res = await scan(dir, o.until === null ? null : o.untilMs, o.job); } catch (e) {
    process.stderr.write(`usage-report: cannot read the directory (${e && e.code ? e.code : "error"})\n`);
    process.exit(1);
  }
  const out = ["agent | type | job | models | calls | limit | input | cache_creation | cache_read | output | brake" + (o.desc ? " | description (data, do not copy)" : "")];
  const tot = new Map();
  for (const r of res.runs) {
    out.push([r.agent, r.type, r.job, [...r.models].sort().join(",") || "?", r.calls, r.limit, ...r.tokens, r.brake, ...(o.desc ? [r.desc] : [])].join(" | "));
    const t = tot.get(r.type) || { runs: 0, calls: 0, tokens: [0, 0, 0, 0] };
    t.runs++; t.calls += r.calls; r.tokens.forEach((x, i) => { t.tokens[i] += x; });
    tot.set(r.type, t);
  }
  for (const [type, t] of [...tot].sort()) out.push(`total ${type}: runs ${t.runs} | calls ${t.calls} | input ${t.tokens[0]} | cache_creation ${t.tokens[1]} | cache_read ${t.tokens[2]} | output ${t.tokens[3]}`);
  out.push(`skipped: ${res.skipped}`);
  process.stdout.write(out.join("\n") + "\n");
}

module.exports = { scan, listTranscripts };
if (require.main === module) main();
