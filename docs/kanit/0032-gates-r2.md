# 0032 AppSec gate, round 2 (report as received)

AppSec report: spec 0032 draft, round 2 (changed parts only) | Stop: A (spec) | Code read: `harness/guard.js` at `ecc1fff`
Summary: CRITICAL 0 · HIGH 1 · MEDIUM 3 · LOW 4 · INFO 3
**Verdict: FAIL** (S-12). Please inform the CEO. A round 3 only needs the diff for S-12.

Evidence: I fed event JSON to the real `guard.js` in mode `default`, and none of the probed commands were executed. Git behaviour was measured in a throwaway repo with the neutral branch name `zz`. "ALLOW" means no opinion today.

## Answers
1. **S-01:** closed for redirects, option values and spaced `&` and `#`. It is not proven for glued `&`, `)` and `>` (S-13). One ordinary form still pushes to main unasked: a push inside a double-quoted `"$(...)"` (S-12).
2. **S-02 to S-08:** closed in substance. The join needs tighter wording (S-16). Reading heredocs twice adds no realistic false ask. It can be beaten only by a crafted pair of heredocs (S-19).
3. **`http.postBuffer` and `core.fsmonitor` on the allowlist: ACCEPT.**
   - With `-c core.fsmonitor=<script>`, explicit push, `push -u` and bare push did not run the script; the `git status` control did.
   - Neither key changes the destination.
   - Not verified: a `pre-push` hook or submodule push that itself runs `git status` would probably inherit the key. That gives nothing beyond running the script directly.
4. **`unset CLAUDE_PROJECT_DIR`: ACCEPT, it hides no real case.** `gb()`/`q()` (line 152) and lines 550, 901 and 915 set or unset the variable themselves. Only `run()` inherits it. See S-20 for one condition.
5. **N-1:** LOW, closed for `$(...)` by the S-12 fix; the `bash -c` half stays a named gap. **N-2:** LOW, close it (S-17). **N-3:** LOW, yes, put it in this spec (S-16).

## Findings

**S-12 [HIGH] A push or `gh` write inside a double-quoted `"$(...)"` is invisible** | `guard.js:461,574,578`; spec §7.4 "Reading the words"
- Cause: `opaque` is tested on `cleaned`, where double-quoted strings are already emptied. The second view is therefore never built.
- Evidence, all ALLOW:
  - `OUT="$(git push origin main 2>&1)"`
  - `echo "$(git push origin main 2>&1)"`
  - ``OUT="`git push origin main`"``
  - `ID="$(gh api -X DELETE repos/o/r/issues/1)"`
- The unquoted `OUT=$(git push origin main 2>&1)` asks.
- Impact: quoting the substitution is the normal way to write it, so this is the same class as S-01. It already exists. The spec does not close it, and I found no README gap that names it. It also contradicts §7.4 `gh api` point 4 ("Inside `$(...)` ... always asks").
- Fix, new bullet in "Reading the words":
  > - The content of `$(...)` and backticks, also in double quotes and nested, is judged by the `git` and `gh` rules as a command of its own, quotes kept, after heredoc bodies are dropped. Today's quote-less view stays.
- Add to the push "asks" row: `OUT="$(git push origin main 2>&1)"` · `echo "$(git push origin "main")"`
- Add to the `gh api` "asks" row: `ID="$(gh api -X DELETE repos/o/r/issues/1)"`
- Add to the push "no opinion" row, so ordinary commits stay free: `git commit -m "$(cat <<'E'⏎git push origin main⏎E⏎)"`

**S-13 [MEDIUM] Glued `&`, `)` and redirects: the rule is ambiguous and no case proves it** | §7.4 "Reading the words", bullets 2 and 3
- Evidence, ALLOW on `feat/x`: `(cd . && git push origin main)`, `git push origin main&`, `git push origin main>log`, `git push origin main</dev/null`. ALLOW on `main`: `git push origin >| log`, because the split at `|` leaves a bare `>`.
- The spec says `&` or `)` "follows", and every case has a space. A reader that splits on whitespace would pass AC-9 and still miss these.
- Fix, replace bullet 3 with:
  > - An unquoted `&` or `)`, also glued to a word, or a word starting with `#` ends the push; it is judged with and without the rest; an ask in either counts.
- Fix, bullet 2: after "drops redirects" insert "also glued to a word (`main>f`) or without a target".
- Cases: the four `feat/x` commands above, plus `git push origin >| log` on `main`.

**S-14 [MEDIUM] Literal refspecs that reach main without matching the name** | `guard.js:20,642-645`; §7.4 push rule 5
- Evidence, ALLOW: `git push origin heads/main`, `git push origin feat/x:heads/main`, `git push origin :`.
- Measured: `heads/zz` and `feat/x:heads/zz` updated `refs/heads/zz`. A dry run of `git push origin :` selected every matching branch. The same applies to `heads/test`.
- Fix, append to push rule 5:
  > Names are compared after `refs/heads/` or `heads/` is dropped; the refspec `:` asks.
- Cases: the three commands above, plus `git push origin heads/test`.

**S-15 [MEDIUM] REQ-14 contradicts the named gap for refspecs built at run time** | REQ-14; §8 "Named gaps"
- Evidence, ALLOW on `main`: `git push origin "$(git branch --show-current)"` and `B=$(git branch --show-current); git push origin "$B"`. ALLOW on `feat/x`: `B=main; git push origin "$B"` and `git push origin {feat/x,main}`.
- The general gap is G-32. However, REQ-14 promises an ask when the destination "cannot be read with certainty", and the spec already asks for a run-time remote and a run-time `-C`.
- Recommended fix, append to push rule 5:
  > A refspec built at run time (`$`, backtick, `{`) asks.
  - Remove `git push origin $ARGS` from the §8 gaps, and the matching clause from G-32 (§7.5 point 5 currently keeps it word for word).
  - Cost: `git push -u origin "$B"` on a feature branch then asks, which means refused in `auto`. The agent writes the name or `HEAD` instead. No existing "allow" case in `guard.sh` uses such a refspec.
- Alternative: keep the gap and add "(words built at run time: §8)" to REQ-14. One of the two is needed before signature.

**S-16 [LOW] Line join: exact wording, and N-3** | §7.4 "Reading the words", bullet 1; `guard.js:527`
- **Regression risk:** two backslashes before a newline are not a continuation. `foo \\⏎git push origin main` asks today. A naive join gives `foo \git push origin main`, which is ALLOW.
- **N-3 confirmed, ALLOW:** `git commit --no-\⏎verify -m x` and `cat <<E \⏎| git commit --no-verify -F -⏎x⏎E`. A split between words (`git commit \⏎ --no-verify`) is already refused.
- Fix, replace "Backslash-newline is joined before the git and `gh` views are split (line 54)." with:
  > A newline after an odd number of backslashes is removed together with the last one, before the git and `gh` views are split (line 54) and before the `--no-verify` test (line 527).
- Cases: the two N-3 commands are refused; `foo \\⏎git push origin main` asks.

**S-17 [LOW] N-2 and a sibling: `--exec-path=` and `--attr-source`** | `guard.js:287`; §7.4 push rule 4
- Evidence: `GIT_EXEC_PATH=/x git push origin feat/x` asks, but `git --exec-path=/x push origin feat/x` is ALLOW. `git --attr-source HEAD push origin main` is also ALLOW, because `HEAD` is read as the subcommand. Git accepts that option with a separate value (measured).
- Deliberate use only, so LOW.
- Fix, append to push rule 4:
  > `--exec-path=` and `--attr-source` (a value option) ask.
- Drop `git --exec-path=<dir> push` from §8.

**S-18 [LOW] N-1, the remaining half** | §8 "Named gaps"
- Evidence: `N=$(gh api repos/o/r --jq '.[] | .id' -X DELETE)` is ALLOW. LOW because it needs a piped `--jq` before the method and no field flag before it.
- Fix: once S-12 is in, shorten the gap to "a quoted `|` or `;` inside `bash -c`", and add this command to the `gh api` "asks" row.

**S-21 [LOW] The `git config` exemption for `user.*` can be bypassed by an abbreviation** | §7.4 "`git config` and `git remote`"
- Evidence: `git config --fil=<path> user.name y` wrote the file (measured). The exemption excludes only `-f` and `--file`.
- Fix: replace "and no `-f`/`--file` is given" with "and every option is `--global`, `--local`, `--worktree` or `--replace-all`".

**S-19 [INFO] Two crafted heredocs hide a push in both readings** | §7.4 "Reading the words", bullet 1
- Example (ALLOW today; by reading the rules, also hidden after the change): `cat <<'A'⏎foo \⏎A⏎cat <<'B' \⏎&& git push origin main⏎b⏎B⏎echo⏎A`.
- Not an ordinary form. Accept it and name it in the README row of §7.5 point 7.

**S-20 [INFO] The case "same push with the call's folder in that clone" needs the variable set** | §7.4 push "asks" row
- With `CLAUDE_PROJECT_DIR` unset, the root is the clone itself, so this case cannot ask.
- Fix: add "(`CLAUDE_PROJECT_DIR` = `R0`)" to that case.

**S-22 [INFO] Unquoted heredoc bodies** | existing behaviour
- `cat <<E` with `$(git push origin main)` in its body executes the push, but the body is dropped as data. From reading the code, not probed. Name it in the same README row as S-19.

## Size
- The cap is 25,600 bytes and the draft is 25,260, so 340 are free. The S-12 text and its four cases take about 400.
- Space can come from the two §8 gaps that close and the "Round 1 ..." line in §14.
- S-12 and the S-13, S-14 and S-15 rule sentences belong in the signed text. The S-16, S-17, S-18 and S-21 wording and all extra cases can go to `docs/kanit/0032-folds.md` after signature.

## Not scanned / not verified
- `pre-push` hook inheriting `-c core.fsmonitor`: not run. The host guard refused my first test script, which wrote a hook under `.git/hooks`. I dropped that part and did not work around it.
- Submodule pushes with `core.fsmonitor`: not run.
- The proposed rules are judged by reading; no implementation exists yet.
- Dependencies: not scanned, the reviewed sections add none.
- I edited no file of the work under review. Probe scripts and throwaway repos are in `<scratchpad>`.
