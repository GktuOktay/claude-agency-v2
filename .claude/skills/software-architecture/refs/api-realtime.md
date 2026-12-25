# Reference: API, live updates and webhooks (on demand)

Read this when the spec shows an endpoint change, an upload, a live update or a webhook. If this file and `CLAUDE.md`, `.claude/rules/` or a signed spec disagree, the latter wins. This file cites RES-1 and EVT-2; read the files holding them.

## Rules
- API-1: The contract (OpenAPI 3.1 [S2] or `.proto`) is agreed before code; a CI test fails when code and contract differ.
- API-2: Every operation has summary, description, tags, auth scheme, every status code and a synthetic example.
- API-3: Errors use problem details (RFC 9457, successor of RFC 7807 [S1]) with the fields of RES-1.
- API-4: The major version is in the path; a breaking change needs a new one or an expand/contract plan.
- API-5: A non-idempotent write a client may retry, and every payment or order creation, requires `Idempotency-Key`: bound to caller and operation, reserved atomically, a repeat returns the stored result, a changed body is refused, lifetime stated.
- API-6: Growing lists use keyset pagination with a unique stable sort and a capped page size.
- API-7: Rate limits per identity and IP answer 429 with `Retry-After` [S6][S9]. `X-Request-Id` is checked or generated, returned and logged.
- API-8: The server validates every input against the contract and caps its size. Uploads: type by content, random name, outside the web root. A URL from a user is fetched only under RT-5.
- RT-1: Take the simplest that works: polling, SSE, WebSocket/SignalR, webhook. Several server instances need a backplane: board decision.
- RT-2: A live connection is authenticated at connect, authorized per topic, tenant, message and replay, keeps long-lived tokens out of the URL, checks the origin, and closes when the session ends.
- RT-3: Clients reconnect with backoff and jitter (starting value) and catch up from the last event id [S7]; on a gap they refetch.
- RT-4: An incoming webhook is verified over the raw body in constant time by the sender's documented signature (ours: HMAC-SHA256 with timestamp); old timestamps are refused, the event id is stored with its effect (EVT-2). Unsigned: a hint only, query the sender.
- RT-5: An outgoing webhook is signed the same way, retried within bounds with exponential backoff and jitter, each attempt re-signed with a fresh timestamp and the same event id, and never reaches a private, loopback, link-local or metadata address, also after redirect or DNS change.
- DOC-1: Every API change adds to `docs/changelogs/api-handoff.md`: old, new, breaking or not, example, consumer action.
- DOC-2: Internal changes get one line in `docs/changelogs/backend.md` or `frontend.md`, copied from the PR body by the last packet.
- DOC-3: For an outside team `tech-comms` prepares `docs/dis/api-handoff/` (`openapi.yaml` with only the operations that team may call, handoff, text request collection) without internal address or credential; sending needs CEO approval.

## Check
- check API-1: the contract test runs in CI and fails on a deliberate mismatch.
- check API-5: a repeated call returns the stored result; a changed body is refused.
- check API-8: an oversized input and a wrong content type are refused.
- check RT-2: a connection without a session, or for another tenant's topic, is refused.
- check RT-4: a body with a bad signature or an old timestamp is refused.
- check RT-5: every clause of RT-5 is met, else `verdict: fail`; evidence: tests showing a delivery whose signature verifies as in RT-4 and fails when the body or the timestamp is changed; for a failing target a bounded number of attempts with exponentially growing, jittered delay, each with a fresh timestamp and signature and the same event id; a private, loopback, link-local and metadata target refused, also when reached by redirect or by a DNS change.
- check DOC-1: each changed operation has an entry in the handoff changelog.
- check DOC-3: every clause of DOC-3 is met, else `verdict: fail`; evidence: the three items under `docs/dis/api-handoff/`; the operations that team may call, from a source outside the folder, compared with `openapi.yaml`, the request collection and the handoff, none extra; a search of the folder for internal addresses and credentials; the CEO's approval for anything sent, or a statement that nothing was sent.

## Not here
- Login, roles and tenant scope: `.claude/skills/application-security/SKILL.md`.
- Test layers for these checks: `.claude/skills/qa-verification/SKILL.md`.

## Sources
- [S1] https://www.rfc-editor.org/rfc/rfc9457
- [S2] https://spec.openapis.org/oas/v3.1.0
- [S6] https://www.rfc-editor.org/rfc/rfc9110
- [S7] https://html.spec.whatwg.org/multipage/server-sent-events.html
- [S9] https://www.rfc-editor.org/rfc/rfc6585
