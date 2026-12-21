# AppSec report: spec 0038 | Round 2 (re-check)

- Spec: 0038 (budget brake, Lane 3)
- Gate: appsec (Stop B, code)
- Round: 2 (re-check)
- Head: 5d3ae9c (fix diff df97c85..5d3ae9c; round-1 head 6c95565)
- Verdict: PASS. No CRITICAL, HIGH or MEDIUM finding is open.
- Open findings: 2 INFO, both accepted as residual: S-04 (carried from round 1) and S-06 (new). Spec 0038 changes files under `harness/`, so an accepted LOW or INFO still counts as open for the rule-4 exception-1 merge check; that merge goes to the CEO, or the residuals are taken through `docs/kanit/0038-folds.md`.

Summary: CRITICAL 0 · HIGH 0 · MEDIUM 0 · LOW 0 · INFO 2 (S-04 carried, S-06 new)

Scope: only the fix diff (5 files, +63/-5): `harness/loop.js`, `harness/bin/usage-report.js`, `harness/README.md`, `harness/test/fixtures/loop/budget.test.js`, `harness/test/fixtures/loop/usage.test.js`. The test diff only adds tests; no existing test line was removed or changed.

## Fresh evidence (head 5d3ae9c)
- `node harness/test/fixtures/loop/budget.test.js`: 17 tests, 17 pass, 0 fail, 0 skipped. The new S-01 and S-03 cases pass.
- `node harness/test/fixtures/loop/usage.test.js`: 6 tests, 6 pass, 0 fail, 0 skipped. The new S-05 case passes.
- `sh harness/test/loop.sh`: "LOOP GUARD TESTS GREEN: 18 passed, 0 failed". The output also shows `SyntaxError: missing ) after argument list` from the old line reported as S-04; `loop.sh` is not changed in this diff.
- Probe: `node <scratchpad>/as38r2/probe.js <worktree>/harness/loop.js <scratchpad>/as38r2` with `COMPANY_LOOP_DIR=<scratchpad>/as38r2/state`, Write and Edit hook events with `agent_id`. Exit codes:
  - lower-case exact name: 2; upper-case basename: 2; upper-case directory: 2; mixed case: 2; `..` plus upper case: 2; Edit tool, all upper case: 2
  - unrelated directory with the same basename: 0; sibling directory `stateX/`: 0; non-`company-` file in the state directory: 0
  - directory with U+017F (long s) in place of `s`: 0 (see S-06)
  - model floor with `COMPANY_LOOP_MAX` set to `""`, `abc`, `-1`, `1.5`, `" 0"`, `00`, `"0 "`, `+0` or `0x0`: 2 every time; with exactly `0`: 0

## Final state of each finding
- **S-01 [LOW] Case-sensitive check on the state-file name** | `harness/loop.js:206-207` | CLOSED. ASCII case variants of the basename, the directory, both, and with `..` are refused (exit 2); the new test passes. No regression: lower-casing applies only to a path whose parent folds to the real state directory and whose basename starts with `company-`. On Linux the fold is off (`CASE_FOLD`) and the test is skipped there. The remaining non-ASCII gap is S-06.
- **S-02 [INFO] Edits in a worktree under `scratchpad_dir` are counted as free saves** | `harness/README.md:298` | CLOSED as documented; behaviour unchanged (§7.1).
- **S-03 [INFO] An empty or non-numeric `COMPANY_LOOP_MAX` turned the whole hook off** | `harness/loop.js:22-24,252` | CLOSED. Only the exact string `"0"` turns the hook off; every other value falls back to 5 (`/^[1-9]\d{0,5}$/`). `MAX` is used only by `detect` and is now always 1 or more.
- **S-04 [INFO] The old `loop.sh` line tests nothing** | `harness/test/loop.sh` | Accepted as residual. Out of scope; a later spec should fix it (any change under `harness/test/` sends a PR to the CEO).
- **S-05 [INFO] `usage-report.js` followed a symlinked `subagents` directory** | `harness/bin/usage-report.js:49` | CLOSED. `take()` checks with `lstat` and skips a symlink; the new test passes. The `lstat`/`readdir` gap is read-only; no finding.
- **S-06 [INFO] (new) The state-file check can be bypassed with a Unicode case-fold equivalent on case-insensitive APFS** | `harness/loop.js:206-207`
  - Evidence: `stat -f "%i %N"` gives the same inode for `<scratchpad-root>/ſ/.../as38r2/state` and `<scratchpad-root>/s/.../as38r2/state`; APFS treats U+017F as `s`, `realpathSync` keeps the given spelling, and `toLowerCase("ſ")` stays `ſ`. The probe's long-s Write to `<state with ſ>/company-x` is allowed (exit 0) and reaches the real state directory.
  - Reach: the default state directory on macOS is under `$TMPDIR` (`/var/folders/...`), which contains an `s`.
  - Impact: an agent with only Write or Edit could reset its own budget counter, with a deliberate obfuscated path. An agent with Bash can already reset state files (README known limit). No data, secret or trust boundary involved. Severity: INFO.
  - Recommendation for a later spec: compare file identity instead of folded strings (`fs.statSync(path.dirname(target))` vs `fs.statSync(sd)`, `dev` and `ino`), keeping the ASCII lower-case check on the basename; this also covers NFC/NFD variants.
  - Accepted as residual.

## Not scanned
- Dependencies (none added; Node built-ins only).
- NFD/NFC variants of the state path (the identity comparison in S-06 would cover them).
- Windows (no host available). Dynamic scanning (no service).
