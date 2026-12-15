# Spec 0030 — python-engineer unit
<!-- Header fields and Status values stay English (protocol); content is written in English. -->

- Status: Awaiting approval
- Tier: full, Lane 2
- Previous spec: none; lands after 0031 (refreshed 2026-12-12)
- Self-critique: rounds 1 and 2 folded (`docs/kanit/0030-critic-r1.md`)
- Unlocks: `harness/test/fixtures/agency/helper.js`, `harness/test/fixtures/desk/detector.test.js`, `.claude/agents/python-engineer.md`, `.claude/agents/polyglot-engineer.md`, `.claude/skills/python-engineering/SKILL.md`, `.claude/skills/polyglot-engineering/SKILL.md`, `.claude/rules/routing.md`, `evals/python-engineering.md`, `profiles/solo-web.yml`, `profiles/solo-web.md`, `profiles/audit-heavy.yml`, `profiles/audit-heavy.md`, `profiles/mobile-studio.yml`, `profiles/mobile-studio.md`, `harness/agency/core.yml`, `harness/agency/onboarding.yml`, `harness/bin/agency-config.js`, `harness/bin/site-data.js`, `docs/architecture/STACK.md`

## Summary
- Problem: Python as a delivery stack (FastAPI, Django/DRF, scripts, data jobs) has no owner. `polyglot-engineer` is built for behavior inventory and ports to .NET; its playbook holds one Python test/audit row (`.claude/skills/polyglot-engineering/SKILL.md:42`) and no Python standards (lint, types, UTC, migrations, lock files).
- CEO decision (2026-12-08): hire a separate unit `python-engineer` that owns Python as a target stack. `polyglot-engineer` keeps only Python-as-source reading, inventory and port.
- Change: one new agent, playbook and eval set; routing gets a Python row and loses `Django` from the other-stack row; polyglot agent and skill drop Django-as-target; README row, `STACK.md` Python row and the polyglot site card follow; the unit joins the harness catalog (`core.yml`, onboarding stack `python`, `STACK_UNIT`, site data), three profiles and the test count literals.
- Same tools line and model as `dotnet-engineer` (`sonnet`, no web tools). No new trust boundary, no secrets, no auth, no external call, no new dependency in the harness.
- Deliberately NOT done: `python-engineer` is not added to `UNLOCK_CALLERS` (`harness/policy.js:417`), so it cannot write enforcement files; no edit to `harness/policy.js`, `harness/desk-policy.json`, `CLAUDE.md`, hooks or `.claude/settings.json`; under `harness/test/` only the unit-count literals of `helper.js` and `detector.test.js` (R-2); no image change (Python 3.12 and `uv` unverified, see Assumptions); no migration of existing Python work.
- Lane: 2. Gate: `spec-critic` only (tools line identical to `dotnet-engineer`; no `appsec`, no `architecture-board`). Q-1 is resolved: R-2 is confirmed and Lane 2 stays. Existing tests change: five `24` literals on `helper.js:213,233` (two lines) become `25`, and `units 18` on `detector.test.js:91` becomes `units 19`; nothing weakened; the CEO's signature covers these three changed test lines in two files (Unlocks, AC-13).
- Delivery: 21 files, 3 packets, a large job: `delivery-manager` plans the split first. P1-P3 write signature-gated paths (`policy.js:211,215,217`), so by G-14 they run one after another in the main checkout, order P1 -> P3 -> P2 (profiles read the `core.yml` unit set); `check --fast` runs once, after all three; only `docs/kanit/` work may run in parallel.
- Merge: 6 files are under `harness/` (two under `harness/test/`); rule 4 exception 1 auto-merges `harness/` changes only for a Lane 3 spec with an `appsec` record, so this PR goes to the CEO (R-1); his signature does not approve that merge.
- Risk: low (a stale site page or a profile missing a unit; both covered by criteria).
- Rollback: revert the delivery merge; no data, no state, no deployed service.

## 1. Intent
CEO (2026-12-08, through the main session): "hire a separate unit `python-engineer` that owns Python as a target stack (FastAPI/Django/scripts/data). `polyglot-engineer` keeps only Python-as-source port and inventory."

Interpretation: when a job names Python as the stack to build in, the main session routes it to `python-engineer`, which works test-first from a signed spec with Python standards (ruff, mypy, pytest, `pip-audit`, UTC datetimes, reversible migrations). When the job is "read this Python/Django system and port it", it still goes to `polyglot-engineer`. Success: routing is unambiguous (no stack named by two units), and the new unit is in the roster, profiles, onboarding and the intro page.

Source: `docs/talent/2026-12-08-python-engineer-hiring.md` (n=0 scorecards: demand is the CEO's decision, not data).

## 2. Market summary (Product)
Not applicable: internal roster change. Alternative B (§6) was rejected by the CEO.

## 3. Requirements (EARS)
- REQ-1 — The company shall have a unit `python-engineer` that implements a signed spec in Python (FastAPI, Django/DRF, scripts, data jobs), test first.
- REQ-2 — The `python-engineer` shall work only from a signed spec, shall not change the spec, and shall show fresh full-profile test, lint and type-check output before saying done.
- REQ-3 — The `python-engineer` shall not write enforcement files and shall not be in the enforcement caller list.
- REQ-4 — When the CEO describes a job with Python as the target stack, the routing table shall send it to `python-engineer`.
- REQ-5 — When the job is reading or porting a Python source system, the routing table shall keep it with `polyglot-engineer`.
- REQ-6 — The `python-engineer` shall be listed in the README roster, the harness unit catalog, the onboarding stack options and the intro-page data.
- REQ-7 — Where a project chooses stack `python` at onboarding, the effective config shall enable `python-engineer`.
- REQ-8 — The `python-engineer` playbook shall have an eval set that the existing evals lint accepts.
- REQ-9 — Profiles shall enable `python-engineer` in `solo-web` and `audit-heavy` and disable it in `mobile-studio`, each profile still naming every catalog unit exactly once.
- REQ-10 — The change shall not alter `harness/policy.js`, `harness/desk-policy.json`, `CLAUDE.md`, hooks, settings, or anything under `harness/test/` except the unit-count literals of `agency/helper.js` and `desk/detector.test.js` (under `harness/test/fixtures/`).
- REQ-11 — The count literals in `helper.js` (catalog size) and `detector.test.js` (`solo-web` enabled units) shall equal the true counts after the change.

## 4. User experience
None (no screen). The intro page `site/index.html` is regenerated from `harness/bin/site-data.js`; no layout change, one more unit card and its edges.

## 5. Acceptance criteria
- [ ] AC-1 — `.claude/agents/python-engineer.md` exists; frontmatter has `name: python-engineer`, `model: sonnet`, `effort: medium`, `maxTurns: 60`, `skills` exactly `python-engineering` and `graph-usage`, and a `tools:` line byte-identical to `.claude/agents/dotnet-engineer.md` line 4 (no `WebFetch`/`WebSearch`); `description` is at least 40 characters (`lint.js:60`) and names Python, FastAPI and Django.
- [ ] AC-2 — The agent body is at most 1,500 bytes and contains each of these exact phrases (`grep -c -F` returns at least 1 per phrase): `signed spec` (works only from it), `never changes the spec`, `plan first`, `fresh full test, ruff and mypy output` (needed to say done), `never writes enforcement files`, `never changes the network allowlist` (followed by `new package source: ask the CEO`).
- [ ] AC-3 — `.claude/skills/python-engineering/SKILL.md` is at most 10,000 bytes; its `description` starts with `Playbook:` and is at least 30 characters (`lint.js:41,209`); it has the nine sections of `lint.js:11` in that order, at least one `- [ ]` checklist item, and a Method "Standards (Python)" step that names each of: timezone-aware UTC datetimes (naive forbidden), type hints with `mypy --strict` on new code, `ruff check` and `ruff format --check`, `Decimal` for money, secrets from the environment only, pinned and locked dependencies with `pip-audit` output as evidence, FastAPI (async end to end, Pydantic validation, fixed error schema that never leaks exception text, `Depends`), Django (reversible migration per schema change, `select_related`/`prefetch_related` after measuring, `DEBUG` off, `ALLOWED_HOSTS` set), server-side authorization default deny, and a ban on `eval`, `pickle` of untrusted input and `subprocess(shell=True)`.
- [ ] AC-4 — The skill contains each of these exact strings (`grep -c -F` returns at least 1 per string): the marker line `CHECK GREEN (full, <n> tests; ruff, mypy clean) @<commit>` in the evidence step; in the Tools section the line `docker, rm, mv, curl, ssh, sudo are not allowed` and an allowed-Bash list that starts with `python3 -m venv` (the image has only `python3` and `python3-venv`, `harness/docker/Dockerfile:19`; venv under `/work`) and then names `python -m pip install`, `python -m pytest`, `python -m ruff`, `python -m mypy`, `python -m pip_audit`, all run as the venv's `python` because temp dirs are `noexec` (`polyglot-engineering/SKILL.md` step 8); in the Stop-and-escalate section `new dependency -> Architecture board` and `new package source -> CEO`.
- [ ] AC-5 — `evals/python-engineering.md` exists with at least 3 cases (evidence-backed summary; failing test first; a forbidden pattern: naive datetime or `shell=True`), and `node harness/bin/lint.js` reports no `evals/python-engineering.md` problem.
- [ ] AC-6 — `.claude/rules/routing.md`: the "other stack" row no longer contains `Django` and keeps Vue, PHP, Java, Go with `polyglot-engineer`; a new row for `Python (FastAPI, Django, scripts, data)` names `python-engineer` and `software-architect` for design; the line naming Flutter/Swift toolchain stop and the "Known blocker" line are byte-unchanged and do not name `python-engineer`.
- [ ] AC-7 — `.claude/agents/polyglot-engineer.md` (description and body) and `.claude/skills/polyglot-engineering/SKILL.md` (description) no longer name Django as a target and add: Python as the target stack goes to `python-engineer`. In the agent body (line 13), the job (B) clause "port or develop in the named stack" and the sentence "Python 3.12 is ready in the image" are rewritten so Python is a port source only and Python as target routes to `python-engineer`; `grep -c -F 'python-engineer'` is at least 1 in each of the three files. The Django-to-.NET/React mapping rows (`SKILL.md` lines 25-28) remain unchanged. `docs/architecture/STACK.md`: only the Python / Django row (line 16, "new code (polyglot-engineer)") changes, to name `python-engineer` for new Python code; the main checkout also holds an unrelated uncommitted hunk (the TabTab row, other work) that is never staged: the diff for this packet shows only the Python row. `harness/bin/site-data.js`: the `polyglot-engineer` card text (line 38, "Django, Vue, PHP gibi ... adlandırılmış yığında geliştirir") drops Django-as-target and the "develop in the named stack" claim for Python.
- [ ] AC-8 — `README.md` roster table has a `python-engineer` row with `sonnet`, write area "imzalıysa çalışma alanı" and `python-engineering`, in the same shape as the `dotnet-engineer` row (line 69).
- [ ] AC-9 — `harness/agency/core.yml` `units:` contains `python-engineer` in alphabetical position and `stacks:` contains `python`; `harness/agency/onboarding.yml` stacks `options:` contains `python`; `node harness/bin/agency-config.js validate harness/agency/core.yml harness/agency/onboarding.yml` exits 0 and `sh harness/test/agency.sh` passes (the `agency tests` step of `harness/bin/check`).
- [ ] AC-10 — `STACK_UNIT` in `harness/bin/agency-config.js` maps `python` to `python-engineer`. In a `mktemp -d` dir `$D`, default `--root` (the repo, read only; a temp root would need `harness/agency/{core,onboarding}.yml` and `profiles/*.yml`): `$D/a.json` = `{"stacks":["python"],"profile":"mobile-studio"}` (other keys default, `buildInit` L528); `node harness/bin/agency-config.js init --answers $D/a.json --repo-name demo-app --out $D/p.yml` exits 0; `node harness/bin/agency-config.js effective --json $D/p.yml` prints `{sha12, effective}` and `effective.units` contains `python-engineer`. With `{"stacks":["dotnet"],"profile":"mobile-studio"}` (`$D/b.json`, `$D/q.yml`) `effective.units` does not: `combine` starts with all units enabled (L364), `init` adds only the stack unit (L549), the profile disables `python-engineer` (AC-12).
- [ ] AC-11 — `harness/bin/site-data.js` `UNITS` has `"python-engineer": ["u2", 10, "Python engineer", <Turkish role>]` (group `u2`, rows 0-9 taken; `build()` throws without an entry, L211; `site/index.html` code never reads `row`), a `WRITE` row, and its flow edges (spec, gate, plan, qa-engineer); the stale `evals/*.md (16 set)` on line 69 (26 sets now) loses its number; after `node harness/bin/site-data.js --write`, `--check` exits 0 and `site/index.html` contains `Python engineer`; its three static counts `23 agent` (lines 230, 378, 513, already one behind) read `25 agent`, so `grep -c '23 agent' site/index.html` prints `0`.
- [ ] AC-12 — `profiles/solo-web.{yml,md}` and `profiles/audit-heavy.{yml,md}` list `python-engineer` as enabled, after `product-manager` (yml `  enable: [..]`; md fenced `units.enable: [..]` line and a `## Units to enable` bullet); `profiles/mobile-studio.{yml,md}` list it as disabled, after `polyglot-engineer` (yml `  disable: [..]`; md `units.disable: [..]` line and a `## Units to disable` bullet); for each profile every unit in `core.yml` appears exactly once across enable and disable (`helper.js:216-239` checks yml/md equality).
- [ ] AC-13 — Boundary: (a) `git -c core.quotePath=true diff --raw --no-renames main...HEAD` shows no path under `harness/docker/` and none under `harness/test/` except `harness/test/fixtures/desk/detector.test.js` (numstat exactly `1	1`, only `units 18` -> `units 19` on line 91; test 'AC-39 success line shape' passes) and `harness/test/fixtures/agency/helper.js`, whose `git diff --numstat main...HEAD` is `2	2` with only the numeral `24` replaced by `25` (five occurrences on lines 213 and 233, message text included; `sh harness/test/agency.sh` AC-35 lines pass), no `harness/policy.js`, `harness/desk-policy.json`, `harness/bin/check`, `harness/bin/lint.js`, `CLAUDE.md`, `.claude/settings.json`, `.github/`, `approvals/`; (b) `grep -c python-engineer harness/policy.js harness/README.md` prints `0` for each file (grep exits 1 when the count is 0; that is the pass state, not a failure); (c) scope: the changed paths of `origin/dev...HEAD`, before the merge into `dev`, are a subset of `Unlocks:`, the work-packet files, `docs/kanit/0030-*`, the §1 source note and this spec; any other path fails.
- [ ] AC-14 — On the delivery head, `node harness/bin/lint.js` exits 0 and `sh harness/bin/check --fast` output contains `CHECK GREEN (fast)` with no test or fixture edited beyond AC-13 (a); the full `sh harness/bin/check` runs once on the PR head and its output contains `CHECK GREEN (full)`.

## 6. Architecture and technology decision
Options:
- A (chosen, CEO): new unit + playbook + eval; Python standards live in one place; polyglot narrowed. Cost: ~21 files, one more roster entry. Risk: roster lists drift (covered by AC-8..12).
- B: add a Python-target section to `polyglot-engineering`. Cost: 1-2 files. Rejected: one playbook serves two jobs, no separate eval, Django stays double-owned.
- C: also add `python-engineer` to `UNLOCK_CALLERS`. Rejected: edits `harness/policy.js` and `harness/test/**` (Lane 3 with `appsec`); Python jobs do not write enforcement files.

No runtime dependency is added to the harness (docs, YAML and one JS table). The delivered Python projects bring their own dependencies, each through the Architecture board per the playbook. Architecture board opinion: not required (no dependency).

```mermaid
%% Question: which unit owns a job that involves Python?
flowchart LR
  J[Python job] --> Q{Python is the target stack?}
  Q -->|yes| PE[python-engineer]
  Q -->|no, source system to read or port| PG[polyglot-engineer]
  PE --> D[design: software-architect]
  PG --> D
```
Description: one decision splits Python jobs by role of the language. Text equivalent: target stack -> `python-engineer`; source system (inventory, port) -> `polyglot-engineer`; design always `software-architect`.

## 7. Data and API contract
No API, no data store. Config contract only:
- `core.yml`: `units: [..., product-manager, python-engineer, qa-engineer, ...]`, `stacks: [dotnet, react, rn, flutter, swift, python]`.
- `onboarding.yml` stacks `options: [dotnet, react, rn, flutter, swift, python]`; `default` stays `[dotnet, react]`.
- `STACK_UNIT.python = 'python-engineer'`. Existing behavior for current stacks is unchanged.

## 8. Threat model and security
Sensitive area: none. Trust boundary unchanged: the new agent has the same tools line as `dotnet-engineer`; enforcement files stay refused to it because it is absent from `UNLOCK_CALLERS` (AC-13). Abuse case: an agent named `python-engineer` editing enforcement files is refused by the host hooks as for any non-listed unit. The playbook bans the envelope actions and the AC-4 commands. Package installs use only sources the allowlisted proxy already permits (`pypi.org`, `files.pythonhosted.org`, `harness/bin/proxy-up.sh:17`); a new source is a CEO question. No secrets, no personal data. External content stays data.

## 9. Test and evidence plan
| Criterion | Test | Layer | Profile |
|---|---|---|---|
| AC-1 | grep frontmatter fields; diff `tools:` line against dotnet-engineer.md:4 | static | quick |
| AC-2 | `wc -c` body; `grep -c -F` each of the six exact phrases | static | quick |
| AC-3 | `wc -c`; lint "standard playbook format" for the skill; grep each named standard | static | quick |
| AC-4 | `grep -c -F` marker line, banned-command line, `python3 -m venv`, `python -m pytest`, two escalation strings | static | quick |
| AC-5 | `node harness/bin/lint.js` (evals section) + case count grep | lint | quick |
| AC-6 | grep routing rows; `git diff` shows the two guarded lines unchanged | static | quick |
| AC-7 | grep descriptions and polyglot body; `git diff` shows `SKILL.md` lines 25-28 unchanged and only the Python row changed in `STACK.md`; grep site-data polyglot card | static | quick |
| AC-8 | grep README row against dotnet row shape | static | quick |
| AC-9 | grep; `agency-config.js validate` on both YAMLs; `sh harness/test/agency.sh` | static/unit | quick |
| AC-10 | the two `init` + `effective --json` runs in `mktemp -d` (python vs dotnet, profile mobile-studio); `effective.units` compared | integration | quick |
| AC-11 | `node harness/bin/site-data.js --write` then `--check`; grep page and line 69 | integration | quick |
| AC-12 | node one-liner: per profile, enable and disable together equal the `core.yml` unit set, no duplicates | unit | quick |
| AC-13 | `git diff --raw` path filter; `--numstat` of `helper.js` is `2 2`, of `detector.test.js` `1 1`; `agency.sh`; grep count (exit 1 with `0` is pass); changed set subset of Unlocks + packet files + `docs/kanit/0030-*` | static/unit | quick |
| AC-14 | `node harness/bin/lint.js`; `sh harness/bin/check --fast`; full check once on PR head | full | full |

Evidence: `docs/kanit/0030-qa.md` (qa-engineer). Desk backend is `tabtab`: rulings and assumptions after signature go to the delivery record (`create_delivery`, `update_delivery`). Folds go to `docs/kanit/0030-folds.md`, never into this file.

## 10. Deployment and disaster recovery
No deployment and no topology to draw: files merged through feature -> `dev` -> `test` -> `main`; the PR into `main` is the CEO's (R-1). Rollback: revert the merge commit; profiles, catalog and page return together because `site-data.js --check` is part of lint.

## 11. Legal and compliance
Not applicable: no personal data, no new license, no store rule. Python tool licenses (ruff, mypy, pytest, pip-audit) are permissive and are named only in a playbook, not vendored.

## 12. Task list (atomic)
| ID | Task | AC | Owning unit | Dependency |
|---|---|---|---|---|
| T-1 | Agent file | AC-1, AC-2 | polyglot-engineer | none |
| T-2 | Playbook | AC-3, AC-4 | polyglot-engineer | none |
| T-3 | Eval set | AC-5 | polyglot-engineer | T-2 |
| T-4 | routing.md rows | AC-6 | polyglot-engineer | none |
| T-5 | Polyglot agent (description + body) + skill description, `STACK.md` Python row | AC-7 | polyglot-engineer | none |
| T-6 | README row | AC-8 | polyglot-engineer | T-1 |
| T-7 | Profiles (6 files) | AC-12 | polyglot-engineer | T-1 |
| T-8 | core.yml, onboarding.yml, STACK_UNIT, `helper.js` and `detector.test.js` counts | AC-9, AC-10, AC-13 | polyglot-engineer | T-1 |
| T-9 | site-data.js (`UNITS` row 10, edges, `WRITE`, polyglot card text, line 69 count) + regenerate page + 3 static counts | AC-7, AC-11 | polyglot-engineer | T-1, T-8 |
| T-10 | Boundary and full checks | AC-13, AC-14 | qa-engineer | T-1..T-9 |

Owning unit is `polyglot-engineer` because `python-engineer` does not exist until T-1 lands and none of the files are Python.

## Work packets
Waves: one packet per wave, sequential, main checkout (G-14), order P1 -> P3 -> P2; `check --fast` after all three. `delivery-manager` confirms the split.
| Task | Read (sections / AC ids) | Files touched | Unit |
|---|---|---|---|
| P1 agent, playbook, eval (T-1..T-3) | §3 REQ-1,2,3,8; AC-1..5; §8 | `.claude/agents/python-engineer.md`, `.claude/skills/python-engineering/SKILL.md`, `evals/python-engineering.md` | polyglot-engineer |
| P2 routing, polyglot narrowing, README, STACK.md, profiles (T-4..T-7), runs last | §3 REQ-4,5,6,9; AC-6,7 (agent, skill, `STACK.md` Python row only),8,12 | `.claude/rules/routing.md`, `.claude/agents/polyglot-engineer.md`, `.claude/skills/polyglot-engineering/SKILL.md`, `docs/architecture/STACK.md` (Python row only; other working-tree edits untouched), `README.md`, `profiles/solo-web.yml`, `profiles/solo-web.md`, `profiles/audit-heavy.yml`, `profiles/audit-heavy.md`, `profiles/mobile-studio.yml`, `profiles/mobile-studio.md` | polyglot-engineer |
| P3 harness catalog, onboarding, site (T-8, T-9), runs second | §3 REQ-6,7,10,11; §7; AC-7 (site-data polyglot card only),9,10,11,13 (a) | `harness/agency/core.yml`, `harness/agency/onboarding.yml`, `harness/bin/agency-config.js`, `harness/bin/site-data.js`, `site/index.html`, `harness/test/fixtures/agency/helper.js` (count literals only), `harness/test/fixtures/desk/detector.test.js` (one literal) | polyglot-engineer |
| P4 verify (T-10) | AC-13, AC-14, §9 | `docs/kanit/0030-qa.md` | qa-engineer |

## 13. Out of scope
- Enforcement files and `harness/test/` beyond the `helper.js` and `detector.test.js` counts (REQ-10, AC-13).
- Container image changes (Python 3.12, `uv`), proxy allowlist changes.
- Moving existing Python/Django work; pandas/polars standards (named only if a spec asks).
- Scorecard-based demand analysis (n=0).
- agency-tower (own repository since spec 0031, kept as-is): showing python-engineer there is tower code work and a separate decision; until then the tower's roster:check reports the unit as missing from its overlay.

## 14. Open questions and Spec critic findings
- Open questions: none (Q-1 resolved, R-1 applied).
- Spec critic: round 1 (no HIGH) and round 2 delta (2 MEDIUM, 3 LOW; one finding rejected by the main session) folded; tables in `docs/kanit/0030-critic-r1.md`.

---
## Signature record (CEO only)
Approved by / on:

## Assumptions (for the end-of-job report)
- R-1 (Type 2 Ruling): keep Lane 2 although 6 files are under `harness/`; CLAUDE.md rule 4 exception 1 needs Lane 3 plus `appsec` to auto-merge `harness/` changes, so the PR to `main` goes to the CEO. Why: no new trust boundary; Lane 3 would add five units for a roster edit. Cost if wrong: one extra CEO merge click, or a re-lane to 3.
- Python 3.12 and `uv` in the container image are unverified (hiring report, "Not verified"; `polyglot-engineer.md:13` claims 3.12). The image has `python3` and `python3-venv` (Dockerfile:19): the playbook uses a venv; if it cannot run, "not verified".
- R-2 (Type 2 Ruling, confirmed by the main session): `helper.js:213` asserts `catalog.length === 24` and `:215` that every agent file is in the catalog; `:233` asserts every profile names 24 units once (five `24` literals with message text). They become `25` (stricter, nothing weakened), listed in `Unlocks:`; the PR already goes to the CEO (R-1). Cost if wrong: re-lane to 3. Delta: `detector.test.js:91` holds `units 18` (`solo-web` enabled units, 19 after), same ruling, one numeral; no other count literal found.
- If 0026, 0028 or 0029 add a unit or edit `routing.md` or `site-data.js` first, the counts (`25`, `25 agent`) and those files are rebased by the engineer to the catalog size at delivery.
- `harness/desk-policy.json` has no implementation-unit key (only `qa-engineer`, line 11); `python-engineer` has no DESK ops, as `dotnet-engineer`; no change.
- After delivery the tower's `roster:check` is red (`agent without overlay entry: python-engineer`); accepted by spec 0031 §13.
- Onboarding matrix test (`helper.js:324-328`) doubles its stack subsets (32 -> 64): the full check runs slower, not a failure. `buildInit` rejects non-option stacks (`agency-config.js:534`).
- `polyglot-engineering/SKILL.md:42` (Python test/audit row) is left as is. Site card text is Turkish.

## Scorecard (end of job)
| Measure | Value |
|---|---|
| Spec revisions | |
| Fix rounds | |
| Findings: real / noise / deferred | |
| Regressions | |
| Escaped defects | |
| Tokens used | |
