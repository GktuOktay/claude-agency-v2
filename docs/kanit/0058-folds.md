# Spec 0058 - folds

Folds only add; on conflict the signed spec wins.

Read from `docs/kanit/0058-qa.md` and `docs/kanit/0058-appsec.md`, gate round 2, head `8468e389563894a926b2a92313285cc78a247781`.

## Accepted residual risk after round 2

Fold: QA-04 — docs/kanit/0058-qa.md — accepted residual (test gaps in `guard.sh`; the code behaves as 7.6 says): in a later delivery add to `guard.sh`: the empty and other-shape rows in a directory without workflows; a non-completed check with conclusion `SUCCESS`; a green `part (` job of another workflow without `check` — AC-12

Fold: S-10 — docs/kanit/0058-appsec.md — accepted residual: in `harness/guard.js:31-32` (`ghLook`), `gh` output above Node's 1 MiB default is a failed lookup; add `ENOBUFS` to the condition in the later spec that also decides what a failed checks lookup does — section 7.6, AC-12

Fold: QA-03 — docs/kanit/0058-qa.md — accepted residual: record the measured 6:26 beside the target of 5 to 6 minutes; no change to the delivery — AC-11

Fold: S-08 — docs/kanit/0058-appsec.md — accepted residual (accepted before signature): look again if the repository becomes private — section 8

Fold: D-05 — docs/kanit/0058-appsec.md — accepted residual: a skipped `check` counts as green — section 7.6

Fold: D-06 — docs/kanit/0058-appsec.md — accepted residual: a pull request run not listed yet is unseen; TST-10 covers it by instruction — section 7.6

Fold: D-07 — docs/kanit/0058-appsec.md — accepted residual: R-1 to R-6 stand in `docs/kanit/0058-notes.md` — spec text

Fold: D-08 — docs/kanit/0058-appsec.md — accepted residual: a renamed `workflowName` switches the missing-`check` rule off — section 7.6

## Closed

Fold: QA-01 — docs/kanit/0058-qa.md — closed in round 2; the suite holds the four branches of 7.2 step 5 that had no failing case — AC-6

Fold: QA-02 — docs/kanit/0058-qa.md — closed in round 2; the suite holds that with `git rev-parse` failing, `--part 3 --reused 42` exits 1 without `CHECK REUSED` — AC-4

Fold: S-09 — docs/kanit/0058-appsec.md — closed by delta 1 on this head (`prChecks`, `rollupWords`) — AC-12

Fold: D-01, D-02, D-03, D-04 — docs/kanit/0058-appsec.md — closed; folded before the second signature — section 7.6, REQ-9, AC-12

## Open findings

CRITICAL 0, HIGH 0, MEDIUM 0, LOW 2 (QA-04, S-10), INFO 6 (QA-03, S-08, D-05, D-06, D-07, D-08). Open LOWs are 2, within the limit of 3 on one spec.
