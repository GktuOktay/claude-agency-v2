# 0038 measurement (AC-8, part 1: ceiling)

Counts only; no transcript text. Written by F1-T1.

- `--until`: `2026-12-21T04:00:00Z` (records after it are ignored; the run was made at 2026-12-21T05:20Z).
- Source: `scan()` of `harness/bin/usage-report.js` over this project's transcript directory (all `subagents/agent-*.jsonl`). A call is one distinct `tool_use` block id of the run. 874 runs, `skipped: 30` (broken lines).
- Per type: n runs, median, p95 (nearest rank, `ceil(0.95 x n)`-th value of the sorted call counts), maximum. Types with n < 5 do not enter the rule.

| type | n | median | p95 | max |
|---|---|---|---|---|
| appsec | 105 | 15 | 34 | 50 |
| architecture-board | 24 | 20 | 63 | 64 |
| business-analyst | 157 | 34 | 104 | 169 |
| delivery-manager | 19 | 7 | 44 | 44 |
| devops-sre | 63 | 24 | 60 | 84 |
| Explore | 14 | 2 | 14 | 14 |
| general-purpose | 69 | 7 | 27 | 115 |
| internal-auditor | 30 | 15 | 39 | 42 |
| ops-steward | 12 | 5 | 11 | 11 |
| polyglot-engineer | 118 | 19 | 89 | 134 |
| qa-engineer | 69 | 17 | 55 | 82 |
| quality-office | 16 | 9 | 20 | 20 |
| react-engineer | 6 | 12 | 20 | 20 |
| reader | 65 | 2 | 5 | 9 |
| scout | 6 | 14 | 67 | 67 |
| software-architect | 7 | 38 | 90 | 90 |
| spec-critic | 70 | 23 | 40 | 53 |
| t1-probe | 5 | 2 | 2 | 2 |
| talent-capacity | 5 | 19 | 31 | 31 |

Types with n < 5 (not in the rule): claude-code-guide 4, dotnet-engineer 3, t1-probe-crash 1, tech-comms 1, ux-writer 1, web-fetch 4.

Scope note (fold F-1): runs with zero tool calls are left out of the per-type table. Their n, median, p95 and max are not shown, and they do not enter any figure above.

Drift note (fold F-1): run counts can differ between re-runs with the same `--until`, because live transcripts keep growing. A QA re-run at `--until 2026-12-21T04:00:00Z` gave 905 runs, 48 of them zero-call, against the 874 recorded above. Per-type p95 agree for most types; n differs for a few. The ceiling stays 120 on every reading, because the rule's floor of 120 applies.

## Ceiling (rule of spec 7.1)

Highest p95 among types with n >= 5: 104 (`business-analyst`), rounded up to ten: 110. The floor of the rule is 120 (largest packet of `routing.md`: 8 files x 15). Shipped `CEILING` = max(110, 120) = **120**. This is not above 200, so the brake ships.

Observed: 2 types have past runs above 120 (business-analyst max 169, polyglot-engineer max 134); such a run would be stopped at 120 (plus 10 edits and saving state).

## Live probe (AC-8, spec section 10 step 4)

Setup: the main checkout was switched to commit 3c13e3d (`loop.js` with the brake live) at 2026-12-21T06:50:56Z (T0). Probe run by the main session.

| Step | Call | Result |
|---|---|---|
| (a) | subagent `Read` calls (calls 1-15 of the probe run) | passed |
| (b) | main-session `git status --short` | passed |
| (c) | haiku subagent, description starting `0038`, brief line `Budget: 20 tool calls`, read-only `Read` calls; 21 calls in total | call 16 refused, call 17 (the repeat) passed |
| (d) | `node harness/bin/usage-report.js --job 0038 --until 2026-12-21T07:30:00Z` | row below |

Call 16 was refused with exactly:

```
BUDGET WARNING (16/20 tool calls): finish the current edit and its check, then report done and left. This call was not run; repeat it only if you need it to finish.
```

`usage-report.js` row for the probe run (log: `<scratchpad>/0038-probe-d.log`):

```
aa623c627d6f1890c | general-purpose | 0038 | claude-haiku-5-5 | 22 | brief | 44 | 82235 | 1655671 | 3464 | warned
```

The row shows limit=`brief` and brake=`warned`, as AC-8 requires. No rollback was needed.
