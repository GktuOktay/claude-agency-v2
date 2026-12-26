# 0058 pre-signature gates, round 1: fold table

Date: 2026-12-25. Gates: `architecture-board` conditional approval (2 MEDIUM, 1 LOW, 2 INFO; `docs/kanit/0058-board.md`), `appsec` pass (3 MEDIUM, 3 LOW, 2 INFO), `spec-critic` pass (3 MEDIUM, 7 LOW, 1 INFO). No CRITICAL or HIGH, so no second round. Folded into the unsigned draft; lane, `Unlocks:` and the 11 criteria numbers unchanged.

| Finding | Severity | Answer | Section |
|---|---|---|---|
| BRD-01 | MEDIUM | Folded with S-02: no `total_count` rule, only the first page is searched | 7.2 steps 4 and 5; AC-5, AC-6 |
| BRD-02 | MEDIUM | Folded: the `main` to `dev` PR opens right after a merge into `main` that `dev` lacks; option row "Parallel parts only" | 7.4 (c); 6 |
| BRD-03 | LOW | Folded: one table in `check`, `1`, `2`, `3` or `always`; place of a new suite | 7.1 |
| BRD-04 | INFO | Recorded, no change: a new suite costs one more row | none |
| BRD-05 | INFO | Folded: a comment in `check-fast.sh` names the case | 6, R-5 |
| S-01 | MEDIUM | Folded, both texts: only the PR's own `pull_request` run counts | 7.4 (b), (f) |
| S-02 | MEDIUM | Folded: no `status` filter; of the runs with our tree on the page only the newest counts; an unreadable tree or date does not match | 7.2 steps 3 and 5; AC-5, AC-6; REQ-4 |
| S-03 | MEDIUM | Folded in the wording of `appsec`: age, workflow, every job, own line `CHECK GREEN (full)` | 7.4 (f) |
| S-04 | LOW | Folded with SC-3: pattern bound to the job `check`; fetch and exit 0 for `merge-tree` | 7.4 (f) |
| S-05 | LOW | Folded: the gate is not clean until the run is read; red, cancelled or missing voids its pass | 7.4 (f) |
| S-06 | LOW | Folded in the wording of `appsec` | 8 |
| S-07 | INFO | Folded: one case, `--part 1 --reused ""` | AC-3 |
| S-08 | INFO | Accepted, no change; look again if the repository becomes private | 8 |
| SC-1 | MEDIUM | As S-06 | 8 |
| SC-2 | MEDIUM | As S-03 | 7.4 (f) |
| SC-3 | MEDIUM | As S-04 | 7.4 (f) |
| SC-4 | LOW | Folded: `node syntax` checks `bin/ci-reuse.js` | 7.1 |
| SC-5 | LOW | As S-07 | AC-3 |
| SC-6 | LOW | Folded: the three parts are one whole run | 7.4 (f), check TST-10 |
| SC-7 | LOW | Folded: "CI evidence:" in shape B | 7.4 (e) |
| SC-8 | LOW | Folded: briefs name TST-10; `routing.md` 2, 2 and 3 bytes larger (-5 and +8) | 7.4 (a); AC-9 |
| SC-9 | LOW | Folded: `git fetch origin` before the command | 7.4 (c) |
| SC-10 | LOW | Folded: `<base>` moves if `dev` is merged in | header |
| SC-11 | INFO | No finding text changed; the main session has since probed the record fields, so R-4 and the first step of F1-T1 shrank | 6, 7.2, 12 |

Also changed: the Summary sentence on gate agents (correction in `0058-notes.md`); the Summary names only `.github/workflows/` as the reason the merge asks the CEO (S-06); branch protection fact in section 10.

Main session, after the folds: a run of the same tree with an unreadable `created_at` now gives `full` (7.2, item 5); before, it was skipped and an older green run could have counted.
