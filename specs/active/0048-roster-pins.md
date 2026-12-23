# Spec 0048 — the 0042 test pins survive a roster change (quick)

- Status: Draft
- Tier: quick, Lane 1
- Source: defect found after spec 0042: `pins()` in `harness/test/fixtures/agency/modes.test.js` turns red under specs 0040, 0041 and 0044. A trial run of 0040 on a copy added two inputs: a stricter onboarding pin, and the run time of `matrix()` in `helper.js` (trial copy, 0040 session).
- Unlocks: `harness/test/fixtures/agency/modes.test.js`, `harness/test/fixtures/agency/helper.js`, `harness/test/fixtures/agency/roster-43fd998/core.yml`, `harness/test/fixtures/agency/roster-43fd998/profiles/mobile-studio.yml`
- Approved by / on:

Lane reason: test files only, no production code, data model, auth, external call or dependency.

## Summary

- **Problem.** Three assertions of `pins()` compare live repository data with literals taken at 43fd998: two session-start lines (`units 21 sha12 5188a3bb8667`, `units 25 sha12 964c7f8eb86d`) and the whole text of `harness/agency/onboarding.yml`. Specs 0040, 0041 and 0044 change the roster (0040 also `onboarding.yml`), require a green full check and do not unlock this test. `matrix()` runs every subset of the stack options: 8 min 11 s with the five stacks of 0040, about 25 s today (trial copy, 0040 session).
- **Change.** The two session-start pins run the live code against a frozen roster. The same output is also checked on the live roster, with count and hash computed. The onboarding pin compares every line byte for byte except the `stacks` options line, where options may only be appended. `matrix()` keeps every combination it runs today and samples those with appended stacks.
- **Not changed.** No production file. No other assertion.
- **Given up (for the CEO).** (1) A wrong name among appended stack options is not caught by the onboarding pin. (2) Combinations of three or more stacks that include a new one, other than the set of all, are no longer run. **Recommendation for (2): accept.** CI stops a run at 20 minutes and runs take 11 to 14 minutes today (trial copy, 0040 session), so about 8 more do not fit safely; every combination tested today stays.
- **Order.** After 0042 is on `main`; before 0040. Spec 0046 adds lines to `modes.test.js`: the two are implemented one after the other, never in parallel.
- **Merge.** Lines under `harness/test/` change, so the merge into `main` goes to the CEO.

### Which code and which data does a pin run?

```mermaid
flowchart LR
  L[live harness code] --> P[frozen pin: literal]
  F[frozen roster: fixtures] --> P
  L --> V[live check: computed count and hash]
  R[live roster] --> V
```

Description: both checks run the live code; only the data differs. Text equivalent: frozen pin = live code + fixture roster, compared with the 43fd998 literal; live check = live code + repository roster, compared with the same literal carrying computed count and hash.

## Intent

A later spec that adds or removes a unit or a stack, under its own signature, passes these tests within the CI time limit. A change in what the code prints without a user profile still fails them.

## Facts (read in the source)

- The head line comes from `CFG.effectiveOf(file, 'project', ROOT)` (`harness/session-start.js:66,74-75`). It reads `ROOT/harness/agency/core.yml`, `ROOT/profiles/<profile>.yml` when the project names one, and the project file (`harness/bin/agency-config.js:426-445`). It does not read `.claude/agents`.
- So the frozen data is two files: `core.yml` and `profiles/mobile-studio.yml`. The project files are written by the test itself.
- `ROOT` is the parent of the directory that holds `session-start.js` (`:14-15`). A copy of the code in a temporary root therefore reads that root's data. **No production change is needed.** The code must be copied, not symlinked: Node resolves a symlink back to the repository.
- `harness/agency-floor.js` is code and stays live: its gates and envelope are part of the hash, as today.
- `matrix()` (`helper.js:320-342`) multiplies the stack subsets by 576: backend 2 × surface 4 × team 2 × profile 3 × budget 3 × strictness 2 × design 2 (`onboarding.yml`). Six stacks: 64 subsets, 36,864 combinations. Eleven: 2,048 subsets, 1,179,648 combinations. The CI limit is `.github/workflows/check.yml:20`.
- Appended stack options outside the onboarding pin (read in source, not run). `helper.js:266-270` sets up each option alone and requires `init` to succeed; `init` validates its output (`agency-config.js:1022-1026`), and a stack passes only if it is in `core.yml` `stacks` or reads `other-<name>` (`:271`). So an unknown value such as `cobol` is refused. A value that passes this but has no `STACK_UNIT` entry (`:680,730`) passes alone and is refused by `matrix()` beside another enabled unit, because the unit list gets an empty item (`:95,702`). **Not caught:** a name that `core.yml` `stacks` and `STACK_UNIT` both carry.
- A project holds at most 12 stacks (`agency-config.js:287`), so with 13 or more options the set of all fails, as it would today.

## Changed behavior

- [ ] CB-1 — The two roster pins shall run `session-start.js` from a temporary root made at test time: a copy of the live `harness/` without `harness/test/`, with `harness/agency/core.yml` and `profiles/mobile-studio.yml` replaced or added from `harness/test/fixtures/agency/roster-43fd998/`. The literals `SS_PROFILE_43FD998` and `SS_MODELS_43FD998` and the exact whole-output comparison (status, stdout, stderr) stay unchanged.
- [ ] CB-2 — Each of the two fixture files shall be a byte copy of the same file at `origin/dev` when implementation starts. The evidence file records whether it differs from the file at 43fd998.
- [ ] CB-3 — For the same two projects the test shall run the repository's own `harness/session-start.js` and compare the whole output with the same literal, in which only the number after `units` and the 12 characters after `sha12` are replaced by values computed from `C.effectiveOf(<project file>, 'project', REPO)`. No count or hash of the live roster is written in the test.
- [ ] CB-4 — The onboarding pin shall require that every line of the live `harness/agency/onboarding.yml` outside the `options:` line of the `stacks` question equals the literal `ONB_43FD998` byte for byte, with no line added or removed. That line shall be the literal's line with its six options unchanged and in the same order, followed before the closing `]` by zero or more `, <name>` (name: `[a-z0-9-]`, 1 to 30 characters); no name appears twice in the list.
- [ ] CB-5 — Break tests, each a separate run in a scratch copy of the repository, none committed: (a) `' units '` changed to `' unit '` in `session-start.js` fails the mobile-studio pin, the `models:` pin and both live checks; (b) `'models: '` changed to `'model: '` in `modelsLine` fails the `models:` pin and its live check. Each of these four edits of `onboarding.yml` fails the onboarding pin: (c1) `default: en` changed to `default: tr`; (c2) one character of a comment line changed; (d1) the option `de` removed; (d2) `, dotnet` appended to the `stacks` options. (e) One non-floor unit removed from the fixture `core.yml` fails both frozen pins and neither live check.
- [ ] CB-6 — Roster-change run, scratch copy, not committed: one extra unit added to `units:` of `core.yml` with an agent file for it, and one option not yet in the list appended to `stacks.options` of `onboarding.yml`. `modes.test.js` shall end `modes: all passed`. The same edits on the unchanged test file of the base commit shall fail the three old pins.
- [ ] CB-7 — `matrix()` shall run these subsets of the `stacks` options, each with every combination of the other closed options as today: every subset of the first six options in file order; each later option alone; every pair that holds a later option; and the set of all options. The rule holds for any number k of later options and names no unit or stack (64 subsets for k = 0; 65 + 7k + k(k-1)/2 for k of 1 or more, so 110 for k = 5). With six options the subsets, their order, the combinations and the verdict are those of today. The floor check per combination is unchanged. The result line shall read `AC-38 <word>: <n> option combinations (<run> of <possible> stack subsets), no floor violation`, where `<word>` is `exhaustive` only if `<run>` equals `<possible>` and `sampled` otherwise.
- [ ] CB-8 — Runs of `helper.js matrix`: (a) on the unchanged `onboarding.yml`, base and PR head both run 36,864 combinations and the head prints `64 of 64`; (b) in a scratch copy with five options added to `stacks.options`, `core.yml` `stacks` and `STACK_UNIT` (each mapped to the existing `polyglot-engineer`), it prints `sampled`, 63,360 combinations, `110 of 2048`, passes, and takes under 90 s on the host; (c) in a scratch copy with only `cobol` appended to `stacks.options`, it prints `FAIL` and exits non-zero.

## Preserved behavior

- [ ] PB-1 — No other assertion changes. The diff of `modes.test.js` touches only the three assertions of CB-1, CB-3 and CB-4, their helper `startOut` and comments beside them. The project-less pin (`SS_NONE_43FD998`), the `.agency/project.yml` pin, the `site-data.js` pin and the extra-words case stay as they are and on the live repository. The diff of `helper.js` touches only `matrix()` and the comment above it.
- [ ] PB-2 — `git diff --raw --no-renames <base>...HEAD` lists only the `Unlocks:` paths (`helper.js` among them), `docs/kanit/0048-*.md`, this spec and its signature file. `sh harness/bin/check` on the PR head prints `CHECK GREEN (full)`.

## Old and new assertions

| Old | New | New one catches | No longer caught | Still covered by |
|---|---|---|---|---|
| mobile-studio line, live roster, literal count and hash | Literal on frozen roster (CB-1) plus computed line on live roster (CB-3) | Any change of output bytes; a change in how count, merge or hash are computed; an invalid live `core.yml` or profile | A change of live `core.yml` or `mobile-studio.yml` that stays valid: unit added, removed or renamed, gate or envelope added | Loader floor checks (core units, gates, verifiers); a file outside the signed `Unlocks:` sends the PR to the CEO |
| `models:` line, live roster, literal count and hash | Same two checks | The same, plus the `models:` line | A valid change of live `core.yml` | The same |
| `onboarding.yml` equals the literal byte for byte | The same, except appended `stacks` options (CB-4) | Any change outside that line, comments, spacing and line endings included; a removed, renamed or reordered old option; a duplicate | A wrong name among appended stack options | `helper.js` refuses every name except one that `core.yml` `stacks` and `STACK_UNIT` both carry (Facts) |
| `matrix()`: every stack subset with all other options | The subsets of CB-7 | Every combination run today; each appended stack alone, in each pair, and all together | Combinations of three or more stacks that include a new one, other than the set of all | `init` adds one unit per chosen stack (`agency-config.js:730`) |

Lost, stated openly: an accidental but valid edit of the live roster, and an appended onboarding option that is wrong but consistent across the three files, no longer turn these tests red; a fault that needs three or more particular stacks, one of them new, would not be seen. The pins were written to prove that 0042 did not change the output; that proof keeps its full strength on the frozen roster.

A frozen pin still turns red on purpose if a later spec changes the output format, the hash input, `agency-floor.js` or the `core.yml` schema. That spec then has to unlock and update the pin or the fixtures.

## Specs 0040 to 0044 and the other pins

- `.agency/project.yml`: in none of the `Unlocks:` lines of 0040, 0041 and 0044.
- `site-data` pin: all three edit `site-data.js`, but their criteria add unit entries only; the pin checks the usage error answer.
- `onboarding.yml`: only 0040 unlocks it; its AC-7 appends five `stacks` options, which CB-4 allows.
- `modes.yml` (literals added by 0046 CB-6): in none of the three.
- Not checked: 0041 and 0044 were not tried against these tests, and only the unit-name and unit-count lines of the rest of `modes.test.js` were searched. 0040 AC-13 and its old-unit removal concern other files.

## Test and evidence

| Criterion | Test | Profile |
|---|---|---|
| CB-1 | `modes.test.js` passes with both literals unchanged; CB-5 (e) proves the fixture is what is read | harness shell |
| CB-2 | `git show origin/dev:<path> \| cmp - <fixture>` for both; `git diff 43fd998 origin/dev -- <both paths>` recorded | harness shell |
| CB-3 | `modes.test.js`; CB-6 proves it follows the roster | harness shell |
| CB-4 | `modes.test.js`; CB-5 (c1) to (d2) and CB-6 | harness shell |
| CB-5 | Seven runs in a scratch copy, FAIL lines recorded in `docs/kanit/0048-break.md` | harness shell |
| CB-6 | Two runs in a scratch copy, recorded in the same file | harness shell |
| CB-7 | CB-8 (a) and (b); the rule in the diff, read by `qa-engineer` | harness shell, review |
| CB-8 | `node harness/test/fixtures/agency/helper.js matrix` per case; result lines, exit codes and the time of (b) recorded in the same file | harness shell |
| PB-1 | `git diff` of both test files, read by `qa-engineer` | review |
| PB-2 | `git diff --raw`; one full check on the PR head | full |

## Security and operations

No runtime change, secret, token, write, tenant or deploy target: none. Rollback: revert the merge.

## Work packets

| Task | Read (sections / AC ids) | Files touched | Unit |
|---|---|---|---|
| F1-T1 frozen roster, three assertions, matrix subsets, break and roster-change runs | Facts, Changed behavior, Preserved behavior, Test and evidence; `modes.test.js:462-496`; `helper.js:319-354` | `harness/test/fixtures/agency/modes.test.js`, `harness/test/fixtures/agency/helper.js`, `harness/test/fixtures/agency/roster-43fd998/{core.yml,profiles/mobile-studio.yml}`, `docs/kanit/0048-*.md` | polyglot-engineer |

## Out of scope

- Any production file, including `session-start.js`, `agency-config.js`, `core.yml`, `onboarding.yml` and profiles.
- A new check that the roster equals a list of agent files.
- Literal unit counts in other test files.

## Open questions

None.

## Assumptions

- Lane 1 although the change narrows what a test catches; the risk is shown in the table, reviewed by `qa-engineer`, and the CEO sees the merge.
- The evidence that the fixtures give the 43fd998 result is that the two unchanged literals pass on them.
- "Identical to today" for six stack options means the same combinations and verdict; the result line gains the subset figures in both cases.
