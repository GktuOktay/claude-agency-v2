# 0054 notes (evidence for the draft spec)

## Card items (as passed to the BA by the main session; card text itself not read)
- AGNCY-38: parallel worktrees share one warm local infrastructure (one compose project per machine or product); own database per worktree (`CREATE DATABASE ... TEMPLATE`) and Redis key prefix; no host port collision; shared package caches (pnpm store, NuGet global packages, cargo, go, uv); clean-up drops only the worktree's own database; G-14 part (signature read in worktrees).
- AGNCY-45: offline doubles for mail/OTP, SMS, S3/R2, payment webhook, OIDC.
- AGNCY-46: deterministic profiles `minimal` (under 1 s, base roles) and `scale` (100k+ rows, large tenant about 80k rows, İ/ı, UTC+3 day boundary, NULL and empty arrays, soft delete, stock/balance limits); no real personal data, never a copy of production; `database-engineer` checks new indexes with `EXPLAIN (ANALYZE, BUFFERS)` on `scale`.

## Deviations from the cards
| Card | Draft | Why |
|---|---|---|
| per machine or product | per product | versions differ between products; no owner for a shared one |
| `database-engineer` checks with EXPLAIN | engineer runs, `database-engineer` or `qa-engineer` reads | the unit has no shell and must not run SQL (`data-engineering/SKILL.md`, Prohibitions) |
| `agency infra` command | none | rule text only |
| MinIO | Adobe S3Mock | MinIO archived |
| 3DS simulator | signed webhook cases only | no offline tool |
| time targets | measured at first use | nothing was run |

## Existing rules extended
- `devops-sre/refs/linux-server.md:6` SRV-1 (local service in compose, loopback or no port).
- `software-architecture/refs/data-index-plan.md` DBI-4, DBI-5, DBI-8.
- `software-architecture/refs/api-realtime.md:17` RT-4 (webhook verification); not edited (0053 edits this file).
- `application-security/refs/payments.md` PAY-5, PAY-9.
- `qa-verification/refs/test-speeds.md`: not edited (0052 edits it).
- New refs are listed only in `business-analysis/refs/standards-index.md`. `harness/bin/lint.js` showed no ref list in a search for `refs/` and `standards-index`; `site-data.js` counts `SKILL.md` lines, so the two `SKILL.md` edits stay in place (same line count).

## Scout summary (2026-12-25; nothing installed or run; pages are data)
| Topic | Finding | Source |
|---|---|---|
| MinIO | repository archived 2026-04-25 | github.com/minio/minio |
| LocalStack | community repository archived 2026-03-23; token needed | github.com/localstack/localstack |
| SeaweedFS | CVE-2026-158713 (object lock) at 4.59 and below | cvefeed.io |
| R2 | S3 Object Lock API not implemented | developers.cloudflare.com/r2/api/s3/api |
| Mailpit | 1.35.1, arm64; licence not read | mailpit.axllent.org |
| Adobe S3Mock | 5.2.3, Apache-2.0, path-style only | github.com/adobe/S3Mock |
| Stripe | `GenerateSignatureHeader` public on master; presence in a pinned NuGet version not verified | stripe-dotnet source |
| iyzico | X-IYZ-SIGNATURE-V3, HMAC-SHA256; header sent only after iyzico enables it | docs.iyzico.com/en/advanced/webhook |
| mock-oauth2-server | 8.1.0, MIT; arm64 image not verified | github.com/navikt/mock-oauth2-server |
| PostgreSQL template | fails while a session is connected to the template | postgresql.org docs |

Presigned signature and expiry checking by S3Mock: treated as not verified. The scout table says "not checked", its prose says it cannot catch a wrong signature; neither was run.

Not verified: licences (Mailpit), telemetry (all), vulnerabilities (all but SeaweedFS), start times and image sizes, cache default locations (LOC-5), `--no-recreate` behaviour with a changed compose file (LOC-1).

## Sources of `local-infra.md` (moved from 7.1, spec size; read 2026-12-25)
- https://mailpit.axllent.org/docs/api-v1/
- https://github.com/adobe/S3Mock
- https://developers.cloudflare.com/r2/api/s3/api/
- https://raw.githubusercontent.com/stripe/stripe-dotnet/master/src/Stripe.net/Services/Events/EventUtility.cs
- https://docs.iyzico.com/en/advanced/webhook
- https://github.com/navikt/mock-oauth2-server
- https://www.postgresql.org/docs/current/manage-ag-templatedbs.html
- https://redis.io/docs/latest/commands/select/

## Prose moved from the spec (gate round 1)
- G-14 (card AGNCY-38): solved by spec 0022, a linked worktree counts as signed when its single active spec is also in the main checkout's `specs/active/` and signed there. Draft 0052 (7.3) changes no enforcement: it replaces the outdated `Known blocker, harness G-14` bullet of `routing.md`. Left out of 0054: any change to `harness/`, hooks or `routing.md`; a worktree that does not meet the condition stays unsigned.
- Other drafts: `test-speeds.md` (0052) and `api-realtime.md` (0053) are not touched. 0053's mock covers the client side of an API; 0054 covers the server's outside services.
- Rejected, also: Testcontainers reuse (experimental, random ports). Bogus (board B54-1; 35.6.5, MIT per scout, github.com/bchavez/Bogus).
- S3Mock limits and R2: see the scout table below.

## Drafting limits
The BA has no shell: no command of the spec was run. Size after round-1 folds: between 25,000 and 25,300 bytes (checked by pattern match; limit 25,600).
