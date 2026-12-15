# 0032 gate round 1: fold table

Gates: appsec (S-nn, verdict FAIL because of S-01), spec-critic (C-n). Folded into the unsigned draft `specs/draft/0032-harness-small-fixes.md` in one pass on 2026-12-12. Code claims were checked in the source of `harness/guard.js` at `ecc1fff`; nothing was run.

| Finding | Severity | Disposition | Section / AC changed |
|---|---|---|---|
| S-01 redirects and option values count as refspecs | HIGH | folded; confirmed at `guard.js:639-645`. One reader drops redirects and option values; every push rule uses only its result. Same class added: an unquoted `&`, `)` or `#` after the push | §7.4 Reading the words; push tables; AC-9, AC-10 |
| S-02 backslash-newline hides the next line | MEDIUM | folded; confirmed at `guard.js:54`. Joined before the git and `gh` views; two readings when a heredoc is present, because either order alone can hide a line | §7.4 Reading the words; cases for push and `gh api`; §7.5 point 6; AC-9, AC-10 |
| S-03 `git config` writes pass | MEDIUM | folded, in scope; confirmed at `guard.js:288,687`. Free keys `user.name`, `user.email`, but not with `-f`/`--file`, which writes any file | REQ-13; §7.4 `git config`; AC-9, AC-10 |
| S-04 non-literal `-C`, `--git-dir`, `--work-tree` | MEDIUM | folded | REQ-14; §7.4 push rule 4; AC-9 |
| S-05 unknown or abbreviated push options | MEDIUM | folded; exact-spelling list, cluster rule for `o` | §7.4 push rule 1; §7.5 point 6 (G-38); AC-9 |
| S-06 `git remote` changes of `origin` | LOW | folded, in scope | REQ-13; §7.4 `git remote`; AC-9, AC-10 |
| S-07 direct push to `test` | LOW | folded; push-only set, `PROTECTED` unchanged; `@{push}` compared with the full ref so that `feat/test` stays free | REQ-12; §4; §6; §7.4 push rule 5; AC-9, AC-10 |
| S-08 `-c` keys on a push | LOW | folded; list is `user.name`, `user.email`, `http.postBuffer`, `core.fsmonitor`. The last two are there because existing tests (`guard.sh:881,884`) expect no opinion | §7.4 push rule 4; notes §G; AC-9 |
| S-09a `origin` on one side only | LOW | folded, with C3 | §7.4 push rule 3; AC-12 |
| S-09b G-32 text | LOW | folded; only the redirect clause is replaced | §7.5 point 5; AC-15 |
| S-09c gaps to name | LOW | folded | §8 Named gaps (R); §7.5 point 7 |
| S-10 total deadline | INFO | folded; 10 s shared by the git lookups of one guard call | REQ-14; §7.4 push rule 6; AC-12 |
| S-11 count of 31 confirmed | INFO | cited; the tag range stays, AC-5 stays the proof | §7.2; notes §D P-3 |
| C1 "as gh reads them (probe P-1)" | MEDIUM | folded; phrase dropped, closed flag list, any other option asks | §7.4 `gh api`; AC-9 |
| C2 31 presented as probe P-3 | MEDIUM | folded; number dropped from the spec, S-11 cited | §7.2, §9; notes §D P-3 |
| C3 exit-code cases | MEDIUM | folded; one case each | §7.4 push rule 3; AC-12 |
| C4 what proves the race fix | LOW | folded; AC-3 is a smoke check and runs 30 times | AC-3 |
| C5 `<base>`, precondition, active path | LOW | folded | AC-14, AC-15; §10 |
| C6 skipped `gh api` values | LOW | folded; case `gh api --jq length graphql -f query='{viewer{login}}'` | §7.4 `gh api`; AC-10 |

Rulings: D-1 and D-2 accepted (§14). No finding was rejected or deferred.

## Seen while folding, not raised by a gate

| Id | Observation | Disposition |
|---|---|---|
| N-1 | Inside `$(...)` and `bash -c` the quotes are lost, so a quoted `\|` or `;` (for example in `--jq '.[] \| .id'`) cuts a `gh api` call before a later `-X DELETE`. Exists today (`guard.js:578`, `segments`) | named gap, §8 (R); for appsec round 2 |
| N-2 | `git --exec-path=<dir> push` runs programs from that folder; `--exec-path` is skipped as a value option (`guard.js:287`) | named gap, §8 (R); for appsec round 2 |
| N-3 | The writer rules and the `--no-verify` refusal still read text with backslash-newline unjoined. Writers are in G-28; `--no-verify` split over two lines is not named there | not changed; for appsec round 2 |
| N-4 | A whole command in parentheses, `(git push origin main)`, is not recognised because the word is `(git` (G-28) | not changed, known gap |
