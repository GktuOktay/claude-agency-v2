# Quality office record: spec 0023 (merge approval relief), lane 3

Head: f0278e5e1be9548fa142a2b083e92090ff8380a3
PR: #52 | Date: 2026-12-04 | Unit: quality-office
Verdict: OPEN ITEMS (2) — traceability complete, no broken chain; the CEO must decide two escalations (below). No legal opinion given.

Inputs read: `specs/active/0023-merge-approval-relief.md`, `docs/kanit/0023-qa.md` (head f0278e5), `docs/kanit/0023-teslim.md`. AppSec and internal-auditor results are taken from the caller's hand-off (reports not read by this unit); CI-green is the caller's statement, not re-run here.

## 1. Traceability (QA table referenced, not copied: `docs/kanit/0023-qa.md`)

| Requirement | AC | Test (spec Test table) | Evidence | Status |
|---|---|---|---|---|
| Rule 4 block replaces single-line rule | CB-1 | grep -cxF block = 5; old phrases = 0 | QA row CB-1/CB-2; teslim "Kanit" | MET (QA, head 0a4a71c; file unchanged since) |
| Exception 2 (docs/kanit PRs) | CB-2 | same grep | QA row CB-1/CB-2 | MET (same) |
| SKILL.md item 9 merge checklist, fail-closed harness/test check | CB-3 | per-term grep, each = 1; probe of hidden-deletion bypass | QA row CB-3 + re-check on f0278e5 (12 old terms + `--no-textconv`, `.gitattributes`; probe caught) | MET (QA, head f0278e5). Residual: no executable checklist; enforcement is main-session discipline (QA note) |
| AC-31 base pinned | CB-4 | pre-check on pinned hash, mutation (3 breaks) | QA row CB-4; teslim: `rev-list --parents`, `is-ancestor` | MET (QA). CI does not exercise the skip line (spec says so) |
| Desk/settings tests and check pass | CB-5 | node test, desk.sh, check | QA: full check on temp clone "CHECK GREEN (full)" at 0a4a71c; on f0278e5 local run FAILED once on AC-25 timing (50.2 ms), flaky under load; CI full green on head per caller | MET via CI (local f0278e5 run UNCLEAN, see break 3) |
| Guard, signatures, ceo-ops unchanged | PB-1 | `git diff --raw --no-renames main...HEAD` list | QA note 2: local `main` lacks 0022, list also shows 0022 files; 0022 move to `specs/done` outside PB-1 list (teslim S-03) | MET with deviation (recorded; CEO decision) |
| Kept exception-1 conditions verbatim | PB-2 | grep -cF = 1 | QA row PB-2 | MET (QA) |
| routing.md unchanged | PB-3 | grep | QA row PB-3 | MET (QA) |
| policy.sh, desk tests, lint | PB-4 | full check | QA row PB-4; teslim LINT GREEN 86/0 | MET (QA/CI) |

## 2. Break checks
- Orphan tests: none. Test files in the diff are `settings.test.js` (CB-4/CB-5), `check-fast.sh` and `policy.sh` (0022 content, pure additions, 0022 ACs).
- Criterion without test: none. CB-3 has only grep/probe, no executable test (by spec choice: "Mechanical enforcement: none, by choice").
- Stale evidence: QA first-round rows (CB-1, CB-2, CB-4, CB-5, PB-2..4) rest on head 0a4a71c. `git diff --stat 0a4a71c f0278e5` = SKILL.md, spec, teslim only (3 files, no CLAUDE.md, no harness/test). Those rows are not invalidated; CB-3 was re-proven on f0278e5. Void-report rule satisfied for the changed input.
- Break 1 (spec text vs fact): spec CB-4 says confirm 2298fa4 via `git log --merges --first-parent`; teslim shows 2298fa4 is a squash commit (single parent). The pin value is correct; the spec wording and the comment at `settings.test.js` line 51 ("merge commit") are inaccurate. Ruling recorded in teslim; comment fix deferred.
- Break 2 (spec vs scope): PB-1 file list omits `specs/done/0022-*`, `specs/done/0018-*` move and `docs/kanit/0022-*`, which come from 0022 not yet in the local `main`. Verify the list on the PR base (QA note 2).
- Break 3 (evidence cleanliness): local full check on f0278e5 had one load-flaky AC-25 timing FAIL; QA required CI full on the PR head. Caller reports CI green on head; unit did not verify.
- Open LOW findings (AppSec, deferred to follow-up spec): S-04 (item 9 (c) checklist regex), S-05 (missing `--no-color`). Not a blocker per AppSec; they need a follow-up spec number so they do not get lost.
- Unsigned/uncommitted: this record and `docs/kanit/0023-qa.md` are untracked; they must be on the PR head or the exception-2 rules apply (`*-qa.md`, `*-teslim.md` added files are themselves a "send to CEO" trigger in the new rule block).

## 3. Compliance checklist (`templates/uyum-kontrol.md` sections)

| Item | Status | Basis |
|---|---|---|
| Personal data | NOT APPLICABLE (no user data) | Spec changes rule text, a skill checklist and one test; no data collected, stored or transferred. |
| Dependency licenses | NOT APPLICABLE (no dependency change) | Diff touches no manifest or lockfile (`git diff --stat`); not verified against registry because nothing was added. |
| Store rules | NOT APPLICABLE | No mobile work. |
| Accessibility | NOT APPLICABLE | No UI. |
| Security reference | MET (AppSec re-check on f0278e5: PASS, S-01 closed; per caller) | Open LOW S-04, S-05 deferred. |
| Constitution rule 3 (maker never verifies) | MET | QA, AppSec, auditor are separate units; this unit wrote only `docs/kanit/`. |
| Constitution rule 4/6 (envelope) | NOT MET until CEO decides | See escalations. |
| Legal | NOT APPLICABLE | No legal question arises; no lawyer needed. |

## 4. Escalations to CEO (internal-auditor: ESCALATE)
1. The PR edits `CLAUDE.md` rule 4 (the constitution's envelope: merge-to-main approval) and `harness/test/` (`settings.test.js`). The new rule itself says a `harness/` or constitution-affecting diff cannot self-merge; this PR must be merged by the CEO's own decision, not by the exception.
2. PB-1 deviation: the 0022 `active -> done` move (commit b92e886) and carried 0022 docs are outside the PB-1 file list. Record a decision: accept, or split.

Recommendation: merge after the CEO accepts items 1 and 2, once CI-green on f0278e5 is confirmed by him; open a follow-up spec for S-04/S-05 and the `settings.test.js` line-51 comment.

Result line: OPEN ITEMS (2)
