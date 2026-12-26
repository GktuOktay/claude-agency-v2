# Spec 0059 - notes

Evidence for `specs/draft/0059-open-findings-0052-0058.md`, read on `main` at 2d96668 on 2026-12-26 by `business-analyst`. This unit has no shell and ran nothing. What is marked `(probe)` was measured by another unit: `docs/kanit/0059-probe.md`. Everything else comes from reading.

## 1. Current behaviour, from the source

| Fact | Where |
|---|---|
| `ghLook` returns `null` on any failure; only `e.killed`, `e.signal` or `ETIMEDOUT` set `ghLate` | `harness/guard.js:27-33` |
| Its two callers are `prBase` and `prChecks` | `harness/guard.js:37`, `:46` |
| `checks === null` is skipped by both refusals | `harness/guard.js:1874-1875` |
| The merge asks when the base is unknown or `ghLate` is set, and when the base is protected | `harness/guard.js:1877-1878` |
| An envelope question is emitted in every permission mode; in `auto` nobody sees it, so the call is refused | `harness/guard.js:1330`; `CLAUDE.md` rule 1 |
| The byte limit in lint covers `.claude/skills/<name>/SKILL.md` only | `harness/skill-ceilings.js:1`, `harness/bin/lint.js:716-743` |
| `12288` appears nowhere under `harness/`; the limit of `adopt.md` stands only in 0056 AC-1 | search of `harness/`; `specs/done/0056-adopt-existing-repository.md:49` |
| The usage report prints 11 columns and uses the description only for the job number | `harness/bin/usage-report.js:82`, `:146-149` |
| Existing tests fix the row to its end (`ok$`, or the whole line) and that description text is not printed | `harness/test/fixtures/loop/usage.test.js:39`, `:46`, `:47`, `:50`, `:78` |
| `enforcementPaths()` is in `harness/bin/lint.js:303`, not `harness/lint.js`; it asks `policy.classify` for row 2 | `harness/bin/lint.js:300-312`, `harness/policy.js:26`, `:209` |
| Of the files in this spec only `harness/guard.js` is in row 2; the files under `harness/test/` are protected by `CLAUDE.md` rule 4 | same |

Measured (probe, section 1), open until then in `docs/kanit/0058-appsec.md`, S-10: an answer over 1 MiB always ends in an error. When Node kills the child, there is a signal and the guard asks already today. When the child has exited before that, there is no signal, `ghLate` stays unset and the merge passes without a word. Which case the real `gh` falls into was not measured.

## 2. Q-1: a CI query that fails at once (decided)

Decided by the main session as recommended (`Type 1`, spec Assumptions): every failed CI query makes the guard ask.

The three lines of `harness/test/guard.sh` that expect "allowed" for a failed checks query:

- `:42` `gh pr merge into integration allowed`: base given, no CI override, no usable `gh`.
- `:2205` `0034 AC-4 (c) the checks fail at once ($md): no opinion`: the stub exits 1 for the checks, base `test`.
- `:3003` `"gh-fails-for-checks": ["allow", null]`: the stub fails for the checks, base `dev`.

They are three source lines and four test results. The probe (section 3) found no fourth line, by reading only; the full run of `guard.sh` in AC-2 is the proof.

`docs/kanit/0058-folds.md:11` left this decision to a later spec. Adding a second `"gh-fails-for-checks"` key below the first would add lines only and still switch the old expectation off. Rejected: it hides a changed test from the diff check of rule 4.

Where the decision stands in the spec:

1. REQ-1.
2. 7.1: one added line after the whole `if`/`else if` chain, only when the base is known and nothing timed out. The existing reason texts stay (`guard.sh:2198`, `:2204`), and a merge into `main` shows both reasons, joined at `guard.js:2341-2343`. It is the only change to `harness/guard.js`: it covers every cause for which `ghLook` returns `null`, the oversized answer included, so `ghLook` and its comments stay as they are.
3. 7.1, tests: lines 42, 2205 and 3003 expect `ask`; new rows for a failing and for an oversized answer.
4. AC-2: three changed test lines; one added and no deleted line in `harness/guard.js`.
5. Sections 6 (diagram), 8 and 10 (the pull request into `main` goes to the CEO).

## 3. Findings taken in

| Finding | Severity | Where in the spec |
|---|---|---|
| 0058 S-10 | LOW | 7.1, AC-1 |
| 0058 QA-04 | LOW | 7.1, AC-3 |
| 0056 QA-6, QA-7, S-13, S-14 | LOW | 7.2 `adopt.md`, AC-4 to AC-8 |
| 0056 QA-4, QA-8 | INFO | 7.2 `adopt.md`, AC-4 |
| 0053 Q-2, Q-3, Q-5 | LOW | 7.2, AC-4 |
| 0053 Q-7 | INFO | 7.2, AC-4 |
| 0054 Q-1 to Q-4 | LOW | 7.2, AC-4, AC-5 |
| 0054 audit A-2 (wording of the folds) | INFO | 7.2, the LOC-3 sentence names the database and the acting unit |
| 0052 audit A-2 (`file:///`) | LOW | 7.4, AC-11 |
| 0058 closing, recommendation 3 (description column) | none | 7.3, AC-9, AC-10 |

None of the taken texts was already in its file.

S-13 names two value shapes that P3 misses, because `_key_base` and `>` stand where P3 expects `[:=]`. The spec turns them into two patterns so that AC-8 can test them. Both patterns are valid and give the counts AC-8 asks for on all five samples; in this repository they hit 3 and 11 tracked files (probe, section 2).

## 4. Findings dropped or left out

| Finding | Severity | Reason |
|---|---|---|
| 0053 Q-6 (`plans/0053-plan.md:11`) | INFO | Still true, but the plan is closed and its edit was removed (gate finding A-03) |
| 0052 audit A-1 (symlinked directory, `harness/bin/affected-dotnet.js:78`) | LOW | Not small: needs a decision on resolving links. Delivery runs all tests |
| 0055 Q-4 (`core.fsmonitor=false`, `harness/bin/waiting.js:116`) | LOW | A test could not fail: `docs/kanit/0055-audit.md:32` says `git worktree list` does not refresh the index |
| 0053 Q-1, Q-4 | LOW | Both loosen a rule; proposals for the CEO. Recommendation: leave out |
| 0054 audit A-1 (spec moved to `done/` before its QA report) | LOW | A past process event; no text to correct |
| 0053 audit I-1 to I-4 | INFO | I-1 to I-3 concern closed evidence or a signed spec; I-4 is met, because this spec unlocks `templates/spec-hizli.md` |
| 0052 audit A-4, 0052 R2-1 | INFO | Recorded as noise and as "no change" |
| 0054 Q-5, Q-6, Q-7 | INFO | Accepted, or tied to a landing order that is past |
| 0055 Q-6, Q-7, audit A-1; package audit P-1, P-2, IA-1 | INFO | Accepted, process only, or about a merge that is done |
| 0056 QA-5 | INFO | Record only; its fold says nothing tightens |
| 0058 QA-03, S-08, D-05 to D-08 | INFO | Accepted residual risk; no change asked |

`docs/kanit/` has closing files for 0056 and 0058 only; there is none for 0052 to 0055.

## 5. How AC-3 is proven

The gate refuses an agent's edit of `guard.js` anywhere on disk, a scratch copy included, and no `Unlocks:` opens a copy outside the workspace (`harness/policy.js:205-206`, `:481`, `:512-517`). The probe met this refusal (its section 3); `docs/kanit/0042-qa.md:139` records the same one.

The spec does not ask for such an edit. The break cases are part of `harness/test/guard.sh`, which the CEO's signature opens by name, and the running suite alters a copy in its own temporary folder. Precedents:

- Signed spec 0051, AC-12 (`specs/done/0051-harness-open-items.md:61`), delivered in `harness/test/deploy-approval.test.js:617-635`: a copy of `approval.js` with one check switched off by text replacement; the wrong answer must appear. The reason is recorded in `docs/kanit/0051-notes.md:66`.
- `harness/test/guard.sh:545-546` already copies the harness scripts into its temporary folder, breaks `policy.js` there and runs the copied guard through `GUARD`.

Not run: the four break cases themselves. That each one gives the wrong answer on its row comes from reading `harness/guard.js:49-67` and `:1874-1875`.
