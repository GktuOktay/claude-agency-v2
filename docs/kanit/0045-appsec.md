# 0045 AppSec round 1 (saved by the main session from the unit's handback; the unit has no Write tool)

Spec: 0045
Gate: appsec
Round: 1
Head: guard.js sha256 adb1a883781ce4bf31f82f29e4d1d1ae71ed188874ea09047bac263a320bcf63 (guard.sh aed6e972..., README 0a63fb16...; diff 404 added, 6 removed)
Verdict: FAIL. No CRITICAL or HIGH. Two MEDIUM open; S-18 is only narrowed. Fix before applying.
Open findings: 8 (MEDIUM 2, LOW 2, INFO 4)

Suite run by the unit: exit 0, GUARD TESTS GREEN: 5327 passed, 0 failed. No finding below is covered by a test.
Lines are those of scratchpad/f0045/tree/guard.js at the hash above.

## A45-01 [MEDIUM] Ordinary quotes inside `$(...)` hide the rest of the command from R-1 to R-6, and cause a new false refusal
- Location: 779-787 (`bal`), used at 811, 817, 820, 842.
- Cause: `bal` skips from a quote to the next same quote. It does not honour `\"` inside double quotes and does not know heredoc bodies, so it returns too early or at end of text and the lexer reads the following commands as one quoted word.
- Run against both guards, mode `auto`:

| Command | Base | Changed | Should be |
|---|---|---|---|
| `V=$(echo "a (b)") && script -q /dev/null true` | rc 0 | rc 2 | rc 2 |
| `V=$(echo "a (\"b\")") && script -q /dev/null true` | rc 0 | rc 0 | rc 2 |
| `V=$(node -p "require('./package.json').version"); echo $V` | rc 0 | rc 0 | rc 0 |
| `V=$(node -p "require(\"./package.json\").version"); echo $V` | rc 0 | rc 2 | rc 0 (REQ-7) |

- Second trigger, by code trace: `git commit -m "$(cat <<'Q'` / `don't` / `Q` / `)" && script -q /dev/null true`. The apostrophe in the heredoc body has no partner, so `bal` returns end of text. This is the usual agent commit form.
- Impact: every rule of this spec is off for the rest of such a command, S-18 forms included. No gap id covers it.
- Fix: `bal` skips `\x` inside `"..."`, recurses into `$(...)` inside `"..."`, skips heredoc bodies up to their terminator; no closing character found: fail closed. Deny cases for both triggers, an allow case for row 4.

## A45-02 [MEDIUM] An apostrophe in a comment or JS regex flips the literal scan, so S-09 command 1 gets past REQ-1
- Location: 859-886 (`s45Scan`), consumed at 894-912. Code trace, not run.
- A `node -` heredoc with `// don't` before a harness load: the quote opens a literal that ends at the opening quote of the path, the path lands in `code`, and 895, 896, 902 and 907 all miss. Same for Python `# don't` before a subprocess call, and for JS `/'/g` before a load.
- Impact: REQ-1 and REQ-2 do not hold for ordinary commented heredoc programs. §7.1 describes the scan without comments: a spec gap the code follows. G-44 does not list it.
- Fix: run `s45Prog` on two readings, the present one and one that skips comments (`//`, `/* */`, `#`) and JS regex literals, and take the union of hits. Only tightens, so it fits a fold.

## A45-03 [LOW] Options with a separate value end the search early
- Location: interpreters 1056, 1067-1070; runners 721, 758-762. Code trace.
- `php -d a=1 -r '...'` (`a=1` read as the script), `node --unhandled-rejections strict -e`, `deno eval --ext ts`, `timeout --signal KILL 5 script`, `sudo --user bob`, `arch -arch arm64`; `flock f -c '...'` and `watch '...'` hold a shell string that is not read.
- Fix: the two-reading method already used for xargs (`run.maybe`, 764) for these tools; read `flock -c` and `watch` strings as payloads.

## A45-04 [LOW] Cubic time on Python text with many blank lines
- Location: 940 (`plain`). Not anchored, `\s*` crosses newlines, reruns on the whole prefix for each `subprocess`.
- Run: 35,017 characters (8,000 blank lines, then 1,500 `import subprocess` lines): 204 ms on base, still running at 40 s on the changed guard.
- Fix: test only the current line (from the last `\n` or `;`) and use `[^\S\n]*`.
- Other timings: 4,000 `-exec` actions 901 ms (quadratic); 48 nested `eval $(` 251 ms.

## A45-05 [INFO] False refusals in `case` patterns and arrays
`case $x in sh|bash|zsh) ...` as a fed shell (838, 1046); `case $1 in tmux|screen) ...` and `arr=(a script b)` as R-3 (744, 1031). Not in A-1. Fix: skip the whole pattern list and array body.

## A45-06 [INFO] Parts of rules with no proving test
- R-1(a) for a string literal (895) and R-1(c) (904, first half) could be removed and the suite would stay green. Add `node -e "x('./harness/bin/approval.js')"` and `node -e "require('./harness/lib')"`.
- No case seen for: createRequire, _load, spec_from_*, Worker, popen(, proc_open(, shell_exec(, Deno.run, qx / %x / Perl backtick, -ok / -okdir, flock, watch, taskset, stdbuf, caffeinate, ionice, coproc, sandbox-exec, /proc/<x>/fd/<n>, --require=, an R-5 preload.
- In `auto`, `deny` prints one shared text, so a deny case does not show which rule fired.

## A45-07 [INFO] Two small gaps against §7
- `createRequire(<not literal>)` is not refused: 907 checks only require, module, import; §7.2 R-1(c) lists it as a load call.
- `export NODE_OPTIONS=...; node -e 1` is not read as a preload: 1054 sees only the same command.

## A45-08 [INFO] Stem list is a copy
`S45_STEMS` (725) repeats `GUARDED_STEMS` (1832) plus `agency`. Share one constant.

## S-18: NARROWED, not closed
The three recorded forms with their variants are refused and tested. Remaining: any S-18 command after a `$(...)` whose text has an escaped quote, or a heredoc body with an unpaired apostrophe. D-1 also remains (accepted). The CEO accepted S-18 on 0042 only until this delta delivers; this version does not meet that until A45-01 is fixed and re-checked.

## Rule map
R-1 `s45Prog` 895, 896, 904, preloads 1085. R-2 905-943. R-3 `s45View` 1030-1031, 900, 1086. R-4 1012, 1032-1049. R-5 897, 899, 1087. R-6 `s45Launch` 997, `s45Glob` 949, `s45Stem` 992, feed 1014-1016 and 1073, decision 1106. F-1 728, 1062-1064 done. F-2 919 done. REQ-6 done. S-19 text 2053 done. C-3, A-03, A-06, AC-10 done.

## Other
- The change opens no path the base refused. Seen, not raised: while/if bodies fed by a pipe, `env -S` (G-43 (8)), run-time command names such as `$(which script)` (G-44).
- Errors fail closed (uncaughtException exits 2, the hook has `|| exit 2`).
- LOW count: F-1 and F-2 closed; open LOWs D-1, A45-03, A45-04.
- Two live-guard refusals (a probe batch, a grep over logs), neither repeated. Two later batches with other commands passed; the A45-01 rows test the same function as the refused commit case, with different commands. Reported for the main session to judge.
- Not checked: items marked "trace"; mutation; AC-8 red run on the final test file; AC-11, lint, check, CI; host behaviour on a hook timeout; no secret or dependency scanner run.

Probe list: probes-appsec-r1.json in this folder.
