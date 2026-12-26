# Spec 0057 — skill size ceilings and two conflict checks in lint

- Status: Draft
- Tier: full, Lane 2
- Previous spec: 0037 (`index-budget`). Delivered after 0052, 0053 and 0054: they grow `graph-usage`, `business-analysis`, `delivery-management`, `qa-verification`, `devops-sre` and `data-engineering`. A cancelled one no longer blocks. `<base>` is the merge base of the delivery branch with `dev` once they are on it; its sha is recorded in the plan or in `docs/kanit/0057-notes.md` before the first code commit. Ceiling values are read at `<base>`: this spec fixes the rule, not the numbers.
- Self-critique: done
- Unlocks: `harness/skill-ceilings.js`, `harness/bin/lint.js`, `harness/test/lint-rules.sh`, `templates/spec-tam.md`, `templates/spec-hizli.md`

## Summary
Problem: a `SKILL.md` can grow without anyone deciding it; nothing checks agent `model:` values or the file paths that agents, skills and rules name.

Change:
1. New `harness/skill-ceilings.js` holds one byte ceiling per skill: its size at `<base>`. It may only go down. No fixed size limit.
2. Lint rule `skill-ceiling`: a file above its ceiling, a skill without an entry, or an entry without a skill fails. A file more than 256 bytes below its ceiling warns.
3. Lint rule `agent-model`: `model:` is `haiku`, `sonnet` or `opus`; a gate unit is never `haiku`.
4. Lint rule `path-refs`: a backticked path named in agents, `SKILL.md` files or rules exists.
5. Both spec templates say, beside `Unlocks:`, when to name the ceilings file.

Raising a ceiling: the file is an enforcement path (`policy.js`, `harness/*.js`), so only a signed spec that names `harness/skill-ceilings.js` in `Unlocks:` opens it. A spec that grows a `SKILL.md`, or adds or removes a skill, names it there and states the new size; the CEO sees it at signature. `policy.js` does not change.

No skill, agent or rule text changes. The only text change is one sentence in each spec template.

Honest limits:
- Text can move to `refs/`; no ceiling covers it.
- For the hook `harness/bin/lint.js` is not a protected path: a signed spec that opens it can weaken the rule.
- The warning does not fail: a file that shrank can grow back to its old ceiling until a spec lowers it. Lowering also needs a signed spec.
- The hook checks the path in `Unlocks:`, not the number: the stated new size is read by people.
- `path-refs` sees only the four prefixes of 7.3.

For the CEO:
- The merge of this delivery into `main` asks you (`harness/`, `CLAUDE.md` rule 4).
- Accepted cost: after delivery, a Lane 1 or 2 spec that raises a ceiling, or adds or removes a skill, also asks you at the merge.

## 1. Intent
CEO (card AGNCY-47): the current size of each `SKILL.md` is its ceiling and it may only go down; no 3 KB rule. Success: a skill cannot grow without a signature that shows it.

## 2. Market summary (Product)
None: internal tooling.

## 3. Requirements (EARS)
- REQ-1 — When a `SKILL.md` is larger than its recorded ceiling, lint shall fail.
- REQ-2 — When a skill has no ceiling, a ceiling has no skill, or the ceilings cannot be read, lint shall fail.
- REQ-3 — When a `SKILL.md` is more than 256 bytes below its ceiling, lint shall warn without failing.
- REQ-4 — When an agent's model is not `haiku`, `sonnet` or `opus`, or a gate unit's model is `haiku`, lint shall fail.
- REQ-5 — When an agent file, a `SKILL.md` or a rule names a missing file in the forms of 7.3, lint shall fail.
- REQ-6 — A higher ceiling shall be writable only under a signed spec that names the ceilings file.

REQ-6 holds today through the enforcement class of `harness/*.js`; no code is added for it. AC-9 shows it.

## 4. User experience
None: no screen. Output lines are in section 7.

## 5. Acceptance criteria
A "case" is a new test in `harness/test/lint-rules.sh` on a fixture copy of the tree. "Fails alone" means exit 1, a `FAIL` line with that rule id and no `FAIL` line of another rule.

- [ ] AC-1 — `wc -c .claude/skills/*/SKILL.md` and a read of `harness/skill-ceilings.js` show one entry per file, each equal to its byte count; `git diff --quiet <base> -- .claude` exits 0; `node harness/bin/lint.js` ends `LINT GREEN`, has a line starting `ok    skill-ceiling` and no line starting `WARN  skill-ceiling`.
- [ ] AC-2 — With one ceiling set 1 byte below its file's size, `skill-ceiling` fails alone and names the skill. A file of exactly its ceiling passes.
- [ ] AC-3 — `skill-ceiling` fails alone for each of: an entry removed; an entry with no skill; a value that is not a positive integer; the ceilings file removed; a ceilings file with a syntax error; an export that is no plain object. The last two print `FAIL  skill-ceiling` and no uncaught exception.
- [ ] AC-4 — With a ceiling 257 bytes above its file, lint exits 0 and prints `WARN  skill-ceiling` naming the skill; with 256 bytes above, it prints no such warning.
- [ ] AC-5 — `agent-model` fails alone with `model: haiku` on each of `spec-critic`, `appsec`, `architecture-board`, `qa-engineer`, `internal-auditor`, `quality-office`, and with `model: gpt` on `react-engineer`; the unchanged tree, where `ops-steward` is `haiku`, passes.
- [ ] AC-6 — `path-refs` fails alone and names the path for a missing file of each of the four forms of 7.3; a missing path fails in each of an agent file, a `SKILL.md` and a rule file; a `refs/` path that exists only in another skill fails in a `SKILL.md` and passes in a rule file; lines naming `harness/<x>.js`, `templates/NNNN.md` or `harness/test/*.sh` pass.
- [ ] AC-7 — `git diff --numstat <base> -- harness/test` shows only `lint-rules.sh` with 0 deleted lines; `sh harness/test/lint-rules.sh` ends `LINT RULE TESTS GREEN`.
- [ ] AC-8 — `harness/bin/check` ends `CHECK GREEN (full)`; `node harness/bin/site-data.js --check` prints `site map data is current`.
- [ ] AC-9 — `sh harness/test/policy.sh` ends `POLICY TESTS GREEN` and prints `ok` lines holding `harness/new-hook.js (harness/*.js) -> enforcement` (the existing matrix row for a new `harness/*.js` file; no test is added).
- [ ] AC-10 — `templates/spec-tam.md` and `templates/spec-hizli.md` each hold the sentence of 7.5 exactly once (`grep -cF` prints 1 per file).

## 6. Architecture and technology decision
Rulings:
- R-1 — Ceilings live in `harness/skill-ceilings.js` (`module.exports = { '<skill>': <bytes> };`), read by lint from the lint root. It is enforcement class already, so a raise needs no new mechanism. Cost if wrong: a JSON file elsewhere would need a `policy.js` change.
- R-2 — Warn only above 256 bytes of slack, so a small edit does not force a new signature. Cost if wrong: up to 256 bytes of silent regrowth per skill, more until a warning is acted on.
- R-3 — `path-refs` has a one-entry exception, `harness/bin/settings-patch.js`: `routing.md` names it before it exists. The check is narrowed, not the text. Cost if wrong: that one path is never checked.
- R-4 — The gate unit list is the one `lint.js` already uses for desk ops, moved up so both rules read it.
- R-5 — The card's self-checks get no new code. "A cached test is never evidence" is a written rule after 0052 (TST-8), with no code check. No `eval-agency` command. Four are proven by existing tests (read, not run):
  - an unsigned spec opens no code or product-config write: `harness/test/host-gate.sh:89-93`, `:509-510`;
  - an `Unlocks:` glob gives no authority over an enforcement file: `harness/test/policy-driver.js:316`;
  - a question without a recommendation is refused: `harness/test/fixtures/desk/question.test.js:74-86`;
  - the tool budget warns once, then refuses above the limit: `harness/test/fixtures/loop/budget.test.js:82`, `:105`.
- R-6 — AC-9 cites the existing matrix row instead of adding a case: the row already classifies a new `harness/*.js` file, so `policy-driver.js` stays out of `Unlocks:`. Cost if wrong: the exact name `skill-ceilings.js` is covered by the pattern, not by a row of its own.

| Option | Choice | Why |
|---|---|---|
| One fixed limit (3 KB) | no | CEO decision |
| Ceiling per skill in an enforcement file | yes | R-1 |
| Ceiling in each skill's frontmatter | no | a skill edit could raise it |

No new dependency.

```mermaid
%% Question: when may a SKILL.md grow?
flowchart LR
  E[SKILL.md grows] --> L{above ceiling?}
  L -- no --> P[lint passes]
  L -- yes --> F[lint fails] --> S[CEO signs a spec naming skill-ceilings.js]
```
Text equivalent: growth within the ceiling passes; above it lint fails until a signed spec raises the ceiling.

## 7. Data and API contract
The three rules are in `harness/bin/lint.js`, `skill-ceiling` beside `index-budget`. Each prints `FAIL  <rule> <reasons>` or `ok    <rule>: <text>`; names are quoted as lint already does.

### 7.1 `skill-ceiling`
Size is the byte size of `.claude/skills/<name>/SKILL.md`. FAIL: size above the ceiling; a skill without an entry; an entry without a `SKILL.md`; a value that is not a positive integer; an export that is no plain object; the file missing or not loadable while a skill exists (a load error is caught). Warning: `WARN  skill-ceiling <name> is <size> bytes, ceiling <n>: lower it in the next spec that opens the file`, when `n - size > 256`. As in `index-budget`, a warning replaces the `ok` line.

### 7.2 `agent-model`
Every `.claude/agents/*.md`: `model` is exactly `haiku`, `sonnet` or `opus`; a unit of the gate list is not `haiku`.

### 7.3 `path-refs`
Scanned: `.claude/agents/*.md`, `.claude/skills/*/SKILL.md`, `.claude/rules/*.md`. A backtick span on one line, without white space, that as a whole is one of:

| Form | Resolved against |
|---|---|
| `refs/...md` | the skill's own folder; in an agent or rule file, any skill folder |
| `.claude/...md` | lint root |
| `templates/...` | lint root |
| `harness/...js` or `.sh` | lint root |

Backticks pair in order within a line; lines starting with three backticks are skipped. `harness/...js` means a name ending `.js`, not `.json`. Skipped: a span holding `<`, `*` or `NNNN`, and the exception of R-3. Any other span is not checked.

### 7.4 Existing test cases
Two existing cases change skill files and would also fail `skill-ceiling`. Fix by added lines only:
- after the fixture base is built, raise the fixture's `graph-usage` ceiling by 200 (the `0037 AC-6` description cases);
- in the `zz-orphan` case (spec 0008 AC-11), add a `zz-orphan` entry before its `neg` line.

### 7.5 Template sentence
Added to each template as its own comment line directly below the `- Unlocks:` line (the line itself is unchanged, as `texts-0004` requires):

```
<!-- A spec that grows a `SKILL.md`, or adds or removes a skill, names `harness/skill-ceilings.js` in `Unlocks:` and states the new size. -->
```
The sentence is the text between the comment marks.

## 8. Threat model and security
No new trust boundary (Lane 2). `lint.js` requires `harness/skill-ceilings.js` from the lint root, the first file it runs from there rather than from its own folder. The lint root differs from the repository only when `COMPANY_LINT_ROOT` is set, which `harness/bin/check` unsets and only tests set; CI already runs the PR head's `lint.js`. The file is enforcement class, so an unsigned edit is stopped by the host hook (known gaps: `harness/README.md`). `path-refs` only tests existence and reads no named file; no shell, no network.

Sensitive area: none
Pre-checks: Token lifetime: none, no token | Idempotency: lint only reads | Tenant isolation: none, no tenant data | Dev and prod secrets separate: none, no secret | Rollback: revert the merge.

## 9. Test and evidence plan
| Criterion | Test | Layer | Profile |
|---|---|---|---|
| AC-1 | the listed commands and the read | unit | quick |
| AC-2 to AC-6 | new cases in `harness/test/lint-rules.sh` | integration | full |
| AC-7, AC-8 | `git diff --numstat`, `lint-rules.sh`, `check`, `site-data.js --check` | integration | full |
| AC-9 | existing `policy.sh` matrix | integration | full |
| AC-10 | `grep -cF` on both templates | unit | quick |

The fixture copies tracked files only: `skill-ceilings.js` is staged before the test runs. `site/index.html` is not unlocked: `site-data.js` counts hook tests and `SKILL.md` lines, neither of which this changes.

## 10. Deployment and disaster recovery
None to deploy: merge by the branch path. If `dev` changes a `SKILL.md` before the merge: merge `dev`, record the new `<base>`, regenerate the ceilings. An undelivered spec that grows a `SKILL.md` adds `harness/skill-ceilings.js` to `Unlocks:` before signature; if it is signed already: delta plan and re-sign. Rollback: revert the merge. If a skill merged in between is above its ceiling, lint fails and names it.

## 11. Legal and compliance
None.

## 12. Task list (atomic)
| Code | Task | AC | Owning unit | Depends on | Blocks |
|---|---|---|---|---|---|
| F1-T1 | Ceilings file, three rules, tests (test first), template sentence | AC-1 to AC-10 | node-engineer | 0052, 0053, 0054 each on `dev` or cancelled | F2-T1 |
| F2-T1 | Verification chain | all | qa-engineer, internal-auditor | F1-T1 | none |

## Work packets
| Task | Read (sections / AC ids) | Files touched | Unit |
|---|---|---|---|
| F1-T1 | 5, 7, 8, 10; AC-1 to AC-10; `docs/kanit/0057-notes.md` | `harness/skill-ceilings.js`, `harness/bin/lint.js`, `harness/test/lint-rules.sh`, `templates/spec-tam.md`, `templates/spec-hizli.md` | node-engineer |
| F2-T1 | 5, 8, 9 | `docs/kanit/0057-<x>.md`, `<x>` in `qa`, `audit`, `folds`, `teslim`; before signature: `notes`, `gates-r1` | qa-engineer, internal-auditor |

## 13. Out of scope
- Shrinking any skill; a ceiling for `refs/`, agents or rules; a `policy.js` change.
- An `eval-agency` command; a code check for cached test runs; new self-check tests.

## 14. Open questions and Spec critic findings
No CEO question is open. `spec-critic` round 1: pass; its findings are folded (`docs/kanit/0057-gates-r1.md`). The rules and cases are not rehearsed.

---
## Signature record (CEO only)
Approved by / on:

## Assumptions (for the end-of-job report)
- A-1 (Type 3): a ceiling counts bytes, not characters or lines.
- A-2 (Type 3): a `refs/` path in an agent or rule file passes if any skill has it.

## Scorecard (end of job)
| Measure | Value |
|---|---|
| Spec revisions | |
| Fix rounds | |
| Findings: real / noise / deferred | |
| Regressions | |
| Escaped defects | |
| Tokens used | |
