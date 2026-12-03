#!/usr/bin/env node
// harness/test/fixtures/desk/core.test.js: desk port core tests (spec 0016 T-4: AC-1..6, 8..13, 19, PB-1).
// Throwaway CEO key, throwaway copy of the harness as "the harness", in-process fakes. No network, no Docker.
// Run by harness/test/desk.sh (wired from run.sh).
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');

const REPO = path.resolve(__dirname, '..', '..', '..', '..');
const T = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'desk-core-')));
process.on('exit', () => { try { fs.rmSync(T, { recursive: true, force: true }); } catch (e) { /* ignore */ } });
const HOME = path.join(T, 'home');
const CLONE = path.join(T, 'clone');
const PROJ = path.join(T, 'proj');
fs.mkdirSync(HOME, { recursive: true });
process.env.HOME = HOME; process.env.COMPANY_NOTIFY = 'off';

let pass = 0; let fail = 0;
function t(name, cond, extra) {
  if (cond) { pass++; console.log('ok    ' + name); } else { fail++; console.log('FAIL  ' + name + (extra !== undefined ? ' :: ' + String(extra).slice(0, 300) : '')); }
}
const sh = (cmd, args, o) => cp.spawnSync(cmd, args, Object.assign({ encoding: 'utf8' }, o || {}));
const git = (cwd, args) => sh('git', ['-C', cwd].concat(args), { env: Object.assign({}, process.env, { GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t' }) });
const sha12 = (s) => crypto.createHash('sha256').update(s).digest('hex').slice(0, 12);

// ---- fixtures: keys, a throwaway harness copy, a project repo ----------------------------------------
sh('node', [path.join(REPO, 'harness/approval.js'), 'keygen', path.join(T, 'k1'), '--no-passphrase']);
sh('node', [path.join(REPO, 'harness/approval.js'), 'keygen', path.join(T, 'k2'), '--no-passphrase']);
fs.mkdirSync(CLONE, { recursive: true });
sh('sh', ['-c', `tar -C "${REPO}" -cf - --exclude=harness/graphify-out --exclude=harness/test --exclude=harness/docker harness profiles | tar -C "${CLONE}" -xf -`]);
fs.copyFileSync(path.join(T, 'k1', 'ceo.pub.pem'), path.join(CLONE, 'harness/keys/ceo.pub.pem'));
git(CLONE, ['init', '-q']);
const NOTIFY_LOG = path.join(T, 'notify.log');
fs.writeFileSync(path.join(CLONE, 'harness/notify.js'), `require("fs").appendFileSync(${JSON.stringify(NOTIFY_LOG)}, JSON.stringify(process.argv.slice(2)) + "\\n");\n`);
fs.mkdirSync(path.join(HOME, '.company/keys'), { recursive: true });
fs.copyFileSync(path.join(T, 'k1', 'ceo.key.pem'), path.join(HOME, '.company/keys/ceo.key.pem'));
fs.mkdirSync(PROJ, { recursive: true });
git(PROJ, ['init', '-q', '-b', 'main']);
sh('node', [path.join(CLONE, 'harness/bin/agency-config.js'), 'init', '--accept-all', '--repo-name', 'demo', '--out', path.join(PROJ, '.agency/project.yml')], { cwd: PROJ });
const REPOID = sha12(PROJ);
const CACHE = path.join(HOME, '.cache/agency', REPOID);
const WT = path.join(CACHE, 'desk');
const TTYF = path.join(T, 'tty-yes'); fs.writeFileSync(TTYF, 'y\n');
const TTYN = path.join(T, 'tty-no'); fs.writeFileSync(TTYN, 'n\n');

function env(extra) { return Object.assign({ PATH: process.env.PATH, HOME, COMPANY_TEST_MODE: '1', COMPANY_NOTIFY: 'off' }, extra || {}); }
function tt(args, o) {
  o = o || {};
  const r = sh('node', [path.join(CLONE, 'harness/bin/tt.js')].concat(args), { cwd: o.cwd || PROJ, env: env(o.env), input: o.input });
  return { code: r.status, out: (r.stdout || '').replace(/\n$/, ''), err: r.stderr || '' };
}
// ceo-* runs in-process with the terminal reader injected as a module option (appsec S-01: no env override exists).
let TTM = null;
const ttyOf = (file) => () => ({ r: fs.openSync(file, 'r'), w: fs.openSync('/dev/null', 'w') });
function ceoRun(args, file) { TTM = TTM || require(path.join(CLONE, 'harness/bin/tt.js')); return TTM.run(args, { cwd: PROJ, ttyOpen: ttyOf(file) }); }
const ttAsync = (args) => new Promise((res) => {
  const c = cp.spawn('node', [path.join(CLONE, 'harness/bin/tt.js')].concat(args), { cwd: PROJ, env: env() });
  let out = ''; c.stdout.on('data', (d) => { out += d; }); c.on('close', (code) => res({ code, out: out.trim() }));
});
const events = () => { try { return fs.readdirSync(path.join(WT, 'events')).sort(); } catch (e) { return []; } };
const readEvent = (f) => JSON.parse(fs.readFileSync(path.join(WT, 'events', f), 'utf8'));
const commits = () => { const r = git(PROJ, ['rev-list', '--count', 'agency/desk']); return r.status === 0 ? Number(r.stdout.trim()) : -1; };
const WRITE_LINE = /^([A-Z]+-[0-9]+|spec-[0-9]{4}) [a-z_]+$/;
const snap = JSON.parse(fs.readFileSync(path.join(REPO, 'harness/desk/tabtab-tools.snapshot.json'), 'utf8'));

// ---- AC-1 ops ----------------------------------------------------------------------------------------
{
  const r = tt(['ops']);
  const names = r.out.split('\n').filter(Boolean).sort();
  const want = snap.tools.map((x) => x.name).concat(['init', 'doctor', 'digest', 'flush', 'export', 'view', 'ceo-answer', 'ceo-clarify', 'ceo-accept', 'ceo-approve', 'ceo-reject', 'ceo-done', 'ceo-apply']).sort();
  t('AC-1 snapshot has 68 tools (33 write, 35 read)', snap.tools.length === 68 && snap.tools.filter((x) => x.write).length === 33, snap.tools.length);
  t('AC-1 ops lists exactly the 68 + 6 + 7 names', r.code === 0 && JSON.stringify(names) === JSON.stringify(want), names.length);
  const a = tt(['apply']);
  t('AC-1 apply is not an operation: ERR unknown_op -, exit 2', a.code === 2 && a.out === 'ERR unknown_op -', a.out);
  for (const f of ['--agent-type', '--role', '--as']) { const x = tt(['create_issue', 'x', f, 'qa-engineer']); t('AC-1 flag ' + f + ' exit 2', x.code === 2, x.code); }
}

// ---- AC-9 init ---------------------------------------------------------------------------------------
{
  const r = tt(['init']);
  t('AC-9 init in a repo with zero commits: exit 0', r.code === 0, r.out + r.err);
  const root = git(PROJ, ['rev-list', '--max-parents=0', 'agency/desk']).stdout.trim();
  let dj = {}; try { dj = JSON.parse(git(PROJ, ['show', root + ':desk.json']).stdout); } catch (e) { /* fail below */ }
  t('AC-9 root commit holds desk.json {v,code,repoId,nonce}', dj.v === 1 && dj.code === 'DEM' && dj.repoId === REPOID && /^[0-9a-f]{32}$/.test(dj.nonce || ''), JSON.stringify(dj));
  const pj = JSON.parse(fs.readFileSync(path.join(HOME, '.config/agency/projects.json'), 'utf8'));
  t('AC-9 same nonce recorded in projects.json', pj.DEM && pj.DEM.nonce === dj.nonce && pj.DEM.repoId === REPOID);
  t('AC-9 worktree outside the repo', fs.existsSync(path.join(WT, 'desk.json')) && !WT.startsWith(PROJ));
  const w = tt(['create_issue', 'First']);
  t('AC-9 write adds one event and one commit', w.code === 0 && events().length === 1 && commits() === 2, w.out + ' ev=' + events().length + ' c=' + commits());
  const last = git(PROJ, ['log', '-1', '--format=%an <%ae>|%s', 'agency/desk']).stdout.trim();
  t('AC-9 author agency-desk and subject', last === 'agency-desk <desk@agency.invalid>|desk: create_issue DEM-1', last);
  t('AC-9 no file on the working branch', git(PROJ, ['status', '--porcelain']).stdout.split('\n').filter((l) => l && !/\.agency/.test(l)).length === 0);
  fs.rmSync(WT, { recursive: true, force: true });
  const w2 = tt(['create_issue', 'Second']);
  t('AC-9 deleted worktree is recreated', w2.code === 0 && w2.out === 'DEM-2 open' && fs.existsSync(path.join(WT, 'events')), w2.out + w2.err);
  const pj2 = JSON.parse(fs.readFileSync(path.join(HOME, '.config/agency/projects.json'), 'utf8'));
  pj2.DEM.nonce = 'ff'.repeat(16); fs.writeFileSync(path.join(HOME, '.config/agency/projects.json'), JSON.stringify(pj2));
  const bad = tt(['create_issue', 'x']);
  t('AC-9 nonce mismatch: ERR config_invalid desk-nonce', bad.code === 1 && bad.out === 'ERR config_invalid desk-nonce', bad.out);
  pj2.DEM.nonce = dj.nonce; fs.writeFileSync(path.join(HOME, '.config/agency/projects.json'), JSON.stringify(pj2));
  const P2 = path.join(T, 'proj2'); fs.mkdirSync(P2); git(P2, ['init', '-q', '-b', 'main']);
  fs.mkdirSync(path.join(P2, '.agency')); fs.copyFileSync(path.join(PROJ, '.agency/project.yml'), path.join(P2, '.agency/project.yml'));
  git(P2, ['commit', '--allow-empty', '-qm', 'x']); git(P2, ['branch', 'agency/desk']);
  const f = sh('node', [path.join(CLONE, 'harness/bin/tt.js'), 'init'], { cwd: P2, env: env() });
  t('AC-9 foreign agency/desk refused', f.status === 1 && f.stdout.trim() === 'ERR config_invalid foreign-desk-branch', f.stdout);
}

// ---- AC-2 output contract, AC-4 idempotency -----------------------------------------------------------
{
  const outs = [
    tt(['ask_question', 'Which database?']), tt(['create_expectation', 'Send me the archive']), tt(['create_issue', 'Third issue']),
    tt(['create_report', 'Report one', 'body text']), tt(['update_issue', 'DEM-1', '--state', 'done']),
  ];
  t('AC-2 every write prints one key+state line, <= 80 bytes', outs.every((o) => o.code === 0 && WRITE_LINE.test(o.out) && Buffer.byteLength(o.out) <= 80), outs.map((o) => o.out).join('|'));
  const long = 'L'.repeat(300) + '\nsecond line';
  tt(['create_issue', long]);
  const r1 = tt(['list_issues', '--fields', 'key,title', '--limit', '2']);
  t('AC-2 --limit caps records', r1.out.split('\n').length === 2, r1.out);
  const rl = tt(['list_issues', '--fields', 'title']).out.split('\n').find((l) => /L{20}/.test(l)) || '';
  const val = (/title="?untrusted:([^"]*)"?/.exec(rl) || [])[1];
  t('AC-2 free text: untrusted: prefix, <= 120 chars, newline as arrow', val !== undefined && val.length <= 120, rl.slice(0, 200));
  const rt = tt(['list_issues', '--fields', 'title']);
  t('AC-2 --fields prints only those fields', /^DEM-[0-9]+ title=/.test(rt.out.split('\n')[0]) && !/state=/.test(rt.out));
  t('AC-2 limit 100 ok, 101 capped not an error', tt(['list_issues', '--limit', '100']).code === 0 && tt(['list_issues', '--limit', '101']).code === 0);
  const a = tt(['create_issue', 'Idem payload']); const n1 = events().length;
  const b = tt(['create_issue', 'Idem payload']);
  t('AC-4 same write twice: same line, one record', a.out === b.out && a.code === 0 && b.code === 0 && events().length === n1, a.out + '|' + b.out);
  const c = tt(['create_issue', 'Idem payload 2']);
  t('AC-4 different payload: different key', c.out !== a.out && events().length === n1 + 1, c.out);
  const ids = events().map(readEvent).map((e) => e.idem);
  t('AC-4 idem keys are 32 hex and unique', ids.every((i) => /^[0-9a-f]{32}$/.test(i)) && new Set(ids).size === ids.length);
}

// ---- AC-3 error contract ------------------------------------------------------------------------------
{
  t('AC-3 validation_failed (missing title)', tt(['create_issue']).out === 'ERR validation_failed -' && tt(['create_issue']).code === 1);
  const nf = tt(['update_issue', 'DEM-999']);
  t('AC-3 not_found with key', nf.out === 'ERR not_found DEM-999' && nf.code === 1, nf.out);
  const gate = tt(['record_gate_result', 'spec-0001']);
  t('AC-3 agent_not_allowed (gate op from the CLI), exit 4', gate.out === 'ERR agent_not_allowed -' && gate.code === 4, gate.out);
  t('AC-3 not_supported (revise_spec)', tt(['revise_spec', 'spec-0001']).out === 'ERR not_supported revise_spec');
  const P3 = path.join(T, 'proj3'); fs.mkdirSync(P3); git(P3, ['init', '-q']);
  const cfg = sh('node', [path.join(CLONE, 'harness/bin/tt.js'), 'list_issues'], { cwd: P3, env: env() });
  t('AC-3 config_invalid (no project config), exit 1', cfg.stdout.trim() === 'ERR config_invalid -' && cfg.status === 1, cfg.stdout);
}

// ---- AC-5 secret refusal ------------------------------------------------------------------------------
{
  const P = (...a) => a.join('');
  const planted = {
    'sk-ant': P('sk-', 'ant-api03-', 'A'.repeat(24)), 'sk-': P('sk-', 'B'.repeat(30)), ghp: P('ghp', '_', 'C'.repeat(30)), 'github_pat': P('github', '_pat_', 'D'.repeat(30)),
    gho: P('gho', '_', 'E'.repeat(30)), xoxb: P('xox', 'b-', '1234-', 'F'.repeat(20)), AKIA: P('AK', 'IA', 'G'.repeat(16)), ASIA: P('AS', 'IA', 'H'.repeat(16)),
    AIza: P('AI', 'za', 'I'.repeat(30)), pem: P('-----BEGIN ', 'RSA PRIVATE KEY-----'), agent: P('tt', '_', 'agent', '_', 'J'.repeat(30)),
    jwt: P('eyJ', 'hbGciOiJIUzI1NiJ9', '.', 'eyJzdWIiOiIxMjM0NTY3ODkwIn0', '.', 'abcdefghijklmnop'), bearer: P('Bear', 'er ', 'K'.repeat(24)),
    password: P('pass', 'word=', 'hunter22'), secret: P('sec', 'ret=', 'abcd1234'),
    token: P('tok', 'en=', 'abcdef123456'), api_key: P('api', '_key=', 'abcdef123456'), apikey: P('api', 'key = ', 'abcdef123456'),
    json_password: P('{"pass', 'word": "', 'hunter2222"}'), json_token: P('{"tok', 'en":"', 'zyxwvu987654"}'), json_api_key: P('{"api', '_key": "', 'qwerty123456"}'),
    b64: Buffer.from(P('sk-', 'ant-api03-', 'L'.repeat(30))).toString('base64'), b64shift: Buffer.from(P('xx', 'sk-', 'ant-api03-', 'M'.repeat(30))).toString('base64'),
  };
  const before = { ev: events().length, c: commits() };
  let allRefused = true; let detail = '';
  for (const [k, v] of Object.entries(planted)) {
    const r = tt(['create_issue', 'note ' + v]);
    const f = path.join(T, 'payload-' + k.replace(/\W/g, '') + '.txt'); fs.writeFileSync(f, 'line one\n' + v + '\n');
    const r2 = tt(['create_issue', 'x', '--body', '@' + f]);
    if (r.code !== 4 || r.out !== 'ERR secret_in_payload -' || r2.code !== 4 || r2.out !== 'ERR secret_in_payload -') { allRefused = false; detail += ' ' + k + ':' + r.code + '/' + r2.code; }
  }
  t('AC-5 every planted secret refused inline and via @file (exit 4)', allRefused, detail);
  const clean = tt(['create_issue', 'AKIA is a word, task-force plan, password policy discussion']);
  t('AC-5 ordinary prose is not refused', clean.code === 0, clean.out);
  const qd = path.join(CACHE, 'queue');
  t('AC-5 nothing stored, committed, queued or kept in rejected/', events().length === before.ev + 1 && commits() === before.c + 1 && !fs.existsSync(path.join(CACHE, 'rejected')) && (!fs.existsSync(qd) || fs.readdirSync(qd).length === 0), events().length + ' ' + before.ev);
  const hits = sh('git', ['-C', REPO, 'grep', '-n', ['tt', 'agent'].join('_') + '_', '--', 'harness/desk-floor.js', 'harness/bin/tt.js', 'harness/bin/desk', 'harness/approval.js', 'harness/test/fixtures/desk/core.test.js']);
  t('AC-5 git grep of the agent-token literal in T-4 files = 0 hits', hits.status === 1 && hits.stdout === '', hits.stdout);
}

// ---- AC-6 queue integrity (in-process fake adapter) ------------------------------------------------------
{
  const TT = require(path.join(CLONE, 'harness/bin/tt.js'));
  const COMMON = require(path.join(CLONE, 'harness/bin/desk/common.js'));
  const sent = [];
  let up = false;
  const fake = {
    name: 'fake',
    write(ctx, op, req) { if (!up) throw new COMMON.Unreachable('down'); sent.push(op + ':' + req.idem); return { key: 'DEM-' + (100 + sent.length), state: 'open' }; },
    read() { throw new COMMON.Unreachable('down'); },
  };
  const run = (argv) => TT.run(argv, { cwd: PROJ, adapter: fake });
  const outs = [1, 2, 3, 4, 5].map((i) => run(['create_issue', 'queued ' + i]));
  t('AC-6 five writes with the backend down: queued q=<n>, exit 3', outs.every((o, i) => o.code === 3 && o.out.indexOf('create_issue queued q=' + (i + 1)) === 0), outs.map((o) => o.out).join('|'));
  const qd = path.join(CACHE, 'queue');
  const files = fs.readdirSync(qd).filter((f) => f.endsWith('.json')).sort();
  const ent = files.map((f) => JSON.parse(fs.readFileSync(path.join(qd, f), 'utf8')));
  const qkey = fs.readFileSync(path.join(HOME, '.config/agency/queue.key'));
  const macOf = (e) => { const c = Object.assign({}, e); delete c.mac; return crypto.createHmac('sha256', qkey).update(COMMON.canonicalJson(c)).digest('hex'); };
  t('AC-6 entries carry role steward and a valid HMAC-SHA256', ent.length === 5 && ent.every((e) => e.role === 'steward' && e.mac === macOf(e)), JSON.stringify(ent[0]));
  const mode = (p) => (fs.statSync(p).mode & 0o777).toString(8);
  t('AC-6 queue dir 700, files 600, key 600', mode(qd) === '700' && files.every((f) => mode(path.join(qd, f)) === '600') && mode(path.join(HOME, '.config/agency/queue.key')) === '600', mode(qd));
  t('AC-6 queue key is 32 bytes', qkey.length === 32);
  const mk = (n, e) => fs.writeFileSync(path.join(qd, n + '.json'), JSON.stringify(e), { mode: 0o600 });
  const e0 = JSON.parse(JSON.stringify(ent[0]));
  mk('9001', Object.assign({}, e0, { q: 9001, args: { _: ['tampered'] } }));
  const wrongRole = Object.assign({}, e0, { q: 9002, op: 'record_gate_result', args: { _: ['spec-0001'] }, idem: 'a'.repeat(32) }); delete wrongRole.mac; wrongRole.mac = macOf(wrongRole);
  mk('9002', wrongRole);
  const noMac = Object.assign({}, e0, { q: 9003, idem: 'b'.repeat(32) }); delete noMac.mac; mk('9003', noMac);
  up = true;
  const f1 = run(['flush']);
  t('AC-6 flush sends exactly the 5 valid entries', sent.length === 5, f1.out + ' sent=' + sent.length);
  t('AC-6 flush reports warn: queue_rejected 3', /warn: queue_rejected 3/.test(f1.out), f1.out);
  t('AC-6 refused entries are kept', fs.readdirSync(qd).filter((f) => f.endsWith('.json')).length === 3);
  const f2 = run(['flush']);
  t('AC-6 second flush sends 0', sent.length === 5 && /sent=0/.test(f2.out), f2.out);
  for (const f of fs.readdirSync(qd)) fs.rmSync(path.join(qd, f), { force: true });
}

// ---- AC-8 spec reads ------------------------------------------------------------------------------------
{
  fs.mkdirSync(path.join(PROJ, 'specs/active'), { recursive: true }); fs.mkdirSync(path.join(PROJ, 'approvals'), { recursive: true });
  const sp = path.join(PROJ, 'specs/active/0001-demo.md'); fs.writeFileSync(sp, '# Spec 0001\nAC-1 hello\n');
  const want12 = sha12(fs.readFileSync(sp));
  const r0 = tt(['get_spec', 'spec-0001']);
  t('AC-8 unsigned: sha12 + NOT_APPROVED', r0.code === 0 && r0.out.indexOf('spec-0001') === 0 && r0.out.indexOf('sha12=' + want12) > 0 && /NOT_APPROVED/.test(r0.out), r0.out);
  sh('node', [path.join(CLONE, 'harness/approval.js'), 'sign', 'specs/active/0001-demo.md', 'approvals', path.join(T, 'k1/ceo.key.pem')], { cwd: PROJ, env: env() });
  const r1 = tt(['get_spec', 'spec-0001']);
  t('AC-8 signed: APPROVED, same sha12', / approved=APPROVED/.test(r1.out) && r1.out.indexOf('sha12=' + want12) > 0, r1.out);
  fs.appendFileSync(sp, 'sneaky\n');
  const r2 = tt(['get_spec', 'spec-0001']);
  t('AC-8 edited after signing: NOT_APPROVED', /approved=NOT_APPROVED/.test(r2.out), r2.out);
  fs.writeFileSync(sp, '# Spec 0001\nAC-1 hello\n');
}

// ---- AC-10 lock ------------------------------------------------------------------------------------------
async function lockTests() {
  const e0 = events().length; const c0 = commits();
  const rs = await Promise.all([1, 2, 3, 4, 5, 6, 7, 8].map((i) => ttAsync(['create_issue', 'parallel ' + i])));
  const keys = rs.map((r) => r.out.split(' ')[0]);
  t('AC-10 8 parallel writers: 8 events, 8 distinct keys, 8 commits', rs.every((r) => r.code === 0) && new Set(keys).size === 8 && events().length === e0 + 8 && commits() === c0 + 8, rs.map((r) => r.out).join('|'));
  t('AC-10 git fsck clean', git(PROJ, ['fsck', '--no-dangling']).status === 0);
  const lock = path.join(CACHE, 'lock');
  fs.mkdirSync(lock, { recursive: true }); fs.writeFileSync(path.join(lock, 'owner'), JSON.stringify({ pid: 999999, start: Date.now() - 60000 }));
  const st = tt(['create_issue', 'after stale lock']);
  t('AC-10 stale lock (>30 s, pid gone) is removed', st.code === 0 && !fs.existsSync(lock), st.out);
  fs.mkdirSync(lock, { recursive: true }); fs.writeFileSync(path.join(lock, 'owner'), JSON.stringify({ pid: process.pid, start: Date.now() }));
  const t0 = Date.now(); const to = tt(['create_issue', 'locked out']);
  const dt = Date.now() - t0;
  t('AC-10 live lock: ERR maintenance lock-timeout after ~5 s', to.out === 'ERR maintenance lock-timeout' && to.code === 1 && dt >= 4500 && dt < 9000, to.out + ' ' + dt);
  fs.rmSync(lock, { recursive: true, force: true });
}

// ---- AC-11 CEO events, AC-12 view ---------------------------------------------------------------------------
function ceoTests() {
  const q = tt(['ask_question', 'Postgres or SQLite?']); const S = q.out.split(' ')[0];
  const nlog = fs.existsSync(NOTIFY_LOG) ? fs.readFileSync(NOTIFY_LOG, 'utf8').split('\n').filter(Boolean).length : 0;
  const q2 = tt(['ask_question', 'A second question'], { env: { COMPANY_NOTIFY: 'on' } });
  const nlog2 = fs.readFileSync(NOTIFY_LOG, 'utf8').split('\n').filter(Boolean).length;
  t('AC-12 opening a question spawns notify.js once', q2.code === 0 && nlog2 === nlog + 1, nlog + ' -> ' + nlog2);
  const view = () => fs.readFileSync(path.join(WT, 'view/DESK.md'), 'utf8');
  const v1 = view();
  t('AC-12 view/DESK.md lists the open question, key order', v1.indexOf(S) > 0 && v1.indexOf(S) < v1.indexOf(q2.out.split(' ')[0]), v1.slice(0, 200));
  tt(['view']); t('AC-12 regeneration is byte-identical', view() === v1);
  const ex = tt(['export']).out.split('\n').filter(Boolean);
  t('I-1 export: every event line prefixed untrusted:', ex.length > 0 && ex.every((l) => l.startsWith('untrusted:{')), ex[0]);

  const refused = ceoRun(['ceo-answer', S, 'SQLite'], path.join(T, 'nonexistent'));
  t('AC-11 ceo-answer without a terminal: exit 4', refused.code === 4, refused.out);
  const no = ceoRun(['ceo-answer', S, 'SQLite'], TTYN);
  t('AC-11 ceo-answer declined (n): exit 4, no event', no.code === 4 && !events().map(readEvent).some((e) => e.actor === 'ceo'), no.out);
  t('AC-11 ceo-* refuses --json-args and @file (exit 2)', ceoRun(['ceo-answer', S, '--json-args', 'x.json'], TTYF).code === 2 && ceoRun(['ceo-answer', S, '@/etc/hosts'], TTYF).code === 2);
  const ok = ceoRun(['ceo-answer', S, 'SQLite'], TTYF);
  t('AC-11 signed ceo-answer accepted: key + state line', ok.code === 0 && ok.out === S + ' answered', ok.out + ok.err);
  const ev = events().map(readEvent).filter((e) => e.actor === 'ceo');
  t('AC-11 event carries bind and sig', ev.length === 1 && ev[0].sig && ev[0].bind && ev[0].bind.code === 'DEM' && ev[0].bind.repoId === REPOID && ev[0].bind.target === S && ev[0].bind.targetId && ev[0].bind.targetSha, JSON.stringify(ev[0]));
  const got = tt(['get_question', S, '--fields', 'state']);
  t('AC-11 fold accepts: question answered', /state=answered/.test(got.out), got.out);
  t('AC-11 no warnings so far', !/unsigned_ceo_event/.test(tt(['doctor']).out));

  const base = ev[0]; const file = (e) => path.join(WT, 'events', e.id + '.json');
  const ulid = (n) => '01ZZZZZZZZZZZZZZZZZZZZZZ' + String(n).padStart(2, '0');
  const put = (e) => { fs.writeFileSync(file(e), JSON.stringify(e)); git(WT, ['add', '-A']); git(WT, ['-c', 'core.hooksPath=/dev/null', '-c', 'commit.gpgsign=false', 'commit', '-qm', 'forge']); };
  const warnCount = () => { const m = /unsigned_ceo_event (\d+)/.exec(tt(['doctor']).out); return m ? Number(m[1]) : 0; };
  const mkEv = (n, mut) => { const e = JSON.parse(JSON.stringify(base)); e.id = ulid(n); e.op = 'ceo-clarify'; mut(e); return e; };
  let n = 0; const before = warnCount();
  put(mkEv(++n, (e) => { delete e.sig; }));
  t('AC-11 missing signature counted unsigned_ceo_event', warnCount() === before + 1);
  put(mkEv(++n, (e) => { e.args = { _: ['x'] }; }));
  t('AC-11 altered content counted', warnCount() === before + 2);
  put(mkEv(++n, (e) => { e.bind.code = 'OTH'; }));
  put(mkEv(++n, (e) => { e.bind.repoId = 'f'.repeat(12); }));
  put(mkEv(++n, (e) => { e.bind.targetId = '01AAAAAAAAAAAAAAAAAAAAAAAA'; }));
  put(mkEv(++n, (e) => { e.bind.targetSha = '0'.repeat(64); }));
  t('AC-11 mis-bound (project, repo, target ULID, target sha) all counted', warnCount() === before + 6, warnCount());
  put(mkEv(++n, (e) => { e.sig = crypto.sign(null, Buffer.from('company-approval-v1\nx\n' + 'a'.repeat(64) + '\n'), crypto.createPrivateKey(fs.readFileSync(path.join(T, 'k1/ceo.key.pem')))).toString('base64'); }));
  t('AC-11 spec-approval signature does not verify as a desk event', warnCount() === before + 7);
  ceoRun(['ceo-answer', S, 'Postgres'], TTYF);
  const ans = tt(['get_question', S, '--fields', 'state,answer']).out;
  t('AC-11 duplicate ceo-answer on the same target: counted, first answer stays', /state=answered/.test(ans) && /SQLite/.test(ans) && !/Postgres/.test(ans) && warnCount() === before + 8, ans);

  const AP = require(path.join(CLONE, 'harness/approval.js'));
  const q3 = tt(['ask_question', 'Third question']).out.split(' ')[0];
  const cre = events().map(readEvent).find((e) => e.key === q3 && e.op === 'ask_question');
  const forged = { v: 1, id: ulid(50), key: q3, op: 'ceo-answer', args: { _: [q3, 'forged'] }, actor: 'ceo', agent_type: null, session: 'x', at: new Date().toISOString(), idem: 'c'.repeat(32),
    bind: { code: 'DEM', repoId: REPOID, target: q3, targetId: cre.id, targetSha: crypto.createHash('sha256').update(AP.canonicalJson(cre)).digest('hex') } };
  forged.sig = AP.signEvent(forged, fs.readFileSync(path.join(T, 'k2/ceo.key.pem'), 'utf8'));
  const w0 = warnCount(); put(forged);
  const w1 = tt(['doctor'], { env: { COMPANY_PUBKEY: path.join(T, 'k2/ceo.pub.pem'), COMPANY_TEST_MODE: '1' } });
  const m1 = /unsigned_ceo_event (\d+)/.exec(w1.out);
  t('AC-11 test-signed event still counted with COMPANY_PUBKEY and COMPANY_TEST_MODE set', m1 && Number(m1[1]) === w0 + 1, w1.out);
  const good = JSON.parse(JSON.stringify(forged)); good.id = ulid(51); delete good.sig;
  good.sig = AP.signEvent(good, fs.readFileSync(path.join(T, 'k1/ceo.key.pem'), 'utf8')); const w2 = warnCount(); put(good);
  t('AC-11 event signed by the real key is accepted', warnCount() === w2 && /state=answered/.test(tt(['get_question', q3, '--fields', 'state']).out));
  const cdir = path.join(CACHE, 'desk-cache'); const cacheFiles = fs.existsSync(cdir) ? fs.readdirSync(cdir) : [];
  const forged2 = mkEv(60, (e) => { delete e.sig; e.op = 'ceo-answer'; }); put(forged2);
  const w3 = warnCount();
  for (const f of fs.readdirSync(cdir)) { const p = path.join(cdir, f); try { const j = JSON.parse(fs.readFileSync(p, 'utf8')); j.accepted = [forged2.id]; j.unsigned = 0; fs.writeFileSync(p, JSON.stringify(j)); } catch (e) { /* ignore */ } }
  t('AC-11 edited fold cache does not turn a forged event into an accepted one', warnCount() === w3 && cacheFiles.length > 0, cacheFiles.length + ' ' + w3);

  const specRec = path.join(T, 'recdir'); fs.mkdirSync(specRec, { recursive: true });
  const body = Buffer.from('# spec\n'); const rel = 'specs/active/x.md';
  const evSig = AP.signEvent({ v: 1, probe: true }, fs.readFileSync(path.join(T, 'k1/ceo.key.pem'), 'utf8'));
  fs.writeFileSync(path.join(specRec, 'specs__active__x.md.sig.json'), JSON.stringify({ version: 1, spec: rel, sha256: crypto.createHash('sha256').update(body).digest('hex'), signature: evSig }));
  t('AC-11 desk-event signature never verifies as a spec approval', AP.verifyBuffer(rel, body, specRec, path.join(T, 'k1/ceo.pub.pem'))[0] === false);
  t('AC-11 verifyEvent true for a good event, false for altered', AP.verifyEvent(good, path.join(T, 'k1/ceo.pub.pem')) === true && AP.verifyEvent(Object.assign({}, good, { key: 'S-999' }), path.join(T, 'k1/ceo.pub.pem')) === false);
}

// ---- appsec S-01: the old test override variables do nothing on the command line --------------------------------
// The child runs detached (own session, no controlling terminal), so only an env override could answer "y".
async function envProof() {
  const S = tt(['ask_question', 'Env override question']).out.split(' ')[0];
  const r = await new Promise((res) => {
    const c = cp.spawn('node', [path.join(CLONE, 'harness/bin/tt.js'), 'ceo-answer', S, 'viaenv'], { cwd: PROJ, detached: true, stdio: ['ignore', 'pipe', 'pipe'], env: env({ COMPANY_TEST_MODE: '1', AGENCY_TEST_TTY: TTYF }) });
    let out = ''; c.stdout.on('data', (d) => { out += d; }); c.on('close', (code) => res({ code, out: out.trim() }));
  });
  t('S-01 COMPANY_TEST_MODE=1 + AGENCY_TEST_TTY=<y file>: ceo-answer still refused (exit 4), no CEO event', r.code === 4 && !events().map(readEvent).some((e) => e.actor === 'ceo' && e.key === S), r.code + ' ' + r.out);
  const src = ['harness/desk-floor.js', 'harness/bin/agency-config.js', 'harness/bin/tt.js'].map((f) => fs.readFileSync(path.join(REPO, f), 'utf8')).join('\n');
  t('S-01 no AGENCY_TEST_TTY read in host code', !/AGENCY_TEST_TTY/.test(src));
}

// ---- AC-13 decisions ----------------------------------------------------------------------------------------
function decisionTests() {
  fs.mkdirSync(path.join(PROJ, 'docs'), { recursive: true });
  const kar = '# Karar kaydi\n\n## D-1 — 2026-12-01 — Use SQLite\nBecause small.\n\n## D-2 — 2026-12-02 — Use Postgres\nSupersedes: D-1\nBecause scale.\n\n## Old free form entry\nsome old text\n';
  fs.writeFileSync(path.join(PROJ, 'docs/KARARLAR.md'), kar);
  git(PROJ, ['add', 'docs/KARARLAR.md']); git(PROJ, ['commit', '-qm', 'decisions']);
  fs.writeFileSync(path.join(PROJ, 'docs/KARARLAR.md'), kar + '\n## D-3 — 2026-12-03 — Working tree only\nnot committed\n');
  const r = tt(['list_decisions', '--fields', 'state,superseded_by']);
  t('AC-13 reads the default branch ref, not the working tree', /^D-1 /m.test(r.out) && /^D-2 /m.test(r.out) && !/D-3/.test(r.out), r.out);
  t('AC-13 recorded by default, Supersedes sets superseded_by', /^D-1 state=recorded superseded_by=D-2/m.test(r.out) && /^D-2 state=recorded/m.test(r.out), r.out);
  t('AC-13 older entries listed as legacy', /^legacy/m.test(r.out), r.out);
  const acc = ceoRun(['ceo-accept', 'D-2'], TTYF);
  t('AC-13 ceo-accept D-2 signed', acc.code === 0 && acc.out === 'D-2 accepted', acc.out + acc.err);
  const r2 = tt(['list_decisions', '--fields', 'state']);
  t('AC-13 accepted iff a valid signed ceo-accept exists', /^D-2 state=accepted/m.test(r2.out) && /^D-1 state=recorded/m.test(r2.out), r2.out);
  t('AC-13 get_decision', /^D-2 state=accepted/.test(tt(['get_decision', 'D-2', '--fields', 'state']).out));
}

// ---- AC-19 floor, PB-1 -----------------------------------------------------------------------------------
function floorTests() {
  const FL = require(path.join(REPO, 'harness/desk-floor.js'));
  for (const k of ['scanSecrets', 'envelopeFloor', 'confirmTty', 'verifyCeoEvent', 'chooseIdentity', 'roleAllowed']) t('AC-19 desk-floor exports ' + k, typeof FL[k] === 'function');
  t('AC-19 gate ops are not steward ops', !FL.STEWARD_OPS.includes('record_gate_result') && !FL.STEWARD_OPS.includes('close_finding') && FL.GATE_UNITS.includes('qa-engineer'));
  // QA S-1: each keyword and the JSON form hit by name, so dropping one from desk-floor.js goes red
  const P = (...a) => a.join('');
  const by = (s, n) => FL.scanSecrets(s).includes(n);
  t('QA S-1 assignment pattern names token, api_key, apikey, password, secret', by(P('tok', 'en=', 'abcdef123456'), 'assignment') && by(P('api', '_key=', 'abcdef123456'), 'assignment') && by(P('api', 'key=', 'abcdef123456'), 'assignment') && by(P('pass', 'word=', 'hunter22'), 'assignment') && by(P('sec', 'ret=', 'abcd1234'), 'assignment'));
  t('QA S-1 json_assignment pattern names password, token, api_key, secret', ['pass' + 'word', 'tok' + 'en', 'api' + '_key', 'api' + 'key', 'sec' + 'ret'].every((k) => by('{"' + k + '": "' + 'abcdef123456"}', 'json_assignment')));
  // QA S-2: the agency floor constants, pinned literally
  const AF = require(path.join(REPO, 'harness/agency-floor.js'));
  const J = JSON.stringify;
  t('QA S-2 CORE_UNITS pinned', J(AF.CORE_UNITS) === J(['business-analyst', 'qa-engineer', 'internal-auditor', 'ops-steward']), J(AF.CORE_UNITS));
  t('QA S-2 BASE_ENVELOPE pinned', J(AF.BASE_ENVELOPE) === J(['prod_deploy', 'push_main', 'merge_main', 'store_submit', 'public_release', 'external_message', 'spend_money', 'permanent_delete']), J(AF.BASE_ENVELOPE));
  t('QA S-2 VERIFYING_UNITS and VERIFIER_MODEL_FLOOR pinned', J(AF.VERIFYING_UNITS) === J(['spec-critic', 'appsec', 'architecture-board', 'qa-engineer', 'internal-auditor', 'quality-office']) && AF.VERIFIER_MODEL_FLOOR === 'sonnet' && J(AF.MODEL_RANK) === J({ haiku: 0, sonnet: 1, opus: 2 }));
  t('QA S-2 GATES and MAX_IF_GATE_DISABLED pinned', J(AF.GATES) === J({ lane1: ['qa-engineer'], lane2: ['spec-critic', 'qa-engineer', 'internal-auditor', 'appsec'], lane3: ['software-architect', 'spec-critic', 'appsec', 'architecture-board', 'delivery-manager', 'qa-engineer', 'internal-auditor', 'quality-office'] }) && J(AF.MAX_IF_GATE_DISABLED) === J({ lane2: 1, lane3: 2 }));
  t('AC-19 envelope floor forces CEO approval of a listed action', FL.envelopeFloor('request_approval', { action: 'prod_deploy', auto: true }, ['prod_deploy']).auto !== true);
  const files = ['harness/bin/tt.js', 'harness/bin/desk/common.js', 'harness/bin/desk/local.js'];
  const pat = sh('grep', ['-nE', 'sk-ant|AKIA|ghp_|BEGIN .*PRIVATE|xox\\[|github_pat|spec-critic|quality-office|hook:'].concat(files.map((f) => path.join(REPO, f))));
  t('AC-19 pattern list and identity names outside desk-floor.js = 0', pat.status === 1, pat.stdout);
  // PB-1 base: first resolvable of merge-base(HEAD, origin/main), merge-base(HEAD, main), 957cc83.
  // A shallow checkout (CI default) lacks them: deepen once, then retry. Unresolved base = FAIL, never a pass.
  const git = (a) => sh('git', ['-C', REPO].concat(a));
  const resolveBase = () => {
    for (const r of ['origin/main', 'main']) {
      const m = git(['merge-base', 'HEAD', r]);
      if (m.status === 0 && m.stdout.trim()) return m.stdout.trim();
    }
    const c = git(['rev-parse', '--verify', '--quiet', '957cc83^{commit}']);
    return c.status === 0 && c.stdout.trim() ? c.stdout.trim() : '';
  };
  let base = resolveBase();
  if (!base && git(['rev-parse', '--is-shallow-repository']).stdout.trim() === 'true') {
    git(['fetch', '--quiet', '--no-tags', '--unshallow', 'origin', '+refs/heads/main:refs/remotes/origin/main']);
    base = resolveBase();
  }
  if (!base) {
    t('PB-1 approval.js diff only adds (no removed line)', false, 'base commit unresolvable (shallow clone or missing origin/main); needs fetch-depth: 0');
  } else {
    const del = sh('sh', ['-c', `git -C "${REPO}" diff ${base} -- harness/approval.js | grep -c '^-[^-]'`]);
    t('PB-1 approval.js diff only adds (no removed line)', del.stdout.trim() === '0', `base ${base}: ${del.stdout}`);
  }
}

(async () => {
  ceoTests();
  await envProof();
  decisionTests();
  await lockTests();
  floorTests();
  console.log(`desk-core: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
