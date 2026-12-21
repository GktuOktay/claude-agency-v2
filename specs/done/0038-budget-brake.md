# Spec 0038 — budget brake, model floor in the hook, usage report, closing audit
<!-- Header fields and Status values stay English (protocol); content is written in English. -->

- Status: Draft
- Tier: full, Lane 3
- Previous spec: 0016, 0018; 0036 and 0037 must be on `main` first; 0042 (modes, onboarding) ships after this one
- Self-critique: done by the author; gate round 1 folded (`docs/kanit/0038-gates-r1.md`)
- Unlocks: `harness/loop.js`, `harness/bin/usage-report.js`, `harness/bin/site-data.js`, `harness/test/loop.sh`, `harness/test/fixtures/loop/budget.test.js`, `harness/test/fixtures/loop/usage.test.js`, `harness/README.md`, `.claude/rules/routing.md`, `.claude/agents/talent-capacity.md`, `.claude/skills/talent-capacity/SKILL.md`, `.claude/skills/business-analysis/SKILL.md`, `templates/spec-tam.md`, `README.md`, `site/index.html`

## Summary
- Source: CEO request 2026-12-20, Plane items AGNCY-4 and AGNCY-27. Reasons, diagram, coverage per item: `docs/kanit/0038-notes.md` (non-normative).
- Problem: `Budget: N tool calls` is text only; an Agent call can put a gate unit on a cheaper model; no token audit is due after a large job.
- Brake: the registered `loop.js` hook counts each subagent's tool calls, warns once at 80%, stops above 100%. Edits get a short grace; saving state stays open.
- The limit is the brief's number, capped by a constant in the hook; an agent cannot raise its own.
- It counts tool calls, not tokens: the hook payload has no token field. A new script reports tokens after the run.
- Model floor: the same hook refuses an Agent call that puts a gate unit below `sonnet`.
- Closing audit: `talent-capacity` writes a four-part audit after each lane 3 merge; five pre-checks enter the BA playbook.
- Not done: section 13. Unchanged: settings, hook registration, `CLAUDE.md`, installers, existing test lines.
- Risk: a limit that is too low stops good work. The ceiling is measured on past runs first, and the hook fails open.

## 1. Intent
CEO (2026-12-20, relayed): complete the Plane project AGNCY; this is phase 2.

Interpretation: code stops a runaway agent, not a sentence; every large job ends with a look at what burned tokens; no gate gets weaker to save tokens.

## 2. Market summary (Product)
None: internal harness change.

## 3. Requirements (EARS)
- REQ-1 — While a subagent runs, the system shall count its passed tool calls per agent, apart from calls that save state.
- REQ-2 — When the next call reaches 80% of the limit, the system shall warn the agent once, without refusing a file edit.
- REQ-3 — If a call is above the limit, then the system shall refuse it, except a bounded number of file edits and of calls that save state; the final report shall always pass.
- REQ-4 — The limit shall be the smaller of the brief's number and a fixed ceiling. Nothing an agent may edit without a signed spec, and no environment variable, shall raise it, except `COMPANY_LOOP_MAX=0` in the host environment, which turns off the whole hook, model floor included.
- REQ-5 — If the hook cannot read its input or state, then it shall let the call pass; if it cannot read the brief's number, the ceiling applies.
- REQ-6 — After a run, the system shall report per agent the calls, the limit source, the models that really ran, four token columns and the brake state, quoting no text.
- REQ-7 — If an Agent call names a gate unit with a model that is not a known one at `sonnet` or above, then the system shall refuse it, also when the main session calls.
- REQ-8 — When a lane 3 job is merged, `talent-capacity` shall write a closing audit: staffing, performance, token root cause with a cut plan, language. It shall block nothing.
- REQ-9 — The BA shall answer five pre-checks in every full spec: token lifetime, idempotency, tenant isolation, dev/prod secret separation, rollback.
- REQ-10 — If the brake stops a gate unit, then its report shall be `INCOMPLETE` and shall not count as a clean gate.

## 4. User experience
No screen. Agents see the fixed texts of 7.1; the CEO sees the closing audit.

## 5. Acceptance criteria
Hook criteria run `loop.js` as a process with a payload on stdin; `L` is the limit.
- [ ] AC-1 — Count, brief `Budget: 20 tool calls`: two agents of one session are counted apart; a payload without `agent_id` (main session) is never counted; calls of the save set and refused calls are not counted; 5 hook processes started at once for one agent leave a count of 5.
- [ ] AC-2 — Warning, `L` = 20: calls 1 to 15 pass; call 16 as `Read` is refused once (exit 2, text of 7.1), then the same call passes; if calls 16 and 17 are `Edit` they pass and the next other call gets the warning; there is no second warning.
- [ ] AC-3 — Stop, `L` = 20: call 21 as `Read`, `Bash`, `Grep` or `Agent` is refused, also when calls 16 to 20 were edits and no warning was given. Past the limit 10 file edits pass and the 11th is refused, 30 save calls pass and the 31st is refused, `SubagentHandback` still passes. A refused call uses up neither allowance. An edit of `<scratchpad>/../../repo/x`, or through a symlink that leaves the scratchpad, is not a save call; an edit of a brake state file is refused at any count.
- [ ] AC-4 — Limit: brief 20 gives 20; `Budget: 1 tool calls` gives 20; brief 500 gives the ceiling, and so does no number, a number in mid-sentence, or a transcript that is missing, a symlink, a FIFO (answer within 1 s), malformed, or has a first record above 256 KB; an `agent_id` of `../../x` opens nothing outside the session's `subagents` folder. The last valid number in the first user record counts, one in a later record does not. The only environment name that changes the limit is `COMPANY_LOOP_MAX=0`.
- [ ] AC-5 — Fail open: garbage input, an unwritable state directory and an exception forced in the budget step (a directory placed at the counter file's path) each exit 0. Existing `loop.sh` cases pass unchanged; the repeat guard still blocks the 5th identical call of an agent under its limit.
- [ ] AC-6 — `usage-report.js` on generated transcripts prints one row per run as in 7.2: records with one `message.id` counted once, largest value per field; two models in a run both shown; `limit` is `brief` or `ceiling`; `warned` and `stopped` recognised from refusals, and a run that only read the texts of 7.1 in a file shows `ok`; a broken line counted as `skipped`; a symlinked transcript skipped; records after `--until` ignored; a marker string in prompt, description, tool result, type and model name absent from the output. It writes nothing and uses no network or child process.
- [ ] AC-7 — Floor: an Agent call for `appsec` with `haiku`, `claude-haiku-4-5`, `Haiku` or `fable`, and one for ` AppSec ` with `haiku`, exit 2, with and without `agent_id`; it passes with `sonnet`, `opus`, with no `model`, and for `ux-writer` with `haiku`. With the budget exception of AC-5 forced, the floor still refuses.
- [ ] AC-8 — Measurement and live probe in `docs/kanit/0038-measure.md`: the `--until` time; calls per past run by agent type (n, median, p95, maximum), counts only; the shipped ceiling follows the rule of 7.1. One live subagent briefed `Budget: 20 tool calls` is warned at call 16, and its `usage-report.js` row shows `brief` and `warned`.
- [ ] AC-9 — `talent-capacity/SKILL.md` has the closing audit of 7.3 and is at most 10,000 bytes; it, the agent file, the root `README.md` row and `site-data.js` name `docs/kanit/<NNNN>-closing.md` as the second write area; `business-analysis/SKILL.md` has the five checklist items and `templates/spec-tam.md` section 8 the `Pre-checks:` line; lint's playbook and spec-template rules pass.
- [ ] AC-10 — `routing.md` carries E-1 and E-2 (the `INCOMPLETE` sentence included) and no other change, and grows by at most 850 bytes against `git merge-base HEAD origin/dev`; lint prints no `WARN  index-budget`. `harness/README.md` names the brake, the floor, the report script and the limits of section 8.
- [ ] AC-11 — `git -c core.quotePath=true diff --raw --no-renames main...HEAD` names only `Unlocks:` paths, work-packet files, this spec and its signature; no line under `harness/test/` is removed or changed; `sh harness/bin/check` on the PR head prints `CHECK GREEN (full)`.

## 6. Architecture and technology decision
No new dependency. Reused: the `loop.js` hook and the floor table of `agency-floor.js`. Diagram (`CLAUDE.md` rule 9): notes section 8.

| Question | Choice | Rejected, reason |
|---|---|---|
| What is counted | tool calls | tokens at call time: not in the payload; the transcript's format and write timing are undocumented, and parsing it on each call is slow. `maxTurns` only: no warning |
| Where | inside `loop.js` | a new hook entry: needs settings changes; `loop.js` already runs for every tool here, in installed projects and in the container |
| Limit | smaller of brief and ceiling | brief only: may be missing or unreadable; ceiling only: ignores the job |
| Warning | refuse one call | extra context on a passing call: not proven in this repo |
| Floor for Agent calls | here, in `loop.js` | in 0042: it needs only `agency-floor.js`, nothing of the modes, and 0042 would have to write the live hook a second time |

Merge order: 0036, 0037, this, 0042; edits are anchored on quoted text. Drafts 0029 and 0033 touch the same playbooks: the later one re-reads. A rebase that changes signed text is a delta plan and a re-sign.

## 7. Data and API contract
### 7.1 Hook (`harness/loop.js`)
Order: floor, repeat guard, budget; floor and budget each in an own `try`. `COMPANY_LOOP_MAX=0` turns the whole hook off as today; no new variable.

**Floor**, main session included: on tool `Agent` or `Task`, when `subagent_type` (trimmed, lower case) is in `VERIFYING_UNITS`, `model` must be absent or exactly an own key of `MODEL_RANK` ranked at or above `VERIFIER_MODEL_FLOOR` (`agency-floor.js`). Anything else is refused: `MODEL FLOOR: <unit> needs sonnet or above.`

**Budget**, only with an `agent_id`:
- State: files per session and agent in the directory the hook uses today, ids cleaned like `session_id`, mode 600, never through a symlink. The counter file grows by one byte per passed call, so parallel calls are not lost; the warning marker is created exclusively. A refused call is not counted, so edits past the limit = count - `L`. A file edit whose resolved path is a brake state file is refused.
- Brief number: from `<transcript_path without .jsonl>/subagents/agent-<cleaned agent_id>.jsonl`, opened with `O_NOFOLLOW|O_NONBLOCK`, then `fstat` must say regular file; first 256 KB, first user record (cut off there: ceiling). Valid is `Budget: <1 to 4 digits> tool calls` at the start of a line (after an optional `- `) or after `. `; the last valid one counts; a value under 20 counts as 20 (the minimum of `routing.md`). A successful read is kept; a failed one is retried on the next call.
- Ceiling: a constant. Per agent type with at least 5 past runs take the p95 (nearest rank) of all its runs; the ceiling is the highest of these, rounded up to ten, at least 120 (largest packet of `routing.md`: 8 files x 15). Above 200: stop and report, no brake ships.
- Warning point `ceil(0.8 x L)`. Above `L` the stop applies even if no warning was given. File edits: `Write`, `Edit`, `MultiEdit`, `NotebookEdit`; grace 10.
- Save set, not counted: `SubagentHandback`, `ToolSearch`, the tools the hook exempts today, MCP tools ending in `save_work_summary` or `update_issue`, file edits of `<cwd>/STATE.md` and of any file under the payload's `scratchpad_dir`. Paths are compared per segment after resolving `..` and symlinks. Above the limit at most 30 save calls pass, `SubagentHandback` and the exempt tools always. The repeat guard still applies.
- Texts: `BUDGET WARNING (<n>/<L> tool calls): finish the current edit and its check, then report done and left. This call was not run; repeat it only if you need it to finish.` and `BUDGET STOP (<n>/<L> tool calls): only <g> more file edits and saving state are open. Report done, left and any check not run; a review is INCOMPLETE, not PASS; a fresh agent continues.`
- A resumed agent keeps its count and limit.

### 7.2 `harness/bin/usage-report.js [--dir <transcripts>] [--job <NNNN>] [--until <ISO time>]`
Default directory: this project's under `~/.claude/projects/`. Columns: `agent | type | job | models | calls | limit | input | cache_creation | cache_read | output | brake`. `job` is the first four-digit number starting with 0 in the run's description, else `-`. `limit` is `brief` if the reader of 7.1 (exported by `loop.js`) finds a valid number, else `ceiling`. `brake` is `ok`, `warned` or `stopped`, read only from tool results marked as error in which a text of 7.1 stands at the start or directly after the host's prefix `PreToolUse:<tool> hook error: [...]: `. Then totals per type and `skipped: <n>`. Agent and type names are printed only if they match `[A-Za-z0-9_-]+`, models `[A-Za-z0-9._-]+`, else `?`. Files are read as streams; symlinks are skipped. Exit 0 ok, 1 unreadable directory, 2 usage.

### 7.3 Text edits
- **E-1** (`routing.md`, end of the Budget bullet; the number follows the shipped ceiling): `The loop hook enforces N, at most 120: one refused call is the warning at 80%; above N only 10 more edits and saving state pass. A resumed agent keeps its count and limit: resume only for what is left of N, else spawn fresh. A gate unit that got `BUDGET STOP` reports `INCOMPLETE`, never PASS; that is not a clean gate, and a fresh instance repeats it.`
- **E-2** (`routing.md` Lanes, new line after "Fix rounds:"): `Closing audit: after a lane 3 merge the main session has `node harness/bin/usage-report.js --job <NNNN>` run and passes the output and the scorecard to `talent-capacity`, which writes `docs/kanit/<NNNN>-closing.md`; it blocks nothing. Start every Agent description with the spec number.`
- **Closing audit** (`talent-capacity`; replaces step "Token cost" and takes in step "Repeated reads"; the `Token cost:` line of the report template stays), four headings: `Staffing` (missing or surplus units), `Performance` (fix rounds, findings, brake hits per unit), `Token root cause` (the three costliest runs, cause with evidence, files read in full more than once, one concrete cut each, never a cheaper model for a gate), `Language` (breaches of `writing-standards`, `terse-mode`, `ux-writing` as `file:line`). Its step "Format" (no trend, "insufficient data") applies. For room under the size cap the `Bad:` example line goes. The audit holds no transcript text, absolute or home path, user name, session or agent id.
- **Pre-checks** (`business-analysis` checklist; `Pre-checks:` in `spec-tam.md` section 8): `Token lifetime (TTL, refresh, revocation)`, `Idempotency of writes and retries`, `Tenant isolation (for example row-level security)`, `Dev and prod secrets separate`, `Rollback`; each answered or `none` with a reason.

## 8. Threat model and security
Sensitive area: enforcement file (`loop.js`), untrusted transcript text. `appsec` gates.

| Case | Handling |
|---|---|
| Agent raises its own limit | The brief only lowers; the ceiling is in an enforcement file; existing deny rules close transcripts to file edits |
| Pasted text sets the limit | Position rule, minimum 20, ceiling |
| Stop loses work | Warning never refuses an edit; grace of 10; 30 save calls; the handback always passes |
| A cut-off gate reads as clean | `INCOMPLETE` in the stop text and in E-1 |
| Gate unit on a weak or unknown model | Allowlist of known models, own `try` |
| Hook bug traps every session | Own `try`, exit 0; main session never counted; landing rule of section 10 |
| Transcript text reaches the hook | Only a number of at most 4 digits is taken; no blocking open |
| Report or audit leaks prompts | Counts and filtered names only; content rule of 7.3 |

Known limits (README): an agent with Bash can reset the state files or imitate them, the hooks stop accidents, not a determined agent; parallel calls at the limit can pass it by the number running at once; under the limit save calls are unbounded apart from the repeat guard and `maxTurns`; a container run has no `agent_id`, only `maxTurns`; one shell command is one call; `COMPANY_LOOP_MAX=0` also turns off the repeat guard and the floor; linked projects get brake and floor without notice, agents without a budget line (ceiling) and their own agents named like a gate unit included.

## 9. Test and evidence plan
| Criterion | Test | Layer | Profile |
|---|---|---|---|
| AC-1 to AC-5, AC-7 | `budget.test.js`, existing `loop.sh` | integration | full |
| AC-6 | `usage.test.js` | unit | full |
| AC-8 | the script on past runs; one live subagent started by the main session | live | once |
| AC-9 to AC-11 | string checks, `wc -c`, lint, `git diff`, full check | static, suite | full |

All run in an agent session; none needs the CEO's terminal. The new suites start from lines added to `loop.sh`; a deliberately broken case must turn each red (shown, not committed). `qa-engineer` recomputes the measurement with the recorded `--until`.

## 10. Deployment and disaster recovery
No server. Path: `CLAUDE.md` rule 4. Hooks run from the main checkout, so a changed `loop.js` is live at once for every agent and every linked project, before QA. Therefore F1-T1 (steps 1 to 3) and F1-T2 (step 4):
1. measures first;
2. builds and tests outside the main checkout, by README "Hook kaynağı güvenle nasıl değiştirilir" (detached worktree; if the gate refuses there, a scratchpad copy of `harness/`);
3. lands `loop.js` in one full `Write`;
4. before any commit the main session probes: a subagent `Read` and a main-session call pass, then the live run of AC-8.

If a probe fails or subagents are blocked, the main session (never counted) runs `git restore --source=HEAD -- harness/loop.js`, which the guard passes in every mode.

Rollback after the merge: revert it and update the main checkout; the next call uses the old hook. Stopgap: restart the session with `COMPANY_LOOP_MAX=0`; this also turns off the repeat guard and the floor.

## 11. Legal and compliance
None: no personal data, licence or store rule.

## 12. Task list (atomic)
| Code | Task | Depends on | Blocks |
|---|---|---|---|
| F1-T1 | Usage report, measurement, brake, floor | none | F1-T2 |
| F1-T2 | Live probe recorded, then commit | F1-T1 | F1-T3 |
| F1-T3 | Rules, playbooks, agent file, template, READMEs | F1-T2 | F2-T1 |
| F2-T1 | Site data, full check | F1-T3 | F2-T2 |
| F2-T2 | Verification chain | F2-T1 | none |

## Work packets
| Task | Read (sections / AC ids) | Files touched | Unit |
|---|---|---|---|
| F1-T1 | §3 REQ-1..7; §7.1; §7.2; §8; §10; AC-1..8 | `harness/bin/usage-report.js`, `harness/loop.js`, `harness/test/loop.sh`, `harness/test/fixtures/loop/budget.test.js`, `harness/test/fixtures/loop/usage.test.js`, `docs/kanit/0038-measure.md` | polyglot-engineer |
| F1-T2 | §10; AC-8 | `docs/kanit/0038-measure.md` | polyglot-engineer, after the main session's probe |
| F1-T3 | §3 REQ-8..10; §7.3; §8; AC-9, 10 | `.claude/rules/routing.md`, `.claude/agents/talent-capacity.md`, `.claude/skills/talent-capacity/SKILL.md`, `.claude/skills/business-analysis/SKILL.md`, `templates/spec-tam.md`, `harness/README.md`, `README.md` | polyglot-engineer |
| F2-T1 | AC-9, 11 | `harness/bin/site-data.js` (`loop.js` and `talent-capacity` entries), `site/index.html` | polyglot-engineer |
| F2-T2 | §3; §5; §8; §9 | `docs/kanit/0038-qa.md`, `docs/kanit/0038-appsec.md`, `docs/kanit/0038-folds.md`, `docs/kanit/0038-notes.md`, `docs/kanit/0038-gates-r1.md`, `plans/0038-plan.md` | qa-engineer, appsec, internal-auditor, quality-office |

A large job: `delivery-manager` confirms the split. Signature-gated packets run one after another in the main checkout (G-14). Commit subjects name 0038.

## 13. Out of scope
- Model modes, `agency.js`, onboarding, the session-start line: 0042.
- A token brake at call time (the report gathers the data for it); a budget for the main session.
- A hook that sets the model by itself; changing agent frontmatter; the rest of draft 0007, which stays a draft.

## 14. Open questions and Spec critic findings
None open. Round 1 (`spec-critic`, `appsec`, `architecture-board`) is folded; table: `docs/kanit/0038-gates-r1.md`.

---
## Signature record (CEO only)
Approved by / on: <!-- recorded under approvals/ by harness/approval.js; this line is informational, validity lives in the signature file -->

## Assumptions (for the end-of-job report)
- T1-1 (Type 1) The brake counts tool calls, not tokens — section 6.
- R-1 (Ruling) Split from the modes and onboarding part (0042): size, criteria count and wider `Unlocks:` — one more signature.
- R-2 (Ruling) Ceiling from past runs, at least 120, at most 200 — too low stops good work, too high stops late.
- R-3 (Ruling) The warning refuses one call — one repeated call.
- R-4 (Ruling) The hook floor is here, not in 0042 — section 6; if 0042 never ships, the floor still holds.
- R-5 (Ruling) A brief under 20 counts as 20 — a deliberately smaller budget is not enforced below 20.
- R-6 (Ruling) No `software-architect` pass: no new system, the board reviewed section 6 — a missed flaw costs a delta plan.
- A-1 (Type 3) The closing audit reaches `main` with an exception 2 docs PR.

## Scorecard (end of job)
| Measure | Value |
|---|---|
| Spec revisions | |
| Fix rounds | |
| Findings: real / noise / deferred | |
| Regressions | |
| Escaped defects | |
| Tokens used | |
