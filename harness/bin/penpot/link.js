'use strict';
// harness/bin/penpot/link.js: `link` subcommand (spec 0019 CB-7, CB-16). Terminal only.
// Order: tty -> (non-loopback confirm) -> identity -> token -> profile -> project -> store.
// The token is held in memory only: never in argv, env, stdout, a log. Redirects are never followed.

const fs = require('fs');
const path = require('path');
const http = require('http');
const https = require('https');
const cp = require('child_process');
const crypto = require('crypto');
const I = require('./install.js');

const PIN = JSON.parse(fs.readFileSync(path.resolve(__dirname, '..', '..', 'penpot', 'pin.json'), 'utf8'));
const ZERO = '00000000-0000-0000-0000-000000000000';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const RPC = '/api/rpc/command/';
const MAXB = 1024 * 1024;
// test seam: link({timeoutMs}) shortens the per-call timeout (default 5000 ms); a module-call argument, never the environment (CB-17)
let TIMEOUT = 5000;
const timeoutMs = () => TIMEOUT;

class Fail extends Error { constructor(code, exit) { super(code); this.code = code; this.exit = exit || 1; } }

// one request, no redirect, optional JSON body. Resolves {status, json} or {error}.
function call(url, method, p, token, body) {
  const lib = url.protocol === 'https:' ? https : http;
  const payload = body === undefined ? null : Buffer.from(JSON.stringify(body));
  return new Promise((resolve) => {
    let done = false; let req;
    const fin = (v) => { if (!done) { done = true; clearTimeout(timer); resolve(v); } };
    const timer = setTimeout(() => { fin({ error: 'timeout' }); try { req.destroy(); } catch (e) { /* closed */ } }, timeoutMs());
    const headers = { Accept: 'application/json' };
    if (token) headers.Authorization = 'Token ' + token;
    if (payload) { headers['Content-Type'] = 'application/json'; headers['Content-Length'] = payload.length; }
    try {
      req = lib.request({ hostname: url.hostname, port: url.port || (url.protocol === 'https:' ? 443 : 80), path: p, method, headers, agent: false }, (res) => {
        const chunks = []; let size = 0;
        res.on('data', (c) => { size += c.length; if (size > MAXB) { fin({ status: res.statusCode, json: undefined }); res.destroy(); } else chunks.push(c); });
        res.on('end', () => {
          let json; try { json = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch (e) { json = undefined; }
          fin({ status: res.statusCode, json });
        });
        res.on('error', () => fin({ error: 'other' }));
        res.on('aborted', () => fin({ error: 'other' }));
      });
      req.on('error', () => fin({ error: 'other' }));
      if (payload) req.write(payload);
      req.end();
    } catch (e) { fin({ error: 'other' }); }
  });
}

const openTty = () => { try { return fs.openSync('/dev/tty', fs.constants.O_RDWR); } catch (e) { return null; } };
function readLine(fd) {
  const b = Buffer.alloc(1); let s = '';
  for (;;) {
    let n;
    try { n = fs.readSync(fd, b, 0, 1, null); } catch (e) { if (e.code === 'EAGAIN') continue; return s; }
    if (n === 0) return s;
    const c = b.toString('latin1');
    if (c === '\n' || c === '\r') return s;
    s += c;
  }
}
function stty(tty, arg) { try { cp.spawnSync('stty', [arg], { stdio: [tty, 'ignore', 'ignore'] }); } catch (e) { /* best effort */ } }
function promptHidden(tty) {
  stty(tty, '-echo');
  fs.writeSync(tty, 'Penpot access token (hidden): ');
  const s = readLine(tty);
  stty(tty, 'echo');
  fs.writeSync(tty, '\n');
  return s.trim();
}

// 401 -> token_invalid; 404 endpoint_missing; timeout; 5xx server_error; else `other`
function netErr(r, other) {
  if (r.error === 'timeout') return 'timeout';
  if (r.error) return 'unreachable';
  if (r.status === 401) return 'token_invalid';
  if (r.status === 404) return 'endpoint_missing';
  if (r.status >= 500) return 'server_error';
  return other;
}

function identityOk(r) {
  if (r.error || r.status !== PIN.identity.status) return false;
  const j = r.json; const m = PIN.identity.marker;
  return !!j && typeof j === 'object' && j.id === m.id && j.fullname === m.fullname;
}

function tokenFromFile(file, dir) {
  let st;
  try { st = fs.lstatSync(file); } catch (e) { return null; }
  if (st.isSymbolicLink()) throw new Fail('symlink', 4);
  const ds = fs.lstatSync(dir);
  if (!st.isFile() || (st.mode & 0o777) !== 0o600 || (ds.mode & 0o777) !== 0o700) throw new Fail('token_mode', 4);
  return fs.readFileSync(file, 'utf8').trim();
}

const pick = (o, a, b) => (o && o[a] !== undefined ? o[a] : o && o[b]);

// atomic store: temp files in dir, rename into place; on any error restore and remove temps.
function store(dir, files) {
  const tmps = []; const backups = []; const done = [];
  const rnd = () => crypto.randomBytes(6).toString('hex');
  const rm = (f) => { try { fs.unlinkSync(f); } catch (e) { /* gone */ } };
  try {
    for (const f of files) {
      const t = path.join(dir, '.' + f.name + '.tmp-' + rnd());
      tmps.push(t);
      const fd = fs.openSync(t, 'wx', 0o600);
      try { fs.writeSync(fd, f.data); } finally { fs.closeSync(fd); }
    }
    files.forEach((f, i) => {
      const target = path.join(dir, f.name);
      let existed = false;
      try { fs.lstatSync(target); existed = true; } catch (e) { /* absent */ }
      if (existed) {
        const bak = path.join(dir, '.' + f.name + '.bak-' + rnd());
        fs.linkSync(target, bak);
        backups.push({ target, bak });
      }
      fs.renameSync(tmps[i], target);
      done.push(target);
    });
    for (const b of backups) rm(b.bak);
  } catch (e) {
    for (const t of done) {
      const b = backups.find((x) => x.target === t);
      try { if (b) fs.renameSync(b.bak, t); else fs.unlinkSync(t); } catch (e2) { /* best effort */ }
    }
    for (const b of backups) rm(b.bak);
    for (const t of tmps) rm(t);
    throw new Fail('write_failed');
  }
}

// opts: {url (parsed by url.js), code, projectName}. Returns {code, line}.
async function link(opts) {
  TIMEOUT = (typeof opts.timeoutMs === 'number' && opts.timeoutMs >= 100 && opts.timeoutMs <= 60000) ? opts.timeoutMs : 5000;
  const tty = opts.tty !== undefined ? opts.tty : openTty();
  if (tty === null) return { code: 3, line: 'REFUSED: needs your terminal' };
  try {
    const url = opts.url;
    const dir = path.join(I.home(), '.config', 'penpot');
    if (!url.loopback) {
      fs.writeSync(tty, '\nPenpot host: ' + I.sanitize(url.hostname) + '\nThe token will be sent to this host. Type the host name to confirm: ');
      const a = readLine(tty).trim();
      fs.writeSync(tty, '\n');
      if (a !== url.hostname) throw new Fail('confirm_declined');
    }
    // (1) identity: unauthenticated, no redirect
    const idr = await call(url, PIN.identity.method, PIN.identity.path, null);
    if (idr.error === 'timeout') throw new Fail('timeout');
    if (idr.error) throw new Fail('unreachable');
    if (!identityOk(idr)) throw new Fail('not_penpot');
    // (2) token: file (mode 600 in dir 700) or hidden prompt
    let dirExists = true;
    try { if (fs.lstatSync(dir).isSymbolicLink()) throw new Fail('symlink', 4); } catch (e) { if (e instanceof Fail) throw e; dirExists = false; }
    let token = dirExists ? tokenFromFile(path.join(dir, opts.code + '.token'), dir) : null;
    const fromFile = token !== null;
    if (!fromFile) token = opts.token !== undefined ? opts.token : promptHidden(tty);
    if (!token || token.length > 4096 || /[^\x21-\x7e]/.test(token)) throw new Fail('token_invalid');
    // (3) profile: 200, JSON, canonical UUID id other than the anonymous zero UUID
    const pr = await call(url, 'GET', PIN.auth.profile_call, token);
    if (pr.error || pr.status !== 200) throw new Fail(netErr(pr, 'token_invalid'));
    const pj = pr.json;
    if (!pj || typeof pj !== 'object' || typeof pj.id !== 'string' || !UUID.test(pj.id) || pj.id === ZERO) throw new Fail('token_invalid');
    const expires = pick(pj, 'expiresAt', 'expires-at');
    // (4) project in the default team
    const tr = await call(url, 'GET', RPC + 'get-teams', token);
    if (tr.error || tr.status !== 200) throw new Fail(netErr(tr, 'server_error'));
    if (!Array.isArray(tr.json)) throw new Fail('server_error');
    const team = tr.json.find((t) => t && (t.isDefault === true || t['is-default'] === true));
    if (!team || typeof team.id !== 'string' || !UUID.test(team.id)) throw new Fail('server_error');
    const lr = await call(url, 'GET', RPC + 'get-projects?team-id=' + encodeURIComponent(team.id), token);
    if (lr.error || lr.status !== 200) throw new Fail(netErr(lr, 'server_error'));
    if (!Array.isArray(lr.json)) throw new Fail('server_error');
    const same = lr.json.filter((p) => p && p.name === opts.projectName);
    if (same.length > 1) throw new Fail('ambiguous_project');
    let proj; let how;
    if (same.length === 1) { proj = same[0]; how = 'reused'; } else {
      const cr = await call(url, 'POST', RPC + 'create-project', token, { 'team-id': team.id, name: opts.projectName });
      if (cr.error || cr.status !== 200) throw new Fail(netErr(cr, 'server_error'));
      if (!cr.json || typeof cr.json !== 'object') throw new Fail('server_error');
      proj = cr.json; how = 'created';
    }
    if (typeof proj.id !== 'string' || !UUID.test(proj.id)) throw new Fail('server_error');
    // (5) store, only now
    try { fs.mkdirSync(dir, { recursive: true, mode: 0o700 }); } catch (e) { throw new Fail('write_failed'); }
    const files = [];
    if (!fromFile) files.push({ name: opts.code + '.token', data: token + '\n' });
    files.push({ name: opts.code + '.url', data: url.href + '\n' });
    files.push({ name: opts.code + '.project', data: proj.id + '\n' });
    store(dir, files);
    let line = 'penpot: linked ' + I.sanitize(url.href) + ' project ' + how + ' ' + I.sanitize(typeof proj.name === 'string' ? proj.name : opts.projectName);
    if (typeof expires === 'string' && expires) line += ' expires ' + I.sanitize(expires);
    return { code: 0, line };
  } catch (e) {
    if (e instanceof Fail) return { code: e.exit, line: 'ERR ' + e.code };
    return { code: 4, line: 'ERR policy' };
  }
}

// hasToken: true when a valid token file (mode 600 in dir 700) exists for the code; throws Fail on a bad mode or symlink.
function hasToken(code) {
  const dir = path.join(I.home(), '.config', 'penpot');
  try { if (fs.lstatSync(dir).isSymbolicLink()) throw new Fail('symlink', 4); } catch (e) { if (e instanceof Fail) throw e; return false; }
  return tokenFromFile(path.join(dir, code + '.token'), dir) !== null;
}

module.exports = { link, ZERO, hasToken, promptHidden, Fail };
