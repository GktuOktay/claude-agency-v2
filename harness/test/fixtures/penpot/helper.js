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
const DRV = path.join(__dirname, 'driver.js');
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
  }, opt.env || {});
  delete env.PENPOT_HOME;
  if (opt.env && opt.env.PENPOT_HOME) env.PENPOT_HOME = opt.env.PENPOT_HOME;
  // seams go as a module-call argument through driver.js (CB-17); opt.raw runs the real CLI with the env untouched
  const pinFile = env.PENPOT_PIN_FILE;
  if (!opt.raw) delete env.PENPOT_PIN_FILE;
  const seam = opt.raw ? [CLI] : [DRV, 'setup', JSON.stringify({ defaultUrl: opt.defaultUrl || 'http://127.0.0.1:1', pinFile })];
  const mode = opt.mode || null;
  const cmd = mode ? 'python3' : 'node';
  const argv = mode ? [PTY, mode, 'node'].concat(seam, args) : seam.concat(args);
  const t0 = Date.now();
  return new Promise((resolve) => {
    const c = spawn(cmd, argv, { env, cwd: opt.cwd || s.root, detached: !mode, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = ''; let err = '';
    c.stdout.on('data', (d) => { out += d; });
    c.stderr.on('data', (d) => { err += d; });
    c.on('close', (code) => resolve({ code, out: out.replace(/\r/g, ''), err, ms: Date.now() - t0 }));
  });
}

function serve(handler, port) {
  return new Promise((resolve) => {
    const sock = new Set();
    const srv = http.createServer(handler);
    srv.on('connection', (c) => { sock.add(c); c.on('close', () => sock.delete(c)); });
    srv.listen(port || 0, '127.0.0.1', () => resolve({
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

// ---- link (spec 0019 W-3: CB-7, CB-16) ----
const UID = '11111111-2222-4333-8444-555555555555';
const TEAM = '22222222-3333-4444-8555-666666666666';
const PROJ = '33333333-4444-4555-8666-777777777777';
const SEQ = path.join(__dirname, 'pty-seq.py');

// fake Penpot: cfg overrides per endpoint {status, body (object|string), hang, redirect}
function fakePenpot(cfg, port) {
  const c = cfg || {};
  const reqs = [];
  const reply = (res, spec, dflt) => {
    const sp = spec || dflt;
    if (sp.hang) return;
    const h = { 'Content-Type': 'application/json' };
    if (sp.redirect) h.Location = sp.redirect;
    res.writeHead(sp.status || 200, h);
    res.end(typeof sp.body === 'string' ? sp.body : JSON.stringify(sp.body === undefined ? {} : sp.body));
  };
  return serve((req, res) => {
    const u = req.url.split('?')[0];
    const rec = { method: req.method, path: req.url, auth: req.headers.authorization || null };
    reqs.push(rec);
    let body = '';
    req.on('data', (d) => { body += d; });
    req.on('end', () => {
      rec.body = body;
      if (u === '/api/rpc/command/get-profile') {
        if (!req.headers.authorization) return reply(res, c.identity, { body: PIN.identity.marker });
        return reply(res, c.profile, { body: { id: UID, fullname: 'Real User' } });
      }
      if (u === '/api/rpc/command/get-teams') return reply(res, c.teams, { body: [{ id: 'ffffffff-0000-4000-8000-000000000000', isDefault: false }, { id: TEAM, isDefault: true }] });
      if (u === '/api/rpc/command/get-projects') return reply(res, c.projects, { body: [] });
      if (u === '/api/rpc/command/create-project') return reply(res, c.create, { body: { id: PROJ, name: 'Demo' } });
      if (u === '/elsewhere') return reply(res, null, { body: {} });
      res.writeHead(404); res.end('{}');
    });
  }, port).then((srv) => { srv.reqs = reqs; return srv; });
}

function cfgDir(s) { return path.join(s.home, '.config', 'penpot'); }
function writeProject(s, name) {
  fs.mkdirSync(path.join(s.root, '.agency'), { recursive: true });
  fs.writeFileSync(path.join(s.root, '.agency', 'project.yml'), 'project:\n  code: dem\ndesign:\n  tool: penpot\n  penpot:\n    project_name: "' + (name || 'Demo') + '"\n');
}
function seedUser(s, o) {
  const d = cfgDir(s);
  fs.mkdirSync(d, { recursive: true, mode: 0o700 }); fs.chmodSync(d, 0o700);
  if (o && o.token) { fs.writeFileSync(path.join(d, 'dem.token'), o.token + '\n', { mode: 0o600 }); fs.chmodSync(path.join(d, 'dem.token'), o.tokenMode || 0o600); }
  if (o && o.old) {
    fs.writeFileSync(path.join(d, 'dem.url'), (o.url || 'http://127.0.0.1:9') + '\n', { mode: 0o600 });
    fs.writeFileSync(path.join(d, 'dem.project'), 'old-project-id\n', { mode: 0o600 });
  }
}
// state of the user-scope dir: modes, names and bytes (temp files included)
function snap(s) {
  const d = cfgDir(s);
  if (!fs.existsSync(d)) return 'absent';
  return tree(d) + '\n' + allText(d);
}
function sttyShim(s) {
  fs.writeFileSync(path.join(s.bin, 'stty'), '#!/bin/sh\n{ echo "ARGV $*"; env; } >> "' + path.join(s.root, 'stty.log') + '"\nexec /bin/stty "$@"\n');
  fs.chmodSync(path.join(s.bin, 'stty'), 0o755);
}
// link on a real pty; script = [[pattern, reply], ...]
function runLink(s, srv, args, script, o) {
  const opt = o || {};
  const env = Object.assign({}, process.env, {
    PATH: s.bin + path.delimiter + process.env.PATH, HOME: s.home, SHIM_LOG: s.log,
  });
  delete env.PENPOT_HOME;
  return new Promise((resolve) => {
    const c = spawn('python3', [SEQ, JSON.stringify(script || []), 'node', DRV, 'setup', JSON.stringify({ defaultUrl: srv ? srv.url : 'http://127.0.0.1:1', timeoutMs: opt.timeoutMs || 1500 }), 'link', '--code', 'dem'].concat(args || []), { env, cwd: s.root, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = ''; let err = '';
    c.stdout.on('data', (d) => { out += d; });
    c.stderr.on('data', (d) => { err += d; });
    c.on('close', (code) => resolve({ code, out: out.replace(/\r/g, ''), err }));
  });
}
const TOK = [['token (hidden): ', CANARY]];
const readIf = (f) => (fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '');
const noLeak = (r, s) => !(r.out + r.err).includes(CANARY) && !readIf(s.log).includes(CANARY) && !readIf(path.join(s.root, 'stty.log')).includes(CANARY);
const tmpLeft = (s) => fs.existsSync(cfgDir(s)) && fs.readdirSync(cfgDir(s)).filter((n) => n.startsWith('.')).length > 0;

parts.link = async () => {
  let s; let srv; let r; let before;
  // happy path: prompt token, zero projects -> create
  s = scratch(); sttyShim(s); writeProject(s); srv = await fakePenpot({});
  r = await runLink(s, srv, [], TOK);
  const d = cfgDir(s);
  check('link ok: exit 0 and linked line', r.code === 0 && /penpot: linked http:\/\/127\.0\.0\.1:\d+ project created Demo\n/.test(r.out), r.out);
  check('link ok: token, url, project stored mode 600, dir 700', fs.existsSync(d) && (fs.statSync(d).mode & 0o777) === 0o700 && ['dem.token', 'dem.url', 'dem.project'].every((n) => fs.existsSync(path.join(d, n)) && (fs.statSync(path.join(d, n)).mode & 0o777) === 0o600), snap(s));
  check('link ok: token file holds canary, project file the id', readIf(path.join(d, 'dem.token')).trim() === CANARY && readIf(path.join(d, 'dem.project')).trim() === PROJ);
  check('link ok: canary absent from stdout, stderr, argv/env log, other files', noLeak(r, s) && !readIf(path.join(d, 'dem.url')).includes(CANARY) && !readIf(path.join(d, 'dem.project')).includes(CANARY));
  check('link ok: stty shim ran (argv/env log exists)', fs.existsSync(path.join(s.root, 'stty.log')));
  check('link ok: no temp file left', !tmpLeft(s));
  const order = srv.reqs.map((q) => q.path.split('?')[0].replace('/api/rpc/command/', '') + (q.auth ? '+' : '-'));
  check('link order: identity (no auth) -> profile -> teams -> projects -> create', order.join(' ') === 'get-profile- get-profile+ get-teams+ get-projects+ create-project+', order.join(' '));
  check('link auth header form Token <token>; create body carries team and name', srv.reqs.length === 5 && srv.reqs[1].auth === 'Token ' + CANARY && JSON.parse(srv.reqs[4].body).name === 'Demo' && JSON.parse(srv.reqs[4].body)['team-id'] === TEAM);
  srv.close();

  // token file path: mode 644 refused, token never sent
  s = scratch(); writeProject(s); srv = await fakePenpot({}); seedUser(s, { token: CANARY, tokenMode: 0o644, old: true, url: srv.url }); before = snap(s);
  r = await runLink(s, srv, [], []);
  check('link token mode 644 -> ERR token_mode, files byte-identical, token not sent', /ERR token_mode\n$/.test(r.out) && snap(s) === before && !srv.reqs.some((q) => q.auth) && noLeak(r, s), r.out);
  srv.close();
  // directory not 700
  s = scratch(); writeProject(s); seedUser(s, { token: CANARY }); fs.chmodSync(cfgDir(s), 0o755); srv = await fakePenpot({});
  r = await runLink(s, srv, [], []);
  check('link dir mode 755 -> ERR token_mode', /ERR token_mode\n$/.test(r.out) && !srv.reqs.some((q) => q.auth), r.out);
  srv.close();
  // token file reused: success, file untouched
  s = scratch(); writeProject(s); seedUser(s, { token: CANARY }); srv = await fakePenpot({ projects: { body: [{ id: PROJ, name: 'Demo' }] } });
  r = await runLink(s, srv, [], []);
  check('link token from file + one project -> reused, no create call', r.code === 0 && /project reused Demo\n$/.test(r.out) && !srv.reqs.some((q) => q.path.includes('create-project')) && readIf(path.join(cfgDir(s), 'dem.token')).trim() === CANARY && noLeak(r, s), r.out);
  srv.close();

  // failure matrix: name, cfg, expected ERR; each run with a prompted token and with a token file
  const T = (st, b) => ({ status: st, body: b });
  const matrix = [
    ['identity: other JSON', { identity: T(200, { id: 'x', fullname: 'y' }) }, 'not_penpot'],
    ['identity: HTML 200', { identity: T(200, '<html></html>') }, 'not_penpot'],
    ['identity: 404', { identity: T(404, {}) }, 'not_penpot'],
    ['identity: redirect not followed', { identity: { status: 301, redirect: '/elsewhere', body: {} } }, 'not_penpot'],
    ['profile 401', { profile: T(401, {}) }, 'token_invalid'],
    ['profile anonymous zero UUID', { profile: T(200, { id: '00000000-0000-0000-0000-000000000000', fullname: 'Anonymous User' }) }, 'token_invalid'],
    ['profile 200 without id', { profile: T(200, { fullname: 'x' }) }, 'token_invalid'],
    ['profile 200 id not a UUID', { profile: T(200, { id: 'abc' }) }, 'token_invalid'],
    ['profile 200 non-JSON', { profile: T(200, 'nope') }, 'token_invalid'],
    ['profile 403 (unnamed)', { profile: T(403, {}) }, 'token_invalid'],
    ['profile redirect not followed', { profile: { status: 302, redirect: '/elsewhere', body: {} } }, 'token_invalid'],
    ['profile 404', { profile: T(404, {}) }, 'endpoint_missing'],
    ['profile 500', { profile: T(500, {}) }, 'server_error'],
    ['profile timeout', { profile: { hang: true } }, 'timeout'],
    ['get-teams 401', { teams: T(401, {}) }, 'token_invalid'],
    ['get-teams 404', { teams: T(404, {}) }, 'endpoint_missing'],
    ['get-teams 503', { teams: T(503, {}) }, 'server_error'],
    ['get-teams non-JSON', { teams: T(200, 'x') }, 'server_error'],
    ['get-teams timeout', { teams: { hang: true } }, 'timeout'],
    ['project list 401', { projects: T(401, {}) }, 'token_invalid'],
    ['project list 404', { projects: T(404, {}) }, 'endpoint_missing'],
    ['project list 500', { projects: T(500, {}) }, 'server_error'],
    ['project list non-JSON', { projects: T(200, 'x') }, 'server_error'],
    ['project list timeout', { projects: { hang: true } }, 'timeout'],
    ['two same-name projects', { projects: T(200, [{ id: PROJ, name: 'Demo' }, { id: UID, name: 'Demo' }]) }, 'ambiguous_project'],
    ['create-project 401', { create: T(401, {}) }, 'token_invalid'],
    ['create-project 404', { create: T(404, {}) }, 'endpoint_missing'],
    ['create-project 500', { create: T(500, {}) }, 'server_error'],
    ['create-project non-JSON', { create: T(200, 'x') }, 'server_error'],
    ['create-project timeout', { create: { hang: true } }, 'timeout'],
  ];
  for (const [name, cfg, want] of matrix) {
    for (const mode of ['prompt', 'file']) {
      s = scratch(); sttyShim(s); writeProject(s); srv = await fakePenpot(cfg);
      if (mode === 'file') seedUser(s, { token: CANARY, old: true, url: srv.url }); else fs.mkdirSync(cfgDir(s), { recursive: true, mode: 0o700 });
      before = snap(s);
      const ident = /^identity/.test(name);
      r = await runLink(s, srv, [], mode === 'prompt' && !ident ? TOK : []);
      const re = new RegExp('ERR ' + want + '\\n$');
      const tag = 'link ' + name + ' (' + mode + ')';
      check(tag + ' -> ERR ' + want + ', exit 1', re.test(r.out) && r.code === 1, r.out);
      check(tag + ': files byte-identical, no temp, canary absent', snap(s) === before && !tmpLeft(s) && noLeak(r, s), snap(s));
      if (ident) check(tag + ': token never read or sent', !srv.reqs.some((q) => q.auth) && !/token/i.test(r.out.replace(/ERR not_penpot/, '')), r.out);
      if (/redirect not followed/.test(name)) check(tag + ': target never requested', !srv.reqs.some((q) => q.path === '/elsewhere'));
      if (want === 'ambiguous_project') check(tag + ': create never called', !srv.reqs.some((q) => q.path.includes('create-project')));
      srv.close();
    }
  }
  // token not stored before steps 3 and 4 pass: at get-projects the dir is still empty
  s = scratch(); writeProject(s); fs.mkdirSync(cfgDir(s), { recursive: true, mode: 0o700 });
  let seenAtProjects = null;
  srv = await serve((req, res) => {
    const u = req.url.split('?')[0];
    res.writeHead(200, { 'Content-Type': 'application/json' });
    if (u === '/api/rpc/command/get-profile') return res.end(JSON.stringify(req.headers.authorization ? { id: UID } : PIN.identity.marker));
    if (u === '/api/rpc/command/get-teams') return res.end(JSON.stringify([{ id: TEAM, isDefault: true }]));
    if (u === '/api/rpc/command/get-projects') { seenAtProjects = fs.readdirSync(cfgDir(s)).length; return res.end('[]'); }
    return res.end(JSON.stringify({ id: PROJ, name: 'Demo' }));
  });
  r = await runLink(s, srv, [], TOK);
  check('link: nothing in user dir while steps 3 and 4 run', seenAtProjects === 0 && r.code === 0, seenAtProjects + ' ' + r.out);
  srv.close();

  // failed rename in step 5: dem.project is a directory
  s = scratch(); sttyShim(s); writeProject(s); srv = await fakePenpot({});
  fs.mkdirSync(path.join(cfgDir(s), 'dem.project'), { recursive: true, mode: 0o700 });
  fs.writeFileSync(path.join(cfgDir(s), 'dem.url'), 'http://127.0.0.1:9\n', { mode: 0o600 });
  before = snap(s);
  r = await runLink(s, srv, [], TOK);
  check('link failed rename -> ERR, files byte-identical, no temp, canary absent', /(^|\n)ERR /.test(r.out) && r.code !== 0 && snap(s) === before && !tmpLeft(s) && noLeak(r, s), r.out + snap(s));
  srv.close();

  // control chars and 200 chars in a Penpot response are cut
  s = scratch(); writeProject(s); srv = await fakePenpot({ create: { body: { id: PROJ, name: 'A\u0007\u001b[31m' + 'x'.repeat(200) } } });
  r = await runLink(s, srv, [], TOK);
  const nm = (/project created (.*)\n$/.exec(r.out) || [])[1];
  check('link: response name cut to 80 chars, no control characters', r.code === 0 && nm !== undefined && nm.length <= 80 && !/[\u0000-\u001f\u007f]/.test(nm), JSON.stringify(r.out));
  srv.close();
  // expiry
  s = scratch(); writeProject(s); srv = await fakePenpot({ profile: { body: { id: UID, expiresAt: '2027-01-01T00:00:00Z' } } });
  r = await runLink(s, srv, [], TOK);
  check('link: expiry printed when Penpot returns one', / expires 2027-01-01T00:00:00Z\n$/.test(r.out), r.out);
  srv.close();
  // no terminal
  s = scratch(); writeProject(s); srv = await fakePenpot({});
  r = await run(s, ['link', '--code', 'dem'], { mode: 'none', defaultUrl: srv.url });
  check('link without terminal -> REFUSED exit 3, nothing sent', /REFUSED: needs your terminal\n$/.test(r.out) && r.code === 3 && srv.reqs.length === 0 && !fs.existsSync(cfgDir(s)), r.out);
  srv.close();
};

parts.link_url = async () => {
  let s; let srv; let r;
  srv = await fakePenpot({});
  const bad = ['http://localhost.evil.com', 'http://user@localhost', 'http://user:pw@127.0.0.1:1', 'http://localhost:0', 'http://localhost:65536', 'http://127.0.0.1:1/?q=1', 'http://127.0.0.1:1/#f', 'http://127.0.0.1:1/x', 'https://localhost', 'http://example.com', 'ftp://localhost'];
  for (const u of bad) {
    s = scratch(); writeProject(s);
    r = await runLink(s, srv, ['--base-url', u], TOK);
    check('link url ' + u + ' -> ERR url_invalid, nothing written, nothing sent', /ERR url_invalid\n$/.test(r.out) && !fs.existsSync(cfgDir(s)) && srv.reqs.length === 0 && noLeak(r, s), r.out);
  }
  // bad .url file
  s = scratch(); writeProject(s); fs.mkdirSync(cfgDir(s), { recursive: true, mode: 0o700 }); fs.writeFileSync(path.join(cfgDir(s), 'dem.url'), 'http://user@localhost/\n', { mode: 0o600 });
  r = await runLink(s, srv, [], TOK);
  check('link bad dem.url file -> ERR url_invalid', /ERR url_invalid\n$/.test(r.out) && srv.reqs.length === 0, r.out);
  // https remote: typed confirmation required before anything is written or sent
  s = scratch(); writeProject(s);
  r = await runLink(s, srv, ['--base-url', 'https://penpot.invalid'], [['confirm: ', 'no']]);
  check('link https remote, wrong confirmation -> ERR confirm_declined, host shown, nothing written', /penpot\.invalid/.test(r.out) && /ERR confirm_declined\n$/.test(r.out) && !fs.existsSync(cfgDir(s)), r.out);
  check('link https remote, wrong confirmation: no token prompt', !/token \(hidden\)/.test(r.out));
  s = scratch(); writeProject(s);
  r = await runLink(s, srv, ['--base-url', 'https://penpot.invalid'], [['confirm: ', 'penpot.invalid']]);
  check('link https remote, typed confirmation -> proceeds to the call (unreachable), nothing written, no token prompt', /ERR (unreachable|timeout)\n$/.test(r.out) && !fs.existsSync(cfgDir(s)) && !/token \(hidden\)/.test(r.out), r.out);
  s = scratch(); writeProject(s);
  r = await runLink(s, srv, [], TOK);
  check('link loopback http: no host confirmation asked', r.code === 0 && !/confirm/.test(r.out), r.out);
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

// ---- add (spec 0019 W-5: CB-14) and settings denies (CB-12) ----
const ACLI = path.join(ROOT, 'harness', 'bin', 'agency-config.js');
const projText = (tool) => 'schema: 1\nproject:\n  code: DEM\n  title: "Demo"\n' + (tool ? 'design:\n  tool: ' + tool + '\n' : '');
function addProject(s, tool) {
  fs.mkdirSync(path.join(s.root, '.agency'), { recursive: true });
  fs.writeFileSync(path.join(s.root, '.agency', 'project.yml'), projText(tool));
}
const projFile = (s) => path.join(s.root, '.agency', 'project.yml');
// run `add design.penpot`; script = [[pattern, reply], ...] on a pty, or null for no terminal
function runAdd(s, args, script, o) {
  const opt = o || {};
  const env = Object.assign({}, process.env, {
    PATH: s.bin + path.delimiter + process.env.PATH, HOME: s.home, SHIM_LOG: s.log,
  }, opt.env || {});
  delete env.PENPOT_HOME;
  if (opt.env && opt.env.PENPOT_HOME) env.PENPOT_HOME = opt.env.PENPOT_HOME;
  const pinFile = env.PENPOT_PIN_FILE;
  delete env.PENPOT_PIN_FILE;
  const seam = [DRV, 'config', JSON.stringify({ defaultUrl: opt.url || 'http://127.0.0.1:1', timeoutMs: 1500, waitMs: 8000, pinFile })];
  const none = script === null;
  const cmd = none ? 'node' : 'python3';
  const argv = none ? seam.concat(['add', 'design.penpot'], args || []) : [SEQ, JSON.stringify(script), 'node'].concat(seam, ['add', 'design.penpot'], args || []);
  return new Promise((resolve) => {
    const c = spawn(cmd, argv, { env, cwd: s.root, detached: none, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = ''; let err = '';
    c.stdout.on('data', (d) => { out += d; });
    c.stderr.on('data', (d) => { err += d; });
    c.on('close', (code) => resolve({ code, out: out.replace(/\r/g, ''), err }));
  });
}
const Y1 = [['token (hidden): ', CANARY], ['[y/N] ', 'y']];
const countY = (r) => (r.out.match(/\[y\/N\]/g) || []).length;
// start a fake Penpot on `port` once the docker shim has run `up -d` (flag file)
function penpotAfterUp(flag, port) {
  const holder = { srv: null };
  const t = setInterval(async () => {
    if (!holder.srv && fs.existsSync(flag)) { holder.srv = 'starting'; holder.srv = await fakePenpot({}, port); }
  }, 50);
  holder.stop = () => { clearInterval(t); if (holder.srv && holder.srv.close) holder.srv.close(); };
  return holder;
}

parts.add = async () => {
  let s; let srv; let r; let before;
  // reachable: one y covers the plan; link stores; config written
  s = scratch(); sttyShim(s); addProject(s, 'none'); srv = await fakePenpot({});
  r = await runAdd(s, [], Y1, { url: srv.url });
  let cfg = fs.readFileSync(projFile(s), 'utf8');
  check('add reachable: exit 0, last line "penpot: added"', r.code === 0 && /penpot: added\n$/.test(r.out), r.out + r.code);
  check('add reachable: exactly one [y/N]', countY(r) === 1, String(countY(r)));
  check('add reachable: plan shows detect result and config diff before the y', /penpot: reachable http:\/\/127\.0\.0\.1:\d+ unknown[\s\S]*\+ {3}penpot:[\s\S]*\[y\/N\]/.test(r.out), r.out);
  check('add reachable: config has tool penpot + project_name, no url/id/token', /design:\n {2}tool: penpot\n {2}penpot:\n {4}project_name: "Demo"\n$/.test(cfg) && !/url|project_id|token|127\.0\.0\.1/.test(cfg), cfg);
  check('add reachable: user files stored, no docker call', fs.existsSync(path.join(cfgDir(s), 'dem.token')) && fs.existsSync(path.join(cfgDir(s), 'dem.project')) && logLines(s).length === 0);
  check('add reachable: token canary not in output', !(r.out + r.err).includes(CANARY) && !cfg.includes(CANARY));
  srv.close();
  // no design key at all behaves like none
  s = scratch(); sttyShim(s); addProject(s, null); srv = await fakePenpot({});
  r = await runAdd(s, [], Y1, { url: srv.url });
  check('add with no design key: ok, one design block', r.code === 0 && (fs.readFileSync(projFile(s), 'utf8').match(/^design:/gm) || []).length === 1, r.out);
  srv.close();
  // declined
  s = scratch(); sttyShim(s); addProject(s, 'none'); srv = await fakePenpot({}); before = fs.readFileSync(projFile(s), 'utf8');
  r = await runAdd(s, [], [['token (hidden): ', CANARY], ['[y/N] ', 'n']], { url: srv.url });
  check('add declined: exit 1 ERR declined, config byte-identical, no user files, no Penpot write', r.code === 1 && /ERR declined\n$/.test(r.out) && fs.readFileSync(projFile(s), 'utf8') === before && snap(s) === 'absent' && !srv.reqs.some((q) => q.auth || q.method === 'POST' && q.path.includes('create')), r.out);
  srv.close();
  // no terminal
  s = scratch(); addProject(s, 'none'); before = fs.readFileSync(projFile(s), 'utf8');
  r = await runAdd(s, [], null, {});
  check('add no tty: exit 3 REFUSED, config unchanged, no docker', r.code === 3 && /REFUSED: needs your terminal\n$/.test(r.out) && fs.readFileSync(projFile(s), 'utf8') === before && logLines(s).length === 0, r.out);
  // already penpot
  s = scratch(); addProject(s, null); fs.writeFileSync(projFile(s), projText(null) + 'design:\n  tool: penpot\n  penpot:\n    project_name: "Demo"\n'); before = fs.readFileSync(projFile(s), 'utf8');
  r = await runAdd(s, [], Y1, {});
  check('add already penpot: exit 1 ERR exists, unchanged', r.code === 1 && /ERR exists\n$/.test(r.out) && fs.readFileSync(projFile(s), 'utf8') === before, r.out);
  // failed link step (profile 401): config and user files byte-identical
  s = scratch(); sttyShim(s); addProject(s, 'none'); srv = await fakePenpot({ profile: { status: 401 } }); before = fs.readFileSync(projFile(s), 'utf8');
  r = await runAdd(s, [], Y1, { url: srv.url });
  check('add failed link: exit 1 ERR token_invalid, config unchanged, user dir untouched', r.code === 1 && /ERR token_invalid\n$/.test(r.out) && fs.readFileSync(projFile(s), 'utf8') === before && snap(s) === 'absent' && !tmpLeft(s), r.out);
  srv.close();
  // not a Penpot: stops before the token prompt
  s = scratch(); addProject(s, 'none'); srv = await serve((q, p) => { p.writeHead(200); p.end('{}'); }); before = fs.readFileSync(projFile(s), 'utf8');
  r = await runAdd(s, [], [], { url: srv.url });
  check('add not_penpot: exit 1, no prompt, unchanged', r.code === 1 && /ERR not_penpot\n$/.test(r.out) && !/token \(hidden\)/.test(r.out) && fs.readFileSync(projFile(s), 'utf8') === before, r.out);
  srv.close();
  // stopped install: plan includes the consent screen; one y; docker up; then link; config written
  s = scratch(); sttyShim(s); addProject(s, 'none');
  const dir = existingFiles(s, {}); const flag = path.join(s.root, 'up.flag'); const port = await closedPort();
  const w = penpotAfterUp(flag, port);
  r = await runAdd(s, [], Y1, { url: 'http://127.0.0.1:' + port, env: { PENPOT_HOME: dir, SHIM_CONFIG: writeConfig(s, 'c', goodConfig(dir)), SHIM_UP_FLAG: flag } });
  w.stop();
  check('add stopped: exit 0, penpot: added, one y', r.code === 0 && /penpot: added\n$/.test(r.out) && countY(r) === 1, r.out);
  check('add stopped: consent screen (Images/Ports/Volumes) inside the plan, before the y', /penpot: installed-not-running[\s\S]*Images:[\s\S]*Ports:[\s\S]*Volumes:[\s\S]*\[y\/N\]/.test(r.out), r.out);
  check('add stopped: docker up -d ran after the y', logLines(s).some((l) => l === dir + '|compose -f docker-compose.yaml up -d'), logLines(s).join('\n'));
  check('add stopped: config tool penpot', /tool: penpot/.test(fs.readFileSync(projFile(s), 'utf8')));
  // stopped and declined: docker never started
  s = scratch(); addProject(s, 'none'); const dir2 = existingFiles(s, {}); before = fs.readFileSync(projFile(s), 'utf8');
  r = await runAdd(s, [], [['token (hidden): ', CANARY], ['[y/N] ', 'n']], { url: 'http://127.0.0.1:' + await closedPort(), env: { PENPOT_HOME: dir2, SHIM_CONFIG: writeConfig(s, 'c', goodConfig(dir2)) } });
  check('add stopped declined: ERR declined, no up -d, config + user dir identical', r.code === 1 && /ERR declined\n$/.test(r.out) && !logLines(s).some((l) => l.includes(' up ')) && fs.readFileSync(projFile(s), 'utf8') === before && snap(s) === 'absent', r.out);
  // absent: fresh install from a fake loopback base; one y
  const goodBody = COMPOSE_TEXT + '# official stand-in\n';
  const pinF = (sc) => { const pp = JSON.parse(JSON.stringify(PIN)); pp.compose.sha256 = crypto.createHash('sha256').update(goodBody).digest('hex'); const f = path.join(sc.root, 'pin.json'); fs.writeFileSync(f, JSON.stringify(pp)); return f; };
  const base = await serve((q, p) => { if (q.url === '/penpot/penpot/' + PIN.version + '/docker/images/docker-compose.yaml') { p.writeHead(200); p.end(goodBody); } else { p.writeHead(404); p.end(); } });
  s = scratch(); sttyShim(s); addProject(s, 'none');
  const flag3 = path.join(s.root, 'up.flag'); const port3 = await closedPort(); const w3 = penpotAfterUp(flag3, port3);
  r = await runAdd(s, ['--base-url', base.url], Y1, { url: 'http://127.0.0.1:' + port3, env: { PENPOT_PIN_FILE: pinF(s), SHIM_CONFIG: writeConfig(s, 'g', goodConfig(null)), SHIM_UP_FLAG: flag3 } });
  w3.stop(); base.close();
  check('add absent: exit 0, penpot: added, one y', r.code === 0 && /penpot: added\n$/.test(r.out) && countY(r) === 1, r.out);
  check('add absent: install created, config penpot', fs.existsSync(path.join(s.home, '.local', 'share', 'penpot', PIN.version, 'docker-compose.yaml')) && /tool: penpot/.test(fs.readFileSync(projFile(s), 'utf8')));
  // absent and declined: install dir removed, nothing written
  const base2 = await serve((q, p) => { p.writeHead(200); p.end(goodBody); });
  s = scratch(); addProject(s, 'none'); before = fs.readFileSync(projFile(s), 'utf8');
  r = await runAdd(s, ['--base-url', base2.url], [['token (hidden): ', CANARY], ['[y/N] ', 'n']], { url: 'http://127.0.0.1:' + await closedPort(), env: { PENPOT_PIN_FILE: pinF(s), SHIM_CONFIG: writeConfig(s, 'g', goodConfig(null)) } });
  base2.close();
  check('add absent declined: ERR declined, install dir gone, config + user dir identical', r.code === 1 && /ERR declined\n$/.test(r.out) && !fs.existsSync(path.join(s.home, '.local', 'share', 'penpot', PIN.version)) && fs.readFileSync(projFile(s), 'utf8') === before && snap(s) === 'absent', r.out);
};

// ---- settings denies (CB-12, Delta 2) ----
const TOOLS = ['Read', 'Edit', 'Write', 'Grep', 'Glob'];
const FILE_PATS = ['~/.config/penpot/**', '~/.local/share/penpot/**', '~/Desktop/Projects/penpot/**', '//**/penpot/**/.env', '//**/penpot/**/docker-compose*.yaml'];
const BASH_PATS = ['node harness/bin/penpot-setup.js up*', 'node harness/bin/penpot-setup.js link*', 'node harness/bin/agency-config.js add*', 'node harness/bin/agency-config.js remove*', 'node harness/bin/agency-config.js apply*',
  '*~/.config/penpot*', '*~/.local/share/penpot*', '*Projects/penpot*', '*penpot/.env*'];
// pattern-level matcher for Claude Code's documented path rules: `~/` is $HOME, `//` is the filesystem root, gitignore-style `**`.
// It does NOT run the permission engine. cwd is the repo root; a relative pattern is cwd-relative (gitignore-style anywhere is not assumed).
function globRe(g) {
  let re = '';
  for (let i = 0; i < g.length; i++) {
    if (g.startsWith('**/', i)) { re += '(?:.*/)?'; i += 2; } else if (g.startsWith('**', i)) { re += '.*'; i += 1; } else if (g[i] === '*') re += '[^/]*';
    else re += g[i].replace(/[.+?^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp('^' + re + '$');
}
function patMatches(pat, abs, home) {
  let g;
  if (pat.startsWith('~/')) g = home + '/' + pat.slice(2);
  else if (pat.startsWith('//')) g = pat.slice(1);
  else g = ROOT + '/' + pat.replace(/^\.\//, '');
  return globRe(g).test(abs);
}
const innerOf = (e) => { const m = /^(\w+)\((.*)\)$/.exec(e); return m ? { tool: m[1], pat: m[2] } : null; };

parts.settings = async () => {
  const home = os.homedir();
  const raw = fs.readFileSync(path.join(ROOT, '.claude', 'settings.json'), 'utf8');
  const st = JSON.parse(raw);
  const deny = (st.permissions && st.permissions.deny) || [];
  checkDeny('real settings', deny, home);
  // the CEO's apply script (kept outside the repo): when its path is given it must produce the same state on a copy, twice
  const scr = process.env.PENPOT_TEST_APPLY_SCRIPT;
  if (scr && fs.existsSync(scr)) {
    const s = scratch();
    const f = path.join(s.root, 'copy.json');
    fs.writeFileSync(f, raw);
    const { spawnSync } = require('child_process');
    const r1 = spawnSync('sh', [scr, f], { encoding: 'utf8' });
    const once = fs.readFileSync(f, 'utf8');
    const r2 = spawnSync('sh', [scr, f], { encoding: 'utf8' });
    check('CB-12 apply script: runs, then is idempotent', r1.status === 0 && r2.status === 0 && once === fs.readFileSync(f, 'utf8') && /already applied/.test(r2.stdout), r1.stderr + r2.stdout);
    checkDeny('apply script output', (JSON.parse(once).permissions || {}).deny || [], home);
  }
  const rd = fs.readFileSync(path.join(ROOT, 'harness', 'README.md'), 'utf8');
  check('CB-12 README gap text present (Bilinen bosluklar)', /Penpot[^\n]*Bash deny[^\n]*(accident|kaza)/i.test(rd) && /penpot\/\.env/.test(rd));
  check('CB-12 README S-02 (pty / prefix) and S-04 (loopback identity) residual text', /S-02/.test(rd) && /pty/.test(rd) && /S-04/.test(rd) && /127\.0\.0\.1:9001/.test(rd));
  check('CB-12 README N-1/N-2 residual text and pattern-level note', /PENPOT_HOME/.test(rd) && /compose\.yaml/.test(rd) && /APFS/.test(rd) && /(pattern|kalıp)[^\n]*(permission engine|izin motoru)/i.test(rd));
  const line = (rd.split('\n').find((l) => l.startsWith('- Ayar dosyası şunları reddeder')) || '');
  // the list is the first sentence of that line; tool names are not entries
  const toks = new Set((line.split('. ')[0].match(/`[^`]+`/g) || []).map((t) => t.slice(1, -1)).filter((t) => !TOOLS.concat('Bash').includes(t)));
  const want = new Set(FILE_PATS.concat(BASH_PATS.map((p) => 'Bash(' + p + ')')));
  check('CB-12 README deny list equals the settings entries', toks.size === want.size && [...want].every((w) => toks.has(w)), [...toks].join(' | '));
};
function checkDeny(label, deny, home) {
  for (const tool of TOOLS) for (const p of FILE_PATS) check('CB-12 [' + label + '] deny ' + tool + '(' + p + ')', deny.includes(tool + '(' + p + ')'));
  for (const c of BASH_PATS) check('CB-12 [' + label + '] deny Bash(' + c + ')', deny.includes('Bash(' + c + ')'));
  check('CB-12 [' + label + '] no cwd-relative **/penpot/ file entry remains', !deny.some((d) => /^(Read|Edit|Write|Grep|Glob)\(\*\*\/penpot\//.test(d)));
  check('CB-12 [' + label + '] detect stays allowed (no deny names detect)', !deny.some((d) => /penpot-setup\.js detect/.test(d)));
  const should = ['~/Desktop/Projects/penpot/.env', '~/Desktop/Projects/penpot/docker-compose.export.yaml', '~/.local/share/penpot/2.17.2/.env', '/opt/x/penpot/sub/docker-compose.yaml', '~/.config/penpot/demo.token'];
  const abs = (p) => (p.startsWith('~/') ? home + '/' + p.slice(2) : p);
  for (const tool of TOOLS) {
    const pats = deny.map(innerOf).filter((x) => x && x.tool === tool).map((x) => x.pat);
    for (const p of should) check('CB-12 [' + label + '] ' + tool + ' ' + p + ' matches a deny entry', pats.some((x) => patMatches(x, abs(p), home)));
    check('CB-12 [' + label + '] ' + tool + ' control ~/Desktop/Projects/other/.env matches none', !pats.some((x) => patMatches(x, home + '/Desktop/Projects/other/.env', home)));
  }
  const bpats = deny.map(innerOf).filter((x) => x && x.tool === 'Bash').map((x) => x.pat);
  const bmatch = (pat, cmd) => globRe(pat.replace(/^\*/, '**').replace(/\*$/, '**')).test(cmd) || new RegExp('^' + pat.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$').test(cmd);
  for (const [pat, cmd] of [['*~/.local/share/penpot*', 'cat ~/.local/share/penpot/2.17.2/.env'], ['*Projects/penpot*', 'ls ~/Desktop/Projects/penpot'], ['*penpot/.env*', 'cat /x/penpot/.env']]) {
    check('CB-12 [' + label + '] Bash entry ' + pat + ' exists and matches "' + cmd + '"', bpats.includes(pat) && bmatch(pat, cmd));
  }
}

// ---- CB-17: no environment seams; pin version shape ----
parts.seams = async () => {
  // static: no PENPOT_ env read except PENPOT_HOME
  const files = ['harness/bin/penpot-setup.js', 'harness/bin/penpot/install.js', 'harness/bin/penpot/link.js', 'harness/bin/penpot/url.js', 'harness/bin/agency-config.js'];
  const src = files.map((f) => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n');
  const envReads = (src.match(/process\.env\.PENPOT_\w+/g) || []).filter((x) => x !== 'process.env.PENPOT_HOME');
  check('CB-17 static: no process.env.PENPOT_ read except PENPOT_HOME', envReads.length === 0, envReads.join(','));
  const noCom = src.replace(/\/\/[^\n]*/g, '');
  check('CB-17 static: no env read of the seam names', !/PENPOT_PIN_FILE|PENPOT_SETUP_|PENPOT_ADD_WAIT/.test(noCom));
  check('CB-17 static: env not indexed by name', !/process\.env\[/.test(noCom.replace(/process\.env\[(['"])(?!PENPOT_)/g, '')));

  // hostile env: behaves as without it
  const goodBody = COMPOSE_TEXT + '# official stand-in\n';
  const tagPath = '/penpot/penpot/' + PIN.version + '/docker/images/docker-compose.yaml';
  let hits = 0;
  const rec = await serve((q, r) => { hits++; r.writeHead(404); r.end(); });
  const base = await serve((q, r) => { r.writeHead(q.url === tagPath ? 200 : 404); r.end(q.url === tagPath ? goodBody : ''); });
  let s = scratch();
  const hostilePin = JSON.parse(JSON.stringify(PIN));
  hostilePin.compose.sha256 = crypto.createHash('sha256').update(goodBody).digest('hex');
  const hp = path.join(s.root, 'hostile-pin.json');
  fs.writeFileSync(hp, JSON.stringify(hostilePin));
  const hostile = { PENPOT_PIN_FILE: hp, PENPOT_SETUP_DEFAULT_URL: rec.url, PENPOT_SETUP_TIMEOUT_MS: '100', PENPOT_ADD_WAIT_MS: '1' };
  let r = await run(s, ['up', '--base-url', base.url], { mode: 'y', raw: true, env: Object.assign({ SHIM_CONFIG: writeConfig(s, 'c', goodConfig(null)) }, hostile) });
  check('CB-17 hostile pin file ignored: up -> ERR hash_mismatch, nothing written, no docker', /ERR hash_mismatch\n$/.test(r.out) && r.code === 1 && !fs.existsSync(path.join(s.home, '.local')) && logLines(s).length === 0, r.out);
  s = scratch();
  r = await run(s, ['detect'], { raw: true, env: hostile });
  const r0 = await run(scratch(), ['detect'], { raw: true });
  check('CB-17 hostile default URL ignored: detect makes zero requests to the recording server and answers as without the variables', hits === 0 && r.out === r0.out && r.code === r0.code, r.out + ' vs ' + r0.out + ' hits=' + hits);
  rec.close(); base.close();

  // pin version shape
  for (const [label, ver] of [['../x', '../x'], ['2.17', '2.17'], ['2.17.2/..', '2.17.2/..'], ['2.17.2 newline', '2.17.2\n']]) {
    const srv = await serve((q, rs) => { hits++; rs.writeHead(404); rs.end(); });
    const before = hits;
    s = scratch();
    const p = JSON.parse(JSON.stringify(PIN));
    p.version = ver;
    p.compose.sha256 = crypto.createHash('sha256').update(goodBody).digest('hex');
    const f = path.join(s.root, 'pin.json');
    fs.writeFileSync(f, JSON.stringify(p));
    r = await run(s, ['up', '--base-url', srv.url], { mode: 'y', env: { PENPOT_PIN_FILE: f, SHIM_CONFIG: writeConfig(s, 'c', goodConfig(null)) } });
    check('CB-17 pin version ' + JSON.stringify(ver) + ' -> ERR pin_violation, no file, no network, no docker', /ERR pin_violation\n$/.test(r.out) && r.code === 1 && !fs.existsSync(path.join(s.home, '.local')) && hits === before && logLines(s).length === 0, r.out);
    srv.close();
  }
};

const name = process.argv[2];
if (!parts[name]) { console.log('FAIL unknown part ' + name); process.exit(2); }
parts[name]().then(() => {
  for (const r of scratchRoots) { try { fs.rmSync(r, { recursive: true, force: true }); } catch (e) { /* best effort */ } }
  process.exit(failed ? 1 : 0);
}, (e) => { console.log('FAIL crash ' + (e && e.stack)); process.exit(1); });
