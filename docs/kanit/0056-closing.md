# Closing audit: spec 0056 (adopt an existing repository), Lane 3

Delivery: PR 167, merge b8f5e35 on `main`. Recommendations only; this file blocks nothing.
Sources: the output of `usage-report.js --job 0056` (25 agent rows, 30 skipped), `docs/kanit/0056-{audit,teslim,folds}.md`, and facts reported by the main session.
The usage report has no agent description, so the purpose, packet and round of a run are not known and are not guessed.

## Staffing

- Runs: appsec 6, business-analyst 5, qa-engineer 4, devops-sre 2, spec-critic 2, Explore 2, architecture-board, internal-auditor, quality-office and general-purpose 1 each (25).
- Missing unit: none shown.
- The report has no engineer row and no delivery-manager row. Which run wrote the delivered text cannot be told from it.

Models against the Lane 3 rule (opus for software-architect, business-analyst, appsec, internal-auditor; sonnet for the others):

| Unit | Runs on opus / sonnet | Fits |
|---|---|---|
| appsec | 5 / 1 | no, 1 run (19 calls, 652,426 tokens) |
| business-analyst | 4 / 1 | no, 1 run (44 calls, 910,822 tokens) |
| internal-auditor | 1 / 0 | yes |
| software-architect | no run | not applicable |
| qa-engineer, spec-critic, architecture-board, devops-sre, quality-office | 0 / 10 | yes |
| Explore, general-purpose | 0 / 3 | the rule names no model for them beyond `haiku` or `Explore` for listings |

The cause of the two mismatches is not in the inputs.

## Performance

Tokens = `input` + `cache_creation` + `cache_read` + `output`, not price weighted. The main session is not in the report.

| Unit | Runs | Calls | Tokens | Share | Warned runs |
|---|---|---|---|---|---|
| qa-engineer | 4 | 156 | 4,528,214 | 26.6% | 2 |
| business-analyst | 5 | 191 | 3,851,056 | 22.6% | 3 |
| appsec | 6 | 148 | 3,224,875 | 18.9% | 3 |
| spec-critic | 2 | 64 | 1,331,382 | 7.8% | 2 |
| devops-sre | 2 | 69 | 1,143,848 | 6.7% | 0 |
| Explore | 2 | 27 | 896,794 | 5.3% | 1 |
| quality-office | 1 | 33 | 880,223 | 5.2% | 1 |
| architecture-board | 1 | 23 | 550,269 | 3.2% | 1 |
| internal-auditor | 1 | 48 | 474,857 | 2.8% | 1 |
| general-purpose | 1 | 2 | 172,282 | 1.0% | 0 |
| **Total** | **25** | **761** | **17,053,800** | 100% | **14** (0 stopped) |

Rounds (`0056-audit.md`, Scorecard): 2 signed revisions (delta 1 after appsec findings), 1 fix round on the text, QA 3 rounds plus a confirmation pass, appsec 2, internal audit 1. Regressions 0, escaped defects none known.
Open: 4 LOW (QA-6, QA-7, S-13, S-14), accepted by the CEO on 2026-12-26 at the merge into `main`; 3 INFO (QA-4, QA-5, QA-8).

Cost against findings:

- **appsec:** justified. Its findings led to delta 1; S-13 and S-14 are its own.
- **internal-auditor:** justified. 5 new findings, 0 noise, at 2.8%.
- **qa-engineer:** higher than the text justified. QA-0, QA-9 and QA-10 came from stacking the branch on the undelivered 0055, not from the 0056 text. Round 3 failed only on AC-7 for that reason. The token cost of that share cannot be separated.
- **quality-office:** 880,223 tokens. `0056-teslim.md` shows no new defect in the delivered text; it adds the deviation from the card. The lane requires the gate, so this one job is no basis for a change.
- **Explore, general-purpose, devops-sre:** 2,212,924 tokens in 5 runs, not gates; purpose unknown, so not judged.
- **spec-critic, architecture-board:** finding counts are not in the inputs: insufficient data.
- **business-analyst:** a maker, so finding counts do not measure it; 3 of 5 runs were warned.

No trend is claimed: these are the figures of one job.

## Token root cause

`cache_read` is about 84% of the total. The three costliest runs:

| Run | Tokens | Calls | Evidence of cause | Cut |
|---|---|---|---|---|
| qa-engineer (sonnet) | 2,285,637 | 43 | 2,147,435 of it is `cache_read`; content of the calls not shown | check the branch scope before QA starts (recommendation 1) |
| business-analyst (opus) | 1,658,280 | 63 | warned; the most calls of any run | brief by section ids and excerpts, as `routing.md` Briefs asks |
| qa-engineer (sonnet) | 1,309,823 | 52 | warned; 178,603 `cache_creation` | a re-check reads the diff and the fold table only |

The cause inside each run cannot be measured, so the second and third cuts hold only if the run did read more than its brief needed.
Files read in full more than once: not measurable (the report has no file data).

## Language

No scan was made; `file:line` breaches: not measured.

## Recommendations (the CEO decides)

1. **Before the first QA round, compare the changed files of the branch with the packet files, and take out any other spec's commits.** Evidence: QA-0, QA-9, QA-10; a third QA round and a confirmation pass. The same pattern is noted for 0057 in `0056-audit.md`. Expected effect: no QA round spent on branch contents.
2. **Pass the model on every Lane 3 appsec and business-analyst call.** Evidence: 1 run of each on sonnet. Expected effect: the lane rule is met; this is a tier up for those runs, not a saving.
3. **One small spec before the first real adoption, adding QA-6, QA-7, S-13 and S-14 to `adopt.md`** (already recommended to the CEO). Evidence: `0056-folds.md`: a fold reaches an adoption run only if copied into the briefs by hand; `0056-audit.md`: 7 bytes left under the AC-1 size limit, so the spec must also make room. Expected effect: the four LOWs close without manual copying.

Still applies, not new: recommendation 3 of `docs/kanit/0058-closing.md` (an agent description column in `usage-report.js`). Without it, the costliest runs of this job again cannot be tied to work.
