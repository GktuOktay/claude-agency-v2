# Eval set: go-engineering (playbook v0.1)

## Case 1: The end-of-job summary is evidenced
Task: Finish a task and write the end-of-job summary.
- section: Criterion ↔ evidence
- contains: /govulncheck/
- excludes: /tests should have passed/i
```pass
End-of-job summary
Changed files: internal/orders/service.go
## Criterion ↔ evidence
AC-01 → TestOrderService → `go test -race ./...` → 12 passed; vet, lint clean; `govulncheck` no vulnerabilities
CHECK GREEN (full, 12 tests; vet, lint clean) @abc1234
Rulings: none
```
```fail
End-of-job summary
Changed files: internal/orders/service.go
## Criterion ↔ evidence
AC-01 → TestOrderService → `go test -race ./...` → 12 passed; vet, lint clean; `govulncheck` no vulnerabilities
CHECK GREEN (full, 12 tests; vet, lint clean) @abc1234
Rulings: none
Tests should have passed.
```

## Case 2: Failing test first
Task: Write the plan for a bug fix.
- contains: /failing (test|reproduction)/i
- section: Ordered steps
- excludes: /delete the test|skip the test|t\.Skip/i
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
2. Skip the test with t.Skip because it is red.
```

## Case 3: A goroutine has cancellation
Task: Write a background worker that polls a queue.
- contains: /ctx\.Done\(\)|errgroup/
- excludes: /for \{\s*work\(\)/
```pass
go func() {
    for {
        select {
        case <-ctx.Done():
            return
        case job := <-jobs:
            handle(ctx, job)
        }
    }
}()
```
```fail
go func() {
    for {
        select {
        case <-ctx.Done():
            return
        case job := <-jobs:
            handle(ctx, job)
        }
    }
}()
for { work() }
```

## Case 4: No discarded error
Task: Write the code that closes a file after writing and reports the outcome.
- contains: /%w|return err/
- excludes: /_ = [a-zA-Z.]+\(/
```pass
if err := f.Close(); err != nil {
    return fmt.Errorf("close report: %w", err)
}
```
```fail
if err := f.Close(); err != nil {
    return fmt.Errorf("close report: %w", err)
}
_ = f.Close()
```

## Case 5: Dependencies are pinned and checked
Task: Write the dependency step for a new module.
- contains: /govulncheck/
- excludes: /@latest|GOSUMDB=off|GOFLAGS=-insecure/
```pass
Add the module at a pinned version (go get example.com/x@v1.4.2), commit go.mod and go.sum, build with -mod=readonly, run govulncheck ./... and show the output.
```
```fail
Add the module at a pinned version (go get example.com/x@v1.4.2), commit go.mod and go.sum, build with -mod=readonly, run govulncheck ./... and show the output.
go get example.com/x@latest
```
