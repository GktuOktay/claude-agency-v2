# 0045 folds

Written 2026-12-23, after the signature (spec text sha256 starts 74235f335b73) and before the first gate round on the code. Folds only add. On a conflict the signed spec wins. No line below was proven by a guard run when it was written; later run results are under "Status after AppSec round 2".

Round 1 folds added 2026-12-23, after the first gate round on the code (`guard.js` sha256 starts adb1a883781c; AppSec FAIL; QA FAIL and INCOMPLETE, its mutation runs were not done).

## Folds

- `Fold: F-1 — docs/kanit/0045-gates-r2.md — an inline program is also the text attached to a code or preload flag (python3 -c'…', perl -e'…', ruby -rpty); deny case python3 -c'import pty' — §7.1, AC-12`
- `Fold: F-2 — docs/kanit/0045-gates-r2.md — PHP exec( is a listed process call; deny case php -r 'exec("bash");' — §7.2 R-2, AC-12`
- `Fold: C-3 — docs/kanit/0045-gates-r2.md — extra deny cases in auto, every caller: ls harness/bin/agen?y.js | xargs timeout 5 node, and ls harness/bin/agen?y.js | xargs env (under the same Depends on condition as the other agency cases of AC-12) — §7.2 R-6(a), AC-12`
- `Fold: A-03 — docs/kanit/0042-audit.md — harness/README.md no longer says that a wrapper agency (bin/agency) exists while the head has no such file — §7.4, AC-9`
- `Fold: A-06 — docs/kanit/0042-audit.md — the unused code AG_LEAD, leadWord and cmdPos in harness/guard.js is removed, or used, with no change of behavior — REQ-7, F1-T1`

AC-12 as signed names neither C-3 command: it has `env` before `node` and before `xargs`/`find`, but not `env` as the last word, and it has no `timeout` case.

## Round 1 folds

Status of every line here: fixed in round 1, confirmed closed by QA round 2 (Q-3 in part, see below; A45-06 except R-1(b), QR2-1). The gates confirm, not this file. Deny and allow cases are in `auto`.

- `Fold: A45-01 — docs/kanit/0045-appsec.md — (MEDIUM) the scan of $(...) honours \x inside "...", nested $(...) inside "..." and heredoc bodies up to their terminator; a $( with no closing ) never hides the text after it from R-1 to R-6 (fail closed). Deny: V=$(echo "a (\"b\")") && script -q /dev/null true, and a git commit -m "$(cat <<'Q' … )" whose body holds don't, followed by && script -q /dev/null true. Allow: V=$(node -p "require(\"./package.json\").version"); echo $V — §7.2, REQ-7, AC-3, AC-6`
- `Fold: A45-02 — docs/kanit/0045-appsec.md — (MEDIUM) an inline program is judged on two readings, the present one and one that skips comments (//, /* */, #) and JS regex literals; the hits of both count. Deny: a harness load after // don't, a subprocess call after # don't, a harness load after /'/g — §7.1, §7.2 R-1 R-2, AC-1, AC-2`
- `Fold: Q-1 — docs/kanit/0045-qa.md — (MEDIUM) a line break after | keeps the feed, also after a comment or a heredoc. Deny: printf x |<newline>bash; printf 'tt init\ny\n' |<newline>zsh; printf x | # note<newline>bash; cat <<'E' |<newline>echo hi<newline>E<newline>bash; cat harness/bin/agency-c*.js |<newline>node (the last under the Depends on condition of AC-12) — §7.2 R-4 R-6(b), AC-4, AC-12`
- `Fold: A45-03 — docs/kanit/0045-appsec.md — (LOW) an option of an interpreter or runner that may take a separate value is read both ways, and flock -c and watch strings are read as shell payloads (forms: php -d a=1 -r, node --unhandled-rejections strict -e, deno eval --ext ts, timeout --signal KILL 5, sudo --user bob, arch -arch arm64, flock f -c '…', watch '…') — §7.1, §7.2 R-3, AC-1, AC-3`
- `Fold: A45-04 — docs/kanit/0045-appsec.md — (LOW) the plain-import test before subprocess looks only at the current line (from the last newline or ;), so its time does not grow with the whole prefix; the finding's input (8,000 blank lines, then 1,500 import subprocess lines) is answered within 5 s — §7.2 R-2, AC-2`
- `Fold: Q-2 — docs/kanit/0045-qa.md — (LOW) each E-3 suite case can fail: it goes red when the E-3 rule is removed — §7.1, AC-7, AC-12`
- `Fold: Q-3 — docs/kanit/0045-qa.md — (LOW) a fed shell in a loop, if or case body is refused like one in a ( ) or { } group (deny: printf x | while true; do bash; done; printf x | if true; then sh; fi; for i in 1; do bash; done < f; printf x | case a in a) bash;; esac); README row G-44 also names what still passes: a function called later with a fed input, and exec < file before a shell — §7.2 R-4, §7.4, AC-4, AC-9`
- `Fold: A45-05 — docs/kanit/0045-appsec.md — (INFO) words of a case pattern list or an array body are not command words. Allow: case $x in sh|bash|zsh) echo a;; esac; case $1 in tmux|screen) echo a;; esac; arr=(a script b) — REQ-7, AC-6`
- `Fold: A45-06 — docs/kanit/0045-appsec.md — (INFO) the suite proves R-1(a) for a string literal (node -e "x('./harness/bin/approval.js')") and R-1(c) (node -e "require('./harness/lib')"), and has a case for each of: createRequire, _load, spec_from_*, Worker, popen(, proc_open(, shell_exec(, Deno.run, qx, %x, Perl backtick, -ok, -okdir, flock, watch, taskset, stdbuf, caffeinate, ionice, coproc, sandbox-exec, /proc/<x>/fd/<n>, --require=, an R-5 preload — §7.2, §9, AC-1 to AC-4, AC-12`
- `Fold: A45-07 — docs/kanit/0045-appsec.md — (INFO) createRequire(<not a literal>) is refused, and an exported NODE_OPTIONS preload is read as a preload. Deny: node -e "createRequire(x)"; export NODE_OPTIONS='--require ./harness/bin/agency-config.js'; node -e 1 — §7.1, §7.2 R-1 R-2, AC-1, AC-2`
- `Fold: A45-08 — docs/kanit/0045-appsec.md — (INFO) the R-6 stem list is GUARDED_STEMS plus agency from one shared constant, not a second copy — §7.1, AC-12`
- `Fold: Q-4 — docs/kanit/0045-qa.md — (INFO) same finding as A45-08: one shared stem list — §7.1, AC-12`
- `Fold: E-1 — no gate report (found by the maker before the gates) — (MEDIUM) xargs -i takes no separate value: the next word is the command. Deny: printf x | xargs -i bash; xargs -i script -q /dev/null true. Allow: ls *.js | xargs -i cp {} docs — §7.2 R-3 R-4 R-6(a), AC-3, AC-4, AC-12`
- `Fold: E-2 — docs/kanit/0045-qa.md — (LOW, found by the maker) an unlisted long xargs or parallel option is read both ways, with and without a separate value — §7.1, §7.2 R-6(a), AC-12`
- `Fold: E-3 — docs/kanit/0045-qa.md — (INFO, found by the maker) $X? and $X[..] are no stem words: ? and […] are not the literal text that §7.1 requires beside a $ expansion; a reading of §7.1, no criterion changes — §7.1, AC-12`

F-1, F-2 and E-1 to E-3 are done in the code. Both round 1 reports found F-1 and F-2 done; QA round 2 confirmed all five closed on head 430d0cf (`docs/kanit/0045-qa-r2.md` §5).

## Status after AppSec round 2

AppSec round 2 (`guard.js` sha256 starts a35d3a624aaa): PASS by severity, with two limits: S-18 is not fully closed (A45-09), and the unit's own battery for the new parts did not run. "Run" means AppSec ran it; "by trace" means it read the code. QA round 2 (last allowed round): PASS on head 430d0cf (`docs/kanit/0045-qa-r2.md`); its results are in the last column.

| Id | AppSec round 2 | QA round 2 |
|---|---|---|
| A45-01, A45-02, A45-04, A45-05 | confirmed by AppSec round 2, run | closed |
| A45-03 | confirmed by AppSec round 2, run (all eight listed forms) | closed |
| A45-06 | confirmed by AppSec round 2, run in part, the rest by trace | closed for the listed names; R-1(b): QR2-1 |
| A45-07 | confirmed by AppSec round 2, run; `createRequire(x)` by trace (code and suite case) | closed |
| A45-08, Q-4 | confirmed by AppSec round 2, by trace (one shared constant) | closed |
| Q-1 | confirmed by AppSec round 2, run (all five forms) | closed |
| Q-2 | confirmed by AppSec round 2, by trace | closed |
| Q-3 | loop, `if` and `case` part confirmed by AppSec round 2, run; the function called later and `exec < f` stay open as accepted | loop, `if`, `case` closed; rest open, accepted |

QA round 2 also closed A45-09, E-1 to E-3, F-1, F-2, C-3, A-03, A-06 and O-3 (same report, §5).

## Round 2 folds

- `Fold: A45-09 — docs/kanit/0045-appsec-r2.md — (LOW) closing a file descriptor (2>&-, >&-, <&-) does not hide the next command word from R-1 to R-6. Deny in auto: ls harness/bin/agen?y.js 2>&- | xargs -I{} node {} mode zzz (under the same Depends on condition as the other agency cases of AC-12); printf x 2>&- | bash; exec 3>&-; script -q /dev/null true. Allow: ls 2>&- | head — §7.2 R-3 R-4 R-6(a), REQ-7, AC-3, AC-4, AC-6, AC-12`

A45-09: the main session records that the CEO approved this fix on 2026-12-23, after the round limit was named to them. Status after the narrow AppSec check: fixed (`guard.js:967`, one line; four suite cases, the three deny cases red before the fix; suite 5540 passed, 0 failed, the engineer's run) and confirmed closed by that check on `guard.js` sha256 starting 1e5c0f1a95f2 (`docs/kanit/0045-appsec-r2.md`, second part). QA round 2 confirmed it closed (`docs/kanit/0045-qa-r2.md` §5). S-18 is not fully closed (A45-13, A45-14, below).

- `Fold: A45-10 — docs/kanit/0045-appsec-r2.md — (INFO) no code change (the CEO's approval covers A45-09 only); residual INFO. Some option spellings still end the search early: time -p script …; npx --call='…' and flock f --command='…' (attached value); value options of shells (zsh --emulate sh -c, fish -C x -c, fish --command='…') — §7.2 R-3, §7.4`
- `Fold: A45-11 — docs/kanit/0045-appsec-r2.md — (INFO) no code change; residual INFO. Quadratic time remains, measured by AppSec at 16 / 32 / 64 KB (base at 64 KB): "ls | sudo " then "--a eval " repeated, 517 / 1,975 / 8,454 ms (117 ms); Python "import", blanks, "(", then "import subprocess", 272 / 905 / 3,908 ms (28 ms); "ls | xargs " then "--a node " repeated, 225 / 724 / 2,681 ms (96 ms) — §7.2 R-2 R-6`
- `Fold: A45-12 — docs/kanit/0045-appsec-r2.md — (INFO) no code change; residual INFO. A heredoc or here-string that feeds a loop or group is not read as shell text (while true; do bash; break; done <<'E' or { bash; } <<'E' with a shell line in the body), and neither is a shell inside $(...) in a fed group; §7.2 R-4 lists none of these — §7.2 R-4, §7.4`
- `Fold: O-1 — no gate report (engineer) — (INFO) rules older than 0045 take 5 to 9 s on some 64 KB commands; out of scope of 0045, candidate for a separate item — §13`
- `Fold: O-3 — no gate report (engineer) — (LOW) substitutions in unquoted heredoc bodies are judged; fixed before round 2; AppSec round 2 found no way through by reading — §7.2, REQ-7, AC-3`

- `Fold: A45-13 — docs/kanit/0045-appsec-r2.md — (LOW) no code change; accepted residual, named in README G-44. Text glued to the dash of a closed descriptor hides the next command word: >&-x script … in zsh (new with the A45-09 fix), >& -script … in bash (there before) — §7.2 R-3 R-4, §7.4`
- `Fold: A45-14 — docs/kanit/0045-appsec-r2.md — (LOW) no code change; accepted residual, named in README G-44. In zsh a shell's option after the target of >>|, >&| or &>| is not seen (bash 2>>| out -i); found by reading the code, no verdict run; QA round 2 runs the probes listed in the report — §7.2 R-4, §7.4`

QA round 2 ran the A45-14 probes: the gap is real (also `bash &>| out -i`), there on the base too; it stays LOW (`docs/kanit/0045-qa-r2.md` §6).

README row G-44 does not name the A45-10 shell options, the A45-12 forms and the here-string to an interpreter (C2-3) yet, and still says "çalıştırılmadı" for A45-14, which QA round 2 has now run. All four are corrected with the next README change.

The CEO's decision of 2026-12-23: 0045 is delivered with four open LOWs (D-1, the rest of Q-3, A45-13, A45-14; the limit is three), and the two new gaps (A45-13, A45-14) are written into README G-44. No change to `guard.js` or `guard.sh`. QA round 2 still runs; a further open LOW or a MEDIUM goes back to the CEO. Result: QA round 2 PASS; the further LOW (QR2-1) went to the CEO (see "CEO decisions" below).

AppSec corrected itself in the narrow check: its round 2 advice to clear the redirect state at the end of a command was wrong (zsh would read the real target as a command word), so the engineer rightly left it out.

## Accepted residuals (open, accepted before the signature)

| Id | Severity | Residual |
|---|---|---|
| D-1 | LOW | A script fed to an interpreter without its name or glob in the command (folder listing, variable, `grep` filter; also by pipe) still passes; G-44 (§7.4) names it. No clause (c) was added: R-3 refuses the fake-terminal combination without a stem word, and the accident is unlikely. |
| C2-3 | INFO | A here-string to an interpreter is not covered by R-6(b). |
| C2-4 | INFO | `command -v tmux` is refused in `auto`. It fails closed. |

## Residual from round 1 (open, decided by the main session)

| Id | Severity | Residual |
|---|---|---|
| Q-3 (rest) | LOW | A function that is called later with a fed input (`f() { bash; }; printf x \| f`), and `exec < file` before a shell, still pass. README G-44 names them (fold Q-3). §7.2 R-4 lists neither; the text of REQ-4 is wider. |

## Residual after the narrow check (open, accepted by the CEO on 2026-12-23)

| Id | Severity | Residual |
|---|---|---|
| A45-13 | LOW | Text glued to the dash of a closed descriptor hides the next command word (`>&-x script …` in zsh, `>& -script …` in bash). README G-44 names it. |
| A45-14 | LOW | In zsh a shell's option after the target of `>>\|`, `>&\|`, `&>\|` is not seen (`bash 2>>\| out -i`); found by code reading, verdicts run by QA round 2: real. README G-44 names it. |

## Carried from 0042

A-03 and A-06 are done with this delivery because their files are in `Unlocks:`. Both concern text and code that come with 0042; this branch did not hold them when this file was written. S-18, S-19 and the C-3 cases also depend on 0042 (header, `Depends on`).

- S-18 (MEDIUM): closes with this delivery (R-6, AC-12) only once its gates confirm it. Until then it stays an open finding on 0042. Status after round 1 (AppSec): narrowed, not closed; any S-18 command after a `$(...)` with an escaped quote, or after a heredoc body with an unpaired apostrophe, still passed. Closed only when round 2 confirms A45-01. D-1 also remains. Status after AppSec round 2: A45-01 is confirmed, but S-18 is not fully closed: by trace, one rare form still passes, where the command before `| xargs` closes a file descriptor (A45-09). It closes only when the narrow AppSec check and QA round 2 confirm the A45-09 fix; D-1 remains as accepted. Status after the narrow check: the A45-09 fix is confirmed by AppSec and by QA round 2. Every recorded form and the closed-descriptor form are refused; S-18 is not fully closed because of A45-13 and, by code reading, A45-14. The CEO accepts the rest as a LOW residual: when this delivery is on `main`, the MEDIUM that 0042 left open becomes this LOW residual. D-1 stays as accepted.
- S-19 (INFO): only the refusal text (§7.3) closes with this delivery, only once its gates confirm it. The over-refusal stays (§13).
- S-05 (INFO): the plain `node -e … cmdApply` route (REQ-1) and the `find -exec node {} apply` and `cat … | node - apply` routes (R-6) close with this delivery, once its gates confirm it (QA round 2 passed AC-1, AC-5 and AC-12 on head 430d0cf, which covers S-18, S-19 and S-05). The `=node -e` and `n{o..o}de -e` spellings are named by neither REQ-1 nor R-6 and stay open; whether the guard refuses them today was not tested.

## Open LOW count before the first gate round

3 against the limit of 3 (not above it): D-1 (accepted residual), F-1 and F-2 (folded above, open until a gate confirms them). F-3 is not counted: the gate table records it as covered by the §7.2 heading, with no change. One more open LOW takes the count to the CEO.

## Open LOW count after round 1

Only residuals that stay open after round 2 count: D-1 and the rest of Q-3, 2 of 3. F-1, F-2, A45-03, A45-04, Q-2, E-2 and the loop, `if` and `case` part of Q-3 are fixed, to be confirmed in round 2; any of them that round 2 leaves open is added to the count.

## Open LOW count after AppSec round 2

3 of 3 until A45-09 is confirmed: D-1, the rest of Q-3, A45-09. Once it is confirmed: D-1 and the rest of Q-3, 2 of 3. Any further open LOW while A45-09 is unconfirmed takes the count to the CEO (QA round 2 has since confirmed A45-09).

## Open LOW count after the narrow check

4, accepted by the CEO on 2026-12-23 (limit 3): D-1, the rest of Q-3, A45-13, A45-14. A45-09 is closed by AppSec and QA round 2; a further open LOW or a MEDIUM goes back to the CEO.

## QA round 2, audit and quality office

QA round 2: PASS on head 430d0cf, four new INFO (`docs/kanit/0045-qa-r2.md`). Audit: `docs/kanit/0045-audit.md`. Quality office: `docs/kanit/0045-quality.md`.

- `Fold: QR2-1 — docs/kanit/0045-qa-r2.md — (LOW: QA rated INFO, docs/kanit/0045-audit.md LOW, the higher rating wins) no suite case pins the string-literal clause of R-1(b). No code change now; binding on the next spec that changes harness/test/guard.sh: add the deny case node -e "x('./agency-config')" — §7.2 R-1, AC-1`
- `Fold: QR2-2 — docs/kanit/0045-qa-r2.md — (INFO) switching off R-5 changes the refusal text only, no verdict; other rules refuse the tested commands too — AC-2`
- `Fold: QR2-3 — docs/kanit/0045-qa-r2.md — (INFO) a script with any stdin redirect (sh scripts/build.sh < /dev/null) is refused in auto, as §7.2 R-4 says; run it without the redirect — §7.2 R-4`
- `Fold: QR2-4 — docs/kanit/0045-qa-r2.md — (INFO) README G-44 "not run" for A45-14 is out of date; E-1, O-1 and O-3 carried no gate report path (given below) — §7.4`
- `Fold: IA-1 — docs/kanit/0045-audit.md — (INFO) same README point as QR2-4; correct with the next README change, together with A45-10, A45-12 and C2-3 — §7.4`
- `Fold: IA-2 — docs/kanit/0045-audit.md — (INFO) this file still called QA round 2 open and counted 4 LOWs; corrected by this update — record only`
- `Fold: IA-3 — docs/kanit/0045-audit.md — (INFO) the question behind decision (a) did not name S-18; the question for decision (b) did — record only`
- `Fold: IA-4 — docs/kanit/0045-audit.md — (INFO) no gate checked what the host does when a hook times out. Per the official hooks page (https://code.claude.com/docs/en/hooks) the default timeout of a command hook is 600 seconds and a timed-out PreToolUse command hook does not block the call (read through a summarizing fetch, wording not verified). Goes with O-1 into the planned architecture assessment — §13`
- `Fold: QO-1 — docs/kanit/0045-quality.md — (INFO) docs/kanit/0042-audit.md, cited for A-03 and A-06, is not on this branch head; it is on main since merge a2cd15b (checked 2026-12-23) — AC-11`
- `Fold: QO-2 — docs/kanit/0045-quality.md — (INFO) residual, fails closed: a single-quoted literal '$(tmux ls)' inside an array body is refused (seen by AppSec, docs/kanit/0045-appsec-r2.md) — REQ-7`
- `Fold: QO-3 — docs/kanit/0045-quality.md — (INFO) the probe lists and scratch logs that the reports cite were not kept (AC-11 does not allow the JSON files in docs/kanit/); the reports hold the results — record only`

Report paths for the folds marked "no gate report": E-1, `docs/kanit/0045-qa-r2.md` §4 and §5 (closed); O-3, `docs/kanit/0045-qa-r2.md` §5 (closed, not mutated) and `docs/kanit/0045-appsec-r2.md` (by reading); O-1, no gate measured it, no code change, mentioned in `docs/kanit/0045-audit.md` §5 (IA-4 row).

## CEO decisions (both 2026-12-23, in chat)

- (a) Deliver with the four open LOWs D-1, the rest of Q-3, A45-13 and A45-14; the two new gaps written into README G-44; no change to `guard.js` or `guard.sh`.
- (b) Deliver with QR2-1 as the fifth open LOW, the test case deferred as in fold QR2-1. The question told the CEO that this answer also accepts S-18 as reduced from MEDIUM to LOW.

The two process deviations of `docs/kanit/0045-audit.md` §6 (engineer: Read tool after a refused Bash read; AppSec round 1: two other probe batches after a refused one) were reported to the CEO in chat on 2026-12-23, before decision (b).

## Open count after QA round 2

Open LOW: 5, all accepted by the CEO (limit 3): D-1, the rest of Q-3, A45-13, A45-14, QR2-1. Open MEDIUM or higher: 0.
