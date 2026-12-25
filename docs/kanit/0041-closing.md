# Closing audit: spec 0041 (data, cache, release and server rules), Lane 3

Delivery: merged into `main` by PR 133 (42ab360) on 2026-12-24. Recommendations only; this file blocks nothing.

Sources: the `usage-report.js --job 0041` output passed by the main session (45 agent rows, 30 skipped), `0041-quality.md` (new findings and section 7), `0041-folds.md`, and process facts passed by the main session (marked "reported"). No scorecard was passed. "(guess)" marks a reading that no source states. "not measured" marks a figure no source holds.

## Staffing

Agents per unit type: general-purpose 13, business-analyst 8, node-engineer 6, appsec 5, delivery-manager 3, spec-critic 2, qa-engineer 2, polyglot-engineer 2, architecture-board 1, internal-auditor 1, quality-office 1, scout 1. Total 45.

- Missing unit: none seen.
- Surplus: one `delivery-manager` and one `polyglot-engineer` run show 0 calls and no model. 13 `general-purpose` runs are not a company unit: 11 have 3 calls each (guess: eval trials), 2 have 17 and 12 calls and their task is not in the report.
- `database-engineer`, the unit this spec adds, has no run. It is still untried (`0041-folds.md`, QO41-3).

## Performance

| Unit | Runs | Calls | Warned | Models (runs) | Lane 3 rule | Fit |
|---|---|---|---|---|---|---|
| business-analyst | 8 | 205 | 1 | opus 2, sonnet 6 | opus | 6 below |
| node-engineer | 6 | 191 | 0 | sonnet 6 | sonnet | fits |
| appsec | 5 | 92 | 0 | opus 5 | opus | fits |
| qa-engineer | 2 | 79 | 0 | opus 2 | sonnet | 2 above |
| spec-critic | 2 | 63 | 0 | opus 1, sonnet 1 | sonnet | 1 above |
| general-purpose | 13 | 62 | 0 | sonnet 12, opus 1 | no line | not judged |
| quality-office | 1 | 43 | 1 | sonnet 1 | sonnet | fits |
| polyglot-engineer | 2 | 40 | 0 | sonnet 1, none 1 | sonnet | fits |
| internal-auditor | 1 | 37 | 0 | opus 1 | opus | fits |
| architecture-board | 1 | 28 | 0 | opus 1 | sonnet | 1 above |
| scout | 1 | 27 | 0 | sonnet 1 | sonnet | fits |
| delivery-manager | 3 | 18 | 0 | sonnet 2, none 1 | sonnet | fits |

Model fit is judged against `.claude/rules/routing.md`, Models. A session `models:` line with a mode can change the expected model; it was not available. The plan named `opus` for two gates (IA41-3). Recommendation 1 of `0040-closing.md` (set the model on each call) applies again.

Brake: ok 43, warned 2, stopped 0.

Rounds and findings:

- Both code-gate rounds were used (reported), with one batched fix round.
- Round 1: one MEDIUM (A41-01, also Q41-1) and several LOWs, fixed in the fix round; Q41-4 stayed open.
- Round 2: fixes confirmed; new A41-08 (LOW) and INFO findings.
- Internal audit: IA41-1 (MEDIUM), closed before the merge.
- Quality office: 5 new, all INFO.
- Open LOWs went to 4 (limit 3); the CEO accepted them with the merge (reported).

Cause of the fix round (`0041-quality.md` section 7): check lines and eval criteria, not code. Some check lines were looser than the signed rule lines, and two wrong answers passed the eval sets in round 1. The same pattern came back in 0044 (reported).

## Token root cause

The four columns of the usage report are added with no price weighting. `cache_read` is counted again on every call.

| Unit type | total tokens |
|---|---|
| business-analyst | 5,308,342 |
| general-purpose | 4,737,188 |
| node-engineer | 4,682,718 |
| qa-engineer | 2,369,235 |
| appsec | 2,346,411 |
| quality-office | 1,444,457 |
| spec-critic | 1,233,837 |
| delivery-manager | 875,864 |
| polyglot-engineer | 666,161 |
| internal-auditor | 541,653 |
| architecture-board | 428,305 |
| scout | 278,448 |
| **Total** | **24,912,619** (638 input, 3,810,950 cache_creation, 20,534,821 cache_read, 566,210 output) |

The main session is not in the report.

Three costliest runs:

1. business-analyst, opus, ok: 2.27M (95 calls; output 77k and cache_creation 192k, both the largest of any run). Cause (guess): a long spec written and rewritten over many calls. Cut: edits by section, a fresh instance with an excerpt for later changes.
2. qa-engineer, opus, ok: 1.61M (43 calls; cache_read 1.42M, about 33k per call). Cause (guess): long suite output staying in context. Cut: suite output goes to a scratchpad log; only counts, FAIL and SKIP lines are read.
3. quality-office, sonnet, warned: 1.44M (43 calls; cache_read 1.28M, about 30k per call). Cause (guess): reading the long gate reports (about 54 KB for QA and AppSec, `0041-quality.md` section 7). Cut: recommendation 5 of `0040-closing.md` (one findings table).

Also: the 11 three-call `general-purpose` runs sum to 2.49M, of which 877k is cache_creation and about 4k is output. Cause: each starts a fresh context of about 80k. What fills it is not in the data (guess: rules and instruction files). Cut: after a fix, re-run only the affected trials (done in the fix round for Q41-5).

Files read in full more than once: not measurable. The report holds no file data.

Avoidable cost (tokens not measured):

- Separate `-r2` report files broke the signed closed file list; their text was moved into the signed report files (IA41-1, commit 482a18d). This was the main session's mistake (reported). The rule existed, so no CEO decision is needed.
- A push cancels the running CI check; no head was green while gates and audit ran. Pushes were then collected (reported).
- Guard refusals cost evidence again (`0041-quality.md` section 7); see `0040-closing.md`.

## Language

No full scan; breaches of `writing-standards`, `terse-mode` or `ux-writing` as `file:line`: not measured.

## Open items

| Item | Severity | Where it goes |
|---|---|---|
| PREP-1, PREP-2: standards index lines 3 and 22 | LOW, accepted | a quick spec of its own (IA41-2, QO41-1) |
| Q41-4, with QO41-2: REQ-3 fallback text | LOW, accepted | same quick spec, or the next spec that opens `routing.md` |
| A41-08: one archive and image id for a server build | LOW, accepted | binding fold |
| REL-5 rule line wording (A41-01, A41-09) | INFO; the MEDIUM is fixed | same quick spec; no release package with a server build until then |
| A41-07 to A41-13, Q41-7, Q41-9, Q41-10 | INFO | folds bind; A41-07, Q41-7 and the REL-5 wording need the quick spec |
| Q41-6, Q41-8, QO41-3, QO41-5, IA41-3 to IA41-5 | INFO | as written in `0041-folds.md` |
| QO41-4: lawyer question on retention and backups | INFO | before the first project that stores personal data relies on these rules |

Open LOWs: 4 (PREP-1, PREP-2, Q41-4, A41-08). Open MEDIUM or higher: 0. AC-13, the installer trial, was run by the CEO before the merge: 6 of 6 and 4 of 4 files (reported). It is again a criterion only the CEO could prove: recommendation 2 of `0040-closing.md`.

## Recommendations

The recommendations of `0040-closing.md` stand and are not repeated.

1. In the `spec-critic` playbook (`.claude/skills/`), compare each check line with its signed rule line (not looser), and each rule that names a command's output with the code. Evidence: A41-01 and the fix round; the pattern came back in 0044. Expected effect: fewer second gate rounds (guess).
2. In `templates/spec-tam.md`, require for each new eval case one hand-made wrong answer that must fail. Evidence: two wrong answers passed in round 1. Expected effect: weak criteria found before the gates.
3. In `templates/spec-tam.md`, write work-packet rows for reports as `<NNNN>-*.md`, or state that later rounds are appended. Evidence: IA41-1. Expected effect: no file outside the closed list.
4. In `CLAUDE.md` (Uncertainty, folds after signature), give each open LOW one desk issue with an owner. Evidence: QO41-1, no carrier for the open items. Expected effect: carried items are not lost.
5. In the `delivery-management` playbook, collect report commits and push once before the gates, then read CI before the audit. Evidence: CI cancelled by a push, no green head during gates and audit. Expected effect: the audit reads a finished check.
