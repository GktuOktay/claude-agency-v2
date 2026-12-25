# Spec 0051 — harness and test items left open by 0040, 0041 and 0049

- Status: Draft
- Tier: full, Lane 3
- Previous spec: 0040 (Q40-1, IA40-2, `loop.sh` item), 0041 (Q41-6), 0043 (deploy approval), 0044 (AC-13), 0047 (`backend-only`), 0049 (A49-15)
- Self-critique: done; gate rounds 1 to 3 folded, no open finding (section 14)
- Unlocks: `harness/approval.js`, `harness/bin/lint.js`, `harness/README.md`, `harness/test/deploy-approval.test.js`, `harness/test/guard.sh`, `harness/test/lint-rules.sh`, `harness/test/loop.sh`, `harness/test/fixtures/agency/helper.js`, `harness/test/fixtures/desk/rollout.test.js`, `site/index.html`

## Summary
Problem: six harness items are open. Some tests prove too little, a lost README roster row goes unseen, no command checks a used deploy record, and three specs in a row needed the CEO's terminal to show what the installer links.

Changes:
1. `helper.js`: `init` with each stack of 0040 enables its unit; design cases for `vue` and `angular`.
2. `guard.sh`: the 23 caller loops use `node-engineer` instead of the retired `polyglot-engineer`.
3. `loop.sh` line 26 gets its input on macOS too, and two new cases show that it does.
4. Lint fails when a unit has no row in the `README.md` roster. A unit missing from a profile is caught today for three of the four profiles; `backend-only` (0047) is not checked. The test now reads its list from the files in `profiles/`, so a later profile needs no unlock. Changed rule text stays out (notes 2).
5. New read-only command `approval.js used-deploy <package>`. Today's used mark is the same whether `signed-deploy` used the record or `sign-deploy` replaced it, so new marks carry one more field, `usedBy`. Marks without it are reported as "use not recorded", never as deployed.
6. The installer trial already runs in the full check, but compares only names and counts. It now checks every link and every file behind it, for a full and a `--core-only` install into a temporary home.

For the CEO (security, one decision): `usedBy` is not signed. Whoever can write to `approvals/` can make a never-used, expired or replaced approval look used; he cannot make an unsigned package look signed. **Recommendation: accept.** Signing the use would ask for the deploy passphrase again at every deploy. The CEO's own note of the package SHA-256 stays the second source (REL-5).

Merge: 23 lines of `guard.sh`, 1 of `loop.sh` and 1 of `helper.js` under `harness/test/` are changed, so the merge into `main` goes to the CEO. `site/index.html` counts the `loop.sh` cases and is regenerated.

The install into the real home after a merge stays the CEO's act. Risk: `approval.js` is loaded by the edit gate; a broken file blocks edits (section 10).

## 1. Intent
Close what earlier gates left open, smallest change per item, so a green check means what its names say and a used deploy approval can be checked by command.
## 2. Market summary (Product)
None: internal harness change.

## 3. Requirements (EARS)
- REQ-1 — When a project is set up with one of the stacks `node`, `go`, `rust`, `vue`, `angular`, the test suite shall fail unless that stack's unit is enabled.
- REQ-2 — When only the stack decides, the test suite shall fail unless `vue` and `angular` get the design recommendation `penpot` and `node`, `go` and `rust` get `none`.
- REQ-3 — The guard's caller loops shall use a unit that exists.
- REQ-4 — The case "unwritable state dir still fails open" shall run on a real event on macOS and Linux and shall fail when the hook stops on such a directory.
- REQ-5 — If a unit file has no row in the roster of `README.md`, then lint shall fail and name the unit; if a unit is missing from any profile, then the test suite shall fail and name the profile.
- REQ-6 — When asked for a package, the system shall tell whether a used record for exactly this package carries a valid CEO signature and whether `signed-deploy` used it or `sign-deploy` replaced it.
- REQ-7 — If the package does not have exactly one `Release digest:` line with a SHA-256 value, then the system shall refuse it; several lines get their own message, "compare by hand".
- REQ-8 — If a used record does not say how it was used, or its live record is still present, then the system shall say so and shall not report it as used by `signed-deploy`.
- REQ-9 — The used-record check shall write nothing and need no terminal.
- REQ-10 — The full check shall fail unless the installer links every unit, skill and rule of the tree into a temporary home, and with `--core-only` exactly the core set and every rule.
- REQ-11 — The installer trial shall never use the caller's `CLAUDE_HOME` or home.

## 4. User experience
None: no screen. Command output: section 7.2.

## 5. Acceptance criteria
`<base>` = the commit the branch is created from, recorded in `docs/kanit/0051-break.md`; it holds `profiles/backend-only.yml`. "Scratch clone" = a local `git clone` in the session scratchpad, never committed. "Notes" = `docs/kanit/0051-notes.md` with SHA-256 `eb37aafc58b4259b87e10a65ba2dcd55a586d5520a6711a04fe4d93ece059d48`; its section 8 is binding where a criterion names it. All commands run in an agent session.

- [ ] AC-1 — `node harness/test/fixtures/agency/helper.js onboard` exits 0 and prints one `ok` line per row of 7.3 (a).
- [ ] AC-2 — `node harness/test/fixtures/agency/helper.js design` exits 0 and prints one `ok` line per row of 7.3 (b).
- [ ] AC-3 — Break runs in a scratch clone, each recorded with its `FAIL` lines: in `harness/bin/agency-config.js` (a) `vue: 'vue-engineer'` changed to `vue: 'angular-engineer'` fails the `vue` row of AC-1 and no other row; (b) `, 'vue', 'angular'` removed from `recommendDesign` fails exactly the three rows of AC-2 that expect `penpot`.
- [ ] AC-4 — In `harness/test/guard.sh` exactly the 23 loop headers of notes 8.1 change, each only in the one word (read in `git diff <base> HEAD -- harness/test/guard.sh`). `grep -c polyglot-engineer harness/test/guard.sh` prints 7 (30 before). Two added cases show `node harness/approval.js used-deploy p.md` allowed in modes `default` and `auto`. `sh harness/test/guard.sh` exits 0 with the pass count of `<base>` plus 2.
- [ ] AC-5 — `harness/test/loop.sh` holds the four lines of notes 8.2 in place of the old line 26. `sh harness/test/loop.sh` exits 0 on macOS (QA run) and in CI (Linux), with the pass count of `<base>` plus 2. In `site/index.html` only the `tests` values named in notes 8.2 change; `node harness/bin/site-data.js --check` exits 0.
- [ ] AC-6 — Lint rule `roster-readme` (7.6): `node harness/bin/lint.js` prints `ok    roster-readme`. New cases in `lint-rules.sh`: the `qa-engineer` row removed (the name still stands elsewhere in the file), and its first cell changed to `qa-engineer2`, each fail this rule alone and name the unit; `README.md` removed: this rule fails and names the units. `sh harness/test/lint-rules.sh` exits 0.
- [ ] AC-7 — Q41-6, profiles (7.3 (c)): `node harness/test/fixtures/agency/helper.js profiles` exits 0 and prints 7 `ok` lines with `AC-35 backend-only`. Three red runs in a scratch clone, recorded: `scout` removed from `profiles/solo-web.yml` only; from `solo-web.yml` and all its places in `solo-web.md`; from `backend-only.yml` and all its places in `backend-only.md`. Each prints a `FAIL  AC-35 <that profile>` line and exits 1.
- [ ] AC-8 — `node harness/test/deploy-approval.test.js` exits 0 with new cases on temporary repositories and throwaway keys. Every row of notes 8.3 (a) gives its exit code, reason and record lines, `used-deploy` always run without a terminal. Among them: used through the pseudo-terminal (exit 0, the whole output of 7.2); replaced and not used; no `usedBy`; no mark; the live record still present; a validly signed mark with `signedAt` 48 hours ago (exit 0).
- [ ] AC-9 — Same file: every row of notes 8.3 (b) exits 1 with its reason. Among them: a changed signed field; another key; a mark under another nonce's name; the same bytes at another path; `format` 2; a matching mark whose file name holds ESC and a newline: `(unexpected file name)` is printed, neither the name nor the byte 0x1b.
- [ ] AC-10 — Same file, correctly signed and used packages: every row of notes 8.3 (c) gives its exit code and its reason of 7.2; two equal or two different digest lines, however the second is written, give the "compare by hand" reason.
- [ ] AC-11 — Same file: for every case of AC-8 to AC-10 the hash over all files of the temporary repository is equal before and after `used-deploy`; no output holds `DEPLOY APPROVED`; a bad package path, an extra argument and a missing argument exit 2 without printing the input. `verify-deploy` still says `already used` for a new and for an old mark. A new mark moved (its own name gone) to the live name: `verify-deploy` and `signed-deploy` both answer `record malformed`, for a `signed-deploy` mark and for a `sign-deploy` mark.
- [ ] AC-12 — Break cases inside the same file: a copy of `approval.js` in the temporary repository has one check switched off by text replacement, and the wrong answer of notes 8.3 (d) must appear, for: signature, `usedBy` value, absent `usedBy`, file name, live record, digest count, printed name. A replacement that changes nothing fails the case.
- [ ] AC-13 — `env DESK_TIMING=skip node harness/test/fixtures/desk/rollout.test.js` exits 0 with the cases of 7.7: full install into an empty home, full install over a `--core-only` home, `--core-only`; three break cases; the isolation case and its break case.
- [ ] AC-14 — `harness/README.md` has the texts of notes 8.4; `node harness/bin/lint.js` exits 0.
- [ ] AC-15 — `git diff --name-status --no-renames <base> HEAD` lists only the `Unlocks:` paths, `specs/active/0051-harness-open-items.md`, `plans/0051-plan.md`, `docs/kanit/0051-*.md` and this spec's signature file, with no `D`. `git diff --numstat <base> HEAD -- harness/test harness/approval.js` shows removed lines 23 for `guard.sh`, 1 each for `loop.sh` and `helper.js`, 0 for every other file. `git diff -U0 <base> HEAD -- harness/approval.js` shows only what 7.1 allows. `shasum -a 256 docs/kanit/0051-notes.md` prints `eb37aafc58b4259b87e10a65ba2dcd55a586d5520a6711a04fe4d93ece059d48`. `sh harness/bin/check` on the PR head prints `CHECK GREEN (full)`, also in CI, whose duration is recorded (limit 20 minutes).

## 6. Architecture and technology decision
| Item | Chosen | Rejected |
|---|---|---|
| 5, telling the two apart | A field `usedBy` in the mark | Another file name for a replaced record: an older `approval.js` would not see it as used. A new record `format`: every reader changes. A signed use: passphrase at every deploy |
| 5, where | A sub-command beside `verify-deploy`; it reuses `dpLoad`, `dpRead`, `dpRecord`, `dpMessage`, `dpDeployPub` | A new script: no write protection |
| 6 | Added lines in `rollout.test.js`, which runs the installer in a temporary home inside `harness/bin/check` | A new test file: the same trial twice |

No new dependency; Node built-ins only. The live record (`format` 1), the signed message and the package format stay as in ADR 0011, so no new ADR.

## 7. Data and command contract
### 7.1 The used mark and the edit of `approval.js`
`approvals/<app>__<nonce>.used.sig.json`: both paths set the one key `usedBy` in the parsed record and keep every other key and value: `"signed-deploy"` when `signed-deploy` writes it, `"sign-deploy"` when `sign-deploy` replaces an older record, under the same condition as today. Exclusive create and mode 600 stay. `usedBy` is outside the signature. A mark has no version of its own; it carries the record's `format`. A spec that changes the format says how `format` 1 marks are still read.

The diff of `approval.js` removes no line (existing test PB-1). Both mark-write lines stay; one added line directly before each changes what it writes: `r.raw = dpMark(r.raw, "signed-deploy");` in `dpUse`, `oldRaw = dpMark(oldRaw, "sign-deploy");` in `dpSign`. `dpMark` returns the parsed record with `usedBy` as JSON text. Every added block stands outside `verify`, `verifyBuffer`, the `sign` branch, `dpRecord`, `dpMessage` and `dpCheck`, so these stay byte-identical to `<base>`. New code is these two lines, one branch in `main()` before its last `else`, and function declarations: no new `require`, no new top-level statement, no second declaration of an existing name (a later one would replace it).
### 7.2 `node harness/approval.js used-deploy <package>`
### Which answer does a used record give?
```mermaid
flowchart LR
  P[Package] --> D{One digest line?}
  D -- no --> R[Refused, exit 1]
  D -- yes --> M{Mark for this package hash?}
  M -- no --> R
  M -- yes --> S{Shape, file name, signature?}
  S -- no --> R
  S -- yes --> U{usedBy}
  U -- sign-deploy or none --> R
  U -- signed-deploy --> L{Live record gone?}
  L -- no --> R
  L -- yes --> V[VALID, exit 0]
```
Description: only a verified mark that names `signed-deploy` and whose live record is gone gives exit 0. Text equivalent, in this order:
1. Arguments, path and package lines 1 and 2 as for `verify-deploy` (same loader); else exit 2.
2. A line counts as a digest line when it holds `release digest` in any case and, later on that line, a colon or 64 hex characters. Two or more: reason `several Release digest: lines, compare by hand (REL-5)`; REL-5 allows them (one line per named service), this command does not judge them. None, or one that is not exactly `Release digest: <value>` with nothing before or after: reason `the package needs one line "Release digest: <SHA-256 value>"`. `<value>` = optional `<name>@` (`[A-Za-z0-9._/:-]`, at most 255), optional `sha256:`, 64 lowercase hex.
3. The deploy public key loads as for `verify-deploy`; else `no deploy key`.
4. Each regular file `approvals/<app>__*.used.sig.json` (no symlink, at most 64 KB) whose JSON has this package's `packageSha256` gets the first state that holds; other files are ignored:

| State | Condition |
|---|---|
| `record malformed` | without `usedBy` it is no valid `format` 1 record (another `format`, an extra field), or its file name is not `<app>__<nonce>.used.sig.json` of its own fields, or its path, app, version, target or commit differs from the package, or `usedBy` is another value |
| `signature invalid` | the signature does not verify with the deploy key |
| `use not recorded (mark older than spec 0051)` | no `usedBy` |
| `replaced by sign-deploy, not used` | `usedBy` is `sign-deploy` |
| `live record still present, approval not released` | `usedBy` is `signed-deploy`, and the package's live record holds the same nonce or cannot be read as a record |
| `used by signed-deploy` | `usedBy` is `signed-deploy` |

`signedAt` and `expiresAt` are not compared with the clock: a used record is normally older than 24 hours.

First line: `USED DEPLOY RECORD VALID <app> <version> <target> <commit>` and exit 0 if at least one state is `used by signed-deploy`; else `NO VALID USED DEPLOY RECORD: <reason>` and exit 1. The reason is `no used record` when no mark matches, else the first state found in the order: live record still present, use not recorded, replaced, signature invalid, record malformed. With exit 0 the second line is `release digest: <value>`. Then one line per matching mark: `record: <file> | <signedAt, or - when malformed> | <state>`, sorted by file name. `<file>` is printed only when it matches `<app>__<32 lowercase hex>.used.sig.json`, otherwise the fixed text `(unexpected file name)`; no other text from a mark is printed unless its shape is valid. An invalid mark beside a valid one is listed and does not change the result. With exit 0 the last line is `note: the signature proves the CEO approved this package; the use is an unsigned note and does not prove a deploy`.

### 7.3 `helper.js`
(a) New rows in `onboard()`, each pair written out in the test and not read from `STACK_UNIT`: `node` → `node-engineer`, `go` → `go-engineer`, `rust` → `rust-engineer`, `vue` → `vue-engineer`, `angular` → `angular-engineer`: `initWith({ stacks: [<stack>], surface: 'web', team: 'solo' })` exits 0, its text has the whole line `  enable: [<unit>]`, and the effective config of that text lists the unit. Name: `0051 init stack <stack> enables <unit>`.
(b) New rows in `design()`, `recommendDesign('none', <stacks>)`: `['vue']`, `['angular']` and `['dotnet', 'vue']` give `penpot`; `['node']`, `['go']` and `['rust']` give `none`. Name: `0051 recommend surface=none stacks=<stacks>`.
(c) In `profiles()` the `for` line (216) loops over the names of the `.yml` files in `profiles/` instead of three fixed names. One added case fails unless `solo-web`, `mobile-studio`, `audit-heavy` and `backend-only` are all among them, so no profile can drop out unseen. The seven assertions per profile stay as they are.
### 7.4 `guard.sh`
In each loop header the word `polyglot-engineer` becomes `node-engineer`. List and reason: notes 8.1.
### 7.5 `loop.sh`
Old and new text and reason: notes 8.2.
### 7.6 Lint rule `roster-readme`
For each `.claude/agents/<unit>.md`, `README.md` at the lint root has a line starting with ``| `<unit>` |``. Missing rows or a missing file: `FAIL  roster-readme README.md has no row for: <units, comma-separated>`. Else `ok    roster-readme: every unit has a row in README.md`. Nothing else in the row is read.

### 7.7 New cases in `rollout.test.js` (added lines only)
- Decoy: at the top of the file, before the `FUNC` part, `process.env.CLAUDE_HOME` is set to an empty folder below the test's own temporary folder; `HOME` already points there. The isolation case stands after the canary block, before the summary line, and runs in every mode: the decoy is still empty. All other cases are inside the `FUNC` part.
- Expected set, read from the tree at run time: agents = `.claude/agents/*.md`, skills = folders of `.claude/skills/`, rules = `.claude/rules/*.md`; each set is not empty. For `--core-only`: the file's `CORE`, `coreSkills` and all rules.
- Each case compares names, link targets and readable files with that set. Homes, the comparison, the three break cases and the isolation break case with its own second decoy: notes 8.6.

## 8. Threat model and security
Sensitive area: deploy approval records (`approvals/`), enforcement file `harness/approval.js`.

Item 5. Boundary: the CEO's signature against whatever else can write files.

| Threat | Result |
|---|---|
| Who can write a mark | `signed-deploy` and `sign-deploy` in the CEO's terminal. The file-tool gate locks `approvals/` for agents and no `Unlocks:` opens it; code written by an interpreter is a known gap (G-3, G-4) |
| Forged mark or changed signed field | `signature invalid`; only the deploy key makes a valid one |
| `usedBy` set by hand, or an unused live record moved to the mark name with it | Not detected (For the CEO): a never-used, expired or replaced approval looks used. A copy beside the live record is reported as `live record still present` |
| Mark moved back to the live name | Marks from before 0051 are valid again until their 24 hours end; new marks are refused unless `usedBy` is also removed. Accepted: same package, commit and target only |
| Text injected through a mark's file name or fields | Fixed text instead of the name; fields only after the shape check |
| Mark copied from another package, project or nonce | Ignored or `record malformed`: the package hash, path and file name must match |
| Mark deleted | `no used record`. Marks are ignored by git, so there is no second copy; the CEO's note remains |
| Public key replaced | Whoever holds the new key can make valid records: known limit of 0043 (README check with `git status`) |
| `used by signed-deploy` read as "deployed" | It means the approval was consumed; the note line says so |

Item 6. The temporary folder is made by `mkdtemp` (mode 700, random name) and `HOME` and `CLAUDE_HOME` point below it, so a real `CLAUDE_HOME` of the caller is never used. The links point into the live repository; the test only reads through them, and `fs.rmSync` removes links, not their targets.
Pre-checks: Token lifetime: none, no token; the 24-hour window of a live record is unchanged. Idempotency: `used-deploy` only reads; marks keep the exclusive create. Tenant isolation: none, single user. Dev and prod secrets separate: unchanged; tests use throwaway keys. Rollback: section 10.

## 9. Test and evidence plan
| Criterion | Test | Layer | Profile |
|---|---|---|---|
| AC-1, AC-2, AC-7 | `helper.js onboard`, `design`, `profiles` (through `agency.sh`) | integration | full |
| AC-3, AC-7 | scratch clone runs, `docs/kanit/0051-break.md` | evidence | once |
| AC-4, AC-5 | `guard.sh`, `loop.sh`, `grep` count, `git diff` | integration | full |
| AC-6 | `lint-rules.sh`, `lint.js` | integration | full |
| AC-8 to AC-12 | `deploy-approval.test.js` (through `run.sh`) | integration | full |
| AC-13 | `rollout.test.js` (through `desk.sh`) | integration | full |
| AC-14, AC-15 | `git diff`, `lint.js`, `check`, CI | static, suite | full |

Break tests: AC-3, AC-5, AC-6, AC-7, AC-12, AC-13.

## 10. Deployment and disaster recovery
No server. Path: `CLAUDE.md` rule 4; the merge into `main` is the CEO's. `approval.js` is live for this and all linked projects as soon as the main checkout holds it, and the gate loads it. Order (commands: notes 8.5):
1. Before `git worktree add`, the signed spec is committed and is the only file in `specs/active/` at `HEAD`. `<base>` holds no file in `specs/active/`; finished specs move to `specs/done/` before the branch is created, and the 0051 branch moves none. Prepare `approval.js` and its test with the file tools in a linked worktree under `.claude/worktrees/` (README "Hook kaynağı güvenle nasıl değiştirilir"). If the gate refuses there, stop and report; no other way round.
2. There, all exit 0: `node --check`, the deploy test, `run.sh`, `host-gate.sh`.
3. One `Write` of the file in the main checkout.
4. The file equals the worktree copy; `approval.js verify` says `APPROVED` for this signed spec and `NOT APPROVED: spec changed after approval` for a changed scratch copy. Commit only then.
5. Undo before the commit: `git restore --source=HEAD -- harness/approval.js`. After it: the previous commit's file with one `Write`; if the gate refuses, the CEO reverts the commit in his terminal (recovery path R).

Rollback: revert the merge; marks that carry `usedBy` still count as used for the older code, which reads only their existence and `packageSha256`.

## 11. Legal and compliance
None: no personal data, no licence.

## 12. Task list (atomic)
| Code | Task | AC | Owning unit | Depends on | Blocks |
|---|---|---|---|---|---|
| F1-T1 | Test repairs, installer trial, break runs | AC-1 to AC-5, AC-7, AC-13 | node-engineer | none | F1-T2 |
| F1-T2 | Lint rule | AC-6 | node-engineer | F1-T1 | F1-T3 |
| F1-T3 | `used-deploy`, `usedBy`, README | AC-8 to AC-12, AC-14 | node-engineer | F1-T2 | F2-T1 |
| F2-T1 | Verification chain | all, AC-15 | qa-engineer, appsec, internal-auditor, quality-office | F1-T3 | none |

## Work packets
| Task | Read (sections / AC ids) | Files touched | Unit |
|---|---|---|---|
| F1-T1 | 7.3, 7.7; notes 8.1, 8.2, 8.6; section 8 item 6; AC-1 to AC-5, AC-7, AC-13 | `harness/test/fixtures/agency/helper.js`, `harness/test/guard.sh`, `harness/test/loop.sh`, `harness/test/fixtures/desk/rollout.test.js`, `site/index.html`, `docs/kanit/0051-break.md` | node-engineer |
| F1-T2 | 7.6; AC-6 | `harness/bin/lint.js`, `harness/test/lint-rules.sh` | node-engineer |
| F1-T3 | 7.1, 7.2, 10; notes 8.3 to 8.5; section 8 item 5; AC-8 to AC-12, AC-14, AC-15; `.claude/skills/devops-sre/refs/release-steps.md` (REL-5) | `harness/approval.js`, `harness/test/deploy-approval.test.js`, `harness/README.md` | node-engineer |
| F2-T1 | 3, 5, 8, 9; notes 8 | `docs/kanit/0051-<x>.md`, `<x>` in `qa`, `appsec`, `audit`, `quality`, `folds`, `teslim`, `closing`; from before signature: `notes`, `gates-r1` | qa-engineer, appsec, internal-auditor, quality-office |

One after another on one branch. Commits name 0051. No other spec that unlocks one of these files runs at the same time.

## 13. Out of scope
- A lint check for changed rule text; a roster row without a unit.
- `guard.js`, `policy.js`, `loop.js`, `install-global.sh`, `harness/bin/check`, workflows.
- Judging several `Release digest:` lines per package; wording of REL-5; keeping marks in git.
- Calling `used-deploy` from the release steps (REL-5). Until then it is run by hand (`harness/README.md`).

## 14. Open questions and Spec critic findings
Open for the CEO: the `usedBy` decision in the Summary (recommendation: accept); signing accepts it.
Rounds 1 and 2: `spec-critic` FAIL (SC-1 HIGH, N-1 CRITICAL), `appsec` PASS with folds, `architecture-board` APPROVE. Round 3: `spec-critic` PASS, no open finding. All 26: `docs/kanit/0051-gates-r1.md`.

---
## Signature record (CEO only)
Approved by / on:

## Assumptions (for the end-of-job report)
Rulings and evidence: `docs/kanit/0051-notes.md`.
- Type 3: a package with several digest lines is refused with "compare by hand", although REL-5 allows one per named service, because no form tells two services from two contradicting lines.

## Scorecard (end of job)
Spec revisions, fix rounds, findings (real / noise / deferred), regressions, escaped defects, tokens used.
