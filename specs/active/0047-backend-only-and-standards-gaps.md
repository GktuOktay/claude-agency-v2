# Spec 0047 — backend-only profile and the remaining standards gaps

- Status: Draft
- Tier: full, Lane 2
- Previous spec: 0039 (the standards references). Delivery order: 0042, 0045, 0040, 0041, 0044, then this spec. Implementation starts only after 0040, 0041 and 0044 are on `main` (new units; shared profile, site and index files); the unit list is taken from `.claude/agents/` at implementation head.
- Self-critique: done; pre-signature gates round 1 folded (`docs/kanit/0047-gates-r1.md`)
- Unlocks: `profiles/backend-only.md`, `profiles/backend-only.yml`, `profiles/README.md`, `.claude/rules/routing.md`, `.claude/skills/technical-communication/SKILL.md`, `.claude/skills/software-architecture/refs/api-realtime.md`, `.claude/skills/software-architecture/refs/resilience-logging.md`, `.claude/skills/business-analysis/refs/standards-index.md`, `.claude/skills/qa-verification/refs/test-speeds.md`

## Summary
Problem: `docs/kanit/0047-coverage.md` leaves eight partly covered bullets in AGNCY-18, 19, 21 and 28 (AGNCY-20 can be closed now).

Changes (text and one profile; no code, no new config key, no new unit):
1. New profile `backend-only`. A project switches it on with one line, `profile: backend-only`, in `.agency/project.yml`. It disables the UI units and marketing (`flutter-engineer`, `marketing`, `product-designer`, `react-engineer`, `rn-engineer`, `swift-engineer`; once they exist also `vue-engineer`, `angular-engineer`, `graphic-designer`) and keeps lane 3 open. `database-engineer` stays on: 0041 has it called on a Lane 3 schema change.
2. `tech-comms` is told to follow DOC-3 for an outside team.
3. Every product-code brief carries the DOC-2 changelog line.
4. RT-5 gets backoff and re-signing; LOG-3 and LOG-4 get the missing fields; DOC-3 limits the contract to what the outside team may call; TST-1 gets soak and property-based.

### For the CEO
Signing this spec accepts two decisions. Neither changes a file.

**(a) No `api-doc-writer` unit is opened.** Reason (`docs/kanit/0039-notes.md`, R-3): its input is the diff the engineer has just written, so a second unit would read the same diff again; `tech-comms` already owns `docs/dis/`, where the outside package goes. This also answers AGNCY-6, which lists `api-doc-writer` among its new roles (item data: "Yeni Roller: brief-compiler, database-engineer, api-doc-writer, graphic-designer, rust/go/node-engineer, vue/angular-engineer"); this spec decides only that one name.
If you want the unit, say so before signing. It is a new unit with its own roster entries, in a separate spec (it touches `harness/`, so Lane 3): `.claude/agents/api-doc-writer.md`, its playbook under `.claude/skills/`, its eval set under `evals/`, `harness/agency/core.yml`, `harness/bin/site-data.js`, `README.md`, `site/index.html`, `.claude/rules/routing.md` and every `profiles/*.{md,yml}`.

**(b) AGNCY-19.1: HRD-1 stays as written.** The item says documentation, contract, debugger and metrics routes are "never mounted" in production. HRD-1 bans all five (API documentation, contract JSON, debugger, profiler, metrics) only on a public route, so each may exist on a private one; monitoring needs that for metrics. Recommendation, not a rule change: serve such a route on a separate listener the proxy does not forward, so HRD-9 still holds.

Not done: no fourth onboarding choice; nothing enforces a disabled unit (§6); the new profile gets no test under `harness/test/`.
Risk: a later spec that adds a unit must add it to this profile; if it does not, the unit is enabled by default and no test catches it (§6, F7).

## 1. Intent
The CEO wants the open bullets of five Plane items closed in the smallest way. Success: a backend-only product can switch off UI units and marketing with one line; internal changes are logged even when no API reference is loaded; the four rule gaps are filled. Not intended: new units, new tools, new enforcement, any change to HRD-1.

Correction of record: `docs/kanit/0039-notes.md` line 8 says the project switch "belongs to project configuration, spec 0038". That is wrong: spec 0038 did not deliver it (coverage file, question (a)). This spec delivers it. The old file is not edited.

## 2. Market summary (Product)
None: internal rule and configuration text.

## 3. Requirements (EARS)
- REQ-1 — Where a project names `profile: backend-only`, the effective configuration shall exclude `flutter-engineer`, `marketing`, `product-designer`, `react-engineer`, `rn-engineer`, `swift-engineer`, `vue-engineer`, `angular-engineer`, `graphic-designer` (UI units and marketing), keep `database-engineer` enabled once it exists, and keep lane 3 available.
- REQ-2 — Every unit file present at implementation head shall appear exactly once in the profile, enabled or disabled.
- REQ-3 — When `tech-comms` prepares API material for an outside team, its playbook shall direct it to DOC-3.
- REQ-4 — When the main session briefs a unit that changes product code in a product repository, the brief shall carry the DOC-2 duty, without loading `api-realtime.md`.
- REQ-5 — In the company repository the DOC-2 duty shall not apply.
- REQ-6 — An outgoing webhook rule shall require exponential backoff with jitter on retry.
- REQ-7 — Activity entries shall name the action or page and the object.
- REQ-8 — Forensic entries shall hold a session id that cannot resume the session, the result, and the client address as HRD-9 reads it.
- REQ-9 — Speed 3 tests shall include soak and property-based testing; monkey testing shall count as fuzz.

## 4. User experience
None: no screen and no in-product text.

## 5. Acceptance criteria
Commands run from the repository root. `api`, `res`, `tst` are `api-realtime.md`, `resilience-logging.md`, `test-speeds.md`. `<base>` is the implementation base SHA: the commit the implementation branch is cut from, given in the brief and recorded in the delivery record.

- [ ] AC-1 — `node harness/bin/agency-config.js validate profiles/backend-only.yml` exits 0.
- [ ] AC-2 — Two steps. First, with the file-writing tool, write a temporary file holding the two lines `schema: 1` and `profile: backend-only`. Second, `node harness/bin/agency-config.js effective --json <absolute path of that file>` exits 0 and prints `{sha12, effective:{...}}`; `effective.units` holds none of `flutter-engineer`, `marketing`, `product-designer`, `react-engineer`, `rn-engineer`, `swift-engineer`, `vue-engineer`, `angular-engineer`, `graphic-designer`; it holds `business-analyst`, `qa-engineer`, `internal-auditor`, `delivery-manager`, `quality-office`, `tech-comms`, `dotnet-engineer`, `node-engineer`, `go-engineer`, `rust-engineer`, `database-engineer`; `effective.lanes.max` is 3.
- [ ] AC-3 — Each unit file appears exactly once in both profile files: list the unit files under `.claude/agents` with the file-search tool, then read `profiles/backend-only.md` and `profiles/backend-only.yml`; in each file the `enable` and `disable` lists together hold every listed unit name once and no other name.
- [ ] AC-4 — Reading `profiles/backend-only.md`: it has the headings of `solo-web.md`, `Status: Draft`, the four-key block equal to the `.yml` (read as §7.1 says), bullet lists equal to the block, the one-line switch, the placing rule and the two heading lines of §7.1, and the sentence that no hook refuses a disabled unit (it is only not dispatched).
- [ ] AC-5 — `profiles/README.md` has exactly one table row for `backend-only.md`.
- [ ] AC-6 — `grep -n 'DOC-3' .claude/skills/technical-communication/SKILL.md` shows one line that names `docs/dis/api-handoff/` and the path of `api`; `node harness/bin/site-data.js --check` exits 0.
- [ ] AC-7 — `grep -n 'DOC-2' .claude/rules/routing.md` shows one line, the "End every brief with" bullet, holding the text of §7.2.
- [ ] AC-8 — The RT-5 and `check RT-5` lines of `api` equal §7.3, and its DOC-3 line equals §7.7.
- [ ] AC-9 — The LOG-3 and `check LOG-3` lines of `res` equal §7.4.
- [ ] AC-10 — The LOG-4 and `check LOG-4` lines of `res` equal §7.5; line 3 of `res` says it cites HRD-9; against `standards-index.md` as it stands at `<base>`, the only change is `HRD-9` added to Cites in the `res` row, and `git diff --numstat <base>...HEAD -- .claude/skills/business-analysis/refs/standards-index.md` shows `1 1`.
- [ ] AC-11 — The TST-1 line of `tst` equals §7.6.
- [ ] AC-12 — `git diff --name-only <base>...HEAD` lists only Unlocks paths, `docs/kanit/0047-*` and `specs/**/0047-*`.
- [ ] AC-13 — `harness/bin/check --fast` exits 0.

## 6. Architecture and technology decision

### How does one line switch off UI units and marketing?
```mermaid
flowchart LR
  A[".agency/project.yml<br/>profile: backend-only"] --> B["profiles/backend-only.yml"] --> C["effective units"] -.->|"read, not enforced"| D["main session dispatch"]
```
Description: the project names a profile, the loader layers it, and the session simply does not dispatch the units left out. Text equivalent: project file, then profile file, then effective unit list, then dispatch (by instruction only).

Options for the mode (18.19): (1) a new key `project_mode: backend_only`: needs code in `harness/`, Lane 3; rejected. (2) `units.disable` written by hand in each project: works, but has no name and drifts. (3) **A profile: chosen**; existing loader, two new files.

Options for DOC-2 reach (18.15, 18.16): (1) **one sentence in the brief's mandatory ending in `routing.md`: chosen**; the main session writes every brief, so the engineer gets the duty in its prompt, at a few dozen tokens per product brief, and later units are covered. (2) `templates/handoffs.md:57`: no engineer playbook or agent file points there, and it is for work without an issue. (3) `templates/issue.md` or `spec-hizli.md`: not on every job (lane 1 may omit Work packets). (4) each engineer playbook: many files, new units miss it. (5) a signal row in `standards-index.md`: loads the whole `api` file for every change.

### Facts read from the code (2026-12-23, before the earlier specs land)
- F1 — A profile takes only `schema`, `units.enable/disable`, `models`, `lanes` (`harness/bin/agency-config.js:297`); unknown keys are refused (`:220`, `:228`); `schema` is required (`:358`). A unit name outside the catalog is refused (`:270-272`, `:209`, `bad_value`). This profile needs no other key.
- F2 — `profile: <name>` in the project file loads `profiles/<name>.yml` as a layer (`:423`, `:429-437`); a missing file is `profile_missing` (`:433`). Every catalog unit starts enabled (`:364`); the profile narrows; the project layer comes after and may re-enable a unit with `units.enable`.
- F3 — A later layer may only tighten `lanes` (`:378-387`). A profile with `lanes.max: 2` could never be reopened by the project file, so this one sets 3.
- F4 — `lint.js:630-638` validates every `profiles/*.yml`; it pins no profile names. `lint.js:450-454` pins two lines of `routing.md` (lane 0 line, last line); neither changes.
- F5 — `harness/test/fixtures/agency/helper.js:30` and `:216` loop over the three existing profile names; `:212-215` compares the unit catalog with the unit files; `harness/test/host-gate.sh:607` copies all profiles. A new profile breaks none; parity is proven by AC-3 instead. `harness/agency/onboarding.yml:38` lists three choices and is unchanged.
- F6 — `site-data.js:203` records each `SKILL.md` line count and `lint.js:267` fails on stale data. So the DOC-3 sentence is appended to an existing line; `site/index.html` needs no change. A search of `site/` and `README.md` found no profile list.
- F7 — `templates/agent-new.md:27` requires each unit once in every `profiles/*.md`. A later spec that adds a unit must add it to both `profiles/backend-only` files. If it does not, the unit is enabled by default (F2) and no test catches it. REQ-2 is checked at this spec's implementation head only.
- F8 — Searches of `harness/bin/lint.js` and `harness/test/` found no pin on a line or rule id in `api`, `res`, `tst` or `standards-index.md`. `evals/qa-verification.md:59-74` keeps fuzz at speed 3; `evals/business-analysis.md:60-61` only require two file names. No eval changes.
- F9 — Searches of `guard.js`, `session-start.js`, `loop.js`, `gate.js`, `policy.js` and `desk-hook.js` found nothing that refuses a disabled unit; `session-start.js:75` prints a unit count. A disabled unit is simply not dispatched. Token saving is not measured.

Architecture board: not needed (no dependency, no new technology).

## 7. Data and text contract

### 7.1 `profiles/backend-only.yml`
Block for today's unit files:
```
schema: 1
units:
  enable: [appsec, architecture-board, business-analyst, delivery-manager, devops-sre, dotnet-engineer, internal-auditor, ops-steward, polyglot-engineer, product-manager, python-engineer, qa-engineer, quality-office, scout, software-architect, spec-critic, talent-capacity, tech-comms, ux-writer]
  disable: [flutter-engineer, marketing, product-designer, react-engineer, rn-engineer, swift-engineer]
lanes:
  max: 3
```
Expected change at implementation head: `enable` gains `node-engineer`, `go-engineer`, `rust-engineer` (0040) and `database-engineer` (0041) and loses `polyglot-engineer` (0040); `disable` gains `vue-engineer`, `angular-engineer` (0040) and `graphic-designer` (0044).

Placing rule, for units added after today: a backend stack unit is enabled; a unit whose job is screens, front-end code or visual assets is disabled; any other new unit is placed as `audit-heavy` places it. A removed unit is dropped. Only units whose file exists are listed: the loader refuses an unknown name (F1). The `.md` states the same rule.

So `database-engineer` is enabled: 0041 REQ-2 has the main session call it for a Lane 3 schema change, and this profile keeps Lane 3 open. 0040 §7.1 enables `node-engineer` only in `audit-heavy` and `go-engineer`, `rust-engineer` in no profile, and 0041 §7.1 enables `database-engineer` only in `audit-heavy`; this spec, delivered later, also enables all four in `backend-only`.

`profiles/backend-only.md` follows the shape of `solo-web.md`. Its block line `models: {}` counts as equal to the absent `models` key in the `.yml`. Fits: a product with a backend and API only, whose screens (if any) are built by an outside team. Under `Per-unit model overrides`: `- none (every unit keeps the model in its own file)`. Under `Default lane habit`: `Lane by risk, up to lane 3.` Lane impact: none. Trade-offs: no screens, design or store copy; F9 in plain words. `profiles/README.md` gets the row `backend-only.md | API and backend only, UI built outside, lanes 0 to 3`.

`technical-communication/SKILL.md`, appended to the line "The write area is only `docs/dis/`.": `An API package for an outside team follows DOC-3 in .claude/skills/software-architecture/refs/api-realtime.md (under docs/dis/api-handoff/; sending needs CEO approval).` (paths in backticks).

### 7.2 `routing.md`, appended to the "End every brief with" bullet
> In a product repository (one without `harness/agency/core.yml`), the brief of a unit that changes product code also says: "Internal changes get one line in the PR body, with no secret, personal data or internal address; the last or only packet appends it to `docs/changelogs/backend.md` or `frontend.md`, which is part of its files (DOC-2)."

### 7.3 to 7.7 Rule and check lines (each is the whole new line)
```
7.3
- RT-5: An outgoing webhook is signed the same way, retried within bounds with exponential backoff and jitter, each attempt re-signed with a fresh timestamp and the same event id, and never reaches a private, loopback, link-local or metadata address, also after redirect or DNS change.
- check RT-5: a target on a private address is refused, also after redirect; a failing target gets a bounded number of attempts with growing delay.

7.4
- LOG-3: Activity holds actor, time, an action from a fixed list or a page route template (no query string), the internal record id (never a natural key), old and new value; actor and tenant come from the session; a sensitive field shows only that it changed. Page entries only where the spec asks for them; scope and retention under KVKK: lawyer, through `quality-compliance`.
- check LOG-3: a request with a query string leaves none of it in the entry.

7.5
- LOG-4: Forensic holds login, refusal, right change, export and scope bypass, with actor, time, session id (never the session token, cookie or another value that can resume the session), result and the client address as HRD-9 reads it; it is append-only at the store, hash-chained with the latest hash kept elsewhere, in synchronized UTC, separately encrypted, reads logged. Scope, retention and deletion under law 5651 and KVKK: lawyer, through `quality-compliance`.
- check LOG-4: the spec names the lawyer for retention; the store refuses an update of an old entry; the logged session id cannot resume the session; a client-forged forwarded header does not change the logged address.

7.6
- TST-1: Speed 1, each edit: unit, lint, types, tests of changed files; under 30 s (starting value). Speed 2, pull request and `dev` to `test`: integration on real dependencies, contract, affected end-to-end, static and secret scan; 2 to 5 min (starting value). Speed 3, once on the release head: concurrency, load, soak, fuzz (monkey testing counts as fuzz), property-based, mutation, failure injection, rollback drill.

7.7
- DOC-3: For an outside team `tech-comms` prepares `docs/dis/api-handoff/` (`openapi.yaml` with only the operations that team may call, handoff, text request collection) without internal address or credential; sending needs CEO approval.
```
In `res`, `check LOG-3` goes before `check LOG-4`, and line 3 gains the sentence: `This file cites HRD-9; read the file holding it.`

`standards-index.md`: edit the file as it stands at `<base>` (0041 adds rows and rewrites its REQ-5 line; 0044 edits it too): add `HRD-9` to the Cites cell of the `res` row, nothing else.

## 8. Threat model and security
No code, input, credential or network call. `appsec` reviewed LOG-3, LOG-4, RT-5, DOC-3 and the HRD-1 decision before signature (`docs/kanit/0047-gates-r1.md`).
- LOG-4 session id: logging a live session token would let a log reader take over the session; §7.5 forbids it. A forged forwarded header must not set the logged address.
- LOG-3: URLs and natural keys can carry tokens or personal data; §7.4 logs a fixed-list action or a route template without query string, and the internal record id. Actor and tenant come from the session.
- New personal-data fields fall under LOG-2's "fields LOG-3 and LOG-4 name"; LOG-5 access limits are unchanged; scope and retention of LOG-3 and LOG-4 stay with the lawyer.
- RT-5: retries stay bounded and each is re-signed; the private-address ban is unchanged.
- DOC-2 line: it carries no secret, personal data or internal address (§7.2).
- DOC-3: the outside contract lists only the operations that team may call.
- HRD-1: each of the five may exist on a private route; HRD-9 (only the proxy reaches the origin) and the release check of HRD-1 still apply.
- Disabling units cannot remove a required gate: the loader refuses that (`agency-config.js:407-409`).

Sensitive area: none (rule text).
Pre-checks: Token lifetime: none, no token | Idempotency of writes and retries: none, no writes; RT-5 is a product rule | Tenant isolation: none, no data | Dev and prod secrets separate: none, no secret | Rollback: revert the merge (§10).

## 9. Test and evidence plan
| Criterion | Test | Layer | Profile |
|---|---|---|---|
| AC-1, AC-2 | the commands in the criteria | config | quick |
| AC-3, AC-4, AC-5, AC-7 to AC-9, AC-11 | file read, `grep -nF` | text | quick |
| AC-6, AC-10, AC-12 | the commands in the criteria | text and diff | quick |
| AC-13 | `harness/bin/check --fast` | repository | quick |

No criterion needs the CEO's terminal or the network. Behavior of models following the new sentences is not proven.

## 10. Deployment and disaster recovery
Delivery is feature branch, `dev`, `test`, `main`; no server, data or backup. Rollback: revert the merge commit. A project that already names `profile: backend-only` must drop that line at the same time, or its config is rejected (`profile_missing`).

## 11. Legal and compliance
LOG-3 activity scope and retention under KVKK, and LOG-4 retention and scope under law 5651 and KVKK, are lawyer questions (through `quality-compliance`). No licence or store matter.

## 12. Task list (atomic)
| Code | Task | AC | Owning unit | Depends on | Blocks |
|---|---|---|---|---|---|
| F1-T1 | profile, README row, DOC-3 sentence, brief sentence | AC-1..7 | dotnet-engineer | none | F1-T2 |
| F1-T2 | rule and check lines, index cell, checks | AC-8..13 | dotnet-engineer | F1-T1 | none |

0040, 0041 and 0044 on `main` are the precondition for both. Ruling: one engineer instance runs both in order in the main checkout: small text edits, a split costs more than it saves; cost if wrong: one extra brief. Gates: `spec-critic` and `appsec` before signature, then `qa-engineer` and `internal-auditor`.

## Work packets
| Task | Read (sections / AC ids) | Files touched | Unit |
|---|---|---|---|
| F1-T1 profile and reach | §6 F1-F3, F6, F7, F9; §7.1, §7.2; AC-1..7 | `profiles/backend-only.md`, `profiles/backend-only.yml`, `profiles/README.md`, `.claude/skills/technical-communication/SKILL.md`, `.claude/rules/routing.md` | dotnet-engineer |
| F1-T2 rule lines | §7.3-7.7; AC-8..13 | `.claude/skills/software-architecture/refs/api-realtime.md`, `.claude/skills/software-architecture/refs/resilience-logging.md`, `.claude/skills/business-analysis/refs/standards-index.md`, `.claude/skills/qa-verification/refs/test-speeds.md`, `specs/active/0047-backend-only-and-standards-gaps.md`, `docs/kanit/0047-coverage.md`, `docs/kanit/0047-gates-r1.md`, `docs/kanit/0047-folds.md`, `docs/kanit/0047-qa.md`, `docs/kanit/0047-appsec.md`, `docs/kanit/0047-audit.md` | dotnet-engineer |

## 13. Out of scope
- A fourth onboarding choice (`harness/`, Lane 3).
- Any `harness/` change, including a test for this profile and enforcement of `units.disable`.
- `api-doc-writer`; a TabTab customer view; a Postman or Bruno file (DOC-3 keeps the text request collection).
- Any change to HRD-1.

## 14. Open questions and Spec critic findings
Open questions: none. Gates, round 1, head b9c3cac: `spec-critic` PASS (0 HIGH, 4 MEDIUM, 3 LOW); `appsec` PASS (0 HIGH, 1 MEDIUM, 4 LOW, 2 INFO). All folded; no round 2 (nothing HIGH). After the gates, the delivery order, placing rule, AC-2, F7 and AC-10 were updated with facts about specs 0040, 0041 and 0044 (replaces the C2 and C4 folds); the round-1 gates did not read that update. AC-3 was also changed from a `node -e` command to a file read, because the session guard refused that command. Then `database-engineer` was moved from disabled to enabled (coordinating session's review: 0041 REQ-2). A fresh `spec-critic` then read the diff from b9c3cac to eec0126: PASS (0 HIGH, 0 MEDIUM, 1 LOW, 1 INFO), both folded. Table: `docs/kanit/0047-gates-r1.md`.

---
## Signature record (CEO only)
Approved by / on: <!-- recorded under approvals/ by harness/approval.js; this line is informational, validity lives in the signature file -->

## Assumptions (for the end-of-job report)
- Type 3: the profile keeps `delivery-manager` and `quality-office` (unlike `solo-web`) — by F3, `lanes.max: 2` would lock a backend product out of lane 3 for good.
- Type 3: `ux-writer` stays enabled — error and API-facing text still needs it.
- Type 3: `database-engineer` is enabled, as `audit-heavy` places it — a backend product has the most data work, and 0041 REQ-2 calls the unit on a Lane 3 schema change.

## Scorecard (end of job)
| Measure | Value |
|---|---|
| Spec revisions | |
| Fix rounds | |
| Findings: real / noise / deferred | |
| Regressions | |
| Escaped defects | |
| Tokens used | |
