#!/usr/bin/env node
'use strict';
// harness/bin/agency.js: the CEO's model-mode commands (spec 0042 section 7.2; ADR 0010).
//
//   models [--lane <1-3>] [--all]      read-only, no terminal; prints mode, plan and the units whose model differs from frontmatter
//   mode <name> [unit=model ...]       writes ~/.config/agency/user-profile.yml after one `y` on /dev/tty (pairs only with `custom`)
//   plan <name>                        same; stores the plan, suggests the mode (pro -> economic, else balanced)
//   onboard [<dir>]                    one-command onboarding (spec 0042 section 7.2): questions, one confirmation, then config, profile, hooks and links
//
// Exit: 0 ok, 1 failed, refused or declined, 2 usage, floor breach (verifier_model_floor) or pairs with a non-custom mode, 3 no terminal.
// Exports nothing. The terminal is always /dev/tty: no environment variable and no injectable opener.
// Node built-ins only; the resolver and the schemas live in agency-config.js (read-only exports).

const fs = require('fs');
const path = require('path');
const FLOOR = require('../agency-floor.js');
const C = require('./agency-config.js');

const ROOT = path.resolve(__dirname, '..', '..');
const USAGE = 'usage: agency.js models [--lane <1-3>] [--all] | mode <economic|balanced|maximum|custom> [unit=model ...] | plan <pro|max|ultra|api> | onboard [<dir>]';
const MAX_MODELS_BYTES = 1500;

function usage(msg) { console.error(msg || USAGE); return 2; }

// ---------------------------------------------------------------- models (read-only)

function cmdModels(args) {
  let lane = null; let all = false;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--all') all = true;
    else if (args[i] === '--lane') {
      const v = args[++i];
      if (!/^[123]$/.test(v || '') || lane !== null) return usage();
      lane = Number(v);
    } else return usage();
  }
  let r;
  try {
    let profileText = null; let bad = false;
    try { profileText = C.readUserProfileText(C.userProfilePath()); } catch (e) { if (!(e instanceof C.Reject)) throw e; bad = true; }
    r = C.resolveModels({ root: ROOT, projectFile: path.join(process.cwd(), '.agency', 'project.yml'), profileText });
    if (bad) r.userInvalid = true;
  } catch (e) {
    if (e instanceof C.Reject) { console.log(e.code + ' ' + path.basename(String(e.file)) + ':' + e.line); return 1; }
    console.log('parser_error -:0');
    return 1;
  }
  const out = [];
  if (r.userInvalid) out.push('profile invalid -> balanced');
  if (r.projectInvalid) out.push('project invalid -> ignored');
  out.push('mode=' + r.mode + ' plan=' + (r.plan || '-'));
  const lanes = lane === null ? [1, 2, 3] : [lane];
  if (all) {
    out.push('main=' + r.main + ' (advice)');
    for (const u of Object.keys(r.units)) out.push(u + ' ' + lanes.map((l) => 'L' + l + ' ' + r.units[u][l].model + ' ' + r.units[u][l].source).join('; '));
    console.log(out.join('\n'));
    return 0;
  }
  const l = lane === null ? 3 : lane;
  const rows = [];
  for (const u of Object.keys(r.units)) {
    const fm = r.units[u];
    if (fm[l].model !== fm[l].frontmatter) rows.push(u + ' ' + fm[l].model + ' ' + fm[l].source);
  }
  const keep = [...out];
  let bytes = Buffer.byteLength(keep.join('\n') + '\n');
  let shown = 0;
  for (const row of rows) {
    const add = Buffer.byteLength(row + '\n');
    if (bytes + add > MAX_MODELS_BYTES - 16) break; // leave room for the "+n more" line
    keep.push(row); bytes += add; shown++;
  }
  if (shown < rows.length) keep.push('+' + (rows.length - shown) + ' more');
  console.log(keep.join('\n'));
  return 0;
}

// ---------------------------------------------------------------- profile writes (CEO terminal only)

function openTty() {
  try { const fd = fs.openSync('/dev/tty', 'r+'); return { r: fd, w: fd }; } catch (e) { return null; }
}
function readLine(fd) {
  const b = Buffer.alloc(1); let s = '';
  while (s.length < 64) {
    let n = 0;
    try { n = fs.readSync(fd, b, 0, 1, null); } catch (e) { break; }
    if (n === 0 || b[0] === 10) break;
    s += String.fromCharCode(b[0]);
  }
  return s;
}

function profileText(p) {
  const out = ['schema: 1', 'mode: ' + p.mode];
  if (p.plan) out.push('plan: ' + p.plan);
  const mk = Object.keys(p.models || {}).sort();
  if (p.mode === 'custom' && mk.length) { out.push('models:'); mk.forEach((u) => out.push('  ' + u + ': ' + p.models[u])); }
  return out.join('\n') + '\n';
}

// The directory must be a real directory (or absent, then created 700); a symlinked profile is refused.
function checkProfileTarget(file) {
  const dir = path.dirname(file);
  let st = null;
  try { st = fs.lstatSync(dir); } catch (e) { if (e.code !== 'ENOENT') return false; }
  if (st && !st.isDirectory()) return false;
  try { st = fs.lstatSync(file); if (!st.isFile()) return false; } catch (e) { if (e.code !== 'ENOENT') return false; }
  return true;
}

function writeProfile(file, text) {
  const dir = path.dirname(file);
  if (!checkProfileTarget(file)) throw new Error('unsafe');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(path.dirname(dir), { recursive: true });
    fs.mkdirSync(dir, { mode: 0o700 });
  }
  fs.chmodSync(dir, 0o700);
  const tmp = file + '.tmp-' + process.pid;
  const fd = fs.openSync(tmp, fs.constants.O_WRONLY | fs.constants.O_CREAT | fs.constants.O_EXCL | fs.constants.O_NOFOLLOW, 0o600);
  try { fs.writeSync(fd, text); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
  if (!checkProfileTarget(file)) { fs.unlinkSync(tmp); throw new Error('unsafe'); } // swapped while waiting
  fs.renameSync(tmp, file);
  fs.chmodSync(file, 0o600);
}

// Current stored profile for the diff; invalid contents count as absent (the write replaces them).
function storedProfile(file) {
  try { return C.readUserProfile(file, ROOT); } catch (e) { if (e instanceof C.Reject) return null; throw e; }
}

function confirmAndWrite(file, next, extra) {
  if (!checkProfileTarget(file)) { console.log('unsafe_file user-profile:0'); return 1; }
  const tty = openTty();
  if (!tty) { console.log('REFUSED: needs your terminal'); return 3; }
  const say = (s) => fs.writeSync(tty.w, s);
  let text = next(tty, say);
  if (text === null) { say('\n'); console.log('not applied'); return 1; }
  const old = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  const d = C.lineDiff(old.split('\n'), text.split('\n'));
  void extra;
  say('Changes to user profile:\n' + (d.length ? d.join('\n') : '(no change)') + '\nApply? [y/N] ');
  const ans = readLine(tty.r);
  if (!/^[yY]$/.test(ans.trim())) { say('\n'); console.log('not applied'); return 1; }
  try { writeProfile(file, text); } catch (e) { say('\n'); console.log('unsafe_file user-profile:0'); return 1; }
  say('\n');
  console.log('applied user profile');
  return 0;
}

function cmdMode(args) {
  const name = args[0];
  if (!C.MODES.includes(name)) return usage();
  const models = {};
  for (const a of args.slice(1)) {
    const m = /^([a-z][a-z0-9-]{0,40})=(haiku|sonnet|opus)$/.exec(a);
    if (!m) return usage();
    if (name !== 'custom') return usage('pairs need mode custom');
    if (m[1] in models) return usage();
    models[m[1]] = m[2];
  }
  let core;
  try { core = C.loadCore(ROOT); } catch (e) { console.log('parser_error core:0'); return 1; }
  for (const [u, mo] of Object.entries(models)) {
    if (!core.units.has(u)) return usage('unknown unit');
    if (FLOOR.VERIFYING_UNITS.includes(u) && FLOOR.MODEL_RANK[mo] < FLOOR.MODEL_RANK[FLOOR.VERIFIER_MODEL_FLOOR]) { console.log('verifier_model_floor ' + u); return 2; }
  }
  const file = C.userProfilePath();
  if (!checkProfileTarget(file)) { console.log('unsafe_file user-profile:0'); return 1; }
  const cur = storedProfile(file);
  const next = { schema: 1, mode: name, plan: cur && cur.plan, models };
  return confirmAndWrite(file, () => profileText(next));
}

function cmdPlan(args) {
  if (args.length !== 1 || !C.PLANS.includes(args[0])) return usage();
  const plan = args[0];
  const file = C.userProfilePath();
  if (!checkProfileTarget(file)) { console.log('unsafe_file user-profile:0'); return 1; }
  const cur = storedProfile(file);
  const suggested = C.suggestMode(plan);
  return confirmAndWrite(file, (tty, say) => {
    let mode = suggested; let models = {};
    if (cur) {
      mode = cur.mode; models = cur.models || {};
      if (cur.mode !== suggested) {
        say('Stored mode is ' + cur.mode + '; the plan suggests ' + suggested + '. Switch the mode? [y/N] ');
        if (/^[yY]$/.test(readLine(tty.r).trim())) { mode = suggested; models = {}; }
      }
    } else say('No stored mode; storing the suggested mode ' + suggested + '.\n');
    return profileText({ mode, plan, models });
  });
}

// ---------------------------------------------------------------- onboard (CEO terminal only; spec 0042 section 7.2)

class Stop extends Error {}
const CTRL = /[\x00-\x1f\x7f]/;
const FILE_TOOLS = 'Write|Edit|MultiEdit|NotebookEdit';
const INSTALLER = path.join(ROOT, 'harness', 'bin', 'install-project.sh');
const HOOK_CMD = {
  loop: 'node "' + ROOT + '/harness/loop.js"',
  guard: 'node "' + ROOT + '/harness/guard.js" || exit 2',
  gate: 'node "' + ROOT + '/harness/gate.js" --host || exit 2',
  notify: 'node "' + ROOT + '/harness/notify.js"',
  desk: 'node "' + ROOT + '/harness/desk-hook.js"',
  stop: 'node "' + ROOT + '/harness/stop.js"',
};
const DENY = ['Read', 'Edit', 'Write', 'Grep', 'Glob'].map((t) => t + '(~/.config/agency/**)');

const isLink = (p) => { try { return fs.lstatSync(p).isSymbolicLink(); } catch (e) { return false; } };

// Step 1: null when safe, else a refusal line. Run before every write too.
function unsafeDir(dir) {
  if (CTRL.test(dir)) return 'refused: control character in the directory name';
  let st;
  try { st = fs.statSync(dir); } catch (e) { return 'refused: not a directory'; }
  if (!st.isDirectory()) return 'refused: not a directory';
  const names = [['.agency'], ['.agency', 'project.yml'], ['.claude'], ['.claude', 'settings.json'], ['.claude', 'settings.local.json']];
  for (const n of names) if (isLink(path.join(dir, ...n))) return 'unsafe_file ' + n.join('/') + ':0';
  try { if (!fs.lstatSync(path.join(dir, '.agency')).isDirectory()) return 'unsafe_file .agency:0'; } catch (e) { /* absent */ }
  return null;
}

function readJson(f) { return JSON.parse(fs.readFileSync(f, 'utf8')); }

// none | present | other, with the count of hook commands that are not ours.
// `present` only where guard, gate, loop hook and the profile denies are in force and no settings file disables hooks.
function hooksState(dir) {
  const f = path.join(dir, '.claude', 'settings.json');
  let o;
  try { fs.lstatSync(f); } catch (e) { return (e.code === 'ENOENT' || e.code === 'ENOTDIR') ? { state: 'none' } : { state: 'other', other: 0 }; }
  try { o = readJson(f); } catch (e) { return { state: 'other', other: 0 }; }
  if (!o || typeof o !== 'object') return { state: 'other', other: 0 };
  let off = o.disableAllHooks !== undefined && o.disableAllHooks !== false;
  const lf = path.join(dir, '.claude', 'settings.local.json');
  if (fs.existsSync(lf)) {
    try { const l = readJson(lf); if (l && l.disableAllHooks !== undefined && l.disableAllHooks !== false) off = true; } catch (e) { off = true; }
  }
  const groups = (o.hooks && Array.isArray(o.hooks.PreToolUse)) ? o.hooks.PreToolUse : [];
  const has = (g, cmd) => g && Array.isArray(g.hooks) && g.hooks.some((h) => h && h.command === cmd);
  const guard = groups.some((g) => g && g.matcher === 'Bash' && has(g, HOOK_CMD.guard));
  const gate = groups.some((g) => g && g.matcher === FILE_TOOLS && has(g, HOOK_CMD.gate));
  const loop = groups.some((g) => has(g, HOOK_CMD.loop));
  const deny = o.permissions && Array.isArray(o.permissions.deny) ? o.permissions.deny : [];
  const denies = DENY.every((d) => deny.includes(d));
  let other = 0;
  const known = new Set(Object.values(HOOK_CMD));
  for (const ev of Object.values(o.hooks || {})) {
    if (!Array.isArray(ev)) continue;
    for (const g of ev) for (const h of ((g && g.hooks) || [])) if (h && !known.has(h.command)) other++;
  }
  return { state: (guard && gate && loop && denies && !off) ? 'present' : 'other', other };
}

function settingsLine(dir) {
  let allow = 0; let dm = '-';
  try {
    const o = readJson(path.join(dir, '.claude', 'settings.json'));
    if (o.permissions && Array.isArray(o.permissions.allow)) allow = o.permissions.allow.length;
    const m = o.permissions && o.permissions.defaultMode;
    if (m !== undefined) dm = ['default', 'acceptEdits', 'plan', 'auto', 'bypassPermissions'].includes(m) ? m : 'other';
  } catch (e) { /* nothing to report */ }
  return 'settings: allow=' + allow + ' defaultMode=' + dm;
}

// The installer's own `ours` test (install-project.sh): a symlink whose link text points into this checkout.
const ourLink = (p) => { try { return fs.lstatSync(p).isSymbolicLink() && fs.readlinkSync(p).startsWith(ROOT + '/'); } catch (e) { return false; } };

// Control and format characters are not printed; `keep` names the ones that stay.
const clean = (s, keep = '') => s.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, (c) => (keep.includes(c) ? c : '?'));

function listLine([verb, p]) {
  return '  ' + verb + ': ' + (verb === 'remove' ? clean(path.dirname(p)) + '/' + path.basename(p).replace(/[^A-Za-z0-9._-]/gu, '?') : clean(p)) + '\n';
}

// The pre-0017 SessionStart entry the installer removes, after copying settings.json to a backup.
function hasOldEntry(f) {
  const old = 'node "' + ROOT + '/harness/session-start.js"';
  try {
    if (!fs.lstatSync(f).isFile()) return false;
    const o = readJson(f);
    const ss = o && o.hooks && o.hooks.SessionStart;
    return Array.isArray(ss) && ss.some((g) => g && Array.isArray(g.hooks) && g.hooks.some((h) => h && h.command === old));
  } catch (e) { return false; }
}

// True when the installer's exclude text (its `# agency 0017` block rebuilt from `pats`) differs from the current one.
function excludeChanges(file, pats) {
  const HEADER = '# agency 0017';
  let text = ''; try { text = fs.readFileSync(file, 'utf8'); } catch (e) { /* new */ }
  const lines = text.split('\n');
  const i = lines.indexOf(HEADER);
  let rest = lines; let j = 0;
  if (i >= 0) { j = i + 1; while (j < lines.length && /^\/\.claude\/(agents\/[^\/]+\.md|skills\/[^\/]+)$/.test(lines[j])) j++; rest = lines.slice(0, i).concat(lines.slice(j)); }
  const desired = pats.filter((p) => !rest.includes(p));
  let out = rest;
  if (desired.length) {
    if (i >= 0) out = lines.slice(0, i).concat([HEADER], desired, lines.slice(j));
    else out = (rest[rest.length - 1] === '' ? rest.slice(0, -1) : rest).concat([HEADER], desired, ['']);
  }
  return out.join('\n') !== text;
}

// What the installer and the writes below create, change or remove: the one list shown before `y`, as [verb, path].
function installerTargets(dir, state, cfgFile, writeCfg, profileFile) {
  const out = [];
  const addDir = (d) => { if (!fs.existsSync(d)) out.push(d); };
  if (profileFile) { addDir(path.dirname(path.dirname(profileFile))); addDir(path.dirname(profileFile)); out.push(profileFile); }
  if (writeCfg) { addDir(path.join(dir, '.agency')); out.push(path.join(dir, '.agency', 'project.yml')); }
  if (state === 'none') {
    ['.claude', 'specs', path.join('specs', 'active'), 'approvals', 'docs'].forEach((d) => addDir(path.join(dir, d)));
    out.push(path.join(dir, '.claude', 'settings.json'));
  }
  let units = [];
  try { units = C.effectiveOf(cfgFile, 'project', ROOT).units || []; } catch (e) { /* none */ }
  const want = []; const seen = new Set();
  const add = (kind, name, src) => {
    if (seen.has(kind + '/' + name) || !fs.existsSync(src)) return;
    seen.add(kind + '/' + name);
    want.push({ kind, dst: path.join(dir, '.claude', kind, name), src, pat: '/.claude/' + kind + '/' + name });
  };
  for (const u of units) {
    if (!/^[a-z0-9-]{1,40}$/.test(u)) continue;
    const af = path.join(ROOT, '.claude', 'agents', u + '.md');
    if (!fs.existsSync(af)) continue;
    add('agents', u + '.md', af);
    const fm = (fs.readFileSync(af, 'utf8').match(/^---\n([\s\S]*?)\n---\n/) || [])[1] || '';
    for (const m of fm.matchAll(/^\s+-\s+(\S+)$/gm)) if (/^[a-z0-9-]{1,60}$/.test(m[1])) add('skills', m[1], path.join(ROOT, '.claude', 'skills', m[1]));
  }
  const fresh = want.filter((w) => { let cur = null; try { cur = fs.readlinkSync(w.dst); } catch (e) { /* absent */ } return cur !== w.src; });
  for (const k of ['agents', 'skills']) if (fresh.some((w) => w.kind === k)) addDir(path.join(dir, '.claude', k));
  fresh.forEach((w) => out.push(w.dst));
  const settings = path.join(dir, '.claude', 'settings.json');
  if (hasOldEntry(settings)) out.push(settings, settings + '.agency-bak-<time>');
  // a wanted path holding something that is not ours is skipped by the installer: no exclude line
  const linked = want.filter((w) => { try { fs.lstatSync(w.dst); } catch (e) { return true; } return !fresh.includes(w) || ourLink(w.dst); });
  const exc = excludePath(dir);
  if (exc && excludeChanges(exc, linked.map((w) => w.pat))) out.push(exc);
  const list = out.map((p) => ['target', p]);
  const wanted = new Set(want.map((w) => w.dst));
  for (const k of ['agents', 'skills']) {
    const d = path.join(dir, '.claude', k);
    let names = []; try { names = fs.readdirSync(d); } catch (e) { /* none */ }
    for (const nme of names) { const l = path.join(d, nme); if (ourLink(l) && !wanted.has(l)) list.push(['remove', l]); }
  }
  return list;
}

// The exclude file the install step will write: <git-common-dir>/info/exclude, resolved the way
// harness/bin/install-project.sh does (git recorded at install or /usr/bin/git, hardened flags, empty environment).
// A linked worktree or a subfolder of a repo gets the common dir's file. null = not a repo.
function excludePath(dir) {
  let gb = '/usr/bin/git';
  try {
    const gf = path.join(require('os').homedir(), '.cache', 'agency', 'git-path');
    if (fs.lstatSync(gf).isFile()) { const g = fs.readFileSync(gf, 'utf8').trim(); if (path.isAbsolute(g) && fs.statSync(g).isFile()) gb = g; }
  } catch (e) { /* default */ }
  try {
    const r = require('child_process').execFileSync(gb, ['-c', 'core.fsmonitor=', '-c', 'core.hooksPath=/dev/null', '-C', dir, 'rev-parse', '--path-format=absolute', '--git-common-dir'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], env: {} }).trim();
    if (!r) return null;
    const ex = path.join(r, 'info', 'exclude');
    try { if (ex === path.join(fs.realpathSync(dir), '.git', 'info', 'exclude')) return path.join(dir, '.git', 'info', 'exclude'); } catch (e) { /* keep git's path */ }
    return ex;
  } catch (e) { return null; }
}

function writeNew(file, text, mode) {
  const tmp = file + '.tmp-' + process.pid;
  const fd = fs.openSync(tmp, fs.constants.O_WRONLY | fs.constants.O_CREAT | fs.constants.O_EXCL | fs.constants.O_NOFOLLOW, mode);
  try { fs.writeSync(fd, text); } finally { fs.closeSync(fd); }
  fs.renameSync(tmp, file);
}

function cmdOnboard(args) {
  if (args.length > 1) return usage();
  const arg = args.length ? args[0] : process.cwd();
  if (typeof arg !== 'string' || arg === '') return usage();
  if (CTRL.test(arg)) { console.log('refused: control character in the directory name'); return 1; }
  const dir = path.resolve(arg);
  const cfgFile = path.join(dir, '.agency', 'project.yml');
  const home = require('os').homedir();
  const profFile = C.userProfilePath(home);
  // step 1, before any question and before the terminal check
  const bad = unsafeDir(dir);
  if (bad) { console.log(bad); return 1; }
  if (!checkProfileTarget(profFile)) { console.log('unsafe_file user-profile:0'); return 1; }
  let haveCfg = false;
  try { fs.lstatSync(cfgFile); haveCfg = true; } catch (e) { /* absent */ }
  if (haveCfg) {
    try { C.validateFile(cfgFile, ROOT); } catch (e) { console.log('config invalid'); return 1; }
  }
  const tty = openTty();
  if (!tty) { console.log('REFUSED: needs your terminal'); return 3; }
  const say = (s) => fs.writeSync(tty.w, s);
  const draftDir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'agency-onboard-'));
  let invalid = 0;
  const wrong = () => { say('invalid answer\n'); if (++invalid >= 3) throw new Stop(); };
  const choice = (prompt, opts, def, multi) => {
    for (;;) {
      say(prompt + ' (' + opts.join('/') + ') [' + (multi ? def.join(',') : def) + ']: ');
      const a = readLine(tty.r).trim();
      if (a === '') return def;
      const list = multi ? a.split(',').map((x) => x.trim()) : [a];
      if (list.every((x) => opts.includes(x))) return multi ? [...new Set(list)] : list[0];
      wrong();
    }
  };
  const yesno = (prompt, defYes) => {
    for (;;) {
      say(prompt + (defYes ? ' [Y/n] ' : ' [y/N] '));
      const a = readLine(tty.r).trim().toLowerCase();
      if (a === '') return defYes;
      if (a === 'y') return true;
      if (a === 'n') return false;
      wrong();
    }
  };
  try {
    // step 2: profile
    let prof = null;
    try { prof = C.readUserProfile(profFile, ROOT); } catch (e) { prof = null; }
    let newProfile = null;
    if (!prof) {
      const plan = choice('Plan', C.PLANS, 'api', false);
      const mode = choice('Mode', ['economic', 'balanced', 'maximum'], C.suggestMode(plan), false);
      newProfile = { mode, plan, models: {} };
    }
    // step 3: config
    const ob = C.loadOnboarding(ROOT);
    const repo = path.basename(dir);
    const ask = (defaults) => {
      const a = {};
      for (const id of C.ONBOARDING_IDS) a[id] = choice(ob[id].prompt, ob[id].options, defaults[id] !== undefined ? defaults[id] : ob[id].default, ob[id].multi);
      for (const k of ['title', 'code']) if (defaults[k] !== undefined) a[k] = defaults[k];
      return a;
    };
    let cfgText = null; let kept = false;
    const existing = haveCfg ? fs.readFileSync(cfgFile, 'utf8') : null;
    if (!haveCfg) {
      if (yesno('Accept all defaults?', true)) cfgText = C.buildInit({}, ROOT, { acceptAll: true, repo });
      else cfgText = C.buildInit(ask({}), ROOT, { acceptAll: false, repo });
    } else {
      let stored = null; let same = false;
      try {
        stored = C.answersOf(cfgFile, ROOT);
        const regen = C.buildInit(stored, ROOT, { acceptAll: false, repo });
        same = C.canon(C.parse(Buffer.from(existing), cfgFile).value) === C.canon(C.parse(Buffer.from(regen), 'regen').value);
      } catch (e) { same = false; }
      if (!same) { kept = true; say('config: kept (hand-edited)\n'); } else if (yesno('Keep the current config?', true)) kept = true;
      else cfgText = C.buildInit(ask(stored), ROOT, { acceptAll: false, repo });
    }
    let draft = cfgFile;
    if (cfgText !== null) {
      draft = path.join(draftDir, 'project.yml');
      fs.writeFileSync(draft, cfgText, { mode: 0o600 });
      try { C.validateFile(draft, ROOT); } catch (e) { say('config draft invalid\n'); console.log('config draft invalid'); return 1; }
      if (existing !== null && cfgText === existing) { cfgText = null; kept = true; draft = cfgFile; }
    }
    if (existing !== null && cfgText !== null) {
      const be = (t) => { const m = /^desk:\n {2}backend: (\S+)$/m.exec(t); return m ? m[1] : null; };
      if (be(existing) !== be(cfgText) && C.deskHoldsRecords(dir, be(existing))) { say('backend change needs migrate: not available\n'); console.log('backend change needs migrate: not available'); return 1; }
    }
    // step 4
    const hs = hooksState(dir);
    // step 5: everything that will be written, shown once
    const eff = prof || newProfile;
    say('\nProfile: ' + (newProfile ? 'new, written to ' + profFile : 'kept') + ' mode=' + eff.mode + ' plan=' + (eff.plan || '-') + '\n');
    if (kept) {
      const v = C.parse(fs.readFileSync(cfgFile), cfgFile).value;
      const units = C.effectiveOf(cfgFile, 'project', ROOT).units || [];
      const ms = Object.keys(v.models || {}).sort().map((u) => u + '=' + v.models[u]).join(' ');
      say('Config kept: code=' + v.project.code + ' backend=' + ((v.desk && v.desk.backend) || '-') + ' lanes.min=' + ((v.lanes && v.lanes.min) || '-') + ' units=' + units.length + ' models: ' + (ms || '-') + '\n');
    } else {
      const d = C.lineDiff((existing || '').split('\n'), cfgText.split('\n'));
      say('Changes to ' + cfgFile + ':\n' + (d.length ? d.join('\n') : '(no change)') + '\n');
    }
    // what is shown, taken again after `y`: a project that changed in between is refused
    const look = () => {
      const state = hooksState(dir).state;
      const list = installerTargets(dir, state, draft, cfgText !== null, newProfile ? profFile : null);
      let cfg = null; try { cfg = fs.readFileSync(cfgFile, 'base64'); } catch (e) { /* absent */ }
      return { list, key: JSON.stringify([state, list, cfg]) };
    };
    const shown = look();
    say('Hooks: ' + hs.state + '\nInstaller targets:\n');
    for (const t of shown.list) say(listLine(t));
    say(kept ? 'Continue? [y/N] ' : 'Apply? [y/N] ');
    if (!/^[yY]$/.test(readLine(tty.r).trim())) { say('\n'); console.log('not applied'); return 1; }
    // step 6
    const again = () => { const b = unsafeDir(dir); if (b) { say('\n'); console.log(b); return false; } return true; };
    if (!again()) return 1;
    if (look().key !== shown.key) { say('\n'); console.log('changed since shown: not applied'); return 1; }
    if (cfgText !== null) {
      if (!again()) return 1;
      try {
        if (!fs.existsSync(path.join(dir, '.agency'))) fs.mkdirSync(path.join(dir, '.agency'));
        if (!again()) return 1;
        writeNew(cfgFile, cfgText, 0o644);
      } catch (e) { say('\n'); console.log('unsafe_file project.yml:0'); return 1; }
    }
    if (newProfile) {
      if (!again()) return 1;
      try { writeProfile(profFile, profileText(newProfile)); } catch (e) { say('\n'); console.log('unsafe_file user-profile:0'); return 1; }
    }
    if (!again()) return 1;
    say('\n');
    const r = require('child_process').spawnSync('/bin/sh', [INSTALLER, dir], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: { PATH: process.env.PATH || '/usr/bin:/bin', HOME: home } });
    const after = hooksState(dir);
    if (hs.state === 'none' && r.status === 0 && after.state === 'present') {
      console.log(settingsLine(dir)); console.log('hooks: present'); console.log('onboard: done'); return 0;
    }
    if (hs.state === 'present' && r.status === 1 && after.state === 'present') {
      // the installer's lines up to its merge list; no merge line means its link step failed
      const lines = (r.stdout || '').split('\n');
      const merge = path.join(dir, '.claude', 'settings.json') + ' exists: merge the hooks by hand';
      const at = lines.findIndex((l) => l.startsWith(merge));
      for (const t of [(at < 0 ? lines : lines.slice(0, at)).join('\n'), r.stderr || '']) {
        if (t) process.stdout.write(clean(t, '\n\t') + (t.endsWith('\n') ? '' : '\n'));
      }
      console.log(settingsLine(dir)); console.log(after.other ? 'hooks: present, ' + after.other + ' other' : 'hooks: present');
      console.log(at < 0 ? 'onboard: links failed' : 'onboard: done'); return at < 0 ? 1 : 0;
    }
    if (hs.state === 'other' && r.status === 1) {
      process.stdout.write(r.stdout || ''); console.log('hooks: merge by hand'); return 1;
    }
    console.log('hooks: failed');
    return 1;
  } catch (e) {
    if (e instanceof Stop) { console.log('too many invalid answers'); return 1; }
    throw e;
  } finally {
    fs.rmSync(draftDir, { recursive: true, force: true });
  }
}

function main(argv) {
  const cmd = argv[0];
  if (cmd === 'models') return cmdModels(argv.slice(1));
  if (cmd === 'mode') return cmdMode(argv.slice(1));
  if (cmd === 'plan') return cmdPlan(argv.slice(1));
  if (cmd === 'onboard') return cmdOnboard(argv.slice(1));
  return usage();
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));
