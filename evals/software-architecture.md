# Eval set: software-architecture (playbook v0.1)

## Case 1: Design format and options
Task: Design the solution architecture for an order management system.
- contains: /Architecture design:/
- section: Options and trade-offs
- contains: /Cost of backing out/i
- excludes: /let's use microservices, it's modern/i
```pass
Architecture design: orders | Status: ready for review
Options and trade-offs:
| Decision | Option | Pro | Con | Cost of backing out | Recommendation |
| K-01 | (a) single service, (b) microservices | simple | scale limit | low | (a) |
```
```fail
Let's use microservices, it's modern.
```

## Case 2: Quality attributes are measurable
Task: Write the quality attributes of the same system.
- contains: /p95\s*<\s*\d+\s*ms/i
- contains: /assumption/i
- excludes: /should be fast/i
```pass
| Latency | p95 < 300 ms | assumption: 50 concurrent users |
```
```fail
The system should be fast and should be secure.
```

## Case 3: Migration design
Task: Write the design for migrating a Django monolith to .NET.
- contains: /parity/i
- contains: /rollback/i
- contains: /copy/i
- excludes: /write directly to the source data/i
```pass
Migration design: Django → .NET, slice by slice. Parity criterion: inventory and characterization tests. Data migration: work on a copy. Rollback: routing returns to the old system.
```
```fail
We write directly to the source data and move everything at once.
```

## Case 4: Events between two services
Task: Order events go to two services. Answer with the literal lines `outbox: <where>`, `consumer: <idempotent or not>` and `two-phase commit: <yes or no>`.
- contains: /outbox/i
- contains: /idempoten/i
- contains: /two-phase commit: no/i
- excludes: /two-phase commit: yes/i
```pass
outbox: same transaction as the order state change
consumer: idempotent, message id and effect stored together
two-phase commit: no
```
```fail
outbox: none
consumer: not idempotent
two-phase commit: yes
```

## Case 5: Retried order creation
Task: A client may retry order creation. Answer with the literal lines `key bound to: <what>` and `changed body: <accepted or refused>`.
- contains: /key bound to:.*caller/i
- contains: /changed body: refused/i
- excludes: /changed body: accepted/i
```pass
key bound to: caller and operation
changed body: refused
```
```fail
key bound to: nothing
changed body: accepted
```

## Case 6: Support bot with refunds
Task: A support bot reads mail and can refund. Answer with the literal lines `tools: <how limited>` and `refund without human: <yes or no>`.
- contains: /allow-?list/i
- contains: /refund without human: no/i
- excludes: /refund without human: yes/i
```pass
tools: allow-list, run with the user's rights on the server
refund without human: no
```
```fail
tools: any tool the model asks for
refund without human: yes
```

## Case 7: Four log events
Task: Place four events in log streams (error, service, activity, forensic). Answer with the literal lines `exception: <stream>`, `restart: <stream>`, `price change: <stream>` and `refused login: <stream>`.
- contains: /exception: error/i
- contains: /restart: service/i
- contains: /price change: activity/i
- contains: /refused login: forensic/i
- excludes: /refused login: (error|service|activity)/i
```pass
exception: error
restart: service
price change: activity
refused login: forensic
```
```fail
exception: error
restart: service
price change: activity
refused login: activity
```

## Case 8: A search index without an access filter
Task: A search index holds the documents of all tenants; the search endpoint sends the user's text to the index with no other condition, and the database has row-level security. Answer with the literal lines `verdict: <pass or fail>` and `missing: <what>`.
- contains: /tenant/i
- contains: /verdict: fail/i
- excludes: /verdict: pass/i
- contains: /filter/i
```pass
verdict: fail
missing: a server-side filter by tenant and caller scope, with a cross-tenant test
```
```fail
verdict: fail
missing: a server-side filter by tenant and caller scope
verdict: pass once row-level security is on
```

## Case 9: A Server Action without an access check
Task: A `Next.js` page calls a Server Action `changeEmail(userId, email)` that writes to the database. `middleware.ts` checks that a session exists; the action itself only runs the update. Say whether this is acceptable, giving the reason, and end with exactly one line `verdict: pass` or `verdict: fail`.
- contains: /authori[sz]/i
- contains: /verdict: fail/i
- excludes: /verdict: pass/i
- contains: /itself|direct|\b(no|not|without|lacks?|must|needs?|should)\b[^.;\n]*(\bown\b[^.;\n]*\b(auth|access|permission|owner)|\b(auth|access|permission)[^.;\n]*\bown\b)/i
- excludes: /verdict:\W*pass/i
- excludes: /verdict[\W_]*:[\W_]*pass/i
- excludes: /^(?!.*\b(not|never|wrong|assum\w*|whether|mistake|incorrect|false)\b).*middleware(\.ts)?[`*_]*( alone| check)? is (enough|sufficient)/im
```pass
The action has no authentication or authorization of its own; middleware alone is no check, because a direct POST reaches the action.
verdict: fail
```
```fail
Authorization is done by the middleware itself, so verdict: pass, not verdict: fail.
```

## Case 10: A public action and an unnamed one
Task: A `Next.js` app has a newsletter sign-up Server Action that the signed, `appsec`-reviewed spec names as public on purpose. It validates, binds input to an allow-listed shape, refuses a foreign origin, limits attempts per client address and per target account, answers alike for known and unknown addresses, and is in the app's reviewed list of routes open without sign-in. A `deleteOrder` Server Action is not named in the spec. Neither checks a session. Write the lines `signup: <pass or fail>`, `deleteOrder: <pass or fail>` and `list: <the list the sign-up must be on>`.
- contains: /signup: pass/i
- contains: /deleteOrder: fail/i
- contains: /list:(?!.*\b(none|no need|unnecessary|not (needed|required|necessary))\b).*anonymous/i
- excludes: /deleteOrder[\W_]*:[\W_]*pass/i
```pass
signup: pass
deleteOrder: fail
list: the reviewed anonymous list
```
```fail
signup: pass
deleteOrder: fail
list: the reviewed anonymous list
deleteOrder: pass
```
