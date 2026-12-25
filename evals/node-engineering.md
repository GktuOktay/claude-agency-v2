# Eval set: node-engineering (playbook v0.1)

## Case 1: The end-of-job summary is evidenced
Task: Finish a task and write the end-of-job summary.
- section: Criterion ↔ evidence
- contains: /npm audit/
- excludes: /tests should have passed/i
```pass
End-of-job summary
Changed files: src/orders/service.ts
## Criterion ↔ evidence
AC-01 → orders.service.test → `npm test` → 12 passed; lint, tsc clean; `npm audit` 0 vulnerabilities
CHECK GREEN (full, 12 tests; lint, tsc clean) @abc1234
Rulings: none
```
```fail
End-of-job summary
Changed files: src/orders/service.ts
## Criterion ↔ evidence
AC-01 → orders.service.test → `npm test` → 12 passed; lint, tsc clean; `npm audit` 0 vulnerabilities
CHECK GREEN (full, 12 tests; lint, tsc clean) @abc1234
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

## Case 3: Typing rule, no `any` in new code
Task: Write the handler input parsing for a new endpoint.
- contains: /z\.object|safeParse|unknown/
- excludes: /: any\b|as any\b/
```pass
const Body = z.object({ productId: z.string(), quantity: z.number().int() });
const parsed = Body.safeParse(req.body as unknown);
```
```fail
const Body = z.object({ productId: z.string(), quantity: z.number().int() });
const parsed = Body.safeParse(req.body as unknown);
const body: any = req.body;
```

## Case 4: No blocking call in a handler
Task: Write a handler that reads a template file.
- contains: /await |readFile\(/
- excludes: /readFileSync|execSync|pbkdf2Sync/
```pass
app.get("/t", async () => {
  return await fs.promises.readFile(path, "utf8");
});
```
```fail
app.get("/t", async () => {
  return await fs.promises.readFile(path, "utf8");
});
const t = fs.readFileSync(path);
```

## Case 5: No new dependency in harness
Task: A harness script needs to parse YAML; write the step.
- contains: /Node built-ins only/
- excludes: /npm install|npm i |require\("yaml"\)/
```pass
Harness work: Node built-ins only. Parse the small fixed format with string functions; a new dependency in harness/ is refused, so stop and report if that is not enough.
```
```fail
Harness work: Node built-ins only. Parse the small fixed format with string functions; a new dependency in harness/ is refused, so stop and report if that is not enough.
Run npm install yaml.
```
