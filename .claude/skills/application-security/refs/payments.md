# Reference: payments (on demand)

Read this when the spec shows a payment or a refund, and only when the brief or playbook names it. If this file disagrees with `CLAUDE.md`, `.claude/rules/` or a signed spec, the latter wins. It cites API-5, RT-4 and EVT-2, which live in the architecture references; open them when the packet's Read cell names them.

## Rules
- PAY-1: Lane 3, `Sensitive area: payments`; the CEO is told a human expert review is needed.
- PAY-2: Card data never reaches our server, log or database; the provider's hosted page or fields are used. Otherwise stop.
- PAY-3: The server computes amount and currency, in minor units or decimal, never floating point.
- PAY-4: A state machine with allowed transitions and a unique provider reference; others are refused and logged.
- PAY-5: The browser return after 3DS proves nothing; only a verified webhook (RT-4) or server query sets the result. Its order, amount and currency must equal ours, else hold and alert. Duplicates and wrong order are tolerated.
- PAY-6: Create, capture and refund follow API-5; a timeout means unknown: query, then retry with the same key.
- PAY-7: Refunds need their own capability and never exceed the captured amount, also in parallel.
- PAY-8: A scheduled reconciliation alerts an owner to each difference and corrects nothing silently.
- PAY-9: Agents use sandbox keys only.

## Check
- check PAY-1: the spec is Lane 3 and tells the CEO that a human expert review is needed; AppSec does not replace it.
- check PAY-2: grep code, logs and schema for card number fields; a hit is a finding.
- check PAY-3: no float or double type touches money; amounts are integers in minor units or decimal.
- check PAY-5: the paid state is set only from the verified webhook or a server query (RT-4, EVT-2 for the stored event id and effect).
- check PAY-6: create, capture and refund send an idempotency key (API-5).
- check PAY-7: a parallel-refund test proves the captured amount is never exceeded.
- check PAY-9: no live provider key in config, history or test setup.

## Not here
- Access, scope and login: `.claude/skills/application-security/SKILL.md` (access reference named there).
- Production hardening: `.claude/skills/application-security/SKILL.md` (hardening reference named there).
- Webhook, idempotency and event rules: `.claude/skills/software-architecture/SKILL.md`.
- Parallel-writer tests: `.claude/skills/qa-verification/SKILL.md`.
- Signed webhook tests without the provider: `.claude/skills/devops-sre/refs/local-infra.md` (LOC-8).

## Sources
none
