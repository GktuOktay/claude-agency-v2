#!/usr/bin/env node
// harness/test/fixtures/desk/parity.test.js: parity check tests (spec 0016 T-6, AC-18, REQ-21).
// Mutates throwaway copies of the committed snapshot and matrix; the live case runs against harness/test/fake-tabtab.js.
// Run by harness/test/desk.sh.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const cp = require('child_process');

const REPO = path.resolve(__dirname, '..', '..', '..', '..');
const FAKE = require(path.join(REPO, 'harness/test/fake-tabtab.js'));
const T = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'desk-parity-')));
process.on('exit', () => { try { fs.rmSync(T, { recursive: true, force: true }); } catch (e) { /* ignore */ } });
const SNAP0 = JSON.parse(fs.readFileSync(path.join(REPO, 'harness/desk/tabtab-tools.snapshot.json'), 'utf8'));
const PAR0 = JSON.parse(fs.readFileSync(path.join(REPO, 'harness/desk/parity.json'), 'utf8'));
const clone = (o) => JSON.parse(JSON.stringify(o));

let pass = 0; let fail = 0;
function t(name, cond, extra) {
  if (cond) { pass++; console.log('ok    ' + name); } else { fail++; console.log('FAIL  ' + name + (extra !== undefined ? ' :: ' + String(extra).slice(0, 300) : '')); }
}
const PARITY = path.join(REPO, 'harness/bin/desk-parity.js');
let n = 0;
function run(snap, par, policy, extraArgs, env) {
  const d = path.join(T, 'c' + (++n));
  fs.mkdirSync(d);
  fs.writeFileSync(path.join(d, 's.json'), JSON.stringify(snap));
  fs.writeFileSync(path.join(d, 'p.json'), JSON.stringify(par));
  const args = [PARITY, '--snapshot', path.join(d, 's.json'), '--parity', path.join(d, 'p.json')];
  if (policy) { fs.writeFileSync(path.join(d, 'pol.json'), JSON.stringify(policy)); args.push('--policy', path.join(d, 'pol.json')); } else args.push('--policy', path.join(d, 'none.json'));
  return cp.spawnSync(process.execPath, args.concat(extraArgs || []), { encoding: 'utf8', env: Object.assign({ PATH: process.env.PATH }, env || {}) });
}
function mutate(name, rule, fn, policy) {
  const s = clone(SNAP0); const p = clone(PAR0);
  const pol = fn(s, p) || policy;
  const r = run(s, p, pol);
  const lines = r.stdout.trim().split('\n');
  t('mutation ' + name + ': exit 1, one line naming ' + rule, r.status === 1 && lines.length === 1 && lines[0].startsWith('parity: ' + rule + ' '), r.status + ' ' + r.stdout);
}
const row = (p, tool) => p.rows.find((r) => r.tool === tool);

(async () => {
  // committed files
  const ok = cp.spawnSync(process.execPath, [PARITY], { encoding: 'utf8' });
  t('committed files: exit 0', ok.status === 0 && /^parity ok /.test(ok.stdout), ok.stdout);
  const clean = run(clone(SNAP0), clone(PAR0), null);
  t('clean copy: exit 0', clean.status === 0, clean.stdout);

  mutate('tool added to snapshot only', 'tools_mismatch', (s) => { s.tools.push({ name: 'zz_new_tool', write: false, input: 'z' }); });
  mutate('snapshotSha stale', 'snapshot_sha_stale', (s, p) => { p.snapshotSha = '000000000000'; });
  mutate('op missing from the local registry', 'local_op_missing', (s, p) => { row(p, 'create_issue').op = 'create_nothing'; });
  mutate('row without a tool in the tabtab list', 'tools_mismatch', (s) => { s.tools = s.tools.filter((x) => x.name !== 'create_issue'); });
  mutate('degraded row with empty local', 'degraded_empty_local', (s, p) => { row(p, 'record_gate_result').local = ''; });
  mutate('rw mismatch', 'rw_mismatch', (s, p) => { row(p, 'create_issue').rw = 'r'; });
  mutate('unsupported op in the unit policy', 'unsupported_in_use', (s, p) => { row(p, 'comment').local = 'unsupported'; return { v: 1, units: { 'qa-engineer': ['comment'] } }; });
  mutate('unsupported op in the pilot op list', 'unsupported_in_use', (s, p) => { row(p, 'ask_question').local = 'unsupported'; });

  // local call to an unsupported op
  const local = require(path.join(REPO, 'harness/bin/desk/local.js'));
  let e1 = null; let e2 = null;
  try { local.write({}, 'create_project', { args: { _: [] } }); } catch (e) { e1 = e; }
  try { local.read({}, 'read_document', { args: { _: [] } }); } catch (e) { e2 = e; }
  // write path keeps key "-" (core.test.js AC-3 pins `ERR not_supported -` for revise_spec); see the T-6 report
  t('local write of an unsupported op: not_supported', e1 && e1.code === 'not_supported', e1 && e1.code);
  t('local read of an unsupported op: not_supported <op>', e2 && e2.code === 'not_supported' && e2.key === 'read_document', e2 && e2.key);
  const reg = local.registry();
  const unsupported = PAR0.rows.filter((r) => r.local === 'unsupported').map((r) => r.tool);
  t('no unsupported row is in the local registry', unsupported.every((x) => !reg.writes.includes(x) && !reg.reads.includes(x)), unsupported.join(','));

  // tt.js end to end: ERR not_supported <op>, exit 1
  const HOME = path.join(T, 'home'); fs.mkdirSync(HOME);
  const PROJ = path.join(T, 'proj'); fs.mkdirSync(PROJ);
  const envp = { PATH: process.env.PATH, HOME, COMPANY_TEST_MODE: '1', COMPANY_NOTIFY: 'off' };
  cp.spawnSync('git', ['-C', PROJ, 'init', '-q', '-b', 'main'], { encoding: 'utf8' });
  cp.spawnSync(process.execPath, [path.join(REPO, 'harness/bin/agency-config.js'), 'init', '--accept-all', '--repo-name', 'demo', '--out', path.join(PROJ, '.agency/project.yml')], { cwd: PROJ, encoding: 'utf8', env: envp });
  const tt = cp.spawnSync(process.execPath, [path.join(REPO, 'harness/bin/tt.js'), 'read_document', 'X-1'], { cwd: PROJ, encoding: 'utf8', env: envp });
  t('tt.js local read_document: ERR not_supported read_document, exit 1', tt.status === 1 && tt.stdout.trim() === 'ERR not_supported read_document', tt.status + ' ' + tt.stdout + tt.stderr);

  // --live against the fake
  const tools = SNAP0.tools.map((x) => ({ name: x.name, readOnly: !x.write }));
  const TOKEN = 'test-token-not-a-secret';
  let f = await FAKE.start({ tokens: { [TOKEN]: 'role-a' }, tools, schemaSha: SNAP0.snapshotSha });
  let r = await new Promise((res) => cp.execFile(process.execPath, [PARITY, '--live', '--url', f.url], { encoding: 'utf8', env: { PATH: process.env.PATH, DESK_PARITY_TOKEN: TOKEN } }, (er, so) => res({ status: er ? er.code : 0, stdout: so })));
  t('--live against the fake, same sha: exit 0', r.status === 0 && /live/.test(r.stdout), r.stdout);
  await f.stop();
  f = await FAKE.start({ tokens: { [TOKEN]: 'role-a' }, tools, schemaSha: 'ffffffffffff' });
  r = await new Promise((res) => cp.execFile(process.execPath, [PARITY, '--live', '--url', f.url], { encoding: 'utf8', env: { PATH: process.env.PATH, DESK_PARITY_TOKEN: TOKEN } }, (er, so) => res({ status: er ? er.code : 0, stdout: so })));
  t('--live against the fake, changed schema sha: exit 1, live_schema_sha_changed', r.status === 1 && r.stdout.trim().split('\n').length === 1 && r.stdout.startsWith('parity: live_schema_sha_changed '), r.status + ' ' + r.stdout);
  await f.stop();

  console.log('desk parity: ' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})();
