# Spec 0029 — tabtab transport: send the MCP `Accept` header, map 406, refuse event-stream answers

- Status: Awaiting approval
- Tier: full (Lane 3: edits `harness/bin/desk/tabtab.js`, the transport every desk write and read on backend tabtab depends on, and protected-set test files under `harness/test/`)
- Previous spec: 0025, 0016
- Self-critique: done
- Unlocks: `harness/bin/desk/tabtab.js`, `harness/test/fake-tabtab.js`, `harness/test/fixtures/desk/tabtab.test.js`, `harness/test/fixtures/desk/not-acceptable.response.json`
<!-- Draft location: `main` holds `specs/active/0017-desk-rollout.md` and signing needs one active spec, so this file moves to `specs/active/` and is signed only after 0017 closes. Exact paths. `tabtab.js`: product-config (`policy.js:215`, row 4); the `harness/test/` paths: protected set (Lane 3, appsec report on the PR head). Free: `docs/kanit/0029-*.md`, `specs/**`. No settings change. -->

## Summary
- Problem: every desk call through the tabtab port (DESK lines, `tt init`, reads) fails against the real TabTab server (pilot project). `/mcp` runs MCP SDK 1.32.2 Streamable HTTP with `enableJsonResponse: true`; it answers HTTP 406, JSON-RPC `-32000`, to a POST whose `Accept` lacks `application/json` or `text/event-stream` (source, `docs/kanit/0029-probe.md` K-1, K-2).
- `tabtab.js` `HELPER` (line 77) sends no `Accept`; after auth every call gets 406, printed by `failFor` (161-166) as `ERR validation_failed <key>`, the wrong cause (source, K-5).
- Why missed: auth runs first (source, K-1), so without a real token the server answers 401 (reported, K-4); 0025's live read used the session's MCP connection; the fake ignores `Accept`. TabTab's e2e client sends both types (source, K-3).
- Change: (1) `HELPER` sends `accept: application/json, text/event-stream`, reports the response `content-type` and cuts a `text/event-stream` answer at its headers; (2) such an answer -> `ERR maintenance bad-answer` (R-1); (3) 406 -> `ERR maintenance not-acceptable` (R-2); (4) fake: opt-in `strictAccept` (401, then the SDK 406 from a new fixture), records every `Accept`, scripted 406, raw and hang steps; (5) added test lines only, with permanent static checks; 0016/0025 cases unchanged.
- Security: no new trust boundary; token path unchanged (stdin); the fake records `Accept`, never the bearer; doubtful answers refuse visibly and fast.
- Delivery: one `devops-sre` packet in the main checkout (single signed active spec), fallback R-5; then `[qa-engineer ‖ appsec]` -> `internal-auditor` -> `quality-office`; `main` PR: CEO (A-4).
- Not done: `toArguments()` `project`; other `list_*` shapes (0025 §13); `desk-parity.js --live` (0030 candidate, §13).
- Risk: acceptance is against the fake; the first real-token use is a use, not evidence (A-5).

## 1. Intent
Pilot session report (CEO-approved): "every desk write/read through the port fails against real TabTab." Interpretation: send what the server requires, name a transport refusal as such, refuse an unexpected framing visibly. Success: every request carries the header, proven against a fake that refuses requests without it; no existing test changed. Not done: tool argument shapes, read-shape parsing, server changes.

## 2. Market summary (Product)
None: internal harness fix; reference is the SDK transport as TabTab configures it (source, K-1, K-2).

## 3. Requirements (EARS)
- REQ-1 — The adapter shall state, on every request to the desk server, that it accepts both JSON and event-stream answers.
- REQ-2 — When the server refuses a request as not acceptable, the adapter shall report `ERR maintenance not-acceptable`, shall not bind, queue or retry, shall keep an already queued write queued, and shall exit 1.
- REQ-3 — When a success answer is framed as an event stream, the adapter shall refuse it as `ERR maintenance bad-answer` without waiting for the stream to end, and shall not bind or queue.
- REQ-4 — When a success answer is not readable JSON, the adapter shall keep refusing it as `ERR maintenance bad-answer` (unchanged).
- REQ-5 — In strict mode, the fake server shall reject an unauthenticated request with 401 before it checks the `Accept` header. It shall then reject a request that does not accept both types with the pinned 406 answer.
- REQ-6 — The fake server shall record the `Accept` value of every tool call it receives, and never the bearer.
- REQ-7 — Existing 0016 and 0025 behaviour and tests shall stay unchanged.

## 4. User experience
No UI. CLI output only (`tt`, `ERR <code> <key>`, `tt.js` `err()`); the error owner is the adapter.

### Which `tt` output does each server reply give?
```mermaid
flowchart LR
  R[tt op -> POST /mcp with Accept] --> A{bearer valid?}
  A -- no: 401 --> E1[ERR config_invalid token-rejected]
  A -- yes --> B{Accept has both types?}
  B -- no: 406 --> E2[ERR maintenance not-acceptable]
  B -- yes --> C{200 content-type}
  C -- text/event-stream --> E3[ERR maintenance bad-answer]
  C -- other, body JSON --> OK[op output as today]
```
Description: the request passes auth, then the Accept check, then the framing check. Every refusal is a distinct, named error. Text equivalent:

| Server reply | Output | Exit | Side effects |
|---|---|---|---|
| 401 / 403 | `ERR config_invalid token-rejected` (unchanged) | 1 | none |
| 406 | `ERR maintenance not-acceptable` (was `ERR validation_failed <key>`) | 1 | no bind, no new queue entry, no retry; `flush` keeps the entry |
| 200, media type `text/event-stream` | `ERR maintenance bad-answer`, at the headers | 1 | no bind, no queue entry, no prompt |
| 200, body not JSON | `ERR maintenance bad-answer` (unchanged) | 1 | as today |
| 200, JSON body, any other or absent `content-type` | as today | as today | as today |

## 5. Acceptance criteria
- [ ] AC-1 — With a fake started `{ strictAccept: true, projects: [] }`, each of these exits 0: `tt init`, `tt create_issue <title>`, `tt list_issues`, and `tt update_issue DEM-7 --title <t>` with a scripted first `{ status: 409 }` (so `get_issue` and the retry are sent too). Every `accepts` entry for these calls has `accept` equal to exactly `application/json, text/event-stream`, and there are as many as new `requests` entries (`list_projects`, `create_issue`, `list_issues`, `update_issue`, `get_issue`, `update_issue`). `JSON.stringify(f.accepts)` contains neither token value. End-of-file assertion (before `await fake.stop()`): the shared fake's (line 106) `accepts` is non-empty and every `accept` equals that string (hook/deadline path, `flush`, gate role, 429).
- [ ] AC-2 — A permanent static test in `tabtab.test.js` (as lines 336-338, 465-466) on `harness/bin/desk/tabtab.js`: `application/json, text/event-stream` occurs exactly once, inside the `HELPER` template; `lib.request(` exactly once; no `http.request(` or `https.request(`.
- [ ] AC-3 — Direct HTTP `tools/call` to the strict fake with a valid bearer returns 406 in three cases: (a) no `Accept`; (b) `Accept: application/json`; (c) `Accept: text/event-stream`. In each case the body deep-equals the fixture's `body` member, `requests` does not grow and the last `raw` entry is `{ status: 406, tool }`. (d) `Accept: text/event-stream, application/json` returns 200.
- [ ] AC-4 — Direct HTTP to the strict fake with an invalid bearer and no `Accept` returns 401, not 406. The `accepts` entry for the request is recorded with `accept: null`.
- [ ] AC-5 — A scripted `{ status: 406 }` step on `list_projects` makes `tt init` print `ERR maintenance not-acceptable` and exit 1. The registry file stays absent. Run through the prompt-capturing driver of 0025 AC-12 with the answer `y`, the driver is not called and the captured prompt file is absent or empty.
- [ ] AC-6 — A scripted `{ status: 406 }` step on `create_issue` makes `tt create_issue <title>` print `ERR maintenance not-acceptable` and exit 1. Exactly one `create_issue` request is recorded (no retry) and the queue file count (test helper `queueFiles()`) is unchanged. The same step on `list_issues` makes `tt list_issues` print `ERR maintenance not-acceptable`, exit 1. Flush: steps `[{ status: 503 }, { status: 406 }]` on `create_issue`; `tt create_issue <title>` queues; `tt flush` prints `ERR maintenance not-acceptable`, exit 1, the entry file stays (count unchanged), and the flush recorded exactly one `create_issue` request.
- [ ] AC-7 — The fake's scripted `{ status: 406 }` step answers with the fixture's `httpStatus` and `body` (direct HTTP, deep-equal).
- [ ] AC-8 — A scripted `{ rawBody, contentType: 'text/event-stream' }` step makes each of these print `ERR maintenance bad-answer` and exit 1: `create_issue` (queue file count unchanged), `list_issues`, and `init` (registry absent; `y` driver not called). The step's `rawBody` is an SSE frame `event: message\ndata: <valid JSON-RPC success>\n\n`. A step `{ contentType: 'text/event-stream', hang: true }` makes `tt create_issue <title>` print `ERR maintenance bad-answer`, exit 1, under 5,000 ms after spawn, queue count unchanged.
- [ ] AC-9 — The framing check does not depend on the body. A step with `contentType: 'Text/Event-Stream; charset=utf-8'` and a `rawBody` that is a valid JSON-RPC success for `create_issue` gives `ERR maintenance bad-answer`, exit 1.
- [ ] AC-10 — Ruling R-1 is pinned. A step with no `contentType` (no `content-type` header sent) and a valid JSON-RPC success `rawBody` lets `create_issue` exit 0. A step with `contentType: 'application/json'` and `rawBody: 'not json'` gives `ERR maintenance bad-answer`, exit 1.
- [ ] AC-11 — The fixture `harness/test/fixtures/desk/not-acceptable.response.json` parses as JSON and has exactly the members `httpStatus` (number `406`) and `body`. `body` has exactly `jsonrpc` (`"2.0"`), `error` (exactly `code` `-32000` and `message` `"Not Acceptable: Client must accept both application/json and text/event-stream"`) and `id` (`null`). The file contains no `/Users/` or `/home/<name>` path and no UUID-shaped string.
- [ ] AC-12 — A fake started without `strictAccept` answers a tools/call without `Accept` exactly as before. All existing 0016 and 0025 cases in `tabtab.test.js`, `parity.test.js` and `detector.test.js` pass unchanged; this includes the 0025 AC-9 direct request, which sends no `Accept`.
- [ ] AC-13 — `git -c core.quotePath=true diff --raw dev...<head> -- harness/test/` lists exactly `fake-tabtab.js` (M), `fixtures/desk/tabtab.test.js` (M) and `fixtures/desk/not-acceptable.response.json` (A). The diff of both `M` files has added lines only. In `harness/bin/desk/tabtab.js` the diff touches only the `HELPER` request headers and response callback, `textOf`, `failFor` and the header comment.
- [ ] AC-14 — On the PR head, `harness/bin/check --fast` passes (a change under `harness/test/` makes it run the full set) and `node harness/bin/lint.js` reports `unlocks-header` valid.

## 6. Architecture and technology decision
No new component or dependency (Node built-ins only). Options for the transport:
1. `Accept: application/json` only: rejected; the SDK requires both (source, K-2).
2. Both types plus an SSE parser: rejected; the server answers JSON (`enableJsonResponse: true`, K-1), and a parser is new untested surface.
3. **Chosen:** both types, JSON only, `text/event-stream` refused by name and cut at the headers (R-1).

Fake: (1) `Accept` enforced by default: rejected, because the 0025 AC-9 direct request (`tabtab.test.js` 265-271) and the parity `tools/list` client send none, so existing lines would change (REQ-7); (2) **chosen:** opt-in `strictAccept`, every port op proven against it (AC-1, A-1).

```mermaid
flowchart LR
  TT[tt.js op] --> AD[desk/tabtab.js post]
  AD --> HP[HELPER child process]
  HP --> SRV[TabTab /mcp SDK transport]
  FK[fake-tabtab.js strictAccept] -. tests .-> HP
  FX[not-acceptable.response.json] -. pins .-> FK
```
Description: every port op goes through one helper process to the server; in tests the strict fake, pinned by the fixture, stands in. Text equivalent: tt.js → adapter `post()` → `HELPER` → server; fixture → fake → helper (tests only).

Architecture board: APPROVE (round 1). Software architect: not needed (one header, no new component).

## 7. Data and API contract
Request (every POST from `HELPER`): headers `content-type: application/json`, `accept: application/json, text/event-stream`, `authorization: Bearer <token>`, `content-length`. Body unchanged.

`HELPER` response callback, before reading the body: `type` = the `content-type` header or `null`; its media type is the part before any `;`, trimmed, compared without case. If that is `text/event-stream`: `res.destroy()` and write `{ status, retryAfter, type, body: '' }` at once; otherwise read the body and write `{ status, retryAfter, type, body }`. Stdout is written at most once (a flag): a late `error` or `timeout` event writes nothing (two objects would parse as `Unreachable` and queue). `type` is used only for the media-type comparison; never printed or stored. `{ status: 0 }` and the `timeout: 10000` literal that `post()` rewrites are unchanged.

`textOf(o)` (every 200: write, read, 409 re-read, `parseProjectList`): first, if `o.type` has media type `text/event-stream`, refuse with `ERR maintenance bad-answer`; then the existing steps.

`failFor(o, key)`: before the fallback, `406` → `DeskError('maintenance', 'not-acceptable')` (existing code; `exitOf` gives 1). Other statuses, `exchange` (429) and the 409 path are unchanged. A 406 is never retried or queued (`DeskError` is not `Unreachable`, `tt.js` 309) and `flush` keeps the entry (`tt.js` 73-87, K-5).

Header comment (10-14): `Accept` and 406 read from source on 2026-12-07 (spec 0029): TabTab commit `d6e8094` `apps/server/src/mcp/route.ts:113`, SDK 1.32.2 `dist/cjs/server/webStandardStreamableHttp.js:473-475`; no SSE parser because of `enableJsonResponse: true` there.

Fixture `harness/test/fixtures/desk/not-acceptable.response.json`. The SDK 406 body shape is from source, not observed live (A-2); `id` is `null` because the SDK refuses before it parses the body:
```json
{"httpStatus":406,"body":{"jsonrpc":"2.0","error":{"code":-32000,"message":"Not Acceptable: Client must accept both application/json and text/event-stream"},"id":null}}
```

Fake (`fake-tabtab.js`, added lines only; line numbers at `8e27a5f`):
- loads the fixture next to the existing one; comment `not-acceptable: shape from SDK source, not observed live`;
- array `accepts`: on the tools/call path, between lines 50 and 51 (before the 401 check), push `{ tool, accept }` (raw `Accept` or `null`; never the bearer); exported by a new line inside `resolve({...})`, line 86 not edited;
- option `strictAccept`: after the 401 check, before `requests.push` (line 53), an `Accept` lacking either type gets the fixture status and body unchanged (no `id` echo), `raw` `{ status: 406, tool }`;
- step order in `finish`: `delayMs` → 429 → 409 → new `{ status: 406 }` (fixture; lines before 67) → generic `{ status }` → `raw.push({ status: 200, tool })` (68) → new raw step (lines after 68) → `rawResult` → `result` → defaults;
- raw step `{ rawBody?, contentType?, hang? }`, taken when any is present; it writes the response itself, since `send()` (32-34) always sets `content-type: application/json`: 200, `content-type` only if `contentType` is given, headers flushed, `rawBody` if given; the response ends unless `hang` (then open until the client closes);
- `tools/list` path unchanged (§13).

## 8. Threat model and security
Sensitive area: none (transport header; the authorization and binding logic of 0016/0025 is unchanged).
- Trust boundary: TabTab server → adapter, unchanged. Accepting `text/event-stream` lets a server answer as a stream; with `enableJsonResponse: true` it does not, and if it does the answer is refused (R-1).
- Never-ending stream: Node's `timeout` is idle-only, so a stream with keep-alive comments never trips it; the bound today is the `spawnSync` kill at 20 s, whose empty stdout reads as `Unreachable` (write queued, each `flush` waits 20 s). Hence the cut at the headers (§7, AC-8).
- Misleading error: 406 as `validation_failed` invites changing the input; `not-acceptable` names the transport (REQ-2).
- Fail closed: a 406 or refused framing binds, prompts and queues nothing (AC-5, AC-6, AC-8). A write executed but answered in an unreadable framing reports an error; its `idempotencyKey` makes a re-send safe (0016).
- Secrets: token on the helper's stdin only; `accepts` holds header values only (AC-1); `type` is never printed or stored; the fixture holds no token, path or UUID (AC-11).
- Out of scope: a hostile server (0025 A-2).

## 9. Test and evidence plan
All in `harness/test/fixtures/desk/tabtab.test.js` (run by `harness/test/desk.sh`, step "desk tests" of `harness/bin/check`). Integration layer (tt.js as a child against the in-process fake) unless noted. New cases in a new block after the 0025 block, on new fake instances; the AC-1 shared-fake sweep before `await fake.stop()`.

| Criterion | Test | Layer |
|---|---|---|
| AC-1 | strict fake ops; `accepts` values, count, no token; shared-fake sweep | integration |
| AC-2 | static read of `tabtab.js` | unit |
| AC-3, AC-4, AC-7 | direct `http.request` to the strict fake with each header variant | integration |
| AC-5, AC-6 | `queue(tool, [{status:406}])`; prompt driver `y`; `queueFiles()`; 503 then `flush` | integration |
| AC-8..AC-10 | raw-step table; elapsed time for `hang` | integration |
| AC-11 | fixture parse, exact members, sanitation patterns | unit |
| AC-12 | existing suites unchanged and green | full |
| AC-13 | `git diff --raw dev...<head>` and the line diff | review (QA) |
| AC-14 | `check --fast` (full set via trigger), `lint.js` output in `docs/kanit/0029-qa.md` | full |

## 10. Deployment and disaster recovery
No server deploy. Path: `spec/0029-tabtab-accept-header` → `dev` PR (CI green) → `test` → `main`; the `main` PR goes to the CEO (A-4). Rollback: revert the merge commit; the old helper returns (every real-server call fails again with 406; no data loss, nothing is written on failure).

```mermaid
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
| T-1 | `tabtab.js`: header, early cut, `type`, single write; `textOf`; `failFor` 406; header comment (§7) | AC-2, AC-8, AC-13 | devops-sre | — |
| T-2 | Fixture `not-acceptable.response.json` (§7) | AC-11 | devops-sre | — |
| T-3 | Fake: fixture, `accepts`, `strictAccept`, 406 and raw steps (§7, added lines only) | AC-3, AC-4, AC-7 | devops-sre | T-2 |
| T-4 | Tests: new block, static test, shared-fake sweep (added lines only) | AC-1..AC-12 | devops-sre | T-1..T-3 |
| T-5 | `harness/bin/check --fast`; commit; PR to `dev` | AC-12, AC-14 | devops-sre | T-4 |
| T-6 | Post-delivery `[qa-engineer ‖ appsec]` on the PR head | all | qa-engineer, appsec | T-5 |
| T-7 | Audit on the same head | all | internal-auditor | T-6 |
| T-8 | Quality review (reads QA, appsec, audit reports) | all | quality-office | T-7 |

## Work packets
| Task | Read (sections / AC ids) | Files touched | Unit |
|---|---|---|---|
| T-1..T-5 (one packet, main checkout: the hooks read the single active spec there) | Summary, §4 table, §5, §7, §8 | `harness/bin/desk/tabtab.js`, `harness/test/fake-tabtab.js`, `harness/test/fixtures/desk/tabtab.test.js`, `harness/test/fixtures/desk/not-acceptable.response.json`, `docs/kanit/0029-teslim.md` | devops-sre |
| T-6 QA | §5, §9, `docs/kanit/0029-folds.md` if any | `docs/kanit/0029-qa.md` | qa-engineer |
| T-6 security | §5, §7, §8 | `docs/kanit/0029-appsec.md` | appsec |
| T-7 audit | §5, §12, QA and appsec reports | `docs/kanit/0029-audit.md` | internal-auditor |
| T-8 quality | QA, appsec, audit reports | `docs/kanit/0029-quality.md` | quality-office |

## 13. Out of scope
- `toArguments()` adds `project` to every tool call; other `list_*` read shapes (0025 §13).
- Tracked follow-up "spec 0030 candidate: desk-parity Accept header + strict-by-default fake": `harness/bin/desk-parity.js:71` sends no `Accept` and fails closed as `parity: live_bad_answer status=406` (`:89`), so until then the K-10 drift monitor does not work against the real server. 0030 duplicates (or shares) the literal `application/json, text/event-stream`, adds it to the 0025 AC-9 request and the parity `tools/list` client, then flips the fake default to strict (A-1).
- `HELPER` body byte cap: an answer above `maxBuffer` (16 MB) reads as `Unreachable` (queued). Follow-up.
- The fake answers malformed JSON with 400 before auth; the real server checks auth first. Pre-existing.
- Parsing event-stream answers; any TabTab server change.

## 14. Open questions and Spec critic findings
Open questions: none. Gate round 1: spec-critic folded (SC-1..SC-7, no HIGH); AppSec PASS (S-01..S-06 folded); Architecture board APPROVE (A-1..A-6 folded). Facts: `docs/kanit/0029-probe.md`.

Self-critique (BA), folded: strict-by-default fake (A-1); 0025 fixture kept (R-3); unprobed success header (R-1, AC-10); 406 not `unreachable` (R-2); scripted 406 (AC-5..AC-7); queue counts (AC-6, AC-8); a late `error` after `res.destroy()` would write twice, hence the single-write flag (§7).

---
## Signature record (CEO only)
Approved by / on:

## Assumptions (for the end-of-job report)
- A-1 (Type 2) — Fake `Accept` check opt-in (`strictAccept`) — existing lines must not change (REQ-7) — cost if wrong: a lenient-fake test misses a dropped header; AC-1, AC-2 guard it.
- A-2 (Type 3) — The SDK 406 body (§7 fixture) is from source, not observed live; the adapter maps on status only.
- A-4 (Type 3) — The `main` PR goes to the CEO even if every `CLAUDE.md` rule 4 exception 1 check passes (conservative).
- A-5 (Type 3) — 406 needs a real token (K-1, K-4). Acceptance is against the fake; a later CEO use on a pilot project is a use, not evidence.
- A-6 (deviation, for the CEO) — The 401 observation (K-4) came from a POST by the pilot session; the probe rule allows GET only. Same class as 0025 audit F-2. Not re-run; no criterion rests on it.

Rulings:
- R-1 — Refuse a 200 with media type `text/event-stream`; keep `bad-answer` for a non-JSON body; accept any other or absent `content-type` with a JSON body — why: JSON-response mode, success header value not probed — cost if wrong: such a body is read as today.
- R-2 — 406 → `ERR maintenance not-acceptable` — why: a transport fault, not bad input (`validation_failed`) and not transient (`unreachable` queues forever). A proxy (ModSecurity, Cloudflare) can also send 406; the message names the transport — cost if wrong: one string.
- R-3 — New fixture file, not a member in `list-projects.response.json` — why: 0025 AC-11 pins exactly `ok` and `invalidInput` — cost if wrong: none.
- R-4 — Strict fake order 401, then 406, as the real server (K-1) — cost if wrong: AC-4 pins a wrong order.
- R-5 — `devops-sre` writes `tabtab.js`: row 4 (`policy.js:215`) is open to any caller once the signed single active spec's `Unlocks:` names it (`policy.js:546-548`); 0025 was refused because it was not the single active spec. If still refused, the main session applies §7 under the CEO dialog and records it in `docs/kanit/0029-teslim.md` — cost if wrong: one dialog round.
- R-6 — No `delivery-manager`: one packet, one session — cost if wrong: none.

## Scorecard (end of job)
| Measure | Value |
|---|---|
| Spec revisions | |
| Fix rounds | |
| Findings: real / noise / deferred | |
| Regressions | |
| Escaped defects | |
| Tokens used | |
