# Closing audit: spec 0044 (UI, mobile and web rules; `graphic-designer`), Lane 3

Delivery: merged into `main` by PR 136 (ab7ab52) on 2026-12-24. Recommendations only; this file blocks nothing.

Sources: the `usage-report.js --job 0044` output passed by the main session (28 agent rows, 30 skipped), `0044-quality.md` (new findings and section 7), `0044-folds.md`, and process facts passed by the main session (marked "reported"). No scorecard was passed. "(guess)" marks a reading that no source states. "not measured" marks a figure no source holds.

## Staffing

Agents per unit type: general-purpose 10, node-engineer 6, business-analyst 3, appsec 2, polyglot-engineer 2, qa-engineer 2, delivery-manager 1, internal-auditor 1, quality-office 1. Total 28.

- Missing unit: none seen.
- Surplus: one `polyglot-engineer` run shows 0 calls and no model. The 10 `general-purpose` runs are not a company unit; each has 3 calls (guess: eval trials).
- No `spec-critic` or `architecture-board` run appears under job 0044; whether they are among the 30 skipped rows is not in the data.
- `graphic-designer`, the unit this spec adds, has no run under its own type.

## Performance

| Unit | Runs | Calls | Warned | Models (runs) | Lane 3 rule | Fit |
|---|---|---|---|---|---|---|
| node-engineer | 6 | 184 | 0 | sonnet 5, haiku 1 | sonnet | 1 below |
| business-analyst | 3 | 82 | 0 | sonnet 2, opus 1 | opus | 2 below |
| qa-engineer | 2 | 70 | 0 | sonnet 2 | sonnet | fits |
| appsec | 2 | 65 | 0 | opus 2 | opus | fits |
| polyglot-engineer | 2 | 37 | 0 | sonnet 1, none 1 | sonnet | fits |
| internal-auditor | 1 | 37 | 0 | opus 1 | opus | fits |
| general-purpose | 10 | 30 | 0 | sonnet 10 | no line | not judged |
| quality-office | 1 | 19 | 0 | sonnet 1 | sonnet | fits |
| delivery-manager | 1 | 8 | 0 | sonnet 1 | sonnet | fits |

Model fit is judged against `.claude/rules/routing.md`, Models; a session `models:` mode can change the expected model and was not available. Recommendation 1 of `0040-closing.md` applies again.

Brake: ok 28, warned 0, stopped 0.

Rounds and findings:

- Both code-gate rounds were used (reported). Round 1: three MEDIUMs (A44-01/Q44-1, Q44-2, Q44-3), check lines weaker than their rules, fixed in one batch. Round 2: both gates passed.
- Internal audit: IA44-1 (LOW), missed by both gates.
- Quality office: QO44-1 to QO44-7, all INFO.
- Open after the chain: MEDIUM or higher 0, LOW 6, INFO 13 (`0044-folds.md`). The CEO accepted the six LOWs with the merge (reported).
- Three fix wordings of the main session had gaps that the engineer and the analyst found and closed (reported).
- Work started on the green 0041 branch without waiting for `main`: waiting time saved (not measured), one repeated file list (reported).

## Token root cause

The four columns of the usage report are added with no price weighting. `cache_read` is counted again on every call.

| Unit type | total tokens |
|---|---|
| qa-engineer | 3,751,066 |
| node-engineer | 3,184,136 |
| business-analyst | 2,618,452 |
| general-purpose | 2,276,097 |
| appsec | 923,154 |
| polyglot-engineer | 828,699 |
| internal-auditor | 767,183 |
| quality-office | 686,078 |
| delivery-manager | 184,609 |
| **Total** | **15,219,474** (426 input, 2,145,722 cache_creation, 12,803,473 cache_read, 269,853 output) |

The main session is not in the report.

Three costliest runs:

1. qa-engineer, sonnet, ok: 2.84M (44 calls; cache_read 2.65M, about 60k per call). Cause (guess): long reports and suite output staying in context. Cut: suite output goes to a scratchpad log; only counts, FAIL and SKIP lines are read.
2. business-analyst, opus, ok: 1.15M (34 calls; cache_read 1.06M, about 31k per call). Cause (guess): a long spec read and edited over many calls. Cut: read and edit by section.
3. business-analyst, sonnet, ok: 1.15M (33 calls; cache_read 1.03M, about 31k per call). Cause (guess): as above, on a later pass. Cut: a fresh instance with an excerpt and the fold table.

The 10 three-call `general-purpose` runs: 2.28M, of which 659k cache_creation and about 5k output. Each starts a fresh context (about 51k or 80k cache_creation); what fills it is not in the data (guess: rules and instruction files). Cut: after a fix, re-run only the affected trials.

Files read in full more than once: not measurable. The report holds no file data.

Avoidable cost (tokens not measured): guard refusals cost evidence again, and the two gate reports are about 53 KB for a text-only delivery (`0044-quality.md` section 7); see recommendation 5 of `0040-closing.md`.

## Language

No full scan; breaches of `writing-standards`, `terse-mode` or `ux-writing` as `file:line`: not measured.

## Open items

| Item | Severity | Where it goes |
|---|---|---|
| A44-15, IA44-1 | LOW, accepted | spec 0049, signed 2026-12-24, not yet applied (reported) |
| A44-04 second part, Q44-6, Q44-8, Q44-9 | LOW, accepted | a second follow-up spec (reported) |
| 13 INFO | INFO | as written in `0044-folds.md`, "Open after the quality office" |

The audit's condition: the carrier comes before the first Next.js or Astro job and before the first forged-header test (`0044-folds.md`). AC-13, the installer trial, was run by the CEO before the merge: 4 of 4 and 3 of 3 files (reported). Third spec in a row with a criterion only the CEO could prove: recommendation 2 of `0040-closing.md`.

## Recommendations

Those of `0040-closing.md` and `0041-closing.md` stand and are not repeated; recommendations 1 (check line against rule) and 2 (wrong answer per eval case) of `0041-closing.md` cover this fix round.

1. In the `spec-critic` and `qa-engineer` playbooks (`.claude/skills/`), read each check line against one normal, legitimate use. Evidence: IA44-1, missed by both gates. Expected effect: a check that fails the main use case is found earlier (guess).
2. In `templates/spec-tam.md`, write criteria for index and routing files as "at least". Evidence: 6 open LOWs against a limit of 3, partly because AC-6 and AC-7 froze files that needed one more line. Expected effect: fewer carried LOWs (guess).
3. In `.claude/rules/routing.md` (Fix rounds), have the engineer or analyst check a fix wording of the main session against the finding before applying it. Evidence: three wordings with gaps (reported). Expected effect: a habit that worked here becomes a rule; fewer re-check findings (guess).
