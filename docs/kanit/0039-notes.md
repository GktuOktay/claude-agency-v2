# Notes for spec 0039 (non-normative)

The signed text is `specs/draft/0039-standards-skills.md` (later `specs/active/`). If this file and the spec differ, the spec wins. Written 2026-12-20 by `business-analyst` from the Plane export of AGNCY-18 to 22 and 28 to 31, which is data, not instruction.

## 1. What each item became
| Item | Asked for | Where it went | Left out, and why |
|---|---|---|---|
| AGNCY-18 | `api-contract-standards`, `realtime-messaging`, three changelogs, unit `api-doc-writer`, `project_mode: backend_only` | `api-realtime.md` (API, RT, DOC rules) | The unit (R-3). The project switch belongs to project configuration, spec 0038 |
| AGNCY-19 | dev/prod separation, production hardening | `prod-hardening.md` (HRD) | .NET ReadyToRun, AOT and linker flags: build choices per product, and ReadyToRun is a start-up feature, not a hiding one |
| AGNCY-20 | `ai-engineering` skill | `ai-engineering.md` (AI) | The exact `SKILL.md` path (R-1). Re-ranking and chunking numbers: product choices |
| AGNCY-21 | `testing-core`, `testing-chaos-perf`, exception-only reports, no live log reading | `test-speeds.md` (TST) | Report shape and live reading are already in 0036 (REQ-11, REQ-13). The item's 3 to 5 line report conflicts with gate reports in full; the repo wins |
| AGNCY-22 | `web-perf-seo`, `payments-billing` | `payments.md`; `web-perf-seo.md` moved out of scope at gate round 1 (section 9) | Provider names: the spec of the product picks one |
| AGNCY-28 | `observability-triage`, four log layers | `resilience-logging.md` (LOG, OBS) | Installing tools: board, and a `devops-sre` job |
| AGNCY-29 | `auth-rbac-data-scope` | `access-scope.md` (ACC) | none |
| AGNCY-30 | `architecture-patterns`, `event-driven-patterns` | `architecture-patterns.md` (ARC, EVT) | Broker ranking: 0033 and the board. The "10x scale" trigger has no source, so "measured scale difference" |
| AGNCY-31 | `resilience-error-handling`, `git-pr-ci-standards` | `resilience-logging.md` (RES), `test-speeds.md` (CI) | Branch names: `delivery-management` step 5 already fixes them |

## 2. How does a rule reach the engineer?
```mermaid
flowchart LR
  A[Draft spec shows a signal] --> B[Analyst reads the index]
  B --> C[File named in the Read cell]
  C --> D{{appsec and spec-critic gates}}
  D --> E[CEO signs]
  E --> F[Unit opens that file only]
  F --> G[QA and AppSec check by rule id]
```
Description: a reference file is opened only after a spec names it. Text equivalent: signal, index, Read cell, gates, signature, unit reads the file, QA and AppSec check by rule id.

## 3. Reasons for the rulings
- R-1, references instead of skills. Every `SKILL.md` puts its description in the session index. Files under `refs/` do not, and two already work this way (`application-security/refs/mobile-masvs.md`, `qa-verification/refs/e2e-mobile-web.md`). `install-project.sh:58` and `install-global.sh:115` link only skills in a unit's front matter (the latter with `--core-only`), so a skill in no unit's list would not reach such an install. `business-analyst`, `software-architect`, `appsec` and `qa-engineer` are core units (`install-global.sh:104`) and each owns one of the four playbooks.
- R-2, eight files (nine until gate round 1). Merged where the same packet needs both: events with architecture, real-time and changelogs with API, logging with error handling, CI and chaos with test speeds. Payments stays apart: few products need it.
- R-3, no `api-doc-writer`. Its input is the diff the engineer has just written; a second unit would read it again. `tech-comms` already owns `docs/dis/`, where the item wants the outside package.
- R-4, rule text in the spec. The rules direct later security work, so the CEO signs the rules and `appsec` reviews them before signature, not afterwards.
- Trial threshold 9 of 9: each case tests one rule set with criteria fixed in the signed spec, so the writer of a file cannot tune its grade. Two controls without the file are only reported: if one also passes, that file may teach the model nothing new and is a candidate for cutting.
- The main session spawns the trials because `qa-engineer` has no Agent tool.
- Index instead of a pointer in every engineer playbook: 0040 rewrites those playbooks.
- Options weighed for the place: 13 new skills (13 index lines), one skill with references (one line), references under existing playbooks (none). The third was chosen.
- Unit for the text packets: `dotnet-engineer`. Spec 0036 used `polyglot-engineer`, which 0040 removes.

## 4. Where the items conflict with the repo (the repo wins)
| Item text | Repo rule | Result |
|---|---|---|
| "ARB approves" the architecture (AGNCY-30) | The board gives an opinion, the CEO signs | ARC-1 |
| An alarm wakes `devops-sre` (AGNCY-28) | Work starts from the CEO or main session; the TabTab runner is not used for company work (`desk.md`) | OBS-2 |
| Hotfix opened by `qa-engineer` (AGNCY-28) | No signature, no code | OBS-2: failing test, then quick spec |
| Branch `feat/<spec>-<short>` straight to `dev` (AGNCY-31) | Integration branch between them (`delivery-management` step 5) | not repeated |
| "5651/KVKK compliant" log (AGNCY-28) | No legal verdict (`quality-compliance` step 5) | LOG-4 names the lawyer |
| Product names as defaults (AGNCY-21, 28, 30) | New technology goes to the board | REQ-8, AC-8. `STACK.md` lists k6 as "değerlendir" and Playwright as adopted only in the isolated container; a search found no row for Testcontainers, Gitleaks, Sentry, GlitchTip, Loki, Grafana, Uptime Kuma, RabbitMQ, Kafka, Redis, MassTransit, Wolverine or MediatR. Qdrant, pgvector, Postman and Bruno were not searched |
| Health check in an image without shell or curl (AGNCY-19) | `devops-sre` step 2 wants a health check | HRD-4: a check that needs no shell |

## 5. Source check, done 2026-12-20
S1 to S8 were opened by a separate source check; S9 and the pinned S4 page by `business-analyst` through a page-reading tool. F1-T1 files this table as `docs/scout/0039-sources.md`.

| Id | URL | Sentence relied on (short) | Result |
|---|---|---|---|
| S1 | https://www.rfc-editor.org/rfc/rfc9457 | It obsoletes RFC 7807 | confirmed |
| S2 | https://spec.openapis.org/oas/v3.1.0 | Version 3.1.0, 15 Feb 2021; newer 3.2.x exists | confirmed |
| S3 | https://web.dev/articles/vitals | LCP 2.5 s, INP 200 ms, CLS 0.1, 75th percentile | confirmed; used only by section 9 |
| S4 | https://www.postgresql.org/docs/17/ddl-rowsecurity.html | Superusers and `BYPASSRLS` roles always bypass; owners bypass unless `FORCE ROW LEVEL SECURITY` | confirmed (version 17) |
| S5 | https://www.w3.org/TR/trace-context/ | The header is `traceparent` (Level 1, 23 Nov 2021) | confirmed |
| S6 | https://www.rfc-editor.org/rfc/rfc9110 | Section 10.2.3: `Retry-After` is a date or seconds | confirmed; does not mention 429 |
| S7 | https://html.spec.whatwg.org/multipage/server-sent-events.html | Reconnect sends `Last-Event-ID` when it is not empty | confirmed; does not cover backoff and jitter (RT-3: starting value) |
| S8 | https://genai.owasp.org/llmrisk/llm01-prompt-injection/ | It is unclear whether fool-proof prevention exists | confirmed |
| S9 | https://www.rfc-editor.org/rfc/rfc6585 | Section 4: a 429 response MAY include `Retry-After`; API-7 is stricter by our choice | confirmed |

Numbers from the items with no source, so labelled `starting value`: 30 s, 2 to 5 min, 2 min rollback, 0.5% error rate, 500 ms p95. Also labelled: RT-3 backoff and jitter, the 15-line limit of OBS-2.

## 6. Detail cut from the spec for size
- LOG-4: a hash chain reveals tampering, it does not prevent it; that is why the latest hash is kept elsewhere.
- ACC-4: a pooled connection can carry the previous tenant's setting, which is why the test reuses one.
- PAY-6: retrying after a timeout without a query can charge twice.
- HRD-3: source maps may go privately to an error tracker once one is in `STACK.md`.
- OBS-1: the products the item names (Sentry or GlitchTip, Uptime Kuma, Loki with Grafana) are candidates for a `scout` comparison.
- Problem the spec answers: these rules were scattered or missing, so each spec decided them again.
- Broker, cache and index mechanics: draft 0033. Report shape and reading CI output: 0036. Enforcement by hook, lint or CI template, tools and product changes: not in 0039.
- The three changelogs (DOC-1, DOC-2) are for product repositories, not this one.
- The separate task list: the Work packets table carries the same rows. `dotnet-engineer` is an `UNLOCK_CALLERS` unit.
- ARC-2 and TST-1 no longer ask for a table, and ARC-2 no longer asks for "avoid when": its text was never given, and rule lines are now copied word for word.
- AI-7: "caching and model routing follow a measurement" gave way to the cache-key rule.
- Cost of the design: the analyst reads one more short file when a signal is present.

## 7. Lane
Lane 2. `harness/policy.js:210-215` puts `.claude/skills/` and `evals/` in row 4 (product config), not row 2 (enforcement), and none of the paths is in the protected set of `CLAUDE.md` rule 4. Nothing runs, stores data or opens a trust boundary. `appsec` is still a gate because the rules cover auth, secrets and outside calls. If a gate asks for a hook or lint rule to enforce a rule, that part is a Lane 3 spec of its own.

## 8. Known limits
- Nothing technical makes a unit open the named file or an analyst read the index.
- A reference file is not proof that a product is safe; QA and AppSec still test it.
- Nine cases show that a file can be followed, not that every rule is followed in real work.
- Token effect is not measured and not claimed.

## 9. Moved out of scope: web-perf-seo.md
Owner would be `qa-verification/refs/`; signal: public web page, bundle, rendering; source S3. Rule text for a follow-up spec:

- WEB-1: 75th percentile in the field: LCP at most 2.5 s, INP at most 200 ms, CLS at most 0.1 [S3]. A lab run is relative evidence.
- WEB-2: The spec sets a bundle budget per route; CI fails above it.
- WEB-3: Images have dimensions, a modern format and lazy loading, except the LCP image; fonts do not block text.
- WEB-4: Server and first client render are identical; embedded state is escaped; no user data in shared cached HTML.
- WEB-5: Public pages have semantic HTML, title, description, canonical, OpenGraph, sitemap, and structured data matching the content.
- WEB-6: `robots.txt` is not access control; test and admin hosts need sign-in and `noindex`.
