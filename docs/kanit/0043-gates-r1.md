# Spec 0043: gate round 1, findings and folds

Date: 2026-12-20. Draft reviewed: `0043-deterministic-handoffs.md`, sha12 `9073eaf14ab3`, 21,414 bytes, base be22bf1. Gates: `appsec` (S), `architecture-board` (A), `spec-critic` (C).
Verdicts: `appsec` FAIL, 1 HIGH, 6 MEDIUM, 5 LOW, 1 INFO; `architecture-board` conditional approve, 4 MEDIUM, 3 LOW, 2 INFO; `spec-critic` not ready, 3 HIGH, 9 MEDIUM, 3 LOW.
Result: `next.js` is dropped (A-01) and the spec is now `specs/draft/0043-deploy-approval.md`. The last column uses its numbers. "Void" means: void, change removed.

| Id | Severity | Ruling | Section / AC changed |
|---|---|---|---|
| S-01 | HIGH | Taken, option (a): own passphrase key, unencrypted key refused (exit 7), also an empty passphrase and the CEO key under the new name. Quoted spelling closed by one added line in `guard.js` | Summary, REQ-2, REQ-8, AC-2, AC-9, AC-12, 6, 7.2, 10, A-2 |
| C-1 | HIGH | Void (round limit in `next.js`) | none |
| C-2 | HIGH | Void (`--head` in `next.js`) | none |
| C-3 | HIGH | Void (`INCOMPLETE` in `next.js`) | none |
| A-01 | MEDIUM | Taken: no step script; AGNCY-8 closed, Type 1. Board text used word for word. The cut "Order reasons" stays, because the budget leaves 8 bytes | 7.3, AC-13, 13, A-1 |
| S-02 = C-9 = A-08 | MEDIUM | Taken as S-02: `verify-deploy` writes nothing, `signed-deploy` uses the approval up and needs a terminal | REQ-4, REQ-5, AC-4, AC-5, AC-8, AC-12, 7.2, 8 |
| S-03 | MEDIUM | Taken: mark named by the nonce, canonical base64 only | AC-3, AC-5, 7.2 |
| S-04 | MEDIUM | Taken: mark is `*.used.sig.json`, the record is deleted on use | AC-5, 7.2, 8 |
| S-05 | MEDIUM | Taken: the tool prints the command from the verified record and a fixed key path | AC-1, 7.2, 7.3, 8 |
| A-02 | MEDIUM | Taken, joined with S-05: package line 2 `Build checkout:`; with a path the printed command reads the commit from it, with `none` the limit is stated | AC-1, 7.1, 7.2, 7.3, 8 |
| S-06 | MEDIUM | Taken: path characters limited | AC-11, 7.1 |
| S-07 | MEDIUM | Taken: one read, symlinks refused, strict options | AC-10, AC-11, 7.2 |
| A-03 | MEDIUM | Taken in the form of S-13: no environment variable, the harness path is written out as a relative path; the tool prints its own path | 7.2, 7.3 |
| A-04 | MEDIUM | Taken, with the full hash of S-10 | AC-2, 7.2 |
| C-6 | MEDIUM | Taken as output of `verify-deploy`: `already used` asks for no new signature | AC-5, 7.2 |
| C-7 | MEDIUM | Taken: `Rollback:` undoes only its own steps; own package with suffix `-rollback`, own signature, at most 24 hours | REQ-9, 7.3, A-6 |
| C-8 | MEDIUM | Taken: fixed check order, first failure printed | AC-2, AC-6, 7.2 |
| C-4, C-5, C-10, C-11, C-12 | MEDIUM | Void. From C-11 the brace notation is gone: evidence files are listed one by one | Work packets |
| S-08, S-12 | LOW | Void | none |
| S-09 = A-07 | LOW | Taken: lowercase, no `__` | AC-11, 7.1 |
| S-10 | LOW | Taken: `--expect` takes 64 hex | AC-2, 7.2 |
| S-11 | LOW | Taken for the deploy commands; the `next.js` half is void | REQ-7, AC-8, 7.2 |
| A-05 | LOW | Taken: main checkout root, reason `approval is for another path` | AC-2, 7.2 |
| A-06 | LOW | Taken: signed field `format` | AC-3, 7.2 |
| C-13, C-14 | LOW | Void | none |
| C-15 | LOW | Taken: inline driver | 5 |
| S-13 | INFO | Taken: records stay local; no `$COMPANY_HARNESS` | 7.3, 10 |
| A-09 | INFO | Taken: open packages are rewritten after a revert | 10 |

Board conditions (a) to (f) "if the CEO keeps `next.js`": void.
Re-check round 2: the diff plus the S-01 row, for `appsec`. C-1 to C-3 need no re-check, their subject is gone.

## Round 2 (appsec, PASS)
Verdict: PASS. Eight non-blocking notes, all folded into the text of the spec before signature.

| Id | Note | Ruling | Section / AC changed |
|---|---|---|---|
| N-1 | Package step 1 wrote a path to `approval.js` | Taken: step 1 says to run `verify-deploy` with the command in `harness/README.md`; the package template holds no path; "written out as a relative path" deleted | 7.3, 8, AC-13 |
| N-2 | A checkout build could read the working tree | Taken: steps build the signed commit itself (`git archive` or a new detached worktree); the tool does not detect a working-tree build | 7.3, 8 |
| N-3 | A leading `/` in package and checkout paths | Taken: no leading `-` or `/`; the CEO-typed key path is outside the rule; `Build checkout:` is relative to the main checkout root everywhere | 7.1, AC-11 |
| N-4 | Key lost or known to others | Taken: rename the old directory, repeat steps 1 to 3 with the same path; replacing `deploy.pub.pem` voids all open approvals | 10 |
| N-5 | Passphrase strength | Taken: at least 5 random words, used nowhere else | 10 |
| N-6 | CEO may sign without seeing escaped package text | Taken: `sign-deploy` prints the package text from its own buffer, control characters escaped, before the version prompt | 7.2, 8, AC-9 |
| N-7 | Guard misses the script path without `.js` | Taken: the added line also matches `/approval` without `.js` (slash required); free case: a commit message `approval signed` | REQ-8, AC-12 |
| N-8 | Symlinked `approvals/` or record in `sign-deploy`; key compare by file bytes | Taken: exit 2; the keys are compared, not file bytes | 7.2 |
