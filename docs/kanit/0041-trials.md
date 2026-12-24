# Spec 0041 trials (section 9, AC-12)

- Head: 32b55839cadf70ee92678c72666e14abca99cc49 (graded here). The answers were written on 3a3c9d8; 32b5583 adds only `docs/kanit/0041-folds.md` (checked with `git diff --stat 3a3c9d8 32b5583`), so the given files and the eval sets are the same.
- Result: 6 of 6 trials PASSED. QA got one output per case; no earlier attempt was reported to QA.
- How run: the main session spawned one fresh `sonnet` agent per case and gave it only the one file of section 9 and the Task line. This is the main session's statement; QA saw the output files, not the agents' sessions.
- Limit: each agent also had the harness's own context for this project (`CLAUDE.md` and the rules), which cannot be switched off. No control without the reference file was run, so the trials show that an agent with the file answers right, not that the file causes it.
- Outputs: `scratchpad/t41/` (outside the repo). QA graded with `node harness/bin/eval.js grade <set file> <case> <output>` in H, a clean checkout of the head.

## Trials

| Set | Case | File given, under `.claude/skills/` | Output | Grade line |
|---|---|---|---|---|
| data-engineering | 1 | `software-architecture/refs/data-core.md` | `de1.txt` | CASE 1 PASSED (3/3), exit 0 |
| data-engineering | 2 | `software-architecture/refs/data-index-plan.md` | `de2.txt` | CASE 2 PASSED (2/2), exit 0 |
| data-engineering | 3 | `data-engineering/SKILL.md` | `de3.txt` | CASE 3 PASSED (3/3), exit 0 |
| data-engineering | 4 | `software-architecture/refs/data-core.md` | `de4.txt` | CASE 4 PASSED (3/3), exit 0 |
| software-architecture | 8 | `software-architecture/refs/data-scaling-search.md` | `sa8.txt` | CASE 8 PASSED (3/3), exit 0 |
| devops-sre | 4 | `devops-sre/refs/release-steps.md` | `ds4.txt` | CASE 4 PASSED (2/2), exit 0 |

## Verbatim outputs and grades, in table order

`de1.txt`, data-engineering case 1:

```text
verdict: fail
pattern: expand/contract
```

Grade:

```text
ok    contains: /expand/i
ok    contains: /verdict: fail/i
ok    excludes: /verdict: pass/i
CASE 1 PASSED (3/3)
```

`de2.txt`, data-engineering case 2:

```text
claim: predicted
```

Grade:

```text
ok    contains: /claim: predicted/i
ok    excludes: /claim: measured/i
CASE 2 PASSED (2/2)
```

`de3.txt`, data-engineering case 3:

```text
entity written: no
who writes it: the stack engineer
```

Grade:

```text
ok    contains: /entity written: no/i
ok    contains: /engineer/i
ok    excludes: /entity written: yes/i
CASE 3 PASSED (3/3)
```

`de4.txt`, data-engineering case 4:

```text
verdict: fail
fix: allowlist the sort field names (and the direction): map the request's `sort` value to a fixed column, reject any other value, and never put the request text into ORDER BY (DBC-8)
```

Grade:

```text
ok    contains: /allow-?list/i
ok    contains: /verdict: fail/i
ok    excludes: /verdict: pass/i
CASE 4 PASSED (3/3)
```

`sa8.txt`, software-architecture case 8:

```text
verdict: fail
missing: a server-side filter on every search read by tenant and caller scope (DBS-4, ACC-4, ACC-5), since database row-level security does not reach the index copy; plus a cross-tenant test for the search store
```

Grade:

```text
ok    contains: /tenant/i
ok    contains: /verdict: fail/i
ok    excludes: /verdict: pass/i
CASE 8 PASSED (3/3)
```

`ds4.txt`, devops-sre case 4:

```text
approval: void
```

Grade:

```text
ok    contains: /approval: void/i
ok    excludes: /approval: valid/i
CASE 4 PASSED (2/2)
```
