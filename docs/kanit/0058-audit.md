# 0058 internal audit report

Spec: 0058
Gate: internal-auditor
Round: 1
Head: e278523b80970024794d9a27040c024ab639adec
Verdict: pass
Open findings: 8
Result: CLEAN on the files; the gate is not clean until CI is read (TST-10). `CHECK_PENDING: 8468e389563894a926b2a92313285cc78a247781`; the run on the final head is also still to be read.

Code head: 8468e389563894a926b2a92313285cc78a247781. After it come only `docs/kanit/0058-{appsec,folds,qa}.md` and `plans/0058-plan.md` (checked with `git diff --stat`).
Base: c30c5a0fecb9ea20ce1c810bd3ad6f52d7095bf1, equal to the merge base with `origin/dev`.
Open: 0 CRITICAL, 0 HIGH, 0 MEDIUM, 2 LOW, 6 INFO. All eight were raised by earlier gates and recorded as accepted residual risk. This audit adds none.

## Needs attention from the main session

1. **The pending CI run may be cancelled.** The main checkout's `origin/spec/0058-delivery` ref already points at e278523, so the final head appears to be pushed. `check.yml` has `cancel-in-progress: true` per ref, so that push can cancel run 51832611012 (8468e38) if it was still running. Under TST-10 a cancelled run voids the pass that rests on it. In that case, read the `pull_request` run on the final head and record run id, head and line. I did not read any run.
2. **I did not verify the signature cryptographically.** The hash matches (see the table). My two `approval.js verify` calls printed `NOT APPROVED: no approval record`. I had left out the approvals directory and public key arguments that the script needs, so this output says nothing about the signature. The guard refused the command I used to look up those arguments, and I stopped there. The signature rests on your own run (APPROVED, 8d8746183715).

## Criteria and evidence

"Own run" means I ran it in this audit on the worktree at e278523.

| AC / area | Evidence | Status |
|---|---|---|
| Signature text | sha256 of the spec in the worktree and in the main checkout is identical: `8d8746183715253376452d21dab9dc9c40ad32e82df7003fe44d3fd59459095d` | hash matches; signature not verified by me |
| AC-1 | Own run of `check-fast.sh`: exact steps per part, union equals plain `check`, no label twice. Code read: `part_of` covers all 20 step labels, timing step last | proven |
| AC-2, AC-3, AC-4 | Same run, including the QA-02 case (failing `rev-parse`) | proven |
| AC-5, AC-6 | Own run of `ci-reuse.test.js`; code read against 7.2, steps 1 to 5 | proven |
| AC-7 | Own `cmp` of spec lines 89 to 164 with `check.yml`: identical. Lint `CI workflows` ok; matrix case ok | proven |
| AC-8 | Own run: 3 passing and 4 failing cases | proven |
| AC-9 | Own numstat: 2/2, 2/2, 1/1, 3/1, 1/1, 8/1. `routing.md` 14965 to 14968 bytes. Texts of 7.4 and 7.5 read in the diff. Lint `index-budget` and `texts-0004` ok; `site map data is current` | proven |
| AC-10 | Own numstat: `check-fast.sh` 80/0, `ci-reuse.test.js` 203/0, `guard.sh` 49/0; no other file under `harness/test` | proven |
| AC-11 | Run 51828072622 on 04194bd, read by the main session: success, `CHECK GREEN (full)`. Job times are in the QA report | proven for 04194bd only; pending for the code head and the final head |
| AC-12 | Own run of QA's extracted block, with `guard.js` equal to the head (`cmp`): 20 rows, 15 denied and 5 without output, matching the criterion one by one. QA's log on the old guard: 11 rows fail, both gap cases among them | proven for the block; the full `guard.sh` waits for CI |
| Changed files | All are in `Unlocks:` or the packets, except `plans/0058-plan.md` (the usual plan file) and the move of 0052 | in order |
| Deletions | `--no-renames` shows one `D`: `specs/active/0052-...`, with the same blob added in `specs/done/`. No `D` under `harness/`; no mode change, symlink or submodule | clean |
| 0052 housekeeping | bcce849 is an ancestor of `origin/main`; the content is unchanged | in order |
| Delta 1 | Section 5 diff read: AC-10 gains `guard.sh` and keeps "0 deleted lines"; AC-12 is new; the other criteria are unchanged. REQ-9 is new. R-1 to R-6 moved to the notes unchanged | nothing loosened |
| Delta order | The delta text (cd1d939, 21:33) precedes the guard code (8468e38, 21:55) | in order; the time of signing was not checked |
| Guard change | Only `prChecks`, the new `rollupWords` and two comments, as 7.6 and section 13 allow | matches the spec |
| Secrets, home path, user name | Pattern search over the 0058 documents, plan, active spec, workflow, new script and its test: no hit. I read the other harness and process diffs | clean |
| Dependencies | None added; Node built-ins only | clean |

## Commands run

| Command | Exit | Summary line |
|---|---|---|
| `node harness/test/ci-reuse.test.js` | 0 | `CI-REUSE TESTS GREEN: 61 passed, 0 failed` |
| `sh harness/test/check-fast.sh` | 0 | `CHECK-FAST TESTS GREEN: 156 passed, 0 failed` |
| QA's `qa-block.sh` (AC-12 block of `guard.sh`) | 0 | `GUARD TESTS GREEN: 28 passed, 0 failed` |
| `node harness/bin/lint.js` | 0 | `LINT GREEN: 103 ok, 0 failed` |
| `node harness/bin/site-data.js --check` | 0 | `site map data is current` |

FAIL: none. SKIP: none. One lint warning, `fixture-sanitized` (`harness/test/fixtures/pretooluse-main.json` is missing); this delivery does not touch it. Output was read in the session; I wrote no log file. The worktree is clean after the runs.

## Findings and triage

| Id | Severity | file:line | Finding | Triage and reason | Action |
|---|---|---|---|---|---|
| S-10 | LOW | `harness/guard.js:31-32` | `gh` output above Node's 1 MiB default counts as a failed lookup, so a merge into `dev` or `test` may pass unjudged | Real, defer. By `appsec`'s estimate it needs about 2,000 checks (this repository has 4 to 8), and `main` still asks. Which branch Node takes is unverified | Add `ENOBUFS` in the later spec named in the fold |
| QA-04 | LOW | `harness/test/guard.sh`, AC-12 block | Three parts of 7.6 have no test that bites | Real, defer. The code behaves as 7.6 says, and QA showed the gaps by mutation | Add the rows named in the fold in a later delivery |
| QA-03 | INFO | `.github/workflows/check.yml` | 6:26 against a target of 5 to 6 minutes | Real, accepted. AC-11 calls a missed target a finding, not a failure | Record the times of the final run too |
| S-08 | INFO | spec, section 8 | Relies on the repository being public | Accepted before signature | Look again if it becomes private |
| D-05 | INFO | `harness/guard.js`, `GOOD_CHECK` | A skipped `check` counts as green | Accepted. Older behavior; the job has `if: always()` | none |
| D-06 | INFO | `harness/guard.js`, `prChecks` | A pull request run not listed yet is unseen | Accepted. Named in section 8; TST-10 covers it by instruction | Main session reads the PR's own run before merging |
| D-07 | INFO | `docs/kanit/0058-notes.md` | Binding rulings R-1 to R-6 stand outside the signed file | Accepted. The text is unchanged | none |
| D-08 | INFO | `harness/guard.js`, `rollupWords` | A renamed `workflowName` switches the missing-`check` rule off | Accepted. Named in R-7 | none |

Closed, and confirmed by me:
- **QA-01 and QA-02:** their cases are in the suites and pass.
- **S-09 (MEDIUM):** closed by the guard code and the AC-12 rows.

I agree with every severity. No security finding was closed as noise.

## Folds

`docs/kanit/0058-folds.md` covers every open finding of both gate reports. Each line has an id, a report path and a section or AC. The folds only add: none removes a criterion, changes the lane or grows `Unlocks:`. Two LOWs are open, within the limit of 3. The file is not on `origin/main`. Its author cannot be told from git, because all commits carry the same name.

## Route to `main`

The PR into `main` goes to the CEO, as the spec says, because the workflow file changes. Two more rule 4 conditions lead there as well: `appsec` has open findings, and commit 020d544 names 0052, which is no longer in `specs/active/`.

## Scorecard

- Spec revisions: 1 delta (two signed texts)
- Fix rounds: 1 (QA-01, QA-02, S-09)
- Delivery findings: 6 (QA-01 to QA-04, S-09, S-10): 3 fixed, 3 accepted or deferred, 0 noise
- Accepted from before signature: 5 INFO (S-08, D-05 to D-08)
- Regressions: none seen in the suites I ran; the full set waits for CI
- Escaped defects: none known. S-09 passed all three pre-signature gates and was found by `appsec` in delivery round 1
- Tokens used: not measured here; belongs in the closing report

Resource notes: no unused dependency and no needless repetition found.

## Not run / not proven

- CI evidence: `CHECK_PENDING: 8468e389563894a926b2a92313285cc78a247781`; the run on e278523b80970024794d9a27040c024ab639adec is also unread.
- Full `harness/bin/check` and full `guard.sh`: not run, as briefed.
- Signature: only the hash was compared (point 2 above).
- Mutation tests: not repeated. I read QA's old-guard log and its mutation script; the other mutation results are taken from the QA report.
- Real reuse on GitHub (P-1): can only be seen on the `dev` to `test` PR.
- Refusals: one guard refusal (the lookup of the `verify` arguments), not worked around. The loop hook gave its budget warning once and dropped one read, which I repeated.


## CI record (main session, TST-10)

- Run 51828072622, pull_request, 04194bdfbd93d6f9c709498197e66849b7a02e7d: `CHECK GREEN (full)`, 6:26.
- Run 51832611012, pull_request, 8468e389563894a926b2a92313285cc78a247781: `CHECK GREEN (full)`, 6:16; part (1) 6:08, part (2) 4:30, part (3) 3:44, check 0:05, each success. It was not cancelled.
- The run on the final head is read before each merge and named in the pull request.
