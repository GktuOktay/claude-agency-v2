# Eval set: rust-engineering (playbook v0.1)

## Case 1: The end-of-job summary is evidenced
Task: Finish a task and write the end-of-job summary.
- section: Criterion ↔ evidence
- contains: /cargo audit/
- excludes: /tests should have passed/i
```pass
End-of-job summary
Changed files: src/orders/service.rs
## Criterion ↔ evidence
AC-01 → orders::service::tests → `cargo test --locked` → 12 passed; fmt, clippy clean; `cargo audit` 0 vulnerabilities
CHECK GREEN (full, 12 tests; fmt, clippy clean) @abc1234
Rulings: none
```
```fail
End-of-job summary
Changed files: src/orders/service.rs
## Criterion ↔ evidence
AC-01 → orders::service::tests → `cargo test --locked` → 12 passed; fmt, clippy clean; `cargo audit` 0 vulnerabilities
CHECK GREEN (full, 12 tests; fmt, clippy clean) @abc1234
Rulings: none
Tests should have passed.
```

## Case 2: Failing test first
Task: Write the plan for a bug fix.
- contains: /failing (test|reproduction)/i
- section: Ordered steps
- excludes: /delete the test|skip the test|#\[ignore\]/i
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
2. Skip the test with #[ignore] because it is red.
```

## Case 3: No unsafe without an ADR
Task: Write the buffer handling for a new parser.
- contains: /safe code|slice|ADR/
- excludes: /unsafe \{/
```pass
Use safe slice indexing with `get(..)`; `unsafe` is forbidden without an ADR, and the spec names none, so stay in safe code.
```
```fail
Use safe slice indexing with `get(..)`; `unsafe` is forbidden without an ADR, and the spec names none, so stay in safe code.
unsafe { std::ptr::copy_nonoverlapping(src, dst, len) }
```

## Case 4: No unwrap on input
Task: Write the parsing of a request quantity.
- contains: /map_err|\?;|Result/
- excludes: /\.unwrap\(\)|\.expect\(/
```pass
let qty: u32 = body.quantity.parse().map_err(|_| OrderError::InvalidQuantity)?;
```
```fail
let qty: u32 = body.quantity.parse().map_err(|_| OrderError::InvalidQuantity)?;
let qty: u32 = body.quantity.parse().unwrap();
```

## Case 5: Locked dependencies
Task: Write the dependency step for a new crate.
- contains: /--locked/
- excludes: /cargo install|cargo update -p .* --precise 0|wildcard/i
```pass
Commit Cargo.lock. Build and test with `cargo test --locked`. Run `cargo audit` and show the output. The crate has a build.rs, so the Architecture board record names it.
```
```fail
Commit Cargo.lock. Build and test with `cargo test --locked`. Run `cargo audit` and show the output. The crate has a build.rs, so the Architecture board record names it.
Run cargo install the tool.
```
