# Spec 0041 - AppSec, round 2

findings[]: 7 open from this gate (CRITICAL 0, HIGH 0, MEDIUM 0, LOW 1, INFO 6). This is A41-07 carried over plus A41-08 to A41-13. A41-01 to A41-06 are closed.

```
Spec: 0041
Gate: appsec
Round: 2
Head: 5a6bb968712093f6dbfba0b8baafb2333a38f2aa
Verdict: pass
Open findings: 7
Result: PASS WITH FINDINGS
```

AppSec report: Spec 0041 | Stop: B (code, before delivery) | Diff: 32b55839cadf70ee92678c72666e14abca99cc49..5a6bb968712093f6dbfba0b8baafb2333a38f2aa

- **No code commit is needed.** There is no HIGH+ and no open MEDIUM, so this is not a security stop.
- **One new LOW, A41-08.** With PREP-1, PREP-2 and Q41-4, spec 0041 now has 4 open LOWs. `routing.md` sends more than 3 to the CEO. The last line of the folds file ("three, the limit") is therefore wrong and must be corrected.
- **The merge goes to the CEO anyway.** The delivery changes files under `harness/`, and there an accepted LOW or INFO still counts as open (`CLAUDE.md` rule 4, exception 1).

## Answers

**1. Are the findings closed?** Yes, all six; residuals have their own ids. No new text contradicts its rule line when the two are read together.
- **Migration role that may bypass the policy:** acceptable. ACC-4 forbids the bypass only for the application role, and DBC-6 keeps the migration credential away from the running application.
- **`sshd -T -C` example:** correct and works (tested).
- **Source archive digest for a server build:** the weakest new text, see A41-08.

**2. REL-5: is the MEDIUM closed?** Yes.
- The check line is in the same file, seven lines below the rule. It names the right value and says the printed `sha256:` is "never the image digest".
- It does not conflict with the signed rule. The rule's duty is to compare the running digest with the approved one, and REL-2 defines that digest. Only the locator in parentheses is wrong. It cannot be followed at all, because `verify-deploy` prints no `sha256:` for a used record (`harness/approval.js:265-267`).
- What remains is a wording defect that fails closed: A41-09, INFO. The next spec that opens the file must reword the rule line.

**3. `check DBC-1`: clarification or loosening?** A clarification.
- DBC-6, signed in the same section, says "`row-level security` follows ACC-4". ACC-4 asks for the forced policy on shared PostgreSQL and for "one central filter, same tests" on other engines.
- The new wording leaves two gaps: it no longer says that CI fails per table on another engine, and it does not cover a PostgreSQL database that is not shared (A41-10, INFO).
- The signed rule line is unchanged and wins, so a fold is enough. Exact text for a later edit of the line: "a tenant table has a forced policy that CI checks (on an engine other than PostgreSQL the central filter of ACC-4; CI fails there too on a tenant table without it)".

**4. Does the folds file loosen the spec, and are the residuals right?**
- No fold removes or loosens a criterion or grows `Unlocks:`. The section 8 fold widens a recorded limit truthfully and adds a check.
- The REL-2 fold (line 35) comes closest to loosening. It is acceptable only with the addition in A41-08.
- PREP-1, PREP-2, Q41-4, A41-07, Q41-6, Q41-7 and Q41-8 are right to accept. Q41-7 keeps the strict reading.
- For Q41-4, "the rule holds through this fold" is imprecise. It holds through signed REQ-3. Nothing the main session loads for a later job repeats it, so the later `routing.md` edit is really needed.

## Closure

| Finding | Evidence | Status |
|---|---|---|
| A41-01, Q41-1 (MEDIUM) | `release-steps.md:17`, compared with `harness/approval.js:220-228, 265-267, 282`: `packageSha256` and the used record's file name are correct | Closed; residual A41-09 |
| A41-06, Q41-2 (LOW) | `release-steps.md:14`: normal case is an artifact tried in test, `Build checkout: none` | Closed for the normal case; server build A41-08 |
| A41-05 (LOW) | `linux-server.md:16`. Scratch test: plain `sshd -T` prints `PasswordAuthentication no`; with `-C user=bob,host=h,addr=192.0.2.1` it prints `yes` | Closed; residual A41-13 |
| Q41-3 (LOW) | `data-core.md:16`, `access-scope.md:9` | Closed; residual A41-10 |
| A41-03 (LOW) | `data-core.md:20` | Closed; residual A41-12 |
| A41-04 (LOW) | `data-scaling-search.md:16,17` | Closed; residual A41-12 |
| A41-02 (LOW) | `data-engineering/SKILL.md:51` and the section 8 fold | Closed as a recorded limit; residual A41-11 |
| Q41-5 (LOW) | One criterion added per case; `EVAL SET OK (4 cases)` and `(8 cases)` | Text closed; the new trial and grade are QA's |
| Signed text unchanged | No rule line of the form `- ID-n:` is added or removed in the diff. No diff in `harness/`, `CLAUDE.md`, `.github/`, `approvals/`, `specs/` | Good |
| Secrets, home paths in the added lines | Pattern search: only two false hits, on the word "desk-" | Clean |

## Findings

| Id | Severity | file:line | Finding | Action |
|---|---|---|---|---|
| A41-08 | LOW | `.claude/skills/devops-sre/refs/release-steps.md:14,17` | For a server build, nothing ties the running image to the approved archive | Fold; CEO accepts (4th LOW) |
| A41-09 | INFO | `release-steps.md:10,17` | The REL-5 rule line still names the wrong value; "the used record" can be ambiguous | Fold |
| A41-10 | INFO | `.claude/skills/software-architecture/refs/data-core.md:16` | `check DBC-1` does not ask for per-table CI on other engines | Fold |
| A41-11 | INFO | `.claude/skills/data-engineering/SKILL.md:51` | The `git status` check misses edits to files that were already changed, and its addressee does not load this file | Fold |
| A41-12 | INFO | `data-core.md:20`; `data-scaling-search.md:16` | The backfill count and the erasure list can fail in the way they should detect | Fold |
| A41-13 | INFO | `.claude/skills/devops-sre/refs/linux-server.md:16` | A literal search for `Match` misses `match` | Fold |
| A41-07 | INFO | `.claude/skills/business-analysis/refs/standards-index.md:28` | The no-departure list omits DBI-5 and DBS-3 | Accepted, later spec |

### A41-08 [LOW] For a server build, the running image is not tied to the approval
- **Evidence:**
  - REL-5 compares the *running* digest. For a server build, `check REL-5` compares only "the SHA-256 of the archive that was built", which is the input of the build.
  - `devops-sre/SKILL.md:59` allows `git archive <commit> | docker build -` or a `git worktree`. The worktree route has no archive to hash.
  - A regenerated archive is not stable across settings. In a scratch repo, `git archive HEAD` gave `73475ec5...` twice, and `ec5dc734...` for the same commit with `tar.umask=0022`.
- **Failure:** the archive matches, but an old container is still running, or the image came from another build. The record shows a match. In the other direction, a regenerated archive gives a false mismatch.
- **Impact:** a wrong running version can go unnoticed. It is limited to server builds, which the new text makes the exception, and it needs an operating error or existing access to the server. That makes it LOW, not MEDIUM.
- **REL-2:** the rule says a rebuild voids the approval and allows no departure. A first build on the server that is a step of the signed package is covered by "package text". Any second build is not.
- **Fold text:** "For a server build: the archive is one file, built and tried in test and shipped as that file, not generated again. The build prints the image id, and the running container's image id must equal it; both are recorded beside the archive's SHA-256. A second build needs a new signature."

### A41-09 [INFO] What remains of REL-5
- **Evidence:** the rule line keeps its wrong locator. An app also has one used record per approval. A record replaced before any deploy is marked used as well (`harness/approval.js:338-341`), so "used" does not prove "deployed".
- **Impact:** an agent that starts from the wrong record compares with an old digest.
- **Not verified, general knowledge:** the image id shown on a host and the registry digest can be different values for the same image.
- **Fold text:** "Start from the package of this release and target, and find the used record with its hash. Compare values of the same kind: registry digest with registry digest, or image id with image id. The next spec that opens the file rewords the rule line."

### A41-10 [INFO] `check DBC-1` on other engines
- **Evidence:** see answer 3. "With its tests" does not say that a *new* tenant table without the filter fails CI.
- **Impact:** a forgotten table could leak across tenants. The rule line in the same file still says that CI fails, so this is INFO.
- **Fold text:** "On another engine CI also fails on a tenant table that the central filter does not cover. On a PostgreSQL database that is not shared, DBC-1 applies as written."

### A41-11 [INFO] The write-area check has two blind spots
- **Evidence:**
  - Scratch test: with `db/m.sql` already modified, `git status --short` prints the same ` M db/m.sql` before and after a further edit. That is the A41-02 scenario if the engineer's migration is not committed yet.
  - The item stands in a playbook the unit loads. `routing.md` and `CLAUDE.md` do not mention `docs/data/`, so nothing tells the main session to run the check in later jobs.
- **Impact:** small. The change stays visible in the diff, and QA and `appsec` review the final head.
- **Fold text:** "The migration review starts on a committed head with no uncommitted change outside `docs/data/`. The unit's handback asks the main session for the check."

### A41-12 [INFO] Two checks can pass while the failure is there
- **Backfill (DBC-5):** if the expected count is taken by a role that the policy also filters, both numbers are 0 and match. This follows from ACC-4 ("unset returns no row"); no database was run.
- **Restore (DBS-3):** if the list of erasures is stored only in the restored database, it is rolled back with it.
- **Fold text:** "The expected count comes from a role that sees all rows, or is summed over all tenants. The list of erasures is kept outside the restored database and holds ids only."

### A41-13 [INFO] `Match` is not case-sensitive in `sshd`
- **Evidence:** a config with `match user bob` still turned the password login on in a scratch test, while `grep -c 'Match'` found 0 lines.
- **Limits of the impact:** a block on `LocalPort` without `lport` fails closed: "'Match LocalPort' in configuration but 'lport' not in connection test specification." The required proof that a password-only login is refused is a second barrier, but only for the user and address tried.
- **Fold text:** "Search without regard to case; add `laddr` or `lport` where a block uses them."

## Must be fixed, or fold
- **Must be fixed by a commit to the delivered text:** nothing.
- **Folds (documentation only):** A41-08 to A41-13, and the correction of the last line of `docs/kanit/0041-folds.md` from three open LOWs to four.
- **For the CEO:** the four open LOWs PREP-1, PREP-2, Q41-4 and A41-08. I recommend accepting them. No server build is part of this delivery, and the next spec that opens `release-steps.md` can fix A41-08 and A41-09 together.
- **Head:** a folds commit creates a new head. This report names 5a6bb968712093f6dbfba0b8baafb2333a38f2aa only.

Accepted: A41-07
Accepted: A41-09
Accepted: A41-10
Accepted: A41-11
Accepted: A41-12
Accepted: A41-13

A41-08 is not accepted by this gate; it goes to the CEO because of the LOW limit.

## Not run / not proven
- **`verify-deploy`, `sign-deploy`:** read in the code, not executed.
- **PostgreSQL behavior (A41-12), Docker digests (A41-09), a real server build (A41-08):** not run.
- **`sshd` tests:** run with the local macOS `sshd` in test mode on throwaway files in the scratchpad; no server was started and no login was tried.
- **Renewed trials for Q41-5, AC-13, AC-14, full `harness/bin/check`, CI state:** not checked, they belong to QA and CI. `docs/kanit/0041-trials.md` still names the old head 32b55839cadf70ee92678c72666e14abca99cc49.
- **Author of the fold lines** (`CLAUDE.md` allows `business-analyst` or the gate unit): not visible from git, not verified.
- **Dependency scan:** not applicable, no manifest or lock file in the diff. **Container image scan and dynamic scan:** not run, nothing is deployed.
- **Refused commands:** none in this round.
