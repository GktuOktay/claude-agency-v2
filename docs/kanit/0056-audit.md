# 0056 internal audit

Spec: 0056
Gate: internal-auditor
Round: 1
Head: a4625f1429c7558c601d28cdd9e1b994f2c4be1e
Verdict: pass
Open findings: 12
Result: ESCALATE TO CEO, only for the residual-risk decision (more than 3 open LOWs). No defect in the delivered text; no code fix asked. CRITICAL 0, HIGH 0, MEDIUM 0, LOW 6, INFO 6

- Lane 3, delta 1. The spec file's sha256 begins 288246ed2a27, equal to the value in the brief. That the signature is APPROVED is the main session's statement; I did not verify it.
- Base: 64909ef38894e0e1cf7f92c743c6cb79080933bd, confirmed with `git merge-base origin/dev <head>`. The worktree was clean.
- QA-10 is closed: AC-7 passes on this head.

## Criterion to evidence

| AC / threat area | Evidence | Status |
|---|---|---|
| AC-1 | Rerun: the `sed ... \| diff` pipeline printed nothing; `adopt.md` is 12,281 bytes (limit 12,288) | pass |
| AC-2 | Rerun: `git diff -U0` on the six files shows only items 1 to 8 of 7.2, each once. Numstat: `routing.md` 2/1, `ops-stewardship/SKILL.md` 2/2, the other four 1/1 | pass |
| AC-3 | Rerun: 15,503 against 15,458 at the base, difference 45 | pass |
| AC-4 | Rerun: 0, 0, 0 | pass |
| AC-5 | Rerun: `{}` prints a config with `schema: 1`; `{"lang":"xx"}` exits 1 with `bad_answer lang:1` | pass |
| AC-6 | Read, not repeated. The round 2 answers (a) to (f) in `docs/kanit/0056-qa.md` match the criterion. `adopt.md` is still blob dfe636c, the one that reader was given | pass (round 2 evidence) |
| AC-7 | Rerun with `--no-renames`: 15 files. Seven are packet files (six of `Unlocks:` and `README.md`), six are `docs/kanit/0056-*`, plus `plans/0056-plan.md` and the 0056 spec. No 0055 file | pass, QA-10 closed |
| AC-8, lint and site data | Rerun: `LINT GREEN: 103 ok, 0 failed`, `index-budget` ok, one WARN (`fixture-sanitized`, a missing fixture outside this diff); `site map data is current` | pass |
| AC-8, full check | `CHECK_PENDING: a4625f1429c7558c601d28cdd9e1b994f2c4be1e` | pending, main session reads CI |
| AC-9 | Rerun: 4 pattern lines, none with a single quote; P1, P2, P3 with its joined end, and P4 ran on `README.md` without a git error. P3 without its end was not run separately | pass |
| No code after QA round 3 | `git diff 64d6e7f a4625f1`: three added 0056 report files and the 0055 spec back in `specs/active/` (100% same content). Nothing else | pass |
| appsec pass on 6a83ed0 still holds | Between 6a83ed0 and this head, the 0056 delivery files, spec, plan, board, gates and notes files differ only in two lines of `routing.md`. Both are identical to `dev` (TST-10 text). Every other changed path equals `dev`, except the three new 0056 reports | pass |
| Unlocks and work packets | No file outside them, apart from what AC-7 allows | pass |
| `harness/`, `harness/test`, `.github`, `approvals/`, `site/` | No diff against `dev`: 0 deleted lines, no `D` status | pass |
| Modes | All 15 entries are 100644; no symlink or submodule | pass |
| Secrets | A search for key headers and known token shapes in `adopt.md` and the 0056 documents: 0 hits | pass |
| Home path, user name | 0 hits in the 0056 documents and every changed file | pass |
| Cited rules | ACC-3, ACC-4, HRD-1, HRD-8, HRD-9, DBC-1 and TST-1 exist in the files `adopt.md` names | pass |
| Constitution rules | No test touched, no dependency, no scope growth | pass |

## Findings and triage

| Id | Severity | file:line | Finding | Action |
|---|---|---|---|---|
| QA-10 | MEDIUM | branch diff | The branch carried the 0055 move | **Closed** by the AC-7 rerun; not counted as open |
| QA-6 | LOW | `adopt.md`, ADP-7 | Real, accepted | CEO decision, below |
| QA-7 | LOW | `adopt.md`, ADP-14 with ADP-6 | Real, accepted | CEO decision, below |
| S-13 | LOW | `adopt.md`, ADP-6, P3 | Real, accepted. Re-rated: stays LOW | CEO decision, below |
| S-14 | LOW | `adopt.md`, ADP-6, P3 | Real, accepted. Re-rated: stays LOW, because the place is still listed in `secrets.md` | CEO decision, below |
| IA-1 | LOW | `docs/kanit/0056-qa.md:5-8`, `:50`, `:92-94` | Real, defer. The QA report still says round 3, head 64d6e7f, `Verdict: fail`, QA-10 open. The closing note was added by the main session, not by the gate. No clean QA report exists on this head. `CLAUDE.md` rule 4, exception 1 needs QA and appsec reports that name the PR head and are clean | Before `test` -> `main`: a fresh QA confirmation on the final head, or the PR goes to the CEO. QA has used its third round, so this may only be a confirmation of the changed head, with no new fix round |
| IA-2 | LOW | `plans/0056-plan.md:4`; pull request text | Real. Section 5 wants the real merge base in the PR body. The plan says 14f4ca6 and the drafted PR text says bee1e9e; the real base is 64909ef38894e0e1cf7f92c743c6cb79080933bd. I did not read the live PR | Put the real base in the PR body; recompute it if `dev` moves. The plan can stay as history |
| IA-3 | INFO | `docs/kanit/0056-folds.md` | Real. INFO findings QA-4, QA-5 and QA-8 are open after round 2 but are not recorded there, as `routing.md` (Fix rounds) asks | Add three lines when the next report is filed |
| IA-4 | INFO | `docs/kanit/0056-appsec.md:50-53` | Real. A block marked "not part of the report file" was filed with the report. It leaks nothing | Drop the block at the next filing |
| IA-5 | INFO | `harness/skill-ceilings.js` of 0057 (staged, not in this branch) | Real, belongs to 0057; see below | 0057 regenerates its values |
| QA-4, QA-5, QA-8 | INFO | see the QA report | Real, no fix asked | Record under IA-3 |

## Folds
- Format is right for all four: `Fold: <id> — <report> — <what tightens> — <section>`.
- Content only tightens. None grows `Unlocks:`, changes the lane or loosens a criterion. No re-sign is needed.
- QA-7 must be read together with ADP-14: a found secret is still told to the CEO at once. The fold only says that no later step starts before every search has run.
- Limit: the folds file itself says a fold does not reach a later adoption run. `adopt.md` does not contain these four rules. Until a later spec adds them, the main session must copy them into the briefs of ADP-6, ADP-7 and ADP-14 by hand. AC-1 leaves only 7 bytes of room in `adopt.md`.

## For the CEO: four accepted LOW risks (limit is 3)
1. **QA-6:** the code map is built before the document that is meant to list the mapped folders, so the folders have to be taken from the first file listing.
2. **QA-7:** the text does not say whether the secret search continues after the first secret is found, so a survey could stop with some searches not yet run.
3. **S-13:** two ways of writing a password, `secret_key_base:` in Rails and a `<password>` tag in XML, are not found by the standard search, so an agent could open such a file and read the value.
4. **S-14:** a password that is very short, contains spaces or is only letters may be listed as a mere mention, so there would be no alarm and no request to change it.

Recommendation: accept all four for this delivery. They matter only when a real repository is adopted. Before the first adoption, add them to `adopt.md` with a small spec. IA-1 and IA-2 are also LOW, but they are record corrections, not risks to accept.

## Order with spec 0057
Nothing in 0056 breaks; 0057 breaks if its ceilings are not regenerated after 0056 lands. Its staged ceilings file holds sizes from before 0056:

| Skill | Staged ceiling | Size with 0056 | Over by |
|---|---|---|---|
| `software-architecture` | 8,770 | 8,820 | 50 |
| `business-analysis` | 7,620 | 7,730 | 110 |
| `ops-stewardship` | 4,227 | 4,501 | 274 |

- With the staged values, `skill-ceiling` would fail for these three. 0057 section 10 already gives the way: merge `dev`, record the new base, regenerate. Its signature stays valid, because the spec fixes the rule and not the numbers.
- 0056 needs no change to `Unlocks:` as long as it lands first. If 0057 landed first, 0056 would need a delta and a new signature.
- 0057's `path-refs` rule: by reading, the new pointers pass. `refs/adopt.md` exists in its own skill, and the `software-architecture/refs/adopt.md` form is not checked. The rule was not run.
- 0057 commit 6fd1f1b also moves the 0055 spec, the same pattern as QA-10. That file is not in 0057's packets, so under exception 1 it would send the PR to the CEO. Take the move out or make it its own change.

## Merge into `main`
appsec has 2 open findings. If a changed file is in the protected set, exception 1 does not apply and the merge goes to the CEO.

## Scorecard
Signed revisions: 2 (first signature and delta 1). Fix rounds: 1 on the 0056 text (delta 1). QA rounds: 3, appsec rounds: 2. This audit: 5 new findings, all real, 0 noise. Regressions: 0. Escaped defects: none known. Tokens: not measured.

Resource note: QA-0, QA-9 and QA-10 all came from stacking this branch on the undelivered 0055, not from the 0056 text.

## Not run / not proven
- Full check: `CHECK_PENDING: a4625f1429c7558c601d28cdd9e1b994f2c4be1e`.
- `docs/kanit/0056-quality.md` and `docs/kanit/0056-teslim.md` do not exist yet; `quality-office` is the next lane step.
- The secret patterns' hit rates were not retested; that rests on the appsec report.
- No adoption of a real repository was tried (spec section 10 states this).
- Guard refusals: none. The budget hook gave one warning at call 40; the plan file it blocked was read with a later call.
