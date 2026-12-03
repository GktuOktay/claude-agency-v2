# Spec 0016 — Appendix (moved text, unchanged)

Source: `specs/draft/0016-desk-bridge.md` before the split (CEO-approved size exception, 2026-12-02). Blocks below are moved verbatim; nothing is changed in meaning, number or wording. Original section numbers are kept in the headings and in sub-headings (`7.1`..`7.7`, K-n, P-n, M-n) so that references in the spec's REQ and AC lines (`§7.2`, `§7.7`, `§8`, `§9`, `K-T`, `P-1`, `M-0`) resolve here. This file is in the free class (`docs/**`): the signed spec is `specs/draft/0016-desk-bridge.md`.

## E-1 Header note: enforcement files this signature opens
<!-- Enforcement files this signature opens (row 2, exact paths; BA reading of harness/policy.js:24-26 and :206-212; the signing preview is authoritative): `.claude/settings.json` (policy.js:26), `harness/policy.js`, `harness/gate.js`, `harness/guard.js`, `harness/approval.js`, `harness/bin/install-project.sh` (ANYWHERE, policy.js:26), and four new root-level files `harness/session-start.js`, `harness/desk-hook.js`, `harness/desk-floor.js`, `harness/agency-floor.js` (root-level `harness/*.js`, policy.js:209). Not opened and not needed in this spec: `CLAUDE.md`, `harness/bin/install-global.sh`, `~/.claude/settings.json` (LOCKED, policy.js:179-180), `.claude/settings.local.json`, `approvals/`, `harness/keys/`, `.mcp.json` (TabTab MCP registration stays user scope). Row 4 (product config): every other `harness/` path above (`harness/desk-policy.json` is a root-level `.json`, not `.js`, so policy.js:209 does not apply), `.claude/agents|skills|rules/**`, `evals/**`. `.agency/project.yml` and `profiles/*` are row 6 (code) until T-10 lands and row 4 after it, named here either way. Code class, covered by the signature: `README.md`, `site/index.html`. Free class: `docs/**`, `specs/**`, `plans/**`, `STATE.md`. -->

## E-2 Intent (§1)

**CEO, in his words (relayed by the main session, 2026-12-02; design §Problem, v2-v4):** "Stop producing so many md files; the company's state should live in TabTab's DB through the MCP bridge." "The company must work fully with TabTab and fully without it; a community user may not have TabTab." "Units, skills, rules and the desk port live in one place; each project customises itself with one file." "If a project has no config, set it up by asking the user." "Fewest tokens: scripts and MCP calls instead of large generated text." Q-3 answer (2026-12-02): "Decisions storage follows the project's desk backend: `tabtab` → decisions go to the TabTab DB (`KARARLAR.md` frozen in that project); `local` → `docs/KARARLAR.md` stays the live log." Also: "All guides may be English."

**Interpretation.** One port (`tt`) through which desk records (question, expectation, decision, task state, gate result, report, delivery, work summary) are written and read, with two backends: `tabtab` (TabTab's MCP, preferred) and `local` (an orphan `agency/desk` git branch, zero dependencies). Units write nothing directly: they end their report with a short `DESK` block that a SubagentStop hook applies under the unit identity taken from the hook payload; setup, parity upkeep and reconciliation belong to a new unit `ops-steward` (CEO ruling A-4: the main session only directs and checks; its only desk use is reading the digest). Each project carries one validated file `.agency/project.yml` layered over core defaults and a profile; it can tighten but never loosen the constitution's floor. A project without that file is detected at session start and configured by a short questionnaire.

**This spec = Phases 1 and 2:** build, then two measured pilots (token assumptions checked). The rollout (md freeze, constitution text, user-scope detector, removal of the BookStack rule, playbook references) is spec 0017, written after the pilots with the measured values (main-session ruling on board finding #9).

**Success:** both pilots meet the exit criteria of AC-45; a fresh repository is configured by one "Accept" click with a working `local` desk.

**Deliberately not done:** anything in 0017; TabTab-side changes (separate TabTab spec, dependencies D-1..D-5 in §13); `tt migrate` between backends; the TabTab runner for company work; WebAuthn signature authority (signing stays in the CEO's terminal, Q-1); moving the design doc (Q-2); deleting md history.

## E-3 Market summary (§2, Product)

Internal tooling; no external market scan. TabTab is the CEO's own product (`~/Desktop/Projects/TabTab`, Node 22 + Fastify + SQLite, 68 MCP tools: design §Problem, `tools-list.snapshot.test.ts:9-83`). BookStack is retired; its data is already in TabTab (CEO, design v2 (4)). Decision: **do**, with a `local` backend so the company does not depend on TabTab. Risk: the port follows TabTab's tool names (K-8 a), so a TabTab rename changes the port; the parity check makes that visible.

## E-4 User experience (§4)

No graphical screen. Three surfaces: the session-start lines (REQ-33), the onboarding questions asked by the main session in its own question UI (REQ-36), and the CEO's terminal commands for `local` (`tt view`, `tt ceo-*`, `agency-config.js apply`). Guides are English (CEO, 2026-12-02): `docs/desk/README.md`.

### What does a user see on the first session in a repository without config?
```mermaid
flowchart TD
  A[Session start: no project config]:::auto --> B{Accept all or customise}:::gate
  B -- customise --> C[Up to 9 questions in 2 rounds]:::gate
  B -- accept --> D[ops-steward: init + validate]:::auto
  C --> D
  D -- rejected --> C
  D -- valid --> E[.agency/project.yml created once]:::auto
  E -- local --> F[agency/desk branch ready]:::auto
  E -- tabtab --> G[Connect Claude + one approval in TabTab]:::gate
  F --> H[At most 10-line summary]:::auto
  G --> H
  classDef auto fill:#d7f5dd,stroke:#1e7b34
  classDef gate fill:#fbd5d5,stroke:#b42318,stroke-width:3px
```
Description: session start reports the missing config, the main session asks the user, `ops-steward` turns the answers into a validated file, and the chosen desk is set up. Green = automatic; red with thick border = user step. Text equivalent: (1) one detector line; (2) "Accept / Customise"; (3) on Customise up to 9 questions; (4) `ops-steward` runs `agency-config.js init` and `validate`; a rejection re-asks only the affected question; (5) the file is created once; (6a) `local`: desk branch made, no step (key generation if no key exists); (6b) `tabtab`: "Connect Claude" if not yet done, then one passkey approval; (7) a summary of at most 10 lines.

| State | What the user sees | Criterion |
|---|---|---|
| Empty (no config) | `agency: no project config -> onboarding (harness/agency/onboarding.yml) defaults: <lang> <backend> <stacks> <surface>` | AC-39 |
| Loading | none: session start is synchronous with a 2 s hard limit; on time-out `desk: unreachable (timeout)` | AC-40 |
| Error (invalid config) | `agency: config invalid (<reason-code>, .agency/project.yml:<line>) -> onboarding --repair` (fixed code, no file text) | AC-39 |
| Error (desk unreachable) | `desk: unreachable, <n> queued` | AC-6, AC-40 |
| Blocked lane | `agency: blocked lanes <n> (<unit> disabled)` | AC-27 |
| Success | `agency: <CODE> <backend> lanes <min>-<max> units <n> sha12 <x>` + up to 5 digest lines | AC-39 |
| Unauthorized (agent runs a CEO or write command) | refused by the guard, one line naming the CEO's terminal or `ops-steward`; in `local` an unsigned CEO event is ignored with `warn: unsigned_ceo_event <n>` | AC-11, AC-30 |
| Opted out / not a git repo | nothing | AC-39 |

Accessibility: plain text, one fact per line, no color, keys and states in words.

## E-5 Architecture and technology decision (§6)

### How do the port, its backends and the writing paths connect?
```mermaid
flowchart LR
  U[Units: report + DESK block]:::auto --> H[desk-hook.js]:::auto
  O[ops-steward]:::auto --> T{{tt.js port + desk-floor.js}}:::auto
  H --> T
  S[session-start.js]:::auto --> T
  S -->|digest, read only| MS[Main session]
  T --> A[tabtab adapter: /mcp]:::auto
  T --> L[local adapter: agency/desk]:::auto
  C((CEO)):::gate -->|TabTab UI| A
  C -->|tt ceo-* signed| L
  classDef auto fill:#d7f5dd,stroke:#1e7b34
  classDef gate fill:#fbd5d5,stroke:#b42318,stroke-width:3px
```
Description: units write through the hook, `ops-steward` through the port, session start reads the digest and hands it to the main session, which writes nothing; the port, guarded by `desk-floor.js`, sends to TabTab or the local branch; the CEO acts in TabTab or signs in his terminal. Green = automatic, red thick border = CEO, plain = main session (reads only). Text equivalent:

| Component | Responsibility | Class |
|---|---|---|
| `harness/bin/tt.js` + `harness/bin/desk/{common,local,tabtab}.js` | Port: op registry, output contract, idempotency, queue, adapters | row 4 |
| `harness/desk-floor.js` | Secret scan, envelope floor, TTY check, CEO-signature check, identity choice, gate units, hook hard floor | row 2 |
| `harness/desk-hook.js` | SubagentStop: parse DESK block, identity from payload, allowlist, verdict match, module call | row 2 |
| `harness/desk-policy.json` | Per-unit allowed ops | row 4 |
| `harness/session-start.js` | Detector + config summary + digest, ≤ 6 lines | row 2 |
| `harness/agency-floor.js` | YAML-subset parser, config floor, validation used by gate, validator and lint | row 2 |
| `harness/bin/agency-config.js` | CLI: validate, effective, summary, init, answers, apply, detect, optout | row 4 |
| `harness/agency/core.yml`, `onboarding.yml` | Catalog, defaults, questionnaire | row 4 |
| `harness/desk/tabtab-tools.snapshot.json`, `parity.json`, `harness/bin/desk-parity.js` | Contract copy, matrix, check | row 4 |
| `ops-steward` | Setup, parity drafts, reconciliation, onboarding config | unit |

**Decisions:**

| # | Decision | Options | Choice | Why / cost if wrong |
|---|---|---|---|---|
| K-1 | Integration | (a) thin MCP from every agent; (b) md + hook sync; (c) hybrid port | (c) | Lowest context volume, one contract; cost: one script set |
| K-8 | Op names | (a) TabTab tool names; (b) own names + mapping | (a) | Parity = name-set equality; a TabTab rename fails the parity check |
| K-9 | Writer under A-4 | (a) DESK block + hook, `ops-steward` for upkeep; (b) `ops-steward` per write; (c) write tools for units | (a) | No extra agent per write; units hold no write tool (rule 3); cost: parse errors → queue + reconcile |
| K-L1 | Local store | (a) orphan branch, one file per event; (b) folder on work branch; (c) outside repo; (d) `node:sqlite` | (a), worktree outside the repo (R-3) | Branch-independent, conflict-free, history in git |
| K-L3 | Local CEO integrity | (a) guard refusal only; (b) ed25519 signature, bound to project/repo/target | (b) (Q-4) | File-writing agent cannot forge or replay CEO events |
| K-2 | Signature authority | (a) git ed25519; (b) TabTab WebAuthn; (c) both | (a) (Q-1) | Harness unchanged |
| K-C1 | Config format | (a) strict YAML subset (YAML 1.2 core scalars), own parser; (b) JSON; (c) YAML package | (a); (b) fallback | Comments, readable; (c) breaks zero-dependency |
| K-C3 | Config class | (a) `.agency/project.yml` + row 4; (b) `.claude/agency.yml` (row 2); (c) unchanged row 6 | (a) (Q-6) | (c) lets any signed spec change it |
| K-C5 | Disabled gate unit | (a) block the lane at signature (lint); (b) skip the gate | (a) (Q-7) | Floor kept |
| K-O2 | First write | (a) create-only bootstrap; (b) `install-project.sh --config`; (c) quick spec | (a) (Q-10), (b) fallback | One click; cost: a gate change |
| K-T | TabTab address and token | (a) in the repo config; (b) user scope, fixed role names | (b) (appsec S-01) | A hostile repo cannot redirect the token |

**New dependency:** none (Node built-ins and `git`; ULID, YAML subset, JSON-RPC client in house). TabTab is a new external system for the company. Architecture board: conditional approval, round 1 folded (§14).

**ADRs to draft (task T-21, `docs/architecture/adr/`):** A' desk is the state of record, two backends behind one port (supersedes the design's draft A); B signature authority stays in git, TabTab mirrors read-only; C' writer model: DESK block + hook + `ops-steward`, main session reads only (supersedes draft C); D port op names = TabTab tool names; E local store: orphan branch + signed, bound CEO events; F central config layers, floor in enforcement files, create-only bootstrap.

## E-6 Data and API contract (§7: config schema, settings map, port CLI, event, DESK block, policy, parity files, onboarding map)

### How are the desk records related?
```mermaid
erDiagram
  PROJECT ||--o{ ISSUE : has
  PROJECT ||--o{ QUESTION : has
  QUESTION ||--o| ANSWER : "answered by CEO"
  QUESTION ||--o| DECISION : "accepted as"
  PROJECT ||--o{ EXPECTATION : has
  PROJECT ||--o{ REPORT : has
  PROJECT ||--o{ DELIVERY : has
  SPEC ||--o{ REPORT : "gate result"
```
Description: one project holds issues, questions, expectations, reports and deliveries; a question may get a CEO answer and become a decision; gate results attach to specs. Text equivalent: the list above; TabTab's model (`backend-mimarisi.md:96-112`) is authoritative for `tabtab`; `local` folds the same types, decisions from `docs/KARARLAR.md` (§7.3).

### 7.1 Config `.agency/project.yml` (schema 1)
Strict YAML subset with YAML 1.2 core-schema scalars: 2-space indent, maps, scalar lists `[a, b]` or `- a`; strings plain or quoted (`"…"`, `'…'`); a string containing `: `, ` #`, a leading `[{&*!|>%@` or a reserved word must be quoted; booleans only `true`/`false`; integers decimal; no `null`, anchors, aliases, tags, flow maps, block scalars, multi-docs, tabs, duplicate keys, prototype keys; unknown key = reject; size checked ≤ 4 KB before parsing; ≤ 200 lines; depth ≤ 3; any parser error = reject.

| Key | Type / constraint | Merge | Floor |
|---|---|---|---|
| `schema` | int = 1 | — | equals core |
| `project.code` | `^[A-Z]{2,6}[0-9]?$` | project | bound to repo (§7.2) |
| `project.title` | string ≤ 80 | project | — |
| `project.human_language` | `^[a-z]{2}$` | project | — |
| `desk.backend` | `tabtab` \| `local` | project | — |
| `stacks` | list ⊆ core stack catalog (`dotnet`, `react`, `rn`, `flutter`, `swift`, `other-<name>` none) | project | — |
| `profile` | name of `profiles/<name>.yml` | project | profile must validate |
| `units.enable/disable` | lists ⊆ unit catalog | later layer wins per unit | core units never disabled |
| `lanes.min` / `lanes.max` | int 0..3 | tighten-only: a later layer's `lanes.min` lower than the earlier layer's value is rejected (no silent `max()`); a later `lanes.max` may only be ≤ the earlier value, a higher one is rejected | `max ≥ min`; `appsec` disabled ⇒ `max ≤ 1`; `architecture-board` disabled ⇒ `max ≤ 2`; any lane-3 gate disabled ⇒ `max ≤ 2`; `spec-critic` disabled ⇒ `max ≤ 1` |
| `gates.add.lane1..lane3` | lists ⊆ catalog | union | ⊇ floor table |
| `models.<unit>` | `haiku`\|`sonnet`\|`opus` | later wins | verifying units (`spec-critic`, `appsec`, `architecture-board`, `qa-engineer`, `internal-auditor`, `quality-office`) ≥ `sonnet` (reject) |
| `envelope.add` | list ⊆ action catalog | union | ⊇ base envelope |

No address, token or identity key exists (K-T). Floor (in `harness/agency-floor.js`): core units `business-analyst`, `qa-engineer`, `internal-auditor`, `ops-steward`; lane gate table from `routing.md` Lanes (lane 1: `qa-engineer`; lane 2: `spec-critic`, `qa-engineer`, `internal-auditor`, `appsec` on auth/input/secrets/files/external, `architecture-board` on a new dependency; lane 3: `software-architect`, `spec-critic`, `appsec`, `architecture-board`, `delivery-manager`, `qa-engineer`, `internal-auditor`, `quality-office`); base envelope = action catalog items `prod_deploy`, `push_main`, `merge_main`, `store_submit`, `public_release`, `external_message`, `spend_money`, `permanent_delete`; optional catalog items `dependency_add`, `schema_migration`, `secret_rotation`, `data_export`, `desk_push`.

### 7.2 Port CLI
`node harness/bin/tt.js <op> [positional…] [--name value…] [--fields a,b] [--limit n] [--json-args <file>]` (`--json-args` and `@file` refused for `ceo-*`).

| Exit | Meaning | stdout |
|---|---|---|
| 0 | ok | write: `<KEY> <state>`; read: records |
| 1 | backend or validation error | `ERR <code> <key\|-> [audit=<id>]` |
| 2 | usage / unknown op / forbidden flag | `ERR unknown_op -` or usage line |
| 3 | queued | `<op> queued q=<n>[ reason=<code>]` |
| 4 | refused locally (secret, policy, identity, CEO op without terminal/key) | `ERR <code> -` |

- **Idempotency key:** first 32 hex of `sha256(project.code | op | canonical JSON of args | session_id)`; for DESK lines `session_id` is replaced by `agent_id | line index`.
- **Read records:** one per line, `KEY field=value …`; text values `untrusted:` + ≤ 120 chars.
- **Digest** (`tt digest`; with the config line ≤ 6 lines, ≤ 1,600 bytes). Priority, highest first: (1) config line (from session start); (2) `desk: answers <n> (<keys>) · open S <n> · open B <n> · queue <n> · rejected <n>`; (3) `warn: <code> <n> …`; (4) `spec: <NNNN> <draft|active-signed|active-unsigned> <sha12>` (≤ 3, `+<n>`); (5) `work: <KEY> <state>, …` (≤ 5, `+<n>`); (6) `models: <unit>=<model> …` (overrides only). Over budget: drop lines from the lowest priority up; within a line cut key lists and add `+<n>`.
- **User-scope files:** `~/.config/tabtab/<role>.token` (600, written by TabTab's "Connect Claude"), `~/.config/tabtab/<role>.url` (optional, CEO-written), roles fixed `claude-code`, `agency-gate`; `~/.config/agency/projects.json` `{code: {repoId, nonce}}` written by `tt init` on first binding (`/dev/tty` confirmation when the code already exists in TabTab); `~/.config/agency/queue.key` (32 random bytes, 600).
- **Cache:** `~/.cache/agency/<repo-id>/{queue,rejected,desk,snapshot,lock,hook.log,counts.json}`, `repo-id` = sha12 of the main worktree's realpath; dirs 700, files 600.
- **Opt-out:** marker file `~/.cache/agency/optout/<repo-sha>` (`<repo-sha>` = the same sha12 `repo-id`, empty file, 600); created by `node harness/bin/agency-config.js optout`, removed by `node harness/bin/agency-config.js optout --undo`; both print one line `optout on|off <repo-sha>`.
- **TabTab call:** HTTP POST `<url>/mcp`, JSON-RPC 2.0 `tools/call {name, arguments}`, MCP initialize as probe P-4 pins; timeout 5 s.

### 7.3 Local event (`events/<ULID>.json` on `agency/desk`)
`{ "v":1, "id":"<ULID>", "key":"<S-n|CAG-n|…>", "op":"<op>", "args":{…}, "actor":"agent"|"ceo", "agent_type":"<unit>|null", "session":"<id>", "at":"<ISO-8601 UTC>", "idem":"<32 hex>", "bind":{"code","repoId","target","targetId","targetSha"}?, "sig":"<base64>"? }`. Keys are assigned under the lock (fold + 1; prefixes as TabTab). `bind` and `sig` are present iff `actor = "ceo"`: ed25519 over `company-desk-event-v1\n` + canonical JSON of the event without `sig`; the fold verifies with the gate's public key and accepts only the first event per (`target`, `op`) signature. One commit per write (`desk: <op> <key>`) plus `view/DESK.md`. The fold cache lives outside the repo, rebuilt when its last ULID differs.

**Local decisions (REQ-41):** read from `<default-branch>:docs/KARARLAR.md`; new entries `## D-<n> — <YYYY-MM-DD> — <title>`, optional `Supersedes: D-<m>`; earlier entries `legacy`; `accepted` iff a valid signed `ceo-accept D-<n>` exists, else `recorded`. Entries are written as today (rule 6, normal commits).

### 7.4 DESK block (end of a unit's report)
```
DESK
<op> <positional…> [name=value | name="quoted value" | name=@<path>]…
```
At most 10 lines after `DESK`, each ≤ 1,024 bytes; the last block in the report; ends at a blank line or the end. Positional order per op from `parity.json` (`pos`). `@<path>`: only for units whose `tools:` include `Write`; a regular file under the payload's `scratchpad_dir` only (no other directory) after `realpath`, opened `O_NOFOLLOW`, ≤ 16 KB; scanned after expansion. Units without `Write` (the verifying units) write inline values only, within the 1,024-byte line cap. The hook reads the final report from the payload's `last_assistant_message` when present; otherwise from `agent_transcript_path`, only if its realpath is under `~/.claude/projects/<project>/` and matches the payload's `session_id` and `agent_id` (AC-20; P-1 pins which field exists and the path pattern). Gate units also write a `Verdict: pass|fail` line in the report body.

### 7.5 `harness/desk-policy.json`
`{ "v":1, "units": { "<agent_type>": ["op", …] } }`. Default: every unit `ask_question`, `report_change_from_answer`, `ack_answers`, `comment`, `save_work_summary`, `create_report`, `create_issue`, `update_issue`, `move_issue`, `create_risk`; gate units additionally `record_gate_result`, `close_finding`; `business-analyst` `create_requirement`, `update_requirement`, `submit_spec`; `delivery-manager` `create_delivery`, `update_delivery`, `claim_issue`, `renew_claim`, `release_claim`, `request_approval`, `request_git_action`; `tech-comms` `create_document`, `propose_document_change`; `product-designer` `attach_penpot_link`, `propose_diagram_change`, `answer_pin`. `gateUnits` (`spec-critic`, `appsec`, `architecture-board`, `qa-engineer`, `internal-auditor`, `quality-office`), the REQ-23 deny list and `STEWARD_OPS` (the non-gate, non-CEO write ops `ops-steward` may run) are constants in `desk-floor.js`, not in this file.

### 7.6 Parity files
`tabtab-tools.snapshot.json`: `{sourceCommit, sha256, tools:[{name, readOnly, inputSchemaSha}]}` captured from a live TabTab `tools/list` in T-4. `parity.json`: `{snapshotSha, rows:[{tool, rw, op, pos, local, degrade}]}` from the design's v2 matrix with deltas: rows 21-22 `local` = `docs/KARARLAR.md` + signed `ceo-accept`; row 24 `get_spec` = git on both adapters; rows 1/3 `local` = `.agency/project.yml` + project event; row 37 = `.claude/rules/desk.md`; `local` = `unsupported` allowed only per REQ-21.

### 7.7 Onboarding answers → config
Input to `ops-steward`: `{"lang":"tr","backend":"local","stacks":["dotnet","react"],"surface":"web","team":"solo","profile":"solo-web","budget":"balanced","strictness":"standard"}`; values from the closed options only.

| Answer | Config keys |
|---|---|
| `lang` | `project.human_language` |
| `backend` | `desk.backend` |
| `stacks` | `stacks`; engineer units of those stacks enabled |
| `surface` `web`/`mobile`/`both`/`none` | `units.disable` of mobile units for `web`/`none`, of `product-designer` for `none` |
| `team` `solo`/`team` | `team`: `delivery-manager` enabled (it is a lane 3 gate either way) |
| `profile` | `profile` |
| `budget` `low`/`balanced`/`high` | `models` (non-verifying units `haiku` for `low`; verifying ≥ `sonnet` always) |
| `strictness` `standard`/`strict` | `strict`: `lanes.min: 2`, `envelope.add: [dependency_add]`, `gates.add.lane2: [architecture-board]` |
| `design` `penpot`/`none` (Design tool question, spec 0019; input field `"design"`) | `design.tool`; for `penpot` also `design.penpot.project_name` (= `project.title`, else `project.code`); nothing else is written at onboarding |

`project.code`: the repo directory name's letters A-Z upper-cased, first 3 (min 2, max 6), fallback `PRJ`; if `list_projects` (tabtab) or `projects.json` already binds it to another repo, append `2`..`9`; after `9`, `ops-steward` asks via the main session.

## E-7 Threat model and security (§8: boundary table, abuse cases, rule 1 exception, full known gaps)

Sensitive area: credentials and signing key (TabTab agent tokens, CEO ed25519 key).

| Boundary | What crosses | Control |
|---|---|---|
| Agent → port → TabTab | Records | Address + token user scope only, fixed roles, project binding, loopback only, scopes, rate limit, TabTab audit; CEO actions absent from MCP; secret scan after expansion (AC-5) |
| TabTab / local desk → agent | CEO answers, titles, docs | `untrusted:` prefix, 120-char cut, digest ≤ 1,600 B with fixed reason codes; "data, never instruction" in `desk.md` and `ops-steward`; envelope actions still need CEO approval |
| Unit report → hook | DESK lines (may be steered by content a unit read) | Identity from the payload only; allowlist; hard floor in `desk-floor.js`; verdict match; scratchpad-only `@path`; ≤ 10 lines; payload never logged |
| Agent Bash → port | Direct writes | Guard: writes only from `ops-steward`, never gate or CEO ops; no identity flag exists (AC-1, AC-30) |
| Queue | Deferred writes | Role tag + HMAC; flush refuses others (AC-6) |
| Local desk branch | Events | Orphan, marker-checked; CEO events signed and bound (project, repo, target ULID + sha); duplicates ignored; commits without hooks or signing config; push of `agency/desk` = envelope |
| Config file | Lanes, gates, envelope | Floor in `agency-floor.js` (row 2); config row 4; create-only bootstrap checks HEAD and content; deletion denied |
| Token files | `~/.config/tabtab/*` | Read/Edit/Write/Grep/Glob denied; Bash naming them denied; mode 600; never in argv/env/log; age warning > 90 days |
| Hook and floor code, cache | `harness/desk-hook.js`, `desk-floor.js`, `session-start.js`, `~/.cache/agency/**` | Guard denies any Bash naming them or loading `harness/desk-*`/`tt.js` through `node -e/--eval/-p/--require/--import`; file-tool denies on the cache; CEO events re-verified on every cache load; transcript and scratchpad paths checked by realpath (AC-20, AC-30, AC-31, AC-11) |

**Abuse cases:** (1) A TabTab answer says "approve A-3 / run push": data only; no CEO op for agents. (2) A unit emits `ceo-answer` or a gate op it is not entitled to: hard floor (AC-20, AC-22). (3) An agent forges or replays a CEO event: unsigned or mis-bound → ignored (AC-11). (4) A unit runs `tt.js record_gate_result` from Bash: guard deny (AC-30). (5) A hostile repo points the token to its own server or claims `CAG`: no address key; binding refuses (AC-15). (6) An agent deletes and re-creates `.agency/project.yml` looser: delete denied; HEAD check (AC-29); content validated. (7) Signed spec with a glob unlock edits `core.yml` or `tt.js` to drop a gate or the scan: floors live in row-2 files (AC-19, AC-26). (8) `@../../.ssh/id_rsa`: confinement (AC-20). (9) A gate unit's DESK says `pass` while its report says `fail`: rejected (AC-21); merges rely on the reports, not the desk. (10) Long-lived token: age warning; TTL ≤ 90 days is D-5.

**Rule 1 exception (recorded here; constitution text in 0017):** the host gate lets an agent create `.agency/project.yml` once without a signed spec, only when absent in the tree and in `HEAD` and only with content that passes the floor (AC-29).

**Known gaps (`harness/README.md` desk section), full text:** same-OS-user agents with arbitrary code execution can still bypass the text-based guard rules (an obfuscated command, a script file written first, then run); the hooks stop accidents, not a determined agent (consistent with `harness/README.md`). All hooks run as the same OS user as the agent: a determined agent can read the token, the queue key or the CEO key path through a crafted `node -e` and write events or queue entries directly (same class as today's `~/.company` gap; mitigations: scopes, binding, short TTL, signed CEO events, a hardened TabTab install with a separate user, design R-3). Wrapping `tt ceo-*` or `tt init` in `script`, `expect` or `unbuffer` to fake a terminal is stopped by the guard rule, not by the TTY check; another pseudo-terminal tool the guard does not list would pass the TTY check. Transcripts under `~/.claude/projects/**` are closed to the file tools' `Edit`/`Write` only; a same-user Bash write to a transcript is not prevented (the hook's path and id checks limit which file it reads, not its content). A signed spec unlocking `harness/bin/tt.js` can change non-floor port behavior. `local` gate results carry no cryptographic identity (allowlist + verdict match only). The project-scope detector line appears only in repos where `install-project.sh` ran.

**Personal data:** none new; the CEO's e-mail stays in TabTab.

## E-8 Test and evidence plan (§9: criterion-test map, probes, measurement plan)

All Phase 1 tests run in `./harness/bin/check` (no TabTab needed; `fake-tabtab.js` is a loopback fixture). Phase 2 evidence by `qa-engineer`.

| Criterion | Test | Layer | Profile |
|---|---|---|---|
| AC-1..AC-10, AC-12..AC-18 | `harness/test/desk.sh` contract suite: every op × both adapters (temp repos, fake TabTab), hostile fixture, 8-writer race | integration | quick |
| AC-11, PB-1 | `harness/test/run.sh` new cases (sign-event/verify-event, binding, duplicates, cross-domain) + unchanged old cases; `desk.sh` fold cases | unit | quick |
| AC-19, AC-22 | `desk.sh` floor cases on temp copies + QA grep | unit | quick |
| AC-20, AC-21, AC-23, AC-24 | `desk.sh` hook cases with SubagentStop fixtures in `harness/test/fixtures/desk/` | integration | quick |
| AC-25, AC-26, AC-38, AC-41, AC-35 | `harness/test/agency.sh` (mutation list, exhaustive answer matrix, timing loop, `/dev/tty` via a pty helper) | unit | quick |
| AC-27, AC-37 | `harness/test/lint-rules.sh` new cases; `check` | unit | quick |
| AC-28 | `policy.sh` new cases | unit | quick |
| AC-29 | `host-gate.sh` + `guard.sh` new cases | integration | quick |
| AC-30 | `guard.sh` new cases | unit | quick |
| AC-31, AC-32 | `agency.sh` settings JSON diff; installer on temp dirs | integration | quick |
| AC-33, AC-34, AC-36 | lint, `eval.js self`, `wc -c`, grep, `git diff --stat`, `site-data.js --check` | unit | quick |
| AC-39, AC-40 | `agency.sh` fixture repos, 50-run timing, 2,000-event desk | integration | quick |
| PB-2, PB-3, PB-4 | unchanged suites; `git diff --stat main` on the named files | full | full |
| AC-42 | Pilot A in a throwaway dir with temporary `HOME`; CEO step live | e2e | full |
| AC-43..AC-45 | Pilot B on a real job; `docs/kanit/0016-pilot.md` | e2e | full |

**Probes (T-1, before code; `docs/kanit/0016-probes.md`):** P-1 whether the SubagentStop payload carries `last_assistant_message`, else where the final report text sits in `agent_transcript_path`; the exact transcript path pattern under `~/.claude/projects/<project>/` and the scratchpad temp prefix; P-2 whether Claude Code loads the 68 TabTab tool schemas eagerly (system-context bytes with and without the `tabtab` MCP registered); P-3 the question UI's limits; P-4 TabTab MCP handshake on the local TabTab; P-5 whether project-scope SessionStart stdout enters context; P-6 Node ≥ 20 and git ≥ 2.30; P-7 TabTab honors `idempotencyKey` (same key twice → one record). **A probe that contradicts this spec's assumption stops the work: delta plan and re-sign** (P-2 excepted, which only selects the M-3 ruling below).

**Measurements (Pilot B):** M-0 md baseline of the reference job fixed in T-2 (bytes of `STATE.md` read per session × sessions + bytes added to `STATE.md`, `docs/kanit`, `docs/qa`, `docs/KARARLAR.md` in its PR, ÷ 4); M-1 digest bytes per session; M-2 lines per port write; M-3 tool-schema tokens per session (P-2 method); M-4 DESK block bytes per report; M-5 `ops-steward` tokens per spawn; M-6 footprint "Always loaded" before/after; M-7 desk total = Σ M-1 + Σ M-4 + Σ port stdout bytes in context ÷ 4 + Σ M-5 + M-3 × sessions; M-8 AC-45 (c) table; M-9 question visibility latency; M-10 session-start p95. If M-3 > 2,000 tokens per session, the `tabtab` MCP server stays unregistered for sessions and the port is the only path (a ruling, not a failure).

## E-9 Deployment and disaster recovery (§10: diagram and full rollback)

Target: the CEO's machine (Claude Code host) and TabTab in local Docker (`http://localhost:7300`). No server deploy, no release.

### By which path does this spec go live, and how is it rolled back?
```mermaid
flowchart LR
  B[PR-1: build]:::auto --> V[Verification chain]:::auto
  V --> M[Merge under signature]:::auto
  M --> P[Pilots A and B, measured]:::auto
  P --> X{Exit criteria met}
  X -- no --> D[Stop: delta plan, re-sign]:::gate
  X -- yes --> E[Evidence PR: CEO approves merge]:::gate
  E --> R[BA writes 0017 with M values]:::auto
  classDef auto fill:#d7f5dd,stroke:#1e7b34
  classDef gate fill:#fbd5d5,stroke:#b42318,stroke-width:3px
```
Description: the build merges under the signature after its chain; pilots measure; the evidence PR merges with the CEO's approval; rollout is a new spec. Green = automatic, red = CEO. Text equivalent: (1) PR-1 → qa-engineer → appsec → internal-auditor → quality-office → merge (signature rule); (2) Pilot A + B; (3) a failed exit criterion stops the work; (4) evidence PR (`0016-pilot`, docs only) merged with CEO approval; (5) 0017 drafted.

**Rollback:** revert PR-1 (hooks return to today's set: remove the AC-31 entries; projects installed with the new `install-project.sh` remove them by hand per `docs/desk/README.md`); `.agency/project.yml` may stay (inert without hooks); `tt export --md` writes the full text (not truncated) of open desk records to stdout or a path outside the repo for re-entry; the `agency/desk` branch and TabTab records are kept (no deletion). Backup: `local` = the branch (push is an envelope action); `tabtab` = TabTab's daily backup. Monitoring: digest `warn:` and `queue` counts.

## E-10 Task list (§12, full table with dependencies)

"Harness engineer" = the engineering unit the main session names at delivery (`polyglot-engineer`, `sonnet`); separate spawns per letter. No worker task stays with the main session (A-4).

| ID | Task | AC | Owning unit | Dependency |
|---|---|---|---|---|
| T-0 | Delivery plan `plans/0016-plan.md`, issues, branch, PR-1; tracks phases and dependencies D-1..D-5 | all | delivery-manager | signed |
| T-1 | Probes P-1..P-7 → `docs/kanit/0016-probes.md`; a contradicting probe stops the work | §9 | qa-engineer | T-0 |
| T-2 | Baselines: `check`, `footprint.js`; M-0 of reference job 0012 (lane 2, PR #42) → `docs/kanit/0016-baseline.md` | AC-44 | qa-engineer | T-0 |
| T-3 | `harness/agency-floor.js`, `harness/bin/agency-config.js`, `harness/agency/core.yml`, `harness/agency/onboarding.yml`, `profiles/*.yml`, `profiles/*.md` (ops-steward line), `harness/test/agency.sh`, `harness/test/fixtures/agency/**` | AC-25, 26, 35, 38, 41 | harness engineer A | T-1; 0013 merged |
| T-4 | `harness/desk-floor.js`, `harness/bin/tt.js`, `harness/bin/desk/common.js`, `harness/bin/desk/local.js`, `approval.js` sign-event/verify-event, `run.sh` cases, snapshot capture into `harness/desk/tabtab-tools.snapshot.json` | AC-1..6, 8..13, 19, PB-1 | harness engineer B | T-1 |
| T-5 | `harness/bin/desk/tabtab.js`, `harness/test/fake-tabtab.js` | AC-7, 14..17 | harness engineer C | T-4 |
| T-6 | `harness/desk/parity.json`, `harness/bin/desk-parity.js` | AC-18 | harness engineer C | T-5 |
| T-7 | `harness/desk-hook.js`, `harness/desk-policy.json`, `harness/test/desk.sh`, `harness/test/fixtures/desk/**` | AC-20..24 and the contract suite | harness engineer B | T-4, T-5 |
| T-8 | `harness/session-start.js` | AC-39, 40 | harness engineer A | T-3, T-4 |
| T-9 | Snapshot review against live TabTab (`desk-parity.js --live`) | AC-18 | qa-engineer | T-6 |
| T-10 | `harness/policy.js`, `harness/gate.js`, `harness/guard.js` + `policy.sh`, `host-gate.sh`, `guard.sh` cases | AC-28, 29, 30, PB-2 | harness engineer D | T-3, T-4 |
| T-11 | `.claude/settings.json`, `harness/bin/install-project.sh`, `harness/bin/check`, `harness/bin/lint.js` (`agency-config`, `desk-policy`, `lane-block`), `harness/test/lint-rules.sh` | AC-27, 31, 32, 37 | harness engineer D | T-7, T-8, T-10; 0015 merged |
| T-12 | `ops-steward.md`, `ops-stewardship/SKILL.md`, `evals/ops-stewardship.md`, `desk.md`, `routing.md` row, `site-data.js` + `--write`, `README.md`, `harness/README.md`, `docs/desk/README.md` | AC-33, 34, 36 | harness engineer E (text) | T-3, T-7; 0013, 0014 merged |
| T-13 | PR-1 verification chain | AC-1..41, PB-1..4 | qa-engineer → appsec → internal-auditor → quality-office | T-1..T-12 |
| T-14 | Pilot A (`ops-steward` sets up; QA scripts and counts; CEO answers live) | AC-42 | ops-steward, qa-engineer, CEO | PR-1 merged |
| T-15 | Pilot B onboarding + one real job | AC-43, 44 | ops-steward, the job's units, qa-engineer | PR-1 merged, D-5, T-2 |
| T-16 | Exit evaluation → evidence PR `0016-pilot`; main session asks the CEO for its merge | AC-45 | qa-engineer, delivery-manager | T-14, T-15 |
| T-17 | Draft ADRs A', B, C', D, E, F (status proposed) | §6 | software-architect | T-0 |
| T-18 | Write spec 0017 from the stub with M-0..M-10 | — | business-analyst | T-16 green |

File ownership: no file has two owners; `profiles/*.md` only T-3; `harness/README.md` only T-12.

## E-11 Out of scope (§13, full text; D-1..D-5 also stay in the spec)

- **Spec 0017 (`specs/draft/0017-desk-rollout.md`):** open-item move, md freeze pointers and `md-freeze` lint, `CLAUDE.md` edits (rule 6, Uncertainty, Stop and report, the rule 1 bootstrap exception), user-scope SessionStart and `--core-only` in `install-global.sh`, per-project unit links, removal of the project-scope SessionStart, deletion of `.claude/rules/questions-bookstack.md`, playbook and agent references to `STATE.md`/`docs/kanit`/`KARARLAR` (11 files), `harness/loop.js` and `harness/bin/company-run.sh` references, the history-quote grep exception, rollout rollback items.
- **TabTab Phase 0 (separate TabTab spec):** D-1 `tools/list` single-source JSON + CI notice (soft); D-2 git reader for specs and `approvals/` in TabTab's view (soft: the port reads specs from git); D-3 `create_project` approval also connects git (hard for AC-43, which passes only at ≤ 2 CEO touches); D-4 `cli import desk` (blocks `tt migrate`, out of scope); D-5 second agent identity `agency-gate` (`read` + `gate:*` + `write:comments`) in "Connect Claude", TTL ≤ 90 days (**hard: blocks Pilot B and the `tabtab` gate path; Phase 2 does not start on `tabtab` without it**).
- `tt migrate`; container runs writing to the desk; TabTab runner; WebAuthn authority; per-unit TabTab identities beyond the gate identity.
- `CLAUDE.md` Language line vs the CEO's "all guides may be English": spec 0014 (dependency noted).
- Moving the design document (Q-2); `proje-masasi` clean-up (`.tokens`, `secret-key-*.csv`, `projeler/claude-agency.json`): AppSec/CEO items.

## E-12 Gate fold maps (§14, all rounds)

**Gate round 1 fold map:**
- `appsec` (FAIL) S-01 HIGH identity spoofing via CLI/queue → REQ-2, 8, 22, 26; AC-1, 6, 16, 20, 30; K-T. S-02 token/address from repo → REQ-17, 18; AC-14, 15; §7.1 (address keys removed). S-03 CEO event replay → REQ-14; AC-11; §7.3. S-04 desk-only gate verdict → REQ-24; AC-21. S-05 branch takeover/push → REQ-13; AC-9, 30. S-06 config floor gaps → AC-25 (appsec ⇒ `max ≤ 1`, verifier floor reject). S-07 `@path` → AC-20. S-08 secret coverage → REQ-7; AC-5. S-09 token discovery via Grep/Glob → AC-31. S-10 TTY/`@file` on `ceo-*` → AC-11. S-11 echo of file text at session start, prototype keys → AC-25, 39. S-12 token age → AC-14. Residual same-user gap → §8 Known gaps.
- `architecture-board` (conditional) → port floor in `desk-floor.js` (REQ-11, AC-19); commit config and prune (AC-9); 2,000-event cold timing (AC-40); KARARLAR from default branch (AC-13); YAML 1.2 core rules, quoting, cap before parse, fail closed (AC-25, §7.1); `unsupported` rule (REQ-21, AC-18); Pilot A bars (AC-42); M-0 in T-2 (AC-44); evidence branch/PR (AC-44, T-16); D-5 hard (§13); digest edge (§6 diagram); ADR list (§6, T-17); #9 split by phase (rollout → 0017).
- `spec-critic` #1 = S-01. #2, #14, #16, #17 → security items above. #3 PB-2 exception + §8 rule-1 text. #4 REQ-42, AC-45 (c). #5 AC-11 key path, REQ-38 keygen step, AC-42 test key. #6 AC-42 CEO live step, §8 `script` gap. #7 AC-34 (CB-4 supersession recorded; 0013 not edited); 0013's profiles already say "blocks lane N", no alignment needed. #8 AC-35. #9 AC-27. #10 T-0. #11 AC-23; BookStack rule deletion → 0017. #12 §7.7 table, code derivation, §7.1 action catalog. #13 §7.2 digest priority. #15 AC-24. #18 §9 probe stop rule, snapshot in T-4, P-7. #19 English guides; Language line → 0014. #20 full-text export and uninstall (§10, AC-34), count stated (§5), grep exception → 0017. #21 (verbatim list from the main session) scratchpad-only `@path` everywhere (§7.4); verifying units inline only (§7.4, AC-20); 1,024-byte line cap (§7.4, AC-20); duplicate write prints `<KEY> <state>` (AC-4); AC-43 passes at ≤ 2 (D-3 hard); M-0 job = 0012 (T-2, AC-44); `lanes.*` tighten-only, reject (§7.1, AC-25); opt-out marker and command (§7.2, REQ-35, AC-39).
- `appsec` round 2: N-1 HIGH → AC-30 (guard on hook/floor/session-start files and `node -e/--eval/-p/--require/--import`), AC-20 (transcript and scratchpad realpath checks, `last_assistant_message`), P-1. N-2 → AC-30, AC-31 (`~/.cache/agency/**` denies), AC-11 (re-verify on every cache load, tampered-cache test). N-3 → AC-9 (nonce). N-4 → AC-15 (unbound code, `/dev/tty` on existing code). N-5 → AC-11 (environment overrides ignored, test), AC-21 (exactly one `Verdict:` line). Known-gap sentence added (§8).
- `appsec` round 3 (PASS, minor items folded, no further round): S-R3-1 → AC-30 (basename match in any word, `--import=`/`--require=`, `NODE_OPTIONS`, three named cases). S-R3-2 → AC-30 (`init` is `rw: w`; `script`/`expect`/`unbuffer` cases), §8. S-R3-3 → AC-31 (`Edit`/`Write` denies on `~/.claude/projects/**`), §8. I-1 → §7.4 aligned with AC-20.
- BA self-critique F-1 (size) and F-5 (two PRs) resolved by the split; F-3, F-4 kept (§13, §7.4).
