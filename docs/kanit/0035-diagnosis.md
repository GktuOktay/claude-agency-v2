# 0035 diagnosis: DESK lines do not reach TabTab (2026-12-20)

Read-only diagnosis. Input for quick spec 0035. Line numbers are for commit `28a98bf`.

## 1. Cause

The hook fires and reads the report. The TabTab adapter sends every write except `create_issue` in a shape TabTab refuses. The refusal goes to a local store that nothing shows the CEO.

1. `harness/bin/desk/tabtab.js:134-141` (`toArguments`) builds `{<named>, positional: [...], project: "<code>"}`; `write()` adds `idempotencyKey` (line 173). Only `create_issue` is mapped to the real input (lines 172, 238-276). Spec 0017 decision Q-4 limited the mapping to that op (`docs/kanit/0017-delta.md:196,213,217`).
2. TabTab inputs are strict: zod `.strict()` (`docs/kanit/0017-delta.md:152`), and the live tool schemas say `additionalProperties: false`. `positional` and `project` are unknown keys in every write tool of section 4.
3. A refusal becomes `ERR validation_failed` (`tabtab.js:122-130,161-166`). The hook writes a `rejected/` record and a `hook.log` line and prints nothing (`harness/desk-hook.js:294-297`).
4. `tt digest` cannot show it on this backend (section 5).

## 2. Evidence

The transcripts still on disk for this project (675 subagent reports) hold three reports with a DESK block. All three exist only as a `SubagentHandback` message, and all ran on Claude Code 2.1.345.

| Report | Lines | Result |
|---|---|---|
| `business-analyst`, 2026-12-12T10:19:26.196Z | 4 `create_issue` | All arrived: AGNCY-41..44; AGNCY-41 and 42 carry 10:19:26.512Z and 10:19:26.560Z |
| `internal-auditor`, 2026-12-19T18:31:56Z | 1 `ask_question` with `recommendation=` and `source=` | No TabTab record |
| `delivery-manager`, 2026-12-19T18:32:40Z | 1 `create_delivery 0034 body=@<scratchpad file>` | No TabTab record; AGNCY has 0 deliveries |

| Candidate | Result | Why |
|---|---|---|
| Hook does not fire on this kind of stop | Refuted in general | The 12-12 report arrived within 0.4 s |
| Hook does not see a hand-back report | Refuted | Same; the hook reads `SubagentHandback` (`harness/desk-hook.js:67`) |
| Malformed DESK block | Not the cause | Both blocks parse under the hook's grammar (`desk-hook.js:77-107`) |
| Adapter sends an input TabTab refuses | Cause | Section 1 |

- `tt flush` gave `sent=0 kept=0`: the queue was empty, so the lines were not queued.
- `tt prune` giving `rejected=0` does not show that nothing was rejected. It counts the records that run deleted: 30 days or older, or over 200 (`harness/bin/tt.js:142,184-199,222`).
- `create_delivery` has no `body` field. Its text field is `releaseNotes`.

## 3. Not proven

- The code stored for the two lost lines. The agency cache directory is denied to agents, so `hook.log` and `rejected/` were not read. The CEO can look at the last lines of `hook.log` there. `ask_question ... validation_failed` confirms the cause; another code (for example `config_invalid`) means a different refusal; no `ask_question` line means the hook did not run in that session.
- `create_delivery` may have been refused before sending: `at_path_invalid`, or a path or secret inside the file (`desk-hook.js:261-278`).
- `tt doctor` (binding, token state) was not run. The guard read the combined command as a desk write and refused it.
- `harness/desk-floor.js` was not read for this file: the guard refuses Bash commands that name it. `envelopeFloor` (called at `harness/bin/tt.js:302`) may add or change fields of envelope ops; check it before mapping `request_approval` or `request_git_action`.
- No mapped call was sent. The schemas were read; server-side rules beyond them are known only from the tool descriptions.

## 4. Real TabTab inputs per op

Source: the TabTab MCP tool schemas as served to this session on 2026-12-20. The list covers all 27 ops in `harness/desk-policy.json`.

Notation: **bold** = required; `s200` = string of 1 to 200 characters; `s≤200` = may be empty; `int`, `bool`; `idem` = `idempotencyKey`, 8 to 128 printable ASCII characters. A DESK `name=value` is always a string, so integers, booleans, arrays and objects need conversion. `pos` is the positional order in `harness/desk/parity.json`.

`projectId` is a ULID for `create_issue` and any string up to 64 characters elsewhere. The ULID from `projectIdFor` (`tabtab.js:205-222`) fits both.

### 4.1 Can be mapped from the DESK words alone

| Op | Accepted fields | pos today | Proposed mapping |
|---|---|---|---|
| `create_issue` | **projectId** ULID, **title** s200, **idem**, body s≤20000, status, priority, assignee, labels[], parentId, cycleId, moduleId, moduleIds[], estimate, due, specRef s64 | title, body | Works today; unchanged |
| `ask_question` | **projectId**, **title** s200, **idem**, body s≤20000, recommendation s≤2000, source s≤200, relatedTo s80, roundId s64 `[A-Za-z0-9_.:-]`, roundTitle s200, kind (`single`, `multi`, `yesno`, `ranking`, `number`, `date`, `text`), options[] (max 6: **label** s200, pros, cons, diagram), recommended {options, yes, number, date}, spec {min, max, step, unit, minDate, maxDate} | title, body | 1 → title, 2 → body; named: body, recommendation, source, relatedTo, roundId, roundTitle. Leave `options`, `recommended`, `spec` out; without `options`, `kind` may be `yesno` or `text` |
| `create_delivery` | **projectId**, **title** s200, **idem**, releaseNotes s≤20000, repo s≤500, pr s≤200, version s≤80, ci (`passed`, `failed`, `running`, `none`), issueIds[] | title | 1 → title; `body=` → releaseNotes; named: releaseNotes, repo, pr, version, ci |
| `create_report` | **projectId**, **title** s200, **body** s≤100000, **idem**, attachments[] s300, max 20 | title, body | 1 → title, 2 or `body=` → body |
| `create_risk` | **projectId**, **title** s200, **probability** int 1-5, **impact** int 1-5, **idem**, mitigation s≤5000 | title, body | 1 → title; `probability=`, `impact=` → int; 2 or `mitigation=` → mitigation |
| `create_requirement` | **projectId**, **title** s200, **idem**, acceptance[] s500, max 30, goalId s64, objectiveIndex int | title, body | 1 → title. No `body` field: parity's second word has no target. Refuse it, or send it as one `acceptance` item |
| `create_document` | **projectId**, **title** s200, **idem**, body s≤200000, book s≤120, kind (`belge`, `mimari`, `adr`, `plan`, `rapor`, `diger`, `musteri_plani`, `teknik_plan`) | title, body | 1 → title, 2 or `body=` → body; named: book, kind |
| `comment` | **recordType** (`issue`, `question`, `decision`, `spec`), **id** s64, **text** s5000. No idem | key, body | 1 → id, 2 → text; `recordType=`, default `issue` |
| `save_work_summary` | **item** s64, **summary** s3200. No idem, no projectId | title, body | 1 → item (a record key, not a title), 2 → summary |
| `report_change_from_answer` | **id** s64, **summary** s2000, **idem**, changes[] (max 20: **type**, **ref**, **summary**, before, after) | key, body | 1 → id, 2 → summary; `changes` left out |
| `propose_document_change` | **idOrKey** s64, **body** s200000, summary s≤300, idem | key, body | 1 → idOrKey, 2 or `body=` → body; named: summary |
| `attach_penpot_link` | **recordType** (`issue`, `document`, `diagram`, `chat_message`, `question`), **recordId** s64, **url** 10 to 1000 characters, anchor `(node\|option):<id>`, idem | key, url | 1 → recordId, 2 → url; `recordType=`, default `issue`; named: anchor |
| `answer_pin` | **idOrKey** s64 (the diagram), **pinId** s64, **text** s4000, idem | key, body | Needs three words: 1 → idOrKey, 2 → text, `pinId=` required |
| `close_finding` | **specId** s64, **findingId** s64, **note** s2000, idem | key, body | 1 → findingId, 2 → note, `specId=` required. Needs the scope of the gate that opened it |
| `claim_issue` | **issue** s64, ttlSeconds int 60-3600, idem | key | 1 → issue; `ttlSeconds=` → int |
| `renew_claim` | **claimId** s64. No idem | key | 1 → claimId. This is the id `claim_issue` returned, not an issue key |
| `release_claim` | **claimId** s64, note s≤300. No idem | key | 1 → claimId; named: note |
| `ack_answers` | **upTo** int ≥ 0 only | key | 1 → upTo as int. The snapshot marks it `write: false`, so `tt` sends it through `read()` (`tt.js:294-300`, `tabtab.js:368-372`), which adds `positional`, `project` and `limit` |
| `request_approval` | **projectId**, **type** (`push`, `deploy`, `silme`), **action** s500, **impact** s2000, **reversible** bool, **evidence**[] s2000, max 50, **idem**, specId s64 | title, body | 1 → action, 2 → impact; `type=`, `reversible=`, `evidence=` required; check `envelopeFloor` first |
| `request_git_action` | **projectId**, **kind** (`push`, `merge`, `tag`, `deploy`), **idem**, branch, from, into, tag, ref (each s≤100), target (`staging`, `production`). push needs branch; merge needs from and into; tag needs tag; deploy needs target and ref | title, body | parity's words have no target. All named; check `envelopeFloor` first |

### 4.2 Need a value read from the server first

`ifRowVersion` is a required integer the unit does not normally know. The adapter would have to read the record, then write.

| Op | Accepted fields | pos today | Proposed mapping |
|---|---|---|---|
| `move_issue` | **id** s64, **ifRowVersion**, **status** (`backlog`, `blocked`, `todo`, `doing`, `review`, `done`, `canceled`), idem | key, state | 1 → id, 2 → status; version from `get_issue` |
| `update_issue` | **id**, **ifRowVersion**, **patch** {title, body, priority (`urgent`, `high`, `medium`, `low`, `none`), assignee, labels, due, startDate, estimate, specRef, cycleId, moduleId, moduleIds, paused, position}, idem | key | 1 → id; named words → patch; status is not allowed here |
| `update_delivery` | **id**, **ifRowVersion**, **patch** {title, repo, pr, ci, version, releaseNotes, issueIds, status (`planned`, `in_review`, `failed`)}, idem | key | 1 → id; named → patch; version from `list_deliveries` |
| `update_requirement` | **id**, **ifRowVersion**, **patch** {title, acceptance, goalId, objectiveIndex, deliveryId, status (`new`, `planned`, `in_progress`)}, idem | key | 1 → id; named → patch; version from `list_requirements` |
| `submit_spec` | **id**, **ifRowVersion**, idem | key, body | 1 → id; version from `get_spec`; no field for the second word |

### 4.3 Do not fit one DESK line

| Op | Accepted fields | Why |
|---|---|---|
| `record_gate_result` | **specId** s64, **versionN** int ≥ 1, **gate** (`spec-critic`, `appsec`, `architecture-board`), **status** (`passed`, `failed`), findings[] (max 50: **severity** `low`, `medium`, `high`; **text** s2000), note s2000, reportSha256, idem | The hook sends `verdict=pass\|fail`, the server wants `status=passed\|failed`. `failed` needs at least one finding. `qa-engineer`, `internal-auditor` and `quality-office` hold this op in the policy, but the `gate` enum has no value for them |
| `propose_diagram_change` | **idOrKey** s64, **body** {**nodes**[], **edges**[], steps[], mermaid, kind}, summary s≤300, idem | `body` is a JSON object; a line or text file would need parsing |

### 4.4 Ops with no TabTab counterpart

None by name: each of the 27 policy ops is also a TabTab tool. The gaps are in meaning: `record_gate_result` for the three units above, the second positional of `create_requirement` and `submit_spec`, and both positionals of `request_git_action`.

`harness/desk/parity.json` also maps some ops to `comment` (for example `submit_spec`, `close_finding`). `tabtab.js` does not use that mapping; it sends the DESK op name as the tool name (`tabtab.js:176`).

## 5. `digest`

- `digest()` calls `adapter.summary(ctx)` first (`harness/bin/tt.js:99`). In the TabTab adapter `summary()` always throws `not_supported` (`tabtab.js:455-456`). Run on 2026-12-20: `ERR not_supported -`, exit 1.
- The local `queue`, `rejected`, stale and quarantine counts (`tt.js:100-116`) need no server, but are lost with it.
- At session start this shows as `desk: digest not available (backend)` (`harness/session-start.js:115`). The working tree has an uncommitted `.claude/settings.json` change that removes the SessionStart hook; with it, not even that line appears.
- `.claude/rules/desk.md` starts `ops-steward` when the digest shows `rejected` > 0. On `tabtab` that can never happen.

## 6. The fake server

- `harness/test/fake-tabtab.js` checks input shape only for `list_projects`. Any other tool gets a success answer for any arguments, unless the test scripted a reply.
- It even reads `args.positional` and `args.project` to build the key (line 73), so it confirms the wrong shape.
- `harness/desk/tabtab-tools.snapshot.json` holds only name, write flag and input type name. A changed or wrong field cannot be seen from it.

## 7. Proposed spec text

# Spec 0035 — desk writes reach TabTab (quick)

- Status: Draft
- Tier: quick, Lane 1
- Source: lost DESK lines of 2026-12-19; `docs/kanit/0035-diagnosis.md`
- Unlocks: `harness/bin/desk/tabtab.js`, `harness/bin/tt.js`, `harness/test/fake-tabtab.js`, `harness/test/fixtures/desk/**`, `harness/test/desk.sh`, `.claude/rules/desk.md`

## Intent
Units' questions and delivery records reach the CEO through TabTab, and a line that does not arrive shows in the digest. Today every write but `create_issue` is refused and nobody is told.

## Changed behavior
- [ ] CB-1 — `ask_question <title> [body]` sends only `projectId`, `title`, `idempotencyKey` and, when given, `body`, `recommendation`, `source`, `relatedTo`. `projectId` comes from `projectIdFor`.
- [ ] CB-2 — `create_delivery <title>` sends only `projectId`, `title`, `idempotencyKey` and, when given, `releaseNotes`, `pr`, `repo`, `ci`, `version`. `body=` is accepted as `releaseNotes`; both together are refused.
- [ ] CB-3 — `create_report <title> <body>` and `create_risk <title> probability= impact= [mitigation=]` are mapped as in section 4.1; probability and impact are sent as integers 1-5.
- [ ] CB-4 — `comment <key> <text>` sends `recordType` (default `issue`), `id`, `text`; `save_work_summary <item> <summary>` sends `item`, `summary`. Neither sends `idempotencyKey`.
- [ ] CB-5 — An unknown named field, a missing required field, a value outside an enum or over a length limit is refused locally, before any request and before queueing.
- [ ] CB-6 — Any other write op, and `ack_answers`, returns `ERR not_supported` on `tabtab` without a request, so the stored code says why.
- [ ] CB-7 — On `tabtab`, `tt digest` exits 0 and prints the local `queue` and `rejected` counts and the `warn:` lines. Answers and open counts are shown as `?`, not 0.
- [ ] CB-8 — The fake server refuses unknown keys, missing required keys and wrong types for `create_issue` and the ops of CB-1 to CB-4, from a fixture copied from the live schemas.
- [ ] CB-9 — `.claude/rules/desk.md` lists the DESK ops that work on `tabtab` and their words.

## Preserved behavior
- [ ] PB-1 — `create_issue` results are unchanged.
- [ ] PB-2 — Identity, token role, binding check, secret and path scans, queue and MAC, the 2 s hook deadline and 429/409 handling are unchanged.
- [ ] PB-3 — Backend `local` behaves as before, digest included.
- [ ] PB-4 — The hook never blocks a unit and exits 0.

## Test and evidence
| Criterion | Test | Profile |
|---|---|---|
| CB-1..CB-6 | `harness/test/fixtures/desk/tabtab.test.js`: exact request body per op against the strict fake; a refusal sends no request | unit |
| CB-1 end to end | Hook case: a transcript whose only report is a `SubagentHandback` with an `ask_question` line; the fake gets one valid request | integration |
| CB-7 | Digest with one queued and two rejected records | unit |
| CB-8 | The new cases fail on the current adapter before the fix | unit |
| PB-1..PB-4 | Existing `harness/test/desk.sh` suites | regression |

## Work packets
| Task | Read | Files touched | Unit |
|---|---|---|---|
| Strict fake, red tests, mapping, digest, rule text | CB-1..CB-9, PB-1..PB-4; sections 4 to 6 | the Unlocks list | `devops-sre` |
| Review | all ids | `docs/kanit/0035-qa.md` | `qa-engineer` |

## Out of scope
- The other ops of section 4: `not_supported` until a follow-up spec.
- Answers and open questions from the server in the digest.
- The SessionStart hook and `.claude/settings.json`.
- Resending the two lost lines. The question about the 5 open LOWs of 0034 is closed: the CEO accepted them on 2026-12-20 (`docs/kanit/0034-teslim.md`).

## Open questions
- Should the digest be shown at session start again? Recommendation: yes. CB-7 makes the counts available, but only the SessionStart hook puts them in front of the main session.

## Assumptions
- Lane 1: server, token and trust boundary stay the same; only the request shape changes. Risk: the adapter carries a bearer token. Raise to lane 2 with `appsec` if review finds a boundary change.
- `comment` takes no `idempotencyKey`, so a queued comment whose first send did arrive can appear twice. Accepted as low risk.
- Existing tests that assert the `positional` shape will need changed lines. Changed lines under `harness/test/` send the PR to the CEO (`CLAUDE.md` rule 4).
- 0035 was the next free number in local specs and commit subjects on 2026-12-20.
