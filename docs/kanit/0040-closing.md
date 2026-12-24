# Closing audit: spec 0040 (engineering units), Lane 3

Delivery: feature PR 127 into `dev`; merged into `main` by PR 129 (3b5e994) on 2026-12-24. Recommendations only; this file blocks nothing.

Sources: the `usage-report.js --job 0040` output passed by the main session (48 agent rows, 30 skipped), `0040-quality.md` (new findings and section 6), `0040-folds.md`, `0040-gates-r1.md` (head), and process facts passed by the main session (marked "reported"). The spec's Scorecard table is empty. "(guess)" marks a reading that no source states. "not measured" marks a figure no source holds.

## Staffing

Agents per unit type: polyglot-engineer 11, business-analyst 10, node-engineer 10, appsec 3, architecture-board 3, delivery-manager 3, qa-engineer 2, spec-critic 2, devops-sre 1, internal-auditor 1, quality-office 1, general-purpose 1. Total 48.

- Missing unit: none seen.
- Surplus: one `general-purpose` run (opus, 25 calls, 1.89M). It is not a company unit, and the report does not say what it did.
- Engineer packets were split between `polyglot-engineer`, which this spec retires, and `node-engineer` (reported: polyglot first, node later).

## Performance

| Unit | Runs | Calls | Warned | Models (runs) | Lane 3 rule | Fit |
|---|---|---|---|---|---|---|
| business-analyst | 10 | 218 | 3 | opus 4, sonnet 5, haiku 1 | opus | 6 below |
| node-engineer | 10 | 286 | 0 | sonnet 10 | sonnet | fits |
| polyglot-engineer | 11 | 162 | 0 | sonnet 11 | sonnet | fits |
| appsec | 3 | 75 | 0 | opus 3 | opus | fits |
| architecture-board | 3 | 63 | 0 | sonnet 2, opus 1 | sonnet | 1 above |
| delivery-manager | 3 | 20 | 0 | sonnet 3 | sonnet | fits |
| qa-engineer | 2 | 113 | 0 | opus 2 | sonnet | 2 above |
| spec-critic | 2 | 63 | 1 | opus 1, sonnet 1 | sonnet | 1 above |
| internal-auditor | 1 | 38 | 0 | opus 1 | opus | fits |
| quality-office | 1 | 31 | 0 | opus 1 | sonnet | 1 above |
| devops-sre | 1 | 13 | 0 | sonnet 1 | sonnet | fits |
| general-purpose | 1 | 25 | 0 | opus 1 | no line | not judged |

Model fit is judged against `.claude/rules/routing.md`, Models, and each unit's frontmatter. A session `models:` line with a mode can change the expected model; it was not available. No gate unit ran below `sonnet`.

Brake: ok 44, warned 4, stopped 0.

Rounds and findings:

| Stage | Result |
|---|---|
| Before signature | 1 round; no CRITICAL or HIGH (`0040-gates-r1.md`) |
| Delta plan | needed a second signature (reported); its cause is not in the files read |
| Code round 1 | AppSec PASS WITH FINDINGS (3 LOW, 10 INFO); QA INCOMPLETE (2 LOW, 4 INFO) |
| Code round 2 (last allowed) | AppSec PASS WITH FINDINGS (8 INFO); QA INCOMPLETE (2 LOW, 2 INFO), AC-12 and AC-13 unproven |
| Internal audit | pass; 13 open (2 LOW, 11 INFO) |
| Quality office | pass; 4 new (1 LOW, 3 INFO); 17 open |

No MEDIUM or higher after signature. Both code-gate rounds were used, with one batched fix round. The quality office counts 20 unique QA and AppSec findings.

## Token root cause

The four columns of the usage report are added with no price weighting. `cache_read` is counted again on every call.

| Unit type | total tokens |
|---|---|
| node-engineer | 5,876,616 |
| business-analyst | 5,735,347 |
| qa-engineer | 4,635,835 |
| polyglot-engineer | 3,747,703 |
| appsec | 2,255,736 |
| general-purpose | 1,887,699 |
| architecture-board | 1,297,732 |
| spec-critic | 1,083,151 |
| quality-office | 941,017 |
| internal-auditor | 926,525 |
| delivery-manager | 706,435 |
| devops-sre | 285,611 |
| **Total** | **29,379,407** (834 input, 3,908,236 cache_creation, 24,857,019 cache_read, 613,318 output) |

The main session is not in the report.

Three costliest runs:

1. qa-engineer, opus, ok: 3.50M (74 calls; cache_read 3.13M, about 42k per call; cache_creation 331k, the largest of any run). Cause (guess): long suite and probe output staying in context. Which round it was is not in the report. Cut: suite output goes to a scratchpad log and only counts, FAIL and SKIP lines are read.
2. business-analyst, opus, ok: 2.21M (67 calls; output 73k, the largest of any run; cache_creation 201k). Cause (guess): a long document written or rewritten. Cut: one findings table (recommendation 5), edits by section instead of full rewrites.
3. general-purpose, opus, ok: 1.89M (25 calls; about 69k cache_read per call). Cause: a large context carried through every call; its task is not in the data. Cut: dispatch a named unit with a brief that lists files and line ranges.

Files read in full more than once: not measurable. The report holds no file data.

Avoidable cost (tokens not measured):

- Guard refusals: QA round 1 lost one event and several mutations, one engineer resent four refused commands, the audit lost three checks (`0040-quality.md` section 6).
- Missed checkpoints: both `check --fast` runs were replaced by full CI runs because of machine load (IA40-1).
- The same findings were kept in five gate reports and the folds file, about 69 KB; the folds needed three updates.
- The three AppSec LOWs led to a fix round, a second round of two gates and another CI run.

## Language

No full scan; breaches of `writing-standards`, `terse-mode` or `ux-writing` as `file:line`: not measured.

## Open items

| Item | Severity | Where it goes |
|---|---|---|
| Q40-1: helper cases for the new stacks | LOW | next spec that unlocks `harness/test/fixtures/agency/helper.js` |
| Q40-2 with A40-06, IA40-3: CEO's search of linked projects (AC-13) | LOW, closed | run twice by the CEO on 2026-12-24 before the merge, same result: 2 project configs, 0 old names, 0 own agent files. Recorded in the PR 129 body and the desk delivery record, not in the folds (already merged) (reported) |
| QO40-1: page badge does not say "untried" | LOW | next spec that unlocks `site/index.html`; no republish before it |
| N-6: was a dialog seen (AC-8) | INFO | CEO's answer |
| A40-09, A40-10, A40-11, A40-07 second point | INFO | next spec that opens those playbooks |
| IA40-2; `loop.sh` empty-input case on macOS | INFO; deferred | next spec that unlocks `guard.sh`; `loop.sh` |
| QO40-2, QO40-3, QO40-4 | INFO | next README edit; next eval-set edit; first port of a system not the CEO's own |

Open LOWs: 2 (Q40-1, QO40-1; limit 3). Open MEDIUM or higher: 0.

## Recommendations

1. Set `model` on every Agent call from the Lane 3 line of `.claude/rules/routing.md`, Models, or change that line to the mix the CEO wants. Evidence: 6 of 10 business-analyst runs were below it and 5 runs of four other units above it. Expected effect: runs match the rule. No CEO decision is needed: the rule stays as written and the main session applies it from now on.
2. Make the `spec-critic` playbook (`.claude/skills/`) compare each criterion's evidence with the deny rules. Evidence: AC-13 and the AC-8 dialog needed the CEO, although `routing.md` Lanes already forbids this; AC-13 was proven before the merge, the AC-8 dialog question has no answer. Expected effect: no criterion that waits on the CEO's terminal or eyes.
3. In `templates/spec-tam.md`, allow a full CI run on the pushed branch as a checkpoint. Evidence: IA40-1, both local checkpoints missed. Expected effect: no untested step when the machine is loaded.
4. Add one fixed list of required lines for every engineer playbook, with an "is it still always loaded?" check, to the `software-architecture` or engineer playbooks. Evidence: three AppSec LOWs and a second gate round. Expected effect: fewer code-gate rounds (guess).
5. In `templates/handoffs.md`, keep one findings table in the folds file with one id per finding, and let reports refer to it. Evidence: about 69 KB for 20 unique findings, some with two ids. Expected effect: shorter reports and fewer fold updates.
