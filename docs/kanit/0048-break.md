# Spec 0048: break, roster-change and matrix runs

Base: `d92dbca2dae7aae10e130a81aefb5c740d6df719`. All runs in scratch clones; nothing committed.
Test command: `node harness/test/fixtures/agency/modes.test.js` or `node harness/test/fixtures/agency/helper.js matrix`.

## CB-2 fixtures

`origin/dev` at implementation: `a5ef891e041d85d1fc6c43264488f74d9fd391c8`. SHA-256 of `git show a5ef891:<path>` equals that of the fixture:

- `harness/agency/core.yml`: `0d94e8c18cdbd1c698921be1900bd2e59bd1dd98acb99482ee32e9eadb0dfe4d`
- `profiles/mobile-studio.yml`: `eeca5b99a567bb6a853838dac5570d930b2b1da6ef7837a3b564e8e800c8e51d`

`git diff --stat 43fd998 a5ef891` on both paths is empty: neither file differs from 43fd998.

## CB-5 break tests

| Case | Edit | Result |
|---|---|---|
| (a) | `' units '` to `' unit '` in the session start script, line 75 | **met**: exit 1, `modes: 4 failed`, the four AC-6 roster checks only (see below) |
| (b) | `'models: '` to `'model: '` in `modelsLine`, line 153 (same file) | **met**: exit 1, `modes: 3 failed`, the two AC-6 roster checks and the AC-6 `models:` line case (see below) |
| (c1) | `default: en` to `default: tr` | exit 1, onboarding pin only |
| (c2) | `design v4` to `design v5` in a comment | exit 1, onboarding pin only |
| (d1) | option `de` removed | exit 1, onboarding pin only |
| (d2) | `, dotnet` appended to `stacks` options | exit 1, onboarding pin only |
| (e) | `marketing` removed from the fixture `core.yml` | exit 1, both frozen pins, neither live check |

The FAIL line of (c1), (c2), (d1) and (d2), each followed by `modes: 1 failed`:

```
FAIL  AC-3 pin: onboarding.yml equals the 43fd998 literal, appended stacks options aside
```

(e):

```
FAIL  AC-6 pin: no profile, project config equals the 43fd998 output (0|agency: config invalid (bad_value, .agency/project.yml:3) -> onboarding --repair
|)
FAIL  AC-6 pin: no profile, project models: equals the 43fd998 output (0|agency: SOL local lanes 0-3 units 24 sha12 6601ceaf44c2
desk: answers 0 · open S 0 · open B 0 · queue 0 · rejected 0
models: ops-steward=sonnet
|)
modes: 2 failed
```

Refusal for (a), verbatim:

```
PreToolUse:Edit hook error: [node "$CLAUDE_PROJECT_DIR/harness/gate.js" --host || exit 2]: BLOCKED by company gate: the edit of "private/tmp/claude-501/s/590573289285/scratchpad/f0048/brk/harness/session-start.js" needs the CEO's dialog, but permission mode 'auto' is not proven to show it. Ask the CEO to switch to default mode or sign a spec that covers this path (code: a validly signed single active spec; product config: such a spec whose Unlocks: names the path; enforcement: such a spec whose Unlocks: names the exact path, file tools only; signatures, keys, .git: no spec covers them, default mode only).
```

### CB-5 (a) and (b): run by the CEO, 2026-12-23

The edit gate refuses an agent's edit of the session start script (refusal above), so the CEO ran these cases in the CEO's own terminal. Test file: `harness/test/fixtures/agency/modes.test.js`, sha256 `1913d62df65868381a83d59fb3a8dc2f1ebb23b710b1a48c8cdb182214ed473a`. Run started 2026-12-23 14:38:50 +03. FAIL lines omit the output in brackets.

**Run 0 (unbroken copy):** `modes: all passed`, exit 0.

**Run (a):** line 75 of the session start script, `' units '` to `' unit '`.

```
FAIL  AC-6 pin: no profile, project config equals the 43fd998 output
FAIL  AC-6 pin: no profile, project config on the live roster
FAIL  AC-6 pin: no profile, project models: equals the 43fd998 output
FAIL  AC-6 pin: no profile, project models: on the live roster
modes: 4 failed
```

Exit 1. Met: exactly the four roster checks fail.

**Run (b):** line 153 of the same file, `'models: '` to `'model: '` in `modelsLine`.

```
FAIL  AC-6 without a profile today's project models: line stays and no mode line appears
FAIL  AC-6 pin: no profile, project models: equals the 43fd998 output
FAIL  AC-6 pin: no profile, project models: on the live roster
modes: 3 failed
```

Exit 1. Met: the two expected roster failures and the older case, which also covers the `models:` line.

## CB-6 roster change

Edits: unit `zz-engineer` added to `units:` of `core.yml` with `.claude/agents/zz-engineer.md`; `go` appended to the `stacks` options.

- New test file: exit 0, `modes: all passed`.
- Unchanged base test file: exit 1:

```
FAIL  AC-3 pin: onboarding.yml equals the 43fd998 literal
FAIL  AC-6 pin: no profile, project config equals the 43fd998 output (0|agency: SOL local lanes 0-3 units 22 sha12 ddba2410caa5
desk: answers 0 · open S 0 · open B 0 · queue 0 · rejected 0
|)
FAIL  AC-6 pin: no profile, project models: equals the 43fd998 output (0|agency: SOL local lanes 0-3 units 26 sha12 a63d6a1a2e4d
desk: answers 0 · open S 0 · open B 0 · queue 0 · rejected 0
models: ops-steward=sonnet
|)
modes: 3 failed
```

## CB-8 matrix

(a) Base, exit 0, then head, exit 0:

```
ok    AC-38 exhaustive: 36864 option combinations, no floor violation
ok    AC-38 exhaustive: 36864 option combinations (64 of 64 stack subsets), no floor violation
```

(b) `go, vue, php, java, kotlin` added to `stacks.options`, `core.yml` `stacks` and `STACK_UNIT` (each `polyglot-engineer`). Exit 0; `real 11.42` s (user 6.53, sys 4.93), measured while other test runs loaded the host:

```
ok    AC-38 sampled: 63360 option combinations (110 of 2048 stack subsets), no floor violation
```

(c) Only `cobol` appended to `stacks.options`. Exit 1:

```
FAIL  AC-38 sampled: 41472 option combinations (72 of 128 stack subsets), no floor violation ({"lang":"en","backend":"local","stacks":["cobol"],"surface":"web","team":"solo","profile":"solo-web","budget":"low","strictness":"standard","design":"penpot","repo":"matrix-app"} -> bad_value)
```

## Full part run

`sh harness/test/agency.sh` on the head: exit 0, `agency: 563 passed, 0 failed`.
