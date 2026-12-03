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
Main checkout (AC-9): policy.sh existing cases unchanged and green; host-gate.sh 707 passed; run.sh 177 passed, 1 failed = desk.sh, which fails on the known pre-existing AC-31 (settings.test.js:65), not this work.

## Path status (AC-9)
- Host hook, already closed before the fix (tests only): AC-1, AC-2, AC-3 (slow lookup, no git, broken .git), AC-4c worktree-symlink, AC-5, AC-7.
- Host hook, reproduced and fixed in policy.js: AC-4a (fake repo + real record), AC-4b (commondir redirect), AC-4c anchor symlink, AC-4d (done-spec replay, REQ-4), AC-6 (harness copy in a linked worktree).
- company-run.sh, reproduced and fixed: a signed linked worktree ran PLAN (read its own empty approvals/) and created $WS/approvals (AC-8).
- Container branch of policy.js and gate.js: unchanged. AC-4d closed inside Unlocks (no stop).

## Rulings and assumptions
- Ruling: a linked worktree whose common dir is not named .git (e.g. submodule gitdir) is refused (fail closed); before, policy.js treated it as its own anchor. Cost: submodule roots with specs/ need a main-checkout anchor.
- Ruling: AC-4c "symlink in the linked worktree" is tested as: a worktree approvals/ symlink never gives authority (an unsigned spec stays unsigned); it is ignored like any worktree approvals/ (REQ-3).
- Known limit: company-run.sh has no 2 s timeout on its git lookups (macOS has no timeout(1)); a hung git hangs the script, it never allows. A failed lookup gives PLAN.
- Not verified with real docker: docker may create an empty $WS/approvals mountpoint when it nests the read-only approvals mount inside the rw workspace mount (stub docker used; e2e.sh needs docker). REQ-3 ignores such a directory.
