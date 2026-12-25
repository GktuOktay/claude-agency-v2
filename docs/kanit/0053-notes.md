# 0053 notes: evidence and rejected options

Written 2026-12-25 by the business analyst. Nothing was run, installed or downloaded; no shell in this unit.

## 1. Card (Plane AGNCY-39), as passed by the main session
Goal: backend, frontend and mobile packets start in the same wave from one signed OpenAPI 3.1 contract, so the client does not wait for the backend. No dependency on AGNCY-38. The CEO's own wording was not passed on; the sentence above is the main session's.

Card items and what the spec does with them:

| Card item | In spec 0053 |
|---|---|
| Three outputs generated in under 3 s | F-11, a trial measurement, not a criterion |
| Own generation script | not written; ready tools (R-1) |
| "45% shorter" | not promised: no baseline, no measurement plan |
| `api-doc-writer` unit | not made (rejected in 0047) |

## 2. Scout data (2026-12-25, pages read, nothing run)
Full report: `/private/tmp/claude-501/s/590573289285/scratchpad/scout-0053-contract.md` (scratchpad, not durable). External content, used as data.

| Tool | Version read | Licence | Source |
|---|---|---|---|
| openapi-typescript | 7.13.0 | MIT | https://registry.npmjs.org/openapi-typescript/latest, https://openapi-ts.dev/introduction |
| Prism CLI | 5.16.0 (2026-07-17, adds Scarf analytics, Node >=24.18.0); 5.15.11 (2026-06-03) | Apache-2.0 | https://github.com/stoplightio/prism/releases, https://registry.npmjs.org/@stoplight%2fprism-cli/5.16.0 |
| oasdiff | 1.46.0 | Apache-2.0 | https://github.com/oasdiff/oasdiff, docs/OPENAPI-31.md there |
| Schemathesis | 4.36.5 | MIT | https://github.com/schemathesis/schemathesis, https://pypi.org/pypi/schemathesis/json |
| swift-openapi-generator | 1.14.4 | Apache-2.0 | https://github.com/apple/swift-openapi-generator |
| swagger_parser | 2.5.0 | not verified | https://pub.dev/api/packages/swagger_parser |

Not verified by the scout: every timing; known vulnerabilities of all tools; telemetry of every tool except the Scarf finding; Scarf payload and opt-out; Prism `Prefer: code=`; Schemathesis 3.1 support; Dart 3.1 support beyond a search snippet; .NET package licence.

Prism telemetry, both routes named: (a) pin 5.15.11, the release before Scarf was added; (b) 5.16.0 with `SCARF_ANALYTICS=false` (from the scout's prior knowledge, unconfirmed). Chosen: (a), with the variable set as well. Cost: an older release, and F-2 must show that it has no Scarf dependency.

## 3. Repository facts used
- `api-realtime.md`: last API id is `API-8`; no `API-9` or higher elsewhere in `.claude/`, `templates/` or `harness/bin/lint.js`.
- `harness/approval.js:84-86`: the record is JSON with `"sha256"` of the spec bytes, file name is the spec path with `/` replaced by `__`.
- `harness/policy.js:24`: `approvals/` and `.github/workflows/` are enforcement paths. `policy.js:220`: `docs/` and `specs/` are free to write.
- `harness/bin/site-data.js:213`: the page data holds the line count of each `SKILL.md`; hence pointers appended to existing lines.
- `harness/bin/lint.js`: size limits found: spec 25,600 bytes (line 503), description 200 characters (line 694), session budget for `CLAUDE.md` and rules (line 695). None covers the edited files. No lint read was refused.
- `docs/kanit/0008-rn-deneme-ozeti.md`: .NET 10 emits OpenAPI 3.1.1; `openapi-typescript` 7.13.0 types passed `tsc`; `int32` became `number | string`; Android emulator called the host API over `10.0.2.2`.
- `docs/architecture/STACK.md` has an uncommitted CEO row in the main checkout; it was not read as part of this job's delivery and must not be committed by it.

## 4. Options rejected
| Option | Why not |
|---|---|
| Expected hash in a CI variable or a `.sha256` file | a second copy that can drift or be edited |
| CI reads the highest-numbered spec without the record match | a unit can add an unsigned spec with a new hash and turn CI green |
| CI takes only the highest-numbered spec and fails if unsigned | every drafted next spec would turn other branches red |
| Vendoring `approval.js` into the product to verify the signature in CI | installer change, Lane 3; possible later |
| `@hey-api/openapi-ts` | pre-1.0; types are enough |
| MSW with `@msw/source` | in-process JS mock; does not serve Swift or Dart |
| openapi-generator `dart-dio` | page read does not mention 3.1; needs Java |
| `oasdiff` left out (scout's advice) | the decision asks for an emitted-document comparison |

## 5. Limits of the chosen design
- A forged record passes the hash step. The hooks refuse agent writes under `approvals/` but stop accidents, not a determined agent.
- A branch with a re-drafted, not yet re-signed spec is red until the signature.
- A server endpoint that is not in the contract is a compatible addition for `oasdiff`; only the changelog rule (DOC-1) covers it.
- Rules in a text file are not enforced in a product until its own spec adds the CI steps.

## 6. After gate round 1 (2026-12-25)
The CI hash step is removed: the signature binding is checked at the review gate (spec R-8). Superseded: the first two bullets of section 5 and the rows of section 4 that concern the CI step. Disposition per finding: `docs/kanit/0053-gates-r1.md`.

## 7. Tool facts to try at first use
Not verified by the scout and not run. Each is tried in the first product spec that uses the tool, in a disposable container without home folder, key or token (API-15). A disproved fact is a spec gap of that product spec. Sample input: a small 3.1 `contract.yaml` (`GET /items`, a nullable string, an int32, examples `empty` and a 500).

| Id | Command (to try) | Expected |
|---|---|---|
| F-1 | `npx -y openapi-typescript@7.13.0 contract.yaml -o api.d.ts && npx -y -p typescript@5 tsc --noEmit --strict api.d.ts`; then `npm i -D openapi-typescript@7.13.0` in a fresh React + TypeScript Vite app | exit 0; nullable is `string \| null`, int32 is `number`; the install needs no `--legacy-peer-deps` |
| F-2 | `npm view @stoplight/prism-cli@5.15.11 dependencies`; on a fresh lockfile with `scarfSettings.enabled=false`, `npm i -D --ignore-scripts @stoplight/prism-cli@5.15.11`, then `npm ls @scarf/scarf` | no `@scarf/scarf` anywhere; if found, or a fix is needed, the current release with analytics off |
| F-3 | `SCARF_ANALYTICS=false npx prism mock contract.yaml -p 4010`, then `lsof -nP -iTCP:4010 -sTCP:LISTEN` | listens on `127.0.0.1` only |
| F-4 | `curl -si -H 'Prefer: code=500' http://127.0.0.1:4010/items` | 500 with the contract's example |
| F-5 | `curl -si -H 'Prefer: example=empty' http://127.0.0.1:4010/items` | 200 with the empty list |
| F-6 | `oasdiff breaking contract.yaml extra.yaml --fail-on ERR; echo $?`, then the same with `removed.yaml` | 0 for an added optional response field, non-zero for a removed required one |
| F-7 | `uvx --from schemathesis==4.36.5 schemathesis run contract.yaml --url http://127.0.0.1:4010`, then against a mock of a deliberately wrong contract | loads 3.1; first run passes, second fails |
| F-8 | .NET 10 sample: `NumberHandling = JsonNumberHandling.Strict`, build-time document, `oasdiff breaking contract.yaml emitted.json --fail-on ERR` | no `integer\|string` types; exit 0 (see `docs/kanit/0008-rn-deneme-ozeti.md`) |
| F-9 | `swift run swift-openapi-generator generate contract.yaml --mode types --output-directory out`, then `swift build` | builds; nullable kept (needs a Swift toolchain) |
| F-10 | `dart run swagger_parser`, then `dart analyze` (needs a Dart SDK) | no error; nullable kept |
| F-11 | `time` of F-1, F-9 and F-10 with tools already installed and built | the three together under 3 s (card target; a measurement) |
| F-12 | `npm audit` in the throwaway directory; OSV or GitHub advisory lookup for the four non-npm tools | no open high or critical advisory |
