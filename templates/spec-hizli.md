# Spec NNNN — <short name> (quick)

- Status: Draft | Awaiting approval | Approved | In progress | Shipped
- Tier: quick
<!-- Lane 1: write `Lane 1` in the Tier line; Summary and Work packets are then optional. -->
<!-- Batch (lane 1 only): up to 5 jobs with disjoint files, one `### Job J-n — <name>` block per job under Changed behavior, CB/PB ids numbered on across jobs, at most 15 criteria in total, one Work packets row per job. Each job's engineer writes only its row's files (`qa-engineer` checks with `git log`); one `qa-engineer` review covers the batch. Adding a job, or splitting out one that is not lane 1 (data model, auth, external call, dependency, visible redesign), needs a re-sign. -->
<!-- Over 25 KB: move non-normative text to docs/kanit/<NNNN>-notes.md, then split. Agents never ask for a `- Size exception:` line. After signature, folds go to docs/kanit/<NNNN>-folds.md, never into this file. -->
- Source: <!-- job/request/bug record number; required -->
- Unlocks: <!-- Optional. Delete this line if the job edits no product-config path (`.claude/agents/**`, `.claude/skills/**`, `.claude/rules/**`, `harness/**` outside the enforcement files, `evals/**`, `templates/**`) and no enforcement file. Otherwise replace this comment with a comma-separated list of root-relative globs, for example `templates/x.md`, `harness/test/**`. A glob (an entry with `*` or `?`) never opens an enforcement file; an exact path may (for example `CLAUDE.md`; file tools only), and the signing preview lists such entries apart, under ENFORCEMENT FILES THIS SIGNATURE OPENS. No entry opens the signature directory, the keys or git metadata. Left as it is, the line is an invalid header: lint fails the active spec and the spec cannot be signed. -->
- Contract: <!-- Optional; only where a server and a client share an HTTP API. One line per contract: <path> sha256:<64 hex>, no backticks (API-9, API-10 in `.claude/skills/software-architecture/refs/api-realtime.md`). Delete otherwise. -->
<!-- A spec that grows a `SKILL.md`, or adds or removes a skill, names `harness/skill-ceilings.js` in `Unlocks:` and states the new size. -->

## Summary
<!-- At most 40 lines: problem, rule or change, delivery, not done, risk. Lane-1 specs may delete it. -->

## Intent
<!-- 2-3 sentences: what changes, for whom, why now. -->

## Changed behavior
- [ ] CB-1 —

## Preserved behavior (at least 2)
<!-- What around the change must keep working exactly as before. -->
- [ ] PB-1 —
- [ ] PB-2 —

## Test and evidence
| Criterion | Test | Profile |
|---|---|---|
| CB-1 | | |

## Work packets
<!-- List docs/kanit/<NNNN>-*.md in the Files of the row that writes evidence or folds. -->
<!-- Briefs are cut from a row, never "read the spec". The Task cell starts with the task code (F<phase>-T<no>). -->
| Task | Read (sections / AC ids) | Files touched | Unit |
|---|---|---|---|
| <task> | <section / AC ids> | <paths> | <unit> |

## Out of scope
-

## Open questions
<!-- If any question is unanswered, the spec does not go to signature. -->

## Assumptions
