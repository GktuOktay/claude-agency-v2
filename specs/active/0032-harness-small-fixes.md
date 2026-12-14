# Spec 0032 — Harness small fixes

- Status: Awaiting approval
- Tier: full · Lane 3.
- Source: `docs/kanit/0017-appsec.md` (S-R6-01); `docs/kanit/0031-appsec-pre.md` (S-01, S-03); flaky case "CB-5 two parallel runs" of `harness/test/tool-watch.sh`. Evidence: `docs/kanit/0032-notes.md`
- Self-critique: done
- Previous spec: 0004, 0011, 0017, 0020, 0031
- Unlocks: `harness/bin/tool-watch`, `harness/bin/desk/tabtab.js`, `harness/policy.js`, `harness/guard.js`, `harness/README.md`, `harness/test/tool-watch.sh`, `harness/test/fixtures/desk/tt-read.test.js`, `harness/test/policy-driver.js`, `harness/test/guard.sh`

## Summary
- **Items:** 1 start race of two `tool-watch` runs (flaky CI; no promise that CI never flakes, §13); 2 escapes in `tt` output; 3 `.git` hard-denied at any depth; 4 the guard asks before an external push, a push to `test`, a hidden `gh api` write or a `git config` write.
- **Delta, push diagram:** `docs/kanit/0032-delta.md`.
- **Risk:** items 3, 4 edit live hooks; a broken file blocks the session (§10).

## 1. Intent
The CEO wants the small harness findings closed in one job: no CI failure from the lock race, no planted git hook, no push to another repository or GitHub write he does not see. Normal work gets no new questions; not every known gap is closed.

## 2. Market summary
None: internal tooling.

## 3. Requirements (EARS)
"It" is the harness; "ask" means ask the CEO.
- REQ-1 — When two lookup runs start together without a state folder, it shall let one do the lookup and make the other report busy.
- REQ-2 — If the state folder is a symlink or not a folder, it shall refuse silently, also when the folder appeared during the run.
- REQ-3 — When desk text is printed, it shall show every control, format and line or paragraph separator character as a visible escape.
- REQ-4 — It shall keep escaping every character it escapes today, newline and tab included.
- REQ-5 — It shall refuse a file-tool write to git metadata at any depth of the workspace, whatever spec is signed.
- REQ-6 — When a shell command writes to nested git metadata, it shall act as for the root `.git` today.
- REQ-7 — When a push goes to anything but this project's `origin`, it shall ask.
- REQ-8 — While a push goes to this `origin` on a feature branch or `dev`, it shall not ask because of the destination.
- REQ-9 — When a GitHub API call would write, also without naming the method, it shall ask.
- REQ-10 — While a GitHub API call only reads, it shall not ask, except in the cases §7.4 names.
- REQ-11 — It shall never print a remote URL in a question: a URL can carry a credential.
- REQ-12 — When a push goes straight to `test`, it shall ask.
- REQ-13 — When a command writes a git setting other than the user's name or e-mail, or changes the address of `origin`, it shall ask.
- REQ-14 — If the destination of a push cannot be read with certainty or in time, it shall ask.
- REQ-15 — When a `gh` command names its repository with an option, wherever that stands, it shall be at least as strict as without.

## 4. User experience
No screens. Guard texts, each after `CEO onayı gerekir: `; one call can carry several.

| Text | Cases |
|---|---|
| `bu projenin origin'i dışında bir depoya push (dış mesaj).` | Remote word, `--repo` value or configured remote was read and is not `origin`; both push addresses were read and differ; `origin` exists on one side only |
| `test dalına doğrudan push; yol dev -> test PR'ıdır.` | Every destination `test` of Push 5 |
| `push komutu kesin okunamadı (seçenek, dizin ya da -c anahtarı).` | Option not accepted or not readable (value that can split, missing quote end, `xargs`) or any other word the reader cannot judge; folder not literal; `-c` or `--config-env` key not accepted |
| `push hedefi çalışma anında oluşuyor, okunamadı (fail closed).` | Remote word or refspec built at run time or expanded by the shell |
| `push hedefi yapılandırmadan okunamadı (fail closed).` | Lookup failed or late; address empty, or equal on both sides but relative; a failed or late lookup on one side is this row, whatever the other side gave |
| `origin adresini değiştirme.` | `git remote` call that asks and has the word `origin` |
| `git remote: uzak depo adresini değiştirme.` | Any other `git remote` call that asks |
| `git yapılandırmasına yazma.` | `git config` write |
| `GitHub API yazma/silme çağrısı.` | `gh api`; without `-X`/`--method` followed by ` Okuma ise -X GET ekleyin.` |
| `-R ile adı verilen depoda PR birleştirme.` | `gh pr merge` with `-R`/`--repo` |

Every other existing text of the `git` and `gh` rules stays word for word unless a row names it, among them push to `main`, unknown branch, desk branch, force, delete, `:`, all branches, tags, `push.default` and a configured push to `main` or to several branches. A configured push or `@{push}` to `test` gets the `test` text.

States: none. A failed git lookup asks; success prints nothing.

## 5. Acceptance criteria
"No opinion" means exit 0 with no output. Case lists are in §7.

- [ ] AC-1 — (REQ-1) With a preload that makes `.company/` appear between the check and the `mkdir`: with a fresh lock in it the run prints exactly `tool-watch: busy` and sends 0 requests; without a lock it sends 1 request, prints the finding and leaves only `tool-watch.json`.
- [ ] AC-2 — (REQ-2) With the same preload creating a symlink to another folder, or a regular file: exit 0, no output, 0 requests, nothing written to the link target.
- [ ] AC-3 — (REQ-1) Smoke check (AC-1 and AC-2 prove the fix): 30 consecutive runs of `sh harness/test/tool-watch.sh` show no failed case other than two wall-clock cases, `Time: silent-path overhead at most 50 ms p95 over 50 runs` (150 ms when `CI` is set) and `Time: silent --session p95 within 150 ms`; the "two parallel runs" line is byte-identical to the base. Every run of every series is recorded, none dropped. The series recorded at b515d20 count while both are unchanged since: `git diff --quiet b515d20 HEAD -- harness/bin/tool-watch harness/test/tool-watch.sh` exits 0.
- [ ] AC-4 — (REQ-3) U+00AD, U+180E, U+FFF9, U+FFFA, U+FFFB, U+1D173 and U+1D17A in the summary, a key and a value are each printed as `\u{XXXX}`; none appears raw.
- [ ] AC-5 — (REQ-3, 4) A sweep over all code points except surrogates finds that the new class matches exactly the union of the old class and `\p{Cc}\p{Cf}\p{Zl}\p{Zp}`.
- [ ] AC-6 — (REQ-4) The value `a\nb\tc\rd` prints as `a\u{000A}b\u{0009}c\u{000D}d` on one line. Turkish letters, a combining accent, CJK, Arabic letters, U+00A0 and an emoji with U+FE0F in a value print unchanged.
- [ ] AC-7 — (REQ-5, 6) Every "hard-deny" path of §7.3 classifies as `hard-deny` on darwin and linux. With a signed active spec, a file-tool write to such a path is denied, a Bash writer asks in `default` and is refused in `auto`; `unlockKinds` reports the literal entry as `locked`.
- [ ] AC-8 — (REQ-5) Every "unchanged" path of §7.3 keeps its present class; `git -C <clone> status` and `cat <clone>/.git/HEAD` get no opinion.
- [ ] AC-9 — (REQ-7, 9, 12-15) Every "asks" command of §7.4 asks and every "refused" one is refused, in `default` and in `auto`. Each §4 text is asserted in full by at least one case, the API text with and without its hint. `git push origin test` and a bare push on `test` give the `test` text and none that names `main`; `git push origin main` the reverse.
- [ ] AC-10 — (REQ-8, 10, 13) Every "no opinion" command of §7.4 gets no opinion in both modes.
- [ ] AC-11 — (REQ-11) For `https://u:CANARY@example.invalid/x.git` as remote word and as configured remote, neither stdout nor stderr holds `CANARY`.
- [ ] AC-12 — (REQ-14, 15) `origin` missing on both sides of the comparison: no opinion; on the clone's side only, and on the project root's side only: ask. With a stub `git` on `PATH`: exit 128 from `remote get-url`, and a `remote get-url` that hangs, ask with the "yapılandırmadan okunamadı" text; with every call delayed 3 s, `git -C <clone> push origin feat/x` asks within 13 s. With `COMPANY_PR_CI` and `COMPANY_PR_BASE` unset and a stub `gh` on `PATH` that logs its arguments and answers green checks and base `test`, `gh pr merge 5; gh -R o/r pr merge 5` logs 4 calls: checks and base of 5, then both with `--repo=o/r`; the call asks.
- [ ] AC-13 — For each item, and for the delta, the test commit comes before the fix commit. In a detached worktree at the test commit every older case passes and every new case that changes behavior fails (`docs/kanit/0032-qa.md` lists the new cases that already pass there); at the fix commit all pass.
- [ ] AC-14 — `<base>` is the merge commit of 0031, or the later `dev` head once 0030 is merged. `git diff --numstat <base>..<head> -- harness/test` shows 0 removed lines in every row. `git diff --name-only <base>..<head>` lists only the `Unlocks:` paths, this spec and `docs/kanit/0032-*`. `harness/bin/check` (full) ends `CHECK GREEN (full)` on the head.
- [ ] AC-15 — `harness/README.md` carries the texts of §7.5; `grep -c 'Bilinen boşluk (spec 0031)' harness/README.md` is 1 at `<base>` (precondition) and 0 at the head.

## 6. Architecture and technology decision
No new dependency. Choices: notes §E. Not named there: 2 property class plus the tag range, not properties only · 3 any path segment `.git`, not a list of clones · 4 `origin` with the root's push URL, not the name only.

## 7. Data and API contract

### 7.1 Item 1: `harness/bin/tool-watch`
`EEXIST` from the `mkdirSync` in `prepDir()` is ignored (notes §A); any other error still refuses. The second `lstat`, the write check and the symlink checks stay and always run. Nothing else changes.

Added cases (CB-5 block): a preload (`env` option of `run()`) wraps `fs.mkdirSync` and first creates `.company` as a folder, a folder with a fresh lock, a symlink or a file.

### 7.2 Item 2: `harness/bin/desk/tabtab.js`
`ESC_RE` becomes `/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}\u{E0000}-\u{E007F}]/u`. The range stays: its unassigned characters are not `\p{Cf}` but are escaped today. New effect: soft hyphens and Arabic number signs (U+0600, U+06DD) show as escapes. Stored records do not change.

### 7.3 Item 3: `harness/policy.js`
Row 1 matches when the root-relative, case-folded path is under `approvals/` (unchanged) or has a segment equal to `.git`, for the written and the resolved path. Paths outside every root stay row 7. `gate.js` is unchanged.

| Expected | Paths (rows added to `MATRIX` in `policy-driver.js`) |
|---|---|
| hard-deny | `vendor/t/.git`, `vendor/t/.git/hooks/post-checkout`, `vendor/t/.git/config`, `vendor/t/.GIT/config`, `docs/t/.git/config`, `harness/t/.git/config`, `.claude/worktrees/w1/vendor/t/.git/config`, a file under a symlink in `src/` that points to a nested `.git` |
| unchanged | `src/.gitignore`, `src/.gitkeep` (code), `docs/.gitattributes` (free), `src/foo.git/config`, `src/git/config` (code), `.github/workflows/x.yml` (enforcement), `@T/out/t/.git/config` (outside) |

`guard.sh` gets the Bash cases of AC-7, 8. As at the root, a writer that only reads a nested `.git` file (`cp vendor/t/.git/HEAD /tmp/x`) asks too.

### 7.4 Item 4: `harness/guard.js`
All rules use `envelope`: they ask in every mode. `⏎` is a newline. All cases go into `guard.sh`.

**Reading the words.**
- A newline after an odd number of backslashes is removed with it, before the git and `gh` views are split and the `--no-verify` test. A command with a heredoc is read twice, joined before and after the body is dropped; an ask or refusal in either counts.
- One reader serves `git push`, `git config` and `git remote`: it drops redirects (`2>&1`, `2>/dev/null`, `> f`, `>f`, `&>f`, `< f`; also glued to a word, `main>f`, or without a target) and option values, honors `--`, and returns options and operands. A push's operands are the remote and the refspecs; every push rule (`specs`, `bare`, `byHead`, force, delete, desk branch) uses only this.
- In the git and `gh` views an unquoted `$(...)` or backtick pair is one run-time word; any other unquoted `&`, `(` or `)` outside a redirect is a word of its own, glued or not. An unquoted `&`, `)` or word starting with `#` ends the command; it is judged with and without the words after it; an ask in either counts.
- The content of `$(...)` and backticks, nested or in double quotes (not escaped or single-quoted), is judged by the `git` and `gh` rules as a command of its own at that point of the call, quotes kept, after heredoc bodies are dropped. Today's quote-less view stays.
- Where the quote-less view runs and the call holds `&` or `{`, its text is read again: an `&` between two non-blank characters belongs to its word, `${...}` is one word (S-33, S-34); braces nest, an unclosed `${` runs to the end. Both readings run; an ask in either counts. This reading only adds asks.
- A `<<` inside `((` ... `))` opens no heredoc (S-35). `((` and `$((` both count; without a closing `))` the rest of the text counts as inside.

**Push.**
1. Free options, exact spelling: `-v --verbose -q --quiet -n --dry-run --porcelain --progress --thin --atomic -u --set-upstream --force-if-includes -4 --ipv4 -6 --ipv6`, the `--no-` form of the long ones, and with a value `-o`, `--push-option`, `--repo`. Options that ask or are refused today stay so. Any other option asks, abbreviations included. In a short cluster `o` takes the rest of the word, else the next word.
2. Without a remote word the remote is the value of `--repo`, else git's order: `branch.<b>.pushRemote`, `remote.pushDefault`, `branch.<b>.remote`, the only configured remote, `origin`. A remote that is not exactly `origin`, or is built at run time, asks.
3. For `origin`, `git remote get-url --push --all origin` with the command's own `-C`, `--git-dir` and `--work-tree` must equal the output for the project root (`CLAUDE_PROJECT_DIR`, else the call's folder). Exit 2 (no such remote) on both sides: no opinion; on one side: ask. Different output, other exit code or timeout: ask. Skipped when folder and options are the project root's.
4. A `-C`, `--git-dir` or `--work-tree` value that is not literal asks. A `-c` or `--config-env` key other than `user.name`, `user.email`, `http.postBuffer` and `core.fsmonitor` asks (notes §G). `--exec-path=` and `--attr-source` (a value option) ask.
5. Destination `test` (refspec, `HEAD` or bare push on `test`, configured push, `@{push}` equal to `refs/remotes/origin/test`) asks, through a set only the push rules read (`PROTECTED` plus `test`). Names, `main` included, are compared without `refs/heads/` or `heads/`; the refspec `:` asks. A refspec built at run time (`$`, backtick, `{`) asks.
6. Lookups run as today (`qgit`: no hooks, no fsmonitor, 5 s each) under one 10 s deadline per guard call; on expiry the push asks. The `gh` lookups for PR merges change only for `-R`.

`guard.sh` gets `unset CLAUDE_PROJECT_DIR` before the first case. `<P>` = `git push origin main`, `<F>` = `git push origin feat/x`, `<A>` = `(( N = 1 << 4 ))`; push table only.

| Expected | Push commands (`R0` fixture, on `feat/x` unless named) |
|---|---|
| asks, on `main` | `git push origin` followed by `2>&1`, `2>/dev/null`, `> out.log`, `>\| log`, `HEAD 2>&1`, `-o ci.skip`, `& echo x`, `# x` · `git push -o ci.skip origin` |
| asks | every case of `docs/kanit/0032-delta-cases.md`, SHA-256 b1dc6904a9eb382ed9077a967ddbab9a7a08ba4efc49e4527e64475a9981d742 |
| no opinion | `git push` followed by `origin feat/x`, `-u origin feat/x`, `-u origin feat/x 2>&1 \| tail -3`, `"origin" feat/x`, `origin dev`, `origin HEAD:dev`, `origin feat/test`, `-o ci.skip origin feat/x`, `\⏎ origin feat/x` · `(<F> 2>&1)` · `git commit -m "$(cat <<'E'⏎<P>⏎E⏎)"` · bare push tracking `origin`, also `git push 2>&1 \| tail -3` · `git -C <linked worktree of R0> push origin feat/x` · `git fetch up` · `gh pr create --fill` · `gh pr merge 5` with base `test` and green checks · `bash -c 'cd "/x/R&D" && <F>'` · `<A>⏎<F>` |

**`git config` and `git remote`.** A `git config` call reads when it has a `--get*` action, `--list`, `-l` or the subcommand `get` or `list`, or exactly one operand with a dot in it and only scope, type, file or display options. Every other call writes and asks, unless the key is `user.name` or `user.email` and no `-f`/`--file` is given. Today's key rule stays, also for reads. `git remote set-url` asks; `add`, `rename`, `remove`, `rm` ask when an operand is `origin` or built at run time.

| Expected | Commands |
|---|---|
| asks | `git config` followed by `core.fsmonitor ./x`, `--global core.pager x`, `set core.pager x`, `--unset remote.origin.url`, `edit`, `-f x user.name y`, `"$K" v` · `git -C <clone> config filter.a.smudge x` · `git remote` followed by `set-url origin <other>`, `set-url --push up <other>`, `add origin <other>`, `rename up origin`, `remove origin` |
| no opinion | `git config` followed by `user.name x`, `--global user.email x@y`, `user.signingkey 2>/dev/null`, `--get remote.origin.url`, `--list --show-origin`, `get core.pager` · `git remote` followed by `-v`, `get-url origin`, `add up <other>` |

**`gh api`.** Flags may be separate, joined (`-fa=b`, `-XPOST`), with `=`, or after boolean `-i` (`-if a=b`). Values of `-H --header -q --jq -t --template -p --preview --hostname --cache` are skipped; `-i --include --paginate --silent --slurp --verbose --help` take none. Any other option asks. Quoted words lose their quotes.
1. Any method other than GET or HEAD, or one built at run time, asks.
2. No method and at least one of `-f`, `--raw-field`, `-F`, `--field`, `--input`: asks (implicit POST).
3. Explicit GET or HEAD only: no opinion, also with fields.
4. Endpoint `graphql` with fields and no method or POST: no opinion only when there is no `--input`, every field value is literal text, none starts with `@`, and none contains `mutation` in any case. Inside `$(...)`, `bash -c` or `eval` it always asks.

| Expected | Commands |
|---|---|
| asks | `ID="$(gh api -X DELETE repos/o/r/issues/1)"` · `gh api repos/o/r/issues -f title=x` · the same with `-F`, `--field`, `--raw-field`, `--field=title=x`, `-ftitle=x`, `-if title=x`, `--input b.json`, `--input=-` · with `-XPOST` · `--method=PATCH` · `-X "DELETE"` · `-X "$M"` · `-X GET -X POST` · `--unknown` · `gh api \⏎ -X DELETE repos/o/r` · `gh api graphql -f query='mutation{x}'` · `gh api graphql --input q.json` · `gh api graphql -F query=@q.graphql` · `bash -c "gh api repos/o/r/issues -f title=x"` |
| no opinion | `gh api` followed by `user`, `repos/o/r/pulls --paginate --jq '.[].number'`, `repos/o/r -H "Accept: application/json"`, `-i repos/o/r 2>&1`, `\⏎ repos/o/r`, `-X GET search/issues -f q=x`, `--method=GET repos/o/r/pulls -F per_page=100`, `graphql -f query='query($o:String!){user(login:$o){id}}' -f o=x`, `--jq length graphql -f query='{viewer{login}}'`, `repos/o/r --jq .name \| grep -F x` · `N=$(gh api repos/o/r/pulls --jq length)` · `gh issue create --title x -F b.md` |

**`gh` with `-R`.** All `gh` rules except `gh api` compare the words without `-R`/`--repo` and its value (separate, joined or with `=`), wherever it stands; the value is never the PR number. `gh pr merge` with the option always asks. Both PR lookups get `--repo=<value>` and are kept per PR and repository; red, running or unreported checks are refused as today. A missing or run-time value: no lookup, ask. A refusal outranks the ask. "Not yet reported" keeps today's test (empty list and workflows in the call's folder).

| Expected | Commands, checks green and base `test` unless named |
|---|---|
| asks | `gh <R> pr merge 5` and `gh pr <R> merge 5` with `<R>` = `-R o/r`, `-Ro/r`, `--repo o/r`, `--repo=o/r` · `gh pr merge` followed by `5 -R`, `5 -R o/r`, `-R o/r 5`, `5 -R "$X"` · `gh -R o/r` followed by `release create v1`, `repo delete x`, `secret set X`, `workflow run x`, `issue delete 5` · `gh workflow -R o/r run x` |
| refused | `gh -R o/r pr merge 5` and `gh pr merge 5 -R o/r`, one check red |
| no opinion | `gh -R o/r pr view 5` · `gh pr -R o/r checks 5` |

### 7.5 `harness/README.md`
1. Rows and list naming `.git`, `.git/**` as hard-deny: "her derinlikte".
2. Delete the bullet `Bilinen boşluk (spec 0031)`.
3. G-29: drop `.git` from the `.claude/WORKTREES/<x>/` example, keep `approvals`; add: bare repositories named `x.git/` and clones outside the workspace are not row 1.
4. G-31: `cd <iç klon> && git push origin ...` in one call is judged by the call's folder.
5. G-32: the clause on `pushurl`, `pushInsteadOf` and `url.*.insteadOf` becomes "projenin kendi `origin` adresi daha önce değiştirilmişse; `git send-pack`, `git subtree push`"; the clause on push words built at run time narrows to `git $X`; the rest stays word for word.
6. G-28: a line-end backslash no longer hides `git` and `gh` rules, only writers. G-38: these options now ask. G-39: the command-line half now asks; the repository half stays.
7. New row: the gaps of §8 marked (R); two crafted heredocs that hide a push in both readings (S-19); `$(...)` in an unquoted heredoc body (S-22).
8. G-40: both forms now ask. G-41: name `PUBLISH`, no line number. G-42 adds what now asks (S-33 to S-35, `-R` before the subcommand) and what stays open (list in `docs/kanit/0032-delta.md`).

## 8. Threat model and security
Enforcement layer (hooks). Open:
- Scripts and unrecognised writers (G-5, G-28), bare repositories, clones outside the workspace; §7.5 points 4, 5; `gh` aliases and extensions (G-24 class); O-2 to O-5 and S-36 as listed in `docs/kanit/0032-delta.md`; `GH_REPO` in the environment.
- (R) `gh api ... $ARGS` (words built at run time); `export GIT_DIR=` in an earlier segment; `gh pr create`, `gh issue create` with `-R <other repo>`; a quoted `|` or `;` inside `bash -c`, which cuts a `gh api` call before its flags.
- S-R6-01: variation selectors, U+034F and Hangul fillers stay raw (U+FE0F is in every emoji). Accepted, LOW.

## 9. Test and evidence plan
Quick: AC-1, 2 `tool-watch.sh`; AC-4 to 6 `tt-read.test.js`; AC-7, 8 `policy-driver.js`, `guard.sh`; AC-9 to 12 `guard.sh`. Full: AC-3 log in `docs/kanit/0032-qa.md`; AC-13 to 15 as written.
Probe: P-6, P-7 of `docs/kanit/0032-probe.md`.
The new signature restarts round counting: one new round each for qa-engineer, appsec and internal-auditor on the delta diff only, then quality-office.

## 10. Deployment and disaster recovery
Spec order: 0031, 0030, 0032, 0029; 0026 after.
- Hook edits: "Hook kaynağı güvenle nasıl değiştirilir" in `README.md`.
- Commits: per item, then the delta; `test(0032)` before `fix(0032)`; README last.
- Rollback per item (no data): revert its fix and test commits; item 3 also restores the README bullet of 0031, item 4 the gap texts of §7.5. The PR goes to the CEO.
- Hook damage: `git restore --source=HEAD -- harness/policy.js` (allowed in every mode); `guard.js`: file-tool write of the `HEAD` content.
- Merge: `CLAUDE.md` rule 4; appsec names the PR head. Then close the 0031 desk issues S-01, S-03.

## 11. Legal and compliance
None.

## 12. Task list (atomic)
Tests first: T-1 to T-4 items 1-4 · T-5 README · T-6 QA, appsec · T-7 delta.

## Work packets
Sequential, main checkout.

| Task | Read (sections / AC ids) | Files touched | Unit |
|---|---|---|---|
| P1: T-1, T-2 | §7.1, §7.2; AC-1-6, AC-13 | `harness/bin/tool-watch`, `harness/test/tool-watch.sh`, `harness/bin/desk/tabtab.js`, `harness/test/fixtures/desk/tt-read.test.js` | polyglot-engineer |
| P2: T-3, T-4, T-5; T-7 (last three files) | §4, §7.3-7.5, §8, §10; AC-7-13, AC-15 | `harness/policy.js`, `harness/test/policy-driver.js`, `harness/guard.js`, `harness/test/guard.sh`, `harness/README.md` | polyglot-engineer |
| P3: T-6 | §5, §8, §9 | `docs/kanit/0032-qa.md`, `docs/kanit/0032-appsec.md`, `docs/kanit/0032-folds.md`, `docs/kanit/0032-teslim.md` | qa-engineer, appsec |

## 13. Out of scope
- The two wall-clock cases of AC-3 can still fail under load; their thresholds do not change here.
- Following `cd` and `pushd` inside one call; the gaps marked (R) in §8.
- Invisible characters in `untrusted()` of `harness/bin/desk/common.js` and in `harness/bin/desk/local.js`.

## 14. Open questions and Spec critic findings
No open question. Visible choices (Type 1 rulings), confirmed by the signature:
- D-1: a push to the `origin` of another repository (`git -C showcase/agency-tower push origin ...`) asks: rule 4 frees only this project's `origin`.
- D-2: §7.4 `gh api` rule 4.
- D-3: `gh pr merge` with `-R` always asks.

Gate findings: `docs/kanit/0032-gates-r1.md`, `-r2.md`, `-r3.md`.

## Signature record (CEO only)
Approved by / on: <!-- informational; validity lives in the signature file under approvals/ -->

## Assumptions (for the end-of-job report)
- https and ssh forms of one repository count as different and ask.
- Commit text in `bash -c` or unquoted `$(...)` with `git push <word>` can ask, as `git rebase` text does.
- The new asks apply in every project that installs the guard.

