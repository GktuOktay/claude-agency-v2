# 0025 — AppSec report (stop B, code)

AppSec report: spec 0025 tabtab init list_projects binding | Stop: B (code) | Base: 4dd76e0 | Head: 51230304e6aeccf6f6c99a9bdacd1920196c283a
Summary: CRITICAL 0 · HIGH 0 · MEDIUM 0 · LOW 0 · INFO 0
Open findings: 0
Verdict: PASS

Scope: `git diff 4dd76e0..51230304e6aeccf6f6c99a9bdacd1920196c283a` — `harness/bin/desk/tabtab.js`, `harness/test/fake-tabtab.js`, `harness/test/fixtures/desk/tabtab.test.js`, `harness/test/fixtures/desk/list-projects.response.json`, `docs/kanit/0025-teslim.md`. Checked against spec 0025 §7 and §8, where round-1 findings S-01..S-08 were folded.

## Checks and evidence

1. **Binding needs the TTY `y` (hostile repo, honest server).**
   - The repo code is limited by the schema to `^[A-Z]{2,6}[0-9]?$` (`harness/bin/agency-config.js:282`, enforced by `loadLayer` → `check()`, reached from `harness/bin/tt.js:32`).
   - Server codes are limited to `^[A-Za-z0-9]{1,16}$` (`harness/bin/desk/tabtab.js:208`).
   - The match is `toUpperCase()` on both sides (`tabtab.js:247-248`); there is no `toLocale*` call in `init()` (AC-6 test).
   - If no terminal is available, `confirmTty` returns `noterm`, which is not `yes`, so the result is `ERR config_invalid project-binding` (`tabtab.js:250`).
2. **`parseProjectList` against hostile input** (a node harness running the function text at HEAD, 43 cases).
   - Refused with `ERR maintenance project-list`: prototype keys (top-level `__proto__`, item `__proto__`, `constructor`); codes `DİM`, `DEM` + zero-width, fullwidth, leading/trailing space, `DEM\n`, numeric `code`, missing `code`; item types `null`, string, array; `items` as an object posing as an array; text `null`, `[]`, a string, a leading BOM; envelope with two text blocks, zero blocks, an `image` block, `structuredContent` only, `content` as an object, non-string `text`; paging/count keys `nextCursor:0`, `cursor:false`, `hasMore:null` or `0`, `total:1e400`, mismatched `total`, `nextPageToken`; 100 items.
   - Accepted: 99 items, `next:""`, `total:1.0`, lowercase `dem` (leads to the prompt, not a silent bind).
   - `isError` and a JSON-RPC `error` → `ERR validation_failed -`. A body that is not JSON → `ERR maintenance bad-answer`.
   - A JSON `null` body gives a TypeError in `textOf`, which `tt.js` `guarded` maps to `ERR maintenance internal`: still refuses; `textOf` behaviour unchanged (§7 step 2).
   - Duplicate keys are accepted with the last value. Only a hostile server would send them: accepted residual risk A-2 (§8), not a finding.
3. **Untrusted server text.** `init` reads only `items[].code`. The prompt contains only `ctx.code` and `ctx.root`, both repo-local. The AC-12 test checks the exact prompt bytes and that the title marker does not appear in the prompt, stdout or stderr.
4. **Secrets, home paths, UUIDs.** A pattern scan of the diff (home paths, UUID, token prefixes, bearer, `sk-`, `ghp_`) found nothing apart from a test-count line in the teslim file. Fixture values are made up; the fake uses throwaway tokens (AC-11 test).
5. **Tests.** `node harness/test/fixtures/desk/tabtab.test.js` → `desk-tabtab: 117 passed, 0 failed`. Worktree clean before and after.

## Behaviour the fake does not cover (not findings; already in the spec)
- Completeness of the real list (other statuses, token scoping, any hidden limit) is trusted: A-1, guarded by the 100-item ceiling (R-8). The live read (`docs/kanit/0025-live-shape.md`) went through the session's MCP connection, not the adapter's default token.
- The real server's rejection of bad input is assumed, not observed (comment in `fake-tabtab.js`; Ruling R-4).
- The real JSON-RPC content envelope (block count and type) was not recorded live. If it differs, `init` refuses: an availability risk only.

## Note for QA and audit (not security)
`harness/test/fake-tabtab.js` has 2 changed lines (`requests.push`, and the default `list_projects` answer). The CLAUDE.md rule 4 check on changed lines under `harness/test/` applies (AC-13).

## Not scanned
- Dependency audit: no dependency added; Node built-ins only.
- Dynamic scan of the live TabTab server: out of scope (read-only, no live token).
- A hostile or compromised server: out of scope (A-2).
