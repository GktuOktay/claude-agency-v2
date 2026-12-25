# Spec 0055 — gate round 1 (before signature) and answers

`spec-critic` and `appsec` both failed. This unit did not have the two reports: ids, content and severities below come from the main session's briefs. "n/s" = severity not stated in a brief.

| Finding | Severity | Answer | Where |
|---|---|---|---|
| S55-1 | HIGH | No command is printed. A name in `specs/done/` is silent; a copy that differs from a signed spec says so; versions are counted; gone trees skipped | REQ-3, 7.1, AC-1, AC-2 |
| S55-2 | n/s | Answered by removing all commands | REQ-3, 7.1, AC-1 |
| S55-3 | n/s | Every character outside printable ASCII is `\uXXXX`; space runs collapse; title on its own line, cut at 60; fork marked | 7.1, 7.2, AC-4, AC-5 |
| S55-4 | MEDIUM | The dead-agent rule forbids reset, restore, stash, clean and `git add -A`, deletes nothing without CEO approval, and names the loss under temporary folders | 7.3, section 8 |
| S55-5 | n/s | `lstat` on `specs`, `specs/active` and the file; symlinked `approvals/` makes every spec unsigned | 7.1, AC-3 |
| S55-6 | n/s | `GIT_*`, `GH_REPO`, `GH_HOST`, `GH_DEBUG` removed; stderr discarded. Test cases: `GIT_DIR` at another repository leaves the output unchanged; a `gh` stub's stderr leaves no trace | 7.1, AC-6 |
| S55-7 | n/s | New header and last line | 7.1 |
| C55-1 | n/s | `routing.md` proven by a diff with exactly four hunks | AC-7 |
| C55-2, C55-6, C55-12, C55-13 | n/s | Old cut table dropped; three removals only | 7.3, 7.4, AC-7 |
| C55-3 | HIGH | Same bullet: `STATE.md` only without a desk config; spawn limit "Quota out or third death: Stop and report" | 7.3 |
| C55-4 | HIGH | The parked-job bullet says one spec per `specs/active/` | 7.3 |
| C55-5 | n/s | The script lists the current directory's repository; the copy under test lies outside the fixture | 7.1, section 5 |
| C55-7 | n/s | Both check entry shapes defined; other shapes are bad output; field names marked unprobed, first task of F1-T1 | 7.2, AC-5 |
| C55-8 | n/s | `not listed:` lines follow the rows; `nothing waits` only with neither | 7.1, AC-3 |
| C55-9 | n/s | Look-alike letters are now visible as escapes | 7.1, AC-4 |
| C55-10, C55-14 | n/s | PR cases, `WAITING TESTS GREEN` in `check`, `context(..)` call, unreadable spec, heading with `PRs: not checked` | 7.2, R-1, AC-3, AC-5, AC-9 |
| C55-11 | MEDIUM | README sentence of S51-4 (spec 0051) given as exact old and new text with "onay vermez"; `harness/README.md` is in `Unlocks:` | 7.5, AC-8, header |

## Change against the main session's decisions
A `WARN  index-budget` is not harmless: `harness/test/lint-rules.sh:541` asserts `ok    index-budget` on a copy of the repository, so a warning fails `check`. The draft raises `SESSION_BUDGET` in `harness/bin/lint.js` from 33,539 to 33,950 (main session's figure: this spec's growth and 45 bytes of spec 0056; R-5, AC-7). No file under `harness/test` names the old number (grep for 33539 and 33,539), so no test changes.

## Round 2

Both gates passed. Ids, content and severities come from the main session's brief; "n/s" = not stated.

| Finding | Severity | Answer | Where |
|---|---|---|---|
| S55-8, C55-20 | MEDIUM, n/s | Dead-agent bullet replaced with the brief's exact text: keep the tree, no checkout, switch or `worktree remove`, stage named files only, record the branch | 7.3 |
| S55-9 | LOW | `\` and `\|` are escaped; a space in a file name is `\u0020` | 7.1, AC-4 |
| S55-10 | LOW | Header asks for matching name, sha12 and tree | 7.1 |
| C55-16, S55-11 | MEDIUM, n/s | First line, PR heading and last line always printed; `no spec waits for a signature` | 7.1, AC-3 |
| S55-12 | LOW | AC-1 asserts the last line of 7.1 | AC-1 |
| S55-13, C55-21 | LOW, n/s | Failed lstat, listing or read is `not listed:` with a fixed phrase; missing `specs` or `specs/active` is silent | 7.1, AC-3 |
| S55-14 | INFO | A non-regular entry is not opened; section 8 names the dropped variables as 7.1 does | 7.1, section 8 |
| C55-15 | MEDIUM | `(not signable: one per workspace)`; every stdout line has a 7.1 or 7.2 shape and names no signing command | 7.1, AC-1 |
| C55-17 | MEDIUM | Spec 0056 drops its 45-byte cut. Bullets 137 + 454 = 591, removals 41 + 29 + 31 = 101, growth 490; 33,522 + 490 + 45 = 34,057, limit 34,060 (rise 521). Hand count, confirmed by lint at delivery | Summary, R-5, AC-7 |
| C55-18 | LOW | AC-7 gives the end of the `lint.js` comment line | AC-7 |
| C55-19 | LOW | `more may exist` at 50 entries | 7.2 |
| C55-22 | LOW | Both syntax steps of `check` name the new files | AC-9 |
| C55-23 | LOW | F1-T2 depends on F1-T1 | section 12 |
| C55-24 | LOW | Read-only `gh pr view` compares the three fields; a difference stops the task | 7.2 |
| C55-25 | LOW | "three phrases removed"; fate of the 0018 CB-10 phrase and the resume bullet stated | Summary, 7.4 |

Open for spec 0056 (not edited in this round): its 7.2 still removes the 45-byte phrase and states net 0.

## Delta 1

2026-12-25, after signature; the first signature is void and the spec is re-signed. Source: QA round 1 on the delivery head (CI red), relayed in the main session's brief. No gate ran on this delta when it was written.

| Finding | Change | Where |
|---|---|---|
| `check-fast.sh` requires every `harness/test/` entry to be named in `harness/README.md`; AC-8 allowed one changed line, so both could not pass | Two fast map rows (`waiting.js`, `waiting.sh` => `tools.sh`); numstat 3 and 1; AC-9 names `check-fast.sh` green | 7.5, AC-8, AC-9, section 9 |
| A listed entry that `lstat` or the read reports as missing was silent | It is `not listed:`; case on Linux, elsewhere `SKIP` with the reason | 7.1, AC-3 |
| Cases missing from the criteria | `no spec waits` never beside a row; escaping of `not listed:` path, `differs from` name and path, branch heading; 10 s timeout, wrong type of `title` or `isCrossRepository`, no `more may exist` under 50; 7.2 lists the two types as bad output | AC-3, AC-4, AC-5, 7.2 |

`Unlocks:` and the work packets are unchanged: `harness/README.md`, `harness/bin/waiting.js` and `harness/test/waiting.sh` were already named. R-4 stands.
