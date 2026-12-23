# 0045 gate round 2 (delta 2026-12-23): fold table

Gates `spec-critic` (C) and `appsec` (D) each read the whole delta text once, head 8896a8528a51. Verdicts: critic FAIL (1 HIGH, 3 MEDIUM, 3 LOW), appsec PASS (4 LOW, 4 INFO). F-1 to F-3 come from the engineer who built the signed scope in scratch (code reading, not run). Nothing in this table was proven by a guard run.

Ruling: C-5 and D-4 are one issue, rated MEDIUM; the strict form was taken. No existing `allow` line in `guard.sh` flips: the only `allow` line that pipes into an interpreter is `echo 'console.log(1)' | node` (line 1164), which has no stem word. Read, not run.

| Finding | Severity | Section or AC changed | What changed |
|---|---|---|---|
| C-1 | HIGH | §7.2 R-6(b); AC-12 | (b) covers an `INTERP` word also after runners or in a `( )`/`{ }` group. Deny cases added: `env node -` and `node /dev/stdin … < …`. |
| C-2 | MEDIUM | §7.1 Stem word | A `$` expansion counts only beside literal text in the same path part. |
| C-3 | MEDIUM | §7.2 R-6(a) | Runner options and operands are skipped; no word left after a further runner counts as the replace string. "Further" was added so that a bare `xargs`, which only prints, is not refused. |
| C-4 | LOW | §7.1 Stem word | `{}` is not a brace list. |
| C-5 | MEDIUM | REQ-8; §7.2 R-6(b); AC-12; A-1 | (b) also fires with no script operand, code flag or Python `-m`. Deny case `cat harness/bin/agency-c*.js \| node`. REQ-8 now names non-plain and run-time words, a program fed to standard input and `find` regexes. A-1 lists `cat *.js \| node`. |
| C-6 | LOW | §7.2 R-6(a) | Interpreters and shells match by base name. |
| C-7 | LOW | §14 | "Gate round pending" replaced by a pointer to this file. The 0042 report path was not added to the Summary (optional in the finding, no bytes). |
| D-1 | LOW | not changed | Accepted as a residual: G-44 names a script fed without its name or glob. No clause (c), because R-3 refuses the fake-terminal combination without a stem word and the accident is unlikely. |
| D-2 | LOW | §7.1 Stem word; AC-12 | Heredoc text counts; edge quotes, unpaired `(`, `)`, `;` and `--opt=` are stripped. Deny cases with `$(ls …)` and `--include=` added. |
| D-3 | LOW | §7.1 Command runner; AC-12 | Runners are read with their options and values. Deny case (a) with `xargs -n 3 script -q /dev/null node` (R-3). |
| D-4 | MEDIUM (raised from LOW, same issue as C-5) | see C-5 | Strict alternative taken, so REQ-8 is not narrowed. |
| D-5 | INFO | §7.4 G-44 | `grep süzgeci` added; the residual also names feeding by pipe. |
| D-6 | INFO | not changed | G-44 already covers a runner that is not on the list; `fd` is not installed on this host. |
| D-7 | INFO | §7.1 Stem word | "Matched in linear time" added. |
| D-8 | INFO | A-1 | `find . -name '*.js' -exec` listed with `node --check {}`, `node x.js {}` and `sh -c '…'`. |
| F-1 | LOW | not changed, open | Did not fit after the listed cuts. Text below. |
| F-2 | LOW | not changed, open | Did not fit after the listed cuts. Text below. |
| F-3 | LOW | not changed | Covered by the §7.2 heading, "shell `-c` payloads to depth 3". Not named in G-44 (no bytes). |

## Open: F-1 and F-2, ready text
Both tighten a rule inside a requirement that already covers the command (REQ-3 for F-1, REQ-2 for F-2). After signature they can enter `docs/kanit/0045-folds.md` as:
- `Fold: F-1 — docs/kanit/0045-gates-r2.md — an inline program is also the text attached to a code or preload flag (python3 -c'…', perl -e'…', ruby -rpty); deny case python3 -c'import pty' — §7.1, AC-12`
- `Fold: F-2 — docs/kanit/0045-gates-r2.md — PHP exec( is a listed process call; deny case php -r 'exec("bash");' — §7.2 R-2, AC-12`

No existing `guard.sh` line uses an attached code or preload flag or PHP (searched, not run). Until F-1 is folded, G-44 does not name the attached form.

## Round 2 (spec-critic, PASS at fce2be93b19e)
- C2-1 and C2-2: folded into the spec text (§7.2 R-6(b); AC-12).
- C2-3 (INFO): a here-string to an interpreter is not covered by R-6(b); residual, to be recorded in `docs/kanit/0045-folds.md`.
- C2-4 (INFO): `command -v tmux` is refused in `auto`; it fails closed, accepted.
- F-1 and F-2 (LOW): go to `docs/kanit/0045-folds.md` after signature, written by `business-analyst`.
- The spec text changed after round 2 only by the critic's own replacement texts.

## Cuts
Listed by the reports: the line 2 comment, the 0026/0029 sentence, the §1 quote, the §8 threat list, the end of A-1. They were not enough for C-* and D-*. Also shortened without losing content: the 0042 condition in the header, the empty scorecard table (now one line with the same measures), and "none needs the CEO's terminal" in §9. Moved text: `docs/kanit/0045-notes.md` §6.
