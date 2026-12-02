'use strict';
// harness/bin/desk/common.js: shared helpers of the desk port (spec 0016): ids, canonical JSON, argument parsing,
// @file expansion, idempotency key, signed queue, lock, git wrapper. No secret list and no identity name here (AC-19).

const fs = require('fs');
const os = require('os');
const path = require('path');
const cp = require('child_process');
const crypto = require('crypto');
const AP = require('../../approval.js');

const canonicalJson = AP.canonicalJson;

class DeskError extends Error {
  constructor(code, key) { super(code); this.code = code; this.key = key || '-'; }
}
class Unreachable extends Error {}

const EXIT = { unknown_op: 2, agent_not_allowed: 4, secret_in_payload: 4 };
const exitOf = (code) => EXIT[code] || 1;

const sha256 = (b) => crypto.createHash('sha256').update(b).digest('hex');
const sha12 = (b) => sha256(b).slice(0, 12);

// ---- ULID -----------------------------------------------------------------------------------------------
const B32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
let lastTime = 0; let lastRand = 0n;
function ulid() {
  let t = Date.now();
  let r;
  if (t <= lastTime) { t = lastTime; r = lastRand + 1n; } else r = BigInt('0x' + crypto.randomBytes(10).toString('hex'));
  if (r >= (1n << 80n)) r = 0n;
  lastTime = t; lastRand = r;
  let ts = '';
  let x = t;
  for (let i = 0; i < 10; i++) { ts = B32[x % 32] + ts; x = Math.floor(x / 32); }
  let rs = '';
  let y = r;
  for (let i = 0; i < 16; i++) { rs = B32[Number(y & 31n)] + rs; y >>= 5n; }
  return ts + rs;
}

// first 32 hex of sha256(project.code | op | canonical args | session)
const idemKey = (code, op, args, session) => sha256([code, op, canonicalJson(args), session].join('|')).slice(0, 32);

// ---- argument parsing ------------------------------------------------------------------------------------
const FORBIDDEN = ['--agent-type', '--role', '--as'];
function parseArgv(argv) {
  const out = { op: argv[0], args: { _: [] }, fields: null, limit: 20, jsonArgs: null, forbidden: null };
  for (let i = 1; i < argv.length; i++) {
    const a = String(argv[i]);
    if (a.startsWith('--') && a.length > 2) {
      let name = a.slice(2); let v;
      const eq = name.indexOf('=');
      if (eq >= 0) { v = name.slice(eq + 1); name = name.slice(0, eq); } else { v = argv[++i]; }
      if (FORBIDDEN.includes('--' + name)) { out.forbidden = '--' + name; continue; }
      if (v === undefined) throw new DeskError('validation_failed');
      if (name === 'fields') out.fields = String(v).split(',').map((s) => s.trim()).filter(Boolean);
      else if (name === 'limit') { const n = parseInt(v, 10); out.limit = Number.isFinite(n) ? Math.max(1, Math.min(100, n)) : 20; }
      else if (name === 'json-args') out.jsonArgs = String(v);
      else out.args[name] = String(v);
    } else out.args._.push(a);
  }
  return out;
}

const anyAtRef = (args) => {
  const vals = [].concat(args._ || [], Object.keys(args).filter((k) => k !== '_').map((k) => args[k]));
  return vals.some((v) => typeof v === 'string' && v.length > 1 && v[0] === '@');
};

// Reads an @path argument: a regular file, no forbidden location, at most 64 KB.
function readAtFile(ref, forbidden) {
  const p = ref.slice(1);
  let real;
  try { real = fs.realpathSync(p); } catch (e) { throw new DeskError('validation_failed'); }
  if (forbidden(real) || forbidden(p)) throw new DeskError('validation_failed');
  let st; try { st = fs.statSync(real); } catch (e) { throw new DeskError('validation_failed'); }
  if (!st.isFile() || st.size > 65536) throw new DeskError('validation_failed');
  return fs.readFileSync(real, 'utf8');
}

function expandArgs(args, forbidden) {
  const out = { _: (args._ || []).slice() };
  const ex = (v) => (typeof v === 'string' && v.length > 1 && v[0] === '@' ? readAtFile(v, forbidden) : v);
  out._ = out._.map(ex);
  for (const k of Object.keys(args)) if (k !== '_') out[k] = ex(args[k]);
  return out;
}

function strings(o, acc) {
  acc = acc || [];
  if (typeof o === 'string') acc.push(o);
  else if (Array.isArray(o)) o.forEach((x) => strings(x, acc));
  else if (o && typeof o === 'object') for (const k of Object.keys(o)) { acc.push(k); strings(o[k], acc); }
  return acc;
}

// ---- read formatting (REQ-4) ---------------------------------------------------------------------------------
// Every free-text value read from a backend is one line, cut to 120 characters and prefixed `untrusted:`.
const oneLine = (s, n) => String(s).replace(/\r?\n/g, '⏎').slice(0, n);
const untrusted = (v) => 'untrusted:' + oneLine(v, 120);
const SAFE_VALUE = /^[A-Za-z0-9_.:-]{1,40}$/;
// A backend answer (JSON records or raw text) as port output. Record fields that are not a short plain token are free text.
function formatRead(text, fields, limit) {
  const max = limit || 20;
  let j = null; try { j = JSON.parse(text); } catch (e) { j = null; }
  const recs = Array.isArray(j) ? j : (j && Array.isArray(j.records) ? j.records : null);
  if (recs) {
    return recs.filter((r) => r && typeof r === 'object').slice(0, max).map((r) => {
      const key = SAFE_VALUE.test(String(r.key || '')) ? String(r.key) : '-';
      const fl = (fields || ['state', 'title']).filter((f) => f !== 'key');
      return key + ' ' + fl.map((f) => {
        const v = r[f];
        if (v === undefined || v === null || v === '') return f + '=-';
        const s = typeof v === 'string' ? v : JSON.stringify(v);
        return f + '=' + (SAFE_VALUE.test(s) ? s : '"' + untrusted(s).replace(/"/g, "'") + '"');
      }).join(' ');
    }).join('\n');
  }
  if (j && typeof j.text === 'string') text = j.text;
  return String(text).split(/\r?\n/).filter((l) => l.trim() !== '').slice(0, max).map(untrusted).join('\n');
}

// ---- files and directories ---------------------------------------------------------------------------------
function ensureDir(p, mode) {
  mode = mode || 0o700;
  fs.mkdirSync(p, { recursive: true, mode });
  try { fs.chmodSync(p, mode); } catch (e) { /* not ours */ }
  return p;
}
const configDir = () => path.join(os.homedir(), '.config', 'agency');
const cacheRoot = () => path.join(os.homedir(), '.cache', 'agency');

function writeAtomic(file, data, mode) {
  const tmp = file + '.tmp' + process.pid + '-' + crypto.randomBytes(3).toString('hex');
  fs.writeFileSync(tmp, data, { mode: mode || 0o600 });
  fs.renameSync(tmp, file);
}

function readRegistry() {
  try { return JSON.parse(fs.readFileSync(path.join(configDir(), 'projects.json'), 'utf8')); } catch (e) { return {}; }
}
function writeRegistry(o) {
  ensureDir(configDir());
  writeAtomic(path.join(configDir(), 'projects.json'), JSON.stringify(o, null, 2) + '\n', 0o600);
}

// ---- git ---------------------------------------------------------------------------------------------------
function git(cwd, args, o) {
  o = o || {};
  const env = Object.assign({}, process.env, o.env || {});
  for (const k of ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'GIT_PREFIX']) delete env[k];
  env.GIT_TERMINAL_PROMPT = '0';
  const r = cp.spawnSync('git', ['-C', cwd].concat(args), { encoding: 'utf8', env, input: o.input, maxBuffer: 64 * 1024 * 1024 });
  return { status: r.status, stdout: r.stdout || '', stderr: r.stderr || '' };
}
function repoTop(cwd) {
  const r = git(cwd, ['rev-parse', '--show-toplevel']);
  if (r.status !== 0) return null;
  try { return fs.realpathSync(r.stdout.trim()); } catch (e) { return null; }
}
function mainWorktree(top) {
  const r = git(top, ['rev-parse', '--git-common-dir']);
  if (r.status !== 0) return top;
  const common = path.resolve(top, r.stdout.trim());
  if (path.basename(common) !== '.git') return top;
  try { return fs.realpathSync(path.dirname(common)); } catch (e) { return top; }
}

// ---- lock ----------------------------------------------------------------------------------------------------
const sleepSync = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
const held = new Set();

function withLock(cacheDir, fn) {
  const lock = path.join(cacheDir, 'lock');
  if (held.has(lock)) return fn();
  ensureDir(cacheDir);
  const t0 = Date.now();
  for (;;) {
    try { fs.mkdirSync(lock, { mode: 0o700 }); break; } catch (e) { if (e.code !== 'EEXIST') throw e; }
    let owner = null; let started = 0;
    try { owner = JSON.parse(fs.readFileSync(path.join(lock, 'owner'), 'utf8')); } catch (e) { /* owner not written yet */ }
    try { started = owner && owner.start ? owner.start : fs.statSync(lock).mtimeMs; } catch (e) { continue; }
    if (Date.now() - started > 30000 && !(owner && owner.pid && alive(owner.pid))) {
      let again = null; try { again = JSON.parse(fs.readFileSync(path.join(lock, 'owner'), 'utf8')); } catch (e) { /* same */ }
      if (JSON.stringify(again) === JSON.stringify(owner)) fs.rmSync(lock, { recursive: true, force: true });
      continue;
    }
    if (Date.now() - t0 >= 5000) throw new DeskError('maintenance', 'lock-timeout');
    sleepSync(30 + Math.floor(Math.random() * 40));
  }
  try { fs.writeFileSync(path.join(lock, 'owner'), JSON.stringify({ pid: process.pid, start: Date.now() })); } catch (e) { /* lock still held by the dir */ }
  held.add(lock);
  try { return fn(); } finally { held.delete(lock); fs.rmSync(lock, { recursive: true, force: true }); }
}

// ---- signed queue ---------------------------------------------------------------------------------------------
function queueKey(create) {
  const p = path.join(configDir(), 'queue.key');
  try { const k = fs.readFileSync(p); if (k.length === 32) return k; } catch (e) { /* none yet */ }
  if (!create) return null;
  ensureDir(configDir());
  try { fs.writeFileSync(p, crypto.randomBytes(32), { mode: 0o600, flag: 'wx' }); } catch (e) { /* raced */ }
  try { fs.chmodSync(p, 0o600); } catch (e) { /* ignore */ }
  return fs.readFileSync(p);
}
function macOf(key, entry) {
  const c = Object.assign({}, entry); delete c.mac;
  return crypto.createHmac('sha256', key).update(canonicalJson(c)).digest('hex');
}
function macValid(key, entry) {
  if (!key || !entry || typeof entry.mac !== 'string') return false;
  const want = Buffer.from(macOf(key, entry)); const got = Buffer.from(entry.mac);
  return want.length === got.length && crypto.timingSafeEqual(want, got);
}
const queueDir = (cache) => path.join(cache, 'queue');

function queueList(cache) {
  const dir = queueDir(cache);
  let names = [];
  try { names = fs.readdirSync(dir).filter((f) => f.endsWith('.json')); } catch (e) { return []; }
  const rows = names.map((f) => {
    let entry = null;
    try { entry = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); } catch (e) { /* kept as invalid */ }
    return { file: path.join(dir, f), name: f, entry };
  });
  rows.sort((a, b) => ((a.entry && a.entry.q) || 0) - ((b.entry && b.entry.q) || 0) || (a.name < b.name ? -1 : 1));
  return rows;
}

function queueAdd(cache, entry) {
  const key = queueKey(true);
  const dir = ensureDir(queueDir(cache));
  let q = queueList(cache).reduce((m, r) => Math.max(m, (r.entry && r.entry.q) || 0, parseInt(r.name, 10) || 0), 0) + 1;
  for (;;) {
    const e = Object.assign({}, entry, { q });
    e.mac = macOf(key, e);
    try { fs.writeFileSync(path.join(dir, String(q).padStart(6, '0') + '.json'), JSON.stringify(e), { mode: 0o600, flag: 'wx' }); return q; } catch (err) { if (err.code !== 'EEXIST') throw err; q++; }
  }
}

// ---- signing through approval.js ---------------------------------------------------------------------------------
function signViaApproval(harnessDir, ev, keyPath) {
  if (!fs.existsSync(keyPath)) return null;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'desk-sign-'));
  try {
    const f = path.join(dir, 'event.json');
    fs.writeFileSync(f, JSON.stringify(ev), { mode: 0o600 });
    const r = cp.spawnSync(process.execPath, [path.join(harnessDir, 'approval.js'), 'sign-event', f, keyPath], { stdio: ['inherit', 'pipe', 'inherit'], encoding: 'utf8', env: process.env });
    const sig = (r.stdout || '').trim();
    return r.status === 0 && sig ? sig : null;
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

module.exports = {
  DeskError, Unreachable, exitOf, canonicalJson, sha256, sha12, ulid, idemKey, parseArgv, anyAtRef, readAtFile, expandArgs, strings,
  ensureDir, configDir, cacheRoot, writeAtomic, readRegistry, writeRegistry, git, repoTop, mainWorktree, withLock, sleepSync,
  queueKey, macOf, macValid, queueList, queueAdd, signViaApproval, untrusted, formatRead,
};
