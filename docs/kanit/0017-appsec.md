AppSec report: spec 0017 desk rollout | Stop: B (code) | Round 1
Head: 7bf326db35972a125327250fd1f31a4956f3be9e | Base: origin/main 9e58d9f | PR #63 -> dev
Summary: CRITICAL 0 · HIGH 0 · MEDIUM 3 · LOW 4 · INFO 2
Verdict: PASS (no critical/high); MEDIUM S-01..S-03 open; S-03 needs a delta (signed §7.2 command text).

S-01 [MEDIUM] harness/desk-floor.js:140 strips every `@\S+` run before scanning; desk-hook.js:232,265-274 and tt.js:226-231 rely on it -> `body="see @/Users/bob/x"` passes REQ-14/15; `@` file content also stripped. Fix: exempt only a whole arg value starting with `@` that is actually expanded; scan everything else; add positives.
S-02 [MEDIUM] harness/bin/lint.js:471 `git show main:<file>`: CI shallow checkout has no local main; local main 73 behind -> md-freeze fails open for "pointer on main removed" (AC-2). Fix: resolve origin/main then main; fail in CI if base unresolvable for a pointer-tracked file.
S-03 [MEDIUM] harness/bin/install-global.sh:49 writes bare `env` -> PATH-planted env runs (proved in scratchpad). Canary plants only bin/git. Fix (delta): `/usr/bin/env` in §7.2 command; add bin/env to canary.
S-04 [LOW] harness/bin/desk/common.js:190 GIT_SAFE leaves clean/smudge filters on (proved: filter ran on status). Detector unaffected; local backend worktree/add/status/commit affected. Fix or list in Bilinen boşluklar; add to canary.
S-05 [LOW] harness/bin/install-project.sh:64-67 drop loop follows a committed `.claude/skills` symlink; :81 bare git; :96 writeFileSync follows a planted info/exclude symlink. Fix: lstat-refuse, O_NOFOLLOW, hardened git.
S-06 [LOW] install-global.sh:47-50,80 exact-string match on version-pinned node path -> uninstall misses after node upgrade; reinstall duplicates (REQ-5). Fix (delta): match `<main>/harness/session-start.js` suffix.
S-07 [LOW] .claude/skills/delivery-management/SKILL.md:25 parenthetical can read as narrowing exception-2 CEO routing (from 2aa2342). Fix: reword / attach to -teslim.md only.
I-1 [INFO] 2aa2342 unknown actor (q <q@q>, Haiku trailer); content maps to spec; STACK.md row removed in 7bf326d.
I-2 [INFO] Main merge to CEO: harness/test lines changed (hook.test.js:103, settings.test.js), site/index.html, 0020 move under 0017 subject, notes.

Checked clean: diff hygiene; hook systemMessage is constant HINT; @ file read once O_NOFOLLOW; secret before path; prune hardened; detector children env -i; installer symlink/malformed refusal, 600 temp+rename; CLAUDE.md bootstrap verbatim §7.1(d); no dependency.
Not verified: S-01 runtime (guard); lint-rules.sh and full check; §7.4/AC-8 byte checks (QA); tool-watch children PATH; prune races; tabtab adapter paths; digest perf at caps; DAST.

---
AppSec report round 2 (re-check, diff 7bf326d..ecd3ecd) | Head: ecd3ecd4f9ecbfa80cd9426752e4ccca0827fac1
Summary: CRITICAL 0 · HIGH 0 · MEDIUM 1 · LOW 2 · INFO 0 | Verdict: FAIL (S-02 MEDIUM open after round 2 -> security stop, CEO)
S-01 CLOSED 353631b · S-03 CLOSED 11216da · S-04 CLOSED ea3d158 (residual .git/info/attributes, README.md:205) · S-05 CLOSED 2dec714 · S-06 CLOSED 11216da · S-07 CLOSED a2514d3
S-02 [MEDIUM] OPEN: CI shallow checkout (.github/workflows/check.yml:23-25, depth 1, no main ref) -> lint.js:488-489 `continue` when no anchor and no pointer -> a PR that removes the pointer from a frozen file passes CI (reproduced: depth-1 clone `ok`, full clone `FAIL md-freeze: STATE.md`). Fix: CI fetches origin/main; under CI=true fail for all tracked files when no anchor resolves.
N-1 [LOW] lint.js:490 + check.yml:23: once pointers land on main, every PR/dev/test CI run fails (no anchor). Fix: same workflow fetch, before or with the freeze.
N-2 [LOW] harness/bin/desk/common.js:194,201 SHA-1 empty-tree id in GIT_ATTR_SOURCE -> exit 128 in SHA-256 repos (fails closed). Fix: per-repo empty tree via object format / hash-object; add test.
Accepted: none. Not scanned: dependency audit (none), full check, site/index.html (generated).

## Round 3 (re-check, diff ecd3ecd..f3e0bfd)
---
Head: f3e0bfd2d5316bcfa3e5b796578a01d06d7af485
Summary: CRITICAL 0 · HIGH 0 · MEDIUM 0 · LOW 0 · INFO 1 | Verdict: PASS
S-02 [MEDIUM] CLOSED: check.yml:26-28 fetches origin main (depth 1); lint.js:489 under CI=true with no anchor fails every present frozen file. Repro in a depth-1 clone: FAIL before fetch, ok after.
N-1 [LOW] CLOSED: same fetch anchors every PR/dev/test run; lint-rules.sh N-1 cases pass.
N-2 [LOW] CLOSED: desk/common.js:195-203 empty tree per object format, cached per cwd; sha256 repo git add -A rc=0; rollout.test.js 70/0.
Test change lint-rules.sh:522 is stricter (exit 1 + FAIL per delta 4 AC-2), not a weakening; no-CI ok case kept, 2 N-1 cases added.
I-3 [INFO] NEW: check.yml:28 refspec lacks `+`; a non-fast-forward origin/main update in a shallow repo is rejected (rc=1). Availability only, fails closed. Recommendation: `+main:refs/remotes/origin/main`. Not fixed: gate round limit reached; recorded as accepted residual risk in 0017-folds.md; main merge goes to the CEO.
Tests: lint-rules.sh 689/0; rollout.test.js 70/0.
---

## Round 4 (re-check, test-only diff, CEO-approved 2026-12-06)
AppSec report: spec 0017 | Stop: B (code) | Base: 6ed1bb3 | Head: 38d52598cf55f13d3b2a661984627ccfa6190773
Scope: `git diff 6ed1bb3 38d5259` — check.yml, harness/test/lint-rules.sh, harness/test/fixtures/desk/hook.test.js (+10/-6)
Summary: CRITICAL 0 · HIGH 0 · MEDIUM 0 · LOW 0 · INFO 1
Verdict: PASS
- Rule 7: no assertion removed, no expected value changed; lint-rules.sh:320 only adds `env -u CI`; hook.test.js:88 assertion unchanged.
- Audit F-1 CLOSED: lint-rules.sh:38 `lintrun()` sets CI=true only under LINTCI; `lintci()` (:517) sets LINTCI=1. Same fixture: exit 1 under lintci (:521, :523), ok under lint (:522, :524). Local CI=true run 689/0.
- Audit F-2 CLOSED: hook.test.js:85-87 overrides os.userInfo -> `fixtureuser42`, restored in finally; common.js:59 reads it at call time; CI log shows S-01 "@<user>" ok. Host username still covered by retention.test.js:349-351.
- I-3 [INFO] CLOSED: check.yml:28 `+main:refs/remotes/origin/main`; overwrites only the local tracking ref; pull_request trigger, contents: read, persist-credentials: false, no secrets.
- CI: run 47756212082, pull_request, headSha 38d52598..., conclusion success; LINT RULE TESTS GREEN 689/0.
- R4-I1 [INFO] envelope note: harness/test line and .github/workflows change send the main PR to the CEO (rule 4). Not accepted-residual; no code action.
Not scanned: dependencies (none changed); hook.test.js not run locally (guard), CI used; DAST not run.

## Round 6 at e68d68a

Head: e68d68ab379c1027817b01483760bec33996f9ef · Base: fd784f7 · Verdict: PASS
Summary: CRITICAL 0 · HIGH 0 · MEDIUM 0 · LOW 0 · INFO 1 (new)

- S-R5-01 CLOSED: tabtab.js:279 ESC_RE `u` flag + U+200B-200D, U+2060-2064, U+E0000-E007F; tt-read.test.js:306-314; mutant (revert) fails 2 cases.
- S-R5-02 CLOSED: footprint.md repo-relative command, no home path; history blob at fd784f7 accepted (purge needs force push, envelope).
- S-R5-03 CLOSED: tabtab.js:197-198,219 CODE_ASCII + asciiUp in projectIdFor; tests at tt-read.test.js:315-335; mutant fails. `init` :434 toUpperCase safe behind CODE_RE :417.
- S-R5-06 CLOSED: migration draft :16,:53 `masked (home_tilde)`; :73/:91/:92 `title shortened (validation_failed)`.
- New files (0017-ac1.md, delta7.md, qa.md): no path, username, token or address hits.
- S-R6-01 INFO: ESC_RE omits other Cf chars (U+00AD, U+180E, U+FFF9-FFFB, U+1D173-1D17A); cosmetic, `untrusted:` prefix kept; later spec: allowlist `\p{Cf}\p{Cc}\p{Zl}\p{Zp}`.

Accepted residual: S-R5-02 (history), S-R5-04, S-R5-05, S-R6-01.
Tests: tt-read 64 passed, 0 failed. Not scanned: full check, live server, dependency audit (no new dependency).

## Round 7 at 98e480a

Head: 98e480ad7ac73c5ab46b6f611895e585aea00997 · Base: e68d68a · Verdict: PASS
Summary: CRITICAL 0 · HIGH 0 · MEDIUM 0 · LOW 0 · INFO 1 (new)

- Raw diff e68d68a..98e480a: 5 files, all `M`, 100644; nothing under `.github/workflows/` or `approvals/`, no quoted path.
- rollout.test.js :251-252 (2 added lines): `update-index --no-fsmonitor` and `utimesSync` act only on the mkdtemp repo `C`; rollout 72 passed, 0 failed.
- site/index.html: one `map-data` line; adds SessionStart hook entry; no path, username, token or URL.
- footprint.md, qa.md, appsec.md round 6: no path, token or address.
- S-R7-01 INFO: 0017-qa.md:36 lists a username fragment as a grep pattern; use `<username>` on next touch.

Accepted residual: S-R5-02, S-R5-04, S-R5-05, S-R6-01, S-R7-01.
