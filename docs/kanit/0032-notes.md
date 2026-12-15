# Notes: spec 0032 (evidence, probes, rejected options)

Read at `ecc1fff` (branch `spec/0031-agency-tower-split`) on 2026-12-12. Source reading only: nothing was run. Facts that need a run are in §D. Number 0032 was unused in `specs/` at that time.

## A. Item 1: why "two parallel runs" gives `[2,0]`

The test (`harness/test/tool-watch.sh:367-372`) starts two runs in a fresh temp repo, so `.company/` does not exist. The stub answers each of 2 requests after 400 ms, so the winner holds the lock for about 800 ms. Expected: 2 requests, 1 `busy` line.

| Step | Run A | Run B |
|---|---|---|
| `prepDir` line 212, `lstat` | no folder | no folder |
| line 213, `mkdirSync` | creates it | throws `EEXIST` |
| line 220, outer `catch` | not reached | returns `false` |
| `lookupRun` line 334 | goes on, takes the lock, 2 requests | returns 0, prints nothing |

Result: `[2,0]`. The code has a check-then-create race. The documented behavior (a second run says `busy`, line 336) is what the test asserts, so the test is right and the product is wrong. The same race can make a session start skip its check silently.

Other ways to a wrong result, and why they are not the likely cause:
- `takeLock` returns `null` when the lock vanishes between `openSync` (`EEXIST`) and `lstatSync` (line 232). This also gives `[2,0]`, but only if run B starts about 800 ms late and hits the moment of the unlink. Not changed.
- Run B starts after run A ended (a stall above 800 ms): gives `[4,0]`, not `[2,0]`. That is a timing limit of the test. Its lines may not be changed, and no such failure was reported.

The `EEXIST` fix keeps the safety checks: lines 215-218 run after the `mkdir` in every case and refuse a symlink, a non-folder and a folder that is not writable.

## B. Item 2: character class

- `harness/bin/desk/tabtab.js:279` lists ranges by hand; `harness/policy.js:262` already uses `\p{Cc}\p{Cf}\p{Zl}\p{Zp}` with the `u` flag.
- Old class by property: U+0000-001F and U+007F-009F are `Cc`; U+2028 is `Zl`; U+2029 is `Zp`; the others are `Cf`, except U+E0000 and U+E0002-E001F. Those 31 are unassigned (`Cn`). The class proposed in S-R6-01 would stop escaping them, so the explicit range stays.
- Gained, expected: U+00AD, U+0600-0605, U+06DD, U+070F, U+0890-0891, U+08E2, U+180E, U+206A-206F, U+FFF9-FFFB, U+110BD, U+110CD, U+13430-1343F, U+1BCA0-1BCA3, U+1D173-1D17A. The exact list depends on the Unicode version of Node (P-3).
- Newline, tab, CR: escaped today through U+0000-001F, escaped after the change through `Cc`. No difference.
- Keys already escape everything outside `[A-Za-z0-9_-]` (`unitsOfPath`, line 342), so the visible change is in the summary and in values.

## C. Items 3 and 4: what the code does today

- `policy.js:204`: `at(".git", lrel)` is true only for `.git` or a path that starts with `.git/`. Worktree roots under `.claude/worktrees/<x>` are re-rooted first (line 191), so their own `.git` is covered.
- No existing test was found that expects another class for a nested `.git` (`policy-driver.js`, `policy.sh`, `host-gate.sh`, `guard.sh`, `run.sh` searched).
- `guard.js:639`: the remote word is dropped by `.slice(1)` and never checked.
- `guard.js:585` `PUSH_DEST_KEY` covers `push.*`, `remote.pushDefault`, `remote.*.push` and `branch.*` given with `-c`, but not `remote.*.url`, `remote.*.pushurl` or `url.*`.
- `guard.js:707`: a `gh api` call counts as a write only with a separate, unquoted `-X` or `--method` and a write method. `-XPOST`, `--method=PATCH` and `-X "DELETE"` also pass today; S-03 did not list these three.
- Existing "allow" cases that limit the push rule: `guard.sh` lines 30, 31, 288, 294, 295, 829-831, 837, 838, 854-857, 868-871, 880, 881, 883, 884, 1053. Lines 30 and 31 use a repository without any remote, hence "no `origin` on either side: no opinion".
- A quoted `"$(cat <<'EOF' ...)"` commit message does not make a command opaque (`guard.js:574` tests the text after quotes are blanked), so the usual commit form is not scanned for `git push` text.
- No playbook under `.claude/skills/` uses `gh api`.

## D. Probes before signature (read-only)

Run in the repository root. Record command and output in `docs/kanit/0032-probe.md`. The `sed` part hides a credential in a URL; keep it.

- P-1 flags of `gh api` (local help text, no network):
  `gh api --help`
- P-2 versions:
  `git --version; node -p 'process.version + " unicode " + process.versions.unicode'`
- P-3 (not run, the guard refused it, see `0032-probe.md`; AppSec S-11 confirmed the count of 31 independently from Python's Unicode tables; AC-5 is the proof) today's class, read from the source, against the property class; expected `lost 31`:
  `node -e 'const src=require("fs").readFileSync("harness/bin/desk/tabtab.js","utf8"),o=new RegExp(/const ESC_RE = \/(.+)\/u;/.exec(src)[1],"u"),p=/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u,a=[],b=[];for(let c=0;c<0x110000;c++){if(c>=0xD800&&c<0xE000)continue;const s=String.fromCodePoint(c);if(o.test(s)&&!p.test(s))a.push(c.toString(16));if(p.test(s)&&!o.test(s))b.push(c.toString(16))}console.log("lost",a.length,a.join(" "));console.log("gained",b.length,b.join(" "))'`
- P-4 options of `get-url` (exit 129 with the usage text is normal):
  `git remote get-url -h`
- P-5 `-c` redirects show in the answer; each output must differ from the first:
  - `git remote get-url --push --all origin | sed 's#//[^/@]*@#//<cred>@#'`
  - `git -c remote.origin.url=https://example.invalid/x.git remote get-url --push --all origin | sed 's#//[^/@]*@#//<cred>@#'`
  - `git -c remote.origin.pushurl=https://example.invalid/y.git remote get-url --push --all origin | sed 's#//[^/@]*@#//<cred>@#'`
  - `git -c url.https://example.invalid/.pushInsteadOf=https://github.com/ remote get-url --push --all origin | sed 's#//[^/@]*@#//<cred>@#'` (assumes an https origin)
- P-6 exit code for a missing remote; expected 2:
  `git remote get-url --push --all no-such-remote; echo "rc=$?"`
- P-7 spelling of the keys (section and key in lower case, branch name as written):
  `git config --get-regexp '^(remote\.pushdefault|branch\..*\.(pushremote|remote))$' | head -n 20`
- P-8 how often the flake shows (loopback stub and temp folders only):
  `i=0; while [ $i -lt 10 ]; do sh harness/test/tool-watch.sh 2>&1 | grep 'two parallel runs'; i=$((i+1)); done`

## E. Rejected options

- **Item 1, retry or longer delay in the test:** changes an existing test line and hides a real defect.
- **Item 1, `mkdirSync` with `recursive: true`:** also ignores `EEXIST`, but would create missing parents; ignoring one error code is narrower.
- **Item 2, `\p{Default_Ignorable_Code_Point}`:** also covers variation selectors, so every emoji with U+FE0F would print an escape.
- **Item 3, known gap only (option b of S-01):** the gap is real since 0031, because a nested clone now exists by design.
- **Item 3, also outside the workspace:** row 7 is "no opinion" for all other paths; a special case there would surprise other projects.
- **Item 4, following `cd`:** 0011 left it out on purpose (G-31). It would need the folder of every earlier command in the call.
- **Item 4, asking for every `graphql` call:** simpler, but breaks read-only use.
- **Item 4, URL allow-list for pushes:** needs configuration per project.
- **Item 4, `test` in `PROTECTED`:** `guard.js:700` uses the same set for `gh pr merge`, so every `dev` -> `test` PR merge would ask.
- **Item 4, passing `-c` options to the URL comparison:** not needed any more. Every `-c` key that can change the destination asks by itself (§7.4 push rule 4), so P-5 no longer carries a decision.
- **Item 4, dropping redirects for `gh api` too:** inside `$(...)` the quotes are lost, so a `>` in a `--jq` text could swallow a following `-X`. The `gh api` rule only looks for flags; a redirect word cannot hide one.

## F. Overlap with other specs

| Spec | Shared file | Conflict | Order |
|---|---|---|---|
| 0031 (active) | `harness/test/tool-watch.sh`, `harness/README.md` | this spec deletes the README bullet that 0031 adds | 0031 first |
| 0030 (draft) | citations only | line references only | after 0031, before 0032 |
| 0029 (draft) | `harness/guard.js`, `harness/README.md` | none in rules; its references `guard.js:183`, `guard.js:723` and `harness/README.md:204` can move | after 0032 |
| 0026 (draft) | `harness/guard.js`, `harness/policy.js` | none known; the new ask texts of §4 need reasons there | after 0032 |
| 0005, 0006, 0007, 0028 (drafts) | `harness/README.md` or citations of `policy.js` and `guard.js` | line references only | any time after |

## G. Existing tests against the new asks (gate round 1)

Read in source at `ecc1fff`, not run. No existing line has to change. These lines set limits for the rules:

| Existing line (`harness/test/guard.sh`) | Expects | Consequence in §7.4 |
|---|---|---|
| 838 `git push --no-verbose origin feat/x` | no opinion | `--no-` forms of the free long options are free |
| 881 `git -c http.postBuffer=1 push` | no opinion | `http.postBuffer` is on the `-c` list for pushes |
| 884 `git -c core.fsmonitor=<script> push` | no opinion | `core.fsmonitor` is on that list. The case proves that the guard's own lookups do not run the script. Whether `git push` itself runs it was not checked; a caller who can write this option can also start the script directly |
| 880 `git -c user.name=x push origin feat/x` | no opinion | `user.name` is on the list |
| 30, 31 push in a repository without a remote | no opinion | `origin` on neither side: no opinion. `run()` (lines 13-19) passes `CLAUDE_PROJECT_DIR` through; if it is set, the project root has an `origin` and the test repository has none, which is "one side only: ask". Hence the added line `unset CLAUDE_PROJECT_DIR`. `gb()` already sets or unsets it per case |
| 829-831, 833, 837, 854-857, 868-871, 1053 | no opinion | free under the new rules: `origin`, literal words, call's folder is the project root |

- `harness/test/fixtures/commands-ordinary.txt`: its git lines (46-59) hold no `push`, `config` or `remote`, and no line uses `gh`. No line gets a new ask.
- No existing case sends `git config` (except line 265, `alias.p`, which asks), `git remote` or a `gh api` read through the guard.
- The `@{push}` check of line 674 uses `endsWith("/" + p)`. With `test` in that list, a branch `feat/test` would ask, so `test` is compared with the full ref.

## H. To file in 0032-folds.md after signature

- Fold: S-12 - docs/kanit/0032-gates-r2.md - more "asks" cases: ``OUT="`git push origin main`"``; `git checkout main && OUT="$(git push origin 2>&1)"` on `feat/x` - AC-9
- Fold: S-15 - docs/kanit/0032-gates-r2.md - one more "asks" case, on `main`: `B=$(git branch --show-current); git push origin "$B"` - AC-9
- Fold: S-16 - docs/kanit/0032-gates-r2.md - two refused cases (N-3): `git commit --no-\⏎verify -m x`; `cat <<E \⏎| git commit --no-verify -F -⏎x⏎E` - §7.4 Reading the words, AC-9
- Fold: S-17 - docs/kanit/0032-gates-r2.md - two "asks" cases: `git --exec-path=/x push origin feat/x`; `git --attr-source HEAD push origin main` - AC-9
- Fold: S-18 - docs/kanit/0032-gates-r2.md - one `gh api` "asks" case: `N=$(gh api repos/o/r --jq '.[] | .id' -X DELETE)` - AC-9
- Fold: S-21 - docs/kanit/0032-gates-r2.md - the `user.name`/`user.email` exemption holds only when every option is `--global`, `--local`, `--worktree` or `--replace-all`; "asks" case `git config --fil=<path> user.name y` - §7.4 `git config` and `git remote`, AC-9
- Fold: S-23 - docs/kanit/0032-gates-r3.md - "asks" cases for the `$(...)` option value: `git -C $(git rev-parse --show-toplevel) push origin main`; `git -C $(cd x; pwd) push origin main` (the second proves the pair is taken as one word before the split at `;`) - §7.4 Reading the words, AC-9
- Fold: S-24 - docs/kanit/0032-gates-r3.md - the git and `gh` views, the `opaque` test and the search for `$(...)` pair quotes left to right, as the shell does; "asks" cases: `echo "don't" && git push origin main && echo "it's"`; `echo "it's $(git push origin main), isn't it"` - §7.4 Reading the words, AC-9
- Fold: S-26 - docs/kanit/0032-gates-r3.md - cases for the new wording. No opinion: ``git commit -m "use \`git push origin main\`"``; `git commit -m 'run $(git push origin main)'`; `(git config remote.origin.url)`; `(git push)` on a branch that tracks `origin`. Asks: `X="$(git checkout main)"; git push origin` (a branch switch inside the content carries on to the rest of the call) - AC-9, AC-10
- Fold: S-27 - docs/kanit/0032-gates-r3.md - `<(` and `>(` are not redirects; their content is judged like `$(...)`; "asks" cases: `cat <(git push origin main)`; `cat >(git push origin main)` - §7.4 Reading the words, AC-9
- Fold: S-29 - docs/kanit/0032-gates-r3.md - G-28 in the README is out of date: `( … )` and a single `&` no longer hide the `git` and `gh` rules, but still hide the other rules (`(npm publish)`, `(rm -rf x)`, `(ssh h)` get no opinion) - §7.5 point 6
- QA probe (zsh, from gates-r3 "Not verified"): does `#` start a comment in the agent's shell, and does `{ git push origin main}` (glued `}`) run? If the second runs, the refspec `main}` is not caught; the "with and without" reading already covers the first.

## I. AppSec round 2: fold table and final wording

| Finding | Severity | Section / AC changed | Where |
|---|---|---|---|
| S-12 | HIGH | §7.4 Reading the words, bullet 4; `gh api` point 4; push and `gh api` tables; AC-9, AC-10 | spec; two extra cases: fold |
| S-13 | MEDIUM | §7.4 Reading the words, bullets 2 and 3; push table; AC-9, AC-10 | spec |
| S-14 | MEDIUM | §7.4 push rule 5; push table; AC-9 | spec |
| S-15 | MEDIUM | §7.4 push rule 5; push table; §7.5 point 5; §8 named gaps; AC-9 | spec; one extra case: fold |
| S-16 | LOW | §7.4 Reading the words, bullet 1; push table; AC-9 | rule and regression case: spec; two refused cases: fold |
| S-17 | LOW | §7.4 push rule 4; §8 named gaps | rule: spec; cases: fold |
| S-18 | LOW | §8 named gaps | gap shortened: spec; case: fold |
| S-19 | INFO | §7.5 point 7 | spec, accepted gap |
| S-20 | INFO | push table, case "call's folder in that clone" | spec |
| S-21 | LOW | §7.4 `git config` and `git remote` | fold |
| S-22 | INFO | §7.5 point 7 | spec, accepted gap |

Final wording, quoted from the spec (`\|` is a table escape for `|`).

**S-12**
- §7.4 Reading the words: "The content of `$(...)` and backticks, also nested or in double quotes (not escaped or single-quoted), is judged by the `git` and `gh` rules as a command of its own at that point of the call, quotes kept, after heredoc bodies are dropped. Today's quote-less view stays."
- `gh api` point 4, last sentence: "Inside `$(...)`, `bash -c` or `eval` it always asks." The reason "because the quotes are lost" was removed: it is no longer true for `"$(...)"`, and the rule must hold there too (D-2).
- Push, asks: `OUT="$(git push origin main 2>&1)"` · `echo "$(git push origin "main")"`
- Push, no opinion: `git commit -m "$(cat <<'E'⏎git push origin main⏎E⏎)"`
- `gh api`, asks: `ID="$(gh api -X DELETE repos/o/r/issues/1)"`

**S-13**
- Bullet 2: "it drops redirects (`2>&1`, `2>/dev/null`, `> f`, `>f`, `&>f`, `< f`), also glued to a word (`main>f`) or without a target, and option values, honors `--`, and returns options and operands."
- Bullet 3: "In the git and `gh` views an unquoted `&`, `(` or `)` outside a redirect is a word of its own, also when glued. An unquoted `&`, `)` or word starting with `#` ends the push; it is judged with and without the words after it; an ask in either counts."
- Differs from the proposed text in three points. "Outside a redirect": otherwise the `&` of `2>&1` would end the push. The mark itself is not an operand: otherwise the `)` of `(git push)` would count as the remote and ask. `(` is included: in `(git push origin main)` today's word is `(git`, which no git rule recognises (read at `guard.js:824-827`, not run).
- Asks on `main`: `git push origin` followed by `>\| log`
- Asks: `git push origin` followed by `main&`, `main>log`, `main</dev/null` · `(cd . && git push origin main)` · `(git push origin main)`
- No opinion: `(git push origin feat/x 2>&1)`

**S-14**
- Push rule 5: "Names, `main` included, are compared after `refs/heads/` or `heads/` is dropped; the refspec `:` asks."
- Asks: `git push origin` followed by `heads/main`, `feat/x:heads/main`, `:`, `heads/test`

**S-15**
- Push rule 5: "A refspec built at run time (`$`, backtick, `{`) asks."
- Asks: `git push origin` followed by `{feat/x,main}`, `"$(git branch --show-current)"` · `B=main; git push origin "$B"`
- §7.5 point 5: "delete the clause on push words built at run time. Every other clause stays word for word."
- §8 named gaps, first entry: "`gh api ... $ARGS` (words built at run time)"; `git push origin $ARGS` was removed.
