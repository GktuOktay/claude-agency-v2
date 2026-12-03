# Evidence 0022 — T-1 (G-14) reproduction log

Spec: specs/active/0022-harness-speed.md. Tests: harness/test/policy.sh block "spec 0022 T-1".

## Pre-fix run (old policy.js, old company-run.sh): 9 FAIL, 1458 passed
- FAIL  G-14 AC-4a .git file rewritten to a fake repository with a real record: unsigned (expected refused, got allowed)
- FAIL  G-14 AC-4b commondir redirect to a fake repository: unsigned (expected refused, got allowed)
- FAIL  G-14 AC-4c approvals/ in the anchor is a symlink: unsigned (expected refused, got allowed)
- FAIL  G-14 AC-4d signed bytes of a done spec in the worktree's specs/active: unsigned (expected refused, got allowed)
- FAIL  G-14 AC-6 gate run from the harness copy inside a linked worktree: refused (expected refused, got allowed)
- FAIL  G-14 company-run: signed linked worktree runs in build mode (expected mode=build, got mode=plan)
- FAIL  G-14 company-run: approvals mounted from the anchor, read-only (expected 1, got 0)
- FAIL  G-14 AC-8 company-run twice: second run builds too (expected mode=build, got mode=plan)
- FAIL  G-14 AC-8 company-run: no approvals/ in the linked worktree afterwards (expected no, got yes)

## Post-fix run: POLICY TESTS GREEN: 1467 passed, 0 failed

## Path status (AC-9)
- Host hook, AC-1, AC-2, AC-3 (slow lookup, no git, broken .git), AC-4c worktree-symlink, AC-5, AC-7: already closed before the fix (tests only).
- Host hook, reproduced and fixed in policy.js: AC-4a (fake repo + real record), AC-4b (commondir redirect), AC-4c anchor symlink, AC-4d (done-spec replay, REQ-4), AC-6 (harness copy in a linked worktree).
- company-run.sh, reproduced and fixed: signed linked worktree ran PLAN (read its own empty approvals/) and created $WS/approvals (AC-8).
- Container branch of policy.js and gate.js: unchanged. AC-4d closed inside Unlocks (no stop).

## Known gaps (3, also in the PR body and README G-14 row)
1. company-run.sh has no 2 s timeout on its git lookups (no timeout(1) on macOS); a hung git hangs the script, never allows; a failed lookup gives PLAN.
2. Not verified with real docker (stub docker only): docker may create an empty $WS/approvals mountpoint under the nested read-only mount; REQ-3 ignores it.
3. A linked worktree whose common dir is not named .git (e.g. a submodule) is refused (fail closed); before it was its own anchor.

## T-2 (check --fast)
- Tests first: check-fast.sh against the old check: 34 passed, 39 failed. After: CHECK-FAST TESTS GREEN: 73 passed, 0 failed.
- Ruling: README map rows for trigger paths (policy.js, stop.js, loop.js, check, company-run.sh, approve.sh) are documentation only; they still force the full set. Suite sources are chosen conservatively (a path maps to every suite that names it).
- Ruling: check-fast.sh runs the real check and README inside temp repos with stub suites, so no recursion and step lines show what ran.

## Rulings and assumptions
- Ruling: a linked worktree whose common dir is not named .git (e.g. submodule gitdir) is refused (fail closed); before, policy.js treated it as its own anchor. Cost: submodule roots with specs/ need a main-checkout anchor.
- Ruling: AC-4c "symlink in the linked worktree" is tested as: worktree approvals/ symlink never gives authority (spec unsigned stays unsigned); a symlink there is ignored like any worktree approvals/ (REQ-3).
- Known limit: company-run.sh has no 2 s timeout on its git lookups (macOS has no timeout(1)); a hung git hangs the script, it never allows. A failed lookup gives PLAN.
- Not verified with real docker: docker may create an empty $WS/approvals mountpoint when it nests the read-only approvals mount inside the rw workspace mount (stub docker used; e2e.sh needs docker). REQ-3 ignores such a directory.
