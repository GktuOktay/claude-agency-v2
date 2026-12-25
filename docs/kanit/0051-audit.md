```
Spec: 0051
Gate: internal-auditor
Round: 1
Head: d7cb49730a515150da4514e4900b7a101b900ac1
Verdict: fail
Open findings: 8
Result: INCOMPLETE
```

**Why INCOMPLETE:** I hit `BUDGET STOP` (51/50 calls) while waiting for my own rerun of `guard.sh`. Under routing.md that is never a PASS, and a fresh instance repeats the gate. `fail` here means "not a clean gate". I found no CRITICAL, HIGH or MEDIUM and no product defect.

Open findings: 5 of mine (3 LOW, 2 INFO), plus S51-1 LOW, S51-4 LOW and the rest of S51-3 INFO.
That makes 5 open LOWs, and routing.md sends more than 3 on one spec to the CEO. A51-1 to A51-3 can be closed with document edits and one short check run, with no change under `harness/`.

# 0051: internal audit, round 1

Base `cb61444450d32649cd4f016a0ddaf3a7fc737275`, Lane 3, macOS. `harness/`, `site/`, `specs/active/`, `profiles/`, `.claude/` and `README.md` had no uncommitted change, so my runs apply to this head.

## Criteria

"Own" = I ran or read it on this head. "QA" = taken from `docs/kanit/0051-qa.md`.

| AC / area | Evidence | Status |
|---|---|---|
| Signature | Own: `approval.js verify <spec> approvals harness/keys/ceo.pub.pem` prints `APPROVED`. Without the last two arguments it prints `no approval record`; that is a usage matter, not a fault | ok |
| AC-1 | Own: `helper.js onboard`, five `ok 0051 init stack` rows. The pairs are written out in the test | ok |
| AC-2 | Own: `helper.js design`, six `ok 0051 recommend` rows, values as in 7.3 (b) | ok |
| AC-3 | QA for both breaks; `0051-break.md` holds the `FAIL` lines. Not repeated | ok (QA) |
| AC-4 | Own: 23 headers changed, one word each; two added cases; `grep -c` prints 7. Suite result from QA on `37de1fc`: 5555 passed, base 5553. `guard.sh` is unchanged since. My rerun did not finish | ok (QA for the run) |
| AC-5 | Own: `loop.sh` 20 passed, 0 failed; text equals notes 8.2; `site-data.js --check` is current; the page changes only 18 to 20 (twice) and 277 to 279 | ok on macOS; Linux pending CI |
| AC-6 | Own: `lint.js` prints `ok    roster-readme`, `LINT GREEN: 103 ok, 0 failed`; rule and cases read. `lint-rules.sh` 715 passed, from QA and appsec separately on `37de1fc`; it and `lint.js` are unchanged since | ok (QA and appsec for the suite) |
| AC-7 | Own: `helper.js profiles`, seven `ok` lines for `backend-only`. The red runs are from QA | ok |
| AC-8 to AC-12 | Own: `deploy-approval.test.js` 228 passed, 0 failed (18, 15, 19, 12 and 7 for the five criteria). I compared the test source with notes 8.3 (a) to (d): every row has a case. The break cases fail if their text replacement finds nothing | ok |
| AC-13 | Own: `rollout.test.js` with `DESK_TIMING=skip`, 80 passed, 0 failed, including the three break cases and both isolation cases | ok |
| AC-14 | Own: README diff holds the texts of notes 8.4 plus the S51-1 sentence; lint is green | ok |
| AC-15, scope | Own: 18 changed paths, all allowed, no `D`. Removed lines: 23, 1, 1, and 0 elsewhere, `approval.js` included. Notes SHA-256 equals the signed value. `approval.js` gains one branch, two lines before the mark writes, and function declarations | ok |
| AC-15, full check | CI on this head | **pending** |

## Rules

| Area | Evidence | Status |
|---|---|---|
| Tests weakened | The 25 removed test lines are the ones the spec names. The replaced `loop.sh` case is stricter: a second case proves the event is read | none weakened |
| Secrets, dependencies | No new `require` or manifest in the diff. Keys are made at run time. The pattern scan is appsec's | ok |
| Maker and checker | QA, appsec and this gate reported separately from the engineer. All commits carry one git author, so git cannot prove who wrote what | ok as far as visible |
| Rounds | One fix commit (`d196130`) after round 1, then round 2 of QA and appsec on `d7cb497`. No code commit since | within the limit |
| Model rule | Trailers name Sonnet for the packet and fix commits I read. The models of the gate units are not visible in files | partly proven |
| Packet order | Commits landed F1-T1, F1-T2, F1-T3; see A51-3 | order ok |
| Specs in parallel | 0052, 0053 and 0054 have only document commits on their branches | ok |
| Folds | All seven checked: none removes a criterion, changes the lane or grows `Unlocks:`. The signed text is unchanged | ok, see A51-1 |

## Findings

| Id | Severity | file:line | Finding | Action |
|---|---|---|---|---|
| A51-1 | LOW | `docs/kanit/0051-folds.md:17`, `specs/draft/0055-waiting-list-and-resume.md:7` | Fold S51-4 says spec 0055 will correct the README sentence. The 0055 draft does not mention S51-4, and its `Unlocks:` does not hold `harness/README.md`, so it cannot. The `Severity:` line (`0051-folds.md:19`) also omits S51-4 | Before 0055 is signed, add the file and the item to it, or name another spec in the fold. Add `S51-4 LOW` to line 19 |
| A51-2 | LOW | spec section 10, steps 2 and 4; notes 8.5 | The safety steps around writing `approval.js` are not recorded: `run.sh` and `host-gate.sh` in the worktree, and `NOT APPROVED: spec changed after approval` for a changed copy. The file was written twice (`37de1fc`, `d196130`). I confirmed that it equals the worktree copy and that the signed spec verifies | Run the missing checks on this head and record them in `docs/kanit/0051-teslim.md`. If they were run at the time, record that output |
| A51-3 | LOW | `plans/0051-plan.md:14`; spec, "Work packets" | F1-T2 and F1-T3 were prepared while F1-T1 was still running. The signed text says "One after another on one branch", and routing.md forbids dispatching a packet with an open dependency. No harm seen: the files are disjoint, the commits are in order and every gate ran on the combined head. The CEO's request for parallel work is not in any file I read | Record it as a deviation in `docs/kanit/0051-teslim.md`, quoting the CEO's words, and name it at the merge |
| A51-4 | INFO | `plans/0051-plan.md:9-12` | All four packets still show `running`, `prepared` or `pending` | Enter commits and status |
| A51-5 | INFO | working tree: `0051-qa.md`, `0051-appsec.md`, `0051-folds.md` | The round 2 reports and S51-4 are uncommitted. Committing them moves the head, so the reports will name an older one, and AC-15 asks for the check on the PR head | Make one document-only commit, show that `git diff --name-only d7cb497 <new head>` lists only `docs/kanit/0051-*.md` and the plan, and wait for CI on that head. Tell the CEO, who decides this merge anyway |

## Triage

| Item | Decision | Reason |
|---|---|---|
| A51-1, A51-2, A51-3 | real | Each shows in the files named above |
| A51-4, A51-5 | real, minor | Record keeping |
| S51-1 | stays LOW, deferred | An interrupted `signed-deploy` can later read as used. No deploy right is gained, and the output says the use does not prove a deploy |
| S51-4 | stays LOW, deferred | `harness/README.md:312` can mislead in that same rare case. Its follow-up is broken: A51-1 |
| S51-3, look-alike letters | stays INFO, accepted | The CEO signs the whole package text |
| Fold S51-3 widens the digest pattern of 7.2 | noise | It only refuses more, and the one accepted form is unchanged |
| FL51-1 came in with the engineer's commit | noise | Two added environment lines, no assertion changed, later confirmed against the QA report. Who wrote it cannot be proven from git |
| Extra `.yml matches` lines in the AC-7 break runs | noise | QA reproduced them as an editing slip; the required `FAIL` lines are present |

No security finding was closed as noise. No finding is a stop under `CLAUDE.md`.

## Scorecard

| Item | Value |
|---|---|
| Pre-signature gate rounds | 3 |
| Spec changes after signature | 0 |
| Fix rounds | 1 (`d196130`) |
| QA findings | 4 LOW, all closed |
| Appsec findings | 4: S51-2 fixed, S51-3 partly fixed, S51-1 and S51-4 open |
| Audit findings | 5 real (3 LOW, 2 INFO) |
| Folds | 7 |
| Regressions | none seen; full check pending |
| Escaped defects | none known |
| Tokens | not measured; the closing audit takes them from `usage-report.js` |

Resource note: `git worktree list` shows dozens of old worktrees from finished specs. Cleaning them up is a separate job and needs the CEO's approval.

## Not run / not proven
- `sh harness/test/guard.sh`: started, result not seen. It went to the background after 180 s and may still be running, as may a `sleep` I used to wait for it. It is the last item a fresh instance needs, or CI on this head.
- `sh harness/test/lint-rules.sh`: not run. The call was refused as the 80% budget warning and I did not repeat it.
- `run.sh`, `host-gate.sh`, `agency.sh`, the full check and CI on `d7cb497`: not run and not looked up. The green CI on `37de1fc` is from the brief and does not cover this head.
- The break runs of AC-3 and AC-7: not repeated, because they need files to be written.
- The changed-copy check of section 10 step 4: not run, for the same reason (A51-2).
- A real crash between mark and removal, and the 20-run timing case: not run.
- Authorship of folds and the models used by the gate units: not provable from files.

## For the next instance
Needed: the `guard.sh` and `lint-rules.sh` summary lines, the CI result on the final head, and a check that A51-1 to A51-5 are closed. Redirect both suites to a scratchpad log and run them in the background from the start; `guard.sh` takes more than 3 minutes.
