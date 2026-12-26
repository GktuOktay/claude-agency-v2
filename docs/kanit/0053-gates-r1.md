# 0053 gate round 1: disposition per finding

Folded 2026-12-25 into the unsigned draft. `C53` = `spec-critic`, `S53` = `appsec`, `B53` = `architecture-board` (text: `docs/kanit/0053-board.md`). The `C53` and `S53` report texts are not on disk; the rows follow the main session's fold instructions. `R-8` is the main session ruling that moves the signature binding from product CI to the review gate (API-10).

| Finding | Section / AC changed, or why void |
|---|---|
| C53-1 | void because the CI shell step is removed (R-8) |
| C53-2 | void because the CI shell step is removed (R-8) |
| C53-3 | 7 (header line, contract change, move to done), API-9, API-14 |
| C53-4 | API-9 (one undelivered spec per contract path); the rest void because the CI shell step is removed (R-8) |
| C53-5 | API-11; AC-1 |
| C53-6 | "Facts to try" removed from the spec, F-1 to F-12 in notes section 7; API-15; Summary risk; A-2 |
| C53-7 | 7.1 scope line; API-1 unchanged (AC-2); API-9 (lane 1 quick spec) |
| C53-8 | API-13 |
| C53-9 | API-12 |
| C53-10 | void because the CI shell step is removed (R-8) |
| S53-1 | void because the CI shell step is removed (R-8) |
| S53-2 | void because the CI shell step is removed (R-8) |
| S53-3 | API-9 |
| S53-4 | API-11 |
| S53-5 | API-15; 7.5 (Prism row) |
| S53-6 | 8 (what CI does not prove); the rest void because the CI shell step is removed (R-8) |
| S53-7 | API-15 |
| S53-8 | API-13 |
| S53-9 | API-9 |
| S53-10 | API-9 |
| B53-1 | 6 (runtime libraries); 7.5 (swift and Dart rows) |
| B53-2 | API-15; 7.5 (Prism row); notes F-2 |
| B53-3 | API-12; 7.5 (openapi-typescript row); notes F-1 |
| B53-4 | API-13 |
| B53-5 | covered by C53-7: 7.1 scope line |
| B53-6 | API-12 |
| B53-7 | API-11 |
| B53-8 | 6 (option "Add nothing", checks closed before first use); 7.5; AC-8 |
| B53-9 | API-11 |

Also changed by the R-8 fold: REQ-2, AC-1 to AC-3, AC-7, `qa-verification/SKILL.md` added to `Unlocks:` and F1-T2 (R-11), 7.3, the diagram of section 6.

## Round 2 and rehearsal

Folded 2026-12-25 into the unsigned draft. `C53R2` = `spec-critic` round 2, `S53R2` = `appsec` round 2, `D53` = rehearsal of the section 5 commands. The report texts are not on disk; the rows follow the main session's fold instructions. No new criterion; `Unlocks:`, lane and work-packet files unchanged.

| Finding | Section / AC changed, or why nothing changed |
|---|---|
| C53R2-1 | API-9 (sha256 comes from `shasum`, run by a unit with a shell) |
| C53R2-2 | API-10 (replaced) |
| C53R2-3 | 7.4(d) |
| C53R2-4 | API-9 (one spec per contract path until its delivery is on `main`) |
| C53R2-5 | AC-3 |
| S53R2-1 | API-10 (replaced) |
| S53R2-2 | 7.4(b) (API-9 to API-15); API-14 (packets and gate briefs name the rules) |
| S53R2-3 | API-11 |
| S53R2-4 | API-11, API-14 |
| S53R2-5 | API-9 (`discriminator.mapping`) |
| S53R2-6 | API-15 |
| S53R2-7 | API-9 |
| D53-1 | record only: the AC-1, AC-3 and AC-8 commands were not run in the rehearsal (guard) |
| D53-2 | AC-1 |
| D53-3 | record only: the CEO is told at delivery |
| D53-4 | left as is |
