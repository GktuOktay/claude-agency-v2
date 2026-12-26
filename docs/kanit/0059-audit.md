# 0059 internal audit report

Spec: 0059
Gate: internal-auditor
Round: 1
Head: 97dd39bed62ff5c9f0e9e4b543495d36a1623897
Verdict: pass
Open findings: 9
Result: CLEAN on the code. S-02 (MEDIUM) goes to the CEO before `main`.

Code head: 096719e3dbf7f3130434458dbad33e96e7d43414. After it come only `docs/kanit/0059-{appsec,folds,qa,teslim}.md` and `plans/0059-plan.md` (checked with `git diff --stat`).
Base: c11532e09bcd8880113c456406ef09a84d0816a7, equal to the merge base with the local `origin/dev`.
Open: 0 CRITICAL, 0 HIGH, 1 MEDIUM, 2 LOW, 6 INFO. This audit adds three: IA-01 (LOW), IA-02 and IA-03 (INFO).

## Needs attention from the main session

1. **S-02 goes to the CEO before `main`.** No code fix is planned in 0059, so it stays open whatever the round. The signed section 8 calls this risk LOW and names only part of the routes. The CEO should hear the new rating and the four routes, not only "one MEDIUM is open".
2. **The S-02 fold does not reach the agents it binds.** It tells every agent how to run `gh pr merge`, but only the gates read folds files. Until 0060 is on `main`, put the rule into every brief that merges, starting with PR 170: `gh pr merge` alone in its call, from the project folder, with the PR number; no `gh pr update-branch`.
3. **CI must be read again on the final head.** PR 170 still points at 096719e. Pushing the document commits makes a new head, and AC-13 asks for CI on the head of the pull request.
4. **The PR body is out of date.** It says the gates have not run and CI is open. Correct it with the push.

## Signature and scope

| Check | Evidence | Status |
|---|---|---|
| Signature | Own run in the main checkout, `node harness/approval.js verify <spec> approvals harness/keys/ceo.pub.pem`: `APPROVED`, exit 0 | valid |
| Spec text | sha256 `19ce2417553dc1acb552bbe6d3afe725cc3141b0fe402f8921dc2a30bd85f248` in the main checkout and at 834304e; `cmp` with the worktree copy: identical | unchanged |
| Changed files | 12 files of `Unlocks:`, the spec, the plan, `docs/kanit/0059-*`, and the move of 0057 with the same blob (26e0536) | in order |
| Packets | bf043cc, 4b22626 and 43c2cdb each touch only the files of their own packet | in order |
| Commit subjects | All 10 name 0059 | in order |
| Deletions | One `D`: `specs/active/0057-...`, added unchanged in `specs/done/`. None under `harness/`; no mode change, symlink or submodule | clean |
| `.github/workflows/`, `approvals/` | No change | clean |
| Secrets, home path, user name | Pattern search over all added lines up to 97dd39b: no hit | clean |
| Dependencies | None added | clean |

## Criteria and evidence

"Own run" means I ran it in this audit in the delivery worktree, whose code files equal 096719e.

| AC | Evidence | Status |
|---|---|---|
| AC-1 | Code read. `appsec`'s log on this head: 8 rows ok. Engineer's log on the base guard: the 6 rows for the checks query fail; the 2 base-query rows pass, as the criterion expects | proven |
| AC-2 | Own numstat: `guard.sh` 51/3, `usage.test.js` 49/0, `tools.sh` 3/0, `guard.js` 1/0. Diff read: the three removed lines go from `allow` to `ask`. Log: 5595 passed, 0 failed (baseline 5576) | proven |
| AC-3 | Log: 7 rows and 4 break cases ok. Helper read: a crash of the copied guard gives `error(rc=...)`, never `allow`, and the replacement count must be 1. A break case cannot pass by accident | proven |
| AC-4 | CEO's run on cd40776, relayed. I read the changed words of the six text files against 7.2: they match | proven, see below |
| AC-5 | CEO's run, relayed. Own plain `grep -Fc` for each of the four phrases: 0, 0, 0, 0 | proven |
| AC-6 | Own numstat: 6/5, 3/3, 4/4, 1/0, 2/1, 1/1 | proven |
| AC-7 | Own `wc -c`: 13150 (limit 13312) | proven |
| AC-8 | Own run, patterns taken from the delivered file: Rails 1 and 0; XML 1, 1, 0 | proven |
| AC-9 | Own run of `usage.test.js`: 8 of 8. Own use of `--desc` on the real 0059 runs: each row has the description, `total` and `skipped` lines do not | proven |
| AC-10 | Own run: old cases pass, no removed line in the file. Byte comparison of old and new output: taken from the QA report | proven |
| AC-11 | Own run of `tools.sh`: both rows ok, 123 passed. Red on the base script: taken from the QA report | proven |
| AC-12 | Own run: 15502 bytes against 15503; lint 106 ok, the three named checks ok | proven |
| AC-13 | File list: own check. CI run 51971893546, read by me: `pull_request`, head 096719e, success; `part (1)` to `part (3)` and `check` each success. The line `CHECK GREEN (full)` was read by the main session, not by me | proven for 096719e; pending for the final head |

**Is the CEO's run enough for AC-4 and AC-5 under constitution rule 2? Yes.**
- The proof was run on the delivered text. Between cd40776 and 096719e only `guard.js`, `guard.sh` and the plan changed (own check).
- My reading and my four searches agree with it and do not depend on it.
- Limit: no file holds the CEO's output, only the statement in the delivery record. That the proof needed his terminal is a spec defect (QA-03), not missing evidence.

## Tests

No test was weakened. The three changed expectations (base lines 42, 2205 and 3003) go from `allow` to `ask`, which is stricter, and two names were changed to say so. No assertion, row or count was removed. Because lines under `harness/test/` change, the PR into `main` goes to the CEO.

One local `check --fast` run ended with `CHECK FAILED`: a tool-watch timing limit (50 ms p95). The PR body names it; the delivery record does not. The full CI run on the same code head is green, so I raise no finding.

## Rulings and process

| Point | Judgement |
|---|---|
| Every failed CI query asks (Type 1) | In order. The decision, its cost and the three changed lines stand in the signed spec (Summary, section 6, Assumptions), so the CEO's signature covers it |
| Edit after a refused Bash edit of `guard.sh` | No finding. The file is in `Unlocks:`, and the Edit tool goes through its own hook. I did not see the refusal text; I rely on `appsec`'s reading of the README rule |
| Main session's cut in the QA report | In order. `diff` with the original shows one changed line: the log path became the bare file name. Result, count and exit code are unchanged, the reason (a personal path) is valid, and the delivery record discloses it |
| Commit trailers | IA-03 below |

## Findings and triage

| Id | Severity | Place | Finding | Triage and reason | Action |
|---|---|---|---|---|---|
| S-02 | MEDIUM | `harness/guard.js:1839`, `:1872-1879`; spec section 8 | Silent merge routes, into `main` too: `gh pr update-branch`; a base change in the same call; a branch switch before a merge without a number; `cd` into another repository or worktree | Real, defer. I agree with MEDIUM. It exists without 0059, and the added line can only add a question. The 0060 draft has criteria for all four routes (its AC-1, AC-3, AC-7) | Tell the CEO before `main`; put the fold's rule into merge briefs; close in 0060 |
| S-01 | LOW | `harness/README.md:275`; spec 7.1 | "`auto` modda ret" is not proven, and G-9 (`:364`) in the same file says the opposite for this class of question | Real, defer. See the next section | None in 0059 |
| IA-01 | LOW | `docs/kanit/0059-teslim.md` | Spec section 13 says the delivery record states which folds of 0052 to 0058 this spec closes. It does not. The old folds files are not edited, so nothing shows that those findings are closed | Real. Documents only, no gate input | Add one list with the finding ids per spec, taken from REQ-4, REQ-5 and `docs/kanit/0059-notes.md`, before `main` |
| IA-02 | INFO | `docs/kanit/0059-folds.md`, S-01 | "The 0060 draft does not contain it yet" is out of date. The draft now refuses the unread-CI question in `auto` and says the README sentence becomes true | Real, harmless | Correct the sentence together with IA-01 |
| IA-03 | INFO | bf043cc, 43c2cdb | The trailer names Opus 5.6. The transcripts show that all three engineers ran on Sonnet 5.6, as planned; only 4b22626 says so | Real, accepted. No signed rule requires the real model, and a rewrite would void every report | From now on, give the trailer in the engineer brief |
| S-03 | INFO | `harness/bin/graph-digest.js:36` | Odd path spellings still count as inside | Accepted. The graph comes from our own tool and the digest stays out of git | none |
| QA-01 | INFO | `harness/bin/graph-digest.js:36-38` | `file:relative.js` keeps `file:` in its label | Accepted. No path leaks | none |
| QA-02 | INFO | `harness/bin/graph-digest.js:36` | `ab:c/d.js` counts as outside | Accepted. Follows 7.4 and fails safe | none |
| QA-03 | INFO | spec, AC-4 and AC-5 | The proof needed the CEO's terminal | Accepted, recorded in the delivery record | none |

No security finding was closed as noise.

## Folds, S-02 and S-01

- `docs/kanit/0059-folds.md` covers every finding of both gate reports. The folds only add: none removes a criterion, changes the lane or grows `Unlocks:`. The higher rating wins for S-02, as `CLAUDE.md` asks. Two LOWs are open, within the limit of 3. No 0059 file is on the local `origin/main`.
- **S-02 needs no fix in 0059.** A code fix is outside the signed scope (section 13) and needs its own signature. What is needed before `main` is the CEO's knowledge of it.
- **The README sentence is acceptable until 0060.** The steps after it are safe in both cases: stop, look, retry once only if everything is green. If it is wrong, a merge with an unread CI state could pass, which is what happens today. It is signed text that AC-4 checks word for word, so a change now would need a new signature. Condition: if 0060 is not signed, correct the sentence in the next spec that opens the README.

## Smallest diff

Yes. The guard change is one line and the digest change is one pattern. The usage report change is one filter, one option and one column. The 19 new guard results are exactly the rows and break cases of 7.1. I found no unrequested option, helper or dependency.

## Commands run

| Command | Result |
|---|---|
| `approval.js verify` with its two arguments | `APPROVED`, exit 0 |
| `node --test harness/test/fixtures/loop/usage.test.js` | tests 8, pass 8, fail 0, skipped 0 |
| `sh harness/test/tools.sh` | `TOOLS TESTS GREEN: 123 passed, 0 failed` |
| `node harness/bin/lint.js` | `LINT GREEN: 106 ok, 0 failed` |
| `node harness/bin/site-data.js --check` | `site map data is current` |
| `gh run view 51971893546` | success on 096719e |

The three suite and lint outputs were read through a filter, so I give their summary lines, not exit codes. FAIL: none. SKIP: none. One lint warning, `fixture-sanitized` (a missing fixture that this delivery does not touch). The worktree is clean after the runs.

## Scorecard

- Spec revisions after signature: 0
- Fix rounds: 0
- Delivery findings: 9. 8 real: 2 to correct in documents (IA-01, IA-02), 2 deferred to 0060 (S-01, S-02), 4 accepted (IA-03, S-03, QA-01, QA-02). 1 spec defect, accepted (QA-03). 0 noise
- Regressions: none seen
- Escaped defects: the too-low rating and incomplete list in section 8 (S-02) passed the pre-signature gates
- Tokens: not totalled here; belongs in the closing report

Resource notes, from `usage-report.js --desc --job 0059`: writing the spec took 8 `business-analyst` runs with 259 calls, against 95 calls for the three engineers. One of those runs was stopped by the call limit and two were warned. This is a point for the closing audit.

## Not run / not proven

- CI on the final head: not there yet. The `CHECK` line of run 51971893546 was not read by me.
- Full `guard.sh` and full `harness/bin/check`: not run by me. I read the `guard.sh` logs of the engineer and `appsec`; `guard.js` and `guard.sh` are the same at both heads.
- The S-02 routes: judged from the code, the gate report and the 0060 draft; I did not run them.
- What `auto` mode does with a guard question: not tested.
- Guard refusals: none in this audit. My first `verify` call failed because I used a wrong script path.
- One `git fetch --dry-run` contacted `origin`; it updates no ref.
