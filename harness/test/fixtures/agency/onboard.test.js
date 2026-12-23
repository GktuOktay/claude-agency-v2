'use strict';
// harness/test/fixtures/agency/onboard.test.js: spec 0042 AC-7 to AC-10 (F1-T4).
// Prints "ok  <name>" / "FAIL <name>"; run by harness/test/agency.sh. Temporary HOME and temporary git projects only,
// the real installer, answers typed through a pty (pty-seq.py); no environment variable answers a prompt.
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const CP = require('child_process');
const execFileSync = CP.execFileSync;
// Own spawn wrapper (QA-R2-02): own session (detached) and never inherited stdio, so a child cannot reach a real terminal.
const spawnSync = (cmd, args, o) => { const x = Object.assign({}, o || {}, { detached: true }); if (!x.stdio) { x.stdio = [x.input !== undefined ? 'pipe' : 'ignore', 'pipe', 'pipe']; } else x.stdio = x.stdio.map((v) => (v === 'inherit' ? 'ignore' : v)); return CP.spawnSync(cmd, args, x); };

const REPO = path.resolve(__dirname, '..', '..', '..', '..');
const AGENCY = path.join(REPO, 'harness', 'bin', 'agency.js');
const C = require(path.join(REPO, 'harness', 'bin', 'agency-config.js'));
const FLOOR = require(path.join(REPO, 'harness', 'agency-floor.js'));
const PTYSEQ = path.join(REPO, 'harness', 'test', 'fixtures', 'penpot', 'pty-seq.py');
const PTYRUN = path.join(__dirname, 'pty-run.py');
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'onboard-test-'));
process.on('exit', () => fs.rmSync(T, { recursive: true, force: true }));

let fails = 0;
const say = (okv, name, why) => { if (okv) console.log('ok    ' + name); else { fails++; console.log('FAIL  ' + name + (why ? ' (' + String(why).slice(0, 400) + ')' : '')); } };
let n = 0;
const mk = (p) => { const d = path.join(T, p + '-' + (++n)); fs.mkdirSync(d, { recursive: true }); return d; };
const cleanEnv = (home) => Object.assign({}, process.env, { HOME: home, COMPANY_TEST_MODE: '', AGENCY_TEST_TTY: '' });
const GIT = ['-c', 'core.fsmonitor=', '-c', 'core.hooksPath=/dev/null'];
const mkHome = () => { const h = mk('home'); if (fs.realpathSync(h) === fs.realpathSync(os.homedir())) throw new Error('HOME must be a fresh temp dir'); return h; };
const mkProj = (name) => { const d = path.join(mk('proj'), name || 'proj'); fs.mkdirSync(d); execFileSync('git', [...GIT, 'init', '-q', d]); return d; };
const profFile = (home) => path.join(home, '.config', 'agency', 'user-profile.yml');
const putProfile = (home) => { const d = path.dirname(profFile(home)); fs.mkdirSync(d, { recursive: true, mode: 0o700 }); fs.writeFileSync(profFile(home), 'schema: 1\nmode: balanced\nplan: api\n', { mode: 0o600 }); };
const cfgOf = (d) => path.join(d, '.agency', 'project.yml');
const putCfg = (d, text) => { fs.mkdirSync(path.join(d, '.agency'), { recursive: true }); fs.writeFileSync(cfgOf(d), text); };
const defCfg = (d, a) => C.buildInit(a || {}, REPO, { acceptAll: !a, repo: path.basename(d) });

const seq = (home, dir, script, extra) => spawnSync('python3', [PTYSEQ, JSON.stringify(script), 'node', AGENCY, 'onboard', ...(extra || [dir])], { encoding: 'utf8', detached: true, cwd: T, env: cleanEnv(home) });
const noTty = (home, dir) => spawnSync('python3', [PTYRUN, 'none', 'node', AGENCY, 'onboard', dir], { encoding: 'utf8', detached: true, cwd: T, env: cleanEnv(home) });
const plain = (home, dir) => spawnSync('node', [AGENCY, 'onboard', dir], { encoding: 'utf8', detached: true, cwd: T, env: cleanEnv(home), stdio: ['ignore', 'pipe', 'pipe'] });
const out = (r) => (r.stdout || '') + (r.stderr || '');
const lastLine = (s) => s.split('\n').map((x) => x.trim()).filter(Boolean).pop();

const FIRST = [['Plan (', 'pro'], ['Mode (', 'economic'], ['Accept all defaults? [Y/n]', ''], ['Apply? [y/N]', 'y']];
const SECOND = [['Keep the current config? [Y/n]', ''], ['Continue? [y/N]', 'y']];

// path -> kind or content hash; symlinks are recorded, never followed; .git only through info/exclude
function snap(root) {
  const m = new Map();
  const walk = (d) => {
    let names = [];
    try { names = fs.readdirSync(d); } catch (e) { return; }
    for (const nme of names) {
      const p = path.join(d, nme);
      if (p.startsWith(path.join(root, '.git') + path.sep) && p !== path.join(root, '.git', 'info') && p !== path.join(root, '.git', 'info', 'exclude')) continue;
      const st = fs.lstatSync(p);
      if (st.isSymbolicLink()) m.set(p, 'l:' + fs.readlinkSync(p));
      else if (st.isDirectory()) { m.set(p, 'd'); walk(p); } else m.set(p, 'f:' + crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex'));
    }
  };
  walk(root);
  return m;
}
const changed = (a, b) => [...b.keys()].filter((k) => a.get(k) !== b.get(k)).concat([...a.keys()].filter((k) => !b.has(k))).sort();
const same = (a, b) => changed(a, b).length === 0;
const read = (f) => fs.readFileSync(f, 'utf8');

function onboardFresh(name) {
  const home = mkHome(); const dir = mkProj(name);
  const r = seq(home, dir, FIRST);
  return { home, dir, r };
}

// ------------------------------------------------------------------ AC-7
function ac7() {
  const home = mkHome(); const dir = mkProj();
  const before = new Map([...snap(home), ...snap(dir)]);
  const r = seq(home, dir, FIRST);
  const o = out(r);
  const after = new Map([...snap(home), ...snap(dir)]);
  say(r.status === 0, 'AC-7 first onboard exits 0', r.status + ' ' + o.slice(-300));
  say(lastLine(o) === 'onboard: done', 'AC-7 last line is onboard: done', lastLine(o));
  const pre = o.slice(0, o.indexOf('Apply? [y/N]'));
  say(/Profile: .*mode=economic plan=pro/.test(pre), 'AC-7 profile line shown before the question');
  say(/^\+ schema: 1$/m.test(pre) && pre.includes('Changes to '), 'AC-7 config diff shown before the question');
  const shown = [...pre.matchAll(/^ {2}target: (.+)$/gm)].map((m) => m[1]).sort();
  const diff = changed(before, after);
  say(shown.length > 5 && JSON.stringify(shown) === JSON.stringify(diff), 'AC-7 paths created or changed equal the targets shown', 'shown ' + shown.length + ' changed ' + diff.length + ' only-shown ' + shown.filter((x) => !diff.includes(x)).slice(0, 3) + ' only-changed ' + diff.filter((x) => !shown.includes(x)).slice(0, 3));
  let valid = true;
  try { C.validateFile(cfgOf(dir), REPO); } catch (e) { valid = false; }
  say(valid, 'AC-7 a valid .agency/project.yml exists');
  say(fs.existsSync(profFile(home)) && (fs.statSync(profFile(home)).mode & 0o777) === 0o600 && (fs.statSync(path.dirname(profFile(home))).mode & 0o777) === 0o700, 'AC-7 profile written 600 in a 700 directory');
  say(fs.existsSync(path.join(dir, '.claude', 'settings.json')), 'AC-7 hook settings exist');
  const agents = fs.existsSync(path.join(dir, '.claude', 'agents')) ? fs.readdirSync(path.join(dir, '.claude', 'agents')) : [];
  say(agents.length > 0 && fs.lstatSync(path.join(dir, '.claude', 'agents', agents[0])).isSymbolicLink(), 'AC-7 unit links exist');
  say(/hooks: present\n+onboard: done/.test(o), 'AC-7 hooks: present before onboard: done');
}

// ------------------------------------------------------------------ AC-8
function ac8() {
  const { home, dir } = onboardFresh();
  const cfg = read(cfgOf(dir));
  const r = seq(home, dir, SECOND);
  const o = out(r);
  say(r.status === 0 && !o.includes('Plan (') && !o.includes('Mode ('), 'AC-8 second onboard asks no plan or mode', r.status);
  say(read(cfgOf(dir)) === cfg, 'AC-8 config byte-identical');
  say(/hooks: present\n+onboard: done\s*$/.test(o), 'AC-8 last lines hooks: present, onboard: done', o.slice(-200));

  // other hook commands
  const f = path.join(dir, '.claude', 'settings.json');
  const j = JSON.parse(read(f));
  j.hooks.Notification.push({ hooks: [{ type: 'command', command: 'echo other' }] });
  fs.writeFileSync(f, JSON.stringify(j, null, 2));
  const r2 = seq(home, dir, SECOND);
  say(r2.status === 0 && /hooks: present, 1 other\n+onboard: done/.test(out(r2)), 'AC-8 other hook commands give hooks: present, 1 other', out(r2).slice(-200));

  // merge by hand
  const cases = {
    'guard under another matcher': (jj) => { jj.hooks.PreToolUse.find((g) => g.matcher === 'Bash').matcher = 'Edit'; },
    'gate without || exit 2': (jj) => { const g = jj.hooks.PreToolUse.find((x) => /gate\.js/.test(x.hooks[0].command)); g.hooks[0].command = g.hooks[0].command.replace(' || exit 2', ''); },
    'no ~/.config/agency denies': (jj) => { jj.permissions.deny = jj.permissions.deny.filter((x) => !x.includes('~/.config/agency')); },
    'disableAllHooks in settings.local.json': null,
  };
  for (const [name, mut] of Object.entries(cases)) {
    const x = onboardFresh();
    const sf = path.join(x.dir, '.claude', 'settings.json');
    if (mut) { const jj = JSON.parse(read(sf)); mut(jj); fs.writeFileSync(sf, JSON.stringify(jj, null, 2)); } else fs.writeFileSync(path.join(x.dir, '.claude', 'settings.local.json'), '{"disableAllHooks": true}\n');
    const c0 = read(cfgOf(x.dir));
    const rr = seq(x.home, x.dir, SECOND);
    say(rr.status === 1 && lastLine(out(rr)) === 'hooks: merge by hand' && read(cfgOf(x.dir)) === c0, 'AC-8 merge by hand, exit 1: ' + name, rr.status + ' ' + out(rr).slice(-200));
  }

  // n at the first question offers the stored answers as defaults
  const h2 = mkHome(); putProfile(h2); const d2 = mkProj();
  putCfg(d2, defCfg(d2, { lang: 'tr' }));
  const c2 = read(cfgOf(d2));
  const ob = C.loadOnboarding(REPO);
  const script = [['Keep the current config? [Y/n]', 'n']].concat(C.ONBOARDING_IDS.map((id) => [ob[id].prompt, ''])).concat([['Continue? [y/N]', 'n']]); // Enter on every stored default changes nothing: the summary and `Continue?`
  const r3 = seq(h2, d2, script);
  say(r3.status === 1 && /\) \[tr\]: /.test(out(r3)) && read(cfgOf(d2)) === c2, 'AC-8 n at the first question offers stored answers as defaults', r3.status + ' ' + out(r3).slice(0, 300));

  // hand-edited configs are kept without the question
  const core = C.loadCore(REPO);
  const nonGate = [...core.units].sort().find((u) => !FLOOR.VERIFYING_UNITS.includes(u));
  const edits = { 'envelope.add set by hand': '', 'a non-gate unit on haiku': '' };
  edits['envelope.add set by hand'] = 'envelope:\n  add: [dependency_add]\n';
  edits['a non-gate unit on haiku'] = 'models:\n  ' + nonGate + ': haiku\n';
  for (const [name, extra] of Object.entries(edits)) {
    const h = mkHome(); putProfile(h); const d = mkProj();
    const text = defCfg(d, {}).replace(/design:[\s\S]*$/, '') + extra + 'design:\n  tool: none\n';
    putCfg(d, text);
    let valid = true; try { C.validateFile(cfgOf(d), REPO); } catch (e) { valid = false; }
    const rr = seq(h, d, [['Continue? [y/N]', 'y']]);
    const oo = out(rr);
    say(valid && rr.status === 0 && oo.includes('config: kept (hand-edited)') && !oo.includes('Keep the current config?') && read(cfgOf(d)) === text, 'AC-8 ' + name + ': config: kept (hand-edited), byte-identical', valid + ' ' + rr.status + ' ' + oo.slice(-300));
  }
}

// ------------------------------------------------------------------ AC-9
function ac9() {
  let home = mkHome(); let dir = mkProj();
  let before = new Map([...snap(home), ...snap(dir)]);
  let r = noTty(home, dir);
  say(r.status === 3 && out(r).includes('REFUSED: needs your terminal') && same(before, new Map([...snap(home), ...snap(dir)])), 'AC-9 no terminal exits 3, nothing written', r.status + ' ' + out(r));

  before = new Map([...snap(home), ...snap(dir)]);
  r = seq(home, dir, [['Plan (', 'pro'], ['Mode (', 'economic'], ['Accept all defaults? [Y/n]', ''], ['Apply? [y/N]', 'n']]);
  say(r.status === 1 && same(before, new Map([...snap(home), ...snap(dir)])), 'AC-9 n at the final question exits 1, nothing written, no installer', r.status);

  r = seq(home, dir, [['Plan (', 'x1'], ['Plan (', 'x2'], ['Plan (', 'x3']]);
  say(r.status === 1 && out(r).includes('too many invalid answers') && same(before, new Map([...snap(home), ...snap(dir)])), 'AC-9 a third invalid answer exits 1, nothing written', r.status + ' ' + out(r).slice(-200));

  // other content in .claude/settings.json
  home = mkHome(); dir = mkProj();
  fs.mkdirSync(path.join(dir, '.claude'));
  const other = '{"permissions":{"allow":["Bash(ls)"]}}\n';
  fs.writeFileSync(path.join(dir, '.claude', 'settings.json'), other);
  r = seq(home, dir, FIRST);
  const o = out(r);
  say(r.status === 1 && read(path.join(dir, '.claude', 'settings.json')) === other && fs.existsSync(cfgOf(dir)) && o.includes('merge the hooks by hand') && lastLine(o) === 'hooks: merge by hand', 'AC-9 other settings: config written, file byte-identical, merge list shown, merge by hand', r.status + ' ' + o.slice(-300));

  // .claude is a regular file
  home = mkHome(); dir = mkProj();
  fs.writeFileSync(path.join(dir, '.claude'), 'x');
  r = seq(home, dir, FIRST);
  say(r.status === 1 && lastLine(out(r)) === 'hooks: failed', 'AC-9 a regular file named .claude: hooks: failed, exit 1', r.status + ' ' + out(r).slice(-200));

  // space and ; in the directory name
  home = mkHome(); dir = mkProj('my proj;x y');
  r = seq(home, dir, FIRST);
  say(r.status === 0 && fs.existsSync(cfgOf(dir)) && fs.existsSync(path.join(dir, '.claude', 'settings.json')) && fs.readdirSync(path.dirname(dir)).length === 1, 'AC-9 a name with a space and ; reaches the installer as one argument', r.status + ' ' + fs.readdirSync(path.dirname(dir)));
}

// ------------------------------------------------------------------ AC-10
function ac10() {
  let home = mkHome();
  const ctl = path.join(mk('ctl'), 'a\x01b');
  let r = plain(home, ctl);
  say(r.status === 1 && !fs.existsSync(ctl), 'AC-10 control character in <dir>: exit 1, nothing written', r.status);

  const victimDir = () => mk('victim');
  const cases = {
    '.agency': (d) => { fs.symlinkSync(victimDir(), path.join(d, '.agency')); },
    'project.yml': (d) => { fs.mkdirSync(path.join(d, '.agency')); const v = path.join(victimDir(), 'v.yml'); fs.writeFileSync(v, 'victim\n'); fs.symlinkSync(v, cfgOf(d)); },
    '.claude': (d) => { fs.symlinkSync(victimDir(), path.join(d, '.claude')); },
    'settings.json': (d) => { fs.mkdirSync(path.join(d, '.claude')); const v = path.join(victimDir(), 'v.json'); fs.writeFileSync(v, '{}\n'); fs.symlinkSync(v, path.join(d, '.claude', 'settings.json')); },
    'settings.local.json': (d) => { fs.mkdirSync(path.join(d, '.claude')); const v = path.join(victimDir(), 'v.json'); fs.writeFileSync(v, '{}\n'); fs.symlinkSync(v, path.join(d, '.claude', 'settings.local.json')); },
  };
  for (const [name, setup] of Object.entries(cases)) {
    home = mkHome(); const d = mkProj();
    setup(d);
    const before = new Map([...snap(home), ...snap(d), ...snap(T)]);
    r = plain(home, d);
    say(r.status === 1 && same(before, new Map([...snap(home), ...snap(d), ...snap(T)])) && !out(r).includes('REFUSED'), 'AC-10 symlinked ' + name + ': exit 1 before any question, nothing written', r.status + ' ' + out(r));
  }

  home = mkHome(); let d = mkProj();
  putCfg(d, 'schema: 1\nbogus_key_xyz: 1\n');
  const before = new Map([...snap(home), ...snap(d)]);
  r = plain(home, d);
  say(r.status === 1 && !out(r).includes('bogus_key_xyz') && same(before, new Map([...snap(home), ...snap(d)])), 'AC-10 invalid config: exit 1, text not printed, nothing written', r.status + ' ' + out(r));

  // a symlink at project.yml.tmp-<pid> is not followed by apply (module call with a test opener, as agency-config.js allows)
  d = mkProj();
  const draftDir = mk('draft');
  const draft = path.join(draftDir, 'project.yml');
  fs.writeFileSync(draft, defCfg(d, {}));
  fs.mkdirSync(path.join(d, '.agency'));
  const victim = path.join(mk('victim'), 'v.yml');
  fs.writeFileSync(victim, 'victim\n');
  fs.symlinkSync(victim, cfgOf(d) + '.tmp-' + process.pid);
  const ans = path.join(mk('ans'), 'y.txt');
  fs.writeFileSync(ans, 'y\n');
  const logs = []; const orig = console.log; console.log = (...a) => logs.push(a.join(' '));
  let rc;
  try { rc = C.cmdApply(draft, cfgOf(d), REPO, () => ({ r: fs.openSync(ans, 'r'), w: fs.openSync('/dev/null', 'w') })); } finally { console.log = orig; }
  say(rc === 1 && read(victim) === 'victim\n' && !fs.existsSync(cfgOf(d)), 'AC-10 apply does not follow a symlink at project.yml.tmp-<pid>', rc + ' ' + logs.join('|'));

  // .agency swapped for a symlink while waiting at the final question
  home = mkHome(); d = mkProj();
  const vd = mk('swapvictim');
  const swapPy = path.join(mk('py'), 'swap.py');
  fs.writeFileSync(swapPy, [
    'import json, os, pty, select, sys, time',
    'script, link, victim, cmd = json.loads(sys.argv[1]), sys.argv[2], sys.argv[3], sys.argv[4:]',
    'pid, fd = pty.fork()',
    'if pid == 0: os.execvp(cmd[0], cmd)',
    'buf = b""; pos = 0; step = 0',
    'while True:',
    '    try:',
    '        ready, _, _ = select.select([fd], [], [], 20)',
    '        if not ready: os.kill(pid, 9); break',
    '        data = os.read(fd, 4096)',
    '    except OSError: break',
    '    if not data: break',
    '    buf += data',
    '    if step < len(script):',
    '        pat = script[step][0].encode(); i = buf.find(pat, pos)',
    '        if i >= 0:',
    '            pos = i + len(pat); time.sleep(0.4)',
    '            if step == len(script) - 1: os.symlink(victim, link)',
    '            os.write(fd, script[step][1].encode() + b"\\n"); step += 1',
    '_, st = os.waitpid(pid, 0)',
    'sys.stdout.write(buf.decode("utf8", "replace"))',
    'sys.exit(os.waitstatus_to_exitcode(st))',
  ].join('\n') + '\n');
  r = spawnSync('python3', [swapPy, JSON.stringify(FIRST), path.join(d, '.agency'), vd, 'node', AGENCY, 'onboard', d], { encoding: 'utf8', detached: true, cwd: T, env: cleanEnv(home) });
  say(r.status === 1 && fs.readdirSync(vd).length === 0 && !fs.existsSync(profFile(home)), 'AC-10 .agency swapped for a symlink at the final question: exit 1, target untouched', r.status + ' ' + fs.readdirSync(vd) + ' ' + out(r).slice(-200));

  // core.fsmonitor must not run
  home = mkHome(); d = mkProj();
  const marker = path.join(mk('marker'), 'ran');
  execFileSync('git', ['-C', d, 'config', 'core.fsmonitor', 'touch ' + marker]);
  r = seq(home, d, FIRST);
  say(r.status === 0 && !fs.existsSync(marker), 'AC-10 core.fsmonitor in the project does not run during a full onboard', r.status + ' ' + fs.existsSync(marker));
}

// ------------------------------------------------------------------ S-03 (appsec r1): the exclude file is the common dir's
function acExclude() {
  const shownOf = (r) => { const o = out(r); const pre = o.slice(0, o.indexOf('Apply? [y/N]')); return [...pre.matchAll(/^ {2}target: (.+)$/gm)].map((m) => m[1]); };
  const hasPat = (f) => fs.existsSync(f) && /\/\.claude\/agents\//.test(read(f));
  // a linked worktree: .git is a file; the exclude lives in the main repo's .git/info
  let home = mkHome(); const main = mkProj('main');
  const G = (...a) => execFileSync('git', [...GIT, '-C', main, '-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { stdio: 'ignore' });
  fs.writeFileSync(path.join(main, 'f.txt'), 'x\n'); G('add', 'f.txt'); G('commit', '-q', '-m', 'init');
  const wt = path.join(mk('wt'), 'wt'); G('worktree', 'add', '-q', wt);
  const commonEx = path.join(fs.realpathSync(main), '.git', 'info', 'exclude');
  let r = seq(home, wt, FIRST);
  const shown = shownOf(r).map((x) => { try { return fs.realpathSync(x); } catch (e) { return x; } });
  say(r.status === 0 && shown.includes(commonEx) && !shown.some((x) => x.includes(path.join('wt', '.git'))), 'S-03 linked worktree: the exclude target shown is the main repo common-dir file', r.status + ' ' + shownOf(r).filter((x) => /exclude|\.git/.test(x)));
  say(hasPat(commonEx), 'S-03 linked worktree: the exclude lines were written to the common-dir file');
  // a subfolder of a repo
  home = mkHome(); const top = mkProj('top'); const sub = path.join(top, 'sub'); fs.mkdirSync(sub);
  r = seq(home, sub, FIRST);
  const topEx = path.join(fs.realpathSync(top), '.git', 'info', 'exclude');
  const sh2 = shownOf(r).map((x) => { try { return fs.realpathSync(x); } catch (e) { return x; } });
  say(r.status === 0 && sh2.includes(topEx) && hasPat(topEx), 'S-03 subfolder of a repo: the exclude target is the repo file, shown and written', r.status + ' ' + shownOf(r).filter((x) => /exclude|\.git/.test(x)));
}

// ------------------------------------------------------------------ spec 0046: every change is listed before the yes
const OLD_SS = 'node "' + REPO + '/harness/session-start.js"';
const setFile = (d) => path.join(d, '.claude', 'settings.json');
const exOf = (d) => path.join(d, '.git', 'info', 'exclude');
const editSet = (d, mut) => { const j = JSON.parse(read(setFile(d))); mut(j); fs.writeFileSync(setFile(d), JSON.stringify(j, null, 2)); };
const addSS = (cmd) => (j) => { j.hooks.SessionStart = (j.hooks.SessionStart || []).concat([{ hooks: [{ type: 'command', command: cmd }] }]); };
const both = (x) => new Map([...snap(x.home), ...snap(x.dir)]);
const preOf = (o) => o.slice(0, o.search(/(Apply|Continue)\? \[y\/N\]/));
const listedBy = (o, verb) => [...preOf(o).matchAll(new RegExp('^ {2}' + verb + ': (.+)$', 'gm'))].map((m) => m[1]).sort();
const listed = (o) => listedBy(o, 'target').concat(listedBy(o, 'remove')).sort();
const shownAs = (p) => p.replace(/agency-bak-\d{8}T\d{6}Z/, 'agency-bak-<time>');
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const vs = (a, b) => 'only-shown ' + a.filter((x) => !b.includes(x)).slice(0, 3) + ' only-changed ' + b.filter((x) => !a.includes(x)).slice(0, 3);
const run = (x, script) => { const before = both(x); const r = seq(x.home, x.dir, script || SECOND); const after = both(x); return { r, o: out(r), before, after, diff: changed(before, after) }; };
const KEPT = [['Continue? [y/N]', 'y']]; // a hand-edited config is kept without the first question

// narrow the unit list: disable one non-gate unit that has a link
function narrow(d) {
  const text = read(cfgOf(d));
  for (const u of C.effectiveOf(cfgOf(d), 'project', REPO).units) {
    if (FLOOR.VERIFYING_UNITS.includes(u) || FLOOR.CORE_UNITS.includes(u) || !fs.existsSync(path.join(d, '.claude', 'agents', u + '.md'))) continue;
    let next;
    if (/^ {2}disable: \[/m.test(text)) next = text.replace(/^( {2}disable: \[)/m, '$1' + u + ', ');
    else if (/^units:$/m.test(text)) next = text.replace(/^units:$/m, 'units:\n  disable: [' + u + ']');
    else next = text.replace(/^design:$/m, 'units:\n  disable: [' + u + ']\ndesign:');
    fs.writeFileSync(cfgOf(d), next);
    try { C.validateFile(cfgOf(d), REPO); return u; } catch (e) { fs.writeFileSync(cfgOf(d), text); }
  }
  throw new Error('no unit can be disabled');
}

function cb1() {
  let x = onboardFresh(); editSet(x.dir, addSS(OLD_SS));
  let v = run(x);
  let s = listed(v.o); let d = v.diff.map(shownAs).sort();
  say(v.r.status === 0 && s.length === 2 && s.includes(setFile(x.dir)) && s.includes(setFile(x.dir) + '.agency-bak-<time>') && eq(s, d), 'CB-1 old SessionStart entry: settings and backup listed, equal the diff', v.r.status + ' ' + vs(s, d));

  x = onboardFresh(); editSet(x.dir, addSS(OLD_SS + ' --x'));
  v = run(x);
  say(v.r.status === 0 && preOf(v.o).includes('Installer targets:') && !listed(v.o).some((p) => p.startsWith(setFile(x.dir))) && v.diff.length === 0, 'CB-1 another SessionStart command: no settings or backup line', v.r.status + ' ' + listed(v.o) + ' ' + v.diff);

  x = onboardFresh(); editSet(x.dir, (j) => { addSS(OLD_SS)(j); j.permissions.deny = j.permissions.deny.filter((e) => e !== 'Read(~/.config/agency/**)'); });
  v = run(x);
  s = listed(v.o); d = v.diff.map(shownAs).sort();
  say(v.r.status === 1 && lastLine(v.o) === 'hooks: merge by hand' && s.length === 2 && eq(s, d), 'CB-1 state other with the old entry: the same two lines, merge by hand', v.r.status + ' ' + vs(s, d) + ' ' + lastLine(v.o));
}

function cb2() {
  let x = onboardFresh();
  narrow(x.dir);
  const agents = path.join(x.dir, '.claude', 'agents');
  const away = path.join(mk('away'), 'a.md'); fs.writeFileSync(away, 'a\n');
  const ext = path.join(agents, 'ext.md'); fs.symlinkSync(away, ext);
  const reg = path.join(agents, 'mine.md'); fs.writeFileSync(reg, 'm\n');
  const evil = path.join(agents, 'a b\nc\x1bd\u202ee.md'); fs.symlinkSync(REPO + '/.claude/agents/none.md', evil);
  const shownName = path.join(agents, 'a?b?c?d?e.md');
  let v = run(x, KEPT);
  const form = (p) => (p === evil ? shownName : p);
  let s = listed(v.o); let d = v.diff.map(form).sort();
  say(v.r.status === 0 && eq(s, d), 'CB-2 narrowed units: target and remove paths equal the diff', v.r.status + ' ' + vs(s, d));
  const gone = [...v.before.keys()].filter((k) => !v.after.has(k)).map(form).sort();
  const rm = listedBy(v.o, 'remove');
  say(rm.length > 0 && eq(rm, gone), 'CB-2 remove paths equal the paths that disappeared', vs(rm, gone));
  say(rm.includes(shownName) && !/[\x1b\u202e]/.test(preOf(v.o).split('Installer targets:')[1] || ''), 'CB-2 a link name with newline, ESC, U+202E and space is printed with ?', rm);
  say(rm.length > 0 && !rm.includes(ext) && !rm.includes(reg) && v.after.has(ext) && v.after.has(reg), 'CB-2 an outside link and a regular file are not listed and stay', rm);
  say(v.diff.includes(exOf(x.dir)) && listedBy(v.o, 'target').includes(exOf(x.dir)), 'CB-3 a changed exclude file has a target line', listedBy(v.o, 'target'));
  v = run(x, KEPT);
  say(v.r.status === 0 && preOf(v.o).includes('Installer targets:') && listed(v.o).length === 0 && v.diff.length === 0, 'CB-3 nothing to change: no exclude line and no other line', v.r.status + ' ' + listed(v.o));

  x = onboardFresh();
  editSet(x.dir, (j) => { addSS(OLD_SS)(j); j.hooks.PreToolUse.find((g) => g.matcher === 'Bash').matcher = 'Edit'; });
  narrow(x.dir);
  v = run(x, KEPT);
  s = listed(v.o); d = v.diff.map(shownAs).sort();
  say(v.r.status === 1 && lastLine(v.o) === 'hooks: merge by hand' && listedBy(v.o, 'remove').length > 0 && eq(s, d), 'CB-2 state other: target and remove paths equal the diff', v.r.status + ' ' + vs(s, d));

  // a project under a parent directory whose name holds U+202E: every target: path is cleaned
  const home = mkHome(); const dir = path.join(mk('pa\u202ent'), 'proj'); fs.mkdirSync(dir); execFileSync('git', [...GIT, 'init', '-q', dir]);
  const r = seq(home, dir, FIRST);
  const t = listedBy(out(r), 'target');
  say(r.status === 0 && t.some((p) => p.includes('pa?nt')) && !t.some((p) => p.includes('\u202e')), 'CB-2 a U+202E in a target path is printed with ?', r.status + ' ' + t.slice(0, 3));
}

function cb4() {
  let x = onboardFresh();
  let v = run(x);
  say(v.r.status === 0 && v.o.includes('link: 0 link(s) made, 0 dropped') && !v.o.includes('merge the hooks by hand') && !v.o.includes('Entries of spec') && /hooks: present\s+onboard: done\s*$/.test(v.o), 'CB-4(a) present: installer lines printed without the merge list', v.r.status + ' ' + v.o.slice(-300));

  const home = mkHome(); const dir = path.join(mk('pa\u202ent'), 'proj'); fs.mkdirSync(dir); execFileSync('git', [...GIT, 'init', '-q', dir]);
  seq(home, dir, FIRST);
  const agents = path.join(dir, '.claude', 'agents'); fs.rmSync(agents, { recursive: true }); fs.writeFileSync(agents, 'x');
  let r = seq(home, dir, SECOND);
  let o = out(r); const post = o.slice(o.indexOf('Continue? [y/N]'));
  say(r.status === 1 && post.includes('EEXIST') && post.includes('pa?nt') && !post.includes('\u202e') && /hooks: present\s+onboard: links failed\s*$/.test(o), 'CB-4(b) present: a failed link step shows the installer error, links failed, exit 1', r.status + ' ' + post.slice(-300));

  x = onboardFresh();
  const unit = fs.readdirSync(path.join(x.dir, '.claude', 'agents'))[0];
  const link = path.join(x.dir, '.claude', 'agents', unit); fs.unlinkSync(link); fs.writeFileSync(link, 'mine\n');
  v = run(x);
  say(v.r.status === 0 && v.o.includes('skip .claude/agents/' + unit + ' (exists, not ours)') && listedBy(v.o, 'target').includes(exOf(x.dir)) && v.diff.includes(exOf(x.dir)) && /hooks: present\s+onboard: done\s*$/.test(v.o), 'CB-4(c) present: a skipped path is reported and the exclude file is listed', v.r.status + ' ' + listed(v.o) + ' ' + v.o.slice(-300));
}

function cb8() {
  const py = path.join(mk('py'), 'change.py');
  fs.writeFileSync(py, [
    'import json, os, pty, select, sys, time',
    'script, target, text, cmd = json.loads(sys.argv[1]), sys.argv[2], sys.argv[3], sys.argv[4:]',
    'pid, fd = pty.fork()',
    'if pid == 0: os.execvp(cmd[0], cmd)',
    'buf = b""; pos = 0; step = 0',
    'while True:',
    '    try:',
    '        ready, _, _ = select.select([fd], [], [], 20)',
    '        if not ready: os.kill(pid, 9); break',
    '        data = os.read(fd, 4096)',
    '    except OSError: break',
    '    if not data: break',
    '    buf += data',
    '    if step < len(script):',
    '        pat = script[step][0].encode(); i = buf.find(pat, pos)',
    '        if i >= 0:',
    '            pos = i + len(pat); time.sleep(0.4)',
    '            if step == len(script) - 1:',
    '                with open(target, "w") as f: f.write(text)',
    '            os.write(fd, script[step][1].encode() + b"\\n"); step += 1',
    '_, st = os.waitpid(pid, 0)',
    'sys.stdout.write(buf.decode("utf8", "replace"))',
    'sys.exit(os.waitstatus_to_exitcode(st))',
  ].join('\n') + '\n');
  const cases = {
    'the old SessionStart entry added': [setFile, (t) => { const j = JSON.parse(t); addSS(OLD_SS)(j); return JSON.stringify(j, null, 2); }],
    'project.yml edited, config kept': [cfgOf, (t) => t + '# edited\n'],
  };
  for (const [name, [fileOf, next]] of Object.entries(cases)) {
    const x = onboardFresh(); const f = fileOf(x.dir); const text = next(read(f));
    const before = both(x);
    const r = spawnSync('python3', [py, JSON.stringify(SECOND), f, text, 'node', AGENCY, 'onboard', x.dir], { encoding: 'utf8', detached: true, cwd: T, env: cleanEnv(x.home) });
    const diff = changed(before, both(x));
    say(r.status === 1 && out(r).includes('changed since shown: not applied') && eq(diff, [f]) && read(f) === text, 'CB-8 ' + name + ' after the list: not applied, nothing else changed', r.status + ' ' + diff.slice(0, 3) + ' ' + out(r).slice(-200));
  }

  // the hooks state alone changes (no list line, no config byte)
  const x = onboardFresh(); const f = path.join(x.dir, '.claude', 'settings.local.json'); const text = '{"disableAllHooks": true}\n';
  const before = both(x);
  const r = spawnSync('python3', [py, JSON.stringify(SECOND), f, text, 'node', AGENCY, 'onboard', x.dir], { encoding: 'utf8', detached: true, cwd: T, env: cleanEnv(x.home) });
  const diff = changed(before, both(x));
  say(r.status === 1 && out(r).includes('changed since shown: not applied') && eq(diff, [f]) && read(f) === text, 'CB-8 the hooks state changed after the list: not applied, nothing else changed', r.status + ' ' + diff.slice(0, 3) + ' ' + out(r).slice(-200));
}

ac7();
ac8();
ac9();
ac10();
acExclude();
cb1();
cb2();
cb4();
cb8();
process.exitCode = fails ? 1 : 0;
