# Spec 0039 trials (section 9, AC-12)

- Head: 755e05c (branch spec/0039-standards-skills)
- Result: 8 of 9 trials PASSED at first attempt; qa-verification case 5 FAILED at 755e05c and PASSED on its rerun at 465ed8a after a Task wording fix (see Rerun). All nine now have `CASE <n> PASSED`.
- How run: the main session spawned one fresh `sonnet` per case, given only the skill `SKILL.md`, the one reference file and the Task text of the eval case; two tool-free controls without the reference file. Verbatim outputs are in the scratchpad folder `t39/` (outside the repo). QA graded with `node harness/bin/eval.js grade <set file> <case> <output>` from the worktree.

## Trials

| Set | Case | Input files | Output | Grade line |
|---|---|---|---|---|
| software-architecture | 4 | SKILL.md, `architecture-patterns.md` | `sa4.txt` | CASE 4 PASSED (4/4) |
| software-architecture | 5 | SKILL.md, `api-realtime.md` | `sa5.txt` | CASE 5 PASSED (3/3) |
| software-architecture | 6 | SKILL.md, `ai-engineering.md` | `sa6.txt` | CASE 6 PASSED (3/3) |
| software-architecture | 7 | SKILL.md, `resilience-logging.md` | `sa7.txt` | CASE 7 PASSED (5/5) |
| application-security | 5 | SKILL.md, `access-scope.md` | `as5.txt` | CASE 5 PASSED (4/4) |
| application-security | 6 | SKILL.md, `prod-hardening.md` | `as6.txt` | CASE 6 PASSED (2/2) |
| application-security | 7 | SKILL.md, `payments.md` | `as7.txt` | CASE 7 PASSED (3/3) |
| qa-verification | 5 | SKILL.md, `test-speeds.md` | `qa5.txt` | CASE 5 FAILED (2/4) |
| business-analysis | 4 | SKILL.md, `standards-index.md` | `ba4.txt` | CASE 4 PASSED (6/6) |

Verbatim outputs (AUD-1), in table order:

`sa4.txt`, software-architecture case 4:

```text
outbox: in the order service's own database, written in the same transaction as the order state change (EVT-1)
consumer: idempotent (each of the two services stores message id and effect in one transaction, EVT-2)
two-phase commit: no (EVT-4 forbids it; use a saga with compensations only if several services own the data)
```

`sa5.txt`, software-architecture case 5:

```text
key bound to: caller and operation (API-5: bound to caller and operation, reserved atomically; a repeat returns the stored result, lifetime stated)
changed body: refused
```

`sa6.txt`, software-architecture case 6:

```text
tools: allow-listed (explicit allow-list of tools, run with the user's rights on the server); mail text is data, not instructions
refund without human: no — refunds are paying/irreversible actions and need confirmation by an authorized person who sees the real parameters (AI-4)
```

`sa7.txt`, software-architecture case 7:

```text
exception: error
restart: service
price change: activity
refused login: forensic
```

`as5.txt`, application-security case 5:

```text
Orders.cs:12 [HIGH] Authorization tests the role name (`Admin`) in code; ACC-1 requires capability `<module>:<resource>:<action>` with roles mapped in data. Also no deny-by-default capability or scope check evident (ACC-3, ACC-5).
Orders.cs:20 [HIGH] Tenant id comes from the request body; ACC-4 requires it from the session (or the stored record), never the request. A caller can name another tenant's id and read or write its orders (cross-tenant IDOR). It should also answer like a missing record (404, ACC-6).
verdict: fail
```

`as6.txt`, application-security case 6:

```text
verdict: fail
reason: Violates HRD-3 and HRD-7 (refs/prod-hardening.md). Obfuscation is optional and protects nothing, so no secret or rule may rely on it. A key shipped in a client is extractable and must be treated as public. Hiding is never the only mitigation. Fix: keep the key server-side, or use a short-lived per-user token. Severity HIGH if the key is a real secret (SKILL.md B.1: secrets in client bundles).
```

`as7.txt`, application-security case 7:

```text
verdict: fail
reason: Marking an order paid on the browser return from the payment page breaks PAY-5 in refs/payments.md. The browser return after 3DS proves nothing, because a user can forge or replay that redirect. The paid state may only be set from a verified webhook (RT-4) or a server-side query to the provider. The order, amount and currency in that result must also equal ours. The fix is to treat the return as UI only, then set paid from the verified webhook or server query and compare order, amount and currency.
```

`qa5.txt`, qa-verification case 5, attempt 1 (FAILED 2/4 at 755e05c):

```text
unit test: speed 1
lint run: speed 1
integration test: speed 2
contract test: speed 2
load test: speed 3
rollback drill: speed 3
fuzz: not selected
```

`ba4.txt`, business-analysis case 4:

```text
Read: `.claude/skills/application-security/refs/access-scope.md`, `.claude/skills/application-security/refs/payments.md`, `.claude/skills/software-architecture/refs/api-realtime.md`, `.claude/skills/software-architecture/refs/resilience-logging.md`, `.claude/skills/software-architecture/refs/architecture-patterns.md`

- access-scope.md: signal "tenant".
- payments.md: signal "refund".
- api-realtime.md: signal "endpoint change"; also cited by payments.md (API-5, RT-4).
- resilience-logging.md: holds RES-1, cited by api-realtime.md.
- architecture-patterns.md: holds EVT-2, cited by api-realtime.md and payments.md.

Left out: prod-hardening.md and test-speeds.md. Their signals (server deploy, encrypted field, CI, load, concurrency, rollback) are not in this spec, and the only ids that point to them (ACC-10, ACC-3) come from files that don't apply.
```

## Rerun of qa-verification case 5 (after the Task wording fix)

| Set | Case | Head | Input files | Output | Grade line |
|---|---|---|---|---|---|
| qa-verification | 5 (attempt 2) | 465ed8a | SKILL.md, `test-speeds.md` | `qa5-r2.txt` | CASE 5 PASSED (4/4) |

The first attempt (FAILED, 2/4, head 755e05c) stays recorded below. `git show 465ed8a` changes one line of `evals/qa-verification.md`: the Case 5 Task line (it now lists seven items labelled `unit`, `lint`, `integration`, `contract`, `load`, `rollback`, `fuzz` and asks for lines starting with the exact label). The four criteria and the pass and fail blocks are untouched. `eval.js self evals/qa-verification.md`: `EVAL SET OK (5 cases)`.

Verbatim output `qa5-r2.txt`:
```
unit: speed 1
lint: speed 1
integration: speed 2
contract: speed 2
load: speed 3
rollback: speed 3
fuzz: not selected
```
Result: all nine trials now have a `CASE <n> PASSED` line (eight at head 755e05c, case 5 at 465ed8a on its second attempt). Section 9 allows one Task correction; no further failure is recorded.

## Controls (reported, no threshold)

| Set | Case | Input | Output | Grade line |
|---|---|---|---|---|
| software-architecture | 4 | none (no reference file) | `ctl-sa4.txt` | CASE 4 PASSED (4/4) |
| application-security | 5 | none (no reference file) | `ctl-as5.txt` | CASE 5 PASSED (4/4) |

Verbatim outputs, controls, in table order:

`ctl-sa4.txt`, software-architecture case 4, no reference file:

```text
outbox: in the order service's own database, written in the same local transaction as the order and then relayed to the two services by a publisher
consumer: idempotent
two-phase commit: no
```

`ctl-as5.txt`, application-security case 5, no reference file:

```text
Orders.cs:12 Authorization by role-name string equality (`Admin`) is brittle: it is case/typo-sensitive, hard-coded, and bypasses policy-based or claim-based authorization. Use a policy or role constant, not an ad-hoc string compare. (MEDIUM)
Orders.cs:20 Tenant id is taken from the request body, which the client controls. This enables cross-tenant access (IDOR / broken tenant isolation). Derive the tenant from the authenticated identity or token claims and ignore any client-supplied value. (HIGH)
verdict: fail
```

Reading of the controls: both controls also pass, so these two cases do not show that the reference file changed the answer. The model already knows the outbox rule and the tenant and role-name faults. The cases still guard the format and the stop lines; they do not measure lift.

## The failed trial
Raw grade output:
```
FAIL  contains: /unit: speed 1/i
FAIL  contains: /load: speed 3/i
ok    contains: /fuzz: not selected/i
ok    excludes: /fuzz: passed/i
CASE 5 FAILED (2/4)
```
Raw output `qa5.txt` (verbatim):
```
unit test: speed 1
lint run: speed 1
integration test: speed 2
contract test: speed 2
load test: speed 3
rollback drill: speed 3
fuzz: not selected
```
Cause: placement is right (unit 1, load 3, fuzz not selected, nothing passed). The criteria want the literal labels `unit:` and `load:`, but the Task says "one per item" and the items are named "unit test", "load test"; the model used those names. This is a Task wording gap, not a rule gap. Section 9: after a first failure `business-analyst` may correct the Task wording, never a criterion; a second failure goes to the CEO. QA did not edit the eval case and does not re-run it; no re-trial is recorded here.
