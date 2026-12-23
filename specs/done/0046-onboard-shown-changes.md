# Spec 0046 — onboarding shows every change before the yes (quick)

- Status: Draft
- Tier: quick, Lane 2
- Source: 0042 findings Q-1 (LOW) and S-22 (INFO); test gaps QA-R6-01 (LOW), A-04, A-05 (INFO). CEO decision 2026-12-23: Q-1 stays open on 0042 and is fixed here.
- Depends on: 0042 merged into `main`. If it is not, work does not start.
- Unlocks: `harness/bin/agency.js`, `harness/test/fixtures/agency/onboard.test.js`, `harness/test/fixtures/agency/modes.test.js`

## Summary
- Problem: `agency onboard` asks one `y` after a list of changes, but the installer it runs can do three things that are not on the list: edit `.claude/settings.json` (old SessionStart command) and write a backup of it, remove unit links, and rewrite the git exclude file to drop lines. In the `present` state the installer's output is also thrown away, so the user never learns of them, nor of a failed link step.
- Change: `harness/bin/agency.js` lists those three before `y`, applies nothing if the project changed since the list was shown, and in the `present` state prints the installer's lines except the merge list and reports a failed link step. Printed paths and installer lines have control and format characters replaced. Three test gaps of 0042 are closed.
- Not changed: `harness/bin/install-project.sh`. Each missing item can be worked out in `agency.js` by reading the project; the backup name carries a time that does not exist yet, so it is listed with the literal `<time>`.
- Cost of that choice: the removal rule exists in two files. CB-1 to CB-3 compare the list with a snapshot diff, so a drift in the tested states turns the suite red.
- Order with 0045: no shared file (0045 edits `harness/guard.js`, `harness/test/guard.sh`, `harness/README.md`). Neither waits for the other. Run them one at a time in the main checkout (G-14); the second one re-runs `sh harness/test/agency.sh` on the merged base.
- Risk: the consent screen of a command that writes hook settings and links changes.

## Intent
The person who types `y` to `agency onboard` sees every change the run will make, and sees what the installer reported. It closes the part of 0042 REQ-7 ("show every write once") that is not met for a project that was installed before.

## Changed behavior
Terms: "the list" is what is printed before `Apply? [y/N]` or `Continue? [y/N]`. A path to be created or changed is a line `  target: <absolute path>` (as today). A path to be removed is a line `  remove: <absolute path>`.

```
Installer targets:
  target: <dir>/.claude/settings.json
  target: <dir>/.claude/settings.json.agency-bak-<time>
  target: <dir>/.git/info/exclude
  remove: <dir>/.claude/agents/<unit>.md
```

- [ ] CB-1 — When `<dir>/.claude/settings.json` is a regular file holding valid JSON with a `hooks.SessionStart` command exactly equal to `node "<this checkout>/harness/session-start.js"`, the list shall hold a `target:` line for the settings file and one for `<dir>/.claude/settings.json.agency-bak-<time>` (`<time>` printed literally). Without that exact command the list holds neither on their account.
- [ ] CB-2 — The list shall hold one `remove:` line for each symlink in `<dir>/.claude/agents` or `<dir>/.claude/skills` whose link text (`readlink`, not resolved) starts with `<this checkout>/` and whose path is not wanted by the config about to be used, and none for any other entry. In every `target:` and `remove:` path, and in the installer lines of CB-4 (newline and tab excepted there), each character of Unicode category Cc, Cf, Zl or Zp is printed as `?`. In addition, in the last segment of a `remove:` path every character outside `[A-Za-z0-9._-]` is printed as `?`.
- [ ] CB-3 — When the text the installer will write to the git exclude file differs from its current text, the list shall hold a `target:` line for that file. A wanted path that the installer skips (`exists, not ours`) gets no exclude line, so a line it already has is dropped; this counts.
- [ ] CB-4 — When the hooks state before the run is `present` and the run does not end `hooks: failed`, after `y` the command shall print the installer's standard output up to, and without, the first line that starts with `<dir>/.claude/settings.json exists: merge the hooks by hand` (all of it when there is no such line), then its standard error, both before the `settings:` line. If the standard output has no such line, the `hooks:` line stays as today and is followed by `onboard: links failed`, exit 1; otherwise the last line and the exit code stay as today.
- [ ] CB-5 (test only, QA-R6-01) — `modes.test.js` shall pin the desk word of the no-config session-start line in two deterministic cases. In each, a temporary `HOME` holds `.config/tabtab/claude-code.url` with the text `http://127.0.0.1:<port>`, and the child gets only `PATH`, `HOME` and `LANG`. A port just bound and closed on 127.0.0.1 gives `en local dotnet`. A stub server gives `en tabtab dotnet`; it is a separate process that listens only on 127.0.0.1, on port 0, and is stopped before the case ends.
- [ ] CB-6 (test only, A-04) — `modes.test.js` shall compare the `economic` and `maximum` entries of `modes.yml` with literals written in the test file from the table of 0042 §7.1, every lane and unit.
- [ ] CB-7 (test only, A-05) — Before its first case `modes.test.js` shall assert that a test `HOME` is a fresh temporary directory and not `os.homedir()`, and stop the suite if it is not.
- [ ] CB-8 — After `y`, once the existing safety check has passed and before the first write, the command shall work out the hooks state and the list again and read `project.yml` again. If the hooks state, a line of the list, or the presence or content of `project.yml` is no longer what it was when the list was printed, the command prints `changed since shown: not applied`, exits 1 and writes and removes nothing.

## Preserved behavior
- [ ] PB-1 — `harness/bin/install-project.sh` is unchanged.
- [ ] PB-2 — Nothing is written or removed before `y`; any other answer writes and removes nothing.
- [ ] PB-3 — A first onboard of an empty project lists the same paths as today, with no `remove:` line, and every case that exists today in `sh harness/test/agency.sh` passes, including the `other` state (`hooks: merge by hand`, exit 1).
- [ ] PB-4 — No line under `harness/test/` is removed or changed; lines are only added.

## Test and evidence
All run in an agent session with temporary `HOME` and temporary git projects. Prompts are answered through the existing pty fixture; the CB-8 cases use a pty script that the test writes at run time, as the existing `.agency` swap case does. None needs the CEO's terminal. Each CB-1 to CB-4 and CB-8 case that expects new output is shown failing on the unfixed `agency.js` before the fix (output kept, not committed as a failing test).

| Criterion | Test | Profile |
|---|---|---|
| CB-1 | `onboard.test.js`: fresh onboard, add the old entry (state `present`), snapshot project and home, run again with `y`, snapshot. In the diff, the backup name `agency-bak-<8 digits>T<6 digits>Z` is normalised to `agency-bak-<time>`; the sorted `target:` and `remove:` paths equal the diff. Second case: a different SessionStart command, no settings or backup line. Third case: state `other` with the old entry (one required deny removed): the same two `target:` lines; exit 1, `hooks: merge by hand`. | harness shell, pty |
| CB-2 | `onboard.test.js`: fresh onboard, narrow the unit list by disabling a non-gate unit in `project.yml`, run again with `y`: `target:` plus `remove:` paths equal the snapshot diff; `remove:` paths equal the paths that disappeared, after the same `?` replacement, at least one. Same run holds a link to a place outside the checkout and a regular file (both not listed, both still there) and a link into the checkout whose name holds a newline, ESC, U+202E and a space (printed on one line with `?` for each). A further run in state `other` (guard matcher changed, old SessionStart entry added, unit list narrowed): `target:` plus `remove:` paths equal the snapshot diff, backup name normalised as in CB-1; last line `hooks: merge by hand`, exit 1. | harness shell, pty |
| CB-3 | The first CB-2 run: the exclude file is in the diff and has a `target:` line. A second run with nothing to change has no line for it. The skipped-path part is in CB-4(c). | harness shell, pty |
| CB-4 | `onboard.test.js`, state `present`: (a) plain second run prints `link: 0 link(s) made, 0 dropped` and neither `merge the hooks by hand` nor `Entries of spec`; ends `hooks: present`, `onboard: done`. (b) project under a parent directory whose name holds U+202E, `.claude/agents` replaced by a regular file: the installer's error text is in the output, with `?` for U+202E; ends `hooks: present`, `onboard: links failed`, exit 1. (c) after a fresh onboard, a wanted agent link replaced by a regular file: the `skip ... (exists, not ours)` line is in the output, the list holds a `target:` line for the exclude file, and the file is in the snapshot diff; ends `hooks: present`, `onboard: done`. | harness shell, pty |
| CB-5 | The two new `modes.test.js` cases pass; with the two expected words swapped both fail (shown, not committed). | harness shell |
| CB-6 | The new `modes.test.js` cases pass; one altered literal turns one red (shown, not committed). QA reads the literals against 0042 §7.1. | harness shell |
| CB-7 | The first output line of `node harness/test/fixtures/agency/modes.test.js` is the `ok` line of this assertion; with `mk('home')` replaced by `os.homedir()` in it the suite stops non-zero (shown, not committed). | harness shell |
| CB-8 | `onboard.test.js`: the run-time pty script changes a file after the prompt appears and before it answers `y`. First case: it adds the old SessionStart entry. Second case, kept config: it edits `project.yml`. Each: output holds `changed since shown: not applied`, exit 1, and the snapshot diff of project and home holds only the file the script changed, with the content the script wrote. | harness shell, pty |
| PB-1, PB-4 | `git diff --numstat main...HEAD -- harness/bin/install-project.sh` is empty; in `git diff --numstat main...HEAD -- harness/test` the deletions column is 0. | git |
| PB-2, PB-3 | Existing AC-7 to AC-10 and S-03 cases; `sh harness/test/agency.sh` exit 0, `agency: <n> passed, 0 failed`. | harness shell, pty |

## Security and operations
- Trust boundary: the content of the project directory is untrusted. Text taken from it that this spec adds or filters: link names (`remove:` lines, CB-2), paths in `target:` lines (the exclude path comes from git's common dir, which the project's `.git` file chooses) and paths inside the installer's lines (CB-4). Characters are replaced as CB-2 says; newline and tab stay in the installer's lines, which are printed after `y`.
- The project can change after the list is shown; CB-8 refuses such a run. A change made after this check, while the installer runs, is not detected.
- No new write, dependency, network call outside loopback in tests, secret, token, tenant or stored data. A second run with nothing to change lists no removal.
- UI states: terminal output only; covered by CB-1 to CB-4 and CB-8.
- Rollback: revert the delivery commit. No config or data format changes.

## Work packets
| Task | Read (sections / AC ids) | Files touched | Unit |
|---|---|---|---|
| F1-T1 list, re-check, installer lines, tests | Changed behavior, Preserved behavior, Test and evidence, Security and operations; CB-1 to CB-8, PB-1 to PB-4; 0042 §7.1 (mode table, for CB-6); `install-project.sh:41-135` and `:145-156`, `onboard.test.js:238-267` (read only) | `harness/bin/agency.js`, `harness/test/fixtures/agency/onboard.test.js`, `harness/test/fixtures/agency/modes.test.js`, `docs/kanit/0046-*.md` (evidence and folds) | polyglot-engineer |

Gates before signature: `spec-critic` and `appsec` (file writes), in parallel. After: `qa-engineer`, `internal-auditor`.

## Out of scope
- Any change to `install-project.sh`, including its backup not being in the exclude block and its exclude write not being atomic.
- Turning a failed link step into `hooks: failed`; any change to the output of the `other` and `hooks: failed` branches, including a failed link step there (the installer output of the `other` branch is not filtered either).
- A listed settings edit, backup, link, removal or exclude write that the installer then refuses (`exists, not ours`, a symlinked `agents`, `skills` or exclude path): the list may name more than is written; CB-4 and the existing `other` output show the refusal line.
- Every other open 0042 finding (S-18 and the carried INFO items).

## Open questions
None.

## Assumptions
- Ruling: Lane 2, not lane 1 — the change is in what is consented to before files are written and it answers an AppSec finding, so `appsec` reads it once — cost if wrong: two extra gate runs.
- Type 3: a removal is marked by the word `remove:`; the backup is shown with `<time>`.
- Type 3: after a failed link step in the `present` state the run ends `hooks: present`, `onboard: links failed`, exit 1 — the hooks are in force, but the units are not linked, so `onboard: done` and exit 0 would mislead.
- The delivery changes files under `harness/test/`, which are in the protected set; below lane 3 the merge into `main` is therefore asked from the CEO (`CLAUDE.md` rule 4).
