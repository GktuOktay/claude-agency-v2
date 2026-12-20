#!/usr/bin/env node
'use strict';
// harness/desk-hook.js: SubagentStop hook that applies the DESK block at the end of a unit's report (spec 0016, AC-20..24).
// Reads the payload on stdin, always exits 0, prints nothing except the path_in_payload hint as JSON systemMessage. Logs `op key status` lines only (no payload text).
// Identity comes only from the payload's agent_type. The port is called as a module (bin/tt.js run), never as a command.
// The floor (gate units, role table, secret scan) is desk-floor.js; the deny list below is code, not policy.
// Spec 0036: the process entry main() turns on the question package check (handle opts.questionPackage === true): an ask_question
// is refused as recommendation_missing, question_multiple or question_too_long; handle() without the option is unchanged.

const fs = require('fs');
const os = require('os');
const path = require('path');
const C = require('./bin/desk/common.js');
const FL = require('./desk-floor.js');
const CFG = require('./bin/agency-config.js');
// The port's identity-taking runner, claimed once while this module loads; never exported (final guard round, item 3).
const HOOK_RUN = require('./bin/tt.js').claimHook(module) || (() => ({ code: 1, out: 'ERR maintenance -' }));

const HARNESS = __dirname;
const ROOT = path.resolve(HARNESS, '..');
const MAX_LINES = 10;
const MAX_LINE = 1024;
const MAX_FILE = 16 * 1024;
// REQ-23: never applied from a DESK block, whatever the policy says.
const DENY = new Set(['init', 'doctor', 'digest', 'flush', 'export', 'view', 'create_project', 'create_spec_from_decision', 'revise_spec', 'prune']);
const NAME = /^[A-Za-z0-9_-]{1,80}$/;
// Port options a DESK line may never set as name=value (appsec S-02): they would read files or change the read shape.
const RESERVED = new Set(['json-args', 'fields', 'limit', '_', 'agent-type', 'role', 'as']);
// Logs and the rejected store name only known operations and key-shaped keys (appsec S-04); anything else is `?`.
const KNOWN_OPS = (() => {
  const s = new Set([].concat(FL.STEWARD_OPS, FL.GATE_OPS, FL.CEO_OPS, Array.from(DENY)));
  try { for (const t of JSON.parse(fs.readFileSync(path.join(HARNESS, 'desk', 'tabtab-tools.snapshot.json'), 'utf8')).tools) if (t && typeof t.name === 'string') s.add(t.name); } catch (e) { /* floor list only */ }
  return s;
})();
const opLabel = (op) => (op === '-' ? '-' : KNOWN_OPS.has(op) ? op : '?');
const keyLabel = (k) => C.keyLabel(k);
const HINT = 'ERR path_in_payload use a project-relative path or @<file> in the scratchpad';
const secretIn = (s) => FL.scanSecrets(s).length > 0 || FL.scanSecrets(String(s).replace(/\\/g, '')).length > 0;
// The transcript directory of this project: ~/.claude/projects/<cwd with every non-alphanumeric character as '-'> (appsec S-07).
const projDirName = (p) => String(p).replace(/[^A-Za-z0-9]/g, '-');

function loadPolicy(file) {
  try {
    const j = JSON.parse(fs.readFileSync(file, 'utf8'));
    return { units: j && j.units && typeof j.units === 'object' ? j.units : {}, def: j && Array.isArray(j.default) ? j.default : [] };
  } catch (e) { return { units: {}, def: [] }; }
}

function under(child, parent) { return child === parent || child.startsWith(parent.endsWith(path.sep) ? parent : parent + path.sep); }

// ---- report source ---------------------------------------------------------------------------------------
function reportFromTranscript(p, payload, projectsRoot, projectPaths) {
  if (typeof p !== 'string' || !NAME.test(String(payload.session_id || '')) || !NAME.test(String(payload.agent_id || ''))) return { err: 'transcript_rejected' };
  let real; let rootReal;
  try { real = fs.realpathSync(p); rootReal = fs.realpathSync(projectsRoot); } catch (e) { return { err: 'transcript_rejected' }; }
  const tail = path.join(String(payload.session_id), 'subagents', 'agent-' + payload.agent_id + '.jsonl');
  const names = new Set((projectPaths || []).filter((x) => typeof x === 'string' && x).map(projDirName));
  const own = Array.from(names).some((n) => real === path.join(rootReal, n, tail));
  if (!under(real, rootReal) || !real.endsWith(path.sep + tail) || !own) return { err: 'transcript_rejected' };
  let text;
  try { text = fs.readFileSync(real, 'utf8'); } catch (e) { return { err: 'transcript_rejected' }; }
  let handback = null; let lastText = null;
  for (const l of text.split('\n')) {
    if (!l) continue;
    let o; try { o = JSON.parse(l); } catch (e) { continue; }
    const c = o && o.message && o.message.content;
    if (!Array.isArray(c)) continue;
    for (const b of c) {
      if (b && b.type === 'tool_use' && b.name === 'SubagentHandback' && b.input && typeof b.input.message === 'string') handback = b.input.message;
      else if (b && b.type === 'text' && typeof b.text === 'string' && o.message.role === 'assistant') lastText = b.text;
    }
  }
  const r = handback !== null ? handback : lastText;
  return r === null ? { err: 'no_report' } : { report: r };
}

// ---- DESK block ------------------------------------------------------------------------------------------
// Returns {lines: [string], over: bool} for the last block, or null.
function deskBlock(report) {
  const all = String(report).split('\n');
  let at = -1;
  for (let i = all.length - 1; i >= 0; i--) if (all[i].trim() === 'DESK') { at = i; break; }
  if (at < 0) return null;
  const lines = [];
  for (let i = at + 1; i < all.length; i++) { if (all[i].trim() === '') break; lines.push(all[i].replace(/\r$/, '')); }
  return { lines, over: lines.length > MAX_LINES };
}

function tokenize(line) {
  const out = []; let i = 0;
  while (i < line.length) {
    while (line[i] === ' ' || line[i] === '\t') i++;
    if (i >= line.length) break;
    let tok = ''; let named = null;
    while (i < line.length && line[i] !== ' ' && line[i] !== '\t') {
      if (line[i] === '"') {
        i++;
        while (i < line.length && line[i] !== '"') { if (line[i] === '\\' && i + 1 < line.length) i++; tok += line[i++]; }
        if (i >= line.length) return null;
        i++;
      } else {
        if (line[i] === '=' && named === null && /^[A-Za-z_][A-Za-z0-9_-]*$/.test(tok)) { named = tok; tok = ''; i++; continue; }
        tok += line[i++];
      }
    }
    out.push(named === null ? { v: tok } : { n: named, v: tok });
  }
  return out;
}

// ---- stores ----------------------------------------------------------------------------------------------
function dir700(d) { fs.mkdirSync(d, { recursive: true, mode: 0o700 }); try { fs.chmodSync(d, 0o700); } catch (e) { /* ignore */ } }

function storeRejected(cache, rec, rawLine) {
  try {
    const d = path.join(cache, 'rejected');
    dir700(cache); dir700(d);
    const o = { op: opLabel(rec.op), key: keyLabel(rec.key), code: rec.code };
    // the line is kept only when neither it nor its backslash-stripped form carries a secret (appsec S-04), a path or a
    // username (spec 0017); each @<path> token is stored as @<file>
    if (rawLine !== undefined && rec.code !== 'line_too_long') {
      const shown = String(rawLine).replace(/@\S+/g, '@<file>');
      if (secretIn(rawLine)) o.code = 'secret_in_payload'; else if (!C.pathKind(shown)) o.line = shown;
    }
    fs.writeFileSync(path.join(d, C.ulid() + '.json'), JSON.stringify(o), { mode: 0o600 });
  } catch (e) { /* storing never blocks */ }
}

function logLine(cache, op, key, status) {
  try {
    dir700(cache);
    // a field that hits the path scan is written as <path>
    const f = [opLabel(op), keyLabel(key), String(status).replace(/[^a-z_]/g, '').slice(0, 40) || '?'].map((x) => (C.pathKind(x) ? '<path>' : x));
    fs.appendFileSync(path.join(cache, 'hook.log'), f.join(' ') + '\n', { mode: 0o600 });
  } catch (e) { /* ignore */ }
}

function bumpCount(cache, name) {
  try {
    dir700(cache);
    const f = path.join(cache, 'counts.json');
    let j = {}; try { j = JSON.parse(fs.readFileSync(f, 'utf8')) || {}; } catch (e) { j = {}; }
    j[name] = (Number(j[name]) || 0) + 1;
    fs.writeFileSync(f, JSON.stringify(j), { mode: 0o600 });
  } catch (e) { /* ignore */ }
}

// ---- @path -----------------------------------------------------------------------------------------------
function readScratch(ref, scratchDir, scratchRoots) {
  if (!scratchDir || typeof scratchDir !== 'string') return { err: 'at_path_invalid' };
  let sReal;
  try { sReal = fs.realpathSync(scratchDir); } catch (e) { return { err: 'at_path_invalid' }; }
  let rootsOk = false;
  for (const r of scratchRoots) { try { if (under(sReal, fs.realpathSync(r))) rootsOk = true; } catch (e) { /* missing root */ } }
  if (!rootsOk) return { err: 'at_path_invalid' };
  let real;
  try { real = fs.realpathSync(path.resolve(sReal, ref)); } catch (e) { return { err: 'at_path_invalid' }; }
  if (!under(real, sReal) || FL.fileForbidden(real)) return { err: 'at_path_invalid' };
  let fd;
  try {
    fd = fs.openSync(real, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW);
    const st = fs.fstatSync(fd);
    if (!st.isFile() || st.size > MAX_FILE) return { err: 'at_path_invalid' };
    const b = Buffer.alloc(st.size);
    fs.readSync(fd, b, 0, st.size, 0);
    return { text: b.toString('utf8') };
  } catch (e) { return { err: 'at_path_invalid' }; } finally { if (fd !== undefined) try { fs.closeSync(fd); } catch (e) { /* ignore */ } }
}

function unitHasWrite(top, unit) {
  try {
    const t = fs.readFileSync(path.join(top, '.claude', 'agents', unit + '.md'), 'utf8');
    const fm = /^---\n([\s\S]*?)\n---/.exec(t);
    const m = fm && /^tools:\s*(.*)$/m.exec(fm[1]);
    return !!m && /(^|[\s,])Write([\s,]|$)/.test(m[1]);
  } catch (e) { return false; }
}

// ---- question package (spec 0036, REQ-16/17) -------------------------------------------------------------
// Fixed hints, one per code; they name the code and the remedy and never carry text from the line.
const PKG_HINT = {
  recommendation_missing: 'ERR recommendation_missing add exactly one recommendation="<text>" with at least one letter or digit',
  question_multiple: 'ERR question_multiple one decision per question: at most one question mark in the title',
  question_too_long: 'ERR question_too_long body at most 5 non-empty lines and 1500 characters',
};
// Pure check of one ask_question (positional words and name=value pairs, @<file> already expanded). Returns a code or null.
// Order when several defects: recommendation_missing, question_multiple, question_too_long. Characters are code points.
function packageCode(pos, vals) {
  const named = (n) => vals.filter((x) => x.n.toLowerCase() === n).map((x) => x.v);
  const recs = named('recommendation');
  if (recs.length !== 1 || !/[\p{L}\p{N}]/u.test(recs[0])) return 'recommendation_missing';
  const titles = (pos.length ? [pos[0]] : []).concat(named('title'));
  if (titles.some((s) => (String(s).match(/[?\uFF1F]/g) || []).length >= 2)) return 'question_multiple';
  const bodies = (pos.length > 1 ? [pos[1]] : []).concat(named('body'));
  const tooLong = (s) => Array.from(String(s)).length > 1500 || String(s).split(/\r\n|[\n\r\u2028\u2029]/).filter((l) => l.trim() !== '').length > 5;
  if (bodies.some(tooLong)) return 'question_too_long';
  return null;
}

// ---- main ------------------------------------------------------------------------------------------------
// opts: questionPackage (only `true` turns the package check on; main() passes it), policyPath, projectsRoot, scratchRoots, deadlineMs, run (port entry), now. Returns a summary for tests; never throws.
function handle(payload, opts) {
  opts = opts || {};
  const sum = { applied: [], rejected: [], unsent: [], hints: [] };
  try {
    const run = opts.run || HOOK_RUN;
    const deadline = opts.deadlineMs === undefined ? 2000 : opts.deadlineMs;
    const projectsRoot = opts.projectsRoot || path.join(os.homedir(), '.claude', 'projects');
    const uid = typeof process.getuid === 'function' ? process.getuid() : 0;
    const scratchRoots = opts.scratchRoots || ['/private/tmp/claude-' + uid, '/tmp/claude-' + uid];
    const cwd = payload && typeof payload.cwd === 'string' ? payload.cwd : process.cwd();
    const top = C.repoTop(cwd);
    if (!top) return sum;
    const cache = path.join(C.cacheRoot(), C.sha12(C.mainWorktree(top)));

    // AC-23: a repo without a valid config gets nothing.
    let valid = false;
    const cfgFile = path.join(top, '.agency', 'project.yml');
    try { if (fs.existsSync(cfgFile)) { const eff = CFG.effectiveOf(cfgFile, 'project', ROOT); valid = !!(eff && eff.project && eff.project.code); } } catch (e) { valid = false; }
    if (!valid) { bumpCount(cache, 'nodesk'); return sum; }

    const unit = payload.agent_type;
    if (typeof unit !== 'string' || !NAME.test(unit)) return sum;

    let report = typeof payload.last_assistant_message === 'string' ? payload.last_assistant_message : null;
    if (report === null) {
      let cwdReal = cwd; try { cwdReal = fs.realpathSync(cwd); } catch (e) { /* as given */ }
      const r = reportFromTranscript(payload.agent_transcript_path, payload, projectsRoot, [cwd, cwdReal, top, C.mainWorktree(top)]);
      if (r.err) { logLine(cache, '-', '-', r.err); storeRejected(cache, { op: '-', code: r.err }); sum.rejected.push(r.err); return sum; }
      report = r.report;
    }
    const block = deskBlock(report);
    if (!block) return sum;

    const policy = loadPolicy(opts.policyPath || path.join(HARNESS, 'desk-policy.json'));
    const listed = Array.isArray(policy.units[unit]) ? policy.units[unit] : policy.def;
    const allowed = new Set(listed.filter((x) => typeof x === 'string'));
    const id = FL.chooseIdentity({ hookUnit: unit, op: null });
    const hasWrite = unitHasWrite(top, unit);
    const verdicts = (String(report).match(/^[ \t]*Verdict:.*$/gim) || []).map((l) => l.trim());
    const verdict = verdicts.length === 1 ? (/^Verdict:\s*(pass|fail)\s*$/i.exec(verdicts[0]) || [])[1] : null;

    // Validate every line first (queue), then send within the deadline.
    const jobs = [];
    const reject = (op, key, code, raw) => {
      storeRejected(cache, { op, key, code }, raw); logLine(cache, op, key, code); sum.rejected.push(code);
      if (code === 'path_in_payload' && !sum.hints.includes(HINT)) sum.hints.push(HINT);
    };
    // path and username scan of one text; the `@<path>` tokens of a line are exempt (scanPaths), their content is scanned
    const kindOf = (s) => C.pathKind(s);
    block.lines.forEach((raw, idx) => {
      if (idx >= MAX_LINES) { reject('-', '-', 'too_many_lines'); return; }
      if (Buffer.byteLength(raw, 'utf8') > MAX_LINE) { reject('-', '-', 'line_too_long'); return; }
      if (secretIn(raw)) { reject((raw.trim().split(/\s+/)[0] || '-'), '-', 'secret_in_payload'); return; }
      // appsec S-01: scan every token's text; only a whole named value starting with `@` is skipped here (it is expanded
      // and its content scanned below, or the line is rejected). An `@` inside any other text is scanned like the rest.
      const toks = tokenize(raw);
      let lk = null;
      for (const s of (toks ? toks.reduce((a, x) => a.concat(x.n ? (x.v.startsWith('@') ? [x.n] : [x.n, x.v]) : [x.v]), []) : [raw])) {
        const k = kindOf(s);
        if (k === 'path') { lk = 'path'; break; }
        if (k) lk = k;
      }
      if (lk) { reject((raw.trim().split(/\s+/)[0] || '-'), '-', lk === 'path' ? 'path_in_payload' : 'username_in_payload', raw); return; }
      if (!toks || !toks.length || toks[0].n) { reject('-', '-', 'bad_line', raw); return; }
      const op = toks[0].v;
      if (!/^[a-z][a-z0-9_]*$/.test(op) || DENY.has(op) || /^ceo-/.test(op) || !allowed.has(op) || !FL.roleAllowed(id.role, op)) { reject(op, '-', 'op_not_allowed', raw); return; }
      let pos = toks.slice(1).filter((x) => !x.n).map((x) => x.v);
      let named = toks.slice(1).filter((x) => x.n);
      // reserved port options are refused before any file is opened (appsec S-02)
      if (named.some((x) => RESERVED.has(x.n.toLowerCase()))) { reject(op, pos[0] || '-', 'bad_line', raw); return; }
      if (op === 'record_gate_result') {
        // one verdict: positional and named both present and different is refused; one `verdict` field is sent (appsec S-05)
        const nvs = named.filter((x) => x.n.toLowerCase() === 'verdict');
        const pv = pos[1];
        if (nvs.length > 1 || (nvs.length === 1 && pv !== undefined && String(pv).toLowerCase() !== String(nvs[0].v).toLowerCase())) { reject(op, pos[0] || '-', 'verdict_mismatch', raw); return; }
        const v = nvs.length ? nvs[0].v : pv;
        if (!verdict || String(v || '').toLowerCase() !== verdict.toLowerCase()) { reject(op, pos[0] || '-', 'verdict_mismatch', raw); return; }
        pos = [pos[0]].concat(pos.slice(2)).filter((x) => x !== undefined);
        named = named.filter((x) => x.n.toLowerCase() !== 'verdict').concat([{ n: 'verdict', v: verdict.toLowerCase() }]);
      }
      // at_path_* first: each @ file is read once, that buffer is scanned and the same buffer is sent
      const vals = [];
      for (const nv of named) {
        let v = nv.v;
        if (v.startsWith('@')) {
          if (!hasWrite) { reject(op, pos[0] || '-', 'at_path_not_allowed', raw); return; }
          const f = readScratch(v.slice(1), payload.scratchpad_dir, scratchRoots);
          if (f.err) { reject(op, pos[0] || '-', f.err, raw); return; }
          v = f.text;
        }
        vals.push({ n: nv.n, v });
      }
      // the three scans per arg (secret, path, username), after @ expansion
      for (const v of pos.concat(vals.map((x) => x.v))) {
        if (secretIn(v)) { reject(op, pos[0] || '-', 'secret_in_payload'); return; }
      }
      for (const v of pos.concat(vals.map((x) => x.v))) {
        const k = kindOf(v);
        if (k) { reject(op, pos[0] || '-', k === 'path' ? 'path_in_payload' : 'username_in_payload', raw); return; }
      }
      // value bad_line last
      if (pos.some((p) => /^-/.test(p) || /^@/.test(p))) { reject(op, '-', 'bad_line', raw); return; }
      if (vals.some((x) => /^@/.test(x.v) || /^-/.test(x.v))) { reject(op, pos[0] || '-', 'bad_line', raw); return; }
      if (opts.questionPackage === true && op === 'ask_question') {
        let pc; try { pc = packageCode(pos, vals); } catch (e) { pc = 'recommendation_missing'; }
        if (pc) { reject(op, pos[0] || '-', pc, raw); if (!sum.hints.includes(PKG_HINT[pc])) sum.hints.push(PKG_HINT[pc]); return; }
      }
      const argv = [op].concat(pos);
      for (const x of vals) argv.push('--' + x.n, x.v);
      jobs.push({ op, key: pos[0] || '-', argv, raw });
    });

    const t0 = (opts.now || Date.now)();
    process.env.CLAUDE_SESSION_ID = String(payload.session_id || 'hook');
    for (const j of jobs) {
      const left = deadline - ((opts.now || Date.now)() - t0);
      if (left <= 0) { storeRejected(cache, { op: j.op, key: j.key, code: 'unsent' }, j.raw); logLine(cache, j.op, j.key, 'unsent'); sum.unsent.push(j.op); continue; }
      let r;
      // the deadline holds per send: the backend request is cut at the remaining time and the write queued (appsec S-06)
      try { r = run(j.argv, { hookUnit: unit, cwd, deadlineMs: left, startedAt: Date.now() }); } catch (e) { r = { code: 1, out: 'ERR maintenance -' }; }
      const status = r.code === 0 ? 'ok' : (r.code === 3 ? 'queued' : String((/^ERR (\S+)/.exec(r.out || '') || [])[1] || 'error'));
      logLine(cache, j.op, j.key, status);
      if (r.code === 0 || r.code === 3) sum.applied.push(j.op); else { storeRejected(cache, { op: j.op, key: j.key, code: status }, j.raw); sum.rejected.push(status); }
    }
  } catch (e) { /* the hook never stops a unit */ }
  return sum;
}

function main() {
  let buf = '';
  try { buf = fs.readFileSync(0, 'utf8'); } catch (e) { return; }
  let p; try { p = JSON.parse(buf); } catch (e) { return; }
  if (!p || typeof p !== 'object') return;
  const sum = handle(p, { questionPackage: true });
  // AC-15: SubagentStop has no non-blocking model-visible channel; the hint goes out as JSON `systemMessage` (no `decision`, exit 0).
  if (sum && sum.hints && sum.hints.length) { try { process.stdout.write(JSON.stringify({ systemMessage: sum.hints.join('\n') }) + '\n'); } catch (e) { /* never stops a unit */ } }
}

if (require.main === module) { main(); process.exitCode = 0; }

module.exports = { handle, deskBlock, tokenize, DENY };
