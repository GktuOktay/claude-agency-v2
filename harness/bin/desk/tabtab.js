'use strict';
// harness/bin/desk/tabtab.js: the TabTab adapter of the desk port (spec 0016 T-5; AC-7, 14..17; REQ-17..20).
// Every operation is a JSON-RPC 2.0 `tools/call` to <server>/mcp with the tool name unchanged; writes carry
// `idempotencyKey`. The server address and the bearer come from the user's own files, never from the repository:
//   ~/.config/tabtab/<role>.url   (default http://localhost:7300; loopback or *.home.arpa only)
//   ~/.config/tabtab/<role>.token (mode 600; the value goes to the helper on stdin only: never argv, env, log, queue)
// Which role speaks is decided by harness/desk-floor.js (req.tokenRole); no role or unit name is kept here.
// The request runs in a short helper process so this module stays synchronous like local.js.
//
// OPEN (needs a live token, probes P-4 and P-7): the real tool input schemas and the shape of real answers.
// Arguments are sent as named fields plus `positional` (the positional words) plus `project` (the code); an answer is
// read as JSON `{key, state}` for writes and `{text}` or raw text for reads. Verified against the fake only.
// Except `list_projects` (init): input `{}` and answer `{"items":[{id, code, status, untrusted}]}` verified live
// 2026-12-06 (spec 0025, docs/kanit/0025-live-shape.md).

const fs = require('fs');
const os = require('os');
const path = require('path');
const cp = require('child_process');
const C = require('./common.js');
const FL = require('../../desk-floor.js');

const DEFAULT_URL = 'http://localhost:7300';
const WAIT_CAP_MS = 60000;
const TOKEN_WARN_DAYS = 90;
const REREAD = { update_issue: 'get_issue', move_issue: 'get_issue', claim_issue: 'get_issue', release_claim: 'get_issue', renew_claim: 'get_issue' };
const DEFAULT_REREAD = 'get_context';

const defaultRole = () => FL.chooseIdentity({ hookUnit: null, op: '' }).tokenRole;
const gateRole = () => FL.chooseIdentity({ hookUnit: FL.GATE_UNITS[0], op: FL.GATE_OPS[0] }).tokenRole;
const cfgDir = () => path.join(os.homedir(), '.config', 'tabtab');

// ---- address, token, wait -----------------------------------------------------------------------------------
function addressOk(u) {
  let x;
  try { x = new URL(String(u)); } catch (e) { return false; }
  if (x.protocol !== 'http:' && x.protocol !== 'https:') return false;
  if (x.username || x.password || x.search || x.hash || (x.pathname && x.pathname !== '/')) return false;
  const h = x.hostname.toLowerCase();
  if (h === 'localhost' || h === '[::1]') return true;
  if (/^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(h)) return h.split('.').every((n) => Number(n) <= 255);
  return h.endsWith('.home.arpa') && h.length > '.home.arpa'.length;
}

function retryWaitMs(v) {
  const n = parseFloat(v);
  if (!Number.isFinite(n) || n < 0) return 1000;
  return Math.min(Math.round(n * 1000), WAIT_CAP_MS);
}

function serverUrl(role) {
  let u = DEFAULT_URL;
  try { const s = fs.readFileSync(path.join(cfgDir(), role + '.url'), 'utf8').trim(); if (s) u = s; } catch (e) { /* default */ }
  if (!addressOk(u)) throw new C.DeskError('config_invalid', 'address');
  return u.replace(/\/$/, '');
}

// null when the file is absent; a DeskError for a wrong mode or a link.
function tokenOf(role) {
  const f = path.join(cfgDir(), role + '.token');
  let st;
  try { st = fs.lstatSync(f); } catch (e) { return null; }
  if (!st.isFile() || (st.mode & 0o777) !== 0o600) throw new C.DeskError('config_invalid', 'token-mode');
  let v = '';
  try { v = fs.readFileSync(f, 'utf8').trim(); } catch (e) { return null; }
  return v || null;
}

// ---- transport -------------------------------------------------------------------------------------------------
const HELPER = `
const http = require('http'); const https = require('https');
let raw = ''; process.stdin.on('data', (d) => { raw += d; });
process.stdin.on('end', () => {
  const j = JSON.parse(raw); const u = new URL(j.url + '/mcp');
  const lib = u.protocol === 'https:' ? https : http;
  const req = lib.request({ method: 'POST', hostname: u.hostname.replace(/^\\[|\\]$/g, ''), port: u.port || (u.protocol === 'https:' ? 443 : 80), path: u.pathname,
    headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', authorization: 'Bearer ' + j.token, 'content-length': Buffer.byteLength(j.body) }, timeout: 10000 }, (res) => {
    let b = ''; res.on('data', (d) => { b += d; });
    res.on('end', () => { process.stdout.write(JSON.stringify({ status: res.statusCode, retryAfter: res.headers['retry-after'] || null, body: b })); });
  });
  req.on('timeout', () => { req.destroy(new Error('timeout')); });
  req.on('error', () => { process.stdout.write(JSON.stringify({ status: 0 })); });
  req.end(j.body);
});
`;

let rpcId = 0;
// deadline: {at: epoch ms} when the caller (the hook, 2 s) bounds the whole send; the request is cut there and queued.
function post(url, token, tool, args, deadline) {
  const body = JSON.stringify({ jsonrpc: '2.0', id: ++rpcId, method: 'tools/call', params: { name: tool, arguments: args } });
  let limit = 20000;
  if (deadline) {
    limit = deadline.at - Date.now();
    if (limit <= 0) { const u = new C.Unreachable(); u.reason = 'timeout'; throw u; }
  }
  const r = cp.spawnSync(process.execPath, ['-e', HELPER.replace('timeout: 10000', 'timeout: ' + Math.min(10000, Math.max(1, limit)))], { input: JSON.stringify({ url, token, body }), encoding: 'utf8', timeout: limit, maxBuffer: 16 * 1024 * 1024 });
  let o = null;
  try { o = JSON.parse(r.stdout); } catch (e) { /* below */ }
  if (!o || !o.status) { const u = new C.Unreachable(); if (deadline && Date.now() >= deadline.at - 5) u.reason = 'timeout'; throw u; }
  return o;
}

function deadlineOf(ctx) {
  const ms = ctx && ctx.opts && Number(ctx.opts.deadlineMs);
  return Number.isFinite(ms) && ms > 0 ? { at: (ctx.opts.startedAt || Date.now()) + ms } : null;
}

// One exchange; a 429 is waited once (REQ-20) and sent again; a second 429 is "unreachable" so the caller queues.
// Under a deadline a wait past it is not taken: the write is queued instead.
function exchange(url, token, tool, args, deadline) {
  let o = post(url, token, tool, args, deadline);
  if (o.status === 429) {
    const wait = retryWaitMs(o.retryAfter);
    if (deadline && Date.now() + wait >= deadline.at) { const u = new C.Unreachable(); u.reason = 'timeout'; throw u; }
    C.sleepSync(wait);
    o = post(url, token, tool, args, deadline);
    if (o.status === 429) throw new C.Unreachable();
  }
  return o;
}

function textOf(o) {
  let j;
  try { j = JSON.parse(o.body); } catch (e) { throw new C.DeskError('maintenance', 'bad-answer'); }
  if (j.error) throw new C.DeskError('validation_failed');
  const c = j.result && j.result.content && j.result.content[0];
  const text = c && typeof c.text === 'string' ? c.text : '';
  if (j.result && j.result.isError) throw new C.DeskError(/not.?found/i.test(text) ? 'not_found' : 'validation_failed');
  return text;
}
function jsonOf(text) { try { return JSON.parse(text); } catch (e) { return null; } }

// ---- request building --------------------------------------------------------------------------------------------
function toArguments(ctx, args) {
  const a = args || { _: [] };
  const out = {};
  for (const k of Object.keys(a)) if (k !== '_') out[k] = a[k];
  if ((a._ || []).length) out.positional = a._.slice();
  out.project = ctx.code;
  return out;
}
const keyOf = (args) => (args && args._ && args._[0]) || '-';

// The code must be bound to this repository in the user's own registry before any request goes out (REQ-18, AC-15).
function requireBinding(ctx) {
  const e = C.readRegistry()[ctx.code];
  if (!e || e.repoId !== ctx.repoId) throw new C.DeskError('config_invalid', 'project-binding');
}

// Resolves who speaks: the token of the role the floor chose. A missing gate token is a queue, not an error (AC-16).
function connection(req) {
  const role = req.tokenRole || defaultRole();
  const token = tokenOf(role);
  if (!token) {
    if (role === defaultRole()) throw new C.DeskError('config_invalid', 'token-missing');
    const u = new C.Unreachable(); u.reason = 'gate-identity-missing'; throw u;
  }
  return { url: serverUrl(role), token };
}

function failFor(o, key) {
  if (o.status === 401 || o.status === 403) throw new C.DeskError('config_invalid', 'token-rejected');
  if (o.status === 404) throw new C.DeskError('not_found', key);
  if (o.status >= 500) throw new C.Unreachable();
  throw new C.DeskError('validation_failed', key);
}

// ---- port ---------------------------------------------------------------------------------------------------------
function write(ctx, op, req) {
  requireBinding(ctx);
  const cn = connection(req);
  if (op === 'create_issue') return createIssue(ctx, op, req, cn);
  const base = Object.assign(toArguments(ctx, req.args), { idempotencyKey: req.idem });
  const key = keyOf(req.args);
  const dl = deadlineOf(ctx);
  let o = exchange(cn.url, cn.token, op, base, dl);
  if (o.status === 409) {
    // one re-read, one retry (REQ-20); a second conflict is reported, never looped
    const rr = exchange(cn.url, cn.token, REREAD[op] || DEFAULT_REREAD, toArguments(ctx, { _: (req.args && req.args._) || [] }), dl);
    const seen = rr.status === 200 ? jsonOf(textOf(rr)) : null;
    const again = Object.assign({}, base);
    if (seen && seen.version !== undefined) again.expectedVersion = seen.version;
    o = exchange(cn.url, cn.token, op, again, dl);
    if (o.status === 409) throw new C.DeskError('version_conflict', key);
  }
  if (o.status !== 200) failFor(o, key);
  const text = textOf(o);
  const j = jsonOf(text);
  if (j && typeof j.key === 'string') return { key: j.key, state: typeof j.state === 'string' ? j.state : 'ok' };
  return { key: key, state: 'ok' };
}

// ---- project id, per run (spec 0017 P-0; Folds S-03, SC-F1, SC-F3, SC-N4) -------------------------------------------
// get_project {idOrCode: ctx.code} is sent at most once per run (per process) and per connection; the result, id or failure,
// is kept. An Unreachable is not kept: the caller queues and a later run asks again.
const ULID_RE = /^[0-9A-HJKMNP-TV-Z]{26}$/;
const CODE_ASCII = /^[A-Za-z0-9]{1,16}$/; // S-R5-03: server text is never case-folded with String#toUpperCase
const asciiUp = (s) => String(s).replace(/[a-z]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 32));
const STATUS_RE = /^[A-Za-z0-9_.:-]{1,40}$/;
const CURSOR_RE = /^[A-Za-z0-9_-]{1,1024}$/;
const projCache = new Map();
const projKey = (ctx, cn) => [ctx.code, cn.url, C.sha12(cn.token)].join('|');
const codeKeyRe = (ctx) => new RegExp('^' + String(ctx.code).replace(/[^A-Za-z0-9]/g, '') + '-[0-9]{1,6}$', 'i');

function projectIdFor(ctx, cn, dl) {
  const ck = projKey(ctx, cn);
  const kept = projCache.get(ck);
  if (kept) { if (kept.fail) throw new C.DeskError(kept.fail[0], kept.fail[1]); return kept.id; }
  const o = exchange(cn.url, cn.token, 'get_project', { idOrCode: ctx.code }, dl); // Unreachable passes through, not kept
  const fail = (code, key) => { projCache.set(ck, { fail: [code, key] }); throw new C.DeskError(code, key); };
  if (o.status === 401 || o.status === 403) fail('config_invalid', 'token-rejected');
  if (o.status >= 500) throw new C.Unreachable();
  if (o.status !== 200) fail('maintenance', 'project-id');
  let j = null;
  try { j = JSON.parse(o.body); } catch (e) { /* below */ }
  const r = j && j.result;
  if (!j || j.error || !r || r.isError) fail('maintenance', 'project-id');
  const p = r.structuredContent && r.structuredContent.project;
  if (!p || typeof p !== 'object' || typeof p.code !== 'string' || typeof p.id !== 'string' || !CODE_ASCII.test(p.code) || asciiUp(p.code) !== asciiUp(ctx.code) || !ULID_RE.test(p.id)) fail('maintenance', 'project-id');
  projCache.set(ck, { id: p.id });
  return p.id;
}

// ---- create_issue (Folds S-02, SC-F1, SC-F3, SC-N2, SC-N3, S-N01) ------------------------------------------------------
// Titles over 200 characters, a missing title, a third positional or any named key are refused before any request or queueing.
function refused(o) {
  if (o.status === 400 || o.status === 422) return true;
  if (o.status !== 200) return false;
  let j = null;
  try { j = JSON.parse(o.body); } catch (e) { return false; }
  if (!j) return false;
  if (j.error) return true;
  const c = j.result && j.result.content && j.result.content[0];
  const text = c && typeof c.text === 'string' ? c.text : '';
  return Boolean(j.result && j.result.isError && !/not.?found/i.test(text));
}

function createIssue(ctx, op, req, cn) {
  const a = req.args || { _: [] };
  const pos = (a._ || []).map(String);
  if (Object.keys(a).some((k) => k !== '_') || pos.length > 2) throw new C.DeskError('usage', 'create_issue');
  const title = pos[0];
  if (!title || Array.from(title).length > 200) throw new C.DeskError('validation_failed', 'title');
  const dl = deadlineOf(ctx);
  const kept = projCache.get(projKey(ctx, cn));
  if (kept && kept.fail) throw new C.DeskError(kept.fail[0], kept.fail[1]);
  let pid = kept && kept.id;
  if (!pid) {
    // main's request first; only a refusal leads to the mapped request
    const base = Object.assign(toArguments(ctx, req.args), { idempotencyKey: req.idem });
    const o = exchange(cn.url, cn.token, op, base, dl);
    if (o.status === 409) throw new C.DeskError('version_conflict');
    if (!refused(o)) {
      if (o.status !== 200) failFor(o, C.keyLabel(keyOf(req.args)));
      const j = jsonOf(textOf(o));
      if (j && typeof j.key === 'string') return { key: j.key, state: typeof j.state === 'string' ? j.state : 'ok' };
      return { key: keyOf(req.args), state: 'ok' };
    }
    pid = projectIdFor(ctx, cn, dl);
  }
  const send = { projectId: pid, title };
  if (pos[1] !== undefined) send.body = pos[1];
  send.idempotencyKey = req.idem;
  const o2 = exchange(cn.url, cn.token, op, send, dl);
  if (o2.status === 409) throw new C.DeskError('version_conflict');
  if (o2.status === 401 || o2.status === 403) throw new C.DeskError('config_invalid', 'token-rejected');
  if (o2.status >= 500) throw new C.Unreachable();
  if (o2.status !== 200) throw new C.DeskError('validation_failed');
  let j = null;
  try { j = JSON.parse(o2.body); } catch (e) { /* below */ }
  if (!j) throw new C.DeskError('maintenance', 'create-answer');
  if (j.error || (j.result && j.result.isError)) throw new C.DeskError('validation_failed');
  const sc = j.result && j.result.structuredContent;
  if (!sc || typeof sc !== 'object' || typeof sc.key !== 'string' || !codeKeyRe(ctx).test(sc.key)) throw new C.DeskError('maintenance', 'create-answer');
  return { key: sc.key, state: typeof sc.status === 'string' && STATUS_RE.test(sc.status) ? sc.status : 'ok' };
}

// ---- structuredContent reads (Folds S-01, S-04, S-05, S-06, SC-F4) --------------------------------------------------------
const ESC_RE = /[\u0000-\u001f\u007f-\u009f\u2028\u2029\u202a-\u202e\u2066-\u2069\u061c\u200e\u200f\ufeff\u200b-\u200d\u2060-\u2064\u{E0000}-\u{E007F}]/u;
const hexEsc = (c) => '\\u{' + c.toString(16).toUpperCase().padStart(4, '0') + '}';
// printable units; an escape is one unit, so a cut never splits it
const unitsOf = (s, keep) => Array.from(String(s)).map((ch) => (ESC_RE.test(ch) || (keep && !keep.test(ch)) ? hexEsc(ch.codePointAt(0)) : ch));
function cutUnits(units, n) {
  const len = (u) => (u.length > 1 && u[0] === '\\' ? u.length : 1);
  const total = units.reduce((s, u) => s + len(u), 0);
  if (total <= n) return units.join('');
  let s = 0; let out = '';
  for (const u of units) { if (s + len(u) > n - 1) break; s += len(u); out += u; }
  return out + '…';
}
const safeText = (s, n) => (FL.scanSecrets(String(s)).length ? '<secret>' : cutUnits(unitsOf(s), n));
const MAX_LEAVES = 400;
const MAX_BYTES = 64512;
const MAX_DEPTH = 8;

function leavesOf(sc) {
  const out = []; let cut = 0;
  const walk = (v, p) => {
    const kids = Array.isArray(v) ? v.length : (v && typeof v === 'object' ? Object.keys(v).length : -1);
    if (kids > 0) {
      if (p.length >= MAX_DEPTH) { cut++; return; }
      if (Array.isArray(v)) v.forEach((x, i) => walk(x, p.concat(String(i))));
      else for (const k of Object.keys(v)) walk(v[k], p.concat(k));
      return;
    }
    out.push({ p, v });
  };
  const keys = Object.keys(sc);
  for (const k of keys.filter((x) => x === 'untrusted').concat(keys.filter((x) => x !== 'untrusted'))) walk(sc[k], [k]);
  return { out, cut };
}

function formatStructured(r, sc) {
  const nc = sc.nextCursor;
  let next = null;
  if (nc !== undefined && nc !== null) {
    if (typeof nc === 'string' && CURSOR_RE.test(nc) && !FL.scanSecrets(nc).length) next = nc;
    else throw new C.DeskError('maintenance', 'bad-cursor');
  }
  const c = r.content && r.content[0];
  const lines = ['untrusted:summary=' + safeText(c && typeof c.text === 'string' ? c.text : '', 120)];
  const { out, cut } = leavesOf(sc);
  let printed = 0; let bytes = 0;
  for (const l of out) {
    if (printed >= MAX_LEAVES) break;
    const rawPath = l.p.join('.');
    const pathOut = FL.scanSecrets(rawPath).length ? '<secret>' : cutUnits(unitsOfPath(l.p), 200);
    const val = typeof l.v === 'string' ? l.v : (Array.isArray(l.v) ? '[]' : (l.v && typeof l.v === 'object' ? '{}' : JSON.stringify(l.v)));
    const line = 'untrusted:' + pathOut + '=' + safeText(val, 120);
    const b = Buffer.byteLength(line) + 1;
    if (bytes + b > MAX_BYTES) break;
    bytes += b; printed++; lines.push(line);
  }
  const n = out.length - printed + cut;
  if (n > 0) lines.push('warn: sc_truncated ' + n);
  if (next !== null) lines.push('next: ' + next);
  return lines.join('\n');
}
// the path as printable units: each key escaped outside [A-Za-z0-9_-], keys joined by a plain "."
function unitsOfPath(p) {
  const u = [];
  p.forEach((k, i) => { if (i) u.push('.'); for (const x of unitsOf(k, /[A-Za-z0-9_-]/)) u.push(x); });
  return u;
}

function read(ctx, op, req) {
  requireBinding(ctx);
  const cn = connection({});
  const dl = deadlineOf(ctx);
  const a = req.args || { _: [] };
  const pos = (a._ || []).map(String);
  const named = Object.keys(a).filter((k) => k !== '_');
  let args;
  let issueKey = null;
  if (op === 'get_issue') {
    if (pos.length !== 1 || named.length) throw new C.DeskError('usage', 'get_issue');
    issueKey = pos[0];
    if (!codeKeyRe(ctx).test(issueKey)) throw new C.DeskError('not_found', C.keyLabel(issueKey));
    args = { idOrKey: issueKey };
  } else if (op === 'list_issues') {
    if (pos.length || named.some((k) => k !== 'cursor')) throw new C.DeskError('usage', 'list_issues');
    args = { project: ctx.code };
    if (a.cursor !== undefined) {
      if (!CURSOR_RE.test(String(a.cursor)) || FL.scanSecrets(String(a.cursor)).length) throw new C.DeskError('maintenance', 'bad-cursor');
      args.cursor = String(a.cursor);
    }
    if (req.limit) args.limit = req.limit;
  } else {
    args = toArguments(ctx, req.args);
    if (req.fields) args.fields = req.fields;
    if (req.limit) args.limit = req.limit;
  }
  const o = exchange(cn.url, cn.token, op, args, dl);
  if (o.status !== 200) failFor(o, keyOf(req.args));
  const text = textOf(o);
  const r = JSON.parse(o.body).result;
  const sc = r && r.structuredContent;
  if (sc && typeof sc === 'object' && !Array.isArray(sc)) {
    if (issueKey !== null) {
      const pid = projectIdFor(ctx, cn, dl);
      if (!sc.issue || typeof sc.issue !== 'object' || sc.issue.projectId !== pid) throw new C.DeskError('not_found', C.keyLabel(issueKey));
    }
    return formatStructured(r, sc);
  }
  // server text is untrusted: one line per record, every free-text value cut to 120 and prefixed (REQ-4, appsec S-03)
  return C.formatRead(text, req.fields, req.limit);
}

// The list_projects answer read by init (spec 0025 §7 checks 3-6). Any other shape refuses with
// ERR maintenance project-list: nothing is bound and no prompt opens, so a drifted answer never skips the "y".
// Ceiling: a list this long may be one page of a longer one, so its completeness cannot be assumed (appsec S-01).
const MAX_PROJECTS = 100;
const CODE_RE = /^[A-Za-z0-9]{1,16}$/;
const LIST_KEYS = new Set(['items', 'nextCursor', 'next', 'cursor', 'hasMore', 'total']);
function parseProjectList(o) {
  textOf(o); // transport and JSON-RPC errors keep their mapping
  const bad = () => new C.DeskError('maintenance', 'project-list');
  const r = JSON.parse(o.body).result;
  const content = r && r.content;
  if (!Array.isArray(content) || content.length !== 1) throw bad();
  const c = content[0];
  if (!c || typeof c !== 'object' || c.type !== 'text' || typeof c.text !== 'string') throw bad();
  // live TabTab: records in structuredContent, content[0].text is only a summary; the fake and older shapes carry JSON text
  let v = r.structuredContent;
  if (v === undefined) { try { v = JSON.parse(c.text); } catch (e) { throw bad(); } }
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw bad();
  const items = v.items;
  if (!Object.prototype.hasOwnProperty.call(v, 'items') || !Array.isArray(items) || items.length >= MAX_PROJECTS) throw bad();
  for (const k of Object.keys(v)) {
    if (!LIST_KEYS.has(k)) throw bad();
    const x = v[k];
    if ((k === 'nextCursor' || k === 'next' || k === 'cursor') && x !== null && x !== '') throw bad();
    if (k === 'hasMore' && x !== false) throw bad();
    if (k === 'total' && (typeof x !== 'number' || x !== items.length)) throw bad();
  }
  return items.map((p) => {
    if (!p || typeof p !== 'object' || Array.isArray(p) || typeof p.code !== 'string' || !CODE_RE.test(p.code)) throw bad();
    return p.code;
  });
}

// Binds the project code to this repository. A code the server already lists needs a "y" read from the terminal.
function init(ctx) {
  C.ensureDir(ctx.cache);
  C.withLock(ctx.cache, () => {
    const reg = C.readRegistry();
    const e = reg[ctx.code];
    if (e && e.repoId === ctx.repoId) return;
    if (e) throw new C.DeskError('config_invalid', 'code-taken');
    const cn = connection({});
    const o = exchange(cn.url, cn.token, 'list_projects', {});
    if (o.status !== 200) failFor(o, '-');
    const own = String(ctx.code).toUpperCase(); // locale-free on purpose (appsec S-04)
    const listed = parseProjectList(o).some((code) => code.toUpperCase() === own);
    // confirmTty appends ' [y/N] ' itself (spec 0025 AC-12)
    if (listed && FL.confirmTty('Bind project code ' + ctx.code + ' (already on the server) to ' + ctx.root + '?', ctx.opts && ctx.opts.ttyOpen) !== 'yes') throw new C.DeskError('config_invalid', 'project-binding');
    reg[ctx.code] = { repoId: ctx.repoId, backend: 'tabtab' };
    C.writeRegistry(reg);
  });
}

function doctor(ctx) {
  const e = C.readRegistry()[ctx.code];
  const lines = ['desk: backend=tabtab code=' + ctx.code + ' bound=' + (e && e.repoId === ctx.repoId ? 'yes' : 'no')];
  for (const role of [defaultRole(), gateRole()]) {
    const f = path.join(cfgDir(), role + '.token');
    let st; try { st = fs.lstatSync(f); } catch (x) { lines.push('warn: token_missing ' + role); continue; }
    if ((st.mode & 0o777) !== 0o600) lines.push('warn: token_mode ' + role);
    const days = Math.floor((Date.now() - st.mtimeMs) / 86400000);
    if (days > TOKEN_WARN_DAYS) lines.push('warn: token_age ' + role + ' ' + days);
  }
  return lines;
}

// OPEN: the server-side digest (answers, open questions) needs the real read tools (probe P-4).
function summary() { throw new C.DeskError('not_supported'); }

module.exports = { name: 'tabtab', formatsReads: true, init, write, read, doctor, summary, addressOk, retryWaitMs, DEFAULT_URL };
