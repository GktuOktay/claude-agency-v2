# 0054 architecture board, round 1 (2026-12-25, head: draft)

Verdict: pass, CONDITIONAL APPROVE (fold B54-1 to B54-3 before signature). Nothing was run; tool facts are the scout's (2026-12-25).

| Tool | Decision | Alternatives, exit cost, condition |
|---|---|---|
| Mailpit 1.35.1 | TRIAL | or a fake behind the mail interface; exit cheap (test reads only). SMTP senders only (B54-5); licence before first use |
| Adobe S3Mock 5.2.3 | TRIAL | or MinIO/LocalStack (archived), SeaweedFS (CVE), a fake (no presigned HTTP); exit cheap (S3 API). B54-6 |
| mock-oauth2-server 8.1.0 | TRIAL | the only droppable double: not a default; only for an external-OIDC redirect flow. Or Keycloak (heavy), test handler (API only); exit cheap |
| Bogus 35.6.5 | REJECT | a fixed name list does it (B54-1) |

- Keep the SMS fake and test-signed webhooks: no tool, nothing to drop. Mail, S3 doubles each cover what a fake cannot (SMTP, presigned HTTP).
- One warm compose project per product: agreed. Testcontainers per run gives the running app no database and needs a Docker socket where tests run; not adopted, not banned.
- Database per worktree with TEMPLATE: agreed. Schema per worktree bakes schema names into EF Core migrations and shares extensions (board's knowledge, not verified).
- Seed rules belong here: LOC-3 hashes seed files and builds the template with `minimal`; same delivery, 7 criteria.
- STACK: rows fit the five columns; `değerlendir` is right; no clash with a row or ADR 0001-0011. No new ADR (dev and test tools, cheap to replace); ADR due at `benimse`. No file edited but this one.
- To the CEO (new technology): three tools on trial, Bogus refused.

## Open findings
- B54-1 MEDIUM: Bogus is a dependency for a list of names, runs in .NET beside `generate_series`, and its `tr` quality is not verified. Fix: in LOC-10 replace "Bogus only for Turkish names, pinned version, with `UseSeed` and `UseDateTimeReference`" with "Turkish names come from a short fixed list in the seed code, picked by row index, with no data-generator library". Delete the Bogus source line and STACK row. AC-4: remove `|Bogus`, "prints 3 rows"; AC-5: "3 added"; §1-§13 "four STACK rows"/"up to four tools" become three.
- B54-2 MEDIUM: LOC-9 "version or digest" is looser than SRV-1 "tag and digest". Fix: "Each tool is pinned by tag and digest (SRV-1)." check LOC-9: "has a tag and digest".
- B54-3 MEDIUM: LOC-1 reads as requiring Redis in every product, and does not place the doubles (in a per-worktree compose file they collide on ports). Fix: replace "database and Redis live in their own compose file" with "the database, Redis where the product uses it, and its doubles live in their own compose file". check LOC-2: "report different database names and, where Redis is used, prefixes".
- B54-4 LOW: §6 omits two real alternatives. Add rows: "Test database | warm shared server | Testcontainers per run (no database for the running app; needs a Docker socket)" and "Worktree separation | database cloned from a template | schema per worktree (schema names in migrations, shared extensions)".
- B54-5 LOW: Mailpit does not receive another provider's HTTP mail API. Fix, LOC-8 mail line, append: "A product that sends mail through a provider's HTTP API uses a fake behind its own interface, as for SMS."
- B54-6 LOW: scout says S3Mock has no bucket CORS operations; a browser presigned upload from React is not verified. Fix, LOC-8 S3 line, after "not verified on it." add: "Browser CORS is confirmed at first use."
- B54-7 LOW: LOC-3 lets a half-built template keep the final name and be cloned. Fix: replace "it is built once, then set" with "it is built under a temporary name, renamed to `<tpl>` only after migration and seed succeed, then set".
- B54-8 INFO: STACK.md has no PostgreSQL or Redis row, though these rules assume them. Not this delivery; record at the next STACK change with CEO knowledge.
