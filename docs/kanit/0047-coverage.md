# 0047 — coverage check of AGNCY-18, 19, 20, 21, 28 (2026-12-23)

Not a spec. Status: C = covered, P = partial, D = deliberately different. No bullet is wholly missing. Totals (55 bullets): C 33, D 14, P 8.

Short names: `api` = `.claude/skills/software-architecture/refs/api-realtime.md`; `ai` = `.../software-architecture/refs/ai-engineering.md`; `res` = `.../software-architecture/refs/resilience-logging.md`; `hrd` = `.claude/skills/application-security/refs/prod-hardening.md`; `tst` = `.claude/skills/qa-verification/refs/test-speeds.md`; `notes` = `docs/kanit/0039-notes.md`.

## How the rules are loaded (applies to every C below)

| File | Playbook that points to it |
|---|---|
| api, ai, res | `software-architecture/SKILL.md:16` |
| hrd | `application-security/SKILL.md:16` |
| tst | `qa-verification/SKILL.md:17` |
| all (index) | `business-analysis/SKILL.md:16` |

No engineer playbook and not `devops-sre` names any of these files. They reach them only when the analyst puts the path in the packet's Read cell and the brief carries it (`standards-index.md` REQ-2, REQ-3). `qa-engineer` gets `res` and `hrd`, and `appsec` gets `res`, only the same way. Lane 1 quick specs may omit Work packets (`templates/spec-hizli.md:5`), so the rules may not reach a lane 1 engineer. `notes` section 8 records "Nothing technical makes a unit open". C means a rule exists and has this route, not that it is enforced.

## Questions

**(a) Did 0038 deliver `project_mode: backend_only`? No.** A grep of `specs/done/0038-budget-brake.md` for `project_mode|backend_only|backend-only|frontend|units_off|disabled|changelog|api-doc` found nothing; REQ-1 to REQ-10 cover the brake, model floor, usage report, closing audit and pre-checks. `notes` line 8 ("belongs to ... spec 0038") is therefore wrong. The nearest existing effect is `units: { disable: [...] }` in `.agency/project.yml` (schema `harness/bin/agency-config.js:289`, applied at 375-377; this repo uses it at `.agency/project.yml:11`). Frontend units are not core units (`harness/agency-floor.js:14`), so they can be disabled. No hook that enforces the list when an agent starts was found; runtime effect and token saving are **not verified**.

**(b) Internal API writer or the three changelogs?** No `api-doc-writer` in `.claude/agents/` (also `docs/kanit/0040-notes.md:75`); decided in `notes` R-3. The changelog job exists only as rules DOC-1 to DOC-3 in `api` (lines 19-21), meant for product repositories (`notes` line 77). A grep for `changelog|OpenAPI|docs/dis|handoff` in the delivery-management, technical-communication, marketing-brand, dotnet, python, react, polyglot and qa playbooks found no changelog duty; `technical-communication` only limits writing to `docs/dis/`. `templates/handoffs.md:57` and `templates/issue.md:27` ask for one generic "changelog line", not these files.

## AGNCY-18

| Id | Bullet | St | Evidence |
|---|---|---|---|
| 18.0 | Two named skills | D | `notes` R-1: references, not skills |
| 18.1 | OpenAPI 3.1, contract-first | C | API-1 "is agreed before code" |
| 18.2 | gRPC `.proto` | C | API-1 "or `.proto`" |
| 18.3 | RFC 7807 errors | D | API-3 "RFC 9457, successor of RFC 7807"; `notes` S1 |
| 18.4 | `/api/v1/` | C | API-4 "major version is in the path" |
| 18.5 | Idempotency-Key | C | API-5 "requires `Idempotency-Key`" (retryable writes, payments, orders) |
| 18.6 | Keyset pagination | C | API-6 "use keyset pagination" |
| 18.7 | Rate limiting | C | API-7 "Rate limits per identity and IP" |
| 18.8 | `X-Request-Id` | C | API-7 "checked or generated, returned and logged" |
| 18.9 | SSE | C | RT-1 to RT-3 "polling, SSE, WebSocket/SignalR" |
| 18.10 | WebSocket/SignalR | C | RT-2 "authenticated at connect" |
| 18.11 | Webhook HMAC, timestamp, backoff | P | RT-4, RT-5 give HMAC, timestamp, "retried within bounds". Absent: backoff for webhook delivery (only general RES-4 in `res`, not cited by `api`) |
| 18.12 | Reconnect, catch-up | C | RT-3 "catch up from the last event id" |
| 18.13 | Redis backplane | D | RT-1 "backplane: board decision"; `notes` line 49 |
| 18.14 | Fields per endpoint | C | API-2 "summary, description, tags, auth scheme" |
| 18.15 | `backend.md` | P | DOC-2 exists. Absent: a route for internal-only work. `api` loads on "endpoint change, upload, live update, webhook", so a migration, refactor or performance change never loads it |
| 18.16 | `frontend.md` | P | Same as 18.15: component, state, theme, bundle work matches no signal |
| 18.17 | `api-handoff.md` | C | DOC-1 "old, new, breaking or not, example" |
| 18.18 | `api-doc-writer` | D | `notes` R-3 |
| 18.19 | Backend-only mode | P | DOC-3 has the package, CEO approval, and a "text request collection" instead of Postman/Bruno; `units.disable` can switch units off. Absent: a mode or profile that does both; `tech-comms` playbook does not name DOC-3; TabTab customer view |

Verdict: **missing:** 18.11 backoff, 18.15 and 18.16 reach, 18.19 mode.

## AGNCY-19

| Id | Bullet | St | Evidence |
|---|---|---|---|
| 19.0 | Hard to understand even with server access | D | HRD-7 "Hiding is never the only mitigation" |
| 19.1 | No Swagger, debugger, metrics routes | P | HRD-1 bans them "on a public route". Absent: the item says never mounted; private routes stay allowed |
| 19.2 | Version headers removed | C | HRD-2 "version headers are removed" |
| 19.3 | No internals in errors | C | RES-1 "no stack trace, query, table, column" |
| 19.4 | Source maps, obfuscation | D | HRD-3 "Obfuscation is optional and protects nothing" |
| 19.5 | Distroless/scratch | C | HRD-4 "Image without shell where the runtime allows" |
| 19.6 | Non-root | C | HRD-4; `devops-sre/SKILL.md:20` "non-root user" |
| 19.7 | Read-only root | C | HRD-4 "read-only root" |
| 19.8 | Strip symbols | C | HRD-4 "debug symbols stripped"; compiler flags left out (`notes` line 9) |
| 19.9 | No `.env` or baked secret | C | HRD-5 "injected at run time" |
| 19.10 | Mask PII and tokens | C | LOG-2 "allow-listed fields only (never a secret" |
| 19.11 | Field-level encryption | C | HRD-6 "encrypted in the application" |

Verdict: **missing:** 19.1 (minor; closes if the CEO accepts HRD-1 as written).

## AGNCY-20

| Id | Bullet | St | Evidence |
|---|---|---|---|
| 20.0 | Shared, no unit; unit only at 3 projects | D | `notes` R-1. Threshold: `talent-capacity/SKILL.md:27` proposes hiring at "at least 3 specs", not projects. All engineers reach `ai` only by Read cell |
| 20.1 | Structured output | C | AI-2 "validated against a schema" |
| 20.2 | Eval gate | C | AI-3 "no release without a pass" |
| 20.3 | Injection, masking, least privilege | C | AI-4 "tools are allow-listed"; AI-5 |
| 20.4 | Caching, routing, SSE, budgets | D | AI-7 has budget, limit, cache key; routing dropped (`notes` line 80) |
| 20.5 | RAG | D | AI-8 filters and cites; chunking and re-ranking are "product choices" (`notes` line 10), vector store to the board. Hybrid search is not named |

Verdict: **can be closed.**

## AGNCY-21

| Id | Bullet | St | Evidence |
|---|---|---|---|
| 21.1 | Speed 1 | C | TST-1 "under 30 s"; `check --fast` in routing.md |
| 21.2 | Speed 2 | C | TST-1, CI-1 "secret (with history), dependency and image scans" |
| 21.3 | Speed 3 | P | TST-1, TST-6 give concurrency, load, fuzz, mutation, failure injection, rollback. Absent: soak, monkey, property-based; no recorded decision |
| 21.4 | Two skills | D | `notes` R-2 |
| 21.5 | "10-layer" strategy | C | TST-2 "spec selects speed 3 layers" (the title is not a rule) |
| 21.6 | Exception-only reporting | D | 0036 REQ-11 (`qa-verification/SKILL.md:42`); `notes` line 11 |
| 21.7 | 3-5 line report | D | `notes` line 11: gate reports stay in full |
| 21.8 | No live reading | C | 0036 REQ-13; `terse-mode.md` "do not poll or follow live" |

Verdict: **missing:** 21.3 soak, monkey, property-based.

## AGNCY-28

| Id | Bullet | St | Evidence |
|---|---|---|---|
| 28.1 | `observability-triage`, no live-support | D | `notes` R-1: rules OBS in `res` |
| 28.2 | Detection with no model | C | OBS-1 "Detection uses no model"; products to the board |
| 28.3 | Alarm wakes `devops-sre` | D | OBS-2 "No alarm starts an agent"; `notes` lines 45-46 |
| 28.4 | Error log | C | LOG-1 "error (engineering)" |
| 28.5 | Service log | C | LOG-1 "service (operations)" |
| 28.6 | Activity log | P | LOG-3 "actor, time, old and new value", tenant from session. Absent: which page, action or object |
| 28.7 | Forensic record | P | LOG-4 gives append-only, hash chain, UTC, encryption, lawyer. Absent: session id and result fields; verified IP is only in HRD-9, not cited |
| 28.8 | Redaction, JSON, no DEBUG, rotation | C | LOG-2 "debug off in production, rotation" |
| 28.9 | Masked narrow access, untrusted logs | C | LOG-5 "denied by default" (`access-scope.md` not read for the 403 wording) |

Verdict: **missing:** 28.6 page/action, 28.7 session id and result.

## What is really left

| # | Gap | Smallest close | Files | Signature-gated |
|---|---|---|---|---|
| L1 | 18.15, 18.16 | Extend the brief's End line: in a product repo, add the DOC-2 line (and DOC-1 on an API change) | `templates/handoffs.md` | No |
| L2 | 18.19 | A profile that disables frontend units; one line telling `tech-comms` to follow DOC-3. No new unit or key | `profiles/backend-only.yml` (new), `.claude/skills/technical-communication/SKILL.md` | Yes, both |
| L3 | 18.11 | RT-5: add "with backoff" | `api` | Yes |
| L4 | 28.6, 28.7 | LOG-3: add page/action; LOG-4: add session id, result, verified IP | `res` | Yes |
| L5 | 21.3 | TST-1: add soak and property-based (monkey falls under fuzz) | `tst` | Yes |
| L6 | 19.1 | Recommendation: accept as is, since monitoring needs a private metrics route. Otherwise tighten HRD-1 | none, or `hrd` | No / Yes |

L2 to L5 fit one small spec. Optional, no bullet asks for it: a pointer in `devops-sre/SKILL.md` to `res` and `hrd` for release jobs without a spec (signature-gated). Not checked: whether the profile schema needs more keys for L2, and whether any lint or eval pins the lines L1 to L5 change.
