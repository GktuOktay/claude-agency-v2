#!/usr/bin/env node
'use strict';
// harness/session-start.js: session-start detector (spec 0016 T-8, REQ-33..35, AC-39, AC-40).
// Prints at most 6 lines / 1,600 bytes: the config state and, for a valid config, the desk digest.
// Silent outside a git repo and in an opted-out repo. Writes nothing in the repo and nothing anywhere else.
// Never prints file text: the invalid line carries a fixed reason code and file:line only. Fails closed to silence.

const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const cp = require('child_process');

const HARNESS = __dirname;
const ROOT = path.resolve(HARNESS, '..');
const MAX_LINES = 6;
const MAX_BYTES = 1600;
const HARD_MS = 2000; // digest hard limit (AC-40: answer within 2.1 s)
const PROBE_MS = 300;
const DEFAULT_URL = 'http://localhost:7300';

// grammar:begin (copied literally from harness/bin/tool-watch; harness/test/tool-watch.sh asserts identical text)
const G1 = /^[A-Za-z0-9@/._-]{1,64}(,[A-Za-z0-9@/._-]{1,64}){0,7} [0-9]{1,9}(\.[0-9]{1,9}){1,3}→[0-9]{1,9}(\.[0-9]{1,9}){1,3} \((major|minor|patch)\)$/;
const G2 = /^tool-watch: warn [A-Za-z0-9@/._-]{1,64}: (network|timeout|http [0-9]{3}|malformed|too large|unparseable version|no stable tag)$/;
const G3 = /^tool-watch: \+[0-9]{1,3} more; run harness\/bin\/tool-watch$/;
const HEADER = "tool-watch: newer releases of pinned tools. Never upgrade; brief scout (haiku) on that release's changelog, appsec if security fixes; see harness/README.md.";
const BUSY = "tool-watch: busy";
const MAXLINE = 256;
// grammar:end

// spec 0020 CB-9: tool-watch announcement. Script and manifest come only from this file's own directory; it runs only when
// the repository being opened is this harness's own main worktree; every line passes the exact grammar or is dropped.
function toolWatchLines(top, C, used) {
  try {
    const script = path.join(__dirname, 'bin', 'tool-watch');
    const manifest = path.join(__dirname, 'tools.json');
    if (!fs.existsSync(script) || !fs.existsSync(manifest)) return [];
    if (C.mainWorktree(top) !== C.mainWorktree(ROOT)) return [];
    let n = Math.min(3, MAX_LINES - used.length);
    while (n >= 2 && Buffer.byteLength(used.join('\n') + '\n') + n * (MAXLINE + 1) > MAX_BYTES) n--;
    if (n < 2) n = 0;
    const env = {};
    for (const k of ['PATH', 'HOME', 'LANG', 'CI']) if (typeof process.env[k] === 'string') env[k] = process.env[k];
    if (process.env.COMPANY_TEST_MODE === '1') {
      env.COMPANY_TEST_MODE = '1';
      for (const k of ['TMPDIR', 'TOOL_WATCH_BASE', 'TOOL_WATCH_MANIFEST', 'TOOL_WATCH_STATE_DIR', 'TOOL_WATCH_TIMEOUT_MS', 'TOOL_WATCH_NOW']) if (typeof process.env[k] === 'string') env[k] = process.env[k];
    }
    const r = cp.spawnSync(process.execPath, [script, '--session', '--lines', String(n)], { shell: false, cwd: ROOT, timeout: 1000, killSignal: 'SIGKILL', encoding: 'utf8', env: env });
    if (!r || typeof r.stdout !== 'string') return [];
    const lineOk = (l) => l.length <= MAXLINE && (l === HEADER || G1.test(l) || G2.test(l) || G3.test(l));
    return r.stdout.split('\n').filter(lineOk).slice(0, n);
  } catch (e) { return []; }
}

function main(cwd) {
  const C = require('./bin/desk/common.js');
  const CFG = require('./bin/agency-config.js');
  const top = C.repoTop(cwd);
  if (!top) return Promise.resolve([]);
  const repoId = C.sha12(C.mainWorktree(top));
  if (fs.existsSync(path.join(C.cacheRoot(), 'optout', repoId))) return Promise.resolve([]);
  const file = path.join(top, '.agency', 'project.yml');
  if (!fs.existsSync(file)) return noConfig(top, C);

  let eff;
  try { eff = CFG.effectiveOf(file, 'project', ROOT); } catch (e) {
    const code = e && typeof e.code === 'string' && /^[a-z_]{1,40}$/.test(e.code) ? e.code : 'invalid';
    const line = e && Number.isInteger(e.line) && e.line > 0 ? e.line : 1;
    return Promise.resolve(['agency: config invalid (' + code + ', .agency/project.yml:' + line + ') -> onboarding --repair']);
  }
  const code = eff.project && eff.project.code;
  if (!code || !/^[A-Z0-9]{2,6}$/.test(code)) return Promise.resolve(['agency: config invalid (code, .agency/project.yml:1) -> onboarding --repair']);
  const lanes = eff.lanes || {};
  const head = 'agency: ' + code + ' ' + ((eff.desk && eff.desk.backend) || 'local') + ' lanes ' + lanes.min + '-' + lanes.max +
    ' units ' + (Array.isArray(eff.units) ? eff.units.length : 0) + ' sha12 ' + CFG.sha12(CFG.canon(eff));

  const out = [head];
  // spec 0042 REQ-6: with a user profile the mode models line stands second and replaces today's models line
  const pm = profileModelsLine(CFG, file);
  if (pm) out.push(pm);
  out.push.apply(out, deskLines(top));
  // AC-27: lanes above lanes.max cannot be signed (lint lane-block); say so once per session
  if (Number.isInteger(lanes.max) && lanes.max >= 0 && lanes.max < 3) {
    const blocked = [];
    for (let l = lanes.max + 1; l <= 3; l++) blocked.push(l);
    out.push('lanes blocked: ' + blocked.join(',') + ' (lanes.max ' + lanes.max + ')');
  }
  out.push.apply(out, specLines(top, C));
  if (!pm) {
    const mo = modelsLine(eff);
    if (mo) out.push(mo);
  }
  const shown = fit(out);
  return Promise.resolve(shown.concat(toolWatchLines(top, C, shown)));
}

// `env -i` arguments: only HOME, LANG and a fixed PATH (spec 0017 §7.2). `toolWatchLines` is exempt (spec 0020).
function cleanEnvArgs() {
  const home = typeof process.env.HOME === 'string' && process.env.HOME ? process.env.HOME : os.homedir();
  const lang = typeof process.env.LANG === 'string' && /^[A-Za-z0-9_.@-]{1,40}$/.test(process.env.LANG) ? process.env.LANG : 'C';
  return ['-i', 'HOME=' + home, 'LANG=' + lang, 'PATH=/usr/bin:/bin'];
}

// repo files are data: read at most 1 MB of one (the 0016 size cap)
function readCapped(file, max) {
  const fd = fs.openSync(file, 'r');
  try {
    const buf = Buffer.alloc(max || 1048576);
    const n = fs.readSync(fd, buf, 0, buf.length, 0);
    return buf.toString('utf8', 0, n);
  } finally { fs.closeSync(fd); }
}

// digest lines come from the port, in a child with a hard time limit
// argv is a test seam (in-process callers only; there is no env or flag for it)
function deskLines(top, argv) {
  // spec 0017 §7.2: the child starts from an empty environment (no NODE_OPTIONS, NODE_PATH, PATH of the session)
  const r = cp.spawnSync('/usr/bin/env', cleanEnvArgs().concat([process.execPath], argv || [path.join(HARNESS, 'bin', 'tt.js'), 'digest']), { cwd: top, encoding: 'utf8', timeout: HARD_MS, killSignal: 'SIGKILL', env: {} });
  if (r.error && r.error.code === 'ETIMEDOUT') return ['desk: unreachable (timeout)'];
  if (r.status !== 0 && r.status !== 3) return /^ERR not_supported\b/.test(String(r.stdout)) ? ['desk: digest not available (backend)'] : ['desk: unreachable'];
  const ls = String(r.stdout || '').split('\n').filter((l) => /^(desk|warn): [ -~·]{1,300}$/.test(l));
  return ls.length ? ls : ['desk: unreachable'];
}

// spec lines: active first, then drafts; at most 3 shown, rest as +<n>
function specLines(top, C) {
  const rows = [];
  const add = (dir, kind) => {
    let names = [];
    try { names = fs.readdirSync(path.join(top, 'specs', dir)).filter((f) => /^\d{4}-.*\.md$/.test(f)).sort(); } catch (e) { return; }
    for (const f of names) {
      let state = 'draft';
      if (kind === 'active') state = fs.existsSync(path.join(top, 'approvals', 'specs__active__' + f + '.sig.json')) ? 'active-signed' : 'active-unsigned';
      let h = '';
      try { h = C.sha12(fs.readFileSync(path.join(top, 'specs', dir, f))); } catch (e) { continue; }
      rows.push('spec: ' + f.slice(0, 4) + ' ' + state + ' ' + h);
    }
  };
  add('active', 'active');
  add('draft', 'draft');
  if (!rows.length) return [];
  // one summary line: first three entries, remainder counted
  const shown = rows.slice(0, 3).map((r) => r.slice(6));
  return ['spec: ' + shown.join(', ') + (rows.length > 3 ? ' +' + (rows.length - 3) : '')];
}

function modelsLine(eff) {
  const m = eff.models;
  if (!m || typeof m !== 'object' || Array.isArray(m)) return null;
  const keys = Object.keys(m).filter((k) => /^[a-z0-9-]{1,40}$/.test(k) && /^[a-z0-9.-]{1,30}$/.test(String(m[k]))).sort();
  if (!keys.length) return null;
  const shown = keys.slice(0, 6).map((k) => k + '=' + m[k]);
  return 'models: ' + shown.join(' ') + (keys.length > 6 ? ' +' + (keys.length - 6) : '');
}

// spec 0042 §7.4. 'none' (no profile file), 'ok', or 'bad': regular file (no symlink, no FIFO), owned by the user,
// not group- or other-writable, at most 4 KB, opened O_NOFOLLOW|O_NONBLOCK; nothing is read here.
function profileState() {
  const file = path.join(os.homedir(), '.config', 'agency', 'user-profile.yml');
  const okStat = (st) => st.isFile() && (typeof process.getuid !== 'function' || st.uid === process.getuid()) && (st.mode & 0o022) === 0 && st.size <= 4096;
  let st;
  try { st = fs.lstatSync(file); } catch (e) { return e && e.code === 'ENOENT' ? 'none' : 'bad'; }
  if (!okStat(st)) return 'bad';
  let fd;
  try {
    fd = fs.openSync(file, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW | fs.constants.O_NONBLOCK);
    return okStat(fs.fstatSync(fd)) ? 'ok' : 'bad';
  } catch (e) { return 'bad'; } finally { if (fd !== undefined) try { fs.closeSync(fd); } catch (e) { /* ignore */ } }
}

// spec 0042 REQ-6: `models: mode=<m> plan=<p> [<group> <unit>=<model> ...]`. null = no profile, an invalid project
// config or any error: today's output stays. Silent on error (fail open).
function profileModelsLine(CFG, projectFile) {
  try {
    const state = profileState();
    if (state === 'none') return null;
    if (state === 'bad') return 'models: profile invalid -> balanced';
    const r = CFG.resolveModels({ root: ROOT, home: os.homedir(), projectFile: projectFile || null });
    if (r.projectInvalid) return null;
    if (r.userInvalid) return 'models: profile invalid -> balanced';
    const bal = CFG.loadModes(ROOT).balanced || {};
    const groups = { all: [], L1: [], L2: [], L3: [] };
    for (const u of Object.keys(r.units).sort()) {
      if (!/^[a-z0-9-]{1,40}$/.test(u)) continue;
      const diff = [];
      for (const lane of [1, 2, 3]) {
        const e = r.units[u][lane];
        const b = (bal['lane' + lane] && bal['lane' + lane][u]) || e.frontmatter;
        if (e.model !== b && /^[a-z0-9.-]{1,30}$/.test(String(e.model))) diff.push([lane, e.model]);
      }
      if (!diff.length) continue;
      if (diff.length === 3 && diff[0][1] === diff[1][1] && diff[1][1] === diff[2][1]) groups.all.push(u + '=' + diff[0][1]);
      else for (const d of diff) groups['L' + d[0]].push(u + '=' + d[1]);
    }
    const mode = /^[a-z]{1,12}$/.test(String(r.mode)) ? r.mode : 'balanced';
    const plan = r.plan && /^[a-z]{1,12}$/.test(String(r.plan)) ? r.plan : '-';
    let total = 0;
    for (const g of Object.keys(groups)) total += groups[g].length;
    let left = 6;
    const parts = [];
    for (const g of ['all', 'L1', 'L2', 'L3']) {
      const take = groups[g].slice(0, Math.max(0, left));
      left -= take.length;
      if (take.length) parts.push(g + ' ' + take.join(' '));
    }
    return 'models: mode=' + mode + ' plan=' + plan + (parts.length ? ' ' + parts.join(' ') : '') + (total > 6 ? ' +' + (total - 6) : '');
  } catch (e) { return null; }
}

// priority order is the array order; drop from the lowest priority up, then cut the last line
function fit(lines) {
  let out = lines.slice(0, MAX_LINES);
  const size = (a) => Buffer.byteLength(a.join('\n') + '\n');
  while (out.length > 1 && size(out) > MAX_BYTES) out.pop();
  if (size(out) > MAX_BYTES) out = [out[0].slice(0, MAX_BYTES - 2)];
  return out;
}

// no config: one line with defaults computed from the repo; one GET probe (300 ms) to TabTab, only here
function noConfig(top, C) {
  const has = (f) => fs.existsSync(path.join(top, f));
  let stacks = 'dotnet, react';
  let surface = 'web';
  try {
    if (has('pubspec.yaml')) { stacks = 'flutter'; surface = 'mobile'; }
    else if (has('Package.swift')) { stacks = 'swift'; surface = 'mobile'; }
    else if (has('app.json') && /"expo"/.test(readCapped(path.join(top, 'app.json'), 20000))) { stacks = 'rn'; surface = 'mobile'; }
    else if (has('package.json') && /"react"/.test(readCapped(path.join(top, 'package.json'), 200000))) stacks = 'react';
    else if (fs.readdirSync(top).some((f) => /\.(csproj|sln)$/.test(f))) stacks = 'dotnet';
  } catch (e) { /* defaults */ }
  return probe().then((up) => {
    const lines = ['agency: no project config -> onboarding (harness/agency/onboarding.yml) defaults: en ' + (up ? 'tabtab' : 'local') + ' ' + stacks + ' ' + surface];
    let pm = null;
    try { pm = profileModelsLine(require('./bin/agency-config.js'), null); } catch (e) { pm = null; }
    if (pm) lines.push(pm);
    return lines;
  });
}

function tabtabUrl() {
  try {
    const u = fs.readFileSync(path.join(os.homedir(), '.config', 'tabtab', 'claude-code.url'), 'utf8').trim();
    const p = new URL(u);
    if (p.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(p.hostname)) return p.origin;
  } catch (e) { /* default */ }
  return DEFAULT_URL;
}

function probe() {
  return new Promise((resolve) => {
    let done = false;
    const fin = (v) => { if (!done) { done = true; resolve(v); } };
    try {
      const req = http.get(tabtabUrl(), { timeout: PROBE_MS }, (res) => { res.resume(); fin(true); });
      req.on('timeout', () => { req.destroy(); fin(false); });
      req.on('error', () => fin(false));
      setTimeout(() => { try { req.destroy(); } catch (e) { /* ignore */ } fin(false); }, PROBE_MS + 50).unref();
    } catch (e) { fin(false); }
  });
}

function readCwd() {
  let cwd = process.cwd();
  try {
    if (!process.stdin.isTTY) {
      const j = JSON.parse(fs.readFileSync(0, 'utf8') || '{}');
      if (j && typeof j.cwd === 'string' && path.isAbsolute(j.cwd) && fs.existsSync(j.cwd)) cwd = j.cwd;
    }
  } catch (e) { /* payload optional */ }
  return cwd;
}

if (require.main === module) {
  main(readCwd()).then((lines) => { if (lines.length) process.stdout.write(lines.join('\n') + '\n'); process.exit(0); },
    () => process.exit(0)); // fail closed: silence, never a stack trace or file text
}

module.exports = { main, fit, deskLines, toolWatchLines };
