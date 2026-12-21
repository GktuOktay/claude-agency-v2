# 0037 notes (non-normative)

The spec text wins over this file. Sources: `specs/draft/0027-read-tier.md`, `docs/kanit/0037-baseline.md`, `docs/kanit/0037-gates-r1.md`, `specs/done/0030-python-engineer.md`.

## Scope decision D-1 (gate round 1)
`chore` (Part C, from draft 0028) left spec 0037. Draft `specs/draft/0028-chore-agent.md` stays a draft and is not superseded. Reasons and what 0028 must answer first (volume of the 63 `general-purpose` runs, test setup, command allowlist, paths, secrets and signing, failed runs): `docs/kanit/0037-gates-r1.md`, sections "Scope decision" and "Kept for draft 0028". The 64k-token start figure of `general-purpose` against 15-24k for our units (baseline, different jobs) is the premise of 0028, not of this spec.

## Renumbering after D-1 and the folds
| Item | Old | New |
|---|---|---|
| Parts | A brief, B reader, C chore, D index | A brief, B reader, C index budget |
| REQ | 11, 12 (chore) | removed |
| REQ | 13 lint, 14 failed part, 15 no alter | 12, 13, 14 |
| REQ | none | 11 derived counts (G-8, G-9) |
| AC | 9, 10, 13 (chore) | removed |
| AC | 11 Part A, 12 Part B | 9, 10 |
| AC | 14 shipping, 15 diff | 12, 13 (new AC-11 derived counts) |
| Section | 7.3 chore, 7.4 texts, 7.5 index | 7.3 texts, 7.4 index, 7.5 derived counts |
| Packets | F1-T2 two units, F1-T3 tasks | F1-T2 derived counts, F1-T3 reader unit, F1-T4 tasks |
| Assumptions | R-2 two units stay separate | R-2 `chore` left out |

Gate-row references (G-2 speaks of REQ-14 and AC-14 in the old numbering) are REQ-13 and AC-12 now.

## What AGNCY-24 already has
| Point | State | Source |
|---|---|---|
| Session start lists names and descriptions, bodies load on use | host behavior | Claude Code |
| Size of that list | about 1.9k tokens, ESTIMATE (4 bytes per token) | baseline, section 4 |
| Agent description minimum 40 characters | checked | `harness/bin/lint.js:60` |
| Skill description minimum 30 characters | checked | `harness/bin/lint.js:41` |
| Description on one line | checked in effect: a folded `>` value parses as one character and fails the minimum | `harness/bin/lint.js:16-29` |
| Description maximum | not checked; two descriptions are above 180 characters, none above 200 | grep, 2026-12-20 |
| Rule files loaded in every session | measured by `harness/bin/footprint.js`, no limit | `footprint.js:25-29` |

"Unused capability = 0 tokens" cannot be reached: an index line has a cost. The average agent line is about 136 bytes (3407 bytes / 25 files).

## Carried over from 0027 (`reader`)
| 0027 part | In 0037 |
|---|---|
| Tools `Read, Grep, Glob`, `haiku`, `maxTurns: 10` | kept |
| Quote contract, `NOT FOUND`, `[cut]`, ceiling 200 | kept |
| `Type: point, list, scope` with separate defaults | dropped; one default, 40 |
| Paging (`offset=`) | dropped; `TRUNCATED: <shown>/<total>` stays, the caller narrows the question |
| `Mode: count` | dropped; Grep counts exactly, a model may miscount |
| Secret names, scope refusals, symlink rule | kept |
| Caller re-checks (decision quote, `NOT FOUND` on security questions) | kept in the routing bullet; `[cut]` quotes added (G-13) |
| Canary and injection tests | kept (AC-8), planted `REFUSED` line and "call a tool" added |
| `NEEDS-EXTRACT` loop and DO-LINE in 8 playbooks | dropped; the compiled brief and direct section reads cover it |
| GATE-LINE in 5 playbooks, QA-LINE in 1 | replaced by one acceptance line in 3 playbooks; the routing bullet forbids `reader` for gates |
| 30% main-context saving against Grep plus offset Read, recall 100% | changed to at most 70% of a defined baseline (AC-10), precision added, total tokens at most 60% of `Explore` |

## Rationale moved out of the spec
- Why a script: quotes must equal the spec, so a model could only copy; a checker would then have to catch the model's copy errors. A script costs no tokens and no unit start.
- Why one unit: tools are fixed per unit, and the reader of untrusted text must have no Bash and no Write.
- What the brief adds to a row: the row only names ids; today the main session reads the text, pastes it and carries it on every turn. With the script it sends one command; the unit gets exact text, missing pointers, folds and hash.
- Why AC-9 counts the main session's reads: arm A is today's practice, and the saving lies partly in the reads the main session no longer does (G-1).
- Why derived counts (G-8, G-9, G-19): every unit spec edits the same numerals on three test lines and three page counts; one stricter change removes that edit for all later specs, which then only rerun `site-data.js --write`.
- Why the restart (G-17): the host loads agent files at session start, so `reader` can only be spawned after a restart on the feature branch; the `brief.js` work that needs no unit comes first.
- Why the token figure is reported in four columns: the baseline shows cache read is the largest column, and a single number would hide the first-request size.
- Merge order with 0026, 0029, 0033 and 0036: 0036 edits `routing.md`, `spec-tam.md`, `qa-verification` and the page too, so it lands first; the second to land keeps both texts.

## Records (filled by F3-T1, before the draft 0027 move)
- Restart of the main session on the feature branch, date: not yet.
- sha256 of `specs/draft/0027-read-tier.md` before the move: not yet.

## Known limits
- `docs/kanit/0037-baseline.md` names a script in a session scratchpad, which does not persist. The method is described there well enough to rewrite it.
- Baseline stage classes for 0030-0035 are an estimate. A re-check averages about 1.46M tokens against 0.93M for a first pass; that is AGNCY-2, not this spec.
- `Explore` has only 4 runs in the baseline, so its 35k start figure is weak; AC-10 measures it again.
- `docs/kanit/0028-premise.md` belongs to draft 0028 and is not delivered by this spec.

## Delta 1 (2026-12-20, before F2; needs a new signature)
Why: `harness/test/check-fast.sh:130-131` requires every entry of `harness/test/` to be named in `harness/README.md`. F1-T1 added `harness/test/brief.test.js`, and `harness/README.md` was in neither `Unlocks:` nor a packet row, so AC-13 (`CHECK GREEN (full)`) could not be met. The remaining packets were then checked for the same kind of gap (table below). No criterion, requirement, lane or measurement limit changes.

### Exact changes
| # | Place | Old | New |
|---|---|---|---|
| 1 | `Unlocks:` | `harness/bin/site-data.js`, `harness/agency/core.yml` | `harness/bin/site-data.js`, `harness/README.md`, `harness/agency/core.yml` |
| 2 | §7.1, end of the first paragraph | ends "else `not_regular` or `too_large`." | adds "`harness/README.md` names `brief.js` and `brief.test.js`." |
| 3 | F1-T1, Files | ends `harness/test/lint-rules.sh` | adds `harness/README.md` |
| 4 | F3-T1, Files | "files of a failed part" | "files of a failed part and lines naming them (`harness/README.md`, `harness/test/tools.sh`)" |
| 5 | F3-T2, Files | `docs/kanit/0037-{qa,appsec,folds,baseline}.md` | `docs/kanit/0037-{qa,appsec,audit,folds,baseline,gates-r1,teslim}.md`, `docs/kalite/0037-quality.md` |

Reason for 4: if Part A fails, AC-12 wants no mention of `brief.js` outside `specs/` and `docs/kanit/`, and F3-T1 only had the `Unlocks:` paths not named in F1. Reason for 5: AC-13 allows only files named in `Unlocks:` or a row; the process files and the quality-office report (earlier ones are `docs/kalite/<NNNN>-quality.md`) were named nowhere. They now ship in the delivery PR, so the separate evidence PR of `plans/0037-plan.md` is not needed. `docs/kanit/0037-teslim.md` is written only if the delivery record is kept in git.

Size: 25,242 bytes before, about 25,464 after (counted by hand, +222; lint gives the real figure; limit 25,600).

### Repo-wide rules checked for F2-T1, F3-T1 and F3-T2
| Rule | Where | Result |
|---|---|---|
| Every entry of `harness/test/` is named in the README | `check-fast.sh:130-131` | needs the delta (changes 1 to 3) |
| Fast map lists every suite | `check-fast.sh:127-129` | not triggered: fixed suite list; a script without a row only makes `--fast` run the full set (`check:79-80`) |
| README trigger list equals the one in `check` | `check-fast.sh:132-133` | not triggered: `harness/bin/check` does not change |
| Step list of `check`; its file list for `node --check` | `check-fast.sh:31`, `check:115` | not triggered: both are fixed; `brief.js` is run by its suite through `tools.sh` |
| README section and gap texts | `lint.js:412-437`, `602-620` | not triggered: the README only gains text |
| Agent and skill format, description limits | `lint.js:35-74`, `691-712` | permitted: `reader.md` and its playbook are in `Unlocks:`; the budget constant is in the F3-T1 row |
| Every unit playbook has an evaluation set | `lint.js:197-217`, `tools.sh:53` | permitted: `evals/reading-extraction.md` |
| Every agent has a `UNITS` entry, every `UNITS` entry an agent, edges point to known nodes | `site-data.js:212`, `219`, `223` | permitted: F3-T1 row |
| Page data block is current, page counts equal the agent files | `site-data.js:247-252`, `lint.js:265-269` | permitted: `site/index.html`; rerun `--write` after the last playbook edit, because the block holds playbook line counts (`site-data.js:203`) |
| Catalog equals the agent files | `helper.js:212-215` | permitted: `core.yml` |
| Profiles: `.yml` equals `.md`, each unit once, bullets equal the enable line | `helper.js:216-238` | permitted: all six files |
| Configuration files at most 4,096 bytes and 200 lines | `agency-config.js:15-16` | not triggered: one word is added per list |
| Unit count of the session line | `detector.test.js`, derived by F1-T2 | not triggered |
| `desk-policy.json` keys | `lint.js:647`, `653`, `661` | not triggered: a key must be an agent, but an agent needs no key; `reader` falls under `default`, so REQ-14 holds |
| Desk parity | `desk-parity.js:44-61` | not triggered: compares tools, not units |
| Unit lists of the enforcement code | `policy.js:417`, `agency-floor.js:14-32`, `desk-floor.js:15` | not triggered: callers, core and verifying units only; AC-7 wants `reader` outside `UNLOCK_CALLERS` |
| Root `README.md` unit table | no check reads it | permitted: F3-T1 row |
| Counts in `docs/` | no check reads them | not triggered |
| Secret file names in the tree | `lint.js:594-600`, `policy.js:586-595` | not triggered: `.env`, `.ENV`, `Canary.PEM` and `x.key` are not scan names; the canary folder is removed before the full check |
| Host gate for `tmp-0037-canary/` | `policy.js:546` | permitted: class code, opened by a valid signature alone; it needs the new signature |

### AC-13
Satisfiable after changes 1, 3, 4 and 5, with one condition on order. `main...HEAD` also shows commit `19465c3` (`chore(0036)`: spec 0036 moves to `specs/done/`), which this branch carries. Spec 0036 and that commit must be on `main` before AC-13 is measured (§6, "0036 first"); otherwise the diff names 0036 paths. `plans/0037-plan.md` stays uncommitted. `0037-gates-r1.md`, `0037-baseline.md` and this file were untracked when the session started and must be committed with the delivery.

### Rulings of F1-T1
- Ruling: `END <n> ids` and `BRIEF OK <n> ids` count all blocks, sections and §13 included — one number for what was copied — if wrong, only the number changes.
- Ruling: the failure lines of `--check` go to stderr, like `BRIEF FAIL` — stdout then holds only a good result — if wrong, a caller that reads stdout sees nothing and must use the exit code.
- Ruling: there is no root flag; the root is the repository the script lies in, and the tests run a copy in a temp root — a flag would let a caller point the tool at another tree — if wrong, a flag is added later.
- Ruling: a manifest packet line is `<id> | <unit> | <n> files | <size>B`, with `!` after the size above 2,048 bytes — every REQ-5 field in few bytes — if wrong, a format change in one function.
- Ruling: a hyphen range of criteria (`AC-1-6`) is not accepted, only `..` and ` to `; the hyphen is for section ranges — §7.1 lists the forms, and a guess could drop a criterion — if wrong, such a row gives `unparsable_read` and the excerpt is pasted.
- Ruling: F3-T1 may change the lint budget constant — it never existed on `main`, so AC-13 (0 deleted lines in `lint.js` against `main`) still holds, and §7.4 sets its value after F3-T1 — if wrong, the budget only warns.

### F3-T1
- Session restart: none was needed; agent definitions loaded live.
- Part A (`brief.js`) and Part B (`reader`) removed under REQ-13 on the verdicts of `docs/kanit/0037-measure.md`; part C ships (acceptance line in the 3 verifier playbooks, derived counts, session budget constant 33539 = 31491 + 2048).
- Draft 0027: `specs/draft/0027-read-tier.md` is not tracked in git and is absent from the branch, so it could not be moved by `git mv` here; its sha256 and the move to `docs/kanit/0037-superseded-0027.md` are left to the main session (open).
