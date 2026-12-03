# Kalite ve uyum kaydı: 0022 harness speed (lane 3)

Traceability: 0022 | Base: main..3d2ff02 (PR #50) | Date: 2026-12-03 | Unit: quality-office

Sources read: spec `specs/active/0022-harness-speed.md` (sections 3, 5, 9, 11, 12), `docs/kanit/0022-qa.md` (incl. Re-check f7259bf), `docs/kanit/0022-check.txt`, `git log`, `git diff`. I ran no tests; evidence below is QA's and the engineer's, referenced not reproduced. Full per-AC table with break probes: `docs/kanit/0022-qa.md`.

## 1. Requirement, criterion, test, evidence chain

| Requirement | Criterion | Test (file, case) | Evidence (QA ref) | Status |
|---|---|---|---|---|
| REQ-1 | AC-1 | `harness/test/policy.sh` G-14 AC-1 | policy.sh 1475/0 on f7259bf (QA re-check item 1) | MET |
| REQ-2 (unsigned on any failure) | AC-2, AC-3, AC-4a/b/c, AC-6 | policy.sh AC-2, AC-3, AC-4a-4g, AC-6 | QA table; AC-3 timeout proven by mutant A (RED when `timeout: 2000` removed) | MET |
| REQ-2 (anchor `.git` dir, git-dir == common-dir) | AC-4 anchor sub-checks | policy.sh 4f, 4g | Mutants B, D, E survive: checks not isolated (basename check covers them). Refusal holds; README known gap (N-5) | MET with note (defense in depth, not isolated) |
| REQ-3 | AC-5 | policy.sh AC-5 (already closed pre-fix) | QA table row 5, 7 | MET |
| REQ-4 | AC-4d | policy.sh AC-4d | QA: "spec active in anchor" check removed gives RED | MET |
| REQ-5 | AC-6, AC-8 | policy.sh AC-6/AC-8 + company-run cases | QA table rows 6, 8 (pre-fix FAIL, post-fix pass) | MET |
| REQ-6 | AC-9 | policy.sh vs pre-fix commit | `0022-teslim.md`: 9 FAIL pre-fix, 1467/0 post-fix (QA row 9) | MET |
| REQ-7 | AC-7, AC-9 | policy.sh AC-7, existing main-checkout cases | QA rows 5/7, 9; `git diff main...HEAD -- harness/test/`: 0 removed lines | MET |
| REQ-8 | AC-10 | `harness/test/check-fast.sh` lint-only diff, stub suites | Step list: PASSED. Wall time (~90 s target, measurement not pass/fail): **UNPROVEN** (QA F-3; guard refused lint.js edit in temp clone). CEO measures on main after merge | UNPROVEN (wall time only) |
| REQ-9 | AC-11 | check-fast.sh trigger, unmapped, unparsable map, empty, no-base, staged/unstaged/untracked/rename | QA row 11; trigger-drop mutants all RED (71-72/73) | MET (note: only `harness/bin/check` trigger has a behavioral case; others covered by README-copy equality) |
| REQ-10 | AC-12, AC-15 | check-fast.sh no-flag, CI/GITHUB_ACTIONS; grep workflows | QA rows 12, 15 (`grep -r -- '--fast' .github/workflows` rc=1) | MET |
| REQ-11 | AC-13 | check-fast.sh label and last-line cases | QA row 13; check-fast.sh 88/0 (`0022-check.txt`) | MET |
| REQ-12 | AC-14 | check-fast.sh README map, trigger copy, rule greps | QA row 14; check-fast.sh 88/0 | MET on f7259bf; see break S-1 |

Spec section 7 (data/API) and section 11 (legal): "None" in spec; no requirement maps to them.

## 2. Break checks

- Orphan test: none found. policy.sh additions (100 lines) and check-fast.sh (148 lines) each map to AC-1..15 per QA. Helpers (`policy-driver.js`, `fake-tabtab.js`) are not suites per spec section 3.
- Requirement without test: none. Weakest: REQ-8 wall time (no recorded measurement); REQ-2 anchor sub-checks 4f/4g not individually isolated.
- Criterion without proof: AC-10 wall time UNPROVEN (accepted by spec as a measurement, not pass/fail; CEO measures after merge).
- Stale evidence:
  - S-1: `harness/README.md` changed in 3d2ff02 (+3 lines: known gaps, `--fast` selection, anchor dir check) after the last full check (f7259bf, QA re-check). README is a full-set trigger and check-fast.sh AC-14 cases read it. No full `check` on head 3d2ff02 is on record. Per rule 4 and routing, a report on an older head is void unless the diff did not change its input; the diff is docs only (README + qa.md) but README is the AC-14 test input. Recommendation: run full `check` once on 3d2ff02 (expect only the two known failures) and record it, or accept as a Type 3 assumption.
  - S-2: `0022-check.txt` was run on the working tree before the fix commit (header says so); it shows `AC-4 lint run does not touch check` FAIL (artefact of uncommitted edit) with a dangling "see below" pointer (audit N-2). It is not delivery evidence for head; QA's f7259bf full run replaces it (177/1, only the two known failures).
  - S-3: `0022-qa.md` first section is on c832fa9 and Result says UNPROVEN; superseded by the Re-check section (f7259bf). Not stale for the AC verdicts, but the AC-3 row in the first table ("PARTIAL") is closed only in the re-check.
- Known failures, not caused by this spec: AC-31 `settings.test.js:65` and `desk.sh` (fails on main too, per brief; QA saw the same two FAIL lines only). Not a 0022 regression.
- Open audit notes carried (internal-auditor, PASS WITH NOTES): N-1 teslim says company-run.sh has no 2 s timeout (stale; fixed via perl alarm 2); N-2 dangling pointer; N-3 Type 1 A-3 and 3 spec rulings not restated in teslim; N-5 anchor sub-checks not isolated. These are documentation defects; none changes an AC verdict.

## 3. Compliance checklist (template `templates/uyum-kontrol.md` sections)

| Item | Finding | Status |
|---|---|---|
| Personal data | Spec section 7: no new data; harness reads `approvals/` public-key signatures and spec files only. No personal data collected, stored or transferred by this change. | NOT APPLICABLE (spec sections 7, 11: None; no data table needed) |
| Special areas (identity, health, payment, location, children) | None touched. | NOT APPLICABLE |
| Dependency licenses | `git diff main...HEAD --name-only` filtered for package.json / *.csproj / lock files: no hit (rc=1). Changed files: docs, `harness/bin/check`, `company-run.sh`, `policy.js`, `check-fast.sh`, `policy.sh`, `harness/README.md`, spec move. No new package, so no new license; `dotnet list package` / `npm ls` not run (no manifest changed). | NOT APPLICABLE (no new dependency; confirmed by diff) |
| Store rules | No mobile work. | NOT APPLICABLE |
| Accessibility | No UI. | NOT APPLICABLE |
| Security reference | Signature-verification path is a sensitive area (spec section 8). AppSec report is not in my inputs for this pass; I do not restate its verdict. Chain per lane 3: appsec report on head required by `internal-auditor`, who passed with notes. | NOT VERIFIED BY ME (appsec report not read; refer to it) |
| Legal opinion | None needed; nothing here concerns personal data, licenses or store policy. | NOT APPLICABLE |

Result: COMPLIANCE READY (0 NOT MET, 0 LAWYER REQUIRED). The security-reference row is a pointer to AppSec, not a compliance gap.

## 4. Verdict

PASS WITH NOTES.
Notes to carry: AC-10 wall time UNPROVEN (CEO measures on main after merge, host named in the record); S-1 no full check on head 3d2ff02 after the README change; audit N-1, N-2, N-3, N-5 documentation fixes; pre-existing AC-31 / desk.sh failures also red on main, so `CHECK FAILED` on this branch is expected and not delivery-blocking by itself, but the CEO should know that no `CHECK GREEN (full)` exists on this head or on main.

## Addendum eaac012

Scope: `git diff 3d2ff02 eaac012 --stat` (company-run.sh +3/-1, policy.sh +8/-1, qa.md, teslim.md, check.txt, quality.md) and the new qa.md sections (re-check 9ae02be, re-check 1542cc4).

### Traceability delta
- No new requirement. The token-file mode-600 guard (`company-run.sh:19-21`) existed before 0022; commit 9ae02be (Linux CI stat order) accidentally commented it out (S-01), 1542cc4 restored it. It is a regression of existing behavior, not new scope.
- Mapping: regression guard under the existing company-run / portability AC (stat order for Linux CI). No new AC id is needed; the 4 new `harness/test/policy.sh` cases (644 refused with "must be mode 600", 600 accepted) are tests of that existing behavior. They are not orphan tests: they trace to the company-run token guard. Stating a new REQ is not recommended.
- Evidence: QA re-check on 1542cc4 policy.sh 1479/0 (qa.md); CI green; AppSec PASS (S-01 closed, S-02 INFO macOS special bits); internal audit on eaac012 PASS WITH NOTES (CI run 47154815437 green on eaac012).
- Breaks: (a) QA mutant check (delete the `[ "$perm" = 600 ]` line, expect the 644 cases to fail) NOT RUN, guard hook refused the worktree edit; so "the 644 cases fail without the check" is UNPROVEN by QA. The audit judged it a sound Type 2 ruling; I record it as UNPROVEN, not MET. Engineer RED/GREEN (1477/2 then 1479/0) is unverified by QA. (b) AC-10 wall time still UNPROVEN (unchanged). (c) Stale evidence: files changed after 3d2ff02 are company-run.sh and policy.sh; earlier evidence for them is replaced by the 1542cc4 re-check. The 3d2ff02 record's S-1 (no full check on head) still holds: no `CHECK GREEN (full)` exists on this head; check.txt only updated.

### Compliance
Unchanged: COMPLIANCE READY (0 NOT MET, 0 LAWYER REQUIRED). The diff touches no manifest, lock file or data handling (checked from the stat above); no new dependency, no personal data. Security reference: AppSec PASS on 1542cc4 is a pointer, not my verdict.

### Verdict
PASS WITH NOTES (unchanged). Notes: carry the 3d2ff02 notes; add the unproven mutant check (token-guard tests not shown to fail with the check removed) and S-02 INFO (macOS special bits) for the CEO's awareness.
