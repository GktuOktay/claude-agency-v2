# 0038 gate round 1: rulings

Gates `spec-critic` (C), `appsec` (S), `architecture-board` (A) read the joint draft `0038-budget-and-onboarding.md` on 2026-12-20. Verdicts: critic fail (1 HIGH), appsec pass (no HIGH), board conditional approve (1 HIGH). The draft is now two specs: 0038 (brake, hook floor, report, audit) and 0042 (modes, onboarding). Numbers below are those of the new drafts.

Ruling words: taken = the proposed fix; adapted = same aim, other text, reason given.

| Id | Severity | Ruling | Spec | Section / AC changed |
|---|---|---|---|---|
| C-1 | HIGH | taken, with S-01 and A-02; cases go into `guard.sh` as added lines, not a new file | 0042 | Unlocks, REQ-5, 7.3, AC-3, F1-T2 |
| C-2 | MEDIUM | rule taken; its test cases `L` = 1 and 4 cannot occur because S-06 sets a minimum of 20, replaced by a case with edits from 16 to 20 | 0038 | REQ-1, 7.1, AC-1, AC-3 |
| C-3 | MEDIUM | taken | 0038 | REQ-4, AC-4, section 8 |
| C-4 | MEDIUM | taken | 0038 | 7.1 Ceiling, AC-8 |
| C-5 | MEDIUM | taken | 0038 | AC-8, section 10, F1-T2 |
| C-6 | MEDIUM | taken | 0038 | 7.1, E-1 |
| C-7 | MEDIUM | taken, with S-04 | 0038 | section 10, F1-T1, F1-T2 |
| C-8 | MEDIUM | taken, with A-03 and A-04 | 0042 | REQ-9, 7.2, AC-8 |
| C-9 | MEDIUM | adapted: conflicts with S-11; the stricter S-11 wins, one `y` for everything, nothing written on `n` | 0042 | REQ-7, REQ-8, 7.2, AC-7, AC-9 |
| C-10 | MEDIUM | taken; the description rule stands in 0038 E-2, not in the modes text, because `--job` is there; agent file, root `README.md` and `site-data.js` also name the write area | 0038 | Unlocks, E-2, 7.3, AC-9 |
| C-11 | LOW | taken; one example line goes too, the playbook is about 9,650 bytes today | 0038 | 7.3, AC-9 |
| C-12 | LOW | taken | 0038 | 7.1 Save set |
| C-13 | LOW | taken | 0038 | AC-5 |
| C-14 | LOW | taken | 0042 | AC-9 |
| C-15 | LOW | taken | 0038 | 7.2, AC-6, AC-8, section 9 |
| C-16 | LOW | taken, in both specs | both | Unlocks, F2-T1; this file in 0038 F2-T2 |
| S-01 | MEDIUM (HIGH with C-1) | taken | 0042 | see C-1 |
| S-02 | MEDIUM | taken | 0038 | REQ-7, 7.1 Floor, AC-7 |
| S-03 | MEDIUM | taken, also in the stop text | 0038 | REQ-10, 7.1, E-1, section 8, AC-10 |
| S-04 | MEDIUM | taken | both | section 10 |
| S-05 | LOW | taken | 0038 | 7.1, section 8, AC-3 |
| S-06 | LOW | taken; an optional list dash before `Budget:` is allowed | 0038 | 7.1, AC-4 |
| S-07 | LOW | taken | 0038 | 7.1, AC-4 |
| S-08 | LOW | taken | 0038 | REQ-3, 7.1, AC-3 |
| S-09 | LOW | adapted: the host puts `PreToolUse:<tool> hook error: [...]: ` before the refusal (seen in `0004-t1.md`), so the text may stand directly after that prefix | 0038 | 7.2, 7.3, AC-6 |
| S-10 | LOW | taken | 0042 | REQ-10, 7.1, 7.2, AC-4, AC-10 |
| S-11 | LOW | taken | 0042 | REQ-7, REQ-8, 7.2, AC-7, AC-9 |
| S-12 | LOW | taken | 0042 | 7.1, E-2 |
| S-13 | INFO | taken | both | section 8 |
| A-01 | HIGH | taken, first option (Type 1) | 0042 | REQ-1, section 6, AC-1, AC-5, T1-1 |
| A-02 | MEDIUM | taken | 0042 | see C-1 |
| A-03 | MEDIUM | adapted: a kept config still runs the installer after one `Continue?` | 0042 | REQ-9, 7.2, AC-8 |
| A-04 | MEDIUM | taken | 0042 | 7.2, AC-8 |
| A-05 | MEDIUM | taken | both | section 10 |
| A-06 | MEDIUM | taken | 0042 | E-1 |
| A-07 | LOW | taken | 0042 | REQ-6, 7.4, E-2, AC-6 |
| A-08 | LOW | taken | 0042 | AC-6 |
| A-09 | LOW | taken | 0042 | section 8, section 13 |
| A-10 | LOW | taken; number 0010, because draft 0029 claims 0009 | 0042 | AC-11, F1-T6 |
| A-11 | LOW | taken | 0042 | 7.1, 7.2, AC-2 |
| A-12 | INFO | taken | 0038 | 7.2, AC-6, AC-8 |
| N-1 | LOW | taken (round 2, appsec, PASS): only the literal word `models` directly after the script name passes, any other first word is treated like `apply`; the subcommand must be the first argument, else exit 2; two cases added | 0042 | 7.2, 7.3, AC-3 |
| N-2 | INFO | taken (round 2, appsec, PASS): `node harness/bin/site-data.js harness/agency/` must behave as at the merge base | 0042 | AC-3 |
| N-3 | INFO | taken (round 2, appsec, PASS): other hook commands are counted, `hooks: present, <n> other` | 0042 | 7.2 step 6, AC-8 |

Accepted, not folded: none.

Where the model floor went: the check on the Agent call is in 0038 (`loop.js`, needs only `agency-floor.js`); the check on mode and profile entries is in 0042 (the existing config validator).
