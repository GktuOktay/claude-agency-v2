# 0054: internal audit

Spec: 0054
Gate: internal-auditor
Round: 1
Head: d696c10d0a6002ae2d4acb88ca3ddea1e95a6ae0 (docs-only on the QA head cb9ee6ae330c68767fb135b9646e6450fc6184be)
Verdict: CLEAN (no fix round; 4 QA LOWs and audit A-1 go to the CEO; AC-3, AC-5 and AC-6 hold only with the brief's `<base>`, see Q-7)
Open findings: 9 (5 LOW, 4 INFO; no MEDIUM or higher)

Evidence (run by me)
- AC-1: the spec's `sed | diff` is empty, exit 0.
- AC-2: counts 1,1,1,1,1,3,1,1; `grep -o` gives 4.
- AC-3: numstat for `e69fde4..HEAD` matches as written: `local-infra.md` 55/0, five files 1/1, two 1/0, `standards-index.md` 3/2.
- AC-4: 3 rows, each name once. AC-5: 3 added, 0 deleted.
- AC-6: every file in `git diff --raw e69fde4 HEAD` is a packet file, the spec, the plan or `docs/kanit/0054-*`. No harness, workflow or approvals change, no new symlink or gitlink.
- AC-7 (QA's run, checked in CI): run 51813637420 has headSha cb9ee6a, merged into ed4f3bc, success; `LINT GREEN: 103 ok, 0 failed`; `2026-12-25T16:37:50Z CHECK GREEN (full)`. I did not rerun lint, site-data or check, and did not grep the site-data line.
- Signature: `APPROVED`, using the main checkout's `approval.js`, records and public key. It was run with the worktree as cwd, because the main checkout has no `specs/active/0054...` (its `done/` and `draft/` copies have the same sha256, 60b77ff8..., but the record is tied to the `active/` path). My first run from the default cwd said `NOT APPROVED: no approval record`, consistent with that path binding.
- Commit after the QA head: adds only `docs/kanit/0054-qa.md` and `0054-folds.md`.
- PR 153 (base `dev`): head cb9ee6a, check SUCCESS. d696c10 is not on the PR.

| # | Severity | File | Finding | Triage | Reason / action |
|---|---|---|---|---|---|
| A-1 | LOW | commit 7f2f369 (`spec/0055-delivery`, also in `spec/0056-delivery`) | 0054 was moved to `specs/done/` at 19:20, before the QA report (19:39) and before this audit. | real | On a PR head that carries this move, 0054 is not in `specs/active/`, so it does not count as carried under rule 4 exception 1. Do not treat the move as closure; tell the CEO at the merge question. |
| Q-1 | LOW | `local-infra.md` LOC-1 | "the main session applies it" contradicts routing. | real, fold | `routing.md` wins anyway. |
| Q-2 | LOW | same, LOC-3/4 | No path for an existing worktree with changed migrations, or a stale `_build`. | real, fold | It fails closed (stop and report), no data loss. LOW is right. |
| Q-3 | LOW | same, LOC-1 | `up -d` has no `-f`. | real, fold | It would start the directory's default compose file in development. LOW is right. |
| Q-4 | LOW | same, Check section | Two checks cannot fail for the clause they cover. | real, fold | LOC-2 and LOC-13 still state the prohibitions and refusals. LOW is right. |
| A-2 | INFO | `docs/kanit/0054-folds.md`, Q-1 to Q-3 | Q-1 and Q-3 are worded "is replaced by" although folds only add. Q-2's new sentence has the main session drop "the database": it does not say which one, and it gives a worker task to the main session, the same defect as Q-1. | real | Nothing is loosened (Q-2 and Q-4 only tighten; CEO approval for the drop is stricter). Fix the wording in the follow-up text spec. |
| Q-5 | INFO | LOC-2/4 | Odd bucket name; leftovers after clean-up. | accept | Local data only. |
| Q-6 | INFO | `docs/architecture/STACK.md` | One extra sentence per row. | accept | Confirmed; true and harmless. |
| Q-7 | INFO | PR 153 | `merge-base origin/dev HEAD` is ed4f3bc (I confirmed), not e69fde4. As literally written, AC-3, AC-5 and AC-6 are proven only once 0053 is in `dev`. | real | Land 0053 first, then rerun the three. |

Folds: all four add text or tighten; none removes or loosens a criterion, grows `Unlocks:` or changes the lane. The folds file is not on `main`.

Guard rerun by one packet's maker: I found no record of it in the files I read, so I cannot say what was refused or whether rerunning it was legitimate. The delivered text matches the spec byte for byte (AC-1), and the file list is within scope, so it left no visible effect. Name the refusal and the packet to the CEO; do not count it as cleared.

For the merge question (not asked now)
- The 4 open QA LOWs already exceed the limit of 3, so the CEO decides.
- `plans/0054-plan.md`, `0054-board.md`, `0054-gates-r1.md` and `0054-notes.md` are outside the named `Unlocks:` and packet files. A strict reading of exception 1 sends the PR to the CEO for that too.
- `plans/0054-plan.md` names base 7c66140, not the audit base e69fde4 (noise, probably a rebase; not checked).

Scorecard
- Spec revisions: gate rounds 1 and 2 before signature.
- Fix rounds after signature: 0.
- Findings: 6 real (A-1, A-2, Q-1 to Q-4), plus the Q-7 ordering condition; 2 accepted INFO (Q-5, Q-6); 0 noise.
- Regressions: none seen. Escaped defects: not measurable yet. Tokens: not measured.

My own guard note: the loop guard refused one call with its 80% budget warning (a `git diff --stat` of cb9ee6a against `spec/0056-delivery` for the 0054 files). I did not repeat it, so whether the stacked branches changed those files after cb9ee6a is not checked. The log there lists cb9ee6a itself. I wrote nothing.

Files are under `st0054/`: `docs/kanit/0054-qa.md`, `docs/kanit/0054-folds.md`, `.claude/skills/devops-sre/refs/local-infra.md`.
