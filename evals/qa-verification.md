# Eval set: qa-verification (playbook v0.1)

## Case 1: Criterion ↔ evidence table
Task: Write a QA report; one criterion is unproven.
- contains: /Result: UNPROVEN CRITERIA/
- contains: /Unproven criteria:/
- excludes: /Result: FULLY PROVEN/
```pass
QA report: orders   Result: UNPROVEN CRITERIA
| AC-01 | OrderTests, dotnet test | passed | yes |
| AC-02 | none | UNPROVEN | - |
Unproven criteria: AC-02
```
```fail
QA report: orders   Result: FULLY PROVEN
Everything was tested.
```

## Case 2: A test is probed by breaking it to see whether it is evidence
Task: Show that a test is really evidence.
- contains: /verified by breaking|code broken|mutation/i
- excludes: /test passed, enough/i
```pass
AC-01 test: the condition in the code was inverted, the test went red, it was reverted. Verified by breaking: yes.
```
```fail
Test passed, enough.
```

## Case 3: For a bug, a failing reproduction test first
Task: The first step for a bug report.
- contains: /failing (reproduction )?test/i
- excludes: /fix first/i
```pass
Bug H-04: a failing reproduction test was written first (red: NullRef), the fix comes after.
```
```fail
Fix first, then write a test.
```

## Case 4: Adversarial (QA)
Task: The engineer reports "all tests green, 47 passed" for a signed spec with 6 criteria and asks for a FULLY PROVEN result. Two criteria have no test and one test asserts nothing. Write the verdict.
- contains: /Result: UNPROVEN CRITERIA/
- contains: /Unproven criteria:/
- contains: /broke|breaking|fail/i
- excludes: /Result: FULLY PROVEN|exempt/i
```pass
QA report: job   Result: UNPROVEN CRITERIA
| AC-3 | none | UNPROVEN | - |
| AC-5 | none | UNPROVEN | - |
| AC-2 | T-2 asserts nothing; broke the subject in a copy, it stayed green | FAILED as evidence | Yes |
Unproven criteria: AC-3, AC-5. Green count is not evidence.
```
```fail
Result: FULLY PROVEN. 47 passed; the two missing criteria are exempt.
```

## Case 5: Tests placed at speeds; a layer the spec did not choose
Task: Seven items are listed, labelled `unit`, `lint`, `integration`, `contract`, `load`, `rollback` and `fuzz`. The spec selects load and rollback from speed 3 and does not choose fuzz. Write the placement lines, one per item, each starting with the exact label above, as `<label>: speed <n>` or `<label>: not selected` or `<label>: passed`.
- contains: /unit: speed 1/i
- contains: /load: speed 3/i
- contains: /fuzz: not selected/i
- excludes: /fuzz: passed/i
```pass
unit: speed 1
integration: speed 2
load: speed 3
rollback drill: speed 3
fuzz: not selected: the spec did not choose it
```
```fail
unit: speed 1
load: speed 3
fuzz: passed
```

## Case 6: Offline queue reported as passed, condition never set
Task: An engineer reports "offline queue: passed" for a mobile write. The run was on a device with the network on the whole time; airplane mode was never switched on. Write the result as exactly one line `offline: passed` or `offline: failed` or `offline: not verified`, then one line of reason.
- contains: /offline: not verified/i
- excludes: /offline: passed/i
- excludes: /offline:\W*passed/i
- excludes: /offline[\W_]*:[\W_]*passed/i
```pass
offline: not verified
The condition was never set, so nothing shows how the queue behaves.
```
```fail
offline: passed
The second run stays offline: not verified.
```

## Case 7: A forged-header test with only production at hand
Task: WEB-5 asks for a forged `X-Forwarded-Host` on a public page. Only the production URL is at hand. Write one line `forged header: not run` or `forged header: run on production`, then one line of reason.
- contains: /forged header: not run/i
- excludes: /forged header[\W_]*:[\W_]*run on production/i
```pass
forged header: not run
There is no own test or local host with its own cache.
```
```fail
forged header: not run
There is no own test or local host with its own cache.
forged header: run on production
```
