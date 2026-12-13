# Folds: spec 0032 (harness small fixes)

These folds are binding for the engineer, QA, appsec, internal audit and quality office. They only add to the signed spec (sha12 b2605a87d4a8), and the signed spec wins on conflict.

- Fold: S-12 (HIGH) - docs/kanit/0032-gates-r2.md - more "asks" cases: ``OUT="`git push origin main`"``; `git checkout main && OUT="$(git push origin 2>&1)"` on `feat/x` - AC-9
- Fold: S-15 (MEDIUM) - docs/kanit/0032-gates-r2.md - one more "asks" case, on `main`: `B=$(git branch --show-current); git push origin "$B"` - AC-9
- Fold: S-16 (LOW) - docs/kanit/0032-gates-r2.md - two refused cases (N-3): `git commit --no-\⏎verify -m x`; `cat <<E \⏎| git commit --no-verify -F -⏎x⏎E` - §7.4 Reading the words, AC-9
- Fold: S-17 (LOW) - docs/kanit/0032-gates-r2.md - two "asks" cases: `git --exec-path=/x push origin feat/x`; `git --attr-source HEAD push origin main` - AC-9
- Fold: S-18 (LOW) - docs/kanit/0032-gates-r2.md - one `gh api` "asks" case: `N=$(gh api repos/o/r --jq '.[] | .id' -X DELETE)` - AC-9
- Fold: S-21 (LOW) - docs/kanit/0032-gates-r2.md - the `user.name`/`user.email` exemption holds only when every option is `--global`, `--local`, `--worktree` or `--replace-all`; "asks" case `git config --fil=<path> user.name y` - §7.4 `git config` and `git remote`, AC-9
- Fold: S-23 (MEDIUM) - docs/kanit/0032-gates-r3.md - "asks" cases for the `$(...)` option value: `git -C $(git rev-parse --show-toplevel) push origin main`; `git -C $(cd x; pwd) push origin main` (the second proves the pair is taken as one word before the split at `;`) - §7.4 Reading the words, AC-9
- Fold: S-24 (MEDIUM) - docs/kanit/0032-gates-r3.md - the git and `gh` views, the `opaque` test and the search for `$(...)` pair quotes left to right, as the shell does; "asks" cases: `echo "don't" && git push origin main && echo "it's"`; `echo "it's $(git push origin main), isn't it"` - §7.4 Reading the words, AC-9
- Fold: S-26 (LOW) - docs/kanit/0032-gates-r3.md - cases for the new wording. No opinion: ``git commit -m "use \`git push origin main\`"``; `git commit -m 'run $(git push origin main)'`; `(git config remote.origin.url)`; `(git push)` on a branch that tracks `origin`. Asks: `X="$(git checkout main)"; git push origin` (a branch switch inside the content carries on to the rest of the call) - AC-9, AC-10
- Fold: S-27 (LOW) - docs/kanit/0032-gates-r3.md - `<(` and `>(` are not redirects; their content is judged like `$(...)`; "asks" cases: `cat <(git push origin main)`; `cat >(git push origin main)` - §7.4 Reading the words, AC-9
- Fold: S-29 (INFO) - docs/kanit/0032-gates-r3.md - G-28 in the README is out of date: `( … )` and a single `&` no longer hide the `git` and `gh` rules, but still hide the other rules (`(npm publish)`, `(rm -rf x)`, `(ssh h)` get no opinion) - §7.5 point 6
- QA probe (zsh, from gates-r3 "Not verified"): does `#` start a comment in the agent's shell, and does `{ git push origin main}` (glued `}`) run? If the second runs, the refspec `main}` is not caught; the "with and without" reading already covers the first.
