# Spec 0043 - signed deploy approval

- Status: Draft
- Tier: full, Lane 3
- Previous spec: 0036 is on `main` first (shared `.claude/rules/routing.md` and `harness/README.md`). No other draft is a prerequisite (section 6)
- Self-critique: done
- Unlocks: `harness/approval.js`, `harness/guard.js`, `harness/test/deploy-approval.test.js`, `harness/test/run.sh`, `harness/test/guard.sh`, `harness/README.md`, `.claude/rules/routing.md`, `.claude/skills/devops-sre/SKILL.md`, `site/index.html`

## Summary
**For the CEO, read this first**
- Deploys get their own key, protected by a passphrase. Your present key has none, so any program on your machine could sign a deploy with it. You create the new key once in your terminal (section 10). Alternative (b): keep one key without a passphrase; a deploy approval is then a note of intent, not proof.
- Every deploy needs your signature: test server, live server and rollback each have their own package. Nothing is standing.
- A signature covers one target, version, commit and package text, for 24 hours and one use.
- AGNCY-8 (next step without a model) is closed as not reachable: see A-1.

**The change**
- Today a deploy approval is an unsigned box in a text file, bound to nothing.
- `harness/approval.js` gains `sign-deploy` (the CEO signs), `verify-deploy` (checks, writes nothing) and `signed-deploy` (uses the approval up).
- `harness/guard.js` gains one line: a signing command in quotes is caught like an unquoted one.
- Unchanged: an agent never signs, merges into `main` or deploys. Spec signatures keep their key and format, also after a revert.
- Findings and notes, non-normative: `docs/kanit/0043-gates-r1.md`, `docs/kanit/0043-notes.md`.

## 1. Intent
CEO (relayed): complete the Plane project AGNCY; each deploy needs his approval, bound to one target, version and commit.

## 2. Market summary (Product)
None: internal.

## 3. Requirements (EARS)
- REQ-1: When the CEO signs a deploy package, the system shall bind the approval to application, version, commit, target, package path, package hash and a 24-hour window.
- REQ-2: If there is no terminal, the key is unencrypted, the package changed or the version is not confirmed, then the system shall sign nothing.
- REQ-3: If a bound value differs, the window has passed or the approval was used, then the system shall report `DEPLOY NOT APPROVED` with one reason.
- REQ-4: `verify-deploy` shall write nothing.
- REQ-5: When the CEO uses an approval, the system shall accept it once, and only from a terminal.
- REQ-6: Spec, desk event and deploy signatures shall never verify as one another.
- REQ-7: No environment variable or option shall change the key, clock, terminal check or passphrase of the three deploy commands.
- REQ-8: The guard shall treat a quoted `sign*` or `keygen` subcommand of `approval.js`, and the script path `approval` without `.js` (slash required), like an unquoted one.
- REQ-9: A deploy package shall name one target and the full commit. A rollback to another version or commit shall have its own package and signature.

## 4. User experience
No screen. Terminal text, fixed English lines (7.2).

## 5. Acceptance criteria
All with temporary repositories that hold a copy of `harness/`, and with throwaway keys. Terminal cases use a pseudo-terminal driven by inline `python3` in `deploy-approval.test.js`; a missing `python3` is a failure, not a skip.
- [ ] AC-1: For a record built by 7.2 with the test's own code, `verify-deploy` prints `DEPLOY APPROVED` and the `signed-deploy` command, exit 0. With `Build checkout: none` the command carries the commit; with a path it carries the `git rev-parse` form of 7.2.
- [ ] AC-2: `verify-deploy` gives exit 1 and the stated reason for: no deploy key, or one equal to the CEO key (`no deploy key`); no record; a changed value in each signed field (`signature invalid`, or `record malformed` where the format breaks); a validly signed record for another path (`approval is for another path`); one changed package byte (`package changed`); a validly signed record with another window, a future start and a past end. With two faults the first in the order of 7.2 is printed. It then prints the fields, the 64-hex hash and the sign command.
- [ ] AC-3: `record malformed` for an unknown, missing or wrongly typed field, `format` other than `1`, a bad nonce, and each of three re-encodings of a valid signature (no padding, trailing space, changed spare bits).
- [ ] AC-4: The tree hash is equal before and after every `verify-deploy` case.
- [ ] AC-5: `signed-deploy` passes once, leaves the mark and no record. A second call, the old record put back, and the old record with a re-encoded signature are not approved; of two calls started together exactly one passes; a mark or record that cannot be written or removed is not approved. `verify-deploy` then says `already used` and prints no sign command. A new signature works again.
- [ ] AC-6: `signed-deploy` with another `--version`, `--commit` or `--target` gives `version differs`, `commit differs` or `target differs`, exit 1, no mark.
- [ ] AC-7: With one key used for all three kinds, a signature of one kind fails as another, in all six directions.
- [ ] AC-8: Without a terminal on stdin or on stdout, `sign-deploy` and `signed-deploy` exit 3 and change no file, also with `COMPANY_TEST_MODE=1`, `COMPANY_TEST_PASSPHRASE` and `COMPANY_PUBKEY` set. In a terminal these variables change nothing either.
- [ ] AC-9: In a terminal `sign-deploy` exits 7 for an unencrypted key or an empty passphrase, 6 for a wrong typed version, 4 for a wrong passphrase or a key that does not match `deploy.pub.pem`, 5 for a wrong `--expect`; each leaves no record. Before the version prompt it prints the package text with control characters escaped (a package holding an escape byte shows it escaped). The right input writes a record that `verify-deploy` accepts.
- [ ] AC-10: A package replaced during the version prompt leaves a record of the first bytes, and `verify-deploy` says `package changed`. A symlink as package, as one of its parent directories below the current directory, as `approvals/` or as record is refused by all three commands as 7.2 says.
- [ ] AC-11: Exit 2 and no file change for: a first or second line outside 7.1, an uppercase value, a value with `__`, a path with `$(`, a space, a newline, a `..` segment, a leading `-`, a leading `/` (package path and checkout path), and a missing, repeated or unknown option. The refused text is not printed.
- [ ] AC-12: In `guard.sh`, `sign-deploy` and `signed-deploy` are `ask` in `default` and `deny` in `auto`, unquoted, with the subcommand in single or double quotes, and with the script path in quotes; the same holds for quoted `sign` and `keygen`. `verify-deploy` and `verify` stay `allow`. The path `.../approval` without `.js` is caught alike for `sign-deploy`; a commit message `approval signed` is not refused.
- [ ] AC-13: The texts of 7.3 are present. `routing.md` changes only as in 7.3 and grows by at most 8 bytes net; lint prints no `WARN  index-budget` that the base does not print. `harness/README.md` names the three commands, the key setup of section 10 and the limits of section 8. README holds the full `verify-deploy` command for this repo and for other projects; the package template holds no path to `approval.js`.
- [ ] AC-14: `git diff --numstat main...HEAD` shows 0 removed lines in `harness/approval.js`, `harness/guard.js` and under `harness/test/`; `git -c core.quotePath=true diff --raw --no-renames main...HEAD` names only `Unlocks:` paths, work-packet files, this spec and its signature file; `sh harness/bin/check` on the PR head prints `CHECK GREEN (full)`.

## 6. Architecture and technology decision
No new dependency, service or store.

| Question | Choice | Rejected |
|---|---|---|
| Where | subcommands of `approval.js`: its write protection applies | a new script (unprotected); signing the package as a spec (no expiry); a desk or chat "OK" |
| Key | its own passphrase key | the CEO key without passphrase (alternative (b)) |
| Using up | `signed-deploy`: the name starts with `sign`, so the guard rule covers it | an option of `verify-deploy`, which agents may run |
| Guard gap | one added line in `guard.js` beside the `SIGNING` checks | only naming it as a limit |

- **Live hooks.** `approval.js` and `guard.js` are loaded by every session. Both follow README "Hook kaynağı güvenle nasıl değiştirilir", one file at a time, then `node --check` and `sh harness/test/run.sh`. `main()` of `approval.js` runs before later `const` lines are initialised: new helpers are function declarations.
- **Other drafts.** 0037, 0038, 0040, 0041, 0042 and 0044 share files with this spec, but none has to land first: one spec is active at a time, and the later one keeps the other's lines.
- **Routing budget.** 0037 leaves 2,048 bytes for all rule files; 0038 850, 0040 500, 0042 500, 0041 and 0044 together 190, sum 2,040. The cap of AC-13 is the rest, 8.
- The approval format is expensive to reverse: ADR 0011 (0029 and 0042 reserve 0009 and 0010).

## 7. Data and API contract
### 7.1 Package
```
Deploy package: <app> <version> | Target: <target> | Prepared by: devops-sre | Base: <40 lowercase hex>
Build checkout: <relative path> | none
```
- These are lines 1 and 2. App, version and target match `[a-z0-9][a-z0-9.+_-]{0,63}` and contain no `__`.
- Package and checkout paths are relative, match `[A-Za-z0-9._/+-]+`, have no leading `-` or `/` and no `..` segment; both are relative to the main checkout root. The CEO-typed key path (section 10) is outside this rule.
- The package is a regular file of at most 1 MB below the current directory.

### 7.2 Commands and record
```
node <harness>/approval.js sign-deploy <package> <private key> --expect <64 hex>
node <harness>/approval.js verify-deploy <package>
node <harness>/approval.js signed-deploy <package> --version <v> --commit <40 hex> --target <t>
```
All three run from the root of the project's main checkout and use its `approvals/`. The public key is always `keys/deploy.pub.pem` beside the `approval.js` that runs; a missing file or the same key as `ceo.pub.pem` (the keys are compared, not file bytes) is `no deploy key`.

Record `approvals/deploy__<app>__<version>__<target>.sig.json`, exactly these fields:

| Field | Rule |
|---|---|
| `format` | `1` |
| `app`, `version`, `target`, `commit` | from line 1 |
| `package`, `packageSha256` | relative path and hash, so steps and image digest are covered |
| `signedAt`, `expiresAt` | ISO UTC, exactly 24 hours apart |
| `nonce` | 16 random bytes, `^[0-9a-f]{32}$` |
| `signature` | ed25519 over `company-deploy-approval-v1\n` + `canonicalJson` of the fields above; the canonical base64 of 64 bytes |

- **Reading.** Package and record are each read once; that buffer is parsed, hashed and signed or checked. A symlink in any path component below the current directory, `approvals/` and the record included, is refused: exit 2 for the package, and for `approvals/` or the record in `sign-deploy`; `record malformed` for the others.
- **`sign-deploy`** checks in this order: format (exit 2), `--expect` (5), stdin and stdout are terminals (3), deploy key present (2), private key encrypted (7), print the package text from the buffer, control characters escaped, then the fields, typed version (6), passphrase (empty 7, wrong 4), key matches `deploy.pub.pem` (4). Then it writes the record, replacing an older one of that name.
- **`verify-deploy`** exits 0, 1 or 2 (format).
  - Approved: `DEPLOY APPROVED <app> <version> <target> <commit> until <expiresAt>`, then the `signed-deploy` command built from the verified record. If `Build checkout:` is a path, the commit is read from it: `--commit "$(git -C <path> rev-parse HEAD)"`.
  - Else `DEPLOY NOT APPROVED: <reason>`, the parsed fields, `sha256: <64 hex>`, `read the package, then sign:` and the `sign-deploy` command with the key path of section 10. For `already used` it prints only the reason and `deployed or failed; a repeat needs a new signature`.
  - The printed script path is absolute and shell-quoted.
- **Reasons, in check order; the first failure is printed:** `no deploy key`, `no approval record`, `record malformed`, `signature invalid`, `approval is for another path`, `package changed`, `version differs`, `commit differs`, `target differs`, `window is not 24 hours`, `not yet valid`, `expired`, `already used`. The three `differs` reasons compare the arguments of `signed-deploy`. Without a record, a mark with this package hash gives `already used`.
- **`signed-deploy`** needs a terminal (exit 3), runs all checks, creates the mark `approvals/<app>__<nonce>.used.sig.json` with exclusive create (content: the record), deletes the record, then prints the `DEPLOY APPROVED` line, exit 0. If either step fails, the answer is not approved. A deploy that then fails needs a new signature.
- No signing function is exported.

### 7.3 Shipped texts
`routing.md`: the line `Order reasons: ...` is removed (it repeats the lane arrows and `CLAUDE.md` rule 4). Last bullet of `## Briefs and reports`:
```
- After each handback compare its Head: with the current head: older means that gate runs again. The next unit is the first lane step with no clean report on this head.
```

`devops-sre/SKILL.md`:
- Method 4 and the template heading: `docs/ops/deploy-<version>-<target>.md`, one file per target.
- Template: lines 1 and 2 as 7.1; `Steps: 1. run verify-deploy on this file with the command in harness/README.md, never one written here; then the signed-deploy line it prints, alone; go on only after DEPLOY APPROVED  2. ...`; `Rollback: 1. ... (undoes only this package's own steps; earlier version: <rollback package>)`.
- After the template:
```
- Approval: the CEO's signature on the package (`sign-deploy`) is the approval; the `CEO approval: [ ]` line stays empty. It lasts 24 hours and one use; any change to the package needs a new signature.
- Commit: steps that build from a checkout name it in `Build checkout:`. Steps that build from a checkout build the signed commit itself (`git -C <path> archive <commit> | docker build -`, or a new `git worktree add --detach <dir> <commit>`), never the working tree. Otherwise write `none`, name the image by digest in the steps and list the commit under "Not verified in production".
- Rollback to another version or commit is a deploy: its own package `docs/ops/deploy-<version>-<target>-rollback.md`, given to the CEO with the release. Its signature is valid for at most 24 hours, also when the release succeeds.
```
- The example `Good package line: Rollback: ...` names the rollback package, not the previous image tag.

## 8. Threat model and security
Sensitive area: release approval.
- A package is untrusted text written by an agent. The limits of 7.1 keep shell syntax and terminal escapes out of every printed command; `--expect` ties the signature to the bytes the CEO read; `sign-deploy` prints the package text from its own buffer, control characters escaped, before the version prompt.
- Key path, script path and compared values come from the tool and the verified record, not from the package, which holds no path to `approval.js`. With `Build checkout: none` the commit comparison is circular and proves nothing about the image.
- The private key is read only by `sign-deploy`, after the terminal check.
- Residual, accepted:
  - An agent with a pseudo-terminal can run `signed-deploy` through a script the guard cannot read, and use up an approval (cost: a new signature).
  - The guard reads visible words: a subcommand built at run time or split inside the word is not seen (README G-23). It stops accidents, not a determined agent.
  - Nothing forces the CEO to run step 1. A step that builds from the working tree is not detected by the tool.
  - One use holds per `approvals/` directory. Deleting the mark alone restores nothing, because the record is gone; a copy of the record put back after the mark was deleted works until it expires. The 24 hours hold by the local clock.
  - Whoever can replace `deploy.pub.pem` can approve; `policy.js` locks the path for agents.

## 9. Test and evidence plan
| Criterion | Test | Layer | Profile |
|---|---|---|---|
| AC-1 to 11 | `deploy-approval.test.js`, run from `run.sh` | unit, integration | full |
| AC-12 | `guard.sh` | integration | full |
| AC-13, 14 | `grep -F`, `wc -c`, lint, `git diff`, full check | static | full |

**Not proven:** use of the real key, the CEO's reading of the package, what a server runs.

## 10. Deployment and disaster recovery
No server. Feature -> `dev` -> `test` -> `main`.

**Setup by the CEO, once, in his own terminal, in the main checkout.** Until then the tool says `no deploy key`.
1. `node harness/approval.js keygen "$HOME/.company/deploy-keys"` and a new passphrase of at least 5 random words, used nowhere else. It is asked once, so try it with a first signature. Use a new directory: `keygen` overwrites.
2. `cp "$HOME/.company/deploy-keys/ceo.pub.pem" harness/keys/deploy.pub.pem`
3. Commit that file on its own branch and merge its PR himself: `harness/keys/` is closed to agents and cannot stand in `Unlocks:`.

Private key path for `sign-deploy`: `"$HOME/.company/deploy-keys/ceo.key.pem"`. If it is lost or may be known to others: rename the old directory, repeat steps 1 to 3 with the same path. Replacing `deploy.pub.pem` voids all open approvals.

**Rollback:** revert the merge; approval is then by hand, as today. Open packages must be rewritten after a revert: their step 1 is then an unknown command. Records and marks stay local and git-ignored (`*.sig.json`).

## 11. Legal and compliance
None.

## 12. Task list (atomic)
| Code | Task | AC | Owning unit | Depends on | Blocks |
|---|---|---|---|---|---|
| F0-T1 | Plan | none | delivery-manager | none | F1-T1, F1-T4 |
| F1-T1 | Deploy commands | 1-11 | node-engineer | F0-T1 | F1-T2 |
| F1-T2 | Guard line | 12 | node-engineer | F1-T1 | F1-T3 |
| F1-T3 | Texts | 13 | node-engineer | F1-T2 | F2-T1 |
| F1-T4 | ADR | none | architecture-board | F0-T1 | F2-T1 |
| F2-T1 | Verification chain | 1-14 | qa-engineer, appsec, internal-auditor, quality-office | F1-T3, F1-T4 | none |

## Work packets
F1-T1 to F1-T3 run one after another in the main checkout. While 0040 is not on `main`, `polyglot-engineer` takes the `node-engineer` packets: it may write enforcement files today.
| Task | Read (sections / AC ids) | Files touched | Unit |
|---|---|---|---|
| F0-T1 plan | §3; §5; §12 | `plans/0043-plan.md`, `docs/architecture/tasarim/0043-deterministic-handoffs.md` | delivery-manager |
| F1-T1 deploy commands | §3 REQ-1..7; §6; §7.1; §7.2; §8; AC-1..11 | `harness/approval.js`, `harness/test/deploy-approval.test.js`, `harness/test/run.sh` | node-engineer |
| F1-T2 guard line | §3 REQ-8; §6; AC-12 | `harness/guard.js`, `harness/test/guard.sh` | node-engineer |
| F1-T3 texts | §3 REQ-9; §7.3; §8; §10; AC-13; AC-14 | `.claude/rules/routing.md`, `.claude/skills/devops-sre/SKILL.md`, `harness/README.md`, `site/index.html` (only via `node harness/bin/site-data.js --write`, then `--check`) | node-engineer |
| F1-T4 ADR | §6; §7.2; §8 | `docs/architecture/adr/0011-deploy-approval.md` | architecture-board |
| F2-T1 verify | §3; §5; §7; §8; §9 | `docs/kanit/0043-notes.md`, `docs/kanit/0043-gates-r1.md`, `docs/kanit/0043-qa.md`, `docs/kanit/0043-appsec.md`, `docs/kanit/0043-audit.md`, `docs/kanit/0043-quality.md`, `docs/kanit/0043-folds.md`, `docs/kanit/0043-delta-1.md` | the chain; files written by the main session |

## 13. Out of scope
- A tool that computes or starts the next pipeline step; desk backend `none`; TabTab-side work; checking what a server runs.
- Changes to `policy.js`, `lint.js`, settings, `CLAUDE.md`, the key or format of spec signatures.

## 14. Open questions and Spec critic findings
None open. Round 1 folds: `docs/kanit/0043-gates-r1.md`. Round 2: PASS, notes N-1 to N-8 folded (`docs/kanit/0043-gates-r1.md`).

---
## Signature record (CEO only)
Approved by / on: <!-- recorded under approvals/ by harness/approval.js -->

## Assumptions and rulings
- A-1 (Type 1) AGNCY-8 is closed as not reachable: a unit returns to the main session, and only the main session can dispatch the next one, so each step wakes the model whatever computes it. A script would add a tool call per step, probably at a net token cost (estimated, not measured). One routing line replaces it.
- A-2 (Type 1) Deploys use their own passphrase key.
- A-3 (Type 1) An approval lasts 24 hours and one use: a late, repeated or failed deploy needs a new signature.
- A-4 (Type 1) The approval holds for the exact commit: a later commit on a branch does not void it.
- A-5 (Type 1) "Each deploy" includes the test server: one release to test and live takes two signatures.
- A-6 (Type 1) A rollback has its own package and signature. It may be signed with the release and is valid for at most 24 hours, also if the release succeeds.
- A-7 (Type 1) Desk backend `none` (AGNCY-7) is not built: without git there is no commit to bind to.
- R-1: `verify-deploy` takes only the package; version, commit and target are compared in `signed-deploy`. If wrong: three more options.
- R-2: the new key reuses `keygen` and its file names. If wrong: one more subcommand.

## Scorecard (end of job)
Filled in the delivery record from `templates/scorecard.md`.
