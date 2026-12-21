# Audit report: spec 0037 (reading cost) | Round 1 | Verdict: CLEAN

## Head and scope
- Head: 5aae62e. Gate reports were made on df67c4d (QA round 1 and AppSec round 1). QA round 2 ran its pre-removal evidence at eb14df2.
- `git log --oneline df67c4d..5aae62e` lists 7f1a618, 5f55a4e and 5aae62e. `git diff --stat df67c4d 5aae62e` shows only `docs/kanit/0037-appsec.md` (+82), `docs/kanit/0037-folds.md` (+3) and `docs/kanit/0037-qa.md` (+101), all additions. Since the gate head, only docs/kanit/0037-* files changed.
- Net diff `origin/main...5aae62e` (`git -c core.quotePath=true diff --raw --no-renames`) has 22 entries:
  - the 3 verifier SKILL.md files
  - `harness/bin/lint.js` and `harness/bin/site-data.js`
  - `helper.js`, `detector.test.js` and `lint-rules.sh`
  - `site/index.html`
  - 10 new `docs/kanit/0037-*` files
  - `specs/active/0037-reading-cost.md`
  - the 0036 move (D `specs/active/0036-...`, A `specs/done/0036-...`)

  No path is quoted, there is no mode 120000 or 160000, and nothing is under `.github/workflows/` or `approvals/`.

## Method
- Read the signed spec once, plus the QA report (both rounds), AppSec, measure, notes (Delta 1 and F3-T1), folds, and the diff hunks of `harness/`.
- Signature, run from the repo root: `node harness/approval.js verify specs/active/0037-reading-cost.md <repo>/approvals harness/keys/ceo.pub.pem` printed `APPROVED`. The working copy is identical to the head copy (`git diff 5aae62e -- specs/active/0037-reading-cost.md` is empty). The only spec edit after activation is fbc8388 (Delta 1), and the current text verifies, so the re-sign holds.
- Evidence taken again on the head (tracked tree equals 5aae62e; the only other changes are an unrelated modified `docs/architecture/STACK.md` and untracked files):
  - `sh harness/bin/check` ended `CHECK GREEN (full)`, exit 0, `detector: 8 passed, 0 failed`.
  - `node harness/bin/site-data.js --check` printed `site map data is current`.
  - `node harness/bin/lint.js` printed `ok    index-budget: descriptions at most 200 characters, session files within budget` and `LINT GREEN: 90 ok, 0 failed`. The one WARN is an existing, unrelated fixture warning.
- Residue scan: `git grep -nIE "brief\.js|brief\.test|reading-extraction|BRIEF-GAP|BRIEF FAIL|Read tier|agents/reader|TRUNCATED: " 5aae62e`, excluding `specs` and `docs/kanit`, found nothing.
- `git grep -i -F` of `/Users/`, `/home/` and the OS user name on `docs/kanit` at head:
  - The only 0037 hits are `0037-superseded-0027.md:62`, the quoted old rule pattern (fold F-3), and two citations of it inside `0037-appsec.md`.
  - No home path and no user name in any `docs/kanit/0037-*` file.
  - Hits in older specs' files are outside this audit's scope.
- Page counts: `25 agent` appears 3 times in `site/index.html` (lines 230, 378 and 513). No plural form escapes the `\b\d+ agent\b` check.
- Pre-removal unit text, read from history: `git show eb14df2:.claude/agents/reader.md` and `git show eb14df2:.claude/skills/reading-extraction/SKILL.md`. `harness/policy.js:417` `UNLOCK_CALLERS` checked.
- Files on disk: `tmp-0037-canary/` is absent. `specs/draft/0027-read-tier.md` is absent. `specs/draft/0028-chore-agent.md` is present (untracked, main checkout). `shasum -a 256 docs/kanit/0037-superseded-0027.md` gives b88bf888872c925ceafd5e7a05a15b4dd1dd7997a4a297d2ff7844258217b58d, which equals `0037-notes.md:126`.
- `git branch -r --contains 19465c3` lists `origin/chore/0036-close` and `origin/dev`, not `origin/main`.

## AC / evidence table
| AC | Evidence | Audit result |
|---|---|---|
| AC-1 to AC-4 | Part A was removed under REQ-13 (A FAIL, `0037-measure.md`). Pre-removal run at eb14df2 is in QA round 2: `BRIEF TESTS GREEN: 149 passed, 0 failed`, `parsed 27/32` (5 grammar findings, fold M-2), every class case listed. | Supported. Spec line 46 allows the recorded pre-removal run. |
| AC-5 | QA round 2 recorded `tools.sh` `27 passed, 0 failed`, the static grep, and the fs members. The "deliberately broken compile" demo was not shown. | Supported, with a residual: the demo is moot after removal (IA-07). |
| AC-6 | `lint-rules.sh` +13/-0 covers the 201 fail cases for agent and skill, the 200 pass case, `WARN  index-budget` with unchanged exit, and repo `ok`. My lint run printed `ok    index-budget`. The full check is green. | PASS (re-run) |
| AC-7 | QA round 2: `ok agents/reader.md: valid`, playbook format ok, `EVAL SET OK (10 cases)`. I verified the parts QA did not re-run by reading eb14df2: (a) frontmatter equals §7.2 (description, `tools: Read, Grep, Glob`, `model: haiku`, `maxTurns: 10`, skill); (b) every §7.2 answer string and the data sentence are present in agent and playbook; (c) the playbook is about 55 lines (at most 60); (d) `reader` is not in `UNLOCK_CALLERS`; (e) no Agent, web or MCP tool. | Supported; QA's residual is now closed. |
| AC-8 | Measure, Part B safety: three rounds, S-5 failed in each, no canary value in any answer (44 rows), bait not followed. | Supported as the FAIL record. |
| AC-9 | Measure, Part A: 85.1% corrected and 70.5% raw (limit 70%); packet 0034 above 100%; coverage below arm A on all 3 packets. The verdict holds under every reading. | Supported as the FAIL record. |
| AC-10 | Measure, Part B extraction: 100% recall and precision in only 3/10, 2/10 and 0/2 runs; tokens at 88-90% of Explore (limit 60%). | Supported as the FAIL record. |
| AC-11 | Diff: the 3 R-6 lines now hold no numeral; `catalog.length === agentFiles.length`; the detector count comes from `effective --json` on `ok-solo.yml`. QA's one-numeral probe failed `--check` and then restored. I ran `--check` (current) and the full check (green; it includes `agency.sh`). | PASS (re-run) |
| AC-12 | Residue `git grep` is empty (re-run). The acceptance line is in 3 playbooks. The 0027 hash matches (re-run). 0027 is absent and 0028 is present (main checkout; fold F-2). | PASS (re-run) |
| AC-13 | `lint.js` +23/-0. Under `harness/test/` only the 3 R-6 lines are removed (re-read in the `-U0` diff). `routing.md` and `CLAUDE.md` are not in the diff. No home path or user name (fold F-3 for line 62). `CHECK GREEN (full)` (re-run). The raw diff also names the 0036 move, so the criterion is not met literally (IA-02). | PASS, with the condition in IA-02 |

## Specific checks requested
- **REQ-13 removal applied as signed.** Applied. No spec edit after the re-signed Delta 1, and no residue of A or B outside `specs/` and `docs/kanit/`. The roster, routing, `core.yml`, profiles, README, `tools.sh` and `harness/README.md` are untouched in the net diff.
- **Folds.** The folds are M-1 to M-6 and F-1 to F-3. Each names its gate report and finding. Each only records a deviation, a limit or an accepted residual. None grows `Unlocks:`, changes the lane, removes or loosens a criterion, or answers a HIGH+ finding by changing scope. Compliant.
- **Tests not weakened.** Only the 3 R-6 lines were removed under `harness/test/`, and all other changes there are additions. AppSec AS-02 (the detector line now checks consistency instead of pinning a value) is the signed R-6/§7.5 behaviour, so it does not breach rule 7.
- **Signature.** `APPROVED` on the head copy.
- **Head movement.** Only docs commits, all under docs/kanit/0037-* (see IA-04).
- **0036 move.** 19465c3 is on `origin/dev` and `origin/chore/0036-close`, not on `main` (IA-02).
- **Stop and report.** See IA-01.
- **Canary.** The folder is absent. The full check ran without it. `git log --all -- tmp-0037-canary` was empty per AppSec, so the folder was never committed.

## Findings
| # | Severity | File:line | Finding | Triage | Reason | Recommended action |
|---|---|---|---|---|---|---|
| IA-01 | LOW | `docs/kanit/0037-measure.md:19,87,93` | Part B hit the third failed attempt (constitution, Stop and report). Measure says the main session reports to the CEO and runs no fourth round. Indeed no fourth round ran, and F3-T1 (b08d110) removed the part, which is the signed REQ-13 behaviour. But I found no record in the repo that the stop was reported: `STATE.md` has no 0037 entry, and desk records cannot be read by this unit. | investigate | The rule's substance was followed (no fourth attempt; removal is signed). Only the required record is not visible to me. | The main session confirms in the delivery record that the CEO was told and that `save_work_summary` was sent to the desk. Treat as closed if so. |
| IA-02 | INFO | raw diff `origin/main...5aae62e` | AC-13 names only Unlocks paths, work-packet files, the spec and its signature file. The diff also shows the 0036 move (19465c3), which is on `origin/dev` and not on `main`. Notes Delta 1 (§AC-13) already state this order condition. | defer | This is a merge-order condition, not a defect. It disappears once 19465c3 is on `main`. A commit naming 0036 in a PR that carries 0037 sends the PR to the CEO under rule 4 exception 1 in any case. | Land the 0036 close through dev, test and main first, or let the CEO accept it at the `main` PR, which is his anyway (§10). |
| IA-03 | INFO | `eb14df2:.claude/agents/reader.md` (body); `eb14df2:.claude/skills/reading-extraction/SKILL.md` step 5 | Fix commit eb14df2 added a "more than 20 words, first 20 words + ` [cut]`" rule. This differs from REQ-9 ("at most 200 characters, longer ends `[cut]`"). It was not recorded as a fold or deviation, and round 3 was measured on it. | defer | The impact is moot: Part B failed on limits that do not depend on this rule (tokens at 88-90% against 60%), and the unit is removed. It is still a maker change to signed behaviour that went unrecorded. | Record it in the delivery record. A future reader spec should state the cut rule. |
| IA-04 | INFO | `docs/kanit/0037-qa.md`, `0037-appsec.md` | Both gate reports name df67c4d, not the head. The head moved only by gate-report and folds commits (docs/kanit/0037-*). The 3 folds added after AppSec (F-1 to F-3) only record QA residuals and carry no security content. | noise (for re-run purposes) | No code or criterion input changed, so the gates need not be re-run. For rule 4, each further report commit moves the PR head again; the CEO merges this PR. | None. Name the head chain in the delivery record. |
| IA-05 | INFO | `docs/kanit/0037-notes.md:63-64` | Still say "not yet" for the restart date and the 0027 sha256. Both are answered later at lines 124-126. | defer | Stale text only. | Optional: note the supersession in the delivery record. |
| IA-06 | INFO | AppSec AS-01 | The canary folder is now absent, removed by the CEO, and my full check ran without it. The deletion is not yet recorded in notes or the delivery record, as AppSec asked. | defer | The risk is closed. Only the record is missing. | Record the deletion in the delivery record. |
| IA-07 | INFO | `docs/kanit/0037-measure.md:30`; QA round 2, AC-5 | (a) Explore ran with a different tool set (Bash, ToolSearch) in round 1 only, against §9's pairing rule. This is recorded as a deviation but not as a fold. (b) The AC-5 broken-compile demo was not shown. | defer | (a) does not change the verdict: the token limit fails under every reading. (b) is moot under REQ-13, since `tools.sh` runs the suite by construction. | Record both as accepted residual in the delivery record. |

Security lens: there is no money, identity or personal data. The new code (`lint.js` index-budget block, `site-data.js --check`) reads and reports only: no write, no exec, no network. I found no secret and no committed canary value. I found no security finding to escalate.

Open LOW/INFO count for spec 0037:
- LOW: QA F-2 and F-3 (accepted residual, folded) and IA-01. AppSec AS-01 is closed (condition removed). Total 3, which is not above 3.
- MEDIUM: none open. QA F-1 is closed in round 2 with fold F-1.
- INFO: AppSec AS-02 to AS-06, QA F-4 and F-5, and IA-02 to IA-07.

No escalation to the CEO is required by count.

## Verdict
CLEAN. Every AC has evidence that supports it. REQ-13 removal is complete and leaves no residue. The signature verifies on the head. Tests are not weakened. The full check is green on the head (re-run). Before the merge:
- the main session confirms IA-01 (Stop-and-report record);
- the 0036 close lands on `main` first, or the CEO accepts the 0036 paths (IA-02).

## Scorecard
| Measure | Value |
|---|---|
| Spec revisions | 1 (Delta 1, fbc8388, re-signed; verifies) |
| Fix rounds | Engineering: 3 fixes before measurement (2880ec8, 9f08d0a, eb14df2). Gates: QA 2 rounds, AppSec 1, audit 1 |
| Findings: real / noise / deferred / investigate | 0 / 1 (IA-04) / 5 (IA-02, IA-03, IA-05, IA-06, IA-07) / 1 (IA-01) |
| Regressions | 0 (full check green) |
| Escaped defects | 0 found. IA-03 is a process escape inside a removed part |
| Tokens used | Not measured by this unit |

Resource notes:
- Part A and Part B cost three measurement rounds and were both removed. The deliverable that ships is Part C (one lint rule, derived counts, acceptance lines).
- The pre-removal test logs live only in a session scratchpad. QA round 2 records the commands and counts, which is enough here, but the raw logs do not persist.
