# 0045 gate round 1: rulings

Gates `spec-critic` (F) and `appsec` (S) read the draft `specs/draft/0045-guard-gaps.md` on 2026-12-21, base 51d5ad2. Verdicts: critic FAIL (1 HIGH, 5 MEDIUM, 7 LOW), appsec PASS (4 MEDIUM, 4 LOW, 1 INFO). Main-session rulings (Type 2): F-01 as proposed plus S-08 cases; F-04 = S-01, F-03 = S-07, the appsec fix wins where both exist; S-02, S-03, S-04 recommended fixes; F-05 depends on 0043 and 0042 with a conditional `agency` stem; F-06 exact files.

Ruling words: taken = the proposed fix; adapted = same aim, other text, reason given.

| Id | Severity | Ruling | Section / AC changed |
|---|---|---|---|
| F-01 | HIGH | taken: call token not after a word character, `.` or `$`, outside string literals; stem = path base name or whole word; `vm` only as a load-call argument; critic allow cases added | 7.1 (String literal, Call token, Word, Guarded stem), R-2, R-3, AC-6, ruling R-5 |
| F-02 | MEDIUM | taken: `importlib` narrowed to `import_module` and `util.spec_from_*`; bare `eval(`, `exec(`, `compile(` stay refused and are listed in A-1; allow case `importlib.metadata` | R-2, AC-2, AC-6, A-1, ruling R-7 |
| F-03 | MEDIUM | taken with S-07: cwd after `cd`/`pushd` and `process.chdir(`/`os.chdir(` naming `harness`; unresolvable counts as inside | 7.1 Cwd, R-1, AC-1 |
| F-04 | MEDIUM | taken as S-01 (closed runner list) plus `source`/`.` as shells | 7.1 Shell, Command runner; R-4; AC-3, AC-4 |
| F-05 | MEDIUM | taken: Depends names 0043 and 0042; if 0042 is not merged first the `agency` stem and its case are dropped; drafts 0026, 0029 noted; AC-1 case `require('../agency.js')`, AC-6 case `claude-agency-v2` | header Depends on, 7.1 Guarded stem, 12, AC-1, AC-6 |
| F-06 | MEDIUM | taken: notes, probe and this file in F1-T2 files; AC-11 lists exact files | Work packets F1-T2, AC-11 |
| F-07 | LOW | taken: probe facts marked, `agency-config.js:630-634, 657, 883` cited, argument position stated, `/dev/tty` marked not probed, 14 updated; four-argument form added | Summary, 14, AC-1 |
| F-08 | LOW | taken: modes absent and `plan` ask; the `acceptEdits` deny rested on a wrong fact, corrected in round 2 (F2-01): `acceptEdits` is in `ASK_MODES` and asks | REQ-6, AC-5 |
| F-09 | LOW | taken: AC-5 checks the ask reason contains the 7.3 text | AC-5, 9 (`dkw`) |
| F-10 | LOW | taken: new helper `dkw` with cwd and reason; `dk` unchanged | 9, AC-1, AC-7 |
| F-11 | LOW | taken | AC-8 |
| F-12 | LOW | taken | A-1 |
| F-13 | LOW | taken: worktree edit and probe, one `Write`, then `guard.sh` and README | 10 |
| S-01 | MEDIUM | adapted: closed runner list taken; an inline process call is refused when it names `harness`, a stem, a shell, a driver or a runner, or its stdin is fed, not unconditionally, because F-01's allow case `execSync('git status')` must pass; process list extended | 7.1 Command runner, R-2, R-3, R-4, AC-2, AC-3, AC-4, ruling R-6, G-44 |
| S-02 | MEDIUM | taken: R-1 judges every string literal; R-2 refuses `require`/`module`/`import` other than direct literal loads; a literal outside `[A-Za-z0-9@._/:-]` is not one literal; `_compile` added | R-1, R-2, AC-2, A-1 |
| S-03 | MEDIUM | taken: new REQ-5 and R-5 (`.agency` path segment), refusal text, intent and threat model | REQ-5, R-5, 7.3, 8, AC-2, AC-5, G-44 |
| S-04 | MEDIUM | taken: `zpty`, `zmodload` naming `zpty`, `tclsh`, `wish`, `expectk`; pty names `pexpect`, `expect` any case | 7.1 Terminal driver, R-3, AC-3, A-1 |
| S-05 | LOW | taken | R-4, 7.1 Shell, AC-4 |
| S-06 | LOW | taken | R-4, AC-4 |
| S-07 | LOW | taken, see F-03 | 7.1 Cwd, AC-1 |
| S-08 | LOW | taken; `-i` counts only before the first operand | R-4, AC-6, A-1 |
| S-09 | INFO | taken | REQ-2, REQ-3, REQ-4 |

Accepted, not folded: none. Residuals named in G-44 (7.4) and section 8: agent-written script files run later (G-3); code assembled at run time the text does not show (`globalThis[...]`, dotted `eval`/`Function`, encoded or split text); process calls and runners missing from the closed lists; `ssh -t`, `osascript`, compiled helpers.

Size: spec about 22.1 KB (22,022 characters counted with a grep, plus at most 90 bytes for 45 non-ASCII characters; `wc -c` not available to this unit); Summary 10 lines; 11 acceptance criteria.

## Round 2

`spec-critic` round 2 (2026-12-21) read the folded draft: FAIL (1 HIGH, 4 MEDIUM, 7 LOW, 1 INFO), measured 22,222 bytes. Round-1 findings closed except F-06 (reopened as F2-05) and F-08 (wrong fact, F2-01). Main-session rulings: F2-01 as proposed; F2-02 option (a); F2-03 names counted only inside string literals with the pinning allow case; F2-04 to F2-12 as proposed.

| Id | Severity | Ruling | Section / AC changed |
|---|---|---|---|
| F2-01 | HIGH | taken: `acceptEdits` asks with `default`, `plan` and absent; `deny` in `bypassPermissions` and `somethingNew`; F-08 row corrected | AC-5; this file F-08 |
| F2-02 | MEDIUM | taken (a): a listed process call whose command argument is not only string literals is refused; command argument defined (first argument of a listed call or of `.<name>(` right after `subprocess` or `require('child_process')`, Perl/Ruby backtick, `qx`, `%x` text); "guarded target" replaced by R-2's categories | REQ-2, R-2, 8, AC-2 (`execSync(process.argv[1])`, `exec(process.env.X)`, `subprocess.run(x)`), ruling R-6, A-1 |
| F2-03 | MEDIUM | taken: in R-2 shell, driver and runner names count only inside string literals; allow case `execSync('git status',{timeout:5000})` | 7.1 Word, R-2, AC-6 |
| F2-04 | MEDIUM | taken: interpolation regions are code (JS `${…}`, Python f-string `{…}`, Ruby `#{…}`, Perl/PHP `$name`, `${…}`, `@{[…]}` in `"`); Perl/PHP `$name` added so a backtick or `system("$x")` command is not literal-only | 7.1 String literal, AC-2 |
| F2-05 | MEDIUM | taken: every chain file listed (`qa`, `qa-r2`, `appsec`, `appsec-r2`, `audit`, `quality`, `folds`, `teslim`; carried `notes`, `probe`, `gates-r1`, `gates-r2`) | Work packets F1-T2, AC-11 |
| F2-06 | LOW | taken: one left-to-right scan with backslash escapes; case `a="don't"; eval(y); b="'"` | 7.1 String literal, AC-2 |
| F2-07 | LOW | taken: R-1 split into (a) harness script literal, (b) literal or preload value holding a guarded stem, (c) load call, (d) cwd; REQ-1 aligned; deny case `console.log('tt')` | REQ-1, R-1, AC-1, A-1 |
| F2-08 | LOW | taken: `require`, `module`, `import` count only outside string literals (as call tokens; `globalThis[...]` stays G-44); allow case `console.log('import')` | 7.1 Word, AC-6 |
| F2-09 | LOW | taken: "Kept" points to REQ-7, AC-6 and A-1; A-1 adds the relative load after an unresolvable `cd` | Summary, A-1 |
| F2-10 | LOW | taken: one condition, 0042 on `main` when F1-T1 starts, recorded in the QA report | AC-1, 12 |
| F2-11 | LOW | taken: inside `harness/` = the resolved cwd has a `harness` path segment; `dkw` case cwd `lib/Harness` | 7.1 Cwd, AC-1 |
| F2-12 | LOW | taken: every AC-2 case is a full command | AC-2 |
| I-1 | INFO | noted: re-measure with `wc -c` before the gates (this unit has no shell); estimated about 24.2 KB after folds | none |

Accepted, not folded: none.

## Round 3

`spec-critic` round 3 (2026-12-21) read the round-2 draft: PASS (0 HIGH+, 4 MEDIUM, 3 LOW, 1 INFO), measured 24,195 bytes. Folded without a further round, each fix as written. Main-session ruling F3-02: fail closed.

| Id | Severity | Ruling | Section / AC changed |
|---|---|---|---|
| F3-01 | MEDIUM | taken: inline program = the word after a code or preload flag of an `INTERP` command word (`guard.js:86`), also after a runner, plus `deno eval` and PHP `-r`; other commands' `-e`, `-c`, `-m` are not; allow case `git commit -m "fix .agency expect pty tt"` | 7.1 Inline program, AC-6 |
| F3-02 | MEDIUM | taken (fail closed): a listed name without `(` matches as a whole word outside literals, `.` allowed before; `child_process` also as a load-call literal; a listed name whose command argument cannot be found counts as not only string literals; deny case `const cp=require('child_process'); cp.exec(process.env.X)` | R-2, 8, AC-2, ruling R-6, A-1 |
| F3-03 | MEDIUM | taken: Perl/Ruby `exec`, `system`, `spawn` followed by `(` or by whitespace and a literal; command argument of the form without `(` defined; deny case `printf 'tt init\ny\n' \| ruby -e 'exec "script",…'` | R-2, AC-3 |
| F3-04 | MEDIUM | taken: a shell, directly or after a runner, as the command of `>(…)`; deny case `printf x > >(zsh)` | R-4, AC-4 |
| F3-05 | LOW | taken: a command word matches by base name, any case; whole-word rule only for inline text; allow cases `./script.sh`, `printf x \| ./run.sh` | 7.1 Word, AC-6 |
| F3-06 | LOW | taken: Perl/Ruby backtick, `qx`, `%x` body scanned as a `"` literal | 7.1 String literal |
| F3-07 | LOW | taken: a region ends at the matching `}`, nested braces counted; Python `{{`, `}}` are text; JS `${…}` only inside backticks | 7.1 String literal |
| I-1 | INFO | taken: prose shortened (Depends on, Summary, 1, 6, 8, 13); no example list moved, every AC stays self-contained; estimated about 24.65 KB (no `wc -c` in this unit) | header, Summary, 1, 6, 8, 13, 14 |

Accepted, not folded: none.
