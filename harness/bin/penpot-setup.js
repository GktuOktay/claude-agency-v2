#!/usr/bin/env node
'use strict';
// harness/bin/penpot-setup.js: Penpot setup command (spec 0019).
//   node harness/bin/penpot-setup.js detect [--code <code>]
//   node harness/bin/penpot-setup.js up [--code <code>] [--base-url <loopback url>]
// One line on stdout. Exit: 0 ok, 1 failure (nothing changed), 2 usage, 3 needs the CEO's terminal, 4 refused locally.
// `detect` is the only subcommand an agent session may run: it writes nothing and never opens a token or .env file.

const fs = require('fs');
const path = require('path');
const U = require('./penpot/url.js');
const I = require('./penpot/install.js');
const L = require('./penpot/link.js');

const PIN = JSON.parse(fs.readFileSync(path.resolve(__dirname, '..', 'penpot', 'pin.json'), 'utf8'));
const CODE_RE = /^[a-z0-9][a-z0-9-]{0,31}$/;
const USAGE = 'usage: penpot-setup.js detect|up|link [--code <code>] [--base-url <url>]';
const DEFAULT_URL = 'http://localhost:9001';

function say(code, line) {
  process.stdout.write(line + '\n');
  process.exitCode = code;
}

function parseArgs(argv, allowBase) {
  const o = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--code' && i + 1 < argv.length) o.code = argv[++i];
    else if (a === '--base-url' && allowBase && i + 1 < argv.length) o.baseUrl = argv[++i];
    else return null;
  }
  return o;
}

// project code: --code, else `code:` under `project:` in the nearest .agency/project.yml (plain line scan).
function projectCode(flag) {
  if (flag !== undefined) return flag;
  let dir = process.cwd();
  for (let i = 0; i < 12; i++) {
    const r = I.readCapped(path.join(dir, '.agency', 'project.yml'), 64 * 1024);
    if (r.state === 'ok') {
      let inProject = false;
      for (const line of r.text.split('\n')) {
        if (/^project:\s*$/.test(line)) { inProject = true; continue; }
        if (/^\S/.test(line)) inProject = false;
        const m = inProject && /^\s+code:\s*["']?([^"'\s#]*)/.exec(line);
        if (m) return m[1].toLowerCase(); // project.code is upper case (agency schema); the path code is lower case
      }
      return null;
    }
    const up = path.dirname(dir);
    if (up === dir) break;
    dir = up;
  }
  return null;
}

// resolveUrl: ~/.config/penpot/<code>.url if present (only the .url file is opened), else the default.
// o.defaultUrl is a module-call argument for tests; no environment variable is read (spec 0019 CB-17).
function resolveUrl(code, o) {
  const def = (o && typeof o.defaultUrl === 'string' && o.defaultUrl) || DEFAULT_URL;
  if (code === null) return { url: U.parseUrl(def), fromFile: false };
  if (!CODE_RE.test(code)) return { err: [4, 'ERR code_invalid'] };
  const file = path.join(I.home(), '.config', 'penpot', code + '.url');
  const r = I.readCapped(file, 4096);
  if (r.state === 'none') return { url: U.parseUrl(def), fromFile: false };
  if (r.state === 'symlink') return { err: [4, 'ERR symlink'] };
  const p = U.parseUrl(r.text.trim());
  return p ? { url: p, fromFile: true } : { err: [1, 'ERR url_invalid'] };
}

function identityOk(r) {
  if (r.error || r.status !== 200 || r.tooBig) return false;
  try {
    const j = JSON.parse(r.body.toString('utf8'));
    const m = PIN.identity.marker;
    return !!j && j.id === m.id && j.fullname === m.fullname;
  } catch (e) { return false; }
}

async function detect(argv, mo) {
  const o = parseArgs(argv, false);
  if (!o) return say(2, USAGE);
  const r = await detectCore(projectCode(o.code), mo);
  return say(r.code, r.line);
}

// detectCore: {code, line}; writes nothing, opens no token or .env file.
async function detectCore(codeIn, mo) {
  const say = (code, line) => ({ code, line });
  const res = resolveUrl(codeIn, mo);
  if (res.err) return say(res.err[0], res.err[1]);
  if (!res.url) return say(1, 'ERR url_invalid');
  const r = await U.get(res.url, { path: PIN.identity.path, headers: PIN.identity.headers, timeoutMs: 1000, maxBytes: 64 * 1024 });
  if (r.error === 'timeout') return say(1, 'ERR timeout');
  if (r.error === 'refused') {
    if (res.fromFile) return say(1, 'ERR unreachable');
    const dir = I.findInstall();
    return dir ? say(0, 'penpot: installed-not-running ' + I.sanitize(I.tilde(dir))) : say(0, 'penpot: absent');
  }
  if (r.error) return say(1, 'ERR unreachable');
  if (!identityOk(r)) return say(1, 'ERR not_penpot');
  return say(0, 'penpot: reachable ' + I.sanitize(res.url.href) + ' unknown');
}

async function up(argv, mo) {
  const o = parseArgs(argv, true);
  if (!o) return say(2, USAGE);
  const res = resolveUrl(projectCode(o.code), mo);
  if (res.err) return say(res.err[0], res.err[1]);
  if (!res.url) return say(1, 'ERR url_invalid');
  const r = await I.up({ baseUrl: o.baseUrl, url: res.url.href, pinFile: mo && mo.pinFile });
  return say(r.code, r.line);
}

// design.penpot.project_name from the nearest .agency/project.yml (plain line scan).
function projectName() {
  let dir = process.cwd();
  for (let i = 0; i < 12; i++) {
    const r = I.readCapped(path.join(dir, '.agency', 'project.yml'), 64 * 1024);
    if (r.state === 'ok') {
      let inDesign = false; let inPen = false;
      for (const line of r.text.split('\n')) {
        if (/^design:\s*$/.test(line)) { inDesign = true; inPen = false; continue; }
        if (/^\S/.test(line)) { inDesign = false; inPen = false; }
        if (inDesign && /^ {2}penpot:\s*$/.test(line)) { inPen = true; continue; }
        if (inDesign && /^ {2}\S/.test(line)) inPen = false;
        const m = inPen && /^ {4}project_name:\s*(?:"((?:[^"\\]|\\.)*)"|'([^']*)'|([^\s#]+))\s*$/.exec(line);
        if (m) return m[1] !== undefined ? m[1].replace(/\\(.)/g, '$1') : (m[2] !== undefined ? m[2] : m[3]);
      }
      return null;
    }
    const up = path.dirname(dir);
    if (up === dir) break;
    dir = up;
  }
  return null;
}

async function link(argv, mo) {
  const o = parseArgs(argv, true);
  if (!o) return say(2, USAGE);
  const code = projectCode(o.code);
  if (code === null || !CODE_RE.test(code)) return say(4, 'ERR code_invalid');
  let url;
  if (o.baseUrl) {
    url = U.parseUrl(o.baseUrl);
  } else {
    const res = resolveUrl(code, mo);
    if (res.err) return say(res.err[0], res.err[1]);
    url = res.url;
  }
  if (!url) return say(1, 'ERR url_invalid');
  const name = projectName();
  if (!name || name.length > 80 || /[\u0000-\u001f\u007f]/.test(name)) return say(1, 'ERR project_name_missing');
  const r = await L.link({ url, code, projectName: name, timeoutMs: mo && mo.timeoutMs });
  return say(r.code, r.line);
}

// mo: module-call options for tests {defaultUrl, pinFile, timeoutMs}; the CLI entry passes none.
async function main(argv, mo) {
  const cmd = argv[0];
  if (cmd === 'detect') return detect(argv.slice(1), mo);
  if (cmd === 'up') return up(argv.slice(1), mo);
  if (cmd === 'link') return link(argv.slice(1), mo);
  return say(2, USAGE);
}

module.exports = { detectCore, resolveUrl, CODE_RE, main };
if (require.main === module) main(process.argv.slice(2)).catch(() => say(4, 'ERR policy'));
