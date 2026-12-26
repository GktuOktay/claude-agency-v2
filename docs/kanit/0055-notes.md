# Spec 0055 notes (before signature)

Cards: AGNCY-42, AGNCY-44. Written 2026-12-25 by business-analyst, reworked the same day after gate round 1; nothing was run (no shell).

## CEO decisions, as relayed by the main session
No multiple active specs, no batch signing, only a read-only list of what waits for the CEO. After a crash no automatic reset: save the state and report.

## Facts checked in the source
| Fact | Source |
|---|---|
| `approve.sh` needs exactly one active spec per workspace; records go to the main worktree's `approvals/` | `harness/bin/approve.sh:31-32`, `:71`, `:81` |
| `verify` and `verifyBuffer` are exported; `main()` runs only as a script; `verifyBuffer` reasons: no record, changed, other path, invalid, malformed | `harness/approval.js:40-50`, `:119-121` |
| `mainWorktree` and `context` are exported; `pubkeyPath` is null for a harness copy in a linked worktree | `harness/policy.js:333`, `:403-410`, `:628` |
| A linked worktree counts only if its spec is also active in the main checkout | `harness/policy.js:431` |
| `check-fast.sh` copies `harness/` and stubs every `harness/test/*.sh`, so a new suite in `tool tests` needs no edit there | `harness/test/check-fast.sh:14-15` |
| Session budget 33,539 bytes; `lint.js` only warns | `harness/bin/lint.js:695`, `:710` |
| The lint rule tests require `ok    index-budget` on a copy of the repository; `check` runs them | `harness/test/lint-rules.sh:541`, `harness/bin/check:120` |
| `lint.js` pins only the lane-0 line and the last line of `routing.md` | `harness/bin/lint.js:450-454` |
| The three removed fragments each occur once in `routing.md` (read of the whole file) | `.claude/rules/routing.md:32`, `:58`, `:63` |
| The README line to replace | `harness/README.md:312` |

## Byte count (hand count, not measured)
Added lines about 137 + 335 = 472; removals 41 + 29 + 31 = 101; net +371. Session files 33,522 bytes (figure from the main session's first brief): after the change about 33,893, about 57 under the new budget of 33,950, of which 45 are for spec 0056.

## Not checked
- The current total of 33,522 bytes.
- The `statusCheckRollup` and `isCrossRepository` field names of `gh`.
- Cards AGNCY-42 and AGNCY-44 were not opened.
- The round 1 reports were not read (not in the tree).

## Overlaps with other drafts
- 0052 replaces the `Known blocker` bullet of `routing.md`; no shared line, but the delivery that lands second re-checks AC-7.
- 0056, 0057 and the edit of `harness/approval.js` were not read. A later edit of `routing.md`, `lint.js`, `harness/README.md` or `check` by them needs a re-check of AC-7 to AC-9; `verifyBuffer` must keep its signature and reason phrases.
