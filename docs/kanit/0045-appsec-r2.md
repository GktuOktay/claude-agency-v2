# 0045 AppSec round 2 (saved by the main session from the unit's handback; the unit has no Write tool)

Spec: 0045
Gate: appsec (stop B, code review)
Round: 2
Head: guard.js sha256 a35d3a624aaa632399ef89a4afb87c4e2f0d69f369a88cb223462b838d84e03e (guard.sh ec08014a..., README 2c8269fd...; checked at start and end; base guard.js 01004378...)
Verdict: PASS by severity (no CRITICAL, HIGH or MEDIUM open), with two limits: S-18 is not fully closed (A45-09), and the unit's own battery for the new parts did not run (live guard refusal), so that part rests on code reading, the maker's cases and the QA script.
Open findings: 4 new (LOW 1, INFO 3), plus the accepted residuals D-1 and Q-3 (rest).

"Run" = run by the unit. "Trace" = read in the code, not run. Lines are those of scratchpad/f0045/tree/guard.js at the hash above.

## A45-09 [LOW] A closed file descriptor (`2>&-`, `>&-`, `<&-`) hides the next command word from R-1 to R-6 (trace)
- Location: 961-968, with 887-893 and 901.
- Cause: for `>&-` the lexer sets `redir` and skips the `-`; nothing clears `redir` (`endWord` returns early at 888, `endCmd` does not reset it). The first word of the next command is stored as a redirect target and is missing from `ws`.
- Scenarios: `ls harness/bin/agen?y.js 2>&- | xargs -I{} node {} mode zzz` (no R-6); `printf x 2>&- | bash` (no R-4); `exec 3>&-; script -q /dev/null true` (no R-3).
- No test and no gap id covers it. LOW because it needs a rare idiom together with a refused command; by effect alone it would be MEDIUM.
- Fix: when `-` follows `>&` or `<&`, set `redir = null` as well as `i++`; also clear `redir` in `endCmd`. Three deny cases, allow case `ls 2>&- | head`.

## A45-10 [INFO] A few option spellings still end the search early (trace)
`time -p script ...` (754); `npx --call='...'` and `flock f --command='...'` with an attached value (769); value options of shells: `zsh --emulate sh -c`, `fish -C x -c`, `fish --command='...'` (1218-1226). Fix: skip `-p` after `time`, accept the attached forms, treat `--emulate` as taking a value or name the shell options in G-44. If rated LOW, the LOW count goes above 3.

## A45-11 [INFO] Quadratic time remains in three spots of the new code (run)

| Input | 16 KB | 32 KB | 64 KB | Base, 64 KB | Location |
|---|---|---|---|---|---|
| `ls \| sudo ` + `--a eval ` repeated | 517 ms | 1,975 ms | 8,454 ms | 117 ms | 1203, 1213 |
| Python `import` + blanks + `(`, then `import subprocess` | 272 ms | 905 ms | 3,908 ms | 28 ms | 1087 |
| `ls \| xargs ` + `--a node ` repeated | 225 ms | 724 ms | 2,681 ms | 96 ms | 1203-1259 |

No ordinary command looks like this; known older rules take 5-9 s on their own worst inputs. Fix: cap the candidates in `run.maybe` (above the cap: refuse); on 1087 let the name list start with a non-blank character.

## A45-12 [INFO] A heredoc or here-string that feeds a loop or group is not read as shell text (trace)
Location 1165, 1192, 1190. `while true; do bash; break; done <<'E'` or `{ bash; } <<'E'` with a shell line as the body; a shell inside `$(...)` in a fed group. §7.2 R-4 lists neither, so the code follows the spec. Fix: name both in G-44, or judge the body as a view.

## Round 1 findings
- A45-01 fixed (run, probes 0-6). A45-02 fixed (run, 7-12). A45-03 fixed for all eight listed forms (run, 13-20). A45-04 fixed (run: 202 ms, over 40 s in round 1). A45-05 fixed (run, 25, 26, 28). A45-06 fixed (run, 32, 33; the rest by reading). A45-07 fixed (run, 21; `createRequire(x)` by code and suite case). A45-08 and Q-4 fixed (one shared constant). Q-1 fixed (run, all five forms). Q-2 fixed (trace). Q-3 loop, `if`, `case` fixed (run); function called later and `exec < f` stay open as accepted.
- The two probes marked allow are refused on base as well. All other 38 round 1 probes match.
- QA script on this head: 64 refuse cases and 57 ordinary cases, 0 FAIL.

## S-18
Not fully closed: every recorded form, including those after a commit message or an escaped quote, is refused, but one rare form still passes by code reading, where the command before `| xargs` closes a file descriptor. It closes once A45-09 is fixed and the first three probes deny. D-1 also remains, as accepted.

## New parts since round 1 (by reading)
No way through and no new false refusal found in heredoc substitutions, line joining, `\"` in backticks, unbalanced text, feeds into bodies, `npx -c`, NODE_OPTIONS. One trivial false refusal: a single-quoted literal `'$(tmux ls)'` inside an array body (926).

## README
G-43 (8) correct. G-44 correct on the function called later and on `exec < f`; not complete: it does not name value options of shells (A45-10) or a heredoc feeding a loop or group (A45-12), nor `>&-` if A45-09 is not fixed.

## LOW count
3 of 3: D-1, Q-3 (rest), A45-09. Fixing A45-09 brings it to 2.

## Not checked
Full suite not run by the unit (QA must run it on this hash); A45-09, A45-10, A45-12 not run; mutation, AC-8 red run, lint, check, CI, diff scope, scanners, host behaviour on a hook timeout, real bun and deno.

## Live guard refusals (3, none repeated)
The full suite command (held a quoted exit status, G-42), the unit's own battery for the new parts, and a grep for two definitions. Verbatim texts are in the handback.

Probe list: probes-appsec-r2.json in this folder.

# 0045 AppSec, narrow check of A45-09 (saved by the main session from the unit's handback; the unit has no Write tool)

Spec: 0045 (Lane 3)
Gate: appsec, stop B (code)
Round: 2, narrow check of A45-09 only (approved by the CEO on 2026-12-23 after the round limit was named)
Head: guard.js sha256 1e5c0f1a95f2eab06c0cb612abc2b09b3cbcfea8604ac4ff593aedd76dfea4cc (test/guard.sh 4992c676..., README.md 2c8269fd...; checked at start and end)
Verdict: PASS by severity (CRITICAL 0, HIGH 0, MEDIUM 0). A45-09 is closed as written. S-18 is not fully closed.
Open findings: 2 new LOW (A45-13, A45-14), plus the residuals D-1 and Q-3 (rest): 4 open LOWs against a limit of 3, so this goes to the CEO.

"Run" = run by the unit. "Trace" = read in the code. Shell forms were only parsed, never executed. Shells: bash 3.2.57, zsh 5.9.

## The change is what was claimed (run)
Putting the old line 967 back gives the round 2 guard.js hash; removing the 5-line A45-09 block gives the round 2 guard.sh hash; README unchanged. Logs: run-a4509-red.log 1001 passed, 3 failed (the three new deny cases); run-fix3.log 5540 passed, 0 failed.

## Line 967 (run)
Right for `>&-`, `2>&-`, `<&-`, `3>&-` at command start, end of line, before `|`, `;`, `&&`, a line break and `)`, with and without a space. All 14 forms that held a refused command are refused; base allowed all 14. `ls >&-` and `ls 2>&-; date` stay allowed. `>&3-` keeps its reading.

## `endCmd` left alone: the engineer is right
The round 2 advice to clear `redir` there was wrong: zsh would then have the real target read as a command word. The next command's first word is swallowed only where neither shell accepts the text (`ls > | x`, `ls >` + line break + `x`, `ls > ; x`, `ls >& | x` and the like: syntax error in both) or where the word really is the target (`>| x`; zsh: `>>| x`, `>&| x`, `&>| x`). In zsh a refused command after a real target is refused.

## A45-13 [LOW] Text glued to the dash hides the command word
- Location: guard.js:967. The shells disagree and the guard takes one reading.
- (a) zsh: `>&-x script -q /dev/null true`, `ls | 2>&-x bash`: zsh reads `-x` as the target; the guard takes `x` as the command. New with this fix (trace).
- (b) bash: `>& -script -q /dev/null true`, `ls | >& -bash`: bash closes the descriptor and takes the word after the dash as the command; the guard takes `-script` as the target. There before the fix.
- All four allowed on base and changed (run).
- Recommendation: judge both readings and add the four forms, or name the gap in G-44.

## A45-14 [LOW] In zsh, options after a `>>|`, `>&|` or `&>|` target are cut off from their command (trace; the split itself was run)
- Location: the `|` branch of `s45Lex`. `bash 2>>| out -i` is read as `bash` and a separate `-i`, so R-4 does not see the option; `bash 2>>| out -c '...'` the same.
- There before the fix, zsh only.
- Recommendation: read these signs as one operator, or name the gap in G-44.

## S-18
Not fully closed: every recorded form and the closed-descriptor form are refused, but a refused command still passes when text is glued to the dash of a closed descriptor, and by code reading also when a shell's option follows a zsh `>>|` target. D-1 stays as accepted.

## Recommendation of the unit
Name both gaps in G-44 instead of a further fix: both are rare, G-44 already says these rules do not stop a determined agent, and the rounds are used up. The CEO decides.

## Probes for QA (base and changed guard; the unit's batch was refused by the live guard and not repeated)
- expect deny: `bash -i`; `bash 2>> out -i`; `bash 2> out -c "script -q /dev/null true"`; `ls harness/bin/agen?y.js 2>>| out | xargs -I{} node {} mode zzz`
- expect allow, which would confirm A45-14: `bash 2>>| out -i`; `bash >&| out -i`; `bash 2>>| out -c "script -q /dev/null true"`

## Not checked
The probes above; the full suite (logs read only); other shell versions; the host's own hook run; lint, CI, dependency and secret scans.
