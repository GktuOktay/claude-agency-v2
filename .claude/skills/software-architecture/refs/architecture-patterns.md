# Reference: architecture patterns and events (on demand)

Read this when the spec shows a new system, a module boundary, an event or a queue. If this file and `CLAUDE.md`, `.claude/rules/` or a signed spec disagree, the latter wins.

## Rules
- ARC-1: The architect proposes the pattern in an ADR, the board gives an opinion, the CEO's signature decides.
- ARC-2: Choose by need: N-tier (simple CRUD), Onion (.NET default with domain rules), Onion with light CQRS, vertical slice, hexagonal, modular monolith (default growth path), microservice (only measured scale difference, another runtime, security isolation), BFF, strangler (migration).
- ARC-3: A module writes only its own tables; others use its interface or events.
- ARC-4: Trace context (`traceparent` [S5]) passes through HTTP calls and messages.
- EVT-1: An event leaving the process is written to an outbox in the same transaction as the state change.
- EVT-2: A consumer is idempotent: message id and effect are stored in one transaction.
- EVT-3: Failed messages get bounded retries with exponential backoff and jitter, then a dead letter queue with owner, alert and replay steps.
- EVT-4: A saga only when several services own the data, with a compensation per step; no two-phase commit.
- EVT-5: Start in process, or with a table and a worker; a broker or bus library, licence included, is a board decision.

## Check
- check ARC-1: the ADR names the chosen pattern, the board opinion and the signature.
- check ARC-3: no query or migration of one module touches another module's table.
- check EVT-1: the code path that publishes an event shares one transaction with the state change.
- check EVT-2: a test delivers the same message twice and the effect happens once.
- check EVT-3: the dead letter queue has a named owner, an alert and a replay step.

## Not here
- Review of a finished design: `.claude/skills/architecture-review/SKILL.md`.
- Access, tenant and login rules: `.claude/skills/application-security/SKILL.md`.

## Sources
- [S5] https://www.w3.org/TR/trace-context/
