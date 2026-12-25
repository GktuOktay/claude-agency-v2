# Reference: standards index (on demand)

Read this when a draft spec touches a signal in the table below. It lists the cross-stack reference files, the signal that calls for each and the files each one cites. If a reference file and `CLAUDE.md`, `.claude/rules/` or a signed spec disagree, the latter wins (REQ-6).

| Path under `.claude/skills/` | Signal in the spec | Cites |
|---|---|---|
| `software-architecture/refs/architecture-patterns.md` | new system, module boundary, event, queue | none |
| `software-architecture/refs/api-realtime.md` | endpoint change, upload, live update, webhook | RES-1, EVT-2 |
| `software-architecture/refs/ai-engineering.md` | model call, RAG | none |
| `software-architecture/refs/resilience-logging.md` | outbound call, error format, log, alarm | HRD-9 |
| `application-security/refs/access-scope.md` | login, role, tenant, sensitive field | none |
| `application-security/refs/prod-hardening.md` | server deploy, encrypted field | ACC-10 |
| `application-security/refs/payments.md` | payment, refund | API-5, RT-4, EVT-2 |
| `qa-verification/refs/test-speeds.md` | CI, load, concurrency or rollback criterion | ACC-3 |
| `software-architecture/refs/data-core.md` | new or changed table, migration, transaction | ACC-4, DBS-3 |
| `software-architecture/refs/data-index-plan.md` | new or changed table, index or migration; query over more than 100,000 rows (starting value); reported slow query | API-6, ACC-4, SRV-1 |
| `software-architecture/refs/cache-queue.md` | cache, queue, broker, stream, or a question where one would help | EVT-1 to 3, EVT-5, ACC-4, ACC-5 |
| `software-architecture/refs/data-scaling-search.md` | replica, partition, backup, search, analytics, vectors | AI-8, ACC-4, ACC-5, DBC-5 |
| `devops-sre/refs/release-steps.md` | release to a server | TST-6, HRD-1, DBS-3 |
| `devops-sre/refs/linux-server.md` | server setup, local service | HRD-5, HRD-9 |
| `devops-sre/refs/local-infra.md` | parallel worktrees; mail, SMS, S3/R2, payment webhook or OIDC in development or test; table expected above 100,000 rows (starting value) | RT-4, PAY-5, DBI-4, DBI-5, SRV-1 |
| `software-architecture/refs/ui-frameworks.md` | new web front end; Next.js, Astro, Tailwind, shadcn/ui, Material | ACC-3, ACC-7, ACC-10 |
| `product-design/refs/design-systems.md` | tokens, shared components | none |
| `qa-verification/refs/e2e-mobile-web.md` | mobile flow, offline, slow network, rotation, low power | API-5 |
| `qa-verification/refs/web-perf-seo.md` | public web page, bundle, rendering | none |

Cites: ids held in other files, followed to the end. Rule ids and the file holding each: ARC, EVT in `architecture-patterns.md`; API, RT, DOC in `api-realtime.md`; AI in `ai-engineering.md`; RES, LOG, OBS in `resilience-logging.md`; ACC in `access-scope.md`; HRD in `prod-hardening.md`; PAY in `payments.md`; TST, CI in `test-speeds.md`; DBC in `data-core.md`; DBI in `data-index-plan.md`; CQ, ADV in `cache-queue.md`; DBS in `data-scaling-search.md`; REL in `release-steps.md`; SRV in `linux-server.md`; UI in `ui-frameworks.md`; DSG in `design-systems.md`; MOB in `e2e-mobile-web.md`; WEB in `web-perf-seo.md`; LOC in `local-infra.md`.

## How the business analyst uses it
- REQ-2: When a draft spec touches a signal of the table, name in the Read cell of each packet every matching file, plus each file holding an id that a chosen rule cites (Cites column). None is dropped to save reading.
- REQ-3: A unit opens only the reference files its brief or playbook names and those holding an id they cite.
- REQ-4: If a named file cannot be opened, the unit stops and reports it.
- REQ-5: Where a spec departs from a rule, it names the rule id and the reason. A departure from an `ACC`, `HRD`, `PAY`, `LOG`, `AI`, `API`, `RT`, `RES`, `CI`, `DBC`, `DBI`, `DBS`, `CQ`, `ADV`, `REL` or `SRV` rule, from UI-2, WEB-4, WEB-6 or the host clause of WEB-5, from LOC-4, LOC-6, LOC-7 or LOC-13, or from the SVG and Lottie limits of `visual-assets` needs the `appsec` gate, so the spec is Lane 2 or higher. DBI-5, the agent clauses of DBS-3 (the key never held by an agent, agents get only time and row counts), REL-1, REL-2, REL-4, LOC-4, the never-a-copy-of-production clause of LOC-13 and the production clause of WEB-5 allow no departure; a draft that departs from one of these fails its gate.
- REQ-6: If a reference file and `CLAUDE.md`, `.claude/rules/` or a signed spec disagree, the latter wins.

A number or version in a reference file carries a confirmed source or the label `starting value` (REQ-7). A reference file adopts no tool; a product not adopted in `STACK.md` goes to the Architecture board (REQ-8).
