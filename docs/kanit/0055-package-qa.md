# QA report: merged package of specs 0053, 0054, 0055

Round: 1
Head: 3b3599309e310e511bc4d59fc9e7765e53c1d0e8
Verdict: pass
Open findings: 2

Base: `origin/dev` e8376a487ca114413726bdb07745179fdebee16a (holds 0052 and 0058). Both open findings are INFO.
Full check not run and CI not waited for: `CHECK_PENDING: 3b3599309e310e511bc4d59fc9e7765e53c1d0e8`.

## 1. Content of the package

Method: for each file outside `docs/kanit/`, `plans/`, `specs/`, the multiset of added and removed lines of e8376a4..3b35993 was compared with the sum of 8a7fe80..404a5de (0053), e69fde4..9f5b971 (0054) and 7f2f369..8a55765 (0055). File modes were compared too.

- 19 files: 18 match exactly. No file is missing and none is extra.
- `harness/bin/check` differs in one line pair, `step "node syntax"`: in the package both the removed and the added line also hold `bin/ci-reuse.js`, which comes from 0058 in the base. The package's own change on that line is the one of 0055 (`bin/waiting.js` added). Not a defect.
- Every `docs/kanit/005[345]-*`, `plans/005[345]-plan.md` and `specs/**/005[345]-*` blob in the package equals the blob at an audited head, or at cde2923 (the commit that adds the 0055 audit report).
- One change belongs to none of the three ranges: P-1.

## 2. Criteria rerun on the head

| Criterion | Result | Evidence |
|---|---|---|
| 0053 AC-2 | PASSED | each of the 5 lines of 7.2 once; `api-realtime.md` numstat 15 added, 0 deleted |
| 0053 AC-4 | PASSED | header line once, line 8, first `## ` at line 12; `spec-tam.md` 1 added, 0 deleted |
| 0053 AC-9 | PASSED as package sum | `STACK.md` 9 added, 0 deleted = 6 (0053) + 3 (0054); the literal "6 added" cannot match on one diff |
| 0054 AC-3 | PASSED as package sum | see below; "no other file" cannot match on one diff |
| 0054 AC-5 | PASSED as package sum | `STACK.md` 9 added, 0 deleted; the literal "3 added" cannot match |
| 0054 AC-6 | PASSED as package sum | every file is in the lists of 0053, 0054 or 0055, except the 0058 move (P-1); the literal single-spec list cannot match |
| 0055 AC-7 | PASSED | `routing.md` exactly four hunks (three removals, two lines added); `lint.js` 2 and 2, constant 34060; lint `index-budget` and `texts-0004` ok |
| 0055 AC-8 | PASSED | `harness/README.md` 3 added, 1 deleted; both map rows once; `Yarıda kesilen bir` once |
| 0055 AC-9 | PASSED except the full check | `waiting.sh` green; `check-fast.sh` green; both syntax steps and `tool tests` with `\|\| r=1` name it; `harness/test` numstat shows only `waiting.sh`; site data current; `CHECK GREEN (full)` pending CI |

0054 AC-3 numstat of `.claude/skills` (added/deleted): `local-infra.md` 55/0; `devops-sre`, `data-engineering`, `linux-server.md` 1/1; `data-index-plan.md`, `payments.md` 1/0; `standards-index.md` 3/2. These match the criterion. `business-analysis` and `delivery-management` are 2/2 (1/1 of 0054 plus 1/1 of 0053). `api-realtime.md` 15/0 and `qa-verification/SKILL.md` 1/1 are 0053's.

Also rerun, not asked: 0053 AC-1, AC-5 to AC-8 and 0054 AC-1, AC-2, AC-4 all hold on the head.

## 3. Interplay with 0058 and 0052

- `waiting.sh` runs inside `step "tool tests"`, which `part_of` puts in part 3. Every `step` label in `check` has a part; `check-fast.sh` cases AC-1 and AC-2 (parts equal the plain steps, a step without a part fails) pass.
- TST-8, TST-9, TST-10: every base line that names them is unchanged on the head in `routing.md`, `delivery-management/SKILL.md`, `qa-verification/SKILL.md` and `test-speeds.md`. The only base lines of `routing.md` and `check` not on the head are the ones 0055 edits.
- Session budget: 34,004 bytes of 34,060, margin 56 (base 33,514, plus 490 from 0055). Spec 0055 reserves 45 of it for spec 0056, which would leave 11.

## 4. Suites

| Command | Exit | Summary |
|---|---|---|
| `sh harness/test/waiting.sh` | 0 | `waiting: 124 passed, 0 failed`, `WAITING TESTS GREEN` |
| `node harness/bin/lint.js` | 0 | `LINT GREEN: 103 ok, 0 failed` |
| `node harness/bin/site-data.js --check` | 0 | `site map data is current` |
| `sh harness/test/check-fast.sh` | 0 | `CHECK-FAST TESTS GREEN: 156 passed, 0 failed` |

- SKIP: `AC-3 name not valid UTF-8: this file system refuses such names` (the spec allows it outside Linux).
- WARN: `fixture-sanitized harness/test/fixtures/pretooluse-main.json is missing (AC-13 names it; not captured in T-1)`.
- No FAIL. Output was read in the session; no log file was kept.
- Three compound commands (suite plus a `grep` filter) were refused by the company guard for a glob-like word. The suites were then run one plain command per call.
- No test was broken on purpose in this round; this round checks the merge, and each spec had its own QA.

## Findings

- P-1 (INFO): merge commit 3b35993 also moves `specs/active/0058-ci-evidence-reuse.md` to `specs/done/`. It is not part of the three deliveries. The bytes equal the signed text.
- P-2 (INFO): on this head 0053 and 0054 are in `specs/done/`, not `specs/active/`. Under `CLAUDE.md` rule 4, exception 1, they do not count as carried specs, so the merge of this package into `main` is the CEO's decision (0055 asks for that already, because it changes `harness/`).

Carried over, not new: the folds files hold 5 open LOW (0053) and 4 open LOW (0054); both say the CEO is told at the merge into `main`.

## Spec hashes (sha256, first 12)

0052 `2e870b8a473c`, 0053 `7c731cabaf46`, 0054 `60b77ff8aa4b`, 0058 `8d8746183715` (all in `specs/done/`), 0055 `bbc518ed71d8` (`specs/active/`). All five equal the signed values given.
