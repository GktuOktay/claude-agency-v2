#!/usr/bin/env node
// harness/test/fixtures/desk/round2.test.js: spec 0016 fix round 2 (appsec LOW fastTop; AC-40 timing isolation in check).
// Throwaway git repos under the OS temp dir. Run by harness/test/desk.sh.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const cp = require('child_process');

const REPO = path.resolve(__dirname, '..', '..', '..', '..');
const C = require(path.join(REPO, 'harness/bin/desk/common.js'));
const T = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'desk-round2-')));
process.on('exit', () => { try { fs.rmSync(T, { recursive: true, force: true }); } catch (e) { /* ignore */ } });

let pass = 0; let fail = 0;
function t(name, cond, extra) {
  if (cond) { pass++; console.log('ok    ' + name); } else { fail++; console.log('FAIL  ' + name + (extra !== undefined ? ' :: ' + String(extra).slice(0, 300) : '')); }
}
const git = (cwd, args) => cp.spawnSync('git', args, { cwd, encoding: 'utf8', env: Object.assign({}, process.env, { GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t' }) });

// ---- fastTop: a `.git` directory counts only when it is a git dir (HEAD file and objects dir) -------------------------
{
  const top = path.join(T, 'repo'); fs.mkdirSync(top);
  git(top, ['init', '-q']); git(top, ['commit', '-q', '--allow-empty', '-m', 'init']);
  const sub = path.join(top, 'sub'); fs.mkdirSync(path.join(sub, '.git'), { recursive: true });   // bogus: empty .git dir
  t('fastTop: an empty .git directory is not a repo root (falls back to git)', C.repoTop(sub) === fs.realpathSync(top), C.repoTop(sub));
  const half = path.join(top, 'half'); fs.mkdirSync(path.join(half, '.git'), { recursive: true });
  fs.writeFileSync(path.join(half, '.git', 'HEAD'), 'ref: refs/heads/main\n');                    // HEAD but no objects dir
  t('fastTop: .git with HEAD but no objects dir is not a repo root', C.repoTop(half) === fs.realpathSync(top), C.repoTop(half));
  t('fastTop: a real checkout still resolves to its root', C.repoTop(top) === fs.realpathSync(top), C.repoTop(top));
  const deep = path.join(top, 'a', 'b'); fs.mkdirSync(deep, { recursive: true });
  t('fastTop: a nested dir of a real checkout resolves to the root', C.repoTop(deep) === fs.realpathSync(top), C.repoTop(deep));
}

// ---- harness/bin/check: AC-40 timing runs as its own serial step, last, after every other suite ----------------------
{
  const check = fs.readFileSync(path.join(REPO, 'harness/bin/check'), 'utf8');
  const steps = check.split('\n').filter((l) => /^step\s/.test(l));
  const last = steps[steps.length - 1] || '';
  t('check: the last step is the AC-40 timing step', /AC-40/.test(last) && /DESK_TIMING=only/.test(last), last);
  t('check: the desk suite runs without the timing cases', steps.some((l) => /DESK_TIMING=skip/.test(l) && /desk\.sh/.test(l)), steps.join('\n'));
  t('check: no step runs in the background', !/&\s*$/m.test(check.split('\n').filter((l) => /^step\s/.test(l)).join('\n')) && !/\bwait\b/.test(check));
  const det = fs.readFileSync(path.join(REPO, 'harness/test/fixtures/desk/detector.test.js'), 'utf8');
  t('detector: honours DESK_TIMING (skip / only)', /DESK_TIMING/.test(det));
  t('detector: no retry around a timing assertion', !/retr(y|ies)/i.test(det));
}
console.log('round2: ' + pass + ' passed, ' + fail + ' failed');
process.exitCode = fail ? 1 : 0;
