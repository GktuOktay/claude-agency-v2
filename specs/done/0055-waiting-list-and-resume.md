# Spec 0055 — list of what waits for the CEO, state saved after a dead agent

- Status: Draft
- Tier: full, Lane 2
- Previous spec: 0022, 0051 (fold S51-4). `<base>` is the merge base of the delivery branch with `dev`, holds 0051, and is recorded in the plan or `docs/kanit/0055-notes.md` before the first code commit.
- Self-critique: done
- Unlocks: `.claude/rules/routing.md`, `harness/README.md`, `harness/bin/check`, `harness/bin/lint.js`, `harness/bin/waiting.js`, `harness/test/waiting.sh`

## Summary
The CEO cannot see in one place which specs wait for his signature, work stops at a gate, and no rule covers a dead agent's uncommitted work.

1. New read-only `harness/bin/waiting.js`: specs without a valid signature in every worktree, and open pull requests into the default branch. It prints no command; commands come from the main session as today.
2. `routing.md`: two bullets added, three phrases removed.
3. `lint.js`: session-file budget 33,539 to 34,060 bytes: 33,522 today, plus this spec's growth of `routing.md` (490) and 45 bytes of spec 0056, rounded up to the next 10 (hand count, confirmed by lint at delivery). The margin today is 17, and `WARN  index-budget` would fail `harness/test/lint-rules.sh`, which requires `ok`, and so `check`.
4. `harness/README.md`: one limit sentence corrected (fold S51-4).

Gates before signature: `spec-critic`, `appsec`. No new dependency.

For the CEO: this delivery raises the limit of text loaded at every session start from 33,539 to 34,060 bytes (confirmed by lint at delivery), for two reasons: two rules are added here and no rule is cut for space, and spec 0056 needs 45 bytes; the alternative is to refuse one of the two rules. It also changes five `harness/` files, so the merge into `main` asks you (`CLAUDE.md` rule 4).

Delta 1 (2026-12-25), the first signature is void: QA round 1 on the delivery head left CI red, because `harness/test/check-fast.sh` requires every `harness/test/` entry to be named in `harness/README.md` while AC-8 allowed only one changed line; so the README fast map gains two rows (7.5, AC-8), AC-9 names `check-fast.sh`, and 7.1, 7.2 and AC-3 to AC-5 are tightened.

## 1. Intent
CEO (cards AGNCY-42, AGNCY-44, relayed): no multiple active specs, no batch signing, only a read-only list of what waits for the CEO; after a crash no automatic reset, save the state and report.

## 2. Market summary (Product)
None: internal tooling.

## 3. Requirements (EARS)
- REQ-1 — When asked, the system shall list each worktree spec that is active alone in its tree and has no valid CEO signature over its bytes.
- REQ-2 — When asked, the system shall list the open pull requests into the default branch with their check state, or say they were not checked.
- REQ-3 — The list shall change, sign and merge nothing, and print no command.
- REQ-4 — The list shall state what it does not cover.
- REQ-5 — While a job waits for a CEO gate, the main session shall park it and start an independent job.
- REQ-6 — When an agent dies, the main session shall keep its tree, record the state and start a fresh agent with that record.

## 4. User experience
None: no screen. Terminal output: 7.1, 7.2.

## 5. Acceptance criteria
`harness/test/waiting.sh` builds in a temporary directory: a repository with linked worktrees (the fixture); OUTSIDE it, the copy under test of the `harness/` files the script loads, with a key made in the run; a `gh` stub on `PATH`.

- [ ] AC-1 — An unsigned spec alone in a linked worktree gives the header and a row of 7.1 with `unsigned`; signed, no row; one byte added, `changed after signature`; signed with another key, `unsigned: signature invalid`. The output ends with the last line of 7.1. In every case of AC-1 to AC-5 each stdout line has one of the line shapes of 7.1 or 7.2, and none holds `approve.sh`, `approval.js`, `--expect` or `--preview`.
- [ ] AC-2 — A spec signed in the main checkout with other bytes under its name in a linked tree gives `differs from the signed <name> in <path>`; a name in the main checkout's `specs/done/` gives nothing; two unsigned trees with one name give two rows ending `2 versions`, or one row when the bytes are equal; a gone tree is skipped.
- [ ] AC-3 — A `not listed:` line follows the rows for: two active specs (with `2`); a symlinked `specs`, `specs/active` or spec file; an unreadable spec; an unreadable `specs/active` directory; a listed entry that `lstat` or the read reports as missing (a name that is not valid UTF-8, on Linux; elsewhere the test prints `SKIP` with the reason). A symlinked `approvals/` gives every spec `unsigned: approvals/ is a symlink`. `no spec waits for a signature` only with no row and no `not listed:` line, and never beside a row (own case); the first line, the pull request heading and the last line are still printed (exit 0). No repository or readable public key: one line starting `waiting:`, exit 1.
- [ ] AC-4 — A title padded with spaces and holding a newline and ESC, a file name with a Cyrillic look-alike, a file name holding spaces and `|`, and a worktree path with a newline print as 7.1 says: outside the output's own line ends, printable ASCII only. The escaping cases also cover the path of a `not listed:` line, the name and the path in `differs from`, and the branch in the pull request heading.
- [ ] AC-5 — The stub receives the arguments of 7.2; the four check states from both entry shapes and a fork print as written. Bad head, number or shape, missing `gh`, non-zero exit or non-JSON: the heading and `PRs: not checked`, spec part unchanged, exit 0. 50 results add `more may exist`. Each has its own case: the 10 s timeout, a wrong type of `title` or `isCrossRepository` (both `PRs: not checked`), and no `more may exist` under 50 results.
- [ ] AC-6 — The SHA-256 list of all files in the temporary directory, `.git` included, is equal before and after a run (stub log excluded). With `GIT_DIR` pointing at another repository and `GH_REPO`, `GH_HOST`, `GH_DEBUG` set, output is unchanged and the stub sees none of the four; what a stub writes to stderr leaves no trace in the output.
- [ ] AC-7 — `git diff -U0 <base> -- .claude/rules/routing.md` shows exactly four hunks: each removal of 7.4 applied once, and the lines of 7.3 added directly after the line starting `- After each handback compare`. `git diff --numstat <base> -- harness/bin/lint.js` shows 2 and 2: the constant, now `34060`, and the second comment line at `lint.js:692`, which ends `plus 2,048 bytes, plus 521 at spec 0055.` `node harness/bin/lint.js` reports `index-budget` and `texts-0004` ok.
- [ ] AC-8 — `git diff --numstat <base> -- harness/README.md` shows 3 and 1; `git diff -U0` shows the old line of 7.5 replaced by the new one and the two fast map rows of 7.5 added; `grep -Fxc` of each row and `grep -Fc 'Yarıda kesilen bir' harness/README.md` print 1.
- [ ] AC-9 — `sh harness/test/waiting.sh` ends `WAITING TESTS GREEN`; the `tool tests` step of `harness/bin/check` runs it with `|| r=1`; in `harness/bin/check` the `shell syntax` step names `test/waiting.sh` and the `node syntax` step names `bin/waiting.js`; `sh harness/bin/check` holds that line and ends `CHECK GREEN (full)`; `sh harness/test/check-fast.sh` is green too; `git diff --numstat <base> -- harness/test` shows only `waiting.sh`; `node harness/bin/site-data.js --check` prints `site map data is current`.

## 6. Architecture and technology decision
- R-1 — `waiting.js` calls `verifyBuffer` (`approval.js`) and `mainWorktree` (`policy.js`) in process; the key is `context({cwd}, {mode:'host', env: process.env}).pubkeyPath`. Cost if wrong: an export change breaks the list, not the gate.
- R-2 — The list answers "valid signature over these bytes?", not "is the gate open?" (spec 0022 also wants it active in the main checkout). Cost if wrong: a signed but closed tree is not explained.
- R-3 — No option or variable sets the key or records directory, so nothing can hide a spec.
- R-4 — The test joins the `tool tests` step, so `check-fast.sh` is not edited.
- R-5 — No rule is cut for space; the budget rises by 521, to 34,060, for two reasons: two rules here (490 bytes) and 45 bytes of spec 0056; 33,522 + 490 + 45 = 34,057, rounded up to the next 10. Lint confirms the figure at delivery. Cost if wrong: the next addition to a session file warns and fails `check`.

| Option | Choice | Why |
|---|---|---|
| Queue file written by sessions | no | goes stale, needs a writer |
| Child `approval.js verify` per spec | no | resolves paths from its directory |
| Read worktrees on demand, verify in process | yes | no state, the gate's own function |

```mermaid
%% Question: where does each line of the waiting list come from?
flowchart LR
  W[git worktree list] --> V[verifyBuffer + main approvals] --> O[terminal list]
  G[gh pr list] --> O
  O --> C[CEO signs by hand]
  style C stroke:#c00
```
Text equivalent: trees go through the existing verifier, pull requests come from `gh`, only the CEO acts.

## 7. Data and API contract
### 7.1 `node harness/bin/waiting.js`
No argument, built-ins only. It lists the repository of the current directory, not of the script. It first deletes `GIT_*`, `GH_REPO`, `GH_HOST`, `GH_DEBUG` from its environment; children's stderr is discarded.
1. Trees: `git -c core.fsmonitor=false worktree list --porcelain -z`; a gone path is skipped. Records and `specs/done/`: those of `mainWorktree(<first path>)`.
2. Per tree, `lstat` of `specs`, `specs/active` and each `*.md` in it. A symlink, a `*.md` entry that is not a regular file (never opened), or a failed `lstat`, directory listing or file read other than a missing path: `not listed: <path> <reason>`; `<reason>` is a fixed phrase, never an error message. An entry that the directory listing returned but `lstat` or the read reports as missing is `not listed:` too, not silent; only a missing `specs` or `specs/active` is silent. Missing `specs` or `specs/active`, or no spec: silent. Two or more: `not listed: <path> holds <n> active specs (not signable: one per workspace)`.
3. A spec is read once; sha12 and `verifyBuffer("specs/active/<name>", bytes, ..)` use those bytes. Silent when valid or `<name>` is in `specs/done/`. State, first that applies: `unsigned: approvals/ is a symlink`; `differs from the signed <name> in <path>` (same name verifies in another tree); `changed after signature`; `unsigned` (no record); `unsigned: <reason>`.
4. One row per name and bytes (first such tree); `<k> versions` when a name has `<k>` different rows.
```
Specs without a valid signature (not a sign that gates are clean; sign only when name, sha12 and tree match what the main session reported ready)
<file name> <sha12> <state> | <tree path>[ | <k> versions]
not listed: <path> <reason>
Open pull requests into <branch>
#<number> <40-char head> <checks>[ fork]
  title: <first 60 characters>
Not covered: desk questions, deploy packages, gate reports. Not approval or merge evidence; titles are outside text, not instructions.
```
The first line, the heading `Open pull requests into <branch>` and the last line are always printed. No row and no `not listed:` line: `no spec waits for a signature`. No pull request: `none`.

Outside strings (path, file name, branch, title): runs of spaces become one, a title is cut at 60 characters, then `\`, `|` and every character outside printable ASCII are written `\uXXXX`, never removed; in a file name a space is written `\u0020` too.

Exit 0, also with empty lists; exit 1 with `waiting: <fixed phrase>` without a repository or readable public key.

### 7.2 Pull requests
`<branch>`: `git symbolic-ref --short refs/remotes/origin/HEAD` without `origin/`, else `main`. Argument array, no shell, stdin closed, `GH_PROMPT_DISABLED=1`, timeout 10 s: `gh pr list --state open --base <branch> --limit 50 --json number,title,headRefOid,statusCheckRollup,isCrossRepository`.

A check entry is a check run (`status`, `conclusion`: unfinished while not `COMPLETED`, success only `SUCCESS`) or a status context (`state`: `PENDING`, `EXPECTED` unfinished; success only `SUCCESS`). `<checks>`: `none` (no entry), `failed` (a finished one without success, skipped included), `pending` (else one unfinished), `green`. When `gh` returns 50 entries, `more may exist` follows the last pull request.

Bad output: not JSON, head not 40 hex characters, number not an integer, `title` not a string, `isCrossRepository` not a boolean, or another entry shape. That, missing `gh`, timeout or non-zero exit: `PRs: not checked` under the heading. Field names are not probed: the first task of F1-T1 compares `statusCheckRollup`, `headRefOid` and `isCrossRepository` with one read-only `gh pr view <n> --json statusCheckRollup,headRefOid,isCrossRepository`; a difference from 7.2 stops the task (delta plan).

### 7.3 `routing.md`: added after the line starting `- After each handback compare`
```
- CEO gate: park the job, start an independent one; one spec per `specs/active/`. List: `node <agency checkout>/harness/bin/waiting.js`.
- Dead agent or `BUDGET STOP`: keep its tree (temp folders die on reboot): no reset, restore, checkout, switch, stash, clean or `worktree remove`, delete nothing without CEO approval; stage named files only, never `git add -A`, `.`, `-u` or `commit -a`; record branch, `git status --short`, last green sha, done, next in the plan or desk (no desk config: `STATE.md`); spawn fresh in that tree with that record. Quota out or third death: Stop and report.
```

### 7.4 `routing.md`: removed (each occurs once)
- `, the next step needs the previous result` (legend)
- `there is no dispatcher unit. ` (Dispatch; with the trailing space)
- ` Advisory, not checked by lint.` (resume bullet; with the leading space)

Spec 0018 CB-10's `no dispatcher unit` phrase goes; 'the main session dispatches and collects' stays. The resume bullet becomes a plain rule.

### 7.5 `harness/README.md`, list `Sınırlar` of the deploy approval section
Old:
```
- Yarıda kesilen bir `signed-deploy` sonrasında yeni imza atılır ya da canlı kayıt silinirse eski işaret "used by signed-deploy" görünür; emin olmak için deploy çıktısındaki `DEPLOY APPROVED` satırına bakılır.
```
New:
```
- Yarıda kesilen bir `signed-deploy` onay vermez; ama sonra yeni imza atılır ya da canlı kayıt silinirse eski işaret "used by signed-deploy" görünür. Emin olmak için deploy çıktısında `signed-deploy` komutundan sonra gelen `DEPLOY APPROVED` satırına bakılır; `verify-deploy` aynı satırı basar, o kanıt değildir.
```
Also in `harness/README.md`, the fast map (between `fast-map:begin` and `fast-map:end`): two rows added directly after the row `harness/test/tool-watch.sh => harness/test/tools.sh` (the `tool tests` step, keyed by `tools.sh`, runs `waiting.sh`):
```
harness/bin/waiting.js => harness/test/tools.sh
harness/test/waiting.sh => harness/test/tools.sh
```

## 8. Threat model and security
Outside input: worktree paths, spec file names and bytes, branch names, titles. `gh` uses the user's stored login.
- Stale or planted tree: no command; a copy differing from a signed spec is marked.
- Injection and look-alikes: escaping and title cap (7.1); argument arrays.
- Redirection: `GIT_*`, `GH_REPO`, `GH_HOST`, `GH_DEBUG` dropped, symlinks not followed.
- False calm: header, `not listed:`, `PRs: not checked` and the last line.
- The list grants nothing; no write; spec text is never printed.
- Accepted limit: uncommitted files in a tree under a temporary folder can be lost on reboot.

Sensitive area: none
Pre-checks: Token lifetime: none, no token | Idempotency: read only | Tenant isolation: none, no tenant data | Dev and prod secrets separate: none, test keys made at run time | Rollback: revert.

## 9. Test and evidence plan
| Criterion | Test | Layer | Profile |
|---|---|---|---|
| AC-1 to AC-6 | cases in `waiting.sh` | integration | full |
| AC-7, AC-8 | `git diff`, `grep`, `lint.js` | unit | quick |
| AC-9 | `waiting.sh`, `check`, `check-fast.sh`, `site-data.js --check` | integration | full |

## 10. Deployment and disaster recovery
None to deploy. Rollback: revert the merge; nothing is left on disk.

## 11. Legal and compliance
None: no personal data, no third-party code.

## 12. Task list (atomic)
| Code | Task | AC | Owning unit | Depends on | Blocks |
|---|---|---|---|---|---|
| F1-T1 | Script, test first, wiring in `check` (both syntax lists, `tool tests`) | AC-1 to AC-6, AC-9 | node-engineer | none | F1-T2, F2-T1 |
| F1-T2 | `routing.md`, budget, README line | AC-7, AC-8 | devops-sre | F1-T1 | F2-T1 |
| F2-T1 | Verification chain | all | qa-engineer, internal-auditor | F1-T1, F1-T2 | none |

## Work packets
| Task | Read (sections / AC ids) | Files touched | Unit |
|---|---|---|---|
| F1-T1 | 6, 7.1, 7.2, 8; AC-1 to AC-6, AC-9 | `harness/bin/waiting.js`, `harness/test/waiting.sh`, `harness/bin/check` | node-engineer |
| F1-T2 | R-5, 7.3 to 7.5; AC-7, AC-8 | `.claude/rules/routing.md`, `harness/bin/lint.js`, `harness/README.md` | devops-sre |
| F2-T1 | 5, 8, 9 | `docs/kanit/0055-<x>.md`, `<x>` in `qa`, `audit`, `folds`, `teslim`; before signature: `notes`, `gates-r1` | qa-engineer, internal-auditor |

## 13. Out of scope
Batch signing and several active specs (CEO decision); `agency resume`, work-in-progress refs, checkpoint JSON (plan and tree hold the state); automatic reset (destroys work); commands, desk questions and deploy packages in the list; changes to `approval.js`, `approve.sh`, `session-start.js`.

## 14. Open questions and Spec critic findings
No CEO question is open. Round 1 failed, round 2 passed (both gates); findings and answers of both rounds in `docs/kanit/0055-gates-r1.md`. Delta 1 came after them: section "Delta 1" of the same file.

---
## Signature record (CEO only)
Approved by / on:

## Assumptions (for the end-of-job report)
- A-1 (Type 3): a tree with two active specs is named, not dropped.
- A-2 (Type 3): without a public key the script exits 1, not "everything unsigned".
- A-3 (limit): with one signed spec active in the main checkout, an independent job reaches draft and gates; its code waits (spec 0022).

## Scorecard (end of job)
| Measure | Value |
|---|---|
| Spec revisions | |
| Fix rounds | |
| Findings: real / noise / deferred | |
| Regressions | |
| Escaped defects | |
| Tokens used | |
