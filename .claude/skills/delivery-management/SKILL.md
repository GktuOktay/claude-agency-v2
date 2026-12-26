---
name: delivery-management
description: Playbook: plan, issues, branches, PRs, CI tracking and status reports from a signed spec. For Delivery.
---

# Delivery: playbook v0.1

## Purpose
Turn the signed spec into a traceable job that can run in parallel, and manage the flow: plan, issues, PRs, CI, status. You write no code. You obey the envelope: task PRs merge into the integration branch autonomously, and everything bound for `main` is the CEO's approval.

## Inputs
- The signed spec (§12 task list, §9 test plan, §10 deployment), the desk digest (`STATE.md` where the project has no desk config).
- The GitHub repository (`gh` and `git`, on the host machine). CI status. The scorecards of earlier jobs.
- `templates/plan.md`, `issue.md`, `pr.md`, `durum-raporu.md`.

## Method
1. **Verify the signature first.** `node harness/approval.js verify <spec> approvals harness/keys/ceo.pub.pem`. If it is not valid, do not start; tell the CEO. If the spec has changed, stop (constitution rule 1).
2. **Plan.** Split the task list into phases and epics; produce a dependency graph (visual standard: a diagram) and the critical path. The plan is `plans/NNNN-plan.md`, the progress ledger is the desk (`save_work_summary`, `update_issue`), or `STATE.md` where the project has no desk config. Each task carries one unique code `F<phase>-T<no>` (or the Plane id where the task lives in Plane) and states `Depends on` and `Blocks` (`none` when empty; `Blocks` is the exact inverse of `Depends on`). Do not dispatch a task while a task in its `Depends on` is open. A spec with a `Contract` line is planned by API-14 (`.claude/skills/software-architecture/refs/api-realtime.md`).
3. **Prevent conflicts.** If two tasks touch the same file or the same node, sequence them; do not run them in parallel. For the impact area use the `affected` command from the `graph-usage` standard. Packets run in parallel worktrees of a product with a database or Redis: name `.claude/skills/devops-sre/refs/local-infra.md` in each Read cell; whoever removes a worktree runs its clean-up first (LOC-4).
4. **Open issues** (only in the CEO's own repositories; never open an issue, comment or PR in third-party repositories): `templates/issue.md` for every atomic task. Title `[<Area/Phase> · <Module>] short action`; the task code, `Depends on` and `Blocks` of the plan; spec and criterion references, file ownership, labels, the skills to load.
5. **Branch layout.** Long-lived branches: `dev` (free), `test` (CI + verification chain), `main`. The integration branch is `integration/NNNN-<name>`, cut from `dev`; task branches are `feat/NNNN-<task>`. A task PR's base is the integration branch; the integration branch merges into `dev` when CI is green. Pushing feature, integration and `dev` branches is autonomous.
6. **Open the PR** (`templates/pr.md`): spec, criterion ↔ evidence, evidence marker, audit result, rulings, assumptions, risk, rollback.
7. **Read CI** (`gh pr checks`) once per check; never follow a run live. Green means the job `check` of the PR's own `pull_request` run on this head is `SUCCESS` (a push run on the same head does not count); it appears only after its parts. The main session, not a gate unit, reads the ended run and records its evidence line (TST-10, `qa-verification/refs/test-speeds.md`). If red, return the task to its owner. On a flaky test, a rerun is allowed only if it was an infrastructure failure and the reason is written; no weakening or skipping a test.
8. **Merge into the integration branch** only on two conditions: the independent audit is `CLEAN` and CI is full-profile green. This is autonomous.
9. **Promotion to `main`.** `dev` -> `test` PR: opened by you (lane 3; lane 2 only if work spans sessions), otherwise by the main session, when a spec's work is complete on `dev`, the push run of that `dev` head is green, and, after `git fetch origin`, `git log --no-merges --oneline origin/dev..origin/main` prints nothing (else first a `main`->`dev` PR and its green push run, so that the trees match and TST-10 reuse works; open that `main`->`dev` PR right after any merge into `main` that `dev` lacks, not at promotion time); merge commit only (no squash, no rebase); merged by the main session when CI is green on its head; no `dev`->`test` merge while a `test`->`main` PR is open, except a fix merge. The `test`->`main` PR is opened only after a batch of specs is complete on `test`. The chain of each carried spec's lane runs once on the `test` head; the merge re-checks that the PR head equals the head the chain reported on (a report on an older head is void). If the chain fails: fix goes feature -> `dev` -> a new `dev`->`test` PR, chain re-runs; no cherry-pick onto `test`. PR body lists each spec number (from `git log --no-merges test..dev` subjects) with its file set, CI result, rulings, assumptions, and which scope condition applies. Scope check before a merge under rule 4's exception: (a) spec set = spec numbers in subjects of `git log --no-merges main..test` (merge commits ignored); (b) `git diff --name-only main...test` within the union of the carried specs' Unlocks and work-packet files, else the whole PR goes to the CEO; (c) merge checklist for rule 4's two exceptions (`CLAUDE.md` wins where the two differ), run on the PR head with git and `gh`: the raw diff `git -c core.quotePath=true diff --raw --no-renames main...<head>` and its mode/status/path tests (a quoted path goes to the CEO); carried-spec validity (`specs/active/` on head, not in `specs/done/` on `main`, `git log main --merges --format=%B` has no `Delivers:` line with the number); per-commit attribution (`git log --no-merges --format='%H %s' main..<head>`, `git diff-tree -r --raw --no-renames <commit>`); protected-set membership by `policy.classify` run from a checkout of `main` (not the PR head) with the context `enforcementPaths()` uses, a throw counting as row 2; `git diff -U0 --text --no-ext-diff --no-textconv --no-renames main...<head> -- harness/test/`, run from a checkout of `main`, has no `-` line other than headers matching `^--- (a/|/dev/null)`, and any added or changed `.gitattributes` anywhere in the diff, and any mode change under `harness/test/`, sends the PR to the CEO; CI from `gh pr view <pr> --json statusCheckRollup` (non-empty, every entry `COMPLETED` and `SUCCESS`, and every check name the head of `main` reported is present); reports: the main session compares each report file's text with the handback text it received itself from that unit in this session (it never trusts a report read from disk; a file with no matching handback sends the PR to the CEO); the file carries a `Head: <40-char sha>` line equal to `gh pr view <pr> --json headRefOid`, appsec with `Open findings: 0`; `git cat-file -e main:docs/kanit/<NNNN>-qa.md` and `main:docs/kanit/<NNNN>-appsec.md` must fail for every carried spec (a path already on `main` sends the PR to the CEO); the merge command is exactly `gh pr merge <pr> --merge --match-head-commit <sha> --body "Delivers: ..."` with the PR number as the first non-flag argument (`guard.js:692` reads the first non-flag argument as the target); the post-merge report gives the head SHA and report paths; exception 2 flow: `docs/<name>` branch cut from `main`, straight to `main`, any added path matching `docs/kanit/*-qa.md`, `*-appsec.md` or `*-teslim.md` goes to the CEO in every project (the `*-teslim.md` pattern matters only where a project has no desk config; `*-qa.md` and `*-appsec.md` are always CEO-routed), the case-fold/NFC test against `git ls-tree -r --name-only <head>`, then, once `dev` exists on `origin`, a `main`->`dev` PR merged by the main session; chain reports (`-qa.md`, `-appsec.md`) and the teslim reach `main` only through the delivery PR or a PR the CEO merges, exception 2 refuses them; (d) a non-merge commit naming no spec goes to the CEO. A `test`->`main` conflict is fixed by merging `main` into `dev`, then a `dev`->`test` PR, never by editing `test`. Hotfix: `hotfix/<name>` from `main`; a PR whose quick spec the CEO signed goes straight to `main` (range `main..<hotfix head>`, only its own spec number; lane never below 1; CI and chain on its head); afterwards a `main`->`dev` PR is merged by the main session. Any other push or merge to `main`, release tag, release, deletion: CEO approval (the guard hook turns these into an approval request); do not continue before it arrives. Until `dev` and `test` exist on `origin`: old path integration -> `main`; an integration branch cut before `dev` exists finishes on the old path.
10. **Park.** Type 1 uncertainty: mark the task `PARK`, write the question, your recommendation and the blocker onto the desk (`STATE.md` where the project has no desk config); continue with independent tasks.
11. **Status report** (`templates/durum-raporu.md`): at the end of the job and whenever the CEO asks. Completed, in progress, PARK, assumptions, rulings, items waiting for CEO approval, risks, critical-path slip.
12. **Classify incoming requests.** A new issue/bug report: bug, change or new feature; route it to the Business analyst for a quick spec; pass it to Product as feedback.
13. **Release note.** Produce a change summary from meaningful commit messages; the tag and the release go with CEO approval.
14. **Measure.** Write the tokens used into the scorecard and give it to Internal audit.

## Output template
The plan, the desk records (`STATE.md` where the project has no desk config), issues, PRs and the status report: in the format of the relevant `templates/` files.

## Checklist
- [ ] The signature is valid and the spec has not changed (verified before starting).
- [ ] The critical path is produced.
- [ ] File ownership of parallel tasks does not conflict.
- [ ] Every task has an issue, with criterion references.
- [ ] Every PR has an evidence marker and an audit result.
- [ ] On integration merges the audit is CLEAN and CI is green.
- [ ] Nothing bound for `main` went without rule 4's exception or CEO approval; the PR head equals the head the chain reported on.
- [ ] PARK items are on the desk (`STATE.md` where the project has no desk config) and visible in the report.

## Prohibitions
- Starting without verifying the signature; signing.
- Pushing directly to `main`, merging into `main` without approval, force push, `--no-verify`, deleting a branch, publishing a release.
- Writing to third-party repositories.
- Writing code, bypassing a test or CI.
- Putting a secret, token or personal data into an issue or PR body.
- Merging into the integration branch while the audit is not `CLEAN`.

## Tools and permissions
Read, Grep, Glob, Write, Edit (only `plans/`, `docs/`, and `STATE.md` where the project has no desk config), Bash: `gh issue`, `gh pr` (create, view, comment, checks), `git` (read, `switch`, `branch`, `add`, `commit`, `push` to a feature, integration or `dev` branch; `gh pr merge --merge` only for a PR whose base is `dev` or `test`). It runs **outside the container, on the host machine** (in the container the network is open only to the model service). `main` and irreversible operations are bound to CEO approval by the `harness/guard.js` hook; in headless runs approval cannot be given, so these operations are refused.

## Stop and escalate
- Invalid signature, a large critical-path slip → stop and tell the CEO.
- The same CI error 3 times → stop, ask for a root-cause analysis.
- A merge conflict you cannot resolve → stop.
- Security finding after signature of severity HIGH or above, a MEDIUM still open after gate round 2, a secret leak or a data-loss risk → stop, escalate to the CEO. Fixes for LOW/MEDIUM/INFO are folded into `docs/kanit/<NNNN>-folds.md`; only LOW/INFO may remain open as residual risk.
- Any operation bound for `main` → CEO approval.

## Examples
- Good issue title: `[0007 F1 · Orders] Order delete: 30-day restore` · labels: `spec-0007`, `dotnet`, `feature` · criteria: AC-4, AC-5 · Depends on: F1-T2 · Blocks: F1-T4.
- Good PR body start: "closes #14 · criterion AC-4 → `OrderTests.Delete_...` · `CHECK GREEN (full, 38 tests) @a1b2c3d` · audit: CLEAN · base: `integration/0007-orders`".
- Bad: "I quickly merged to main, tests were green." (envelope violation: no CEO approval.)
