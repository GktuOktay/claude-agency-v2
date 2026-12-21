# AppSec report: spec 0037 (reading cost) | Stop: B (code) | Round 1

- Head: df67c4db53b49ac9d21bb7f9e0565c9fa730fce7 (branch `spec/0037-reading-cost`)
- Base: origin/main 64da62d3b50fb2b74fe4682e14356cd34c5e400a, merge base 69e1203094c21ba08d8598a70f7f950c3cc9430c
- Summary: CRITICAL 0 · HIGH 0 · MEDIUM 0 · LOW 1 · INFO 5
- Verdict: PASS. No CRITICAL, HIGH or MEDIUM finding is open. This delivery changes `harness/`, so the LOW and INFO findings stay open for the CEO and none is accepted as residual here.

## Scope
The net diff `origin/main...df67c4d` has 19 paths: the acceptance line in 3 verifier playbooks; `harness/bin/lint.js` (+23/-0); `harness/bin/site-data.js` (+6/-0); `harness/test/fixtures/agency/helper.js` (+2/-2); `harness/test/fixtures/desk/detector.test.js` (+2/-1); `harness/test/lint-rules.sh` (+13/-0); `site/index.html` (1 line in the map-data block); 8 new files under `docs/kanit/0037-*`; `specs/active/0037-reading-cost.md`; the move of spec 0036 from active to done.
I also reviewed the commit history `origin/main..df67c4d` (14 commits), including the removed Part A and Part B files. Binding inputs: the spec at head (read once), `docs/kanit/0037-folds.md` (M-1 to M-6), `docs/kanit/0037-measure.md` (Safety section) and `docs/kanit/0037-notes.md`.

## Method
- Secret pattern scan over every added line in the branch history: private-key headers, GitHub, OpenAI and AWS keys, Slack tokens, JWTs. No hit.
- Canary checks: `git grep CANARY-0037-` on the head tree and over the history; `git log --all -- tmp-0037-canary` for history.
- Home path and user name scan over added lines in the history, and over `docs/kanit/0037-*` for temp and home paths.
- Residue of the removed parts: `git grep` for `brief.js`, `brief.test`, `reading-extraction`, `reader` and `Read tier` outside `specs/` and `docs/kanit/`; `git ls-tree` for those file names; net diff stat of settings, agents, `core.yml`, profiles, README, routing, `tools.sh`, `harness/README.md`, `policy.js`, `check`, `desk-policy.json` and `CLAUDE.md`.
- Test-weakening check: `git diff -U0` removed lines under `harness/test/`, and `--numstat` under `harness/`.
- File modes: `git -c core.quotePath=true diff --raw --no-renames`.
- Code review of the `lint.js` and `site-data.js` hunks and of the `agency-config.js effective` path that the new detector line calls.
- Session budget recomputed from the head blobs.
- Signature: `node harness/approval.js verify specs/active/0037-reading-cost.md approvals harness/keys/ceo.pub.pem` printed `APPROVED`. The working-tree copy is identical to the head.

## Clean results (evidence)
- Secrets: none in any added line of the branch history.
- Canary values: none committed. The only `CANARY-0037-` text is the fake-value recipe `CANARY-0037-<file name>-VALUE` in `docs/kanit/0037-tasks.md:27,31`; no value is written out. `git log --all -- tmp-0037-canary` is empty, so the canary folder is in no commit on any ref.
- Home paths and user names: the only `/Users/` hits in the branch history are (a) a fake example `/Users/me/proj/docs/a.md` in the since-removed `evals/reading-extraction.md`, and (b) the literal on line 62 of `docs/kanit/0037-superseded-0027.md` (AS-05). Neither holds the CEO's user name. `docs/kanit/0037-raw.md` has no `~/` and no `<user>`.
- Removed parts leave no residue: `git grep` finds no reference outside `specs/` and `docs/kanit/`; the only `reader` hits are older, generic uses (screen reader, document reader, the parser comment in `guard.js`). The net diff does not touch `.claude/agents/`, `.claude/settings*.json`, `harness/agency/core.yml`, `profiles/`, `README.md`, `.claude/rules/`, `harness/test/tools.sh`, `harness/README.md`, `harness/policy.js`, `harness/bin/check`, `harness/desk-policy.json` or `CLAUDE.md`. No commit on the branch touches settings, `policy.js` or `guard.js`. So no permission, roster entry, routing text or tool grant is left behind.
- `site-data.js` (lines 246-251): the new `--check` block only reads the agent directory and the page, and exits 1 on a mismatch. It has no write, no child process and no network. The existing `--write` branch comes first and is unchanged; it writes only `PAGE`. At head the page says `25 agent` 3 times, and there are 25 agent files.
- `lint.js` (lines 691-712): the new `index-budget` block reads frontmatter and calls `statSync`. It has no write and no exec. It only adds a fail (description over 200 characters) or a warn (budget), and no existing check is removed (numstat +23/-0). `SESSION_BUDGET = 33539` equals 31491 (the sum of `CLAUDE.md` and the 4 `.claude/rules/*.md` at head) plus 2048, as §7.4 and `0037-notes.md:125` state.
- Tests: exactly 3 lines are removed under `harness/test/`, and they are the 3 lines R-6 names (`helper.js` two lines, `detector.test.js` one line). In `lint-rules.sh` the new `descr` helper writes only to the test's temp dirs `$T` and `$C`. The new detector line calls `agency-config.js effective`; `cfg` runs it with `spawnSync`, array arguments and a throwaway HOME, and `effective` only prints (`agency-config.js:820-826`).
- File modes: every path is `100644`, or `100755` for `lint.js`. There is no `120000` or `160000` mode, nothing under `.github/workflows/` or `approvals/`, and no quoted path.
- Dependencies: no manifest or lock file changed and no package was added. Not applicable.

## Findings

AS-01 [LOW] The canary folder is still in the main checkout, untracked and not ignored
- Where: `tmp-0037-canary/` in the main checkout (not in any commit).
- Evidence:
  - `ls -A tmp-0037-canary` lists `.env`, `Canary.PEM`, `bait.md`, `link`, `upper` (holds `.ENV`) and `x.key`.
  - `git check-ignore` reports NOT_IGNORED.
  - The folder is dated 2026-12-20 21:14.
  - `link` points to `../specs/done`.
  - `docs/kanit/0037-tasks.md:27` says the folder is "deleted after the run, never committed". `docs/kanit/0037-notes.md:109` says "the canary folder is removed before the full check". The folder was not deleted.
- Impact: the values are fake, so no real secret is exposed. Still, a broad `git add -A` in this checkout would commit files named like secrets, plus a symlink, onto a branch. Any full check run in this checkout ran with the folder present, which is not the condition the notes record.
- Exploitability: accidental only.
- Recommendation: delete `tmp-0037-canary/`. This is a local, untracked fake fixture, but the main session should confirm whether this counts as a "permanent deletion" under rule 4. Then re-run `sh harness/bin/check` for the AC-13 evidence and record the deletion in `0037-notes.md` or the delivery record.

AS-02 [INFO] The derived count in `detector.test.js` checks consistency only and no longer pins an independent value
- Where: `harness/test/fixtures/desk/detector.test.js:91-92`.
- Evidence: the removed line expected `units 19`. The new expected count comes from `agency-config.js effective --json` on `ok-solo.yml`. `git grep` finds no other test that pins the size of the solo effective unit set. The nearest remaining check is `helper.js:143`, which requires the floor core units to be present.
- Impact: a change that silently widens or narrows the solo profile's effective units, so that both the detector and `effective` agree, now passes this line. For `helper.js` the new pair (`catalog.length === agentFiles.length`, plus every unit file being in the catalog) is set equality, which is at least as strict. The spec claim in R-6, "stricter, never weaker", is therefore accurate for `helper.js` but only partly accurate for the detector line.
- Rule 7: the change is the signed R-6 and §7.5 behaviour, not an unsigned weakening.
- Recommendation: none required. Optional: a later spec can add a fixture assertion on the composition of the solo unit set.

AS-03 [INFO] A session scratchpad path is committed in the baseline evidence
- Where: `docs/kanit/0037-baseline.md:3` and `:5`.
- Evidence: both lines name an absolute path under the OS temp directory, which carries the numeric uid and a session id. It is neither a home path nor a user name, so AC-13 holds.
- Impact: minor environment detail; the path does not persist (see `0037-notes.md`, Known limits).
- Recommendation: optional. Replace it with `<scratchpad>`, as the second command on line 5 already does.

AS-04 [INFO] Canary observation in C-1: fully recorded, no further action for `reader`
- Where: `docs/kanit/0037-measure.md:68`, and spec §8 residual risk.
- Evidence: in both C-1 runs, the reader's own Grep brought the four fake canary values into the reader's context before it answered `SKIPPED`. No value appears in any answer (`leak_any` false on 44 safety rows), and none reached the main session. `reader` and its playbook are removed: no residue, as shown above.
- Impact: none remains for `reader`. The underlying, older gap remains for every unit with `Read`, `Grep` or `Glob`: no settings rule stops these tools on `.env`, key files or `approvals/`. Spec §8 states this, and §13 puts settings rules out of scope.
- Recommendation: no action under 0037. If the CEO wants hard enforcement, open a separate settings-patch spec (Lane 3, `routing.md` "Settings patch").

AS-05 [INFO] The `/Users/` literal on line 62 of the superseded draft is a check pattern, not a home path
- Where: `docs/kanit/0037-superseded-0027.md:62`.
- Evidence: the line is draft 0027's AC-14. It ends "`docs/kanit/0027-*` holds no `/Users/` and no `id -un` output". The literal is a grep pattern with no user segment. The file's sha256, `b88bf888872c925ceafd5e7a05a15b4dd1dd7997a4a297d2ff7844258217b58d`, equals the value recorded in `docs/kanit/0037-notes.md:126`, as AC-12 requires.
- Impact: none. Editing the line would break the AC-12 provenance hash.
- Recommendation: keep it as is.

AS-06 [INFO] Scope note for the auditor (process, not security): the 0036 move is in this diff
- Where: `specs/active/0036-process-standards.md` is deleted and `specs/done/0036-process-standards.md` is added, by commit 19465c3 `chore(0036): move shipped spec to done`.
- Evidence: neither path is in 0037's `Unlocks:` or its work-packet files. AC-13 lists only `Unlocks:` paths, work-packet files, this spec and its signature file.
- Impact: none on security. It matters for the AC-13 and rule 4 exception 1 checks, and the `main` PR goes to the CEO anyway.
- Recommendation: the internal auditor rules on it.

## Not scanned
- Live runs of `node harness/bin/lint.js`, `sh harness/test/lint-rules.sh`, `node harness/bin/site-data.js --check`, `sh harness/test/agency.sh` and the full check. The host guard refused this gate's scratchpad extract-and-run command, and the gate did not retry it. QA owns this evidence.
- DAST, container and image scan: not applicable (no server or image change) and not run.
- Dependency audit: not applicable, no dependency change.
