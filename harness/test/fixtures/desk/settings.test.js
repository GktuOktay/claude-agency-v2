#!/usr/bin/env node
// harness/test/fixtures/desk/settings.test.js: settings entries and installer (spec 0016 T-11, AC-31, AC-32).
// Throwaway dirs under the OS temp dir; never touches a real project. Run by harness/test/desk.sh.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const cp = require('child_process');

const REPO = path.resolve(__dirname, '..', '..', '..', '..');
const INSTALL = path.join(REPO, 'harness/bin/install-project.sh');
const T = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'desk-settings-')));
process.on('exit', () => { try { fs.rmSync(T, { recursive: true, force: true }); } catch (e) { /* ignore */ } });
let pass = 0; let fail = 0;
function t(name, cond, extra) {
  if (cond) { pass++; console.log('ok    ' + name); } else { fail++; console.log('FAIL  ' + name + (extra !== undefined ? ' :: ' + String(extra).slice(0, 300) : '')); }
}
const sh = (args) => cp.spawnSync('sh', [INSTALL].concat(args), { encoding: 'utf8' });
const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));

const ALL_TOOLS = ['Read', 'Edit', 'Write', 'Grep', 'Glob'];
const FULL_DIRS = ['~/.config/tabtab/**', '~/.config/agency/**', '~/.cache/agency/**'];
const WRITE_DIRS = ['~/.claude/projects/**'];
function expectDeny() {
  const out = [];
  for (const d of FULL_DIRS) for (const tool of ALL_TOOLS) out.push(tool + '(' + d + ')');
  for (const d of WRITE_DIRS) for (const tool of ['Edit', 'Write']) out.push(tool + '(' + d + ')');
  return out;
}
const hookCmds = (s, ev) => ((s.hooks && s.hooks[ev]) || []).flatMap((g) => (g.hooks || []).map((h) => h.command));

// Checks the AC-31 additions in one settings object; `base` is the harness dir the commands must point at ('' = any).
function ac31(label, s, base, noSessionStart) {
  const deny = (s.permissions && s.permissions.deny) || [];
  const missing = expectDeny().filter((d) => !deny.includes(d));
  t(label + ': deny covers tabtab, agency config and cache dirs and the transcript dir', missing.length === 0, missing.join(','));
  t(label + ': the ~/.company deny entries are kept', ['Read', 'Edit', 'Write'].every((x) => deny.includes(x + '(~/.company/**)')));
  t(label + ': transcripts are not Read-denied', !deny.includes('Read(~/.claude/projects/**)'));
  const stop = hookCmds(s, 'SubagentStop');
  t(label + ': exactly one SubagentStop entry, the desk hook', stop.length === 1 && /desk-hook\.js"?$/.test(stop[0]) && stop[0].includes(base), stop.join('|'));
  t(label + ': the SubagentStop entry has no "|| exit 2"', stop.length === 1 && !/exit 2/.test(stop[0]), stop.join('|'));
  const ss = hookCmds(s, 'SessionStart');
  if (noSessionStart) t(label + ': SessionStart entry absent (install-project.sh writes none, AC-6)', ss.length === 0, ss.join('|'));
  else {
    t(label + ': exactly one SessionStart entry, the detector', ss.length === 1 && /session-start\.js"?$/.test(ss[0]) && ss[0].includes(base), ss.join('|'));
    t(label + ': the SessionStart entry has no "|| exit 2"', ss.length === 1 && !/exit 2/.test(ss[0]), ss.join('|'));
  }
}

// ---- AC-31: the repo's own settings, and the JSON diff against main shows additions only -----------------
const mine = read(path.join(REPO, '.claude/settings.json'));
ac31('AC-31 repo settings', mine, '');
{
  // Base pinned to the main state before 0016 (2298fa4^1, parent of PR #46's merge commit).
  const BASE = '00743118ddf8369188c9f564b8377d57cd45b73a';
  const have = cp.spawnSync('git', ['-C', REPO, 'cat-file', '-e', BASE + '^{commit}'], { encoding: 'utf8' });
  const g = have.status === 0 ? cp.spawnSync('git', ['-C', REPO, 'show', BASE + ':.claude/settings.json'], { encoding: 'utf8' }) : null;
  if (have.status !== 0) console.log('ok    AC-31 diff vs base skipped (commit ' + BASE + ' not in this checkout)');
  else if (g.status !== 0) t('AC-31 diff vs base: git show of the pinned base succeeds', false, g.stderr);
  else {
    const base = JSON.parse(g.stdout);
    const bdeny = (base.permissions && base.permissions.deny) || [];
    const mdeny = mine.permissions.deny;
    t('AC-31 diff vs main: every old deny entry remains', bdeny.every((d) => mdeny.includes(d)));
    let ok = true; let why = '';
    for (const ev of Object.keys(base.hooks || {})) {
      const a = JSON.stringify(base.hooks[ev]);
      const b = JSON.stringify(mine.hooks[ev]);
      if (a !== b) { ok = false; why = ev; }
    }
    t('AC-31 diff vs main: the old hook events are unchanged', ok, why);
    const newEv = Object.keys(mine.hooks).filter((e) => !(e in base.hooks)).sort();
    t('AC-31 diff vs main: new hook events are SessionStart and SubagentStop only', JSON.stringify(newEv) === JSON.stringify(['SessionStart', 'SubagentStop']), newEv.join(','));
  }
}

// ---- AC-32: installer on an empty dir ----------------------------------------------------------------------
{
  const d = path.join(T, 'empty'); fs.mkdirSync(d);
  const r = sh([d]);
  t('AC-32 empty dir: exit 0', r.status === 0, r.stdout + r.stderr);
  const f = path.join(d, '.claude/settings.json');
  t('AC-32 empty dir: settings written', fs.existsSync(f));
  if (fs.existsSync(f)) ac31('AC-32 installed settings', read(f), path.join(REPO, 'harness') + '/', true);
  t('AC-32 empty dir: no .agency written without --config', !fs.existsSync(path.join(d, '.agency')));
}
// existing settings: print the new entries, exit 1, change nothing
{
  const d = path.join(T, 'has'); fs.mkdirSync(path.join(d, '.claude'), { recursive: true });
  const f = path.join(d, '.claude/settings.json'); fs.writeFileSync(f, '{"x":1}\n');
  const r = sh([d]);
  t('AC-32 existing settings: exit 1', r.status === 1, r.status);
  t('AC-32 existing settings: file unchanged', fs.readFileSync(f, 'utf8') === '{"x":1}\n');
  t('AC-32 existing settings: prints the SubagentStop and SessionStart entries to merge', /SubagentStop/.test(r.stdout) && /SessionStart/.test(r.stdout) && /deny/.test(r.stdout), r.stdout);
}
// --config <draft>
{
  const draft = path.join(T, 'draft.yml');
  fs.copyFileSync(path.join(REPO, 'harness/test/fixtures/agency/ok-solo.yml'), draft);
  const d = path.join(T, 'cfg'); fs.mkdirSync(d);
  let r = sh([d, '--config', draft]);
  const target = path.join(d, '.agency/project.yml');
  t('AC-32 --config: exit 0 and project.yml written', r.status === 0 && fs.existsSync(target), r.stdout + r.stderr);
  t('AC-32 --config: written text equals the draft', fs.existsSync(target) && fs.readFileSync(target, 'utf8') === fs.readFileSync(draft, 'utf8'));
  const before = fs.readFileSync(target, 'utf8');
  fs.writeFileSync(draft, fs.readFileSync(draft, 'utf8').replace('SOL', 'SOM'));
  r = sh([d, '--config', draft]);
  t('AC-32 --config over an existing project.yml: exit 1 and "exists"', r.status === 1 && /exists/.test(r.stdout), r.status + ' ' + r.stdout);
  t('AC-32 --config over an existing project.yml: file not overwritten', fs.readFileSync(target, 'utf8') === before);
  const bad = path.join(T, 'bad.yml'); fs.writeFileSync(bad, 'schema: 1\nstacks: [nope]\n');
  const d2 = path.join(T, 'cfg2'); fs.mkdirSync(d2);
  r = sh([d2, '--config', bad]);
  t('AC-32 --config with an invalid draft: non-zero, nothing written', r.status !== 0 && !fs.existsSync(path.join(d2, '.agency')) && !fs.existsSync(path.join(d2, '.claude')), r.status + ' ' + r.stdout);
}
console.log('settings: ' + pass + ' passed, ' + fail + ' failed');
process.exitCode = fail ? 1 : 0;
