# Reference: access and scope (on demand)

Read this when the spec shows a login, a role, a tenant or a sensitive field, and only when the brief or playbook names it. If this file disagrees with `CLAUDE.md`, `.claude/rules/` or a signed spec, the latter wins.

## Rules
- ACC-1: Permission is a capability `<module>:<resource>:<action>`; roles map to it in data, code never tests a role name; the spec states how fast a removed right ends.
- ACC-2: Before code the spec has the matrix capability, actor, scope, endpoint; the contract carries `x-required-capabilities`.
- ACC-3: Deny by default: a CI test lists every route and fails on one with neither a capability nor an entry in the reviewed anonymous list.
- ACC-4: Tenant rows have `tenant_id`, taken from the session, never the request; a job or consumer takes it from the stored record. On shared PostgreSQL, row-level security is on and forced, the application role is no owner and cannot bypass it [S4], policies cover reads, writes, views and definer functions, the tenant is set per transaction, unset returns no row, and a test reuses a pooled connection. Other engines: one central filter, same tests.
- ACC-5: Customers have scope `self`; staff `own`, `group` or `all`, always inside one tenant; one central query policy applies it; crossing tenants is a capability of its own, logged.
- ACC-6: No valid session is 401; a missing capability is 403; a record outside the scope answers like a missing one (404).
- ACC-7: A sensitive field leaves through its own projection and capability; input is bound to an allow-listed shape.
- ACC-8: The frontend uses `can(capability)` or `_actions`; hiding is not protection.
- ACC-9: Tests cover anonymous, lower role, other user and other tenant for read, list, lookup, write and export.
- ACC-10: Login uses a maintained library or provider: Argon2id, bcrypt or PBKDF2, tokens checked for signature, algorithm, issuer, audience and expiry, short lifetime, revocation, `HttpOnly` `Secure` `SameSite` cookies, CSRF defence, exact CORS origins, attempt limits, single-use expiring reset links.

## Check
- check ACC-1: grep the code for role-name comparisons; each one is a finding, with file and line.
- check ACC-3: the route-listing test exists, runs in CI and fails when a route is added without a capability.
- check ACC-4: the tenant id is read from the session or the stored record; a request field named tenant is never trusted.
- check ACC-6: a record of another tenant answers like a missing one, proven by a test.
- check ACC-9: all four actors are tested for all five operations; a missing cell is a finding.
- check ACC-10: no home-made password hashing or token code; each listed item is present or reported not verified.

## Not here
- Production hardening and encrypted fields: `.claude/skills/application-security/SKILL.md` (prod-hardening reference named there).
- Payments: `.claude/skills/application-security/SKILL.md` (payments reference named there).
- Error and log format: `.claude/skills/software-architecture/SKILL.md`.
- Test speeds and the CI route test placement: `.claude/skills/qa-verification/SKILL.md`.

## Sources
- [S4] https://www.postgresql.org/docs/17/ddl-rowsecurity.html
