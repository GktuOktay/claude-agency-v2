# Spec 0034 — Guard follow-ups to 0032

- Status: Draft
- Tier: full · Lane 3.
- Source: `docs/kanit/0032-folds.md`, `0032-appsec-r3.md`, `0032-appsec-r4.md`, `0032-delta.md`, `0032-qa.md`, `0032-teslim.md`, `0032-audit.md` (same folder); gate rounds 1 and 2: `docs/kanit/0034-gates-r1.md`, `0034-gates-r2.md`, folded in `docs/kanit/0034-fold-table.md`.
- Self-critique: done by the author; gates ran two rounds, round-2 findings folded, no open finding
- Previous spec: 0032 (on `dev` before work starts). Order against drafts 0026 and 0029 (same file): 0034 first; they re-read their line references on the new base.
- Unlocks: `harness/guard.js`, `harness/test/guard.sh`, `harness/README.md`, `.github/workflows/check.yml`

## Summary
- **What:** closes the known holes 0032 left in `harness/guard.js`, the hook that asks the CEO before a push, a merge or a GitHub write. What is quiet today stays quiet except the shapes listed in §7.5; the few refusals that become a question are in §13 item 9.
- **In:** 1 S-43 regression (a `((` that is not arithmetic hides a heredoc, so a push to `main` passes silently); 2 S-39 rest (missing `-R` value on a red-CI merge is refused); 3 S-41 (`-R` value or PR URL picks the server of a lookup); 4 a time limit of their own for `gh` lookups; 5 S-42 options before `merge` and other `gh` subcommands; 6 S-42/O-5 quoted blanks in `bash -c` text; 7 O-2 more ways to give a shell a script (`-euo`, `-ce`, `-`), `git submodule foreach`, the delete, publish and remote-tool rules on script texts; 8 `GH_REPO=`, `GH_HOST=`; 9 O-4 (a hanging `git` lets a commit on `main` pass); 10 the CI job limit, 10 to 20 minutes.
- **Out:** §13.
- **Order:** the CI limit first, then S-43 (a regression against `b515d20`, the base of 0032).
- **Risk:** the file is a live hook; a broken `guard.js` blocks the session (rollback in §10).
- **The signature also approves** the CI limit change (AC-13) and two stricter test rows (AC-9); so the PR into `main` goes to the CEO and exception 1 does not apply (§10).
- **Gates:** `spec-critic` and `appsec`; no `architecture-board` (no dependency).
- **Size:** 14 acceptance criteria, 4 files, four packets in sequence.

## 1. Intent
0032 was delivered with five open findings (S-36, S-39 rest, S-41, S-42, S-43; the last three were found after its signature) and narrow gaps (O-2 to O-5, `GH_REPO`). Interpretation (not the CEO's words): normal work gets no new questions; the guard stops accidents, not a determined agent (CLAUDE.md rule 1).

## 2. Market summary
None: internal tooling.

## 3. Requirements (EARS)
"It" is the guard; "ask" = ask the CEO; "refuse" = refuse the command.
- REQ-1 — When the `)` that pairs with the second `(` of a `((` or `$((` is not directly followed by `)`, it shall read nested subshells: heredocs in it open and their bodies are not commands.
- REQ-2 — When that `)` is directly followed by `)`, or is never found, it shall read arithmetic (`<<` opens no heredoc) and read the text once more with heredocs open; either read asking is enough.
- REQ-3 — If `-R`/`--repo` has no value (no next word, or one that starts with `-`), it shall run the lookups without `--repo`, refuse a red-CI merge and otherwise ask.
- REQ-4 — When a lookup would carry a repository or a PR URL outside the forms of §7.2, it shall not run it and shall ask. A PR URL of the `github.com` form is looked up, refused on red CI, and otherwise asks.
- REQ-5 — It shall stop all `gh` lookups of one guard call after one shared deadline of their own, and ask when a lookup was killed or not started because of it.
- REQ-6 — When `gh pr`, `repo`, `issue` or `workflow` has option words before the subcommand, it shall still find the subcommand.
- REQ-7 — When a shell `-c`, `eval` or `git submodule foreach` is given a text, it shall also judge that text as a command line of its own with its quotes intact, by every rule (delete, publish and remote tools included).
- REQ-8 — When a shell gets options before `-c` or a cluster holding `c` (`-ce`), or its script from `<<` or `<<<`, or `git submodule [options] foreach` gets a command, it shall judge the script as for `bash -c`.
- REQ-9 — When `GH_REPO=` or `GH_HOST=` stands before `gh pr merge` in the same command text, it shall treat it as a named repository. An assignment in an earlier segment without `export` only asks.
- REQ-10 — It shall add no guard text: every new question or refusal uses a text of the file at base.
- REQ-11 — When the branch lookup of a `git commit` was killed or not started because of a time limit, it shall ask.
- REQ-12 — When `git push` runs inside `git submodule foreach`, it shall ask, whatever the branch.
- REQ-13 — The CI job `check` shall have a limit of 20 minutes.

## 4. User experience
No screens, no new text. Reused: `-R ile adı verilen depoda PR birleştirme.` (items 2, 3, 8), `PR'ın taban dalı doğrulanamadı (fail closed).` (item 4), `CI yeşil değil (...)` (items 2, 3, 5, 8), `commit: hedef dizin okunamadı, dal doğrulanamadı.` (item 9), `bu projenin origin'i dışında bir depoya push (dış mesaj).` (push in `foreach`), and the push, `gh`, delete and publish texts. States: none.

## 5. Acceptance criteria
Rows as in `harness/test/guard.sh`: asks (`A@@`), no opinion (`N@@`), refused (`D@@`); `⏎` is a newline (`@N@`). Rows go in new `i4`/`i4g` blocks after the round-3 blocks; no line starting with `t "` is added. Every row runs in `default` and `auto`, on branch `feat/x` unless said. **P** = `git push origin main`. "Green"/"red" = `COMPANY_PR_CI=SUCCESS` / `SUCCESS,FAILURE`, base = `COMPANY_PR_BASE`. "Stub" = a `gh` on `PATH` that logs its arguments and answers `SUCCESS` and `test`, no override set.

- [ ] AC-1 — (REQ-1, 2) Ask: `((cat) <<\E⏎it's⏎E⏎)⏎P # don't` · `((cd a; ls); cat <<\E⏎it's⏎E⏎)⏎P⏎cat <<\E⏎don't⏎E` · `((cat) <<\E⏎it's⏎E⏎)⏎git reset --hard # don't` · `((cat) <<'E F'⏎it's⏎E F⏎)⏎P # don't` · `((cat) <<\E⏎it's⏎E⏎(true))⏎P # don't` · `((echo a); (cat <<\E⏎it's⏎E⏎))⏎P # don't` · `((cat <<\E⏎it's⏎E⏎) )⏎P # don't ))` · `(((cat) <<\E⏎it's⏎E⏎))⏎P # don't` · `x=$((cat) <<\E⏎it's⏎E⏎)⏎git -C "/x/my app" push origin main # don't`. No opinion: `((cat) <<'E'⏎plain git push origin main⏎E⏎)` · `((cat) <<\E⏎it's⏎E⏎)⏎git push origin feat/x # don't`. Still ask: `(( N = 1 << 4 ))⏎P⏎cat > f <<E⏎3⏎4⏎5⏎E` · `(( a = (1+2) << 3 ))⏎P⏎cat > f <<E⏎3⏎E` · `(( a = 1 << 2⏎))⏎P⏎cat <<E⏎2⏎E` · `f(){ (( a = 1 << 2 )); }⏎P⏎cat <<E⏎2⏎E` · `(( N = 1 << 4⏎P` · `((( a = 1 << 2 ))⏎P⏎cat <<E⏎2⏎E⏎)`.
- [ ] AC-2 — (REQ-3) Base `test`, red: refused: `gh pr merge 5 -R` · `-sR` · `-t -R` · `--subject -R` · `-R -t x` (each after `gh pr merge 5`) · `gh pr merge 5 -R $(echo o/r)` (refused today, stays). Green: the first five ask. Red, `gh pr merge 5 -R "$X"` still asks. Stub: `gh pr merge 5 -R` logs 2 lookups without `--repo`. Green, base `test`, still ask: `gh -R -x pr merge 5` · `gh -R -x release create v1` · `gh --repo --yes repo delete o/r` · `gh -R -x secret set X`.
- [ ] AC-3 — (REQ-4) Stub, 2 lookups with `--repo=<value>` and ask: `gh pr merge 5` with `-R o/r` · `-R github.com/o/r` · `-R my-org/repo.name_1` · `-sR o/r` · `--repo=o/r`. Stub, 0 lookups and ask: `gh pr merge 5` with `-R evil.example/o/r` · `-R h/a/1` · `-R o/r/x` · `-sR evil.example/o/r` · `--repo=https://x/o/r` · `-R ghe.com/o/r` · `-R 'o/r --web'`; and `gh pr merge https://evil.example/o/r/pull/5`. Stub, 2 lookups: `gh pr merge https://github.com/o/r/pull/5` asks; `gh pr merge o:b` has no opinion (as today); `gh pr merge --subject "fix: a" 5` and `gh pr merge -sbfeat 5` name PR 5 in both. Base `test`, red, refused: that `github.com` URL, `o:b`, `-R evil.example/o/r` (an override is read before the form).
- [ ] AC-4 — (REQ-5) Stub variants, run side by side in the background like the `bg-` cases of 0032. (a) Logs, then `exec sleep 60`: `gh pr merge 5` logs 2 calls and asks with the `taban dalı` text; `gh pr merge 5 -R o/a; gh pr merge 6 -R o/b; gh pr merge 7 -R o/c; gh pr merge 8 -R o/d` logs at most 3 calls and asks; each run ends in under 40 s. (b) Sleeps only for `statusCheckRollup`, answers `test` for the base: `gh pr merge 5` asks with that text. (c) Exits 1 at once for `statusCheckRollup`, answers `test`: no opinion, as today. (d) With (a), the reason of `gh pr merge 5 && git push origin feat/x` does not hold `push hedefi yapılandırmadan okunamadı`, and on `main` the reason of `gh pr merge 5; git commit -m x` holds `doğrudan main dalına commit.`
- [ ] AC-5 — (REQ-6) Base `main`, green, ask; base `test`, red, refused: `gh pr -t x merge 5` · `gh pr --squash=true merge 5` · `gh pr -t x -b y merge 5`. Base `test`, green: the first has no opinion. No opinion in all three settings: `gh pr list --search merge` · `gh pr -t x view 5` · `gh pr --squash=true list`. Stub: the first and third log 2 lookups each, all naming PR 5. Ask: `gh repo --yes=true delete o/r` · `gh issue --yes=true delete 5` · `gh workflow --ref=x run y`.
- [ ] AC-6 — (REQ-7) Ask, inside `bash -c '...'`: `git -C "a b" push origin main` · `git -C "$(git rev-parse --show-toplevel)" push origin main` · `cd a&git -C "/x/R&D" push origin main` · `git -C "/x/R;D" push --force origin feat/x` · `gh -R "$(gh repo view --json nameWithOwner -q .nameWithOwner)" release create v1` · the same with `pr merge 5` · `git -C "/x/my log" push origin main` · `git -C "/x/my log" push --force origin feat/x` · `git -C "/x/my status" push origin main` · `git -C "/x/my app" reset --hard`; and `eval "git -C '/x/my app' push origin main"`. No opinion, inside `bash -c '...'`: `git -C "a b" status` · `git -C "a b" log --oneline` · `git log --grep "x push y"` · `git -C "a b" commit -m "then push origin main"` · `git lfs push origin main`; and `git -C $(dirname "$f") log --grep "add tag"`.
- [ ] AC-7 — (REQ-7, 8, 12) Ask, with P as the script: `bash` with `-o pipefail -c` · `-eu -o pipefail -c` · `-euo pipefail -c` · `-o pipefail -o errexit -c` · `--norc -c` · `-O extglob -c` · `+e -c` · `"-c"` · `-ce`; `zsh -o pipefail -c` · `dash -c`; `bash <<'E'⏎P⏎E` · `bash -s <<'E'⏎P⏎E` · `bash -euo pipefail <<'E'⏎P⏎E` · `bash - <<'E'⏎P⏎E` · `bash /dev/stdin <<'E'⏎P⏎E` · `sh <<'E'⏎P⏎E` · `<<'E' bash⏎P⏎E` · `bash <<<"P"`; `git submodule foreach 'P'` · `git submodule --quiet foreach 'P'` · `git -C a submodule foreach 'P'`. Ask: `git submodule foreach --recursive "gh release create v1"` · `bash -o pipefail -c "cd x; rm -rf build"` · `bash -c "rm -rf build"` · `bash -c "npm publish"`; with the `dış mesaj` text: `git submodule foreach 'git push origin feat/x'` · `git submodule foreach git push origin feat/x`. On `main`, ask: `git submodule foreach 'git checkout dev' && git push` · the same without quotes · `bash -c 'cd ../o && git checkout dev' && git push`. No opinion: `bash -o pipefail -c "git push origin feat/x"` · `bash <<'E'⏎echo hi⏎E` · `bash script.sh <<'E'⏎P⏎E` (data) · `bash script.sh -ce 'P'` · `bash -c 'echo "rm -rf x"'` · `git submodule status` · `git submodule foreach 'git status'`.
- [ ] AC-8 — (REQ-9) Base `test`: green ask, red refused: `GH_REPO=o/r gh pr merge 5` · `env GH_REPO=o/r gh pr merge 5` · `export GH_REPO=o/r && gh pr merge 5` · `GH_HOST=evil.example gh pr merge 5`. Stub, all ask: `GH_REPO=o/r` and `GH_REPO=a/b GH_REPO=o/r` before `gh pr merge 5`, and `GH_REPO=a/b gh pr merge 5 -R o/r`, log 2 lookups, all `--repo=o/r`; `GH_REPO=` and `GH_HOST=github.com` log 2 without `--repo`; `GH_REPO=evil.example/o/r`, `GH_REPO="$X"` and `GH_HOST=evil.example` log 0. Without `export`, in an earlier segment (`GH_REPO=a/b gh pr view 5; gh pr merge 5` · `GH_REPO=a/b; gh pr merge 5`): ask, log 2 lookups without `--repo`, and with base `test` red are refused. No opinion: `GH_REPO=o/r gh pr view 5`.
- [ ] AC-9 — (REQ-10) No loosening, no new text. At the head `harness/test/guard.sh` ends with 0 failed cases; `grep -cE '^t "' harness/test/guard.sh` prints 275; `git diff <base>..<head> -- harness/guard.js` adds no `envelope(` or `refuse(` text that is not in the file at `<base>`. **Exception, signed here:** the rows `A@@gh pr merge 5 -R` and `A@@gh pr merge 5 -t -R` of the block `r3 gh -R cluster, one check red` (lines 1700 and 1702 at `f7d9391`) change from `A@@` to `D@@` (stricter). No other base line of the file changes.
- [ ] AC-10 — Test first, per item: `test(0034)` before `fix(0034)`. In a detached worktree at an item's test commit, every base case and every case of earlier items passes, and every new case of that item that changes behavior fails (the two rows of AC-9 count as new cases of item 2); at its fix commit all pass. `docs/kanit/0034-qa.md` lists the new cases that already pass at the test commit.
- [ ] AC-11 — `<base>` is the `dev` head the branch starts from, after 0032 moved to `specs/done/`. `git diff --numstat <base>..<head> -- harness/test` shows exactly 2 removed lines, both in `guard.sh` (AC-9). `git diff --name-only <base>..<head>` lists only the `Unlocks:` paths, this spec's file (under `specs/draft/` or `specs/active/`) and `docs/kanit/0034-*`. `harness/bin/check --fast` is green on the head and every check of the `check` workflow on the PR head has conclusion success.
- [ ] AC-12 — (README) `grep -c '^| G-43 ' harness/README.md` is 0 at `<base>` and 1 at the head. The G-42 row names the closed items: S-39 rest, S-41, S-42 (`gh` and `bash -c` parts, `bash -ce`, the delete, publish and remote-tool rules on script texts), S-43, O-2, O-4, O-5, `GH_REPO`, `GH_HOST`. The G-43 row lists §13 items 1, 2, 5, 7, 8 and 9.
- [ ] AC-13 — (REQ-13) `git diff <base>..<head> -- .github/workflows/check.yml` has exactly one removed line, `    timeout-minutes: 10`, and one added line, `    timeout-minutes: 20`.
- [ ] AC-14 — (REQ-11) With a stub `git` on `PATH` that runs `exec sleep 60` for `symbolic-ref` and passes other calls on, `git commit -m x` asks with the `commit: hedef dizin okunamadı` text. With a stub that exits 128 for it at once: no opinion, as today.

## 6. Architecture and technology decision
No new dependency, no new data.
- **S-43:** (a) decide each `((` by its pair; (b) always read twice and ask if either read asks. Chosen: (a) where the pair is not adjacent, because (b) keeps the false ask of `((cat) <<'E'⏎plain git push...`; (b) where it is adjacent or missing, because bash and zsh disagree there.
- **Items 6, 7:** (a) try each later word of the flat text as the subcommand; (b) read the script text exactly. Chosen (b): (a) misses rows of AC-6 and asks falsely through words such as `tag` in a quoted message.
- **Deadline:** one for `git` and `gh`, or one each. Chosen: one each, so slow `gh` calls cannot take the time of the `git` rules.
- How the pre-scan and the second read are built is the engineer's Ruling.

## 7. Data and API contract
Files: the `Unlocks:` paths. No other file.

### 7.1 S-43 (`shLex`, `list`, the `arBase` rule)
At `((` or `$((` the reader finds the `)` that pairs with the second `(`, skipping quotes, backslash escapes, `$(...)`, `${...}` and backticks, and not skipping comments or heredoc bodies. Only the next character decides; text after it is not looked at. Only the first `(` is consumed; the next is examined again. Not `)`: nested subshells (`$( (`), heredocs open, the range rule of S-35 does not apply. `)`, or no pair: arithmetic, and the whole text is read once more with heredocs open at every `((` and `$((`. A `((` inside `$(...)`, `<(...)` or backticks follows the same rule within that inner list only. The pairing is one linear pass, not one scan to the end per `((`. The S-38 rule stays: a `((` in a quote, a comment or a heredoc body opens nothing. The comment above `shLex` is updated. A heredoc without its end line stays commands (S-30), so `(( N = 1 << 4 ))` before ordinary text stays quiet in the second read.

### 7.2 `gh` (`ghRules`, `prBase`, `prChecks`)
- **Missing value** (REQ-3): the next word that starts with `-` stays dropped from the words the rules match, as today; only the PR argument and the lookup treat the value as missing.
- **Order:** run-time value: ask, no lookup, override not read (as today). Otherwise `COMPANY_PR_CI` and `COMPANY_PR_BASE` are read first, then the form check, then the lookup.
- **Forms** (REQ-4): repository `^(github\.com/)?[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$`. A PR argument with `://` only as `^https://github\.com/[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+/pull/[0-9]+/?$`: looked up, refused on red, otherwise asks with the `-R` text. Any other with `://`: no lookup, the `-R` text. `OWNER:BRANCH`, numbers and branches: as today.
- **PR argument:** the first operand after `merge`, never the value of `-t -b -F -A --subject --body --body-file --author-email --match-head-commit` or of a short cluster whose first value letter (`t b F A`, read as in S-40) is its last letter.
- **Deadline** (REQ-5): 10 s, set at the first `gh` lookup; one lookup at most `Math.min(5000, left)` (today 15 s); SIGKILL. The 10 s `git` deadline of 0032 is unchanged. A check lookup killed or not started because of the limit asks with the `taban dalı` text even when the base is known; one that fails at once (no `gh`, non-zero exit) keeps today's meaning. `prBase` null asks, as today.
- **Subcommand** (REQ-6): among the words after the group, a word that starts with `-` is skipped; a word directly after an option without `=` is tried and, if it is not the guarded subcommand, skipped; repeat until a word that follows no such option.
- **Environment** (REQ-9): a `GH_REPO=` or `GH_HOST=` word before `gh` in the same command (also after `env`), or in an earlier segment after `export`. `GH_REPO` is read as `-R <value>` (form, empty and run-time rules included). `GH_HOST` asks with the `-R` text, no lookup unless it is `github.com`. A bare assignment in an earlier segment without `export` only asks with the `-R` text; the lookup runs as if it were absent. `-R` wins over `GH_REPO`; of two assignments the last wins.

### 7.3 Script text (`OPAQUE_RUN`, `runsText`, `judgeList`)
- **Shell word:** basename `sh bash zsh dash ksh`. Before `-c` (or a short cluster of letters containing `c`, quoted or not) may stand any option words (`-x`, `+x`, `--long`) and the values of `--rcfile`, `--init-file` and any short cluster ending in `o` or `O` (`-o`, `+O`, `-euo`); the same words are no operand for a heredoc. What matches today stays matched.
- **Script:** the first non-option word after `-c`; the words after `eval`, or after `foreach` and its options, joined by a blank; the body of a heredoc or the `<<<` word given to a shell that stands as a command name and has no operand (or has `-s`; `-` and `/dev/stdin` are no operand). `shLex` drops the body, so the reader records it on the segment. With an operand (`bash script.sh <<E`) the body is data.
- **Exact read:** `shLex` runs on the text without its outer quotes (`w.t`); the result is judged where it stands, nested at most 3 levels (deeper: flat only). A branch switch in a script text, or in an unquoted `foreach` command, ends with it: later words are judged with the branch state from before it (`$(...)` keeps carrying it). No word is retried as a subcommand. The flat readings stay; either asking is enough.
- The other envelope rules (recursive delete, remote tools, publish) read each script text as one more view, prepared like the whole command (`stripMap`); the raw view stays.
- `git ... submodule [options] foreach`: `git` may carry global options. A push in it goes to each submodule's own `origin`, another repository: always the `dış mesaj` text (REQ-12).

### 7.4 `git commit` (`gitRules`, `qgit`)
The lookup result tells "stopped by time" apart from other failures. Only that state asks (REQ-11), with the text at `guard.js:967`.

### 7.5 New questions by design
Quiet today, may ask after this spec: the ask rows of §5; a `github.com` PR URL; a late `gh` check or commit branch lookup; a script given to a shell in the new forms (`-euo`, `-ce`, `-`, `/dev/stdin`); a delete, publish or remote tool first in a script text (`bash -c "npm publish"`); a push after a branch switch inside an unquoted `foreach` command; a bare `GH_REPO=` or `GH_HOST=` assignment in an earlier segment before `gh pr merge`; a heredoc after arithmetic `<< 4` whose body has a line `4` followed by a guarded command.

## 8. Threat model and security
Enforcement layer; the actor is an agent that writes a command which should ask. Trust boundaries: command text → guard; guard → `gh` and `git` lookups (items 3, 4 and 8 shrink a lookup to `github.com` and a fixed time). Sensitive area: none; a remote URL is never printed (0032 REQ-11 stays). The workflow change raises a limit only. Abuse cases are the rows of §5; residual risk is §13 and G-5, G-28.

## 9. Test and evidence plan
Quick: `harness/test/guard.sh`. Full: `harness/bin/check` once on the PR head; CI runs it. Reports: `docs/kanit/0034-qa.md`, `0034-appsec.md` (names the PR head SHA), `0034-folds.md`, `0034-teslim.md`. Deadlines are proven by call counts; elapsed time has only the wide 40 s bound. QA records the guard time for 20,000 `((` (70 ms before, 0032 r4) and the CI run time. No threshold of an existing test changes.

## 10. Deployment and disaster recovery
Hook edit: follow "Hook kaynağı güvenle nasıl değiştirilir" in `harness/README.md`. Commits: `ci(0034)` first, so the PR's own CI run has the new limit; then per item `test(0034)`, `fix(0034)`; README last. Rollback (no data): revert the commits of the item (the limit: its commit); `git restore --source=HEAD -- harness/guard.js` is the quick repair.
Delivery: feature -> `dev` -> `test` -> `main`. **The PR into `main` goes to the CEO and exception 1 of CLAUDE.md rule 4 does not apply:** it changes two lines under `harness/test/` and one under `.github/workflows/`. S-43 stays a known regression until then.

## 11. Legal and compliance
None.

## 12. Task list (atomic)
T-0 CI limit · T-1 S-43 · T-2 S-39 rest, S-41 forms, `gh` deadline, O-4 · T-3 `gh` options, `GH_REPO`, `GH_HOST` · T-4 exact read, O-2 forms · T-5 README · T-6 QA, appsec, folds, delivery record. Tests first inside T-1 to T-4.

## Work packets
Sequential, main checkout (enforcement paths, G-14).

| Task | Read (sections / AC ids) | Files touched | Unit |
|---|---|---|---|
| P0: T-0 | §10; AC-13 | `.github/workflows/check.yml` | devops-sre |
| P1: T-1 to T-4 | §3, §6, §7; AC-1 to AC-11, AC-14 | `harness/guard.js`, `harness/test/guard.sh` | polyglot-engineer |
| P2: T-5 | §13; AC-12 | `harness/README.md` | polyglot-engineer |
| P3: T-6 | §5, §9 | `docs/kanit/0034-qa.md`, `docs/kanit/0034-appsec.md`, `docs/kanit/0034-folds.md`, `docs/kanit/0034-teslim.md` | qa-engineer, appsec |

## 13. Out of scope
1. S-36 (quadratic time with many unclosed `<<`): INFO; 3,000 to 4,000 lines take 0.6 to 1 s.
2. O-3 (`GIT_SSH_COMMAND="..." git push origin feat/x`): adds no destination; a fix needs a new text (REQ-10).
3. The `bd++` counter of `${...}` (QA INFO-1): an equivalent mutant, no case can prove it; `internal-auditor` decides on removal.
4. The false refusal of a quoted `"$?"` (`docs/kanit/0032-appsec.md`): no command is recorded. Reopen with a reproduction.
5. The `let N=1<<4` shift of S-42: the shell itself reads `<<4` there as a heredoc, so the quiet reading may be right.
6. Timing thresholds that fail under load (50 ms in `harness/test/tool-watch.sh`, `desk.sh` AC-40 p95, the guard case `N=$((1<<4))⏎git push origin feat/x`): every fix found loosens a threshold. Apart from the two rows of AC-9, existing `harness/test/` lines are not changed.
7. Run-time `-R`/`GH_REPO` values ask and cannot be refused; `gh pr create`, `gh issue create` with `-R` (0032 §8 (R)).
8. Still silent: a pipe into a shell (`cat <<E | bash`, `echo "..." | bash`), `env -S "..."`, an option before the group (`gh -t x pr merge 5`; not verified that `gh` accepts it).
9. Refused today on red CI, a question after this spec: `-R` or a PR URL on another host (GHE included) or in another form, and a check lookup later than the limit. Reason: no lookup goes to a server the text picks, and none runs without a limit.

## 14. Open questions and Spec critic findings
Open questions: none. If a CI run still hits 20 minutes, stop and report (the 9 to 10 minutes reported are not measured in the files of 0032).

Gate findings: round 1 (spec-critic C-1 to I-1, appsec S-44 to S-55) and round 2 (spec-critic N-1 to N-3, appsec S-56 to S-61) are folded or answered one by one in `docs/kanit/0034-fold-table.md`. Gates ran two rounds; round 2 found nothing HIGH or CRITICAL; no finding is open.

## Signature record (CEO only)
Approved by / on: <!-- informational; validity lives in the signature file under approvals/ -->

## Assumptions (for the end-of-job report)
- 0032 is on `main` and in `specs/done/` when work starts.
- Type 3: `github.com/OWNER/REPO` is allowed beside `OWNER/REPO`; 10 s shared and 5 s per `gh` lookup; `GH_REPO`, `GH_HOST` and PR URLs reuse the `-R` text, a late check lookup the `taban dalı` text.
