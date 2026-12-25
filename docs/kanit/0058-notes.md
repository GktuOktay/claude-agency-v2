# Spec 0058: notes (measured facts, card deviations)

Date: 2026-12-25. Worktree base: `origin/dev` c30c5a0 (0052 merged). `<base>` for the numstat criteria: c30c5a0fecb9ea20ce1c810bd3ad6f52d7095bf1.

## Measured (given by the main session)
- CI `check`: 12 to 17 minutes; 6 runs per spec on the way to `main` (PR and push at `dev`, `test`, `main`); three are waited for one after the other. Steps are serial.
- Seconds in run 51818354718:

| Step label | Seconds | Part in 0058 |
|---|---|---|
| envelope guard tests | 289 | 1 |
| agency tests (with penpot) | 145 | 2 |
| desk tests | 46 | 2 |
| path policy tests | 18 | 2 |
| check --fast tests | 9 | 2 |
| host gate tests | 8 | 2 |
| approval and gate tests | 70 | 3 |
| lint rule tests | 44 | 3 |
| graph refresh tests | 43 | 3 |
| tool tests (with tool-watch) | 22, with `waiting.sh` (0055) about 40 | 3 |
| loop guard tests | 13 | 3 |
| desk timing | 12 | 3 |
| syntax, lint, stop hook, desk parity, secret scan | about 1 | 3 |

Sums: part 1 289, part 2 226, part 3 205 (about 223 with 0055). Part 1 is the floor: about 5 minutes plus setup.

- Last six deliveries: the tree of the `test` head equals the tree of its `dev` parent 6 of 6; the `main` merge tree equals it 2 of 6, because closing documents went straight to `main` and `dev` was not synced. Hence process text (c).
- The repository is public: standard runners, no minute cost.
- One gate agent stopped without a report; another waited about 80 minutes for test results. A local full check under load fails on time limits.

## Read in the source (c30c5a0)
- `harness/test/fixtures/desk/core.test.js:380-401`: PB-1 reads `origin/main` of the real repository, so one suite case depends on more than the tree. Spec section 8 accepts it.
- `harness/test/fixtures/desk/round2.test.js:35-42`: the last `step` line of `check` is the timing step, and the word "wait" may not appear in `check`.
- `harness/test/check-fast.sh:31`: pins the step list of plain `check`; `:130-131`: every entry of `harness/test/` is named in `harness/README.md`; `:143`: no workflow contains `--fast`.
- `harness/bin/lint.js:180-195`: actions pinned, top-level `permissions`, no `secrets.`, no event text in scripts. `github.token` and `actions: read` pass.
- `harness/bin/site-data.js:213`: page data counts the lines of each `SKILL.md`; the edits keep the line counts.
- `harness/guard.js:45-50`: the merge check reads whatever checks exist at that moment. GitHub is assumed to list a job with `needs` only once it can start (not probed). A separate first job that decides reuse would therefore leave a moment in which all visible checks are green. This is why each part decides for itself.
- No `harness/bin/lint.js` byte limit applies to the edited skill, ref, template or README files; only descriptions (200 characters) and the session files (`SESSION_BUDGET`) are limited. `routing.md` grows by 3 bytes (hand count: 61 to 56 in one line, `, TST-10` plus 8 in the other). `docs/kanit/0055-notes.md` gives the session budget; its spec counts 33,522 bytes used of 33,539, so 3 bytes fit with or without 0055.

## Probed by the main session (2026-12-25, read only)
- Run 51815536015: `event`, `head_branch`, `head_sha`, `status`, `conclusion`, `created_at`, `head_repository.full_name`, `head_commit.id` and `head_commit.tree_id` are present; the tree equals `git log -1 --format=%T` of that head.
- Real log line: `check<TAB>harness/bin/check<TAB>2026-12-25T17:11:36.7916001Z CHECK GREEN (full)`. The first column is the job name, so the TST-10 pattern starts with `^check`.
- Branch protection of `main` requires the context `check`, not strict. The comment at `harness/guard.js:1849` ("unavailable on this plan") is outdated; not changed here (out of scope).
- The guard refuses a command with an unquoted `?` or `*` word; the API is read by `gh api` paths without `?`.

## Not probed
- The `created` filter and the newest-first order of GitHub's run list, and matrix outputs `r1` to `r3`. A wrong filter or lost outputs give a full or a red run. If the order were not newest first, a newer red run beyond 100 runs in 7 days could be missed; TST-10 does not look for one.

## Deviations from card AGNCY-40 (as given in the brief; the card itself was not read)
- Lanes 0 and 1 skipping `test`: not built. With reuse that stage takes seconds, and `CLAUDE.md` rule 4 stays as it is.
- "Sign once per tree": GitHub's own run record is used; no new signature, key or file.
- Immutable image promoted by digest: already a rule, no sentence added. `.claude/skills/devops-sre/refs/release-steps.md:8` (REL-3: "the same digest tried in test"), `:7` (REL-2: a rebuild voids the approval), `:14` (check REL-2: built and tried in test before the signature and shipped by that digest).

## Merge order
- 0053 and 0054 edit other lines of `delivery-management/SKILL.md` (steps 2 and 3) and 0053 of `qa-verification/SKILL.md` (step 1). 0055 edits other lines of `check`, `harness/README.md` and `routing.md`. The delivery that lands second keeps both.
- 0057 records skill sizes as ceilings; if it lands before 0058, `harness/skill-ceilings.js` must join `Unlocks:` of 0058 (delta plan).

## Delta 1 (2026-12-25)
Probed by the main session on this delivery's own PR while CI ran: `part (1)` had status `IN_PROGRESS` and conclusion `""`, `part (2)` and `part (3)` `COMPLETED` and `SUCCESS`, and there was no entry for the job `check`. So GitHub lists a job with `needs` only once its parts ended (assumed above, now seen). Entries carry `__typename`, `name`, `status`, `conclusion`, `workflowName`; commit statuses carry `state`. The comment at `harness/guard.js:1849`, called out of scope above, is now corrected by F1-T3.

Not probed: two runs on one head, and whether a rerun leaves the entries of the old attempt in the list. If it does, a merge can only be refused, not allowed.

Moved here from section 6 of the spec, text unchanged:
- R-1 — Parts are chosen by step label in `check`, like `suite_of`; `waiting.sh` (0055) joins with its step. Cost if wrong: an uneven part.
- R-2 — Each part asks GitHub itself and hands its answer to the job `check`. A mixed answer is safe: each part ran or named a run. Cost if wrong: two more API calls.
- R-3 — The job `check` says `CHECK GREEN (full)` only when all parts really ran, else `CHECK REUSED: run <id>`.
- R-4 — The run record carries the tree (`head_commit.tree_id`, probed, 7.2): one request is enough. Cost if wrong: everything runs.
- R-5 — `ci-reuse.test.js` runs from inside `check-fast.sh` (a comment there says so): no new step, no changed test line, no conflict with 0055.
- R-6 — `check` must not contain the word "wait", and its lines stay `step "<label>" ...` in today's order: `round2.test.js` and `lint-rules.sh` read it as text.

### When does a stage repeat the suites?
```mermaid
flowchart LR
  A[CI run] --> B{into or on dev?}
  B -- yes --> F[all steps, 3 parts]
  B -- no --> C{same tree green on dev?}
  C -- yes --> R[always steps, run named]
  C -- no or doubt --> F
  F --> K[job check]
  R --> K
```
Text equivalent: `dev` always runs all; `test` and `main` run all unless the same tree is proven; the job `check` closes each run.

## Delta 1: appsec check before signature (2026-12-25, pass, 0 HIGH+, 0 MEDIUM)
- Rejected: parts only (three waits); an own signed record (GitHub's run record holds it); skipped jobs (rule 4); a first job that decides reuse (while only it exists, all visible checks are green).
- D-01 to D-04 (LOW) are folded into REQ-9, AC-12 and 7.6: `CHECK_MISSING` counts per run, empty output is `UNKNOWN`, more cases.
- D-05 to D-08 (INFO) accepted: a skipped `check` counts as green; a pull request run not listed yet is unseen; R-1 to R-6 stand in these notes (QA compares them with the first signed text); a renamed `workflowName` switches the rule off.
- Verified by the main session on a live pull request: `detailsUrl` has the form `.../actions/runs/<id>/job/<id>`.
- A cancelled or red older run on the same head refuses the merge, as today; the way out is a rerun or a new commit (rerun effect not probed).
