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

## Round 2 (head 27841a1, diff from f8c45e7)

- Spec: 0043 · Gate: internal-auditor · Round: 2 · Head: 27841a1 (docs only after the gate head 0d78acc)
- Verdict: ESCALATE TO CEO
- Open findings: CRITICAL 0 · HIGH 0 · MEDIUM 1 (A-8) · LOW 1 (A-4) · INFO 2 (A-7, A-10). Folded residuals S-01 LOW, S-04 LOW, S-R3-01 INFO unchanged after re-rating; they change `harness/`, so they count as open under rule 4 Exception 1.

### Evidence (run by the auditor at 27841a1, from `<scratchpad>/w43`)
| Command | Result |
|---|---|
| `node harness/approval.js verify specs/active/0043-deploy-approval.md <main checkout>/approvals harness/keys/ceo.pub.pem` | `APPROVED` (an absolute spec path prints `NOT APPROVED: no approval record`; the record is looked up by the relative path) |
| `git diff --stat f8c45e7 27841a1 -- specs/active/0043-deploy-approval.md` | no change |
| `git -c core.quotePath=true diff --raw --no-renames origin/dev...HEAD` | 20 entries, mode 100644, status A or M, all in `Unlocks:` or F0/F1/F2 packet files; none quoted, no 120000/160000, nothing under `.github/workflows/` or `approvals/`, no `D`, no 0037 path, no separate AppSec round files |
| `git diff --stat 236f96d 9cdfc7a` | only 0043 content (22 files); no 0038 or 0039 line lost |
| `git diff origin/dev HEAD -- .claude/rules/routing.md` | 1 removed (`Order reasons: ...`), 1 added (`After each handback compare its Head: ...`); matches AC-13 and §7.3 |
| `git diff --stat 0d78acc 27841a1` | only `docs/kanit/0043-appsec.md`, `docs/kanit/0043-qa.md` |
| `node harness/bin/lint.js` | `LINT GREEN: 90 ok, 0 failed`; `ok unlocks-header: 3 active spec(s)`, `ok index-budget`; known WARN `fixture-sanitized` (also on dev) |
| `node harness/bin/site-data.js --check` | `site map data is current` |
| `node harness/test/deploy-approval.test.js` | `DEPLOY APPROVAL TESTS GREEN: 157 passed, 0 failed` |
| `sh harness/test/guard.sh` | `GUARD TESTS GREEN: 3564 passed, 0 failed`, exit 0 |
| `git status --short` after the runs | clean |
| `git grep -n -E "0043-appsec-r[23]" HEAD` | no hits |
| Full check | not re-run; QA re-check on 0d78acc `CHECK GREEN (full)` exit 0; only report files changed after it |

### Fold-table answers
| Round-1 finding | Status | Evidence |
|---|---|---|
| A-1 | CLOSED | 0d78acc moved rounds 2 and 3 into `docs/kanit/0043-appsec.md` and deleted both files; folds cite the sections; 27841a1 adds the final re-check and a `Final state:` line naming 0d78acc |
| A-2 | CLOSED | 0037 paths no longer in the origin/dev diff after 9cdfc7a (the QA report still calls F-2 "unchanged": A-10) |
| A-3 | CLOSED | map line resolved, `--check` current, QA and AppSec re-checked on 0d78acc, tests green |
| A-4 | OPEN, LOW, wrong target | see A-4 |
| A-5, A-6 | deferred to the CEO merge notice | README:310 overstates what is closed; S-04 and S-R3-01 steps (`test ! -L ...`, `... grep -q ENCRYPTED && echo OK`) must be in the notice |
| A-7 | partly closed | plan committed (129d622); main-checkout spec copy still differs (3c0a214 vs c3ff20c) |

### Findings
| # | Severity | File:line | Finding | Triage | Reason | Recommended action |
|---|---|---|---|---|---|---|
| A-8 | MEDIUM | `specs/active/0043-deploy-approval.md:58` (AC-14), `:71` (§6) | AC-14 is written against `main...HEAD`. On this head `git diff --numstat origin/main...HEAD -- harness` shows lines removed under `harness/test/` (`fixtures/agency/helper.js 2 2`, `fixtures/desk/detector.test.js 2 1`, both from 0037 commit 3466328), and `--name-only origin/main...HEAD` lists about 60 paths from 0036-0039 outside 0043's Unlocks. QA and AppSec measured against `origin/dev`; reasonable, but not the signed text, and no ruling records it. Root cause: §6 assumes one active spec; w43 has 0038, 0039 and 0043 active and dev's 0036-0039 are not yet on `main`. | real | Reproduced; 0043's own changes are clean against dev; the failure comes from the order in which dev content reaches `main`. | No code change, no re-sign. Recommended: promote dev's earlier deliveries (0036-0039) through test to main first (that PR goes to the CEO anyway), then measure AC-14 literally on the 0043 head. A Type 2 ruling "measure against dev" would loosen a signed criterion: advised against. |
| A-4 | LOW | planned `docs/kanit/0043-teslim.md` | Wrong place: with `backend: tabtab` (`.agency/project.yml:7`), decisions after signature go to the desk delivery record / TabTab decision record; `0043-teslim.md` is not an F2-T1 packet file and would break the AC-14 path rule again. | real | Same class as A-1. | Record the CEO approvals of 2026-12-21 (round 3 for QA F-5 only, 7b65290; the docs/merge bundle A-1..A-3) on the desk via a unit DESK `create_delivery`; optionally one line in `docs/kanit/0043-notes.md`. Do not create `0043-teslim.md`. |
| A-7 | INFO | `<main checkout>/specs/active/0043-deploy-approval.md` (untracked) | stale pre-delta-1 copy still present | defer | no effect on criteria | main session refreshes or removes it |
| A-10 | INFO | `docs/kanit/0043-qa.md` (re-check section, last line) | "F-2 unchanged, for the CEO" is stale after 9cdfc7a | defer | wording only | note it in the merge notice; do not edit a finished report |

### Impact of three active specs (0038, 0039, 0043)
- Lint accepts 3 active specs; `unlocks-row2` and `lane-block` ok; hooks unaffected.
- §6 "one spec active at a time" does not hold; "the later one keeps the other's lines" does (merge diff against dev).
- The next test→main PR carries several specs; 0037's commits send it to the CEO (0037 not in `specs/active/`, its commits remove lines under `harness/test/`), as do the folded residuals of 0043 and 0038 under `harness/`.
- `docs/kanit/0038-appsec-r2.md` on dev has the same separate-report-file shape as 0043's A-1 (outside 0043, not counted; raise for 0038).
- Exception 1 cannot apply on its own terms: `0043-appsec.md` names 0d78acc, not the PR head, and lists open residuals under `harness/`.

### Scorecard
- Spec revisions: 1 (delta 1); signature verifies at 27841a1.
- Fix rounds: 3 code commits, then one docs/merge bundle (9cdfc7a, 0d78acc) with QA and AppSec re-checks.
- Findings this round: real 2 (A-8 new, A-4), deferred 2 (A-7, A-10), noise 0. Closed: A-1, A-2, A-3. To the CEO notice: A-5, A-6.
- Regressions: none (deploy 157/0, guard 3564/0, lint 90/0).
- Escaped defects: A-8 missed by every gate and audit round 1.

### Resource notes
- A report that records its own head can never name the commit containing it; one closing re-check on the final PR head as a single command would save a round.
- `approval.js verify` depends on a relative spec path; briefs should keep saying "from the worktree root".
