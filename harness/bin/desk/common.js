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

const EXIT = { unknown_op: 2, usage: 2, agent_not_allowed: 4, secret_in_payload: 4 };
const exitOf = (code) => EXIT[code] || 1;

const sha256 = (b) => crypto.createHash('sha256').update(b).digest('hex');
const sha12 = (b) => sha256(b).slice(0, 12);

// ---- ULID -----------------------------------------------------------------------------------------------
const B32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
let lastTime = 0; let lastRand = 0n;
function ulid(atMs) {
  let t = Date.now();
  let r;
  if (typeof atMs === 'number') { t = atMs; r = BigInt('0x' + crypto.randomBytes(10).toString('hex')); } else if (t <= lastTime) { t = lastTime; r = lastRand + 1n; } else r = BigInt('0x' + crypto.randomBytes(10).toString('hex'));
  if (r >= (1n << 80n)) r = 0n;
  if (typeof atMs !== 'number') { lastTime = t; lastRand = r; }
  let ts = '';
  let x = t;
  for (let i = 0; i < 10; i++) { ts = B32[x % 32] + ts; x = Math.floor(x / 32); }
  let rs = '';
  let y = r;
  for (let i = 0; i < 16; i++) { rs = B32[Number(y & 31n)] + rs; y >>= 5n; }
  return ts + rs;
}

// time of a ULID file name (first 10 characters) in ms; null when not a ULID
function ulidMs(name) {
  const n = String(name);
  if (n.length < 10) return null;
  let t = 0;
  for (let i = 0; i < 10; i++) { const v = B32.indexOf(n[i]); if (v < 0) return null; t = t * 32 + v; }
  return t;
}
const ULID_FILE = /^[0-9A-HJKMNP-TV-Z]{26}\.json$/;
const QUEUE_FILE = /^[0-9]{6}\.json$/;
const QUEUE_CAP = 1000;
const KEY_SHAPE = /^(?:[A-Za-z]{1,10}-[0-9]{1,6}|spec-[0-9]{4})$/;

// Path and username scan (spec 0017 §7.2): 'path' | 'username' | null. Never returns the match.
function pathKind(text) {
  const FL = require('../../desk-floor.js');
  const o = { user: os.userInfo().username, home: os.homedir() };
  const s = String(text);
  let names = [];
  try { names = FL.scanPaths(s, o).concat(FL.scanPaths(s.replace(/\\/g, ''), o)); } catch (e) { return 'path'; }
  if (!names.length) return null;
  return names.some((n) => !/(^|:)username$/.test(n)) ? 'path' : 'username';
}
// a key label for logs and records: key-shaped, else '?', none '-'; a path hit also gives '?'
const keyLabel = (k) => (k === undefined || k === null || k === '-' ? '-' : KEY_SHAPE.test(String(k)) && !pathKind(String(k)) ? String(k) : '?');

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
// spec 0017 §7.2: the absolute git recorded at install (`<cacheRoot>/git-path`), else /usr/bin/git; never a PATH lookup
// (a planted `git` first in PATH is not run). Read on every call: the spawn dominates, and a stale cache cannot mislead.
function gitBin() {
  try {
    const f = path.join(cacheRoot(), 'git-path');
    const st = fs.lstatSync(f);
    if (st.isFile() && st.size > 0 && st.size < 4096) {
      const s = fs.readFileSync(f, 'utf8').trim();
      if (path.isAbsolute(s) && !/[\n\r\0]/.test(s) && fs.statSync(s).isFile()) return s;
    }
  } catch (e) { /* fall through */ }
  return fs.existsSync('/usr/bin/git') ? '/usr/bin/git' : 'git';
}
// core.fsmonitor and core.hooksPath are config keys that run code of the repo being opened: always off here
// appsec S-04: clean/smudge filters are named by gitattributes and defined in the repo config; the user/system attribute
// files are off and attributes are read from the empty tree, so the repo's own .gitattributes names no filter.
// Not closed: `.git/info/attributes` (README, Bilinen boşluklar).
const GIT_SAFE = ['-c', 'core.fsmonitor=', '-c', 'core.hooksPath=/dev/null', '-c', 'core.attributesFile=/dev/null'];
// N-2: the empty tree id depends on the repo's object format (sha1 or sha256); read per repo, cached per cwd.
const EMPTY_TREES = { sha1: '4b825dc642cb6eb9a060e54bf8d69288fbee4904', sha256: '6ef19b41225c5369f1c104d45d8d85efa9b057b53b14b4b9b939dd74decc5321' };
const emptyTreeCache = new Map();
function emptyTree(cwd, env) {
  if (emptyTreeCache.has(cwd)) return emptyTreeCache.get(cwd);
  const r = cp.spawnSync(gitBin(), GIT_SAFE.concat(['-C', cwd, 'rev-parse', '--show-object-format']), { encoding: 'utf8', env });
  const id = r.status === 0 && (r.stdout || '').trim() === 'sha256' ? EMPTY_TREES.sha256 : EMPTY_TREES.sha1;
  if (r.status === 0) emptyTreeCache.set(cwd, id);
  return id;
}
function git(cwd, args, o) {
  o = o || {};
  const env = Object.assign({}, process.env, o.env || {});
  for (const k of ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'GIT_PREFIX']) delete env[k];
  env.GIT_TERMINAL_PROMPT = '0';
  env.GIT_ATTR_NOSYSTEM = '1';
  env.GIT_ATTR_SOURCE = emptyTree(cwd, env);
  const r = cp.spawnSync(gitBin(), GIT_SAFE.concat(['-C', cwd], args), { encoding: 'utf8', env, input: o.input, maxBuffer: 64 * 1024 * 1024 });
  return { status: r.status, stdout: r.stdout || '', stderr: r.stderr || '' };
}
// Spawn-free fast path (AC-40 warm path): a plain checkout whose `.git` is a directory. Anything else (linked worktree,
// submodule, GIT_DIR in the env, cwd inside .git, no repo found) returns null and the caller asks git.
function fastTop(cwd) {
  if (process.env.GIT_DIR || process.env.GIT_WORK_TREE || process.env.GIT_COMMON_DIR) return null;
  try {
    let d = fs.realpathSync(cwd);
    if (d.split(path.sep).includes('.git')) return null;
    for (;;) {
      // appsec LOW: a `.git` directory counts only as a git dir (HEAD file plus objects dir); anything else: ask git
      try {
        const g = path.join(d, '.git');
        if (!fs.lstatSync(g).isDirectory()) return null;
        if (fs.statSync(path.join(g, 'HEAD')).isFile() && fs.statSync(path.join(g, 'objects')).isDirectory()) return d;
        return null;
      } catch (e) { if (fs.existsSync(path.join(d, '.git'))) return null; /* none here */ }
      const up = path.dirname(d);
      if (up === d) return null;
      d = up;
    }
  } catch (e) { return null; }
}
// git dir and common dir of a worktree root, read from files; null = ask git
function gitDirOf(dir) {
  try {
    const g = path.join(dir, '.git');
    if (fs.lstatSync(g).isDirectory()) return { gitDir: g, common: g };
    const m = /^gitdir: (.+)\n?$/.exec(fs.readFileSync(g, 'utf8'));
    if (!m) return null;
    const gd = path.resolve(dir, m[1]);
    let common = gd;
    try { common = path.resolve(gd, fs.readFileSync(path.join(gd, 'commondir'), 'utf8').trim()); } catch (e) { /* not a linked dir */ }
    return { gitDir: gd, common };
  } catch (e) { return null; }
}
// a ref's commit from a loose file or packed-refs; null = unknown (reftable, missing, odd), ask git
function resolveRef(common, ref) {
  if (!/^refs\/[A-Za-z0-9._\/-]+$/.test(ref) || ref.includes('..')) return null;
  try {
    const s = fs.readFileSync(path.join(common, ref), 'utf8').trim();
    return /^[0-9a-f]{40}$/.test(s) ? s : null;
  } catch (e) { /* maybe packed */ }
  try {
    for (const l of fs.readFileSync(path.join(common, 'packed-refs'), 'utf8').split('\n')) {
      const m = /^([0-9a-f]{40}) (\S+)$/.exec(l);
      if (m && m[2] === ref) return m[1];
    }
  } catch (e) { /* none */ }
  return null;
}
// HEAD commit of a worktree directory; null = ask git
function headSha(dir) {
  const g = gitDirOf(dir);
  if (!g) return null;
  try {
    const h = fs.readFileSync(path.join(g.gitDir, 'HEAD'), 'utf8').trim();
    if (/^[0-9a-f]{40}$/.test(h)) return h;
    const m = /^ref: (refs\/\S+)$/.exec(h);
    return m ? resolveRef(g.common, m[1]) : null;
  } catch (e) { return null; }
}
function repoTop(cwd) {
  const f = fastTop(cwd);
  if (f) return f;
  const r = git(cwd, ['rev-parse', '--show-toplevel']);
  if (r.status !== 0) return null;
  try { return fs.realpathSync(r.stdout.trim()); } catch (e) { return null; }
}
function mainWorktree(top) {
  try { if (!process.env.GIT_DIR && !process.env.GIT_COMMON_DIR && fs.lstatSync(path.join(top, '.git')).isDirectory()) return fs.realpathSync(top); } catch (e) { /* ask git */ }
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
  return withLock(cache, () => {
    const dir = ensureDir(queueDir(cache));
    const rows = queueList(cache);
    if (rows.length >= QUEUE_CAP) throw new DeskError('queue_full');
    let q = rows.reduce((m, r) => Math.max(m, (r.entry && r.entry.q) || 0, parseInt(r.name, 10) || 0), 0) + 1;
    for (;;) {
      const e = Object.assign({}, entry, { q });
      e.mac = macOf(key, e);
      try { fs.writeFileSync(path.join(dir, String(q).padStart(6, '0') + '.json'), JSON.stringify(e), { mode: 0o600, flag: 'wx' }); return q; } catch (err) { if (err.code !== 'EEXIST') throw err; q++; }
    }
  });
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
  ensureDir, configDir, cacheRoot, writeAtomic, readRegistry, writeRegistry, git, repoTop, mainWorktree, gitDirOf, resolveRef, headSha, withLock, sleepSync,
  queueKey, macOf, macValid, queueList, queueAdd, ulidMs, ULID_FILE, QUEUE_FILE, QUEUE_CAP, pathKind, keyLabel, signViaApproval, untrusted, formatRead,
};
