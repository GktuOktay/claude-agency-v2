# Spec 0058 — faster test evidence: parallel parts, one full run per tree

- Status: Draft
- Tier: full, Lane 3
- Previous spec: 0022 (`check --fast`), 0052 (TST-8, TST-9). `<base>` is the merge base of the delivery branch with `dev`; its sha is recorded in `docs/kanit/0058-notes.md` before the first code commit; if `dev` is merged in later, `<base>` becomes the new merge base (noted). To be delivered before 0057 (it freezes skill sizes).
- Self-critique: done
- Unlocks: `.github/workflows/check.yml`, `harness/bin/check`, `harness/bin/ci-reuse.js`, `harness/test/check-fast.sh`, `harness/test/ci-reuse.test.js`, `harness/README.md`, `.claude/rules/routing.md`, `.claude/skills/delivery-management/SKILL.md`, `.claude/skills/qa-verification/SKILL.md`, `.claude/skills/qa-verification/refs/test-speeds.md`, `templates/handoffs.md`

## Summary
Problem: one CI run takes 12 to 17 minutes and runs six times per spec on the way to `main`; three of them are waited for one after the other. Most repeats test the same files again. One gate agent stopped without a report; another waited about 80 minutes for test results.

Change:
1. CI runs the same steps in 3 parallel parts. The job `check` is green only when all three succeeded.
2. For `test` and `main`, CI asks GitHub whether exactly the same file tree already passed a full `dev` push run in the last 7 days. If yes, the test suites are not repeated; syntax, lint, desk parity and the secret scan still run. Any doubt runs everything.
3. Process: `main` goes back into `dev` before the next promotion when it holds something `dev` lacks; the `dev` to `test` PR opens after the `dev` run is green; a gate unit never waits for CI; one full local check at a time.

Target, not a promise: feature PR and `dev` push about 5 to 6 minutes each, `test` and `main` stages under 1 minute each.

Not done: no test removed or weakened; no lane skips `test`; no new signature or cache; no change to `CLAUDE.md`.

Risk: on `test` and `main` a suite that would fail only because of the date, the runner image or a flaky case is no longer repeated. The 7-day limit bounds this.

For the CEO: this changes what counts as test evidence. Until now each stage ran every test; from now on `test` and `main` accept the full run of the identical tree on `dev`. The delivery touches `.github/workflows/`, so its merge into `main` asks you (`CLAUDE.md` rule 4).

## 1. Intent
CEO (card AGNCY-40, moved to the front 2026-12-25): "test sürecinde çok takılıyorsun". Success: two waits of about 6 minutes on the way to `main`, no agent hanging on a CI run, and one real full run for each tree that reaches `main`.

## 2. Market summary (Product)
None: internal tooling. Built on GitHub's own matrix jobs and run records.

## 3. Requirements (EARS)
- REQ-1 — When CI runs, the system shall run the existing steps in three parallel parts, each step in exactly one part.
- REQ-2 — When a step has no part, the system shall fail.
- REQ-3 — The system shall report the check as green only when every part succeeded, and no job shall end as skipped.
- REQ-4 — When a pull request into `test` or `main`, or a push to them, has a tree whose newest `dev` push run is green and at most 7 days old, the system shall not repeat the suites, and shall name that run.
- REQ-5 — The system shall run syntax, lint, desk parity and the secret scan on every run.
- REQ-6 — When the earlier run cannot be proven, the system shall run everything.
- REQ-7 — When the target is `dev`, the system shall run everything.
- REQ-8 — The process rules shall keep `dev` and `main` trees equal before a promotion, and shall keep gate units from waiting for CI.

## 4. User experience
None: no screen. Output lines are in section 7.

## 5. Acceptance criteria
"The stub repository" is the one `check-fast.sh` builds with `mk` (real `check`, stub suites).

- [ ] AC-1 — In the stub repository `check --part 1`, `--part 2` and `--part 3` exit 0; their step labels together, sorted, equal those of plain `check`, with no label twice; each part ends `CHECK PART <n> PASSED: not delivery evidence` and prints no `CHECK GREEN`; the timing step is the last step of its part. The parts are those of 7.1.
- [ ] AC-2 — With a step added to the copy of `check` that has no part, every part exits 1 and prints `FAIL  step without a part: <label>`. With one suite stub failing, its part exits 1 with `CHECK FAILED` and the other two exit 0.
- [ ] AC-3 — Each of these exits 2, runs no step and prints no `CHECK`: `--part`, `--part 0`, `--part 4`, `--part 1 --fast`, `--fast --part 1`, `--part 1 --reused`, `--part 1 --reused x`, `--part 1 --reused ""`, `--reused 5`. Every case of `check-fast.sh` at `<base>` still passes unchanged.
- [ ] AC-4 — `check --part 3 --reused 42` runs exactly the seven steps marked "always" in 7.1; parts 1 and 2 run none. The last line of each is `CHECK REUSED: tree <tree of HEAD> tested in run 42`. With lint failing, part 3 exits 1 with `CHECK FAILED` and no `CHECK REUSED`.
- [ ] AC-5 — Against the local API stub, `ci-reuse.js` prints exactly the id of the matching run for each of the four targets (pull request into `test`, into `main`; push to `test`, to `main`). The stub receives one `GET` with the path and query of 7.2 and the token header; the token appears in no output. Of two matching runs the newest is printed, in either list order; a match beside `total_count` 101 is found.
- [ ] AC-6 — `ci-reuse.js` prints `full` and exits 0 for each of: HTTP 403 and 500; a redirect; no JSON; no answer in 5 s; connection refused; `workflow_runs` missing or no array; no run; a newer run of the same tree that failed or still runs; and one run that would match but for one field: another tree, `event` `pull_request`, `head_branch` `test`, `status` `in_progress`, `conclusion` `failure`, another `head_repository`, `head_commit` null, `head_commit.id` unequal to `head_sha`, `created_at` 7 days and 1 minute old, in the future or missing, `id` a string. It prints `full` and sends no request for: a pull request into `dev`, a push to `dev`, another event, a missing token, a missing or malformed repository name, a directory that is no git repository.
- [ ] AC-7 — `.github/workflows/check.yml` is byte for byte the text of 7.3; `lint.js` reports `CI workflows` ok; a test shows that its matrix list equals the parts `check` accepts.
- [ ] AC-8 — A test takes the last `run: |` block out of `check.yml` and runs it with `bash -e`: `success` with `full full full` prints `CHECK GREEN (full)`; `success` with `42 42 42` prints `CHECK REUSED: run 42`; with `42 full 43`, `CHECK REUSED: run 42 43`; `failure`, `cancelled`, `skipped`, or only two results exits 1 without either line.
- [ ] AC-9 — The texts of 7.4 and 7.5 are in place, each once. `git diff --numstat <base>` (added, deleted): `routing.md` 2, 2; `delivery-management/SKILL.md` 2, 2; `qa-verification/SKILL.md` 1, 1; `test-speeds.md` 3, 1; `handoffs.md` 1, 1; `harness/README.md` 8, 1. `routing.md` is 3 bytes larger than at `<base>`; `lint.js` reports `index-budget` and `texts-0004` ok; `site-data.js --check` prints `site map data is current`.
- [ ] AC-10 — `git diff --numstat <base> -- harness/test` shows only `check-fast.sh` and `ci-reuse.test.js`, with 0 deleted lines.
- [ ] AC-11 — The CI run of the feature PR into `dev`, which runs the new workflow, shows exactly the jobs `part (1)`, `part (2)`, `part (3)` and `check`, each `success`, none skipped, and `check` logs the line `CHECK GREEN (full)`. The report lists each job's duration beside the target; a missed target is a finding, not a failure (TST-3).

## 6. Architecture and technology decision
| Option | Choice | Why |
|---|---|---|
| Parallel parts plus reuse by tree | yes | no new service or key |
| Parallel parts only | no | three waits instead of two |
| Own signed record per tree | no | GitHub's run record already holds it |
| Skipped jobs or path filters | no | rule 4 forbids a skipped check |
| A first job that decides reuse | no | while only it exists, all visible checks are green |

Rulings:
- R-1 — Parts are chosen by step label in `check`, like `suite_of`; `waiting.sh` (0055) joins with its step. Cost if wrong: an uneven part.
- R-2 — Each part asks GitHub itself and hands its answer to the job `check`. A mixed answer is safe: each part ran or named a run. Cost if wrong: two more API calls.
- R-3 — The job `check` says `CHECK GREEN (full)` only when all parts really ran, else `CHECK REUSED: run <id>`.
- R-4 — The run record carries the tree (`head_commit.tree_id`, probed, 7.2): one request is enough. Cost if wrong: everything runs.
- R-5 — `ci-reuse.test.js` runs from inside `check-fast.sh` (a comment there says so): no new step, no changed test line, no conflict with 0055.
- R-6 — `check` must not contain the word "wait", and its lines stay `step "<label>" ...` in today's order: `round2.test.js` and `lint-rules.sh` read it as text.

No new dependency. No ADR: one revert undoes this; the evidence rule is TST-10.

```mermaid
%% Question: when does a stage repeat the suites?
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

## 7. Data and API contract
### 7.1 `harness/bin/check`
Accepted forms: none, `--fast`, `--part <1|2|3>`, `--part <1|2|3> --reused <digits>`. Any other use of `--part` or `--reused` prints one usage line without the word `CHECK` and exits 2 before any step. Arguments without these two flags behave as today.

| Part | Steps (labels), measured seconds |
|---|---|
| 1 | envelope guard tests: 289 |
| 2 | path policy tests, host gate tests, desk tests, agency tests, check --fast tests: 226 |
| 3 | always: shell syntax, shell syntax (host gate), node syntax, shell syntax (lint rules), agents and playbooks, desk parity, no secrets in the repo; suites: lint rule tests, approval and gate tests, stop hook tests, tool tests, loop guard tests, graph refresh tests, desk timing (AC-40, serial, last): 205, with 0055 about 223 |

One table in `check` gives each label `1`, `2`, `3` or `always` (part 3, also under `--reused`); a new suite goes to the part with the smallest total. `node syntax` also checks `bin/ci-reuse.js`. A part runs its steps in file order. Every part checks every label for a part. Last line: `CHECK PART <n> PASSED: not delivery evidence`; with `--reused` `CHECK REUSED: tree <tree> tested in run <id>`, `<tree>` being `git rev-parse 'HEAD^{tree}'` (failure: exit 1); on any failure `CHECK FAILED`, exit 1. Plain `check` keeps its output.

### 7.2 `node harness/bin/ci-reuse.js`
Standard output: exactly one line, a run id or `full`. Standard error: one line `ci-reuse: <fixed reason>`, never a response text, header or token. Exit 0 in every handled case.
1. Target from `GITHUB_EVENT_NAME` with `GITHUB_BASE_REF` (`pull_request`: `test`, `main`) or `GITHUB_REF` (`push`: `refs/heads/test`, `refs/heads/main`). Anything else: `full`, no request.
2. Tree: `git rev-parse 'HEAD^{tree}'` in the current directory. For a pull request, `actions/checkout` checks out GitHub's merge commit (`refs/pull/<n>/merge`), so the compared tree is the merge result, not the PR head; for a push it is the pushed commit.
3. One `GET` `$GITHUB_API_URL/repos/$GITHUB_REPOSITORY/actions/workflows/check.yml/runs?event=push&branch=dev&per_page=100&created=>=<now minus 7 days, ISO 8601>` (values URL-encoded); `Authorization: Bearer $GITHUB_TOKEN`; no redirect followed; 5 s for request and body; no retry.
4. `workflow_runs` is an array; else `full`. Only this first page is searched (GitHub lists the newest first).
5. Of the runs on it whose `head_commit.tree_id` equals the tree, only the one with the latest `created_at` counts (an unreadable tree does not match; an unreadable date on a matching tree: `full`). It must have all of: integer `id` above 0; `event` `push`; `head_branch` `dev`; `status` `completed`; `conclusion` `success`; `head_repository.full_name` equal to `GITHUB_REPOSITORY`; `created_at` at most 7 days old and not in the future; `head_commit.id` equal to `head_sha`. Otherwise, or with no such run: `full`.

Probed on run 51815536015: the field names of 5 exist, and `tree_id` is the tree of that head. For a manual look use `gh api` paths without `?`: the guard refuses a command with an unquoted `?` or `*` word.

### 7.3 `.github/workflows/check.yml`
```yaml
# CI: the same single verification command humans and agents use (harness/bin/check), in three parallel parts (spec 0058).
# Builds and tests only. It never deploys, never publishes, and has no secrets and read-only repo access.
name: check

on:
  pull_request:
  push:
    branches: [dev, test, main]

permissions:
  contents: read

concurrency:
  group: check-${{ github.ref }}
  cancel-in-progress: true

jobs:
  part:
    runs-on: ubuntu-24.04
    timeout-minutes: 20
    permissions:
      actions: read
      contents: read
    strategy:
      fail-fast: false
      matrix:
        part: [1, 2, 3]
    outputs:
      r1: ${{ steps.reuse.outputs.r1 }}
      r2: ${{ steps.reuse.outputs.r2 }}
      r3: ${{ steps.reuse.outputs.r3 }}
    steps:
      # pinned to a commit (actions/checkout v7.0.1); update deliberately, not by floating tag
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1
        with:
          persist-credentials: false
      # appsec S-02: md-freeze anchors on origin/main; the shallow checkout may not have it
      - name: Fetch main
        run: git fetch --no-tags --depth=1 origin +main:refs/remotes/origin/main
      - name: Versions
        run: node --version && git --version
      # only this step gets the token; any doubt gives "full"
      - name: Same tree already tested on dev?
        id: reuse
        env:
          GITHUB_TOKEN: ${{ github.token }}
          PART: ${{ matrix.part }}
        run: |
          r=$(node harness/bin/ci-reuse.js) || r=full
          echo "r$PART=$r" >> "$GITHUB_OUTPUT"
      - name: harness/bin/check
        env:
          PART: ${{ matrix.part }}
          REUSED: ${{ steps.reuse.outputs[format('r{0}', matrix.part)] }}
        run: |
          if [ "$REUSED" = full ]; then ./harness/bin/check --part "$PART"
          else ./harness/bin/check --part "$PART" --reused "$REUSED"; fi

  # the one required check: green only when every part succeeded
  check:
    needs: part
    if: always()
    runs-on: ubuntu-24.04
    timeout-minutes: 5
    permissions: {}
    steps:
      - name: All parts
        env:
          RESULT: ${{ needs.part.result }}
          RUNS: ${{ needs.part.outputs.r1 }} ${{ needs.part.outputs.r2 }} ${{ needs.part.outputs.r3 }}
        run: |
          [ "$RESULT" = success ] || { echo "CHECK FAILED: parts $RESULT"; exit 1; }
          set -- $RUNS
          [ $# -eq 3 ] || { echo "CHECK FAILED: a part gave no result"; exit 1; }
          ids=$(printf '%s\n' "$@" | grep -vx full | sort -u | tr '\n' ' ') || true
          if [ -z "$ids" ]; then echo "CHECK GREEN (full)"; else echo "CHECK REUSED: run ${ids% }"; fi
```

### 7.4 Process texts
(a) `routing.md`, bullet `Fix rounds:`: `the full check runs once on the PR head; CI always runs full.` becomes `the full check runs once, in CI on the PR head (TST-10).` In the bullet starting `Engineer and`, `TST-8, TST-9;` becomes `TST-8, TST-9, TST-10;`.

(b) `delivery-management/SKILL.md`, step 7: after `never follow a run live.` insert ` Green means the job `check` of the PR's own `pull_request` run on this head is `SUCCESS` (a push run on the same head does not count); it appears only after its parts. The main session, not a gate unit, reads the ended run and records its evidence line (TST-10, `qa-verification/refs/test-speeds.md`).`

(c) Same file, step 9: `when a spec's work is complete on `dev`;` becomes `when a spec's work is complete on `dev`, the push run of that `dev` head is green, and, after `git fetch origin`, `git log --no-merges --oneline origin/dev..origin/main` prints nothing (else first a `main`->`dev` PR and its green push run, so that the trees match and TST-10 reuse works; open that `main`->`dev` PR right after any merge into `main` that `dev` lacks, not at promotion time);`

(d) `qa-verification/SKILL.md`, checklist line starting `- [ ] A quick green`: append ` In the agency repository the full profile is the CI run (TST-10, `refs/test-speeds.md`): I did not wait for it, handed back `CHECK_PENDING: <head>`, and reran single suites only.`

(e) `handoffs.md`, shape B: `none, or one item per line with the reason.` becomes `none, or one item per line with the reason. CI evidence: `CHECK_PENDING: <40-char head>`; never wait for it (TST-10).`

(f) `test-speeds.md`: in line 3 `names TST-8 or TST-9` becomes `names TST-8, TST-9 or TST-10`; the first line below goes directly after rule `TST-9`, the second directly after `check TST-9`.
```
- TST-10: CI evidence in the agency repository is one whole line of the job `check` in the run on the named head (for a PR its `pull_request` run), `CHECK GREEN (full)` or `CHECK REUSED: run <id>`: `gh run view <run> --log | grep -E '^check[[:space:]].*Z CHECK (GREEN \(full\)|REUSED: run [0-9 ]+)$'` (the log also shows the script source, which is no evidence). A reused line counts only if, for each id, `gh run view <id> --json event,headBranch,conclusion,headSha,createdAt,workflowName,jobs` gives `push`, `dev`, `success`, at most 7 days old, `check`, every job `success`, its own line is `CHECK GREEN (full)`, and `git rev-parse <headSha>^{tree}` equals the tested tree: for a push `git rev-parse <sha>^{tree}`, for a pull request `git merge-tree --write-tree origin/<base> <head>` (exit 0, right after `git fetch origin`); otherwise nothing is merged on it. A gate unit never waits for a CI run: it finishes its own work and hands back `CHECK_PENDING: <40-char head>`; the main session reads the ended run and records run id, head and line; until then the gate is not clean, and a red, cancelled or missing run voids its pass. On one machine at most one full `harness/bin/check` runs at a time, and a gate reruns single suites, not the full set.
- check TST-10: the record names run id, head and line; for a reused line it shows both tree ids, equal; no gate report claims a CI result it did not read. A reused line that meets TST-10 is not a cached result under check TST-8. The three CI parts together are one whole run.
```

### 7.5 `harness/README.md`
Section `check --fast`, line starting `Kural:`: `CI her zaman tam çalışır (` becomes `CI hızlı koşu kullanmaz (`; `` `CHECK GREEN (full)` çıktısını kabul eder `` becomes `` `CHECK GREEN (full)` satırını ya da TST-10'a uyan `CHECK REUSED` satırını kabul eder ``.

Fast map, directly after the row `harness/bin/check => harness/test/check-fast.sh`: `harness/bin/ci-reuse.js => harness/test/check-fast.sh`

Directly before `## Araç sürüm izleme (tool-watch)`, six lines (the last one empty):
```
## CI parçaları ve kanıtın yeniden kullanımı (spec 0058)

- CI üç parçada koşar: `harness/bin/check --part <1|2|3>`. Parçası olmayan adım her parçayı kırar. `check` adlı iş yalnız üç parça da başarılıysa yeşildir; tek parça kanıt değildir.
- `harness/bin/ci-reuse.js`, `test` ve `main` aşamasında aynı dosya ağacının son 7 gündeki yeşil `dev` push koşusunu GitHub'a sorar. Bulursa yalnız sözdizimi, lint, masa eşliği ve gizli bilgi taraması çalışır; her şüphede hepsi çalışır. `dev` koşuları hep tamdır.
- Kanıt kuralı: `qa-verification/refs/test-speeds.md`, TST-10. Testler: `harness/test/ci-reuse.test.js` (`check-fast.sh` çalıştırır).

```

## 8. Threat model and security
Trust boundary: GitHub's API answer decides whether suites run.
- Why reuse is safe: the tree holds the workflow, `check`, the suites and the code; a push run tests exactly its head commit; pushes to `dev` always run everything, so a reused run never feeds another reuse; a fork cannot create a push run here, and `head_repository` is checked.
- Outside the tree: `md-freeze` in lint compares with `origin/main`, so lint always runs. One suite case also reads it: `core.test.js` PB-1 (`approval.js` only gains lines since the merge base with `main`). It is not repeated on reuse; the `dev` run compared the same tree with the `main` of that time. Accepted. Date and runner image: bounded by 7 days.
- A pull request that changes these scripts could print a false line, as it can today. TST-10 makes the main session check the named run and tree itself, and such a diff needs a signed Lane 3 spec and an `appsec` report on the head; a workflow diff goes to the CEO.
- Token: the run's own `GITHUB_TOKEN`, read only, in the environment of one step, not of the suites; never printed; redirects refused.
- Run ids are digits only, passed through the environment, never put into a script text.

Sensitive area: CI evidence (integrity). No personal data.
Pre-checks: Token lifetime (TTL, refresh, revocation): GitHub ends the token with the job | Idempotency of writes and retries: read only, no retry | Tenant isolation: none, no tenant data | Dev and prod secrets separate: none, no stored secret | Rollback: revert the merge commit.

## 9. Test and evidence plan
| Criterion | Test | Layer | Profile |
|---|---|---|---|
| AC-1 to AC-4 | new cases in `check-fast.sh` | integration | full |
| AC-5, AC-6 | `ci-reuse.test.js`: stub server on 127.0.0.1, temporary git repository, environment built from scratch (no real `GITHUB_*` value) | integration | full |
| AC-7, AC-8 | `ci-reuse.test.js`; QA compares 7.3 with `cmp`; `lint.js` | integration | full |
| AC-9, AC-10 | `grep -Fc`, `git diff --numstat`, `lint.js`, `site-data.js --check` | static | quick |
| AC-11 | `gh run view <run> --json jobs`, TST-10 command | CI | full |

Post-merge check P-1 (named, blocks nothing): on this delivery's own `dev` to `test` PR, read the job `check`. Expected: `CHECK REUSED: run <id>`, `<id>` being the `dev` push run, proven by TST-10. `CHECK GREEN (full)` is valid evidence too; then the reason line of `ci-reuse.js` goes to a new issue.

## 10. Deployment and disaster recovery
Nothing is deployed. This delivery:
1. Feature PR into `dev`: runs the new parts in full (AC-11).
2. Push to `dev`: full; no reuse before it is green.
3. `test` and `main`: reuse if the trees match (`main` in `dev` first, 7.4 c), else full.
4. The PR into `main` goes to the CEO. Branch protection there requires the check named `check` (verified 2026-12-25; not strict); the name stays.

Rollback: revert the merge commit through the same path; every stage runs in full again.

## 11. Legal and compliance
None: no personal data, no third-party code; public repository, standard runners, no cost.

## 12. Task list (atomic)
| Code | Task | AC | Owning unit | Depends on | Blocks |
|---|---|---|---|---|---|
| F1-T1 | Tests first (AC-6 newer-run case before all), `check`, `ci-reuse.js`, workflow, README | AC-1 to AC-8, AC-10, README part of AC-9 | node-engineer | none | F2-T1 |
| F1-T2 | Process texts (7.4) | AC-9 | devops-sre | none | F2-T1 |
| F2-T1 | Verification chain, then P-1 | all, AC-11 | qa-engineer, appsec, internal-auditor, quality-office | F1-T1, F1-T2 | none |

## Work packets
| Task | Read (sections / AC ids) | Files touched | Unit |
|---|---|---|---|
| F1-T1 | 6, 7.1 to 7.3, 7.5, 8, 9; AC-1 to AC-10; `.claude/skills/qa-verification/refs/test-speeds.md` TST-8, TST-9 | `harness/bin/check`, `harness/bin/ci-reuse.js`, `harness/test/check-fast.sh`, `harness/test/ci-reuse.test.js`, `.github/workflows/check.yml`, `harness/README.md` | node-engineer |
| F1-T2 | 7.4; AC-9 | `.claude/rules/routing.md`, `.claude/skills/delivery-management/SKILL.md`, `.claude/skills/qa-verification/SKILL.md`, `.claude/skills/qa-verification/refs/test-speeds.md`, `templates/handoffs.md` | devops-sre |
| F2-T1 | 5, 7, 8, 9, 10 | `docs/kanit/0058-<x>.md`, `<x>` in `qa`, `appsec`, `audit`, `folds`, `teslim`, `closing`; before signature: `notes`, `gates-r1` | qa-engineer, appsec, internal-auditor, quality-office |

## 13. Out of scope
- Lanes 0 and 1 skipping `test`; a signature per tree; new text on immutable images (`docs/kanit/0058-notes.md`).
- Making `guard.sh` itself faster or splitting it; a fourth part.
- Changes to `CLAUDE.md`, `guard.js`, `lint.js`, `site/index.html`; other repositories' workflows.

## 14. Open questions and Spec critic findings
No CEO question is open. Gates `spec-critic`, `appsec`, `architecture-board` passed on 2026-12-25, no HIGH+; findings and answers: `docs/kanit/0058-gates-r1.md`.

---
## Signature record (CEO only)
Approved by / on:

## Assumptions (for the end-of-job report)
- A-1 (Type 3): 7 days, 5 s and one page of 100 runs are starting values; each miss only means a full run.
- A-2 (Type 3): `lint-rules.sh` counts as a suite and is not repeated on reuse; it builds its own repositories.
- A-3 (Type 3): the matrix job outputs `r1` to `r3` reach the job `check` as GitHub documents it; if not, `check` fails loudly (AC-8), never green.

## Scorecard (end of job)
| Measure | Value |
|---|---|
| Spec revisions | |
| Fix rounds | |
| Findings: real / noise / deferred | |
| Regressions | |
| Escaped defects | |
| Tokens used | |
