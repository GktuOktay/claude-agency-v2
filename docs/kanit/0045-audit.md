# 0045 internal audit, round 1

(Saved by the main session from the unit's handback; the unit has no Write tool.)

- Head: 430d0cf6b5cdeb1ca9089ad8f6b45d0c77fbbbc6, PR 117 into `dev`.
- Merge base with `main`: d92dbca2dae7aae10e130a81aefb5c740d6df719.

"Run" = I ran the command. "Read" = I read the code or a log. "Reported" = taken from a gate report and not repeated.

## Verdict

**ESCALATE TO CEO, for one decision only.** The code does what the signed spec and its folds ask. The scope is clean and the evidence belongs to this head. The CEO's delivery decision covered four named LOWs, and the folds file says a further open LOW goes back to the CEO. QR2-1 is that fifth LOW.

**Question for the CEO:** may 0045 be delivered with QR2-1 as a fifth open LOW?
**Recommendation:** yes. The rule works today. The missing piece is one test case, which should be a named task in the next spec that changes `harness/test/guard.sh`. Adding it now would mean a code commit after the last allowed round and a repeat of the gates.

## 1. Requirement to evidence

I traced REQ-1, REQ-3, REQ-4, REQ-6 and REQ-8 to code and to suite cases. The cases are identified by their command in QA's mutation log, not by line in `guard.sh` (see Not checked).

| Requirement | Code (`harness/guard.js`, read) | Test evidence | Result |
|---|---|---|---|
| REQ-1 (R-1) | 1031 (a), 1032 (b), 1041 and 1042 (c, d), 1273 (preload) | R-1 off: 105 cases change verdict. Clause (a) 2, (c) 2, (d) 25, **(b) 0** | Met; (b) is not pinned (QR2-1) |
| REQ-2 (R-2) | 1043-1094 | R-2 off: 160 cases change | Met (mutation log) |
| REQ-3 (R-3) | 1036, 1214, 1215, 1274 | R-3 off: 179 cases change, S-09 command 2 among them | Met; A45-13 open |
| REQ-4 (R-4) | 1191, 1221-1225, 1230, 1232; bodies 1160-1171 | R-4 off: 173 cases change. Loop, `if` and `case` bodies off: 9 | Met as §7.2 lists it; Q-3 rest, A45-13 and A45-14 open |
| REQ-5 (R-5) | 1033, 1035, 1275 | R-5 off: 0 verdicts change, 14 cases lose the text | Met; other rules also cover it |
| REQ-6 | one `pathless` call per hit, at the end of `bashBranch` | 168 `ask` cases red on the base (reported) | Met |
| REQ-7 | S-19 changes only the text; the removed code was unused | No `allow` case fails on the base; 16 of 17 ordinary commands unchanged (reported) | Met; the other one is QR2-3 |
| REQ-8 (R-6) | 1149-1158, 1261, 1294; stem match 1100-1147 | R-6 off: 139 cases change. R-6(b) off: 16 | Met; D-1 open |
| AC-7 | not applicable | Suite log: 5540 passed, 0 failed, no FAIL or skip line. Test file: 527 lines added, 0 removed | Met |
| AC-8 | not applicable | Red run log ends 4737 passed, 803 failed; QA's list has both S-09 commands | Met |
| AC-9 | not applicable | G-44 row and G-43 item (8) read; CI: `LINT GREEN: 90 ok, 0 failed` | Met |
| AC-10 | The 0045 block and the later hunks add no `require`, file read, process or network call | not applicable | Met |
| AC-11 | not applicable | 12 files, all on the list. CI: `CHECK GREEN (full)`. `check --fast` green (reported) | Met |

**No more than asked.** These parts go beyond the literal §7.2 text, and each has a fold that only tightens:
- the second reading of comments
- loop bodies
- `flock -c` and `watch` strings
- heredoc substitutions
- unlisted runner options

`npx -c` strings and the nesting cap of 30 have no fold of their own. Both only tighten.

## 2. Scope, signature, evidence

- **Signature:** `approval.js verify` prints `APPROVED` (run). The spec hash starts 74235f335b73, the signed text.
- **Files:** 8 evidence files, the spec, and the three files named in `Unlocks:`. No deletion, mode change, workflow file or `approvals/` file. Signature files are not tracked in git, so none is in the diff.
- **Commits:** the two new commits and the spec commit name 0045.
- **Same bytes as reviewed (run):** the committed `guard.js` (1e5c0f1a95f2...) and `guard.sh` (4992c6768090...) have the hashes of AppSec's narrow check.
- **README:** AppSec saw 2c8269fd..., the commit has 2029bbb01f0c.... The only difference is the A45-13 and A45-14 text in row G-44. QA round 2 read it on this head, and I compared it with the AppSec report. It is covered by a review, but not by AppSec.
- **CI:** the one check on this head succeeded. It tested the merge of this head into `dev` at a5ef891. The guard suite there gave 5123 passed. QA explains the difference to 5540 by macOS-only cases.
- **`main` has moved** to a2cd15b (PR 116; closing documents per the process notes).

## 3. Closed and open findings

- **Closed, with evidence:** A45-01 to A45-09, Q-1, Q-2, Q-4, the loop, `if` and `case` part of Q-3, E-1 to E-3, F-1, F-2, C-3, A-03, A-06 and O-3. For Q-1, Q-3 (part), A45-02, A45-09, E-1 to E-3, F-1 and F-2, cases go red when the fix is removed. A45-01, A45-03, A45-05, A45-07 and O-3 rest on green cases and gate probes, without a mutation.
- **Open and named in both G-44 and the folds file:** D-1, Q-3 rest, A45-13, A45-14.
- **Open and named only in the folds file:** A45-10, A45-11 and A45-12 (INFO). The folds file says A45-10 and A45-12 wait for a later README change.

**S-18: yes, it drops to a LOW rest.**
- All three recorded forms were allowed on the base and are refused now. Removing R-6 turns them red again.
- The closed-descriptor form is refused too, and so is the `2>>| out | xargs` form.
- What remains needs text glued to the dash of a closed descriptor (A45-13), or a script that is not named in the command (D-1).
- A45-14 concerns options of a shell. It does not reopen a recorded S-18 form.
- D-1 is the most ordinary spelling of the rest. It stays LOW because R-3 refuses the recorded fake-terminal route that a CEO prompt would need.

## 4. QR2-1: my rating is LOW

My rating was not blind: QA's INFO rating stands in the report I had to read as evidence. My reasons:
1. Clause (b) is a stated part of signed REQ-1, not a detail of the code.
2. AC-1 has a case meant for it, `node -e "console.log('tt')"`. An older rule already refuses that case, so it cannot fail for this clause. Q-2 was the same defect, a case that cannot fail, and was rated LOW.
3. The clause is the only cover for some commands. Without it, `node -e "x('./agency-config')"` is allowed again (reported). A later edit could drop it with a green suite.
4. It is not MEDIUM: no verdict is wrong today, and the guard stops accidents only.

A45-06, a similar gap, was INFO. That does not lower this one: the higher rating wins, and A45-06 was fixed with cases.

**Open LOWs: 5** (D-1, Q-3 rest, A45-13, A45-14, QR2-1). The limit is 3 and the CEO accepted 4.

## 5. Findings and triage

| # | Severity | Location | Finding | Triage | Reason | Action |
|---|---|---|---|---|---|---|
| QR2-1 | LOW | `guard.js:1032` | No suite case pins R-1(b) for a string literal | Real, defer if the CEO agrees | Section 4 | Add the deny case `node -e "x('./agency-config')"` in the next spec that changes `guard.sh` |
| D-1 | LOW | README G-44 | A script fed to an interpreter without its name in the command passes | Real, deferred | Accepted by the CEO | None now |
| Q-3 rest | LOW | README G-44 | A shell in a function called later, or after `exec < file`, passes | Real, deferred | Accepted by the CEO | None now |
| A45-13 | LOW | `guard.js:967` | Text glued to the dash of a closed descriptor hides the next command | Real, deferred | Accepted by the CEO | None now |
| A45-14 | LOW | `guard.js:953` | In zsh, a shell option after a `>>\|` target is not seen | Real, deferred | Accepted; QA has now run it | None now |
| IA-1 (QR2-4) | INFO | README G-44 | The row says A45-14 was "not run"; QA ran it and it is real | Real, deferred | The gap is stated correctly, only the proof is out of date | Correct with the next README change, together with A45-10 and A45-12 |
| IA-2 | INFO | `0045-folds.md` | It still says QA round 2 is open and counts 4 LOWs | Real | Record only | Update when the reports are committed |
| IA-3 | INFO | process notes, CEO decision | The quoted question names four open LOWs and the README text, not S-18. The notes still record S-18 as moved from MEDIUM to LOW by that answer | Real | My evidence supports LOW, but the quoted answer does not show consent to that step | Name S-18 in the next message to the CEO |
| IA-4 | INFO | `guard.js:1087`, 1194-1203 | A45-11: up to 8.5 s on crafted 64 KB input. No gate checked what the host does when a hook times out. The project settings set no `timeout` | Investigate | If a timeout lets the command run, slow input is a way past the guard. Older rules already take 5 to 9 s | Handle with O-1 as a separate item |
| QR2-2 | INFO | R-5 | Removing R-5 changes only the text | Noise | The suite still goes red, and other rules refuse the tested commands | None |
| QR2-3 | INFO | R-4 | `sh x.sh < /dev/null` is refused | Noise | The signed spec accepts this in A-1 (`bash x.sh < input.txt`) | None |

## 6. Process deviations

| What | Who | Judgment |
|---|---|---|
| Opened three scratch files with the Read tool after a refused Bash read | 0045 engineer | Real deviation: same end by another route. Read only, no effect on the result, and the engineer raised it. Report to the CEO |
| Ran two other probe batches after a refused one; one tested the same function as a refused case | AppSec, round 1 | Real deviation for that batch. No effect on files; the findings were later confirmed by suite cases. Report to the CEO |
| A code change after round 2 (A45-09, LOW) and a narrow AppSec check | main session, engineer, AppSec | Outside the normal limit, since a third round is for HIGH+ only. The CEO approved it beforehand with the limit named. No violation |
| AppSec round 2 could not run its own battery | AppSec | Handled correctly: not repeated, and stated as a limit. QA ran the listed probes on the head |
| QA round 1 mutation runs refused | QA | Handled correctly: not worked around, done in round 2 on the commit |
| `guard.js` and `guard.sh` copied into the main checkout | CEO | Correct route, and the hashes match |

Maker and verifiers were separate units. AppSec has no Write tool, so the main session saved its reports from the handbacks.

**This audit:** the guard refused one command, a line search in `guard.sh` that named the tool:
`BLOCKED by company guard: agency adının geçtiği komut izin listesinde değil: yalnız tek başına [node] <yol>/agency.js models [--lane 1-3] [--all], salt okuyucu veya yalnız ekrana yazan komut geçer (fail closed).`
The budget hook stopped one more, a count in QA's list of failed cases:
`BUDGET WARNING (36/45 tool calls): finish the current edit and its check, then report done and left. This call was not run; repeat it only if you need it to finish.`
I repeated neither.

## 7. Scorecard

| Measure | Value |
|---|---|
| Spec revisions | At least 1 (the S-18 delta, re-signed) |
| Fix rounds after the first gate | 2: one batched round, one for A45-09 alone |
| Gate rounds on code | AppSec 2 plus a narrow check; QA 2; audit 1 |
| Code findings by the gates | 22: AppSec 14, QA 8. MEDIUM 3, LOW 8, INFO 11, with QR2-1 as LOW |
| Findings by this audit | 3 new INFO (IA-2 to IA-4); IA-1 repeats QR2-4 |
| Triage of the 11 rows in section 5 | Real 8 (6 deferred, 2 record fixes), investigate 1, noise 2 |
| Regressions | 0 known |
| Escaped defects | 0 known; not yet on `main` |
| Tests | 1004 added, 0 removed or changed |
| Tokens | Not measured; the closing audit does this |

## 8. Conditions for the merge into `main`

1. The CEO decides on QR2-1 as the fifth open LOW, with S-18 named as reduced to LOW.
2. `quality-office` reports on this delivery.
3. QA round 2 and this audit are committed under the names AC-11 allows, and the folds file is updated. That commit moves the head: CI must be green on it, and the three `harness/` files must stay byte-identical (blobs cffae654, 4dc7a1d9, 7fd1c297). Otherwise the gates run again.
4. The path is `dev`, then a PR to `test`, then a PR to `main`, each with green CI.
5. **The CEO approves the merge into `main` explicitly.** Rule 4 exception 1 does not apply: open findings remain, and the AppSec report names file hashes, not the PR head SHA. The process notes already plan a separate question.
6. The two process deviations in section 6 are reported to the CEO.

## 9. Not checked

- Line numbers and wording of the cases in `guard.sh`, including `dkw` and the `../agency.js` case (search refused). I relied on the mutation log, QA's list of failed cases and the line counts.
- The full suite, the base suite, `check --fast` and the mutations were not run again by me.
- I ran no probe of my own against the guard. The QR2-1 command and the A45-13 and A45-14 forms are as QA reported.
- What the host does when a hook times out (IA-4), and any timeout set outside the project settings.
- Token use, and a secret or dependency scan. The diff adds no dependency.
- The CEO's chat answers, which I know only from the brief and the process notes.
