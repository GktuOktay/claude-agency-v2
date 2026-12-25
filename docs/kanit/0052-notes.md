# 0052 notes: evidence and quotes (not normative)

## 1. CEO input, relayed by the main session on 2026-12-25 (Plane cards, reduced)
- AGNCY-36: "a deterministic, zero-token way to pick only the tests affected by the current `git diff` while an engineer is coding (target: under 30 s, a starting value); a documents-only change selects no product test." Selection is for iteration only; a cached or skipped test is never evidence at delivery. Out: result cache as evidence, release train / batch gate, background runner that opens fix tasks, any change to the branch path.
- AGNCY-41, remaining: `graphify-out/hot-digest.md` of at most 1.5 KB without an LLM (module boundaries, most connected nodes, endpoints or entities only if the graph carries them); an engineer brief carries a graph excerpt of at most 15 lines. The spec 0037 brief script is not brought back.
- AGNCY-21, remaining: about 80 / 15 / 5, 10 to 20 critical journeys, form validation and edge cases not in the browser; starting values; never justifies deleting a test.
- Correction: the G-14 bullet in `routing.md` is reported stale.

## 2. Facts read in the source
- `harness/bin/check:15-87`: `--fast` selects suites by the `harness/README.md` map (`fast-map`), full set for any unmapped path, trigger, empty or uncomputable change set; prints `FAST: not delivery evidence`. It covers this repository only.
- `harness/README.md:216`: gates accept only `CHECK GREEN (full)`.
- `harness/bin/graph-refresh.sh:233-249`: runs `graphify update --no-cluster`, then swaps the output folder; a digest left there is removed at each refresh. `:291-303`: installed hooks pin the script hash.
- `harness/test/graph-refresh.sh:37`: the test stub writes only `{"nodes":[]}`; the real format is not in this repository.
- G-14: `harness/README.md:356` says closed by spec 0022. `harness/policy.js:341-375` reads the main checkout's `approvals/`; `:429-431` also requires the same file name in the main checkout's `specs/active/`. So the bullet's blocker is gone and this one limit remains. `policy.js:417` `UNLOCK_CALLERS` holds the four units the bullet names. See also `docs/kanit/0025-folds.md`, I-1 (in the worktree copy `.claude/worktrees/0034-fix1/`).
- `harness/bin/lint.js:450-454` pins only the lane-0 line and the last line of `routing.md`; `:695` session budget 33,539.
- `harness/bin/site-data.js:206-213`: the page reads `SKILL.md` description, `##` headings and line count; not `refs/` files and not rule text. `:137`: `tools.sh` is counted only for lines `t "notify:`.
- No lint rule checks `TST-` ids.

## 3. graphify 0.9.54, read in the installed package (not run)
- `watch.py:996-997`: the merged extraction has `nodes` and `edges`; `:957` also reads `links`.
- `build.py:406`: nodes carry `label`, `source_file`; `:225-231`: edges carry `confidence`.
- Not verified: the edge keys `source`, `target`; whether `id` and `confidence` are on every node and edge of a `--no-cluster` graph. Probe before the gates.

## 4. Shared files and quoted lines
- With 0050: `.claude/rules/routing.md`. 0050 (7.1) replaces the table rows `Lane 3 schema, heavy data work` and `icons, animation, store visuals`; it does not touch the G-14 bullet. It grows the file, so AC-10 compares with `<base>`, not with today.
- With 0051: none (0051 changes `harness/test/guard.sh`, `loop.sh`, `lint-rules.sh`, `harness/README.md`, `lint.js`, `site/index.html`; 0052 changes none of them).
- `test-speeds.md`, `graph-usage/SKILL.md`, `tools.sh`: in neither 0050 nor 0051 `Unlocks:`.
- Byte estimate for section 7.3: old bullet about 507, two new lines about 450. Not measured (no shell).

## 5. Not done by the author
No command was run: no criterion is rehearsed, no byte count measured.

## 6. Rehearsal in a scratch copy (another agent, on the round-1 text)
- The prototypes and their cases never ran: the guard refused the run. AC-1 to AC-9 and AC-13 are unrehearsed.
- `harness/bin/check` failed once on the timing case `Time: silent-path overhead at most 50 ms p95 over 50 runs`; probably load, unrelated to the edits, not rerun.
- `routing.md` bytes 14,976 to 14,923 with the round-1 lines; the round-2 line 2 adds about 42 (not measured).
- The text of sections 7.3 to 7.5 and the AC-11 figures changed after the rehearsal.
