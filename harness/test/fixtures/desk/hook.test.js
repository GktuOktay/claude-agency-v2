#!/usr/bin/env node
// harness/test/fixtures/desk/hook.test.js: DESK hook tests (spec 0016 T-7: AC-20..24). Fake port plus one real in-process port call.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');

const REPO = path.resolve(__dirname, '..', '..', '..', '..');
const T = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'desk-hook-')));
process.on('exit', () => { try { fs.rmSync(T, { recursive: true, force: true }); } catch (e) { /* ignore */ } });
const HOME = path.join(T, 'home'); fs.mkdirSync(HOME, { recursive: true });
process.env.HOME = HOME; process.env.COMPANY_TEST_MODE = '1'; process.env.COMPANY_NOTIFY = 'off';

let pass = 0; let fail = 0;
function t(name, cond, extra) {
  if (cond) { pass++; console.log('ok    ' + name); } else { fail++; console.log('FAIL  ' + name + (extra !== undefined ? ' :: ' + String(extra).slice(0, 300) : '')); }
}
const sh = (cmd, args, o) => cp.spawnSync(cmd, args, Object.assign({ encoding: 'utf8' }, o || {}));
const sha12 = (s) => crypto.createHash('sha256').update(s).digest('hex').slice(0, 12);

const mk = (name) => { const p = path.join(T, name); fs.mkdirSync(p, { recursive: true }); sh('git', ['-C', p, 'init', '-q', '-b', 'main']); return p; };
const PROJ = mk('proj'); const BARE = mk('bare');
sh('node', [path.join(REPO, 'harness/bin/agency-config.js'), 'init', '--accept-all', '--repo-name', 'demo', '--out', path.join(PROJ, '.agency/project.yml')], { cwd: PROJ });
fs.mkdirSync(path.join(PROJ, '.claude/agents'), { recursive: true });
fs.writeFileSync(path.join(PROJ, '.claude/agents/qa-engineer.md'), '---\nname: qa-engineer\ntools: Read, Grep, Bash\n---\nx\n');
fs.writeFileSync(path.join(PROJ, '.claude/agents/business-analyst.md'), '---\nname: business-analyst\ntools: Read, Write, Edit\n---\nx\n');
const CACHE = path.join(HOME, '.cache/agency', sha12(PROJ));
const NOCACHE = path.join(HOME, '.cache/agency', sha12(BARE));

const H = require(path.join(REPO, 'harness/desk-hook.js'));
const SCR = path.join(T, 'scratch'); const SP = path.join(SCR, 'sp'); fs.mkdirSync(SP, { recursive: true });
const PR = path.join(T, 'projects'); fs.mkdirSync(PR, { recursive: true });

let calls = [];
const fake = (argv, o) => { calls.push({ argv, unit: o.hookUnit }); return { code: 0, out: 'Q-1 open' }; };
const base = (unit, report, extra) => Object.assign({ cwd: PROJ, agent_type: unit, session_id: 's1', agent_id: 'a1', last_assistant_message: report, scratchpad_dir: SP }, extra || {});
const O = (extra) => Object.assign({ run: fake, scratchRoots: [SCR], projectsRoot: PR }, extra || {});
const rejFiles = () => { try { return fs.readdirSync(path.join(CACHE, 'rejected')); } catch (e) { return []; } };
const rejCodes = () => rejFiles().map((f) => JSON.parse(fs.readFileSync(path.join(CACHE, 'rejected', f), 'utf8')).code);
const reset = () => { calls = []; fs.rmSync(path.join(CACHE, 'rejected'), { recursive: true, force: true }); };

// AC-20: unit identity from agent_type; allowed lines applied; denied ones rejected
reset();
let s = H.handle(base('qa-engineer', 'body\n\nDESK\nask_question "Which DB?" body="Pick one"\nceo-answer S-1 yes\ninit\nflush\nexport\nview\ncreate_project x\ncreate_spec_from_decision x\nrevise_spec x\ncomment S-1 hi'), O());
t('AC-20 allowed lines applied with the payload identity', calls.length === 2 && calls.every((c) => c.unit === 'qa-engineer') && calls[0].argv[0] === 'ask_question' && calls[1].argv[0] === 'comment', JSON.stringify(calls));
t('AC-20 quoted positional and name=value become argv', calls[0] && calls[0].argv.join('|') === 'ask_question|Which DB?|--body|Pick one', calls[0] && calls[0].argv.join('|'));
t('AC-20 ceo, port-only, project creation, spec revision rejected', s.rejected.length === 8 && rejCodes().every((c) => c === 'op_not_allowed'), rejCodes().join(','));
reset();
s = H.handle(base('qa-engineer', 'DESK\n' + Array.from({ length: 11 }, (_, i) => 'comment S-1 n' + i).join('\n')), O());
t('AC-20 lines 11+ rejected', calls.length === 10 && rejCodes().join() === 'too_many_lines', calls.length + ' ' + rejCodes());
reset();
H.handle(base('qa-engineer', 'DESK\ncomment S-1 ' + 'x'.repeat(1100)), O());
t('AC-20 line over 1,024 bytes: line_too_long, no payload stored', calls.length === 0 && rejCodes().join() === 'line_too_long' && !fs.readFileSync(path.join(CACHE, 'rejected', rejFiles()[0]), 'utf8').includes('xxxx'));
reset();
H.handle(base('qa-engineer', 'DESK\ncomment S-1 hi body=@note.txt'), O());
t('AC-20 @path from a unit without Write: at_path_not_allowed', calls.length === 0 && rejCodes().join() === 'at_path_not_allowed', rejCodes());
fs.writeFileSync(path.join(SP, 'note.txt'), 'file body');
fs.writeFileSync(path.join(T, 'outside.txt'), 'secret-ish');
fs.symlinkSync(path.join(T, 'outside.txt'), path.join(SP, 'link.txt'));
reset();
H.handle(base('business-analyst', 'DESK\ncomment S-1 body=@note.txt'), O());
t('AC-20 @path under scratchpad from a Write unit: expanded inline', calls.length === 1 && calls[0].argv.join('|') === 'comment|S-1|--body|file body', JSON.stringify(calls));
reset();
H.handle(base('business-analyst', 'DESK\ncomment S-1 body=@link.txt\ncomment S-1 body=@../outside.txt\ncomment S-1 body=@/etc/hosts'), O());
t('AC-20 @path symlink, escape and absolute outside scratchpad rejected', calls.length === 0 && rejCodes().length === 3 && rejCodes().every((c) => c === 'at_path_invalid'), rejCodes());
reset();
H.handle(base('business-analyst', 'DESK\ncomment S-1 body=@note.txt', { scratchpad_dir: path.join(T, 'elsewhere') }), O());
t('AC-20 scratchpad_dir outside the Claude prefix: no @path honored', calls.length === 0 && rejCodes().join() === 'at_path_invalid', rejCodes());
fs.writeFileSync(path.join(SP, 'big.txt'), 'a'.repeat(16 * 1024 + 1));
reset();
H.handle(base('business-analyst', 'DESK\ncomment S-1 body=@big.txt'), O());
t('AC-20 @path over 16 KB rejected', calls.length === 0 && rejCodes().length === 1);

// appsec S-01: only a whole value that starts with @ and is expanded is exempt; an @ inside text is scanned
reset();
H.handle(base('business-analyst', 'DESK\ncomment S-1 body=@' + path.join(SP, 'note.txt')), O());
t('S-01 name=@/abs/scratch/file (expanded value) is not a path hit', calls.length === 1 && calls[0].argv.join('|') === 'comment|S-1|--body|file body' && rejCodes().length === 0, JSON.stringify(calls) + rejCodes());
reset();
H.handle(base('business-analyst', 'DESK\ncomment S-1 body="see @/Users/x/y"'), O());
t('S-01 "see @/Users/x/y" in text: path_in_payload', calls.length === 0 && rejCodes().join() === 'path_in_payload', JSON.stringify(calls) + rejCodes());
reset();
// fixed non-generic username: the CI user (`runner`) is exempt in WEAK_USERS; common.js pathKind reads os.userInfo() at call time
const realUserInfo = os.userInfo; const FIXTURE_USER = 'fixtureuser42';
os.userInfo = () => Object.assign({}, realUserInfo.call(os), { username: FIXTURE_USER });
try { H.handle(base('business-analyst', 'DESK\ncomment S-1 body="ping @' + FIXTURE_USER + '"'), O()); } finally { os.userInfo = realUserInfo; }
t('S-01 "@<user>" in text: username_in_payload', calls.length === 0 && rejCodes().join() === 'username_in_payload', JSON.stringify(calls) + rejCodes());
reset();
H.handle(base('business-analyst', 'DESK\ncomment S-1 @/Users/x/y'), O());
t('S-01 positional @/path: path_in_payload', calls.length === 0 && rejCodes().join() === 'path_in_payload', JSON.stringify(calls) + rejCodes());
fs.writeFileSync(path.join(SP, 'leak.txt'), 'see @/Users/x/y');
reset();
H.handle(base('business-analyst', 'DESK\ncomment S-1 body=@leak.txt'), O());
t('S-01 @file whose content has "@/Users/x/y": path_in_payload', calls.length === 0 && rejCodes().join() === 'path_in_payload', JSON.stringify(calls) + rejCodes());

// AC-20 transcript fallback
const tdir = path.join(PR, PROJ.replace(/[^A-Za-z0-9]/g, '-'), 's1', 'subagents'); fs.mkdirSync(tdir, { recursive: true });
const tf = path.join(tdir, 'agent-a1.jsonl');
const rep = 'summary\n\nDESK\ncomment S-1 fromtranscript';
fs.writeFileSync(tf, [
  JSON.stringify({ message: { role: 'assistant', content: [{ type: 'text', text: 'thinking out loud\n\nDESK\ncomment S-1 WRONG' }] } }),
  JSON.stringify({ message: { role: 'assistant', content: [{ type: 'tool_use', name: 'SubagentHandback', input: { message: rep } }] } }),
].join('\n') + '\n');
reset();
H.handle(base('qa-engineer', null, { last_assistant_message: undefined, agent_transcript_path: tf }), O());
t('AC-20 transcript: final report is the SubagentHandback input.message', calls.length === 1 && calls[0].argv[2] === 'fromtranscript', JSON.stringify(calls));
reset();
H.handle(base('qa-engineer', null, { last_assistant_message: undefined, agent_transcript_path: tf, agent_id: 'a2' }), O());
t('AC-20 transcript for another agent_id: transcript_rejected, nothing applied', calls.length === 0 && rejCodes().join() === 'transcript_rejected', rejCodes());
const outT = path.join(T, 'agent-a1.jsonl'); fs.copyFileSync(tf, outT);
reset();
H.handle(base('qa-engineer', null, { last_assistant_message: undefined, agent_transcript_path: outT }), O());
t('AC-20 transcript outside ~/.claude/projects: transcript_rejected', calls.length === 0 && rejCodes().join() === 'transcript_rejected', rejCodes());
// appsec S-07: under ~/.claude/projects but in another project's folder
const odir = path.join(PR, 'other-project', 's1', 'subagents'); fs.mkdirSync(odir, { recursive: true });
fs.copyFileSync(tf, path.join(odir, 'agent-a1.jsonl'));
reset();
H.handle(base('qa-engineer', null, { last_assistant_message: undefined, agent_transcript_path: path.join(odir, 'agent-a1.jsonl') }), O());
t('S-07 transcript in another project folder: transcript_rejected', calls.length === 0 && rejCodes().join() === 'transcript_rejected', rejCodes());

// appsec S-02: reserved port options never pass, and the named file is never opened
const JF = path.join(SP, 'args.json'); fs.writeFileSync(JF, '{"title":"from file"}');
const JFREL = 'docs/args.json';
for (const nv of ['json-args=' + JFREL, 'fields=title', 'limit=5', '_=x', 'JSON-ARGS=' + JFREL]) {
  reset();
  H.handle(base('business-analyst', 'DESK\ncomment S-1 hi ' + nv), O());
  t('S-02 ' + nv.split('=')[0] + '= rejected as bad_line, port not called', calls.length === 0 && rejCodes().join() === 'bad_line', rejCodes() + ' ' + JSON.stringify(calls));
}
{
  const seen = []; const orig = { r: fs.readFileSync, o: fs.openSync };
  fs.readFileSync = function (p) { seen.push(String(p)); return orig.r.apply(fs, arguments); };
  fs.openSync = function (p) { seen.push(String(p)); return orig.o.apply(fs, arguments); };
  reset();
  let sr;
  try { sr = H.handle(base('business-analyst', 'DESK\ncomment X json-args=' + JF), { scratchRoots: [SCR], projectsRoot: PR }); } finally { fs.readFileSync = orig.r; fs.openSync = orig.o; }
  t('S-02 real port: comment X json-args=/abs/file rejected and the file is never read', sr.applied.length === 0 && !seen.some((p) => p === JF || p.endsWith('args.json')), seen.filter((p) => /args/.test(p)).join());
}

// AC-15: the §7.2 hint reaches the session as JSON systemMessage on stdout, exit 0, no decision field
{
  const run = (report) => sh('node', [path.join(REPO, 'harness/desk-hook.js')], { input: JSON.stringify(base('business-analyst', report)), env: Object.assign({}, process.env, { HOME }) });
  const hint = 'ERR path_in_payload use a project-relative path or @<file> in the scratchpad';
  const r1 = run('DESK\ncomment S-1 body=' + JF);
  let j1 = null; try { j1 = JSON.parse(r1.stdout); } catch (e) { /* asserted below */ }
  t('AC-15 hint text in hook stdout (systemMessage), exit 0, not blocking', r1.status === 0 && j1 && j1.systemMessage === hint && j1.decision === undefined, r1.status + ' ' + r1.stdout + r1.stderr);
  const r2 = run('DESK\ncomment S-1 hi');
  t('AC-15 no hint output when no path_in_payload', r2.status === 0 && r2.stdout === '', r2.stdout);
}

// appsec S-04: backslash-split secrets are caught; logs carry known op names only
{
  const P = (...a) => a.join('');
  const hidden = P('sk', '-\\', 'ant-api03-', 'Q'.repeat(24));
  reset();
  const s4 = H.handle(base('qa-engineer', 'DESK\ncomment S-1 ' + hidden), O());
  const st4 = rejFiles().map((f) => fs.readFileSync(path.join(CACHE, 'rejected', f), 'utf8')).join();
  t('S-04 backslash-split secret: secret_in_payload, port not called, nothing of it stored', calls.length === 0 && rejCodes().join() === 'secret_in_payload' && !st4.includes('QQQQQQQQ') && s4.rejected.length === 1, st4);
  const word = P('sk-', 'ant-api03-', 'W'.repeat(24));
  fs.rmSync(path.join(CACHE, 'hook.log'), { force: true });
  reset();
  H.handle(base('qa-engineer', 'DESK\n' + word + ' S-1\nmy_private_op_name S-1\ncomment $(whoami) hi'), O());
  const lg = fs.readFileSync(path.join(CACHE, 'hook.log'), 'utf8');
  const st = rejFiles().map((f) => fs.readFileSync(path.join(CACHE, 'rejected', f), 'utf8')).join();
  t('S-04 unknown first word logged as ?, never raw', !lg.includes('WWWW') && !lg.includes('my_private_op_name') && /^\? - secret_in_payload$/m.test(lg) && /^\? - op_not_allowed$/m.test(lg), lg);
  t('S-04 rejected store: unknown op as ?, never the secret', !st.includes('WWWW') && st.includes('"op":"?"'), st);
  t('S-04 non key-shaped key logged as ?', !lg.includes('whoami'), lg);
}

// appsec S-05: one verdict
{
  reset();
  H.handle(base('qa-engineer', 'Verdict: pass\n\nDESK\nrecord_gate_result S-1 pass verdict=fail'), O());
  t('S-05 positional pass + named fail: verdict_mismatch', calls.length === 0 && rejCodes().join() === 'verdict_mismatch', rejCodes());
  reset();
  H.handle(base('qa-engineer', 'Verdict: pass\n\nDESK\nrecord_gate_result S-1 fail verdict=pass'), O());
  t('S-05 positional fail + named pass: verdict_mismatch', calls.length === 0 && rejCodes().join() === 'verdict_mismatch', rejCodes());
  reset();
  H.handle(base('qa-engineer', 'Verdict: pass\n\nDESK\nrecord_gate_result S-1 PASS "ok"'), O());
  t('S-05 one verdict field sent, positional verdict dropped', calls.length === 1 && calls[0].argv.join('|') === 'record_gate_result|S-1|ok|--verdict|pass', calls[0] && calls[0].argv.join('|'));
  reset();
  H.handle(base('qa-engineer', 'Verdict: pass\n\nDESK\nrecord_gate_result S-1 verdict=pass'), O());
  t('S-05 named verdict alone: one field', calls.length === 1 && calls[0].argv.join('|') === 'record_gate_result|S-1|--verdict|pass', calls[0] && calls[0].argv.join('|'));
  reset();
  H.handle(base('qa-engineer', 'Verdict: pass\n\nDESK\nrecord_gate_result S-1 verdict=pass Verdict=pass'), O());
  t('S-05 two named verdicts: verdict_mismatch', calls.length === 0 && rejCodes().join() === 'verdict_mismatch', rejCodes());
}
{
  const seenOpts = []; reset();
  H.handle(base('qa-engineer', 'DESK\ncomment S-1 hi'), O({ run: (argv, o) => { seenOpts.push(o); return { code: 0, out: 'S-1 ok' }; } }));
  t('S-06 each send gets the remaining deadline (<= 2000 ms)', seenOpts.length === 1 && seenOpts[0].deadlineMs > 0 && seenOpts[0].deadlineMs <= 2000, JSON.stringify(seenOpts));
}

// AC-21 verdict match
reset();
H.handle(base('qa-engineer', 'Verdict: PASS\n\nDESK\nrecord_gate_result S-1 pass "ok"'), O());
t('AC-21 verdict equal (case-insensitive): applied', calls.length === 1 && calls[0].argv[0] === 'record_gate_result');
reset();
H.handle(base('qa-engineer', 'Verdict: fail\n\nDESK\nrecord_gate_result S-1 pass "ok"'), O());
t('AC-21 mismatch: verdict_mismatch', calls.length === 0 && rejCodes().join() === 'verdict_mismatch', rejCodes());
reset();
H.handle(base('qa-engineer', 'DESK\nrecord_gate_result S-1 pass "ok"'), O());
t('AC-21 no Verdict line: verdict_mismatch', calls.length === 0 && rejCodes().join() === 'verdict_mismatch');
reset();
H.handle(base('qa-engineer', 'Verdict: pass\nVerdict: pass\n\nDESK\nrecord_gate_result S-1 pass "ok"'), O());
t('AC-21 two Verdict lines: verdict_mismatch', calls.length === 0 && rejCodes().join() === 'verdict_mismatch');

// AC-22 floor is code: a policy granting every op to every unit changes nothing for the floor
const all = ['ceo-answer', 'ceo-accept', 'init', 'flush', 'export', 'view', 'create_project', 'create_spec_from_decision', 'revise_spec', 'record_gate_result', 'close_finding', 'comment'];
const polAll = path.join(T, 'policy-all.json');
fs.writeFileSync(polAll, JSON.stringify({ v: 1, units: { 'business-analyst': all, 'qa-engineer': all }, default: all }));
reset();
H.handle(base('business-analyst', 'Verdict: pass\n\nDESK\n' + all.filter((o) => o !== 'comment').map((o) => o + ' S-1 pass x').join('\n')), O({ policyPath: polAll }));
t('AC-22 grant-all policy: only floor-allowed ops pass (gate ops refused for a non-gate unit)', calls.length === 0, JSON.stringify(calls.map((c) => c.argv[0])));
reset();
H.handle(base('qa-engineer', 'Verdict: pass\n\nDESK\nceo-answer S-1 y\nrevise_spec S-1\nrecord_gate_result S-1 pass x'), O({ policyPath: polAll }));
t('AC-22 grant-all policy: gate unit records a result, nothing else', calls.length === 1 && calls[0].argv[0] === 'record_gate_result', JSON.stringify(calls.map((c) => c.argv[0])));
const polEmpty = path.join(T, 'policy-empty.json'); fs.writeFileSync(polEmpty, '{}');
reset();
H.handle(base('qa-engineer', 'DESK\ncomment S-1 hi'), O({ policyPath: polEmpty }));
t('AC-22 emptied policy: nothing passes', calls.length === 0);

// AC-23 no config
H.handle({ cwd: BARE, agent_type: 'qa-engineer', session_id: 's1', agent_id: 'a1', last_assistant_message: 'DESK\ncomment S-1 hi' }, O());
let counts = {}; try { counts = JSON.parse(fs.readFileSync(path.join(NOCACHE, 'counts.json'), 'utf8')); } catch (e) { /* none */ }
t('AC-23 no config: nothing applied, nodesk counted', calls.length === 0 && counts.nodesk === 1, JSON.stringify(counts));

// AC-24 rejected store
reset();
H.handle(base('qa-engineer', 'DESK\ncomment S-1 password=hunter2hunter2\nceo-answer S-1 y'), O());
const rf = rejFiles();
const modes = rf.map((f) => (fs.statSync(path.join(CACHE, 'rejected', f)).mode & 0o777));
t('AC-24 rejected dir 700, files 600', (fs.statSync(path.join(CACHE, 'rejected')).mode & 0o777) === 0o700 && modes.length === 2 && modes.every((m) => m === 0o600), modes.join());
const stored = rf.map((f) => fs.readFileSync(path.join(CACHE, 'rejected', f), 'utf8')).join('\n');
t('AC-24 a secret line is stored without payload', !stored.includes('hunter2') && stored.includes('"code":"secret_in_payload"'), stored);
// unsent after the deadline are stored, not lost
reset();
let tick = 0;
s = H.handle(base('qa-engineer', 'DESK\ncomment S-1 a\ncomment S-1 b'), O({ deadlineMs: 5, now: () => (tick += 10) }));
t('AC-24 lines past the 2 s deadline are stored as unsent', s.unsent.length >= 1 && rejCodes().includes('unsent'), JSON.stringify(s));
const log = fs.readFileSync(path.join(CACHE, 'hook.log'), 'utf8');
t('AC-20 log has op key status only', log.split('\n').filter(Boolean).every((l) => l.split(' ').length === 3), log.slice(0, 200));

// the hook as a process: always exit 0, prints nothing
const pr = sh('node', [path.join(REPO, 'harness/desk-hook.js')], { input: 'not json', env: Object.assign({}, process.env) });
t('AC-20 hook process: exit 0, silent on bad input', pr.status === 0 && pr.stdout === '' && pr.stderr === '', pr.status + pr.stdout + pr.stderr);

// one real in-process port call (local backend)
reset();
const real = H.handle(base('qa-engineer', 'DESK\nask_question "Real Q?" body="b"'), { scratchRoots: [SCR], projectsRoot: PR });
t('AC-20 real port module call applies a write', real.applied.join() === 'ask_question' && real.rejected.length === 0, JSON.stringify(real));

console.log('hook: ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
