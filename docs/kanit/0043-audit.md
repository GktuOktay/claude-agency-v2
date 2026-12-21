# Audit report: spec 0043, round 1. Verdict: ESCALATE TO CEO

- Spec: 0043 (signed deploy approval, Lane 3, re-signed after delta 1, sha12 6cb864ec7866)
- Gate: internal-auditor
- Round: 1
- Head: f8c45e7 (f8c45e768a3727e5d15388dfeae1345e6ddb7875), branch `spec/0043-deploy-approval`, worktree `<scratchpad>/w43`
- Verdict: ESCALATE TO CEO
- Open findings: 7 (CRITICAL 0 · HIGH 0 · MEDIUM 3 · LOW 2 · INFO 2), plus 3 folded residuals (AppSec S-01 LOW, S-04 LOW, S-R3-01 INFO). The MEDIUMs are open after round 2 and the gate rounds are used up, so routing sends them to the CEO. No security HIGH and no sign that a deploy was run.

## Evidence (run by the auditor at f8c45e7)
| Command (from `<scratchpad>/w43`) | Result |
|---|---|
| `node harness/approval.js verify specs/active/0043-deploy-approval.md <main checkout>/approvals harness/keys/ceo.pub.pem` | `APPROVED` |
| `node harness/bin/lint.js` | `LINT GREEN: 90 ok, 0 failed`; one WARN `fixture-sanitized ... pretooluse-main.json is missing` (also on dev); no `WARN index-budget` |
| `node harness/bin/site-data.js --check` | `site map data is current` (against the branch's old base; see A-3) |
| `node harness/test/deploy-approval.test.js` | `DEPLOY APPROVAL TESTS GREEN: 157 passed, 0 failed`; no FAIL or SKIP |
| `git status --short` after the runs | only `?? plans/0043-plan.md` (pre-existing) |
| `git diff --numstat origin/dev...HEAD -- harness` | removed column 0 everywhere: README 27/0, approval.js 214/0, guard.js 3/0, deploy-approval.test.js 473/0, guard.sh 21/0, run.sh 5/0 |
| `git diff --numstat origin/main...HEAD -- harness/approval.js harness/guard.js` | `214 0`, `3 0`; AC-14 removed-lines rule holds |
| `git diff --stat 7b65290 f8c45e7` | only `docs/kanit/0043-appsec.md (round 3 section)`, `0043-folds.md`, `0043-qa.md`; every commit after the last gate code head is docs only |
| Full check | not re-run (brief). QA r3: `CHECK GREEN (full)` at f469297; later commits only under `docs/kanit/` |

The AppSec fix-round test change (43f66a1..c6486e5) keeps the original "second signature replaces" assertion with the same condition and adds 4 tests; no test weakened. REQ-7 spot check: `dpSign` (approval.js:293-347) does not use the `COMPANY_TEST_PASSPHRASE` reader `askPassphrase` (approval.js:16-18); it reads the passphrase only from the TTY prompt, and the terminal check precedes the key read (:301-303). Exports are only `verify`, `verifyBuffer`, `canonicalJson`, `signEvent`, `verifyEvent`, `EVENT_PREFIX`; no deploy signing function is exported.

Was a deploy ever run? No evidence: `<main checkout>/approvals/` holds only `specs__active__*.sig.json` (no `deploy__*` record, no `*.used.sig.json` mark); `harness/keys/` holds only `ceo.pub.pem`; no `docs/ops/deploy-*` package in the diff; `git grep` finds `sign-deploy|signed-deploy` only in the tool, its tests, the README, the skill, the ADR, the spec and evidence files.

## Criterion trace
- AC-1..11 → `harness/test/deploy-approval.test.js` (157/0, re-run) → `harness/approval.js` deploy functions. QA r2 broke the code for AC-5, AC-9 (S-03/S-05/S-07) and S-01 in guard.js; tests failed each time.
- AC-12 → `guard.sh` (QA r2 3564/0; S-01 checked by breaking). Not re-run.
- AC-13 → routing.md numstat `1 1` (matches 7.3), lint `ok index-budget`.
- AC-14 → removed lines 0; check green at QA r3; the path rule fails (A-1, A-2).

## Findings
| # | Severity | File:line | Finding | Triage | Reason | Recommended action |
|---|---|---|---|---|---|---|
| A-1 | MEDIUM | `docs/kanit/0043-appsec.md (round 2 section)`, `docs/kanit/0043-appsec.md (round 3 section)` (status A vs origin/dev) | New; all three gates missed it. Neither file is in `Unlocks:` or any work-packet row (F2-T1 lists notes, gates-r1, qa, appsec, audit, quality, folds, delta-1). The AC-14 path rule fails on the head, and under rule 4 Exception 1 the whole PR goes to the CEO. Exception 1 reads only `docs/kanit/0043-appsec.md`, which is still the round-1 report (head 516a48e, 7 open findings). | real | Reproduced with `git -c core.quotePath=true diff --raw --no-renames origin/dev...HEAD` against spec lines 7 and 186. | CEO decides: (a) accept the two paths at the main PR, or (b) a docs-only commit adding the r2 and r3 sections to `docs/kanit/0043-appsec.md` and deleting the two files (keeps scope, no re-sign). The merge still goes to the CEO because of open harness residuals. |
| A-2 | MEDIUM | commit 516a48e: `specs/active/0037-reading-cost.md` D, `specs/done/0037-reading-cost.md` A | Same as QA F-2, open after round 2. New fact: current `origin/dev` (28fd72f) already holds the same move (fdba4ef). Once current dev is merged in, the move leaves the diff. | real | `git log origin/dev -- specs/done/0037-reading-cost.md` shows fdba4ef; merge base de5f6f4. | Merge current `origin/dev` into the branch (also fixes A-3); otherwise the CEO accepts the paths at the PR. |
| A-3 | MEDIUM | `site/index.html:572` | New. The gates' head will not merge cleanly into current dev: both sides changed the `map-data` line since de5f6f4. After resolution the map must be regenerated (0039 skill refs plus 0043 files), and the PR head will differ from every gate head (QA f469297, AppSec 7b65290). A report on an older head does not count, and each gate has run 3 rounds. | real | `git diff -U0 de5f6f4 origin/dev -- site/index.html` and `... de5f6f4 HEAD -- site/index.html` both touch `@@ -572 +572 @@`. | CEO decision. Recommendation: merge `origin/dev`, `site-data.js --write` then `--check`, full check on the new head, QA and AppSec re-check only the diff from the gate heads (site line, dev content, no 0043 code change). |
| A-4 | LOW | `docs/kanit/0043-qa.md:124`, `docs/kanit/0043-appsec.md (round 3 section):1` | A third round ran for a MEDIUM; routing allows round 3 only for HIGH+, and a MEDIUM after round 2 goes to the CEO. The CEO approval was relayed in chat and is not in a readable record (desk backend `tabtab`; no `docs/KARARLAR.md` entry). | investigate | CEO decision is the right route; only the record is missing. | Record the CEO's round-3 decision (TabTab decision record or delivery record) before the merge, scope "QA F-5 only, 2-line fix 7b65290". |
| A-5 | LOW | `harness/README.md:310` | Folded as S-01, but ships known-wrong security text: it says the `$'..'` forms of `sign-deploy`/`signed-deploy` are closed, while octal and `\u` forms, brace expansion, `${X:-...}` and node flags still pass in auto mode; it says `\keygen` is not seen, but it is now denied. Re-rated LOW (TTY plus passphrase; G-3/G-4 reach already exists). | defer | Accepted residual; counts as open under rule 4 because the delivery changes `harness/`. | Tell the CEO in the merge notice that README:310 overstates what is closed; the follow-up spec fixes the line and adds the allowlist. |
| A-6 | INFO | `docs/kanit/0043-folds.md:4` | Fold S-04 adds a CEO step (`test ! -L harness/keys/deploy.pub.pem`, key mode 100644 in the diff) that is not in the README the CEO follows. | defer | Fold legal; out of the CEO's sight. | Put the S-04 and S-R3-01 steps (`... | grep -q ENCRYPTED && echo OK`) in the merge or setup notice. |
| A-7 | INFO | `plans/0043-plan.md` (untracked); `<main checkout>/specs/active/0043-deploy-approval.md` (untracked) | (1) The F0-T1 plan file was never committed. (2) The main checkout holds a pre-delta-1 copy of the spec; verify there prints `NOT APPROVED: spec changed after approval` (fails closed, confusing). (3) 7b65290 and f469297 reworded lines inside finished AppSec and QA reports (benign secret-scan avoidance). | defer | No effect on criteria. | Commit the plan or drop it from the packet record; refresh or remove the stale copy; future secret-scan rewords go in a note line. |

Folds and routing: all three folds only add, cite a gate report and a section, and change no scope (legal). 2 LOW plus 1 INFO folded is within the limit of 3 LOWs, but 3 MEDIUMs are open after round 2 (A-1, A-3 new; A-2 = QA F-2), so the CEO must see this. Exception 1 cannot apply as-is (needs `0043-appsec.md` naming the PR head with no open finding), so the main PR goes to the CEO in any case.

Cross-spec note (outside 0043, not counted): 0037 is not on `origin/main`, but dev already moved it to `specs/done/`; a test→main PR carrying 0037 commits will not count 0037 as carried (Exception 1 requires `specs/active/`), so that PR goes to the CEO. Dev also has 0039 in `specs/active/`; spec 0043 §6 assumes one active spec at a time.

## Scorecard
- Spec revisions: 1 (delta 1, re-signed).
- Fix rounds: 3 commits (3303eaa, c6486e5, 7b65290). Gate rounds: QA 3, AppSec 3 (round 3 CEO-approved per relay, not verified: A-4).
- Findings this audit: real 3 (A-1, A-2, A-3), investigate 1 (A-4), deferred 3 (A-5, A-6, A-7), noise 0.
- Earlier gate findings: QA F-1 HIGH closed via delta; F-2 MEDIUM open (= A-2); F-3, F-4 INFO closed; F-5 MEDIUM closed in round 3. AppSec S-02, S-03, S-05, S-06, S-07 closed; S-01, S-04 LOW and S-R3-01 INFO folded.
- Regressions: none seen (157/0, lint 90/0).
- Escaped defects: A-1 and A-3 missed by gate scope.
- Tokens: not measured here.

## Resource notes
- Three gate rounds on two gates for a MEDIUM fixed by a docs reword: the secret-scan step could run in `check --fast`.
- Evidence spread over several AppSec and QA files breaks the Exception 1 reading (`0043-appsec.md` only): one report file per gate, one section per round.
- Merging dev before the final gate round would have shown A-2 and A-3 earlier.
