# Spec 0025 — tabtab init: send `{}` to `list_projects`, read `items[].code`, fail closed

- Status: Awaiting approval
- Tier: full (Lane 3: restores a security confirmation of spec 0016 AC-15 that the binding of a desk project depends on; edits protected-set test files under `harness/test/`)
- Previous spec: 0016/AC-15
- Self-critique: done
- Unlocks: `harness/bin/desk/tabtab.js`, `harness/test/fake-tabtab.js`, `harness/test/fixtures/desk/tabtab.test.js`, `harness/test/fixtures/desk/list-projects.response.json`
<!-- Exact paths only. `tabtab.js` is product-config class (policy.js row 4); the three `harness/test/` paths are protected set (Lane 3, appsec report on the PR head). The `main` PR goes to the CEO (changed lines in `fake-tabtab.js`, rule 4). Free class: `docs/kanit/0025-*.md`, `specs/**`. No settings change. -->

## Summary
- Problem: `tt init` on backend `tabtab` binds nothing. `init()` in `harness/bin/desk/tabtab.js` sends `{ project: <code> }` to `list_projects`, whose input accepts no properties; `tt init` prints `ERR validation_failed -` (CEO, live server); `tt doctor` shows `bound=no`.
- Second defect: `init()` reads `j.projects` or a bare array; the live answer is `{"items":[{"id","code","status","untrusted":{"title"}}]}`, `items` only, no paging fields (live read, 2026-12-06; `docs/kanit/0025-live-shape.md`). Fixing only the input reads an empty list, so an existing code binds without the `[y/N]` confirmation: a silent bypass of 0016 AC-15.
- Why tests missed it: `harness/test/fake-tabtab.js` answers `list_projects` with `{projects:[{code}]}` and accepts any input.
- Change:
  1. `init()` sends exactly `{}`, reads `items[].code`, matches with `String.prototype.toUpperCase()` on both sides.
  2. Fail closed (`ERR maintenance project-list`, no bind, no prompt) on any answer §7 checks (3)–(6) reject: envelope, shape, code pattern, 100+ items, unknown or "more pages" top-level keys.
  3. The prompt passed to `confirmTty` drops its own `[y/N]` (`confirmTty` appends it; today it shows twice).
  4. The fake rejects non-empty `list_projects` input and answers in the `items` shape, pinned by the fixture `harness/test/fixtures/desk/list-projects.response.json`.
  5. New tests; existing 0016 AC-14/AC-15 cases unchanged (rule 7); `tabtab.test.js` gets added lines only.
- Security claim, bounded: the `y` prompt stops a hostile or mistaken repository, given an honest server; list completeness is trusted (A-1), a hostile server is out of scope (A-2).
- Delivery: one packet, `devops-sre`, main checkout (G-14) -> `dev` PR; `[qa-engineer ‖ appsec]` -> `internal-auditor` -> `quality-office`. `main` PR: CEO.
- Not done: `toArguments` adds `project` to every tool call (§13). No server change.

## 1. Intent
CEO (relayed): "`tt init` fails with `ERR validation_failed -` on the live server, so no project can bind." The fix must not open a hole: spec 0016 AC-15 says "`tt init` on a code already returned by `list_projects` binds it only after a `y` read from `/dev/tty` (no terminal → `ERR config_invalid project-binding`)". Interpretation: speak the server's real `list_projects` contract, keep the AC-15 confirmation for every honest answer, refuse what cannot be read with certainty, and make the fake strict enough to catch this drift. Success: a listed code asks `[y/N]`; an unlisted code binds; a garbled, oversized or paged answer refuses.

## 2. Market summary (Product)
None: internal harness fix, no product decision.

## 3. Requirements (EARS)
- REQ-1 — When `tt init` asks the server for its project list, the adapter shall send an empty argument object.
- REQ-2 — When the server's project list contains the repository's project code (letters compared without case), the adapter shall bind the code only after the answer `y` is read from the terminal.
- REQ-3 — When the server's project list does not contain the code, the adapter shall bind it without a prompt.
- REQ-4 — If the project list answer cannot be read as a complete list of well-formed codes, then the adapter shall refuse with `ERR maintenance project-list`, shall not prompt and shall not change the binding registry.
- REQ-5 — The adapter shall never show server-provided project text (titles or any field other than the repository's own code) in the prompt or the output.
- REQ-6 — The fake server shall reject any non-empty `list_projects` input in the pinned rejection shape and shall answer `list_projects` in the pinned success shape.
- REQ-7 — The pinned shapes shall live in one committed fixture holding made-up values only.

## 4. User experience
No screen. CLI states of `tt init` (backend `tabtab`, code not yet bound):

### Which answer does `tt init` give for each server reply?
```mermaid
flowchart LR
  A[tt init] --> B[list_projects with empty input]
  B --> C{answer readable and complete?}
  C -- no --> R[ERR maintenance project-list]
  C -- yes --> D{code listed?}
  D -- no --> OK[init ok CODE]
  D -- yes --> T{y from terminal?}
  T -- yes --> OK
  T -- no or no terminal --> X[ERR config_invalid project-binding]
```
Description: `init` binds only on an unlisted code or a terminal `y`; everything unreadable refuses. Text equivalent:

| State | Output | Exit | Registry |
|---|---|---|---|
| success, code absent | `init ok <CODE>` | 0 | bound (AC-2) |
| success, code listed, `y` | prompt, then `init ok <CODE>` | 0 | bound (AC-5) |
| code listed, `n` or no terminal | `ERR config_invalid project-binding` | 1 | unchanged (AC-3, AC-4) |
| malformed, oversized or paged answer | `ERR maintenance project-list` | 1 | unchanged, no prompt (AC-7, AC-8) |
| server rejects input / HTTP error | unchanged mapping (`failFor`, `textOf`) | as today | unchanged |
| loading, empty | none (synchronous CLI; an empty `items` list is the code-absent state) | | |

Prompt: `init()` passes `Bind project code <CODE> (already on the server) to <root>?`; `confirmTty` (`harness/desk-floor.js:140`) appends ` [y/N] `. The suffix shows once; today twice (A-3).

## 5. Acceptance criteria
- [ ] AC-1 — `tt init` sends `list_projects` with the JSON-RPC `params.arguments` member present and equal to `{}` (the fake records the member as received, before any default).
- [ ] AC-2 — With the server listing no codes (`items: []`) and, separately, listing only `OTH`, `tt init` prints `init ok DEM`, exits 0 and the registry binds `DEM` to this repo. Run through the prompt-capturing driver of AC-12 with the answer `n`: the bind still succeeds, the driver is not called and the captured prompt file is absent or empty.
- [ ] AC-3 — With `DEM` listed and no terminal, `tt init` prints `ERR config_invalid project-binding`, exits 1, registry file absent (existing case kept).
- [ ] AC-4 — With `DEM` listed and the terminal answer `n`, refused as AC-3 (existing case kept); the existing S-01 case (`AGENCY_TEST_TTY` with no terminal) stays and still refuses.
- [ ] AC-5 — With `DEM` listed and the terminal answer `y`, `tt init` prints `init ok DEM`, exits 0, registry binds `DEM`; a write works afterwards (existing cases kept).
- [ ] AC-6 — Case folding, each refused as AC-3 (no terminal): (a) server lists `dem`, repo code `DEM`; (b) repo code `DIM`, server lists `dim`, `tt` run with `LC_ALL=tr_TR.UTF-8` and `LANG=tr_TR.UTF-8` in its environment. `harness/bin/desk/tabtab.js` `init()` contains no `toLocaleUpperCase`, `toLocaleLowerCase` or `localeCompare` (grep).
- [ ] AC-7 — Each answer below makes `tt init` print `ERR maintenance project-list`, exit 1, leave the registry file absent and open no prompt, run through the driver of AC-12 with the answer `y` (driver not called, captured prompt file absent or empty). Text answers are given as the tool result text; envelope answers as the whole JSON-RPC `result` (fake step `rawResult`).

  | Group | Answers |
  |---|---|
  | text not a usable object | `not json`; `null`; `[]`; `{}`; `{"items":{}}`; `{"items":[null]}`; `{"items":["DEM"]}`; `{"items":[{"id":"p-1"}]}`; `{"items":[{"code":7}]}` |
  | code outside `^[A-Za-z0-9]{1,16}$` | `"DEM "` (trailing space); `"DE​M"` (zero-width space); `"ＤＥＭ"` (fullwidth); `""`; `"ABCDEFGHIJKLMNOPQ"` (17) |
  | list size | 100 items `P1`..`P100` |
  | envelope | `{}` (no `content`); `{"content":[]}`; two `text` blocks each `{"items":[]}`; one block `{"type":"image","text":"{\"items\":[]}"}` |
- [ ] AC-8 — Paging and extra keys. Refused as AC-7: `{"items":[],"nextCursor":"c2"}`, `{"items":[],"next":"x"}`, `{"items":[],"cursor":"x"}`, `{"items":[],"hasMore":true}`, `{"items":[],"hasMore":"false"}`, `{"items":[{"code":"OTH"}],"total":2}`, `{"items":[],"total":"0"}`, `{"items":[],"extra":1}`. Bind as AC-2: `{"items":[],"nextCursor":null}`, `{"items":[],"hasMore":false}`, `{"items":[{"code":"OTH"}],"total":1}`, 99 items `P1`..`P99`.
- [ ] AC-9 — The fake answers a `list_projects` call whose arguments are non-empty (e.g. `{"project":"DEM"}`) with the fixture's `invalidInput` HTTP status and body (JSON-RPC `id` echoed), asserted by a direct HTTP request from the test; an absent or empty `arguments` member is accepted.
- [ ] AC-10 — The fake started with `projects: ['DEM']` answers `list_projects` with a tool result text whose JSON deep-equals the fixture's `ok` member.
- [ ] AC-11 — The fixture parses as JSON, has exactly the top-level members `ok` and `invalidInput`, `ok` has exactly the key `items`, every `ok.items[]` element has exactly the keys `id`, `code`, `status` (strings) and `untrusted` (object with string `title`), and the file contains no `/Users/` or `/home/<name>` path and no UUID-shaped string (the patterns of lint `fixture-sanitized`, which does not scan sub-folders).
- [ ] AC-12 — A terminal driver variant in the test writes the prompt to a file instead of `/dev/null`. With `DEM` listed under a title holding a marker string and the answer `n`, the captured prompt file equals exactly the bytes `Bind project code DEM (already on the server) to <root>? [y/N] ` (`<root>` = the exact string `repoTop(cwd)` returns, `harness/bin/tt.js:27`; the test computes it the same way or compares `fs.realpathSync` of both sides, macOS `/var` -> `/private/var`; `[y/N]` once), and neither the prompt, stdout nor stderr contains the marker.
- [ ] AC-13 — `git -c core.quotePath=true diff --raw dev...<head> -- harness/test/` lists exactly `fake-tabtab.js` (M), `fixtures/desk/tabtab.test.js` (M) and `fixtures/desk/list-projects.response.json` (A). In `tabtab.test.js` the diff has added lines only. In `fake-tabtab.js` every removed or changed line is the `list_projects` default answer or the arguments recording, and the added lines implement only §7's fake behaviour (fixture load, `rawArgs` recording, input check, `items` default answer, `titles` option, `rawResult` step for `list_projects`).
- [ ] AC-14 — On the PR head, `harness/bin/check --fast` passes (a change under `harness/test/` makes it run the full set) and `node harness/bin/lint.js` reports `unlocks-header` valid.

## 6. Architecture and technology decision
No new component or dependency (Node built-ins only). Options for the fail-closed rule on the list answer:
1. Lenient (`items` if present, else empty): rejected; empty list = skipped confirmation, the defect class closed here.
2. Strict shape, unknown top-level keys ignored: rejected; an unknown paging field would hide pages.
3. **Chosen:** strict envelope and shape, top-level allow-list (§7), code pattern, size ceiling. Cost: a harmless new field refuses visibly until learned. Risk: none silent with an honest server.

```mermaid
%% Question: which parts take part in tt init on backend tabtab?
flowchart LR
  TT[tt.js init] --> AD[desk/tabtab.js init]
  AD --> SRV[TabTab MCP list_projects]
  AD --> TTY[/dev/tty confirm/]
  AD --> REG[(projects.json registry)]
  FK[fake-tabtab.js] -. tests .-> AD
  FX[list-projects.response.json] -. pins .-> FK
```
Description: the adapter reads the server list and the terminal and writes the registry; in tests the fake, pinned by the fixture, stands in for the server. Text equivalent: tt.js → adapter → {server, terminal, registry}; fixture → fake → adapter (tests only).

Architecture board: APPROVE, round 1, A-01..A-09 folded (no new dependency). Software architect: not needed, R-1.

## 7. Data and API contract
Request (unchanged transport, `post()`): `{"jsonrpc":"2.0","id":<n>,"method":"tools/call","params":{"name":"list_projects","arguments":{}}}`.

Checks of `init()`, in order; (3)–(6) are the named function `parseProjectList`: (1) HTTP status other than 200 → `failFor` (unchanged); (2) `textOf` errors (body not JSON, JSON-RPC `error`, `isError`) unchanged; (3) `result.content` is an array of exactly one element with `type === "text"` and a string `text`, else refuse; (4) the text parses to a JSON object (not `null`, not an array), else refuse; (5) top-level keys per the table; (6) `items` array with fewer elements than the constant `MAX_PROJECTS` (100, commented); each element a non-null, non-array object with string `code` matching `^[A-Za-z0-9]{1,16}$`; (7) match: `code.toUpperCase() === repoCode.toUpperCase()` (`String.prototype.toUpperCase()`, never a `toLocale*` method). Any refusal in (3)–(6) is `ERR maintenance project-list`.

Success text (live shape: `items` only; item keys `id`, `code`, `status`, `untrusted`; live read, 2026-12-06):

| Field | Type | Constraint | Read by `init` |
|---|---|---|---|
| `items` | array | required, length < 100 | yes |
| `items[].code` | string | `^[A-Za-z0-9]{1,16}$`; compared after upper-casing both | yes |
| `items[].id`, `items[].status` | string | present on the live server | no (ignored) |
| `items[].untrusted.title` | string | server free text, untrusted | never read or printed |
| other item keys | any | | ignored |
| `nextCursor`, `next`, `cursor` | `null` or `""` | any other value → refuse | allow-list only |
| `hasMore` | `false` | any other value → refuse | allow-list only |
| `total` | number | must equal `items.length` | allow-list only |
| any other top-level key | | → refuse | |

Errors of `init` (output `ERR <code> <key>`, `tt.js` `err()`):

| Condition | Output | Exit |
|---|---|---|
| checks (3)–(6) fail (REQ-4) | `ERR maintenance project-list` | 1 |
| code listed, no `y` | `ERR config_invalid project-binding` | 1 |
| server rejects the input; HTTP 409 (no re-read in `init`); other 4xx except 401/403/404/429 | `ERR validation_failed -` (unchanged, `failFor`) | 1 |
| JSON-RPC body not JSON | `ERR maintenance bad-answer` (unchanged) | 1 |
| 401/403, 404, 5xx, 429 twice | unchanged `failFor`/`exchange` mapping | as today |

Fixture `harness/test/fixtures/desk/list-projects.response.json` (made-up values; content fixed by this spec):
```json
{"ok":{"items":[{"id":"p-1","code":"DEM","status":"active","untrusted":{"title":"Demo project"}}]},
 "invalidInput":{"httpStatus":400,"body":{"jsonrpc":"2.0","id":null,"error":{"code":-32602,"message":"validation_failed"}}}}
```
Fake default for `projects: [c1..cn]`: `items[i]` = copy of `ok.items[0]` with `code: c(i+1)`, `id: "p-" + (i+1)`; optional `titles` start option sets `untrusted.title` per index (AC-12). Rejection: `params.arguments` other than absent or exactly `{}` (non-empty object, array, string, `null`) gets `invalidInput.httpStatus` and `invalidInput.body` with the request's `id`; still recorded (`requests`, `raw`, `rawArgs`). `fake-tabtab.js` comments `invalidInput: assumed, not observed live`. Input check runs first, then scripted steps (`queue`) override the default. A `list_projects` step `{ rawResult: <object> }` sends HTTP 200 with that object as the JSON-RPC `result` (AC-7 envelope).

## 8. Threat model and security
Sensitive area: authorization (project binding confirmation, spec 0016 AC-15).
- Trust boundary: TabTab server → adapter. The list decides whether a terminal confirmation is required; a wrong reading is an authorization bypass.
- What the `y` protects: a hostile or mistaken repository (its `.agency/project.yml` names a code already on the CEO's server) cannot attach to that project without the CEO's `y`, given an honest server. Unreadable, oversized or paged answers refuse (REQ-4); every ambiguity resolves to "prompt" or "refuse".
- Trusted, not checked: list completeness (A-1). Out of scope: a hostile or compromised server; it holds every desk record and can omit a code or repeat a JSON key (`JSON.parse` keeps the last). Residual risk A-2.
- Untrusted text: server fields other than `code` are never printed (REQ-5, AC-12). Codes outside `^[A-Za-z0-9]{1,16}$` (invisible or lookalike characters) refuse (AC-7).
- Terminal answer stays a module option (`ttyOpen`), never the environment (0016 S-01, AC-4).
- Secrets: made-up tokens in a throwaway HOME; the fixture holds no token, real code, id, title, home path or UUID (AC-11).## 9. Test and evidence plan
All in `harness/test/fixtures/desk/tabtab.test.js` (run by `harness/test/desk.sh`, step "desk tests" of `harness/bin/check`), integration layer (tt.js as a child against the in-process fake) unless noted.

| Criterion | Test | Layer |
|---|---|---|
| AC-1 | fake records `rawArgs`; present and `{}` | integration |
| AC-2 | existing 0016 AC-14 case + `OTH`; driver not called, prompt file absent or empty | integration |
| AC-3..AC-5 | existing 0016 AC-15 and S-01 cases, unchanged | integration |
| AC-6 | (a) `['dem']`; (b) repo `DIM`, `['dim']`, tr-TR env; grep of `init()` | integration, review |
| AC-7, AC-8 | table-driven, `queue('list_projects',[{result}])` or `[{rawResult}]`, `y` driver | integration |
| AC-9 | direct `http.request` with `{project:'DEM'}` and with no `arguments` | integration |
| AC-10, AC-11 | fixture deep-equal, shape, sanitation | unit |
| AC-12 | driver variant writing the prompt to a file; exact bytes; marker | integration |
| AC-13 | QA: `git diff dev...<head> -- harness/test/` | review |
| AC-14 | `check --fast` (full set via trigger), `lint.js` output in `docs/kanit/0025-qa.md` | full |

## 10. Deployment and disaster recovery
No server deploy. Path: `spec/0025-tabtab-init-binding` → `dev` PR (CI green) → `test` → `main`; the `main` PR goes to the CEO (changed lines in `harness/test/fake-tabtab.js`, `CLAUDE.md` rule 4). Rollback: revert the merge commit; the old, non-binding `init` returns (no data loss; the per-user registry only gains entries on success). A later CEO `tt init` on the pilot project is a use, not acceptance evidence.

```mermaid
%% Question: by which path does the fix reach main, and how is it rolled back?
flowchart LR
  F[feature branch] --> D[dev PR, CI green]
  D --> T[test]
  T --> O{CEO approves main PR}
  O --> M[main]
  M -. revert merge .-> D
```
Description: the fix moves through dev and test; the main merge is a CEO gate. Text equivalent: feature → dev → test → CEO gate → main; rollback = revert.

## 11. Legal and compliance
None: no personal data, no new license (built-ins only).

## 12. Task list (atomic)
| ID | Task | AC | Owning unit | Dependency |
|---|---|---|---|---|
| T-1 | Add fixture `list-projects.response.json` (content of §7) | AC-10, AC-11 | devops-sre | — |
| T-2 | Fake: load fixture, record `rawArgs`, reject non-empty `list_projects` input, `items` default, `titles` option, `rawResult` step | AC-1, AC-9, AC-10 | devops-sre | T-1 |
| T-3 | Adapter `init()`: send `{}`, `parseProjectList` + match (§7), prompt without own suffix; update `OPEN` header comment (`tabtab.js` 10-12): `list_projects` verified live 2026-12-06 | AC-1..AC-8, AC-12 | devops-sre | — |
| T-4 | Tests: new cases AC-1, AC-2 (`OTH`), AC-6..AC-12; existing cases untouched | AC-1..AC-13 | devops-sre | T-1..T-3 |
| T-5 | Run `harness/bin/check --fast`; commit; PR to `dev` | AC-14 | devops-sre | T-4 |
| T-6 | Post-delivery `[qa-engineer ‖ appsec]` on the PR head | all | qa-engineer, appsec | T-5 |
| T-7 | Audit on the same head | all | internal-auditor | T-6 |
| T-8 | Quality review (reads QA, appsec, audit reports) | all | quality-office | T-7 |

## Work packets
| Task | Read (sections / AC ids) | Files touched | Unit |
|---|---|---|---|
| T-1..T-5 (one packet, main checkout, G-14) | Summary, §5 AC-1..AC-14, §7, §8 | `harness/bin/desk/tabtab.js`, `harness/test/fake-tabtab.js`, `harness/test/fixtures/desk/tabtab.test.js`, `harness/test/fixtures/desk/list-projects.response.json`, `docs/kanit/0025-teslim.md` | devops-sre |
| T-6 QA | §5, §9, `docs/kanit/0025-folds.md` if any | `docs/kanit/0025-qa.md` | qa-engineer |
| T-6 security | §5, §7, §8 | `docs/kanit/0025-appsec.md` | appsec |
| T-7 audit | §5, §12, QA and appsec reports | `docs/kanit/0025-audit.md` | internal-auditor |
| T-8 quality | QA, appsec, audit reports | `docs/kanit/0025-quality.md` | quality-office |

## 13. Out of scope
- `toArguments()` adds `project` to every tool call, so `tt list_projects` as a read gets the same rejection. Separate lane-1 job once per-tool schemas are known.
- Pinning the `list_projects` input and output schema (`harness/desk/tabtab-tools.snapshot.json` names `ListProjectsInput` only) and checking it with `desk-parity --live`, which also reads the real list limit in place of the 100 ceiling (appsec S-08, A-04). Follow-up.
- Other `list_*` reads: `read()` -> `C.formatRead` (`harness/bin/desk/common.js:108`) expects an array or `{records}`, unverified against the live `{items}` shape; the fake default for `^list_` hides it. Queue a probe/spec.
- Design doc `docs/architecture/tasarim/tabtab-koprusu-2026-12-02.md:171` says an absent code opens `create_project`; current code and 0025 bind without it. Predates 0025; for the next design revision.
- Following server pages for `list_projects`.
- Any TabTab server change, `create_project`, `tt doctor` changes.

## 14. Open questions and Spec critic findings
Open questions: none. Gates: spec-critic round 1 (SC-1..SC-10) folded, round 2 SC-1 RESOLVED; AppSec: PASS round 1 (S-01..S-08 folded); Architecture board: APPROVE, round 1, A-01..A-09 folded (no new dependency).

Rulings (Type 2):
- R-1: No software-architect step — shapes are fixed by the server; one existing function changes — cost if wrong: a gate finds a design gap.
- R-2: Refusal `ERR maintenance project-list` — not fixable by config (`config_invalid` misleads); `validation_failed` stays for server rejections — cost if wrong: a later rename.
- R-3: Top-level allow-list (§6 option 3) — live answer has `items` only (live read, 2026-12-06); a later paging field must fail visibly — cost if wrong: refusal on a harmless new field until a follow-up; one malformed code of another project blocks `init` for all, visibly (fail closed, S-03).
- R-4: Fake rejection = HTTP 400, JSON-RPC error `-32602` — live rejection not captured; 4xx, `error` and `isError` all give `ERR validation_failed -` (`failFor`, `textOf`) — cost if wrong: a transport detail the client does not distinguish.
- R-5: Case-insensitive match via `String.prototype.toUpperCase()` — codes are ASCII by pattern; folding only adds prompts, locale-free — cost if wrong: one extra prompt.
- R-6: `devops-sre` in the main checkout — G-14; `tabtab.js` is signature-gated — cost if wrong: a refused write, rerun.
- R-7: No `delivery-manager` — one packet, one engineer, one session — cost if wrong: none.
- R-8: Ceiling 100 items — live list far below; a list that large may be truncated by an unknown limit (A-1) — cost if wrong: 100+ projects cannot `init` until a follow-up.

---
## Signature record (CEO only)
Approved by / on:

## Assumptions (for the end-of-job report)
- A-1 (Type 1; decided by the main session's recommendation, CEO told at signature): `list_projects` with `{}` returns every project the default token can write, in every status, with no implicit limit. Live read (2026-12-06): 7 items, all `active`, no paging fields; "every status" and "no limit" not observable. Guard: 100+ items refuses (R-8, AC-7). Cost if wrong: an unlisted existing code binds without a prompt.
- A-2 (accepted residual risk; SC-2, S-02, S-06): a hostile or compromised server can omit a code, repeat a JSON key (`JSON.parse` keeps the last) or shape any answer so a code binds silently. Out of scope: it already holds all desk data.
- A-3 (Type 3): the prompt shows `[y/N]` once instead of twice. Visible, cheap to undo.## Scorecard (end of job)
| Measure | Value |
|---|---|
| Spec revisions | |
| Fix rounds | |
| Findings: real / noise / deferred | |
| Regressions | |
| Escaped defects | |
| Tokens used | |
