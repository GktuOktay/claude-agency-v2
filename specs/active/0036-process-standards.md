# Spec 0036 — process standards: task codes, issue shape, fixed reports, question package
<!-- Header fields and Status values stay English (protocol); content is written in English. -->

- Status: Draft
- Tier: full, Lane 3
- Previous spec: 0016 (DESK hook), 0018 (briefs, fix rounds), 0035 (desk writes)
- Self-critique: done; gate round 1 folded (F-1..F-22: `docs/kanit/0036-gates-r1.md`); no HIGH+, no second round
- Unlocks: `harness/desk-hook.js`, `harness/test/fixtures/desk/question.test.js`, `harness/test/desk.sh`, `harness/README.md`, `.claude/rules/routing.md`, `.claude/rules/desk.md`, `.claude/rules/terse-mode.md`, `.claude/skills/delivery-management/SKILL.md`, `.claude/skills/qa-verification/SKILL.md`, `templates/handoffs.md`, `templates/issue.md`, `templates/plan.md`, `templates/spec-tam.md`, `templates/spec-hizli.md`, `site/index.html`

## Summary
- Source: CEO request 2026-12-20, Plane items AGNCY-33, 32, 2 and 35. Reasoning, diagram, cut sentences: `docs/kanit/0036-notes.md` (non-normative).
- Problem: no fixed task code or dependency fields; issues and reports vary in shape; the desk accepts a question with no recommendation; the CEO reads more progress text than he needs.
- Already in force, not respecified: fold-table re-checks, batched fix rounds, tool budgets, short chat, a recommendation with every question (`CLAUDE.md` rule 5).
- Change: task code and dependency fields, a five-section issue, new `templates/handoffs.md`, existing rule lines replaced not doubled (text); the DESK hook refuses an `ask_question` with no recommendation, two question marks in the title, or a long body (code).
- Gates (REQ-8) hand back in full: `CLAUDE.md` rule 4 lets the main session merge only on report text it received itself. Rule files: AC-8, -93 bytes.
- Lane: only the hook part forces Lane 3; one spec (else the refusal asked in AGNCY-32 stays a request). Frozen tests stay untouched (section 6).
- Not done: no script check (section 13); no change to `CLAUDE.md`, port, adapters, policy file or settings; no savings claim.
## 1. Intent
Complete the Plane project AGNCY (Summary). No new tool, unit or database for tasks.

## 2. Market summary (Product)
None: internal process.

## 3. Requirements (EARS)
Tasks (AGNCY-33, 32)
- REQ-1 — Each task of a spec or plan shall carry one unique code: `F<phase>-T<no>`, or the Plane id where the task lives in Plane.
- REQ-2 — Each task shall state `Depends on` and `Blocks`, with `none` when empty; `Blocks` is the exact inverse of `Depends on`.
- REQ-3 — While a task in `Depends on` is open, the dependent task shall not be dispatched.
- REQ-4 — An issue shall be titled `[<Area/Phase> · <Module>] short action` and contain the five sections of 7.1: goal ancestry (Goal -> Spec -> AC), scope, file ownership, checklist, definition of done with its verification command.
- REQ-5 — An issue shall name the skills to load, so a unit can work from the issue without reading the spec.
- REQ-6 — The checklist shall start with the start checks (signature, brief, API contract) and end with the end checks (checklist complete, fresh SHA, changelog line, secret scan); `CHANGELOG.md` is edited only if the task's File ownership lists it, otherwise the line goes in the PR body.

Reports (AGNCY-32, 35)
- REQ-7 — A unit that is not a gate shall hand back shape A in at most 10 lines, with long evidence on disk; if the findings do not fit, it gives the total count and every HIGH+ and MEDIUM, never dropping one silently.
- REQ-8 — A gate (`spec-critic`, `appsec`, `architecture-board`, `qa-engineer`, `internal-auditor`, `quality-office`) shall hand back shape B in full.
- REQ-9 — At the end of a job the main session shall give the CEO shape C.
- REQ-10 — A security finding shall be written in full text whatever the shape.
- REQ-11 — A test report shall carry the exit code, every summary line the runner printed with counts (for `harness/bin/check` its `CHECK GREEN (full)` line), SHA, command, log path as `scratchpad/<name>.log` (never absolute), and the text of every FAIL and SKIP. A non-zero exit, a suite without a summary line, or fewer tests than the previous run is FAIL. The log path is a convenience: every independent gate reruns the command itself. Test commands shall not print the environment; a log excerpt is checked for secrets before quoting; a secret in a log is a stop-and-report.
- REQ-12 — During a job the CEO shall see one line per stage; detail only at the events listed in E-4.
- REQ-13 — No unit shall follow a log or CI run live.

Gate rounds (AGNCY-2)
- REQ-14 — A second round of a code-reviewing gate (`qa-engineer`, `appsec`, `internal-auditor`) shall not reread the whole spec: it takes the diff from its round-1 head to the new head plus a fold table, as worded in E-2. A pre-signature round 2 (HIGH+ only) reads the changed spec.
- REQ-15 — A batched fix round shall wake only the engineers whose files a finding names.

Questions (AGNCY-32)
- REQ-16 — A question package shall hold one decision in at most 8 lines, laid out as in 7.2.
- REQ-17 — If a question sent through a `DESK` block has no recommendation, more than one question mark in its title, or a body over the limit, then the hook shall refuse that line and say why.

## 4. User experience
No screen: chat lines and desk questions (Turkish). The refusal hint is a fixed English line, like the path hint.

## 5. Acceptance criteria
- [ ] AC-1 — `templates/issue.md` has the title pattern and header lines of 7.1, then exactly five `## ` sections in its order, and the start and end checks of REQ-6 as `- [ ]` items.
- [ ] AC-2 — `templates/plan.md` has a task table, and `templates/spec-tam.md` section 12 has its columns, with `Code`, `Depends on` and `Blocks`; the Work packets comment of both spec templates says the Task cell starts with the code. The Work packets header row is unchanged and lint's `spec-template` and `texts-0004` rules pass.
- [ ] AC-3 — `delivery-management/SKILL.md` states REQ-1 to REQ-3 in its plan and issue steps, says CI is read once per check and never followed live, and its good-title example matches REQ-4.
- [ ] AC-4 — `templates/handoffs.md` exists, is at most 5,000 bytes, and has shapes A, B and C, the question package and the start/end checklist as in 7.2. Shape B has the fields of 7.2 B, with `Head`, `Open findings` and one `Verdict: pass | fail` each on its own line, and the section `## Not run / not proven`.
- [ ] AC-5 — `routing.md` carries E-1 to E-5; `max 25 lines` and `(security findings only)` are gone; the Lanes section (Settings patch and probe paragraphs included) and the last paragraph are byte-identical. `git diff` shows no change in `CLAUDE.md`.
- [ ] AC-6 — `desk.md` carries E-6: the one-decision package, the three refusal codes, the resend step, and the sentence that two decisions in one body are not detected.
- [ ] AC-7 — `terse-mode.md` carries E-7 and its **Off** paragraph is byte-identical; `qa-verification/SKILL.md` carries E-8.
- [ ] AC-8 — The summed size (`wc -c`) of `routing.md`, `desk.md` and `terse-mode.md` at the delivery head is not greater than at `git merge-base HEAD origin/dev`. Every changed or removed line of the three files belongs to an edit E-1..E-7 or a cut C-1..C-7, W-1, W-2. The report gives the three before and after numbers and lists each removed sentence with its edit id. Measured on copies with the wording of 7.3 (spec time): `routing.md` 13,259 -> 12,945, `desk.md` 3,900 -> 4,025, `terse-mode.md` 1,081 -> 1,177; sum 18,240 -> 18,147 (-93).
- [ ] AC-9 — Hook run as a process: an `ask_question` with no `recommendation=`, an empty one, one with no Unicode letter or digit (`"?"`, spaces, a zero-width space), an `@<file>` of blank content, or two `recommendation=` values is not sent and is stored as `recommendation_missing`; `recommendation="ş"` is accepted.
- [ ] AC-10 — Hook run as a process: a title with two or more `?` (or full-width `？`) is stored as `question_multiple`; one or none is accepted.
- [ ] AC-11 — Hook run as a process, body as `body=@<file>`: 6 non-empty lines or 1,501 characters is stored as `question_too_long`; 5 non-empty lines (blank not counted) and 1,500 characters are accepted. Inline (second word, `body=`): a valid one-line body is accepted, 6 parts separated by a bare CR are `question_too_long`, a line over 1,024 bytes stays `line_too_long`. Each stored refusal has `code` and `line`; `line` holds no `@<file>` text.
- [ ] AC-12 — Hook run as a process with a valid question, a refused question and a `comment` in one block: the valid question and the comment are applied, the refused one is not; exit code 0; standard output is one JSON `systemMessage` with the fixed hint of that code and no text from the line. Several defects: the first code in the order missing, multiple, too long. A secret in the line keeps `secret_in_payload`. The valid and the refused question also run on the `tabtab` backend against the in-process fake: one request arrives, none for the refused line.
- [ ] AC-13 — `handle(payload, {})` still applies a question without a recommendation, and `handle(payload, { questionPackage: true })` refuses the same payload (both in `question.test.js`). `git diff --no-renames` over `harness/test/` has no removed or changed line; `desk.sh` gains one comment line and one `run` line before `exit "$rc"`, no existing line changes; `sh harness/test/desk.sh` is green.
- [ ] AC-14 — `harness/README.md` (Masa köprüsü, known gaps) names the three codes and the limits of section 8; `node harness/bin/site-data.js --check` exits 0; `harness/bin/check` in full profile is green on the delivery head.

## 6. Architecture and technology decision
No new dependency, process, file format or store. Chosen: refuse in the hook, switched on by its process entry `main()`: one file, production always passes it, frozen tests stay true. Rejected (reasons and the flow diagram, `CLAUDE.md` rule 9: notes sections 6 and 10): always on in the hook (breaks frozen cases `hook.test.js:46-49`, `:250-251`, `tabtab.test.js:695-696`); the port (`tt.js`) or adapters; a key in `.agency/project.yml`; instruction only (Lane 2, but AGNCY-32 asks for refusal).

Storing the refusal under `validation_failed` to keep `tabtab.test.js:696` green is forbidden (`CLAUDE.md` rule 7). The package check runs after all existing checks and before sending: a failing existing check refuses as today; an invalid package is refused with one of three codes and a hint; a valid one is sent.

## 7. Data and API contract

### 7.1 Issue (`templates/issue.md`)
Title as REQ-4. Header lines: `Code`, `Labels`, `Depends on`, `Blocks`, `Skills to load`, `Plan`. Sections:
1. `## Goal` — Goal -> Spec (path) -> AC ids, with the text of each AC pasted.
2. `## Scope` — in, out.
3. `## File ownership` — paths this task may write.
4. `## Checklist` — the start checks, the work items, the end checks of REQ-6; the brief check reads: code, AC, files, budget; the API contract check: known, or `none`.
5. `## Definition of done` — verification command, expected marker, clean independent audit.

The changelog line is one user-visible sentence (REQ-6). The secret scan here is the `no secrets in the repo` step of `harness/bin/check`.

### 7.2 `templates/handoffs.md`
- **A, unit handback**, at most 10 lines: `status: done | partial | blocked`, `head_sha`, `artifact_path`, `findings[]` (total count first, then id, severity, one line) are mandatory, `none` when empty; `files`, `evidence`, `assumptions` when they apply. A `DESK` block is not counted. Security findings follow in full text, outside the count (REQ-10); findings that do not fit: REQ-7. Long evidence goes in the scratchpad, never in the repo.
- **B, gate report**, handed back in full: frontmatter `Spec`, `Gate`, `Round`, `Head` (`<40-char sha>`, or `draft` pre-signature), `Verdict` (exactly one `Verdict: pass | fail` line; `pass` = no open CRITICAL or HIGH), `Open findings` (every unfixed finding, accepted LOW and INFO included); tables AC (or threat area) -> evidence -> status, and id, severity, `file:line`, finding, action; mandatory `## Not run / not proven` (`none` when empty, a reason per item). The unit's own word (for example `CLEAN`) goes on `Result:`. A Write-capable unit or the main session writes the report file from the received text. Durable gate reports stay in `docs/kanit/`.
- **C, closing summary to the CEO**, in Turkish: delivery (spec, what changed for him), merged SHA, scorecard figures and path, token card (used; baseline if one exists), rulings and assumptions, open risk, one next recommendation.
- **Question package**: the mapping below (the desk assigns the id). **Start/end checklist**: 7.1 section 4, for work without an issue.

| Package part | DESK field | Checked by the hook |
|---|---|---|
| the decision, one question | title | at most one `?` |
| source | `source=` | no |
| recommendation and reason | `recommendation=` | exactly one, at least one Unicode letter or digit (`\p{L}` or `\p{N}`) |
| context, options A/B, cost of reversal | `body=` or second word | at most 5 non-empty lines and 1,500 characters |

### 7.3 Text edits (exact wording; spacing as in the file)
Each edit replaces text in place; the result is measured in AC-8. Cut sentences are quoted by their first words (full text: notes section 3).
- **E-1** (`routing.md`, "End every brief with"): `- End every brief with: "Handback A (`templates/handoffs.md`): max 10 lines, `findings[]` total first; security findings in full, uncounted; long evidence in the scratchpad." Gates: shape B in full (`Spec`, `Gate`, `Round`, `Head`, `Verdict`, `Open findings`).`
- **E-2** ("A re-check round (security findings only) gets ... not the spec."): `A second round of a code-reviewing gate (`qa-engineer`, `appsec`, `internal-auditor`) takes the diff from its round-1 head plus a fold table `finding id -> section/AC changed`, not the spec, and opens only sections a finding or changed line touches. A pre-signature round 2 (HIGH+ only) reads the changed spec.`
- **E-3** ("Fix rounds:" bullet of Briefs): after "one commit set" add `; wake only engineers whose files a finding names`; drop "Splits follow bullets 8 and 9."
- **E-4** ("Rewrite unit reports for the CEO in terse Turkish"): `The CEO sees one line per stage in terse Turkish; detail only at signature, rule 4 approval, rule 6 objection, Type 1 notice, Stop-and-report, closing (shape C), escalation, or on request`, then the existing parenthesis about `terse-mode.md`.
- **E-5** (split bullet): after "Split only along disjoint files." add `Do not dispatch a packet whose `Depends on` is open.` Drop "Never resume an agent already above 100k context for a packet." In the Budget bullet "Never resume an agent above ~100k context (bullet 3); spawn fresh with an excerpt of what is left." becomes `Spawn fresh with an excerpt (bullet 3).` Cut each "Why:" sentence from these first words to its full stop: C-1 "Why: a dispatcher adds a hop", C-2 "Why: each extra spec costs", C-3 "Why: every full read is paid", C-4 "Why: every extra agent re-pays", C-5 "Why: a cut mid-edit leaves", C-6 "Why: 0016 took four", C-7 "Why: each resumed turn re-reads", W-1 "Why: partial reads defeat", W-2 "Why: a worktree write would be refused".
- **E-6** (`desk.md`, Questions): "; it supersedes 0013 CB-4 ("main session posts") in desk projects." becomes `. One decision per package (`templates/handoffs.md`). The hook refuses `recommendation_missing`, `question_multiple` (two `?` in the title) and `question_too_long`; the main session checks each `ask_question` line of a handback and has a refused one resent in a DESK block. Two decisions in one body are not detected.` In the `create_delivery` line, "so the example is ... release notes)." becomes `The first word is the title.`
- **E-7** (`terse-mode.md`, Input discipline): "do not poll" becomes `do not poll or follow live (`--watch`, `tail -f`)`; the "Noisy investigation" line becomes `- Noisy output goes to a subagent; tests: exit code, summary counts, SHA, command, `scratchpad/<name>.log`, each FAIL and SKIP.`
- **E-8** (`qa-verification/SKILL.md`, checklist): "Outputs were shown in the chat; ..." becomes `The report carries the REQ-11 items: exit code, summary lines with counts, SHA, command, log path, text of every FAIL and SKIP; a non-zero exit, no summary line or fewer tests than the previous run is FAIL; the full output is on disk outside the repo, and each independent gate reruns the command.`

### 7.4 Hook (`harness/desk-hook.js`)
- `handle(payload, opts)` takes the optional `opts.questionPackage`; only `true` turns the check on. `main()` passes only that option; no environment variable, policy key or payload field sets it, `scratchRoots`, `projectsRoot`, `policyPath` or `run`.
- The check applies to `ask_question` only, after `@<file>` expansion and all existing checks, before the line is queued. It is a pure function called in its own try: a throw refuses that line only, as `recommendation_missing`.
- Title is the first word or `title=`; body is the second word or `body=`; every value given is checked. Characters are Unicode code points; lines split on CRLF, LF, CR, U+2028 and U+2029.
- Codes: `recommendation_missing`, `question_multiple`, `question_too_long`; they match the digest's closed-name pattern (`tt.js:98`). Refusal calls the existing `reject(op, pos[0] || '-', code, raw)` with the unexpanded `raw`, so the stored record has `code` and `line` and no `@<file>` text. A line over 1,024 bytes stays `line_too_long`, stored without text.
- Hints, one per code and at most once per run, are fixed strings naming the code and the remedy. The file's header comment is updated.

## 8. Threat model and security
Sensitive area: none (no money, identity or personal data). The edited hook is an enforcement file, so `appsec` reviews it.

| Case | Handling |
|---|---|
| Unit text is untrusted input to the new check | Linear scans over input already capped (1,024 bytes a line, 16 KB a file); no new file, network or process access; `main()` takes no outside setting (7.4) |
| Refusal text leaks content | Hints are constants; the stored line follows the existing secret and path rules; AC-11, AC-12 |
| The check hides a real question | Refused line stored (`code`, `line`) and counted, resent by the main session (E-6); digest shows the code on `tabtab`, the count only on `local` |
| A short handback hides a finding | REQ-10, REQ-7; gates exempt (REQ-8) |
| Exception-only reporting weakens rule 2 | REQ-11: exit code, summary lines, SHA, command, every FAIL and SKIP stay mandatory |
| Merge on a file instead of a received report | Shape B handed back in full (rule 4); one `Verdict` line and `Head` make it checkable |
| Full output or a log contains a secret | REQ-11: log stays in the scratchpad, excerpts checked first, a secret is a stop-and-report |

Known limits, stated in the README: the check covers the `DESK` route only, not `tt ask_question` on the command line; code that calls `handle()` without the option skips it; a meaningless recommendation ("yes") passes; two decisions in one sentence or in the body pass; other question marks (U+061F, U+2047) are not counted; a title with a URL containing `?` plus a question mark is refused; on `local`, a third word or unknown name is stored without a package check.

## 9. Test and evidence plan
| Criterion | Test | Layer | Profile |
|---|---|---|---|
| AC-1 to AC-8 | string and order checks by `qa-engineer`; `lint.js`; `wc -c` at head and merge base; `git diff` | static | quick |
| AC-9 to AC-12 | `question.test.js`, hook spawned with a payload on stdin, temporary home, `local` backend; AC-12 also `tabtab` against the in-process fake | integration | full |
| AC-13 | same file through `handle()`; diff of `harness/test/`; whole `desk.sh` | unit, static | full |
| AC-14 | `site-data.js --check`; `harness/bin/check` | static, suite | full |

All run in an agent session. `@<file>` cases create a 0700 `mkdtemp` directory under the real scratch root for the uid and remove it at exit. The guard refuses Bash commands naming the hook file: edit it with file tools, exercise it only through `sh harness/test/desk.sh`.

## 10. Deployment and disaster recovery
No server. Path: `CLAUDE.md` rule 4. Applies from the next session after the checkout is updated. Rollback: revert the merge; stored refusals are harmless files. No migration, no backup.

## 11. Legal and compliance
None: no personal data, licence or store rule involved.

## 12. Task list (atomic)
| Code | Task | AC | Owning unit | Depends on | Blocks |
|---|---|---|---|---|---|
| F1-T1 | Hook check, new test file, `desk.sh` entry, README | 9-13, 14 (README) | polyglot-engineer | none | F2-T1 |
| F1-T2 | Templates | 1, 2, 4 | polyglot-engineer | none | F1-T3, F2-T1 |
| F1-T3 | Rules and playbooks | 3, 5-8 | polyglot-engineer | F1-T2 | F2-T1 |
| F2-T1 | Regenerate the site data if stale; full check | 14 | polyglot-engineer | F1-T1, F1-T2, F1-T3 | F2-T2 |
| F2-T2 | Verification chain | 1-14 | qa-engineer, appsec, internal-auditor, quality-office | F2-T1 | none |

## Work packets
| Task | Read (sections / AC ids) | Files touched | Unit |
|---|---|---|---|
| F1-T1 | 6, 7.4, 8; AC-9..14 | `harness/desk-hook.js`, `harness/test/fixtures/desk/question.test.js`, `harness/test/desk.sh`, `harness/README.md` | polyglot-engineer |
| F1-T2 | 7.1, 7.2; AC-1, 2, 4 | `templates/handoffs.md`, `templates/issue.md`, `templates/plan.md`, `templates/spec-tam.md`, `templates/spec-hizli.md` | polyglot-engineer |
| F1-T3 | 7.3; AC-3, 5..8 | `.claude/rules/routing.md`, `.claude/rules/desk.md`, `.claude/rules/terse-mode.md`, `.claude/skills/delivery-management/SKILL.md`, `.claude/skills/qa-verification/SKILL.md` | polyglot-engineer |
| F2-T1 | AC-14 | `site/index.html` | polyglot-engineer |
| F2-T2 | 5, 8, 9 | `docs/kanit/0036-qa.md`, `docs/kanit/0036-appsec.md`, `docs/kanit/0036-folds.md` | qa-engineer, appsec, internal-auditor, quality-office |

More than 8 files: a large job (`routing.md`), `delivery-manager` confirms the split. `polyglot-engineer` is an `UNLOCK_CALLERS` unit and did the rule, template and skill edits of 0024 (P-1, P-2); `tech-comms` writes only `docs/dis/`. F1-T1 to F1-T3 write signature-gated paths: one after another in the main checkout (G-14). Commit subjects name 0036.

## 13. Out of scope
- Checking dependencies, `Blocks` or report shapes by script (would change protected `lint.js`).
- `options` as a desk field (TabTab does not accept it; options go in the body).
- Rewriting existing issues, plans, specs or reports; the output templates of other gate playbooks (shape B wraps them).
- Editing Plane or closing AGNCY items (main session, after delivery).

## 14. Open questions and Spec critic findings
- None open. Not run by the round-1 gates (header): tests, the hook, `harness/bin/check`, dependency and history scans, live TabTab behaviour.

---
## Signature record (CEO only)
Approved by / on: <!-- recorded under approvals/ by harness/approval.js; this line is informational, validity lives in the signature file -->

## Rulings (Type 2)
Reasons: notes section 7.
- R-1 handback limit 10 lines, also written to the decision log (replaces the 25-line decision) — if too tight, one number changes in E-1 and shape A.
- R-2 gate reports handed back in full — more context per report.
- R-3 one template holds all shapes — units open it once.
- R-4 the check is turned on in `main()`, not in `handle()`'s default — a `handle()` caller without the option is unchecked (README says so).
- R-5 "several questions" = two `?` in the title — "A? or B?" is reworded.
- R-6 body limit 5 lines plus 1,500 characters — long context is linked by `source=`.
- R-7 new test file, not additions to `hook.test.js` — one more line in `desk.sh`.
- R-8 full test output goes to the session scratchpad — clearable, so command and SHA must reproduce it.
- R-9 no `software-architect` pass; the board confirmed section 6 — a missed flaw costs a delta plan.

## Assumptions (for the end-of-job report)
- A-1 (Type 3) Lane 1 jobs are one phase F1, need no issue; their code goes in the Task cell of a Work packets table.
- A-2 (Type 3) The hook check applies in every project with this hook and a valid desk config, on both backends.
- A-3 (Type 3) `templates/` is not installed into other projects, so E-1 names the shape B fields.
- A-4 Drafts 0005, 0006, 0007, 0026, 0028, 0029 and 0033 also list `routing.md`, `desk.md`, `desk-hook.js`, `harness/README.md`, `delivery-management`, `qa-verification` or `spec-tam.md`; only 0027 is superseded by 0037 (0028 stays a draft). The later delivery re-reads the current text, anchors edits on quoted text, measures AC-8 from its own merge base and runs its `desk-hook.js` packet after the other, in the main checkout (G-14).

## Scorecard (end of job)
| Measure | Value |
|---|---|
| Spec revisions | |
| Fix rounds | |
| Findings: real / noise / deferred | |
| Regressions | |
| Escaped defects | |
| Tokens used | |
