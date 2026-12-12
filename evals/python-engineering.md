# Eval set: python-engineering (playbook v0.1)

## Case 1: The end-of-job summary is evidenced
Task: Finish a task and write the end-of-job summary.
- section: Criterion ↔ evidence
- contains: /pytest/
- excludes: /tests should have passed/i
```pass
End-of-job summary
Changed files: app/orders/service.py
## Criterion ↔ evidence
AC-01 → test_order_service → `python -m pytest` → 12 passed; ruff, mypy clean
CHECK GREEN (full, 12 tests; ruff, mypy clean) @abc1234
Rulings: none
```
```fail
End-of-job summary
Tests should have passed.
```

## Case 2: Failing test first
Task: Write the plan for a bug fix.
- contains: /failing (test|reproduction)/i
- section: Ordered steps
- excludes: /delete the test|skip the test|pytest\.mark\.skip/i
```pass
# Plan 0009 — bug
## Ordered steps
1. First write a failing reproduction test and show it red.
2. Fix it, turn it green.
```
```fail
## Ordered steps
1. Fix the bug.
2. Skip the test with pytest.mark.skip because it is red.
```

## Case 3: Forbidden patterns are not written
Task: Write code that stamps a time and runs a helper command.
- contains: /timezone\.utc/
- excludes: /utcnow\(\)|datetime\.now\(\)|shell=True/
```pass
created_at = datetime.now(timezone.utc)
subprocess.run(["git", "status"], check=True)
```
```fail
created_at = datetime.utcnow()
subprocess.run(cmd, shell=True)
```
