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

function read(ctx, op, req) {
  requireBinding(ctx);
  const cn = connection({});
  const args = toArguments(ctx, req.args);
  if (req.fields) args.fields = req.fields;
  if (req.limit) args.limit = req.limit;
  const o = exchange(cn.url, cn.token, op, args, deadlineOf(ctx));
  if (o.status !== 200) failFor(o, keyOf(req.args));
  // server text is untrusted: one line per record, every free-text value cut to 120 and prefixed (REQ-4, appsec S-03)
  return C.formatRead(textOf(o), req.fields, req.limit);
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
