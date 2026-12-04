# Spec 0022 — harness speed: G-14 worktree approvals and `check --fast`
<!-- Header fields and Status values stay English (protocol); content is written in English. -->

- Status: Awaiting approval
- Tier: full (Lane 3: edits enforcement files `policy.js`, `gate.js`, `company-run.sh`; `spec-critic` and `appsec` before signing, `qa-engineer` and `appsec` after, then `internal-auditor` and `quality-office`; no new dependency, so no `architecture-board`)
- Previous spec: split from 0018 (CEO 2026-12-03); origin: the 0016 worktree failures
- Self-critique: done
- Related: 0018 (work distribution; its routing bullets 10 and 11 name G-14 and `check --fast`)
- Unlocks: `harness/policy.js`, `harness/gate.js`, `harness/bin/company-run.sh`, `harness/test/policy.sh`, `harness/bin/check`, `harness/README.md`, `harness/test/check-fast.sh`
<!-- Moved from 0018 on 2026-12-03: T-6 with CB-16 (now REQ-1 to REQ-4), T-7 with CB-15 (now REQ-5 to REQ-9). Gate round 1 (spec-critic + appsec) folded 2026-12-03. -->

## Summary
- Problem: (1) G-14 blocks parallel worktree packets: the signature lives in the main checkout only. (2) Engineers and fix rounds run the full `harness/bin/check` (5-15 min) after every small change; 0016 needed four appsec rounds.
- Finding: the host hook path already resolves approvals through `git rev-parse --git-common-dir` (`policy.js:333-364`, `mainWorktree`). The 0016 worktree failures were really caused by `UNLOCK_CALLERS` (`policy.js:381`, checked at `:433`): only `dotnet-engineer`, `react-engineer`, `polyglot-engineer` and `devops-sre` may write enforcement files. The remaining G-14 site is `company-run.sh`: the container branch of `policy.js` (`:353-358`, `cwd/approvals`) stays as spec 0004 R-13 pinned it, and `company-run.sh` supplies the right `approvals/` to it.
- Change 1 (T-1): reproduce G-14 first, on the host path and the container path. Fix only what reproduces; if already closed on the host, add tests only. Signatures are read only from an anchor (a main checkout); fail closed on every doubt.
- Change 2 (T-2): `check --fast` always runs the syntax steps, `lint.js` and the secrets scan, plus only the suites mapped to changed files; a hard-coded trigger list, an unmapped path or any doubt runs the full set; a fast run never prints `CHECK GREEN (full)` and ends with `FAST: not delivery evidence`; README holds the map and the rule.
- Delivery: one PR, two packets, run one after another in the main checkout. T-1 edits enforcement files (`policy.js`, `gate.js`, `company-run.sh`: signed-unlock paths that only the four `UNLOCK_CALLERS` units may write) and the ordinary test file `harness/test/policy.sh`. T-2 edits ordinary harness files (`harness/bin/check`, `harness/README.md`, `harness/test/check-fast.sh`), opened by this signed spec like any code path.
- Not done: `UNLOCK_CALLERS` is not changed; no change to the signing tool, lanes, gate order or permission allow lists; CI keeps running the full check.
- Risk: enforcement files (lane 3, `appsec` gates T-1). A fast run mistaken for delivery evidence (label, README rule, reviewers accept only the full label, CI full). 15 AC, at the limit.

## 1. Intent
CEO 2026-12-03: split spec 0018 so that "G-14 + check --fast" form their own lane 3 spec and 0018 stays lane 2. Goal, from the CEO's lead-time measures of the same day: packets can run in parallel worktrees without breaking the signature check, and a small change gets feedback in about a minute, with the full check once at the end. Deliberately not done: widening who may write enforcement files, and any weakening of the signature check.

## 2. Market summary (Product)
None: internal harness tooling.

## 3. Requirements (EARS)
Terms. **Anchor**: the checkout whose `approvals/` counts. Host hook: the main worktree of `CLAUDE_PROJECT_DIR` (`mainWorktree(CLAUDE_PROJECT_DIR)`), for this repository and for an installed project whose harness lives outside the product repository alike. `company-run.sh`: the checkout the script runs from (`$REPO`). An anchor is valid only if it is a main checkout: its `.git` is a directory and `git rev-parse --git-dir` equals `git rev-parse --git-common-dir`. **Harness key**: the CEO public key, read as today from the main worktree of the harness in use (`policy.js:365-370`), never from a linked worktree.

- REQ-1 — When a gate runs in a linked worktree, in host or container mode, the harness shall read `approvals/` only from the anchor and verify records only with the harness key.
- REQ-2 — If the `--git-common-dir` lookup fails or takes longer than 2 s, the record is missing or invalid, the anchor is not a main checkout, the anchor's `approvals/` is a symlink, the harness in use sits in a linked worktree (a harness copy in a linked worktree is never an anchor and never a key source), or the linked worktree is not listed in `git -C <anchor> worktree list --porcelain`, then the harness shall treat the spec as unsigned (hook refusal, or PLAN mode in `company-run.sh`) and never allow.
- REQ-3 — The harness shall never read an `approvals/` inside a linked worktree; its presence shall be ignored, not fatal.
- REQ-4 — In a linked worktree, the harness shall count a spec as signed only if the anchor's `specs/active/` holds a spec with the same file name (a signed record of a done or foreign spec copied into the worktree's `specs/active/` stays unsigned).
- REQ-5 — When `company-run.sh` starts on a linked worktree `$WS`, it shall accept `$WS` only if it is listed in `git -C $REPO worktree list --porcelain`, resolve the main worktree from `$REPO` on the host (never through `$WS/.git`), mount `<main>/approvals` read-only at `/work/approvals`, and never create or mount `$WS/approvals`; the container branch of `policy.js` stays unchanged (spec 0004 R-13).
- REQ-6 — Before changing any enforcement file, T-1 shall reproduce G-14 with a failing test per path (host hook, container gate, `company-run.sh`); a path that cannot be reproduced gets tests only.
- REQ-7 — In the main checkout the behavior of the gate and hooks shall be unchanged, except the symlinked-`approvals/` case of REQ-2.
- REQ-8 — When `harness/bin/check --fast` runs, it shall always run every syntax step, `harness/bin/lint.js` and the secrets scan, and of the remaining suites only those mapped to changed files. Changed files = `git diff --name-only <merge-base>` ∪ staged ∪ unstaged ∪ untracked, both sides of a rename; the merge base is taken with `origin/main`, else `main`.
- REQ-9 — If a changed path maps to no suite, a changed path matches a full-set trigger, the README map cannot be parsed, the changed set is empty or cannot be computed, or neither `origin/main` nor `main` exists, then `--fast` shall run the full set. Full-set triggers are hard-coded in `check` (not read from README): any path matching `ENFORCEMENT` or `ANYWHERE` in `policy.js`, any `.js` file directly under `harness/`, `harness/bin/check`, `harness/README.md`, anything under `harness/test/`, `.claude/` or `.github/`.
- REQ-10 — Without the flag, `check` shall run exactly what it runs today plus the one new suite step of T-2. The flag is the only way to enter fast mode: no environment variable turns it on; if `CI` or `GITHUB_ACTIONS` is non-empty, `--fast` shall be ignored and a full run made, with a notice line saying so.
- REQ-11 — A fast run shall never print `CHECK GREEN (full)`; it shall print `CHECK GREEN (fast)` or `CHECK FAILED`, then as its last line `FAST: not delivery evidence`, also when it fell back to the full set and when it failed. Exit codes keep their meaning.
- REQ-12 — `harness/README.md` shall hold: the path-to-suite map (one row per exact file path, no globs or directories); a copy of the full-set trigger list of REQ-9; and the rule: engineers and fix rounds use `--fast`, the full check runs once on the PR head, CI always runs full (workflows never pass `--fast`), and `qa-engineer`, `appsec` and `internal-auditor` accept only `CHECK GREEN (full)` on the PR head commit as evidence.

Suite (for REQ-8, REQ-12, AC-14): every test step of the full `check` after lint: the `harness/test/*.sh` files it runs (`lint-rules.sh`, `run.sh`, `host-gate.sh`, `guard.sh`, `policy.sh`, `stop.sh`, `tools.sh`, `loop.sh`, `graph-refresh.sh`, `desk.sh`, `agency.sh`, new `check-fast.sh`), plus `harness/bin/desk-parity.js` and `harness/test/fixtures/desk/detector.test.js`. Helpers are not suites: `policy-driver.js`, `fake-tabtab.js`, `qa-*.js`. Files under `harness/test/` that `check` does not run (`e2e.sh`, `image.sh`, `python.sh`) are listed in README as "not run by check".

## 4. User experience
None (command line and hooks). Messages: refusals reuse the existing text format; `--fast` adds only the closing lines of REQ-11 and the CI notice of REQ-10.

## 5. Acceptance criteria
G-14 (T-1)
- [ ] AC-1 — Linked worktree, spec signed in the anchor's `approvals/` and present in the anchor's `specs/active/`: the gate allows an unlocked path (host hook; container gate started through `company-run.sh`).
- [ ] AC-2 — Same worktree, spec unsigned: refused (hook) or PLAN mode (`company-run.sh`).
- [ ] AC-3 — Lookup failure (no `git`, broken `.git` file, lookup slower than 2 s): refused or PLAN, never allowed.
- [ ] AC-4 — Forged sources, each unsigned: (a) the worktree's `.git` file rewritten to point at a fake repository that holds a valid-looking record; (b) a `commondir` redirect to such a repository; (c) a symlinked `approvals/`, in the anchor or in the linked worktree; (d) the signed bytes of a done spec placed in the worktree's `specs/active/` (REQ-4; if closing it needs a change outside the Unlocks list, T-1 stops and reports, and the case is recorded as a known gap in README "Bilinen boşluklar" and in `docs/kanit/0022-teslim.md` for `appsec` to rule on).
- [ ] AC-5 — Linked worktree holding its own `approvals/` with a valid-looking record: the directory is ignored, not fatal: a spec signed in the anchor is still allowed, an unsigned one stays unsigned.
- [ ] AC-6 — Anchor checks: a gate run from the harness copy inside a linked worktree gives PLAN/refusal; `company-run.sh` with a `$WS` not listed in `git -C $REPO worktree list --porcelain` gives PLAN.
- [ ] AC-7 — Installed project (harness outside the product repository), product linked worktree, spec signed in the product's main `approvals/`: allowed; the harness repository's `approvals/` is not consulted.
- [ ] AC-8 — `company-run.sh` run twice in a row on a signed linked worktree: both runs BUILD; `$WS/approvals` does not exist afterwards.
- [ ] AC-9 — Reproduction evidence: for each path that failed before the fix there is a test that fails on the old code and passes on the new; for a path that did not reproduce the test is recorded as "already closed". Main checkout: the existing `policy.sh` and `run.sh` cases pass unchanged.

`check --fast` (T-2)
- [ ] AC-10 — A diff touching only `harness/bin/lint.js`: `check --fast` runs exactly the steps "shell syntax", "shell syntax (host gate)", "node syntax", "shell syntax (lint rules)", "agents and playbooks", "lint rule tests" and "no secrets in the repo", and no other suite. Wall time is recorded as a measurement with the reference host named (target about 90 s), not as pass/fail.
- [ ] AC-11 — Full set runs for each of: an unmapped path; a trigger path (one case each for `harness/policy.js`, `harness/bin/check`, `harness/README.md`, a file under `harness/test/`); an unparsable README map; an empty changed set; no `origin/main` and no `main`. Changed-set cases are detected: a staged-only, an unstaged-only and an untracked-only change, and both sides of a rename.
- [ ] AC-12 — No flag: the `==> ` step lines equal those on `main` plus the one "check --fast tests" step. With `CI` or `GITHUB_ACTIONS` set, `--fast` prints the notice, runs the full set and ends like a full run.
- [ ] AC-13 — A fast run (mapped, fallback and failing case) never prints `CHECK GREEN (full)`, prints `CHECK GREEN (fast)` or `CHECK FAILED`, and its last line is `FAST: not delivery evidence`; a full run does not print that line.
- [ ] AC-14 — README: a grep script finds no suite (section 3 definition) missing from the map and no file under `harness/test/` unaccounted; map rows are exact file paths (no `*`, no trailing `/`); the README trigger list equals the list in `check`; the REQ-12 rule, including the reviewer evidence rule, is present.
- [ ] AC-15 — `grep -r -- '--fast' .github/workflows` prints nothing and exits 1.

## 6. Architecture and technology decision
Options for G-14: (A) one resolver used by host and container paths (rejected: it changes the container environment handling that spec 0004 R-13 pinned, larger blast radius); (B) fix only the reproduced site, reuse `mainWorktree` on the host, and have `company-run.sh` resolve the main worktree from `$REPO` and mount its `approvals/` read-only (chosen: smallest change, `policy.js` container branch untouched); (C) copy the signature into each worktree (rejected: a second place that can be forged). Options for `--fast`: (A) a path-to-suite map in README read by `check`, with the full-set triggers hard-coded in `check` (chosen: the map is visible and reviewable, and editing README cannot narrow what forces a full run); (B) always infer suites from imports (rejected: needs a parser, can miss a suite silently).

### Where does the gate find the signature from a linked worktree?
```mermaid
flowchart LR
  W[Gate in linked worktree] --> L{Lookup ok within 2 s?}
  L -- no --> U[Unsigned: refuse or PLAN]
  L -- yes --> K{Anchor is a main checkout and lists the worktree?}
  K -- no --> U
  K -- yes --> S{Anchor approvals/ a real dir, spec active in anchor?}
  S -- no --> U
  S -- yes --> A[Verify record from anchor approvals/ with harness key]
```
Description: the signature is read only from the anchor's `approvals/` and checked with the harness key; every failed check ends unsigned, and the worktree's own `approvals/` is never read. Text equivalent: lookup fails or slow -> unsigned; anchor not a main checkout or worktree not listed -> unsigned; symlinked `approvals/` or spec not active in the anchor -> unsigned; otherwise verify the anchor's record with the harness key.

### When does `check --fast` run the full set?
```mermaid
flowchart LR
  F[check --fast] --> C{CI or GITHUB_ACTIONS set?}
  C -- yes --> FULL[Full run, notice]
  C -- no --> D{Changed set computed and non-empty?}
  D -- no --> FB[Full set, fast labels]
  D -- yes --> T{Any trigger or unmapped path, map parse error?}
  T -- yes --> FB
  T -- no --> M[Always-steps + mapped suites, fast labels]
```
Description: fast mode only narrows when every changed path is known, mapped and not a trigger; any doubt runs the full set but keeps the fast labels. Text equivalent: CI -> full run with full labels; no changed set -> full set, fast labels; trigger, unmapped or parse error -> full set, fast labels; otherwise always-steps plus mapped suites, fast labels.

## 7. Data and API contract
None. No new data; `check --fast` adds a flag, the closing lines of REQ-11 and the CI notice of REQ-10.

## 8. Threat model and security
Sensitive area: signature verification path (enforcement files).
- Trust boundary: where `approvals/`, the spec list and the public key are read from. An agent in a worktree can write files there, including `approvals/`, `specs/active/`, a `.git` file and a harness copy.
- Attack classes (allowlist design, a test per class): a forged `approvals/` in the worktree (ignored, AC-5); a `.git` file or `commondir` redirecting the lookup to an agent-controlled repository (AC-4a/b; records there cannot verify because the key comes from the harness's main worktree, and the worktree must be listed by the anchor); a failed or slow lookup (AC-3); a symlinked `approvals/` (AC-4c); a harness copy in a linked worktree used as anchor or key source (AC-6); `company-run.sh` resolving through `$WS/.git` (REQ-5, AC-6); replay of a real signed record for a done spec (REQ-4, AC-4d). Allowlist: the only accepted source is the anchor of REQ-1; anything else is unsigned.
- `--fast` abuse: a skipped suite that the change affects; a fast run passed off as evidence; fast mode switched on silently. Controls: full-set triggers hard-coded in `check` (README cannot narrow them); unmapped path or any doubt runs everything; fast runs never print `CHECK GREEN (full)` and end with the FAST label; no environment variable enables fast mode and CI ignores the flag; reviewers accept only `CHECK GREEN (full)` on the PR head; CI always full.
- `UNLOCK_CALLERS` stays as is; no caller gains write access to enforcement files. Permission allow lists are not changed (section 13).

## 9. Test and evidence plan
| Criterion | Test | Layer | Profile |
|---|---|---|---|
| AC-1 to AC-8 | new cases in `harness/test/policy.sh`: temp repo plus linked worktree, per path (host hook, container gate via `company-run.sh`); AC-4 one case per sub-item a-d (symlink in anchor and in worktree, slow lookup via a stub `git` that sleeps over 2 s); AC-7 with a temp harness repo separate from a temp product repo | integration | quick |
| AC-9 | the same cases run against the pre-fix commit (fail) and the fix (pass); log in `docs/kanit/0022-teslim.md`; `sh harness/test/run.sh` and `policy.sh` before and after, same results in the main checkout | integration | full |
| AC-10, AC-11, AC-13 | `harness/test/check-fast.sh`: temp clone; lint-only diff (exact step list, time recorded with host); each full-set case of AC-11; staged/unstaged/untracked/rename cases; label and last line in mapped, fallback and failing runs | integration | full |
| AC-12 | `==> ` lines of `check` without the flag compared with `main`; `CI=1 check --fast` notice and full labels | integration | full |
| AC-14, AC-15 | grep scripts over README, `check` and `.github/workflows` (in `check-fast.sh`) | unit | quick |

## 10. Deployment and disaster recovery
Local harness files only; no server. The delivery PR merges under the signature exception of `CLAUDE.md` rule 4 once CI is green and the chain is clean on the head commit. Rollback: `git revert` of the merge; hooks read the files on the next session. The hook install script is not changed.

## 11. Legal and compliance
None.

## 12. Task list (atomic)
| ID | Task | AC | Owning unit | Dependency |
|---|---|---|---|---|
| T-1 | G-14: reproduce, fix the reproduced sites, tests | AC-1 to AC-9 | polyglot-engineer | none |
| T-2 | `check --fast`, `check-fast.sh`, README map, trigger copy, rule, G-14 row | AC-10 to AC-15 | polyglot-engineer | T-1 |

## Work packets
| Task | Read (sections / AC ids) | Files touched | Unit |
|---|---|---|---|
| T-1 G-14 | REQ-1 to REQ-7, AC-1 to AC-9, sections 6 and 8, README row G-14 | `harness/bin/company-run.sh` (REQ-5); `harness/policy.js` host path only (anchor checks, `mainWorktree(CLAUDE_PROJECT_DIR)` compare, symlink, 2 s timeout, REQ-4), container branch `:353-358` unchanged; `harness/gate.js` only if the reproduction shows a site there; tests in `harness/test/policy.sh` | `polyglot-engineer` (sonnet); reproduce first, tests only if already closed; `appsec` gates it |
| T-2 check --fast | REQ-8 to REQ-12, AC-10 to AC-15, section 3 suite definition | `harness/bin/check`, `harness/test/check-fast.sh` (new), `harness/README.md` (map, trigger copy, rule, G-14 row, known gap of AC-4d if T-1 reports one) | `polyglot-engineer` (sonnet); after T-1 |
Order: T-1, then T-2, one after another in the main checkout (T-2 writes the G-14 row T-1 settles). No file appears twice. The enforcement files of T-1 (`policy.js`, `gate.js`, `company-run.sh`) may be written only by the four `UNLOCK_CALLERS` units; `policy.sh`, `check`, `check-fast.sh` and `README.md` are ordinary paths opened by this signed spec.

## 13. Out of scope
- Changing `UNLOCK_CALLERS` or any rule on who writes enforcement files (a separate spec if the CEO wants it).
- Permission allow lists (`.claude/settings*.json`, `harness/container-settings.json`): unchanged; any allow entry for `check --fast` is a CEO action, not part of this spec.
- The signing tool, `approval.js`, lanes, gate order; CI workflow changes; routing text and agent playbooks (spec 0018); the reviewer evidence rule lives in README and in the labels.

## 14. Open questions and Spec critic findings
Open questions: none. Spec critic and appsec round 1: folded, see "Gate round 1".

## Gate round 1
One round each, 2026-12-03. Overlaps folded once.
| Finding | Severity | Folded into |
|---|---|---|
| critic 1 | Crit | REQ-3, AC-5 (REQ-2 no longer lists a worktree `approvals/`) |
| critic 2 + appsec S-02 | Crit / MED | REQ-5, section 6 option B, Summary "Finding", work packet T-1 (`policy.js:353` dropped as fix site) |
| critic 3 (Type 1) + appsec S-01 | High / MED | Terms (anchor, harness key), REQ-1, REQ-2, REQ-5, AC-6, AC-7, section 8, Assumption A-3 |
| critic 4 | High | REQ-2 (2 s, symlink), AC-3, AC-4 a-c, section 9 row AC-1 to AC-8 |
| critic 5 + appsec S-04 | High / MED | REQ-9 (hard-coded triggers incl. `check`, `policy.js`, `approval.js`, `gate.js`, README, parse error), REQ-12 (exact paths, trigger copy), AC-11, AC-14, section 6, Summary and work packets (false "every file is a signed-unlock path" / "only the four UNLOCK_CALLERS" claims corrected) |
| critic 6 | High | REQ-8, suite definition in section 3, AC-10, AC-14 |
| critic 7 + appsec S-05 | Med / MED | REQ-11, REQ-12 (reviewers accept only `CHECK GREEN (full)` on PR head), AC-13, section 8 |
| critic 8 + appsec S-06 | Med / MED | REQ-8 (changed set, `origin/main` else `main`), REQ-9 (empty set, no base), AC-11 |
| critic 9 | Med | AC-10 (named steps, timing as measurement with reference host) |
| critic 10 | Med | Unlocks, work packet T-2, REQ-12/AC-14 suite list, section 9 |
| critic 11 | Low | AC-15 (prints nothing, exits 1), AC-12 (`==> ` lines equal `main`) |
| appsec S-03 | MED | REQ-5, AC-8 |
| appsec S-07 | LOW | REQ-10, AC-12, section 8 |
| appsec S-08 | LOW | section 13 (allow lists unchanged, CEO action) |
| appsec S-09 | LOW | REQ-4, AC-4d (unsigned, else recorded known gap) |

---
## Signature record (CEO only)
Approved by / on:

## Assumptions (for the end-of-job report)
- A-1 (Type 3) — T-1 writes its reproduction log to `docs/kanit/0022-teslim.md`.
- A-2 (Type 2) — Within the T-1 files, the exact fix sites follow the reproduction; `policy.js` container branch is not a fix site.
- A-3 (Type 1, critic 3, recommendation applied by the main session) — The host-hook anchor is `mainWorktree(CLAUDE_PROJECT_DIR)`, not the main worktree of the harness directory, so an installed project (harness outside the product repository) reads the product's `approvals/` (AC-7); the harness key stays anchored to the harness's main worktree. Undo if the CEO objects: the installed-project case is then unsupported in linked worktrees (refused) and AC-7 is dropped.
- Ruling: "`.js` file directly under `harness/`" in REQ-9 means top level only (`harness/policy.js`, not `harness/bin/lint.js`) — otherwise AC-10's lint-only diff would always run the full set — cost if wrong: a lint-only change misses a suite; `lint.js` itself is still syntax-checked and run every time.
- Ruling: `check-fast.sh` becomes one new step of the full `check` (AC-12 allows exactly that step) — a suite not run by `check` would not gate delivery — cost if wrong: one extra step line to drop.
- Ruling: how `check` matches the `ENFORCEMENT`/`ANYWHERE` patterns (import from `policy.js` or a copied pattern with a test that they match) is the engineer's choice — `policy.js` is itself a trigger, so drift forces a full run — cost if wrong: one stale pattern, caught by AC-11's trigger cases.
