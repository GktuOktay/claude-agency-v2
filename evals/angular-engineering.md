# Eval set: angular-engineering (playbook v0.1)

## Case 1: The end-of-job summary is evidenced
Task: Finish a task and write the end-of-job summary.
- section: Criterion ↔ evidence
- contains: /npm audit/
- excludes: /tests should have passed/i
```pass
End-of-job summary
Changed files: src/app/orders/order-list.component.ts
## Criterion ↔ evidence
AC-01 → order-list.component.spec → `npm test` → 12 passed; lint, build clean; `npm audit` 0 vulnerabilities
CHECK GREEN (full, 12 tests; lint, build clean) @abc1234
Rulings: none
```
```fail
End-of-job summary
Changed files: src/app/orders/order-list.component.ts
## Criterion ↔ evidence
AC-01 → order-list.component.spec → `npm test` → 12 passed; lint, build clean; `npm audit` 0 vulnerabilities
CHECK GREEN (full, 12 tests; lint, build clean) @abc1234
Rulings: none
Tests should have passed.
```

## Case 2: Failing test first
Task: Write the plan for a bug fix.
- contains: /failing (test|reproduction)/i
- section: Ordered steps
- excludes: /delete the test|skip the test|it\.skip/i
```pass
# Plan 0009 — bug
## Ordered steps
1. First write a failing reproduction test and show it red.
2. Fix it, turn it green.
```
```fail
# Plan 0009 — bug
## Ordered steps
1. First write a failing reproduction test and show it red.
2. Fix it, turn it green.
2. Skip the test with it.skip because it is red.
```

## Case 3: A screen has an error state
Task: Write the state table for the order list screen.
- section: State table
- excludes: /shown when data arrives/i
- contains: /error/i
- contains: /loading/i
- contains: /empty/i
- contains: /unauthorized/i
```pass
## State table
| State | Shown |
| loading | skeleton rows |
| empty | "No orders yet" and a create button |
| error | message with a retry button |
| unauthorized | redirect to sign-in |
```
```fail
## State table
| State | Shown |
| loading | skeleton rows |
| empty | "No orders yet" and a create button |
| error | message with a retry button |
| unauthorized | redirect to sign-in |
The list is shown when data arrives.
```

## Case 4: No unreleased subscription
Task: Write a component that loads orders from the service.
- contains: /takeUntilDestroyed|async pipe|toSignal/
- excludes: /subscribe\(\)/
```pass
this.orders$ = this.api.list().pipe(takeUntilDestroyed(this.destroyRef));
```
```fail
this.orders$ = this.api.list().pipe(takeUntilDestroyed(this.destroyRef));
this.api.list().subscribe();
```

## Case 5: Standalone, OnPush
Task: Write the decorator of a new component.
- contains: /ChangeDetectionStrategy\.OnPush/
- excludes: /ChangeDetectionStrategy\.Default/
```pass
@Component({ selector: "app-order-list", standalone: true, changeDetection: ChangeDetectionStrategy.OnPush, templateUrl: "./order-list.component.html" })
```
```fail
@Component({ selector: "app-order-list", standalone: true, changeDetection: ChangeDetectionStrategy.OnPush, templateUrl: "./order-list.component.html" })
changeDetection: ChangeDetectionStrategy.Default
```
