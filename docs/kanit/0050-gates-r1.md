# 0050 — gates, round 1

Spec: `specs/draft/0050-units-evals-pages.md`, draft, unsigned. No command was run for the folds.

| Gate | Verdict | Findings |
|---|---|---|
| `spec-critic` | CHANGES REQUIRED | 13: 1 HIGH, 5 MEDIUM, 5 LOW, 2 INFO |
| `appsec` | pass (no CRITICAL or HIGH) | 11: 3 MEDIUM, 7 LOW, 1 INFO |

All 24 are folded. Next: `spec-critic` round 2 (SC-1 is HIGH). `appsec` had no HIGH+.

## Findings

| Id | Sev | What was wrong | Where folded, or why not |
|---|---|---|---|
| SC-1 | HIGH | A server build dropped "signed commit, never the working tree" | 7.2: one `git archive --output` from the signed commit, before the test run; neither checkout form applies; REQ-3. REL-5 of 0049 (7.2) stays true: both forms it replaces still do not apply |
| SC-2 | MEDIUM | The CEO sentence was wrong; "where one exists" was undefined | Summary "For the CEO" rewritten; "not storing it does not count as having none" in LOG-3 and LOG-4 |
| SC-3 | MEDIUM | Actor and tenant required with no exception | LOG-3: `anonymous` or the named system job, tenant where the system has tenants; LOG-4: internal account id on a failed login, never the typed name |
| SC-4 | MEDIUM | No credential recorded without a session | LOG-4: else the credential's non-secret id; its check asks for each field LOG-4 names |
| SC-5 | MEDIUM | `appsec` pointers keyed on rule ids | 7.6: triggers by spec content, merged with A50-9 |
| SC-6 | MEDIUM | REQ-2 wider than its block | REQ-2 names the two units |
| SC-7 | LOW | A44-05 shown closed | 7.0 "React only, partly closed"; section 13 |
| SC-8 | LOW | Case 3 old fail sample failed on the new `contains` | 7.13: the fail sample gains `pays: CEO`; AC-14 8 and 1 |
| SC-9 | LOW | Right answers failed the `pays` patterns | 7.13: role name only; both patterns anchored with `/im`; sample (d) |
| SC-10 | LOW | "at least" let unlisted lines in | AC-14: "at least" kept for two files, and every changed line there must be a block line, a replaced line or named in folds; "exactly" for the others. The exact 3/2 and 3/3 figures were not taken (coordinator decision) |
| SC-11 | LOW | Unrelated untracked drafts block every review | 7.1, 7.5: "code or migration file" |
| SC-12 | INFO | REQ-4 and REQ-7 wider than the blocks | Both name the units. The `rn-engineer` README row is not changed: no finding of this spec covers it, and whether it was tried was not checked |
| SC-13 | INFO | The DOC-2 marker note was not listed | Section 13 only |
| A50-1 | MEDIUM | No migration review with `database-engineer` off | 7.1: `qa-engineer` checks against the `check DBC` lines, `appsec` on access rules, the CEO is told |
| A50-2 | MEDIUM | Archive not bound to the signed commit | 7.2, as SC-1 |
| A50-3 | MEDIUM | "where one exists" let record id and old value drop | LOG-3: each record acted on; old and new missing only where the action has none; check: an update entry holds both. The sentence "a record with no internal id does not meet this" was not added: the required id and "not storing it" already say it |
| A50-4 | LOW | Tenant in neither field list | LOG-3 and LOG-4, summary. "tenant where known" not taken: the field is always there in a system with tenants, with `none` for no tenant |
| A50-5 | LOW | No proof that an altered entry is seen | check LOG-4: store refuses update and delete by the application's account, and chain verification fails |
| A50-6 | LOW | Timestamp could go unsigned | 7.11 check RT-5 |
| A50-7 | LOW | DOC-3 compared only `openapi.yaml` | 7.11 check DOC-3 |
| A50-8 | LOW | "server build" defined too narrowly | 7.2: any step that builds on the target |
| A50-9 | LOW | Triggers by id; changed files missed | 7.6 |
| A50-10 | LOW | Voided change stays; outside writes unstated | REQ-2; 7.1, 7.5, 7.9: nothing committed, the CEO is told; section 8 |
| A50-11 | INFO | Graphic fallback named a disabled unit | 7.1; REQ-4 names the two units |

## Added beyond the reports

LOG-4 writes `none` as the client address of a system job and as the tenant of an event that has none (assumption A-3): without it a correct system fails "every clause".

## Round 2

Gate: `spec-critic`. Head: draft, unsigned. Verdict: PASS. Four findings, all folded. No command was run for these folds.

| Id | Sev | What was wrong | Where folded |
|---|---|---|---|
| N-1 | MEDIUM | No tenant source without a session or credential | 7.10 LOG-3: the tenant the server resolves itself (host, job data, the account of a failed login), else `none` |
| N-2 | LOW | check LOG-3 asked for evidence of cases a system may not have | 7.10 check LOG-3: "evidence, each where the system has the case" |
| N-3 | LOW | The package did not record how the archive was made | 7.2: the package records that command with the full commit id |
| N-4 | LOW | A right change, export or scope bypass entry did not say what it touched | 7.10 LOG-4 and check LOG-4: target's internal id, old and new right, what was reached |

## Dry run (scratch copy)

AC-1 to AC-14 passed as written.

| Id | Sev | Finding | Outcome |
|---|---|---|---|
| D-1 | HIGH | `routing.md` grew by 1,152 bytes, over the session budget in `lint.js`, so `lint-rules.sh` failed | Folded by moving the text (7.1); budget unchanged |
| D-2 | MEDIUM | No defect of this draft: two failures in `lint-rules.sh` on the base commit came from git's background maintenance in a temporary repository while the test removed it ("Directory not empty" in the log). The same test on the same content passed 703 of 703 in a fresh copy | The one-line hardening goes with 0051 |
| D-3 | LOW | Folded in AC-14 | AC-14 |

## Round 3 (spec-critic, narrow)

Head: draft, unsigned. Both HIGH, both folded. No command was run for these folds.

| Id | Sev | What was wrong | Where folded |
|---|---|---|---|
| R-1 | HIGH | The page's data block stores each skill's headings and line count (`site-data.js`), so it changes; the draft said it did not. Measured in a scratch copy: `site/index.html` 4 and 3 | 7.12: `site-data.js --write` after all other blocks; Work packets: F1-T2 runs it; AC-14 4 and 3 |
| R-2 | HIGH | The Dispatch sections sat in the skills of `database-engineer` and `graphic-designer`, which are not linked where the unit is off or with `--core-only`, so the "off" fallback was unreachable | One Dispatch section, now in `business-analysis` `SKILL.md` (7.1; `business-analyst` is in `CORE_AGENTS` and `core_units`, `delivery-manager`, first chosen, only in `CORE_AGENTS`); rows, 7.5, 7.9, `Unlocks:`, REQ-1, section 6, AC-14 |

## Second dry run

| Id | Sev | Finding | Outcome |
|---|---|---|---|
| D-1 | HIGH | AC-9 and AC-14 failed, for the same reason as R-1; every other criterion passed | Folded with R-1 |
| D-2 | LOW | "video plan" is no trigger word in the `graphic-designer` row of `routing.md` | Accepted: the unit's description names it |

## Round 4 (spec-critic, narrow)

Head: draft, unsigned. Verdict: PASS. No finding open. Read: the Dispatch section in `business-analysis`, 7.5, 7.9, 7.12, AC-14, Work packets.

## Third dry run (scratch copy)

Base 17511e8, with the 0047 and 0049 specs moved to done. AC-1 to AC-14 passed. `lint.js`: 102 ok, 0 failed, `ok index-budget`. `lint-rules.sh`: 703 passed, 0 failed on the second run; the first run failed two cases after git's background maintenance ("Directory not empty"), as in D-2 of the first dry run. Session files 33,522 of 33,539 bytes; spec 25,390 bytes. Not checked: the page by eye, CI.
