Head: 43133efc8ca0b8acb63836da4643522701821107
Open findings: 3

AppSec report: spec 0032, harness small fixes | Stop: B (code), gate round 1 after signature | Base: 4e9719d
Summary: CRITICAL 0 · HIGH 0 · MEDIUM 2 · LOW 1 · INFO 0
Verdict: FAIL for delivery. No HIGH or CRITICAL finding, so this is no security stop. But the reader replacement introduced three regressions (the old guard asked, the new one is silent). Rule 4 exception 1 needs zero open findings. One small change in `shLex` closes all three; I tried it on a scratch copy.

Method: both versions were extracted with `git archive` into scratch. Each was fed synthetic hook JSON in throwaway repositories. No command under test was executed. "silent" means exit 0 with no output. Results are from `default` mode; these rules use `envelope`, which does not depend on the mode.

## Findings

**S-30 [MEDIUM] An arithmetic `<<` is read as a heredoc and hides every git and gh rule on all later lines (regression)**
- Place: `harness/guard.js:584-586` (any `<<` opens a heredoc) and `:561-569` (without an end line the rest of the command is dropped). `bad` is not set, so there is no fallback. The readings at `:1018-1020` use the same lexer and drop the same text.
- Reproduction (⏎ = newline), on `feat/x` unless noted. All: old ASK, new silent.
  - `N=$((1<<4))⏎git push origin main` (on `main`)
  - `SIZE=$((1 << 20)) && head -c $SIZE /dev/zero > /tmp/z⏎git add -A⏎git commit -m x⏎git push origin HEAD:main`
  - `N=$((1<<4))⏎git push --force origin feat/x`
  - `N=$((1<<4))⏎git reset --hard HEAD~1`
  - `N=$((1<<4))⏎gh api -X DELETE repos/o/r`
  - `N=$((1<<4))⏎git config core.hooksPath x`
  - `N=$((1<<20)); dd if=/dev/zero of=/tmp/x bs=$N count=1⏎gh release create v1`
  - `for ((i=1; i<1<<3; i++)); do⏎ echo $i⏎done⏎git push origin main`
  - `(( N = 1 << 4 ))⏎git push origin main` and `echo $[1<<3]⏎git push origin main`
  - `bash -c 'echo $((1<<2))⏎git push origin main'`
  - `git commit -m "$(cat <<'EOF'⏎msg⏎EOF)" && git push origin main`. Here the end word is glued to `)`; bash runs the line after it, zsh reports an unmatched quote.
- Shell check with `echo` only: zsh and bash both run the lines after `$((1<<4))` and `(( M = 2 << 3 ))`.
- Not affected: the same push on the same line (`&&`, `;`), and the `--no-verify` refusal.
- Severity: the impact is high, because push to main, force push, hard reset, release and API writes all go unasked. The likelihood is low, because a shift must stand on an earlier line of the same call. S-12 was rated HIGH for a far more common form; S-24, also more common than this, was MEDIUM.
- Smallest fix: if no end line is found, set `i` back to the start of the body, so the text is judged as commands. Add the cases above to the "asks" table, including one with `((` at line start, where the flat reading never runs.

**S-31 [MEDIUM] The flat reading now drops heredoc bodies, so a script given to `bash -c`, `eval` or `bash <<` through a heredoc is no longer seen (regression)**
- Place: `harness/guard.js:1020` and `:1011` (`shLex(flatText(...))`, `heredocLine(sb.src)`). The old raw view (`guard.js:482` at base, still line 778 for the other rules) kept the bodies.
- Spec conflict: §7.4 says "Today's quote-less view stays".
- Reproduction, all old ASK, new silent:
  - `bash -c "$(cat <<'E'⏎git push origin main⏎E⏎)"`
  - `eval "$(cat <<'E'⏎git push origin main⏎E⏎)"`
  - `X=$(date)⏎bash <<'E'⏎git push origin main⏎E`
  - `X=$(date); bash -s <<'E'⏎gh release create v1⏎E`
  - `xargs -n1 sh -c <<'E'⏎git push origin main⏎E`
- This is not S-19 (two crafted heredocs) or S-22 (`$(...)` in an unquoted body). README G-42 does not name it.
- Smallest fix: in the flat reading only, do not open heredocs. This restores the old behaviour.
- The AC-10 case `git commit -m "$(cat <<'E'⏎git push origin main⏎E⏎)"` stays silent with the fix, because the flat reading does not run for it.
- Side effect: the same commit with an unquoted `$(...)` elsewhere in the call asks, as it did at base.

**S-32 [LOW] An unclosed `${` in the flat reading swallows the rest of the command (regression)**
- Place: `harness/guard.js:494-505` (`dollar`, then `toEnd`), reached from `:1020`.
- `flatText` removes the quotes that made `${` literal. The lexer then searches for `}` to the end of the text and discards everything it passed.
- Reproduction, both old ASK, new silent:
  - `bash -c "grep '\${' f; git push origin main"`
  - `bash -c "grep '\${HOME' f⏎gh release create v1"`
- Smallest fix: in the flat reading, treat `${` as ordinary text.

**Fix trial (scratch copy only).** I added a third parameter `flat` to `shLex`: no heredocs and no `${` scan when it is set, plus the reset to the body start when a heredoc has no end line. All reproductions above ask again. The three no-opinion controls I added stayed silent: the AC-10 commit heredoc, a commit heredoc with stray quotes followed by `git push -u origin feat/x`, and a normal heredoc followed by `git push origin feat/x`. The full suites were not run against this trial.

## Answers to the questions

**1. Regressions.** Yes: S-30, S-31 and S-32.
- Coverage of the old/new comparison:
  - 530 commands (89 ordinary shell prefixes before and after a protected push), plus 265 inside `$(...)`.
  - 744 wrapped in `bash -c` or `eval`, or placed after `$(date)`.
  - 1,100 random combinations of two or three prefixes with nine dangerous commands, with no `<<` shift among the prefixes: 0 misses, 0 crashes.
- Every remaining miss in these runs traces to S-30, or is a case where the shell itself reads a heredoc to the end, so nothing would run.
- One further change from ASK to silent is what the signed spec asks for (§7.4 `gh api` rule 4): `gh api graphql -X POST -f query='{viewer{login}}'`.
- New false asks in 4 everyday commands after each prefix: 0.

**2. Ordinary forms to another address, main, test or a `gh api` write.** None found outside S-30 to S-32.
- These ask: a URL, a path or `up` as remote; `-C`, `--git-dir` and `--work-tree` into a clone with another origin; the call's folder in such a clone; push to `test` by refspec, `HEAD` or bare; `remote set-url` (quoted, or `--add --push`); `config url.*.insteadOf`; `config set`.
- For `gh api` these ask: `-f`, `--input -`, quoted `"DELETE"`, a loop, `xargs`, a multi-line GraphQL mutation, and the endpoint `/graphql`.
- QA probe from the folds: zsh does run `{ cmd main}` with a glued `}`. By the code, `main}` as a refspec asks, because a word with a brace is not literal (`:876`). Bare `{ git push}` on `main` is silent in both versions; that is the `{ …; }` class already in G-28.

**3. Odd input.**
- Unclosed `"`, `'`, `$(`, backtick and `$'`, and a trailing backslash: ASK.
- Unclosed `${` at top level: silent. This is a shell syntax error, so nothing runs; the variant that does run is S-32.
- 5,000 nested `$(` or `${`, or 1,000 nested `"$(`: stack overflow, caught, exit 2, refused (fail closed). 200 nested `$(`: ASK.
- Run time: 100 KB inputs take 0.04 to 0.5 s. The worst case was 20,000 `git` words (80 KB): 5.5 s, against 3.0 s at base. 1,000 push segments: 0.09 s, against 7.3 s at base.
- `.claude/settings.json` sets no timeout on this hook.
- With a `git` stub that hangs, every push asked after at most about 10 s per call.

**4. Credentials.** None reached stdout or stderr. Canary URLs were tried as configured origin, remote word, `-c` value, `remote set-url`, `git config`, `gh api` endpoint and field, `-C` value, unclosed quote, refspec source and unknown option. The new reason texts are fixed strings.

**5. Lookups.**
- Only `execFileSync("git"|"gh")`, without a shell, with `core.hooksPath=/dev/null` and `core.fsmonitor=false`.
- I used a hostile repository: hooks, fsmonitor, sshCommand, pager, editor, askPass and gitProxy; aliases named `config`, `remote`, `rev-parse` and `symbolic-ref`; a credential helper; partial clone with an `ext::` origin and `protocol.ext.allow=always`; `uploadpack`; refs to missing objects; planted `git` and `gh` files in the folder. It was judged directly and through `-C`. Nothing was executed, and the canary script was proven to work by a control run.

**6. Protected set.**
- The 9 changed harness files are exactly the 9 `Unlocks:` paths. There is no `D` status and no mode change.
- `git diff -U0 4e9719d 43133ef -- harness/test` has 0 removed lines, so no existing test was weakened. The only change to shared test setup is the signed line `unset CLAUDE_PROJECT_DIR`.

**7. Secrets and privacy.** A pattern scan of all added lines (token formats, private keys, home paths, user name, common mail domains) had no hit.

**Other items.**
- `tool-watch`: after `EEXIST` the second `lstat` still rejects a symlink or a file (`harness/bin/tool-watch:213-216`).
- `ESC_RE`: my own sweep found 0 characters lost and 0 differences from the union in AC-5; 52 characters are newly escaped.
- `policy.js`: Bash writes to `vendor/t/.git/hooks/pre-commit`, `vendor/t/.GIT/config` and `src/y/.git/config` now ask; reads stay free.

## Seen on the way: same at base, outside the signed scope, not counted as open
For a separate desk issue:
- O-1 (would be MEDIUM): `gh -R o/r pr merge 5` and `gh -R o/r release create v1` are silent. `gh -R o/r pr merge --help` shows that gh accepts the option there. `ghRules` handles options before the name only for `api` (`guard.js:967`). No README row naming it was found by search.
- O-2: `bash <<'E'⏎git push origin main⏎E` without any `$(`, `bash -o pipefail -c "git push origin main"` and `git submodule foreach 'git push origin main'` are silent.
- O-3: `GIT_SSH_COMMAND="..." git push origin feat/x` is silent, while `-c core.sshCommand=` asks.
- O-4: if git lookups hang, `git commit` on `main` gets no opinion (`guard.js:942`), while merge and push ask.

## Not examined
- The full suites (`guard.sh`, `policy.sh`, `run.sh`, `check`), the AC-3 repeat runs and the AC-13 worktree runs: QA does these.
- The file-tool path for nested `.git` through `gate.js`: I read the new driver cases but did not run them.
- Dependencies: the diff adds none; no scan was run. No dynamic scan was run.
- Linux behaviour, and `gh` lookups against a real pull request.

Accepted: none.
Round 2 needs only the fix diff, the new cases for S-30 to S-32 and the new head SHA. Scratch files are in session scratchpad (`run.js` with `c1.txt` to `c5.txt`, `fuzz*.js`, `perf.js`, `patch.js`). No git worktree was created.

