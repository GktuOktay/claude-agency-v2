# Internal audit: spec 0047, round 1

Spec: specs/active/0047-backend-only-and-standards-gaps.md (Lane 2)
Gate: internal-auditor
Round: 1
Head: ff9ff0958a2955f4735de3725a17342004bc2a62
Verdict: fail
Open findings: 7 (3 LOW, 4 INFO; 0 MEDIUM or higher)
Result: INCOMPLETE. "Done as signed" is not yet proven: AC-13 and the CI run on PR 137 are pending. I did not start them and do not call their result. No code fix is required. If both pass on this head, nothing below blocks; a re-check only needs those two outputs.

| AC / area | Evidence (my own run or read) | Status |
|---|---|---|
| Signature | literal `approval.js verify` command printed `APPROVED` | ok |
| AC-1 (T1) | `validate` printed `ok profiles/backend-only.yml` | ok |
| AC-2 (T1) | `effective --json` on QA's two-line scratch file (content read first): 22 units, none of the 9 excluded, required ones present, lanes.max 3 | ok |
| AC-3, 4, 5 (T1) | both profile files read: 22 + 9 = 31 = the agent files; block and lists agree; one README row | ok |
| AC-6, 7 (T1) | one DOC-3 and one DOC-2 line; `site-data.js --check`: current | ok |
| AC-8 to 11 (T2) | diff and grep read against §7.3-7.7; index numstat `1 1` (compared by eye, not byte for byte) | ok |
| AC-12 | 12 paths from b1a1928, all Unlocks or 0047 records; nothing under harness/ | ok, base as briefed |
| Chore b1a1928 | three renames active to done, identical blobs | ok |
| Precondition | 3b5e994, 42ab360, ab7ab52 are on origin/main and ancestors of the base | ok |
| CEO-visible text | profile and profiles/README row match the effective config; "no hook refuses" is stated; no profile list found in README.md or site/index.html | ok |
| Folds | no 0047-folds.md | none to check |
| AC-13, CI (PR 137) | main session / CI | PENDING |

QA findings: severities agree (Q-1 to Q-3 LOW, Q-4 and Q-5 INFO; Q-5 matches appsec S-07). "Later spec" is right for all five: the rule text is correct or only narrow in fit, and editing the lines would break AC-8 to AC-10. Draft 0050 not read.

| Id | Severity | file:line | Finding | Triage | Action |
|---|---|---|---|---|---|
| Q-1 | LOW | resilience-logging.md, check LOG-4 | address tested one way; result and session id presence unchecked | defer | 0050 |
| Q-2 | LOW | api-realtime.md:29 | re-signing and same event id unchecked | defer | 0050 |
| Q-3 | LOW | resilience-logging.md, check LOG-3 | natural key in path, request-supplied actor/tenant unchecked | defer | 0050 |
| Q-4 | INFO | resilience-logging.md, LOG-3/4 | no "where one exists" for session id or record id | defer | 0050 |
| Q-5 | INFO | api-realtime.md:21 | DOC-3 limit has no check line | defer | 0050 |
| A-1 | INFO | commit b1a1928 | its subject names 0040, 0041, 0044, no longer in specs/active: merge-rule exception 1 cannot apply | real | merge to main needs the CEO's approval |
| A-2 | INFO | docs/kanit/0047-qa.md | untracked, so the QA evidence is not on any commit; Q-1 to Q-5 are recorded nowhere else for 0047 | real | commit it, and record the five in 0047-folds.md pointing to 0050 (both are packet files) |

## Not run / not proven
- AC-13 and CI: pending.
- REQ-4/REQ-5 marker: whether an installed product repo lacks `harness/agency/core.yml` is unproven (QA too). My grep for it in the installer was refused by the company guard (command naming the agency, not on the allow list); not rephrased, not worked around. If the installer does copy that file, the DOC-2 line never applies in products: worth a check by a permitted route.
- Delivery record on the desk (base SHA, Rulings, Assumptions): not checked.
- Model behavior under the new sentences (spec §9).

## Scorecard (0047)
- job: 0047-backend-only-and-standards-gaps
- date: 2026-12-24
- spec_revisions: 0
- fix_rounds: 0
- findings_real: 2
- findings_noise: 0
- findings_deferred: 5
- regressions: 0
- escaped_defects: 0
- tokens_used: 0
- stop_reason: none

Notes: spec_revisions counts changes after signature; tokens_used not measured. Wrote and committed nothing.
