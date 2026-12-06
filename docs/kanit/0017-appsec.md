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
