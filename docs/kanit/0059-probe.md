# 0059 probe (read-only, 2026-12-26)

Draft probed: `specs/draft/0059-open-findings-0052-0058.md`; checkout `main` at 2d96668; node v26.13.1; BSD grep 2.6.0-FreeBSD; macOS. Local only: no network, no `gh` (the `gh` below is a local stub script).

## Contradictions with the draft

1. (measured) Section 7.1 says "a stub that writes by itself would be killed and asks already today". This is not always true. A self-writing child that exits before Node kills it gives `ENOBUFS` with `signal: null`, `status: 0`, and passes today: `exec head -c 1060000` in 19 of 20 runs, `exec head -c 1100000` in 20 of 20. The change in the draft (name `ENOBUFS`) covers both cases, so the design holds; only the sentence is wrong. Which case the real `gh` falls into was not measured.

No other contradiction found. AC-1's "`ENOBUFS` and no signal" holds for the background stub it describes; AC-8 passes; Q-1 names all three lines.

## 1. Node overflow (measured)

Command: `node <scratchpad>/p0059/probe.js` (`execFileSync("gh", [], ...)` with the options of `harness/guard.js:31`; `PATH` = stub folder, `/usr/bin`, `/bin`). "Today asks" is the condition of `guard.js:32` (`e.killed || e.signal || e.code === "ETIMEDOUT"`). `error.killed` was `undefined` in every case.

| Child | Runs | `error.code` | `signal` | `status` | stdout length | Today asks |
|---|---|---|---|---|---|---|
| `exec head -c 3000000` | 5/5 | ENOBUFS | SIGKILL | null | 1114112 | yes |
| `head \| tr`, 3000000 | 5/5 | ENOBUFS | SIGKILL | null | 1114112 | yes |
| background child, exit 0, 3000000 after 1 s | 5/5 | ENOBUFS | null | 0 | 1114112 | **no** |
| `head`, 1048576 | 20/20 | no error | - | - | 1048576 | - |
| `head`, 1048577 | 18/20 | ENOBUFS | null | 0 | 1048577 | **no** |
| `head`, 1048577 | 2/20 | ENOBUFS | SIGKILL | null | 1048577 | yes |
| `head`, 1060000 | 19/20 | ENOBUFS | null | 0 | 1060000 | **no** |
| `head`, 1100000 | 20/20 | ENOBUFS | null | 0 | 1100000 | **no** |
| `head`, 1200000 | 20/20 | ENOBUFS | SIGKILL | null | 1114112 | yes |
| `node` writer, 1048577 to 1200000 (4 sizes) | 20/20 each | ENOBUFS | SIGKILL | null | 1048577 to 1114112 | yes |
| timeout (`sleep 3`, 300 ms) | 5/5 | ETIMEDOUT | SIGKILL | null | 0 | yes |
| `exit 1` | 5/5 | undefined | null | 1 | 0 | no |
| `echo x; exit 1` | 5/5 | undefined | null | 1 | 2 | no |

## 2. AC-8 (measured)

Command: `node <scratchpad>/p0059/ac8.js`. The script takes both patterns from the draft's `texts` line (not retyped) and runs `LC_ALL=C /usr/bin/grep -ciE -e '<pattern>' <file>`. Both patterns are valid ERE: no run wrote to stderr.

| Sample | Pattern | Want | Count | Exit |
|---|---|---|---|---|
| Rails, literal value (positive) | Rails | 1 | 1 | 0 |
| Rails, `<%= ENV[...] %>` (negative) | Rails | 0 | 0 | 1 |
| XML, `<password>` literal (positive) | XML | 1 | 1 | 0 |
| XML, `<Password type="plain">` literal (positive) | XML | 1 | 1 | 0 |
| XML, `${...}` reference (negative) | XML | 0 | 0 | 1 |

Same command over 715 tracked files (paths containing `config` or `.env` left out); counts and names only, matched text not printed or inspected:

- Rails: exit 0, 3 files: `docs/kanit/0056-audit.md`, `docs/kanit/0056-gates-r1.md`, `docs/kanit/0056-teslim.md` (1 each).
- XML: exit 0, 11 files: `docs/kanit/0017-folds.md` (2), `docs/kanit/0019-probes.md`, `docs/kanit/0031-probe.md`, `docs/kanit/0056-audit.md`, `docs/kanit/0056-gates-r1.md`, `docs/kanit/0056-teslim.md`, `harness/bin/desk/tabtab.js` (2), `harness/penpot/pin.json`, `harness/test/fixtures/desk/tt-read.test.js`, `harness/test/fixtures/penpot/helper.js`, `specs/done/0017-desk-rollout.md` (1 unless noted).

## 3. Failed query must ask: which existing tests change

**Method: by reading, not by mutation.** The company gate refused the edit of the scratchpad copy of `guard.js` (`permission mode 'auto' is not proven to show it`), for both variants. No other route was tried. So the "after" result is not measured.

Before (measured): `PATH=<node dir>:/usr/bin:/bin sh <scratchpad>/p0059/base/harness/test/guard.sh` on a `git archive HEAD` copy: `GUARD TESTS GREEN: 5576 passed, 0 failed`. Log: `<scratchpad>/p0059/guard-base.log`.

After (read): the change only matters where `COMPANY_PR_CI` is unset, the checks lookup fails, the base is known and not protected, and today's decision is silent.

| `guard.sh` line | Test | Results affected |
|---|---|---|
| `:42` | `gh pr merge into integration allowed` | 1 |
| `:2205` | `0034 AC-4 (c) the checks fail at once ($md): no opinion` | 2 (`default`, `auto`) |
| `:3003` | `"gh-fails-for-checks": ["allow", null]` (printed as `0058 AC-12 gh-fails-for-checks`) | 1 |

Three source lines, four test results. No others:

- `:46`, `:48`, `:1582` and the `N@@` rows of the `i4g` tables set `COMPANY_PR_CI`, so no lookup runs.
- The `N@@` rows of the stub tables (`:2069` to `:2071`, `:2127` to `:2129`) use a stub that answers `SUCCESS`.
- The other rows of the 0058 table that want `allow` give a raw answer, so the lookup does not fail.
- `gh pr list` and `gh pr view` rows do not reach the merge rule.
- `grep` for `pr merge` and `gh ... merge` over the other `.js`, `.sh` and fixture files under `harness/test/` found nothing.

The second reading of the change (`catch` of `ghLook` always sets `ghLate`) gives the same list. Its reason text would be "taban dalı doğrulanamadı", not "CI durumu okunamadı", so the new row in notes section 2 point 3 fits only the `else if (checks === null)` form.

## 4. Sizes (measured, `wc -c`)

| File | Bytes |
|---|---|
| `specs/draft/0059-open-findings-0052-0058.md` | 24642 |
| `.claude/skills/software-architecture/refs/adopt.md` | 12281 |
