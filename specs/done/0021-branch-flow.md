# Spec 0021 — branch flow: dev, test, main (quick)
<!-- Header fields and Status values stay English (protocol); content is written in English. -->

- Status: Awaiting approval
- Tier: quick (Lane 2: changes the delivery path and the envelope rule text, no new data, auth, secret, external call or dependency; gates: `spec-critic` + `appsec` on the rule 4 text, no `architecture-board`)
- Source: CEO request 2026-12-02: "three long-lived branches dev, test, main. Everything may be pushed to dev. CI checks run on test. If CI passes on test, it is merged into main."
- Unlocks: `CLAUDE.md`, `.claude/rules/routing.md`, `.github/workflows/check.yml`, `.claude/skills/delivery-management/SKILL.md`, `templates/pr.md`
<!-- Enforcement files this signature opens: CLAUDE.md and .github/workflows/check.yml (exact paths, file tools only). Product config: routing.md, the delivery-management skill, templates/pr.md. Not touched: harness/guard.js, gate, policy, lint.js, agents, other skills. -->

## Summary
- Problem: today every delivery goes feature -> integration -> `main`, and every `main` merge waits for the PR to be assembled and checked by hand. CI runs only on PRs and on `main`. There is no free integration branch and no staging branch.
- Rule (CEO): `dev`, `test`, `main` are long-lived. Anything may be pushed to `dev`. CI runs on `test`. CI green on `test` -> merged into `main`.
- Flow (see diagram): feature/integration -> `dev` (free) -> PR `dev`->`test` (CI green, merged by the main session) -> verification chain on the `test` head -> PR `test`->`main`, merged under the existing signature exception, else CEO approval.
- `main` stays the only envelope branch: no direct push, no force, no deletion. `harness/guard.js` is not changed (it already treats only `main,master` as protected, so `dev` and `test` are free; its stale comment near line 693 is out of scope, see Out of scope).
- Delivery: (1) `CLAUDE.md` rule 4 rewritten (text below); (2) one clause in `routing.md` "Every lane"; (3) `check.yml` gets `push` on `dev`, `test`, `main`; (4) delivery-management skill items 5 and 9, tools line and checklist; (5) `templates/pr.md` base-branch line; (6) exact CEO steps for GitHub branch protection (section "CEO steps").
- Not done: no fast/full CI split (one `check` job on every branch, see A-1); no auto-merge workflow (CI stays read-only, no write token, A-2); no change to lanes, gate order, signing, guard, or lint.
- Risk: the signature exception now covers a `test`->`main` PR that may carry several specs; mitigated by (a) checking every spec number in the non-merge subjects of `git log --no-merges main..test`, (b) each carried spec's own lane chain, (c) a file-scope check against each spec's Unlocks/work-packet files, (d) any `harness/` or `.github/workflows/` diff, or a commit with no spec, sending the PR to the CEO (CB-1, CB-6, CB-8).
- Transition: until `dev` and `test` exist on `origin`, the old path integration -> `main` applies. A delivery whose integration branch was cut before `dev` exists on `origin` finishes on the old path; later ones are cut from `dev` (D-4). Spec 0016 is already merged (`2298fa4`, #46), so no open delivery is known to be affected.

### What path does a change take to `main`?
```mermaid
flowchart LR
  F[feature or integration branch] --> D[dev: free]
  D -->|PR, CI green, main session merges| T[test: CI + chain on head]
  T -->|PR, chain clean, scope ok, signature verifies| M[main: protected]
  H[hotfix branch from main] -->|signed quick spec, CI + chain| M
  M -->|back-merge PR| D
```
Description: everything up to `test` is autonomous; every arrow into `main` is a PR. Text equivalent: feature -> dev (no approval) -> test (PR, CI) -> main (PR, chain, scope check, signature or CEO); hotfix goes from `main` to `main` and is back-merged into `dev`.

## Work packets
| Task | Read (sections / AC ids) | Files touched | Unit |
|---|---|---|---|
| T-1 rule 4 | CB-1, "Final text: rule 4", AC-1, AC-2 | `CLAUDE.md` | `polyglot-engineer` (text edit) |
| T-2 routing clause | CB-2, AC-3 | `.claude/rules/routing.md` | `polyglot-engineer` |
| T-3 workflow | CB-3, AC-4, AC-5 | `.github/workflows/check.yml` | `devops-sre` |
| T-4 delivery skill | CB-4..CB-8, "Final text: skill", AC-6, AC-7, AC-11 | `.claude/skills/delivery-management/SKILL.md` | `polyglot-engineer` |
| T-5 PR template | CB-9, AC-12 | `templates/pr.md` | `polyglot-engineer` |
| T-6 CEO steps | "CEO steps", AC-8, AC-9 | none (reported to the CEO as B-n items) | main session |

## Changed behavior
- [ ] CB-1 — `CLAUDE.md` rule 4 (the one line starting `4. **Envelope.**`) becomes exactly the text in "Final text: rule 4". Rules 1-3 and 5-9 and every other line are untouched.
- [ ] CB-2 — `.claude/rules/routing.md`, the "Every lane" line: the clause `merge of the delivery PR and other envelope actions: `CLAUDE.md` rule 4` becomes `delivery path feature -> `dev` -> `test` -> `main` (promotion PRs, hotfix and transition: delivery-management skill; merge into `main`: `CLAUDE.md` rule 4) and other envelope actions: `CLAUDE.md` rule 4`. The rest of that line, the lane-0 line and the last line of the file stay byte-identical.
- [ ] CB-3 — `.github/workflows/check.yml` `on:` becomes `pull_request:` (unchanged, no branch filter) and `push:` with `branches: [dev, test, main]`. Nothing else in the file changes (same job, same pinned action, `permissions: contents: read`, no secrets).
- [ ] CB-4 — delivery-management `SKILL.md`: item 5 (branch layout), item 9 (everything to `main`), the "Tools and permissions" `push` clause and the checklist line "Nothing bound for `main` went without approval" are replaced by the text in "Final text: skill". Items 1-4, 6-8 and 10+ are untouched.
- [ ] CB-5 — Promotion by `dev`->`test` PR: opened by `delivery-manager` (lane 3; lane 2 only if work spans sessions), otherwise by the main session, when a spec's work is complete on `dev`. Merge commit only (no squash, no rebase), so the three branches keep one history. Merged by the main session when CI is green on its head; no CEO approval. No `dev`->`test` merge while a `test`->`main` PR is open, except a fix merge under CB-6. The `test`->`main` PR is opened by the main session or `delivery-manager` only after a batch of specs is complete on `test`.
- [ ] CB-6 — Verification on the `test` head, which is the head of the `test`->`main` PR. Each carried spec's own lane chain runs once on that head (the union of the gates the carried specs' lanes require, one run each). The merge into `main` re-checks that the PR head equals the head the chain reported on; a report on an older head is void. If the chain fails: the fix goes feature -> `dev` -> a new `dev`->`test` PR (the only `dev`->`test` merge allowed while the `test`->`main` PR is open), the chain re-runs on the new head; no cherry-pick onto `test`.
- [ ] CB-7 — Hotfix: branch `hotfix/<name>` from `main`; a hotfix PR whose quick spec the CEO signed goes straight to `main`. The commit range checked is `main..<hotfix head>` and only the signed hotfix spec's number may appear in its non-merge subjects. The lane follows the content of the fix, never below lane 1; CI and that lane's chain run on its head; merged under rule 4's exception. Afterwards a `main`->`dev` PR is merged by the main session.
- [ ] CB-8 — Scope check before a `test`->`main` merge under the exception: (a) the spec set is the union of spec numbers in the subjects of `git log --no-merges main..test`; merge commits are ignored; (b) `git diff --name-only main...test` must lie within the union of the carried specs' Unlocks and work-packet files; a file outside it sends the whole PR to the CEO; (c) any diff under `harness/` or `.github/workflows/` in `main..test` sends the PR to the CEO; (d) a non-merge commit naming no spec (lane 0) sends the whole PR to the CEO. The PR body lists each carried spec with its file set and says which of (b)-(d) applies. A `test`->`main` conflict is fixed by merging `main` into `dev`, then a `dev`->`test` PR (the fix merge of CB-6), never by editing `test` directly.
- [ ] CB-9 — `templates/pr.md`, the line `- Base branch: ...`: states the base per PR kind: task PR -> `integration/NNNN-<name>`, integration PR -> `dev`, promotion -> `test` then `main`, hotfix -> `main`; the comment says a PR with base `main` is merged only under `CLAUDE.md` rule 4 or with CEO approval. Wording fitted by the engineer, meaning fixed; the rest of the template is untouched.

## Final text: rule 4 (CLAUDE.md)
```
4. **Envelope.** Only with CEO approval, one by one, every time: prod deploy, push/merge to main, store submission, public release, external message, spending money, permanent deletion. Branches: `dev` (integration), `test` (gate), `main` (released); the path is feature -> `dev` -> `test` -> `main`. One exception: the CEO's signature on a spec also approves merging into `main` the PR from `test` (or a hotfix PR whose quick spec the CEO signed) that carries that spec's delivery, once its CI is green, the verification chain of each carried spec's lane is clean on the PR's head commit (the merged head is the head the chain reported on) and the signature still verifies on the PR head's copy of the spec; every spec number named in the subjects of `git log --no-merges main..test` (hotfix: `main..<hotfix head>`, only its own spec number) must meet this, and a commit that names none, an unsigned spec, a changed file outside its named spec's Unlocks or work-packet files, or any diff under `harness/` or `.github/workflows/` sends the whole PR to the CEO; the main session then merges without asking and reports the result. Not asked either, in this project's `origin` only: pushing a feature branch under its own name, pushing to or merging into `dev`, merging into `test` only through a `dev`->`test` PR whose CI is green (no direct push to `test`), and opening a PR (never `main`, never forced, no deletion, no tag); any other remote or repository is an external message. The exception does not apply if the merge triggers a deploy, release or publication.
```

## Final text: skill (delivery-management, wording to be fitted by the engineer, meaning fixed)
- Item 5: long-lived `dev` (free), `test` (CI + chain), `main`. Integration branch `integration/NNNN-<name>` is cut from `dev`; task branches `feat/NNNN-<task>`; task PR base = integration branch; integration merges into `dev` when CI is green. Pushing feature, integration and `dev` branches is autonomous.
- Item 9: promotion per CB-5 to CB-8, with the PR body listing each spec number (from `git log --no-merges test..dev` subjects) with its file set, CI result, rulings, assumptions, and which scope condition of CB-8 applies. Any push or merge to `main` outside rule 4's exception, release tag, release, deletion: CEO approval. Until `dev` and `test` exist on `origin`: old path integration -> `main`; an integration branch cut before `dev` exists finishes on the old path.
- Tools line: `push` to a feature, integration or `dev` branch; `gh pr merge --merge` only for a PR whose base is `dev` or `test`.
- Checklist line replacing "Nothing bound for `main` went without approval": "Nothing bound for `main` went without rule 4's exception or CEO approval; the PR head equals the head the chain reported on."

## CEO steps (T-6; run in the CEO's own terminal after the delivery PR merges; the main session reports them as B-n items)
1. Check the repository: `gh repo view --json isPrivate,visibility` (public, protection available, D-3).
2. Create the branches at `main`'s tip: `git fetch origin && git push origin origin/main:refs/heads/dev origin/main:refs/heads/test`.
3. Protect `main` and `test` (replace `OWNER/REPO`; required context is the job name `check`, confirm with `gh api repos/OWNER/REPO/commits/<sha>/check-runs --jq '.check_runs[].name'`):
```
for b in main test; do gh api -X PUT repos/OWNER/REPO/branches/$b/protection --input - <<'EOF'
{"required_status_checks":{"strict":false,"contexts":["check"]},"enforce_admins":false,"required_pull_request_reviews":{"required_approving_review_count":0},"restrictions":null,"allow_force_pushes":false,"allow_deletions":false}
EOF
done
```
4. Protect `dev` against force and deletion only (no required checks, no PR requirement):
```
gh api -X PUT repos/OWNER/REPO/branches/dev/protection --input - <<'EOF'
{"required_status_checks":null,"enforce_admins":false,"required_pull_request_reviews":null,"restrictions":null,"allow_force_pushes":false,"allow_deletions":false}
EOF
```
`strict:false` because merge commits make `dev` and `test` differ from each other; `strict:true` would demand a back-merge before every PR. `required_approving_review_count:0` makes a PR mandatory (no direct push to `main` or `test`) without a human reviewer. `enforce_admins:false` (D-2): the rules do not bind the CEO's own token; the agent's `gh` token is the CEO's admin token (A-6), so `main` is held against agents by the guard and the rule text, not by GitHub (A-6, A-9).

## Preserved behavior (at least 2)
- [ ] PB-1 — A PR whose base is `main` still needs CI green, a clean chain on its head and a verifying signature, or CEO approval; direct push, force push and deletion on `main` stay refused (`harness/guard.js`, unchanged).
- [ ] PB-2 — `node harness/bin/lint.js` and `harness/bin/check` print no new FAIL/WARN: the pinned rule 1 text, the lane-0 line, the last line of `routing.md` and the "CI workflows" rule (pinned actions, read-only permissions, no secrets, no `pull_request_target`) pass.
- [ ] PB-3 — Lanes, models, gate order, signing and the pre-signature gates are unchanged; `git diff --name-only` of the delivery lists only the five Unlocks paths (`CLAUDE.md`, `.claude/rules/routing.md`, `.github/workflows/check.yml`, `.claude/skills/delivery-management/SKILL.md`, `templates/pr.md`) plus `docs/kanit/0021-*`.

## Test and evidence
| Criterion | Test | Profile |
|---|---|---|
| AC-1 (CB-1) | `grep -c '^4\. \*\*Envelope' CLAUDE.md` = 1; the line equals "Final text: rule 4" (`grep -Fx`); `git diff -U0 CLAUDE.md` shows one removed and one added line | grep |
| AC-2 (CB-1, PB-2) | `node harness/bin/lint.js` ok incl. rule 1 pin | lint |
| AC-3 (CB-2) | `grep -F 'delivery path feature' .claude/rules/routing.md` hits the "Every lane" line; lane-0 and last-line pins ok in lint | grep, lint |
| AC-4 (CB-3) | `grep -A2 '^  push:' .github/workflows/check.yml` contains `branches: [dev, test, main]`; `grep -c pull_request_target` = 0 | grep |
| AC-5 (CB-3, PB-2) | lint "CI workflows" ok; `git diff -U0 .github/workflows/check.yml` shows only the `push:`/`branches:` lines added | lint, diff |
| AC-6 (CB-4) | ``grep -F '`dev`' .claude/skills/delivery-management/SKILL.md`` hits items 5 and 9; `grep -c 'integration/NNNN'` on the file still 1 | grep |
| AC-7 (CB-5..8) | `grep -E 'merge commit|hotfix/|--no-merges|older head|cherry-pick|open'` each hit in the skill; the transition clause ("until `dev` and `test` exist") present | grep |
| AC-8 (PB-1, PB-3) | `git diff --name-only main...HEAD` is a subset of the five Unlocks paths plus `docs/kanit/0021-*`; `sh harness/test/guard.sh` unchanged result | diff, harness test |
| AC-9 (CEO steps) | after the CEO ran them: `git ls-remote --heads origin dev test` lists both; for `main` and `test`: `gh api repos/OWNER/REPO/branches/$b/protection --jq '.allow_force_pushes.enabled,.enforce_admins.enabled,.allow_deletions.enabled,.required_pull_request_reviews.required_approving_review_count'` = `false`,`false`,`false`,`0`; for `dev`: same call gives `false`,`false`,`false` and `.required_status_checks` = `null` | CEO-run, shown in chat |
| AC-10 (flow) | first cycle: one docs change from a signed quick spec goes feature -> `dev` -> `test` -> `main`; the main session merges both promotion PRs (`dev`->`test`, `test`->`main` under the exception); CI run listed for each push (`gh run list --branch dev`/`test`/`main`) | smoke, reported |
| AC-11 (CB-8) | scope-check dry run on a throwaway `test`: a log containing a merge commit does not add a spec number (spec set = non-merge subjects only); a commit with no number, or a diff under `harness/`, is reported as "to CEO" | smoke, reported |
| AC-12 (CB-9) | `grep -F 'Base branch' templates/pr.md` shows `dev`, `test` and `main`; `git diff -U0 templates/pr.md` shows only that line (and its comment) changed | grep, diff |

## Out of scope
- A fast/full CI split, auto-merge workflows, release tags or deploy from `test` (staging deploy would be a separate spec).
- Changes to `harness/guard.js` (e.g. adding `test` to `COMPANY_PROTECTED_BRANCHES`; its stale comment near line 693 is for a later spec), gate, policy, lint, hooks.
- Rewriting history of `main`, renaming the default branch, deleting `integration/*` branches.

## Open questions
- none (Q-1 to Q-4 answered by the CEO on 2026-12-02; see Decisions).

## Decisions
- D-1 (Q-1, CEO 2026-12-02) — Yes: the `test`->`main` PR merges without asking under the signature exception (CB-1). A commit with no spec number, or an unsigned spec, still goes to the CEO; lane-0 fixes (no spec) always ask.
- D-2 (Q-2, CEO 2026-12-02) — No `enforce_admins`: CEO step 3 sets `enforce_admins:false` (see A-6, A-9).
- D-3 (Q-3, CEO 2026-12-02) — Branch protection is available: the repository is public. CEO step 1 still runs as the check.
- D-4 (Q-4, CEO 2026-12-02, restated after gate round 1) — 0016 is already merged. A delivery whose integration branch was cut before `dev` exists on `origin` finishes on the old path; later ones are cut from `dev`. The new path starts when `dev` and `test` exist on `origin`.

## Assumptions
- A-1 (Type 3) — No fast/full split: `harness/bin/check` has one profile ("CHECK GREEN (full)") and `.github/workflows/check.yml` one job; `dev`, `test` and `main` run the same check. The "full" part on `test` is the verification chain. Cost if wrong: a later spec adds a profile.
- A-2 (Type 2) — The main session merges promotion PRs; CI itself never merges (the lint rule forbids write permissions in workflows). Cost if wrong: one extra step per promotion.
- A-3 (Type 2) — Merge method is a merge commit everywhere; `gh pr merge --merge`. Squash would make `dev` and `test` diverge from `main`.
- A-4 (Type 3) — `integration/NNNN-*` branches stay, now cut from `dev` instead of `main`.
- A-5 (Type 1, per Q-1) — Applied if the CEO does not object.
- A-6 (Type 2) — `main` is held by harness guard + rule text against agents; GitHub protection does not bind the admin account, and the agent's `gh` token is the CEO's own admin token. Cost if wrong: an agent with that token could bypass protection; the guard and rule text are the only hold (known gap, `harness/README.md`).
- A-7 (Type 1, gate finding 5) — Each carried spec's own lane chain runs once on the `test` head, and a no-spec (lane 0) commit sends the whole `test`->`main` PR to the CEO; the PR body says so. Applied unless the CEO objects. Cost if wrong: more CEO approvals, or one lane-0 fix batched with specs waits for approval.
- A-8 (Type 1, gate findings 6 and S-05) — Each commit's changed files must lie within its named spec's Unlocks/work-packet files, and any diff under `harness/` or `.github/workflows/` always goes to the CEO; otherwise the PR goes to the CEO. Applied unless the CEO objects. Cost if wrong: every harness or workflow spec needs a manual merge approval, even when signed.
- A-9 (Type 3, gate finding S-03) — `enforce_admins:false` kept on `main` per D-2. Recommendation to the CEO: `enforce_admins:true` on `main` only would bind the admin token too, at the cost of the CEO's own emergency direct fixes; the CEO may switch it later with one `gh api` call. Not applied.
- A-10 (Type 2, known gap, unverified) — How `harness/guard.js` treats `gh pr merge --admin` and `gh pr edit --base` (retargeting a PR to `main`) is not verified. Until checked, rule 4 text and the PR-head re-check in CB-6 are the hold; a guard spec may close it. Cost if wrong: a PR could reach `main` outside the exception.

## Gate round 1
Sources: `spec-critic` findings 1-13 (`c1`-`c13`), `appsec` S-01 to S-06 and the two notes. One round, all folded.

| Finding | Folded in |
|---|---|
| c1 (Crit, `--no-merges`, merge-commit AC) | Rule 4 text; CB-8 (a); AC-11; Risk |
| c2 (Crit, AC-9 vs D-2) | AC-9 (false/false/false/0 for `main`, `test`; `dev` check); CEO steps 3-4; D-2 |
| c3 (High, hotfix range) | CB-7; rule 4 text (hotfix range, own spec number only) |
| c4 (High, no dev->test while PR open) | CB-5; CB-6 (fix path, no cherry-pick, re-run on new head) |
| c5 (High, Type 1, per-spec lane chain, lane-0 to CEO) | CB-6; CB-8 (d); rule 4 text; A-7 (Type 1) |
| c6 (High, Type 1, file scope) | CB-8 (b); rule 4 text; PR body listing; A-8 (Type 1) |
| c7 (Med, drop Q-3, guard.js:693) | Summary (guard line, Risk); CEO step 1; Out of scope |
| c8 (Med, D-4, 0016 merged) | Transition; D-4; skill item 9 |
| c9 (Med, templates/pr.md) | Unlocks; T-5; CB-9; PB-3; AC-8; AC-12 |
| c10 (Med, hotfix lane, conflict path) | CB-7 (never below lane 1); CB-8 (last sentence) |
| c11 (Med, AC-10 quick spec, who merges) | AC-10 |
| c12 (Low, AC-6 backtick) | AC-6 |
| c13 (Low, dev protection JSON) | CEO step 4 |
| S-01 (rule 4 wording, head re-check) | Rule 4 text ("merging into `test` only through a `dev`->`test` PR..."); CB-6 (head re-check) |
| S-02 (file set in PR body, diff compare) | CB-8 (b); skill item 9 |
| S-03 (review count 0, A-6 token, enforce_admins) | CEO step 3 JSON and note; A-6; A-9 |
| S-04 (= c2) | See c2 |
| S-05 (`harness/`, workflows to CEO) | CB-8 (c); rule 4 text; A-8 (Type 1) |
| S-06 (info, guard.js comment) | Out of scope |
| Hotfix wording | CB-7; rule 4 text |
| Open: `gh pr merge --admin`, `gh pr edit --base` | A-10 |
