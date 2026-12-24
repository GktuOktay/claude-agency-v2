# 0040 pre-signature gates, round 1

Folded by `business-analyst` on 2026-12-20 into `specs/draft/0040-engineering-units.md`. Not criteria: the signed spec wins. Reports: `spec-critic` (C), `appsec` (S, PASS with S-01 and S-02 folded), `architecture-board` (A, conditional approve with A-01 to A-06 folded). No CRITICAL or HIGH, so no round 2.

"Merged" means that one text answers several findings.

| Id | Severity | Ruling | Section / AC changed |
|---|---|---|---|
| C-1 | MEDIUM | taken, merged with A-04 | Summary, §7.4 R-1, A-8 (Type 1) |
| C-2 | MEDIUM | taken; the plan is a work-packet file | packet F0-T1, AC-12 |
| C-3 | MEDIUM | taken; 0042 added, because it edits the same files | header, §6 step 0 |
| C-4 | MEDIUM | taken; both packets split | packets F3-T2, F3-T3, F4-T1 to F4-T3; §6; AC-8 |
| C-5 | MEDIUM | taken, merged with S-04 and A-07 | REQ-8 |
| C-6 | MEDIUM | taken, merged with S-05 and A-12 | Summary, §10 |
| C-7 | MEDIUM | taken; `guard.sh` gains lines only | Unlocks, AC-10, packet F1-T2, §13, notes §1 |
| C-8 | MEDIUM | taken, merged with A-06 | Work packets (last paragraph), F4-T3 |
| C-9 | LOW | taken | packets F1-T2, F4-T1 |
| C-10 | LOW | taken | AC-8 |
| C-11 | LOW | taken | AC-7 |
| C-12 | LOW | taken | AC-7, §9 |
| C-13 | LOW | taken, merged with S-08 and A-01 | §10, AC-13 |
| S-01 | MEDIUM | taken | §7.2 (go, rust, npm set), §8 |
| S-02 | MEDIUM | taken | AC-3, §7.3, §8 |
| S-03 | LOW | taken | AC-8, §9 |
| S-04 | LOW | taken, merged with C-5: merged nowhere, not only not to `dev` | REQ-8 |
| S-05 | LOW | taken, merged with C-6: starts at F1-T2 | Summary, §10 |
| S-06 | LOW | taken | AC-12, §7.2 node, §8 |
| S-07 | LOW | taken | §8 |
| S-08 | LOW | taken; search merged with A-01 | AC-10, AC-13, §10 |
| S-09 | INFO | no change needed | none |
| A-01 | MEDIUM | taken; own criterion instead of a line in AC-8 | AC-13, §10 (rollback) |
| A-02 | MEDIUM | taken; reference file, no skill | Unlocks, Summary, REQ-4, AC-3 to AC-5, §6, §7.4, F1-T1, A-7 |
| A-03 | MEDIUM | taken | REQ-4, AC-1, §7.4 P-1 and R-1 |
| A-04 | MEDIUM | taken; "stop, ask the CEO" from C-1 instead of "stop and report" | §7.4 R-1, A-4, A-8 |
| A-05 | MEDIUM | taken | §7.2 web set |
| A-06 | MEDIUM | taken; row position fixed, own hunks only | Work packets (last paragraph), AC-12 |
| A-07 | LOW | taken, merged with C-5; the delta plan chooses the way out | REQ-8 |
| A-08 | LOW | taken | AC-2 |
| A-09 | LOW | taken | A-4 |
| A-10 | LOW | taken | §7.2 web set |
| A-11 | LOW | taken | Summary, notes §3 |
| A-12 | LOW | taken; strictest scope (no engineering work) | Summary, §10 |
| A-13 | LOW | taken, merged with S-02 | AC-3 |
| A-14 | INFO | taken | §6 |
| A-15 | INFO | taken | §7.1, A-3 |

Conflicts between findings:
- **Scope of the pause in linked projects.** C-6 and S-05 stop only jobs of the new stacks and ports; A-12 stops all engineering work. S-05 starts at F1-T2, the other two at F3-T1. Taken: all engineering work, from F1-T2.
  - **Ruling (main session, later; supersedes the line above for C-6, S-05, A-12):** from F1-T2 until the merge and `install-global.sh`, linked projects see the branch's caller list and routing: no Node, Go, Rust, Vue, Angular or port job starts there; other work goes on. Reason: .NET/React/Python/mobile units, gates and their routing are unchanged by the branch. Spec text changed in Summary and §10.
- **Job in an unlisted stack.** C-1 asks the CEO, A-04 stops and reports. Taken: stop and ask the CEO.

To stay under 25,000 bytes the task list and the packet table became one table, and the rejected options and rulings moved to `docs/kanit/0040-notes.md` §3.
