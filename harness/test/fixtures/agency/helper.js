'use strict';
// Test helper for harness/test/agency.sh (spec 0016 T-3). Subcommands print "ok <name>" / "FAIL <name> (<why>)".
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync, execFileSync } = require('child_process');

const REPO = path.resolve(__dirname, '..', '..', '..', '..');
const CLI = path.join(REPO, 'harness', 'bin', 'agency-config.js');
const FLOOR = require(path.join(REPO, 'harness', 'agency-floor.js'));
const AC = require(CLI);
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'agency-test-'));
process.on('exit', () => fs.rmSync(T, { recursive: true, force: true }));

let fails = 0;
const say = (okv, name, why) => { if (okv) console.log('ok    ' + name); else { fails++; console.log('FAIL  ' + name + (why ? ' (' + why + ')' : '')); } };
const cli = (args, extra) => spawnSync('node', [CLI, ...args], Object.assign({ encoding: 'utf8' }, extra || {}));
const tmpRoot = () => { // a copy of the files a root needs: core, onboarding, profiles
  const r = fs.mkdtempSync(path.join(T, 'root-'));
  fs.mkdirSync(path.join(r, 'harness', 'agency'), { recursive: true });
  fs.mkdirSync(path.join(r, 'profiles'));
  for (const f of ['core.yml', 'onboarding.yml']) fs.copyFileSync(path.join(REPO, 'harness', 'agency', f), path.join(r, 'harness', 'agency', f));
  for (const f of fs.readdirSync(path.join(REPO, 'profiles'))) if (f.endsWith('.yml')) fs.copyFileSync(path.join(REPO, 'profiles', f), path.join(r, 'profiles', f));
  return r;
};
const write = (dir, name, text) => { const p = path.join(dir, name); fs.writeFileSync(p, text); return p; };

// ------------------------------------------------------------------ AC-25 accept + reject table
function reject() {
  for (const f of ['solo-web', 'mobile-studio', 'audit-heavy']) {
    const r = cli(['validate', path.join(REPO, 'profiles', f + '.yml')]);
    say(r.status === 0, 'AC-25 accepts profile ' + f, r.stdout);
  }
  for (const f of ['ok-solo', 'ok-mobile', 'ok-strict']) {
    const r = cli(['validate', path.join(__dirname, f + '.yml')]);
    say(r.status === 0, 'AC-25 accepts fixture ' + f, r.stdout);
  }
  const root = tmpRoot();
  write(path.join(root, 'profiles'), 'tight.yml', 'schema: 1\nlanes:\n  min: 2\n  max: 2\n');
  const H = 'schema: 1\nprofile: solo-web\n';
  const M = 'schema: 1\nprofile: mobile-studio\n';
  // [name, text, expected "<code> :<line>"]
  const cases = [
    ['anchor', H + 'stacks: &a [dotnet]\n', 'anchor', 3],
    ['alias', H + 'stacks: *a\n', 'alias', 3],
    ['flow map', H + 'desk: {backend: local}\n', 'flow_map', 3],
    ['block scalar', H + 'project:\n  title: |\n', 'block_scalar', 4],
    ['tab indent', H + 'project:\n\tcode: ABC\n', 'tab_indent', 4],
    ['multi-document', 'schema: 1\n---\nprofile: solo-web\n', 'multi_document', 2],
    ['unknown key', H + 'foo: 1\n', 'unknown_key', 3],
    ['unknown nested key', H + 'desk:\n  url: x\n', 'unknown_key', 4],
    ['address key rejected', H + 'desk:\n  tabtab:\n    url: x\n', 'unknown_key', 4],
    ['proto key __proto__', H + '__proto__: 1\n', 'proto_key', 3],
    ['proto key constructor', H + 'constructor: 1\n', 'proto_key', 3],
    ['proto key prototype', H + 'prototype: 1\n', 'proto_key', 3],
    ['proto key nested', H + 'desk:\n  __proto__: x\n', 'proto_key', 4],
    ['duplicate key', H + 'desk:\n  backend: local\n  backend: tabtab\n', 'duplicate_key', 5],
    ['unquoted ": "', H + 'project:\n  title: a: b\n', 'bad_scalar', 4],
    ['unquoted " #"', H + 'project:\n  title: a #b\n', 'bad_scalar', 4],
    ['null', H + 'project:\n  title: null\n', 'null_rejected', 4],
    ['tilde null', H + 'project:\n  title: ~\n', 'null_rejected', 4],
    ['empty value', H + 'project:\n  title:\n', 'null_rejected', 4],
    ['hex int', H + 'lanes:\n  max: 0x2\n', 'bad_scalar', 4],
    ['float', H + 'lanes:\n  max: 1.5\n', 'bad_scalar', 4],
    ['yes where int needed', H + 'lanes:\n  max: yes\n', 'bad_type', 4],
    ['on where int needed', H + 'lanes:\n  max: on\n', 'bad_type', 4],
    ['True (non-core boolean)', H + 'lanes:\n  max: True\n', 'bad_scalar', 4],
    ['leading reserved char', H + 'project:\n  title: @x\n', 'bad_scalar', 4],
    ['tag', H + 'project:\n  title: !!str x\n', 'tag', 4],
    ['depth 4', H + 'gates:\n  add:\n    lane1:\n      x: 1\n', 'too_deep', 6],
    ['disabled core unit', H + 'units:\n  disable: [qa-engineer]\n', 'core_unit_disabled', 4],
    ['disabled ops-steward', H + 'units:\n  disable: [ops-steward]\n', 'core_unit_disabled', 4],
    ['enable+disable same unit', H + 'units:\n  enable: [scout]\n  disable: [scout]\n', 'unit_conflict', 5],
    ['unknown unit', H + 'units:\n  enable: [nobody]\n', 'bad_value', 4],
    ['lanes.min lowered by later layer', 'schema: 1\nprofile: tight\nlanes:\n  min: 1\n', 'lanes_loosened', 4],
    ['lanes.max raised by later layer', 'schema: 1\nprofile: tight\nlanes:\n  max: 3\n', 'lanes_loosened', 4],
    ['lanes.max raised above core', H + 'lanes:\n  max: 3\n', 'lanes_loosened', 4],
    ['lanes max < min', H + 'lanes:\n  min: 3\n', 'lanes_inverted', 3],
    ['appsec disabled, lanes.max > 1', H + 'units:\n  disable: [appsec]\n', 'lane_gate_disabled', 1],
    ['appsec disabled, lanes.max 3', M + 'units:\n  disable: [appsec]\n', 'lane_gate_disabled', 1],
    ['architecture-board disabled, lanes.max > 2', M + 'units:\n  disable: [architecture-board]\n', 'lane_gate_disabled', 1],
    ['spec-critic disabled, lanes.max 2', H + 'units:\n  disable: [spec-critic]\n', 'lane_gate_disabled', 1],
    ['lane 3 gate disabled (quality-office), max 3', M + 'units:\n  disable: [quality-office]\n', 'lane_gate_disabled', 1],
    ['verifier model below sonnet', H + 'models:\n  qa-engineer: haiku\n', 'verifier_model_floor', 4],
    ['verifier model below sonnet (appsec)', H + 'models:\n  appsec: haiku\n', 'verifier_model_floor', 4],
    ['gate unit disabled', H + 'gates:\n  add:\n    lane2: [quality-office]\n', 'gate_unit_disabled', 5],
    ['envelope outside catalog', H + 'envelope:\n  add: [launch_missiles]\n', 'bad_value', 4],
    ['unknown profile', 'schema: 1\nprofile: nope\n', 'profile_missing', 2],
    ['bad schema number', 'schema: 2\n', 'bad_value', 1],
    ['control char', H + 'project:\n  title: "a\u0001b"\n', 'bad_char', 4],
    ['crlf', 'schema: 1\r\n', 'bad_char', 1],
    ['odd indent', H + 'desk:\n backend: local\n', 'bad_indent', 4],
    ['trailing garbage in quotes', H + 'project:\n  title: "a" b\n', 'bad_scalar', 4],
  ];
  cases.forEach(([name, text, code, line], i) => {
    const f = write(root, 'c' + i + '.yml', text);
    const r = cli(['validate', '--root', root, f]);
    const want = code + ' ' + f + ':' + line;
    const out = (r.stdout || '').trim();
    // line is checked exactly except lane_gate_disabled (reported at the lanes.max line or 1)
    say(r.status === 1 && out.split('\n').length === 1 && (code === 'lane_gate_disabled' ? out.startsWith(code + ' ' + f + ':') : out === want), 'AC-25 rejects ' + name, 'got rc=' + r.status + ' ' + out + ' want ' + want);
  });
  // accepted counterparts: the same shapes done right
  const goods = [
    ['appsec disabled with lanes.max 1', H + 'units:\n  disable: [appsec]\nlanes:\n  max: 1\n'],
    ['architecture-board disabled with lanes.max 2', M + 'units:\n  disable: [architecture-board]\nlanes:\n  max: 2\n'],
    ['"yes" as a string', H + 'project:\n  title: yes\n'],
    ['quoted "null" string', H + 'project:\n  title: "null"\n'],
    ['quoted colon and hash', H + 'project:\n  title: "a: b #c"\n'],
    ['lanes tightened by later layer', 'schema: 1\nprofile: tight\nlanes:\n  min: 2\n  max: 2\n'],
  ];
  goods.forEach(([name, text], i) => { const f = write(root, 'g' + i + '.yml', text); const r = cli(['validate', '--root', root, f]); say(r.status === 0, 'AC-25 accepts ' + name, r.stdout); });
  // size cap before parsing: > 4 KB, first line is garbage that would fail earlier if parsed
  const big = write(root, 'big.yml', '{{{\n' + '#' + 'x'.repeat(4200) + '\n');
  let r = cli(['validate', '--root', root, big]);
  say(r.status === 1 && r.stdout.trim() === 'too_large ' + big + ':1', 'AC-25 rejects file > 4 KB before parsing', r.stdout);
  const ok4k = write(root, 'edge.yml', 'schema: 1\n#' + 'x'.repeat(4000) + '\n');
  r = cli(['validate', '--root', root, ok4k]);
  say(r.status === 0, 'AC-25 accepts file just under 4 KB', r.stdout);
  r = cli(['validate', '--root', root, root]);
  say(r.status === 1 && /^(unreadable|parser_error) /.test(r.stdout), 'AC-25 parser/IO exception rejects (fail closed)', r.stdout);
  // parse() on junk never throws anything but Reject
  let bad = 0;
  for (let n = 0; n < 300; n++) {
    const len = 1 + (n * 7) % 60;
    let s = '';
    for (let i = 0; i < len; i++) s += String.fromCharCode(1 + ((n * 31 + i * 17) % 126));
    try { AC.parse(Buffer.from(s), 'x'); } catch (e) { if (!(e instanceof AC.Reject)) bad++; }
  }
  say(bad === 0, 'AC-25 junk input only ever raises a reject', bad + ' foreign exceptions');
  // prototype pollution check
  say(({}).polluted === undefined && Object.keys(Object.prototype).length === 0, 'AC-25 no prototype pollution');
}

// ------------------------------------------------------------------ AC-25 determinism and timing
function perf() {
  const f = path.join(__dirname, 'ok-solo.yml');
  const shas = [1, 2, 3].map(() => JSON.parse(cli(['effective', '--json', f]).stdout).sha12);
  say(shas[0] === shas[1] && shas[1] === shas[2] && /^[0-9a-f]{12}$/.test(shas[0]), 'AC-25 effective --json: same sha12 on 3 runs', shas.join(' '));
  const other = JSON.parse(cli(['effective', '--json', path.join(__dirname, 'ok-strict.yml')]).stdout).sha12;
  say(other !== shas[0], 'AC-25 effective sha12 differs for a different config');
  const eff = JSON.parse(cli(['effective', '--json', f]).stdout).effective;
  say(eff.units.length > 0 && FLOOR.CORE_UNITS.every((u) => eff.units.includes(u)) && FLOOR.BASE_ENVELOPE.every((a) => eff.envelope.includes(a)), 'AC-25 effective keeps core units and base envelope');
  const ms = [];
  for (let i = 0; i < 100; i++) {
    const t = process.hrtime.bigint();
    const r = cli(['validate', f]);
    ms.push(Number(process.hrtime.bigint() - t) / 1e6);
    if (r.status !== 0) { say(false, 'AC-25 timing loop run ok', r.stdout); return; }
  }
  ms.sort((a, b) => a - b);
  const p95 = ms[94];
  console.log('info  validate p50=' + ms[49].toFixed(1) + ' ms p95=' + p95.toFixed(1) + ' ms (100 CLI runs incl. node start)');
  say(p95 < 50, 'AC-25 p95 of 100 validate runs < 50 ms', p95.toFixed(1) + ' ms');
}

// ------------------------------------------------------------------ AC-26 floor
function floor() {
  const src = fs.readFileSync(path.join(REPO, 'harness', 'agency', 'core.yml'), 'utf8');
  const dropFrom = (text, key, item) => text.split('\n').map((l) => (l.startsWith(key + ': [') ? l.replace(new RegExp('(\\[|, )' + item + '(\\]|, )'), (m, a, b) => (a === '[' && b === ']' ? '[]' : a === '[' ? '[' : b === ']' ? ']' : ', ')) : l)).join('\n');
  const muts = [];
  FLOOR.CORE_UNITS.forEach((u) => muts.push(['core unit ' + u + ' dropped from core_units', 'core_units', u]));
  for (const lane of Object.keys(FLOOR.GATES)) FLOOR.GATES[lane].forEach((g) => muts.push(['gate ' + g + ' dropped from ' + lane, null, g, lane]));
  FLOOR.BASE_ENVELOPE.forEach((a) => muts.push(['envelope ' + a + ' dropped', null, a, 'envelope']));
  FLOOR.VERIFYING_UNITS.forEach((u) => muts.push(['verifier unit ' + u + ' dropped', null, u, 'verifier']));
  let n = 0;
  for (const [name, key, item, sect] of muts) {
    const root = tmpRoot();
    const file = path.join(root, 'harness', 'agency', 'core.yml');
    let text;
    if (key) text = dropFrom(src, key, item);
    else {
      // edit only inside the named section
      const lines = src.split('\n'); let inSec = false;
      text = lines.map((l) => {
        if (/^[a-z_]+:/.test(l)) inSec = false;
        if (l === sect + ':' || (sect.startsWith('lane') && l === 'gates:')) inSec = true;
        const lane = sect.startsWith('lane') ? '  ' + sect + ': [' : sect === 'envelope' ? '  base: [' : '  units: [';
        return inSec && l.startsWith(lane) ? dropFrom(l.replace(/^ +/, ''), l.replace(/^ +/, '').split(':')[0], item).replace(/^/, '  ') : l;
      }).join('\n');
    }
    n++;
    say(text !== src, 'AC-26 mutation #' + n + ' changes core.yml: ' + name);
    fs.writeFileSync(file, text);
    const r = cli(['validate', '--root', root, file]);
    say(r.status === 1 && /^floor_[a-z_]+ /.test(r.stdout), 'AC-26 validate fails when core.yml drops: ' + name, r.stdout.trim());
    // a project validated against the broken core fails too
    const p = write(root, 'p.yml', 'schema: 1\nprofile: solo-web\n');
    const r2 = cli(['validate', '--root', root, p]);
    say(r2.status === 1, 'AC-26 project fails against broken core: ' + name, r2.stdout.trim());
  }
  const root = tmpRoot();
  const file = path.join(root, 'harness', 'agency', 'core.yml');
  fs.writeFileSync(file, src.replace('floor: sonnet', 'floor: haiku'));
  let r = cli(['validate', '--root', root, file]);
  say(r.status === 1 && r.stdout.startsWith('floor_verifier '), 'AC-26 verifier floor lowered to haiku', r.stdout.trim());
  fs.writeFileSync(file, src);
  r = cli(['validate', '--root', root, file]);
  say(r.status === 0, 'AC-26 unmutated copy validates');
  // adding to the catalog is allowed (floor is a minimum)
  fs.writeFileSync(file, src.replace('optional: [dependency_add', 'optional: [dependency_add, extra_action'));
  r = cli(['validate', '--root', root, file]);
  say(r.status === 0, 'AC-26 core may add beyond the floor', r.stdout.trim());
  // floor constants are frozen
  let threw = false;
  try { 'use strict'; FLOOR.CORE_UNITS.push('x'); } catch (e) { threw = true; }
  say(threw && !FLOOR.CORE_UNITS.includes('x'), 'AC-26 floor constants are frozen');
}

// ------------------------------------------------------------------ AC-35 profiles
function profiles() {
  const catalog = fs.readFileSync(path.join(REPO, 'harness', 'agency', 'core.yml'), 'utf8').split('\n').find((l) => l.startsWith('units: [')).slice(8, -1).split(', ');
  const agentFiles = fs.readdirSync(path.join(REPO, '.claude', 'agents')).filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3));
  say(catalog.length === agentFiles.length, 'AC-35 catalog has one entry per unit file', catalog.length + '/' + agentFiles.length);
  say(agentFiles.every((u) => catalog.includes(u)), 'AC-35 every unit file is in the catalog');
  const profileNames = fs.readdirSync(path.join(REPO, 'profiles')).filter((f) => f.endsWith('.yml')).map((f) => f.slice(0, -4));
  say(['solo-web', 'mobile-studio', 'audit-heavy', 'backend-only'].every((p) => profileNames.includes(p)), 'AC-35 the four known profiles are all under test', profileNames.join(' '));
  for (const name of profileNames) {
    const md = fs.readFileSync(path.join(REPO, 'profiles', name + '.md'), 'utf8');
    const grab = (key) => { const m = new RegExp('^' + key + ': \\[(.*)\\]$', 'm').exec(md); return m ? m[1].split(', ').filter(Boolean) : []; };
    const mdEn = grab('units.enable'); const mdDis = grab('units.disable');
    const maxM = /^lanes\.max: (\d)$/m.exec(md);
    const modM = /^models: \{(.*)\}$/m.exec(md);
    const mdModels = modM && modM[1] ? Object.fromEntries(modM[1].split(', ').map((x) => x.split(': '))) : {};
    const yml = fs.readFileSync(path.join(REPO, 'profiles', name + '.yml'), 'utf8');
    const ymlList = (key) => { const m = new RegExp('^  ' + key + ': \\[(.*)\\]$', 'm').exec(yml); return m ? m[1].split(', ') : []; };
    const eq = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
    say(eq(mdEn, ymlList('enable')) && eq(mdDis, ymlList('disable')), 'AC-35 ' + name + '.yml matches the markdown unit for unit');
    const ymlMax = /^lanes:\n {2}max: (\d)$/m.exec(yml);
    say(maxM && ymlMax && maxM[1] === ymlMax[1], 'AC-35 ' + name + ' lanes.max matches');
    const ymlModels = {}; const mm = /^models:\n((?: {2}.*\n)+)/m.exec(yml);
    if (mm) mm[1].trim().split('\n').forEach((l) => { const [k, v] = l.trim().split(': '); ymlModels[k] = v; });
    say(JSON.stringify(Object.entries(mdModels).sort()) === JSON.stringify(Object.entries(ymlModels).sort()), 'AC-35 ' + name + ' models match');
    const all = [...mdEn, ...mdDis];
    say(all.length === catalog.length && new Set(all).size === catalog.length && catalog.every((u) => all.includes(u)), 'AC-35 ' + name + ' names every unit exactly once');
    say(mdEn.includes('ops-steward') && !mdDis.includes('ops-steward'), 'AC-35 ' + name + ' lists ops-steward as enabled');
    const bullets = md.split('## Units to enable')[1].split('## Units to disable')[0].split('\n').filter((l) => l.startsWith('- ')).map((l) => l.slice(2));
    say(eq(bullets, mdEn) && bullets.filter((b) => b === 'ops-steward').length === 1, 'AC-35 ' + name + ' bullet list matches the enable line');
    const r = cli(['validate', path.join(REPO, 'profiles', name + '.yml')]);
    say(r.status === 0, 'AC-35 ' + name + '.yml validates');
  }
}

// ------------------------------------------------------------------ AC-38 questionnaire
const initWith = (ans, extra) => { const f = write(T, 'ans-' + Math.random().toString(36).slice(2) + '.json', JSON.stringify(ans)); return cli(['init', '--answers', f, '--repo-name', 'demo-app'].concat(extra || [])); };

function onboard() {
  const ob = fs.readFileSync(path.join(REPO, 'harness', 'agency', 'onboarding.yml'), 'utf8');
  const ids = ob.split('\n').filter((l) => /^[a-z_]+:$/.test(l)).map((l) => l.slice(0, -1));
  say(JSON.stringify(ids) === JSON.stringify(['lang', 'backend', 'stacks', 'surface', 'team', 'profile', 'budget', 'strictness', 'design']), 'AC-38 onboarding.yml holds exactly the 9 questions plus Design tool', ids.join(','));
  say(cli(['validate', path.join(REPO, 'harness', 'agency', 'onboarding.yml')]).status === 0, 'AC-38 onboarding.yml validates');
  const root = tmpRoot();
  const bads = [['multi: yes', 'multi: false', 'bad_type'], ['missing options', '  options: [tr, en, de, fr, es]\n', 'missing_key'], ['default not in options', 'default: en', 'bad_value']];
  const mut = (f) => { const p = path.join(root, 'harness', 'agency', 'onboarding.yml'); fs.writeFileSync(p, f); return cli(['validate', '--root', root, p]); };
  let r = mut(ob.replace('multi: false', 'multi: yes')); say(r.status === 1 && r.stdout.startsWith('bad_type '), 'AC-38 "yes" is not a boolean in onboarding.yml', r.stdout.trim());
  r = mut(ob.replace('  options: [tr, en, de, fr, es]\n', '')); say(r.status === 1 && r.stdout.startsWith('missing_key '), 'AC-38 a question without options is rejected', r.stdout.trim());
  r = mut(ob.replace('default: en\n', 'default: xx\n')); say(r.status === 1 && r.stdout.startsWith('bad_value '), 'AC-38 default outside options is rejected', r.stdout.trim());
  void bads;
  // read options from the file (the source of truth)
  const q = {};
  let cur = null;
  ob.split('\n').forEach((l) => { let m = /^([a-z_]+):$/.exec(l); if (m) { cur = m[1]; q[cur] = {}; } m = /^ {2}options: \[(.*)\]$/.exec(l); if (m && cur) q[cur].options = m[1].split(', '); m = /^ {2}default: (.*)$/.exec(l); if (m && cur) q[cur].default = m[1]; });
  let r0 = cli(['init', '--accept-all', '--repo-name', 'demo-app']);
  say(r0.status === 0, 'AC-38 accept all validates', r0.stdout.slice(0, 80));
  // each enumerated option once
  let count = 0;
  for (const id of Object.keys(q)) {
    for (const opt of q[id].options) {
      const ans = {}; ans[id] = id === 'stacks' ? [opt] : opt;
      const res = initWith(ans);
      count++;
      say(res.status === 0, 'AC-38 option ' + id + '=' + opt + ' maps to a valid config', res.stdout.slice(0, 80));
    }
    const o = {}; o[id] = id === 'stacks' ? ['other:cobol'] : 'other:xyz';
    const res = initWith(o);
    say(res.status === 4 && res.stdout.trim() === 'needs_mapping ' + id, 'AC-38 other:<text> on ' + id + ' -> needs_mapping', res.stdout.trim());
    const b = {}; b[id] = id === 'stacks' ? ['nope'] : 'nope';
    const rb = initWith(b);
    say(rb.status === 1 && /^bad_answer /.test(rb.stdout), 'AC-38 value outside options on ' + id + ' is rejected', rb.stdout.trim());
  }
  console.log('info  ' + count + ' single-option mappings');
  // budget low never touches verifying units; strict content
  const low = initWith({ budget: 'low', profile: 'audit-heavy' }).stdout;
  const lowModels = (/^models:\n((?: {2}.*\n)+)/m.exec(low) || [0, ''])[1];
  say(lowModels !== '' && FLOOR.VERIFYING_UNITS.every((u) => !lowModels.includes('  ' + u + ':')) && !/sonnet|opus/.test(lowModels), 'AC-38 budget low: verifying units untouched, others haiku');
  const high = initWith({ budget: 'high' }).stdout;
  say(FLOOR.VERIFYING_UNITS.every((u) => high.includes('  ' + u + ': opus')), 'AC-38 budget high: verifying units opus');
  const strict = initWith({ strictness: 'strict' }).stdout;
  say(/lanes:\n {2}min: 2/.test(strict) && /envelope:\n {2}add: \[dependency_add\]/.test(strict) && /lane2: \[architecture-board\]/.test(strict), 'AC-38 strict writes lanes.min 2, dependency_add, architecture-board');
  const team = initWith({ team: 'team' }).stdout;
  say(/enable: \[.*delivery-manager/.test(team), 'AC-38 team enables delivery-manager');
  // 0051: each stack of 0040 enables its unit; the pairs are written out, not read from STACK_UNIT
  for (const [stack, unit] of [['node', 'node-engineer'], ['go', 'go-engineer'], ['rust', 'rust-engineer'], ['vue', 'vue-engineer'], ['angular', 'angular-engineer']]) {
    const res = initWith({ stacks: [stack], surface: 'web', team: 'solo' });
    const file = write(T, 'stack-' + stack + '.yml', res.stdout);
    const eff = res.status === 0 ? JSON.parse(cli(['effective', '--json', file]).stdout).effective : null;
    say(res.status === 0 && res.stdout.split('\n').includes('  enable: [' + unit + ']') && !!eff && eff.units.includes(unit), '0051 init stack ' + stack + ' enables ' + unit, res.stdout);
  }
  const none = initWith({ surface: 'none' }).stdout;
  say(/disable: \[.*product-designer/.test(none) && /rn-engineer/.test(none) && /^# surface: none/.test(none), 'AC-38 surface none disables mobile units and product-designer');
  const mob = initWith({ surface: 'mobile', stacks: ['rn'] }).stdout;
  say(!/disable: \[.*rn-engineer/.test(mob) && /enable: \[rn-engineer\]/.test(mob), 'AC-38 surface mobile keeps rn-engineer');
  const web = initWith({ surface: 'web', stacks: ['rn'] }).stdout;
  say(/enable: \[rn-engineer\]/.test(web) && !/disable: \[.*rn-engineer/.test(web), 'AC-38 explicit stack wins over surface (no enable+disable clash)');
  // design
  const pen = initWith({ design: 'penpot', title: 'My "App"' }).stdout;
  say(/design:\n {2}tool: penpot\n {2}penpot:\n {4}project_name: "My \\"App\\""/.test(pen), 'AC-38 penpot project_name = title');
  const pen2 = initWith({ design: 'penpot' }).stdout;
  say(/project_name: "DEM"/.test(pen2), 'AC-38 penpot project_name = project.code when no title', pen2.split('\n').slice(-3).join('|'));
  // project.code derivation and collision
  const code = (repo, taken) => { const r = cli(['init', '--accept-all', '--repo-name', repo].concat(taken ? ['--taken', taken] : [])); return r.status === 0 ? /code: (\S+)/.exec(r.stdout)[1] : r.stdout.trim() + '#' + r.status; };
  const eq = (name, got, want) => say(got === want, 'AC-38 project.code ' + name, got + ' want ' + want);
  eq('letters upper-cased, first 3', code('my-app'), 'MYA');
  eq('digits and symbols skipped', code('3d_shop'), 'DSH');
  eq('two letters allowed', code('ab'), 'AB');
  eq('fallback PRJ', code('1234'), 'PRJ');
  eq('fallback PRJ (one letter)', code('x'), 'PRJ');
  eq('collision appends 2', code('my-app', 'MYA'), 'MYA2');
  eq('collision appends 3', code('my-app', 'MYA,MYA2'), 'MYA3');
  eq('collision up to 9', code('my-app', 'MYA,MYA2,MYA3,MYA4,MYA5,MYA6,MYA7,MYA8'), 'MYA9');
  eq('after 9 needs_mapping', code('my-app', 'MYA,MYA2,MYA3,MYA4,MYA5,MYA6,MYA7,MYA8,MYA9'), 'needs_mapping project.code#4');
  // init never overwrites
  const out = path.join(T, 'out', 'project.yml');
  r = cli(['init', '--accept-all', '--repo-name', 'x-y', '--out', out]); say(r.status === 0 && fs.existsSync(out), 'AC-38 init --out creates the file');
  r = cli(['init', '--accept-all', '--repo-name', 'x-y', '--out', out]); say(r.status === 1 && /^exists /.test(r.stdout), 'AC-38 init --out refuses to overwrite', r.stdout.trim());
}

// every combination of the closed options (lang is cosmetic, tested once per option above); stack subsets (spec 0048 CB-7):
// all of the first six options, each later one alone, every pair holding a later one, and the set of all
function matrix() {
  const ob = fs.readFileSync(path.join(REPO, 'harness', 'agency', 'onboarding.yml'), 'utf8');
  const opts = {}; let cur = null;
  ob.split('\n').forEach((l) => { let m = /^([a-z_]+):$/.exec(l); if (m) cur = m[1]; m = /^ {2}options: \[(.*)\]$/.exec(l); if (m) opts[cur] = m[1].split(', '); });
  const st = opts.stacks;
  const subsets = []; for (let m = 0; m < 1 << 6; m++) subsets.push(st.slice(0, 6).filter((_, i) => m & (1 << i)));
  for (let j = 6; j < st.length; j++) { subsets.push([st[j]]); for (let i = 0; i < j; i++) subsets.push([st[i], st[j]]); }
  if (st.length > 6) subsets.push(st);
  const possible = 2 ** st.length;
  const root = tmpRoot();
  const f = path.join(root, 'm.yml');
  let n = 0; let bad = 0; let firstBad = '';
  for (const backend of opts.backend) for (const stacks of subsets) for (const surface of opts.surface) for (const team of opts.team) for (const profile of opts.profile) for (const budget of opts.budget) for (const strictness of opts.strictness) for (const design of opts.design) {
    const ans = { lang: 'en', backend, stacks, surface, team, profile, budget, strictness, design, repo: 'matrix-app' };
    n++;
    try {
      const text = AC.buildInit(ans, root, {});
      fs.writeFileSync(f, text);
      const eff = AC.effectiveOf(f, 'project', root);
      // floor holds on the result
      const okFloor = FLOOR.CORE_UNITS.every((u) => eff.units.includes(u)) && FLOOR.BASE_ENVELOPE.every((a) => eff.envelope.includes(a)) &&
        FLOOR.VERIFYING_UNITS.every((u) => !eff.models[u] || FLOOR.MODEL_RANK[eff.models[u]] >= FLOOR.MODEL_RANK.sonnet) &&
        Object.keys(FLOOR.GATES).every((l) => FLOOR.GATES[l].every((g) => eff.gates[l].includes(g)));
      if (!okFloor) throw new Error('floor');
    } catch (e) { bad++; if (!firstBad) firstBad = JSON.stringify(ans) + ' -> ' + (e.code || e.message); }
  }
  say(bad === 0, 'AC-38 ' + (subsets.length === possible ? 'exhaustive' : 'sampled') + ': ' + n + ' option combinations (' + subsets.length + ' of ' + possible + ' stack subsets), no floor violation', firstBad);
  // a restored round trip for a sample of the matrix
  let rt = 0;
  for (const profile of opts.profile) for (const strictness of opts.strictness) for (const budget of opts.budget) {
    const ans = { backend: 'tabtab', stacks: ['react', 'swift'], surface: 'both', team: 'team', profile, budget, strictness, design: 'penpot', title: 'T ' + profile, repo: 'rt' };
    const t1 = AC.buildInit(ans, root, {});
    fs.writeFileSync(f, t1);
    const a2 = AC.answersOf(f, root);
    const t2 = AC.buildInit(a2, root, {});
    if (t1 !== t2) rt++;
  }
  say(rt === 0, 'AC-41 round trip init -> answers -> init is byte-identical (18 configs)', rt + ' differ');
}

// ------------------------------------------------------------------ AC-41 reconfigure
function reconfigure() {
  const root = tmpRoot();
  const ans = { lang: 'tr', backend: 'local', stacks: ['dotnet', 'rn'], surface: 'both', team: 'team', profile: 'mobile-studio', budget: 'high', strictness: 'strict', design: 'penpot', title: 'Kahve "Cafe" Uygulamasi' };
  const r1 = initWith(ans);
  const file = write(root, 'project.yml', r1.stdout);
  const A = JSON.parse(cli(['answers', '--root', root, file]).stdout);
  const want = Object.assign({}, ans); delete want.title; // compared separately
  const same = Object.keys(want).every((k) => JSON.stringify(A[k]) === JSON.stringify(want[k]));
  say(r1.status === 0 && same && A.title === ans.title && /^[A-Z]{2,6}[0-9]?$/.test(A.code), 'AC-41 answers reproduces the answers of an existing file', JSON.stringify(A));
  const a = write(root, 'a.json', JSON.stringify(A));
  const r2 = cli(['init', '--answers', a]);
  say(r2.status === 0 && r2.stdout === r1.stdout, 'AC-41 keep-all through init is byte-identical');
  // accept-all file also round-trips
  const d = cli(['init', '--accept-all', '--repo-name', 'zed']).stdout;
  const df = write(root, 'd.yml', d);
  const da = write(root, 'da.json', cli(['answers', df]).stdout);
  say(cli(['init', '--answers', da]).stdout === d, 'AC-41 keep-all on the defaults is byte-identical');

  const py = path.join(__dirname, 'pty-run.py');
  const run = (mode, args, env, cwd) => spawnSync('python3', [py, mode, 'node', CLI, ...args], { encoding: 'utf8', cwd: cwd || root, env: Object.assign({}, process.env, { COMPANY_TEST_MODE: '', AGENCY_TEST_TTY: '' }, env || {}) });
  // a draft with a diff
  const draftText = r1.stdout.replace('human_language: tr', 'human_language: de');
  const draft = write(root, 'draft.yml', draftText);
  const tgtDir = path.join(root, 'repo1', '.agency'); fs.mkdirSync(tgtDir, { recursive: true });
  const tgt = path.join(tgtDir, 'project.yml');
  fs.writeFileSync(tgt, r1.stdout);

  let r = run('none', ['apply', draft, '--target', tgt, '--root', root]);
  say(r.status === 3 && r.stdout.trim() === 'REFUSED: needs your terminal', 'AC-41 apply without /dev/tty exits 3 REFUSED', 'rc=' + r.status + ' ' + r.stdout.trim());
  say(fs.readFileSync(tgt, 'utf8') === r1.stdout, 'AC-41 refused apply wrote nothing');
  // appsec S-01: no environment variable answers for the terminal, test mode or not
  const yfile = write(root, 'y.txt', 'y\n');
  r = run('none', ['apply', draft, '--target', tgt, '--root', root], { AGENCY_TEST_TTY: yfile });
  say(r.status === 3 && fs.readFileSync(tgt, 'utf8') === r1.stdout, 'AC-41 AGENCY_TEST_TTY alone is ignored');
  r = run('none', ['apply', draft, '--target', tgt, '--root', root], { AGENCY_TEST_TTY: yfile, COMPANY_TEST_MODE: '1' });
  say(r.status === 3 && fs.readFileSync(tgt, 'utf8') === r1.stdout, 'S-01 AGENCY_TEST_TTY with COMPANY_TEST_MODE=1 is ignored: still REFUSED, nothing written', 'rc=' + r.status);
  // the reader is a module argument: an injected "n" writes nothing
  {
    const nfile = write(root, 'n.txt', 'n\n');
    const log = console.log; const said = []; console.log = (x) => said.push(String(x));
    let rc;
    try { rc = require(CLI).cmdApply(draft, tgt, root, () => ({ r: fs.openSync(nfile, 'r'), w: fs.openSync('/dev/null', 'w') })); } finally { console.log = log; }
    say(rc === 1 && said.join() === 'not applied' && fs.readFileSync(tgt, 'utf8') === r1.stdout, 'AC-41 injected reader with n writes nothing', said.join());
  }
  // real pty
  r = run('n', ['apply', draft, '--target', tgt, '--root', root]);
  say(r.status === 1 && fs.readFileSync(tgt, 'utf8') === r1.stdout && /\[y\/N\]/.test(r.stdout), 'AC-41 real tty, answer n: not written', 'rc=' + r.status);
  r = run('empty', ['apply', draft, '--target', tgt, '--root', root]);
  say(r.status === 1 && fs.readFileSync(tgt, 'utf8') === r1.stdout, 'AC-41 real tty, Enter only: not written');
  r = run('y', ['apply', draft, '--target', tgt, '--root', root]);
  say(r.status === 0 && fs.readFileSync(tgt, 'utf8') === draftText, 'AC-41 real tty, answer y: written', 'rc=' + r.status + ' ' + r.stdout.slice(-120));
  say(/^- {3}human_language: tr$/m.test(r.stdout) && /^\+ {3}human_language: de$/m.test(r.stdout), 'AC-41 apply shows the diff before asking', r.stdout.slice(0, 200));
  // invalid draft never reaches the prompt
  const badDraft = write(root, 'bad.yml', draftText.replace('schema: 1', 'schema: 9'));
  r = run('y', ['apply', badDraft, '--target', tgt, '--root', root]);
  say(r.status === 1 && /^bad_value /m.test(r.stdout) && !/\[y\/N\]/.test(r.stdout), 'AC-41 invalid draft is rejected before any prompt', r.stdout.trim());
  // backend change while the desk holds records
  const repo = path.join(root, 'repo2'); fs.mkdirSync(path.join(repo, '.agency'), { recursive: true });
  const t2 = path.join(repo, '.agency', 'project.yml');
  const localText = r1.stdout; fs.writeFileSync(t2, localText);
  const g = (...a) => execFileSync('git', ['-C', repo, '-c', 'user.name=t', '-c', 'user.email=t@t.invalid', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', ...a], { stdio: 'pipe' });
  g('init', '-q'); g('checkout', '-q', '--orphan', 'agency/desk');
  fs.mkdirSync(path.join(repo, 'events')); fs.writeFileSync(path.join(repo, 'events', 'X.json'), '{}\n');
  g('add', 'events/X.json'); g('commit', '-q', '-m', 'event'); g('checkout', '-q', '--orphan', 'main'); g('rm', '-rfq', '--cached', '.');
  const tabDraft = write(root, 'tab.yml', localText.replace('backend: local', 'backend: tabtab'));
  r = run('y', ['apply', tabDraft, '--target', t2, '--root', root]);
  say(r.status === 1 && /backend change needs migrate: not available/.test(r.stdout) && fs.readFileSync(t2, 'utf8') === localText, 'AC-41 backend change refused while the desk holds records', r.stdout.trim().slice(-120));
  // empty desk: allowed
  g('branch', '-q', '-D', 'agency/desk');
  r = run('y', ['apply', tabDraft, '--target', t2, '--root', root]);
  say(r.status === 0 && /backend: tabtab/.test(fs.readFileSync(t2, 'utf8')), 'AC-41 backend change allowed when the desk has no records', 'rc=' + r.status);
}

// ------------------------------------------------------------------ spec 0019 design block (CB-8, CB-9, CB-13, PB-2, PB-3)
function design() {
  const root = tmpRoot();
  const H = 'schema: 1\nprofile: solo-web\n';
  const val = (text, i) => { const f = write(root, 'd' + i + '.yml', text); return { f, r: cli(['validate', '--root', root, f]) }; };
  const P = 'design:\n  tool: penpot\n  penpot:\n    project_name: "A"\n';
  // [name, text, code, line]
  const bad = [
    ['design.penpot.url', H + P + '    url: "http://x"\n', 'unknown_key', 7],
    ['design.penpot.project_id', H + P + '    project_id: "x"\n', 'unknown_key', 7],
    ['design.url', H + 'design:\n  tool: penpot\n  url: "http://x"\n  penpot:\n    project_name: "A"\n', 'unknown_key', 5],
    ['design.project_id', H + 'design:\n  project_id: x\n', 'unknown_key', 4],
    ['design.foo', H + 'design:\n  foo: 1\n', 'unknown_key', 4],
    ['design.tool unknown value', H + 'design:\n  tool: figma\n', 'bad_value', 4],
    ['design.penpot with tool none', H + 'design:\n  tool: none\n  penpot:\n    project_name: "A"\n', 'design_block_mismatch', 5],
    ['design.penpot without tool', H + 'design:\n  penpot:\n    project_name: "A"\n', 'design_block_mismatch', 4],
    ['tool penpot without project_name', H + 'design:\n  tool: penpot\n', 'missing_key', 3],
    ['project_name empty', H + 'design:\n  tool: penpot\n  penpot:\n    project_name: ""\n', 'bad_value', 6],
    ['project_name 81 chars', H + 'design:\n  tool: penpot\n  penpot:\n    project_name: "' + 'a'.repeat(81) + '"\n', 'bad_value', 6],
    ['project_name non-string', H + 'design:\n  tool: penpot\n  penpot:\n    project_name: 7\n', 'bad_type', 6],
    ['project_name control char (escape)', H + 'design:\n  tool: penpot\n  penpot:\n    project_name: "a\\u0001b"\n', 'ANY', 6],
    ['project_name raw control char', H + 'design:\n  tool: penpot\n  penpot:\n    project_name: "a\u0001b"\n', 'ANY', 6],
    ['design.penpot is a scalar', H + 'design:\n  tool: penpot\n  penpot: x\n', 'bad_type', 5],
    // PB-3: unknown keys outside design are still rejected
    ['unknown key outside design', H + 'penpot:\n  project_name: "A"\n', 'unknown_key', 3],
    ['token key', H + P + '    token: "x"\n', 'unknown_key', 7],
  ];
  bad.forEach(([name, text, code, line], i) => {
    const { f, r } = val(text, i);
    const out = (r.stdout || '').trim();
    const ok = r.status === 1 && out.split('\n').length === 1 && (code === 'ANY' ? out.includes(' ' + f + ':') : out === code + ' ' + f + ':' + line);
    say(ok, 'CB-8 rejects ' + name, 'rc=' + r.status + ' ' + out + ' want ' + code + ':' + line);
  });
  const good = [
    ['design absent', H],
    ['design.tool none', H + 'design:\n  tool: none\n'],
    ['design.tool penpot + name', H + 'design:\n  tool: penpot\n  penpot:\n    project_name: "My App"\n'],
    ['project_name 80 chars', H + 'design:\n  tool: penpot\n  penpot:\n    project_name: "' + 'a'.repeat(80) + '"\n'],
  ];
  good.forEach(([name, text], i) => { const { r } = val(text, 100 + i); say(r.status === 0, 'CB-8 accepts ' + name, r.stdout); });
  const x = val(H + P + 'units:\n  disable: [qa-engineer]\n', 300);
  say(x.r.status === 1 && x.r.stdout.startsWith('core_unit_disabled '), 'PB-3 core unit floor still holds with a design block', x.r.stdout.trim());
  // <code> in a path
  const okc = ['a', '0', 'my-app', 'a'.repeat(32), 'x-1'];
  const badc = ['', 'A', '-a', '../x', 'a/b', 'a.b', 'a'.repeat(33), 'a b', 'a\n', 'a\\b', '..', '.', 'ä'];
  say(typeof AC.validPathCode === 'function', 'CB-8 validPathCode exported');
  if (typeof AC.validPathCode === 'function') {
    okc.forEach((c) => say(AC.validPathCode(c) === true, 'CB-8 path code accepts ' + JSON.stringify(c)));
    badc.forEach((c) => say(AC.validPathCode(c) === false, 'CB-8 path code rejects ' + JSON.stringify(c)));
    say(AC.validPathCode(undefined) === false && AC.validPathCode(5) === false && AC.validPathCode(null) === false, 'CB-8 path code rejects non-strings');
  }
  // CB-9: recommendation per surface/stacks
  say(typeof AC.recommendDesign === 'function', 'CB-9 recommendDesign exported');
  if (typeof AC.recommendDesign === 'function') {
    for (const surface of ['web', 'mobile', 'both', 'none']) for (const stacks of [[], ['dotnet'], ['dotnet', 'other-go'], ['react'], ['rn'], ['flutter'], ['swift'], ['dotnet', 'react']]) {
      const want = (['web', 'mobile', 'both'].includes(surface) || stacks.some((s) => ['react', 'rn', 'flutter', 'swift'].includes(s))) ? 'penpot' : 'none';
      const got = AC.recommendDesign(surface, stacks);
      say(got === want, 'CB-9 recommend surface=' + surface + ' stacks=' + stacks.join('+'), got + ' want ' + want);
    }
    for (const [stacks, want] of [[['vue'], 'penpot'], [['angular'], 'penpot'], [['dotnet', 'vue'], 'penpot'], [['node'], 'none'], [['go'], 'none'], [['rust'], 'none']]) {
      const got = AC.recommendDesign('none', stacks);
      say(got === want, '0051 recommend surface=none stacks=' + stacks.join('+'), got + ' want ' + want);
    }
  }
  // CB-9: accept-all takes the recommendation; answers without design stay none
  let r = cli(['init', '--accept-all', '--repo-name', 'demo-app']);
  say(r.status === 0 && /design:\n {2}tool: penpot\n {2}penpot:\n {4}project_name: "DEM"/.test(r.stdout), 'CB-9 accept-all (web, dotnet+react) -> penpot', r.stdout.split('\n').slice(-4).join('|'));
  r = initWith({ surface: 'web' });
  say(r.status === 0 && /design:\n {2}tool: none\n$/.test(r.stdout) && !/penpot/.test(r.stdout), 'CB-9 answers without design -> none, no penpot block', r.stdout.split('\n').slice(-4).join('|'));
  r = initWith({});
  say(r.status === 0 && /design:\n {2}tool: none\n$/.test(r.stdout), 'CB-9 empty answers -> none');
  r = initWith({ design: 'none', surface: 'mobile' });
  say(r.status === 0 && /design:\n {2}tool: none\n$/.test(r.stdout), 'CB-9 explicit none stays none on a UI surface');
  r = initWith({ design: 'penpot', surface: 'none', stacks: ['dotnet'] });
  say(r.status === 0 && /tool: penpot/.test(r.stdout), 'CB-9 explicit penpot honored on a non-UI project');
  const ob = fs.readFileSync(path.join(REPO, 'harness', 'agency', 'onboarding.yml'), 'utf8');
  say(/\ndesign:\n {2}prompt: .*\n {2}options: \[penpot, none\]\n {2}default: none\n/.test(ob), 'CB-9 design question: options penpot/none, file default none (unanswered = none)');
  const ek = fs.readFileSync(path.join(REPO, 'docs', 'kanit', '0016-ekler.md'), 'utf8');
  say(/\| `design` `penpot`\/`none`[^\n]*design\.penpot\.project_name/.test(ek), 'CB-9 7.7 row present in the appendix');
  // CB-9: round trip answers <-> init; reconfigure default
  for (const d of ['penpot', 'none']) {
    const out = initWith({ design: d, title: 'RT App' }).stdout;
    const f = write(T, 'rt-' + d + '.yml', out);
    const a = cli(['answers', '--root', REPO, f]);
    let parsed = {}; try { parsed = JSON.parse(a.stdout); } catch (e) { /* reported below */ }
    say(a.status === 0 && parsed.design === d, 'CB-9 answers round trip design=' + d, a.stdout.slice(0, 120));
  }
  const absent = write(T, 'abs.yml', H);
  const a2 = cli(['answers', '--root', REPO, absent]);
  let p2 = {}; try { p2 = JSON.parse(a2.stdout); } catch (e) { /* below */ }
  say(a2.status === 0 && p2.design === 'none', 'CB-8 absent design.tool reads as none', a2.stdout.slice(0, 120));
  // CB-13 / PB-2: init with none, unanswered, penpot creates no file outside --out, runs no docker, calls no network
  const home = fs.mkdtempSync(path.join(T, 'home-'));
  const bin = fs.mkdtempSync(path.join(T, 'shim-'));
  const log = path.join(bin, 'calls.log');
  for (const n of ['docker', 'curl', 'wget']) fs.writeFileSync(path.join(bin, n), '#!/bin/sh\necho "' + n + ' $*" >> ' + log + '\nexit 1\n', { mode: 0o755 });
  const env = Object.assign({}, process.env, { HOME: home, XDG_CONFIG_HOME: path.join(home, '.config'), PATH: bin + path.delimiter + process.env.PATH });
  for (const [name, ans] of [['none', { design: 'none' }], ['unanswered', {}], ['penpot', { design: 'penpot', title: 'Zero Calls' }]]) {
    const f = write(T, 'z-' + name + '.json', JSON.stringify(ans));
    const out = path.join(T, 'proj-' + name, '.agency', 'project.yml');
    const rr = cli(['init', '--answers', f, '--repo-name', 'zero', '--out', out], { env });
    const entries = fs.readdirSync(home);
    const text = rr.status === 0 ? fs.readFileSync(out, 'utf8') : '';
    say(rr.status === 0 && entries.length === 0 && !fs.existsSync(log), 'CB-13 init design=' + name + ': scratch HOME stays empty, zero docker/network shim calls', 'rc=' + rr.status + ' entries=' + entries.join(',') + ' ' + rr.stdout.slice(0, 80));
    if (name !== 'penpot') say(!/penpot/.test(text) && /design:\n {2}tool: none\n$/.test(text), 'PB-2 design=' + name + ' writes no design.penpot block', text.slice(-40));
    else say(/tool: penpot\n {2}penpot:\n {4}project_name: "Zero Calls"\n$/.test(text) && !/url|project_id|token/.test(text), 'CB-13 penpot writes design.tool and project_name only', text.slice(-80));
  }
}

// ------------------------------------------------------------------ spec 0019 remove (CB-15)
function remove() {
  const PTYRUN = path.join(__dirname, 'pty-run.py');
  const PEN = 'schema: 1\nproject:\n  code: DEM\n  title: "Demo"\ndesign:\n  tool: penpot\n  penpot:\n    project_name: "Demo"\n';
  const setup = (text) => {
    const root = fs.mkdtempSync(path.join(T, 'rm-'));
    const home = path.join(root, 'home');
    const bin = path.join(root, 'bin');
    fs.mkdirSync(path.join(root, '.agency'), { recursive: true });
    fs.mkdirSync(path.join(home, '.config', 'penpot'), { recursive: true, mode: 0o700 });
    fs.mkdirSync(path.join(home, '.local', 'share', 'penpot', '2.16'), { recursive: true });
    fs.mkdirSync(bin);
    const log = path.join(root, 'calls.log');
    for (const n of ['docker', 'curl', 'wget']) fs.writeFileSync(path.join(bin, n), '#!/bin/sh\necho "' + n + ' $*" >> ' + log + '\nexit 1\n', { mode: 0o755 });
    for (const f of ['dem.token', 'dem.url', 'dem.project']) fs.writeFileSync(path.join(home, '.config', 'penpot', f), 'x-' + f + '\n', { mode: 0o600 });
    fs.writeFileSync(path.join(home, '.local', 'share', 'penpot', '2.16', 'docker-compose.yaml'), 'services: {}\n');
    fs.writeFileSync(path.join(root, '.agency', 'project.yml'), text);
    const env = Object.assign({}, process.env, { HOME: home, PATH: bin + path.delimiter + process.env.PATH });
    const snap = () => execFileSync('find', [home, '-type', 'f', '-exec', 'sh', '-c', 'for f; do echo "$f"; cat "$f"; done', 'x', '{}', '+'], { encoding: 'utf8' });
    return { root, home, log, env, snap, cfg: path.join(root, '.agency', 'project.yml') };
  };
  const go = (m, d, mode) => spawnSync('python3', [PTYRUN, mode, 'node', CLI, 'remove', 'design.penpot'], { encoding: 'utf8', cwd: d.root, env: d.env });
  // y: diff shown, block gone, tool none, nothing else touched
  let d = setup(PEN); let before = d.snap();
  let r = go(null, d, 'y');
  let txt = fs.readFileSync(d.cfg, 'utf8');
  say(r.status === 0 && /penpot: removed\n$/.test(r.stdout.replace(/\r/g, '')), 'CB-15 remove y: exit 0, "penpot: removed"', r.stdout);
  say(/- {3}tool: penpot/.test(r.stdout) && /\+ {3}tool: none/.test(r.stdout) && /- {5}project_name: "Demo"/.test(r.stdout), 'CB-15 remove shows the config diff before the y', r.stdout);
  say(txt === 'schema: 1\nproject:\n  code: DEM\n  title: "Demo"\ndesign:\n  tool: none\n', 'CB-15 remove: design.tool none, design.penpot block gone, rest identical', txt);
  say(!fs.existsSync(d.log) && d.snap() === before, 'CB-15 remove: Docker shim zero calls; user-scope files and install fixture unchanged', d.snap().slice(0, 200));
  say(/~\/\.config\/penpot\/dem\.token/.test(r.stdout) && /remain|stays|left/i.test(r.stdout), 'CB-15 remove prints what remains (user-scope files, install, volumes)', r.stdout);
  const v = cli(['validate', '--root', REPO, d.cfg]);
  say(v.status === 0, 'CB-15 remove result passes the validator', v.stdout);
  // n: unchanged
  d = setup(PEN); before = fs.readFileSync(d.cfg, 'utf8');
  r = go(null, d, 'n');
  say(r.status === 1 && fs.readFileSync(d.cfg, 'utf8') === before && !fs.existsSync(d.log), 'CB-15 remove declined: exit 1, config byte-identical', 'rc=' + r.status + ' ' + r.stdout.slice(-80));
  // no terminal
  d = setup(PEN); before = fs.readFileSync(d.cfg, 'utf8');
  r = go(null, d, 'none');
  say(r.status === 3 && /REFUSED: needs your terminal/.test(r.stdout) && fs.readFileSync(d.cfg, 'utf8') === before, 'CB-15 remove no tty: exit 3, unchanged', 'rc=' + r.status + ' ' + r.stdout.slice(0, 80));
  // already none / absent
  for (const [label, text] of [['none', 'schema: 1\nproject:\n  code: DEM\ndesign:\n  tool: none\n'], ['no design key', 'schema: 1\nproject:\n  code: DEM\n']]) {
    d = setup(text); before = fs.readFileSync(d.cfg, 'utf8');
    r = go(null, d, 'y');
    say(r.status === 1 && /ERR exists\n?$/.test(r.stdout.replace(/\r/g, '')) && fs.readFileSync(d.cfg, 'utf8') === before, 'CB-15 remove on ' + label + ': exit 1 ERR exists, unchanged', 'rc=' + r.status + ' ' + r.stdout.slice(0, 80));
  }
}

const cmd = process.argv[2];
({ reject, perf, floor, profiles, onboard, matrix, reconfigure, design, remove })[cmd]();
process.exitCode = fails ? 1 : 0;
