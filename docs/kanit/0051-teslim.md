# Spec 0051 - delivery record

## `harness/approval.js` writes (spec section 10)

These are the maker's records, not gate evidence. Log names are session scratchpad files and are not kept in git. The logs show neither commit nor checkout: that link is from the handback. The first three rows ran in the linked worktree for the first write (from the handback).

| Check | First write, `37de1fc` | Second write (fix round 1), `d196130` |
|---|---|---|
| `run.sh` | `HARNESS TESTS GREEN: 179 passed, 0 failed` (`w-run.log`) | `HARNESS TESTS GREEN: 179 passed, 0 failed` (`0051-fix-run.log`) |
| `host-gate.sh` | `HOST GATE TESTS GREEN: 719 passed, 0 failed` (`w-hostgate.log`) | `HOST GATE TESTS GREEN: 719 passed, 0 failed` (`0051-fix-hostgate.log`) |
| deploy test | `DEPLOY APPROVAL TESTS GREEN: 218 passed, 0 failed` (`w-deploy.log`) | `DEPLOY APPROVAL TESTS GREEN: 228 passed, 0 failed` (`0051-fix-run.log`) |
| deploy test, main checkout | `DEPLOY APPROVAL TESTS GREEN: 218 passed, 0 failed` (`m-deploy.log`) | `DEPLOY APPROVAL TESTS GREEN: 228 passed, 0 failed` (`0051-fix-main.log`) |

For each of the two writes, in the main checkout (from the handback; the logs listed above do not show these values):

1. The file was changed with one `Write`.
2. `cmp` with the worktree copy: identical.
3. `approval.js verify` on the signed spec: `APPROVED`.
4. `approval.js verify` on a changed scratch copy: `NOT APPROVED: spec changed after approval`.

## Deviation

A51-3: F1-T2 and F1-T3 were prepared in a linked worktree while F1-T1 still ran, against "One after another on one branch". The files are disjoint, the commits are in the signed order and all gates run on the combined head. The CEO's words on 2026-12-25: "paralel ilerleyip en son test et".

## Accepted residual risks

- S51-1: see `0051-folds.md`.
- S51-4: README limit sentence; to be corrected by spec 0055 (draft, `harness/README.md` in its `Unlocks:`).
- S51-3: look-alike letters in a `Release digest:` line stay uncounted.

## CI

`37de1fc`: green in 12m30s. Final head: see the PR.

## Rulings of the engineers

- Ruling: `used-deploy` checks with `lstat` that each mark is a regular file.

## Assumptions

- Type 3 (from the signed spec): a package text with several `Release digest:` lines is not resolved by the tool; it answers "compare by hand (REL-5)".
