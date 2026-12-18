# 0034 gate reports, round 1

## spec-critic

Spec critique: specs/draft/0034-guard-followups.md  Round: 1
Summary: **NOT ready for signature.** There is 1 CRITICAL: AC-2 contradicts two test rows that AC-9 and AC-11 forbid changing. There are 3 HIGH: the §7.3 mechanism fails AC-6's own rows and adds false asks, a late CI lookup can pass silently, and the PR-URL rule loses a red-CI refusal. A re-check round is needed.
Counts: CRITICAL 1 · HIGH 3 · MEDIUM 8 · LOW 7 · INFO 1. I read the code and ran nothing. Traces marked (trace) are by hand.

| # | Severity | Section/line | Finding and impact | Recommendation (replacement text) | Type |
|---|---|---|---|---|---|
| C-1 | CRITICAL | AC-2 vs AC-9, AC-10, AC-11; `harness/test/guard.sh:1700`, `:1702` | With `COMPANY_PR_BASE=test COMPANY_PR_CI=SUCCESS,FAILURE`, the base suite has `A@@gh pr merge 5 -R` and `A@@gh pr merge 5 -t -R`. AC-2 wants both refused under the same settings. AC-9 and AC-10 want every base case green, and AC-11 wants 0 removed lines under `harness/test`. No code meets all of these. | Preferred: keep item 2 and add to AC-11: "Exception: the rows `A@@gh pr merge 5 -R` and `A@@gh pr merge 5 -t -R` of group `r3 gh -R cluster, one check red` change from `A@@` to `D@@` (a tightening). `--numstat` shows exactly 2 removed lines, in `guard.sh`. The PR goes to the CEO (CLAUDE.md rule 4, changed line under `harness/test/`)." AC-9 and AC-10: "all base cases except these two rows". §13 item 7 ("`harness/test/` lines are never changed") needs the same exception. Alternative: drop item 2, REQ-3 and AC-2, and leave S-39 as accepted residual. | fixable; tell the CEO, because it removes exception 1 |
| H-1 | HIGH | §7.3 second bullet, REQ-7, AC-6 | The rule "a known subcommand at the first position is taken as it is, else try each later word" fails its own criterion. (trace) (a) AC-6 row 2 flattens to `git -C git rev-parse --show-toplevel push origin main`. `-C` takes `git`, `rev-parse` is known, so the push stays hidden. Rows 5 and 6 fail the same way on `gh repo`. (b) Row 4 (`"/x/R;D"`): the `;` ends the segment, so `push` is not a "later word" of that git. (c) `bash -c 'git -C "/x/my log" push origin main'` hides behind `log`. (d) False asks: the flat reading runs for every unquoted `$(...)` or backtick, not only `bash -c`. `git -C $(dirname "$f") commit -m "add tag"` and `bash -c 'git -C "a b" commit -m "then push origin main"'` are quiet today and would ask through `tag` and `push`. (e) `git lfs push` and other external subcommands are not "known", and no list is given. | Replace the bullet: "The payload is read as a command line of its own with its quotes intact: `shLex` runs on the unquoted text of the payload word and the result is judged like `$(...)` content. The payload is the first non-option word after `-c` for `bash`/`sh`/`zsh`, the joined words after `eval`, the command word of `git submodule foreach`, or the body of a heredoc fed to a shell. Nesting is at most 3, as `projHit` does. The flat readings stay as they are. No word is retried as a subcommand." Add AC-6 no-opinion rows: `bash -c 'git -C "a b" commit -m "then push origin main"'` · `git -C $(dirname "$f") commit -m "add tag"` · `bash -c 'git lfs push origin main'`. Add an ask row: `bash -c 'git -C "/x/my log" push origin main'`. Add this alternative to §6, which compares none for items 6 and 7. | fixable |
| H-2 | HIGH | REQ-5 vs §7.2 "Deadline"; `guard.js:1018-1024` | REQ-5 says "ask for what is unread". §7.2 says a late lookup "keeps today's meaning: `prChecks` null". Today, `checks === null` with base `test` gives no refusal and no ask. If the check query is late and the base query answers, a red PR merges into `test` silently. The spec cuts the limit from 15 s to 5 s, so this gets more likely. That is deny -> silent, against "all fixes only add questions or refusals". AC-4 misses it because its stubs delay every call. A plain "null asks" is also wrong: `guard.sh:42` expects no opinion when `gh` fails at once. | §7.2: "A check lookup that was killed or not started because of a time limit asks with `PR'ın taban dalı doğrulanamadı (fail closed).`, even when the base is read. A check lookup that fails at once (no `gh`, non-zero exit) keeps today's meaning." AC-4 row: "With a stub that sleeps 60 s only for `statusCheckRollup` and answers `test` for `baseRefName`, `gh pr merge 5` asks in both modes." | fixable |
| H-3 | HIGH | REQ-4, §7.2 "Form", AC-3 | "A PR argument that holds `:`" also covers `gh pr merge https://github.com/o/r/pull/5` and `owner:branch`, both normal `gh` forms. Today a red PR named this way is refused. With no lookup it only asks, so this is a loosening of the S-39 kind. A green one into `test`, quiet today, starts asking. `o:b` names a fork branch, not a server, so S-41 does not need it blocked. | REQ-4 and §7.2: "A PR argument that contains `://` is looked up only if it matches `^https://github\.com/[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+/pull/[0-9]+/?$`; otherwise no lookup, ask. Any other PR argument is looked up as today." AC-3: remove `gh pr merge o:b` from the 0-call list. Add: `gh pr merge https://github.com/o/r/pull/5` logs 2 lookups, has no opinion when green into `test`, and is refused when red. State that `-R evil.example/o/r` with red CI goes from refusal to ask, and which rule wins when a `COMPANY_PR_*` override is set. | fixable |
| M-1 | MEDIUM | REQ-1, §7.1 | "Closed by two adjacent `)`" can be coded as "the closing `)` follows another `)`". Then `((cat) <<\E⏎it's⏎E⏎(true))⏎git push origin main # don't` counts as arithmetic and S-43 stays open. | "Find the `)` that matches the second `(` (quotes, `$(...)` and `${...}` skipped). It is arithmetic if and only if the next character is `)`. The text after that point is not looked at." Add the row above to AC-1 as an ask. | fixable |
| M-2 | MEDIUM | AC-4, §9 | "Within 13 s" is a wall-clock bound with about 3 s of slack over the 10 s deadline, measured in whole seconds. §9's "slower, not wrong" is false for an upper bound, and §13 item 7 already lists timing cases that fail under load. "A single lookup is cut after 5 s" has no test method. | Prove it by call count: "With a stub that logs, then sleeps 60 s: `gh pr merge 5` logs 2 calls (the first was cut before the deadline) and asks with the text; the four-merge command logs at most 3 calls (8 without a shared deadline) and asks. Elapsed time is only checked to be under 40 s. The cases run in the background side by side, like the `bg-` cases of 0032." Delete the §9 sentence. | fixable |
| M-3 | MEDIUM | §6, §7.2: one deadline for `git` and `gh` | Slow `gh` calls use up the time of `git` lookups. `gh pr merge 5 && git push origin feat/x` can then ask with the push FAIL text. In the same call `branchOf` returns null, so `git commit` on `main` loses its own ask (O-4, `guard.js:966`). Today `gh` time does not touch the git deadline. | "`gh` lookups get their own 10 s deadline, set at the first `gh` lookup. The git deadline of 0032 is unchanged." Adjust REQ-5 to "one shared deadline for all `gh` lookups". | fixable |
| M-4 | MEDIUM | AC-10 vs §10, §12 | §10 commits `test` then `fix` per item, so "the last test commit" already holds the fixes of earlier items. Their new cases pass there, and AC-10 cannot be met. | "For each item, in a detached worktree at that item's `test(0034)` commit: every base case and every case of earlier items passes, and every new case of that item that changes behavior fails. At that item's fix commit all pass." | fixable |
| M-5 | MEDIUM | AC-11, §14.1 | AC-11 needs every CI check green. §14.1 says a full check takes 9 to 10 minutes against `timeout-minutes: 10`, and this spec adds about 70 rows x 2 modes plus 10 s deadline cases. The timeout change is proposed but not made a precondition, so the PR may never go green. | §14.1 and header: "Precondition: the Lane 1 spec that raises `timeout-minutes` is on `dev` before the PR of 0034 opens." If the CEO declines it, add a stated limit on added suite time. | Type 1 (recommendation: yes, first) |
| M-6 | MEDIUM | REQ-6, §7.2, AC-5 | (a) It is not said that the PR argument is read after `merge`. `a.slice(2).find(...)` at `guard.js:1010` would take `merge` as the PR for `gh pr -t x merge 5`, and AC-5 hides this with overrides. (b) "The next such word counts too" does not say if it repeats, so `gh pr -t x -b y merge 5` may stay silent. | "The step repeats while the word found directly follows an option without `=`. The PR argument is the first non-option word after `merge`." AC-5: "With the stub `gh`, `gh pr -t x merge 5` and `gh pr -t x -b y merge 5` each log 2 lookups that name PR 5." | fixable |
| M-7 | MEDIUM | REQ-8, §7.3, AC-7: `bash <<` | Neither place that computes `opaque` can see the heredoc. `shLex` drops `<<` and its body from the words, and `strip()` removes the whole heredoc from `cleaned`. Extending `OPAQUE_RUN` as §7.3 suggests cannot work. The scope is also open: `sh`, `zsh`, `bash -s <<`, `bash <<<"..."` and `cat <<E \| bash` are not named. | "The reader records on the segment that a heredoc feeds it. If the command word is `bash`, `sh` or `zsh` with no script word, the body is a payload. `<<<` is treated the same. `cat <<E \| bash` stays open (G-43)." Add ask rows for `sh <<'E'`, `bash -s <<'E'` and `bash <<<"git push origin main"`. Add no-opinion: `bash script.sh <<'E'⏎git push origin main⏎E` (the body is data). | fixable |
| M-8 | MEDIUM | REQ-8, AC-7: `git submodule foreach` | `git submodule foreach 'git push origin feat/x'` pushes to each submodule's own `origin`, which is another repository (rule 4: external message). "As for `bash -c`" gives it no opinion, and no row covers it. | REQ-8: "A `git push` inside `git submodule foreach` always asks (`bu projenin origin'i dışında bir depoya push (dış mesaj).`)." Add the ask row. | fixable |
| L-1 | LOW | Summary line 11, §7.3 | Reading the three O-2 forms as `bash -c` also turns on the raw view (`guard.js:787`). `bash -o pipefail -c "rm -rf build"` then asks, which is quiet today and not named in §7. | Add to §7.3: "The other envelope rules (recursive delete, remote tools, publish) see these payloads too, as for `bash -c`." Add one ask row. | fixable |
| L-2 | LOW | §7.1 "not closed", REQ-2, §6 | The extra read with heredocs open has no criterion, and REQ-2 says the opposite ("opens no heredoc"). An unclosed `((` is a shell syntax error, so the commands after it do not run. The read does not earn its place. | Delete it from §6 and §7.1: "not closed -> arithmetic, as today". | fixable |
| L-3 | LOW | REQ-9, §7.2 `GH_REPO` | Precedence is undefined when both `GH_REPO=` and `-R` are given. `GH_HOST=` before `gh pr merge` also picks the server and is not mentioned. | "`-R` wins over `GH_REPO`." AC-8: `GH_REPO=a/b gh pr merge 5 -R o/r` logs only `--repo=o/r`. Add `GH_HOST=` to the G-43 open list. | fixable |
| L-4 | LOW | Assumptions line 124 vs REQ-6 | It accepts a new question for `gh pr -t x merge 5` on a green PR to `test`. Under REQ-6 that is judged as a plain merge, so it has no opinion. | Delete the line. Add to AC-5: "With base `test` and `SUCCESS`, `gh pr -t x merge 5` has no opinion." | fixable |
| L-5 | LOW | Summary line 17 vs Work packets | "One packet", but the table has P1, P2 and P3. | "12 acceptance criteria, 3 code and doc files, three packets in sequence." | fixable |
| L-6 | LOW | AC-12 | The closed list omits the `bash -c` part of S-42 and O-5, which item 6 closes. "§13 items 1-8" puts a test threshold (item 7) and an equivalent mutant (item 4) in a table of guard gaps. | "closed: S-39 rest, S-41, S-42 (`gh` and `bash -c` parts), O-2, O-5, `GH_REPO`, S-43"; "G-43 lists §13 items 1, 2, 3, 6 and 8". | fixable |
| L-7 | LOW | Header "Previous spec" | Drafts 0026 and 0029 also edit `harness/guard.js`, and 0029 fixes an order that omits 0034. Line references and the 0026 ask-site table will shift. | Add: "Order against 0026 and 0029 (same file): 0034 first; they re-read their line references on the new base." | fixable |
| I-1 | INFO | REQ-3 | `gh` most likely takes the next word as the `-R` value even when it starts with `-`, so `-R -t x` would fail in `gh` itself. The real merges in this group are `-t -R` and `--subject -R`. Refusing the rest is harmless. | Note it in §7.2; no change needed. | fixable |

**Claims checked and correct**
- `grep -cE '^t "'` gives 275 now. New stub cases must be indented or inside loops, as in 0032.
- The `gh` limit is 15 s in `prBase` and `prChecks`. The git limits are 5 s and 10 s.
- `OPAQUE_RUN` takes only `-\w+` words before `-c`. `check.yml` line 20 is `timeout-minutes: 10`.
- README has no G-43 row. The S-43 rows match `0032-appsec-r4.md`.
- `Unlocks:` covers the three edited files.

**Could not check**
- Nothing was executed: no guard run, shell, `gh` or CI. H-1 and M-7 come from reading `shLex`, `flatText` and `strip`.
- Real `gh` parsing: an option before `pr` (`gh -t x pr merge 5`, not covered by REQ-6), an empty `GH_REPO`, and the I-1 behavior.
- The 9 to 10 minute CI duration: the 0032 evidence files I searched give no figure, as §14.1 says.
- The host's default hook timeout. `.claude/settings.json` sets none for `guard.js`.
- Whether `0032-delta.md` and `0032-audit.md` hold more open items than §13 lists; I only grepped the first and did not open the second.

## appsec

AppSec report: spec 0034 | Stop: A (pre-signature, round 1) | Base: f7d9391 (`harness/guard.js`)
Summary: CRITICAL 0 · HIGH 0 · MEDIUM 2 · LOW 9 · INFO 1
Verdict: PASS for the gate, since nothing is HIGH+ and no second round is needed. **Do not sign before S-44 to S-47 are folded.** As written, S-43 stays partly open, AC-2 contradicts AC-9/AC-11, and §7.3 cannot meet AC-6.

## Answers
1. **Does each rule close its finding?** Not all. S-43 is only partly closed (S-46). The `bash -c` rule misses 3 of its own 6 rows (S-44). O-2 is closed for three spellings, not for the class (S-50).
2. **Does any rule turn an ask or refusal into silence?**
   - Ask to silence: REQ-3 (S-48), and REQ-5 in a narrow time window (S-49).
   - Refusal to ask: REQ-4 (S-47) and REQ-5 (S-49).
3. **Probe:** table below.

## Findings

**S-44 [MEDIUM] §7.3 cannot satisfy AC-6, and folder names can still hide a push**
- Place: §7.3 second bullet, "A known subcommand at the first position is taken as it is"; `harness/guard.js:614`.
- Evidence, flat text of AC-6 row 2: `git -C   git rev-parse --show-toplevel   push origin main`. The first subcommand is `rev-parse`, which is known, so `push` is never tried.
- Rows 5 and 6 fail the same way: `gh -R   gh repo view ...` gives `repo`.
- Row 4 (`/x/R;D`) splits at `;`, so the second segment has no `git` word at all.
- Also silent today, and still silent under the rule: `bash -c 'git -C "/x/my log" push --force origin feat/x'` and `bash -c 'git -C "/x/my status" push origin main'`.
- Why MEDIUM: `git -C "$(git rev-parse --show-toplevel)" push` is an ordinary spelling.
- Evidence for the fix: I fed the script text of all 9 AC-6 rows to today's guard as plain commands. The 6 push/release/merge rows ask and the 3 no-opinion rows stay silent. The `/x/my log` text also asks.
- Replace the bullet with: "The text that `bash -c`, `eval` or `git submodule foreach` runs is also read exactly: the argument word without its outer quotes (`w.t`; for `eval` and `foreach` the words joined by a blank), and the body of a heredoc given to a shell, is read by `shLex` as a command list of its own and judged, nested up to 5 levels (deeper: the flat reading only). The flat reading stays. Either reading asking is enough."
- Add as asks: the two silent rows above, `eval "git -C '/x/my app' push origin main"`, `bash -c 'git -C "/x/my app" reset --hard'` (both silent today).

**S-45 [MEDIUM, spec defect] AC-2 contradicts existing tests**
- `harness/test/guard.sh:1700` (`A@@gh pr merge 5 -R`) and `:1702` (`A@@gh pr merge 5 -t -R`) expect **ask** with red CI. AC-2 expects **refuse**.
- AC-9 says all base cases pass, and AC-11 says 0 removed lines under `harness/test`. All three cannot hold.
- Add to AC-9 and AC-11: "Exception, signed here: lines 1700 and 1702 of `harness/test/guard.sh` at `<base>` change from `A@@` to `D@@` (stricter). No other line of the base changes; numstat shows exactly 2 removed lines."
- A changed line under `harness/test/` sends the PR to the CEO (CLAUDE.md rule 4). §10 must say so, and the §14.1 hope for exception 1 falls.

**S-46 [LOW] The `((` rule leaves S-43 shapes silent**
- LOW because it needs the same rare conditions as S-43, but it is this spec's first goal.
- All shapes below are silent today. Each was run with `echo` bodies:

| Shape, then `git push origin main # don't` | bash 3.2 | zsh |
|---|---|---|
| a) `((echo a); (cat <<\E⏎it's⏎E⏎))` | runs the next line | runs it |
| b) `((cat <<\E⏎it's⏎E⏎) )` with `))` at the end of the comment | error, not run | **runs it** |
| c) `(((cat) <<\E⏎it's⏎E⏎))` | error, not run | math error, then **runs it** |
| d) `x=$((cat) <<\E⏎it's⏎E⏎)`, push written as `git -C "/x/my app" push origin main` | error, not run | **runs it** |

- a) The last two `)` are adjacent and balanced, so "closed by two adjacent `)` at the depth of the outer one" can be read as arithmetic. The shells look at the `)` that pairs with the **second** `(`.
- b), c) zsh does not treat `'` as a quote while it looks for `))`; bash does. One lookahead cannot match both shells.
- d) §7.1 says nothing about `$((`.
- Evidence for the fix: a), b) and c) all ask today when the parentheses are written apart (`( (`).
- Replace §7.1's first sentence with: "At `((` or `$((` the reader finds the `)` that pairs with the second `(`, skipping quotes, backslash escapes, `$(...)` and backticks, and not skipping comments or heredoc bodies. If the very next character is not `)`, it is nested subshells (`$( (`) and heredocs open. If it is `)`, or the pair is never found, it is arithmetic **and** the text is read once more with heredocs open at every `((` and `$((`; either read asking is enough. A `((` inside `$(...)`, `<(...)` or backticks follows the same rule within that inner list only. The pairing is found in one linear pass, not one scan to the end per `((`."
- Change REQ-2 to match: it says only arithmetic for the unclosed form, while §7.1 already adds a read.
- Add a) to d) to AC-1 as asks. The AC-1 no-opinion row `((cat) <<'E'⏎plain git push...` is not affected, because its pair is not adjacent.

**S-47 [LOW] REQ-4 turns a red-CI refusal into an ask**
- Refused today with a red check: `gh pr merge https://github.com/o/r/pull/5`, `gh pr merge o:b`, `gh pr merge 5 -R ghe.example/o/r`. With no lookup, all three only ask. This is the S-39 class that this spec is meant to close.
- `OWNER:branch` names no server, so blocking its lookup gains nothing.
- The test `:` also hits option values: in `gh pr merge --subject "fix: a" 5` the guard takes `fix: a` as the PR.
- Replace in REQ-4 and §7.2: "The PR argument is the first operand after `merge`, never the value of `-t -b -F -A --subject --body --body-file --author-email --match-head-commit`. `https://github.com/OWNER/REPO/pull/N` and `OWNER:BRANCH` are looked up, and always ask as `-R` does. Any other argument with `://` gets no lookup and asks."
- State in §13 that a GHE host in `-R` now asks instead of refusing on red CI.
- In AC-3, move `gh pr merge o:b` to the "log lookups and ask" group.

**S-48 [LOW] REQ-3 turns asks and a refusal into silence**
- Today `gh -R -x pr merge 5` asks (refused on red CI). `gh -R -x release create v1`, `gh --repo --yes repo delete o/r` and `gh -R -x secret set X` ask.
- If `-x` is "not consumed", the first word becomes `-x`, and every `a[0] === ...` rule in `ghRules` misses. This is from reading the code, not a run.
- `gh` probably rejects these values, hence LOW.
- Add to §7.2: "The next word stays dropped from the words the rules match, as today. Only the choice of PR argument and the lookup treat the value as missing." Add the four commands as asks.

**S-49 [LOW] The shared deadline (REQ-5) weakens the git rules and the CI refusal**
- `guard.js:966` asks for `git commit` on `main` only when the branch was read. If `gh` lookups use up the 10 s, the branch is unknown and that question is lost. If all `gh` lookups finish just in time, the whole call is silent. Today `gh` time does not count against `git`.
- With several PRs, a late lookup turns a red-CI refusal into an ask.
- §13.3 says O-4 needs a new text. It does not: `commit: hedef dizin okunamadı, dal doğrulanamadı.` already exists at `guard.js:967`.
- Replace: "`gh` gets its own 10 s deadline; the `git` deadline stays separate. Both kill with SIGKILL. A `git commit` whose branch lookup was killed or late (rc -1) asks with the existing `commit: hedef dizin okunamadı...` text." Drop O-4 from §13, and record the late-lookup refusal-to-ask change there.

**S-50 [LOW] REQ-8 lists spellings, not the class**
- All silent today with `git push origin main` inside:
  - options before `-c`: `bash --norc -c`, `bash -O extglob -c`, `bash +e -c`, `bash -o pipefail -o errexit -c`, `bash "-c"`, `zsh -o pipefail -c`
  - other shell: `dash -c`
  - script on stdin: `bash <<<"..."`, `bash -s <<'E'`, `sh <<'E'`, `<<'E' bash`, `cat <<'E' | bash`, `echo "..." | bash`
  - other: `git submodule --quiet foreach '...'`, `git -C a submodule foreach '...'`, `env -S "..."`
- The bash spellings I ran with `echo` bodies execute: `--norc`, `-O`, `+e`, two `-o`, quoted `-c`, `<<<`, pipe, `-s`.
- Replace REQ-8: "When a shell word (`sh bash zsh dash ksh`, any path) has a later word in the same command that is `-c` or a short cluster ending in `c`, whatever stands between; or reads its script from `<<`, `<<<` or a pipe; or `git`, with any global options, runs `submodule [options] foreach`; or `env -S` gets a text: judge the text inside." One test row per class. If pipes or `env -S` stay out, name them in §13.

**S-51 [LOW] REQ-6 is ambiguous and covers only `gh pr`**
- "The next such word counts too" does not say it repeats. `gh pr -t x -b y merge 5` is silent today, and `gh` accepts the `-t x -b y merge` form.
- The PR argument after such options is not defined.
- Same hole elsewhere, silent today: `gh repo --yes=true delete o/r`, `gh issue --yes=true delete 5`, `gh workflow --ref=x run y`. `gh` accepts the first two (checked with `--help`). The first deletes a repository.
- Replace: "For `pr`, `repo`, `issue` and `workflow`, the subcommand is searched among the words after the group: a word that starts with `-` is skipped; a word directly after an option without `=` is tried and, if it is not the guarded subcommand, skipped; repeat until a word that follows no such option. The PR argument is taken from the words after `merge` (S-47)."

**S-52 [LOW] `GH_HOST` is the same hole as `GH_REPO`**
- `GH_HOST=evil.example gh pr merge 5` is silent today with green CI. `gh help environment` says it picks the host when none can be inferred from the repository. The lookup does not carry it.
- Add to REQ-9: "`GH_HOST=<value>` before `gh pr merge` asks with the `-R` text; no lookup unless the value is `github.com`. If `-R` and `GH_REPO` are both present, `-R` wins; of two assignments the last wins."

**S-53 [LOW] `export GH_REPO=o/r && gh pr merge 5` stays silent**
- It is declared in §13.8, but it is as likely as the prefix form.
- Recommendation: within one command text, a `GH_REPO=` or `GH_HOST=` word in any earlier segment counts as `-R`. Otherwise keep it as accepted residual in G-43.

**S-54 [LOW] AC-2 states a wrong fact**
- `gh pr merge 5 -R $(echo o/r)` with red CI is **refused** today, not "unchanged, still ask". The flat reading takes `echo` as the repository.
- As written, the AC orders a loosening and breaks AC-9.
- Replace: "`-R "$X"` still asks; `-R $(echo o/r)` stays refused under the override." To keep it, the `COMPANY_PR_CI` override must be read before the REQ-4 form check.

**S-55 [INFO] No time criterion for the `((` lookahead**
- One scan to the end per `((` is quadratic. r4 measured 70 ms for 20,000 `((`.
- Fold: the linear-pass sentence in S-46, and QA records the time for that input.

## Probe table
Both modes gave the same result everywhere. "Fails" = fails at base, as AC-10 needs.

| Case | Today | Spec's claim | Match |
|---|---|---|---|
| AC-1, 4 hiding rows | silent | fails | yes |
| AC-1 `((cat) <<'E'⏎plain...` | ask | fails (wants silent) | yes |
| AC-1 `... push origin feat/x # don't` | silent | no opinion | yes, already passes |
| AC-1, 4 arithmetic rows and the unclosed row | ask | still ask | yes |
| AC-2 red: `-R`, `-sR`, `-t -R`, `--subject -R` | ask | fails (wants refuse) | yes; two contradict base tests (S-45) |
| AC-2 red: `-R -t x` | **refused** | listed with the others | already passes |
| AC-2 green, 5 rows | ask | ask | yes |
| AC-2 stub, `-R` | ask, 0 lookups | fails | yes |
| AC-2 red: `-R "$X"` | ask | unchanged | yes |
| AC-2 red: `-R $(echo o/r)` | **refused** | "unchanged, still ask" | **no** (S-54) |
| AC-3, 5 allowed forms | ask, 2 lookups with `--repo=<value>` | same | yes, already passes |
| AC-3, 7 other `-R` forms, evil URL, `o:b` | ask, 2 lookups | fails (wants 0) | yes |
| AC-5, 2 merge rows, green/main and red | silent | fails | yes |
| AC-5, 3 no-opinion rows (green/main only) | silent | silent | yes |
| AC-6, 6 ask rows | silent | fails | yes, but §7.3 fixes only rows 1 and 3 |
| AC-6, 3 no-opinion rows | silent | silent | yes |
| AC-7 `bash <<'E'⏎git push origin main⏎E` | **silent** | "may already ask" | it fails at base; the Assumptions line can go |
| AC-7, other 4 ask rows | silent | fails | yes |
| AC-7, 4 no-opinion rows | silent | silent | yes |
| AC-8 green: `GH_REPO=o/r`, `env GH_REPO=o/r` | silent | fails | yes |
| AC-8 red, same two | refused | refused | already passes |
| AC-8 stub: `o/r`, evil, empty, `"$X"` | 2 lookups without `--repo` | fails, except the empty value's lookups | yes; they ask here only because my stub exits 1 |
| AC-8 `gh pr view` | silent | silent | yes |
| AC-9 `t "` count / AC-12 G-43 count | 275 / 0 | 275 / 0 | yes |

**Shell facts (bash 3.2, zsh):** S-43 shapes 1, 2 and 4 of AC-1 reach the next command in both shells (row 3 has the same shape as row 1). Closed arithmetic forms, including `⏎))` and inside `f(){ }`, run as arithmetic in both. A never-closed `((` is a syntax error in both and nothing after it runs, but earlier lines of a script file do. `((` in double quotes or a comment opens nothing.

**`gh` 2.105.0, `--help` only, empty config folder:** `gh pr -t x merge` and `gh pr --squash=true merge` are accepted. `gh pr --squash merge` is rejected ("unknown flag").

## Not verified
- The guard refused my command that copied `harness/*.js` to the scratchpad (it read the copy's source as an edit of enforcement files). I did not work around it and ran the guard in place, so no proposed rule was tried as a patch and `b515d20` was not re-run.
- AC-4 timing with sleeping stubs, and the S-49 time window: from reading the code only.
- Real `gh` server behavior, Linux, newer bash, and what Claude Code does when a hook times out.
- Dependency, secret and dynamic scans: not run; the spec adds no dependency.

Probe files are in `session scratchpad`: `drive.js`, `ac.txt`, `new.txt`, `inner.txt`, `sh/`. I changed nothing in the repository, ran no push or merge, and used no credentials.
