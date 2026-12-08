#!/usr/bin/env node
// harness/test/fixtures/desk/tt-read.test.js: spec 0017 P-0, adapter vs a strict stub shaped like live TabTab
// (docs/kanit/0025-live-shape.md; live probe 2026-12-08): the endpoint refuses a request whose Accept does not name both
// application/json and text/event-stream (HTTP 406), and answers list_projects with a summary in content[0].text and the
// records in structuredContent. Tokens are made up and live only in a throwaway HOME. Not yet wired into desk.sh.
// ADAPTER=<path> runs the same cases against another copy of tabtab.js (used to prove the test fails on the old one).
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const crypto = require('crypto');
const cp = require('child_process');

const REPO = path.resolve(__dirname, '..', '..', '..', '..');
const ADAPTER = process.env.ADAPTER || path.join(REPO, 'harness/bin/desk/tabtab.js');
const T = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'desk-ttread-')));
process.on('exit', () => { try { fs.rmSync(T, { recursive: true, force: true }); } catch (e) { /* ignore */ } });
let pass = 0; let fail = 0;
function t(name, cond, extra) {
  if (cond) { pass++; console.log('ok    ' + name); } else { fail++; console.log('FAIL  ' + name + (extra !== undefined ? ' :: ' + String(extra).slice(0, 300) : '')); }
}

const TOKEN = 'P0tok' + crypto.randomBytes(12).toString('hex');
const seen = [];
const server = http.createServer((req, res) => {
  let body = '';
  req.on('data', (d) => { body += d; });
  req.on('end', () => {
    const a = String(req.headers.accept || '');
    const send = (s, o) => { res.writeHead(s, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); };
    seen.push({ accept: a });
    if (!/application\/json/.test(a) || !/text\/event-stream/.test(a)) return send(406, { jsonrpc: '2.0', error: { code: -32000, message: 'Not Acceptable: Client must accept both application/json and text/event-stream' }, id: null });
    if (req.headers.authorization !== 'Bearer ' + TOKEN) return send(401, { error: 'unauthorized' });
    const rpc = JSON.parse(body);
    const items = [{ id: 'p-1', code: 'DEM', status: 'active', untrusted: { title: 'Demo' } }];
    send(200, { result: { content: [{ type: 'text', text: '1 project(s)' }], structuredContent: { items } }, jsonrpc: '2.0', id: rpc.id });
  });
});

server.listen(0, '127.0.0.1', () => {
  const home = path.join(T, 'home');
  const cfg = path.join(home, '.config', 'tabtab');
  fs.mkdirSync(cfg, { recursive: true, mode: 0o700 });
  for (const r of ['claude-code', 'agency-gate']) {
    fs.writeFileSync(path.join(cfg, r + '.token'), TOKEN + '\n', { mode: 0o600 });
    fs.writeFileSync(path.join(cfg, r + '.url'), 'http://127.0.0.1:' + server.address().port + '\n', { mode: 0o600 });
  }
  const code = 'ZZP0';
  const js = 'const T=require(' + JSON.stringify(ADAPTER) + ');' +
    'try{T.init({cache:' + JSON.stringify(path.join(T, 'cache')) + ',code:' + JSON.stringify(code) + ",repoId:'r1',root:'x',opts:{}});console.log('INIT-OK')}" +
    "catch(e){console.log('ERR',e.kind||'',e.key||'',e.message)}";
  const env = Object.assign({}, process.env, { HOME: home });
  cp.execFile(process.execPath, ['-e', js], { env, encoding: 'utf8' }, (err, out) => {
    t('P-0 init against a strict stub lists projects (no ERR validation_failed -)', /INIT-OK/.test(out), out);
    t('P-0 request names application/json and text/event-stream in Accept', seen.length > 0 && seen.every((s) => /application\/json/.test(s.accept) && /text\/event-stream/.test(s.accept)), JSON.stringify(seen));
    let bound = false;
    try { bound = fs.readdirSync(path.join(home, '.config', 'agency')).some((f) => fs.readFileSync(path.join(home, '.config', 'agency', f), 'utf8').indexOf(code) !== -1); } catch (e) { /* below */ }
    t('P-0 unlisted code is bound after the list was read from structuredContent', bound);
    server.close();
    console.log('\ntt-read: ' + pass + ' passed, ' + fail + ' failed');
    process.exit(fail ? 1 : 0);
  });
});
