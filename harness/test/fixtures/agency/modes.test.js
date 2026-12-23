'use strict';
// harness/test/fixtures/agency/modes.test.js: spec 0042 AC-1, AC-2, AC-4, AC-5, AC-6 (F1-T1b, F1-T3).
// Prints "ok  <name>" / "FAIL <name>"; run by harness/test/agency.sh. Temp HOME only, never the real ~/.agency
// or ~/.config/agency. Profile writes are driven only through the pty (pty-seq.py / pty-run.py); no env var answers.
const fs = require('fs');
const os = require('os');
const path = require('path');
const CP = require('child_process');
const execFileSync = CP.execFileSync;
// Own spawn wrapper (QA-R2-02): own session (detached) and never inherited stdio, so a child cannot reach a real terminal.
const spawnSync = (cmd, args, o) => { const x = Object.assign({}, o || {}, { detached: true }); if (!x.stdio) { x.stdio = [x.input !== undefined ? 'pipe' : 'ignore', 'pipe', 'pipe']; } else x.stdio = x.stdio.map((v) => (v === 'inherit' ? 'ignore' : v)); return CP.spawnSync(cmd, args, x); };

const REPO = path.resolve(__dirname, '..', '..', '..', '..');
const AGENCY = path.join(REPO, 'harness', 'bin', 'agency.js');
const CFG = path.join(REPO, 'harness', 'bin', 'agency-config.js');
const C = require(CFG);
const FLOOR = require(path.join(REPO, 'harness', 'agency-floor.js'));
const PTYSEQ = path.join(REPO, 'harness', 'test', 'fixtures', 'penpot', 'pty-seq.py');
const PTYRUN = path.join(__dirname, 'pty-run.py');
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'modes-test-'));
process.on('exit', () => fs.rmSync(T, { recursive: true, force: true }));

let fails = 0;
const say = (okv, name, why) => { if (okv) console.log('ok    ' + name); else { fails++; console.log('FAIL  ' + name + (why ? ' (' + String(why).slice(0, 300) + ')' : '')); } };
let n = 0;
const mk = (p) => { const d = path.join(T, p + '-' + (++n)); fs.mkdirSync(d, { recursive: true }); return d; };
const cleanEnv = (home) => Object.assign({}, process.env, { HOME: home, COMPANY_TEST_MODE: '', AGENCY_TEST_TTY: '' });
const profFile = (home) => path.join(home, '.config', 'agency', 'user-profile.yml');
const putProfile = (home, text) => {
  const d = path.join(home, '.config', 'agency');
  fs.mkdirSync(d, { recursive: true, mode: 0o700 });
  fs.writeFileSync(profFile(home), text, { mode: 0o600 });
};
const projectWith = (extra) => { // a cwd carrying .agency/project.yml
  const d = mk('proj');
  fs.mkdirSync(path.join(d, '.agency'));
  const f = path.join(d, '.agency', 'project.yml');
  fs.writeFileSync(f, 'schema: 1\nproject:\n  code: SOL\n  title: "Solo"\n  human_language: tr\ndesk:\n  backend: local\nstacks: [dotnet, react]\n' + extra);
  return { dir: d, file: f };
};
const models = (home, cwd, args) => spawnSync('node', [AGENCY, 'models', ...(args || [])], { encoding: 'utf8', detached: true, cwd: cwd || mk('cwd'), env: cleanEnv(home) });
const seq = (home, cwd, script, args) => spawnSync('python3', [PTYSEQ, JSON.stringify(script), 'node', AGENCY, ...args], { encoding: 'utf8', detached: true, cwd: cwd || mk('cwd'), env: cleanEnv(home) });
const noTty = (home, cwd, args) => spawnSync('python3', [PTYRUN, 'none', 'node', AGENCY, ...args], { encoding: 'utf8', detached: true, cwd: cwd || mk('cwd'), env: cleanEnv(home) });
const plain = (home, args) => spawnSync('node', [AGENCY, ...args], { encoding: 'utf8', detached: true, cwd: mk('cwd'), env: cleanEnv(home) });
const res = (home, projectFile) => C.resolveModels({ root: REPO, home, projectFile });
const homeWith = (text) => { const h = mk('home'); if (text !== null) putProfile(h, text); return h; };

const core = C.loadCore(REPO);
const modes = C.loadModes(REPO);
const gates = FLOOR.VERIFYING_UNITS;
const rank = (m) => FLOOR.MODEL_RANK[m];

// ------------------------------------------------------------------ AC-1 resolution
function ac1() {
  for (const m of C.MODES) {
    for (const k of ['lane2', 'lane3']) for (const u of Object.keys(modes[m][k] || {})) say(core.units.has(u), 'AC-1 modes.yml ' + m + '.' + k + '.' + u + ' is a core unit');
  }
  // table: every mode, lanes 1..3; expected from modes.yml over frontmatter
  for (const m of C.MODES) {
    const base = m === 'custom' ? 'balanced' : m;
    const h = homeWith('schema: 1\nmode: ' + m + '\n');
    const r = res(h);
    let bad = [];
    for (const u of Object.keys(r.units)) for (const l of [1, 2, 3]) {
      const named = (modes[base]['lane' + l] || {})[u];
      const exp = named || r.units[u][l].frontmatter;
      const src = named ? 'mode ' + m : 'frontmatter';
      if (r.units[u][l].model !== exp || r.units[u][l].source !== src) bad.push(u + ' L' + l);
    }
    say(bad.length === 0 && r.mode === m, 'AC-1 table mode ' + m + ' lanes 1-3 (model and source)', bad.join(','));
  }
  // source: custom pairs, every lane
  const hc = homeWith('schema: 1\nmode: custom\nmodels:\n  ops-steward: sonnet\n  software-architect: sonnet\n');
  const rc = res(hc);
  say([1, 2, 3].every((l) => rc.units['ops-steward'][l].model === 'sonnet' && rc.units['ops-steward'][l].source === 'mode custom'), 'AC-1 source custom models in every lane');
  say(rc.units['software-architect'][3].model === 'sonnet' && rc.units['appsec'][3].model === 'opus', 'AC-1 custom starts from balanced and applies pairs on top');
  // audit-heavy
  const ah = projectWith('profile: audit-heavy\n');
  const hb = homeWith('schema: 1\nmode: balanced\n');
  const rb = res(hb, ah.file);
  say([1, 2, 3].every((l) => ['qa-engineer', 'quality-office'].every((u) => rb.units[u][l].model === 'opus' && rb.units[u][l].source === 'profile audit-heavy')), 'AC-1 audit-heavy + balanced: qa-engineer and quality-office opus in every lane');
  const he = homeWith('schema: 1\nmode: economic\n');
  const re = res(he, ah.file);
  say(re.units['internal-auditor'][3].model === 'opus' && re.units['business-analyst'][3].model === 'sonnet', 'AC-1 audit-heavy + economic: internal-auditor opus, business-analyst sonnet in lane 3', re.units['internal-auditor'][3].model + '/' + re.units['business-analyst'][3].model);
  // project models wins over profile and mode
  const pw = projectWith('profile: audit-heavy\nmodels:\n  qa-engineer: sonnet\n  software-architect: sonnet\n');
  const rp = res(hb, pw.file);
  say(rp.units['qa-engineer'][2].model === 'sonnet' && rp.units['qa-engineer'][2].source === 'project' && rp.units['quality-office'][2].source === 'profile audit-heavy' && rp.units['software-architect'][3].model === 'sonnet' && rp.units['software-architect'][3].source === 'project', 'AC-1 project models: wins over profile and mode');
  // E-1: balanced lane 3 opus units
  const e1 = ['software-architect', 'business-analyst', 'appsec', 'internal-auditor'].sort();
  const rbal = res(hb);
  const opus3 = Object.keys(rbal.units).filter((u) => rbal.units[u][3].model === 'opus').sort();
  say(JSON.stringify(opus3) === JSON.stringify(e1), 'AC-1 E-1 units equal the lane 3 opus units of balanced', opus3.join(','));
  // balanced == no profile on audit-heavy, mobile-studio, project with models:
  const none = homeWith(null);
  for (const [nm, extra] of [['audit-heavy', 'profile: audit-heavy\n'], ['mobile-studio', 'profile: mobile-studio\n'], ['models:', 'models:\n  ops-steward: sonnet\n']]) {
    const p = projectWith(extra);
    say(JSON.stringify(res(hb, p.file).units) === JSON.stringify(res(none, p.file).units), 'AC-1 balanced equals no profile on ' + nm);
  }
  say(JSON.stringify(rbal.units) === JSON.stringify(res(none).units), 'AC-1 balanced equals no profile (no project)');
}

// ------------------------------------------------------------------ AC-2 floor and validate
function ac2() {
  for (const u of gates) {
    const t = fs.readFileSync(path.join(REPO, '.claude', 'agents', u + '.md'), 'utf8').split('\n').slice(0, 40).join('\n');
    const m = /^model:\s*(\w+)/m.exec(t);
    say(m && rank(m[1]) >= rank('sonnet'), 'AC-2 frontmatter ' + u + ' >= sonnet', m && m[1]);
  }
  for (const m of C.MODES) {
    const r = res(homeWith('schema: 1\nmode: ' + m + '\n'));
    const low = [];
    for (const u of gates) for (const l of [1, 2, 3]) if (r.units[u] && rank(r.units[u][l].model) < 1) low.push(u + ' L' + l);
    say(low.length === 0, 'AC-2 every gate unit >= sonnet in mode ' + m + ' lanes 1-3', low.join(','));
  }
  const modesText = fs.readFileSync(path.join(REPO, 'harness', 'agency', 'modes.yml'), 'utf8');
  const v = (file) => spawnSync('node', [CFG, 'validate', file], { encoding: 'utf8', detached: true });
  const d = mk('bad');
  let r = v(path.join(REPO, 'harness', 'agency', 'modes.yml'));
  say(r.status === 0, 'AC-2 validate accepts the shipped modes.yml', r.stdout + r.stderr);
  // modes.yml copy with a gate unit on haiku (in an existing mode and in custom)
  const copy = path.join(d, 'modes.yml');
  fs.writeFileSync(copy, modesText.replace(/(economic:\n  main: sonnet\n  lane3:\n)/, '$1    qa-engineer: haiku\n'));
  r = v(copy);
  say(r.status !== 0 && /verifier_model_floor/.test(r.stdout + r.stderr), 'AC-2 modes.yml copy with a gate unit on haiku -> verifier_model_floor', r.stdout + r.stderr);
  fs.writeFileSync(copy, modesText.replace(/custom:\n  main: opus\n?/, 'custom:\n  main: opus\n  lane3:\n    quality-office: haiku\n'));
  r = v(copy);
  say(r.status !== 0 && /verifier_model_floor/.test(r.stdout + r.stderr), 'AC-2 custom entry with a gate unit on haiku -> verifier_model_floor', r.stdout + r.stderr);
  // project file with a gate unit on haiku
  const p = projectWith('models:\n  spec-critic: haiku\n');
  r = v(p.file);
  say(r.status !== 0 && /verifier_model_floor/.test(r.stdout + r.stderr), 'AC-2 project file with a gate unit on haiku -> verifier_model_floor', r.stdout + r.stderr);
  // mode custom qa-engineer=haiku: exit 2, code, nothing written
  const h = mk('home');
  r = plain(h, ['mode', 'custom', 'qa-engineer=haiku']);
  say(r.status === 2 && /verifier_model_floor/.test(r.stdout + r.stderr) && !fs.existsSync(path.join(h, '.config')), 'AC-2 mode custom qa-engineer=haiku exits 2, verifier_model_floor, writes nothing', r.status + ' ' + r.stdout);
  // validate accepts a valid profile, rejects unknown key, mode, plan, unit, model in both kinds
  const okProf = path.join(d, 'user-profile.yml');
  fs.writeFileSync(okProf, 'schema: 1\nmode: custom\nplan: pro\nmodels:\n  ops-steward: sonnet\n');
  r = v(okProf);
  say(r.status === 0, 'AC-2 validate accepts a valid user profile', r.stdout + r.stderr);
  const cases = [
    ['unknown key', 'schema: 1\nmode: balanced\nfoo: 1\n'],
    ['unknown mode', 'schema: 1\nmode: turbo\n'],
    ['unknown plan', 'schema: 1\nmode: balanced\nplan: gold\n'],
    ['unknown unit', 'schema: 1\nmode: custom\nmodels:\n  no-such-unit: opus\n'],
    ['unknown model', 'schema: 1\nmode: custom\nmodels:\n  ops-steward: gpt\n'],
    ['models with non-custom mode', 'schema: 1\nmode: balanced\nmodels:\n  ops-steward: opus\n'],
  ];
  for (const [nm, text] of cases) {
    fs.writeFileSync(okProf, text);
    r = v(okProf);
    say(r.status !== 0, 'AC-2 validate rejects user profile: ' + nm, r.stdout);
  }
  const mcases = [
    ['unknown key', modesText + 'extra: 1\n'],
    ['unknown mode', modesText + 'turbo:\n  main: opus\n'],
    ['unknown unit', modesText.replace('    appsec: opus\nbalanced:', '    no-such-unit: opus\nbalanced:')],
    ['unknown model', modesText.replace('main: sonnet', 'main: gpt')],
  ];
  for (const [nm, text] of mcases) {
    fs.writeFileSync(copy, text);
    r = v(copy);
    say(r.status !== 0, 'AC-2 validate rejects modes.yml: ' + nm, r.stdout);
  }
}

// ------------------------------------------------------------------ AC-4 mode and plan writes (pty)
const YES = [['Apply? [y/N]', 'y']];
const NO = [['Apply? [y/N]', 'n']];
function ac4() {
  // mode with y: file 600, directory 700, content
  let h = mk('home');
  let r = seq(h, null, YES, ['mode', 'economic']);
  const f = profFile(h);
  const st = fs.existsSync(f) ? fs.statSync(f) : null;
  const dst = fs.existsSync(path.dirname(f)) ? fs.statSync(path.dirname(f)) : null;
  say(r.status === 0 && st && (st.mode & 0o777) === 0o600 && dst && (dst.mode & 0o777) === 0o700, 'AC-4 mode on a pty + y writes file 600, directory 700', r.status + ' ' + (st && (st.mode & 0o777).toString(8)) + ' ' + (dst && (dst.mode & 0o777).toString(8)));
  say(st && fs.readFileSync(f, 'utf8') === 'schema: 1\nmode: economic\n', 'AC-4 mode writes the expected profile text');
  say(fs.readdirSync(path.dirname(f)).join(',') === 'user-profile.yml', 'AC-4 no temporary file left behind', fs.readdirSync(path.dirname(f)).join(','));
  // custom with pairs, valid, and the stored profile is accepted by the validator
  h = mk('home');
  r = seq(h, null, YES, ['mode', 'custom', 'ops-steward=sonnet', 'software-architect=opus']);
  let ok = r.status === 0;
  try { const p = C.readUserProfile(profFile(h), REPO); ok = ok && p.mode === 'custom' && p.models['ops-steward'] === 'sonnet'; } catch (e) { ok = false; }
  say(ok, 'AC-4 mode custom with pairs writes a valid profile', r.status + ' ' + r.stdout);
  // pre-existing profile with loose permissions ends 600/700 after a write
  h = mk('home');
  fs.mkdirSync(path.join(h, '.config', 'agency'), { recursive: true, mode: 0o755 });
  fs.writeFileSync(profFile(h), 'schema: 1\nmode: balanced\n', { mode: 0o644 });
  r = seq(h, null, YES, ['mode', 'maximum']);
  say(r.status === 0 && (fs.statSync(profFile(h)).mode & 0o777) === 0o600 && (fs.statSync(path.dirname(profFile(h))).mode & 0o777) === 0o700, 'AC-4 a rewrite tightens file to 600 and directory to 700');
  // n and no terminal leave the file byte-identical (and absent stays absent)
  h = homeWith('schema: 1\nmode: balanced\nplan: max\n');
  const before = fs.readFileSync(profFile(h));
  r = seq(h, null, NO, ['mode', 'economic']);
  say(r.status === 1 && Buffer.compare(before, fs.readFileSync(profFile(h))) === 0, 'AC-4 n leaves the profile byte-identical (exit 1)', r.status);
  r = noTty(h, null, ['mode', 'economic']);
  say(r.status === 3 && Buffer.compare(before, fs.readFileSync(profFile(h))) === 0, 'AC-4 no terminal: exit 3, profile byte-identical', r.status + ' ' + r.stdout);
  r = noTty(h, null, ['plan', 'pro']);
  say(r.status === 3 && Buffer.compare(before, fs.readFileSync(profFile(h))) === 0, 'AC-4 plan with no terminal: exit 3, profile byte-identical', r.status);
  const h0 = mk('home');
  r = seq(h0, null, NO, ['mode', 'economic']);
  say(r.status === 1 && !fs.existsSync(path.join(h0, '.config')), 'AC-4 n with no profile creates nothing', r.status);
  r = noTty(h0, null, ['mode', 'economic']);
  say(r.status === 3 && !fs.existsSync(path.join(h0, '.config')), 'AC-4 no terminal with no profile creates nothing', r.status);
  // exit 2: unknown value, unit, model, pairs with non-custom
  const h2 = mk('home');
  const bad = [
    ['unknown mode', ['mode', 'turbo']], ['no mode', ['mode']], ['unknown unit', ['mode', 'custom', 'no-such-unit=opus']],
    ['unknown model', ['mode', 'custom', 'ops-steward=gpt']], ['pair with economic', ['mode', 'economic', 'ops-steward=opus']],
    ['pair with balanced', ['mode', 'balanced', 'ops-steward=opus']], ['malformed pair', ['mode', 'custom', 'ops-steward']],
    ['duplicate pair', ['mode', 'custom', 'ops-steward=opus', 'ops-steward=sonnet']],
    ['unknown plan', ['plan', 'gold']], ['plan without value', ['plan']], ['plan with two values', ['plan', 'pro', 'max']],
  ];
  for (const [nm, a] of bad) {
    r = seq(h2, null, YES, a);
    say(r.status === 2 && !fs.existsSync(path.join(h2, '.config')), 'AC-4 exit 2 and nothing written: ' + nm, r.status);
  }
  // plan without a stored mode stores the suggested mode, shown before the y
  for (const [plan, sug] of [['pro', 'economic'], ['max', 'balanced'], ['ultra', 'balanced'], ['api', 'balanced']]) {
    const hp = mk('home');
    r = seq(hp, null, YES, ['plan', plan]);
    let pr = null; try { pr = C.readUserProfile(profFile(hp), REPO); } catch (e) { /* stays null */ }
    say(r.status === 0 && pr && pr.mode === sug && pr.plan === plan && r.stdout.indexOf(sug) !== -1 && r.stdout.indexOf(sug) < r.stdout.indexOf('Apply?'), 'AC-4 plan ' + plan + ' without a stored mode stores ' + sug + ', shown before the y', r.status + ' ' + r.stdout);
  }
  // plan asks once about the mode when it differs from the suggestion; n keeps it
  const asked = (out) => out.split('Switch the mode?').length - 1;
  let hk = homeWith('schema: 1\nmode: balanced\n');
  r = seq(hk, null, [['Switch the mode? [y/N]', 'n'], ['Apply? [y/N]', 'y']], ['plan', 'pro']);
  let pr = C.readUserProfile(profFile(hk), REPO);
  say(r.status === 0 && asked(r.stdout) === 1 && pr.mode === 'balanced' && pr.plan === 'pro', 'AC-4 plan pro, stored balanced: asks once, n keeps the mode', r.status + ' ' + r.stdout);
  hk = homeWith('schema: 1\nmode: balanced\n');
  r = seq(hk, null, [['Switch the mode? [y/N]', 'y'], ['Apply? [y/N]', 'y']], ['plan', 'pro']);
  pr = C.readUserProfile(profFile(hk), REPO);
  say(r.status === 0 && pr.mode === 'economic' && pr.plan === 'pro', 'AC-4 plan pro, stored balanced: y switches to economic', r.status + ' ' + r.stdout);
  hk = homeWith('schema: 1\nmode: economic\n');
  r = seq(hk, null, YES, ['plan', 'pro']);
  say(r.status === 0 && asked(r.stdout) === 0 && C.readUserProfile(profFile(hk), REPO).mode === 'economic', 'AC-4 plan pro, stored economic: no mode question', r.stdout);
  // with the mode kept, models --all differs only in plan
  hk = homeWith('schema: 1\nmode: custom\nmodels:\n  ops-steward: sonnet\n');
  const m0 = models(hk, null, ['--all']).stdout;
  r = seq(hk, null, [['Switch the mode? [y/N]', 'n'], ['Apply? [y/N]', 'y']], ['plan', 'pro']);
  const m1 = models(hk, null, ['--all']).stdout;
  const a = m0.split('\n'), b = m1.split('\n');
  const diff = a.map((x, i) => (x !== b[i] ? i : -1)).filter((i) => i >= 0);
  say(r.status === 0 && a.length === b.length && diff.length === 1 && /plan=-/.test(a[diff[0]]) && /plan=pro/.test(b[diff[0]]) && /mode=custom/.test(b[diff[0]]) && /custom/.test(fs.readFileSync(profFile(hk), 'utf8')) && /ops-steward: sonnet/.test(fs.readFileSync(profFile(hk), 'utf8')), 'AC-4 mode kept: models --all differs only in plan (and custom pairs survive)', r.status + ' ' + diff.join(','));
  // symlinked profile and symlinked agency directory are refused (exit 1), targets untouched
  h = mk('home');
  const real = mk('real');
  fs.writeFileSync(path.join(real, 'other.yml'), 'schema: 1\nmode: balanced\n');
  fs.mkdirSync(path.join(h, '.config', 'agency'), { recursive: true, mode: 0o700 });
  fs.symlinkSync(path.join(real, 'other.yml'), profFile(h));
  for (const a2 of [['mode', 'economic'], ['plan', 'pro']]) {
    r = seq(h, null, YES, a2);
    say(r.status === 1 && fs.readFileSync(path.join(real, 'other.yml'), 'utf8') === 'schema: 1\nmode: balanced\n' && fs.lstatSync(profFile(h)).isSymbolicLink(), 'AC-4 symlinked profile refused (exit 1), target untouched: ' + a2[0], r.status + ' ' + r.stdout);
  }
  h = mk('home');
  const realDir = mk('realdir');
  fs.mkdirSync(path.join(h, '.config'), { recursive: true });
  fs.symlinkSync(realDir, path.join(h, '.config', 'agency'));
  for (const a2 of [['mode', 'economic'], ['plan', 'pro']]) {
    r = seq(h, null, YES, a2);
    say(r.status === 1 && fs.readdirSync(realDir).length === 0, 'AC-4 symlinked agency directory refused (exit 1), nothing written: ' + a2[0], r.status + ' ' + r.stdout + ' ' + fs.readdirSync(realDir));
  }
  // the temporary name carries the child's pid, which is predictable; the flags are read from source, the behaviour is shown below
  const src = fs.readFileSync(AGENCY, 'utf8');
  say(/O_EXCL \| fs\.constants\.O_NOFOLLOW/.test(src) && /0o600\)/.test(src), 'AC-4 temporary file is opened O_EXCL|O_NOFOLLOW with mode 600 (read from source)');
  // QA-R1-03: behaviour. `exec` keeps the shell's pid, so $$ is the node pid and the tmp name is known ahead:
  // a symlink planted there must not be followed (target untouched, no profile, non-zero exit)
  {
    const hp = mk('home');
    const dd = path.join(hp, '.config', 'agency');
    fs.mkdirSync(dd, { recursive: true, mode: 0o700 });
    const victim = path.join(hp, 'victim.txt');
    fs.writeFileSync(victim, 'VICTIM\n');
    const sh = 'ln -s "$VICTIM" "$HOME/.config/agency/user-profile.yml.tmp-$$"; exec node "$AG" mode economic';
    const rr = spawnSync('python3', [PTYSEQ, JSON.stringify([['y/N', 'y']]), 'sh', '-c', sh], { encoding: 'utf8', detached: true, cwd: mk('cwd'), env: Object.assign(cleanEnv(hp), { VICTIM: victim, AG: AGENCY }), timeout: 20000 });
    say(fs.readFileSync(victim, 'utf8') === 'VICTIM\n' && !fs.existsSync(path.join(dd, 'user-profile.yml')) && rr.status !== 0 && fs.readdirSync(dd).some((x) => /\.tmp-\d+$/.test(x)), 'AC-4 a symlink planted at the predictable tmp path is not followed: target untouched, no profile, exit non-zero', rr.status + ' ' + fs.readdirSync(dd) + ' ' + (rr.stdout || '').slice(-120));
  }
  // S-02 / QA-R1-04: resolveModels with profileText never opens the profile by path
  {
    const hp = mk('home');
    fs.mkdirSync(path.join(hp, '.config', 'agency'), { recursive: true, mode: 0o700 });
    fs.symlinkSync(path.join(hp, 'nowhere'), profFile(hp)); // by path this is unsafe and would give userInvalid
    const pf = profFile(hp);
    const seen = [];
    const names = ['openSync', 'readFileSync', 'lstatSync', 'statSync'];
    const orig = names.map((nme) => fs[nme]);
    names.forEach((nme, i) => { fs[nme] = function (f, ...rest) { if (typeof f === 'string' && f === pf) seen.push(nme); return orig[i].call(fs, f, ...rest); }; });
    let rv;
    try { rv = C.resolveModels({ root: REPO, home: hp, projectFile: null, profileText: 'schema: 1\nmode: economic\nplan: pro\n' }); } finally { names.forEach((nme, i) => { fs[nme] = orig[i]; }); }
    say(seen.length === 0 && rv.mode === 'economic' && rv.plan === 'pro' && !rv.userInvalid, 'S-02 resolveModels with profileText does not touch the profile path', seen.join(',') + ' ' + rv.mode);
    const rn = C.resolveModels({ root: REPO, home: hp, projectFile: null, profileText: null });
    say(rn.mode === 'balanced' && !rn.userInvalid, 'S-02 profileText null means no profile (no path read)');
    const rb = C.resolveModels({ root: REPO, home: hp, projectFile: null, profileText: 'mode: nonsense\n' });
    say(rb.userInvalid === true, 'S-02 invalid profileText gives userInvalid');
    const ro = spawnSync('node', [AGENCY, 'models'], { encoding: 'utf8', detached: true, cwd: mk('cwd'), env: cleanEnv(hp) });
    say(/profile invalid -> balanced/.test(ro.stdout), 'S-02 the models command reads through the checked open (symlinked profile is invalid)', ro.stdout);
  }
  // no project file changes
  const pj = projectWith('');
  const pbefore = fs.readFileSync(pj.file);
  h = mk('home');
  seq(h, pj.dir, YES, ['mode', 'maximum']);
  seq(h, pj.dir, [['Switch the mode? [y/N]', 'n'], ['Apply? [y/N]', 'y']], ['plan', 'pro']);
  say(Buffer.compare(pbefore, fs.readFileSync(pj.file)) === 0 && fs.readdirSync(path.join(pj.dir, '.agency')).join(',') === 'project.yml' && fs.readdirSync(pj.dir).join(',') === '.agency', 'AC-4 no project file changes');
  // onboard is not part of T1a
  r = plain(h, ['onboard']);
  say(r.status === 3, 'AC-4 onboard without a terminal exits 3 (REFUSED: needs your terminal)', r.status);
  // git with an empty environment (deskHoldsRecords) resolves
  let gitOk = false; let why = '';
  try { gitOk = /git version/.test(execFileSync('git', ['-c', 'core.fsmonitor=', '-c', 'core.hooksPath=/dev/null', '--no-pager', '--version'], { env: {}, stdio: ['ignore', 'pipe', 'pipe'] }).toString()); } catch (e) { why = e.code || e.message; }
  say(gitOk, 'AC-4 note: git resolves with env {} (deskHoldsRecords hardening works without PATH)', why);
}

// ------------------------------------------------------------------ AC-5 models output
function ac5() {
  const hah = homeWith('schema: 1\nmode: balanced\nplan: max\n');
  const ah = projectWith('profile: audit-heavy\n');
  let r = models(hah, ah.dir, ['--lane', '3']);
  const lines = r.stdout.split('\n');
  say(r.status === 0 && lines[0] === 'mode=balanced plan=max' && Buffer.byteLength(r.stdout) <= 1500, 'AC-5 models --lane 3 prints mode and plan first, <= 1,500 bytes', r.status + ' ' + r.stdout);
  const ahLines = lines.filter((l) => / profile audit-heavy$/.test(l));
  say(ahLines.length === 4 && ['appsec', 'internal-auditor', 'qa-engineer', 'quality-office'].every((u) => ahLines.some((l) => l.startsWith(u + ' opus '))), 'AC-5 audit-heavy: four profile units show source "profile audit-heavy"', ahLines.join('|'));
  const diffOnly = lines.slice(1).every((l) => { const m = /^(\S+) (\w+) (.+)$/.exec(l); if (!m) return /^\+\d+ more$/.test(l) || l === ''; const fm = /^model:\s*(\w+)/m.exec(fs.readFileSync(path.join(REPO, '.claude', 'agents', m[1] + '.md'), 'utf8')); return fm[1] !== m[2]; });
  say(diffOnly, 'AC-5 only units whose model differs from frontmatter are listed');
  const noPlan = models(homeWith(null), null, ['--lane', '3']);
  say(noPlan.status === 0 && noPlan.stdout.split('\n')[0] === 'mode=balanced plan=-', 'AC-5 no profile: mode=balanced plan=-', noPlan.stdout);
  r = models(hah, ah.dir, ['--all']);
  const all = r.stdout.split('\n');
  const unitsPrinted = all.filter((l) => /^[a-z-]+ L1 /.test(l));
  say(r.status === 0 && all[1] === 'main=opus (advice)' && unitsPrinted.length === core.units.size && unitsPrinted.every((l) => /L1 \w+ [^;]+; L2 \w+ [^;]+; L3 \w+ /.test(l)), 'AC-5 --all prints every core unit for lanes 1-3 with model and source, and main advice', unitsPrinted.length + '/' + core.units.size);
  say(models(hah, ah.dir, ['--all', '--lane', '2']).stdout.split('\n').slice(2).filter(Boolean).every((l) => /^[a-z-]+ L2 /.test(l)), 'AC-5 --all --lane 2 prints lane 2 only');
  for (const a of [['--lane'], ['--lane', '4'], ['--lane', '0'], ['--lane', 'x'], ['--lane', '1', '--lane', '2'], ['--bogus'], ['foo'], ['/etc/passwd']]) {
    r = models(hah, null, a);
    say(r.status === 2, 'AC-5 argument ' + JSON.stringify(a) + ' exits 2', r.status);
  }
  // invalid profile: prints "profile invalid -> balanced", no file text
  const secret = 'ZQ-SECRET-TEXT-9';
  for (const [nm, text] of [['unknown key', 'schema: 1\nmode: balanced\n' + secret + ': 1\n'], ['unknown mode', 'schema: 1\nmode: ' + secret + '\n'], ['garbage', secret + '\n\x00\n']]) {
    const hi = homeWith(text);
    r = models(hi, null, ['--lane', '3']);
    say(r.status === 0 && r.stdout.split('\n')[0] === 'profile invalid -> balanced' && r.stdout.indexOf(secret) === -1 && r.stderr.indexOf(secret) === -1 && /mode=balanced/.test(r.stdout), 'AC-5 invalid profile (' + nm + ') prints profile invalid -> balanced, no file text', r.stdout + r.stderr);
  }
  const hs = mk('home');
  fs.mkdirSync(path.join(hs, '.config', 'agency'), { recursive: true, mode: 0o700 });
  const tgt = path.join(mk('real'), 't.yml');
  fs.writeFileSync(tgt, 'schema: 1\nmode: maximum\n');
  fs.symlinkSync(tgt, profFile(hs));
  r = models(hs, null, ['--lane', '3']);
  say(r.status === 0 && r.stdout.split('\n')[0] === 'profile invalid -> balanced' && /mode=balanced/.test(r.stdout), 'AC-5 symlinked profile is invalid -> balanced', r.stdout);
  // read-only: nothing written, no terminal needed
  const hr = homeWith('schema: 1\nmode: economic\nplan: pro\n');
  const snap = () => fs.readdirSync(path.join(hr, '.config', 'agency')).map((f) => f + ':' + fs.readFileSync(path.join(hr, '.config', 'agency', f), 'utf8')).join('|') + '|' + fs.readdirSync(hr).join(',');
  const s0 = snap();
  r = spawnSync('python3', [PTYRUN, 'none', 'node', AGENCY, 'models', '--all'], { encoding: 'utf8', detached: true, cwd: ah.dir, env: cleanEnv(hr) });
  say(r.status === 0 && snap() === s0 && /mode=economic plan=pro/.test(r.stdout), 'AC-5 models needs no terminal and writes nothing', r.status + ' ' + r.stdout);
  // output size bound holds when the list is long
  const hm = homeWith('schema: 1\nmode: maximum\n');
  r = models(hm, null, ['--lane', '2']);
  say(Buffer.byteLength(r.stdout) <= 1500, 'AC-5 --lane 2 within 1,500 bytes', Buffer.byteLength(r.stdout));
}

// ------------------------------------------------------------------ AC-6 session start (F1-T3)
// Runs harness/session-start.js from the repo (so these cases pass only once the REQ-6 change is installed), with a
// temp HOME and a temp git repo; the SessionStart JSON carries the cwd. Never touches the real HOME.
function ac6() {
  const SS = path.join(REPO, 'harness', 'session-start.js');
  const DCOMMON = require(path.join(REPO, 'harness', 'bin', 'desk', 'common.js'));
  const gitRepo = (extra) => { // a git repo carrying .agency/project.yml (or none when extra === null)
    const p = extra === null ? { dir: mk('proj') } : projectWith(extra);
    execFileSync('git', ['init', '-q', p.dir]);
    return p;
  };
  const start = (home, cwd) => {
    const r = spawnSync('node', [SS], { input: JSON.stringify({ hook_event_name: 'SessionStart', cwd }), encoding: 'utf8', detached: true, cwd: cwd, env: cleanEnv(home), timeout: 15000 });
    return { status: r.status, lines: String(r.stdout || '').split('\n').filter(Boolean), out: String(r.stdout || ''), err: String(r.stderr || '') };
  };
  const modelsOf = (r) => r.lines.filter((l) => /^models:/.test(l));

  // 1. mobile-studio fixture without models:, economic + pro: second line, exact
  const h1 = homeWith('schema: 1\nmode: economic\nplan: pro\n');
  const p1 = gitRepo('profile: mobile-studio\n');
  let r = start(h1, p1.dir);
  say(r.status === 0 && r.lines[1] === 'models: mode=economic plan=pro L3 business-analyst=sonnet internal-auditor=sonnet', 'AC-6 mobile-studio economic pro: second line is the exact models line', r.out);
  say(modelsOf(r).length === 1, 'AC-6 exactly one models: line with a profile', r.out);

  // 2. audit-heavy, balanced, no plan
  const h2 = homeWith('schema: 1\nmode: balanced\n');
  const p2 = gitRepo('profile: audit-heavy\n');
  r = start(h2, p2.dir);
  say(r.status === 0 && r.lines[1] === 'models: mode=balanced plan=- all qa-engineer=opus quality-office=opus L1 appsec=opus internal-auditor=opus L2 appsec=opus internal-auditor=opus', 'AC-6 audit-heavy balanced no plan: second line is the exact models line', r.out);

  // 3. more than 6 pairs: exactly 6 shown, then +<n>
  const h3 = homeWith('schema: 1\nmode: maximum\n');
  r = start(h3, p2.dir);
  const l3 = r.lines[1] || '';
  const pairs3 = (l3.match(/ [a-z0-9-]+=[a-z0-9.-]+/g) || []).filter((x) => !/ (mode|plan)=/.test(x));
  say(/^models: mode=maximum plan=- /.test(l3) && /\+[1-9][0-9]*$/.test(l3) && pairs3.length === 6, 'AC-6 over 6 pairs: six pairs then +<n>', l3);

  // 4. no .agency/project.yml: the models line follows the onboarding line
  const p4 = gitRepo(null);
  r = start(h1, p4.dir);
  say(/^agency: no project config -> onboarding/.test(r.lines[0] || '') && /^models: mode=economic plan=pro( |$)/.test(r.lines[1] || ''), 'AC-6 without project config the models line follows the onboarding line', r.out);

  // 5. opted-out repo stays silent (even with a profile)
  const h5 = homeWith('schema: 1\nmode: economic\nplan: pro\n');
  const p5 = gitRepo('profile: mobile-studio\n');
  const savedHome = process.env.HOME;
  try {
    process.env.HOME = h5;
    const repoId = DCOMMON.sha12(DCOMMON.mainWorktree(DCOMMON.repoTop(p5.dir)));
    fs.mkdirSync(path.join(DCOMMON.cacheRoot(), 'optout'), { recursive: true });
    fs.writeFileSync(path.join(DCOMMON.cacheRoot(), 'optout', repoId), '');
  } finally { process.env.HOME = savedHome; }
  r = start(h5, p5.dir);
  say(r.status === 0 && r.out === '', 'AC-6 opted-out repo stays silent', r.out);

  // 6. invalid profile, symlink, FIFO: the invalid line, exit 0, no file text, no block
  const secret = 'ZQ-SECRET-TEXT-6';
  const INV = 'models: profile invalid -> balanced';
  const hi = homeWith('schema: 1\nmode: balanced\n' + secret + ': 1\n');
  r = start(hi, p1.dir);
  say(r.status === 0 && r.lines[1] === INV && r.out.indexOf(secret) === -1 && r.err.indexOf(secret) === -1, 'AC-6 invalid profile gives models: profile invalid -> balanced, no file text', r.out + r.err);
  const hs = mk('home');
  fs.mkdirSync(path.join(hs, '.config', 'agency'), { recursive: true, mode: 0o700 });
  const tgt = path.join(mk('real'), 't.yml');
  fs.writeFileSync(tgt, 'schema: 1\nmode: maximum\n');
  fs.symlinkSync(tgt, profFile(hs));
  r = start(hs, p1.dir);
  say(r.status === 0 && r.lines[1] === INV, 'AC-6 symlinked profile gives the invalid line', r.out);
  const hf = mk('home');
  fs.mkdirSync(path.join(hf, '.config', 'agency'), { recursive: true, mode: 0o700 });
  let fifoOk = true;
  try { execFileSync('mkfifo', [profFile(hf)]); } catch (e) { fifoOk = false; }
  if (fifoOk) {
    const t0 = Date.now();
    r = start(hf, p1.dir);
    say(r.status === 0 && r.lines[1] === INV && Date.now() - t0 < 10000, 'AC-6 FIFO profile gives the invalid line without blocking', r.out);
  } else say(false, 'AC-6 FIFO profile (mkfifo unavailable)');
  const hw = homeWith('schema: 1\nmode: economic\n');
  fs.chmodSync(profFile(hw), 0o666);
  r = start(hw, p1.dir);
  say(r.status === 0 && r.lines[1] === INV, 'AC-6 group/other-writable profile gives the invalid line', r.out);
  const hb = homeWith('schema: 1\nmode: balanced\n# ' + 'x'.repeat(5000) + '\n');
  r = start(hb, p1.dir);
  say(r.status === 0 && r.lines[1] === INV, 'AC-6 profile over 4 KB gives the invalid line', r.out);

  // 7. limits hold; without a profile no mode line is printed and today's models: line (project models:) stays
  r = start(h3, p2.dir);
  say(r.lines.length <= 6 + 3 && Buffer.byteLength(r.lines.slice(0, 6).join('\n') + '\n') <= 1600, 'AC-6 line and byte limits hold', Buffer.byteLength(r.out));
  const hn = homeWith(null);
  const pm = gitRepo('models:\n  ops-steward: sonnet\n');
  r = start(hn, pm.dir);
  say(r.status === 0 && !r.lines.some((l) => /^models: mode=/.test(l)) && r.lines.includes('models: ops-steward=sonnet'), 'AC-6 without a profile today\'s project models: line stays and no mode line appears', r.out);
  const pn = gitRepo('profile: mobile-studio\n');
  r = start(hn, pn.dir);
  say(r.status === 0 && !r.lines.some((l) => /^models:/.test(l)), 'AC-6 without a profile and without project models: no models line', r.out);
}

// ------------------------------------------------------------------ merge-base pins (AC-3 answers, AC-6 no-profile output, QA-R1-05)
// Literals captured once from a worktree of merge-base 43fd998 (the files and the old session start ran from that tree).
function pins() {
  const ONB_43FD998 = "# harness/agency/onboarding.yml: the onboarding questions (spec 0016, AC-38, section 7.7).\n# Nine questions of design v4 plus the Design tool question (spec 0019).\n# Each: prompt, options (closed list), default (used by \"accept all\"), multi, targets (config keys it writes).\n# Free text is never accepted: an answer \"other:<text>\" ends in needs_mapping <question>.\nschema: 1\nlang:\n  prompt: \"Which language should the units use when they talk to you?\"\n  options: [tr, en, de, fr, es]\n  default: en\n  multi: false\n  targets: [project.human_language]\nbackend:\n  prompt: \"Where should the work desk live?\"\n  options: [local, tabtab]\n  default: local\n  multi: false\n  targets: [desk.backend]\nstacks:\n  prompt: \"Which stacks does this project use?\"\n  options: [dotnet, react, rn, flutter, swift, python]\n  default: [dotnet, react]\n  multi: true\n  targets: [stacks, units.enable]\nsurface:\n  prompt: \"Where do users meet the product?\"\n  options: [web, mobile, both, none]\n  default: web\n  multi: false\n  targets: [units.disable]\nteam:\n  prompt: \"Do you work alone or with a team?\"\n  options: [solo, team]\n  default: solo\n  multi: false\n  targets: [units.enable]\nprofile:\n  prompt: \"Which profile fits best?\"\n  options: [solo-web, mobile-studio, audit-heavy]\n  default: solo-web\n  multi: false\n  targets: [profile]\nbudget:\n  prompt: \"How much should the pipeline spend on models?\"\n  options: [low, balanced, high]\n  default: balanced\n  multi: false\n  targets: [models]\nstrictness:\n  prompt: \"How strict should the gates be?\"\n  options: [standard, strict]\n  default: standard\n  multi: false\n  targets: [lanes.min, envelope.add, gates.add.lane2]\ndesign:\n  prompt: \"Which design tool do you use?\"\n  options: [penpot, none]\n  default: none\n  multi: false\n  targets: [design.tool, design.penpot.project_name]\n";
  const PROJ_43FD998 = "# surface: none\nschema: 1\nproject:\n  code: AGNCY\n  human_language: tr\ndesk:\n  backend: tabtab\nstacks: []\nprofile: audit-heavy\nunits:\n  disable: [flutter-engineer, product-designer, rn-engineer, swift-engineer]\ndesign:\n  tool: none\n";
  const SITE_DATA_43FD998 = { status: 2, stdout: "", stderr: "usage: site-data.js --write | --check\n" };
  const SS_NONE_43FD998 = "agency: no project config -> onboarding (harness/agency/onboarding.yml) defaults: en tabtab dotnet, react web\n";
  const SS_PROFILE_43FD998 = "agency: SOL local lanes 0-3 units 21 sha12 5188a3bb8667\ndesk: answers 0 · open S 0 · open B 0 · queue 0 · rejected 0\n";
  const SS_MODELS_43FD998 = "agency: SOL local lanes 0-3 units 25 sha12 964c7f8eb86d\ndesk: answers 0 · open S 0 · open B 0 · queue 0 · rejected 0\nmodels: ops-steward=sonnet\n";
  // byte for byte, except that names may be appended to the stacks options line (spec 0048 CB-4)
  const onb = fs.readFileSync(path.join(REPO, 'harness', 'agency', 'onboarding.yml'), 'utf8').split('\n');
  const lit = ONB_43FD998.split('\n');
  const at = lit.indexOf('  options: [dotnet, react, rn, flutter, swift, python]');
  const opt = /^ {2}options: \[(dotnet, react, rn, flutter, swift, python(?:, [a-z0-9-]{1,30})*)\]$/.exec(onb[at] || '');
  const names = opt ? opt[1].split(', ') : [];
  say(!!opt && new Set(names).size === names.length && onb.length === lit.length && onb.every((l, i) => i === at || l === lit[i]), 'AC-3 pin: onboarding.yml equals the 43fd998 literal, appended stacks options aside');
  say(fs.readFileSync(path.join(REPO, '.agency', 'project.yml'), 'utf8') === PROJ_43FD998, 'AC-3 pin: .agency/project.yml equals the 43fd998 literal');
  const sd = spawnSync('node', [path.join(REPO, 'harness', 'bin', 'site-data.js'), path.join(REPO, 'harness', 'agency') + '/'], { encoding: 'utf8', cwd: REPO, env: cleanEnv(mk('home')) });
  say(sd.status === SITE_DATA_43FD998.status && sd.stdout === SITE_DATA_43FD998.stdout && sd.stderr === SITE_DATA_43FD998.stderr, 'AC-3 pin: site-data answer equals the 43fd998 literal', sd.status + ' ' + sd.stdout + sd.stderr);
  const startOut = (extra, root = REPO) => { // a git repo, no user profile; extra === null: no .agency/project.yml
    const p = extra === null ? { dir: mk('proj') } : projectWith(extra);
    execFileSync('git', ['init', '-q', p.dir]);
    const r = spawnSync('node', [path.join(root, 'harness', 'session-start.js')], { input: JSON.stringify({ hook_event_name: 'SessionStart', cwd: p.dir }), encoding: 'utf8', cwd: p.dir, env: cleanEnv(mk('home')), timeout: 15000 });
    return r.status + '|' + r.stdout + '|' + r.stderr;
  };
  const a = startOut(null);
  // The desk word in "defaults:" depends on the host: tabtab where the literal was captured, local on the CI runner.
  say(a === '0|' + SS_NONE_43FD998 + '|' || a === '0|' + SS_NONE_43FD998.replace('en tabtab dotnet', 'en local dotnet') + '|', 'AC-6 pin: no profile, no project config equals the 43fd998 output', a);
  // spec 0048: the two roster pins run a copy of the live code on the 43fd998 roster; the live roster is checked with computed figures
  const frozen = mk('root');
  const roster = path.join(__dirname, 'roster-43fd998');
  fs.cpSync(path.join(REPO, 'harness'), path.join(frozen, 'harness'), { recursive: true, filter: (s) => s !== path.join(REPO, 'harness', 'test') });
  fs.mkdirSync(path.join(frozen, 'profiles'));
  fs.copyFileSync(path.join(roster, 'core.yml'), path.join(frozen, 'harness', 'agency', 'core.yml'));
  fs.copyFileSync(path.join(roster, 'profiles', 'mobile-studio.yml'), path.join(frozen, 'profiles', 'mobile-studio.yml'));
  const onLive = (literal, extra) => {
    const eff = C.effectiveOf(projectWith(extra).file, 'project', REPO);
    return literal.replace(/units \d+ sha12 [0-9a-f]{12}/, 'units ' + eff.units.length + ' sha12 ' + C.sha12(C.canon(eff)));
  };
  [['project config', 'profile: mobile-studio\n', SS_PROFILE_43FD998], ['project models:', 'models:\n  ops-steward: sonnet\n', SS_MODELS_43FD998]].forEach(([what, extra, literal]) => {
    const old = startOut(extra, frozen);
    say(old === '0|' + literal + '|', 'AC-6 pin: no profile, ' + what + ' equals the 43fd998 output', old);
    const now = startOut(extra);
    say(now === '0|' + onLive(literal, extra) + '|', 'AC-6 pin: no profile, ' + what + ' on the live roster', now);
  });
  // QA-R1-05 item 3: extra words after models are a usage error; nothing is written, the mode does not change
  const hm = homeWith('schema: 1\nmode: economic\n');
  const before = fs.readFileSync(profFile(hm), 'utf8');
  const rm = models(hm, null, ['mode', 'maximum']);
  const h0 = mk('home');
  const r0 = models(h0, null, ['mode', 'maximum']);
  say(rm.status === 2 && fs.readFileSync(profFile(hm), 'utf8') === before && r0.status === 2 && !fs.existsSync(path.dirname(profFile(h0))), 'AC-1 models with extra words "mode maximum" exits 2 and writes no profile', rm.status + ' ' + r0.status);
}

// ------------------------------------------------------------------ spec 0046 CB-5 (QA-R6-01): the desk word of the no-config line
function deskWord() {
  const line = (port) => {
    const home = mk('home');
    fs.mkdirSync(path.join(home, '.config', 'tabtab'), { recursive: true });
    fs.writeFileSync(path.join(home, '.config', 'tabtab', 'claude-code.url'), 'http://127.0.0.1:' + port);
    const dir = mk('proj');
    execFileSync('git', ['init', '-q', dir]);
    const r = spawnSync('node', [path.join(REPO, 'harness', 'session-start.js')], { input: JSON.stringify({ hook_event_name: 'SessionStart', cwd: dir }), encoding: 'utf8', cwd: dir, env: { PATH: process.env.PATH, HOME: home, LANG: process.env.LANG || 'C' }, timeout: 15000 });
    return String(r.stdout || '').split('\n')[0];
  };
  const closed = spawnSync(process.execPath, ['-e', 'const s = require("net").createServer().listen(0, "127.0.0.1", () => { process.stdout.write(String(s.address().port)); s.close(); });'], { encoding: 'utf8' }).stdout;
  const none = line(closed);
  say(/^\d+$/.test(closed) && none.includes('en local dotnet'), '0046 CB-5 closed port: defaults say en local dotnet', none);
  const portFile = path.join(mk('stub'), 'port');
  const stub = CP.spawn(process.execPath, ['-e', 'const fs = require("fs"); const s = require("http").createServer((q, r) => r.end("{}")).listen(0, "127.0.0.1", () => { fs.writeFileSync(process.argv[1] + ".tmp", String(s.address().port)); fs.renameSync(process.argv[1] + ".tmp", process.argv[1]); }); setTimeout(() => process.exit(), 60000);', portFile], { stdio: 'ignore', detached: true });
  try {
    for (let i = 0; i < 200 && !fs.existsSync(portFile); i++) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50);
    const up = line(fs.readFileSync(portFile, 'utf8'));
    say(up.includes('en tabtab dotnet'), '0046 CB-5 stub server: defaults say en tabtab dotnet', up);
  } finally { stub.kill(); }
}

// ------------------------------------------------------------------ spec 0046 CB-6 (A-04): economic and maximum, from the table of 0042 section 7.1
function modeTable() {
  const sorted = (v) => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort((a, b) => (a[0] < b[0] ? -1 : 1))) : x));
  const five = { 'software-architect': 'opus', 'business-analyst': 'opus', appsec: 'opus', 'internal-auditor': 'opus', 'spec-critic': 'opus' };
  const table = {
    economic: { main: 'sonnet', lane3: { 'software-architect': 'opus', appsec: 'opus' } },
    maximum: { main: 'opus', lane2: five, lane3: five },
  };
  for (const [m, want] of Object.entries(table)) say(sorted(modes[m]) === sorted(want), '0046 CB-6 modes.yml ' + m + ' equals the 0042 table, every lane and unit', sorted(modes[m]));
}

// ------------------------------------------------------------------ spec 0046 CB-7 (A-05): a test HOME is never the real one; else nothing runs
{
  const h = mk('home');
  const fresh = fs.realpathSync(h) !== fs.realpathSync(os.homedir()) && fs.realpathSync(h).startsWith(fs.realpathSync(os.tmpdir()) + path.sep) && fs.readdirSync(h).length === 0;
  say(fresh, '0046 CB-7 a test HOME is a fresh temporary directory, not os.homedir()', h);
  if (!fresh) process.exit(1);
}

ac1(); ac2(); ac4(); ac5(); ac6(); pins();
modeTable(); deskWord();
console.log(fails === 0 ? 'modes: all passed' : 'modes: ' + fails + ' failed');
process.exitCode = fails === 0 ? 0 : 1;
