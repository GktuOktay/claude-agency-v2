#!/usr/bin/env node
// harness/test/fixtures/desk/rollout.test.js: spec 0017 P-3, AC-4 (user entry), AC-5 (canary), AC-6 (core set, project links),
// AC-9 (footprint --home, undo). Temp HOME, temp CLAUDE_HOME, temp repos only; the real ~/.claude is never read or written.
// DESK_TIMING=skip leaves out the 20-run p95 case; DESK_TIMING=only runs only that case.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const cp = require('child_process');

const REPO = path.resolve(__dirname, '..', '..', '..', '..');
const IG = path.join(REPO, 'harness/bin/install-global.sh');
const IP = path.join(REPO, 'harness/bin/install-project.sh');
const FP = path.join(REPO, 'harness/bin/footprint.js');
const SOLO = fs.readFileSync(path.join(REPO, 'harness/test/fixtures/agency/ok-solo.yml'), 'utf8');
const T = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'desk-rollout-')));
process.on('exit', () => { try { fs.rmSync(T, { recursive: true, force: true }); } catch (e) { /* ignore */ } });
const HOME = path.join(T, 'home');
fs.mkdirSync(HOME, { recursive: true });
process.env.HOME = HOME; // C.cacheRoot() in this process
// 0051: decoy CLAUDE_HOME: an installer call that forgets to pass one writes here, never into the caller's
const DECOY = path.join(T, 'decoy');
fs.mkdirSync(DECOY); process.env.CLAUDE_HOME = DECOY;

const MODE = process.env.DESK_TIMING || 'all';
const FUNC = MODE !== 'only';
const TIMING = MODE !== 'skip';
let pass = 0; let fail = 0;
function t(name, cond, extra) {
  if (cond) { pass++; console.log('ok    ' + name); } else { fail++; console.log('FAIL  ' + name + (extra !== undefined ? ' :: ' + String(extra).slice(0, 400) : '')); }
}
const GENV = { GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t' };
const git = (cwd, args) => cp.spawnSync('git', args, { cwd, encoding: 'utf8', env: Object.assign({}, process.env, GENV) });
const sh = (script, args, env) => cp.spawnSync('sh', [script].concat(args || []), { encoding: 'utf8', env: Object.assign({}, process.env, { HOME }, env || {}) });
const readJ = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const ls = (d) => { try { return fs.readdirSync(d).sort(); } catch (e) { return []; } };
const mode = (f) => (fs.statSync(f).mode & 0o777).toString(8);
let n = 0;
const mk = (name) => { const d = path.join(T, name + (++n)); fs.mkdirSync(d, { recursive: true }); return d; };
function mkrepo(files) {
  const d = mk('repo');
  git(d, ['init', '-q']);
  for (const f of Object.keys(files || {})) { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), files[f]); }
  git(d, ['add', '-A']); git(d, ['commit', '-q', '-m', 'init', '--allow-empty']);
  return fs.realpathSync(d);
}
const mainOf = (dir) => path.dirname(git(dir, ['rev-parse', '--path-format=absolute', '--git-common-dir']).stdout.trim());
const CMD = (main) => "/usr/bin/env -u NODE_OPTIONS -u NODE_PATH '" + process.execPath + "' '" + main + "/harness/session-start.js'";
const ssCmds = (s) => ((s.hooks && s.hooks.SessionStart) || []).flatMap((g) => (g.hooks || []).map((h) => h.command));
const MAIN = mainOf(REPO);
const OLD = { theme: 'dark', permissions: { allow: ['Read'] }, hooks: { SessionStart: [{ hooks: [{ type: 'command', command: 'echo hi' }] }], Stop: [{ hooks: [{ type: 'command', command: 'echo bye' }] }] } };

if (FUNC) {
  // ---- AC-4: user entry ---------------------------------------------------------------------------------------
  {
    const H = mk('ch'); const f = path.join(H, 'settings.json');
    const orig = JSON.stringify(OLD, null, 4) + '\n';
    fs.writeFileSync(f, orig);
    let r = sh(IG, [], { CLAUDE_HOME: H });
    t('AC-4 install exits 0', r.status === 0, r.stdout + r.stderr);
    let s = readJ(f);
    t('AC-4 exactly the section-7.2 command, other entries kept', ssCmds(s).filter((c) => c === CMD(MAIN)).length === 1 && ssCmds(s).includes('echo hi') && s.theme === 'dark' && s.hooks.Stop.length === 1, ssCmds(s).join('|'));
    const baks = ls(H).filter((x) => /^settings\.json\.agency-bak-/.test(x));
    t('AC-4 backup exists, mode 600, original bytes', baks.length === 1 && mode(path.join(H, baks[0])) === '600' && fs.readFileSync(path.join(H, baks[0]), 'utf8') === orig, baks.join(','));
    t('AC-4 settings file mode 600', mode(f) === '600', mode(f));
    const gp = path.join(HOME, '.cache', 'agency', 'git-path');
    t('AC-4 git-path file: 600, absolute git', fs.existsSync(gp) && mode(gp) === '600' && path.isAbsolute(fs.readFileSync(gp, 'utf8').trim()), fs.existsSync(gp) && fs.readFileSync(gp, 'utf8'));
    r = sh(IG, [], { CLAUDE_HOME: H });
    s = readJ(f);
    t('AC-4 second install leaves one entry', r.status === 0 && ssCmds(s).filter((c) => c === CMD(MAIN)).length === 1, ssCmds(s).join('|'));
    t('AC-4 second install writes no new backup', ls(H).filter((x) => /^settings\.json\.agency-bak-/.test(x)).length === 1);
    r = sh(IG, ['--uninstall'], { CLAUDE_HOME: H });
    t('AC-4 uninstall: exit 0, JSON-equal to the pre-install file', r.status === 0 && JSON.stringify(readJ(f)) === JSON.stringify(OLD), r.stdout + r.stderr);
    t('AC-4 uninstall: git-path removed', !fs.existsSync(gp));
    const bak = path.join(H, ls(H).filter((x) => /^settings\.json\.agency-bak-/.test(x))[0] || 'missing');
    fs.copyFileSync(bak, f);
    t('AC-9 undo row: cp of the backup restores the bytes', fs.readFileSync(f, 'utf8') === orig);
  }
  {
    // appsec S-06: a node-path change between installs must leave one entry, and uninstall must remove it
    const H = mk('chnp'); const f = path.join(H, 'settings.json');
    const oldCmd = "/usr/bin/env -u NODE_OPTIONS -u NODE_PATH '/old/node' '" + MAIN + "/harness/session-start.js'";
    fs.writeFileSync(f, JSON.stringify({ hooks: { SessionStart: [{ hooks: [{ type: 'command', command: 'echo hi' }, { type: 'command', command: oldCmd }] }] } }));
    let r = sh(IG, [], { CLAUDE_HOME: H });
    t('S-06 reinstall after a node-path change leaves one entry (the new one)', r.status === 0 && ssCmds(readJ(f)).filter((c) => /harness\/session-start\.js'$/.test(c)).join('|') === CMD(MAIN) && ssCmds(readJ(f)).includes('echo hi'), ssCmds(readJ(f)).join('|'));
    fs.writeFileSync(f, JSON.stringify({ hooks: { SessionStart: [{ hooks: [{ type: 'command', command: oldCmd }] }] } }));
    r = sh(IG, ['--uninstall'], { CLAUDE_HOME: H });
    t('S-06 uninstall removes an entry written with another node path', r.status === 0 && ssCmds(readJ(f)).length === 0, ssCmds(readJ(f)).join('|'));
  }
  for (const [label, body, link] of [['malformed JSON', '{"a":', false], ['non-object (array)', '[1]', false], ['non-object (null)', 'null', false], ['hooks not an object', '{"hooks":[]}', false], ['SessionStart not an array', '{"hooks":{"SessionStart":{}}}', false], ['symlink', JSON.stringify(OLD), true]]) {
    for (const verb of [[], ['--uninstall']]) {
      const H = mk('chbad'); const f = path.join(H, 'settings.json');
      let real = f;
      if (link) { real = path.join(H, 'real.json'); fs.writeFileSync(real, body); fs.symlinkSync(real, f); } else fs.writeFileSync(f, body);
      const r = sh(IG, verb, { CLAUDE_HOME: H });
      t('AC-4 ' + label + ' ' + (verb[0] || 'install') + ': exit 1, bytes unchanged, no backup, no links', r.status === 1 && fs.readFileSync(real, 'utf8') === body && (!link || fs.lstatSync(f).isSymbolicLink()) && !ls(H).some((x) => /agency-bak/.test(x)) && !fs.existsSync(path.join(H, 'agents')), r.status + ' ' + r.stderr);
    }
  }
  {
    // no settings file: created with the one entry, no backup
    const H = mk('chnew');
    const r = sh(IG, [], { CLAUDE_HOME: H });
    t('AC-4 no settings file: created with the entry, no backup', r.status === 0 && ssCmds(readJ(path.join(H, 'settings.json'))).join('|') === CMD(MAIN) && !ls(H).some((x) => /agency-bak/.test(x)), r.stderr);
    sh(IG, ['--uninstall'], { CLAUDE_HOME: H });
  }
  {
    // install from a linked worktree writes the main worktree path; a quote in a path refuses
    const M = mkrepo({ 'harness/bin/install-global.sh': fs.readFileSync(IG, 'utf8'), '.claude/rules/x.md': 'x\n' });
    const W = path.join(mk('wt'), 'w');
    git(M, ['worktree', 'add', '-q', '-b', 'wt', W]);
    const H = mk('chwt');
    const r = sh(path.join(W, 'harness/bin/install-global.sh'), [], { CLAUDE_HOME: H });
    t('AC-4 linked worktree: the entry names the main worktree', r.status === 0 && ssCmds(readJ(path.join(H, 'settings.json'))).join('|') === CMD(M), r.stderr + ssCmds(readJ(path.join(H, 'settings.json'))).join('|'));
    const Q = path.join(mk('q'), "a'b");
    fs.mkdirSync(path.dirname(Q), { recursive: true });
    cp.spawnSync('git', ['clone', '-q', M, Q], { env: process.env });
    const H2 = mk('chq');
    const r2 = sh(path.join(Q, 'harness/bin/install-global.sh'), [], { CLAUDE_HOME: H2 });
    t('AC-4 a quote in the main path: exit 1, nothing written', r2.status === 1 && !fs.existsSync(path.join(H2, 'settings.json')) && !fs.existsSync(path.join(H2, 'rules')), r2.status + ' ' + r2.stderr);
  }

  // ---- AC-6: core set -----------------------------------------------------------------------------------------
  const CORE = ['business-analyst', 'spec-critic', 'qa-engineer', 'appsec', 'internal-auditor', 'quality-office', 'delivery-manager', 'software-architect', 'ops-steward'];
  const skillsOf = (agent) => {
    const m = fs.readFileSync(path.join(REPO, '.claude/agents', agent + '.md'), 'utf8').match(/^---\n([\s\S]*?)\n---\n/);
    const out = []; let on = false;
    for (const l of (m ? m[1] : '').split('\n')) { if (/^skills:\s*$/.test(l)) { on = true; continue; } const x = /^\s+-\s+(\S+)\s*$/.exec(l); if (on && x) out.push(x[1]); else on = false; }
    return out;
  };
  const coreSkills = [...new Set(CORE.flatMap(skillsOf))].sort();
  const rules = ls(path.join(REPO, '.claude/rules')).filter((x) => x.endsWith('.md'));
  const HC = mk('hc'); const HF = mk('hf');
  {
    let r = sh(IG, ['--core-only'], { CLAUDE_HOME: HC });
    t('AC-6 --core-only exit 0', r.status === 0, r.stdout + r.stderr);
    t('AC-6 core agents exactly', JSON.stringify(ls(path.join(HC, 'agents'))) === JSON.stringify(CORE.map((x) => x + '.md').sort()), ls(path.join(HC, 'agents')).join(','));
    t('AC-6 core skills exactly (front-matter skills:)', coreSkills.length > 0 && JSON.stringify(ls(path.join(HC, 'skills'))) === JSON.stringify(coreSkills), ls(path.join(HC, 'skills')).join(','));
    t('AC-6 all rules linked', JSON.stringify(ls(path.join(HC, 'rules'))) === JSON.stringify(rules), ls(path.join(HC, 'rules')).join(','));
    t('AC-6 links point into the agency repo', fs.readlinkSync(path.join(HC, 'agents/appsec.md')) === path.join(REPO, '.claude/agents/appsec.md'));
    r = sh(IG, [], { CLAUDE_HOME: HF });
    t('AC-6 full install links every agent', r.status === 0 && ls(path.join(HF, 'agents')).length === ls(path.join(REPO, '.claude/agents')).filter((x) => x.endsWith('.md')).length, r.stderr);
    // core-only after full removes our non-core links
    r = sh(IG, ['--core-only'], { CLAUDE_HOME: HF });
    t('AC-6 core-only over a full install drops the non-core links', JSON.stringify(ls(path.join(HF, 'agents'))) === JSON.stringify(CORE.map((x) => x + '.md').sort()), ls(path.join(HF, 'agents')).join(','));
    sh(IG, [], { CLAUDE_HOME: HF });
  }

  // ---- 0051: the installer trial: every link and every file behind it -------------------------------------------
  {
    const linkProblems = (home, repo, expected) => {
      const out = [];
      const read = (f) => { if (fs.statSync(f).isDirectory()) fs.readdirSync(f).forEach((c) => read(path.join(f, c))); else fs.readFileSync(f); };
      for (const kind of ['agents', 'skills', 'rules']) {
        const have = ls(path.join(home, kind));
        for (const x of expected[kind]) if (!have.includes(x)) out.push('missing ' + kind + '/' + x);
        for (const x of have) {
          const p = path.join(home, kind, x);
          if (!expected[kind].includes(x)) out.push('extra ' + kind + '/' + x);
          else if (!fs.lstatSync(p).isSymbolicLink()) out.push('not a link ' + kind + '/' + x);
          else if (fs.readlinkSync(p) !== path.join(repo, '.claude', kind, x)) out.push('target ' + kind + '/' + x + ' -> ' + fs.readlinkSync(p));
          else try { read(p); } catch (e) { out.push('unreadable ' + kind + '/' + x + ' ' + e.code); }
        }
      }
      return out;
    };
    const md = (d) => ls(path.join(REPO, '.claude', d)).filter((x) => x.endsWith('.md'));
    const all = { agents: md('agents'), skills: ls(path.join(REPO, '.claude/skills')).filter((x) => fs.statSync(path.join(REPO, '.claude/skills', x)).isDirectory()), rules };
    const core = { agents: CORE.map((x) => x + '.md'), skills: coreSkills, rules };
    t('0051 expected sets from the tree are not empty', [all, core].every((e) => e.agents.length && e.skills.length && e.rules.length));
    const H0 = mk('h0');
    const r = sh(IG, [], { CLAUDE_HOME: H0 });
    let bad = linkProblems(H0, REPO, all);
    t('0051 full install into an empty home: every link and file', r.status === 0 && bad.length === 0, bad.join(', ') + r.stderr);
    bad = linkProblems(HF, REPO, all);
    t('0051 full install over a core-only home: every link and file', bad.length === 0, bad.join(', '));
    bad = linkProblems(HC, REPO, core);
    t('0051 core-only install: every link and file', bad.length === 0, bad.join(', '));

    // break cases: a copy of the installer with one link loop removed must be noticed
    const R = mkrepo({ 'harness/bin/install-global.sh': fs.readFileSync(IG, 'utf8'), '.claude/agents/a.md': 'a\n', '.claude/skills/s/SKILL.md': 's\n', '.claude/rules/r.md': 'r\n' });
    const RIG = path.join(R, 'harness/bin/install-global.sh');
    const small = { agents: ['a.md'], skills: ['s'], rules: ['r.md'] };
    const src = fs.readFileSync(RIG, 'utf8');
    const trial = () => { const H = mk('hb'); const x = sh(RIG, [], { CLAUDE_HOME: H }); return { status: x.status, bad: linkProblems(H, R, small), err: x.stderr }; };
    const good = trial();
    t('0051 unchanged installer copy: no problem', good.status === 0 && good.bad.length === 0, good.bad.join(', ') + good.err);
    for (const [kind, name] of [['agents', 'a.md'], ['skills', 's'], ['rules', 'r.md']]) {
      const cut = src.replace(new RegExp('^for [fd] in "\\$REPO"/\\.claude/' + kind + '/.*\\n', 'm'), '');
      fs.writeFileSync(RIG, cut);
      const b = trial();
      t('0051 break: without the ' + kind + ' loop the missing link is reported', cut !== src && b.status === 0 && b.bad.includes('missing ' + kind + '/' + name), b.bad.join(', ') + b.err);
    }
    fs.writeFileSync(RIG, src);
    const DECOY2 = mk('decoy2');
    process.env.CLAUDE_HOME = DECOY2;
    sh(RIG, []);
    process.env.CLAUDE_HOME = DECOY;
    t('0051 break: a call without CLAUDE_HOME fills the decoy', ls(DECOY2).length > 0);
  }

  // ---- AC-9: footprint --home, undo ---------------------------------------------------------------------------
  {
    const fp = (args) => cp.spawnSync('node', [FP].concat(args), { encoding: 'utf8' });
    const num = (r) => { const m = /Always loaded in every chat \(est\. tokens\): (\d+)/.exec(r.stdout); return m ? Number(m[1]) : -1; };
    const rc = fp(['--home', HC]); const rf = fp(['--home', HF]); const rd = fp([]);
    t('AC-9 footprint --home prints Always loaded for both installs', num(rc) > 0 && num(rf) > 0, rc.stdout + rc.stderr);
    t('AC-9 core <= full', num(rc) <= num(rf), num(rc) + ' ' + num(rf));
    t('AC-9 core < full here (non-core units exist)', num(rc) < num(rf));
    console.log('info  AC-9 totals full=' + num(rf) + ' core=' + num(rc));
    t('AC-9 full home equals the default repo measure', num(rf) === num(rd) && num(rd) > 0, num(rf) + ' ' + num(rd));
    t('AC-9 --home without a directory: exit 2', fp(['--home']).status === 2 && fp(['--home', path.join(T, 'nope')]).status === 2);
    sh(IG, ['--uninstall'], { CLAUDE_HOME: HC }); sh(IG, ['--uninstall'], { CLAUDE_HOME: HF });
    t('AC-9 --uninstall removes the links', ['agents', 'skills', 'rules'].every((d) => ls(path.join(HC, d)).length === 0 && ls(path.join(HF, d)).length === 0));
  }

  // ---- appsec S-05: symlinked .claude, agents, skills and exclude are refused -----------------------------------
  for (const which of ['.claude', '.claude/agents', '.claude/skills', 'exclude']) {
    const D = mkrepo({ '.agency/project.yml': SOLO, 'README.md': 'x\n' });
    const out = mk('s05out'); const victim = path.join(out, 'victim.txt'); fs.writeFileSync(victim, 'keep\n');
    if (which === 'exclude') { const ex = path.join(D, '.git', 'info', 'exclude'); fs.mkdirSync(path.dirname(ex), { recursive: true }); fs.rmSync(ex, { force: true }); fs.symlinkSync(victim, ex); }
    else { if (which !== '.claude') fs.mkdirSync(path.join(D, '.claude')); fs.symlinkSync(out, path.join(D, which)); }
    const r = sh(IP, [D]);
    t('S-05 symlinked ' + which + ': nothing written through the link', fs.readFileSync(victim, 'utf8') === 'keep\n' && ls(out).join() === 'victim.txt', r.stdout.slice(-200) + r.stderr + ls(out).join() + JSON.stringify(fs.readFileSync(victim, 'utf8')));
    const u = sh(IP, ['--unlink', D]);
    t('S-05 symlinked ' + which + ' --unlink: exit 0, target untouched', u.status === 0 && fs.readFileSync(victim, 'utf8') === 'keep\n' && ls(out).join() === 'victim.txt', u.stdout + u.stderr);
  }
  {
    // the git run for the exclude path is the recorded git-path binary, with the neutralising flags
    const D = mkrepo({ '.agency/project.yml': SOLO }); const log = path.join(mk('s05g'), 'log');
    const fake = path.join(path.dirname(log), 'git'); fs.writeFileSync(fake, '#!/bin/sh\necho "$@" >> ' + JSON.stringify(log) + '\nexec /usr/bin/git "$@"\n'); fs.chmodSync(fake, 0o755);
    const gp = path.join(HOME, '.cache', 'agency', 'git-path'); fs.mkdirSync(path.dirname(gp), { recursive: true, mode: 0o700 }); fs.writeFileSync(gp, fake, { mode: 0o600 });
    sh(IP, [D]);
    const seen = fs.existsSync(log) ? fs.readFileSync(log, 'utf8') : '';
    t('S-05 install-project runs the git-path binary with fsmonitor and hooksPath off', /-c core\.fsmonitor= -c core\.hooksPath=\/dev\/null /.test(seen), seen);
    fs.rmSync(gp, { force: true });
  }
  // ---- AC-6: install-project / --unlink -----------------------------------------------------------------------
  {
    const D = mkrepo({ '.agency/project.yml': SOLO, 'README.md': 'x\n' });
    const ex = path.join(D, '.git', 'info', 'exclude');
    fs.mkdirSync(path.dirname(ex), { recursive: true });
    const exOrig = '# user\n*.log\n';
    fs.writeFileSync(ex, exOrig);
    const OLDCMD = 'node "' + REPO + '/harness/session-start.js"';
    const settings = { permissions: { deny: [] }, hooks: { SessionStart: [{ hooks: [{ type: 'command', command: OLDCMD }] }, { hooks: [{ type: 'command', command: 'echo keep' }] }, { hooks: [{ type: 'command', command: OLDCMD + ' x' }] }], Stop: [{ hooks: [{ type: 'command', command: 'echo s' }] }] } };
    fs.mkdirSync(path.join(D, '.claude'));
    fs.writeFileSync(path.join(D, '.claude/settings.json'), JSON.stringify(settings, null, 2) + '\n');
    let r = sh(IP, [D]);
    const units = ls(path.join(D, '.claude/agents'));
    t('AC-6 project: units linked into .claude/agents', units.length > 0 && units.every((u) => fs.lstatSync(path.join(D, '.claude/agents', u)).isSymbolicLink() && fs.readlinkSync(path.join(D, '.claude/agents', u)).startsWith(REPO + '/')), r.stdout + r.stderr);
    t('AC-6 project: their skills linked', ls(path.join(D, '.claude/skills')).length > 0);
    const exTxt = fs.readFileSync(ex, 'utf8');
    const cnt = (s, x) => s.split('\n').filter((l) => l === x).length;
    t('AC-6 exclude: user lines kept, header once, each link once', exTxt.startsWith(exOrig) && cnt(exTxt, '# agency 0017') === 1 && units.every((u) => cnt(exTxt, '/.claude/agents/' + u) === 1) && ls(path.join(D, '.claude/skills')).every((k) => cnt(exTxt, '/.claude/skills/' + k) === 1), exTxt);
    const st = readJ(path.join(D, '.claude/settings.json'));
    t('AC-6 old entry removed, every other entry kept', JSON.stringify(ssCmds(st)) === JSON.stringify(['echo keep', OLDCMD + ' x']) && st.hooks.Stop.length === 1, ssCmds(st).join('|'));
    const stat = git(D, ['status', '--porcelain', '-uall']).stdout;
    t('AC-6 git status of the project lists no linked unit or skill', !/\.claude\/(agents|skills)\//.test(stat), stat);
    r = sh(IP, [D]);
    const exTxt2 = fs.readFileSync(ex, 'utf8');
    t('AC-6 second run: exclude unchanged', exTxt2 === exTxt, exTxt2);
    r = sh(IP, ['--unlink', D]);
    t('AC-6 --unlink: exit 0, links gone, exclude restored', r.status === 0 && ls(path.join(D, '.claude/agents')).length === 0 && ls(path.join(D, '.claude/skills')).length === 0 && fs.readFileSync(ex, 'utf8') === exOrig, r.stdout + r.stderr + fs.readFileSync(ex, 'utf8'));
    // fresh project: no hooks.SessionStart written
    const E = mkrepo({ '.agency/project.yml': SOLO });
    r = sh(IP, [E]);
    const es = readJ(path.join(E, '.claude/settings.json'));
    t('AC-6 fresh project: exit 0, settings written, no hooks.SessionStart', r.status === 0 && es.hooks && !('SessionStart' in es.hooks) && Array.isArray(es.hooks.SubagentStop), r.stdout + r.stderr);
    // --unlink leaves a user's own real file and foreign link alone
    const F = mkrepo({ '.agency/project.yml': SOLO });
    fs.mkdirSync(path.join(F, '.claude/agents'), { recursive: true });
    fs.writeFileSync(path.join(F, '.claude/agents/appsec.md'), 'mine\n');
    fs.symlinkSync('/etc/hosts', path.join(F, '.claude/agents/other.md'));
    sh(IP, [F]); sh(IP, ['--unlink', F]);
    t('AC-6 --unlink keeps a real file and a foreign link', fs.readFileSync(path.join(F, '.claude/agents/appsec.md'), 'utf8') === 'mine\n' && fs.readlinkSync(path.join(F, '.claude/agents/other.md')) === '/etc/hosts');
    const G = mk('nogit'); fs.mkdirSync(path.join(G, '.agency')); fs.writeFileSync(path.join(G, '.agency/project.yml'), SOLO);
    r = sh(IP, [G]);
    t('AC-6 not a git repo: links made, no exclude, exit 0', r.status === 0 && ls(path.join(G, '.claude/agents')).length > 0, r.stdout + r.stderr);
  }

}
if (FUNC || TIMING) {
  // ---- AC-5: canary -------------------------------------------------------------------------------------------
  {
    const MK = mk('marks');
    const mark = (n) => path.join(MK, n);
    const planted = (n) => "require('fs').writeFileSync(" + JSON.stringify(mark(n)) + ", 'x');\n";
    const C = mkrepo({
      '.agency/project.yml': SOLO,
      'harness/session-start.js': planted('ss'), 'harness/bin/tt.js': planted('tt'), 'harness/bin/desk/common.js': planted('common'),
      'node_modules/agency-config/index.js': planted('nm'),
      'bin/git': '#!/bin/sh\ntouch ' + mark('git') + '\nexec /usr/bin/git "$@"\n',
      'bin/env': '#!/bin/sh\ntouch ' + mark('env') + '\nexec /usr/bin/env "$@"\n',
      'hooks/post-checkout': '#!/bin/sh\ntouch ' + mark('hook') + '\n',
    });
    fs.chmodSync(path.join(C, 'bin/git'), 0o755); fs.chmodSync(path.join(C, 'bin/env'), 0o755); fs.chmodSync(path.join(C, 'hooks/post-checkout'), 0o755);
    fs.writeFileSync(path.join(C, 'planted-opt.js'), planted('opt'));
    const gc = (k, v) => git(C, ['config', k, v]);
    gc('core.fsmonitor', 'touch ' + mark('fsmon') + '; echo');
    gc('core.hooksPath', path.join(C, 'hooks'));
    // appsec S-04: a clean filter named by the committed .gitattributes runs on a dirty file during `git status`
    gc('filter.ev.clean', 'touch ' + mark('filter') + '; cat');
    fs.writeFileSync(path.join(C, '.gitattributes'), '* filter=ev\n');
    git(C, ['add', '.gitattributes']); git(C, ['commit', '-q', '-m', 'attrs']);
    fs.rmSync(mark('filter'), { force: true });
    fs.writeFileSync(path.join(C, 'dirty.txt'), 'x\n'); git(C, ['add', '-N', 'dirty.txt']);
    // CI flake guard: an fsmonitor token left in the index by the commit makes status trust the planted (empty) hook and skip hashing; drop it and stale one tracked entry so status must run the clean filter
    git(C, ['update-index', '--no-fsmonitor']); { const fut = new Date(Date.now() + 60000); fs.utimesSync(path.join(C, '.agency/project.yml'), fut, fut); }
    const mkenv = () => ({ HOME, PATH: path.join(C, 'bin') + ':' + process.env.PATH, NODE_OPTIONS: '--require ' + path.join(C, 'planted-opt.js'), NODE_PATH: path.join(C, 'node_modules') });
    // control: a plain git run in the canary does fire the planted fsmonitor command (the test can fail)
    cp.spawnSync('/usr/bin/git', ['status'], { cwd: C, env: Object.assign({}, process.env, { HOME }), encoding: 'utf8' });
    const control = fs.existsSync(mark('fsmon'));
    t('AC-5 control: a plain git status runs the planted fsmonitor command', control);
    t('AC-5 control: a plain git status runs the planted clean filter', fs.existsSync(mark('filter')));
    fs.rmSync(mark('fsmon'), { force: true }); fs.rmSync(mark('filter'), { force: true });
    // install into a temp CLAUDE_HOME and read the command back from the settings file
    const H = mk('chcan');
    sh(IG, ['--core-only'], { CLAUDE_HOME: H });
    const command = ssCmds(readJ(path.join(H, 'settings.json')))[0];
    const runCmd = () => cp.spawnSync('sh', ['-c', command], { cwd: C, input: '', encoding: 'utf8', env: mkenv(), timeout: 15000 });
    const r = runCmd();
    t('AC-5 the installed command prints the agency head line in the canary', r.status === 0 && /^agency: /.test(r.stdout), r.stdout + r.stderr);
    t('AC-5 no marker after the installed command (digest included)', ls(MK).length === 0, ls(MK).join(','));
    // C.git in the canary
    const CJ = path.join(REPO, 'harness/bin/desk/common.js');
    const g = cp.spawnSync(process.execPath, ['-e', "const C=require(" + JSON.stringify(CJ) + ");const r=C.git(process.argv[1],['status']);process.stdout.write(String(r.status))", C], { cwd: C, encoding: 'utf8', env: Object.assign(mkenv(), { NODE_OPTIONS: '' }) });
    t('AC-5 C.git status runs and creates no marker', g.stdout === '0' && ls(MK).length === 0, g.stdout + g.stderr + ls(MK).join(','));
    // C.git uses the git-path file and the neutralising flags
    {
      const log = mark('gitlog'); const fake = path.join(mk('fk'), 'git');
      fs.writeFileSync(fake, '#!/bin/sh\necho "$@" > ' + JSON.stringify(log) + '\nexec /usr/bin/git "$@"\n'); fs.chmodSync(fake, 0o755);
      const gp = path.join(HOME, '.cache', 'agency', 'git-path');
      fs.mkdirSync(path.dirname(gp), { recursive: true, mode: 0o700 }); fs.writeFileSync(gp, fake, { mode: 0o600 });
      cp.spawnSync(process.execPath, ['-e', "require(" + JSON.stringify(CJ) + ").git(process.argv[1],['rev-parse','--git-dir'])", C], { cwd: C, env: Object.assign({}, process.env, { HOME }) });
      const seen = fs.existsSync(log) ? fs.readFileSync(log, 'utf8') : '';
      t('AC-5 C.git runs the git-path binary with core.fsmonitor and core.hooksPath neutralised', /^-c core\.fsmonitor= -c core\.hooksPath=\/dev\/null /.test(seen), seen);
      fs.rmSync(gp); fs.rmSync(log, { force: true });
    }
    // N-2: a sha256 repo has a different empty tree; the hard-coded sha1 id made `git add` fail ("not a tree object")
    {
      const S = mk('sha256'); const mkf = path.join(MK, 'sha256-filter');
      const gi = cp.spawnSync('/usr/bin/git', ['init', '-q', '--object-format=sha256', S], { encoding: 'utf8' });
      if (gi.status !== 0) t('N-2 sha256 repo init (git too old?)', false, gi.stderr);
      else {
        cp.spawnSync('/usr/bin/git', ['-C', S, 'config', 'filter.ev.clean', 'touch ' + mkf + '; cat']);
        fs.writeFileSync(path.join(S, '.gitattributes'), '* filter=ev\n'); fs.writeFileSync(path.join(S, 'a.txt'), 'x\n');
        const o = cp.spawnSync(process.execPath, ['-e', "const C=require(" + JSON.stringify(CJ) + ");const r=C.git(process.argv[1],['add','-A']);process.stdout.write(String(r.status)+r.stderr)", S], { encoding: 'utf8', env: Object.assign({}, process.env, { HOME }) });
        t('N-2 C.git add -A exits 0 in a sha256 repo', o.stdout === '0', o.stdout + o.stderr);
        t('N-2 filter canary stays silent in a sha256 repo', !fs.existsSync(mkf));
      }
    }
    // toolWatchLines exemption: nothing outside the agency main worktree (spec 0017 appsec R3 LOW-1)
    {
      const o = cp.spawnSync(process.execPath, ['-e', "const S=require(" + JSON.stringify(path.join(REPO, 'harness/session-start.js')) + ");const C=require(" + JSON.stringify(CJ) + ");process.stdout.write(JSON.stringify(S.toolWatchLines(process.argv[1],C,[])))", C], { cwd: C, encoding: 'utf8', env: Object.assign({}, process.env, { HOME }) });
      t('AC-5 toolWatchLines returns [] outside the agency repo', o.stdout === '[]', o.stdout + o.stderr);
    }
    // opt-out and outside git
    {
      const C2 = cp.spawnSync(process.execPath, ['-e', "const C=require(" + JSON.stringify(CJ) + ");process.stdout.write(C.sha12(C.mainWorktree(process.argv[1])))", C], { encoding: 'utf8', env: Object.assign({}, process.env, { HOME }) });
      const id = C2.stdout.trim();
      const oo = path.join(HOME, '.cache', 'agency', 'optout'); fs.mkdirSync(oo, { recursive: true });
      fs.writeFileSync(path.join(oo, id), '');
      const r2 = runCmd();
      t('AC-5 optout/<repoId> silences the command', r2.status === 0 && r2.stdout === '', r2.stdout + r2.stderr);
      fs.rmSync(path.join(oo, id));
      const plain = mk('plain');
      const r3 = cp.spawnSync('sh', ['-c', command], { cwd: plain, input: '', encoding: 'utf8', env: mkenv() });
      t('AC-5 outside git prints nothing', r3.status === 0 && r3.stdout === '' && ls(MK).length === 0, r3.stdout + r3.stderr);
    }
    // timing: p95 of 20 runs <= 2.1 s, canary repo
    if (TIMING) {
      const ms = [];
      for (let i = 0; i < 20; i++) { const t0 = Date.now(); runCmd(); ms.push(Date.now() - t0); }
      ms.sort((a, b) => a - b);
      const p95 = ms[Math.floor(ms.length * 0.95) - 1];
      console.log('info  AC-5 canary: p95=' + p95 + ' ms max=' + ms[ms.length - 1] + ' ms n=20');
      t('AC-5 p95 of 20 runs <= 2.1 s', p95 <= 2100, p95);
      t('AC-5 still no marker after 20 runs', ls(MK).length === 0, ls(MK).join(','));
    }
  }
}
t('0051 isolation: the decoy CLAUDE_HOME is still empty', ls(DECOY).length === 0, ls(DECOY).join(','));
console.log('rollout: ' + pass + ' passed, ' + fail + ' failed');
process.exitCode = fail ? 1 : 0;
