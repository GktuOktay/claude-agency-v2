Spec: 0036
Gate: internal-auditor
Round: 1
Head: f06beb00489819f2ee4cf2552c1555b3f93c5dbe
Verdict: pass
Open findings: 8 (LOW 2, INFO 6; no CRITICAL, HIGH or MEDIUM)
Result: CLEAN for `dev`, on one condition: CI must be green on f06beb0. It was still IN_PROGRESS at my last read.

## Answer
- **`dev`:** yes, PR #96 may merge once the `check` run on f06beb0 (run 50643765863) completes with success.
- **`test`:** yes, through a `dev`->`test` PR with green CI.
- **"Done":** not yet. Lane 3 still needs `quality-office`.
- **`main`:** goes to the CEO (A-3, plus AppSec `Open findings: 2`). The chain reports must name the `main` PR head; the current ones name f262d35.

Code head is f262d35. f06beb0 adds only `docs/kanit/0036-qa.md`, `0036-appsec.md` and `0036-folds.md`. Merge base is `origin/dev` = fe02b38.

## Evidence
| AC / area | Evidence (mine unless stated) | Status |
|---|---|---|
| Signature | `approval.js verify <spec> approvals harness/keys/ceo.pub.pem`: `APPROVED`. The spec is unchanged since c108eb1. The signature file is dated 15:13, and the first implementation commit is 15:29. | ok |
| AC-1 | `templates/issue.md` read: header lines, exactly five sections in order, start and end checks as `- [ ]`. | proven |
| AC-2, 3 | Diff read against the spec: task tables, Work packets comments, plan and issue steps, CI line, title example. The lint part comes from QA's log (LINT GREEN 89/0). | proven |
| AC-4 | 2,370 bytes. Shapes A, B, C, question package and checklist match 7.2. | proven |
| AC-5, 6, 7 | Diffs compared with E-1 to E-8 line by line. `routing.md` changes only in "Briefs and reports". The Off paragraph and `CLAUDE.md` are untouched. The old phrases have 0 hits. | proven |
| AC-8 | Re-measured from git objects: routing 13,259 -> 12,945, desk 3,900 -> 4,025, terse-mode 1,081 -> 1,177. Sum 18,240 -> 18,147 (-93). All nine "Why:" cuts map to C-1..C-7, W-1, W-2. Every other changed line maps to E-1..E-7. | proven |
| AC-9, 10, 12, 13 | `sh harness/test/desk.sh` re-run: rc=0, `question: 45 passed, 0 failed`. Hook and test read in full. `harness/test/` diff: 214 lines added, 0 removed. | proven |
| AC-11 | Same run. Both sides of each limit go through the real process: 5 and 6 lines, 1,500 and 1,501 characters, bare CR, U+2028, over 1,024 bytes. | proven, see A-1 |
| AC-14 | `site-data.js --check`: current. README bullet names the three codes and the section 8 limits. CI on f262d35: success (run 50642023314). QA's log ends `CHECK GREEN (full)`, rc=0, with no line starting FAIL or SKIP. That log carries no SHA, so the CI run is what ties the result to the commit. | proven at f262d35 |
| Tests fail without the feature | The new test file, run in a scratch clone at the previous commit 2d0c0b7: rc=1, 18 passed, 27 failed. Refusal tests of AC-9 to AC-13 fail there. | proven |
| Files and commits | All 14 product files are in `Unlocks:` and the work packets. All five subjects name 0036 and match their content. No `.github`, `approvals` or dependency change. | ok, see A-3 |
| Maker/verifier | AppSec and this unit have no write tool. QA has Write and Edit by its standing definition, which 0036 did not change. Every commit has the same git author, so git cannot show which unit wrote what. | ok, with that limit |

Test run: command `sh harness/test/desk.sh`, SHA f06beb0, exit 0, 0 FAIL, 0 SKIP. Log: `scratchpad/audit36-desk.log`.
Summary lines: desk-core 93/0, desk-tabtab 207/0, desk parity 16/0, hook 51/0, detector 43/0, settings 27/0, round2 9/0, paths 83/0, unnamed suite 60/0, rollout 72/0, tt-read 68/0, question 45/0.

## Is the unrun mutation probe blocking for Lane 3?
No.
- The spec's test plan (section 9) does not require the probe; the QA and audit playbooks do, for risky criteria.
- My run against the previous commit shows the tests depend on the hook change.
- By reading, each numeric limit has a passing and a refusing case next to it, so an off-by-one change would fail a test.
- Still unproven by execution: the individual mutations QA planned. The gap stays recorded.

## Findings
| Id | Severity | file:line | Finding | Triage and action |
|---|---|---|---|---|
| A-1 | LOW | `docs/kanit/0036-folds.md` (QA F-1 fold); `harness/desk-hook.js:122` | The fold says the stored line "holds no file name". That is false for a quoted name with spaces: `body=@"notes for acme.txt"` is stored as `body=@<file> for acme.txt"` (regex run by me). The S-01 fold in the same file says the tail stays, so two binding folds contradict each other. File content is never stored. | Real. `business-analyst` or QA adds "except the tail of a quoted name with spaces, see S-01". No code change or re-sign. Replaces QA F-1. |
| A-2 | LOW | `docs/kanit/0036-qa.md`, Not run | Mutation probe not executed. | Defer, not blocking. Run it when a later spec unlocks the hook. |
| A-3 | INFO | commit c108eb1 | `docs/kanit/0036-gates-r1.md` and `0036-notes.md` are outside `Unlocks:` and the work packets. Harmless, but rule 4 sends the `main` PR to the CEO. | Real. List future gate files in a work-packet row. |
| A-4 | INFO | `docs/kanit/0036-folds.md` | Form: the "not-run item" fold has no finding id or severity. S-01 is marked accepted after round 1, while `CLAUDE.md` describes acceptance after round 2. | Real. Give the gap the id A-2, and call S-01 "deferred" until the CEO decides at `main`. |
| A-5 | INFO | spec R-1 | R-1 says the 10-line limit is also written to the decision log. I found no such entry in `docs/KARARLAR.md`. The desk backend is `tabtab`, which I did not query. | Investigate. Main session confirms the desk record before closing. |
| QA F-2 | INFO | `question.test.js:111` | The exact stored line is not asserted, which is why A-1 was not caught. | Defer, as folded. |
| S-01 | INFO | `harness/desk-hook.js:122` | Security, in full: the mask `/@\S+/g` stops at the first space, so the tail of a quoted `@` file name stays in the local 0600 `rejected` record. Before 0036 such a line was sent, not stored. Only part of a name the unit chose is exposed, never content. Secret, path and username scans still run. | Real. I agree with INFO. Fix in the next spec that unlocks the hook: mask from tokens and add a quoted-name test. |
| S-02 | INFO | `templates/issue.md` checklist; `harness/bin/check:135` | Security, in full (from AppSec, not re-tested): the "secret scan" step matches only Anthropic keys and private-key headers, so a GitHub token would pass and the tick gives false assurance. The scanner gap predates 0036, and the signed spec names this step. | Real. I agree with INFO. Separate follow-up spec. |

**Folds:** severities match the gate reports. None grows `Unlocks:`, changes the lane or hides a spec change. The QA F-1 fold interprets AC-11 in line with 7.4 rather than loosening it, but its wording needs A-1. The file does not say who wrote it, so "never the engineer" is not provable.

**Constitution scan:** no weakened, removed or skipped test, no new dependency, no unsigned code.

**Scorecard:** spec revisions after signature 0; fix rounds 0; my findings: 4 real or deferred, 1 to investigate, 0 noise; regressions 0; escaped defects none known; tokens not measured.

**Resource note:** `desk.sh` runs twice inside the full check (the second time with `DESK_TIMING=skip`). This predates 0036.

## Not run / not proven
- CI on f06beb0: in progress. I read it twice and did not follow it.
- Full `harness/bin/check`: not re-run, as instructed.
- Two of my Bash commands were refused, one with `$?` and one with regex brackets: "BLOCKED by company guard: masa belirteç, yapılandırma ve önbellek klasörlerine (.config/tabtab, .config/agency, .cache/agency) genişleyebilecek bir glob kelimesi reddedildi." I re-ran the same permitted checks (signature, site data, log, agent tools) without those words. Judge whether that fits your "do not work around" limit; the signature result rests on it.
- My first two signature calls printed `NOT APPROVED` because I left out the approvals directory and the key. That was my error, not a signature fault.
- Live hook run for S-01: not run; shown on the regex only.
- Live TabTab server and desk records: not queried.
- Left in the scratchpad: `/private/tmp/claude-501/s/590573289285/scratchpad/audit36-red` (clone), `audit36-red.log` and `audit36-desk.log` in the same folder. No repo file was edited.

Budget: about 25 of 40 tool calls. Nothing is left for round 1.