# 0056 gate round 1 (before signature)

Gates: `spec-critic` (6 HIGH), `appsec` (3 HIGH). Folded 2026-12-25. Spec: `specs/draft/0056-adopt-existing-repository.md`.

The gate reports were not passed to the unit that folded them; it received the main session's decisions. The finding column restates those decisions. A severity per finding was not passed on, so the column says `not passed on` and only the totals above are known. Round 2 works from the original reports.

## appsec
| Finding | Severity | Answer | Where |
|---|---|---|---|
| S56-1 the repository's own agent files (hooks, MCP servers, same-named agents) act on the session | not passed on | Listed from the agency checkout with read-only git before any session starts in the clone; any hit: stop, show, CEO's yes | ADP-2, REQ-2, AC-6(a) |
| S56-2 a unit could run the repository's code, a package audit or a request to the product | not passed on | Text B of the finding: nothing runs, no request; quoted in the `appsec` and `qa-engineer` briefs, wins over their playbooks | ADP-5, REQ-4, AC-6(b) |
| S56-3 the findings files show where the product is open | not passed on | No agent commits, pushes or opens a PR with them; desk gets counts; the CEO commits after confirming a private remote | ADP-15, REQ-8, AC-6(c) |
| S56-4 the folder's `.git/config` can run commands | not passed on | Only a fresh plain clone, without submodules | ADP-1, section 6 |
| S56-5 a secret could reach a report, log or graph | not passed on | Secret search first, file and line only; env and key files not opened; graph after it and not over a directory with a found secret; rotation asked | ADP-6, ADP-7, ADP-13 |
| S56-6 `protected` says too much | not passed on | Four columns; two cited lines; record scope apart; checker picks five rows, one wrong: all read again | ADP-11, ADP-13 |
| S56-7 a serious finding waits | not passed on | Live or not is stated; HIGH or CRITICAL stops the unit; CEO told at once; goes on only on their word | ADP-3, ADP-14, REQ-6 |
| S56-8 no criterion tests the security rules | not passed on | One criterion, fresh agent, three questions | AC-6 |

## spec-critic
| Finding | Severity | Answer | Where |
|---|---|---|---|
| C56-1 a rule was cut from `routing.md` to save bytes | not passed on | Not cut; net +45 bytes, covered by the 34,060 limit of 0055; lands after 0055 | 7.2 items 1 and 2, AC-3, section 10 |
| C56-2 `git status` does not prove "no source file changed" in a dirty folder | not passed on | The clone starts clean; the first record must be empty | ADP-1, ADP-4 |
| C56-3 list of allowed new files incomplete | not passed on | Full list; `graphify-out/` not counted; checker's result is `docs/adopt/check.md` | ADP-4, ADP-12 |
| C56-4 no closing step | not passed on | The adopt spec moves to `specs/done/` after the page; no proposed spec is active before | ADP-16 |
| C56-5 ops-steward text did not match the tool | not passed on | Answers as JSON, `init --answers` from the product root, Write tool, non-zero exit writes nothing; checked against the source (notes) | 7.2 items 5 to 8, AC-4, AC-5 |
| C56-6 criteria do not prove that only the named text changed | not passed on | Hunks and numstat per file against a written-out merge base | AC-2, AC-3, AC-7 |
| C56-7 QA was to file reports it may not write | not passed on | `business-analyst` files gate reports | F2-T2 |
| C56-8 adopt quick spec undefined | not passed on | CB and PB lines, Lane 3, gates that apply and do not | ADP-3 |
| C56-9 a cut-off handback is not noticed | not passed on | `END <file> rows=<n>`, checked before filing | ADP-12 |
| C56-10 database dispatch and its brief | not passed on | Exception text in Dispatch; brief names `data-core.md` and `access-scope.md` | 7.2 item 4, ADP-10 |
| C56-11 exposure of the findings files | not passed on | Same answer as S56-3 | ADP-15 |
| C56-12 order against 0057 | not passed on | Lands before 0057; if after, the ceilings file joins `Unlocks:` | Header, section 10 |
| C56-13 the architect cannot see the onboarding options | not passed on | The brief carries question keys and options | ADP-8 |
| C56-14 finding on a live product | not passed on | Same answer as S56-7 | ADP-3, ADP-14 |
| C56-15 no database in the product | not passed on | No review runs and the page says so | ADP-10 |

## Round 2
Folded 2026-12-25; all three gates pass. ADP ids are in section 7.1 of the spec. Board findings in full: `docs/kanit/0056-board.md`.

| Finding | Severity | Where answered |
|---|---|---|
| C56-16 | MEDIUM | 7.1 header, Summary, A-2 (with B56-1 and S56-10) |
| C56-17 | MEDIUM | ADP-5, ADP-16 |
| C56-18 | MEDIUM | ADP-3 (CB-1, PB-2); the row and count checks stand in ADP-11 and ADP-12 |
| C56-19 | MEDIUM | ADP-2 |
| C56-20 | not passed on | ADP-1, ADP-2, REQ-2, REQ-4: no session is opened in the clone; added: the clone lies outside the agency checkout |
| C56-21 | LOW | ADP-3 (reports in chat), ADP-4, ADP-13, ADP-15 |
| C56-22 | LOW | ADP-12 |
| C56-23 | LOW | AC-6 |
| C56-24 | LOW | AC-5 |
| C56-25 | LOW | 7.2 item 4 |
| C56-26 | not passed on | Section 14 |
| C56-27 | not passed on | `## Check` and "Not yet tried" cut; `harness/bin/lint.js` has no rule for `refs/` files |
| S56-9 | MEDIUM | ADP-2 (paths and commands, no file printed), ADP-6, ADP-8, ADP-11 |
| S56-10 | not passed on | 7.1 header |
| S56-11 | MEDIUM | ADP-2 (settings named by key only, so S56-9 holds), section 8 |
| S56-12 | MEDIUM | ADP-6 |
| S56-13 | LOW | ADP-13; "finds nothing" is limited to ADP-4's files, because older files there may hold secrets already listed |
| S56-14 | LOW | ADP-2 |
| S56-15 | LOW | ADP-14, ADP-16 |
| S56-16 | LOW | ADP-13 |
| B56-1 | MEDIUM | 7.1 header (one sentence with C56-16) |
| B56-2 | LOW | ADP-5, ADP-3 (PB-2) |
| B56-3 | LOW | ADP-8 |
| B56-4 | LOW | 7.1 scope |
| B56-5 | LOW | ADP-16 |
| B56-6 | LOW | Section 6 |
| B56-7 | INFO | AC-1: limit 11,264 bytes (raised with the narrow appsec check) |
| B56-8 | INFO | No change, as the board says |

Found while folding: `harness/policy.js` puts a path outside the session's workspace in row 7 and gives no decision (`:207`, `:519`). The hooks therefore do not check the adopt spec's signature for files in the clone. Stated in ADP-4 and section 8.

## Narrow appsec check
After round 2, on the changed commands only; result: pass. Folded 2026-12-25.

| Finding | Severity | Where answered |
|---|---|---|
| S-01 a path placed in quotes can run a command | MEDIUM | ADP-2 (only plain ASCII paths go into a command), ADP-5 (holds for every command that takes a path from the repository), section 8 |
| S-02 a value could be printed by the key search | LOW | ADP-2 (fixed list of key names; "A hit may be a value, not a key") |
| S-03 silence read as absence | LOW | ADP-2 (error line; "no listed key found", never "none"), section 8 |
| S-04 ignored files and new commits stay hidden | LOW | ADP-4 (`--ignored`, `git rev-parse HEAD`), ADP-13 |

## Scope decisions of the main session
- Lane 3 instead of Lane 2: trust-boundary findings.
- Third-party or received code is out of scope (own spec later); the reference says stop.
- Uncommitted work is not surveyed.

## Open check of the critic
Does a second `graph-refresh.sh` run overwrite the first graph? No, for two different directories: output goes to `<dir>/graphify-out/` (`harness/bin/graph-refresh.sh:185`, `:243-247`). Details: `docs/kanit/0056-notes.md`. The rule "read one graph before the next run" was therefore not added.

## Delta 1
After the first signature, from delivery round 1: `qa-engineer` fail (only through 0055's README row and QA-1), `appsec` pass with S-05 to S-07. Folded 2026-12-25; the spec is signed again. `Unlocks:` does not grow.

| Finding | Severity | Change |
|---|---|---|
| S-05 | LOW | ADP-6, ADP-13: `LC_ALL=C` in front of every `git grep`, `git log` and `cut` of a secret search |
| S-06 | LOW | ADP-6: commit messages are searched; tag messages are named as not covered |
| S-07 | LOW | ADP-2: a path that starts with `-` goes into no command |
| QA-1 | MEDIUM | ADP-6: minimum patterns P1 to P4, place of `-i`, `name only`; `secrets.md` lists which patterns ran. ADP-13: P3 hits are read by the checker, all other patterns find nothing. New AC-9 |
| QA-2 | LOW | ADP-13: the main session searches `check.md` after it is filed |
| QA-3 | LOW | ADP-7: `<dir>` is a top-level folder with source code, never the root; the baseline names each one (it is written after the graph, so it cannot choose them) |

AC-1: limit 12,288 bytes instead of 11,264, for the pattern list.

### Delta 1, appsec check before the re-signature: pass
Run on git 2.54.0 (Apple) with 42 made-up secret lines and 32 harmless ones; tree, history, message and new-file forms gave the same set and printed no value.

| Id | Severity | Finding | Answer |
|---|---|---|---|
| S-08 | MEDIUM | P3 hits ordinary login code (24 of 32 harmless lines), closing files and stopping the survey | ADP-6 P3: a second, value-requiring search decides; the rest is `name only`; in doubt: found secret |
| S-09 | LOW | P3 misses `SECRET_KEY` and `AWS_SECRET_ACCESS_KEY` | P3 |
| S-10 | LOW | P4 misses a URL with an empty user name | P4 |
| S-11 | LOW | `sk-` hits long hyphenated names | P2 |
| S-12 | INFO | one combined test command was refused by the guard | AC-9 is run exactly as written |

Residual: a short secret or one with spaces in source code is listed only as `name only`; `secret_key_base:` and `<password>x</password>` are not listed. `appsec` adds patterns for the stack. Not run: Linux git, a real repository.
