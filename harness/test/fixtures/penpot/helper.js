'use strict';
// Test driver for harness/test/penpot.sh (spec 0019 W-2). Usage: node helper.js <part>
// Prints "ok  <name>" or "FAIL <name>: <detail>". Scratch HOME per case; the live Penpot install is never seen.

const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const net = require('net');
const crypto = require('crypto');
const { spawn } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..', '..', '..');
const CLI = path.join(ROOT, 'harness', 'bin', 'penpot-setup.js');
const PTY = path.resolve(__dirname, '..', 'agency', 'pty-run.py');
const SHIM = path.join(__dirname, 'docker-shim.sh');
const PIN = JSON.parse(fs.readFileSync(path.join(ROOT, 'harness', 'penpot', 'pin.json'), 'utf8'));
const U = require(path.join(ROOT, 'harness', 'bin', 'penpot', 'url.js'));
const CANARY = 'CANARY-' + crypto.randomBytes(6).toString('hex');
const MARKER = JSON.stringify(PIN.identity.marker);

let failed = 0;
function check(name, cond, detail) {
  if (cond) console.log('ok  ' + name);
  else { failed++; console.log('FAIL ' + name + (detail ? ': ' + String(detail).slice(0, 300) : '')); }
}

// ---- scratch ----
const scratchRoots = [];
function scratch() {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'penpot-test-')));
  scratchRoots.push(root);
  const s = { root, home: path.join(root, 'home'), bin: path.join(root, 'bin'), log: path.join(root, 'docker.log') };
  fs.mkdirSync(s.home, { recursive: true });
  fs.mkdirSync(s.bin);
  fs.copyFileSync(SHIM, path.join(s.bin, 'docker'));
  fs.chmodSync(path.join(s.bin, 'docker'), 0o755);
  fs.writeFileSync(s.log, '');
  return s;
}
const logLines = (s) => fs.readFileSync(s.log, 'utf8').split('\n').filter(Boolean);
function tree(dir) {
  const out = [];
  (function walk(d) {
    for (const n of fs.readdirSync(d).sort()) {
      const p = path.join(d, n);
      const st = fs.lstatSync(p);
      out.push(path.relative(dir, p) + ':' + (st.mode & 0o7777).toString(8) + ':' + st.size);
      if (st.isDirectory()) walk(p);
    }
  })(dir);
  return out.join('\n');
}
function allText(dir) {
  let t = '';
  (function walk(d) {
    for (const n of fs.readdirSync(d)) {
      const p = path.join(d, n);
      const st = fs.lstatSync(p);
      if (st.isDirectory()) walk(p);
      else if (st.isFile()) t += fs.readFileSync(p, 'utf8');
    }
  })(dir);
  return t;
}
const sha = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');

// run the CLI; mode null (no terminal: new session), 'y' or 'n' (pty)
function run(s, args, o) {
  const opt = o || {};
  const env = Object.assign({}, process.env, {
    PATH: s.bin + path.delimiter + process.env.PATH, HOME: s.home, SHIM_LOG: s.log,
    PENPOT_SETUP_DEFAULT_URL: opt.defaultUrl || 'http://127.0.0.1:1',
  }, opt.env || {});
  delete env.PENPOT_HOME;
  if (opt.env && opt.env.PENPOT_HOME) env.PENPOT_HOME = opt.env.PENPOT_HOME;
  const mode = opt.mode || null;
  const cmd = mode ? 'python3' : 'node';
  const argv = mode ? [PTY, mode, 'node', CLI].concat(args) : [CLI].concat(args);
  const t0 = Date.now();
  return new Promise((resolve) => {
    const c = spawn(cmd, argv, { env, cwd: opt.cwd || s.root, detached: !mode, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = ''; let err = '';
    c.stdout.on('data', (d) => { out += d; });
    c.stderr.on('data', (d) => { err += d; });
    c.on('close', (code) => resolve({ code, out: out.replace(/\r/g, ''), err, ms: Date.now() - t0 }));
  });
}

function serve(handler) {
  return new Promise((resolve) => {
    const sock = new Set();
    const srv = http.createServer(handler);
    srv.on('connection', (c) => { sock.add(c); c.on('close', () => sock.delete(c)); });
    srv.listen(0, '127.0.0.1', () => resolve({
      url: 'http://127.0.0.1:' + srv.address().port, port: srv.address().port,
      close: () => { for (const c of sock) c.destroy(); srv.close(); },
    }));
  });
}
function closedPort() {
  return new Promise((resolve) => {
    const l = net.createServer();
    l.listen(0, '127.0.0.1', () => { const p = l.address().port; l.close(() => resolve(p)); });
  });
}

const COMPOSE_TEXT = 'services:\n  penpot-frontend:\n    image: "penpotapp/frontend:${PENPOT_VERSION:-2.16}"\n';
function mkInstall(dir, o) {
  const opt = o || {};
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'docker-compose.yaml'), opt.compose || (COMPOSE_TEXT + '# ' + CANARY + '\n'));
  if (opt.exportFile) fs.writeFileSync(path.join(dir, 'docker-compose.export.yaml'), 'services: {}\n');
  if (opt.override) fs.writeFileSync(path.join(dir, 'docker-compose.override.yaml'), 'services: {}\n');
  fs.writeFileSync(path.join(dir, '.env'), 'PENPOT_SECRET_KEY=' + CANARY + '\n');
}
function writeUrl(s, code, text) {
  const d = path.join(s.home, '.config', 'penpot');
  fs.mkdirSync(d, { recursive: true, mode: 0o700 });
  fs.writeFileSync(path.join(d, code + '.url'), text);
}

// rendered config fixture
function goodConfig(dir) {
  const services = {};
  for (const [name, image] of Object.entries(PIN.images)) {
    services[name] = { image, environment: { PENPOT_SECRET_KEY: CANARY }, volumes: [{ type: 'volume', source: 'penpot_assets', target: '/data/' + name }] };
  }
  services['penpot-frontend'].ports = [{ host_ip: '127.0.0.1', published: '9001', target: 8080 }];
  services['penpot-mailcatch'].ports = [{ host_ip: '127.0.0.1', published: '1080', target: 1080 }];
  return { name: 'penpot', services, volumes: { penpot_assets: { name: 'penpot_assets' }, penpot_postgres_v15: { name: 'penpot_postgres_v15' } }, _dir: dir };
}
function writeConfig(s, name, cfg) {
  const p = path.join(s.root, name + '.json');
  fs.writeFileSync(p, JSON.stringify(cfg));
  return p;
}
const ARGV_OK = /^(info|compose version --short|compose( -f docker-compose[A-Za-z0-9._-]*\.ya?ml)+ (config --format json|up -d|ps))$/;
const argvOf = (l) => l.slice(l.indexOf('|') + 1);

// ---------------- parts ----------------
const parts = {};

parts.url = async () => {
  const ok = ['http://localhost:9001', 'http://127.0.0.1:9001/', 'http://[::1]:8080', 'https://penpot.example.com', 'https://penpot.example.com:8443/'];
  const bad = ['http://localhost.evil.com', 'http://user@localhost', 'http://localhost:0', 'http://localhost:65536', 'http://localhost:9001/?a=1',
    'http://localhost:9001/#x', 'http://localhost:9001/x', 'http://example.com', 'https://localhost:9001', 'ftp://localhost', 'localhost:9001', '', 'http://u:p@localhost', 'https://a.example.com/?'];
  for (const u of ok) check('url ok ' + u, !!U.parseUrl(u), 'rejected');
  for (const u of bad) check('url bad ' + JSON.stringify(u), U.parseUrl(u) === null, 'accepted');
  check('url loopback flag', U.parseUrl('http://localhost:9001').loopback === true && U.parseUrl('https://x.example.com').loopback === false);
  // CLI: an invalid .url is url_invalid, a symlinked .url is symlink
  const s = scratch();
  writeUrl(s, 'demo', 'http://localhost.evil.com');
  let r = await run(s, ['detect', '--code', 'demo']);
  check('url file invalid -> ERR url_invalid exit 1', r.out === 'ERR url_invalid\n' && r.code === 1, r.out);
  fs.rmSync(path.join(s.home, '.config', 'penpot', 'demo.url'));
  fs.writeFileSync(path.join(s.root, 'real.url'), 'http://localhost:9001');
  fs.symlinkSync(path.join(s.root, 'real.url'), path.join(s.home, '.config', 'penpot', 'demo.url'));
  r = await run(s, ['detect', '--code', 'demo']);
  check('url file symlink -> ERR symlink exit 4', r.out === 'ERR symlink\n' && r.code === 4, r.out);
  r = await run(s, ['detect', '--code', '../x']);
  check('bad code -> ERR code_invalid exit 4', r.out === 'ERR code_invalid\n' && r.code === 4, r.out);
  r = await run(s, ['bogus']);
  check('unknown subcommand exit 2', r.code === 2 && /^usage/.test(r.out), r.out);
};

parts.detect = async () => {
  const penpotBody = (req, res) => {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(MARKER);
  };
  const cases = [
    ['penpot-shaped', penpotBody, (u) => 'penpot: reachable ' + u + ' unknown\n', 0],
    ['404', (q, r) => { r.writeHead(404); r.end('no'); }, () => 'ERR not_penpot\n', 1],
    ['301 not followed', (q, r) => { r.writeHead(301, { location: 'http://127.0.0.1:1/' }); r.end(); }, () => 'ERR not_penpot\n', 1],
    ['non-penpot 200 html', (q, r) => { r.writeHead(200, { 'content-type': 'text/html' }); r.end('<title>hi</title>'); }, () => 'ERR not_penpot\n', 1],
    ['non-penpot 200 json', (q, r) => { r.writeHead(200); r.end('{"id":"1","fullname":"x"}'); }, () => 'ERR not_penpot\n', 1],
    ['stalled', () => { /* never answers */ }, () => 'ERR timeout\n', 1],
    ['connection reset', (q) => { q.socket.destroy(); }, () => 'ERR unreachable\n', 1],
  ];
  for (const [name, handler, want, code] of cases) {
    const srv = await serve(handler);
    const s = scratch();
    writeUrl(s, 'demo', srv.url);
    const dirTok = path.join(s.home, '.config', 'penpot');
    fs.writeFileSync(path.join(dirTok, 'demo.token'), CANARY, { mode: 0 });
    const before = tree(s.home);
    const r = await run(s, ['detect', '--code', 'demo']);
    srv.close();
    check('detect ' + name, r.out === want(srv.url) && r.code === code && r.ms <= 1500 && r.err === '', JSON.stringify([r.out, r.code, r.ms, r.err]));
    check('detect ' + name + ' writes nothing, no secret', tree(s.home) === before && !(r.out + r.err).includes(CANARY));
    check('detect ' + name + ' no docker call', logLines(s).length === 0);
  }
  // refused connection
  const port = await closedPort();
  const dead = 'http://127.0.0.1:' + port;
  let s = scratch();
  writeUrl(s, 'demo', dead);
  let r = await run(s, ['detect', '--code', 'demo']);
  check('detect refused + .url -> ERR unreachable', r.out === 'ERR unreachable\n' && r.code === 1, r.out);
  s = scratch();
  r = await run(s, ['detect', '--code', 'demo'], { defaultUrl: dead });
  check('detect refused, no .url, no install -> absent', r.out === 'penpot: absent\n' && r.code === 0, r.out);
  s = scratch();
  const inst = path.join(s.home, 'pp-install');
  mkInstall(inst, {});
  fs.chmodSync(path.join(inst, '.env'), 0);
  const before = tree(s.home);
  r = await run(s, ['detect', '--code', 'demo'], { defaultUrl: dead, env: { PENPOT_HOME: inst } });
  check('detect refused + install -> installed-not-running ~/pp-install', r.out === 'penpot: installed-not-running ~/pp-install\n' && r.code === 0, r.out);
  check('detect install: nothing written, canary never printed', tree(s.home) === before && !(r.out + r.err).includes(CANARY));
  // install in ~/.local/share/penpot/*
  s = scratch();
  mkInstall(path.join(s.home, '.local', 'share', 'penpot', '2.17.2'), {});
  r = await run(s, ['detect'], { defaultUrl: dead });
  check('detect finds ~/.local/share/penpot/*', r.out === 'penpot: installed-not-running ~/.local/share/penpot/2.17.2\n', r.out);
  // compose variants: never leak, never crash
  const variants = {
    malformed: '\u0000\u0001{{{ not yaml ' + CANARY + ' penpotapp/ ::::\n',
    wellformed: COMPOSE_TEXT + 'x: ' + CANARY + '\n',
    big: 'a'.repeat(70 * 1024) + '\npenpotapp/ ' + CANARY + '\n',
  };
  for (const [name, text] of Object.entries(variants)) {
    s = scratch();
    const d = path.join(s.home, 'v');
    fs.mkdirSync(d);
    fs.writeFileSync(path.join(d, 'docker-compose.yaml'), text);
    r = await run(s, ['detect'], { defaultUrl: dead, env: { PENPOT_HOME: d } });
    const want = name === 'big' ? 'penpot: absent\n' : (name === 'malformed' ? 'penpot: installed-not-running ~/v\n' : 'penpot: installed-not-running ~/v\n');
    check('detect compose ' + name, r.out === want && r.code === 0 && !(r.out + r.err).includes(CANARY), r.out);
  }
  s = scratch();
  const d2 = path.join(s.home, 'v');
  fs.mkdirSync(d2);
  fs.writeFileSync(path.join(s.root, 'real.yaml'), COMPOSE_TEXT + CANARY);
  fs.symlinkSync(path.join(s.root, 'real.yaml'), path.join(d2, 'docker-compose.yaml'));
  r = await run(s, ['detect'], { defaultUrl: dead, env: { PENPOT_HOME: d2 } });
  check('detect symlinked compose -> absent, no canary', r.out === 'penpot: absent\n' && !(r.out + r.err).includes(CANARY), r.out);
  // directory name with control characters and over 80 characters
  s = scratch();
  const longName = 'x\u0007y' + 'z'.repeat(120);
  const d3 = path.join(s.home, longName);
  mkInstall(d3, {});
  r = await run(s, ['detect'], { defaultUrl: dead, env: { PENPOT_HOME: d3 } });
  const dirPart = r.out.replace('penpot: installed-not-running ', '').replace(/\n$/, '');
  check('detect dir: ~ prefix, no control chars, <= 80', dirPart.startsWith('~/xyz') && !/[\u0000-\u001f]/.test(dirPart) && dirPart.length <= 80 && r.out.endsWith('\n'), JSON.stringify(r.out));
};

function existingFiles(s, o) {
  const dir = path.join(s.home, 'inst');
  mkInstall(dir, o);
  return dir;
}

parts.up_existing = async () => {
  // no terminal: exit 3, no docker
  let s = scratch();
  let dir = existingFiles(s, { exportFile: true });
  let r = await run(s, ['up'], { env: { PENPOT_HOME: dir, SHIM_CONFIG: writeConfig(s, 'c', goodConfig(dir)) } });
  check('up no tty -> REFUSED exit 3, empty docker log', r.out === 'REFUSED: needs your terminal\n' && r.code === 3 && logLines(s).length === 0, r.out);
  // export + override present: -f yaml -f export only
  s = scratch();
  dir = existingFiles(s, { exportFile: true, override: true });
  const hashes = fs.readdirSync(dir).filter((f) => f !== '.env').map((f) => f + ':' + sha(path.join(dir, f))).join('|');
  const cfgPath = writeConfig(s, 'c', goodConfig(dir));
  r = await run(s, ['up'], { mode: 'y', env: { PENPOT_HOME: dir, SHIM_CONFIG: cfgPath } });
  let lines = logLines(s);
  check('up existing: ends "penpot: up http://127.0.0.1:1"', /penpot: up http:\/\/127\.0\.0\.1:1\n$/.test(r.out) && r.code === 0, r.out);
  check('up existing: up -d with yaml + export only', lines.some((l) => l === dir + '|compose -f docker-compose.yaml -f docker-compose.export.yaml up -d'), lines.join('\n'));
  check('up existing: override never passed', !lines.some((l) => l.includes('override')), lines.join('\n'));
  check('up existing: argv allowlist', lines.every((l) => ARGV_OK.test(argvOf(l))), lines.join('\n'));
  check('up existing: files unchanged, no secret in output', fs.readdirSync(dir).filter((f) => f !== '.env').map((f) => f + ':' + sha(path.join(dir, f))).join('|') === hashes && !r.out.includes(CANARY));
  // no export file
  s = scratch();
  dir = existingFiles(s, {});
  r = await run(s, ['up'], { mode: 'y', env: { PENPOT_HOME: dir, SHIM_CONFIG: writeConfig(s, 'c', goodConfig(dir)) } });
  lines = logLines(s);
  check('up existing without export: only -f docker-compose.yaml', lines.some((l) => l === dir + '|compose -f docker-compose.yaml up -d'), lines.join('\n'));
  // declined
  s = scratch();
  dir = existingFiles(s, { exportFile: true });
  r = await run(s, ['up'], { mode: 'n', env: { PENPOT_HOME: dir, SHIM_CONFIG: writeConfig(s, 'c', goodConfig(dir)) } });
  check('up existing declined -> ERR declined, no up', /ERR declined\n$/.test(r.out) && r.code === 1 && !logLines(s).some((l) => l.includes(' up ')), r.out);
  // symlinked export file refused before any docker call
  s = scratch();
  dir = existingFiles(s, {});
  fs.writeFileSync(path.join(s.root, 'ex.yaml'), 'services: {}\n');
  fs.symlinkSync(path.join(s.root, 'ex.yaml'), path.join(dir, 'docker-compose.export.yaml'));
  r = await run(s, ['up'], { mode: 'y', env: { PENPOT_HOME: dir, SHIM_CONFIG: writeConfig(s, 'c', goodConfig(dir)) } });
  check('up existing symlinked export -> ERR symlink exit 4, no docker', /ERR symlink\n$/.test(r.out) && r.code === 4 && logLines(s).length === 0, r.out);
  // warnings, one per risky fixture (existing install is trusted: warns and proceeds)
  const risky = {
    'non-loopback port': (c) => { c.services['penpot-frontend'].ports = [{ host_ip: '0.0.0.0', published: '9001', target: 8080 }]; },
    'bind mount': (c) => { c.services['penpot-backend'].volumes = [{ type: 'bind', source: '/etc', target: '/x' }]; },
    'privileged mode': (c) => { c.services['penpot-backend'].privileged = true; },
    'host network': (c) => { c.services['penpot-backend'].network_mode = 'host'; },
    'docker.sock mount': (c) => { c.services['penpot-backend'].volumes = [{ type: 'bind', source: '/var/run/docker.sock', target: '/var/run/docker.sock' }]; },
  };
  for (const [warn, mut] of Object.entries(risky)) {
    s = scratch();
    dir = existingFiles(s, { exportFile: true });
    const cfg = goodConfig(dir);
    mut(cfg);
    r = await run(s, ['up'], { mode: 'y', env: { PENPOT_HOME: dir, SHIM_CONFIG: writeConfig(s, 'c', cfg) } });
    check('up existing warns: ' + warn, r.out.includes('WARNING: ' + warn) && !r.out.includes(CANARY), r.out);
  }
};

parts.up_fresh = async () => {
  const goodBody = COMPOSE_TEXT + '# official stand-in\n';
  const pinFile = (s) => {
    const p = JSON.parse(JSON.stringify(PIN));
    p.compose.sha256 = crypto.createHash('sha256').update(goodBody).digest('hex');
    const f = path.join(s.root, 'pin.json');
    fs.writeFileSync(f, JSON.stringify(p));
    return f;
  };
  const tagPath = '/penpot/penpot/' + PIN.version + '/docker/images/docker-compose.yaml';
  const mkSrv = (kind) => serve((q, r) => {
    if (q.url !== tagPath) { r.writeHead(404); return r.end(); }
    if (kind === 'good') { r.writeHead(200); return r.end(goodBody); }
    if (kind === 'bad') { r.writeHead(200); return r.end(goodBody + '# tampered\n'); }
    if (kind === 'redirect') { r.writeHead(302, { location: '/other' }); return r.end(); }
    if (kind === 'big') { r.writeHead(200); return r.end(Buffer.alloc(2 * 1024 * 1024, 97)); }
    r.writeHead(404); r.end();
  });
  const env = (s, srv, cfg, extra) => Object.assign({ PENPOT_PIN_FILE: pinFile(s), SHIM_CONFIG: cfg }, extra || {});
  const instDir = (s) => path.join(s.home, '.local', 'share', 'penpot', PIN.version);

  // good run
  let srv = await mkSrv('good');
  let s = scratch();
  let cfg = writeConfig(s, 'good', goodConfig(null));
  let r = await run(s, ['up', '--base-url', srv.url], { mode: 'y', env: env(s, srv, cfg) });
  let lines = logLines(s);
  const dir = instDir(s);
  check('fresh good: exit 0 + "penpot: up"', r.code === 0 && /penpot: up http:\/\/127\.0\.0\.1:1\n$/.test(r.out), r.out + r.code);
  check('fresh good: dir mode 700, .env mode 600', fs.existsSync(dir) && (fs.statSync(dir).mode & 0o777) === 0o700 && (fs.statSync(path.join(dir, '.env')).mode & 0o777) === 0o600);
  check('fresh good: up -d with compose + pin override, in install dir', lines.some((l) => l === dir + '|compose -f docker-compose.yaml -f docker-compose.pin.yaml up -d'), lines.join('\n'));
  check('fresh good: config run with and without override', lines.some((l) => l.endsWith('compose -f docker-compose.yaml config --format json')) && lines.some((l) => l.endsWith('compose -f docker-compose.yaml -f docker-compose.pin.yaml config --format json')), lines.join('\n'));
  check('fresh good: argv allowlist', lines.every((l) => ARGV_OK.test(argvOf(l))), lines.join('\n'));
  const env1 = fs.readFileSync(path.join(dir, '.env'), 'utf8');
  const secretVal = (env1.match(/PENPOT_SECRET_KEY=(\S+)/) || [])[1] || '';
  check('fresh good: secret generated, never printed', secretVal.length >= 32 && !r.out.includes(secretVal) && !r.err.includes(secretVal));
  check('fresh good: canary from config absent from output and files', !(r.out + r.err).includes(CANARY) && !allText(s.home).includes(CANARY));
  check('fresh good: override copy equals harness file', sha(path.join(dir, 'docker-compose.pin.yaml')) === sha(path.join(ROOT, 'harness', 'penpot', 'docker-compose.pin.yaml')));
  check('fresh good: consent shows files, images, ports, volumes', /Compose files: docker-compose.yaml, docker-compose.pin.yaml/.test(r.out) && r.out.includes('Images: ') && r.out.includes('127.0.0.1:9001->8080') && r.out.includes('penpot_assets'), r.out);
  let s2 = scratch();
  const r2 = await run(s2, ['up', '--base-url', srv.url], { mode: 'y', env: env(s2, srv, cfg) });
  const env2 = fs.readFileSync(path.join(instDir(s2), '.env'), 'utf8');
  check('fresh: .env differs between two runs', r2.code === 0 && env1 !== env2);
  srv.close();

  // download failures: nothing written, no docker
  for (const kind of ['bad', 'redirect', 'big', 'missing']) {
    srv = await mkSrv(kind);
    s = scratch();
    r = await run(s, ['up', '--base-url', srv.url], { mode: 'y', env: env(s, srv, cfg) });
    srv.close();
    check('fresh download ' + kind + ' -> ERR hash_mismatch, nothing written, no docker', /ERR hash_mismatch\n$/.test(r.out) && r.code === 1 && !fs.existsSync(path.join(s.home, '.local')) && logLines(s).length === 0, r.out);
  }
  s = scratch();
  r = await run(s, ['up', '--base-url', 'https://example.com'], { mode: 'y', env: env(s, null, cfg) });
  check('fresh non-loopback --base-url -> ERR url_invalid, no docker', /ERR url_invalid\n$/.test(r.out) && r.code === 1 && logLines(s).length === 0, r.out);
  s = scratch();
  r = await run(s, ['up', '--base-url', 'http://localhost.evil.com'], { mode: 'y', env: env(s, null, cfg) });
  check('fresh lookalike --base-url -> ERR url_invalid', /ERR url_invalid\n$/.test(r.out), r.out);

  // no terminal
  srv = await mkSrv('good');
  s = scratch();
  r = await run(s, ['up', '--base-url', srv.url], { env: env(s, srv, cfg) });
  check('fresh no tty -> exit 3, no docker, nothing written', r.code === 3 && r.out === 'REFUSED: needs your terminal\n' && logLines(s).length === 0 && !fs.existsSync(path.join(s.home, '.local')), r.out);

  // declined: directory deleted
  s = scratch();
  r = await run(s, ['up', '--base-url', srv.url], { mode: 'n', env: env(s, srv, cfg) });
  check('fresh declined -> ERR declined, dir deleted, no up', /ERR declined\n$/.test(r.out) && r.code === 1 && !fs.existsSync(instDir(s)) && !logLines(s).some((l) => l.includes(' up ')), r.out);

  // old compose
  s = scratch();
  r = await run(s, ['up', '--base-url', srv.url], { mode: 'y', env: env(s, srv, cfg, { SHIM_VERSION: '2.20.0' }) });
  check('fresh old compose -> ERR docker_unavailable, nothing created', /ERR docker_unavailable\n$/.test(r.out) && !fs.existsSync(instDir(s)), r.out);

  // symlinked ~/.local/share/penpot
  s = scratch();
  fs.mkdirSync(path.join(s.home, '.local', 'share'), { recursive: true });
  fs.mkdirSync(path.join(s.root, 'elsewhere'));
  fs.symlinkSync(path.join(s.root, 'elsewhere'), path.join(s.home, '.local', 'share', 'penpot'));
  r = await run(s, ['up', '--base-url', srv.url], { mode: 'y', env: env(s, srv, cfg) });
  check('fresh symlinked install parent -> ERR symlink exit 4, nothing written', /ERR symlink\n$/.test(r.out) && r.code === 4 && fs.readdirSync(path.join(s.root, 'elsewhere')).length === 0 && logLines(s).length === 0, r.out);

  // config violations
  const bad = {
    latest: (c) => { c.services['penpot-mailcatch'].image = 'sj26/mailcatcher:latest'; },
    untagged: (c) => { c.services['penpot-valkey'].image = 'valkey/valkey'; },
    'wrong digest': (c) => { c.services['penpot-backend'].image = PIN.images['penpot-backend'].replace(/[0-9a-f]$/, (d) => (d === '0' ? '1' : '0')); },
    'per-arch digest': (c) => { c.services['penpot-backend'].image = 'penpotapp/backend:2.17.2@sha256:' + 'ab'.repeat(32); },
    '0.0.0.0 port': (c) => { c.services['penpot-frontend'].ports = [{ published: '9001', target: 8080 }]; },
    privileged: (c) => { c.services['penpot-backend'].privileged = true; },
    'docker.sock': (c) => { c.services['penpot-backend'].volumes = [{ type: 'bind', source: '/var/run/docker.sock', target: '/s' }]; },
    'host network': (c) => { c.services['penpot-backend'].network_mode = 'host'; },
    cap_add: (c) => { c.services['penpot-backend'].cap_add = ['NET_ADMIN']; },
    'bind outside': (c) => { c.services['penpot-backend'].volumes = [{ type: 'bind', source: '/etc', target: '/x' }]; },
    'unnamed volume': (c) => { c.services['penpot-backend'].volumes = [{ type: 'volume', target: '/x' }]; },
  };
  for (const [name, mut] of Object.entries(bad)) {
    s = scratch();
    const c = goodConfig(null);
    mut(c);
    r = await run(s, ['up', '--base-url', srv.url], { mode: 'y', env: env(s, srv, writeConfig(s, 'bad', c)) });
    check('fresh violation ' + name + ' -> ERR pin_violation, dir deleted, no up', /ERR pin_violation\n$/.test(r.out) && r.code === 1 && !fs.existsSync(instDir(s)) && !logLines(s).some((l) => l.includes(' up ')), r.out);
    check('fresh violation ' + name + ': canary absent', !(r.out + r.err).includes(CANARY) && !allText(s.home).includes(CANARY));
  }
  // config command failing
  s = scratch();
  r = await run(s, ['up', '--base-url', srv.url], { mode: 'y', env: env(s, srv, path.join(s.root, 'missing.json')) });
  check('fresh unparseable config -> ERR pin_violation', /ERR pin_violation\n$/.test(r.out) && !fs.existsSync(instDir(s)), r.out);
  // base compose publishes 0.0.0.0, override binds loopback: proceeds, warning shown
  s = scratch();
  const base = goodConfig(null);
  base.services['penpot-frontend'].ports = [{ host_ip: '0.0.0.0', published: '9001', target: 8080 }];
  r = await run(s, ['up', '--base-url', srv.url], { mode: 'y', env: env(s, srv, writeConfig(s, 'merged', goodConfig(null)), { SHIM_BASE_CONFIG: writeConfig(s, 'base', base) }) });
  check('fresh base 0.0.0.0 + loopback override: warning shown, proceeds', r.out.includes('WARNING: non-loopback port 0.0.0.0:9001') && /penpot: up /.test(r.out) && r.code === 0, r.out);
  srv.close();
};

parts.static = async () => {
  const src = ['harness/bin/penpot-setup.js', 'harness/bin/penpot/install.js', 'harness/bin/penpot/url.js'].map((f) => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n');
  const strip = src.replace(/\/\/[^\n]*/g, '');
  for (const word of ["'down'", '"down"', "'prune'", "'-v'", "['volume'", "'volume', 'rm'", "'rm'", 'rm -rf', "'system'", "'-p'"]) {
    check('static: no docker argument ' + word, !strip.includes(word));
  }
  const I = require(path.join(ROOT, 'harness', 'bin', 'penpot', 'install.js'));
  const no = [['down'], ['compose', '-f', 'docker-compose.yaml', 'down'], ['compose', '-f', 'docker-compose.yaml', 'up', '-d', '-v'], ['volume', 'rm', 'x'],
    ['system', 'prune'], ['compose', 'up', '-d'], ['compose', '-f', '../x.yaml', 'ps'], ['compose', '-f', 'docker-compose.yaml', 'rm'], ['run', 'x']];
  for (const a of no) check('allowlist refuses: ' + a.join(' '), I.allowed(a) === false);
  const yes = [['info'], ['compose', 'version', '--short'], ['compose', '-f', 'docker-compose.yaml', 'config', '--format', 'json'],
    ['compose', '-f', 'docker-compose.yaml', '-f', 'docker-compose.export.yaml', 'up', '-d'], ['compose', '-f', 'docker-compose.yaml', 'ps']];
  for (const a of yes) check('allowlist allows: ' + a.join(' '), I.allowed(a) === true);
  check('cmpVersion', I.cmpVersion('v2.24.4', '2.24.4') === 0 && I.cmpVersion('2.20.0', '2.24.4') < 0 && I.cmpVersion('5.7.0', '2.24.4') > 0);
};

const name = process.argv[2];
if (!parts[name]) { console.log('FAIL unknown part ' + name); process.exit(2); }
parts[name]().then(() => {
  for (const r of scratchRoots) { try { fs.rmSync(r, { recursive: true, force: true }); } catch (e) { /* best effort */ } }
  process.exit(failed ? 1 : 0);
}, (e) => { console.log('FAIL crash ' + (e && e.stack)); process.exit(1); });
