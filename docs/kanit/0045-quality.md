# Quality office report: spec 0045 (guard gaps), round 1

- Spec: 0045 (Lane 3)
- Gate: quality-office
- Round: 1
- Head: 430d0cf6b5cdeb1ca9089ad8f6b45d0c77fbbbc6 (branch `spec/0045-delta`, PR 117 into `dev`)
- Date: 2026-12-23
- Verdict: **OPEN ITEMS (1).** The CEO's answer on QR2-1 as the fifth open LOW is pending. No requirement is without evidence. If the CEO accepts, this becomes READY under the conditions in section 6.
- Open findings: 5 LOW (D-1, Q-3 rest, A45-13, A45-14 accepted; QR2-1 pending). New here: 3 INFO (QO-1 to QO-3). No MEDIUM or higher.

Sources: the signed spec, `0045-folds.md`, `0045-appsec.md`, `0045-appsec-r2.md`, `0045-qa.md`, QA round 2 and the audit. The last two were read before they were committed; they are cited as `0045-qa-r2.md` and `0045-audit.md`, the names they will have.

## 1. Own checks (read-only)

| Check | Result |
|---|---|
| `git rev-parse` | `HEAD` and `origin/spec/0045-delta` are 430d0cf |
| `git -c core.quotePath=true diff --raw --no-renames origin/main...430d0cf` | 12 paths, 9 A and 3 M, all on the AC-11 list; no mode change, no `.github/workflows/`, no `approvals/`, no dependency manifest or lock file |
| Blobs of the three `harness/` files | guard.js cffae65, guard.sh 4dc7a1d, README.md 7fd1c29: the values in the audit's condition 3. The working tree has no change in `harness/` |
| Spot-check 1, AC-8 | QA's red-run log ends `GUARD TESTS FAILED: 4737 passed, 803 failed`; it has 804 lines with `FAIL`, the summary line included. S-09 command 1 is in it as `expected deny, got allow` |
| Spot-check 2, AC-5 and AC-6 | `guard.sh`, from line 2590: the two deny modes run one command per rule R-1 to R-5; the 26 AC-6 commands I read are `allow` in `auto`, as in the spec. The rest of the block was not read |
| AC-7 and AC-11 logs | QA's suite log ends `5540 passed, 0 failed`. The CI log names the merge of 430d0cf into a5ef891, `LINT GREEN: 90 ok, 0 failed` and `GUARD TESTS GREEN: 5123 passed, 0 failed` |
| 0042 condition (header `Depends on`) | 0a1eb88 is the merge of PR 113 (0042), as QA cites |

I ran no test, no guard probe and no mutation. That evidence belongs to QA, AppSec and CI.

## 2. Traceability

### Requirements
| Requirement | Criteria | Evidence | Status |
|---|---|---|---|
| REQ-1 | AC-1 | qa-r2 §4: R-1 off, 105 cases change verdict | MET; clause (b) for a string literal has no case that can fail (QR2-1) |
| REQ-2 | AC-2 | qa-r2 §4: R-2 off, 160 cases change | MET |
| REQ-3 | AC-3 | qa-r2 §4: R-3 off, 179 cases change | MET, with residual A45-13 |
| REQ-4 | AC-4 | qa-r2 §4: R-4 off, 173 cases change | MET as §7.2 lists it. The REQ-4 text is wider: Q-3 rest, A45-13 and A45-14 still pass |
| REQ-5 | AC-2 | qa-r2 §4: R-5 off, 0 verdicts change, 14 cases lose the text | MET; other rules refuse the tested commands too (QR2-2) |
| REQ-6 | AC-5 | qa-r2 §1; audit §1 | MET |
| REQ-7 | AC-6 | qa-r2 §1 and §3: no `allow` case fails on the base | MET for the listed commands; one false refusal is not recorded (QO-2) |
| REQ-8 | AC-12 | qa-r2 §4: R-6 off, 139 cases change; R-6(b) off, 16 | MET, with residual A45-13. D-1 lies outside the REQ-8 text |

### Acceptance criteria
| AC | Evidence | Status |
|---|---|---|
| AC-1 | qa-r2 §1, §4; the `../agency.js` case applies and is present | MET |
| AC-2, AC-3, AC-4 | qa-r2 §1, §4 | MET |
| AC-5 | qa-r2 §1; spot-check 2 | MET |
| AC-6 | qa-r2 §1, §6; spot-check 2 | MET |
| AC-7 | qa-r2 §2: 4536 + 1004 = 5540; 527 lines added, 0 removed | MET. The base count comes from the engineer's log; the red run has the same total (4737 + 803 = 5540) |
| AC-8 | qa-r2 §3 and appendix; spot-check 1 | MET |
| AC-9 | qa-r2 §1; section 4 below | MET |
| AC-10 | qa-r2 §1; audit §1 | MET |
| AC-11 | qa-r2 §1; section 1 above | MET on this head. The evidence commit makes a new head, so the diff list and CI must be repeated there |
| AC-12 | qa-r2 §1, §4 | MET |

### Breaks in the chain
- Requirement without a test: none. QR2-1 is one clause of REQ-1 without a case that can fail.
- Test without a requirement: none found. The added cases follow a criterion or a fold; I did not map each case.
- Stale evidence: `0045-qa.md` and `0045-appsec.md` describe an older `guard.js`; round 2 replaces them. AppSec's narrow check covers the same `guard.js` and `guard.sh` bytes as this head, but not the later README text (A45-13 and A45-14 in G-44). QA and the audit read that text.

## 3. Folds file

| Citation | Exists? |
|---|---|
| `0045-gates-r2.md` (F-1, F-2, C-3; also D-1, C2-3, C2-4) | Yes, on this head; the ids are in it |
| `0045-appsec.md` (A45-01 to A45-08), `0045-appsec-r2.md` (A45-09 to A45-14), `0045-qa.md` (Q-1 to Q-4) | Yes, on this head; the ids are in them |
| `0045-qa.md` for E-2 and E-3 | Yes; it mentions both. The proof is in `0045-qa-r2.md` §4 |
| `0042-audit.md` (A-03, A-06) | **Not on this head and not in my local `origin/main` (d92dbca).** The findings are in the untracked working copy (QO-1) |
| `0045-qa-r2.md`, `0045-audit.md`, `0045-quality.md` | Not cited yet; AC-11 allows all three names |
| E-1, O-1, O-3 | "no gate report", stated openly. `0045-qa-r2.md` §5 now covers E-1 and O-3; O-1 has no code change |

No fold loosens a criterion or grows the file list. The file is out of date and needs these changes in the evidence commit:
1. The QA round 2 column and every "QA round 2 is still open" sentence: take the results from `0045-qa-r2.md` §5.
2. Add QR2-1 (LOW, higher rating wins) with the CEO's answer, and QR2-2 to QR2-4, IA-1 to IA-4 and QO-1 to QO-3 as INFO.
3. Open LOW count: 5, not 4.
4. A45-14: QA ran the verdicts, so "no verdict run" is no longer true.
5. S-18: name the final state once the CEO has seen it (condition 1).

## 4. Known gaps in `harness/README.md`

- **G-43 item (8):** matches §7.4. Shell pipes moved from "still silent" to "asks, refused in `auto`"; `env -S` and the option before the group remain.
- **G-44:** holds the §7.4 text and adds Q-3 rest, A45-13 and A45-14. The shells named for A45-13 match the AppSec report. D-1 is covered by "adı ya da globu komutta geçmeden".
- **One outdated phrase:** "kod okunarak bulundu, çalıştırılmadı (A45-14)". QA ran the guard on it and the gap is real (QR2-4, IA-1). The statement of what passes is right.
- **Not named in G-44:** the option spellings of A45-10, the heredoc into a loop or group of A45-12, and the here-string to an interpreter (C2-3). All are INFO. The folds file has all three and says the first two wait for a later README change; C2-3 should join them.
- **A-03:** the README now says the repository has no `agency` wrapper.

A README change now would alter a reviewed file. I agree with the gates: do it with the next README change.

## 5. Compliance checklist

| Item | Status | Evidence or source |
|---|---|---|
| Personal data | NOT APPLICABLE (none processed) | Spec §8 and §11; the guard judges command text and the change adds no storage, file read or network call (AC-10) |
| Personal data in the evidence files | MET | Search for home paths, the user name and e-mail addresses in the 9 committed documents: 0 hits. I read the two uncommitted reports in full and saw none. Some reports name temporary scratch paths, which hold no user name |
| Transfer to third parties | NOT APPLICABLE | No network call added (AC-10) |
| Secrets | MET, within the limit of the check | Pattern search (GitHub, AWS, Slack and `sk-` tokens, bearer values, private keys) in the 12 files: 0 hits. No full secret scanner was run by any gate |
| Licenses and dependencies | NOT APPLICABLE (none added) | No manifest or lock file in the diff; AC-10: no new `require`. `npm ls` and `dotnet list package` were therefore not run |
| Store rules, accessibility | NOT APPLICABLE | No app, no screen (spec §4) |
| Security reference | MET, with residuals | `0045-appsec-r2.md`: PASS by severity. S-18 is reduced, not fully closed |
| Open LOW limit | **NOT MET** until the CEO answers | 5 open against a limit of 3; the CEO accepted 4 |
| Needs a lawyer | None | No identity, health, payment, location or children's data seen |

Result: `OPEN ITEMS (1)`. No legal opinion is given.

## 6. Merge conditions

The audit's six conditions (`0045-audit.md` §8) are correct but **not complete**. They stand; these are added:

| # | Addition | Why |
|---|---|---|
| a | Audit conditions 1 to 3 hold before PR 117 goes into `dev`, not only before `main` | The audit's heading names `main` only |
| b | The evidence commit holds exactly four files, staged by name: `0045-qa-r2.md`, `0045-audit.md`, `0045-quality.md`, `0045-folds.md` | The working tree also has a deleted `specs/active/0042-...` file, a changed `STACK.md` and many untracked files; any of them breaks AC-11 |
| c | `0042-audit.md` is confirmed on `main` before 0045 gets there. It must not be added to the 0045 branch (AC-11) | QO-1. The audit says PR 116 brought closing documents to `main`; my local ref is older, so I could not confirm the file |
| d | After the last merge from `main`, the diff list, the three blobs and the signature are checked again on the head of the PR into `main` | The audit says `main` has moved to a2cd15b |
| e | The question for the merge into `main` names everything the PR carries. `origin/dev` also holds a5ef891, `chore(0042): move shipped spec to done`, which `origin/main` lacked in my local refs | The CEO should not approve a 0045 PR that silently carries 0042 content |
| f | The deferred work gets a recorded item: the QR2-1 deny case, the README words (A45-10, A45-12, C2-3, A45-14), and IA-4 with A45-11 and O-1 | A deferral without a record is lost. IA-4 (what the host does when the hook times out) is the one to look at first |

State of the audit's own conditions: 1 pending; 2 done with this report; 3 to 6 open.

## 7. New findings

| Id | Severity | Finding | Action |
|---|---|---|---|
| QO-1 | INFO | The folds file cites `docs/kanit/0042-audit.md`, which is not on this head | Condition c |
| QO-2 | INFO | AppSec round 2 ("New parts") saw one false refusal: a single-quoted literal `'$(tmux ls)'` inside an array body. It has no id and is neither in the folds file nor in A-1. It fails closed; strictly it is a small miss against REQ-7 | Add one line to the folds file |
| QO-3 | INFO | `0045-appsec.md` and `0045-appsec-r2.md` point to probe lists "in this folder" (`probes-appsec-r1.json`, `probes-appsec-r2.json`), and several reports cite scratch logs. AC-11 does not allow the JSON files in `docs/kanit/`, and the scratch folder is temporary | Accept; say in the folds file that these were not kept. The reports hold the results |

On QR2-1 I support the audit: LOW, and accept it with a recorded follow-up. The rule works today, and a code commit now would come after the last allowed round.

## 8. Refusals and not checked

- The guard refused nothing. The budget hook stopped one search in QA's mutation log; I did not repeat it, so the mutation counts are QA's and the audit's:
  `BUDGET WARNING (28/35 tool calls): finish the current edit and its check, then report done and left. This call was not run; repeat it only if you need it to finish.`
- Not checked: the signature (the audit verified it); the live state of the remote and of PR 116 and 117 (local refs and QA's CI log only); each suite case against its criterion; the CEO's chat answers; token use.
