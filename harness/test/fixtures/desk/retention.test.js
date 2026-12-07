#!/usr/bin/env node
// harness/test/fixtures/desk/retention.test.js: spec 0017 AC-10..13, 15 (prune, queue, quarantine, path scan in hook and tt).
// Fake clock (opts.now), an fs-wrapper for every unlink/rename/rm, and an in-process backend adapter. Run by harness/test/desk.sh.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');

const REPO = path.resolve(__dirname, '..', '..', '..', '..');
const T = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'desk-ret-')));
process.on('exit', () => { try { fs.rmSync(T, { recursive: true, force: true }); } catch (e) { /* ignore */ } });
// a two-character home name keeps the whole-word username scan out of ordinary test words
const HOME = path.join(T, 'hm'); fs.mkdirSync(HOME, { recursive: true });
process.env.HOME = HOME; process.env.COMPANY_TEST_MODE = '1'; process.env.COMPANY_NOTIFY = 'off';

let pass = 0; let fail = 0;
function t(name, cond, extra) {
  if (cond) { pass++; console.log('ok    ' + name); } else { fail++; console.log('FAIL  ' + name + (extra !== undefined ? ' :: ' + String(extra).slice(0, 300) : '')); }
}
const sh = (cmd, args, o) => cp.spawnSync(cmd, args, Object.assign({ encoding: 'utf8' }, o || {}));
const sha12 = (s) => crypto.createHash('sha256').update(s).digest('hex').slice(0, 12);

const PROJ = path.join(T, 'proj'); fs.mkdirSync(PROJ, { recursive: true });
sh('git', ['-C', PROJ, 'init', '-q', '-b', 'main']);
sh('node', [path.join(REPO, 'harness/bin/agency-config.js'), 'init', '--accept-all', '--repo-name', 'demo', '--out', path.join(PROJ, '.agency/project.yml')], { cwd: PROJ });
fs.mkdirSync(path.join(PROJ, '.claude/agents'), { recursive: true });
fs.writeFileSync(path.join(PROJ, '.claude/agents/qa-engineer.md'), '---\nname: qa-engineer\ntools: Read, Grep, Bash\n---\nx\n');
fs.writeFileSync(path.join(PROJ, '.claude/agents/business-analyst.md'), '---\nname: business-analyst\ntools: Read, Write, Edit\n---\nx\n');
const CACHE = path.join(HOME, '.cache/agency', sha12(PROJ));
const D = { rej: path.join(CACHE, 'rejected'), que: path.join(CACHE, 'queue'), qua: path.join(CACHE, 'quarantine') };
const SUMMARY = path.join(CACHE, 'rejected-summary.log');
const HOOKLOG = path.join(CACHE, 'hook.log');

const TT = require(path.join(REPO, 'harness/bin/tt.js'));
const C = require(path.join(REPO, 'harness/bin/desk/common.js'));
const FL = require(path.join(REPO, 'harness/desk-floor.js'));
const H = require(path.join(REPO, 'harness/desk-hook.js'));

const NOW = Date.UTC(2027, 0, 15, 12, 0, 0);
const DAY = 86400000;
const ISO_RE = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/;
const mkdir = (d) => fs.mkdirSync(d, { recursive: true, mode: 0o700 });
const wipe = () => { for (const f of [D.rej, D.que, D.qua]) fs.rmSync(f, { recursive: true, force: true }); for (const f of [SUMMARY, HOOKLOG, path.join(CACHE, 'lock')]) fs.rmSync(f, { recursive: true, force: true }); };
const ls = (d) => { try { return fs.readdirSync(d).sort(); } catch (e) { return []; } };

// ---- in-process backend ---------------------------------------------------------------------------------------
function backend() {
  const a = {
    store: new Map(), mode: 'ok', formatsReads: true,
    write(ctx, op, req) {
      if (a.mode === 'unreachable') throw new C.Unreachable('down');
      if (a.mode === 'throw') throw new Error('boom');
      a.store.set(req.idem, op);
      return { key: 'S-1', state: 'open' };
    },
    read() { return ''; },
    summary() { return { answered: [], openS: [], openB: [], unsigned: 0 }; },
  };
  return a;
}
const run = (argv, adapter, extra) => TT.run(argv, Object.assign({ cwd: PROJ, adapter, now: () => NOW }, extra || {}));

// ---- planting helpers ------------------------------------------------------------------------------------------
const rejName = (ms) => C.ulid(ms) + '.json';
function plantRej(ms, rec) {
  mkdir(D.rej);
  const n = rejName(ms);
  fs.writeFileSync(path.join(D.rej, n), JSON.stringify(rec || { op: 'comment', key: 'S-1', code: 'bad_line', line: 'comment S-1 hi' }), { mode: 0o600 });
  return n;
}
function plantQueue(count, mk, startAt) {
  mkdir(D.que);
  const key = C.queueKey(true);
  for (let i = 0; i < count; i++) {
    const q = (startAt || 0) + i + 1;
    const e = Object.assign({}, mk(i), { q }); e.mac = C.macOf(key, e);
    fs.writeFileSync(path.join(D.que, String(q).padStart(6, '0') + '.json'), JSON.stringify(e), { mode: 0o600 });
  }
}
const goodEntry = (at) => (i) => ({ op: 'comment', args: { _: ['S-1', 'hello ' + i] }, idem: 'idem' + i, role: 'steward', tokenRole: 'claude-code', at });

// ---- fs wrapper ------------------------------------------------------------------------------------------------
const real = { unlink: fs.unlinkSync, rename: fs.renameSync, rm: fs.rmSync, rmdir: fs.rmdirSync };
let ops = null;
function wrapFs(on) {
  if (!on) { fs.unlinkSync = real.unlink; fs.renameSync = real.rename; fs.rmSync = real.rm; fs.rmdirSync = real.rmdir; return; }
  ops = [];
  fs.unlinkSync = (p, ...r) => { ops.push(['unlink', String(p)]); return real.unlink(p, ...r); };
  fs.renameSync = (a, b, ...r) => { ops.push(['rename', String(a), String(b)]); return real.rename(a, b, ...r); };
  fs.rmSync = (p, ...r) => { ops.push(['rm', String(p)]); return real.rm(p, ...r); };
  fs.rmdirSync = (p, ...r) => { ops.push(['rmdir', String(p)]); return real.rmdir(p, ...r); };
}

// ===== AC-10 =====
wipe();
{
  const keepRecent = [];
  const five = []; for (let i = 0; i < 5; i++) five.push(plantRej(NOW - 31 * DAY - i * 1000));
  const exact = plantRej(NOW - 30 * DAY);
  const future = plantRej(NOW + DAY);
  for (let i = 0; i < 194; i++) keepRecent.push(plantRej(NOW - DAY - i * 1000));
  t('AC-10 setup: 201 rejected records', ls(D.rej).length === 201, ls(D.rej).length);
  const r = run(['prune'], backend());
  const left = ls(D.rej);
  t('AC-10 prune exits 0 with the summary counts', r.code === 0 && /^prune rejected=6 quarantined=0 expired=0 sanitized=0$/.test(r.out), r.code + ' ' + r.out);
  t('AC-10 at most 200 remain, none at 30 days or more', left.length <= 200 && left.every((n) => NOW - C.ulidMs(n) < 30 * DAY || C.ulidMs(n) > NOW), left.length);
  t('AC-10 the five at 31 days and the one at exactly 30 days are gone', [].concat(five, [exact]).every((n) => !left.includes(n)));
  t('AC-10 the future record is kept', left.includes(future));
  const sum = fs.readFileSync(SUMMARY, 'utf8').split('\n').filter(Boolean);
  t('AC-10 one summary line per removed record, no line, no path', sum.length === 6 && sum.every((l) => { const f = l.split(' '); return f.length === 5 && ISO_RE.test(f[0]) && f[1] === 'comment' && f[2] === 'S-1' && f[3] === 'bad_line' && f[4] === 'rejected' && !l.includes('hi'); }), sum.join('|'));
  t('AC-10 summary date is the ULID time in UTC', sum.some((l) => l.startsWith(new Date(NOW - 30 * DAY).toISOString().replace(/\.\d{3}Z$/, 'Z'))), sum.join('|'));
  t('AC-10 summary file mode 600', (fs.statSync(SUMMARY).mode & 0o777) === 0o600);

  // cap: 60 more recent records push 195 to 255; the oldest 55 go
  const extra = []; for (let i = 0; i < 60; i++) extra.push(plantRej(NOW - 2 * DAY - i * 1000));
  const before = ls(D.rej);
  const r2 = run(['prune'], backend());
  const after = ls(D.rej);
  const expectGone = before.slice().sort((a, b) => Math.min(C.ulidMs(a), NOW) - Math.min(C.ulidMs(b), NOW) || (a < b ? -1 : 1)).slice(0, 55);
  t('AC-10 over the cap the oldest go first, down to 200', r2.code === 0 && after.length === 200 && expectGone.every((n) => !after.includes(n)) && after.includes(future), r2.out + ' ' + after.length);
  const snap = { rej: ls(D.rej), sum: fs.readFileSync(SUMMARY, 'utf8') };
  const r3 = run(['prune'], backend());
  t('AC-10 a second prune changes nothing', r3.out === 'prune rejected=0 quarantined=0 expired=0 sanitized=0' && JSON.stringify(ls(D.rej)) === JSON.stringify(snap.rej) && fs.readFileSync(SUMMARY, 'utf8') === snap.sum, r3.out);

  // the hook still writes a 201st record; the digest shows rejected_over_cap
  const PR = path.join(T, 'projects'); mkdir(PR);
  const SP = path.join(T, 'scratch', 'sp'); mkdir(SP);
  const hp = (report, unit, extraP) => Object.assign({ cwd: PROJ, agent_type: unit || 'qa-engineer', session_id: 's1', agent_id: 'a1', last_assistant_message: report, scratchpad_dir: SP }, extraP || {});
  const fakeRun = () => ({ code: 0, out: 'S-1 open' });
  H.handle(hp('DESK\ncomment S-1 hi "unterminated'), { run: fakeRun, scratchRoots: [path.join(T, 'scratch')], projectsRoot: PR });
  t('AC-10 the hook writes a 201st record', ls(D.rej).length === 201, ls(D.rej).length);
  const dg = run(['digest'], backend());
  t('AC-10 digest shows warn: rejected_over_cap', dg.out.split('\n').includes('warn: rejected_over_cap') && dg.out.split('\n').length <= 6, dg.out);

  // summary: line 1,001 drops the oldest; hook.log cut to 2,000 lines
  wipe();
  mkdir(CACHE);
  const lines = []; for (let i = 0; i < 1000; i++) lines.push('2026-01-01T00:00:00Z comment S-1 bad_line rejected #' + i);
  fs.writeFileSync(SUMMARY, lines.join('\n') + '\n', { mode: 0o600 });
  const logs = []; for (let i = 0; i < 2500; i++) logs.push('comment S-1 n' + i);
  fs.writeFileSync(HOOKLOG, logs.join('\n') + '\n', { mode: 0o600 });
  plantRej(NOW - 40 * DAY);
  run(['prune'], backend());
  const s2 = fs.readFileSync(SUMMARY, 'utf8').split('\n').filter(Boolean);
  t('AC-10 summary line 1,001 drops the oldest line', s2.length === 1000 && !s2.some((l) => l.endsWith('#0')) && s2[0].endsWith('#1') && / rejected$/.test(s2[999]), s2.length + ' ' + s2[0]);
  const l2 = fs.readFileSync(HOOKLOG, 'utf8').split('\n').filter(Boolean);
  t('AC-10 hook.log cut to its newest 2,000 lines', l2.length === 2000 && l2[0] === 'comment S-1 n500' && l2[1999] === 'comment S-1 n2499', l2.length + ' ' + l2[0]);
}

// ===== AC-11 =====
wipe();
{
  // a valid old entry and 300 entries survive prune; digest warns stale
  plantQueue(300, goodEntry(new Date(NOW - 400 * DAY).toISOString()));
  const before = ls(D.que);
  const r = run(['prune'], backend());
  t('AC-11 valid entries with an old `at` survive prune', r.code === 0 && JSON.stringify(ls(D.que)) === JSON.stringify(before) && before.length === 300, r.out);
  const dg = run(['digest'], backend());
  t('AC-11 digest: warn: queue_stale 300', dg.out.split('\n').includes('warn: queue_stale 300'), dg.out);

  // flush: unlink only after write returns
  wipe(); plantQueue(1, goodEntry(new Date(NOW).toISOString()));
  const bk = backend(); bk.mode = 'throw';
  let f = run(['flush'], bk);
  t('AC-11 a throwing write keeps the entry', f.code === 1 && ls(D.que).length === 1 && bk.store.size === 0, f.code + ' ' + f.out);
  bk.mode = 'unreachable';
  f = run(['flush'], bk);
  t('AC-11 Unreachable keeps the entry and ends the run', f.code === 0 && /kept=1/.test(f.out) && ls(D.que).length === 1, f.out);
  bk.mode = 'ok';
  // crash before unlink: the entry stays, a rerun sends it again with the same idem, one backend record
  const realUnlink = fs.unlinkSync; let crashed = false;
  fs.unlinkSync = (p, ...r) => { if (!crashed && String(p).includes(path.sep + 'queue' + path.sep)) { crashed = true; throw new Error('crash'); } return realUnlink(p, ...r); };
  f = run(['flush'], bk);
  fs.unlinkSync = realUnlink;
  t('AC-11 a crash before unlink leaves the entry', crashed && f.code === 1 && ls(D.que).length === 1 && bk.store.size === 1, f.out);
  f = run(['flush'], bk);
  t('AC-11 the rerun resends; the backend holds one record', f.code === 0 && /sent=1/.test(f.out) && ls(D.que).length === 0 && bk.store.size === 1, f.out + ' ' + bk.store.size);

  // legacy entry with a path stays queued, unsent
  wipe(); plantQueue(1, (i) => ({ op: 'comment', args: { _: ['S-1', '/Users/x/y'] }, idem: 'legacy', role: 'steward', tokenRole: 'claude-code', at: new Date(NOW).toISOString() }));
  const bk2 = backend();
  f = run(['flush'], bk2);
  t('AC-11 a legacy entry with a path stays queued, unsent, warn: queue_rejected 1', f.code === 0 && bk2.store.size === 0 && ls(D.que).length === 1 && f.out.split('\n').includes('warn: queue_rejected 1'), f.out);

  // held lock: flush and queueAdd time out after 5 s, nothing changes
  wipe(); plantQueue(1, goodEntry(new Date(NOW).toISOString()));
  mkdir(path.join(CACHE, 'lock')); fs.writeFileSync(path.join(CACHE, 'lock', 'owner'), JSON.stringify({ pid: process.pid, start: Date.now() }));
  let t0 = Date.now();
  f = run(['flush'], backend());
  let dt = Date.now() - t0;
  t('AC-11 held lock: flush exit 1 ERR maintenance lock-timeout after 5 s, queue unchanged', f.code === 1 && /^ERR maintenance lock-timeout/.test(f.out) && dt >= 4900 && dt < 9000 && ls(D.que).length === 1, f.code + ' ' + f.out + ' ' + dt);
  const down = backend(); down.mode = 'unreachable';
  t0 = Date.now();
  f = run(['comment', 'S-1', 'later'], down);
  dt = Date.now() - t0;
  t('AC-11 held lock: queueAdd times out, queue unchanged', f.code === 1 && /^ERR maintenance lock-timeout/.test(f.out) && dt >= 4900 && ls(D.que).length === 1, f.code + ' ' + f.out + ' ' + dt);
  fs.rmSync(path.join(CACHE, 'lock'), { recursive: true, force: true });

  // 1,000 entries: a write is refused, nothing changes
  wipe(); plantQueue(1000, goodEntry(new Date(NOW).toISOString()));
  f = run(['comment', 'S-1', 'overflow'], down);
  t('AC-11 at 1,000 entries a write: ERR queue_full, exit 1, count unchanged', f.code === 1 && /^ERR queue_full/.test(f.out) && ls(D.que).length === 1000, f.code + ' ' + f.out);
  // digest bound: 1,000 queue files + 200 rejected
  for (let i = 0; i < 200; i++) plantRej(NOW - DAY - i * 1000);
  t0 = Date.now();
  const dg2 = run(['digest'], backend());
  dt = Date.now() - t0;
  t('AC-11 digest with 1,000 queue files and 200 rejected: <= 2 s, <= 6 lines, <= 1,600 B', dt <= 2000 && dg2.out.split('\n').length <= 6 && Buffer.byteLength(dg2.out) <= 1600 && dg2.out.includes('warn: queue_full'), dt + ' ' + dg2.out);
}

// ===== AC-12 =====
wipe();
{
  const key = C.queueKey(true);
  mkdir(D.que);
  const signed = (e) => { const x = Object.assign({}, e); x.mac = C.macOf(key, x); return x; };
  const base = { op: 'comment', args: { _: ['S-1', 'hello'] }, idem: 'i', role: 'steward', tokenRole: 'claude-code', at: new Date(NOW).toISOString() };
  const files = {
    '000001.json': JSON.stringify(Object.assign(signed(Object.assign({ q: 1 }, base)), { mac: 'bad' })),
    '000002.json': 'not json {{{',
    '000003.json': JSON.stringify(signed(Object.assign({ q: 3 }, base, { role: 'nobody' }))),
    '000004.json': JSON.stringify(signed(Object.assign({ q: 4 }, base, { args: { _: ['S-1', '/Users/x/y'] } }))),
    '000005.json': JSON.stringify(signed(Object.assign({ q: 5 }, base))),
  };
  for (const [n, b] of Object.entries(files)) fs.writeFileSync(path.join(D.que, n), b, { mode: 0o600 });
  const r = run(['prune'], backend());
  const qua = ls(D.qua);
  const quaBytes = qua.map((n) => fs.readFileSync(path.join(D.qua, n), 'utf8')).sort();
  const want = ['000001.json', '000002.json', '000003.json', '000004.json'].map((n) => files[n]).sort();
  t('AC-12 four invalid entries moved byte-identical to quarantine/<ULID>.json', r.code === 0 && /quarantined=4/.test(r.out) && qua.length === 4 && qua.every((n) => C.ULID_FILE.test(n)) && JSON.stringify(quaBytes) === JSON.stringify(want), r.out);
  t('AC-12 the valid entry stays queued', JSON.stringify(ls(D.que)) === JSON.stringify(['000005.json']));
  const recs = ls(D.rej).map((n) => JSON.parse(fs.readFileSync(path.join(D.rej, n), 'utf8')));
  const codes = recs.map((x) => x.code).sort();
  t('AC-12 rejected records: queue_invalid x3, path_in_payload x1, no line', JSON.stringify(codes) === JSON.stringify(['path_in_payload', 'queue_invalid', 'queue_invalid', 'queue_invalid']) && recs.every((x) => !('line' in x)), JSON.stringify(recs));
  t('AC-12 quarantine file mode 600', qua.every((n) => (fs.statSync(path.join(D.qua, n)).mode & 0o777) === 0o600));
  const dg = run(['digest'], backend());
  t('AC-12 digest: warn: queue_quarantined 4', dg.out.split('\n').includes('warn: queue_quarantined 4'), dg.out);
  // removal only at 30 days or by --quarantine-clear with a TTY
  const old = C.ulid(NOW - 31 * DAY) + '.json'; const young = C.ulid(NOW - 29 * DAY) + '.json';
  fs.writeFileSync(path.join(D.qua, old), 'x'); fs.writeFileSync(path.join(D.qua, young), 'y');
  const r2 = run(['prune'], backend());
  t('AC-12 quarantine file at 31 days removed, at 29 days kept', /expired=1/.test(r2.out) && !ls(D.qua).includes(old) && ls(D.qua).includes(young), r2.out);
  const noTty = run(['prune', '--quarantine-clear'], backend(), { ttyOpen: () => { throw new Error('no tty'); } });
  t('AC-12 --quarantine-clear without a TTY: exit 1, nothing removed', noTty.code === 1 && ls(D.qua).length === 5, noTty.code + ' ' + noTty.out);
  const ans = path.join(T, 'yes.txt'); fs.writeFileSync(ans, 'yes\n');
  const yes = run(['prune', '--quarantine-clear'], backend(), { ttyOpen: () => ({ r: fs.openSync(ans, 'r'), w: fs.openSync('/dev/null', 'w') }) });
  t('AC-12 --quarantine-clear with a TTY removes the quarantine', yes.code === 0 && ls(D.qua).length === 0, yes.out);
}

// ===== AC-13 =====
wipe();
{
  t('AC-13 prune is in the hook DENY set', H.DENY.has('prune'));
  t('AC-13 prune is not a steward op', !FL.STEWARD_OPS.includes('prune') && !FL.GATE_OPS.includes('prune'));
  t('AC-13 desk-policy.json does not name prune', !/prune/.test(fs.readFileSync(path.join(REPO, 'harness/desk-policy.json'), 'utf8')));
  const PR = path.join(T, 'projects'); mkdir(PR);
  H.handle({ cwd: PROJ, agent_type: 'qa-engineer', session_id: 's1', agent_id: 'a1', last_assistant_message: 'DESK\nprune', scratchpad_dir: path.join(T, 'scratch') }, { run: () => ({ code: 0, out: 'x' }), projectsRoot: PR });
  const codes = ls(D.rej).map((n) => JSON.parse(fs.readFileSync(path.join(D.rej, n), 'utf8')).code);
  t('AC-13 a DESK line `prune` is rejected op_not_allowed', codes.join() === 'op_not_allowed', codes.join());
  t('AC-13 `tt prune <arg>` exits 2', run(['prune', 'x'], backend()).code === 2 && run(['prune', '--quarantine-clear', 'y'], backend()).code === 2 && run(['prune', '--json-args', 'f'], backend()).code === 2);
  const hsrc = fs.readFileSync(path.join(REPO, 'harness/desk-hook.js'), 'utf8');
  t('AC-13 the hook has no unlink/rm call', !/\.(unlink|unlinkSync|rm|rmSync|rmdir|rmdirSync)\s*\(/.test(hsrc));

  // planted non-regular and oddly named things stay untouched; every unlink/rename/rm is in an allowed place
  wipe();
  const oldRej = plantRej(NOW - 40 * DAY);
  const symTarget = path.join(T, 'target.json'); fs.writeFileSync(symTarget, 'keep');
  const symName = rejName(NOW - 41 * DAY); fs.symlinkSync(symTarget, path.join(D.rej, symName));
  const dirName = rejName(NOW - 42 * DAY); mkdir(path.join(D.rej, dirName));
  fs.writeFileSync(path.join(D.rej, 'notes.json'), 'odd');
  fs.writeFileSync(path.join(D.rej, oldRej.replace('.json', '.txt')), 'odd2');
  mkdir(D.que); fs.symlinkSync(symTarget, path.join(D.que, '000009.json')); mkdir(path.join(D.que, '000008.json')); fs.writeFileSync(path.join(D.que, 'zzz.json'), '{bad');
  mkdir(D.qua); const qsym = rejName(NOW - 50 * DAY); fs.symlinkSync(symTarget, path.join(D.qua, qsym));
  wrapFs(true);
  let r; try { r = run(['prune'], backend()); } finally { wrapFs(false); }
  // the cache lock directory is the run's own mutex (withLock), taken and dropped by prune; it selects no data file
  const inside = (p) => [D.rej, D.que, D.qua].some((d) => path.dirname(p) === d) || p === HOOKLOG || p === SUMMARY || p === path.join(CACHE, 'lock');
  const touched = ops.reduce((a, o) => a.concat(o.slice(1)), []);
  t('AC-13 prune ran', r.code === 0, r.out);
  t('AC-13 every unlink/rename/rm is inside rejected/, queue/, quarantine/, hook.log or the summary', ops.length > 0 && touched.every(inside), JSON.stringify(ops.filter((o) => !o.slice(1).every(inside))));
  t('AC-13 only the regular old record was removed', ops.some((o) => o[0] === 'unlink' && o[1] === path.join(D.rej, oldRej)));
  t('AC-13 symlinks, directories and odd names untouched (lstat)', fs.lstatSync(path.join(D.rej, symName)).isSymbolicLink() && fs.lstatSync(path.join(D.rej, dirName)).isDirectory() && fs.existsSync(path.join(D.rej, 'notes.json')) && fs.existsSync(path.join(D.rej, oldRej.replace('.json', '.txt'))) && fs.lstatSync(path.join(D.que, '000009.json')).isSymbolicLink() && fs.lstatSync(path.join(D.que, '000008.json')).isDirectory() && fs.existsSync(path.join(D.que, 'zzz.json')) && fs.lstatSync(path.join(D.qua, qsym)).isSymbolicLink() && fs.readFileSync(symTarget, 'utf8') === 'keep');
}

// ===== AC-15 =====
wipe();
{
  const PR = path.join(T, 'projects'); mkdir(PR);
  const SCR = path.join(T, 'scratch'); const SP = path.join(SCR, 'sp'); mkdir(SP);
  let calls = [];
  const fake = (argv, o) => { calls.push({ argv, unit: o.hookUnit }); return { code: 0, out: 'S-1 open' }; };
  const hp = (report, unit) => ({ cwd: PROJ, agent_type: unit || 'qa-engineer', session_id: 's1', agent_id: 'a1', last_assistant_message: report, scratchpad_dir: SP });
  const O = { run: fake, scratchRoots: [SCR], projectsRoot: PR };
  const recs = () => ls(D.rej).map((n) => JSON.parse(fs.readFileSync(path.join(D.rej, n), 'utf8')));
  const reset = () => { calls = []; fs.rmSync(D.rej, { recursive: true, force: true }); };

  reset();
  let s = H.handle(hp('DESK\ncomment S-1 first\ncomment S-1 /Users/x/y\ncomment S-1 third'), O);
  const rs = recs();
  t('AC-15 of 3 lines, line 2 is rejected path_in_payload; lines 1 and 3 are sent', calls.length === 2 && calls[0].argv.join('|') === 'comment|S-1|first' && calls[1].argv.join('|') === 'comment|S-1|third' && rs.length === 1 && rs[0].code === 'path_in_payload', JSON.stringify(calls) + JSON.stringify(rs));
  t('AC-15 the record is {op,key,code} with no line', rs.length === 1 && JSON.stringify(Object.keys(rs[0]).sort()) === JSON.stringify(['code', 'key', 'op']), JSON.stringify(rs));
  t('AC-15 the unit sees the hint', s.hints.includes('ERR path_in_payload use a project-relative path or @<file> in the scratchpad'), JSON.stringify(s.hints));
  reset();
  H.handle(hp('DESK\n/Users/x/y foo\ncomment S-1 ' + 'sk-ant-' + 'a'.repeat(30) + ' /Users/x/y'), O);
  t('AC-15 a path as the op word: path_in_payload before op_not_allowed; secret + path: secret_in_payload', calls.length === 0 && recs().map((x) => x.code).sort().join() === 'path_in_payload,secret_in_payload' && recs().every((x) => !('line' in x)), JSON.stringify(recs()));
  reset();
  const un = os.userInfo().username;
  if (un.length >= 3 && !/^(root|admin|dev|runner|user|ubuntu|ec2-user|vagrant|guest|test|node|app)$/i.test(un)) {
    H.handle(hp('DESK\ncomment S-1 hello ' + un.toUpperCase()), O);
    t('AC-15 a username line: username_in_payload, no line', calls.length === 0 && recs().length === 1 && recs()[0].code === 'username_in_payload' && !('line' in recs()[0]), JSON.stringify(recs()));
  }
  // @<file> content with a path
  reset();
  fs.writeFileSync(path.join(SP, 'note.txt'), 'see /Users/x/y please');
  let opens = 0; const realOpen = fs.openSync;
  fs.openSync = (p, ...r) => { if (String(p).endsWith('note.txt')) opens++; return realOpen(p, ...r); };
  try { H.handle(hp('DESK\ncomment S-1 body=@note.txt', 'business-analyst'), O); } finally { fs.openSync = realOpen; }
  const rf = recs();
  t('AC-15 @<file> content with a path is rejected; the stored line shows @<file>', calls.length === 0 && rf.length === 1 && rf[0].code === 'path_in_payload' && rf[0].line === 'comment S-1 body=@<file>', JSON.stringify(rf));
  t('AC-15 one read per @ file', opens === 1, opens);
  reset();
  fs.writeFileSync(path.join(SP, 'note2.txt'), 'clean body');
  opens = 0; fs.openSync = (p, ...r) => { if (String(p).endsWith('note2.txt')) opens++; return realOpen(p, ...r); };
  try { H.handle(hp('DESK\ncomment S-1 body=@note2.txt', 'business-analyst'), O); } finally { fs.openSync = realOpen; }
  t('AC-15 the argv sent equals the scanned buffer, read once', calls.length === 1 && calls[0].argv.join('|') === 'comment|S-1|--body|clean body' && opens === 1, JSON.stringify(calls) + ' ' + opens);
  // `@<path>` of the line itself is exempt
  reset();
  fs.writeFileSync(path.join(SP, 'a.txt'), 'x');
  H.handle(hp('DESK\ncomment S-1 body=@a.txt', 'business-analyst'), O);
  t('AC-15 the @<path> token itself is exempt from the line scan', calls.length === 1 && recs().length === 0, JSON.stringify(recs()));

  // hook.log passes scanPaths
  const log = fs.existsSync(HOOKLOG) ? fs.readFileSync(HOOKLOG, 'utf8') : '';
  t('AC-15 hook.log passes scanPaths', log.length > 0 && FL.scanPaths(log, { user: os.userInfo().username, home: os.homedir() }).length === 0, log.slice(0, 200));

  // tt writes: a path or username in any arg is refused before send and before queueAdd
  wipe();
  const down = backend(); down.mode = 'unreachable';
  const w = run(['comment', 'S-1', '/Users/x/y'], down);
  t('AC-15 tt <op> /Users/x/y: exit 1 ERR path_in_payload, queue unchanged', w.code === 1 && /^ERR path_in_payload/.test(w.out) && ls(D.que).length === 0, w.code + ' ' + w.out);
  const wj = path.join(T, 'ja.json'); fs.writeFileSync(wj, JSON.stringify({ body: 'at ~/secret/dir' }));
  const w2 = run(['comment', 'S-1', '--json-args', wj], down);
  t('AC-15 tt --json-args content with a path: refused', w2.code === 1 && /^ERR path_in_payload/.test(w2.out) && ls(D.que).length === 0, w2.out);
  const af = path.join(T, 'at.txt'); fs.writeFileSync(af, 'C:\\Users\\x\\y');
  const w3 = run(['comment', 'S-1', '@' + af], down);
  t('AC-15 tt @file content with a path: refused', w3.code === 1 && /^ERR path_in_payload/.test(w3.out) && ls(D.que).length === 0, w3.out);
  if (os.userInfo().username.length >= 3 && !/^(root|admin|dev|runner|user|ubuntu|ec2-user|vagrant|guest|test|node|app)$/i.test(os.userInfo().username)) {
    const w4 = run(['comment', 'S-1', 'hi ' + os.userInfo().username], down);
    t('AC-15 tt username: exit 1 ERR username_in_payload', w4.code === 1 && /^ERR username_in_payload/.test(w4.out) && ls(D.que).length === 0, w4.out);
  }
  const ok = run(['comment', 'S-1', 'plain text'], down);
  t('AC-15 a clean write still queues when the backend is down', ok.code === 3 && ls(D.que).length === 1, ok.out);

  // prune rewrites a planted record with a path
  wipe();
  const planted = plantRej(NOW - DAY, { op: 'comment', key: 'S-1', code: 'bad_line', line: 'comment S-1 /Users/x/y' });
  const clean = plantRej(NOW - 2 * DAY);
  const pr = run(['prune'], backend());
  const pj = JSON.parse(fs.readFileSync(path.join(D.rej, planted), 'utf8'));
  t('AC-15 prune rewrites a planted record: no line, key ?, sanitized=1', pr.out === 'prune rejected=0 quarantined=0 expired=0 sanitized=1' && !('line' in pj) && pj.key === '?' && pj.op === 'comment' && pj.code === 'bad_line', pr.out + JSON.stringify(pj));
  t('AC-15 a record without a hit is unchanged', JSON.parse(fs.readFileSync(path.join(D.rej, clean), 'utf8')).line === 'comment S-1 hi');
}

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
