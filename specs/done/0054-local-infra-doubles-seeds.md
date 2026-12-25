# Spec 0054 — local infrastructure for parallel worktrees, offline doubles, seed data

- Status: Draft
- Tier: full, Lane 2
- Previous spec: none.
- Self-critique: done
- Unlocks: `.claude/skills/devops-sre/refs/local-infra.md`, `.claude/skills/devops-sre/SKILL.md`, `.claude/skills/data-engineering/SKILL.md`, `.claude/skills/devops-sre/refs/linux-server.md`, `.claude/skills/software-architecture/refs/data-index-plan.md`, `.claude/skills/application-security/refs/payments.md`, `.claude/skills/business-analysis/refs/standards-index.md`, `.claude/skills/business-analysis/SKILL.md`, `.claude/skills/delivery-management/SKILL.md`

## Summary
Problem: in product repositories parallel worktrees fight over ports and data or each start their own containers; tests depend on outside services; query plans are read on a few rows.

Change (Plane AGNCY-38, AGNCY-45, AGNCY-46): one new reference file, `local-infra.md`, with 14 numbered rules and their checks, and pointers to it.
1. One warm compose project per product on a machine. Each worktree gets its own database (cloned from a template) and Redis key prefix. Clean-up drops only its own.
2. Offline doubles: Mailpit (mail, OTP), a fake behind the product's interface (SMS), Adobe S3Mock (S3/R2), webhooks signed in test code (payment), `mock-oauth2-server` only for an external OIDC redirect flow.
3. Two deterministic seed profiles: `minimal` and `scale`, synthetic data only.

Each part applies only when its condition holds: parallel worktrees; the product uses that service; a table expected above about 100,000 rows.

Delivery here: text only (one new reference, pointers in 8 files, three STACK rows).

Not as the cards say: see `docs/kanit/0054-notes.md` (no `agency infra`, no MinIO, no 3DS simulator).

Risk: no tool or command was run; licence, telemetry and vulnerabilities are not all verified; one worktree can exhaust the shared server's connections; S3Mock proves neither signature or expiry refusal nor R2 behaviour.

For the CEO: Lane 2, no `harness/` change. Signing also accepts that a worktree's clean-up, which removes its own local, rebuildable database and Redis keys, is not the "permanent deletion" of rule 4 (Q-1).

## 1. Intent
CEO (three Plane cards): parallel work must not multiply infrastructure or collide; tests run without outside services; performance is judged on data like real load, never on real data.

## 2. Market summary (Product)
Ready-made tools cover mail, S3 and OIDC; SMS and payment need none (`docs/kanit/0054-notes.md`).

## 3. Requirements (EARS)
- REQ-1 — While a product runs parallel worktrees, the system shall share one warm local infrastructure between them.
- REQ-2 — The system shall give each worktree data that no other worktree reads or writes by name.
- REQ-3 — When a worktree is cleaned up, the system shall remove only that worktree's data.
- REQ-4 — Where a product uses mail, SMS, S3/R2, a payment webhook or OIDC, the system shall let its tests run without the outside service.
- REQ-5 — Outside development and CI, the system shall refuse to use a double.
- REQ-6 — Where a product has seeds, the system shall produce the same rows from the same code.
- REQ-7 — Where a table is expected above about 100,000 rows, the system shall judge new indexes on a synthetic set of that size.
- REQ-8 — The system shall hold no real personal data in a seed or a double.

## 4. User experience
None: no screen in this job.

## 5. Acceptance criteria
Run from the repository root. The runner writes out `<scratch>`, `<head>`, `<spec>` (the path this file has on `<head>`) and `<base>` (`git merge-base origin/dev <head>`, computed when the criterion runs).

- [ ] AC-1 — `sed -n '/^.\{3\}markdown$/,/^.\{3\}$/p' <spec> | sed '1d;$d' | diff - .claude/skills/devops-sre/refs/local-infra.md` prints nothing and exits 0.
- [ ] AC-2 — After `sed -n '/^.\{3\}text$/,/^.\{3\}$/p' <spec> | sed '1d;$d' > <scratch>/p.txt`, run in `.claude/skills`: `grep -cFf <scratch>/p.txt devops-sre/SKILL.md data-engineering/SKILL.md devops-sre/refs/linux-server.md software-architecture/refs/data-index-plan.md application-security/refs/payments.md business-analysis/refs/standards-index.md business-analysis/SKILL.md delivery-management/SKILL.md` prints the counts 1, 1, 1, 1, 1, 3, 1, 1 in that order, and `grep -oFf <scratch>/p.txt business-analysis/refs/standards-index.md | wc -l` prints 4.
- [ ] AC-3 — `git diff --numstat <base> <head> -- .claude/skills` shows, as added and deleted: `local-infra.md` all added, 0 deleted; `devops-sre/SKILL.md`, `data-engineering/SKILL.md`, `linux-server.md`, `business-analysis/SKILL.md`, `delivery-management/SKILL.md` 1 and 1; `data-index-plan.md`, `payments.md` 1 and 0; `standards-index.md` 3 and 2; no other file.
- [ ] AC-4 — `grep -E '^\| (Mailpit|Adobe S3Mock|mock-oauth2-server) \| değerlendir \|.*zafiyet taraması yapılmadı' docs/architecture/STACK.md` on the head prints 3 rows, each name once.
- [ ] AC-5 — `git diff --numstat <base> <head> -- docs/architecture/STACK.md` shows 3 added, 0 deleted: the CEO's uncommitted row is not in the delivery.
- [ ] AC-6 — `git diff --name-only <base> <head>` lists no file outside the files of the work packets, `specs/active/0054-local-infra-doubles-seeds.md`, `specs/done/0054-local-infra-doubles-seeds.md`, `plans/0054-plan.md` and files in `docs/kanit/` whose name starts `0054-`.
- [ ] AC-7 — `node harness/bin/lint.js` exits 0, `node harness/bin/site-data.js --check` prints `site map data is current`, and `harness/bin/check` ends `CHECK GREEN (full)`.

## 6. Architecture and technology decision

### How does a worktree get its own data from shared services?
```mermaid
flowchart LR
  T[Template per schema hash] --> D[Own database]
  W[Worktree key] --> D
  W --> R[Own Redis prefix]
  D --> C[Clean-up: own only]
  R --> C
```
Text: clone the template to `wt_<key>`; prefix Redis with `<key>:`; clean-up removes those two.

| Question | Chosen | Rejected |
|---|---|---|
| Sharing | one compose project per product | per machine (version conflicts); per worktree with port offsets (the card rejects it) |
| Test database | warm shared server | Testcontainers per run (no database for the running app; needs a Docker socket) |
| Worktree separation | database cloned from a template | schema per worktree (schema names in migrations, shared extensions) |
| Rules | one reference file plus pointers | repeated text (drifts); an agency script (stacks differ) |
| S3 | Adobe S3Mock | MinIO, LocalStack (archived); SeaweedFS (open CVE) |
| SMS, payment | no tool | provider fakes (`stripe-mock` sends no webhook) |

Cost: no dependency here; up to three tools in a product, each only where used. G-14 (AGNCY-38) was solved by spec 0022.

Spec 0053 edits other lines of `business-analysis/SKILL.md` and `delivery-management/SKILL.md` and also adds `STACK.md` rows: the delivery that lands second keeps both.

## 7. Data and API contract
No product data or API. The delivered text follows.

### 7.1 New file `.claude/skills/devops-sre/refs/local-infra.md`
```markdown
# Reference: local infrastructure, offline doubles and seed data (on demand)

Read this when a product runs parallel worktrees, uses a double for mail, SMS, S3/R2, a payment webhook or OIDC in development or test, or has a table expected above about 100,000 rows (starting value). A product takes only the parts whose condition it meets. If this file and `CLAUDE.md`, `.claude/rules/` or a signed spec disagree, the latter wins.

Not run in company trials: no command or tool below. Confirm each at first use. The database rules are written for PostgreSQL; another database names its method in the product spec.

## Parallel worktrees
- LOC-1: One warm infrastructure per product on a machine: the database, Redis where the product uses it, and its doubles live in their own compose file with a fixed top-level `name:`, published on `127.0.0.1` only, on host ports written in that file (if one is taken, stop and report), with named volumes, `POSTGRES_DB: local_only` (LOC-4; an existing volume needs it created once) and no relative bind mount. A worktree starts it with `docker compose up -d --no-recreate` and never runs `down` on it. An engineer reports a change to that file; the main session applies it when no other packet is running.
- LOC-2: Each worktree, the main checkout too, has a key: the folder name lowercased, every character outside `[a-z0-9]` to `_`, cut to 33, then `_` and 6 hex of SHA-256 of `git rev-parse --show-toplevel`. One script or function computes it for all users; it matches `^[a-z0-9_]{1,40}$`. The tool checks the key against this pattern before any SQL or Redis command and stops on a mismatch. Its database is `wt_<key>`; its Redis keys, channels and streams start `<key>:`; its queues, buckets (`_` written `-`) or object prefixes and mail recipients carry the key; `SELECT <n>` is not used to separate. No test, seed or development code runs `FLUSHDB` or `FLUSHALL`, or drops a database other than its own worktree's. App and test servers take a free port and are reachable on `127.0.0.1` only (in a container: published on `127.0.0.1`).
- LOC-3: The database is made with `CREATE DATABASE wt_<key> TEMPLATE <tpl>`. `<tpl>` is `tpl_<12 hex of SHA-256 over the migration and seed files in path order>`, so branches with different schemas do not share one. It is built as `<tpl>_build` and renamed to `<tpl>` only when migrations and seed succeeded, then set `ALLOW_CONNECTIONS false`. If `<tpl>_build` exists, stop and report.
- LOC-4: Clean-up is run by whoever removes the worktree, from that worktree, before `git worktree remove`. It takes no name as input and refuses in the main checkout (`git rev-parse --git-dir` equals `--git-common-dir`, both taken with `--path-format=absolute`). It connects only to loopback, refuses a server without the database `local_only` (the marker only local setup creates, LOC-1), and removes only the database `wt_<key>` and the Redis keys that start with exactly `<key>:` (`SCAN`, then `UNLINK`). No other pattern, `FLUSHDB`, `FLUSHALL`, `down -v` or volume removal. `wt_<key>` holds only what migrations, seeds and tests write; data that cannot be rebuilt is never put there, and anything typed into it by hand is lost on clean-up. Only this removal of `wt_<key>` and `<key>:*` on the local infrastructure is not the permanent deletion of `CLAUDE.md` rule 4 (spec 0054 Q-1).
- LOC-5: Package caches are already shared by default (pnpm store, NuGet global packages, cargo registry, Go module and build cache, uv cache): no worktree setting moves them.

## Offline doubles
- LOC-6: Double services publish no port or publish on `127.0.0.1` only, and exist only in development and CI: never in a production compose file, image or build artifact. A double inside the application process (the SMS fake, the test authentication handler) lives in a test project or a Development-only module that the production build does not contain, so no setting can select it there.
- LOC-7: Every double credential and signing key is a throwaway value containing `local-only`. Outside Development and CI the application refuses to start if a setting value contains `local-only`, if a configured host equals a double's compose service name, or if a configured host is loopback and its port is a double's published port; an unset environment counts as production. Doubles use the service names `mailpit`, `s3mock`, `mock-oauth2` and publish non-default host ports. Outside Development and CI it also requires HTTPS, on a host that is not loopback, for the identity provider's authority and metadata and for the SMS and payment endpoints, and refuses a sign-in password that holds `local-only`.
- LOC-8: Per service:
  - Mail and OTP: Mailpit, no relay, recipients only `@example.test`; the test reads the code from its API, filtered by its own recipient, and never deletes all messages. A product that sends mail through a provider's HTTP API uses a fake behind its own interface, as for SMS.
  - SMS: no tool; a fake behind the product's own interface records number and text. It does not test the provider's contract.
  - S3/R2: Adobe S3Mock for upload, download, list and presigned-URL plumbing. Refusal of a wrong signature, an expired URL or a wrong verb is not verified on it. Browser CORS is confirmed at first use. R2 has no S3 Object Lock API: an object-lock test on an emulator proves nothing for R2.
  - Payment webhook: no tool; test code signs the payload with a throwaway secret (Stripe.net `EventUtility.GenerateSignatureHeader`; iyzico V3 HMAC in the provider's documented field order) and posts it to the real verifier. Cases: signed success, signed failure, late (after the browser return or a newer event), replayed (one effect), bad signature refused, no signature header refused, empty or missing secret refuses every call, stale timestamp refused where the signature carries one (PAY-5, RT-4). No setting or environment skips verification. A field the signature does not cover is a hint: amount and order come from a server query (RT-4, PAY-5), and a case that changes such a field sees no effect. Before first release the field order is checked against one sandbox payload, stored without secret or personal data.
  - OIDC: only for an external OIDC redirect flow, never a default: try navikt `mock-oauth2-server`; it is permissive and does not reproduce a real provider's refusals. API tests that only need a signed-in user use a test authentication handler (LOC-6).
- LOC-9: Container images (`axllent/mailpit`, `adobe/s3mock`, `ghcr.io/navikt/mock-oauth2-server`) are pinned by tag and digest (SRV-1), packages by exact version with a lock file. Before first product use each tool's licence, telemetry and known vulnerabilities are checked and written in the product's stack record.

## Seed data
- LOC-10: Seeds are deterministic. Ids and dates come from the row index and a fixed base date, never `now()` or `random()`; volume comes from `generate_series`; Turkish names come from a short fixed list in the seed code, picked by row index, with no data-generator library; tests never assert a literal generated value.
- LOC-11: Profile `minimal`: base roles and one user per role, with a fixed precomputed hash of a `local-only` password. Target under 1 s on an empty migrated database (starting value), measured and reported at first use, not promised. The template of LOC-3 is built with it.
- LOC-12: Profile `scale`, only where a table is expected above about 100,000 rows: at least 100,000 rows in each such table, and, where the product has the thing: one large tenant with about 80,000 rows (starting value), Turkish `İ/i` and `I/ı` pairs, rows at 20:59:59Z and 21:00:00Z (day boundary at UTC+3), NULL and empty arrays, soft-deleted rows, stock and balance at zero, at the limit and one below.
- LOC-13: Data is synthetic: no real personal data, and never a copy or dump of production. Seeded addresses end `@example.test`; phone numbers, national ids, IBANs and card numbers are values that cannot belong to a person (invalid, or published test values). The seed command refuses to run outside Development and CI, against a host that is neither loopback nor a service of the local or CI compose file, or into a database not named `wt_<key>`, `<tpl>_build`, or (no parallel worktrees, CI) a name ending `_local` or `_ci`. A port-forward makes a remote server look like loopback, so the host test alone is not enough. Tests that write or reset data obey the same refusals. Role data that production needs comes from migrations, not from a seed.
- LOC-14: A new index on a product with `scale` is checked with `EXPLAIN (ANALYZE, BUFFERS)` on it (DBI-4, DBI-5): the engineer runs it; `database-engineer`, or `qa-engineer` when it is not called, reads the plan.

## Check
- check LOC-1: the infrastructure compose file has `name:`, loopback ports and no relative bind mount; two worktrees list one compose project.
- check LOC-2: two worktrees report different database names and, where Redis is used, prefixes.
- check LOC-3: adding a migration changes the template name.
- check LOC-4: the clean-up takes no name argument; after it runs, another worktree's database and keys remain; in the main checkout it refuses; a non-loopback target, a server without `local_only` and a key outside the pattern are refused.
- check LOC-5: no file in the repository sets a per-worktree package cache path.
- check LOC-6: the production compose config and artifact file list hold no double, SMS fake or test authentication handler; every published port of a double starts `127.0.0.1:`.
- check LOC-7: a test starts the application with no environment set and as Production: it fails with a `local-only` value, with a double's address and with the SMS fake selected; a `local-only` sign-in password and a non-HTTPS or loopback provider URL are refused.
- check LOC-8: the payment tests hold each named case; no test claims signature, expiry or object-lock behaviour from S3Mock.
- check LOC-9: each image has a tag and digest, each package an exact version and a lock file, and each tool a written licence, telemetry and vulnerability line.
- check LOC-10: two seed runs on fresh databases give equal row checksums per table.
- check LOC-11: the report states the measured time of `minimal`.
- check LOC-12: count queries after a `scale` run show the rows named.
- check LOC-13: the seed command refuses Production, a remote host and a database named `app` on loopback; the repository holds no dump file; every seeded address ends `@example.test`.
- check LOC-14: the delivery holds the plan from `scale`, or says `predicted`.

## Not here
- Setting up a local service (SRV-1): `.claude/skills/devops-sre/refs/linux-server.md`.
- Plan evidence (DBI-4, DBI-5): `.claude/skills/software-architecture/refs/data-index-plan.md`.
- Webhook verification (RT-4): `.claude/skills/software-architecture/refs/api-realtime.md`.
- Payment states (PAY-5): `.claude/skills/application-security/refs/payments.md`.

## Sources
Read 2026-12-25; the list is in the agency repository, `docs/kanit/0054-notes.md`.
```

### 7.2 Pointer texts
One line below per edit, in the order of the list.
1. `devops-sre/SKILL.md`: appended to the line starting `- On demand`.
2. `data-engineering/SKILL.md`: appended to the line starting `3. **Plan reading**`.
3. `linux-server.md`: appended to the `- SRV-1:` rule line.
4. `data-index-plan.md`: new line, last under `## Not here`.
5. `payments.md`: new line, last under `## Not here`.
6. `standards-index.md`: new table row after the `linux-server.md` row.
7. `standards-index.md`: in the line starting `Cites: ids held`, inserted before the final full stop (after the `WEB` entry).
8. `standards-index.md`: in the REQ-5 line, inserted directly after `the host clause of WEB-5` (the list of `appsec` triggers).
9. `standards-index.md`: in the same line, inserted directly after `REL-4` (the `allow no departure` sentence).
10. `business-analysis/SKILL.md`: in the line starting `- Spec touches`, inserted directly after `public web page`.
11. `delivery-management/SKILL.md`: appended to the line starting `3. **Prevent conflicts.**`.

```text
Parallel worktrees, a double for a service the product uses, or a table above about 100,000 rows: `refs/local-infra.md`.
A new index on a product with the `scale` seed profile (`.claude/skills/devops-sre/refs/local-infra.md` LOC-14): ask the engineer for a plan from a run on `scale`.
Parallel worktrees and offline doubles: `.claude/skills/devops-sre/refs/local-infra.md`.
- Seed profiles for plan evidence: `.claude/skills/devops-sre/refs/local-infra.md` (LOC-12, LOC-14).
- Signed webhook tests without the provider: `.claude/skills/devops-sre/refs/local-infra.md` (LOC-8).
| `devops-sre/refs/local-infra.md` | parallel worktrees; mail, SMS, S3/R2, payment webhook or OIDC in development or test; table expected above 100,000 rows (starting value) | RT-4, PAY-5, DBI-4, DBI-5, SRV-1 |
; LOC in `local-infra.md`
, from LOC-4, LOC-6, LOC-7 or LOC-13
, LOC-4, the never-a-copy-of-production clause of LOC-13
, parallel worktrees, test double, seed data
Packets run in parallel worktrees of a product with a database or Redis: name `.claude/skills/devops-sre/refs/local-infra.md` in each Read cell; whoever removes a worktree runs its clean-up first (LOC-4).
```

### 7.3 `STACK.md` rows (appended to the first table, date of delivery for `<tarih>`)
```
| Mailpit | değerlendir | Yerel ve CI posta ikizi (spec 0054). Görülen sürüm 1.35.1. Lisans ve telemetri doğrulanmadı; zafiyet taraması yapılmadı | <tarih> | - |
| Adobe S3Mock | değerlendir | S3/R2 ikizi (spec 0054). Görülen sürüm 5.2.3. Apache-2.0 (Scout); imza ve süre denetimi ile telemetri doğrulanmadı; zafiyet taraması yapılmadı | <tarih> | - |
| mock-oauth2-server | değerlendir | OIDC ikizi adayı, navikt (spec 0054). Görülen sürüm 8.1.0. MIT (Scout); arm64 imajı ve telemetri doğrulanmadı; zafiyet taraması yapılmadı | <tarih> | - |
```

## 8. Threat model and security
Sensitive area: none. Rule text only; no code, secret or personal data is added. Threats in product repositories and the rule against each: double or test sign-in reachable in production or from the network (LOC-6, LOC-7); throwaway key or password accepted live (LOC-7); clean-up removes other or real data (LOC-2, LOC-4); seeds or tests write to a real server (LOC-13); forged webhook (LOC-8); real personal data (LOC-8, LOC-13); unchecked or moving tool (LOC-9); test that passes only on a double (LOC-8).

Token TTL: none, no token issued. Idempotency: webhook replay is a case of LOC-8. Tenant isolation: unchanged; worktree separation is by name and is not a security boundary. Dev and prod secrets: LOC-7.

## 9. Test and evidence plan
The commands of section 5; none was run while drafting.

## 10. Deployment and disaster recovery
Nothing to deploy: merge by the branch path. Existing products change nothing until a spec of theirs takes a part. Rollback: revert the merge.

## 11. Legal and compliance
No personal data. Third-party tools are development and test tools of a product; licence state is in 7.3.

## 12. Task list (atomic)
| Code | Task | AC | Owning unit | Depends on | Blocks |
|---|---|---|---|---|---|
| F1-T1 | New reference file | AC-1 | devops-sre | none | F2-T1 |
| F1-T2 | Pointers | AC-2, AC-3 | devops-sre | none | F2-T1 |
| F1-T3 | Three STACK rows, in a worktree from `dev` | AC-4, AC-5 | software-architect | none | F2-T1 |
| F2-T1 | Verification chain | AC-1 to AC-7 | qa-engineer, internal-auditor | F1-T1, F1-T2, F1-T3 | none |

## Work packets
| Task | Read (sections / AC ids) | Files touched | Unit |
|---|---|---|---|
| F1-T1 | 7.1; AC-1 | `.claude/skills/devops-sre/refs/local-infra.md` | devops-sre |
| F1-T2 | 7.2; AC-2, AC-3 | `.claude/skills/devops-sre/SKILL.md`, `.claude/skills/data-engineering/SKILL.md`, `.claude/skills/devops-sre/refs/linux-server.md`, `.claude/skills/software-architecture/refs/data-index-plan.md`, `.claude/skills/application-security/refs/payments.md`, `.claude/skills/business-analysis/refs/standards-index.md`, `.claude/skills/business-analysis/SKILL.md`, `.claude/skills/delivery-management/SKILL.md` | devops-sre |
| F1-T3 | 7.3; AC-4, AC-5; never stash, restore or stage `STACK.md` in the main checkout | `docs/architecture/STACK.md` | software-architect |
| F2-T1 | 5, 8, 9; AC-1 to AC-7 | `docs/kanit/0054-qa.md`, `docs/kanit/0054-audit.md`, `docs/kanit/0054-folds.md`, `docs/kanit/0054-teslim.md` | qa-engineer, internal-auditor |

## 13. Out of scope
- `agency infra` or any script; a new unit; `harness/`, `.claude/rules/`, `site/`, `test-speeds.md`, `api-realtime.md`.
- MinIO, LocalStack, `stripe-mock`, a 3DS page simulator, an SMS stub tool.
- Object-lock testing; online smoke checks against real providers.
- Removing old template databases and databases of worktrees already deleted (by hand).
- Seeds or doubles as a requirement for products that do not meet the condition.

## 14. Open questions and Spec critic findings
- Q-1: Is clean-up's removal of `wt_<key>` and `<key>:*` "permanent deletion" (`CLAUDE.md` rule 4)? Recommendation: no; the signature answers it (Summary). If yes: LOC-4 changes to "prints the command; the CEO runs it".
- Gate round 1 (spec-critic, appsec, architecture-board): `docs/kanit/0054-gates-r1.md`. Gate rounds 1 and 2 folded, no HIGH or MEDIUM open; rehearsal: all edits applied, AC-2 to AC-5 ok; AC-1, AC-7 and lint were not run (guard).

---
## Signature record (CEO only)
Approved by / on:

## Assumptions (for the end-of-job report)
- A-1 (Type 3): one compose project per product, not per machine.
- A-2 (Type 3): the rules live under `devops-sre`; other playbooks point to them.
- A-3 (Type 3): STACK rows stay `değerlendir` until a product has used the tool.
- A-4: Lane 2 as this changes rule text only; a product spec with payments is still Lane 3 (PAY-1).

## Scorecard (end of job)
| Measure | Value |
|---|---|
| Spec revisions | |
| Fix rounds | |
| Findings: real / noise / deferred | |
| Regressions | |
| Escaped defects | |
