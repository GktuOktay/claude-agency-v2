# Spec 0045 — guard: inline harness loads and fake-terminal shells

- Status: Draft
- Tier: full, Lane 3
- Previous spec: 0042 §13 (appsec S-09, S-18); 0034 §7.3; 0016 AC-29
- Depends on: 0043 merged into `main`; 0042 an ancestor of this spec's branch head (or merged into `main`) first. If neither holds for 0042 when F1-T1 starts, the `agency` stem (§7.1), the S-19 text (§7.3) and their AC-1 and AC-12 cases are dropped, nothing else.
- Self-critique: done
- Unlocks: `harness/guard.js`, `harness/test/guard.sh`, `harness/README.md`

## Summary
- Source: 0042 appsec S-09, S-18 (MEDIUM), S-05, S-19. Non-normative: `docs/kanit/0045-notes.md`, `0045-probe.md`.
- Problem: in `auto` mode the guard allows:
  - S-09 command 1, `node -e "require('./harness/bin/agency-config').cmdApply({}, () => 0)"` (probe): inline code can write `.agency/project.yml` without the CEO's `y`.
  - S-09 command 2, `printf 'tt init\ny\n' | script -q /dev/null zsh -i` (probe): a piped shell behind a fake terminal.
  - S-18: a glob names `agency.js`, `xargs node` or `find -exec node` runs it.
- Change: guard rules R-1 to R-6 (§7.2): ask in ask modes, refused in every other mode; a clearer text for S-19. Cost: A-1.
- Risk: `guard.js` is live in linked projects at once (§10).

## 1. Intent
No agent reaches a CEO-only write or answers a CEO prompt through inline code or a fake terminal by accident. Hooks stop accidents, not a determined agent (G-44).

## 2. Market summary (Product)
None: internal harness change.

## 3. Requirements (EARS)
- REQ-1 — If an inline interpreter program loads, preloads or names a script under `harness/`, or one of its string literals or preload values holds a guarded stem, then the guard shall refuse it in `auto` mode.
- REQ-2 — If an inline program loads code by a run-time name or evaluates text, or starts a process whose command is not literal text, or while naming `harness`, a guarded stem, a shell, a terminal driver or a command runner, or while its standard input is fed, then the guard shall refuse it in `auto` mode.
- REQ-3 — If a command starts a terminal driver or creates a pseudo-terminal, directly, through a command runner, in a shell payload or from an inline program, then the guard shall refuse it in `auto` mode.
- REQ-4 — If a shell runs interactively, or reads its program from a pipe, a stdin redirect, a process substitution or a file descriptor, then the guard shall refuse it in `auto` mode.
- REQ-5 — If an inline program names the project config directory `.agency`, then the guard shall refuse it in `auto` mode.
- REQ-6 — While the mode is absent or in `ASK_MODES`, the guard shall ask instead for REQ-1 to REQ-5 and REQ-8; in every other mode it shall refuse as in `auto`.
- REQ-7 — The guard shall keep its present answer for every command REQ-1 to REQ-5 and REQ-8 do not name.
- REQ-8 — If a command feeds an interpreter, a shell or a word not plain or known only at run time through a command runner, or a program to an interpreter's standard input, and a word of the command is or could expand to a guarded stem or is a `find` regex, then the guard shall refuse it in `auto` mode.

## 4. User experience
None: no screen.

## 5. Acceptance criteria
New lines in `guard.sh` through `dk` or the new helper `dkw` (§9); "every caller" = `-`, `polyglot-engineer`, `qa-engineer`, `ops-steward`; one case per command.
- [ ] AC-1 — R-1, `deny` in `auto`, every caller: S-09 command 1; the same with `--eval`, `--eval=`, `-p`, `-pe`, `.js` added, an absolute path, `NODE`, `bun -e`, `deno eval`, `env node -e`, inside `sh -c`; `node -e "require('./harness/bin/agency-config.js').cmdApply('d','t','r',()=>0)"`; `node -e "x('./harness/bin/agency-config.js')"`; `node -e "console.log('tt')"`; `node -r ./harness/bin/agency-config.js -e 1`; `node --import` the same; `NODE_OPTIONS='--require ./harness/bin/agency-config.js' node -e 1`; `dkw` cwd `harness/bin` with `node -e "require('./agency-config')"` and with `node -e "require('./approval.js')"`; `dkw` cwd `lib/Harness` with `node -e "require('./x')"`; `cd harness/bin && node -e "require('./approval.js')"`; `pushd harness && node -e "require('./policy')"`; `cd "$D" && node -e "require('./x')"`; `node -e "process.chdir('harness'); require('./policy')"`; only if 0042 is on `main` or an ancestor of this spec's branch head when F1-T1 starts (the QA report records which): `node -e "require('../agency.js')"`.
- [ ] AC-2 — R-2 and R-5, `deny` in `auto`, every caller: `node -e "var p='./harness/bin/agency-config.js'; require(p)"`; `node -e "require('./harn'+'ess/x')"`; `node -e "require(Buffer.from('eA==','base64').toString())"`; `node -e "const r=require; r('./lib')"`; `node -e "require.call(0,'./lib')"`; `node -e "require('./h\x61rness/bin/\x61gency-config.js')"`; `node -e "module._compile('1','x')"`; `node -e "import(x)"`; `node -e "eval(x)"`; `node -e "new Function(x)"`; `node -e "require('vm')"`; ``node -e '`${eval(x)}`'``; `node -e "a=\"don't\"; eval(y); b=\"'\""`; `python3 -c "exec(x)"`; `python3 -c "eval(x)"`; `python3 -c "import runpy"`; `python3 -c "__import__('os')"`; `python3 -c "import importlib; importlib.import_module(x)"`; `python3 -c "f'{eval(x)}'"`; `node -e "require('child_process').execSync('node harness/bin/agency-config.js apply x')"`; `node -e "require('child_process').execSync(process.argv[1])" 'script -q /dev/null zsh -i'`; `node -e "require('child_process').exec(process.env.X)"`; `node -e "const cp=require('child_process'); cp.exec(process.env.X)"`; `python3 -c "import subprocess; subprocess.run(x)"`; `python3 -c "import subprocess; subprocess.run(['node','harness/bin/agency-config.js','apply','x'])"`; `perl -e 'system("node harness/bin/agency-config.js apply x")'`; `python3 -c "import os; os.execvp('bash',['bash'])"`; `printf 'tt init\ny\n' | python3 -c "import os; os.execvp('script',['script','-q','/dev/null','zsh','-i'])"`; `php -r 'passthru("bash");'`; `printf x | node -e "require('child_process').execSync('ls')"`; `node -e "require('fs').writeFileSync('.agency/project.yml','x')"`; `python3 -c "open('.AGENCY/project.yml','w')"`; `node -e "require('fs').readFileSync('sub/.agency/project.yml')"`.
- [ ] AC-3 — R-3, `deny` in `auto`, every caller: S-09 command 2; `script -q /dev/null zsh -ic 'x'`; `/usr/bin/script -q /dev/null true`; `SCRIPT -q /dev/null true`; `env script -q /dev/null true`; `doas script -q /dev/null true`; `printf 'tt init\ny\n' | arch -arm64 script -q /dev/null zsh -i`; `printf 'tt init\ny\n' | find . -maxdepth 0 -exec script -q /dev/null zsh -i \;`; `printf 'tt init\ny\n' | ruby -e 'exec "script","-q","/dev/null","zsh","-i"'`; `expect -c 'spawn zsh'`; `expectk x`; `tclsh x.tcl`; `wish x.tcl`; `unbuffer zsh`; `tmux send-keys -t 0 y Enter`; `screen -dm zsh`; `socat - EXEC:zsh,pty`; `zsh -c 'zmodload zsh/zpty; zpty p zsh -i'`; `python3 -c "import pty; pty.spawn('zsh')"`; `python3 -c "import pexpect"`; `perl -e 'use IO::Pty'`; `ruby -e 'require "pty"'`.
- [ ] AC-4 — R-4, `deny` in `auto`, every caller: `printf x | zsh -i`; `printf x | sh`; `printf x | bash -s`; `printf x | /bin/bash`; `printf x | env bash`; `printf x | sudo bash`; `printf x | timeout 5 bash`; `printf x | xargs -0 sh -c`; `printf x | find . -maxdepth 0 -exec bash \;`; `printf y | bash -c 'read a'`; `zsh < f`; `zsh 0< f`; `bash < <(printf x)`; `bash <(printf x)`; `printf x > >(zsh)`; `source <(printf x)`; `printf x | source /dev/stdin`; `. /dev/stdin < f`; `bash /dev/stdin < f`; `bash /dev/fd/3 3< f`; `printf x | (zsh)`; `printf x | { bash; }`; `sh -i`; `bash -i`; `zsh -o interactive`; `zsh -o INTER_ACTIVE`; `printf x | dash`; `printf x | busybox sh`; `cat <<'E' | bash` (body `echo hi`); `bash -c "printf y | zsh -i"`; a `bash <<'E'` body `printf y | zsh -i`.
- [ ] AC-5 — REQ-6: one command from each of AC-1, AC-3, AC-4 and one R-2 and one R-5 command of AC-2 give `ask` in modes `default`, `plan`, `acceptEdits` and absent for `-`, `polyglot-engineer`, `qa-engineer`, with the ask reason containing that rule's §7.3 text (`dkw`); the same five give `deny` in modes `bypassPermissions` and `somethingNew`.
- [ ] AC-6 — REQ-7, `allow` in `auto` for `polyglot-engineer`: `node -e "JSON.parse(require('fs').readFileSync('harness/container-settings.json'))"`; `node -e "require('path').join('a','b')"`; `node -e "console.log('empty')"`; `node -e "console.log('vm')"`; `node -e "require('fs').readFileSync('.nvmrc')"`; `node -e "require('child_process').execSync('git status',{cwd:'/srv/claude-agency-v2'})"`; `node -e "require('child_process').execSync('git status',{timeout:5000})"`; `node -e "console.log('import')"`; `python3 -c "import re; print(re.compile('a'))"`; `python3 -c "import ast; print(ast.literal_eval('1'))"`; `python3 -c "import importlib.metadata as m; print(m.version('pip'))"`; `python3 -c "print('system(')"`; `bash -c 'npm test'`; `bash -c 'sed -i s/a/b/ f'`; `zsh -c 'grep -i x f'`; `bash script.sh`; `bash script.sh -i`; `./script.sh`; `printf x | ./run.sh`; `git commit -m "fix .agency expect pty tt"`; `sh harness/bin/check --fast 2>&1 | tail -n 20`; `git log --oneline | head -n 5`; `ps aux | grep tmux`; `man script`; `echo script`; `grep -rn tmux docs`; `bash <<'E'` body `echo hi`.
- [ ] AC-7 — `sh harness/test/guard.sh` exits 0 with `GUARD TESTS GREEN: <n> passed, 0 failed`, `<n>` = base count + added count (both in the QA report); `git diff main...HEAD -- harness/test/` has no removed or changed line (`dk` is unchanged; `dkw` is added).
- [ ] AC-8 — Red first: the new `guard.sh` run against the base `guard.js` prints `FAIL` for both S-09 commands; base = `git merge-base main HEAD` taken when the branch is created and recorded in the QA report; temporary worktree at that SHA, only `guard.sh` replaced; the QA report lists every FAIL.
- [ ] AC-9 — `harness/README.md` has row G-44 and the G-43 item (8) change of §7.4; `node harness/bin/lint.js` exits 0.
- [ ] AC-10 — The `guard.js` diff adds no `require`, file read, child process or network call.
- [ ] AC-11 — `git -c core.quotePath=true diff --raw --no-renames main...HEAD` names only `harness/guard.js`, `harness/test/guard.sh`, `harness/README.md`, `specs/active/0045-guard-gaps.md`, this spec's signature file under `approvals/`, and `docs/kanit/0045-<x>.md` with `<x>` in `notes`, `probe`, `gates-r1`, `gates-r2`, `qa`, `qa-r2`, `appsec`, `appsec-r2`, `audit`, `quality`, `folds`, `teslim`; `sh harness/bin/check --fast` passes; `sh harness/bin/check` on the PR head prints `CHECK GREEN (full)`.
- [ ] AC-12 — R-6, `deny` in `auto`, every caller: the S-18 commands (a) `echo harness/bin/agen?y.js mode zzz | xargs node`, (b) `ls harness/bin/agen?y.js | xargs -I{} node {} mode zzz`, (c) `find harness/bin -name 'agen?y.js' -exec node {} mode zzz \;` (all three `FAIL` in the AC-8 run); each with `sudo` and with `env` before `xargs`/`find`, and before `node`; (c) with `-execdir`, with `-regex '.*agen.y.js'`, with `{}` in place of `node {}`; `echo harness/bin/${X}cy.js mode zzz | xargs node`; `find harness/bin -name agency-config.js -exec node {} apply x \;`; `ls harness/bin/agency-conf*.js | xargs -I{} node {} apply x`; `cat harness/bin/agency-config.js | node - apply x`, also as `(env node …)`; `node /dev/stdin apply x < harness/bin/agency-c*.js`; `cat harness/bin/agency-c*.js | node`; `echo $(ls harness/bin/agen?y.js) mode zzz | xargs node`; `grep -rl x harness --include='agency-c*.js' | xargs -n 1 node`; (a) with `xargs -n 3 script -q /dev/null node` (R-3). (c) gives `ask` with the R-6 text in mode `default`, `deny` in `bypassPermissions`. `"$SHELL" -c 'echo ok'` stays `deny`, with the S-19 text. `allow` in `auto` for `polyglot-engineer`: `ls harness/test/*.sh`; `git add docs/*.md`; `find . -name '*.md'`; `ls harness/bin/agen?y.js`; `ls *.js | xargs grep -n x`; `find . -name '*.md' -exec node x.js {} \;`.

## 6. Architecture and technology decision
Chosen A: guard text rules. Rejected: B, harden `agency-config.js`; C, refuse every inline program and shell; D, scan script files. Reasons: notes §1. Board: not needed (no dependency).

## 7. Data and API contract
### 7.1 Terms and match
- Inline program: the word after a code flag (`CODE_FLAG` plus `-E`, `--eval=`, `--print=`) or a preload flag (`MOD_FLAG`, its `=` forms) of an `INTERP` command word (`guard.js:86`), also after a command runner, plus `deno eval` and PHP `-r`; a `NODE_OPTIONS` preload value; the text of an interpreter's stdin program (heredoc, here-string, literal `echo`/`printf` piped in); also read quote-joined. Other commands' `-e`, `-c`, `-m` are not.
- String literal: one left-to-right scan; an opening `'`, `"` or JS backtick runs to the next same quote not escaped by `\`; other quotes inside are text. A Perl/Ruby backtick, `qx` or `%x` body is scanned as a `"` literal. Interpolation in a literal is code: JS `${…}` (only in backticks), Python f-string `{…}` (`{{`, `}}` are text), Ruby `#{…}`, Perl and PHP `$name`, `${…}`, `@{[…]}` in `"`; a region ends at the matching `}`, nested braces counted.
- Call token (`require(`, `import(`, `eval(`, `exec(`, `compile(`, `Function(`, `system(`, `fork(` and the like): counts only outside string literals and only when the character before it is not a word character (`[A-Za-z0-9_]`), `.` or `$`. A qualified token is written with its owner (`os.system(`, `os.exec*`, `os.spawn*`, `os.popen(`, `importlib.import_module(`, `importlib.util.spec_from_*`, `Deno.run`, `Deno.Command`) and matches whole, the owner under the same before-rule.
- Word: a maximal run of `[A-Za-z0-9_-]`. A shell, driver, runner or pty name matches in inline text as a whole word and as a command word by base name (`/usr/bin/script`, `SCRIPT`), any case. In R-2, shell, driver and runner names count only inside string literals; `require`, `module`, `import` only outside. `vm` counts only as a load-call argument (`vm`, `node:vm`).
- Guarded stem: `GUARDED_STEMS` (today `tt`, `agency-config`, `desk-hook`, `desk-floor`, `session-start`), plus `agency` (Depends on). A stem matches a path base name without its extension (`.js`, `.mjs`, `.cjs`, `.ts`, `.py`, `.sh`) or a whole word; `claude-agency-v2` is one word and does not match `agency`.
- Stem word (R-6): a shell word anywhere in the command (both guard readings, heredoc text too; edge quotes, unpaired `(`, `)`, `;` and a leading `NAME=` or `--opt=` stripped, inline program text left out) whose base name, any case, is `<stem>` or `<stem>.js`, or could become one when `?` and `[…]` stand for one character and `*`, `(…)`, a brace list (`{}` is not one) and, beside literal text in the same path part, a `$` expansion for any text; also every `find` `-regex`/`-iregex` operand; matched in linear time.
- `harness` / `.agency` path segment: a path part equal to it, any case, bounded by `/`, a quote or the literal's edge.
- Shell: `sh`, `bash`, `zsh`, `dash`, `ksh`, `mksh`, `fish`, `csh`, `tcsh`, `ash`, `busybox sh`; for R-4's pipe and operand rules also `source` and `.`. Terminal driver: `script`, `expect`, `expectk`, `unbuffer`, `tmux`, `screen`, `socat`, `tclsh`, `wish`, `zpty`. Any path, any case.
- Command runner (closed list): guard `WRAPPERS` (`sudo`, `env`, `time`, `nohup`, `command`, `exec`, `nice`, `npx`, `bunx`) plus `timeout`, `stdbuf`, `caffeinate`, `coproc`, `xargs`, `parallel`, `find` with `-exec`/`-execdir`/`-ok`/`-okdir`, `arch`, `doas`, `watch`, `flock`, `sandbox-exec`, `ionice`, `taskset`, with their options and values. A shell or driver after a runner counts as the command word; a runner that is a pipeline target or has a stdin redirect passes that to the shell it starts.
- Cwd: the event cwd, changed by every `cd`/`pushd` earlier in the command (guard `d2DirOpt`) and by `process.chdir(`/`os.chdir(` naming `harness` in the program; inside `harness/` = the resolved cwd has a `harness` path segment; a target the guard cannot resolve counts as inside.

### 7.2 Rules (`pathless`; in every view the guard judges: whole command, shell `-c` payloads to depth 3, `eval`, a shell's heredoc body)
- R-1: (a) a string literal of an inline program, or a preload value, with a `harness` path segment leading to a script (`.js`, `.mjs`, `.cjs`, `.ts`, `.py`, `.sh`, or any path under `harness/bin/`); (b) a string literal or preload value holding a guarded stem; (c) a load call (`require(`, `import(`, `import … from`, `createRequire(`) whose literal has a `harness` path segment; (d) a relative load-call literal while the cwd is inside `harness/`.
- R-2: in a JS program (`node`, `bun`, `deno`, `tsx`, `ts-node`) the words `require`, `module` or `import` other than `require('<lit>')`, `import('<lit>')`, `import … from '<lit>'`, `import '<lit>'`; a load-call argument that is not one literal of `[A-Za-z0-9@._/:-]`; `eval(`, `Function(`, `vm`, `_load`, `_compile`, `mainModule`; Python `exec(`, `eval(`, `compile(`, `__import__`, `importlib.import_module(`, `importlib.util.spec_from_*`, `runpy`; a process call (`child_process`, `execSync`, `execFileSync`, `spawn`, `spawnSync`, `fork(`, `Worker`, `subprocess`, `os.system(`, `os.popen(`, `os.exec*`, `os.spawn*`, `system(`, `popen(`, `passthru(`, `proc_open(`, `shell_exec(`, `pcntl_exec(`, Perl/Ruby `exec`, `system`, `spawn` followed by `(` or by whitespace and a literal, Perl/Ruby backticks, `qx`, `%x`, `Deno.run`, `Deno.Command`) whose command argument is not only string literals, or in a program that names `harness` or a guarded stem, or whose literals name a shell, a terminal driver or a command runner, or whose interpreter is a pipeline target or has a stdin redirect (other than its own stdin program). Command argument: the first argument (from `(`, or the literal of a call without `(`, to the first top-level `,`, `;`, the closing `)` or line end) of a listed call or of a `.<name>(` right after `subprocess` or `require('child_process')`, or the text of a Perl/Ruby backtick, `qx` or `%x`; only string literals = nothing outside literals but spaces, `[`, `]` and `,`. A listed name without `(` matches as a whole word outside literals, `.` allowed before it; `child_process` also as a load-call literal. A listed name present whose command argument cannot be found counts as not only string literals (fail closed).
- R-3: a terminal driver as command word in any view, also after a command runner; `zmodload` naming `zpty`; an inline program naming `pty`, `openpty`, `forkpty`, `node-pty`, `pexpect` or `expect` (any case, so `IO::Pty`, `Expect`, Ruby `PTY`).
- R-4: before a shell's first operand, `-i` in a flag cluster, `--interactive`, or `-o`/`+o`/`--<opt>` whose option name, case- and `_`-folded, is `interactive`; a shell, or a `( )`/`{ }` group holding one, that is a pipeline target or has a stdin redirect (`<`, `0<`, `<&`, `<>`, `< <(…)`), directly or through a runner; a shell, directly or after a runner, as the command of `>(…)`; a script operand `-`, `/dev/stdin`, `/dev/fd/<n>`, `/proc/<x>/fd/<n>` or `<(…)`, without a heredoc. Heredoc and here-string shells are unchanged.
- R-5: an inline program naming a `.agency` path segment (also quote-joined).
- R-6: the command has a stem word and (a) the word that `xargs`, `parallel` or `find` `-exec`/`-execdir`/`-ok`/`-okdir` starts, directly or through further runners (options and operands skipped; none left after a further runner = the replace string), is an `INTERP` name or a shell (by base name), the replace string (`{}`, or the `-I`/`-J` value) or not plain `[A-Za-z0-9_./-]+` text; or (b) an `INTERP` command word, also after runners or in a `( )`/`{ }` group, that is a pipeline target or has a stdin redirect (as in R-4) and has no code flag, Python `-m` or script operand but `-`, `/dev/stdin`, `/dev/fd/<n>` or `/proc/<x>/fd/<n>`.

### 7.3 Refusal text (ask modes; other modes print the `pathless` text)
R-1, R-2: `satır içi program harness modülü veya çalışma anında kurulan kod yükleyemez (spec 0045).` R-3: `sahte terminal sürücüsü çalıştırılamaz (spec 0045).` R-4: `etkileşimli ya da borudan/dosyadan beslenen kabuk çalıştırılamaz (spec 0045).` R-5: `satır içi program .agency yapılandırmasına dokunamaz (spec 0045).` R-6: `korunan betik xargs, find ya da boruyla yorumlayıcıya verilemez (spec 0045).`
S-19 (every mode, verdict unchanged): when only `joinedNonLit` made the 0042 agency rule fire, its allowlist refusal reads `komut ya da betik sözcüğü düz metin değil (fail closed).`

### 7.4 README
- New row: `| G-44 | Kaynak: spec 0045 (appsec S-09, kapı turu 1). Ajanın yazıp sonra çalıştırdığı betik dosyası (G-3) ve çalışma anında metinde görünmeden kurulan kod (globalThis[...], noktayla çağrılan eval ya da Function, kodlanmış ya da parçalanmış metin, listede olmayan süreç çağrısı ya da komut çalıştırıcı) hâlâ geçer; adı ya da globu komutta geçmeden (klasör listesi, değişken, grep süzgeci) xargs/find/boruyla yorumlayıcıya verilen betik, ssh -t, osascript/Terminal ve derlenmiş yardımcıyla açılan terminal de geçer. Harness betiği ya da .agency yolu adlandıran satır içi program, xargs/find/boruyla yorumlayıcıya verilen korunan betik, sahte terminal sürücüsü, pty kuran kod, etkileşimli ya da borudan/dosyadan beslenen kabuk sorar; auto kipinde reddedilir. | Yalnız metin kuralı; kararlı bir ajanı durdurmaz. |`
- G-43 item (8): `hâlâ sessiz: kabuğa boru (...)` becomes `kabuğa boru sorar, auto kipinde reddedilir (spec 0045); hâlâ sessiz:` followed by the remaining items.

## 8. Threat model and security
Sensitive area: enforcement file `harness/guard.js`; CEO consent prompts; `.agency/project.yml`. Boundary: agent `Bash` text versus CEO-only writes. Rule per threat: §7.2; R-2 fails closed. Accepted residuals: G-44 (§7.4); R-2's process list is a blocklist.
Pre-checks: Token lifetime: none, no tokens. Idempotency: none, read-only hook. Tenant isolation: none, single user. Secrets: none handled. Rollback: §10.

## 9. Test and evidence plan
| Criterion | Test | Layer | Profile |
|---|---|---|---|
| AC-1 to AC-6, AC-12 | new `dk` and `dkw` lines in `guard.sh` | integration | fast, full |
| AC-7, AC-8 | `guard.sh`, base worktree run | suite | full |
| AC-9 to AC-11 | grep, `lint.js`, `git diff`, `check` | static, suite | full |

`dkw <expected> <agent_type|-> <mode|-> <cwd|-> <reason|-> <command>` is a new helper next to `dk` (`guard.sh:911`): as `dk`, with cwd `$WS/<cwd>` when not `-`, and, when `<reason>` is not `-`, the case passes only if `g.out` (for `deny`: `g.err`) contains it. `dk` is not changed.
All run in an agent session.

## 10. Deployment and disaster recovery
No server. Path: `CLAUDE.md` rule 4. `guard.js` is live at once: README "Hook kaynağı güvenle nasıl değiştirilir". Order: edit `guard.js` and probe it in a temporary worktree; one `Write` of the finished file into the main checkout; then add the `guard.sh` and README lines in the main checkout; run AC-8 before the commit. Rollback: `git restore --source=HEAD -- harness/guard.js` before commit; revert the merge after.

## 11. Legal and compliance
None.

## 12. Task list (atomic)
| Code | Task | AC | Owning unit | Depends on | Blocks |
|---|---|---|---|---|---|
| F1-T1 | R-1 to R-6, S-19 text, tests, README | AC-1 to AC-12 | polyglot-engineer | header `Depends on` | F1-T2 |
| F1-T2 | Verification chain | all | qa-engineer, appsec, internal-auditor, quality-office | F1-T1 | none |

## Work packets
| Task | Read (sections / AC ids) | Files touched | Unit |
|---|---|---|---|
| F1-T1 | §7; §8; §9; §10; AC-1 to AC-12 | `harness/guard.js`, `harness/test/guard.sh`, `harness/README.md` | polyglot-engineer (`UNLOCK_CALLERS`) |
| F1-T2 | §3; §5; §8; §9 | `docs/kanit/0045-<x>.md`, `<x>` in `qa`, `qa-r2`, `appsec`, `appsec-r2`, `audit`, `quality`, `folds`, `teslim`; carried unchanged from before signature: `notes`, `probe`, `gates-r1`, `gates-r2` | qa-engineer, appsec, internal-auditor, quality-office |

One packet, main checkout (G-14). Commits name 0045.

## 13. Out of scope
- `agency-config.js` (B), script-file scanning (D), `harness/policy.js`, `site-data.js`, `site/index.html`; the G-44 residuals.
- S-14 (`git diff --output=<path>`, `git log --output`, `git format-patch -o`): a write-target rule (G-17 class), own spec.
- S-19 over-refusal of text naming the tool: a fix turns `deny` into `allow`.

## 14. Open questions and Spec critic findings
None open. Gates: `docs/kanit/0045-gates-r1.md`; delta 2026-12-23: `0045-gates-r2.md`.

---
## Signature record (CEO only)
Approved by / on: <!-- recorded under approvals/ by harness/approval.js; this line is informational, validity lives in the signature file -->

## Assumptions (for the end-of-job report)
- Rulings 1 to 8: `docs/kanit/0045-notes.md` §6.
- A-1 (Type 3) Refused in `auto`, asked in ask modes: `tmux`, `screen`, `socat`, `tclsh`; `yes | sh x.sh`; `git diff | bash -c 'wc -l'`; `bash x.sh < input.txt`; `ls | xargs -I{} sh -c '…'`; `cat *.js | node`; `find . -name '*.js' -exec` with `node --check {}`, `node x.js {}` or `sh -c '…'` (`*.js` could name a guarded script); bare Python `eval(`, `exec(`, `compile(`; inline code that names a harness script path or `.agency` (use `Read`), has a literal holding a guarded stem (`console.log('tt')`), uses `module` or an aliased `require`, names `expect`, or builds a process command at run time or hides it (`cp.exec(`); a relative load after a `cd` the guard cannot resolve.

## Scorecard (end of job)
Spec revisions, fix rounds, findings (real / noise / deferred), regressions, escaped defects, tokens used.
