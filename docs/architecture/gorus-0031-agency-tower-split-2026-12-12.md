Architecture opinion: spec 0031 (agency-tower to its own repository) | Date: 2026-12-12 | Decision: CONDITIONAL APPROVE
Reviewer: architecture-board (independent of the design author, software-architect). Read: `specs/draft/0031-agency-tower-split.md` (whole), `docs/architecture/tasarim/0031-agency-tower-split.md` (whole), `docs/architecture/STACK.md`, `harness/bin/lint.js:288-296`, `harness/bin/check:135`, `.gitignore`/`.claude/launch.json` grep. No Bash: `git subtree` availability, the 250-file / history size and the host git version are not verified by me (spec leaves them to P0).

## Verdict in one line
The architecture choice is sound and minimal: a history-keeping split, as-is, nested gitignored clone, no new dependency or service. Approve with two cheap folds (A-1, A-3). No ADR is required. STACK.md needs notes only, no status change.

## Decisions and assessment
| # | Decision | Rationale present? | Alternative | Risk | Outcome |
|---|---|---|---|---|---|
| D-1 | `git subtree split` in a throwaway clone | yes (§6, notes) | filter-repo (new Python tool), copy without history | low; deterministic SHA, QA reproduces (AC-1); guarded by `test "$s" = "<split>"` at C-3 | OK. No new tool. `git subtree` presence unverified (P0 owns it; fallback goes back to the board) |
| D-2 | Tower side as-is (T0), no CI, no snapshot | yes (CEO decision) | T2 snapshot + tower CI | tower tests run in no CI, same as today (`check.yml:31-32`) | OK. Removing T2 removes the only new-dependency item (`actions/setup-node`) and the only shared contract the design doc wanted an ADR for |
| D-3 | L1 nested gitignored clone | yes | sibling folder (breaks 2 film tests, roster:check may read `~/.claude/agents`), submodule (`160000` mode sends every agency PR to CEO) | low | OK. L1 is the only layout that keeps both relative reads (`build-roster.mjs:10`, `film.test.ts:183,197`) working unchanged |
| D-4 | Remove 4 tower rows from `harness/tools.json` + 4 expected rows in `tool-watch.sh` | yes (§14, CEO Option A) | keep rows without `where` | low; 4 pins unwatched, accepted | OK. Checked file leaves the repo, so the rows cannot stay (drift loop reads it). Rule-7 call is the CEO's and is recorded |
| D-5 | Same GitHub owner, private | yes | org | visibility is the only irreversible step; CEO-owned (C-2), AC-2 scan gates the push | OK |

## Found unnecessary (no criterion)
None. The design's `agency-contract/` snapshot, tower CI workflow and `roster-export.js` (E1) were dropped by the CEO decision; the spec keeps no layer without a criterion. `harness/test/tool-watch.sh` line 28 (`PIN_FILES`) staying is justified (`sha()` returns "absent").

## Decisions expensive to reverse
- Repository visibility and the exposure of commit metadata: expensive, but external and CEO-owned (C-2, AC-2, counts only). ADR needed: no (private by default, public is a separate envelope decision).
- Agency history: never rewritten (REQ-3, AC-4); the move is revertible. ADR needed: no.
- Cross-repo coupling: the tower reads agency files only through the L1 path layout, one way, read-only. This is a standing rule, not a contract artifact (no schema, snapshot or version). Cheap to undo (`git subtree pull`, revert merge). ADR needed: **no**. Instead record it as a decision-log entry (`docs/KARARLAR.md`, the main session already owes the Q-1 entry) with the sentence "agency never references tower code; tower reads agency files only via the nested layout". The design doc's "ADR draft: yes" is void: it belonged to the T2 snapshot contract, which the CEO removed.

## Conditions (fold, no re-review needed)
1. A-1 below (wording of REQ-2/AC-1).
2. A-3 below (STACK.md write ordering and owner).

## Findings
| Id | Severity | Finding | Recommendation |
|---|---|---|---|
| A-1 | LOW | REQ-2 and §1 say the new repository's "first `main` commit" has the tower tree. With history kept, the first commit is the oldest; the tree equality AC-1 checks is for the tip (`<split>^{tree}`). Text and AC disagree. | Say "the head commit of `main`" in REQ-2 and §1 (fold via `docs/kanit/0031-folds.md` after signature, or fix before it). |
| A-2 | LOW | `.gitignore` gets `/showcase/` (whole folder). Any future agency item placed under `showcase/` is silently untracked and invisible in `git status`. Nothing else lives there today. | Prefer `/showcase/agency-tower/`. Would change REQ-8, AC-7 and P4; acceptable to keep `/showcase/` if the CEO wants the folder reserved for external clones. Accept as residual risk if unchanged. |
| A-3 | LOW | `STACK.md` is board-owned ("Tutan: Architecture board") but P5 assigns its edit to `business-analyst`; the file is `M` in the working tree now (uncommitted), so P5 on the P4 branch can collide or sweep in unrelated edits. | Land or commit the current STACK.md change first (or make the board apply the P5 notes as an `A`-only docs edit). The row note text of AC-11 is fine. |
| A-4 | INFO | Coupling is implicit on the agency side: changes to `.claude/agents/*.md` frontmatter or `docs/film/tanitim-senaryosu.md` now affect an out-of-pipeline repo with no CI. Spec accepts this (§13) and README line 96 says the tower reads these files. | None. Keep the README sentence; it is the only agency-side notice. |
| A-5 | INFO | A `git worktree` or any non-L1 clone of the agency has no nested tower clone, so tower tests and `roster:check` cannot run there (`.claude/worktrees/`, packet agents). | Mention in the README run note or accept. AC-14 already proves the L1 case. |
| A-6 | INFO | §6 options tables omit the status quo ("leave the tower in agency") as an alternative; the CEO decision makes it moot. The design doc still carries T2, A-1..A-5 and "ADR yes", all overridden (spec Summary says so). | None required. Optional: a one-line "superseded by spec 0031 §6" at the top of the design doc (architect's file, not mine). |
| A-7 | INFO | Not verified by the board: `git subtree` on this host (Apple git), repository size, history secret hits, host git version used for the deterministic split. All are P0/AC-2 items. | Gate on P0 as written. If `git subtree` is missing, D-1(b) returns to the board before any install. |
| A-8 | INFO | Work packets are numbered P0, P2..P5 (no P1). Cosmetic. | Ignore or renumber. |

## Integrity checks
- Diagram vs text: §10 flowchart matches the CEO checklist and rollback order. Consistent.
- Owner and location per component: agency (agents, film script, `tools.json`) and tower repo (CEO-written only). Clear.
- Trust boundary: new remote repository; same crossing as §8. Matches the AppSec scope. §8 states "Sensitive area: none" while naming a boundary crossing; harmless, appsec decides.
- Quality attributes: each AC names the measurement command and environment. Complete.
- Scale/cost ceilings: none needed (no service, no spend).
- New dependency: none in agency. `git subtree` is part of git, not a dependency. The CEO is shown no tech decision; the spec itself goes to the CEO for signature.

## STACK.md change
Rows 25 (three), 26 (vitest + jsdom), 27 (Playwright showcase): add the note from AC-11 (`Kod agency-tower reposuna taşındı (spec 0031).`). Keep status (`dene`, `dene`, `değerlendir`) and keep the rows: STACK.md is the company decision record, not an agency-repo inventory. No new row, no retire. Applied by the P5 unit after A-3, not by me now (instructed not to edit STACK.md).

## Unanswered questions
None for the CEO. The board does not need a re-round unless A-1 is rejected or P0 finds `git subtree` missing.
