# Spec 0023 — merge approval relief: harness diffs named by Unlocks, docs/kanit evidence PRs, stale AC-31 test (quick)
<!-- Header fields and Status values stay English (protocol); content is written in English. -->

- Status: Awaiting approval
- Tier: quick form; Lane 3 (raised after the appsec round found security holes: the change moves who approves merges of enforcement code). Before signing: [spec-critic ‖ appsec] round 1 done and folded; appsec re-check of the security folds on the diff plus the fold table; architecture-board none (no new dependency or component). After signing: delivery-manager → polyglot-engineer → [qa-engineer ‖ appsec] → internal-auditor → quality-office.
- Source: CEO decision 2026-12-03 "remove three approval stalls, keep everything else"; CEO decisions D-1, D-2 of 2026-12-03 on the gate findings; red test seen after 0016 merged (STATE.md: PR #46, 2298fa4)
- Unlocks: `CLAUDE.md`, `.claude/skills/delivery-management/SKILL.md`, `harness/test/fixtures/desk/settings.test.js`

## Summary
- Problem: (1) rule 4 sends every PR with any `harness/` diff to the CEO, even when his signed spec names those files. (2) A PR that only adds evidence files under `docs/kanit/` waits for him. (3) `harness/test/fixtures/desk/settings.test.js:65` compares against the moving `main`; since 0016 merged it fails locally, so `desk.sh` goes red (CI skips it: no `main` ref).
- Change 1 (rule 4, exception 1): a `harness/` diff no longer sends the PR to the CEO when each changed `harness/` file is named in the `Unlocks:` of the carried spec that every commit changing it names. A protected set (enforcement files, `CLAUDE.md`, `harness/bin/check`, `harness/bin/lint.js`, `harness/test/**`, `harness/docker/**`, `harness/desk-policy.json`) needs an exact path, a `Lane 3` spec and a clean `appsec` report naming the PR head SHA; any removed or changed `harness/test/` line, any `harness/` deletion, `.github/workflows/` or `approvals/` diff still goes to the CEO.
- Change 2 (rule 4, exception 2, D-1): signing 0023 is a standing approval for a PR from a `docs/<name>` branch straight to `main` whose whole diff is added regular files under `docs/kanit/` other than `*-qa.md`, `*-appsec.md`, `*-teslim.md` (those go to the CEO), CI green; no spec number, no lane chain.
- Hardening of exception 1 for every carried spec: one diff command (`git -c core.quotePath=true diff --raw --no-renames main...<head>`), a strict "CI green", `gh pr merge <pr> --merge --match-head-commit <sha>` (no squash), a carried spec's qa/appsec report path already on `main` goes to the CEO, reports compared with the main session's own handbacks, lane read from one exact token, a spec counts only once (`Delivers:` merge body), reports name the head SHA.
- Change 3: the AC-31 base is pinned to `2298fa4^1` (the `main` state before 0016); assertions unchanged.
- Enforcement stays prose (D-2): rule text plus a delivery-management checklist; no code. `guard.js:690-701` still raises the merge dialog for every `gh pr merge` into `main`, so the CEO click stays until a later spec changes the guard.
- Delivery: one packet, `polyglot-engineer`, 3 files plus `docs/kanit/0023-teslim.md`. This PR changes `CLAUDE.md` and `harness/test/`, and the new rule is not in force before it merges: its own merge goes to the CEO.
- Not done: `guard.js`, `policy.js`, `gate.js`, `lint.js`, `.github/workflows/`, signing, `ceo-*`, prod/release/external/money/deletion envelope.
- Risk: high. Enforcement changes can reach `main` under prose checks; controls and residuals in Security.

## Intent
CEO: "remove three approval stalls, keep everything else": merging enforcement changes his signed spec names, merging plain evidence documents, and a test that is red for no live reason. The 0016 and 0019 deliveries hit all three.
Interpretation: the relief is the rule text the main session follows (D-2). The guard is not changed, so in practice the merge dialog remains; the text decides what the main session may request or merge, not what the hook allows.

## Changed behavior
CB-1 and CB-2 replace rule 4 in `CLAUDE.md` with exactly these five lines (lines 2-5 start with three spaces):

```
4. **Envelope.** Only with CEO approval, one by one, every time: prod deploy, push/merge to main, store submission, public release, external message, spending money, permanent deletion. Branches: `dev` (integration), `test` (gate), `main` (released); the path is feature -> `dev` -> `test` -> `main`, except that an exception 2 PR goes from a `docs/<name>` branch straight to `main`. Two exceptions, and no other.
   Both exceptions: every diff check uses `git -c core.quotePath=true diff --raw --no-renames main...<head>`, and a quoted path, a new mode `120000` or `160000`, or any diff under `.github/workflows/` or `approvals/` sends the whole PR to the CEO; "CI green" means every check on the head completed with conclusion success, none absent or skipped; the merge runs `gh pr merge <pr> --merge --match-head-commit <head sha>` (PR number first; no squash, no rebase); the main session merges only on reports it received itself as unit handbacks in this session, and a report file is never read as evidence; it then merges without asking and reports the merged head SHA and the report paths.
   Exception 1: the CEO's signature on a spec also approves merging into `main` the PR from `test` (or a hotfix PR whose quick spec the CEO signed) that carries that spec's delivery, once its CI is green, the verification chain of each carried spec's lane is clean on the PR's head commit (the merged head is the head the chain reported on) and the signature still verifies on the PR head's copy of the spec; every spec number named in the subjects of `git log --no-merges main..test` (hotfix: `main..<hotfix head>`, only its own spec number) must meet this, and a commit that names none, an unsigned spec, a changed file outside its named spec's Unlocks or work-packet files, or any `D` status under `harness/` sends the whole PR to the CEO, as does a carried spec whose `docs/kanit/<NNNN>-qa.md` or `docs/kanit/<NNNN>-appsec.md` already exists on `main` before the merge. A carried spec counts only if it is in `specs/active/` on the PR head, is not in `specs/done/` on `main`, and no merge commit on `main` has the body line `Delivers: <its number>`; its lane is the single `Lane <0-3>` token on the `- Tier:` line of the PR head's copy (none or several: CEO). Each changed file under `harness/` or in the protected set must be named in the `Unlocks:` of the spec named by the subject of every non-merge commit that changes it (a subject naming several specs: CEO); under `harness/` by exact path or by a glob as `policy.js` `matchGlob` reads it with exact case, in the protected set by exact path only, and that spec must be `Lane 3` with `docs/kanit/<NNNN>-appsec.md` naming the PR head SHA and no open finding. Protected set: the paths `policy.js` puts in row 2 (`lint.js` `enforcementPaths()`, `CLAUDE.md` included), `harness/bin/check`, `harness/bin/lint.js`, `harness/test/**`, `harness/docker/**`, `harness/desk-policy.json`. Any removed or changed line under `harness/test/` sends the whole PR to the CEO. The chain's reports are `docs/kanit/<NNNN>-qa.md` and `docs/kanit/<NNNN>-appsec.md`, each naming the PR head SHA; the merge body is `Delivers: <carried numbers>`.
   Exception 2: the CEO's signature on spec 0023 is a standing approval for merging into `main` a PR from a `docs/<name>` branch whose whole diff is added files (status `A`, new mode `100644`) under `docs/kanit/`, once its CI is green; it needs no spec number and no lane chain. Any added path matching `docs/kanit/*-qa.md`, `docs/kanit/*-appsec.md` or `docs/kanit/*-teslim.md` (`*` also matches `/`), any `M`, `D`, `R`, `C` or `T` status, any other path or mode, or a path equal to an existing or another added path after case folding and NFC normalisation sends it to the CEO.
   Not asked either, in this project's `origin` only: pushing a feature branch under its own name, pushing to or merging into `dev`, merging into `test` only through a `dev`->`test` PR whose CI is green (no direct push to `test`), and opening a PR (never `main` except an exception 2 PR, never forced, no deletion, no tag); any other remote or repository is an external message. Neither exception applies if the merge triggers a deploy, release or publication.
```

- [ ] CB-1 — `CLAUDE.md` rule 4 lines 1, 2, 3 and 5 are the block above, byte for byte; the old single-line rule 4 is gone.
- [ ] CB-2 — `CLAUDE.md` rule 4 line 4 (exception 2) is the block above, byte for byte.
- [ ] CB-3 — `.claude/skills/delivery-management/SKILL.md` item 9: scope check (c) "any diff under `harness/` or `.github/workflows/` goes to the CEO" is replaced by a merge checklist that turns each condition of the block into a command, run on the PR head with git and `gh`: the raw diff `git -c core.quotePath=true diff --raw --no-renames main...<head>` and its mode/status/path tests (a quoted path goes to the CEO); carried-spec validity (`specs/active/` on head, not in `specs/done/` on `main`, `git log main --merges --format=%B` has no `Delivers:` line with the number); per-commit attribution (`git log --no-merges --format='%H %s' main..<head>`, `git diff-tree -r --raw --no-renames <commit>`); protected-set membership by `policy.classify` run from a checkout of `main` (not the PR head) with the context `enforcementPaths()` uses, a throw counting as row 2; `git diff -U0 --text --no-ext-diff --no-textconv --no-renames main...<head> -- harness/test/`, run from a checkout of `main`, has no `-` line other than headers matching `^--- (a/|/dev/null)`, and any added or changed `.gitattributes` anywhere in the diff, and any mode change under `harness/test/`, sends the PR to the CEO; CI from `gh pr view <pr> --json statusCheckRollup` (non-empty, every entry `COMPLETED` and `SUCCESS`, and every check name the head of `main` reported is present); reports: the main session compares each report file's text with the handback text it received itself from that unit in this session (it never trusts a report read from disk, and a file with no matching handback sends the PR to the CEO); the file carries a `Head: <40-char sha>` line equal to `gh pr view <pr> --json headRefOid`, appsec with `Open findings: 0`; `git cat-file -e main:docs/kanit/<NNNN>-qa.md` and `main:docs/kanit/<NNNN>-appsec.md` must fail for every carried spec (a path already on `main` sends the PR to the CEO); the merge command is exactly `gh pr merge <pr> --merge --match-head-commit <sha> --body "Delivers: ..."` with the PR number as the first non-flag argument (`guard.js:692` reads the first non-flag argument as the target); the post-merge report (head SHA, report paths); exception 2 flow: `docs/<name>` branch cut from `main`, straight to `main`, any added path matching `docs/kanit/*-qa.md`, `*-appsec.md` or `*-teslim.md` goes to the CEO, the case-fold/NFC test against `git ls-tree -r --name-only <head>`, then, once `dev` exists on `origin`, a `main`->`dev` PR merged by the main session. Chain reports (`-qa.md`, `-appsec.md`) and the teslim reach `main` only through the delivery PR or a PR the CEO merges; exception 2 refuses them. The item states that `CLAUDE.md` wins where the two differ. Checks (a), (b), (d) stay word for word.
- [ ] CB-4 — `settings.test.js` block at lines 50-67: before editing, the engineer resolves `<hash>` = full 40-char `git rev-parse 2298fa4^1` after confirming 2298fa4 is the PR #46 merge commit (`git log --merges --first-parent`), and runs the three AC-31 "diff vs main" assertions against `git show <hash>:.claude/settings.json`; if any fails, the packet stops and reports a spec gap. Then the base becomes `<hash>`; assertions and expected values are untouched, in particular `['SessionStart', 'SubagentStop']`. `git cat-file -e <hash>^{commit}` failing (shallow clone) prints a distinct skip line naming the hash; a present commit whose `git show` fails is a test failure, never a skip or another base. CI does not exercise CB-4 (its checkout lacks the commit and prints the skip line).
- [ ] CB-5 — `node harness/test/fixtures/desk/settings.test.js` and `sh harness/test/desk.sh` exit 0; `harness/bin/check --fast` is green. No other test file changes.

## Preserved behavior (at least 2)
- [ ] PB-1 — Signatures, `approvals/`, guard rules (`guard.js:690-701`: `gh pr merge` into `main` still asks and refuses red CI), `ceo-*` ops and `.github/workflows/` approval behave as before; none of those files is in Unlocks.
- [ ] PB-2 — The kept exception 1 conditions stay verbatim: "once its CI is green, the verification chain of each carried spec's lane is clean on the PR's head commit (the merged head is the head the chain reported on) and the signature still verifies on the PR head's copy of the spec" and "a commit that names none, an unsigned spec, a changed file outside its named spec's Unlocks or work-packet files". Every other envelope action still needs the CEO each time.
- [ ] PB-3 — `.claude/rules/routing.md` is unchanged: it only points to rule 4 and restates neither exception (grep; a restatement found is reported, not edited).
- [ ] PB-4 — `harness/test/policy.sh` and the other six desk tests keep passing; `node harness/bin/lint.js` shows no new FAIL.

## Test and evidence
| Criterion | Test | Profile |
|---|---|---|
| CB-1, CB-2 | copy the five block lines to a scratch file; `grep -cxF -f <file> CLAUDE.md` = 5; `grep -cF 'One exception:' CLAUDE.md` = 0; `grep -cF 'any diff under `harness/` or' CLAUDE.md` = 0 | grep |
| CB-3 | `grep -cF` in SKILL.md, each ≥ 1: `--no-renames main...`, `core.quotePath=true`, `gh pr merge <pr> --merge --match-head-commit`, `cat-file -e main:docs/kanit`, `-qa.md`, `Delivers: `, `statusCheckRollup`, `enforcementPaths`, `-U0`, `--no-textconv`, `.gitattributes`, `NFC`, `main`->`dev`, `CLAUDE.md` wins; `grep -cF 'any diff under `harness/` or `.github/workflows/` goes to the CEO'` = 0; qa-engineer walks one example PR per CEO-bound condition through the checklist | grep + review |
| CB-4 | the engineer's pre-edit run of the three assertions on `<hash>` (output in the teslim); grep shows the pinned hash and `cat-file -e`; mutation: in a scratch copy change the expected list to `['SessionStart']`, the test must fail (qa-engineer, not committed) | test + mutation |
| CB-5 | `node` on the test, `sh harness/test/desk.sh`, `harness/bin/check --fast`: exit 0, fresh output | test |
| PB-1 | `git diff --raw --no-renames main...HEAD` lists only the three Unlocks files, `docs/kanit/0023-teslim.md`, `specs/*0023*` and `plans/*0023*` | diff |
| PB-2 | `grep -cF` of each kept condition quoted in PB-2 against `CLAUDE.md` = 1 | grep |
| PB-3 | `grep -n 'diff under\|docs/kanit\|exception' .claude/rules/routing.md`: no restatement | grep |
| PB-4 | `sh harness/test/policy.sh`, the six desk tests, `node harness/bin/lint.js`: no new FAIL | test + lint |

## Work packets
<!-- Briefs are cut from a row, never "read the spec". -->
| Task | Read (sections / AC ids) | Files touched | Unit |
|---|---|---|---|
| W-1: rule 4 block (CB-1, CB-2) and its checklist (CB-3); AC-31 pre-check then pin (CB-4, CB-5); write `docs/kanit/0023-teslim.md`; run `harness/bin/check --fast`; sonnet; Budget 60 tool calls | Summary, Changed behavior block, CB-1..CB-5, PB-1..PB-4, Security | `CLAUDE.md`, `.claude/skills/delivery-management/SKILL.md`, `harness/test/fixtures/desk/settings.test.js`, `docs/kanit/0023-teslim.md` (not gated) | polyglot-engineer |

Mechanical enforcement: none, by choice. A merge-check script would itself be a protected-set file needing its own lane 3 review and would not remove the guard dialog (D-2); rule text plus the CB-3 checklist keeps this spec at 3 files. Code enforcement is a later spec.

## Security
The moved boundary: who approves a merge into `main` that changes enforcement code or adds evidence documents. Controls:
- Lint covers row 2 only: `lint.js` rule `unlocks-row2` (`harness/bin/lint.js:324-338`) fails an active spec whose glob matches a policy row 2 path (a draft only warns), and line 329 (`kinds.locked`) rejects locked entries. It does not cover the row 4 members of the protected set (`harness/bin/check`, `harness/test/**`, `harness/docker/**`, `harness/desk-policy.json`); for those the exact-path, `Lane 3` and appsec conditions are enforced only by the rule text and the CB-3 checklist. (Round 0 overstated (a); corrected.)
- Stale or foreign specs: a spec counts once (`specs/active/` on head, not done on `main`, no `Delivers:` merge body), and attribution is per commit, so an old signed spec's Unlocks cannot carry a new commit's harness change.
- Weakened tests: any removed or changed `harness/test/` line and any `harness/` deletion go to the CEO; tests may only grow unasked.
- Classifier tampering: protected-set membership is computed with `main`'s `policy.js`, not the PR's.
- Head races: `--match-head-commit` binds the merge to the head the reports name; `--merge` keeps the reviewed commits on `main`.
- Forged reports: the main session merges only on handbacks it received itself in this session and compares each report file's text with its own handback; a report file on disk alone is not evidence.
- Evidence write path (N-1): exception 2 refuses any added `docs/kanit/*-qa.md`, `*-appsec.md`, `*-teslim.md`, so it cannot plant review evidence for a later exception 1 merge; exception 1 refuses a carried spec whose qa or appsec report path already exists on `main`, so a pre-planted report cannot stand in for the chain.
- Merge target and quoting (N-2, N-3): the merge command pins the PR number first, so the guard reads the intended PR; `core.quotePath=true` makes non-ASCII or special paths show quoted, which goes to the CEO.
- Exception 2: added regular files under `docs/kanit/` only (qa, appsec and teslim reports excluded); no edit, deletion, rename, mode change, symlink, submodule or case/NFC collision; `docs/KARARLAR.md`, `docs/architecture/STACK.md` and every other path stay out. Hooks and CI do not execute `docs/`; external text in docs is data (rule 7).
- Residuals, accepted by the CEO's signature on this spec: (1) all checks are prose executed by the main session, not code; (2) the guard dialog still fires (D-2), so the CEO click remains as a backstop; (3) content a merge commit adds to a harness file that a named commit also changes is not attributed separately: the PR-head `appsec` review is the control; (4) a flawed enforcement change that passes the lane 3 chain could merge unasked once the guard changes. Undo: revert the rule 4 block.

Sensitive area: none (no money, identity or personal data).

## Out of scope
- Any change to `guard.js`, `policy.js`, `gate.js`, `lint.js`, `.github/workflows/`, signing, keys, `ceo-*`.
- Code that enforces the new rule text (see Work packets note).
- Re-checking merged deliveries 0016 to 0022; fixing other red tests (if CB-5 shows another cause the packet stops and reports).

## Open questions
None.

## Assumptions
- D-1 (CEO-decided 2026-12-03) — The docs relief is exception 2 exactly as in the block: added `100644` files under `docs/kanit/`, `docs/<name>` branch straight to `main`, exempt from spec number and lane chain; rule 4's exception count, the path sentence and the "opening a PR" parenthetical are amended explicitly.
- D-2 (CEO-decided 2026-12-03) — Intent is the rule text only; `guard.js:690-701` keeps raising the merge dialog and is not changed.
- Delta 1 (appsec S-01, delivery round) — CB-3 harness/test check made fail-closed: `git diff -U0 --text --no-ext-diff --no-textconv --no-renames main...<head> -- harness/test/` from a checkout of `main` (no external diff driver or textconv from the PR can hide a `-` line); only `^--- (a/|/dev/null)` headers allowed as `-` lines; an added or changed `.gitattributes` anywhere in the diff and any mode change under `harness/test/` go to the CEO. The rule 4 block (CB-1, CB-2) is unchanged.
- A-1 (Type 3) — The protected set's `harness/test/` line rule is read strictly: every `-` line in `git diff -U0` counts, because the main session cannot reliably tell assertion lines from others.
- A-2 (Type 3) — Protected-set files outside `harness/` (`CLAUDE.md`, `.claude/settings.json`, `.mcp.json`) get the same exact-path, `Lane 3`, appsec rule; today they could pass through work-packet files.
- A-3 (Type 3) — "None absent" for CI means every check name the head of `main` reported is present on the PR head.
- A-4 (Type 3) — The rule 4 block grows `CLAUDE.md` by about 2.5 KB, read every session; kept there rather than in the skill because `CLAUDE.md` is itself protected.
- A-5 (Type 3) — The pin is `2298fa4^1`, not the merge commit: only the state before 0016 makes "new hook events" non-empty. A failing pre-check stops the packet (CB-4), never weakens an assertion.
- A-6 (Type 2) — `Ruling:` the hash is hard-coded with a comment naming PR #46 and spec 0016 — `main` history is never rewritten (guard forbids it) — cost if wrong: one line to repin.
- A-7 (Type 2) — `Ruling:` quick form kept at Lane 3 — 3 files, 9 criteria, no new component — cost if wrong: a reformat into `spec-tam.md`, no content change.

## Gates
Round 1 (round 0 text): `spec-critic` F1-F12, `appsec` S-01..S-06; lane raised to 3 on S-01..S-06. Re-check round: appsec N-1 (MEDIUM), N-2, N-3 (LOW) folded below; no further round unless a security hole.

| Finding | Changed |
|---|---|
| F1, F2, F6, S-04 | D-1; Summary Change 2; block lines 1, 4, 5 (CB-2); Security exception 2 |
| F3 | D-2; Summary, Intent, PB-1, Security residual (2) |
| F4, S-01 | block line 3 protected set; Security first bullet ((a) corrected); A-1, A-2 |
| F5, S-05 | block lines 2-3 (reports with head SHA, `--match-head-commit`, `--merge`, lane token); CB-3; Security |
| F7 | block line 2 "CI green"; CB-3; A-3 |
| F8 | CB-1/CB-2 = block; test greps the block lines |
| F9 | PB-1 diff test allows `specs/*0023*`, `plans/*0023*`; PB-2 greps kept conditions verbatim |
| F10 | CB-4 pre-check and stop, `cat-file -e`, CI note |
| F11 | CB-5, W-1: `harness/bin/check --fast` |
| F12 | block line 2 post-merge report; CB-3 |
| S-02 | block line 3 carried-spec validity and per-commit attribution; CB-3; Security |
| S-03, S-06 | block line 2 single diff command and modes; line 3 `D` under `harness/`; line 4 mode `100644` |
| N-1 | block line 3 (qa/appsec path already on `main` -> CEO); block line 4 (added `*-qa.md`, `*-appsec.md`, `*-teslim.md` -> CEO); CB-3 (handback comparison, `cat-file -e main:` test, reports reach `main` not via exception 2); Summary Change 2; Security forged reports, evidence write path, exception 2; CB-3 grep row |
| N-2 | block line 2 merge command `gh pr merge <pr> --merge --match-head-commit <head sha>`; CB-3 pinned command; Security merge target; CB-3 grep row |
| N-3 | block line 2 and CB-3 `git -c core.quotePath=true diff --raw --no-renames main...<head>`; Security quoting; CB-3 grep row |
