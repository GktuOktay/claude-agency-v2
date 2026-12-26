# 0057 notes (before signature)

Source: card AGNCY-47, as passed by the main session. Measured 2026-12-25 on branch `spec/0051-delivery` by reading and grep only; nothing was run. Values are measured again at `<base>`.

## path-refs: false positives today
| Where | Span | Reason | Handling |
|---|---|---|---|
| `.claude/rules/routing.md` ("Settings patch") | `harness/bin/settings-patch.js` | planned file, not yet created | one-entry exception (R-3) |

No other missing path found in agents, `SKILL.md` files or rules for the four forms. Remove the exception when the applier lands.

## agent-model: false positives today
None. All agent files say `sonnet`, except `ops-steward` (`haiku`, not a gate) and `software-architect` (`opus`).

## skill-ceiling: facts
- 36 `SKILL.md` files today. The count and sizes will differ at `<base>`.
- `harness/*.js` is row 2 (enforcement) at `harness/policy.js:209`.
- Existing `harness/test/lint-rules.sh` cases that would break: the `zz-orphan` case (lines 398-401) and the 200/201-character `graph-usage` description cases (lines 537, 539). Spec 7.4 fixes both with added lines.

## site/index.html
`harness/bin/site-data.js` counts tests only from the hook test files (`HOOK_META`) and counts `SKILL.md` lines. It does not count lint rules or `lint-rules.sh` cases. Not added to `Unlocks:`.

## Self-checks cited (read, not run)
Line numbers in R-5 come from the card; all were read and match: `host-gate.sh:89-93` (unsigned spec: code and product-config writes ask) and `:509-510` (auto mode: unsigned code write denied), `policy-driver.js:316`, `question.test.js:74-86`, `budget.test.js:82` and `:105`.

## Loading the ceilings file (C57-4)
`lint.js` today requires `eval.js`, `policy.js` and `agency-config.js` and runs `site-data.js` and `secret-names.js`, all from its own folder; `COMPANY_LINT_ROOT` is set only by tests and unset by `harness/bin/check`. Parsing the file as text instead of `require` would need its own handling for syntax errors and shapes and is not shorter, so the design is unchanged.

## Gate round 1 fold, checked by reading
- AC-9: the matrix row is at `policy-driver.js:73`; `policy.sh` runs it and ends `POLICY TESTS GREEN`.
- AC-10: the `texts-0004` cases (`lint-rules.sh:227-229`) match only lines starting `- Unlocks: `, so a separate comment line does not affect them.
- `refs/` spans in `SKILL.md` files today all exist in their own skill folder.
