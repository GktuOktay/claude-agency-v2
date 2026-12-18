# 0034 gate reports, round 2

## spec-critic

Spec critique: specs/draft/0034-guard-followups.md  Round: 2 (re-check, last)
Verdict: READY FOR SIGNATURE. C-1, H-1, H-2, H-3 and M-1 to M-8 are closed. I found no CRITICAL, HIGH or MEDIUM issue, and no contradiction between the folds. Two LOW and one INFO below can go into the text as one-line edits; none needs another gate round. Nothing was run; the checks below are by reading.

Findings closed
| Finding | Status | Evidence |
|---|---|---|
| C-1 | closed | `guard.sh:1700` (`A@@gh pr merge 5 -R`) and `:1702` (`A@@gh pr merge 5 -t -R`) sit in the group `r3 gh -R cluster, one check red` (header at `:1689`), under base `test` and red CI. AC-9 allows exactly these two rows to change to `D@@`. AC-10 counts them as new cases of item 2, so they fail at that item's test commit and pass at its fix commit. AC-11 asks for exactly 2 removed lines, §10 sends the PR to the CEO, §13.6 and the Summary agree. `grep -c '^t "'` is 275 at base, so AC-9's count holds. Row `:1701` (`-R "$X"`) stays `A`, matching AC-2's "still asks". |
| H-1 | closed | §7.3 now reads the script exactly with `shLex` (nesting at most 3), keeps the flat reading and retries no word. By trace, every AC-6 ask row is caught by the exact read and every no-opinion row stays quiet. The replacement row `git -C $(dirname "$f") log --grep "add tag"` is quiet today. Ruling N-1 is right: `git -C $(dirname "$f") commit` asks today through `dirUnknown` at `guard.js:967`. |
| H-2 | closed | §7.2 Deadline, REQ-5 and AC-4 (b) (check lookup killed, base known: asks) and (c) (exits at once: no opinion). This matches `guard.js:1018-1024`. |
| H-3 | closed | §7.2 Forms, REQ-4 and AC-3: the `github.com` PR URL is looked up and refused on red, `o:b` keeps today's behavior, and overrides are read before the form check. This matches the order of `prChecks` and `prBase` at `:1018` and `:1022`. |
| M-1 | closed | §7.1 now decides by the character after the `)` that pairs with the second `(`. I traced the AC-1 rows including `(true))` and `(((cat) <<\E…`; each lands on the stated read, using the second read where needed. |
| M-2 | closed | AC-4 (a) uses call counts, with only a wide 40 s bound on elapsed time. The §9 "slower, not wrong" sentence is gone. |
| M-3 | closed | `gh` has its own 10 s deadline. R-1 in the fold table is correct about `guard.js:795` and `:946`. |
| M-4 | closed | AC-10 is stated per item, at its test commit. |
| M-5 | closed | REQ-13, AC-13, Unlocks (`.github/workflows/check.yml`), P0 and §10 agree. `check.yml:20` is `    timeout-minutes: 10`, so AC-13's one removed line and one added line is exact. |
| M-6 | closed | §7.2 Subcommand repeats, and the PR argument is the first operand after `merge`. `gh pr list --search merge` stays quiet because `list` is found first. Base rows `1650-1653`, `1665`, `1684-1687` and `1698-1699` are consistent. |
| M-7 | closed | §7.3 records the heredoc or `<<<` text on the segment, and the body is data when the shell has an operand. AC-7 has ask rows and the no-opinion row `bash script.sh <<'E'`. Base `:1392` already asks and is consistent. |
| M-8 | closed | REQ-12 and the AC-7 rows with the `dış mesaj` text. The text exists at `guard.js:823`. |

I also confirmed the fold-table claim that `gh pr merge 5 -R $(echo o/r)` is refused today. `opaque` is true because of `$(` (`guard.js:783`), so the flat read at `:1067-1068` gives `-R echo`, which is a literal value, so the lookup runs and red CI refuses. AC-2 keeping it is not a contradiction, and `-R "$X"` still asks.

L-1 to L-7 and I-1 were folded or answered in the table. I found nothing wrong with them, and I did not re-derive them.

New findings
| # | Sev | Section | Finding | Replacement text | Type |
|---|---|---|---|---|---|
| N-1 | LOW | REQ-4 vs §7.2 and AC-3 | REQ-4 only says an out-of-form repository or PR URL is not looked up and asks. §7.2 and AC-3 also make an in-form `github.com` PR URL ask when green, which is a new ask. An engineer who reads only §3 could code it as no opinion. | Append to REQ-4: "A PR URL of the `github.com` form is looked up, refused on red CI, and otherwise asks." | fixable |
| N-2 | LOW | AC-11 | "this spec" is ambiguous. Signing moves the file from `specs/draft/` to `specs/active/`, so `--name-only` lists two paths. | "...the `Unlocks:` paths, this spec's file (under `specs/draft/` or `specs/active/`) and `docs/kanit/0034-*`." | fixable |
| N-3 | INFO | Header line 6, §14 | "re-check has not run" and "a re-check follows before signature" will be stale after this round. | Set to "re-check round 2: no open finding; N-1 and N-2 folded". | fixable |

Could not check
- Nothing was executed: no `guard.sh` run, no `gh` or `git` stubs, no CI. Every "ask", "refuse" and "no opinion" trace is by reading `guard.js` and `guard.sh`.
- The 25 KB size cap. By a line-length count the file is about 20 to 22 KB (14 lines of 400-799 characters, 3 of 800-1299, none longer). I could not get a byte count, so the margin is estimated.
- The host's hook timeout. One guard call can now use up to about 10 s for `gh` plus 10 s for `git`. AC-4 only bounds it at 40 s, and the earlier critic also found no hook timeout set in `.claude/settings.json`. If the host cuts hooks earlier than about 20 s, a slow case could be cut by the host rather than ask. This is a risk of the design, not a defect in the text.
- Real `gh` behavior for an option before the group, `-R -t x`, and an empty `GH_REPO`.
- The second read's quiet cases (`guard.sh:1383`, `:1384`, `:1571`, `:1592`, `:1593`) are taken from the fold table (R-2); I did not trace them again.

## appsec

AppSec report: spec 0034 | Stop: A (pre-signature, round 2, last) | Base: f7d9391 (`harness/guard.js`, no uncommitted change)
Summary: CRITICAL 0 · HIGH 0 · MEDIUM 2 · LOW 3 · INFO 1 (new findings)
Verdict: PASS for the gate (nothing HIGH+), but **not ready for signature as written**. Fold S-56 and S-57 first. S-58 to S-61 are cheap and fit the same edit. No third round is needed: the main session can compare the text with this report. If S-56 or S-57 is not folded, it goes to the CEO as an open MEDIUM.

## 1. S-44 to S-55
- **Closed:** S-44, S-45, S-46, S-48, S-49, S-51, S-52, S-54, S-55.
- **Closed with a remainder:**
  - S-47: the PR argument rule has a new hole (S-59).
  - S-50: the most common option spelling is missing (S-57).
  - S-53: the rule counts assignments that were never exported (S-60).
- **Does a rule still turn an ask or refusal into silence?** Yes, two:
  - S-56: ask to silence.
  - S-59: refusal to possible silence.
- The refusal-to-ask changes are declared in §13.9, except S-60.

## New findings

**S-56 [MEDIUM] The exact read lets a branch switch inside a script silence a later push from `main`**
- Place: §7.3 "Exact read": "judged where it stands, like `$(...)` content". In `guard.js` (`judgeList`) a branch switch inside `$(...)` carries on to the words after it.
- Run today, on branch `main`:

| Command | Today |
|---|---|
| `git submodule foreach 'git checkout dev' && git push` | ask |
| `bash -c 'cd ../other && git checkout dev' && git push` | ask |
| `x=$(cd ../other && git checkout dev); git push` (the behaviour §7.3 copies) | silent |
| `git submodule foreach git checkout dev && git push` | silent (existing hole) |

- Impact: the first two become silent under §7.3. The switch happens in another repository, and the outer push still goes to `main`. The head result is from reading; no patch was run.
- In §7.3, replace "the result is judged where it stands, like `$(...)` content, nested at most 3 levels (deeper: flat only)." with: "the result is judged where it stands, nested at most 3 levels (deeper: flat only). A branch switch in a script text, or in an unquoted `foreach` command, ends with it: later words are judged with the branch state from before it."
- `$(...)` itself must keep carrying the switch (`guard.sh:1363`).
- Add to AC-7: "On `main`, ask: `git submodule foreach 'git checkout dev' && git push` · the same without quotes · `bash -c 'cd ../o && git checkout dev' && git push`."

**S-57 [MEDIUM] `bash -euo pipefail -c '...'` is not covered**
- Place: §7.3 "Shell word". Values are skipped only after `-o +o -O +O --rcfile --init-file`. `-euo` is none of these, so `pipefail` counts as an operand and the script is never read.
- Silent today with `git push origin main` inside: `bash -euo pipefail -c "..."`, `bash -eo pipefail -c '...'` and `bash -euo pipefail <<'E'`. I ran the `-euo` forms with `echo` bodies in bash 3.2 and they execute.
- MEDIUM for the same reason as S-44: it is an ordinary spelling, more common than `-eu -o pipefail`, which is in AC-7.
- In §7.3, replace "and the values of `-o +o -O +O --rcfile --init-file`" with: "and the values of `--rcfile`, `--init-file` and any short cluster ending in `o` or `O` (`-o`, `+O`, `-euo`); the same words are no operand for a heredoc".
- Add to AC-7 asks: `bash -euo pipefail -c` · `bash -euo pipefail <<'E'⏎P⏎E`.

**S-58 [LOW] The two items left open in §13.8: close both (question 3)**
- **`bash -ce`:** yes, cheap. It is silent today and bash runs it. In §7.3, replace "(or a short cluster ending in `c`, quoted or not)" with "(or a short cluster of letters containing `c`, quoted or not)". Add the AC-7 ask `bash -ce 'P'`. `bash script.sh -ce 'P'` stays quiet because the operand comes first.
- **`bash -c "rm -rf build"`:** yes. `bash -c "npm publish"` is also silent today, while plain `rm -rf build` asks.
  - The spec also contradicts itself: REQ-7 says the text is judged "as a command line of its own", but §7.3 and §13.8 exempt these rules.
  - I found no existing one-line `bash -c` row with a delete, publish or remote tool in `guard.sh` that this would break.
  - In §7.3, replace the bullet "The other envelope rules ... as for `bash -c`." with: "The other envelope rules (recursive delete, remote tools, publish) read each script text as one more view, prepared like the whole command (`stripMap`); the raw view stays."
  - Add to AC-7: ask `bash -c "rm -rf build"` · `bash -c "npm publish"`; no opinion `bash -c 'echo "rm -rf x"'` (silent today).
- Delete both items from §13.8 and add the two shapes to §7.5. N-2 in the fold table becomes outdated.
- If you leave `rm` open, REQ-7 must say "by the git and gh rules".
- Also silent today, and bash runs them: `bash - <<'E'` and `bash /dev/stdin <<'E'`. Add to the heredoc rule: "`-` and `/dev/stdin` are no operand", or name them in §13.8.

**S-59 [LOW] The PR argument rule can look up the wrong PR**
- Place: §7.2 "PR argument": "or of a short cluster that ends in one of these letters".
- In `gh pr merge -sbfeat 5` and `gh pr merge -tfeat 5` the value is attached (`feat`), but the cluster ends in `t`. The rule then swallows `5`, and the lookup takes the PR of the current branch.
- Today both look up PR 5 (stub log), and `-tfeat 5` is refused on red. After the change, a green PR of the current branch into `test` would give silence.
- Replace with: "or of a short cluster whose first value letter (`t b F A`, read as in S-40) is its last letter".
- Add to AC-3: "Stub: `gh pr merge -sbfeat 5` names PR 5 in both."

**S-60 [LOW] An assignment that was not exported picks the repository**
- Place: §7.2 "Environment": "or any earlier segment of the text".
- In `GH_REPO=a/b gh pr view 5; gh pr merge 5`, the merge goes to the current repository. It is refused today on red CI. After the change the lookup reads `a/b`, so the refusal becomes an ask, and §13.9 does not declare it.
- Add to §7.2: "In an earlier segment without `export` it only asks; the lookup runs as if it were absent."

**S-61 [INFO] AC-1 has no row for `(((` around real arithmetic**
- `((( a = 1 << 2 ))⏎P⏎cat <<E⏎2⏎E⏎)` asks today. It goes silent if the engineer consumes both `(` when the pair is not adjacent.
- Add it to the "Still ask" rows. Add to §7.1: "only the first `(` is consumed; the next is examined again."

**Size:** the draft is 24,119 bytes and lint allows 25,600. The texts above should fit by my estimate, but run lint after folding.

## 2. Probe
- I ran the round-2 rows of AC-1 to AC-8, AC-14 and the hanging rows of AC-4, in `default` and `auto` (hanging rows in `default` only). Rows already in the round-1 table were mostly not repeated.
- **No row contradicts what the spec says about the base.**
- New rows that already pass at base, for the AC-10 QA list:
  - AC-2: the four `gh -R -x ...` and `gh --repo --yes ...` rows, and `-R $(echo o/r)` refused.
  - AC-3: the red rows.
  - AC-8: the red rows.
  - All no-opinion rows I ran.
- AC-4 at base: the four-PR line makes 8 calls in 120 s, and a hanging check lookup with base `test` is silent after 15 s. Both match the spec.
- AC-14 at base: silent after 5 s, as the spec says.

## 4. CI change
No security effect. The job has `contents: read`, no secrets, `persist-credentials: false` and a pinned checkout, and none of that changes. A timed-out job still does not conclude as success, so the merge gate stays closed. The only cost is that a stuck run can use up to 10 more runner minutes.

## Not verified
- No proposed rule was run as a patch. Every "after the change" statement comes from reading the spec and the code.
- Not run:
  - AC-4 (b) to (d) at the new limits.
  - Real `gh` server behaviour.
  - Linux and newer bash.
  - What Claude Code does when a hook times out. `.claude/settings.json` sets no hook timeout.
- Dependency, secret and dynamic scans: not run; the spec adds no dependency.

**Refused command:** the hook blocked one command that created my stubs, because of a glob word. I rewrote it with literal file names and no globs, and it was accepted. Nothing in the repository was changed, and no real push, merge or credentialed `gh` call was made.

Probe files: `session scratchpad/r2/drive3.js`, `session scratchpad/r2/a.txt`, `session scratchpad/r2/b.txt`, `session scratchpad/r2/c.txt`.
