'use strict';
// harness/bin/penpot/install.js: install discovery and `up` (spec 0019 CB-2..CB-6).
// Docker is run from PATH with an argv allowlist. The rendered compose config holds secrets from .env:
// it is parsed in memory, never printed, logged or stored. Only derived facts leave this file.

const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
const U = require('./url.js');

const PIN_FILE = path.resolve(__dirname, '..', '..', 'penpot', 'pin.json');
const PIN_OVERRIDE = path.resolve(__dirname, '..', '..', 'penpot', 'docker-compose.pin.yaml');
const CAP = 64 * 1024;
const COMPOSE = 'docker-compose.yaml';
const EXPORT = 'docker-compose.export.yaml';
const OVERRIDE_COPY = 'docker-compose.pin.yaml';

const home = () => os.homedir();
const sanitize = (s) => String(s).replace(/[\u0000-\u001f\u007f-\u009f]/g, '').slice(0, 80);
function tilde(p) {
  const h = home();
  return p === h ? '~' : (p.startsWith(h + path.sep) ? '~' + p.slice(h.length) : p);
}

// readCapped: lstat first, regular file only, O_NOFOLLOW, at most `cap` bytes. Never throws.
function readCapped(file, cap) {
  let st;
  try { st = fs.lstatSync(file); } catch (e) { return { state: 'none' }; }
  if (st.isSymbolicLink() || !st.isFile()) return { state: 'symlink' };
  let fd;
  try {
    fd = fs.openSync(file, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW);
    const buf = Buffer.alloc(cap || CAP);
    const n = fs.readSync(fd, buf, 0, buf.length, 0);
    return { state: 'ok', text: buf.toString('utf8', 0, n) };
  } catch (e) {
    return { state: 'none' };
  } finally {
    if (fd !== undefined) { try { fs.closeSync(fd); } catch (e) { /* closed */ } }
  }
}

function candidates() {
  const list = [];
  if (process.env.PENPOT_HOME) list.push(process.env.PENPOT_HOME);
  list.push(path.join(home(), 'Desktop', 'Projects', 'penpot'));
  try {
    const base = path.join(home(), '.local', 'share', 'penpot');
    for (const n of fs.readdirSync(base).sort()) list.push(path.join(base, n));
  } catch (e) { /* none */ }
  return list;
}

// findInstall: first candidate whose docker-compose.yaml names penpotapp/ (substring check, no YAML parse).
function findInstall() {
  for (const dir of candidates()) {
    const r = readCapped(path.join(dir, COMPOSE), CAP);
    if (r.state === 'ok' && r.text.includes('penpotapp/')) return dir;
  }
  return null;
}

// ---- docker (PATH) with argv allowlist ----
const FILE_RE = /^docker-compose[A-Za-z0-9._-]*\.ya?ml$/;
function allowed(a) {
  if (a.length === 1 && a[0] === 'info') return true;
  if (a.length === 3 && a[0] === 'compose' && a[1] === 'version' && a[2] === '--short') return true;
  if (a[0] !== 'compose') return false;
  let i = 1;
  let files = 0;
  while (a[i] === '-f') {
    if (!FILE_RE.test(a[i + 1] || '')) return false;
    files++; i += 2;
  }
  if (files === 0) return false;
  const rest = a.slice(i).join(' ');
  return rest === 'config --format json' || rest === 'up -d' || rest === 'ps';
}
function docker(args, cwd, timeout) {
  if (!allowed(args)) throw new Error('docker argv not allowed');
  const r = cp.spawnSync('docker', args, {
    cwd: cwd || undefined, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'], timeout: timeout || 60000,
  });
  return { ok: !r.error && r.status === 0, stdout: r.stdout || '' };
}
const fileArgs = (files) => files.reduce((a, f) => a.concat(['-f', f]), []);
function renderConfig(files, dir) {
  const r = docker(['compose'].concat(fileArgs(files), ['config', '--format', 'json']), dir);
  if (!r.ok) return null;
  try { const j = JSON.parse(r.stdout); return j && typeof j === 'object' ? j : null; } catch (e) { return null; }
}
function cmpVersion(s, min) {
  const a = String(s).trim().replace(/^v/, '').split('.').map((x) => parseInt(x, 10));
  const b = min.split('.').map((x) => parseInt(x, 10));
  for (let i = 0; i < 3; i++) {
    const x = a[i] || 0; const y = b[i] || 0;
    if (x !== y) return x > y ? 1 : -1;
  }
  return 0;
}

// ---- derived facts from a rendered config ----
function analyse(cfg, pin, dir) {
  const violations = new Set();
  const warnings = new Set();
  const facts = { images: [], ports: [], volumes: Object.keys(cfg.volumes || {}) };
  const pinned = new Set(Object.values(pin.images || {}));
  const root = path.resolve(dir) + path.sep;
  for (const s of Object.values(cfg.services || {})) {
    if (!s || typeof s !== 'object') continue;
    facts.images.push(String(s.image));
    if (!pinned.has(s.image)) violations.add('image');
    for (const p of s.ports || []) {
      const ip = p && p.host_ip ? String(p.host_ip) : '0.0.0.0';
      facts.ports.push(ip + ':' + (p && p.published) + '->' + (p && p.target));
      if (ip !== '127.0.0.1') { violations.add('port'); warnings.add('non-loopback port ' + ip + ':' + (p && p.published)); }
    }
    if (s.privileged === true) { violations.add('privileged'); warnings.add('privileged mode'); }
    if (s.network_mode === 'host') { violations.add('host network'); warnings.add('host network'); }
    if (Array.isArray(s.cap_add) && s.cap_add.length) violations.add('cap_add');
    for (const v of s.volumes || []) {
      const src = v && v.source ? String(v.source) : '';
      const tgt = v && v.target ? String(v.target) : '';
      if (src.includes('docker.sock') || tgt.includes('docker.sock')) { violations.add('docker.sock'); warnings.add('docker.sock mount'); }
      if (v && v.type === 'bind') {
        warnings.add('bind mount');
        if (!(path.resolve(src) + path.sep).startsWith(root)) violations.add('bind outside install');
      } else if (v && v.type === 'volume' && !src) {
        violations.add('unnamed volume');
      }
    }
  }
  return { violations: [...violations], warnings: [...warnings], facts };
}

// ---- terminal ----
const openTty = () => { try { return fs.openSync('/dev/tty', fs.constants.O_RDWR); } catch (e) { return null; } };
function readLine(fd) {
  const b = Buffer.alloc(1);
  let s = '';
  for (;;) {
    let n;
    try { n = fs.readSync(fd, b, 0, 1, null); } catch (e) { if (e.code === 'EAGAIN') continue; return s; }
    if (n === 0) return s;
    const c = b.toString('latin1');
    if (c === '\n' || c === '\r') return s;
    s += c;
  }
}
// GATE: set by `up` when the caller (agency-config add) owns the single confirmation; it gets the consent lines.
let GATE = null;
function consent(tty, info) {
  const L = ['', 'Penpot: start containers', 'Install: ' + tilde(info.dir), 'Compose files: ' + info.files.join(', ')];
  L.push('Images: ' + (info.facts.images.join(', ') || '-'));
  L.push('Ports: ' + (info.facts.ports.join(', ') || '-'));
  L.push('Volumes: ' + (info.facts.volumes.join(', ') || '-'));
  for (const w of info.warnings) L.push('WARNING: ' + w);
  if (info.existing) L.push('Existing install: trusted as it is, no pin check.');
  L.push('');
  if (GATE) return GATE(L) === true;
  fs.writeSync(tty, L.join('\n') + '\n');
  fs.writeSync(tty, 'Start containers? [y/N] ');
  const a = readLine(tty).trim().toLowerCase();
  fs.writeSync(tty, '\n');
  return a === 'y';
}

// ---- fresh install helpers ----
// pinFile is a module-call argument for tests (honoured only with a loopback --base-url); no environment variable (CB-17)
function loadPin(pinFile) {
  return JSON.parse(fs.readFileSync(pinFile || PIN_FILE, 'utf8'));
}
const VERSION_RE = /^\d+\.\d+\.\d+$/;
function symlinkInPath() {
  let p = home();
  for (const seg of ['.local', 'share', 'penpot']) {
    p = path.join(p, seg);
    try { if (fs.lstatSync(p).isSymbolicLink()) return true; } catch (e) { /* absent */ }
  }
  return false;
}
async function download(base, pin) {
  const tagPath = '/penpot/penpot/' + pin.version + '/docker/images/docker-compose.yaml';
  let parsed;
  let reqPath;
  if (base) {
    parsed = base;
    reqPath = tagPath;
  } else {
    const u = new URL(pin.compose.url);
    if (u.protocol !== 'https:' || u.hostname !== 'raw.githubusercontent.com') return null;
    parsed = U.parseUrl('https://raw.githubusercontent.com');
    reqPath = u.pathname;
  }
  const r = await U.get(parsed, { path: reqPath, timeoutMs: 15000, maxBytes: 1024 * 1024 });
  if (r.error || r.status !== 200 || r.tooBig) return null;
  const sha = crypto.createHash('sha256').update(r.body).digest('hex');
  return sha === pin.compose.sha256 ? r.body : null;
}

const secret = () => crypto.randomBytes(48).toString('base64url');

// run: returns {code, line}
async function up(opts) {
  const out = (code, line) => ({ code, line });
  let base = null;
  if (opts.baseUrl) {
    base = U.parseUrl(opts.baseUrl);
    if (!base || !base.loopback) return out(1, 'ERR url_invalid');
  }
  GATE = typeof opts.gate === 'function' ? opts.gate : null;
  const tty = opts.tty !== undefined ? opts.tty : openTty();
  if (tty === null) return out(3, 'REFUSED: needs your terminal');
  const okLine = 'penpot: up ' + sanitize(opts.url);
  const existing = findInstall();
  if (existing) return upExisting(existing, tty, out, okLine);
  return upFresh(base, tty, out, okLine, base ? opts.pinFile : null);
}

function upExisting(dir, tty, out, okLine) {
  const files = [COMPOSE];
  const ex = readCapped(path.join(dir, EXPORT), CAP);
  if (ex.state === 'symlink') return out(4, 'ERR symlink');
  if (ex.state === 'ok') files.push(EXPORT);
  if (!docker(['info']).ok) return out(1, 'ERR docker_unavailable');
  const cfg = renderConfig(files, dir);
  if (!cfg) return out(1, 'ERR docker_unavailable');
  const a = analyse(cfg, { images: {} }, dir);
  if (!consent(tty, { dir, files, facts: a.facts, warnings: a.warnings, existing: true })) return out(1, 'ERR declined');
  if (!docker(['compose'].concat(fileArgs(files), ['up', '-d']), dir, 600000).ok) return out(1, 'ERR docker_unavailable');
  docker(['compose'].concat(fileArgs(files), ['ps']), dir);
  return out(0, okLine);
}

async function upFresh(base, tty, out, okLine, pinFile) {
  let pin;
  try { pin = loadPin(pinFile); } catch (e) { return out(4, 'ERR policy'); }
  if (!pin || typeof pin.version !== 'string' || !VERSION_RE.test(pin.version)) return out(1, 'ERR pin_violation');
  if (symlinkInPath()) return out(4, 'ERR symlink');
  const body = await download(base, pin);
  if (!body) return out(1, 'ERR hash_mismatch');
  if (!docker(['info']).ok) return out(1, 'ERR docker_unavailable');
  const ver = docker(['compose', 'version', '--short']);
  if (!ver.ok || cmpVersion(ver.stdout, pin.min_compose_version) < 0) return out(1, 'ERR docker_unavailable');
  const parent = path.join(home(), '.local', 'share', 'penpot');
  const dir = path.join(parent, String(pin.version));
  let created = false;
  try {
    fs.mkdirSync(parent, { recursive: true, mode: 0o700 });
    fs.mkdirSync(dir, { mode: 0o700 });
    created = true;
    fs.writeFileSync(path.join(dir, COMPOSE), body, { flag: 'wx', mode: 0o600 });
    fs.writeFileSync(path.join(dir, OVERRIDE_COPY), fs.readFileSync(PIN_OVERRIDE), { flag: 'wx', mode: 0o600 });
    fs.writeFileSync(path.join(dir, '.env'), 'PENPOT_VERSION=' + pin.version + '\nPENPOT_SECRET_KEY=' + secret() + '\n', { flag: 'wx', mode: 0o600 });
    const files = [COMPOSE, OVERRIDE_COPY];
    const merged = renderConfig(files, dir);
    const plain = renderConfig([COMPOSE], dir);
    if (!merged || !plain) return cleanup(dir, out(1, 'ERR pin_violation'));
    const m = analyse(merged, pin, dir);
    const b = analyse(plain, pin, dir);
    if (m.violations.length || b.violations.some((v) => v !== 'image' && v !== 'port')) return cleanup(dir, out(1, 'ERR pin_violation'));
    const warnings = [...new Set(b.warnings.concat(m.warnings))];
    if (!consent(tty, { dir, files, facts: m.facts, warnings, existing: false })) return cleanup(dir, out(1, 'ERR declined'));
    created = false;
    if (!docker(['compose'].concat(fileArgs(files), ['up', '-d']), dir, 600000).ok) return out(1, 'ERR docker_unavailable');
    docker(['compose'].concat(fileArgs(files), ['ps']), dir);
    return out(0, okLine);
  } catch (e) {
    if (created) fs.rmSync(dir, { recursive: true, force: true });
    return out(4, 'ERR policy');
  }
}
function cleanup(dir, result) {
  try { fs.rmSync(dir, { recursive: true, force: true }); } catch (e) { /* best effort */ }
  return result;
}

module.exports = { findInstall, readCapped, sanitize, tilde, analyse, allowed, cmpVersion, up, home };
