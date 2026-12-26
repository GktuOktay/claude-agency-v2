Spec: 0053, 0054, 0055 (merged package, Lane 2 each)
Gate: internal-auditor
Round: 1
Head: 3b3599309e310e511bc4d59fc9e7765e53c1d0e8
Verdict: pass (CLEAN). The merge of this package into `main` is the CEO's decision.
Open findings: package: 3 INFO (P-1, P-2, IA-1). Carried from the three specs: 11 LOW (0053: 5, 0054: 5, 0055: 1).

Base: e8376a487ca114413726bdb07745179fdebee16a. CI not waited for and no suite rerun: `CHECK_PENDING: 3b3599309e310e511bc4d59fc9e7765e53c1d0e8`.

## Checks

| Check | Result | Evidence |
|---|---|---|
| Nothing beyond the three deliveries | ok, except P-1 | `local-infra.md`, `linux-server.md` and `data-engineering/SKILL.md` equal audited head d696c10. `waiting.js`, `waiting.sh`, `lint.js`, `spec-tam.md` and `api-realtime.md` equal 8a55765. `harness/bin/check` differs from the base only in 0055's lines: `waiting.sh` in shell syntax, `bin/waiting.js` in node syntax, the tool tests step and its comment |
| No line of 0052 or 0058 lost | ok | In `harness` and `.claude/rules`, the only removed base lines are those 0055 edits (`routing.md`, `lint.js`, `harness/README.md`, `check`). The skill hunks of 0053 and 0054 that I read extend their lines |
| Deleted lines under `harness/test` | 0 | against the base: `waiting.sh` 279/0; against `origin/main`: four files, 0 deleted |
| `D` under `harness/` | none | raw diff against the base and against `origin/main` |
| Spec files | unchanged | 7c731cabaf46, 60b77ff8aa4b, bbc518ed71d8 (0058: 8d8746183715) |
| Secrets, home path, user name | none found | pattern search over the three specs' evidence, plans, specs, `waiting.js`, `waiting.sh`, `local-infra.md` and the QA report |

## Findings
| Id | Severity | Finding | Triage |
|---|---|---|---|
| P-1 | INFO | Merge commit 3b35993 also moves spec 0058 to `specs/done/` (same bytes). | Rating right. It only means 0058 does not count as carried, and the CEO decides anyway. |
| P-2 | INFO | 0053 and 0054 are in `specs/done/`, so they do not count as carried under rule 4 exception 1. | Rating right. The reason list is incomplete, see IA-1. |
| IA-1 | INFO | The merge question must also name what QA does not: against `origin/main` (local ref, not fetched) the PR changes `.github/workflows/check.yml` (0058, +47/-3), which alone sends it to the CEO, and it carries the 0058 Lane 3 delivery. The QA report and the folds also omit the LOW A-1 of the 0054 audit. | real; include in the CEO line |

## Open LOWs, to read at the merge into `main`

0053 (five):
- Q-1: the new rule does not say that adding a compatible endpoint or field leaves the contract check passing (proposal only; it would narrow a rule, so it needs your agreement).
- Q-2: the rule does not say how to name the files when one spec has more than one API contract.
- Q-3: the rule does not say what to do when a spec changes only the CI steps and not the contract.
- Q-5: the quick spec template has no `Contract` line, so it must be added by hand.
- Q-4: in small (Lane 1) jobs the rule does not say that one engineer does the contract work without separate packets (proposal only; needs your agreement).

0054 (five):
- Q-1: the text says the main session applies an infrastructure file change itself, although it should hand it to `devops-sre`.
- Q-2: the text does not say what to do with an existing worktree database when migrations have changed.
- Q-3: the start command does not name the infrastructure file, so it could start the folder's default compose file.
- Q-4: two of the written checks cannot fail for the rule they are meant to check.
- A-1 (from the 0054 audit): spec 0054 was moved to `done` before its QA and audit reports existed, so that move is not proof it was finished.

0055 (one):
- Q-4: one safety setting in the waiting-list script (`core.fsmonitor=false`) has no test.

The 0053 and 0054 counts are each above the limit of 3 per spec, so the CEO decides.

## Also for the CEO line
- The 0054 audit reports that one packet's maker reran a command after a guard refusal; it found no record of what was refused. It left this not cleared. I did not check it further.
- 0058, also in this PR, has 2 open LOWs of its own (QA-04, S-10) per its folds file.

## Limits
- I did not repeat QA's line-by-line comparison of all 19 files; I sampled as listed above.
- I did not run the signature verify tool, only compared hashes. No suites, no full `check`, no break probes.
- One call was refused by the tool budget warning (a combined diff of merge commit 3b35993) and was not repeated; P-1 rests on the raw diff and QA's comparison.
- 0 noise. No file was written by me. A commit adding this report or the QA report moves the head, so the merge report must name the new one.
