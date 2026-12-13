# 0030 spec-critic round 1: fold table

Spec: `specs/draft/0030-python-engineer.md` (unsigned draft). Round 1, no HIGH. Folded into the spec text; no further round required.

| Finding | Severity | Section / AC changed | Change |
|---|---|---|---|
| M1 | MEDIUM | Summary (Delivery), Work packets (Waves) | P1, P2, P3 all write signature-gated paths (`policy.js:211,215,217`); all run sequentially in the main checkout (G-14); parallel only for `docs/kanit/` |
| M2 | MEDIUM | Summary (Delivery), Work packets (Waves, P2/P3 rows) | Order P1 -> P3 (`core.yml`) -> P2 (profiles); `check --fast` only after all three |
| M3 | MEDIUM | Header `Unlocks:`, Summary (Change), AC-7, §9 AC-7 row, §12 T-5/T-9, Work packets P2/P3 | AC-7 adds the polyglot agent body (job B clause, "Python 3.12 is ready") -> Python target routes to `python-engineer`; `docs/architecture/STACK.md` (Python row only, uncommitted working-tree change from other work left alone) added to Unlocks and P2; `site-data.js` polyglot card text added to AC-7 and P3 |
| L1 | LOW | AC-10, §7, §9 AC-10 row, Assumptions | Commands named: `agency-config.js init --answers <f> --out <tmp>` then `effective --json <tmp>`; "must not enable undefined" sentence dropped (`buildInit` rejects non-option values, L534; noted in Assumptions) |
| L2 | LOW | AC-14 | "output contains CHECK GREEN (fast)" / "(full)" |
| L3 | LOW | AC-13, §9 AC-13 row | grep exit semantics stated (exit 1 with count 0 is pass); positive scope check: changed set subset of Unlocks + work-packet files + `docs/kanit/0030-*` |
| L4 | LOW | AC-2, AC-4, §9 AC-2/AC-4 rows | Exact `grep -c -F` phrase per statement |
| L5 | LOW | Assumptions | Onboarding matrix test (`helper.js:324-328`) stack subsets 32 -> 64: slower full check, not a failure |
| I2 | INFO | Summary (Merge note) | CEO signature does not by itself approve the `main` merge (`harness/` files at Lane 2: CEO merges) |
| I3 | INFO | §13 Out of scope | `showcase/` and `agency-tower` roster files out of scope; follow-up |

Header `Status:` unchanged (Draft). Lane 2 kept. No signature touched.

## Round 2 (delta, 2026-12-12)

Each finding was checked in the source before folding. No open question remains; Q-1 resolved (R-2 confirmed, Lane 2, signature covers the two changed `helper.js` lines).

| Finding | Severity | Disposition | Section / AC changed |
|---|---|---|---|
| D1 `effective --json` has `effective.units`, no `units.enable`; the dotnet negative case was false under solo-web | MEDIUM | Confirmed (`agency-config.js:364,415,549,824`). Read `effective.units`; both cases use profile mobile-studio (disables the unit); default `--root`, `--out`, `--answers` JSON named | AC-10, §9 AC-10 row |
| D2 image has only `python3`, `python3-venv` | MEDIUM | Confirmed (`Dockerfile:19`). `python3 -m venv` first, then `python -m pip/pytest/ruff/mypy/pip_audit`; noexec rule kept | AC-4, §9 AC-4 row, Assumptions |
| D3 five `24`s on `helper.js:213,233` | LOW | Confirmed. All become `25`, numstat stays `2 2` | AC-13 (a), Summary (Lane), Assumptions R-2 |
| D4 `UNITS` group and row; stale `(16 set)` | LOW | Confirmed. Group `u2`, row 10 (page code never reads `row`); `WRITE` row; count number dropped (26 sets now) | AC-11, T-9, §9 AC-11 row |
| D5 skill description `Playbook:`, at least 30 chars | LOW | Confirmed (`lint.js:41,209`); nine sections of `lint.js:11` | AC-3 |
| D6 STACK.md clause stale | rejected by main session | Kept: the unrelated TabTab hunk is uncommitted in the main checkout; never staged | AC-7 |
| D7 not finished by critic | checked | Validate step = `agency-config.js validate` + `sh harness/test/agency.sh` (AC-9); profile md/yml formats match `helper.js:216-239` (AC-12); `lint.js` has no byte limits (AC-2, AC-3 limits are spec-own); README row shape = line 69; routing row 10 and `polyglot-engineer.md:13` text match; marker shape matches dotnet/react; `agency.sh` runs with `sh`, not `bash` (AC-13) | AC-2, AC-4, AC-7, AC-9, AC-12, AC-13 |
| Size | n/a | 25,530 -> under 25,300 bytes: §10 diagram dropped (no topology), repetition cut in Summary, §2, §9, §13, Assumptions | §2, §10, §13, Assumptions |
