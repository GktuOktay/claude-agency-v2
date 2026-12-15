#!/usr/bin/env node
// harness/test/fixtures/desk/tt-read.test.js: spec 0017 P-0 (AC-16; Folds D7-4, S-01..S-07, SC-F1..F4, SC-N2..N4, S-N01),
// the adapter vs a strict stub shaped like live TabTab (docs/kanit/0025-live-shape.md; live probe 2026-12-08):
//  - the endpoint refuses a request whose Accept does not name application/json and text/event-stream (HTTP 406);
//  - answers carry a summary in content[0].text and the records in structuredContent;
//  - tools refuse unknown input keys (isError validation_failed); create_issue wants {projectId (ULID), title, body?, idempotencyKey};
//  - an idempotencyKey is recorded only after the input parsed (apps/server/src/mcp/registry.ts:104-121).
// Tokens are made up and live only in a throwaway HOME. tt runs as a child, so the stub in this process keeps answering.
// ADAPTER=<path> runs the first three cases against another copy of tabtab.js (used to prove the test fails on the old one).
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
  if (cond) { pass++; console.log('ok    ' + name); } else { fail++; console.log('FAIL  ' + name + (extra !== undefined ? ' :: ' + String(extra).slice(0, 400) : '')); }
}
const sh = (cmd, args, o) => cp.spawnSync(cmd, args, Object.assign({ encoding: 'utf8' }, o || {}));
const sha12 = (s) => crypto.createHash('sha256').update(s).digest('hex').slice(0, 12);
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const TOKEN = 'P0tok' + crypto.randomBytes(12).toString('hex');
const PID = '01ARZ3NDEKTSV4RRFFQ69G5FAV';
const seen = [];
const script = {}; // tool -> queue of {status?, rpc?} answers used once, before the default
const idemSeen = new Map();
const rpcOk = (id, sc, text) => ({ result: Object.assign({ content: [{ type: 'text', text: text === undefined ? 'ok' : text }] }, sc === undefined ? {} : { structuredContent: sc }), jsonrpc: '2.0', id });
const rpcErr = (id, text) => ({ result: { content: [{ type: 'text', text }], isError: true }, jsonrpc: '2.0', id });
const ALLOWED = { get_issue: ['idOrKey'], list_issues: ['project', 'cursor', 'limit'], get_project: ['idOrCode'], create_issue: ['projectId', 'title', 'body', 'idempotencyKey'], list_projects: [] };
let issueN = 0;
function dflt(tool, a, id) {
  if (ALLOWED[tool]) { const bad = Object.keys(a).filter((k) => !ALLOWED[tool].includes(k)); if (bad.length) return rpcErr(id, 'validation_failed: unrecognized key ' + bad[0]); }
  if (tool === 'list_projects') return rpcOk(id, { items: [{ id: 'p-1', code: 'DEM', status: 'active', untrusted: { title: 'Demo' } }] }, '1 project(s)');
  if (tool === 'get_project') return rpcOk(id, { project: { id: PID, code: 'DEM', status: 'active' } }, 'project DEM');
  if (tool === 'get_issue') return rpcOk(id, { issue: { key: a.idOrKey, projectId: PID, status: 'todo' }, untrusted: { title: 'T', description: 'D' } }, 'issue ' + a.idOrKey);
  if (tool === 'list_issues') return rpcOk(id, { items: [{ key: 'DEM-1', status: 'todo' }], total: 1, nextCursor: null }, '1 issue(s)');
  if (tool === 'create_issue') {
    if (typeof a.projectId !== 'string' || !/^[0-9A-HJKMNP-TV-Z]{26}$/.test(a.projectId)) return rpcErr(id, 'validation_failed: projectId required');
    if (typeof a.title !== 'string' || !a.title) return rpcErr(id, 'validation_failed: title');
    if (idemSeen.has(a.idempotencyKey)) return idemSeen.get(a.idempotencyKey);
    const r = rpcOk(id, { key: 'DEM-' + (++issueN + 4), status: 'todo' }, 'created');
    idemSeen.set(a.idempotencyKey, r);
    return r;
  }
  return rpcOk(id, { ok: true }, 'done ' + tool);
}
const server = http.createServer((req, res) => {
  let body = '';
  req.on('data', (d) => { body += d; });
  req.on('end', () => {
    const acc = String(req.headers.accept || '');
    const send = (s, o, h) => { res.writeHead(s, Object.assign({ 'content-type': 'application/json' }, h || {})); res.end(JSON.stringify(o)); };
    if (!/application\/json/.test(acc) || !/text\/event-stream/.test(acc)) { seen.push({ accept: acc, tool: null }); return send(406, { jsonrpc: '2.0', error: { code: -32000, message: 'Not Acceptable' }, id: null }); }
    if (req.headers.authorization !== 'Bearer ' + TOKEN) return send(401, { error: 'unauthorized' });
    const rpc = JSON.parse(body);
    const tool = rpc.params.name; const a = rpc.params.arguments || {};
    seen.push({ accept: acc, tool, args: a });
    const q = script[tool];
    if (q && q.length) {
      const s = q.shift();
      if (s.status) return send(s.status, s.body || { error: 'x' });
      if (s.rpc) return send(200, typeof s.rpc === 'function' ? s.rpc(rpc.id, a) : Object.assign({ jsonrpc: '2.0', id: rpc.id }, s.rpc));
    }
    send(200, dflt(tool, a, rpc.id));
  });
});

const HOME = path.join(T, 'home');
const PROJ = path.join(T, 'proj');
const CACHE = () => path.join(HOME, '.cache/agency', sha12(PROJ));
const queueFiles = () => { try { return fs.readdirSync(path.join(CACHE(), 'queue')).filter((f) => f.endsWith('.json')); } catch (e) { return []; } };
const ttA = (args) => new Promise((res) => {
  const c = cp.spawn('node', [path.join(REPO, 'harness/bin/tt.js')].concat(args), { cwd: PROJ, env: { PATH: process.env.PATH, HOME, COMPANY_TEST_MODE: '1', COMPANY_NOTIFY: 'off' } });
  let out = ''; let err = '';
  c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { err += d; });
  c.on('close', (code) => res({ code, out: out.replace(/\n$/, ''), err }));
});
const mark = () => seen.length;
const since = (n, tool) => seen.slice(n).filter((s) => !tool || s.tool === tool);

server.listen(0, '127.0.0.1', async () => {
  const cfg = path.join(HOME, '.config', 'tabtab');
  fs.mkdirSync(cfg, { recursive: true, mode: 0o700 });
  for (const r of ['claude-code', 'agency-gate']) {
    fs.writeFileSync(path.join(cfg, r + '.token'), TOKEN + '\n', { mode: 0o600 });
    fs.writeFileSync(path.join(cfg, r + '.url'), 'http://127.0.0.1:' + server.address().port + '\n', { mode: 0o600 });
  }
  // ---- init through the adapter (Accept header, structuredContent project list) ---------------------------------------
  const code = 'ZZP0';
  const js = 'const T=require(' + JSON.stringify(ADAPTER) + ');' +
    'try{T.init({cache:' + JSON.stringify(path.join(T, 'cache')) + ',code:' + JSON.stringify(code) + ",repoId:'r1',root:'x',opts:{}});console.log('INIT-OK')}" +
    "catch(e){console.log('ERR',e.kind||'',e.key||'',e.message)}";
  const out = await new Promise((res) => cp.execFile(process.execPath, ['-e', js], { env: Object.assign({}, process.env, { HOME }), encoding: 'utf8' }, (e, o) => res(o)));
  t('P-0 init against a strict stub lists projects (no ERR validation_failed -)', /INIT-OK/.test(out), out);
  t('P-0 request names application/json and text/event-stream in Accept', seen.length > 0 && seen.every((s) => /application\/json/.test(s.accept) && /text\/event-stream/.test(s.accept)), JSON.stringify(seen));
  let bound = false;
  try { bound = fs.readdirSync(path.join(HOME, '.config', 'agency')).some((f) => fs.readFileSync(path.join(HOME, '.config', 'agency', f), 'utf8').indexOf(code) !== -1); } catch (e) { /* below */ }
  t('P-0 unlisted code is bound after the list was read from structuredContent', bound);
  if (process.env.ADAPTER) { server.close(); console.log('\ntt-read: ' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0); }

  // ---- project fixture for tt.js -----------------------------------------------------------------------------------
  fs.mkdirSync(PROJ, { recursive: true });
  sh('git', ['-C', PROJ, 'init', '-q', '-b', 'main']);
  sh('node', [path.join(REPO, 'harness/bin/agency-config.js'), 'init', '--accept-all', '--repo-name', 'demo', '--out', path.join(PROJ, '.agency/project.yml')], { cwd: PROJ });
  const YML = path.join(PROJ, '.agency/project.yml');
  fs.writeFileSync(YML, fs.readFileSync(YML, 'utf8').replace('backend: local', 'backend: tabtab'));
  fs.mkdirSync(path.join(HOME, '.config/agency'), { recursive: true });
  fs.writeFileSync(path.join(HOME, '.config/agency/projects.json'), JSON.stringify({ DEM: { repoId: sha12(PROJ) } }));
  const ESC = '\u001b';

  // ---- AC-16 reads (Folds S-01, S-03..S-07, SC-F4) -----------------------------------------------------------------
  {
    const n = mark();
    const r = await ttA(['get_issue', 'DEM-1']);
    const lines = r.out.split('\n');
    t('AC-16 get_issue: line 1 is untrusted:summary=, then one untrusted:<path>=<value> line per leaf', r.code === 0 && lines[0] === 'untrusted:summary=issue DEM-1' && lines.includes('untrusted:issue.key=DEM-1') && lines.includes('untrusted:untrusted.description=D'), r.out);
    t('AC-16 get_issue: untrusted subtree is printed first', String(lines[1]).startsWith('untrusted:untrusted.'), lines[1]);
    const g = since(n, 'get_issue');
    t('AC-16 get_issue sends only {idOrKey}', g.length === 1 && eq(g[0].args, { idOrKey: 'DEM-1' }), JSON.stringify(g));
    t('AC-16 get_issue then checks the project once (get_project {idOrCode})', since(n, 'get_project').length === 1 && eq(since(n, 'get_project')[0].args, { idOrCode: 'DEM' }));
    t('AC-16 no token printed', r.out.indexOf(TOKEN) < 0 && r.err.indexOf(TOKEN) < 0);
  }
  {
    const n = mark();
    const r = await ttA(['list_issues']);
    const q = since(n, 'list_issues');
    t('AC-16 list_issues sends only project, limit (no cursor key)', q.length === 1 && eq(q[0].args, { project: 'DEM', limit: 20 }) && r.code === 0, JSON.stringify(q) + r.out);
    t('AC-16 list_issues null nextCursor: no next: line', !/^next: /m.test(r.out), r.out);
    script.list_issues = [{ rpc: (id) => rpcOk(id, { items: [], total: 0, nextCursor: 'abc_DEF-1' }, 's') }];
    const r2 = await ttA(['list_issues', '--limit', '15']);
    t('AC-16 nextCursor string: last line is "next: <cursor>"', r2.out.split('\n').pop() === 'next: abc_DEF-1', r2.out);
    const n2 = mark();
    const r3 = await ttA(['list_issues', '--limit', '15', '--cursor', 'abc_DEF-1']);
    t('AC-16 --cursor is sent as cursor', eq(since(n2, 'list_issues')[0].args, { project: 'DEM', cursor: 'abc_DEF-1', limit: 15 }) && r3.code === 0, JSON.stringify(since(n2, 'list_issues')));
    const n3 = mark();
    const r4 = await ttA(['list_issues', '--cursor', 'a b;c']);
    t('AC-16 bad --cursor: ERR maintenance bad-cursor, exit 1, nothing sent', r4.code === 1 && r4.out === 'ERR maintenance bad-cursor' && mark() === n3, r4.out);
    script.list_issues = [{ rpc: (id) => rpcOk(id, { items: [], nextCursor: { x: 1 } }, 's') }];
    const r5 = await ttA(['list_issues']);
    t('AC-16 odd nextCursor value: single line ERR maintenance bad-cursor, exit 1', r5.code === 1 && r5.out === 'ERR maintenance bad-cursor', r5.out);
    const r6 = await ttA(['list_issues', 'extra']);
    const r7 = await ttA(['list_issues', '--project', 'OTH']);
    t('AC-16 list_issues positional or other named key: ERR usage list_issues, exit 2', r6.code === 2 && r6.out === 'ERR usage list_issues' && r7.code === 2 && r7.out === 'ERR usage list_issues', r6.out + '|' + r7.out);
  }
  {
    const n = mark();
    const r = await ttA(['get_issue', 'OTH-1']);
    const r2 = await ttA(['get_issue', 'DEM-1', 'DEM-2']);
    const r3 = await ttA(['get_issue', 'DEM-1', '--x', 'y']);
    t('AC-16 get_issue other project key: ERR not_found OTH-1, zero requests', r.code === 1 && r.out === 'ERR not_found OTH-1' && mark() === n, r.out);
    t('AC-16 get_issue 2 positionals or a named key: ERR usage get_issue, exit 2', r2.code === 2 && r2.out === 'ERR usage get_issue' && r3.code === 2 && r3.out === 'ERR usage get_issue', r2.out + '|' + r3.out);
    script.get_issue = [{ rpc: (id) => rpcOk(id, { issue: { key: 'DEM-2', projectId: 'OTHERPROJECT0000000000000X' } }, 'leak') }];
    const r4 = await ttA(['get_issue', 'DEM-2']);
    t('AC-16 get_issue answer of another projectId: ERR not_found DEM-2, none printed', r4.out === 'ERR not_found DEM-2' && r4.code === 1, r4.out);
  }
  {
    // get_project answering another code, in a fresh process (the run keeps its result)
    script.get_project = [{ rpc: (id) => rpcOk(id, { project: { id: 'p-1', code: 'OTH' } }, 'x') }];
    const r = await ttA(['get_issue', 'DEM-3']);
    t('AC-16 get_project answering code OTH / id p-1: ERR maintenance project-id', r.code === 1 && r.out === 'ERR maintenance project-id', r.out);
  }
  {
    const n = mark();
    const r = await ttA(['ack_answers', '--upTo', '5']);
    const a = since(n, 'ack_answers');
    t('AC-16 other read op sends main\'s object {upTo, project, limit} (S-07)', a.length === 1 && eq(a[0].args, { upTo: '5', project: 'DEM', limit: 20 }) && since(n, 'get_project').length === 0, JSON.stringify(a));
    script.get_context = [{ rpc: (id) => rpcOk(id, undefined, 'plain line one\nline two') }];
    const n2 = mark();
    const r2 = await ttA(['get_context']);
    t('AC-16 answer without structuredContent prints as on main (untrusted: lines), no get_project', r2.out === 'untrusted:plain line one\nuntrusted:line two' && since(n2, 'get_project').length === 0, r2.out);
  }
  {
    const hit = 'ghp_' + 'a1B2c3D4e5F6g7H8i9J0k1L2m3N4o5P6q7R8';
    const big = 'x'.repeat(130);
    script.get_context = [{ rpc: (id) => rpcOk(id, { untrusted: { s: 'a' + ESC + ']52;c;ZXZpbA==\u0007' + ESC + '[2K\rb\u2028c\nnext: A', 'k\n"y': 'v', 'a.b=c': 'dot', n: 5, b: true, z: null, e: [], o: {}, hit, long: big, arr: ['p', 'q'] }, [hit]: 'pathhit' }, 'sum' + ESC + '[2K\nnext: A') }];
    const r = await ttA(['get_context']);
    const L = r.out.split('\n');
    t('AC-16 S-01: no raw control or bidi character in stdout, one line per leaf, no forged next: line', !/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u2028\u2029\u202a-\u202e\u2066-\u2069\u061c\u200e\u200f\ufeff]/.test(r.out) && L.every((l) => l.startsWith('untrusted:')) && !L.some((l) => l.startsWith('next: A')), r.out.slice(0, 600));
    t('AC-16 S-01: summary escaped (\\u{001B}, \\u{000A})', L[0].startsWith('untrusted:summary=sum\\u{001B}[2K\\u{000A}next: A'), L[0]);
    t('AC-16 SC-F4: each leaf type printed (string, number, boolean, null, [], {})', ['untrusted:untrusted.n=5', 'untrusted:untrusted.b=true', 'untrusted:untrusted.z=null', 'untrusted:untrusted.e=[]', 'untrusted:untrusted.o={}', 'untrusted:untrusted.arr.0=p', 'untrusted:untrusted.arr.1=q'].every((x) => L.includes(x)), r.out.slice(0, 900));
    t('AC-16 SC-F4: key "a.b=c" is escaped in the path', L.includes('untrusted:untrusted.a\\u{002E}b\\u{003D}c=dot') && L.some((l) => l.startsWith('untrusted:untrusted.k\\u{000A}\\u{0022}y=')), r.out.slice(0, 900));
    t('AC-16 S-06: a 130-character value is 119 characters + "…"', L.includes('untrusted:untrusted.long=' + 'x'.repeat(119) + '…'), r.out.slice(0, 900));
    t('AC-16 S-06: secret value -> <secret>; secret path -> <secret>', L.includes('untrusted:untrusted.hit=<secret>') && L.includes('untrusted:<secret>=pathhit') && r.out.indexOf(hit) < 0 && r.out.indexOf(hit.slice(0, 8)) < 0, r.out.slice(0, 900));
  }
  {
    const leaves = {}; for (let i = 0; i < 449; i++) leaves['k' + String(i).padStart(3, '0')] = 'v' + i;
    // 450 leaves; untrusted.description is last in document order but the untrusted subtree prints first
    script.get_context = [{ rpc: (id) => rpcOk(id, Object.assign({}, { other: leaves }, { untrusted: { description: 'LAST-IN-DOC' } }), 's') }];
    const r = await ttA(['get_context']);
    const L = r.out.split('\n');
    t('AC-16 SC-F4: 450 leaves: 400 printed, untrusted.description first, "warn: sc_truncated 50"', L.filter((l) => l.startsWith('untrusted:') && !l.startsWith('untrusted:summary=')).length === 400 && L[1] === 'untrusted:untrusted.description=LAST-IN-DOC' && L[L.length - 1] === 'warn: sc_truncated 50', L[1] + ' | ' + L[L.length - 1]);
    // depth 9, 300-character key, 400 leaves of 120 characters
    const deep = { a: { b: { c: { d: { e: { f: { h: 'at-8', i: { j: 'too deep' } } } } } } } };
    script.get_context = [{ rpc: (id) => rpcOk(id, { deep, ['K'.repeat(300)]: 'v' }, 's') }];
    const r2 = await ttA(['get_context']);
    const L2 = r2.out.split('\n');
    t('AC-16 S-06: depth 8 printed, deeper subtree cut and counted; path cut to 199 + "…"', L2.includes('untrusted:deep.a.b.c.d.e.f.h=at-8') && !/too deep/.test(r2.out) && L2.some((l) => l.startsWith('untrusted:' + 'K'.repeat(199) + '…=')) && L2[L2.length - 1] === 'warn: sc_truncated 1', r2.out.slice(0, 700));
    const wide = {}; for (let i = 0; i < 400; i++) wide['w' + String(i).padStart(3, '0') + 'k'.repeat(180)] = String(i).padStart(4, '0') + 'y'.repeat(150);
    script.get_context = [{ rpc: (id) => rpcOk(id, wide, 's') }];
    const r3 = await ttA(['get_context']);
    const m = r3.out.match(/warn: sc_truncated (\d+)/);
    t('AC-16 S-06: 400 leaves of 120 characters stay within 64 KB and the rest are counted', Buffer.byteLength(r3.out) <= 65536 && m && Number(m[1]) > 0 && L2.length > 0, Buffer.byteLength(r3.out) + ' ' + (m && m[0]));
  }

  // ---- AC-16 create_issue (Folds S-02, S-03, SC-F1, SC-F3, SC-N2..N4, S-N01) -----------------------------------------------
  {
    const n = mark();
    const r = await ttA(['create_issue', 'My title', 'My body']);
    const s = since(n);
    const first = s.filter((x) => x.tool === 'create_issue')[0]; const mapped = s.filter((x) => x.tool === 'create_issue')[1];
    t('AC-16 create_issue: main\'s request first, get_project once, then the mapped send; prints "<key> <status>"', r.code === 0 && /^DEM-\d+ todo$/.test(r.out) && eq(s.map((x) => x.tool), ['create_issue', 'get_project', 'create_issue']), r.out + ' ' + s.map((x) => x.tool));
    t('AC-16 first attempt is main\'s {positional, project, idempotencyKey}', first && eq(Object.keys(first.args).sort(), ['idempotencyKey', 'positional', 'project']), JSON.stringify(first && first.args));
    t('AC-16 mapped send is exactly {projectId, title, body, idempotencyKey}, same idempotencyKey', mapped && eq(Object.keys(mapped.args).sort(), ['body', 'idempotencyKey', 'projectId', 'title']) && mapped.args.projectId === PID && mapped.args.title === 'My title' && mapped.args.body === 'My body' && mapped.args.idempotencyKey === first.args.idempotencyKey, JSON.stringify(mapped && mapped.args));
    const n2 = mark();
    await ttA(['create_issue', 'No body']);
    const m2 = since(n2, 'create_issue')[1];
    t('AC-16 body omitted -> no body key', m2 && !('body' in m2.args) && eq(Object.keys(m2.args).sort(), ['idempotencyKey', 'projectId', 'title']), JSON.stringify(m2 && m2.args));
  }
  {
    const n = mark();
    const rs = [await ttA(['create_issue']), await ttA(['create_issue', 'x'.repeat(201)]), await ttA(['create_issue', 'a', 'b', 'c']), await ttA(['create_issue', 'a', '--projectId', 'X'])];
    t('AC-16 SC-F3: no title / title over 200: ERR validation_failed title, exit 1', rs[0].code === 1 && rs[0].out === 'ERR validation_failed title' && rs[1].code === 1 && rs[1].out === 'ERR validation_failed title', rs[0].out + '|' + rs[1].out);
    t('AC-16 SC-F3/S-03: 3 positionals or a named key: ERR usage create_issue, exit 2', rs[2].code === 2 && rs[2].out === 'ERR usage create_issue' && rs[3].code === 2 && rs[3].out === 'ERR usage create_issue', rs[2].out + '|' + rs[3].out);
    t('AC-16 SC-F3: all of those sent zero requests and queued nothing', mark() === n && queueFiles().length === 0);
  }
  {
    const n = mark(); const q0 = queueFiles().length;
    script.create_issue = [{ status: 409, body: { error: 'conflict' } }];
    const r = await ttA(['create_issue', 'conflict me']);
    t('AC-16 SC-N3: 409 on the first attempt: ERR version_conflict -, exit 1, 1 request, nothing queued', r.code === 1 && r.out === 'ERR version_conflict -' && mark() === n + 1 && queueFiles().length === q0, r.out + ' ' + (mark() - n));
  }
  for (const [name, ans] of [['404', { status: 404 }], ['400', { status: 400 }], ['422', { status: 422 }], ['JSON-RPC error', { rpc: { error: { code: -32602, message: 'bad' } } }], ['isError', { rpc: (id) => rpcErr(id, 'boom') }], ['isError not found', { rpc: (id) => rpcErr(id, 'project not found') }]]) {
    const n = mark(); const q0 = queueFiles().length;
    script.get_project = [ans];
    const r = await ttA(['create_issue', 'pid fail ' + name]);
    t('AC-16 SC-F3/N4: get_project ' + name + ': ERR maintenance project-id, exit 1, 2 requests, nothing queued', r.code === 1 && r.out === 'ERR maintenance project-id' && mark() === n + 2 && queueFiles().length === q0, r.out + ' ' + (mark() - n));
  }
  {
    script.get_project = [{ status: 401 }];
    const r = await ttA(['create_issue', 'pid 401']);
    t('AC-16 SC-F3: get_project 401: ERR config_invalid token-rejected', r.code === 1 && r.out === 'ERR config_invalid token-rejected', r.out);
  }
  {
    script.create_issue = [{ status: 400 }, { rpc: (id) => rpcOk(id, { status: 'todo' }, 'created') }];
    const r = await ttA(['create_issue', 'no key in answer']);
    t('AC-16 SC-F3: 200 without a matching key: ERR maintenance create-answer, exit 1', r.code === 1 && r.out === 'ERR maintenance create-answer', r.out);
    script.create_issue = [{ status: 400 }, { rpc: (id) => rpcOk(id, { key: 'OTH-5', status: 'todo' }, 'created') }];
    const r2 = await ttA(['create_issue', 'other key']);
    t('AC-16 SC-F3: key of another project: ERR maintenance create-answer', r2.out === 'ERR maintenance create-answer', r2.out);
    const n = mark();
    script.create_issue = [{ status: 400 }, { rpc: (id) => rpcErr(id, 'validation_failed: nope') }];
    const r3 = await ttA(['create_issue', 'refused twice']);
    t('AC-16 SC-F3: validation_failed on the mapped send: ERR validation_failed -, no further attempt', r3.code === 1 && r3.out === 'ERR validation_failed -' && since(n, 'create_issue').length === 2, r3.out);
    script.create_issue = [{ status: 400 }, { rpc: (id) => rpcOk(id, { key: 'dem-77', status: 'weird status!' }, 'created') }];
    const r4 = await ttA(['create_issue', 'case fold key']);
    t('AC-16 SC-F3: key matches case-folded; status not matching the token rule prints "ok"', r4.out === 'dem-77 ok', r4.out);
  }
  {
    // get_project Unreachable: queued with title and body only; flush of 3 = 1 get_project, 3 mapped sends, idem = queue entry's
    const q0 = queueFiles().length; const firsts = [];
    for (const nm of ['q one', 'q two', 'q three']) {
      script.get_project = [{ status: 503 }];
      const n = mark();
      const r = await ttA(['create_issue', nm, 'body ' + nm]);
      firsts.push(since(n, 'create_issue')[0].args.idempotencyKey);
      t('AC-16 SC-F3: get_project 5xx: create queued, exit 3 ("' + nm + '")', r.code === 3 && /^create_issue queued q=\d+$/.test(r.out), r.out);
    }
    const qs = queueFiles();
    const body = qs.map((f) => fs.readFileSync(path.join(CACHE(), 'queue', f), 'utf8')).join('');
    t('AC-16 SC-F3: queue entries hold no projectId', qs.length === q0 + 3 && body.indexOf('projectId') < 0 && body.indexOf(PID) < 0);
    const n = mark();
    const f = await ttA(['flush']);
    const s = since(n);
    const maps = s.filter((x) => x.tool === 'create_issue' && x.args.projectId);
    t('AC-16 SC-F3: flush of 3 queued creates = 1 get_project and 3 mapped sends', f.out.startsWith('flush sent=3') && s.filter((x) => x.tool === 'get_project').length === 1 && maps.length === 3, f.out + ' ' + s.map((x) => x.tool).join());
    t('AC-16 S-N01: every request of an entry carries the queue entry\'s idem (first attempt and mapped send)', eq(maps.map((x) => x.args.idempotencyKey), firsts) && s.filter((x) => x.tool === 'create_issue' && !x.args.projectId).every((x) => firsts.includes(x.args.idempotencyKey)), JSON.stringify(maps.map((x) => x.args.idempotencyKey)) + JSON.stringify(firsts));
  }
  {
    // a refused first attempt records no idempotencyKey: the mapped send with the same key is not a replay (stub is strict like TabTab)
    const n = mark();
    const r = await ttA(['create_issue', 'replay check']);
    const k = since(n, 'create_issue').map((x) => x.args.idempotencyKey);
    t('AC-16 S-N01: refused first attempt, then the mapped send with the same key is created, not replayed', /^DEM-\d+ todo$/.test(r.out) && k.length === 2 && k[0] === k[1], r.out + ' ' + k);
    // old shape: a first attempt that is not refused is handled as on main
    const n2 = mark();
    script.create_issue = [{ rpc: (id) => rpcOk(id, { }, JSON.stringify({ key: 'DEM-90', state: 'open' })) }];
    const r2 = await ttA(['create_issue', 'accepted at once']);
    t('AC-16 SC-F1(a): first attempt not refused: "<key> <state>" as on main, one request, no get_project', r2.out === 'DEM-90 open' && mark() === n2 + 1, r2.out);
  }
  {
    const n = mark();
    const r1 = await ttA(['update_issue', 'DEM-7', '--title', 'X']);
    const r2 = await ttA(['move_issue', 'DEM-7', 'done']);
    const s = since(n);
    const k1 = s[0] && s[0].args; const k2 = s[1] && s[1].args;
    t('AC-16 S-02: update_issue / move_issue requests deep-equal main\'s toArguments + idempotencyKey; no get_project', s.length === 2 && eq(Object.keys(k1).sort(), ['idempotencyKey', 'positional', 'project', 'title']) && eq(k1.positional, ['DEM-7']) && k1.title === 'X' && k1.project === 'DEM' && eq(k2.positional, ['DEM-7', 'done']) && k2.project === 'DEM' && eq(Object.keys(k2).sort(), ['idempotencyKey', 'positional', 'project']), JSON.stringify(s) + r1.out + r2.out);
  }
  {
    // FP-1: S-R5-01 escape ranges (tags, zero-width, word joiner range)
    const Z = '\u{E0041}​‍⁠⁤';
    script.get_context = [{ rpc: (id) => rpcOk(id, { untrusted: { ['k' + Z]: 'v' + Z } }, 'sum' + Z) }];
    const r = await ttA(['get_context']);
    const want = '\\u{E0041}\\u{200B}\\u{200D}\\u{2060}\\u{2064}';
    t('AC-16 S-R5-01: no raw tag / zero-width / joiner character in stdout', !/[\u{E0000}-\u{E007F}​-‍⁠-⁤]/u.test(r.out), JSON.stringify(r.out));
    t('AC-16 S-R5-01: summary, key and value each print the escapes', r.out.includes('untrusted:summary=sum' + want) && r.out.includes('untrusted:untrusted.k' + want + '=v' + want), r.out);
  }
  {
    // 0032 AC-4, AC-5, AC-6: ESC_RE covers \p{Cc}\p{Cf}\p{Zl}\p{Zp} and the tag range
    const Z = String.fromCodePoint(0xAD, 0x180E, 0xFFF9, 0xFFFA, 0xFFFB, 0x1D173, 0x1D17A);
    const wantZ = '\\u{00AD}\\u{180E}\\u{FFF9}\\u{FFFA}\\u{FFFB}\\u{1D173}\\u{1D17A}';
    script.get_context = [{ rpc: (id) => rpcOk(id, { untrusted: { ['k' + Z]: 'v' + Z } }, 'sum' + Z) }];
    const r = await ttA(['get_context']);
    t('AC-4 0032: format characters print as escapes in summary, key and value; none raw', r.out.includes('untrusted:summary=sum' + wantZ) && r.out.includes('untrusted:untrusted.k' + wantZ + '=v' + wantZ) && !/[\u00AD\u180E\u{FFF9}-\u{FFFB}\u{1D173}\u{1D17A}]/u.test(r.out), JSON.stringify(r.out));
    // AC-5: the literal in the source file vs the old class, all code points except surrogates
    const srcText = fs.readFileSync(ADAPTER, 'utf8');
    const m = /^const ESC_RE = \/(.*)\/u;$/m.exec(srcText);
    const NEW = m && new RegExp(m[1], 'u');
    const OLD = /[\u0000-\u001f\u007f-\u009f\u2028\u2029\u202a-\u202e\u2066-\u2069\u061c\u200e\u200f\ufeff\u200b-\u200d\u2060-\u2064\u{E0000}-\u{E007F}]/u;
    const CLS = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u;
    let bad = 0; let first = ''; let n = 0;
    if (NEW) {
      for (let cp0 = 0; cp0 <= 0x10FFFF; cp0++) {
        if (cp0 >= 0xD800 && cp0 <= 0xDFFF) continue;
        const ch = String.fromCodePoint(cp0); n++;
        if (NEW.test(ch) !== (OLD.test(ch) || CLS.test(ch))) { bad++; if (!first) first = cp0.toString(16); }
      }
    }
    t('AC-5 0032: ESC_RE literal in source matches exactly old class union \\p{Cc}\\p{Cf}\\p{Zl}\\p{Zp}, whole code space', !!NEW && bad === 0 && n === 0x110000 - 0x800, 'literal ' + (m ? m[1] : 'not found') + ' mismatches ' + bad + ' first U+' + first);
    // AC-6: control characters escape on one line; other text unchanged
    script.get_context = [{ rpc: (id) => rpcOk(id, { untrusted: { k: 'a\nb\tc\rd', t: '\u011F\u00FC\u015F\u0130\u0131\u00E7\u00F6', c: 'e\u0301', j: '\u65E5\u672C\u8A9E', a: '\u0645\u0631\u062D\u0628\u0627', n: 'x\u00A0y', e: '\u{1F600}\uFE0F' } }, 'sum') }];
    const r6 = await ttA(['get_context']);
    t('AC-6 0032: a\\nb\\tc\\rd prints escaped on one line', r6.out.split('\n').some((l) => l === 'untrusted:untrusted.k=a\\u{000A}b\\u{0009}c\\u{000D}d'), JSON.stringify(r6.out));
    t('AC-6 0032: Turkish, combining accent, CJK, Arabic, U+00A0 and emoji with U+FE0F print unchanged', ['t=\u011F\u00FC\u015F\u0130\u0131\u00E7\u00F6', 'c=e\u0301', 'j=\u65E5\u672C\u8A9E', 'a=\u0645\u0631\u062D\u0628\u0627', 'n=x\u00A0y', 'e=\u{1F600}\uFE0F'].every((s) => r6.out.includes('untrusted:untrusted.' + s)), JSON.stringify(r6.out));
  }
  {
    // FP-1: S-R5-03 ASCII-only fold, in a second project whose code holds S and I
    const PROJ2 = path.join(T, 'proj2');
    fs.mkdirSync(path.join(PROJ2, '.agency'), { recursive: true });
    sh('git', ['-C', PROJ2, 'init', '-q', '-b', 'main']);
    fs.writeFileSync(path.join(PROJ2, '.agency/project.yml'), fs.readFileSync(YML, 'utf8').replace(/\bDEM\b/g, 'SIX'));
    const regF = path.join(HOME, '.config/agency/projects.json');
    const reg = JSON.parse(fs.readFileSync(regF, 'utf8')); reg.SIX = { repoId: sha12(PROJ2) };
    fs.writeFileSync(regF, JSON.stringify(reg));
    const ttB = (args) => new Promise((res) => {
      const c = cp.spawn('node', [path.join(REPO, 'harness/bin/tt.js')].concat(args), { cwd: PROJ2, env: { PATH: process.env.PATH, HOME, COMPANY_TEST_MODE: '1', COMPANY_NOTIFY: 'off' } });
      let out = ''; c.stdout.on('data', (d) => { out += d; });
      c.on('close', (code) => res({ code, out: out.replace(/\n$/, '') }));
    });
    for (const [name, code] of [['dotless i', 'sıx'], ['long s', 'ſix']]) {
      script.get_project = [{ rpc: (id) => rpcOk(id, { project: { id: PID, code, status: 'active' } }, 'x') }];
      const n = mark();
      const r = await ttB(['get_issue', 'SIX-1']);
      t('AC-16 S-R5-03: get_project code ' + name + ': ERR maintenance project-id, nothing else sent', r.code === 1 && r.out === 'ERR maintenance project-id' && eq(since(n).map((x) => x.tool), ['get_issue', 'get_project']), r.out + ' ' + since(n).map((x) => x.tool));
    }
  }
  {
    // FP-1: Q2-F5 init refuses a list_projects answer with hasMore true; hasMore false binds
    const initJs = (c) => 'const T=require(' + JSON.stringify(ADAPTER) + ');' +
      'try{T.init({cache:' + JSON.stringify(path.join(T, 'cache-' + c)) + ',code:' + JSON.stringify(c) + ",repoId:'r-" + c + "',root:'x',opts:{}});console.log('INIT-OK')}" +
      "catch(e){console.log('ERR',e.code||'',e.key||'')}";
    const runInit = (c) => new Promise((res) => cp.execFile(process.execPath, ['-e', initJs(c)], { env: Object.assign({}, process.env, { HOME }), encoding: 'utf8' }, (e, o) => res(String(o).trim())));
    const regF = path.join(HOME, '.config/agency/projects.json');
    const before = fs.readFileSync(regF, 'utf8');
    script.list_projects = [{ rpc: (id) => rpcOk(id, { items: [], hasMore: true }, '0 project(s)') }];
    const o1 = await runInit('ZZH1');
    t('AC-16 Q2-F5: list_projects hasMore true: ERR maintenance project-list, registry unchanged', o1 === 'ERR maintenance project-list' && fs.readFileSync(regF, 'utf8') === before, o1);
    script.list_projects = [{ rpc: (id) => rpcOk(id, { items: [], hasMore: false }, '0 project(s)') }];
    const o2 = await runInit('ZZH2');
    t('AC-16 Q2-F5: list_projects hasMore false binds', o2 === 'INIT-OK', o2);
  }

  server.close();
  console.log('\ntt-read: ' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
});
