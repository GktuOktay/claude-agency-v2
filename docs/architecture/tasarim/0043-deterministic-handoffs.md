> 2026-12-20: the step script (`next.js`) was dropped after gate round 1; only the deploy approval is built, see `specs/draft/0043-deploy-approval.md`.

Architecture design: 0043 deterministic handoffs and deploy approval | Date: 2026-12-20 | Prepared by: software-architect | Status: ready for review

Language: English, because the BA copies from it into an English spec. Nothing here was run: this unit has no Bash. Statements about the repository come from reading the source; statements about unsigned drafts (0037, 0038, 0040, 0042) hold only if those drafts ship as written.

## Problem and constraints

**Source.** Plane items AGNCY-8 (move mechanical handoffs without waking the main session) and AGNCY-7 (three-tier desk adapter), read as data.

**Fixed by the CEO and the constitution**
- Every deploy needs a CEO approval bound to one version and one commit. No standing or chained approval. A new commit voids it. An agent never deploys and never signs.
- `CLAUDE.md` rule 4: merges into `main` only on reports the main session received itself; a report file is never evidence.
- No gate is skipped. No savings claim without a measurement.

**What can be deterministic in Claude Code here?**

| Question | Answer | Basis |
|---|---|---|
| Can a hook start a company unit? | No. The hooks of this repo refuse, ask, or print text. The main session has to make the Agent call. | `harness/guard.js`, `harness/desk-hook.js`, `harness/session-start.js` |
| Can the product run a model from a hook? | Possibly (prompt or agent type hooks). That is a check that costs tokens, not a company unit with a handback. | General product knowledge, **not verified** here |
| Can a script start a model session? | Yes, `claude -p` through `harness/bin/company-run.sh`. It costs tokens, and its result is not a handback received by the main session, so it cannot support a merge. | `harness/bin/site-data.js:64`; rule 4 |
| Does the main session stay asleep between steps? | No. A finished unit returns to it, and it must dispatch the next one. | Same |
| Can the next step be computed without a model? | Yes, from the spec state, the signature, the packet table and the gate reports in shape B of `templates/handoffs.md`. | `templates/handoffs.md:15-25` |
| Can the CEO steps flow by themselves? | No. Signature and deploy are CEO acts. A script can only print the exact command. | Rules 1 and 4 |

So "zero tokens, main session asleep" is not reachable. What is reachable: the **choice** of the next step costs no model reasoning. The main session still spends a short turn per step. How much this saves is unknown.

**AGNCY-7: what is missing?**

| Asked | State in this repo | Decision |
|---|---|---|
| `local_git` | Exists as backend `local` (`harness/bin/desk/local.js`, signed events on a git branch) | nothing to build |
| `tabtab` | Exists (`harness/bin/desk/tabtab.js`); server-side digest figures print as `?` | TabTab-side work; dependencies TBTB-1 and TBTB-5 recorded as open |
| Offline queue, later sync | Exists: signed queue (`common.js:318-357`), `tt flush` (`tt.js:73`), run by `ops-steward` | nothing to build |
| Session-start digest | Exists, at most 6 lines (`session-start.js:4`) | nothing to build |
| `none`, no git | Missing. The accepted values are `tabtab` and `local` (`agency-config.js:286`) | **leave out** |

Why `none` is left out: a job without git has no commit, so no head SHA in a gate report, no branch path, no merge rule and no commit-bound deploy approval. It would be a second, weaker process. Draft 0042 also lists it as out of scope. Reopen it when a real project without git exists.

## Quality attributes

| Attribute | Criterion | Source/assumption | How measured |
|---|---|---|---|
| Correct step | Every row of the state table gives its step; every unclear state gives `NEXT FAIL`, never a guess | design | fixture tests in a temp repo |
| No authority | `next.js` writes nothing, reads no key, and prints no merge, deploy or signing permission | rule 4 | static check plus tree hash before and after |
| Small output | At most 800 bytes per call | assumption | byte count in tests |
| Deploy binding | Any change of version, commit, target or package gives `DEPLOY NOT APPROVED` | CEO decision | test matrix with test keys |
| No cross-use | A spec signature never verifies as a deploy approval, nor the reverse | design | test |
| Fit with practice | Output compared with what happened in the deliveries of 0036, 0037, 0038, 0042 and 0040 | assumption: their reports use shape B | replay table, mismatches listed |
| Token effect | Unknown. Recorded, not promised | `usage-report.js` of draft 0038 | main-session tokens per job, before and after |

## Component view

### Who acts on the next step?
```mermaid
flowchart LR
  F[Spec, signature, reports, plan] --> N[next.js, read only]
  N -->|one step| M[Main session]
  M -->|Agent call| U[Unit]
  U -->|handback| M
  M -->|writes report file| F
  N -->|exact command| C{{CEO terminal}}
  C -->|spec or deploy signature| F
  C -->|verify, then deploy| S{{Server}}
  classDef auto fill:#d9f2e3,stroke:#1b7f4b,color:#0b3d24
  classDef ceo fill:#fbdcdc,stroke:#b3261e,color:#5c120d
  class F,N,M,U auto
  class C,S ceo
```
Description: a script computes the step, the main session dispatches units, and only the CEO (red hexagons) signs and deploys.

| Component | Responsibility | Does not |
|---|---|---|
| `harness/bin/next.js` (new) | Prints the next allowed step from files | write, dispatch, sign, merge, deploy, judge findings |
| `harness/approval.js` (two new subcommands) | Signs and verifies a deploy approval | deploy; change the spec signature |
| Main session | Runs `next.js`, dispatches, thinks at intake, `triage`, `stop` and close | treat the output as evidence |
| `devops-sre` | Writes the deploy package; step 1 is the verify command | sign or run it |
| CEO | Signs, verifies and deploys in his own terminal | |

Dependency direction: `next.js` -> `approval.js`, `policy.js` (`mainWorktree`) and git read commands. Nothing depends on `next.js`.

### State table of `next.js <NNNN>`
First matching row wins. "Current" means the report's `Head:` equals the head under review (`--head <sha>`, default `HEAD`).

| Id | State in the files | `step` | `actor` |
|---|---|---|---|
| N-1 | Spec in `specs/done/` | `closed` | none |
| N-2 | Draft; a required gate has no `Head: draft` block | `gate`, lists all missing gates (parallel) | main |
| N-3 | Draft; latest round of a gate is `fail` | `fold`, then that gate's next round | business-analyst |
| N-4 | Draft; gates pass; another spec is active | `wait`, names it | none |
| N-5 | Draft; gates pass | `activate` | main |
| N-6 | Active; signature missing or void | `sign`, prints the `approve.sh --preview` command | CEO |
| N-7 | Active, signed; lane 3; no `plans/<NNNN>-plan.md` | `plan` | delivery-manager |
| N-8 | Packets open | `build`, first ready packet with its `brief.js` command, other ready ids | main |
| N-9 | All packets done; a chain gate is missing or not current | `gate`, the next gate or parallel pair | main |
| N-10 | A current chain report is `fail`, or is round 1 with open findings | `triage` | main |
| N-11 | A chain gate is still `fail` after its last allowed round | `stop` | main, reports to the CEO |
| N-12 | Whole chain current and `pass` | `promote`: check rule 4 on handbacks received in this session | main |

- **Required gates.** Draft, lane 3: `spec-critic`, `appsec`, `architecture-board`. Draft, lane 2: `spec-critic`; the other two depend on content, so the output adds `decide: appsec? architecture-board?`. Lane 1 (`Tier: quick`): none.
- **Chain.** Lane 1: `qa-engineer`. Lane 2: `qa-engineer`, then `internal-auditor`. Lane 3: `qa-engineer` with `appsec`, then `internal-auditor`, then `quality-office`.
- **Rounds.** At most 2. Shape B `fail` means an open HIGH+, so a third round is allowed and N-11 applies after round 3.
- **Open MEDIUM.** The report header gives a count, not severities. From round 2 on, the output prints `open findings: <n>` and a reminder that an open MEDIUM or more than 3 open LOWs go to the CEO.
- **Packets done** cannot be read reliably from files. The main session passes `--done F1-T1,F1-T2`. Without it the script assumes none is done and says so.

### Deploy steps: `next.js --deploy <package>`

| Id | State | `step` | `actor` |
|---|---|---|---|
| D-1 | First line does not parse, or the commit is not in the repository | `fix-package` | devops-sre |
| D-2 | No valid approval (missing, changed, expired, used) | `approve-deploy`, prints fields, sha12 and the sign command | CEO |
| D-3 | Valid approval | `deploy`, prints expiry and the package's step 1 | CEO |

## Data model

No database and no new store. One new record type.

**Deploy approval**, `approvals/deploy__<app>__<version>__<target>.sig.json`, written only by the CEO's command:

| Field | Rule |
|---|---|
| `app`, `version`, `target` | from the package's first line; `[A-Za-z0-9][A-Za-z0-9.+_-]{0,63}` |
| `commit` | 40 lowercase hex, the commit being deployed (`Base:`) |
| `package`, `packageSha256` | path and hash of the package, so rollback and steps are approved too |
| `signedAt`, `expiresAt` | 24 hours apart; both inside the signed message |
| `nonce` | 16 random bytes; makes each approval distinct |
| `signature` | ed25519 over `company-deploy-approval-v1\n` + canonical JSON of the fields above |

`--consume` creates `<record>.<first 12 hex of the signature hash>.used` with exclusive create. Writer: the CEO's terminal. Retention: with the repository. Personal data: none. Migration: none; existing signature files keep their format.

**Gate reports.** A block counts only as the seven consecutive header lines of shape B (`Spec` to `Result`), with the right spec number, in a regular file `docs/kanit/<NNNN>-*.md`. Key: gate, phase (`draft` or SHA), round. Two different blocks for one key give `NEXT FAIL conflict`.

## API and identity

```
node harness/bin/next.js <NNNN> [--done <code,...>] [--head <40 hex>]
node harness/bin/next.js --deploy <package>
NEXT 0043 step=<step> actor=<actor> lane=<n> spec=<12 hex> head=<12 hex>
do: <command or gate list>
why: <row id, files read>
note: computed from files; a hint, not evidence
```
Exit 0: step printed. Exit 2: `NEXT FAIL <code>` on stderr, empty stdout. Codes: `usage`, `not_found`, `ambiguous_spec`, `bad_lane`, `conflict`, `bad_plan` (unknown code, cycle), `not_regular`, `too_large`, `git`.

```
node harness/approval.js sign-deploy <package> <approvalsDir> <key> --expect <sha12>
node harness/approval.js verify-deploy <package> <approvalsDir> <pub> --version <v> --commit <40 hex> --target <t> [--consume]
```
- `sign-deploy` always needs a terminal, also with an unencrypted key and with `COMPANY_TEST_MODE`. It prints the fields and asks the CEO to type the version. Exits: 2 usage or format, 3 no terminal, 4 wrong passphrase, 5 package changed, 6 not confirmed. No record on any refusal.
- `verify-deploy` prints `DEPLOY APPROVED ...` (exit 0) or `DEPLOY NOT APPROVED: <reason>` (exit 1). The caller passes the commit it is about to deploy; the tool compares it.

**Identity.** The CEO's existing key. **The name matters:** `guard.js:288-289` already matches `approval\.js\s+(sign|keygen)`, so `sign-deploy` falls under the signing rule with no guard change: refused in `auto` mode, a dialog in the modes listed in `ASK_MODES`. `verify-deploy` does not match and stays usable by agents.

**Trust boundaries for AppSec**
1. Report files are untrusted input to `next.js`. A forged `pass` can cause a wrong hint, not a merge.
2. The private key is used only by `sign-deploy` in the CEO's terminal.
3. Packages are text from an agent. The CEO signs what the tool parsed and printed, not what chat says. Printed fields are limited to the character set above, so no terminal escape gets through.

**What an agent session can prove:** with throwaway keys, the binding, expiry, single use, domain separation, refusal without a terminal, and the guard's reaction. **What it cannot prove:** that the CEO was present, that the real key was used, or that the server runs that commit. These belong under "not proven", never in an acceptance criterion.

## Deployment

Nothing runs on a server. Delivery: feature -> `dev` -> `test` -> `main`. Rollback: revert the merge commit; existing spec signatures stay valid because their code path is unchanged.

`harness/approval.js` is loaded by the live policy hook, and a syntax error there makes every signature check fail closed. Edit it last in its packet, as one edit, then run `node --check` and `harness/test/run.sh`. `main()` runs at line 111, before later `const` lines are initialised, so new code must be function declarations (see the comment at line 115).

## Options and trade-offs

| Decision | Option | Pro | Con | Cost of backing out | Recommendation |
|---|---|---|---|---|---|
| K-1 next step | (a) keep by hand | nothing to build | the order is reasoned out each time | none | |
| | (b) `next.js`, read only | no dependency, testable, cannot act | the main session still dispatches | low: delete one file and one bullet | **chosen** |
| | (c) workflow engine or headless `claude -p` chain | fewer main-session turns | costs tokens, no handback to the main session, second source of state | high | rejected |
| | (d) hook that injects the step | appears unasked | text in every session; another enforcement file; still no dispatch | medium | rejected for now |
| K-2 where deploy signing lives | (a) subcommands of `approval.js` | write protection, guard rule and key handling already apply | touches the live verifier | medium | **chosen**, added lines only |
| | (b) new script | verifier untouched | not in the protected file list without changing `policy.js` | medium | rejected |
| | (c) `approval.js sign` on the package as is | no code | no expiry or single use; nothing compares version, commit and target | low | rejected |
| | (d) desk answer or chat "OK" | easy | not bound to a commit | low | rejected, breaks the CEO decision |
| K-3 lifetime | (a) no expiry | simple | becomes a standing approval | low | |
| | (b) 24 hours and single use | one approval, one deploy | a late or repeated deploy needs a new signature | low, constants | **chosen** |
| K-4 packet state | (a) guess from commit subjects | no argument | subjects do not reliably carry task codes | low | |
| | (b) `--done` from the main session | explicit | one more argument | low | **chosen** |
| K-5 desk backend `none` | (a) build | matches AGNCY-7 | second process without SHA or branches | medium | |
| | (b) leave out | nothing to maintain | AGNCY-7 partly unmet | none | **chosen** |

New technology: none, so no rationale table for the CEO.

## Decisions expensive to reverse

The deploy approval format (signed message, fields, file name): once real deploys are signed, old records must stay verifiable. -> ADR draft: **yes**, written by the Architecture board. 0010 is reserved by draft 0042, so the next free number is checked at delivery.

## Unknowns and assumptions

**Type 1** (recommendation applied; the main session tells the CEO)
- T1-1 AGNCY-8 asks for handoffs that do not wake the main session. Delivered instead: the step is computed, the main session still dispatches.
- T1-2 An approval expires after 24 hours and is valid for one deploy.
- T1-3 "A new commit voids it" means: the approval holds only for the exact commit being deployed. It does not lapse because an unrelated commit lands on a branch, since committing the package itself would then void it.
- T1-4 "Every deploy" includes the test server, because `devops-sre` already treats it as a server release.
- T1-5 Desk backend `none` is not built.

**Rulings**
- R-1 `next.js` reports only; moving files and desk state stays with the units. Cost if wrong: a later `--apply`.
- R-2 A report whose head differs is stale, even if only `docs/kanit/` changed since. Cost: an extra `--head` argument.
- R-3 No edit to `templates/handoffs.md`; its header lines are the contract. Cost: a change there breaks the parser, and its test shows it.

**Unknown**
- Token effect of K-1.
- Whether the earlier specs ship as drafted, above all `brief.js` and the `node-engineer` switch.
- TBTB-1 and TBTB-5: open according to the brief, not checked.

**Residual risks**
- Nothing technical forces the CEO's terminal to run `verify-deploy`; it is step 1 of the package, chained with `&&`.
- An agent could use up an approval with `--consume`. The effect is a new signature, not a deploy.
- The guard stops accidents, not a determined agent (`harness/README.md`).

**Observation outside this scope.** Rule 4 wants `<NNNN>-qa.md` and `<NNNN>-appsec.md` to name the PR head SHA. A file committed in that PR cannot contain the SHA of the commit that adds it. `next.js` reads the working tree, so it works with uncommitted reports, but the main session should settle where these files are committed.

## Input for the BA

The role definition of this unit excludes writing specs, so `specs/draft/0043-deterministic-handoffs.md` is **not** written here. This section is meant to be turned into it without further research.

**Header.** Tier: full, Lane 3. Previous spec: 0036, 0037, 0038, 0042 and 0040 must be on `main`.

**Unlocks (exact).** `harness/approval.js`, `harness/bin/next.js`, `harness/test/next.test.js`, `harness/test/deploy-approval.test.js`, `harness/test/run.sh`, `harness/test/tools.sh`, `harness/test/guard.sh`, `harness/README.md`, `.claude/rules/routing.md`, `.claude/skills/devops-sre/SKILL.md`

**Requirements**
- REQ-1 When given a spec number, the system shall print exactly one next step of the state table with its actor.
- REQ-2 If the state is missing, ambiguous or malformed, then the system shall print no step and exit 2 with a code.
- REQ-3 `next.js` shall write nothing, use no network, run only git read commands, and open only regular files of at most 1 MB inside the repository.
- REQ-4 `next.js` shall never state that a merge, signature or deploy is allowed.
- REQ-5 When the CEO signs a deploy package, the system shall bind the approval to application, version, commit, target, package hash and a 24-hour window.
- REQ-6 If any bound value differs, the window has passed or the approval was used, then the system shall report `DEPLOY NOT APPROVED` with the reason.
- REQ-7 If there is no terminal, the package changed or the version is not confirmed, then the system shall sign nothing.
- REQ-8 A spec approval, a desk event signature and a deploy approval shall never verify as one another.
- REQ-9 The deploy package shall name the full commit and start its steps with the verify command.
- REQ-10 The change shall only add lines to `harness/approval.js` and under `harness/test/`.

**Acceptance criteria (13)**
- AC-1 `next.test.js`, temp git repo and test key: one case per row N-1 to N-12, for each lane where the row applies, with `step`, `actor` and `why` checked.
- AC-2 One case per `NEXT FAIL` code: exit 2, empty stdout.
- AC-3 Report parsing: a block with a missing or reordered header line, another spec number or two `Verdict:` lines is not counted; a stale head gives N-9; differing duplicates give `conflict`; a `draft` block never satisfies a chain gate.
- AC-4 Packets: `Depends on` respected; `--done` with an unknown code and a dependency cycle give `bad_plan`; other ready ids are listed; the printed `brief.js` command runs with exit 0 on the fixture.
- AC-5 Read only: the tree hash is equal before and after every case; a static check finds no `fs` write call, no network module and only the listed git read verbs.
- AC-6 Output is at most 800 bytes in every case, ends with the `note:` line, and N-12 contains `handbacks received in this session`.
- AC-7 `--deploy`: D-1 to D-3 each have a case; the D-2 sha12 equals the package's hash.
- AC-8 `deploy-approval.test.js`: a valid record verifies; changing one of version, commit, target, package byte, `expiresAt`, `nonce` or signature fails with its reason; expired and future-dated records fail.
- AC-9 `--consume` passes once; the second call reports `already used`; a new signature works again.
- AC-10 Domain separation, all directions of REQ-8.
- AC-11 `sign-deploy` without a terminal exits 3 and leaves no record, also with a plain key and with `COMPANY_TEST_MODE=1`; a wrong `--expect` exits 5 and a malformed package exits 2, both checked before the terminal test. In `guard.sh`, `sign-deploy` is `ask` in default mode and `deny` in `auto`; `verify-deploy` is `allow`.
- AC-12 Texts: the routing bullet and the package text below are present; `routing.md` grows by at most 450 bytes; lint prints no new warning; `harness/README.md` names both tools and the residual risks; `docs/kanit/0043-replay.md` holds the replay table with every mismatch, and main-session token figures with no savings claim.
- AC-13 `git diff --numstat` shows 0 removed lines in `harness/approval.js` and `harness/test/`; the diff names only `Unlocks:` and packet files; `harness/bin/check` prints `CHECK GREEN (full)` on the head.

**Text for `routing.md`, section Briefs and reports**
```
- Next step: where `harness/bin/next.js` exists, run `node harness/bin/next.js <NNNN>` between steps (`--done <codes>` while packets run) and do what it prints; reason only at intake, on `triage` or `stop`, and at the close. It is a hint from files, never evidence: it allows no merge, signature or deploy. On NEXT FAIL follow the lanes by hand.
```

**Text for `devops-sre/SKILL.md`.** `Base:` is the full 40-character commit being deployed. Step 1 is `verify-deploy ... --consume &&` followed by the first deploy command. The CEO's approval is the signature; the `CEO approval: [ ]` line stays empty, because `evals/devops-sre.md:7-8` checks it. A rollback to another version or commit is a deploy and needs its own package, so the rollback package is prepared and signed together with the release.

**Work packets**, one after another in the main checkout. Unit: `node-engineer`, or `dotnet-engineer` if 0040 stopped.

| Task | Files touched | Unit | Depends on |
|---|---|---|---|
| F0-T1 plan | `plans/0043-plan.md` | delivery-manager | none |
| F1-T1 deploy approval | `harness/approval.js`, `harness/test/deploy-approval.test.js`, `harness/test/run.sh`, `harness/test/guard.sh` | node-engineer | F0-T1 |
| F1-T2 next step | `harness/bin/next.js`, `harness/test/next.test.js`, `harness/test/tools.sh` | node-engineer | F1-T1 |
| F1-T3 texts | `.claude/rules/routing.md`, `.claude/skills/devops-sre/SKILL.md`, `harness/README.md` | node-engineer | F1-T2 |
| F1-T4 ADR | `docs/architecture/adr/<next number>-deploy-approval.md` | architecture-board | F0-T1 |
| F2-T1 replay | `docs/kanit/0043-replay.md` | qa-engineer measures, business-analyst writes | F1-T2 |
| F2-T2 verify | `docs/kanit/0043-{notes,gates-r1,qa,appsec,folds}.md` | gates; reports written by the main session | F1-T3, F1-T4, F2-T1 |

**Out of scope.** Dispatching units from a script; changes to `policy.js`, `guard.js`, settings or `CLAUDE.md`; desk backend `none`; TabTab-side work; running `next.js` in other projects.

**To check while drafting**
1. The emergency rollback time with a pre-signed rollback package: 24 hours may be too short for a late rollback. If so, the CEO signs again.
2. The routing growth limit against the index budget that 0037 records.
3. Whether the final 0037 text still has the `brief.js <NNNN> <packet> --sha <hash>` form.
