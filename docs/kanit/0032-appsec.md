Head: b515d20c25f1dd3de4d64201ab3ce76041c0c324
Open findings: 4

AppSec report: spec 0032, harness small fixes | Stop: B (code), gate round 2 after signature (re-check) | Base: 4e9719d | Round 1 head: 43133ef
Summary: CRITICAL 0 · HIGH 0 · MEDIUM 0 · LOW 3 · INFO 1
Verdict: PASS for the security gate. No CRITICAL, HIGH or MEDIUM finding is open, and S-30, S-31 and S-32 are closed. This is not a zero-finding report, so rule 4 exception 1 does not apply to the merge into `main`: the delivery changes `harness/`, where an open or accepted LOW or INFO still counts. That PR goes to the CEO.

Method: the three versions (base, 43133ef, b515d20) were extracted with `git archive` into scratch and fed synthetic hook JSON in throwaway repositories. No command under test was executed. "silent" means exit 0 with no output. ⏎ is a newline.

## Round 1 findings

| Finding | State | Evidence at b515d20 |
|---|---|---|
| S-30 [MEDIUM] shift read as a heredoc | Closed | All 12 "asks" cases of the fold ask in `default` and `auto` (base ASK, 43133ef silent). A narrow rest with another cause is S-35. |
| S-31 [MEDIUM] flat reading drops heredoc bodies | Closed | All 5 cases ask in both modes. The AC-10 commit heredoc and a normal heredoc followed by `git push origin feat/x` stay silent. |
| S-32 [LOW] unclosed `${` swallows the rest | Closed | Both cases ask in both modes. `echo ${X:-$(git push origin main)}` and its backtick form inside `bash -c`, silent at 43133ef, ask again. The fix has a side effect: S-33. |

## New findings

**S-33 [LOW] In the flat reading, a `${...}` with a blank or separator inside shifts the git subcommand**
- Place: `harness/guard.js:495`, reached from `:1013` and `:1022`.
- Cause: `${D:-a b}` is now split into two words. As the value of `-C`, `-c` or `--git-dir`, its second half is taken for the subcommand, so no rule runs.
- Reproduction, on `feat/x`. Base silent, 43133ef ASK, b515d20 silent, unless noted:
  - `bash -c 'git -C ${D:-$(pwd)} push origin main'` (the same with `eval "..."`)
  - `bash -c 'git -C "${D:-a b}" push origin main'` and the same with `reset --hard`
  - `bash -c 'git -C ${D:-$HOME/a b} push --force origin feat/x'`
  - `bash -c 'git --git-dir ${D:-a b} push origin main'`
  - `bash -c 'git -C ${X:-a&b} push origin main'`: base ASK, 43133ef ASK, b515d20 silent
- Not affected: the same commands outside `bash -c` or `eval`, and `${D}`, `${D:-.}` or `${D:-$HOME}` inside them.
- Severity: the impact is an unasked push to main or hard reset. The likelihood is low, because it needs `bash -c` or `eval`, a global option and a default value with a blank. Except for the `&` form, the base was silent too.

**S-34 [LOW] In the flat reading, a quoted `&` inside the value of a global git option hides the command (regression against base, missed in round 1)**
- Place: `harness/guard.js:575` (`&` becomes an end mark), with `:999-1005`. The quotes are already gone at `:607`.
- Reproduction. All base ASK, 43133ef silent, b515d20 silent:
  - `bash -c 'git -C "/x/R&D/app" push origin main'` (the same with `bash -c "... '...'"` and `eval`)
  - `bash -c 'git -C "/x/R&D/app" push --force origin feat/x'`
  - `bash -c 'git -C "/x/R&D/app" reset --hard'`
  - `bash -c 'git -C "/x/R&D/app" config core.hooksPath x'`
  - `bash -c 'git -c "a.b=c&d" push origin main'`
  - on `main`: `bash -c 'git -C "/x/R&D/app" push'`
- Not affected, all ask: the same command outside `bash -c`; `cd "/x/R&D/app" && git push origin main`; `gh api "repos/o/r/x?a=1&b=2" -X DELETE`; `-m "R&D"`; `push -o "a&b"`.
- Severity: the impact is as in S-33. The likelihood is low, because it needs a `&` in a folder name or `-c` value, inside `bash -c` or `eval`.
- README G-42 names quoted `|` and `;` for `gh api`, not this case.

**S-35 [LOW] A shift in `(( ... ))` still hides commands when a later line equals the shift operand**
- Place: `harness/guard.js:588` (a `<<` inside arithmetic still opens a heredoc) and `:562-570`.
- Reproduction, base silent, 43133ef silent, b515d20 silent:
  - `(( N = 1 << 4 ))⏎git push origin main⏎cat > f <<E⏎3⏎4⏎5⏎E`
  - `for ((i=1; i<1<<3; i++)); do echo $i; done⏎git push --force origin feat/x⏎cat > f <<E⏎3⏎E`
  - the same shape with `git reset --hard HEAD~1`, and with `git config core.hooksPath x`
- One constructed form is a regression against base (base ASK, b515d20 silent): `cat <<A; (( N = 1 << 4 ))⏎git push origin main⏎A⏎git push origin main⏎4`
- Not affected: `$((1<<4))`, quoted or not, and any such script inside `bash -c`. There the flat reading runs and asks.
- Severity: a line holding exactly the operand must follow the protected command, and the base has the same gap for every ordinary form.

**S-36 [INFO] Run time grows with the square of the number of unclosed `<<`**
- Place: `harness/guard.js:562-571`. Each unclosed `<<` scans to the end of the text, in each of up to four readings.
- Measured while a full check was running, so the times are too high rather than too low:

| `x <<4` lines | Size | Base | 43133ef | b515d20 |
|---|---|---|---|---|
| 500 | 3 KB | 0.07 s | 0.06 s | 0.09 s |
| 4,000 | 24 KB | 0.6 s | 0.5 s | 1.0 to 1.3 s |
| 8,000 | 48 KB | 1.5 s | 1.8 s | 9 to 13 s |
| 16,000 | 96 KB | 18 s | 9 s | 41 s |

- The engineer's figure of 1.2 s for 4,000 lines is confirmed. The base is quadratic too. Only a constructed input reaches these sizes.
- `.claude/settings.json` sets no timeout on this hook. What the host does when its default timeout passes was not verified.

**Smallest fixes (tried on a scratch copy only)**
- S-33 and S-34: after `:1022`, add one further reading under the same condition, when the call contains `&` or `{`. It uses `flatText(...)` with each `&` that has text on both sides replaced by `_`, and calls `shLex(..., true)` without `flat`. An added reading can only add asks.
- S-35: in `list`, remember the depth of an adjacent `((` and do not open a heredoc until it closes.
- With both changes, every S-33 to S-35 reproduction run against the copy asked. All S-30 to S-32 cases still asked and all no-opinion controls stayed silent. The full suites and the fuzz sets were not run against this trial.
- S-36 needs no change.

**Handling.** This was the last round for findings below HIGH, so no code commit for them lands now. S-33 to S-36 go into `docs/kanit/0032-folds.md` as residual risk. I recommend accepting them there, with the two fixes and a README gap row in a follow-up quick spec. Three LOWs do not pass the "more than 3 open LOWs" limit.

## Answers to the questions

**1. Closed?** Yes, see the table. The 19 reproductions ask in both modes; the controls are silent.

**2. New misses from the fix.**
- S-33 is the only miss the fix opens against 43133ef. S-34 and S-35 were already there at 43133ef.
- These forms all ask: several heredocs on one line with any one of them unclosed; `<<-` with tab and with spaces; CRLF; `$[1<<3]`; heredocs and shifts in nested `$(...)` and `"$(...)"`; an end word glued to `)` with quotes, `)`, `case`, `#` or a trailing backslash in the message.
- `${` in the flat reading next to the branch, the remote, a config key or value, a `remote` operand, a release name and `gh api` words: all ask. The remaining silent forms there, such as `git ${X:-a b} push`, `git push${IFS}origin main` and `${G:-git} push`, are run-time command words and are silent at base too.
- Comparison and fuzz sets against b515d20:

| Set | Cases | Result |
|---|---|---|
| Round 1 prefixes before and after the push, and inside `$(...)` | 795 | 0 missed; 18 refused by the known `"$?"`/glob rule, as at base |
| Round 1 `bash -c`, `eval`, after `$(date)` | 744 | 0 silent |
| Round 1 random combinations | 1,100 | 0 misses, 0 crashes, 0 new false asks |
| New: 22 shift and heredoc prefixes × 8 wrappings × 3 commands | 840 | 0 silent, 0 crashes |
| New: random mixes with shifts, 8 wrappings, 8 commands | 1,800 | 0 silent, 0 crashes |

**3. False asks.**
- Commit messages through `-F - <<'EOF'` or `"$(cat <<'EOF' ...)"`, with stray quotes, `${`, shifts or rule names in the text, followed by `git push origin feat/x`: silent. `gh pr create --body` with such a heredoc, and scripts written through a heredoc that contain shifts: silent.
- 684 ordinary cases: 4 ask where the base was silent. All 4 have a commit message that contains `git push origin main`. Three of them asked at 43133ef too.
- One side effect of S-31: if the call also has an unquoted `$(...)`, heredoc text such as "the git config rule" or "git push address read" asks. Base and 43133ef were silent. This errs on the safe side and is the result the fold chose, so it is not a finding.

**4. Run time.** See S-36. From the round 1 performance set, every input that was silent at 43133ef because of the lexer now asks or is refused. 5,000 nested `$(` or 1,000 nested `"$(` still end in a refusal (fail closed).

**5. Protected set and privacy.**
- `git diff -U0 4e9719d b515d20 -- harness/test` has 0 removed lines.
- The 9 changed harness files are exactly the 9 `Unlocks:` paths, with status `M` and unchanged modes. Nothing under `.github/workflows/`, `approvals/` or `.claude/settings.json` is in the diff.
- The pattern scan of all added lines (token formats, private keys, home paths, user name, common mail domains) had no hit.

## Carried over, from round 1 at 43133ef (the diff does not touch these parts)
- Ordinary push forms to another address, `main` or `test`, and `gh api` writes: no miss outside S-30 to S-32 was found then. S-34 corrects that for a quoted `&` inside `bash -c`.
- Credentials: none reached stdout or stderr; the new reason texts are fixed strings.
- Lookups: only `execFileSync("git"|"gh")` without a shell, with hooks and fsmonitor off; a hostile repository executed nothing. With a hanging `git`, every push still asked.
- `tool-watch` rejects a symlink or a file after `EEXIST`. The `ESC_RE` sweep lost no character. `policy.js` asks for Bash writes into a nested `.git`, and reads stay free.

## Seen on the way: outside the signed scope, not counted as open
- O-1: `gh -R o/r pr merge 5` and `gh -R o/r release create v1` are silent.
- O-2: `bash <<'E'` without any `$(`, `bash -o pipefail -c "..."` and `git submodule foreach '...'` are silent.
- O-3: `GIT_SSH_COMMAND="..." git push origin feat/x` is silent.
- O-4: if git lookups hang, `git commit` on `main` gets no opinion.
- O-5 (new): `bash -c 'git -C "a b" push origin main'` and `bash -c 'git -C "$(git rev-parse --show-toplevel)" push origin main'` are silent in all three versions. The second is an everyday form, so it belongs in the same desk issue as O-1.

## Not examined
- The full suites (`guard.sh`, `policy.sh`, `run.sh`, `check`), the AC-3 repeat runs and the AC-13 worktree runs: QA does these.
- The uncommitted change to `.claude/settings.json` in the main checkout. It is not part of this head.
- Dependencies: the diff adds none; no scan was run. No dynamic scan was run.
- Linux behaviour, `gh` lookups against a real pull request, and the host's hook timeout.

Accepted: none by this unit. S-33 to S-36 stay open until they are recorded in the folds file.

Scratch files: session scratchpad (`tri.js` with `s30.txt`, `flat.txt`, `m3.txt` to `m5.txt`; `fuzzr2.js`, `h_fuzz*.js`, `perf2.js`, `perf3.js`; `r2/` is the head, `r2t/` with `patch2.js` and `patch3.js` is the fix trial). No git worktree was created and no repository file was changed.
