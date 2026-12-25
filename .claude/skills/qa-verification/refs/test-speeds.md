# Reference: test speeds and CI gates (on demand)

Read this when a brief names TST-8 or TST-9, or the spec has a CI, load, concurrency or rollback criterion. It is a reference, not a rule that overrides a signed spec; the file is read only for the signal named in the packet, and nothing here is evidence that a product meets any outside standard.

## Rules
- TST-1: Speed 1, each edit: unit, lint, types, tests of changed files; under 30 s (starting value). Speed 2, pull request and `dev` to `test`: integration on real dependencies, contract, affected end-to-end, static and secret scan; 2 to 5 min (starting value). Speed 3, once on the release head: concurrency, load, soak, fuzz (monkey testing counts as fuzz), property-based, mutation, failure injection, rollback drill.
- TST-2: The spec selects speed 3 layers by risk; others are reported `not selected: <reason>`, never passed.
- TST-3: A missed time target is reported; no test is dropped or weakened for it.
- TST-4: Money, stock, quota and uniqueness have a test with parallel writers.
- TST-5: Load, failure and rollback runs never touch production; synthetic data, a stop condition.
- TST-6: A rollback drill records its time (under 2 min, starting value) and proves the old version reads the new data.
- TST-7: A test tool is used only as its `STACK.md` row allows.
- TST-8: While coding only, select tests with the stack's own tool: `vitest related <files> --run`; `jest --findRelatedTests <files>`; `go test ./...` (its cache skips unchanged packages); .NET: `node harness/bin/affected-dotnet.js <repo>` in the agency checkout, then in the project repository `dotnet test '<path>'` for each printed project, the path single-quoted; the agency repository: `harness/bin/check --fast`; any other stack: the whole suite. A change to `.md` files alone, outside every source and test folder, runs no product test. With Vitest, Jest or Go, a deleted or renamed file, configuration, lockfile, test setup or unknown file type runs the whole suite (Go: `go test -count=1 ./...`); for .NET the script decides: `ALL:` runs the whole suite, `NONE` no product test. At delivery the whole suite really runs.
- TST-9: Test mix, starting values: about 80% unit and component tests, 15% API or service tests, at most 5% browser end-to-end, 10 to 20 critical journeys in total; form validation and edge cases are not tested in the browser. The mix guides new tests; it never justifies deleting, skipping or weakening an existing test (`CLAUDE.md` rule 7).
- CI-1: Product pull requests run lint, types, speeds 1 and 2, the ACC-3 test, and secret (with history), dependency and image scans with the tools `STACK.md` adopts; none adopted: reported `not run`, never passed.
- CI-2: One task PR carries one packet; dead code is not merged.

## Check
- check TST-1: the report places every test at speed 1, 2 or 3, one line each, in the form `<test>: speed <n>`.
- check TST-2: each speed 3 layer the spec does not select is reported `<layer>: not selected: <reason>`; none is shown as passed.
- check TST-3: a missed time target appears in the report as a finding, and the test count did not fall against the previous run.
- check TST-4: for money, stock, quota or uniqueness, a test with parallel writers exists, and it fails when the guard is broken in a temporary copy.
- check TST-5: the target of each load, failure or rollback run is not production, the data is synthetic, and the stop condition is written.
- check TST-6: the drill records its time and shows the old version reading the new data.
- check TST-7: each test tool in use has a `STACK.md` row that allows that use; otherwise it is a finding.
- check TST-8: the delivery evidence command runs the whole suite (no related, find-related, `--fast`, filter or single-project argument; Go: `-count=1`) and its output shows no cached result.
- check TST-9: where the change adds or removes tests, the report counts tests per layer and browser journeys; a new browser test for form validation or an edge case, or a test removed to meet the mix, is a finding.
- check CI-1: the pull request ran each named scan with an adopted tool, or the report says `not run`; the ACC-3 route test is among the runs.
- check CI-2: the pull request names one packet and adds no unused code.

## Not here
- Route and capability tests (the ACC-3 test itself): `.claude/skills/application-security/refs/access-scope.md`.
- Measuring a performance criterion and local versus test-server evidence: `.claude/skills/qa-verification/SKILL.md`, Method 6.
- Browser, mobile and accessibility end-to-end: `.claude/skills/qa-verification/refs/e2e-mobile-web.md`.

## Sources
none
