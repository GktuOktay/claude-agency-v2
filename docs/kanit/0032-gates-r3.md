# 0032 AppSec gate, round 3 (report as received)

AppSec report: spec 0032, round 3 | Stop A (spec) | Base: `ecc1fff` plus the unsigned draft (25,564 bytes)

**Verdict: PASS, on condition that the S-23 text goes in before signature.** CRITICAL 0 · HIGH 0 · MEDIUM 2 · LOW 4 · INFO 1.

**A guard refused one of my calls.** The project's live hook blocked my second probe batch. The reason was the wildcard push strings in it (`guard.js:177`, `p.includes("*")`), which I had passed as test data. I did not reword or resend it. "Probed" below means run through the real `guard.js` in the first batch (48 commands, mode `default`). "Traced" means read from the source, not run.

## Answers
1. **S-12 is closed** by the new text. Its quoted forms all still get no opinion today (probed), and bullet 4 covers them, including `"${X:-$(git push origin main)}"`. S-24 is a separate way to hide text. **S-13, S-14 and S-15 are closed.**
2. **The `(git` claim is true (probed).**
   - No opinion today: `(git push origin main)`, `((git push origin main))`, `f()(git push ...)`, `(git tag v1)`, `(git reset --hard)`, `(gh release create v1)` and `(gh api -X DELETE repos/o/r)`. The same holds for `true&git push origin main` and `case x in x)git push ...`.
   - Severity: MEDIUM, same class as S-13. It is partly known already, because README G-28 names `( … )`.
   - `{`, `!`, `then`, `do`, `time` and `f(){ ...; }` all ask today, so they need no rule.
   - The `(` rule is right for groups but wrong for `$(`: see S-23.
3. **The three additions are correct.**
   - "Not escaped or single-quoted" needs correct quote pairing (S-24) and has no test case (S-26).
   - "At that point of the call" leaves one point open (S-26).
   - "An ask or refusal in either reading counts" is needed, because `--no-verify` and `agency/desk` refuse rather than ask.
4. **Ordinary reads stay free; no wording change needed.**
   - Content inside `"$(...)"` is judged like the plain command. So the quoted form newly asks only where the plain form asks today.
   - Those reads are (traced, `guard.js:687-689` and `ghRules`): `git tag` in any form including `-l`, `git rebase --show-current-patch`, `git config` reads of `core.hooksPath`, `credential.*` or `alias.*`, `gh auth status`, `gh release list` and `view`, and `gh secret list`. Quoted `gh api graphql` also asks, by D-2.
   - `git branch --show-current`, `rev-parse`, `log`, `status`, `diff`, `describe --tags`, `ls-remote --tags`, `for-each-ref refs/tags`, `gh pr view`, `gh pr list` and `gh run list` match no ask rule.
   - Tags can therefore be read with `git for-each-ref refs/tags`. I advise against loosening the `git tag` rule here.
   - `git push origin feat/x & PID=$!` will ask, because the reading "with the words after it" sees `$`. I would accept that: a newline after `&` avoids it. Dropping that reading would lose an ask that exists today in the quote-less view: `bash -c 'gh api "repos/o/r?x=1&y=2" -X DELETE'` (traced).
5. **There are two contradictions:** S-23 and S-25.

## Findings

**S-23 [MEDIUM] The new `(` rule breaks `$(...)` used as an option value** | §7.4 "Reading the words", bullet 3, against push rule 4; `guard.js:612-632`. **Must be in the signed text (contradiction).**
- Evidence (traced): `git -C $(git rev-parse --show-toplevel) push origin main` gets no opinion today.
  - First view: the `-C` value is `$(git`, so the subcommand is read as `rev-parse`.
  - Quote-less view: the `-C` value is `git`, and the subcommand is again `rev-parse`.
- Under bullet 3 the words become `-C`, `$`, `(`, `git` and so on, so the subcommand is `(`. Rule 4 ("a `-C` value that is not literal asks") is never reached. `git -C $(dirname $0) reset --hard` fails the same way.
- Why not HIGH: the usual quoted form `-C "$(...)"` asks today (traced). Round 2 rated the more common `(cd . && git push origin main)` MEDIUM.
- Fix: in bullet 3, replace "an unquoted `&`, `(` or `)` outside a redirect is a word of its own, also when glued. An unquoted `&`, `)` or word starting with `#` ends the push;" with:
  > an unquoted `$(...)` or backtick pair is one run-time word; any other unquoted `&`, `(` or `)` outside a redirect is a word of its own, also when glued. An unquoted `&`, `)` or word starting with `#` ends the command;
- Fold, AC-9 "asks": `git -C $(git rev-parse --show-toplevel) push origin main` · `git -C $(cd x; pwd) push origin main`. The second proves the pair is taken as one word before the split at `;`.

**S-24 [MEDIUM] Two apostrophes in double-quoted text hide everything between them** | `guard.js:50,199-200`. **Fold is enough (it only tightens).**
- Evidence: I ran the two replacements of `stripMap` on `echo "don't" && VISIBLE && echo "it's"`. Only `echo <quoted>` stays visible. Single quotes are paired first, without regard to double quotes. `strip()` uses the same order, so the quote-less view is not built either (traced).
- Impact: `git commit -m "don't ask" && git push origin main && echo "it's done"` would get no opinion (traced). Every rule that reads this view is affected. I found no README gap, gate report or test that names it.
- It also touches S-12: in `echo "it's $(git push origin main), isn't it"` the content is stored as single-quoted, so bullet 4 would skip it.
- Why not HIGH: it needs an apostrophe on both sides of the command.
- Fold text:
  > Fold: S-24 - docs/kanit/0032-gates-r3.md - the git and `gh` views, the `opaque` test and the search for `$(...)` pair quotes left to right, as the shell does; "asks" cases: `echo "don't" && git push origin main && echo "it's"`; `echo "it's $(git push origin main), isn't it"` - §7.4 Reading the words, AC-9

**S-25 [LOW] The end mark applies only to a push, but the same reader serves `git config`** | §7.4 bullets 2 and 3. **Must be in the signed text; the S-23 wording already fixes it ("ends the command").**
- In `(git config remote.origin.url)` the `)` counts as a second operand. The read becomes a write and asks.

**S-26 [LOW] Cases missing for the new wording** | AC-9, AC-10. **Fold.**
- No opinion: ``git commit -m "use \`git push origin main\`"`` · `git commit -m 'run $(git push origin main)'` · `(git config remote.origin.url)` · `(git push)` on a branch that tracks `origin`.
- Asks: `X="$(git checkout main)"; git push origin`. A branch switch inside the content carries on to the rest of the call.

**S-27 [LOW] `<(...)` and `>(...)` can be read as redirects** | §7.4 bullets 2 and 3. **Fold.**
- Evidence (probed, no opinion): `cat <(git push origin main)`, `cat >(git push origin main)`.
- Fold text: "`<(` and `>(` are not redirects; their content is judged like `$(...)`", with both commands as "asks" cases.

**S-28 [LOW] §7.5 point 5 deletes a gap that is only partly closed** | spec line 168. **Must be in the signed text, because a fold cannot overrule "delete".**
- Run-time remotes, refspecs and `-C` values now ask. `P=push; git $P origin main` still does not (traced), and the README would stop naming it.
- Fix: replace "delete the clause on push words built at run time." with "narrow the clause on push words built at run time to `git $X`."

**S-29 [INFO] G-28 will be out of date** | §7.5 point 6. **Fold.**
- `( … )` and a single `&` no longer hide the `git` and `gh` rules. They still hide the other rules: `(npm publish)`, `(rm -rf x)` and `(ssh h)` get no opinion (probed).

## Making room
The S-23 and S-28 texts add 82 bytes. These four cuts save 51, so the result is **25,595 bytes** (calculated; each original string occurs exactly once).

| Now | Shorter | Saves |
|---|---|---|
| "Commit text inside `bash -c` or unquoted `$(...)` that contains `git push <word>` can ask," | "Commit text in `bash -c` or unquoted `$(...)` with `git push <word>` can ask," | 13 |
| "stay raw; escaping U+FE0F would break every emoji. Accepted, LOW." | "stay raw (U+FE0F is in every emoji). Accepted, LOW." | 14 |
| "The new asks also apply in every other project that installs the guard." | "The new asks apply in every project that installs the guard." | 11 |
| "Two visible choices were accepted by ruling (Type 1); the signature confirms them:" | "Two visible choices, by ruling (Type 1); the signature confirms them:" | 13 |

## Not verified
- Everything marked "traced", including the key commands of S-23 and S-24 and the list of reads that ask. The new "asks" cases will prove S-23 and S-24 in the test commit, where they must fail first.
- Two zsh questions: whether `#` starts a comment in the agent's shell, and whether `{ git push origin main}` (glued `}`) runs. If the second runs, the refspec `main}` is not caught. The "with and without" reading already covers the first.
- Mode `auto` was not run separately.
- No dependency, secret or dynamic scan was run; this was a wording re-check.

My only files are the probe scripts and a fixture repository in the session scratchpad. No probed push or delete command was executed.
