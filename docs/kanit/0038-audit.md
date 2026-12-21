# Audit report: spec 0038, round 1. Verdict: FIX REQUIRED

- Spec: 0038 (budget brake, model floor, usage report; Lane 3)
- Gate: internal-auditor
- Round: 1
- Head: 51d5ad2 (code last changed at 5d3ae9c; 5d3ae9c..51d5ad2 is docs only: 0038-qa.md, 0038-appsec-r2.md, 0038-folds.md, +58/-0)
- Verdict: FIX REQUIRED. Neither fix needs a code change. No HIGH+ or MEDIUM finding, so this is not a stop.
- Open findings: 6 (CRITICAL 0 · HIGH 0 · MEDIUM 0 · LOW 2 · INFO 4), plus the gates' residuals S-04 and S-06 (INFO, folded)

## Evidence (fresh, run from the w38 root at 51d5ad2)
- `node harness/approval.js verify specs/active/0038-budget-brake.md <main checkout>/approvals harness/keys/ceo.pub.pem` printed `APPROVED`.
- `node harness/bin/lint.js` printed `LINT GREEN: 90 ok, 0 failed`. No `WARN  index-budget`. One `WARN fixture-sanitized` (pretooluse-main.json missing), not from 0038.
- `node harness/bin/site-data.js --check` printed `site map data is current`.
- The full check was not re-run. `<scratchpad>/0038-qa-check-r2.log` ends with `CHECK GREEN (full)`. QA r2 names head 5d3ae9c, and `git diff --stat 5d3ae9c HEAD` touches only 3 docs files under `docs/kanit/`. So the green check holds for the final code.
- `git diff --raw --no-renames origin/dev HEAD` lists 24 paths. The 0038 paths are all in `Unlocks:`, in a work-packet file list (`docs/kanit/0038-*`) or the spec itself. The other paths come from the 0037 delivery or from fdba4ef (see A-5).
- `git diff --numstat origin/dev HEAD -- harness/test` gives 271/0, 114/0 and 4/0. `loop.sh` gets 4 added lines and no line removed or changed.
- Fix rounds: one fix commit (5d3ae9c). QA ran 2 rounds and AppSec 2 rounds, within the limits.
- Folds (`docs/kanit/0038-folds.md`): F-1 (QA, INFO), S-04 and S-06 (AppSec, INFO). Each only adds; none removes or loosens a criterion, grows `Unlocks:`, changes the lane or answers a HIGH+ finding by narrowing scope. Legal.
- Live probe: `<scratchpad>/0038-probe-d.log` line 8 matches the `0038-measure.md` row exactly (`general-purpose | 0038 | claude-haiku-5-5 | 22 | brief | ... | warned`). This audit also saw the brake work: call 32 of a 40 budget was refused with the exact 7.1 `BUDGET WARNING` text, and the repeat passed.
- Moved-aside docs: `<scratchpad>/main-backup` holds three files (`specs/active/0038-budget-brake.md`, `docs/kanit/0038-gates-r1.md`, `docs/kanit/0038-notes.md`); `git hash-object` gives eb1c05f, c665ceb and ce649da, matching the blobs at 3c13e3d. No data was lost.
- Trace: AC-1..7 map to `budget.test.js` (17 tests) and `usage.test.js` (6), plus `loop.js` and `usage-report.js`. QA broke the code on a copy for AC-3 and S-01 and the tests turned red. AC-8 is covered by `0038-measure.md` and the probe log. AC-9..11 are covered by lint, the string checks and the diff. No criterion is left untraced.

## Findings
| # | Severity | File:line | Finding | Triage | Reason | Recommended action |
|---|---|---|---|---|---|---|
| A-1 | LOW | main checkout (HEAD = 3c13e3d, detached) | The main checkout is still on the probe commit, so the live hook is the pre-fix `loop.js`, lacking S-01 and S-03. Any commit made there would land on a detached HEAD. | real | Spec section 10 accepts a live hook before QA, but not leaving a superseded version live after the fix round. Impact low. | Move the main checkout to the reviewed head (or back to its branch once 0038 reaches `dev`); restore the three 0038 docs from `<scratchpad>/main-backup` if git deletes them. |
| A-2 | LOW | `docs/kanit/0038-measure.md` | Fold F-1 is binding and says `0038-measure.md` states that zero-call runs are left out of the per-type table and that run counts can drift because live transcripts grow. The file says neither. | real | A binding fold has not been carried out. The ceiling (120) is unchanged on every reading. | Docs-only commit to `0038-measure.md` adding the two statements; QA re-check of that doc only; refresh the head named in the gate reports (A-3). |
| A-3 | INFO | `docs/kanit/0038-qa.md`:51, `docs/kanit/0038-appsec-r2.md`:6 | Both gate reports name 5d3ae9c, not the final head. AppSec r2 lists "Open findings: 2 INFO" (residuals). Exception 1 needs the reports to name the PR head SHA and, for harness changes, no open appsec finding. | defer | The merge into `dev` does not need exception 1; the `test`->`main` merge does. | Before the `main` merge, have QA and AppSec confirm the final head, or send that merge to the CEO. |
| A-4 | INFO | spec sections 10 and 12; commits 63fabb5, 3c13e3d, f394ccc | The order differed from the plan: the brake was committed and F1-T3 ran before the live probe; step 3's "one full Write" in the main checkout was replaced by switching the main checkout to a commit. | defer (record as Ruling) | No harm: feature-branch commits are not live; the switch was the first time the hook went live; the probe ran right then with the restore path ready and passed. F1-T3 changes only text. Cost: broader live exposure (see A-1). | Record a Ruling in `docs/kanit/0038-teslim.md`. Next time, probe before committing or say in the plan when not. |
| A-5 | INFO | commit fdba4ef; spec line 6 | fdba4ef (move 0037 to done) is on this branch only, not on `origin/dev`. The spec header requires 0036 and 0037 on `main` first, but `main` does not have them yet; `main...HEAD` (AC-11) lists 0036 and 0037 files. | defer | Promotion order and exception-1 checks; not a 0038 defect. | Promote 0036 and 0037 to `main` before 0038; if the `main` PR carries fdba4ef, expect it to go to the CEO. |
| A-6 | INFO | `docs/kanit/0038-qa.md`:17, :62 | Absolute scratchpad paths (uid and session directory). No home path or user name. | defer | Not a secret, but against the `<scratchpad>` habit. | Write `<scratchpad>/...` in future reports. |
| S-06 (re-rated) | INFO (agree) | `harness/loop.js`:206-207 | On APFS a state-file edit can bypass the case-fold check with Unicode long s (U+017F) in the directory. | defer (folded residual) | Deliberate only; AC-3 text unchanged; the fold does not loosen it. | Record the dev/ino follow-up as a desk issue. |
| S-04 | INFO (agree) | `harness/test/loop.sh`:26 | An older garbage-input case passes without testing anything. | defer (folded residual) | Pre-existing; changing `harness/test/` goes to the CEO. | Fix under its own spec. |

Count against the routing limits: 2 open LOW (limit 3) and 0 MEDIUM, so nothing goes to the CEO on count.

## Judgements requested
- Probe in the main checkout with docs moved aside: acceptable. Files identical, backups exist, nothing lost, probe valid. The leftover detached state is A-1.
- Gate heads against the final head: code identical (only docs changed after 5d3ae9c). The exception-1 wording issue is A-3.
- Order deviation: A-4, procedural only, record as a Ruling.

## Scorecard
| Measure | Value |
|---|---|
| Spec revisions after signature | 0 (signature verifies) |
| Fix rounds | 1 commit (5d3ae9c); QA 2 rounds, AppSec 2 rounds |
| Findings real / noise / deferred | gates: S-01, S-03, S-05 real and closed; S-02 documented; F-1, S-04, S-06 folded. Audit: 2 real (A-1, A-2), 0 noise, 4 deferred |
| Regressions | 0 (loop.sh 18/0, existing cases unchanged) |
| Escaped defects | 0 known |
| Tokens used | not measured here; use `usage-report.js --job 0038` in the closing audit |

## Resource notes
- This audit's budget of 40 was tight: the live brake warned at 32/40. The measured internal-auditor p95 is 39, so a Lane 3 audit brief should give 50 or more.
- The scratchpad holds many full-check logs of about 465 KB each and leftover copies (`h38copy`, `old38`, `qa-copy`). Clean up after delivery.
