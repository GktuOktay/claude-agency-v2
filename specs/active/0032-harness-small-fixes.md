# Spec 0032 — Harness small fixes (lock race, invisible characters, nested `.git`, external push and `gh api` writes)

- Status: Awaiting approval
- Tier: full · Lane 3.
- Source: `docs/kanit/0017-appsec.md` (S-R6-01); `docs/kanit/0031-appsec-pre.md` (S-01, S-03); flaky case "CB-5 two parallel runs" of `harness/test/tool-watch.sh`. Evidence: `docs/kanit/0032-notes.md`
- Previous spec: 0004, 0011, 0017, 0020, 0031
- Self-critique: done
- Unlocks: `harness/bin/tool-watch`, `harness/bin/desk/tabtab.js`, `harness/policy.js`, `harness/guard.js`, `harness/README.md`, `harness/test/tool-watch.sh`, `harness/test/fixtures/desk/tt-read.test.js`, `harness/test/policy-driver.js`, `harness/test/guard.sh`

## Summary
- **Problem:** one harness defect makes CI flaky; three are gaps that appsec recorded.
- **Item 1, product bug:** when two `tool-watch` runs start together, the loser of the `mkdir` race exits silently instead of printing `tool-watch: busy`.
- **Item 2:** `tt` read output escapes every control, format and separator character by Unicode property.
- **Item 3:** `.git` is hard-denied at any depth under the workspace root.
- **Item 4:** the guard asks before a push to anything but this project's `origin`, a direct push to `test`, a `gh api` call that writes without `-X`, a `git config` write and a change of the `origin` address.
- **Stays free:** `git push [-u] origin <branch>`, also with `2>&1 | tail` and from linked worktrees, `gh pr create`, reads with `gh api` and `git config`.
- **Risk:** items 3 and 4 edit live hooks; a broken file blocks the session (§10).

## 1. Intent
The CEO wants the small harness findings closed in one job: no CI failure by chance, and no planted git hook, push to another repository or GitHub write that he does not see. Normal work must not produce new questions. Not every known gap is closed.

## 2. Market summary (Product)
None: internal tooling.

## 3. Requirements (EARS)
- REQ-1 — When two lookup runs start together without a state folder, the system shall let one do the lookup and make the other report that it is busy.
- REQ-2 — If the state folder is a symlink or not a folder, the system shall refuse silently, also when it appeared during the run.
- REQ-3 — When desk text is printed, the system shall show every control, format and line or paragraph separator character as a visible escape.
- REQ-4 — The system shall keep escaping every character it escapes today, newline and tab included.
- REQ-5 — The system shall refuse a file-tool write to git metadata at any depth of the workspace, whatever spec is signed.
- REQ-6 — When a shell command writes to nested git metadata, the system shall treat it as it treats the root `.git` today.
- REQ-7 — When a push goes to anything other than this project's `origin`, the system shall ask the CEO.
- REQ-8 — While a push goes to this project's `origin` on a feature branch or `dev`, the system shall not ask because of its destination.
- REQ-9 — When a GitHub API call would write, the system shall ask the CEO, also when the command does not name the method.
- REQ-10 — While a GitHub API call only reads, the system shall not ask, except in the cases §7.4 names.
- REQ-11 — The system shall never print a remote URL in a question, because a URL can carry a credential.
- REQ-12 — When a push goes straight to the `test` branch, the system shall ask the CEO.
- REQ-13 — When a command writes a git setting other than the user's name or e-mail, or changes the address of `origin`, the system shall ask the CEO.
- REQ-14 — If the destination of a push cannot be read with certainty or in time, the system shall ask the CEO.

## 4. User experience
No screens. Guard texts, each after `CEO onayı gerekir: `:
- Other destination: `bu projenin origin'i dışında bir depoya push (dış mesaj).`
- Direct push to `test`: `test dalına doğrudan push; yol dev -> test PR'ıdır.`
- Option, folder or `-c` key not accepted: `push komutu kesin okunamadı (seçenek, dizin ya da -c anahtarı).`
- Address of `origin`: `origin adresini değiştirme.`
- API: the existing `GitHub API yazma/silme çağrısı.`, followed for a call without a method by ` Okuma ise -X GET ekleyin.`
- `git config` write and failed lookup: the existing texts.

States: empty, loading, unauthorized: none. Error: a failed git lookup asks (fail closed). Success: no output.

## 5. Acceptance criteria
"No opinion" means exit 0 with no output. Case lists are in §7.

- [ ] AC-1 — (REQ-1) With a preload that makes `.company/` appear between the check and the `mkdir`: with a fresh lock in it the run prints exactly `tool-watch: busy` and sends 0 requests; without a lock it sends 1 request, prints the finding and leaves only `tool-watch.json`.
- [ ] AC-2 — (REQ-2) With the same preload creating a symlink to another folder, or a regular file: exit 0, no output, 0 requests, nothing written to the link target.
- [ ] AC-3 — (REQ-1) Smoke check (AC-1 and AC-2 prove the fix): 30 consecutive runs of `sh harness/test/tool-watch.sh` end with 0 failures; the "two parallel runs" line is byte-identical to the base.
- [ ] AC-4 — (REQ-3) U+00AD, U+180E, U+FFF9, U+FFFA, U+FFFB, U+1D173 and U+1D17A in the summary, a key and a value are each printed as `\u{XXXX}`; none appears raw.
- [ ] AC-5 — (REQ-3, 4) A sweep over all code points except surrogates finds that the new class matches exactly the union of the old class and `\p{Cc}\p{Cf}\p{Zl}\p{Zp}`.
- [ ] AC-6 — (REQ-4) The value `a\nb\tc\rd` prints as `a\u{000A}b\u{0009}c\u{000D}d` on one line. Turkish letters, a combining accent, CJK, Arabic letters, U+00A0 and an emoji with U+FE0F in a value print unchanged.
- [ ] AC-7 — (REQ-5, 6) Every "hard-deny" path of §7.3 classifies as `hard-deny` on darwin and linux. With a signed active spec, a file-tool write to such a path is denied, a Bash writer asks in `default` and is refused in `auto`; `unlockKinds` reports the literal entry as `locked`.
- [ ] AC-8 — (REQ-5) Every "unchanged" path of §7.3 keeps its present class; `git -C <clone> status` and `cat <clone>/.git/HEAD` get no opinion.
- [ ] AC-9 — (REQ-7, 9, 12, 13, 14) Every "asks" command of §7.4 asks in `default` and in `auto`.
- [ ] AC-10 — (REQ-8, 10, 13) Every "no opinion" command of §7.4 gets no opinion in both modes.
- [ ] AC-11 — (REQ-11) For `https://u:CANARY@example.invalid/x.git` as remote word and as configured remote, neither stdout nor stderr holds `CANARY`.
- [ ] AC-12 — (REQ-14) `origin` missing on both sides of the comparison: no opinion; on the clone's side only, and on the project root's side only: ask. With a stub `git` on `PATH`: exit 128 from `remote get-url` asks; a `remote get-url` that hangs asks; with every call delayed 3 s, `git -C <clone> push origin feat/x` asks within 13 s.
- [ ] AC-13 — For each item the test commit comes before the fix commit. In a detached worktree at the test commit every older case passes and every new case that changes behavior fails (`docs/kanit/0032-qa.md` lists the new cases that already pass there); at the fix commit all pass.
- [ ] AC-14 — `<base>` is the merge commit of 0031, or the later `dev` head once 0030 is merged. `git diff --numstat <base>..<head> -- harness/test` shows 0 removed lines in every row. `git diff --name-only <base>..<head>` lists only the `Unlocks:` paths, `specs/active/0032-harness-small-fixes.md` and `docs/kanit/0032-*`. `harness/bin/check` (full) ends `CHECK GREEN (full)` on the head.
- [ ] AC-15 — `harness/README.md` carries the texts of §7.5; `grep -c 'Bilinen boşluk (spec 0031)' harness/README.md` is 1 at `<base>` (precondition) and 0 at the head.

## 6. Architecture and technology decision
No new dependency. Rejected options with reasons: notes §E.

| Item | Choice | Main alternative rejected |
|---|---|---|
| 1 | Product fix in `prepDir()` | Editing the test: forbidden, and the test is right |
| 2 | Property class plus the tag range | Properties only: loses unassigned tag characters |
| 3 | Any path segment `.git` is row 1 | A list of known clones: the next one is open again |
| 4 push | Remote must be `origin` with the root's push URL | Name only: misses `-C <clone>` |
| 4 API | Parse flags; implicit POST asks | Every `gh api` asks: breaks reads |
| 4 `test` | Push-only set | `test` in `PROTECTED`: every `dev` -> `test` PR merge asks (line 700) |

### When does the guard ask about a push?
```mermaid
flowchart TD
  A[git push] --> O{Words, options, folder readable?}
  O -->|no| Q[/Ask the CEO/]
  O -->|yes| D{Remote is origin?}
  D -->|no| Q
  D -->|yes| E{Same push URL as project root?}
  E -->|no or lookup failed| Q
  E -->|yes| F[Branch rules]
```
Description and text equivalent: unreadable word, option or folder: ask → remote is not `origin`: ask → URL differs or cannot be read: ask → otherwise the branch rules decide.

## 7. Data and API contract

### 7.1 Item 1: `harness/bin/tool-watch`
Contract (cause: notes §A): `EEXIST` from the `mkdirSync` in `prepDir()` (line 213) is ignored; any other error still refuses. The second `lstat`, the write check and the symlink checks (lines 215-218) stay and run in every case. Nothing else in the file changes.

Added cases (CB-5 block, after `s9.close();`): a preload file, used through the `env` option of `run()`, wraps `fs.mkdirSync` and creates `.company` first, by mode as a folder, a folder with a fresh lock, a symlink or a regular file.

### 7.2 Item 2: `harness/bin/desk/tabtab.js`
`ESC_RE` becomes `/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}\u{E0000}-\u{E007F}]/u`.
- The explicit range stays: its unassigned characters are not `\p{Cf}` but are escaped today. The proof is AC-5 (independent count: AppSec S-11).
- New visible effect: soft hyphens and Arabic number signs (U+0600, U+06DD) show as escapes. Stored records do not change.

Added cases: one block after the S-R5-01 block of `tt-read.test.js`. The sweep compares the literal in the source file with a copy of the old one.

### 7.3 Item 3: `harness/policy.js`
Row 1 matches when the root-relative, case-folded path is under `approvals/` (unchanged) or has any segment equal to `.git`. The rule applies to the written and the resolved path. Paths outside every root stay row 7. `gate.js` needs no change: it uses `decide`.

| Expected | Paths (rows added to `MATRIX` in `policy-driver.js`) |
|---|---|
| hard-deny | `vendor/t/.git`, `vendor/t/.git/hooks/post-checkout`, `vendor/t/.git/config`, `vendor/t/.GIT/config`, `docs/t/.git/config`, `harness/t/.git/config`, `.claude/worktrees/w1/vendor/t/.git/config`, a file under a symlink in `src/` that points to a nested `.git` |
| unchanged | `src/.gitignore`, `src/.gitkeep` (code), `docs/.gitattributes` (free), `src/foo.git/config`, `src/git/config` (code), `.github/workflows/x.yml` (enforcement), `@T/out/t/.git/config` (outside) |

`guard.sh` gets the Bash cases of AC-7 and AC-8. As at the root today, a writer that only reads a nested `.git` file (`cp vendor/t/.git/HEAD /tmp/x`) also asks.

### 7.4 Item 4: `harness/guard.js`
All rules use `envelope`, so they ask in every mode. `⏎` is a newline.

**Reading the words.**
- A newline after an odd number of backslashes is removed together with the last one, before the git and `gh` views are split (line 54) and before the `--no-verify` test (line 527). A command with a heredoc is read twice, joined before and joined after the body is dropped; an ask or refusal in either reading counts.
- One reader serves `git push`, `git config` and `git remote`: it drops redirects (`2>&1`, `2>/dev/null`, `> f`, `>f`, `&>f`, `< f`), also glued to a word (`main>f`) or without a target, and option values, honors `--`, and returns options and operands. For a push the operands are the remote and the refspecs; every push rule (`specs`, `bare`, `byHead`, force, delete, desk branch) uses only this result.
- In the git and `gh` views an unquoted `$(...)` or backtick pair is one run-time word; any other unquoted `&`, `(` or `)` outside a redirect is a word of its own, also when glued. An unquoted `&`, `)` or word starting with `#` ends the command; it is judged with and without the words after it; an ask in either counts.
- The content of `$(...)` and backticks, also nested or in double quotes (not escaped or single-quoted), is judged by the `git` and `gh` rules as a command of its own at that point of the call, quotes kept, after heredoc bodies are dropped. Today's quote-less view stays.

**Push.**
1. Free options, exact spelling: `-v --verbose -q --quiet -n --dry-run --porcelain --progress --thin --atomic -u --set-upstream --force-if-includes -4 --ipv4 -6 --ipv6`, the `--no-` form of the long ones, and with a value `-o`, `--push-option`, `--repo`. Options that ask or are refused today stay so. Any other option asks, abbreviations included. In a short cluster `o` takes the rest of the word, else the next word, as its value.
2. Without a remote word the remote is the value of `--repo`, else git's order: `branch.<b>.pushRemote`, `remote.pushDefault`, `branch.<b>.remote`, the only configured remote, `origin`. A remote that is not exactly `origin`, or is built at run time, asks.
3. For `origin`, `git remote get-url --push --all origin` with the command's own `-C`, `--git-dir` and `--work-tree` must equal the output for the project root (`CLAUDE_PROJECT_DIR`, else the call's folder). Exit 2 (no such remote) on both sides: no opinion; on one side: ask. Different output, any other exit code or a timeout: ask. Skipped when folder and options are those of the project root.
4. A `-C`, `--git-dir` or `--work-tree` value that is not literal asks. A `-c` or `--config-env` key other than `user.name`, `user.email`, `http.postBuffer` and `core.fsmonitor` asks (notes §G). `--exec-path=` and `--attr-source` (a value option) ask.
5. Destination `test` (refspec, `HEAD` or bare push on `test`, configured push, `@{push}` equal to `refs/remotes/origin/test`) asks, through a set only the push rules read: `PROTECTED` plus `test`. Names, `main` included, are compared after `refs/heads/` or `heads/` is dropped; the refspec `:` asks. A refspec built at run time (`$`, backtick, `{`) asks.
6. Lookups run as today (`qgit`: no hooks, no fsmonitor, 5 s each) and share one 10 s deadline per guard call; on expiry the push asks. The `gh` lookups for PR merges are unchanged.

`guard.sh` gets one added line, `unset CLAUDE_PROJECT_DIR`, before the first case.

| Expected | Push commands (added to `guard.sh`, `R0` fixture, on `feat/x` unless named) |
|---|---|
| asks, on `main` | `git push origin` followed by `2>&1`, `2>/dev/null`, `> out.log`, `>\| log`, `HEAD 2>&1`, `-o ci.skip`, `& echo x`, `# x` · `git push -o ci.skip origin` |
| asks | `git push origin` followed by `\⏎ main`, `main&`, `main>log`, `main</dev/null`, `heads/main`, `feat/x:heads/main`, `:`, `test`, `heads/test`, `HEAD:refs/heads/test`, `{feat/x,main}`, `"$(git branch --show-current)"` · `B=main; git push origin "$B"` · `(cd . && git push origin main)` · `(git push origin main)` · `OUT="$(git push origin main 2>&1)"` · `echo "$(git push origin "main")"` · `foo \\⏎git push origin main` · `git checkout main && git merge feat/x && git push origin 2>&1` · `cat <<E \⏎\| git push origin main⏎x⏎E` · `git push <URL> feat/x`, with `<URL>` = `https://example.invalid/x.git`, `git@example.invalid:x.git`, `../other` or `up` · `git push` followed by `\⏎ <URL> feat/x`, `--repo=<URL>`, `--rep=<URL>`, `--repo up`, `-o ci.skip up feat/x`, `-uo origin <URL> feat/x`, `--recurse-submodules=on-demand origin feat/x`, `"$R" feat/x` · bare push with `branch.feat/x.pushRemote`, `remote.pushDefault` or `branch.feat/x.remote` set to `up` · `git -c <key>=<other> push origin feat/x` for `remote.origin.url`, `remote.origin.pushurl`, `url.<other>.pushInsteadOf`, `core.sshCommand` · `git -C <clone with another origin> push origin feat/x` · the same push with the call's folder in that clone (`CLAUDE_PROJECT_DIR` = `R0`) · `git -C "$D" push origin feat/x`, also with `--git-dir="$D"` and `--work-tree="$D"` · `bash -c "git push <URL> feat/x"` · bare push on `test` |
| no opinion | `git push` followed by `origin feat/x`, `-u origin feat/x`, `-u origin feat/x 2>&1 \| tail -3`, `"origin" feat/x`, `origin dev`, `origin HEAD:dev`, `origin feat/test`, `-o ci.skip origin feat/x`, `\⏎ origin feat/x` · `(git push origin feat/x 2>&1)` · `git commit -m "$(cat <<'E'⏎git push origin main⏎E⏎)"` · bare push tracking `origin`, also `git push 2>&1 \| tail -3` · `git -C <linked worktree of R0> push origin feat/x` · `git fetch up` · `gh pr create --fill` · `gh pr merge 5` with base `test` and green checks |

**`git config` and `git remote`.** A `git config` call reads when it has a `--get*` action, `--list`, `-l` or the subcommand `get` or `list`, or when it has exactly one operand, with a dot in it, and only scope, type, file or display options. Every other call writes and asks, unless the key is `user.name` or `user.email` and no `-f`/`--file` is given. Today's key rule (line 687) stays, also for reads. `git remote set-url` asks; `add`, `rename`, `remove` and `rm` ask when an operand is `origin` or built at run time.

| Expected | Commands (added to `guard.sh`) |
|---|---|
| asks | `git config` followed by `core.fsmonitor ./x`, `--global core.pager x`, `set core.pager x`, `--unset remote.origin.url`, `edit`, `-f x user.name y`, `"$K" v` · `git -C <clone> config filter.a.smudge x` · `git remote` followed by `set-url origin <other>`, `set-url --push up <other>`, `add origin <other>`, `rename up origin`, `remove origin` |
| no opinion | `git config` followed by `user.name x`, `--global user.email x@y`, `user.signingkey 2>/dev/null`, `--get remote.origin.url`, `--list --show-origin`, `get core.pager` · `git remote` followed by `-v`, `get-url origin`, `add up <other>` |

**`gh api`.** Flags may be separate, joined (`-fa=b`, `-XPOST`), with `=`, or after the boolean `-i` (`-if a=b`). Values of `-H --header -q --jq -t --template -p --preview --hostname --cache` are skipped; `-i --include --paginate --silent --slurp --verbose --help` take none. Any other option asks. Quoted words are read without their quotes.
1. Any method other than GET or HEAD, or one built at run time, asks.
2. No method and at least one of `-f`, `--raw-field`, `-F`, `--field`, `--input`: asks (implicit POST).
3. Explicit GET or HEAD only: no opinion, also with fields.
4. Endpoint `graphql` with fields and no method or POST: no opinion only when there is no `--input`, every field value is literal text, none starts with `@`, and none contains `mutation` in any case. Inside `$(...)`, `bash -c` or `eval` it always asks.

| Expected | `gh api` commands (added to `guard.sh`) |
|---|---|
| asks | `ID="$(gh api -X DELETE repos/o/r/issues/1)"` · `gh api repos/o/r/issues -f title=x` · the same with `-F`, `--field`, `--raw-field`, `--field=title=x`, `-ftitle=x`, `-if title=x`, `--input b.json`, `--input=-` · with `-XPOST` · `--method=PATCH` · `-X "DELETE"` · `-X "$M"` · `-X GET -X POST` · `--unknown` · `gh api \⏎ -X DELETE repos/o/r` · `gh api graphql -f query='mutation{x}'` · `gh api graphql --input q.json` · `gh api graphql -F query=@q.graphql` · `bash -c "gh api repos/o/r/issues -f title=x"` |
| no opinion | `gh api` followed by `user`, `repos/o/r/pulls --paginate --jq '.[].number'`, `repos/o/r -H "Accept: application/json"`, `-i repos/o/r 2>&1`, `\⏎ repos/o/r`, `-X GET search/issues -f q=x`, `--method=GET repos/o/r/pulls -F per_page=100`, `graphql -f query='query($o:String!){user(login:$o){id}}' -f o=x`, `--jq length graphql -f query='{viewer{login}}'`, `repos/o/r --jq .name \| grep -F x` · `N=$(gh api repos/o/r/pulls --jq length)` · `gh issue create --title x -F b.md` |

### 7.5 `harness/README.md`
1. Rows and list that name `.git`, `.git/**` as hard-deny (lines 33, 73): say "her derinlikte".
2. Delete the bullet `Bilinen boşluk (spec 0031)` (line 340).
3. G-29: remove `.git` from the `.claude/WORKTREES/<x>/` example; `approvals` stays. Add: bare repositories named `x.git/` and clones outside the workspace are not row 1.
4. G-31: `cd <iç klon> && git push origin ...` in one call is judged by the call's folder.
5. G-32: replace the clause on `pushurl`, `pushInsteadOf` and `url.*.insteadOf` with "projenin kendi `origin` adresi daha önce değiştirilmişse; `git send-pack`, `git subtree push`"; narrow the clause on push words built at run time to `git $X`. Every other clause stays word for word.
6. G-28: a line-end backslash no longer hides `git` and `gh` rules; for writers it still does. G-38: these options now ask. G-39: the command-line half now asks; the repository-configuration half stays.
7. New row: the gaps of §8 marked (R); two crafted heredocs that hide a push in both readings (S-19); `$(...)` in an unquoted heredoc body (S-22).

## 8. Threat model and security
Sensitive area: enforcement layer (hooks).
- **Planted hook or program.** Closed for file tools, recognised Bash writers and `git config`. Still open: scripts and unrecognised writers (G-5, G-28), bare repositories, clones outside the workspace.
- **Code sent elsewhere.** Closed for visible words, configured defaults, `-C <clone>` and `-c`. Still open: §7.5 points 4 and 5.
- **GitHub write without a method.** Closed; `gh` aliases and extensions stay unseen (G-24 class).
- **Named gaps (R):** `gh api ... $ARGS` (words built at run time); `export GIT_DIR=` in an earlier segment; `gh pr create` and `gh issue create` with `-R <other repo>`; a quoted `|` or `;` inside `bash -c`, which cuts a `gh api` call before its flags.
- **Hidden text to a model (S-R6-01).** Variation selectors, U+034F and Hangul fillers stay raw (U+FE0F is in every emoji). Accepted, LOW.

## 9. Test and evidence plan
| Criterion | Test | Profile |
|---|---|---|
| AC-1, 2 | CB-5 cases, `tool-watch.sh` | quick |
| AC-3 | 30 runs, log in `docs/kanit/0032-qa.md` | full |
| AC-4 to 6 | new block, `tt-read.test.js` | quick |
| AC-7, 8 | `MATRIX`, `decide`, `unlockKinds` cases in `policy-driver.js`; `guard.sh` | quick |
| AC-9 to 12 | new cases, `guard.sh` | quick |
| AC-13 | detached worktree at each test commit | full |
| AC-14, 15 | commands in the criterion; `harness/bin/check` | full |

Probe facts used (`docs/kanit/0032-probe.md`): exit 2 for a missing remote (P-6), key spelling (P-7).

## 10. Deployment and disaster recovery
Order between specs (one active spec at a time): **0031, 0030, 0032, 0029**; 0026 after 0032. Line references are refreshed on the new base (notes §F).

- Hook edits follow "Hook kaynağı güvenle nasıl değiştirilir" in `harness/README.md`.
- Commits: per item, first `test(0032): ...`, then `fix(0032): ...`; README texts in the last commit.
- **Rollback per item** (no data migration): revert its fix commit; item 3 also restores the README bullet of 0031, item 4 also the gap texts of §7.5. Its test commit is reverted too, so the rollback PR goes to the CEO.
- Uncommitted hook damage: `git restore --source=HEAD -- harness/policy.js` (allowed in every mode); for `guard.js` a file-tool write of the `HEAD` content.
- Merge: `CLAUDE.md` rule 4, exception 1 can apply; appsec must name the PR head.
- After the merge: close the two desk issues that 0031 opened for S-01 and S-03.

## 11. Legal and compliance
None: no personal data, no new license.

## 12. Task list (atomic)
In this order, tests before each fix: T-1 to T-4 items 1 to 4 · T-5 README texts · T-6 QA and appsec on the same head.

## Work packets
Sequential in the main checkout.

| Task | Read (sections / AC ids) | Files touched | Unit |
|---|---|---|---|
| P1: T-1, T-2 | §7.1, §7.2; AC-1-6, AC-13 | `harness/bin/tool-watch`, `harness/test/tool-watch.sh`, `harness/bin/desk/tabtab.js`, `harness/test/fixtures/desk/tt-read.test.js` | polyglot-engineer |
| P2: T-3, T-4, T-5 | §4, §7.3-7.5, §8, §10; AC-7-13, AC-15 | `harness/policy.js`, `harness/test/policy-driver.js`, `harness/guard.js`, `harness/test/guard.sh`, `harness/README.md` | polyglot-engineer |
| P3: T-6 | §5, §8, §9 | `docs/kanit/0032-qa.md`, `docs/kanit/0032-appsec.md`, `docs/kanit/0032-folds.md`, `docs/kanit/0032-teslim.md` | qa-engineer, appsec |

## 13. Out of scope
- Following `cd` and `pushd` inside one call; the gaps marked (R) in §8.
- Invisible characters in `untrusted()` of `harness/bin/desk/common.js` and in `harness/bin/desk/local.js`.

## 14. Open questions and Spec critic findings
No open question. Two visible choices, by ruling (Type 1); the signature confirms them:
- D-1: a push to the `origin` of another repository (`git -C showcase/agency-tower push origin ...`) asks: `CLAUDE.md` rule 4 frees only this project's `origin`.
- D-2: a read-only GraphQL call asks when the guard cannot see its text (file, run-time word, `$(...)`).

Gate findings: `docs/kanit/0032-gates-r1.md`, `-r2.md`, `-r3.md`.

---
## Signature record (CEO only)
Approved by / on: <!-- recorded under approvals/ by harness/approval.js; this line is informational, validity lives in the signature file -->

## Assumptions (for the end-of-job report)
- Two clones of one repository with different URL forms (https, ssh) count as different and ask.
- Commit text in `bash -c` or unquoted `$(...)` with `git push <word>` can ask, as `git rebase` text does today.
- The new asks apply in every project that installs the guard.

## Scorecard (end of job)
| Measure | Value |
|---|---|
| Spec revisions | |
| Fix rounds | |
| Findings: real / noise / deferred | |
| Regressions | |
| Escaped defects | |
| Tokens used | |
