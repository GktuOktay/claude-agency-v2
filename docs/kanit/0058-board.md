# Spec 0058: Architecture board opinion (before signature, round 1)

Date: 2026-12-25. Verdict: **CONDITIONAL APPROVE** (BRD-01 and BRD-02 folded into the text). No new technology or dependency (GitHub Actions is already `benimse` in `STACK.md`; no `STACK.md` change). Read: the spec, `harness/bin/check`, `check.yml`, `0058-notes.md`. Times are estimates from the 7.1 seconds; nothing was run.

## Options considered
| Option | Result |
|---|---|
| Native `concurrency` | Already used. It cancels runs of one group; it cannot prove an equal tree passed. Not a substitute. |
| Parallel parts only | Simplest, safe fallback. Three waits of about 5 to 6 min (15 to 18 min). |
| Parts plus reuse by tree (spec) | Two waits, about 12 to 14 min: about 3 to 5 min better than parts only. Chosen, meets REQ-4, needs BRD-02. |
| Job-level reuse (first job, parts skipped) | No: skipped checks break rule 4, and the early window is real (notes, `guard.js`). |
| `actions/cache` marker keyed by tree | No: one more action, and `test`/`main` runs are not expected to see a `dev` cache (GitHub cache scoping, not verified here). |

Guard suite alone (289 s): worth it. Serial is about 12 min, three parts about 5 min, two parts about 7 min. A fourth part gains nothing. Parts 2 and 3 have about 60 s of room; the next gain is splitting `guard.sh` (new spec, no test removed).

7 days: sound as a starting value; it bounds date and image drift and a miss only costs a full run. One page: see BRD-01.

## Findings
**BRD-01 MEDIUM. The one-page rule switches reuse off without need.** With more than 100 green `dev` push runs in 7 days, `total_count > 100` makes every `test` and `main` run full. It buys no safety: a cut list can only lose a match, never make one. Correction: 7.2 step 4: "`workflow_runs` is an array; else `full`. Only this first page is searched." AC-6: drop the three `total_count` cases; AC-5: add "a match with `total_count` 101 prints its id".

**BRD-02 MEDIUM. A late `main` -> `dev` sync costs more than reuse saves.** `main` differed in 4 of the last 6 deliveries (notes). Under 7.4 (c) the sync starts at promotion time: a PR run plus a `dev` push run, about 10 to 12 min, to save about 3 to 5. Correction: append to 7.4 (c): "Open that `main`->`dev` PR right after any merge into `main` that `dev` lacks, not at promotion time." Add to section 6 a row "Parallel parts only | no | three waits instead of two".

**BRD-03 LOW. Step classes are spread over two tables and a third list.** `suite_of`, the new part table and the "always on reuse" set differ (`desk parity` is in `suite_of` but always runs on reuse). The spec does not say what a later step outside `suite_of` does under `--reused`. Correction to 7.1: "One table in `check` gives each label `1`, `2`, `3` or `always` (part 3, also under `--reused`); a new suite goes to the part with the smallest total." With it, the split by label is maintainable: a missing row fails loudly (AC-2).

**BRD-04 INFO. Cost of a new suite.** As today: step line, `suite_of` row, `shell syntax` list, the pinned list in `check-fast.sh`, README fast map. New: one part row. No workflow change while there are three parts.

**BRD-05 INFO. R-5** runs `ci-reuse.test.js` under the label `check --fast tests`. Acceptable; a comment in `check-fast.sh` should say so.

## ADR
Not needed. No data model, contract, authentication or storage decision, and one revert undoes it (section 10). The durable record is section 6 and TST-10. Text for section 6: "No ADR: one revert undoes this; the evidence rule is TST-10." Write one if reuse is later extended (other repositories, or lanes skipping `test`).
