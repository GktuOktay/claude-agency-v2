# 0058 appsec report

AppSec report: 0058 CI evidence reuse, delta 1 | Stop: B (code) | Base: 04194bdfbd93d6f9c709498197e66849b7a02e7d

Spec: 0058
Gate: appsec
Round: 2
Head: 8468e389563894a926b2a92313285cc78a247781
Verdict: pass
Open findings: 6
(0 HIGH+, 0 MEDIUM, 1 LOW, 5 INFO. One is new: S-10. The other five were accepted earlier; they count as open because this delivery changes `harness/`.)

## Result
S-09 is closed. No HIGH+ or MEDIUM is open, so no security stop.

Scope: `git diff 04194bd 8468e38` (7 files, one added, none deleted, no mode change), spec 7.6, REQ-9, AC-12 and the S-09 bullet of section 8.

## Findings of this round

**S-10 [LOW, open, new] A very large check list is treated as a failed lookup, and that does not always stop the merge**
- Where: `harness/guard.js:31-32` (`ghLook`), used by `prChecks` (lines 42-48).
- What: `execFileSync` sets no `maxBuffer`, so Node's default of 1 MiB applies. Before the delta, `gh` returned a short word list. Now it returns the raw JSON. At my estimate of 400 to 500 bytes per entry, the limit is reached at roughly 2,000 to 2,600 checks.
- Effect: over the limit the call throws. The `catch` sets `ghLate` (which asks) only for `e.killed`, `e.signal` or `ETIMEDOUT`; `ENOBUFS` is not named. If the error carries no signal, the result is `null` and the CI state is not judged. With base `dev` or `test` the merge then passes without a word. A PR into `main` still asks.
- Evidence: code reading only. **Not verified:** which branch Node takes on overflow; the guard refused my measurement.
- Why LOW: this repository has 4 to 8 entries per PR, `main` is not affected, and 7.6 already accepts "failed call: `null`". The new part is that size can now cause the failure.
- Smallest fix: add `|| e.code === "ENOBUFS"` to the condition on line 32. That can only make the guard stricter. It is not needed for this delivery.

## Checks

| Question | Result | Evidence |
|---|---|---|
| Four states of round 1 | All refused, exit 2 | My run: real `gh` against a local stub server, real `guard.js` of this head (`cmp` equal). Words seen: `IN_PROGRESS`; `IN_PROGRESS, SUCCESS, CHECK_MISSING`; `SUCCESS, QUEUED`; `FAILURE, SUCCESS, CHECK_MISSING` |
| Three green parts, no `check` | Refused | QA log `guard-real.log`: row `no-check-job` ok, 28 passed, 0 failed. QA's guard copy is byte-equal to the head. I did not run this row myself |
| New tests fail on the old guard | Yes | QA log `guard-old-guard.log`: 11 rows fail, `part-1-running` and `no-check-job` among them |
| Count per run | Correct | Reading, plus the QA mutation "count over all runs": exactly the row `no-check-job-beside-check-only-run` fails |
| Cut-off JSON | Refused | QA row `cut-off-json`. My prototype of the same rule: 0 of 699 cut-off points judged green |
| Lookup timeout | Asks, as before | Reading: `ghLate` leads to `envelope`. The limits of 5 s per call and 10 s in total are unchanged |
| Anything else in the guard loosened | No | The diff changes only `prChecks`, the new `rollupWords` and two comments. `GOOD_CHECK`, the empty-list rule, `prBase` and the `main` rule are unchanged |
| Tests weakened | No | The three test files only gain lines |
| Secrets, home path, user name in the diff | None | Pattern search over the diff gave no hit; I also read the whole diff |

**Odd inputs: by reading only, not run**
- `detailsUrl` missing or no string: no run id, so the entry joins one shared group. Parts there without a `check` in the same group are refused.
- `name` no string: turned into text, so `["part (1)"]` still counts as a part.
- Prototype names (`__proto__`, `constructor`): harmless, the counts are in a `Map`.
- An entry that is no object, or a `status` or `conclusion` that is no string: `UNKNOWN`, refused.
- JSON that cannot be parsed, extreme nesting included: the `catch` splits the text at commas; the pieces are not good words, so it is refused.
- A throw inside `rollupWords` (for example a `name` object whose `toString` is not callable): I found no `try` around the merge rule, so the handler at `harness/guard.js:9` ends with exit 2. It fails closed.

## Findings of both rounds and the pre-signature checks

| Id | Severity | State |
|---|---|---|
| S-01, S-02, S-03 | MEDIUM | Closed before signature, folded into 7.2 and 7.4 |
| S-04, S-05, S-06 | LOW | Closed before signature, folded into 7.4 (f) and 8 |
| S-07 | INFO | Closed, folded into AC-3 |
| S-08 | INFO | Accepted: S-08 (look again if the repository becomes private) |
| S-09 | MEDIUM | **Closed** on this head: `prChecks`, `rollupWords`, AC-12 |
| D-01 | LOW | Closed: count per run |
| D-02 | LOW | Closed: a `StatusContext` `SUCCESS` gives no word; `null` gives an empty list |
| D-03 | LOW | Closed: empty output gives `UNKNOWN` |
| D-04 | LOW | Closed: REQ-9 says "known to be missing (failed lookup: 7.6)" |
| D-05 | INFO | Accepted: D-05 (a skipped `check` counts as green) |
| D-06 | INFO | Accepted: D-06 (a pull request run not listed yet is unseen; TST-10 covers it by instruction) |
| D-07 | INFO | Accepted: D-07 (R-1 to R-6 stand in the notes file) |
| D-08 | INFO | Accepted: D-08 (a renamed `workflowName` switches the missing-`check` rule off) |
| S-10 | LOW | **Open**, new |

S-01 to S-08 are taken from `docs/kanit/0058-gates-r1.md`, D-01 to D-08 from `docs/kanit/0058-notes.md` and your fold table. I found no separate file of my delivery round 1 report. If it held a finding other than S-09, add it.

## Not scanned / not run
- CI on this head: not read. The gate is not clean until the PR's own run on this head is read as TST-10 requires.
- Full `guard.sh`: not run, as briefed. The QA log covers the AC-12 rows.
- The CEO's signature on the delta text: not checked by me.
- Dependency scan: not run; the diff adds no dependency.

**Guard refusals (noted, not worked around)**
1. Writing my own probe script to the scratchpad: refused by the rule on commands naming the agency tool. The odd inputs and the large-list cases therefore rest on reading. I used the round 1 stub you named instead.
2. An inline Node measurement of the 1 MiB limit: refused.
3. One `grep` with a pattern the guard could not read as plain text: refused. A later, simpler `grep` found the lines I needed.

The loop hook also gave its budget warning once and dropped one read, which I repeated.

Probe files: `<scratch>/sec58r2/` (`ghstub.js`, `repo/`). The worktree was not changed.


---

# Earlier round (kept for the record; its head is 04194bd)

Spec: 0058
Gate: appsec
Round 1
Round 1 head: 04194bdfbd93d6f9c709498197e66849b7a02e7d
Round 1 verdict: pass
Round 1 open findings: 1
Result: PASS WITH ONE MEDIUM (S-09). There is no CRITICAL or HIGH, so there is no security stop. S-09 should be closed before the first merge that relies on the new workflow.

AppSec report: 0058 CI evidence reuse | Stop: B (code) | Base: c30c5a0fecb9ea20ce1c810bd3ad6f52d7095bf1
Summary: CRITICAL 0, HIGH 0, MEDIUM 1, LOW 0, INFO 0

| Id | Severity | file:line | Finding | Action |
|---|---|---|---|---|
| S-09 | MEDIUM | `harness/guard.js:45` and `:1853`, reached through `.github/workflows/check.yml:18-26` | The split into parts lets the guard's merge check pass while CI is still running | Fix `prChecks` in `guard.js`. That file is not in this spec's `Unlocks:` |

### S-09 [MEDIUM] The guard accepts a PR merge into `dev` or `test` while a part or the job `check` still runs
**Cause.** `gh` reports a running check with `conclusion: ""`, not null. In the guard's filter `(.conclusion // .status)` an empty string counts as a value, so the status is never used. `split(",").filter(Boolean)` then drops the entry, and a running check is invisible to the guard.

The flaw is older than this spec. For a feature PR into `dev`, the single job used to give an empty list, which the guard refuses. With three parts, the first part to finish makes the list non-empty and all `SUCCESS`.

**Evidence.** I ran the real `gh` 2.105.0 and the head's own `guard.js` against a local stub, with a dummy token, an empty config directory and no network. The command was `gh pr merge 1 --merge` in `auto` mode, on a PR with base `dev`:

| CI state | `gh` output | Guard |
|---|---|---|
| Before 0058: single job running | empty | exit 2, "CI henüz sonuç bildirmedi" |
| 0058: parts 2 and 3 done, part 1 running | `,SUCCESS,SUCCESS` | **exit 0, no output: not refused, not asked** |
| 0058: all parts done, `check` queued | `SUCCESS,SUCCESS,SUCCESS,` | **exit 0, no output** |
| 0058: part 1 red | `FAILURE,SUCCESS` | exit 2 |

**Exposure.** By the step times in `docs/kanit/0058-notes.md`, part 1 (289 s, the guard tests) ends about 60 to 85 s after parts 2 and 3. Every full run therefore has this window. The notes explain why each part decides for itself by saying the guard "reads whatever checks exist at that moment". They do not consider that running checks are dropped.

**Impact.** Unverified code can be merged into `dev` or `test` without a refusal or a question. `guard.js:1849` calls the guard "the merge gate".

**What limits it:**
- Delivery step 7 and TST-10 require the job `check` to be `SUCCESS`, but that is instruction only.
- For a PR into `main` the guard still asks the CEO (code read). The notes also record a required check `check` there.
- A wrong merge into `dev` starts a full `dev` run, so it creates no false reuse evidence.

**Recommendation.**
1. In `prChecks`, return the conclusion only when `status` is `COMPLETED`. Otherwise return the status, and for commit statuses `state`.
2. Do not drop empty entries; treat them as not green.
3. Add guard tests that use a fake `gh` on PATH with the four states above. The `COMPANY_PR_CI` override bypasses the faulty filter, so tests that use it cannot catch this.

**Route.** `guard.js` is out of scope in section 13 and absent from `Unlocks:`. The fix therefore needs its own signed Lane 3 spec landed first (my recommendation), or a delta plan and re-sign of 0058. The workflow alone cannot fix it, because any sibling job that ends early opens the window. Until it is fixed, the main session merges only after it has seen the job `check` of the PR's own run as `SUCCESS`.

| AC / threat area | Evidence | Status |
|---|---|---|
| S-01 PR's own run only | Delivery step 7 and TST-10 both say it. Text only; the guard does not enforce it | closed as folded |
| S-02 newer red or running run | No `status` filter in the request. Red and running runs of the same tree give `full` in both orders | closed |
| S-03, S-04, S-05 TST-10 wording | Age, workflow, every job, own `CHECK GREEN (full)` line, `merge-tree` exit 0 after fetch, and a voided pass are all present | closed |
| S-06 threat model text | Section 8 names the PB-1 dependency on `origin/main` and the self-changing PR | closed |
| S-07 `--reused ""` | Exit 2, no step run | closed |
| S-08 public repository | Accepted before signature, no change | accepted then, not counted |
| Id printed for an unproven tree | 35 probe cases on a stub. Wrong types, a duplicate key, equal `created_at` with one red run (both orders, and `Z` against `+00:00`), `__proto__`, 200,000 runs, a 700 MB gzip body, a cut body and a 307 all gave `full` | clean |
| URL, redirect, proxy | Repository name with a newline or query: no request. Empty or `file:` API URL: `full`. Redirect not followed. `HTTP_PROXY` alone not used | clean |
| Token or response leak | Token absent from stdout and stderr in every probe, including a token with a newline. Reasons are fixed texts. `GITHUB_OUTPUT` receives only digits or `full` | clean |
| Injection through `r`, `PART`, `REUSED`, `RUNS` | Values pass through `env:` only. The id is a safe integer above 0. `check` resets `PART` and `REUSED` and accepts digits only | clean |
| A part that ran nothing | An empty id exits 2. An unknown label fails every part. Tests pin the exact steps per part. Under `--reused`, parts 1 and 2 run no step by design. `check` is red unless all parts succeed and give three values | clean |
| Least privilege, pinning | `part`: `actions: read`, `contents: read`. `check`: `{}`. The token is in one step's environment, `persist-credentials: false`, and the action is pinned to a SHA. `check.yml` equals section 7.3 (`cmp`) | clean |
| Always-list | Lint (`md-freeze` reads `origin/main`), desk parity, syntax and secret scan always run. In my search of the suites, the only other case reading the real `origin/main` is PB-1, accepted in section 8. Date and runner are bounded by 7 days | matches the spec |
| TST-10 pattern | On sample log lines it matches the two real result lines, and not the part lines or the script source | clean |
| TST-10 against the guard | The text is right, but the guard does not enforce it | S-09 |
| Secrets, home path, user name in the range | Pattern scan of all commits: one hit, the stub token in `ci-reuse.test.js`. No home path or user name | clean |
| Dependencies | None added; Node built-ins only | clean |

Behavior the signed spec allows, not counted as findings:
- A newer red run whose `head_commit` is null is skipped (7.2, item 5), so an older green run can still count.
- "Newest" means `created_at`, so an older run that is rerun later and turns red does not cancel a newer green run.
- In both cases the printed run did pass on the same tree, and TST-10 checks that run again.

Tests run on a separate copy of this head:
- `sh harness/test/check-fast.sh`: `CHECK-FAST TESTS GREEN: 154 passed, 0 failed`
- `node harness/test/ci-reuse.test.js`: `CI-REUSE TESTS GREEN: 56 passed, 0 failed`
- `node harness/bin/lint.js`: `LINT GREEN: 103 ok, 0 failed`, with one WARN: `fixture-sanitized harness/test/fixtures/pretooluse-main.json is missing`

## Not run / not proven
- CI evidence: `CHECK_PENDING: 04194bdfbd93d6f9c709498197e66849b7a02e7d`
- Full `harness/bin/check` and the other suites: not run, as briefed.
- Real GitHub behavior: matrix outputs, the `created` filter, list order and branch protection were not probed. The three `gh` states in S-09 come from a stub with null conclusions, not from a live PR.
- The CEO signature on the spec was not verified by this gate.
- Dynamic scan and image scan: not run; the change has no running application or image.
- One command was refused by the loop hook's budget warning at 40 of 50 calls. I repeated it once, as the hook's message allows. No guard refusal occurred.

Evidence scripts, temporary: `<scratch>/sec58/ghstub.js` (S-09) and `<scratch>/sec58/probe.js`.
