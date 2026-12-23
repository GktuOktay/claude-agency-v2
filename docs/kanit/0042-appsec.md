# AppSec report: spec 0042 modes and onboarding | Rounds 1-7
Final state: round 7, head 3c06922, PASS for the delta; S-18 MEDIUM open and waiting for the CEO. Earlier rounds follow unchanged.

## Round 1
# AppSec report: 0042 modes and onboarding | Stop: B (code) | Round 1
Spec: 0042 (Lane 3, signed edafa5b980a8) | Gate: appsec | Round: 1 | Head: e7c2e24c7a516401bcd2fb6d171e22a68d727688 | Base: 43fd998
Summary: CRITICAL 0 · HIGH 0 · MEDIUM 1 · LOW 2 · INFO 2
Verdict: NOT CLEAN. No HIGH+, so no CEO stop. S-01 (MEDIUM), S-02 and S-03 (LOW) are open. The delivery changes harness/, so every open finding blocks merge exception 1. A fix round is needed.

## S-01 [MEDIUM] Guard: hiding the interpreter word or using an unlisted wrapper lets mode/plan/onboard run (spec 7.3)
Location: harness/guard.js:1329-1333 (the `bare` matcher, `ag` detection, `AGENCY_WRAPPERS` at :92)
What: agency.js is detected only when (a) a literal interpreter (INTERP) has it as its script operand, or (b) a bare word sits at the first command position or after a listed wrapper or interpreter. agency-config.js is detected by its basename in any word. So spellings that agency-config apply refuses still pass for agency.js. Spec 7.3 says agency.js "is treated like agency-config.js apply ... in every spelling and wrapper refused there", and "any other first word (flag, variable, unknown) counts as apply".
Evidence (guard.js run in auto mode, temp HOME, main session and polyglot-engineer, same answers; probe: scratchpad/0042-gates/probe/probe.js):
  allow  $(which node) harness/bin/agency.js mode maximum
  allow  N=node; $N harness/bin/agency.js mode maximum
  allow  "$(command -v node)" harness/bin/agency.js mode maximum
  allow  $(which node) harness/bin/agency.js onboard /tmp/foreign
  allow  $(which node) harness/bin/agency.js            (no subcommand)
  allow  screen -dm $(which node) harness/bin/agency.js plan pro   (/usr/bin/screen is on this host and gives a pty)
  allow  P=python3; $P /tmp/ptyhelper.py $(which node) harness/bin/agency.js mode maximum
  allow  echo "require('./harness/bin/agency.js')" | $(which node)
  allow  nice|command|time|caffeinate|stdbuf -o0  agency mode maximum   (wrapper `agency`, if installed)
  allow  printf 'agency mode maximum\ny\nexit\n' | script -q /dev/null env -uc zsh -i   (any word matching /^-[a-zA-Z]*c/ switches off the stdin-shell check at :1339)
  allow  harness/bin//agency.js mode maximum ; cd harness/bin && ./agency.js mode maximum   (not runnable today: the file mode is 100644)
  Same class, refused for the sibling rule: deny $(which node) harness/bin/agency-config.js apply d t ; deny N=node; $N ...agency-config.js apply ; deny nice node ...agency-config.js apply
Exploit path (not executed, because running it would perform the CEO-only command): `screen -dm -S x $(which node) harness/bin/agency.js mode economic` gives the child a controlling pty, so openTty() at agency.js:76 succeeds. Then `screen -S x -X stuff $'y\n'` answers the one question, and agency.js:141 writes ~/.config/agency/user-profile.yml. The same path works for `onboard <dir>`, which writes .agency/project.yml, .claude/settings.json and unit links in a directory the agent names.
Impact: an agent changes the CEO's model profile for every project, or onboards a directory, without consent. The floor still keeps gate units at sonnet or above, and every write is reversible (`mode balanced`, `install-project.sh --unlink`). It needs a deliberate evasion, not an accident.
Severity: MEDIUM (moderate impact × deliberate but low-effort exploit with stock tools).
Recommendation (by class, not by instance):
  1. Detect agency.js like agency-config.js: any word whose basename is agency.js or `agency` after bin/, in both readings, whatever the command word.
  2. Allow only when the next word is literally `models`.
  3. In a segment that names agency.js, bin/agency or the `agency` token, refuse a dynamic command word ($X, $(...), backticks, "$(...)").
  4. For the `agency` wrapper token, refuse it in any word position unless `models` follows (path parts such as harness/agency/ and .agency/ stay free).
  5. In the stdin-shell check, look for -c only as an option of the shell word itself.
  Add guard.sh deny cases for every allow line above, plus a deny case for `screen -dm`.

## S-02 [LOW] Session start re-reads the profile by path after its fd-based safety check (TOCTOU)
Location: harness/session-start.js:158-169 (profileState opens O_NOFOLLOW|O_NONBLOCK, fstats, closes) then :178 resolveModels -> harness/bin/agency-config.js:580-583 (readUserProfile: lstat, assertSafeFile lstat at :552, then fs.readFileSync(file) by path: follows a symlink, blocking open, no 4 KB cap, no owner or mode check)
Evidence: the code order above. Spec 7.4 says the profile is "read only if ... opened O_NOFOLLOW|O_NONBLOCK". The bytes that are read come from a second, unchecked open.
Impact: a same-user racer that swaps the file for a FIFO or a symlink to a large file between the lstat and the read can stall session start until the hook timeout, or make it read a big file. The content is validated and never printed (enum-only output), so nothing leaks. Writing to ~/.config/agency is already denied to file tools and in Bash.
Recommendation: read the bytes from the fd that profileState opened (fstat, then read at most 4 KB from that fd) and pass the text to validateUserProfileText. Do not call readUserProfile by path. Add a test that swaps the file between the check and the read (a stub fs or an injected hook in the test only).

## S-03 [LOW] onboard's consent list leaves out the exclude file the installer writes outside <dir>/.git
Location: harness/bin/agency.js:292-295 (lists <dir>/.git/info/exclude only when <dir>/.git is a directory); harness/bin/install-project.sh:88 (rev-parse --git-common-dir) and :104 (writes <common-dir>/info/exclude)
Evidence: code reading, not run (running it needs onboard on a pty). When <dir> is a linked worktree (.git is a file) or a subdirectory of a repo, the installer writes the exclude lines into the main repo's or the parent repo's info/exclude, but the target list shown before `y` does not name that file. Spec §8 row "Consent narrower than writes"; AC-7 covers only a fresh repo root.
Impact: one extra file outside the shown list is changed. Its content is fixed (`# agency 0017` block) and the change is benign and reversible.
Recommendation: get the exclude path the same way the installer does (hardened `git rev-parse --git-common-dir`, empty env) and list it. Add AC-7-style snapshot cases for a worktree and a subdirectory.

## S-04 [INFO] `agency.js models` reads the profile without the owner, mode and size checks that session start applies
Location: harness/bin/agency.js:38 -> agency-config.js:580. Read-only command, output is enums only. Recorded for consistency, nothing to do unless S-02's fix is shared.

## S-05 [INFO] Pre-existing, out of 0042 scope (§13, appsec S-09)
`node -e "require('./harness/bin/agency-config.js').cmdApply(draft,target,root,opener)"` is allowed by the guard. cmdApply takes an injectable opener (export predates 0042: `git show 43fd998:harness/bin/agency-config.js` line 883), so an agent can do a config apply without a terminal. Not counted against 0042. The separate spec named in §13 should cover it.

## Checked, no finding
- Profile writer: dir 700 and file 600, tmp O_CREAT|O_EXCL|O_NOFOLLOW, symlinked file or dir refused, re-checked before rename (agency.js:98-121). Tests: modes.test.js:253, :261.
- onboard: control characters in <dir>, symlinked .agency/project.yml/.claude/settings*.json, invalid config all refused before the terminal check. The check runs again before each write. The installer gets an argument list with env {PATH,HOME}. Draft lives in mkdtemp and is removed. Tests: onboard.test.js:195-271, including the swap at the final question and the fsmonitor marker.
- agency-config apply: symlinked dir or target refused, exclusive no-follow tmp (test onboard.test.js:233). deskHoldsRecords git gets -c core.fsmonitor=, -c core.hooksPath=/dev/null, --no-pager, env {}. Checked that git still resolves with an empty env.
- Untrusted YAML: the parser rejects control characters and __proto__/constructor keys (checked: proto_key), unknown keys, modes, plans, units and models. The floor is applied in modes, custom, profile and project layers.
- Output: models and session-start lines print only enum values and filtered names. Errors print a code plus basename:line. Tests prove that injected text is not echoed (modes.test.js ZQ-SECRET cases). No home path in stdout of models.
- Inline/stdin programs naming agency.js with a literal interpreter: denied. `models` with extra args: guard allows, agency.js exits 2.
- Secrets: no keys or tokens in added lines.
Tests run on the head: `sh harness/test/agency.sh` rc=0, "agency: 546 passed, 0 failed" (scratchpad/0042-gates/agency-test.log). `sh harness/test/guard.sh` rc=0, "GUARD TESTS GREEN: 3657 passed, 0 failed" (scratchpad/0042-gates/guard-test.log). No SKIP lines.
Not scanned: dependency audit (no new dependency, Node built-ins only); session start not run end to end (its name may not be used in Bash); DAST not applicable; S-01 and S-03 exploit paths not executed (they would run the CEO-only command).

## Round 2
# AppSec 0042 round 2 (head def615a, r1 head e7c2e24)
Verdict: FAIL (NOT CLEAN). CRITICAL 0 HIGH 0 MEDIUM 3 LOW 0 INFO 1.
Closed: S-02, S-03, S-04. S-01 instances closed; class open via S-06/S-07/S-08.
S-06 MEDIUM: stdin-shell operand exemption (guard.js:1364-1371, SHELLS at :227) lets `| bash /dev/stdin`, `bash -o posix`, `bash --`, `bash +x`, `/dev/fd/0`, heredoc to /dev/stdin, `script ... zsh -i -o nocorrect` (regression from r1), script file written in same command, and ksh/dash/csh/tcsh/fish through. Mechanism proven with stand-in probe/ttyask.js via `script -q /dev/null bash /dev/stdin`. Fix: in a command naming agency, refuse any shell in command/wrapper position unless its own options have -c; drop operand exemption; extend shell set.
S-07 MEDIUM: AGENCY_READERS (guard.js:95-96, :1340, :1353) exempts whole segment and includes runners (find -exec/-execdir/-ok, awk system()/print|"sh", git -c core.pager/core.sshCommand, sort --compress-program) and feeders (echo, printf, tee -> xargs sh -c). Fix: match agency.js by basename in any word like agency-config.js; drop or narrow exemption to pure readers with no executor anywhere in the command.
S-08 MEDIUM: interpreter with script word `-` or `/dev/stdin` (guard.js:1361) passes: `sed ... agency.js | node - mode maximum`, `cat agency.js | node /dev/stdin ...`. Proven with `models`. Fix: treat -, /dev/stdin, /dev/fd/*, /proc/self/fd/* as stdin program.
S-05 INFO: pre-existing cmdApply via node -e, and `cat agency-config.js | node - apply` (spec 0045 scope).
Context: two-call copy/rename route accepted by spec §8.
Tests: guard.sh 3789/0, agency.sh 554/0. Probe files: probe/r2cases*.txt, r2*.out, ttyask.js.

## Round 3
# AppSec 0042 round 3 (head d08adf5, r2 head def615a)
Verdict: FAIL (NOT CLEAN). CRITICAL 0 HIGH 0 MEDIUM 1 LOW 1 INFO 3.
Closed: S-06, S-07, S-08, QA-R2-01 (~490 re-runs, all earlier agency.js bypasses refused).
S-09 MEDIUM: NODE_OPTIONS preload (prefix, env, export, --env-file) rewrites process.argv before main (agency.js:482); guard.js:1399-1403 checks only interpreter words, :1301 NODE_OPTIONS check only for desk modules/tt. A `models` command with a NODE_OPTIONS data: URL preload is allowed. Mechanism shown with stand-in probe/standin-r3.js under script pty. Fix: allowlist - when the agency name appears, pass only one segment `[node] <path>/agency.js models [--lane 1|2|3] [--all]` with no assignment/export/env/wrapper/interpreter flag; tests per class (NODE_OPTIONS prefix/env/export, --env-file, --run, --test, -C).
S-10 LOW: wrapper path spellings `./agency`, `harness/bin/./agency`, `bin//agency`, `/opt/x/agency` not matched (guard.js:1354-1355). No wrapper installed. Allowlist closes it.
S-05 INFO (0045 scope): agency-config apply via node -e cmdApply, cat|node - apply, find -exec node {} apply.
S-11 INFO: rg --pre node, node --test, GIT_EXTERNAL_DIFF=node -> usage exit 2, harmless.
S-12 INFO: two-call routes (.git/config diff.external, /opt/homebrew/bin shim) - spec 8 accepted.
Tests: guard.sh 4074/0, agency.sh 561/0. Files: r3tree/, probe/r3cases*.txt, r3-*.out.

## Round 4
# 0042 appsec round 4 (head 6f63aa8), saved by the main session from the unit's handback

Spec: 0042 · Gate: appsec · Round: 4 · Head: 6f63aa8 (input: git diff d08adf5 6f63aa8)
Verdict: FAIL. CRITICAL 0 · HIGH 0 · MEDIUM 1 · LOW 0 · INFO 4.

Closed: S-09 (guard.js:1426-1428 refusal + allowlist 1430-1449, AGR4 rows), S-10 (basename match guard.js:1363), S-02, S-03.

Open:
- S-13 MEDIUM: zsh glob grouping / alternation / glob qualifiers (`agen(c)y.js`, `agen(cy|q).js`, `lint.js(:s/lint/agenX/:s/X/cy/)` with `setopt bareglobqual`, `#q` with extendedglob, inside `zsh -c`) hide the tool name; DYN/GLOB patterns (guard.js:136-137) and agGlob (1364-1376) miss them; segment split at 1378 cuts at `|`. Live: `node harness/bin/agen(cy|q).js mode zzz` reached the mode branch (usage, exit 2) through the host guard. Same trick passes `(t)t.js flush` and `agen(c)y-config.js apply` (0045 scope). Recommendation: treat zsh pattern syntax in a command word or interpreter script word as dynamic, fail closed; in the agency block any non-literal `[A-Za-z0-9_./-]+` script/command word counts as naming the tool; refuse setopt/emulate/zsh -c with such a word; one test per class.
- INFO S-05 (0045 scope, now also via S-13 syntax), S-11, S-12 (absolute `/node` and `/agency.js` paths: two-call route, §8), S-14 (`git diff --output=<path>` / `git log --output` / `git format-patch -o` write any path; `--out=` abbreviations miss the reader filter at guard.js:1350; G-17 class, predates 0042, name it in 0045).

Not run: guard.sh on probe/r4tree was still running at handoff (0 FAIL so far, probe/r4-guardsh.log); agency.sh; round-3 case files against 6f63aa8.
Evidence: probe/r4a.txt..r4f.txt, probe/r4probe.js, probe/r4tree/.
Unit could not write this file: host guard refused its heredoc (content named NODE_OPTIONS and the tool). Not worked around.

## Round 5
# 0042 appsec round 5 (head f31a78c), saved by the main session from the unit's handback

Spec: 0042 · Gate: appsec · Round: 5 · Head: f31a78c (input: git diff 6f63aa8 f31a78c)
Verdict: FAIL. CRITICAL 0 · HIGH 0 · MEDIUM 1 · LOW 1 · INFO 5.

Closed: S-13 for the classes it named (grouping, alternation, qualifiers, `(#`, setopt/emulate/`set -o`, `zsh -o`, inside `zsh -c`/eval/heredoc, behind `script -q zsh`); new block guard.js:843-962.

Open:
- S-15 MEDIUM: hiding the interpreter word skips every interpreter-keyed name check. zsh equals expansion (`=node` -> node path, default on) and brace ranges (`n{o..o}de` -> node, `agen{c..c}y.js` -> agency.js). Basenames `=node`, `n{o..o}de` miss INTERP (guard.js:86), so scriptDyn/DYN (1408-1411) and nonLit's script branch (1520-1529, no `{` or `=`) never run; agGlob (1483-1487) knows only `* ? [`; the zsh block sees no `(`. Example: `=node harness/bin/agen{c..c}y.js mode maximum`, also `n{o..o}de ...`, also inside `zsh -c`. Same reaches tt.js / agency-config.js (0045). Evidence: zsh semantics run on host (`=ls` -> /bin/ls, `n{o..o}de` -> node, `x{c..e}y` -> xcy xdy xey); guard path by code reading; offline probe denied by the auto-mode classifier (not worked around). Recommendation: in the agency block any command word not `^[A-Za-z0-9_./-]+$` names the tool; apply DYN + nonLitW to the first non-assignment word and to the word after any non-literal command word; tests `=node ...{c..c}...`, `n{o..o}de ...`, `zsh -c '=node ...'`, tt variants.
- S-16 LOW: REPARSE (guard.js:850) lacks `script` with no command (runs $SHELL reading stdin), `vi/vim/nvim/ex` (`-c '!cmd'`), `env -S`/`--split-string`; quoted word basename taken over whole quoted text (guard.js:946), so `env -S 'zsh -c ...'` and `git -c alias.x='!zsh -c ...'` never count as a shell. Code reading only. Matters for agency only with S-15.
- S-17 INFO: over-refusal small: denied `arr+=(x)`, `[[ $x =~ ^(a|b)$ ]]`, `zsh -df -c ls`; allowed git commit heredocs, gh PR body heredoc with `f(x)`, `$((1+2))x`, `for ((...))`, `set -euo pipefail`, `bash -c $'...'`, python heredoc, `IFS=$'\n'`.
- INFO carried: S-05 (0045; now also via S-15), S-11, S-12 (§8 two-call), S-14 (0045, git --output writes).

Tests: fresh head copy guard.sh GREEN 4419/0 (probe5/guardsh.log).
Blocked, not worked around: host guard refused a reader naming tool files; host guard refused heredoc case file c1.txt; classifier denied a glob grep on tool source; classifier denied writing/running payload case file c2.txt.
Not run: agency.sh; round 3/4 case files against f31a78c; dependency scan (no dependency change).

## Round 6
# 0042 appsec round 6 (last), head eec29af, saved by the main session from the unit's handback

Spec: 0042 · Gate: appsec · Round: 6 (last) · Head: eec29af (input: git diff f31a78c eec29af)
Verdict: PASS for the round-6 fold. CRITICAL 0 · HIGH 0 · MEDIUM 1 (new, carried to 0045 per CEO round-6 decision) · LOW 0 · INFO 6.

Closed (live host guard at eec29af): S-15 (`=node ... agen{c..c}y.js mode zzz`, `n{o..o}de ...`, `zsh -c '=node ...'` refused), S-16 (`script -q` stdin, `git -c alias.x='!zsh ...'`, `vim -es -c '!...'`, `env -S` refused; echo controls allowed), QA-R4-02 (`cat =(echo x)` refused).

Open, carried to 0045:
- S-18 MEDIUM: a glob naming the tool as an argument of a non-interpreter command, then run by `xargs node` / `find -exec node`, passes. guard.js:1559-1565 `globAt` only counts first-word or after-interpreter globs; `AG_LEAD` (1524), `leadWord` (1528), `cmdPos` (1556) are dead code (cmdPos never read; predates this diff). Live evidence (invalid `mode zzz`, nothing changed): `echo harness/bin/agen?y.js mode zzz | xargs node`, `ls harness/bin/agen?y.js | xargs -I{} node {} mode zzz`, `find harness/bin -name 'agen?y.js' -exec node {} mode zzz \;` each reached agency.js usage. Second layer holds: profile writes need /dev/tty and a typed answer (agency.js:80-81); `script -q ... sh -c "find ... -exec node ..."` refused; `xargs script -q /dev/null node` not tested (classifier denied, not worked around). Recommendation for 0045: any glob word matching the tool names it in any position (readers still via agReader/printOnly; at minimum use cmdPos in globAt); a pipeline ending in `xargs <interp>` or `find -exec <interp>` names the tool when any word matches agGlob; tests for the three commands.
- S-19 INFO: over-refusal; `"$SHELL" -c 'echo ok'` refused with the misleading agency message (nonLitCmd 1578-1609); heredoc file write naming the tool and `git commit -m '... agency models ...'` refused (predate: tok(full) 1547, `<<` excludes printOnly 1656). Allowed: compound `cd && wc && grep -c -F`, `git commit -F file`. Recommendation: own message for the dynamic-command-word refusal (0045).
- INFO carried: S-05, S-11, S-12, S-14 (0045), S-17.

Tests: guard.sh on fresh head copy GREEN 4536/0 (probe6/guardsh.log). No test covers S-18.
Blocked, not worked around: host guard refused `grep -n "agency" harness/guard.js | ...` (read with Read instead); host guard refused heredoc case file + cp of p.js (no offline probes this round); classifier denied the `xargs script ... node` probe.
Not run: agency.sh, full check, dependency scan (no dependency change).

## Round 7
# AppSec report: 0042 modes and onboarding | Stop: B (code) | Round 7 | Head 3c06922 | Input: git diff eec29af 3c06922

(Saved by the main session from the unit's handback; appsec has no write tool.)

Summary: CRITICAL 0 · HIGH 0 · MEDIUM 1 (S-18, carried) · LOW 1 (S-21, new, folds text) · INFO 7 (S-05, S-11, S-12, S-14, S-17, S-19 carried; S-20 new)
Verdict: PASS for the delta 3c06922. This is not a clean gate: S-18 is an open MEDIUM and needs a CEO answer (section 3).

## 1. Delta
- `git diff --stat eec29af 3c06922` names only `harness/test/fixtures/agency/modes.test.js` (+2 -1). The worktree is detached and clean. No product code changed, so the round 6 findings and closures on product code stand.
- `modes.test.js:484` accepts two full strings. Exit code 0, empty stderr and every other byte of the line stay pinned. The second string is the 43fd998 literal (:468) with `en tabtab dotnet` replaced by `en local dotnet`. No third value, extra line or injected text can pass.
- Security-relevant regression hidden: none that blocks. One loss of coverage, S-20.

### S-20 [INFO] The AC-6 pin no longer detects a change in which desk default is chosen
Location: `harness/test/fixtures/agency/modes.test.js:483-484`
Evidence: both words pass on every host. `git grep` over `harness/test` for `defaults:` and the two literals finds one other assertion, `harness/test/fixtures/desk/detector.test.js:69-70`. It checks the stack word (`dotnet`, `react`, ...), not the desk word. I found no test that ties a host condition to `tabtab` or `local`.
Impact: if the selection flipped on a host (`local` to `tabtab` or back), this pin would stay green. The line only suggests an onboarding default, and an onboarding write still asks for `y`. No trust boundary moves.
Recommendation: later, set the host signal inside the test and expect one string per state. Not needed for this delivery.
Not verified: which host signal selects the word. My search was refused (see "Blocked").

## 2. Folds file (`docs/kanit/0042-folds.md`, main checkout, uncommitted)
Checked against appsec r1 to r6.

Fold lines: id, round and fix commit agree with my reports for S-01, S-02, S-03, S-04, S-06, S-07, S-08, S-09, S-10, S-13, S-15 and S-16. All are closed. The fold lines carry no severity (the fold format does not ask for one). From my reports: MEDIUM S-01, S-06, S-07, S-08, S-09, S-13, S-15; LOW S-02, S-03, S-10, S-16; INFO S-04.
- S-01: "fix def615a" closed only the listed instances. Round 2 kept the class open through S-06, S-07 and S-08, fixed in d08adf5. Suggested addition: "class closed with S-06 to S-08, d08adf5".

Residual rows:
- S-18: reads correctly as an open MEDIUM that no test covers and that nothing covers today. The 0045 statement is right: REQ-7 (0045:35) keeps the present answer for anything REQ-1 to REQ-5 do not name, and none of them names a glob argument run by `xargs node` or `find -exec node`. The delta is marked as proposed and not signed. The mitigation text understates the risk, see S-21.
- S-05: INFO, correct. The `node -e ... cmdApply` claim is right: 0045 REQ-1 (0045:29), R-1(b) (0045:70), and AC-1 (0045:42) lists that command in two forms. It stays open until 0045 is delivered. One gap: the row also says "also in S-13 and S-15 spellings". 0045 §7.1 (0045:59) defines an inline program by an `INTERP` command word, and AC-1 has no `=node -e` or `n{o..o}de -e` case. Those spellings should be listed under the delta, not under REQ-1. Whether the guard refuses them today was not tested.
- S-14, S-19, S-11, S-12: id, severity, state and description match.
- S-17: matches. The closed part is confirmed, `harness/test/guard.sh:2437` has `dk allow $who auto 'arr+=(x)'`.
- QA-* rows: not my findings, not checked.

### S-21 [LOW] The S-18 record claims a second layer that was not fully tested, and names too small an impact
Location: `docs/kanit/0042-folds.md:30` and `:36`
Evidence:
- Both places say the second layer holds because a profile write needs `/dev/tty` and a typed answer. Round 6 recorded that `xargs script -q /dev/null node` was NOT tested (the classifier denied the probe). Only `script -q ... sh -c "find ... -exec node ..."` was seen refused. Round 1 (S-01) described how a pseudo-terminal helper such as `screen` or `script` can supply both the terminal and the answer. So the layer holds against a plain S-18 command, but it is unproven when S-18 is combined with a pseudo-terminal helper.
- The text names only the profile write. S-18 reaches `agency.js` with any subcommand. Per round 1, `onboard <dir>` also writes `.agency/project.yml`, `.claude/settings.json` and unit links in the named directory.
Impact: the CEO would accept S-18 on a stronger mitigation than was shown. S-18 stays MEDIUM: it takes deliberate evasion, the writes are reversible, and the gate-unit floor holds.
Recommendation, replace the sentence in both places with: "A plain S-18 command still meets the `/dev/tty` prompt. Not tested: S-18 combined with a pseudo-terminal helper (`xargs script -q /dev/null node ...`), which could answer the prompt. Reach: `mode`, `plan` and `onboard`, not only the profile. 0045 REQ-3 would refuse the terminal helper once delivered, not S-18 itself."

Other text corrections (no severity):
- Line 3 "Head at close: eec29af" and line 26 "open at eec29af" are out of date. The head is 3c06922.
- Line 28 says appsec round 6 was the last round. Add round 7 on 3c06922, plus S-20 and S-21. With S-21 the open LOWs are 3 (limit 3); correcting the text closes S-21 and returns the count to 2.
- Every fold cites `docs/kanit/0042-appsec.md` or `docs/kanit/0042-qa.md`. Neither exists in the main checkout yet. The saved appsec report must hold all rounds, or the "(round n)" references point to nothing.
- 0045 cites "appsec S-09 (INFO), 0042 gate round 1" for the `cmdApply` issue. In this folds file S-09 is the `NODE_OPTIONS` finding, and the `cmdApply` issue is S-05. One line saying so avoids a wrong trace.

## 3. CEO escalation
HIGH or above: none. Two items need the CEO:
1. S-18 (MEDIUM). The recorded decision of 2026-12-23 accepts, as a class and in advance, bypasses found after round 6, "carried to 0045". S-18 was found afterwards, and signed 0045 does not carry it. The acceptance therefore rests on a condition that is not met. Recommended question: "Do you accept S-18 as an open MEDIUM on 0042 until a delta of 0045 is signed and delivered?" Recommendation: yes, with the S-21 wording, and sign the 0045 delta next. I could not confirm the original decision in a decision record: `docs/KARARLAR.md` has no line matching `0042`, `S-18` or `round 6`. TabTab was not checked.
2. Commit 3c06922. It landed after the last allowed fix round, and the folds file says "CEO answer pending". I have no security objection to it. The answer is still required.
Merge into `main`: the PR changes a line under `harness/test/` and has open findings, so exception 1 does not apply and the merge goes to the CEO.

## Blocked, not worked around
My command was one `grep` over three product files, including the session-start hook, for the desk word. Refused verbatim: "BLOCKED by company guard: masaüstü kanca dosyaları (desk-hook, desk-floor, session-start) bir Bash komutuyla çalıştırılamaz, yüklenemez veya adlandırılamaz." I did not look for that answer in product code by another route. The S-20 coverage check read test files only. The loop hook also gave a budget warning at 16/20 and did not run one Read; I repeated that Read once with a narrower range, as its message allows.

## Not run
Guard probes (as briefed), `guard.sh`, `agency.sh`, `modes.test.js`, the full check, CI status, and the dependency scan (no dependency change in the delta).

## Shape B
Spec: 0042
Gate: appsec
Round: 7
Head: 3c06922
Verdict: PASS (delta 3c06922; not a clean gate, S-18 needs the CEO)
Open findings: S-18 MEDIUM (0045 delta proposed, not signed; CEO answer needed) · S-21 LOW (folds text, closes when corrected) · S-20 INFO · S-05 INFO · S-11 INFO · S-12 INFO · S-14 INFO · S-17 INFO (partly closed) · S-19 INFO

Skipped: no tests or probes were run this round. Main risk to know: S-18 combined with a pseudo-terminal helper is untested.

## Round 7 addendum: rating of Q-1 (Stop B, head 3c06922, code reading only, nothing run)

(Saved by the main session from the unit's handback; appsec has no write tool.)

**1. Correct? Yes, and slightly too narrow.**
- **State:** `.claude/settings.json` exists, is valid JSON, and has a `hooks.SessionStart` command exactly equal to `node "<this checkout>/harness/session-start.js"` (install-project.sh:111, 118). Hooks state is `present` or `other`. It cannot happen with `none`, because no settings file exists then.
- **Before `y`:** the edit and the backup are both missing. `installerTargets` adds the settings file only for `none` (agency.js:274-277), and line 432 prints only the state word.
- **After `y`, `other`:** the installer output is printed, including `settings: pre-0017 SessionStart entry removed (backup ...)` (agency.js:461). The user learns of it, but too late.
- **After `y`, `present`:** the output is dropped (agency.js:457-458), so the user never learns of it. Spec 7.2 step 7 allows hiding the merge list, not this notice.
- **Also not listed:** stale links that are removed (install-project.sh:71; only a count is printed), and the `info/exclude` rewrite when the unit list only shrinks. agency.js:300 lists that file only if a wanted line is missing, but install-project.sh:96-104 also writes it to drop lines. The exclude case is new; I add it to Q-1.
- AC-7 is still met, because it covers a first run on an empty project. REQ-7 and the §8 row "One list before `y`" are not met in these states.

**2. Most that can change unshown**
- **Settings:** only hook items with that exact command are removed, plus a group, `SessionStart` or `hooks` left empty by it (119-126). A matcher on such an emptied group goes too. Other settings keep their values. The file is re-serialised, so formatting changes and duplicate JSON keys collapse to the last one. No permission or hook is added; guard, gate, loop and deny entries are untouched.
- **Links:** any symlink in `.claude/agents` or `.claude/skills` pointing into this checkout and not wanted by the config is removed (43, 71). This includes one the user made by hand. There is no backup and no name is printed, but the link target survives and the link can be recreated.
- **Backup:** a full byte copy made before the edit, exclusive create, then mode 600 (129). If the copy fails, the settings are not edited. It is not in the exclude block, so `git add -A` could stage it.
- **Settings write:** exclusive temporary file, then rename (130-132): atomic, and a symlink at the temporary name is not followed. The source is protected by `lstat` and then a read by path, not by `O_NOFOLLOW`. A same-user process could race that, or lose a concurrent edit made between read and rename.
- **Exclude write:** no-follow, but truncated in place with no backup (104), so not atomic. User lines are kept, except link-pattern lines directly under our header.

**3. Severity: LOW.** It is a gap in what consent shows, not a consent bypass. The CEO still types `y` for this directory, and the installer run is the approved action. The content is fixed and not attacker-controlled, no privilege is gained, no enforcement is removed, and the settings can be restored. It would be MEDIUM if user-owned settings were lost without a backup, or if a permission or hook were added unseen. Same class as S-03 (LOW).

**4. Accept or fix?** On security grounds it may stay as a residual on 0042, with a separate quick spec. Two conditions:
- **The CEO decides.** Signed REQ-7 is unmet in this state, and quality-office counts 4 open LOWs (limit 3). It also stays an open finding under `harness/`, so merge exception 1 does not apply while it is open.
- **Record it in the folds file with the wider scope above** (links and exclude file).

**Smallest fix, in `agency.js` only:** let `installerTargets` also list (a) the settings file and `settings.json.agency-bak-<time>` when the old command is present, (b) each link to be removed, marked as a removal, (c) the exclude file when lines will be dropped. In the `present` branch, print the installer's lines except the merge list. Add two tests that compare a snapshot diff with the list: `present` plus the old entry, and a narrowed unit list.

### S-22 [INFO] `present` can report `onboard: done` after a failed link step
agency.js:457 accepts installer exit 1 as normal. The script runs under `set -eu` (install-project.sh:15), so an uncaught error in the link step (for example `symlinkSync` at 81) should also exit 1, and its output is dropped. `refused:` and `skip` lines (64, 79) are hidden the same way. The hooks check is still true, so there is no security effect. Printing the installer's lines and stderr makes it visible. Fix with Q-1.

### Refused by the guard, verbatim
- Call 1 (spec, `agency.js`, git diff): "BLOCKED by company guard: agency adının geçtiği komut izin listesinde değil: yalnız tek başına `[node] <yol>/agency.js models [--lane 1-3] [--all]`, salt okuyucu veya yalnız ekrana yazan komut geçer (fail closed)." I then read the `agency.js` and spec lines with the Read tool, as your brief instructs. The git diff was not retried.
- Call 2 (onboard tests, folds file, `install-global.sh`): "BLOCKED by company guard: masaüstü kanca dosyaları (desk-hook, desk-floor, session-start) bir Bash komutuyla çalıştırılamaz, yüklenemez veya adlandırılamaz." Not pursued.

### Shape B
Spec: 0042 · Gate: appsec · Round: 7 (addendum, Q-1) · Head: 3c0692262c3e5116fa30bd34dc1346987dff81ac · Verdict: pass (NOT CLEAN; no HIGH+)
Open findings: 11: S-18 MEDIUM (CEO answer needed) · Q-1 LOW (confirmed, scope widened; CEO answer needed) · S-21 LOW (closes when the folds text is corrected; not re-checked) · INFO: S-05, S-11, S-12, S-14, S-17, S-19, S-20, S-22 (new)

Not run / not proven: Q-1 and S-22 were not reproduced (no tests, per brief). Not checked: whether existing tests cover this state, the current folds text, and whether the user-scope session-start entry is installed on a given machine. If it is not, removing the project entry also loses the session-start output there.
