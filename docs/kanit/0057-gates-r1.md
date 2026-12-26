# 0057 gate round 1 (before signature)

Gate: `spec-critic`, verdict pass. Findings as passed by the main session; folded 2026-12-25. Spec: `specs/draft/0057-skill-size-ceiling.md`.

| Finding | Severity | What changed | Where |
|---|---|---|---|
| C57-1 REQ-6 has no criterion | MEDIUM | AC-9 added, proven by the existing matrix row `harness/new-hook.js (harness/*.js)` in `harness/test/policy-driver.js`. No new case, so `Unlocks:` does not grow for it (smaller than a new case) | AC-9, R-6, note under REQ-6, section 9 |
| C57-2 templates do not say when to name the ceilings file | MEDIUM | One sentence in both templates; both files added to `Unlocks:` and the packet; Summary corrected | Unlocks, Summary, 7.5, AC-10, section 10, 12, Work packets |
| C57-3 later Lane 1 or 2 raises ask at the merge | MEDIUM | Recorded as accepted cost | Summary, "For the CEO" |
| C57-4 trust boundary sentence was wrong | MEDIUM | First sentence of section 8 replaced; design unchanged | Section 8, notes |
| C57-5 broken ceilings file not tested | LOW | Syntax error and non-plain-object export added | AC-3, 7.1 |
| C57-6 `path-refs` scope not tested per file kind | MEDIUM | Agent, `SKILL.md`, rule file cases; `refs/` of another skill | AC-6 |
| C57-7 only one gate unit tested | LOW | All six gate units | AC-5 |
| C57-8 dependency on 0052-0054 and a moving `<base>` | LOW | Each on `dev` or cancelled; regenerate if `dev` changes a `SKILL.md` | Section 10, 12 |
| C57-9 parsing and output rules open | LOW | Backtick pairing, fence lines, `.js` not `.json`, warning replaces `ok` | 7.1, 7.3 |
| C57-10 self-checks not named or verified | LOW | Each named beside its test reference; line references read and confirmed | R-5, notes |

Changed while folding, not a gate finding: AC-1 used `node -e` with `harness` words, which the live guard refuses (as reported for C57-1), so an agent session could not prove it. It is now `wc -c` plus a read of the ceilings file.
