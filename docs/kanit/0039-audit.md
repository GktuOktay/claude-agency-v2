# Audit report: spec 0039, Round 1. Verdict: CLEAN

- Spec: 0039 (standards skills, Lane 2)
- Gate: internal-auditor
- Round: 1
- Head: 1e3feafbfe299c4619ffcff0bbfabb7b00b25474 (branch spec/0039-standards-skills)
- Verdict: CLEAN (no finding above INFO; 4 INFO items, none blocking)
- Open findings: 0 above INFO. INFO: QA-3, QA-4, QA-6, QA-7 (all re-triaged below) and AUD-1.

Evidence, all taken in this session on head 1e3feaf in the w39 worktree:
- `node harness/approval.js verify specs/active/0039-standards-skills.md <approvals dir> harness/keys/ceo.pub.pem` printed APPROVED.
- `node harness/bin/lint.js` printed `ok    index-budget: descriptions at most 200 characters, session files within budget` and `LINT GREEN: 90 ok, 0 failed`. The one WARN is the pre-existing `fixture-sanitized ... pretooluse-main.json is missing` and is not from 0039.
- `node harness/bin/site-data.js --check` printed `site map data is current`.
- `git -c core.quotePath=true diff --raw --no-renames fdba4ef..HEAD` lists 22 paths and no quoted path. Modes are 100644 only, with no 120000 or 160000.
- I did not run the full check. QA ran it at 755e05c and got CHECK GREEN (full). CI re-runs it on the PR head.

## Checks

| Check | Result |
|---|---|
| Signature | APPROVED. |
| Files vs Unlocks and work packets | All 22 paths match. Nine new `refs/` files, four `SKILL.md` (M), four evals, `site/index.html`, and the spec are in Unlocks. `docs/scout/0039-sources.md`, `docs/kanit/0039-notes.md`, `0039-gates-r1.md`, `0039-qa.md` and `0039-trials.md` are in the work-packet files (F1-T1, F2-T1). Nothing is outside the plan. |
| `harness/` and `harness/test/` | The 0039 diff touches neither. CLAUDE.md, `.claude/rules/`, `.claude/agents/` and STACK.md are unchanged. |
| Lines lost | `--numstat` for skills, evals and site shows 0 deleted lines everywhere except `site/index.html` (1 added, 1 deleted). That is the `site-data.js --write` data line, and `--check` is current. Each `SKILL.md` gains exactly 1 line. Existing eval cases are untouched. |
| Constitution scan | No test was weakened, deleted or skipped. No secret or home path appears in the added files. No dependency, tool or hook was added. The reference files are instruction text only. |
| Untracked `plans/0039-plan.md` | It is not in the commit. It is listed in the F2-T1 work-packet files, so it may be committed later. |

## Section 9 trial process
- `git show 465ed8a` changes one line of `evals/qa-verification.md`, the Case 5 Task line. The four `contains`/`excludes` criteria and the pass/fail blocks are unchanged. The diff shows only that line, so no criterion changed.
- The Task fix is one correction, which section 9 allows. The first attempt (FAILED 2/4 at 755e05c) stays in `0039-trials.md`, and there is no second failure.
- I re-graded two outputs from `<scratchpad>/t39/` with `eval.js grade`. `qa5-r2.txt` gave CASE 5 PASSED (4/4) and `sa6.txt` gave CASE 6 PASSED (3/3). Both match the table.
- `0039-trials.md` records that each trial was a fresh sonnet with SKILL.md, one reference file and the Task. I cannot verify the spawning from files. The outputs and the grades are consistent, and the two controls are reported without a threshold, as the spec asks.
- Head moved since 755e05c only by docs and evals. `git diff --raw 755e05c..HEAD` lists three paths: `docs/kanit/0039-qa.md` (A), `docs/kanit/0039-trials.md` (A) and `evals/qa-verification.md` (M, the Case 5 Task line). No skill, ref or site change. The AC-14 full-check evidence at 755e05c therefore still covers the content. CI re-shows it on the PR head.

## Findings

| # | Severity | File:line | Finding | Triage | Reason | Recommended action |
|---|---|---|---|---|---|---|
| QA-3 | INFO | branch base | The branch is stacked on 0037, which is not yet on `origin/main`, so the `origin/main...HEAD` diff of AC-15 also lists 0036/0037 paths. | defer | 0039's own diff from fdba4ef is clean. The spec already says to merge 0037 first. | Merge 0037 before 0039. After that, the exception-1 check must be done on the PR head. The `harness/test/` changes in the stack belong to 0037. |
| QA-4 | INFO | `docs/kanit/0039-qa.md:32` | The AC-14 full-check evidence is for 755e05c, not the PR head. | defer | Later commits are docs and one eval Task line, with no gated path. CI runs full on the PR head. | The main session shows CHECK GREEN (full) from CI on the PR head before it merges. |
| QA-6 | INFO | trials: software-architecture case 4 and application-security case 5 controls | Both controls pass without the reference file, so those two cases show no lift from the files. | defer (accepted, reported) | The spec asks for the controls to be reported with no threshold. The cases still guard the format and the stop lines. | None. Keep this wording in the delivery record. |
| QA-7 | INFO (QA called it INFO; I confirm) | spec AC-13 | The criterion was provable only by a CEO-terminal run, which routing calls a spec defect. | real, process defect, not a delivery defect | The guard refused the agent run in auto mode and the refusal was not worked around. The evidence still exists: the CEO ran it, and QA opened all nine files and compared each with `cmp`, exit 0. The signed criterion is met. The spec is signed and cannot be edited, so a fold would only record it. No security or data impact. The text is instruction-only (section 8, no sensitive area). INFO fits, since MEDIUM would mean an open risk and none is open. | Do not change the signed spec. Record it as a lesson in the delivery record. Recommend `spec-critic` flag a criterion that needs an install run or a CEO-terminal run. A future AC-13 should use a read-only agent-runnable form, such as a static check that `install-global.sh` links each skill folder whole and a `refs/` listing. No code action. |
| AUD-1 | INFO | `docs/kanit/0039-trials.md` | AC-12 says the trials file holds head, output and grade. The first eight outputs are cited by scratchpad file name only (`<scratchpad>/t39/*.txt`); only case 5 attempt 2 is quoted verbatim. | defer | The scratchpad is not in git and may be cleaned up. The grade lines are in the file, and I re-graded two outputs from the scratchpad successfully. The failed trial and the rerun are quoted in full. | Optional fold in `docs/kanit/0039-folds.md`, or copy the eight outputs into the trials file. It does not block. |

No fold file exists, and none is needed: no 7.5 clause was dropped (all nine sources are confirmed) and nothing grows Unlocks, changes the lane or loosens a criterion. No security finding was raised.

## Scorecard
- Spec revisions after signature: 0. Fix rounds: 1 (QA-5, a Task wording fix, one commit).
- Findings: 0 real above INFO. QA-7 real as a process defect (INFO). 0 noise. 4 deferred INFO (QA-3, QA-4, QA-6, AUD-1). Regression: none seen. Escaped defects: none seen.
- Criteria: AC-1 to AC-13 and AC-15 passed on QA's evidence, with spot checks by me (trial grades, lint, site map, diff scope, signature). AC-14 was shown at 755e05c and is open for CI on the PR head.
- Tokens: about 22 tool calls of the 35 budget.

## Resource notes
- Four skills gain one line each and nine `refs/` files are on demand, so session index cost is unchanged (`index-budget` ok).
- The reference files total about 25 KB, and each file is at most 3,786 bytes, under the 5,000 cap.
- The trial controls cost two extra calls and show no lift for those cases (QA-6).
