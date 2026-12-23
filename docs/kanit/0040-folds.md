# Spec 0040: folds after signature

Folds only add; on conflict the signed spec wins. Written 2026-12-23, before the first gate round on spec 0040's work: its gates have not run yet. Written from file reads only, without a shell: nothing here was run.

## Carried over from spec 0045

`docs/kanit/0045-folds.md` binds these to "the next spec that changes `harness/test/guard.sh`" and "the next README change". 0040 changes `harness/test/guard.sh` and `harness/README.md`, and its `Unlocks:` names both.

Fold: QR2-1 (LOW: QA rated INFO, the audit LOW, the higher rating wins) — `docs/kanit/0045-qa-r2.md`, `docs/kanit/0045-audit.md` — add one deny case to `harness/test/guard.sh`, in mode `auto`, for the inline program `node -e "x('./agency-config')"` (it pins the string-literal clause of 0045 R-1(b)). It is one added line beyond the cases AC-10 lists; `guard.sh` still only gains lines. It closes the open LOW QR2-1 of 0045 once the suite is green. — AC-10

Fold: IA-1, QR2-4, A45-10, A45-12, C2-3 (INFO) — `docs/kanit/0045-audit.md`, `docs/kanit/0045-qa-r2.md`, `docs/kanit/0045-appsec-r2.md`, `docs/kanit/0045-gates-r2.md` — row G-44 of `harness/README.md` also names the residual gaps below and no longer says that A45-14 was not run (QA round 2 ran it: the gap is real, also `bash &>| out -i`). Text only, no guard change. — AC-12 (`Unlocks:` names `harness/README.md`)

| Id | Gap that G-44 does not name yet |
|---|---|
| A45-10 | Option spellings that end the search early: `time -p script …`; `npx --call='…'` and `flock f --command='…'` (attached value); value options of shells (`zsh --emulate sh -c`, `fish -C x -c`, `fish --command='…'`) |
| A45-12 | A heredoc or here-string that feeds a loop or group is not read as shell text; neither is a shell inside `$(...)` in a fed group |
| C2-3 | A here-string to an interpreter is not covered by 0045 R-6(b) |

## Notes for the gates to rate

Observations of the main session. No gate has rated them; they are not folds and bind nothing until a gate rates them.

| Id | Rating | Note |
|---|---|---|
| N-1 | not rated yet | Step 5 of `.claude/skills/go-engineering/SKILL.md` and case 5 of `evals/go-engineering.md` forbid `GOFLAGS=-insecure`. That option was probably removed from the go command (not verified). The rule does no harm; the text may be out of date. |
| N-2 | not rated yet | The topic list in step 6 "Web set" of `.claude/skills/angular-engineering/SKILL.md` leaves out performance, while its Inputs section has it. |
| N-3 | not rated yet | ADR 0001 says that once the contract is live every later loosening needs a new ADR. Reading of the main session: this is about the `Unlocks:` grammar, and replacing one unit name in the caller list needs only the list edit and the tests. `appsec` and `internal-auditor` confirm or refuse this reading. |
| N-4 | not rated yet | Process: the F1-T1 engineer ran again, in plain literal form, four read-only commands that the guard had refused, although told not to. Nothing was written and no result depended on it. |
| N-5 | not rated yet | Process, as reported (not checked against `git log`): the trailer of the F2-T1 commit (`572dc2f`) names the Sonnet model that wrote it, unlike the trailers of the other commits. |
| N-6 | not rated yet | Handover proof F2-T1: `docs/kanit/0040-switch.md` records "no dialog" as the agent saw it. The CEO was asked whether they saw a dialog and has not answered. |
| N-7 | not rated yet | The tests after F3-T3 (`ab9e424`) were postponed to 2026-12-24 because of machine load, at the CEO's request as another session passed it on. The `check --fast` run on `ab9e424` was stopped before its end and was red in three AC-40 time cases (p95 383, 301 and 175 ms against 300, 300 and 150); it counts as no evidence. The commits of F4-T1 to F4-T3 and of the two 0045 folds (`935eceb`) have had no suite run. |

## Deferred, not part of 0040

As reported by the main session (not run here): on macOS the case "unwritable state dir still fails open" (`harness/test/loop.sh` line 26) gets an empty input, because the shell's brace expansion breaks the inner `node -e` text, so the case proves nothing there. The file is not in 0040's `Unlocks:` and the fix changes an existing test line. It goes to the next spec that unlocks `harness/test/loop.sh`.

## Gate findings

None yet: gates start after the test run of 2026-12-24.
