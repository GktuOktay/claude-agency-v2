# Audit 0019, round 1 — head f14a292f7e768056d7ef06b5f4b4a633e5434bd7 (code head f8174c84e03cfcd303e9fbb5d4d88484f826e2ce)

Verdict: FIX REQUIRED — one blocker, evidence only (PB-1). No security escalation.

- Signature: approval.js verify → APPROVED; spec sha256 b940d791c4b1 matches.
- ./harness/bin/check on f14a292: CHECK GREEN (full), penpot 406/0, agency 381/0.
- PB-4 PASS: product-designer.md unchanged vs origin/main; ops-steward.md one appended Penpot sentence, prohibitions byte-identical.
- PB-1 UNPROVEN (blocker): docs/kanit/0019-probes.md has shortened hashes around W-1 only; no before/after-run hashes, no host detect output for W-2..W-7. Live install stopped 2026-12-04T19:02Z (frontend OOMKilled, 938 restarts; backend exit 143), no repo code calls stop. CEO action: shasum -a 256 on the 3 compose files vs probes lines 10-12, note stop cause, record in docs/kanit/0019-pb1.md.
- QA note A (CB-3 1 MB cap): deferred test gap; cap exists (install.js:198, url.js:61-63).
- PB-5 rule 7 PASS: 3 removed lines under harness/test are extensions only.
- Out-of-plan: docs/kanit process evidence and af3c4f7 (0023 move to done) — routing, not blockers.

| # | Severity | Where | Finding | Triage |
|---|---|---|---|---|
| 1 | High (evidence) | docs/kanit/0019-probes.md:9-15 | PB-1 hashes + detect output missing; unexplained 19:02Z stop | real |
| 2 | Info | merge routing | main PR goes to CEO (harness/test changes, glob-named fixtures, af3c4f7) | real (process) |
| 3 | Low | harness/test/penpot.sh up_fresh | size-cap mutant survives | defer |
| 4 | Info | fixtures/penpot/driver.js:10-13 | appsec N-4 | defer |
| 5 | Info | ops-stewardship/SKILL.md:20-21 | wording slightly beyond PB-4 | noise |
| 6 | Info | local main ref | stale vs origin/main | noise |

Next round: re-check PB-1 only; a docs-only commit does not void other gates.
