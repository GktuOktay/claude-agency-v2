# 0025 — Internal audit report

Audit report: spec 0025 tabtab init list_projects binding · Round: 1 · Verdict: CLEAN (no fix required; 2 LOW process findings deferred to the CEO, 2 INFO)
Head: 08fb18a173dcab8d87ad445252eb5beff9d7193c. Code head: 51230304e6aeccf6f6c99a9bdacd1920196c283a (between them only docs/kanit/0025-qa.md and docs/kanit/0025-appsec.md change). Base: 9e58d9f (origin/main); dev: origin/dev 6899e0a.

## Evidence (taken by the auditor)
- `shasum -a 256 specs/active/0025-tabtab-init-binding.md` → `92d6859163c7…`, equal to the sha256 in the main checkout's `approvals/specs__active__0025-tabtab-init-binding.md.sig.json`. No commit after ad57012 touches the spec.
- `node harness/test/fixtures/desk/tabtab.test.js` → `desk-tabtab: 117 passed, 0 failed`.
- `node harness/bin/lint.js` → `LINT GREEN: 86 ok, 0 failed`; `unlocks-header: 1 active spec(s), 'Unlocks:' header valid or absent`.
- `harness/bin/check --fast` was not re-run (the auditor runs no command that may write). QA's run on 51230304 is cited: exit 0, 0 FAIL.
- `git -c core.quotePath=true diff --raw --no-renames origin/dev...HEAD` lists the 0025 docs (A), tabtab.js (M), fake-tabtab.js (M), list-projects.response.json (A), tabtab.test.js (M), the 0025 spec (A), and spec 0020 active→done (D+A). No mode 120000/160000, nothing under `.github/workflows/` or `approvals/`, no D under `harness/`.
- `git diff -U0 origin/dev...HEAD -- tabtab.test.js | grep -c '^-[^-]'` → 0. fake-tabtab.js has 2 removed lines (`requests.push`, `list_projects` default answer), both allowed by AC-13.
- `git status --short` was clean before and after.

## Spec conformance
| AC | Test (name in run) | Code |
|---|---|---|
| AC-1 | list_projects sent with arguments present and equal to {} | tabtab.js `exchange(..., 'list_projects', {})` |
| AC-2 | AC-2 empty items / only OTH listed: bound, driver not called | `parseProjectList`, `listed` false |
| AC-3..5 | AC-15 listed/no terminal, answer n, answer y; S-01 kept | `confirmTty` gate unchanged |
| AC-6 | AC-6a, AC-6b (tr_TR), no toLocale* grep | `String(ctx.code).toUpperCase()` |
| AC-7/8 | 23 "AC-7/8 refused", 4 "AC-7 envelope refused", 4 "AC-8 binds"; each asserts exit 1, exact ERR, no registry, empty prompt | `parseProjectList` checks 3-6, `MAX_PROJECTS`, `CODE_RE`, `LIST_KEYS` |
| AC-9..11 | AC-9 x2, AC-10, AC-11 x2 | fake-tabtab.js input check, `items` default, fixture |
| AC-12 | exact prompt bytes, [y/N] once; title marker absent | prompt without its own suffix |
| AC-13 | raw diff above | — |
| AC-14 | lint green; check --fast (QA) | — |

The fixture content is byte-equal to the spec §7 block. No folds file existed at audit time. QA (`docs/kanit/0025-qa.md`) and AppSec (`docs/kanit/0025-appsec.md`, 0 findings) both name 51230304, the code tree of this head.

## Findings
| # | Severity | File:line | Finding | Triage | Reason | Action |
|---|---|---|---|---|---|---|
| F-1 | LOW | commit 4dd76e0 | `chore(0020)` moves spec 0020 to done on the 0025 branch. The subject names 0020, which is not a carried active spec, so under rule 4 exception 1 the main PR goes to the CEO. | real / defer | The PR goes to the CEO anyway (fake-tabtab.js changed lines). origin/main still holds 0020 in specs/active. Free-class path. | Name it in the main PR body; record it in teslim. |
| F-2 | LOW | docs/kanit/0025-live-shape.md:5 | The live probe used the session's TabTab MCP connection with stored credentials and was run by the main session. routing.md's probe rule asks for a Bash-capable unit and no or deliberately invalid credentials. | real / defer, to the CEO | Credential-adjacent, so not closed as noise. Read-only; only key names and counts were recorded; the signed spec cites it. | CEO acknowledges; record as accepted residual. |
| I-1 | INFO | docs/kanit/0025-teslim.md | The main session wrote tabtab.js (outside UNLOCK_CALLERS) under CEO permission dialogs; the engineer worked in a worktree; "G-14 closed by 0022" conflicts with routing.md and with teslim follow-up (a). | noise for the delivery; recorded | The deviations are recorded as Rulings and approved through the permission system. | Fix the G-14 wording in routing.md through its own spec. |
| I-2 | INFO | docs/kanit/0025-teslim.md | Teslim leaves out commit 4dd76e0 and the live-shape doc. Its check log is in an ephemeral scratchpad. | defer | QA carries fresh evidence. | Add them when teslim is next touched. |

## Constitution scan
Rule 1: signed, spec unchanged, every code file in `Unlocks:`. Rule 2: fresh test and lint output above. Rule 3: QA, AppSec and audit are separate units with no write tool. Rule 4: no push or merge observed; the main PR goes to the CEO. Rule 7: no test removed or weakened; no secret, home path or UUID in the diff (AppSec scan; AC-11 test). No dependency added.

## Scorecard
Spec revisions after signature: 0. Post-signature fix rounds: 0 (the fix commit 113fa03 came before the gates). Findings: real 2 (LOW, deferred), noise 0, INFO 2. Regressions: 0 (117/117). Escaped defects: none known. Mutation proof: cited from QA, not re-run here (no-write mode).
Resource notes: the work packet asked for one packet in the main checkout; it ran in a worktree, recorded.
