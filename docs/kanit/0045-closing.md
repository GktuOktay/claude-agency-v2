# Closing audit: spec 0045 (guard gaps), Lane 3

Delivery: PR 121, merge 49483e8 into `main`, merged by the CEO on 2026-12-23. Recommendations only; this file blocks nothing.

Sources: the `usage-report.js --job 0045` output passed by the main session (38 agent rows, 30 skipped), `docs/kanit/0045-audit.md` sections 6 and 7, `0045-folds.md`, `0045-notes.md`, `0045-gates-r1.md`, `0045-gates-r2.md`, and matched lines of the QA, AppSec and probe reports. "(inferred)" marks a reading that no source states. "not measured" marks a figure no source holds.

## Staffing

Agents per unit type: polyglot-engineer 9, business-analyst 11, appsec 5, spec-critic 5, delivery-manager 3, qa-engineer 3, internal-auditor 1, quality-office 1. Total 38.

- Missing unit: none seen. No software-architect run; this is a delta on the existing guard (inferred as the reason). No architecture-board run; the diff adds no dependency (audit section 9).
- Surplus: no extra unit type. delivery-manager ran 3 times (98 calls, 2.63M tokens, 2 runs warned) for work packets covering 3 files under `harness/` plus evidence files.
- One polyglot-engineer row has 0 calls, 0 tokens and model `?` (a dead or never-started agent). It cost no tokens; cause not measured.

## Performance

| Unit | Runs | Calls | Warned | Models (runs) | Lane 3 rule | Fit |
|---|---|---|---|---|---|---|
| business-analyst | 11 | 267 | 4 | opus 6, sonnet 5 | opus | 5 below |
| polyglot-engineer | 9 | 317 | 1 | sonnet 5, opus 3, `?` 1 | sonnet (frontmatter) | 3 above |
| appsec | 5 | 96 | 0 | opus 5 | opus | fits |
| spec-critic | 5 | 98 | 3 | opus 3, sonnet 2 | sonnet (frontmatter) | 3 above |
| delivery-manager | 3 | 98 | 2 | sonnet 3 | sonnet (frontmatter) | fits |
| qa-engineer | 3 | 119 | 1 | opus 2, sonnet 1 | sonnet (frontmatter) | 2 above |
| internal-auditor | 1 | 42 | 1 | opus 1 | opus | fits |
| quality-office | 1 | 34 | 1 | opus 1 | sonnet (frontmatter) | 1 above |

Model fit is judged against `.claude/rules/routing.md`, Models. A session `models:` line with a mode can change the expected model; it was not available (not measured). No gate unit ran below `sonnet`.

Brake: ok 25, warned 13, stopped 0.

Rounds per gate:

| Stage | Gate | Rounds |
|---|---|---|
| Draft, before signature | spec-critic | 3 (FAIL, FAIL, PASS) |
| Draft, before signature | appsec | 1 (PASS) |
| Delta, before signature | spec-critic | 2 (FAIL, PASS) |
| Delta, before signature | appsec | 1 (PASS) |
| Code | appsec | 2 (FAIL, PASS) plus one narrow check of A45-09, approved by the CEO |
| Code | qa-engineer | 2 (FAIL and INCOMPLETE, PASS) |
| Code | internal-auditor | 1 (escalate one decision) |
| Code | quality-office | 1 |

Fix rounds after the first code gate: 2 (one batched, one for A45-09 alone).

What the gates found, by who found it first:

| Finder, in order | Findings |
|---|---|
| Maker, before the delta gates | F-1, F-2, F-3 (LOW) |
| spec-critic, draft | 1 HIGH (F-01) and further MEDIUM and LOW items, all ruled on before signature |
| appsec, draft and delta | S-01 to S-09, D-1 to D-8 |
| spec-critic, delta | 1 HIGH (C-1: a pipe form behind runners or groups) |
| appsec, code round 1 | A45-01, A45-02 (MEDIUM), A45-03, A45-04 (LOW), A45-05 to A45-08 (INFO) |
| qa-engineer, code round 1 | Q-1 (MEDIUM), Q-2, Q-3 (LOW); Q-4 repeats A45-08 |
| appsec, round 2 and narrow check | A45-09, A45-13, A45-14 (LOW), A45-10 to A45-12 (INFO) |
| qa-engineer, round 2 | QR2-1 to QR2-4; ran and confirmed A45-14 |
| internal-auditor | IA-2 to IA-4 new (INFO); IA-1 repeats QR2-4; raised QR2-1 to LOW |
| quality-office | QO-1 to QO-3 (INFO) |

Code findings total 22 (AppSec 14, QA 8): MEDIUM 3, LOW 8, INFO 11 (audit section 7). Each code gate found something the other missed: A45-01 and A45-02 came from AppSec, Q-1 from QA.

## Token root cause

Counting: the four columns of the usage report are added as they are, with no price weighting. `input` is uncached input, `cache_creation` is context written to the cache, `cache_read` is context read back from it (counted again on every call), `output` is generated text.

| Unit type | input | cache_creation | cache_read | output | total |
|---|---|---|---|---|---|
| polyglot-engineer | 320 | 1,882,019 | 14,656,357 | 287,743 | 16,826,439 |
| business-analyst | 230 | 919,997 | 6,584,358 | 258,325 | 7,762,910 |
| qa-engineer | 80 | 374,903 | 4,656,457 | 66,700 | 5,098,140 |
| appsec | 98 | 549,654 | 3,521,922 | 169,092 | 4,240,766 |
| spec-critic | 130 | 409,622 | 3,433,601 | 134,744 | 3,978,097 |
| delivery-manager | 104 | 170,885 | 2,436,834 | 22,447 | 2,630,270 |
| internal-auditor | 16 | 149,386 | 741,007 | 15,603 | 906,012 |
| quality-office | 12 | 122,368 | 452,217 | 14,056 | 588,653 |
| **Total** | **990** | **4,578,834** | **36,482,753** | **968,710** | **42,031,287** |

The main session is not in the report (not measured).

Three costliest runs:

1. polyglot-engineer, sonnet, warned: 4.24M (cache_read 3.73M, cache_creation 481k, 41 calls, about 91k cache_read per call). Cause: a large context loaded and then carried through every call (inferred: large reads of `guard.js` and `guard.sh`). Cut: the brief names line ranges, and the agent is spawned fresh per packet.
2. qa-engineer, opus, warned: 3.74M (cache_read 3.51M, 85 calls). This is round 2 (inferred from its size and brake mark). It carried the full suite, the red-first run, the probes and the mutation runs that round 1 could not do. Cut: run round 1 on a committed head, so that no part of it is left over.
3. polyglot-engineer, opus: 3.52M (cache_read 3.01M, cache_creation 437k, 37 calls). Cause as in run 1 (inferred). Cut: as in run 1.

A fourth run is close: polyglot-engineer, opus, 3.34M, 90 calls, the largest output (98k).

Files read in full more than once: not measurable. The report holds no file data.

Avoidable cost:

- Guard refusals: QA round 1 (at least 3; its mutation runs stayed undone and the gate reported INCOMPLETE), AppSec round 1 (2), AppSec round 2 (3; its own battery did not run), QA round 2 (1, plus 1 budget stop), audit (1, plus 1 budget stop), engineer (at least 1 Bash read). Tokens spent on them: not measured. No gate repeated a refused command; the two deviations in audit section 6 were reported to the CEO.
- Repeated briefs: not measured.
- Resumed agents: not visible in the report (not measured).
- Dead agent: 1, with 0 calls and 0 tokens.

## Language

No full scan; breaches as `file:line`: not measured. The lines read for this audit were not checked against `writing-standards`.

## Deferred work

| Item | Severity | Where it goes |
|---|---|---|
| IA-4 (what the host does when a hook times out) together with O-1 (older rules take 5 to 9 s on some 64 KB commands) | INFO | The planned architecture assessment |
| QR2-1: deny case `node -e "x('./agency-config')"` | LOW | The next spec that changes `harness/test/guard.sh` (fold, binding) |
| README G-44 text: A45-10 shell options, A45-12 forms, C2-3 here-string, A45-14 "not run" is out of date | INFO (text) | The next README change |

Open LOWs accepted by the CEO: 5 (D-1, rest of Q-3, A45-13, A45-14, QR2-1; limit 3). Open MEDIUM or higher: 0.

## Recommendations

1. For a Lane 3 guard change, run the first QA round on a committed head (worktree), mutation runs included. Evidence: QA round 1 ran before the change was applied, its mutation copy was refused, and it ended INCOMPLETE; round 2 did the work in a warned 3.74M run. Expected effect: a complete first round and a smaller second one (inferred).
2. Give engineer briefs the line ranges and case groups to read, one fresh agent per packet. Evidence: polyglot-engineer holds 16.83M of 42.03M, and 3 of the 4 costliest runs. Expected effect: less context carried per call.
3. Set `model` on every Agent call from the lane line of `routing.md`. Evidence: 5 of 11 business-analyst runs were on sonnet where Lane 3 says opus, and 9 runs of other units were on opus where the frontmatter says sonnet. Expected effect: runs match the rule; if the CEO wants the current mix, the rule should say so.
