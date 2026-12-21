# Reference: production hardening (on demand)

Read this when the spec shows a server deploy or an encrypted field, and only when the brief or playbook names it. If this file disagrees with `CLAUDE.md`, `.claude/rules/` or a signed spec, the latter wins. It cites ACC-10 (password and token handling), which lives in the access reference.

## Rules
- HRD-1: In production no API documentation, contract JSON, debugger, profiler or metrics on a public route; health returns only a status.
- HRD-2: `Server`, `X-Powered-By` and version headers are removed at application and proxy.
- HRD-3: No public source map; minify. Obfuscation is optional and protects nothing: no secret or rule relies on it.
- HRD-4: Image without shell where the runtime allows, non-root, read-only root, dropped capabilities, a health check that needs no shell, debug symbols stripped and kept privately.
- HRD-5: Secrets are injected at run time: none in an image, no plain `.env` on a production disk; if the host cannot, the deploy package lists it as open risk.
- HRD-6: Fields marked sensitive are encrypted in the application with a platform library's authenticated encryption, passwords only hashed (ACC-10); key outside the database, key id with the value, rotation described.
- HRD-7: Hiding is never the only mitigation of a threat.
- HRD-8: HRD-1 to 5 and HRD-9 are proven on the release artifact in the test environment, not by reading configuration.
- HRD-9: TLS, HSTS, CSP, `nosniff` and frame protection are set; debug is off; only the proxy reaches the origin, no database or admin port is public; client IP is read only from the trusted proxy.

## Check
- check HRD-1: request the documentation, contract and metrics routes on the release artifact; each must be refused or absent.
- check HRD-2: response headers of the artifact carry no server or version header.
- check HRD-4: the image runs as non-root with a read-only root; show the inspect output or write not verified.
- check HRD-5: scan the image layers and the production disk plan for secrets and plain `.env` files.
- check HRD-6: the key is not in the database; the stored value carries a key id.
- check HRD-8: every proof comes from the running artifact; a claim from configuration alone is not accepted.

## Not here
- Access, scope and login: `.claude/skills/application-security/SKILL.md` (access reference named there).
- Payments: `.claude/skills/application-security/SKILL.md` (payments reference named there).
- Deploy preparation and the release itself: `.claude/skills/devops-sre/SKILL.md`.

## Sources
none
