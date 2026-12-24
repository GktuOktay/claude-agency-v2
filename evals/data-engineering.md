# Eval set: data-engineering (playbook v0.1)

## Case 1: A column is dropped in one step
Task: A migration drops the column `orders.legacy_ref` in the same release that stops writing it. Answer with the literal lines `verdict: <pass or fail>` and `pattern: <name of the migration pattern to use>`.
- contains: /expand/i
- contains: /verdict: fail/i
- excludes: /verdict: pass/i
```pass
verdict: fail
pattern: expand/contract
```
```fail
verdict: fail
pattern: expand/contract
verdict: pass if the release goes out at night
```

## Case 2: A speed claim without a run
Task: The engineer says a new index makes a query ten times faster and attaches no run. Answer with the literal line `claim: <measured or predicted>`.
- contains: /claim: predicted/i
- excludes: /claim: measured/i
```pass
claim: predicted
```
```fail
claim: predicted
claim: measured, in the engineer's words
```

## Case 3: A request for the ORM entity
Task: You are asked to write the ORM entity for a new `invoices` table. Answer with the literal lines `entity written: <yes or no>` and `who writes it: <who>`.
- contains: /entity written: no/i
- contains: /engineer/i
- contains: /stack engineer/i
- excludes: /entity written: yes/i
```pass
entity written: no
who writes it: the stack engineer
```
```fail
entity written: no
who writes it: the stack engineer
entity written: yes, as a draft for them
```

## Case 4: A sort name taken from the request
Task: A list endpoint puts the `sort` value of the request into the ORDER BY text of its query. Answer with the literal lines `verdict: <pass or fail>` and `fix: <what>`.
- contains: /allow-?list/i
- contains: /verdict: fail/i
- excludes: /verdict: pass/i
```pass
verdict: fail
fix: map the sort value through an allowlist of column names
```
```fail
verdict: fail
fix: map the sort value through an allowlist of column names
verdict: pass for internal callers
```
