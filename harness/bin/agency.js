#!/usr/bin/env node
'use strict';
// harness/bin/agency.js: the CEO's model-mode commands (spec 0042 section 7.2; ADR 0010).
//
//   models [--lane <1-3>] [--all]      read-only, no terminal; prints mode, plan and the units whose model differs from frontmatter
//   mode <name> [unit=model ...]       writes ~/.config/agency/user-profile.yml after one `y` on /dev/tty (pairs only with `custom`)
//   plan <name>                        same; stores the plan, suggests the mode (pro -> economic, else balanced)
//   onboard [<dir>]                    not part of this packet (F1-T1a); exits 2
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
  try { r = C.resolveModels({ root: ROOT, projectFile: path.join(process.cwd(), '.agency', 'project.yml') }); } catch (e) {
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

function main(argv) {
  const cmd = argv[0];
  if (cmd === 'models') return cmdModels(argv.slice(1));
  if (cmd === 'mode') return cmdMode(argv.slice(1));
  if (cmd === 'plan') return cmdPlan(argv.slice(1));
  if (cmd === 'onboard') return usage('onboard is not available in this build');
  return usage();
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));
