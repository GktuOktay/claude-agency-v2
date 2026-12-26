# 0053 architecture board, round 1 (2026-12-25, head: draft)

Verdict: pass, CONDITIONAL APPROVE (fold B53-1 to B53-3 before signature). Nothing was run. "(mk)" = board's model knowledge, not verified.

| Tool | Decision | Ground, condition |
|---|---|---|
| openapi-typescript 7.13.0 | APPROVE | dev only, types only, cheap to replace; maintenance mode accepted with an exit trigger (B53-3) |
| Prism CLI | TRIAL | one mock for every client; F-2 to F-5; B53-2, B53-4 |
| oasdiff 1.46.0 | APPROVE | one binary, no data or auth, deterministic; F-6 |
| Schemathesis 4.36.5 | TRIAL | only one that exercises the backend; 3.1 not verified (F-7); B53-7 |
| swift-openapi-generator 1.14.4 | TRIAL | first Swift product spec; B53-1 |
| Dart: swagger_parser 2.5.0 | TRIAL, not a default | only in the first Flutter product spec, after its licence is read; 3.1 weak |

- Both checks are needed: oasdiff sees the declared shape (also an operation or optional field the test data never reaches), Schemathesis sees behaviour (undocumented status, wrong body, input handling of API-8). Neither covers the other.
- Binding (file plus sha256 in the signed spec): the simplest correct option. It reuses the signature, no `harness/` change, consistent with ADR 0004. No new ADR; ADR stays due at `benimse`.
- STACK: 7.5 fits the five columns, `değerlendir` is right, no contradiction with a row or ADR. Python (CI tool) and Node (dev tool) rows are not affected.

## Open findings
- B53-1 MEDIUM: §6 says all new dependencies are dev dependencies. Generated Swift code needs runtime packages in the app, and a Dart client likely does too (mk). Fix, replace "New dependencies are pinned dev dependencies of the product repository, never of this one:" with: "The six tools are pinned build and test tools of the product repository, never of this one. Swift clients also ship runtime libraries (swift-openapi-runtime, swift-openapi-urlsession), and a Dart client may ship those its generated code imports; the product spec names them for the board:". STACK swift row adds: "uygulamaya çalışma zamanı kitaplığı ekler (`swift-openapi-runtime`, `swift-openapi-urlsession`)".
- B53-2 MEDIUM: Scarf reports at install time (mk), so `SCARF_ANALYTICS=false` on `prism mock` (F-3) does not stop it. Pinning the CLI may not pin its sub-packages. 5.15.11 is acceptable for the trial, not as a permanent freeze. Fix: API-12 as in B53-4; F-2 adds "on a fresh lockfile, with `scarfSettings` set"; STACK Prism row: "5.15.11; `package.json` `scarfSettings.enabled=false`; F-2 Scarf bulursa veya düzeltme gerekirse güncel sürüm, analitik kapalı".
- B53-3 MEDIUM: openapi-typescript peers TypeScript ^5 and newer majors exist (mk); F-1 installs TypeScript 5 and hides the conflict. Fix, append to F-1: "; then `npm i -D openapi-typescript@7.13.0` in a fresh React + TypeScript Vite app exits 0 without `--legacy-peer-deps`". STACK row adds: "çıkış: ürünün TypeScript sürümünü desteklemezse veya 12 ay sürüm çıkmazsa `@hey-api/openapi-ts`".
- B53-4 LOW: a static mock has no delay switch (mk), so the loading state cannot be tested against it reliably. Replace API-12 with: "- API-12: Tests of the empty, error and ready states run against a mock of the contract (Prism) with no backend; the loading state is tested by holding the client call. List operations carry a named example `empty`, every operation an error example, all synthetic. The mock is for development and tests only: bound to loopback, never in a production build; its install has analytics off (`\"scarfSettings\": {\"enabled\": false}` in `package.json`)."
- B53-5 LOW: API-1 still allows `.proto`, but API-10 to API-12 only work for OpenAPI. Fix: start the text of API-10, API-11 and API-12 with "For an OpenAPI contract:".
- B53-6 LOW: the Swift build plugin commits no generated files (mk). In API-11 replace "CI regenerates and fails on a difference" with "where generated files are committed, CI regenerates and fails on a difference".
- B53-7 LOW: generated inputs vary and 3.1 support is unproven. In API-10 after "never production" add: ", with a fixed seed; a product whose spec finds that Schemathesis cannot load the contract says so and relies on the comparison and its integration tests".
- B53-8 LOW: rationale incomplete (vulnerabilities F-12, maintainers, exit cost, "add nothing" alternative). Fix: §6 table row "| Add nothing: project integration tests and typed fixtures | no | no comparison with the contract and no shared mock for native clients |"; after the licences: "F-12 and the swagger_parser licence are closed before a tool's first product use." Each STACK row states its licence (`MIT`, `Apache-2.0`, or `lisans doğrulanmadı`) and "zafiyet taraması yapılmadı".
- B53-9 INFO: the emitted document can be read from the backend already running for Schemathesis; then `Microsoft.Extensions.ApiDescription.Server` is not needed. No text change required.
