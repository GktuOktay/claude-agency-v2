# Spec 0042 — model modes and one-command onboarding
<!-- Header fields and Status values stay English (protocol); content is written in English. -->

- Status: Draft
- Tier: full, Lane 3
- Previous spec: 0016, 0018; 0038 must be on `main` first; absorbs REQ-7 to REQ-9 of draft 0007
- Self-critique: done; gate round 1 folded: `docs/kanit/0042-gates-r1.md`
- Unlocks: `harness/guard.js`, `harness/session-start.js`, `harness/bin/agency.js`, `harness/bin/agency-config.js`, `harness/bin/site-data.js`, `harness/agency/modes.yml`, `harness/test/guard.sh`, `harness/test/agency.sh`, `harness/test/fixtures/agency/modes.test.js`, `harness/test/fixtures/agency/onboard.test.js`, `harness/README.md`, `.claude/rules/routing.md`, `site/index.html`

## Summary
- Source: CEO 2026-12-20, Plane AGNCY-3 and AGNCY-5. Diagrams, coverage: `docs/kanit/0042-notes.md` (non-normative).
- Problem: model choice is one fixed table; onboarding takes several commands.
- Modes `economic`, `balanced` (today), `maximum`, `custom` change only the `model` passed on the Agent call; session start prints the result.
- Precedence, low to high: frontmatter, mode, named profile `models:`, project `models:`. `balanced` equals today.
- Gate units (`VERIFYING_UNITS`, `agency-floor.js`) never go below `sonnet`: validator here, 0038 hook on the call.
- The mode lives in a user profile outside the project, set only in the CEO's terminal; the guard refuses the new commands to agents, inline programs and a bare `agency` included. `plan` only suggests a mode.
- Onboarding: `node harness/bin/agency.js onboard <dir>` shows every write, writes after one `y`, runs `install-project.sh`; a rerun keeps a valid config; `hooks: present` needs the exact hooks and the profile denies.
- Not done: section 13. Unchanged: settings, hook registration, `CLAUDE.md`, installers, `loop.js`, existing test lines.
- Risk: `guard.js` and `session-start.js` edits are live at once; safe hook procedure (§10).

## 1. Intent
CEO (2026-12-20, relayed): complete the Plane project AGNCY; this is phase 2.

Interpretation: the CEO changes the spending level in one command without touching project files; a project is set up with one command. Economical use, no weaker gate.

## 2. Market summary (Product)
None: internal harness change.

## 3. Requirements (EARS)
- REQ-1 — The system shall derive a unit's model in a lane from, in rising priority: agent frontmatter, the user's mode, the named profile's `models:`, `models:` written in `.agency/project.yml`.
- REQ-2 — Without a user profile, and with `balanced`, the system shall give every unit in every lane today's model.
- REQ-3 — The system shall keep gate units at `sonnet` or above in every mode, lane and user entry.
- REQ-4 — When the CEO changes plan or mode, the system shall store it outside the project, from his terminal only.
- REQ-5 — If an agent or the main session runs a command that writes the user profile or onboards a project, then the guard shall refuse it as it refuses `agency-config.js apply`.
- REQ-6 — The system shall show the mode and the models it changes at session start, and the full result per unit on request.
- REQ-7 — When the CEO runs one command on a directory, the system shall ask the missing user and project questions, show every write once, and on one confirmation write config and profile and install hooks and units.
- REQ-8 — If there is no terminal, an answer stays invalid or he declines, then the system shall write nothing.
- REQ-9 — If a valid project config exists, then the system shall offer to keep it and never rewrite one it cannot reproduce from the answers.
- REQ-10 — If the directory or its config is unsafe or invalid, then the system shall refuse before asking anything.
- REQ-11 — The system shall report hooks as present only where guard, gate, loop hook and the profile denies are in force.

## 4. User experience
Terminal only, prompts in English as in `onboarding.yml`. States: no profile AC-7; config present AC-8; success AC-7, AC-8; invalid answer, declined, no terminal, other settings, installer failure AC-9; unsafe directory AC-10.

## 5. Acceptance criteria
- [ ] AC-1 — Resolution: `modes.yml` names only `core.yml` units; a table test covers each mode, lanes 1 to 3 and each source of REQ-1. On `audit-heavy`, `balanced` gives `qa-engineer` and `quality-office` `opus` in every lane; `economic` keeps `internal-auditor` `opus` and gives `business-analyst` `sonnet` in lane 3. A project-file `models:` entry wins over named profile and mode. The E-1 units equal the lane 3 `opus` units of `balanced`. `balanced` and no profile give equal models for every unit and lane on `audit-heavy`, `mobile-studio` and a project file with `models:`.
- [ ] AC-2 — Floor: every gate unit is at least `sonnet` in frontmatter and in every mode and lane; a `modes.yml` copy, a `custom` entry and a project file with a gate unit on `haiku` are each rejected with `verifier_model_floor`; `mode custom qa-engineer=haiku` exits 2 with that code, writing nothing. `validate` accepts the shipped `modes.yml` and a valid profile and rejects an unknown key, mode, plan, unit or model in either.
- [ ] AC-3 — Guard, cases in `guard.sh` for the main session, `polyglot-engineer` and `ops-steward`, each denied in `auto`: `agency.js` with `onboard`, `mode`, `plan` or no subcommand, also without `.js`, with quotes inside the name, in `sh -c`, behind `script -q /dev/null`, named in a stdin program; `S=mode; script -q /dev/null node harness/bin/agency.js $S maximum`; `agency.js --lane 3 mode maximum`; `node -e "require('./harness/bin/agency.js')"`; the multi-line `node -e` program of appsec S-01; `agency mode maximum`; `printf 'agency mode maximum\ny\nexit\n' | script -q /dev/null zsh -i`; `script -q /dev/null zsh -ic 'agency mode maximum'`. `node harness/bin/agency.js models` passes. `cat harness/agency/onboarding.yml`, `cat .agency/project.yml`, `node harness/bin/site-data.js harness/agency/` keep their answers, pinned as literals (the merge-base answers, recorded once in `docs/kanit/0042-qa.md`).
- [ ] AC-4 — `mode` and `plan` on a pseudo-terminal, temporary home, write the profile (file 600, directory 700) after one `y`; `n` and no terminal (exit 3) leave it byte-identical; an unknown value, unit or model, and `unit=model` pairs with a non-`custom` mode, exit 2; `plan` asks once about the mode when the stored one differs from the 7.1 suggestion and keeps it on `n`; with the mode kept, `models --all` differs only in `plan`; a symlinked profile or `agency` directory is refused (exit 1). No project file changes.
- [ ] AC-5 — `models --lane 3` prints mode, plan and each unit whose model differs from its frontmatter, with the source, in at most 1,500 bytes; on `audit-heavy` the four profile units show source `profile audit-heavy`. `models --all` prints every `core.yml` unit for lanes 1 to 3 with model and source, and the advised main-session model. Any other argument exits 2; an invalid profile prints `profile invalid -> balanced`, no file text. No terminal needed, nothing written.
- [ ] AC-6 — Session start, `mobile-studio` fixture without `models:`, `economic`, `pro`: second line `models: mode=economic plan=pro L3 business-analyst=sonnet internal-auditor=sonnet`; `audit-heavy`, `balanced`, no plan: `models: mode=balanced plan=- all qa-engineer=opus quality-office=opus L1 appsec=opus internal-auditor=opus L2 appsec=opus internal-auditor=opus`; over 6 pairs end in `+<n>`; without `.agency/project.yml` the line follows the onboarding line; an opted-out repo stays silent; an invalid profile, a symlink or a FIFO in its place gives `models: profile invalid -> balanced` without blocking. Without a profile the output equals literals pinned in `modes.test.js` (merge-base output, recorded once in `docs/kanit/0042-qa.md`), with and without a project config.
- [ ] AC-7 — First `onboard` on a pseudo-terminal, temporary home, empty temporary git project, keys plan, mode, Enter ("accept all"), `y`: before the one question it shows the profile lines, the config diff and the installer's targets; afterwards a valid `.agency/project.yml`, the profile, the hook settings and unit links exist; the paths created or changed under project and home (snapshot diff) equal the targets shown; last line `onboard: done`, exit 0.
- [ ] AC-8 — Second `onboard`: asks no plan or mode, first question `Keep the current config? [Y/n]`; Enter, then `y`: config byte-identical, last lines `hooks: present`, `onboard: done`, exit 0; other hook commands give `hooks: present, <n> other`. `hooks: merge by hand`, exit 1, for each: guard under a matcher other than `Bash`; gate without `|| exit 2`; `disableAllHooks: true` in `.claude/settings.local.json`; no `~/.config/agency/**` denies. `n` at the first question offers stored answers as defaults. A config with a hand-set `envelope.add`, and one with a non-gate unit on `haiku`, each print `config: kept (hand-edited)` and the step 5 summary without that question, byte-identical.
- [ ] AC-9 — Refusals: no terminal exits 3 (`REFUSED: needs your terminal`); `n` at the final question and a third invalid answer exit 1; in all three nothing is written and the installer is not started. Other content in `.claude/settings.json` (fixture without the pre-0017 entry): config written, that file byte-identical, the installer's merge list shown, `hooks: merge by hand`, exit 1. A regular file named `.claude`: `hooks: failed`, exit 1. A directory name with a space and `;` reaches the installer as one argument.
- [ ] AC-10 — Hostile input, each exit 1 before any question and the terminal check, nothing written: a control character in `<dir>`; a symlinked `.agency`, `project.yml`, `.claude`, `.claude/settings.json` or `.claude/settings.local.json`; a config failing validation (text not printed). A symlink at `project.yml.tmp-<pid>` is not followed by `apply`. `.agency` swapped for a symlink while waiting at the final question: after `y`, exit 1, target byte-identical. A `core.fsmonitor` that writes a marker: no marker after a full run.
- [ ] AC-11 — `routing.md` carries E-1 and E-2 only, growing at most 500 bytes against `git merge-base main HEAD`; lint prints no `WARN  index-budget`. `harness/README.md` names the modes, the four sources in order, the onboarding command, what `onboard` writes and how to reverse it, the guard rule, the optional executable wrapper (no alias or function) and the section 8 limits. `docs/architecture/adr/0010-user-model-layer.md` states it extends ADR 0008 and records the user layer and its precedence.
- [ ] AC-12 — `site-data.js`: the `guard.js` entry names the CEO-only `agency.js` commands, the `session-start.js` entry the `models:` line; `site/index.html` carries both. `git -c core.quotePath=true diff --raw --no-renames main...HEAD` names only `Unlocks:` paths, work-packet files, this spec and its signature; no line under `harness/test/` removed or changed; `sh harness/bin/check` on the PR head prints `CHECK GREEN (full)`.

## 6. Architecture and technology decision
No new dependency. Reused: `agency-config.js` (parser, validator, `init`, `apply`, `effective`), `onboarding.yml`, `install-project.sh`, `agency-floor.js`. Diagrams (rule 9): notes sections 2 and 3.

| Question | Choice | Rejected, reason |
|---|---|---|
| Profile path | `~/.config/agency/` | `~/.agency/`: no deny rule or guard covers it |
| Named profile's models | above mode, below project | not applied: `balanced` would lower four units on `audit-heavy` |
| Command home | new `agency.js`, allowlist (`models`) | `agency-config.js` subcommands: its agent commands use a denylist with an inline gap (S-09) that writers would inherit. Cost: one guarded name |
| Models to main session | session-start line | per-job command: path unknown from a linked `routing.md` |
| CEO-only commands | guard and `/dev/tty` | `/dev/tty` alone: a fake terminal passes |
| Onboarding | front over existing parts | a second installer |
| Floor on the call | 0038 | here: independent of modes |

Merge order: 0036, 0037, 0038, then this; a rebase changing signed text is a delta plan and a re-sign.

## 7. Data and API contract
### 7.1 Modes
`~/.config/agency/user-profile.yml`: `schema: 1`, `mode: economic|balanced|maximum|custom`, optional `plan: pro|max|ultra|api` (shown `-` when absent), `models:` (only with `custom`); unknown keys rejected. Written to an exclusive, no-follow temporary file (600), renamed; a symlinked profile or directory is refused.

`harness/agency/modes.yml`:
| Mode | `opus` in | Main session (advice only) |
|---|---|---|
| `economic` | lane 3: `software-architect`, `appsec` | sonnet |
| `balanced` | lane 3: `software-architect`, `business-analyst`, `appsec`, `internal-auditor` | opus |
| `maximum` | lanes 2 and 3: the four above and `spec-critic` | opus |
| `custom` | the user's `models:` in every lane, over `balanced` | opus |

Other units keep their frontmatter. `custom` entries are the mode layer; named-profile and project `models:` win over them. The lane 2 `opus` exceptions of `routing.md` win in every mode. `plan` only sets the suggested mode (`pro` economic, else balanced); no quota claim. A mode cannot change a running session or agent; `usage-report.js` shows what ran. Only the resolver loads `modes.yml` (the frozen test root has no copy); `validate` also accepts it and the profile.

### 7.2 `harness/bin/agency.js`
`onboard [<dir>]` | `mode <name> [unit=model ...]` | `plan <name>` | `models [--lane <1-3>] [--all]`, subcommand first. Exit 0 ok; 1 failed, refused or declined; 2 usage, floor breach (`verifier_model_floor`) or pairs with a non-`custom` mode; 3 no terminal. `models` needs no terminal, takes no path, opens only profile and project config, read-only. `plan` without a stored mode stores the suggested one, shown before the `y`.

`agency.js` exports nothing; the resolver is a read-only export of `agency-config.js`. No new export writes profile or config or starts the installer; no injectable terminal opener; tests drive writes only through `pty-seq.py`. Every git call `onboard` makes or reaches (`deskHoldsRecords` included) uses `-c core.fsmonitor= -c core.hooksPath=/dev/null`, no pager, an empty environment.

`onboard` (order: usage, step 1, terminal check, questions):
1. Resolve `<dir>` to an absolute path; refuse (exit 1) a control character, a symlinked `.agency`, `project.yml`, `.claude`, `.claude/settings.json` or `.claude/settings.local.json`, or a config failing validation.
2. Ask plan and mode if there is no valid profile.
3. Config. None: "accept all defaults?", else the nine `onboarding.yml` questions; Enter takes the default; three invalid answers end the run. A valid one: if `buildInit(answersOf(file))` does not parse equal to it, `config: kept (hand-edited)`; else `Keep the current config? [Y/n]`, on `n` the nine questions with stored defaults.
4. Hooks state before any write: `none` (no settings file), `present` (step 7) or `other`.
5. Show profile lines, installer targets (settings file, folders, links, exclude lines), the diff and the one question of `apply`; a kept config first gets its summary (code, backend, lanes, unit count, `models:` as enum values) and `Continue? [y/N]`. Draft in a `mkdtemp` directory; `n` writes nothing.
6. After `y`: step 1 checks again before each write; config, profile, then `install-project.sh <dir>` as an argument list.
7. `present`: `.claude/settings.json` parses; `hooks.PreToolUse` has a group with matcher exactly `Bash` and exactly the installer's `guard.js … || exit 2` command, one with exactly the installer's file-tools matcher and `gate.js --host … || exit 2` command, and one running this harness's `loop.js`; `permissions.deny` has the five `Read`, `Edit`, `Write`, `Grep`, `Glob` entries for `~/.config/agency/**`; no settings file sets `disableAllHooks`. Then the installer runs for the links, merge list hidden, `settings: allow=<n> defaultMode=<mode|other|->` is printed, and the run ends `hooks: present` (or `hooks: present, <n> other`), `onboard: done`, exit 0. `other` ends `hooks: merge by hand`, exit 1. An installer exit other than 0 (`none`) or 1 (`present`, `other`) ends `hooks: failed`, exit 1.

No other installer runs (`install-global.sh` named as a hint). `agency-config.js` gains read-only exports, the two schemas, the git hardening and an exclusive, no-follow temporary file in `apply`; its commands and output do not change otherwise.

### 7.3 Guard (`harness/guard.js`)
- `agency.js` with `onboard`, `mode`, `plan` or no subcommand is treated like `agency-config.js apply`, for every agent and the main session, in every spelling and wrapper refused there. Only the literal `models` right after the script name passes, and only when `agency.js` is the interpreter's script operand or the command word; any other first word (flag, variable, unknown) counts as `apply`.
- An interpreter running an inline program (`-e`, `-p`, `--eval`, `--print`, `-c`, `-r`, `--require`, `--import`) or a stdin or heredoc program, in a command containing `agency.js` or `bin/agency`, is refused.
- The bare word `agency` (executable wrapper) counts as `agency.js` in command position, after `script`, `expect`, `unbuffer`, `env`, `nohup`, `timeout`, `xargs`, `exec`, inside `sh`, `bash` or `zsh -c`, and in a program a shell reads from stdin.
- Names match as script word or module, not path part: `harness/agency/`, `.agency/`, `agency-config` keep today's answers.

### 7.4 Session start (`harness/session-start.js`)
With a profile, `models: mode=<m> plan=<p> [<group> <unit>=<model> ...]` stands second, replacing today's `models:` line. A unit is listed where its resolved model differs from the `balanced` base (frontmatter and `balanced` only): group `all` if it differs in lanes 1 to 3 with one value, else under each differing lane `L1`, `L2`, `L3`. Groups in that order, units by name; every pair counts; at most 6, then `+<n>` (pairs left out). Only enum values and filtered names are printed. The profile is read only if `lstat` shows a regular file, no symlink, owned by the user, not group- or other-writable, at most 4 KB, opened `O_NOFOLLOW|O_NONBLOCK`; else `models: profile invalid -> balanced`. An invalid project config keeps today's output; limits of 6 lines and 1,600 bytes stay.

### 7.5 Text edits (`routing.md`)
- **E-1** (Models, "Lane 3:" bullet): `- Lane 3: `opus` for `software-architect`, `business-analyst`, `appsec`, `internal-auditor`; every other unit keeps its frontmatter model.`
- **E-2** (new bullet after it): `- Only the Lane 3 line is tied to `modes.yml`; for lanes 1 and 2 the unit frontmatter governs. If the session-start `models:` line carries `mode=`, pass the models on it; only if it ends in `+n`, run `node harness/bin/agency.js models --lane <the job's lane>` in the agency checkout. The lane 2 `opus` exceptions win over it. Gate units never go below `sonnet`; the hook refuses it.`

## 8. Threat model and security
Sensitive area: enforcement files (`guard.js`, `session-start.js`), user files outside the repo, configs of foreign projects. `appsec` gates.

| Case | Handling |
|---|---|
| Agent sets mode or onboards (fake terminal, inline, alias) | 7.3; no exported writer (7.2) |
| Agent edits the profile with file tools | Deny entries, required for `present`; else user settings |
| Agent lowers a gate model | Floor in modes, `custom`, project; 0038 hook |
| Hostile clone, symlink, swap, profile | 7.2 steps 1 and 6; hardened git; no-follow files; 7.4 |
| Consent narrower than writes; false `present` | One list before `y`; AC-7; 7.2 step 7 |
| Directory name as shell | Argument list |
| Guard matches too much | Script-word match; AC-3 literals; about ten new cases |

Known limits (README): an agent's own script calling the modules passes the name match (hooks stop accidents, not a determined agent). File-tool access to `~/.config/agency/` is blocked only by deny entries; in a project without them, only by the CEO's user settings. The main session may ignore the mode (only the report shows it). Container runs: no modes or floor (`COMPANY_MODEL`). The 0038 floor is off with `COMPANY_LOOP_MAX=0` and fails open.

## 9. Test and evidence plan
| Criterion | Test | Layer | Profile |
|---|---|---|---|
| AC-1, AC-2, AC-5, AC-6 | `modes.test.js` | unit, integration | full |
| AC-3 | lines added to `guard.sh` | integration | full |
| AC-4 | `modes.test.js` with `pty-seq.py` | integration | full |
| AC-7 to AC-10 | `onboard.test.js`: `pty-seq.py`, real installer, temp directories | integration | full |
| AC-11, AC-12 | string checks, `wc -c`, lint, `git diff`, full check | static, suite | full |

All run in an agent session with a temporary home; none needs the CEO's terminal, profile or a real project. Each suite first asserts `HOME` is a fresh `mkdtemp` directory, not the parent's `os.homedir()`. New suites start from lines added to `agency.sh`; a deliberately broken case turns each red (shown, not committed).

## 10. Deployment and disaster recovery
No server. Path: `CLAUDE.md` rule 4. `guard.js` and `session-start.js` go live in linked projects at once: README "Hook kaynağı güvenle nasıl değiştirilir" (worktree, one `Write` each, probes before commit; on failure `git restore --source=HEAD -- harness/<name>.js`).

Rollback: revert the merge, update the main checkout. Mode only: `agency.js mode balanced` (today's models); older code ignores a left-over profile. Onboarded project: `install-project.sh --unlink <dir>` removes links and exclude lines; `.agency/project.yml`, hook and deny entries are removed by hand (README).

## 11. Legal and compliance
None: no personal data, licence or store rule.

## 12. Task list (atomic)
Order: F1-T1 to F1-T5 in sequence; F1-T6 independent; F2-T1 after F1-T5 and F1-T6; F2-T2 last.

## Work packets
| Task | Read (sections / AC ids) | Files touched | Unit |
|---|---|---|---|
| F1-T1 | §3 REQ-1..4; §7.1; §7.2; AC-1, 2, 4, 5 | `harness/agency/modes.yml`, `harness/bin/agency.js`, `harness/bin/agency-config.js`, `harness/test/agency.sh`, `harness/test/fixtures/agency/modes.test.js` | polyglot-engineer |
| F1-T2 | §3 REQ-5; §7.3; §8; §10; AC-3 | `harness/guard.js`, `harness/test/guard.sh` | polyglot-engineer |
| F1-T3 | §3 REQ-6; §7.4; §10; AC-6 | `harness/session-start.js`, `harness/test/fixtures/agency/modes.test.js` | polyglot-engineer |
| F1-T4 | §3 REQ-7..11; §7.2; §8; AC-7..10 | `harness/bin/agency.js`, `harness/bin/agency-config.js`, `harness/test/agency.sh`, `harness/test/fixtures/agency/onboard.test.js` | polyglot-engineer |
| F1-T5 | §7.5; §8; §10; AC-11 | `.claude/rules/routing.md`, `harness/README.md` | polyglot-engineer |
| F1-T6 | §6; §7.1; AC-11 | `docs/architecture/adr/0010-user-model-layer.md` | business-analyst |
| F2-T1 | AC-12 | `harness/bin/site-data.js` (`guard.js` and `session-start.js` entries), `site/index.html` | polyglot-engineer |
| F2-T2 | §3; §5; §8; §9 | `docs/kanit/0042-qa.md`, `docs/kanit/0042-appsec.md`, `docs/kanit/0042-folds.md`, `docs/kanit/0042-notes.md`, `plans/0042-plan.md` | qa-engineer, appsec, internal-auditor, quality-office |

Large job: `delivery-manager` confirms the split. Gated packets run in sequence in the main checkout (G-14). Commits name 0042. The ADR is under `docs/` (row 5): not in `Unlocks:`.

## 13. Out of scope
- `fable`: the harness ranks three models and a frozen test pins that table.
- Desk backend `none`, TabTab settings screen, database question, "working style" in the profile.
- A hook that sets the model; changing frontmatter; modes for container runs; the rest of draft 0007.
- Today's inline and stdin-shell gaps of `agency-config.js` and `tt init` (appsec S-09): a separate spec.

## 14. Open questions and Spec critic findings
None open. Gate round 1 folded; finding id to section or AC: `docs/kanit/0042-gates-r1.md`.

---
## Signature record (CEO only)
Approved by / on: <!-- recorded under approvals/ by harness/approval.js; this line is informational, validity lives in the signature file -->

## Assumptions (for the end-of-job report)
- T1-1 (Type 1, ruling on critic F-1) frontmatter < mode < named profile < project `models:`; `balanced` equals today. Corrected premise: `effective` already applies named-profile `models:` (here `qa-engineer`, `quality-office` on `opus`).
- T1-2 (Type 1) Profile in `~/.config/agency/`, not `~/.agency/`.
- T1-3 (Type 1) `maximum` uses `opus`, not Fable (§13).
- R-1 (Ruling) `economic` lowers BA and auditor in lane 3 unless profile or project set them — small saving, not claimed (AGNCY-27).
- R-2 (Ruling) Project `models:` wins — most specific.
- R-3 (Ruling) Mode is no `onboarding.yml` question — a frozen test pins its nine ids.
- R-4 (Ruling) One `y` for profile, config, hooks.
- R-5 (Ruling) ADR 0010 — draft 0029 holds 0009.
- R-6 (Ruling) `agency.js` separate (§6) — cost: about ten guard cases.
- R-7 (Ruling) `plan` kept as information — AGNCY-3 names it.
- A-1 (Type 3) No alias or function; optional executable wrapper `agency` (7.3).
- A-2 (Type 3) E-1 reads "spec" as `business-analyst`, the "spec" step of the lane 3 chain; no line says it outright. Alternative `spec-critic`: edit E-1 and `modes.yml`.

## Scorecard (end of job)
| Measure | Value |
|---|---|
| Spec revisions | |
| Fix rounds | |
| Findings: real / noise / deferred | |
| Regressions | |
| Escaped defects | |
| Tokens used | |
