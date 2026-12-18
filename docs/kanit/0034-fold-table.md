# 0034 fold table, gate round 1

Source: `docs/kanit/0034-gates-r1.md`. Target: `specs/draft/0034-guard-followups.md`. "Ruling n" is the main session's ruling n where the gates differ. Source lines are of `f7d9391`. Nothing was executed; consistency was checked by reading `harness/guard.js` and `harness/test/guard.sh`.

## spec-critic

| Finding | Section / AC changed | How, or why not |
|---|---|---|
| C-1 | AC-2, AC-9, AC-10, AC-11, §10, §13.6, Summary | Ruling 1. The S-39 fix stays; the two rows at `guard.sh:1700` and `:1702` become `D@@`; exactly 2 removed lines; the PR goes to the CEO. AC-10 counts the two rows as new cases of item 2, because they fail at its test commit. |
| H-1 | REQ-7, §6, §7.3, AC-6 | Ruling 2. Exact read with `shLex`, flat reading stays, nesting at most 3, no word retried. One proposed row **not folded**, see "Not folded" N-1. |
| H-2 | REQ-5, §7.2, AC-4 (b), (c) | Ruling 4. A check lookup killed or not started by the limit asks even when the base is known; one that fails at once keeps today's meaning. |
| H-3 | REQ-4, §7.2, AC-3, §7.5, §13.9 | Ruling 5. The `github.com` PR URL is looked up and refused on red; otherwise it asks (the critic proposed no opinion when green). `OWNER:BRANCH` as today. The overrides are read before the form check; the refusal-to-ask change is stated. |
| M-1 | REQ-1, §7.1, AC-1 | Ruling 3. Pair of the second `(`, next character decides; the `(true))` row added. |
| M-2 | AC-4 (a), §9 | Ruling 8. Call counts (2, and at most 3); elapsed time only under 40 s; the "slower, not wrong" sentence is gone. |
| M-3 | REQ-5, §6, §7.2, AC-4 (d) | Ruling 4. `gh` has its own 10 s deadline. See "Remarks" R-1. |
| M-4 | AC-10 | As recommended, per item. |
| M-5 | REQ-13, AC-13, Unlocks, Summary, §10, P0, §14 | Ruling 9. The change is in this spec, not a precondition; the open question is removed. |
| M-6 | REQ-6, §7.2, AC-5 | The search repeats; the PR argument is the first operand after `merge`; stub rows added. |
| M-7 | REQ-8, §7.3, AC-7 | Ruling 6. The reader records the heredoc or `<<<` text on the segment; with a script operand the body is data. Pipes stay open (§13.8, G-43). |
| M-8 | REQ-12, §7.3, AC-7 | Ruling 6. Always asks, with the `dış mesaj` text; also for the unquoted spelling. |
| L-1 | §7.3, AC-7 | Folded, with another row than its example, see N-2. |
| L-2 | REQ-2, §7.1, §6 | **Not folded as proposed** (it deletes the extra read). Ruling 3 takes S-46: the read stays, REQ-2 now says so, AC-1 tests it. zsh runs the next line in shapes b) and c) of S-46. |
| L-3 | REQ-9, §7.2, AC-8 | `-R` wins over `GH_REPO`. `GH_HOST=` is closed by S-52, so it is not in the G-43 open list. |
| L-4 | Assumptions, AC-5 | Line deleted; no-opinion row added (base `test`, green). |
| L-5 | Summary | "14 acceptance criteria, 4 files, four packets in sequence". |
| L-6 | AC-12 | Closed list completed (also O-4, `GH_HOST`); G-43 lists §13 items 1, 2, 5, 7, 8, 9 (new numbering: the old item 3, O-4, is closed). |
| L-7 | Header, Previous spec | Order against 0026 and 0029 added. Those drafts are not edited. |
| I-1 | §7.2 | Noted; no change. |

## appsec

| Finding | Section / AC changed | How, or why not |
|---|---|---|
| S-44 | REQ-7, §6, §7.3, AC-6 | Ruling 2, with H-1. Nesting 3, not the proposed 5. All four ask rows and the `my status` row are in. |
| S-45 | AC-9, AC-11, §10 | Ruling 1, with C-1. |
| S-46 | REQ-1, REQ-2, §7.1, AC-1 | Ruling 3. Pairing rule, second read, shapes a) to d) as ask rows. `${...}` is skipped too (from M-1). |
| S-47 | REQ-4, §7.2, AC-3, §13.9 | Ruling 5. The PR argument is never an option's value. "`OWNER:BRANCH` always asks" is not taken: it behaves as today, so it has no opinion when green into `test`. |
| S-48 | §7.2, AC-2 | As written; four ask rows added. |
| S-49 | REQ-5, REQ-11, §7.2, §7.4, AC-4, AC-14, §13.9 | Ruling 4. O-4 is in, with the text at `guard.js:967`. Only "stopped by time" asks, not every rc -1: rc -1 also means "no `git`" or "no such folder" (`guard.js:799`), quiet today. |
| S-50 | REQ-8, §7.3, AC-7, §13.8 | Ruling 6. Any options before `-c`, `<<`, `<<<`, `submodule [options] foreach`, `dash` and `ksh`. Pipes and `env -S` left out and named. Between the shell and `-c` only options and their values may stand, so `bash script.sh -c "..."` stays quiet. |
| S-51 | REQ-6, §7.2, AC-5 | As written, for `pr`, `repo`, `issue`, `workflow`. |
| S-52 | REQ-9, §7.2, AC-8 | As written. |
| S-53 | REQ-9, §7.2, AC-8 | As written: any earlier segment of the text counts; removed from §13. |
| S-54 | AC-2, §7.2 (Order) | `-R $(echo o/r)` stays refused: the flat reading gives `echo`, and the override is read before the form check. |
| S-55 | §7.1, §9 | One linear pass; QA records the time for 20,000 `((`. |
| Probe table | AC-10, Assumptions | Rows that already pass go to the QA list; the assumption about `bash <<'E'` is deleted (it is silent today). |

## Not folded, wrong against the source
- **N-1 (H-1, proposed no-opinion row `git -C $(dirname "$f") commit -m "add tag"`):** it asks today and must keep asking. In the ordinary reading the `-C` value is run-time text, so `dirUnknown` is true (`guard.js:846`) and `guard.js:967` asks. As a no-opinion row it would order a loosening. Replaced by `git -C $(dirname "$f") log --grep "add tag"`, which is quiet today and proves the same point (no word is retried as a subcommand).
- **N-2 (L-1, example `bash -o pipefail -c "rm -rf build"` "then asks"):** it stays silent. The raw view takes `bash` as the command of that segment (`guard.js:1175`, `:1183`), also for `bash -c "rm -rf build"` today. The row in AC-7 is `bash -o pipefail -c "cd x; rm -rf build"`, where the delete is a segment of its own. The gap is named in §13.8 and goes to G-43. **Superseded in round 2 (S-58): both gaps are closed and out of §13.8; see "Round 2".**

## Remarks
- **R-1 (M-3, S-49: "today `gh` time does not touch the `git` deadline"):** true only when no `git` lookup came first. The deadline is a wall-clock time set at the first `git` lookup (`guard.js:795`), so a slow `gh` call after it still uses it up. The effect is a question (`guard.js:946`, and REQ-11 for commits), never silence. The `git` deadline stays unchanged, as ruled.
- **R-2, second read and existing quiet cases:** `guard.sh:1383`, `:1384` and `:1571` stay quiet: the tag `4` finds no end line, so the text stays commands (S-30) and the later heredoc is still read. `:1592` and `:1593` have their `((` in quotes or a heredoc body, so no second read starts. New false question, named in §7.5: a later heredoc body with a line that is only `4`.
- **R-3, no-opinion rows against the flat reading (it stays):** in `bash -c 'git -C "a b" commit -m "then push origin main"'` the flat subcommand is `b`, in `git lfs push origin main` it is `lfs`; both quiet. The exact read of the first finds `commit`, whose branch lookup exits 128 (no such folder): quiet.

# Round 2

Source: `docs/kanit/0034-gates-r2.md` (spec-critic N-1 to N-3, appsec S-56 to S-61). Nothing was executed; consistency was checked by reading the spec. The replacement texts were used as given, except where a row says otherwise.

| Finding | Section / AC changed | How, or why not |
|---|---|---|
| N-1 | REQ-4 | The sentence on the `github.com` PR URL appended as proposed. |
| N-2 | AC-11 | "this spec's file (under `specs/draft/` or `specs/active/`)" as proposed. |
| N-3 | Header (Self-critique), §14 | "Gates ran two rounds, round-2 findings folded, no open finding"; the "re-check follows" sentence is gone. |
| S-56 | §7.3 Exact read, AC-7, §7.5 | Text as proposed; the three `main` rows added to AC-7. Two of them ask today and must keep asking (the exact read must not silence them); the unquoted `foreach` row is silent today and is a new ask, named in §7.5. `$(...)` keeps carrying the switch (`guard.sh:1363`), stated in §7.3. |
| S-57 | §7.3 Shell word, AC-7, REQ-8 (via S-58 wording) | Text as proposed; `bash -euo pipefail -c` and `bash -euo pipefail <<'E'` added to AC-7 asks. |
| S-58 | REQ-7, REQ-8, §7.3 (Shell word, Script, envelope bullet), AC-7, AC-12, §7.5, §13.8, Summary item 7 | CEO decision: both items closed. `bash -ce`: "cluster of letters containing `c`"; `bash -ce 'P'` asks, `bash script.sh -ce 'P'` stays quiet. Delete, publish and remote-tool rules read each script text as one more view; `bash -c "rm -rf build"` and `bash -c "npm publish"` ask, `bash -c 'echo "rm -rf x"'` stays quiet. `-` and `/dev/stdin` are no operand: `bash - <<'E'` and `bash /dev/stdin <<'E'` ask. Both items are deleted from §13.8; round-1 N-2 above is superseded. The G-42 row of AC-12 names the closed items; the G-43 row still lists §13 item 8 (pipes, `env -S`, option before the group). |
| S-59 | §7.2 PR argument, AC-3 | Text as proposed; `gh pr merge -sbfeat 5` added to the stub row that names PR 5 in both lookups. |
| S-60 | REQ-9, §7.2 Environment, AC-8, §7.5 | CEO decision: a bare assignment in an earlier segment without `export` (also as the prefix of another command) only asks and the lookup runs as if it were absent, so a red-CI refusal stays a refusal (no change to §13.9). A prefix assignment on the merge command and `export` keep their rules. Two AC-8 rows added; the new ask is named in §7.5. |
| S-61 | §7.1, AC-1 | "Only the first `(` is consumed; the next is examined again." and the row `((( a = 1 << 2 ))⏎P⏎cat <<E⏎2⏎E⏎)` under "Still ask". |

Edits not asked for by a finding: the Source line names both gate reports; Summary "signature also approves" line shortened; the remark on `gh` rejecting `-R -t x` dropped from §7.2 (no rule); §7.3 Script bullet no longer says why `OPAQUE_RUN` alone cannot see the body; §8 shortened; §4 names the delete and publish texts as reused.
