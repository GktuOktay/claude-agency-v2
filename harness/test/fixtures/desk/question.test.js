#!/usr/bin/env node
// harness/test/fixtures/desk/question.test.js: question package check of the DESK hook (spec 0036 AC-9..13, REQ-16, REQ-17).
// The hook runs as a process (stdin payload, temporary HOME, local backend); AC-12 also on the tabtab backend against the in-process fake.
// @<file> cases use a 0700 mkdtemp directory under the real scratch root of this uid, removed at exit.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');

const REPO = path.resolve(__dirname, '..', '..', '..', '..');
const T = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'desk-question-')));
const uid = typeof process.getuid === 'function' ? process.getuid() : 0;
let SROOT = '/private/tmp/claude-' + uid;
if (!fs.existsSync(SROOT)) SROOT = '/tmp/claude-' + uid;
fs.mkdirSync(SROOT, { recursive: true, mode: 0o700 });
const SP = fs.realpathSync(fs.mkdtempSync(path.join(SROOT, 'q36-')));
fs.chmodSync(SP, 0o700);
process.on('exit', () => {
  try { fs.rmSync(T, { recursive: true, force: true }); } catch (e) { /* ignore */ }
  try { fs.rmSync(SP, { recursive: true, force: true }); } catch (e) { /* ignore */ }
});
const HOME = path.join(T, 'home'); fs.mkdirSync(HOME, { recursive: true });
process.env.HOME = HOME; process.env.COMPANY_TEST_MODE = '1'; process.env.COMPANY_NOTIFY = 'off';

let pass = 0; let fail = 0;
function t(name, cond, extra) {
  if (cond) { pass++; console.log('ok    ' + name); } else { fail++; console.log('FAIL  ' + name + (extra !== undefined ? ' :: ' + String(extra).slice(0, 300) : '')); }
}
const sh = (cmd, args, o) => cp.spawnSync(cmd, args, Object.assign({ encoding: 'utf8' }, o || {}));
const sha12 = (s) => crypto.createHash('sha256').update(s).digest('hex').slice(0, 12);
const HOOK = path.join(REPO, 'harness', 'desk-hook.js');
const FL = require(path.join(REPO, 'harness/desk-floor.js'));

// fixed hints, one per code (spec 0036 7.4)
const HINT = {
  recommendation_missing: 'ERR recommendation_missing add exactly one recommendation="<text>" with at least one letter or digit',
  question_multiple: 'ERR question_multiple one decision per question: at most one question mark in the title',
  question_too_long: 'ERR question_too_long body at most 5 non-empty lines and 1500 characters',
};

// ---- local project ---------------------------------------------------------------------------------------
const PROJ = path.join(T, 'proj'); fs.mkdirSync(PROJ, { recursive: true });
sh('git', ['-C', PROJ, 'init', '-q', '-b', 'main']);
sh('node', [path.join(REPO, 'harness/bin/agency-config.js'), 'init', '--accept-all', '--repo-name', 'demo', '--out', path.join(PROJ, '.agency/project.yml')], { cwd: PROJ });
fs.mkdirSync(path.join(PROJ, '.claude/agents'), { recursive: true });
fs.writeFileSync(path.join(PROJ, '.claude/agents/business-analyst.md'), '---\nname: business-analyst\ntools: Read, Write, Edit\n---\nx\n');
const CACHE = path.join(HOME, '.cache/agency', sha12(PROJ));
const payloadFor = (cwd, report, id) => ({ cwd, agent_type: 'business-analyst', session_id: 's' + id, agent_id: 'a' + id, last_assistant_message: report, scratchpad_dir: SP });
let n = 0;
const rejRecords = () => { try { return fs.readdirSync(path.join(CACHE, 'rejected')).map((f) => JSON.parse(fs.readFileSync(path.join(CACHE, 'rejected', f), 'utf8'))); } catch (e) { return []; } };
const logLines = () => { try { return fs.readFileSync(path.join(CACHE, 'hook.log'), 'utf8').split('\n').filter(Boolean); } catch (e) { return []; } };
const reset = () => { fs.rmSync(path.join(CACHE, 'rejected'), { recursive: true, force: true }); fs.rmSync(path.join(CACHE, 'hook.log'), { force: true }); };
// one hook process; returns exit code, stdout, stored codes, applied ops
function run(lines) {
  reset(); n++;
  const r = sh('node', [HOOK], { input: JSON.stringify(payloadFor(PROJ, 'body\n\nDESK\n' + lines.join('\n'), n)), env: Object.assign({}, process.env, { HOME }) });
  const recs = rejRecords();
  return { status: r.status, stdout: r.stdout, stderr: r.stderr, recs, codes: recs.map((x) => x.code), applied: logLines().filter((l) => /^(\S+) \S+ ok$/.test(l)).map((l) => l.split(' ')[0]) };
}
const R = 'recommendation="because"';
const accepted = (r) => r.applied.join() === 'ask_question' && r.codes.length === 0;
const refusedAs = (r, code) => r.applied.length === 0 && r.codes.join() === code;
const wr = (name, text) => { fs.writeFileSync(path.join(SP, name), text); return name; };

// sanity: the secret used below is one the floor really detects
const SECRET = 'ghp_' + 'a1B2'.repeat(9);
t('setup: fixture secret is detected by the floor scan', FL.scanSecrets(SECRET).length > 0);
t('setup: a valid question is accepted through the process', accepted(run(['ask_question "Which DB" ' + R])), logLines().join('|'));

// ---- AC-9: recommendation ----------------------------------------------------------------------------------
let r = run(['ask_question "Which DB"']);
t('AC-9 no recommendation: refused as recommendation_missing', refusedAs(r, 'recommendation_missing'), r.codes + ' ' + r.applied);
r = run(['ask_question "Which DB" recommendation=""']);
t('AC-9 empty recommendation: recommendation_missing', refusedAs(r, 'recommendation_missing'), r.codes + ' ' + r.applied);
for (const [label, val] of [['question mark', '?'], ['spaces', '   '], ['zero-width space', '\u200b']]) {
  r = run(['ask_question "Which DB" recommendation="' + val + '"']);
  t('AC-9 recommendation with no letter or digit (' + label + '): recommendation_missing', refusedAs(r, 'recommendation_missing'), r.codes + ' ' + r.applied);
}
r = run(['ask_question "Which DB" recommendation=@' + wr('blank.txt', '  \n \t\n')]);
t('AC-9 @<file> of blank content: recommendation_missing', refusedAs(r, 'recommendation_missing'), r.codes + ' ' + r.applied);
r = run(['ask_question "Which DB" recommendation=@' + wr('rec.txt', 'use Postgres')]);
t('AC-9 @<file> with text: accepted', accepted(r), r.codes + ' ' + r.applied);
r = run(['ask_question "Which DB" recommendation="a" recommendation="b"']);
t('AC-9 two recommendation values: recommendation_missing', refusedAs(r, 'recommendation_missing'), r.codes + ' ' + r.applied);
r = run(['ask_question "Which DB" recommendation="ş"']);
t('AC-9 recommendation="ş" (one Unicode letter) accepted', accepted(r), r.codes + ' ' + r.applied);
r = run(['ask_question "Which DB" recommendation="7"']);
t('AC-9 recommendation="7" (one digit) accepted', accepted(r), r.codes + ' ' + r.applied);

// ---- AC-10: one question mark at most ----------------------------------------------------------------------
r = run(['ask_question "A? B?" ' + R]);
t('AC-10 title with two ?: question_multiple', refusedAs(r, 'question_multiple'), r.codes + ' ' + r.applied);
r = run(['ask_question "A\uff1f B\uff1f" ' + R]);
t('AC-10 title with two full-width question marks: question_multiple', refusedAs(r, 'question_multiple'), r.codes + ' ' + r.applied);
r = run(['ask_question "A? B\uff1f" ' + R]);
t('AC-10 title with one ? and one full-width mark: question_multiple', refusedAs(r, 'question_multiple'), r.codes + ' ' + r.applied);
r = run(['ask_question title="A? B?" ' + R]);
t('AC-10 title= with two ?: question_multiple', refusedAs(r, 'question_multiple'), r.codes + ' ' + r.applied);
r = run(['ask_question "Which DB?" ' + R]);
t('AC-10 title with one ?: accepted', accepted(r), r.codes + ' ' + r.applied);
r = run(['ask_question "Which DB" ' + R]);
t('AC-10 title with no ?: accepted', accepted(r), r.codes + ' ' + r.applied);

// ---- AC-11: body limits ------------------------------------------------------------------------------------
const lines = (k, extra) => Array.from({ length: k }, (_, i) => 'line' + i).concat(extra || []).join('\n');
r = run(['ask_question "Q" ' + R + ' body=@' + wr('six.txt', lines(6))]);
t('AC-11 body=@file with 6 non-empty lines: question_too_long', refusedAs(r, 'question_too_long'), r.codes + ' ' + r.applied);
const rec6 = r.recs[0] || {};
t('AC-11 stored refusal has code and line, line holds no file name or content', rec6.code === 'question_too_long' && typeof rec6.line === 'string' && !rec6.line.includes('six.txt') && !rec6.line.includes('line5'), JSON.stringify(rec6));
r = run(['ask_question "Q" ' + R + ' body=@' + wr('five.txt', 'line0\n\nline1\n  \nline2\nline3\n\nline4\n')]);
t('AC-11 body=@file with 5 non-empty lines and blanks: accepted', accepted(r), r.codes + ' ' + r.applied);
r = run(['ask_question "Q" ' + R + ' body=@' + wr('c1501.txt', 'a'.repeat(1501))]);
t('AC-11 body=@file of 1,501 characters: question_too_long', refusedAs(r, 'question_too_long'), r.codes + ' ' + r.applied);
r = run(['ask_question "Q" ' + R + ' body=@' + wr('c1500.txt', 'a'.repeat(1500))]);
t('AC-11 body=@file of 1,500 characters: accepted', accepted(r), r.codes + ' ' + r.applied);
r = run(['ask_question "Q" ' + R + ' body=@' + wr('cp1501.txt', '\u015f'.repeat(1501))]);
t('AC-11 characters are code points: 1,501 two-byte letters refused', refusedAs(r, 'question_too_long'), r.codes + ' ' + r.applied);
r = run(['ask_question "Q" ' + R + ' body="one line body"']);
t('AC-11 inline body= one line: accepted', accepted(r), r.codes + ' ' + r.applied);
r = run(['ask_question "Q" "one line body" ' + R]);
t('AC-11 inline second word one line: accepted', accepted(r), r.codes + ' ' + r.applied);
r = run(['ask_question "Q" "a\rb\rc\rd\re\rf" ' + R]);
t('AC-11 inline second word, 6 parts separated by bare CR: question_too_long', refusedAs(r, 'question_too_long'), r.codes + ' ' + r.applied);
r = run(['ask_question "Q" ' + R + ' body="a\u2028b\u2028c\u2028d\u2028e\u2028f"']);
t('AC-11 inline body=, 6 parts separated by U+2028: question_too_long', refusedAs(r, 'question_too_long'), r.codes + ' ' + r.applied);
r = run(['ask_question "Q" ' + R + ' body="' + 'x'.repeat(1100) + '"']);
t('AC-11 inline line over 1,024 bytes stays line_too_long, stored without text', refusedAs(r, 'line_too_long') && r.recs[0].line === undefined, JSON.stringify(r.recs));

// ---- AC-12: block, hint, order, secret ---------------------------------------------------------------------
r = run(['ask_question "Valid one?" ' + R, 'ask_question "Refused one"', 'comment DEM-1 "a note"']);
t('AC-12 valid question and comment applied, refused one not', r.applied.join() === 'ask_question,comment' && r.codes.join() === 'recommendation_missing', r.applied + ' ' + r.codes);
t('AC-12 exit code 0', r.status === 0, r.status);
let j = null; try { j = JSON.parse(r.stdout); } catch (e) { /* asserted below */ }
t('AC-12 stdout is one JSON systemMessage with the fixed hint and no line text', j && Object.keys(j).join() === 'systemMessage' && j.systemMessage === HINT.recommendation_missing && !r.stdout.includes('Refused') && r.stdout.trim().split('\n').length === 1, r.stdout);
t('AC-12 refused record carries code and line', r.recs.length === 1 && r.recs[0].code === 'recommendation_missing' && typeof r.recs[0].line === 'string' && r.recs[0].line.includes('Refused one'), JSON.stringify(r.recs));
r = run(['ask_question "A? B?" body=@' + wr('six2.txt', lines(6))]);
t('AC-12 several defects: recommendation_missing comes first', refusedAs(r, 'recommendation_missing'), r.codes + ' ' + r.applied);
r = run(['ask_question "A? B?" ' + R + ' body=@six2.txt']);
t('AC-12 several defects: question_multiple before question_too_long', refusedAs(r, 'question_multiple'), r.codes + ' ' + r.applied);
j = null; try { j = JSON.parse(r.stdout); } catch (e) { /* below */ }
t('AC-12 the hint of that code only', j && j.systemMessage === HINT.question_multiple, r.stdout);
r = run(['ask_question "Q" ' + R + ' body=@six2.txt']);
j = null; try { j = JSON.parse(r.stdout); } catch (e) { /* below */ }
t('AC-12 question_too_long hint', refusedAs(r, 'question_too_long') && j && j.systemMessage === HINT.question_too_long, r.stdout);
r = run(['ask_question "Q ' + SECRET + '"']);
t('AC-12 a secret in the line keeps secret_in_payload', refusedAs(r, 'secret_in_payload') && !JSON.stringify(r.recs).includes(SECRET) && !r.stdout.includes(SECRET), r.codes + ' ' + JSON.stringify(r.recs));
r = run(['ask_question "A? B?"', 'ask_question "C"']);
j = null; try { j = JSON.parse(r.stdout); } catch (e) { /* below */ }
t('AC-12 two refused lines: stored, hint of each code once', r.codes.join() === 'recommendation_missing,recommendation_missing' && j && j.systemMessage === HINT.recommendation_missing, r.codes + ' ' + r.stdout);

// ---- AC-12 on the tabtab backend, against the in-process fake -------------------------------------------------
(async () => {
  const FAKE = require(path.join(REPO, 'harness/test/fake-tabtab.js'));
  const HOME2 = path.join(T, 'home2'); fs.mkdirSync(HOME2, { recursive: true });
  const PROJ2 = path.join(T, 'proj2'); fs.mkdirSync(PROJ2, { recursive: true });
  sh('git', ['-C', PROJ2, 'init', '-q', '-b', 'main']);
  sh('node', [path.join(REPO, 'harness/bin/agency-config.js'), 'init', '--accept-all', '--repo-name', 'demo', '--out', path.join(PROJ2, '.agency/project.yml')], { cwd: PROJ2 });
  const YML = path.join(PROJ2, '.agency/project.yml');
  fs.writeFileSync(YML, fs.readFileSync(YML, 'utf8').replace('backend: local', 'backend: tabtab'));
  fs.mkdirSync(path.join(PROJ2, '.claude/agents'), { recursive: true });
  fs.copyFileSync(path.join(PROJ, '.claude/agents/business-analyst.md'), path.join(PROJ2, '.claude/agents/business-analyst.md'));
  const TOK = { 'claude-code': 'Q36tok' + crypto.randomBytes(12).toString('hex'), 'agency-gate': 'Q36tok' + crypto.randomBytes(12).toString('hex') };
  const sf = await FAKE.start({ tokens: { [TOK['claude-code']]: 'claude-code', [TOK['agency-gate']]: 'agency-gate' }, projects: [], strict: true });
  const cfgDir = path.join(HOME2, '.config', 'tabtab'); fs.mkdirSync(cfgDir, { recursive: true, mode: 0o700 });
  for (const role of Object.keys(TOK)) { fs.writeFileSync(path.join(cfgDir, role + '.token'), TOK[role] + '\n', { mode: 0o600 }); fs.writeFileSync(path.join(cfgDir, role + '.url'), sf.url + '\n', { mode: 0o600 }); }
  const CACHE2 = path.join(HOME2, '.cache/agency', sha12(PROJ2));
  fs.mkdirSync(path.join(HOME2, '.config/agency'), { recursive: true });
  fs.writeFileSync(path.join(HOME2, '.config/agency/projects.json'), JSON.stringify({ DEM: { repoId: sha12(PROJ2) } }));
  const runA = (report) => new Promise((res) => {
    n++;
    const c = cp.spawn('node', [HOOK], { env: Object.assign({}, process.env, { HOME: HOME2 }) });
    let out = ''; c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', () => {});
    c.on('close', (code) => res({ status: code, stdout: out }));
    c.stdin.end(JSON.stringify(payloadFor(PROJ2, 'body\n\nDESK\n' + report, n)));
  });
  const codes2 = () => { try { return fs.readdirSync(path.join(CACHE2, 'rejected')).map((f) => JSON.parse(fs.readFileSync(path.join(CACHE2, 'rejected', f), 'utf8')).code); } catch (e) { return []; } };
  const k0 = sf.requests.length;
  const v = await runA('ask_question "Valid one" recommendation="because"');
  const sentValid = sf.requests.slice(k0).filter((x) => x.tool !== 'get_project');
  t('AC-12 tabtab: the valid question sends one request', v.status === 0 && sentValid.length === 1 && sentValid[0].tool === 'ask_question' && sentValid[0].args.title === 'Valid one', JSON.stringify(sentValid).slice(0, 200));
  const k1 = sf.requests.length;
  const bad = await runA('ask_question "Refused one"');
  const sentBad = sf.requests.slice(k1).filter((x) => x.tool !== 'get_project');
  let jb = null; try { jb = JSON.parse(bad.stdout); } catch (e) { /* below */ }
  t('AC-12 tabtab: the refused question sends no request, is stored, exit 0, fixed hint', bad.status === 0 && sentBad.length === 0 && codes2().join() === 'recommendation_missing' && jb && jb.systemMessage === HINT.recommendation_missing, bad.stdout + ' ' + sentBad.length + ' ' + codes2());
  await new Promise((res) => sf.close ? sf.close(res) : res());

  // ---- AC-13: handle() without the option is unchanged; only `true` turns it on --------------------------------
  const H = require(HOOK);
  const calls = [];
  const fake = (argv) => { calls.push(argv); return { code: 0, out: 'Q-1 open' }; };
  const PR = path.join(T, 'projects'); fs.mkdirSync(PR, { recursive: true });
  const P = (id) => payloadFor(PROJ, 'DESK\nask_question "No recommendation"', 'h' + id);
  const O = (extra) => Object.assign({ run: fake, scratchRoots: [SROOT], projectsRoot: PR }, extra || {});
  reset();
  let s = H.handle(P(1), {}); // default port, local backend
  t('AC-13 handle(payload, {}) still applies a question without a recommendation', s.applied.join() === 'ask_question' && s.rejected.length === 0, JSON.stringify(s));
  calls.length = 0;
  s = H.handle(P(2), O());
  t('AC-13 handle(payload, no option) sends it to the port', calls.length === 1 && s.rejected.length === 0, JSON.stringify(s));
  calls.length = 0; reset();
  s = H.handle(P(3), O({ questionPackage: true }));
  t('AC-13 handle(payload, { questionPackage: true }) refuses the same payload', calls.length === 0 && s.applied.length === 0 && s.rejected.join() === 'recommendation_missing' && s.hints.join() === HINT.recommendation_missing, JSON.stringify(s));
  calls.length = 0;
  for (const v2 of ['true', 1, 'yes', {}]) H.handle(P(4), O({ questionPackage: v2 }));
  t('AC-13 only the boolean true turns the check on', calls.length === 4, calls.length);

  console.log('question: ' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})();
