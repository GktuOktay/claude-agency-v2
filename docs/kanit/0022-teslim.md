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
1. (Closed by L-3, f7259bf.) company-run.sh git lookups run under `perl -e 'alarm 2; exec @ARGV' git`; a timeout gives PLAN, never allow. AC-3 timeout proven by QA mutant A (docs/kanit/0022-qa.md).
2. Not verified with real docker (stub docker only): docker may create an empty $WS/approvals mountpoint under the nested read-only mount; REQ-3 ignores it.
3. A linked worktree whose common dir is not named .git (e.g. a submodule) is refused (fail closed); before it was its own anchor.

## T-2 (check --fast)
- Tests first: check-fast.sh against the old check: 34 passed, 39 failed. After: CHECK-FAST TESTS GREEN: 73 passed, 0 failed.
- Ruling: README map rows for trigger paths (policy.js, stop.js, loop.js, check, company-run.sh, approve.sh) are documentation only; they still force the full set. Suite sources are chosen conservatively (a path maps to every suite that names it).
- Ruling: check-fast.sh runs the real check and README inside temp repos with stub suites, so no recursion and step lines show what ran.

## Fix round 1 (head 01d0928 -> fix commit)
- L-1 fixed: policy.js `anchorOf(dir, env, harnessDir)`; when the harness's own main checkout is a real main checkout and lists the worktree, the anchor must equal it. Test AC-4e (fake anchor listing the worktree, real record): unsigned. Mutation (check disabled): AC-4e fails, 1474/1. Residual: installed project (harness repo does not list the product worktree) has no independent reference; README G-14 row.
- L-2 fixed: company-run.sh mounts an empty `mktemp -d` read-only at /work/approvals for a linked worktree without trusted approvals (removed by trap). Tests: planted approvals/ not mounted. README notes the harmless docker mountpoint.
- L-3 fixed: company-run.sh git calls through `perl -e 'alarm 2; exec @ARGV' git`; timeout -> PLAN. Test: slow git stub that answers correctly after 3 s on a signed worktree -> mode=plan.
- F-1 fixed: AC-3 slow stub now `sleep 3; exec <real git>`, so only the timeout refuses it (still refused).
- F-2: AC-4g (anchor `.git` is a symlink, not a directory) isolates the is-directory check; AC-4f (common dir not named .git, known gap 3) refused with a control that the real commondir is allowed. NOT isolable: the basename check alone (git resolves a symlinked x.git to .git) and git-dir == common-dir (other checks refuse first); recorded in README.
- I-1 README: non-.git common dir refused (fail closed). I-2: `set -f` / `set +f` around the `for p in $CH` loop in check; test: changed path `harness/bin/z*.js` gives the full set.
- QA: check-fast.sh adds triggers harness/keys, company-run.sh, .claude/settings.json, CLAUDE.md, glob path (88 passed, was 73).
- Counts: policy.sh 1475/0, host-gate.sh 707/0, check-fast.sh 88/0. Full check: see docs/kanit/0022-check.txt (AC-31 pre-existing; lint-rules AC-4 is an artefact of the uncommitted edit of check, re-run after commit).
- Known gap 1 (no git timeout) in the section above is now closed (L-3).

## Rulings and assumptions
- Ruling: a linked worktree whose common dir is not named .git (e.g. submodule gitdir) is refused (fail closed); before, policy.js treated it as its own anchor. Cost: submodule roots with specs/ need a main-checkout anchor.
- Ruling: AC-4c "symlink in the linked worktree" is tested as: worktree approvals/ symlink never gives authority (spec unsigned stays unsigned); a symlink there is ignored like any worktree approvals/ (REQ-3).
- Known limit: none on the git lookup timeout. company-run.sh git lookups time out after 2 s since L-3 (f7259bf, `perl -e 'alarm 2; exec @ARGV' git`); a timeout gives PLAN, never allow. AC-3 timeout proven by QA mutant A (docs/kanit/0022-qa.md).
- Not verified with real docker: docker may create an empty $WS/approvals mountpoint when it nests the read-only approvals mount inside the rw workspace mount (stub docker used; e2e.sh needs docker). REQ-3 ignores such a directory.

## Spec assumptions and rulings

See specs/active/0022-harness-speed.md, section "Assumptions (for the end-of-job report)": A-3 (Type 1, applied by the main session; undo path stated there) and the three Rulings listed under it (REQ-9 top-level `.js` meaning, check-fast as one new check step, pattern matching in check). Not copied here.
