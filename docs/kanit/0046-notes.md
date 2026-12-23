# 0046 F1-T1 notes (base d92dbca, scratch clone, nothing committed)

## Red (onboard.test.js against the unchanged agency.js)
Log: `f0046/run-red.log` (session scratchpad). 40 existing cases ok; 15 new cases: 13 FAIL, 2 already green.
- Green: "CB-1 another SessionStart command: no settings or backup line" (negative case; the old code lists neither).
- Green: "CB-3 nothing to change: no exclude line and no other line" (negative case; the old code lists nothing either).
- One expected string in CB-4(b) was corrected after the red run (`pa?ent` to `pa?nt`, a test typo). On the unchanged code that case fails regardless: no installer error is printed at all.

## Green (before fix round 1; `sh harness/test/agency.sh`)
Log: `f0046/run-green.log`. `agency: 581 passed, 0 failed`, exit 0. This is the state before fix round 1; the current figures are under Fix round 1.

## Diff against d92dbca (before fix round 1)
`git diff --numstat d92dbca -- harness/test harness/bin`: agency.js 72/7, modes.test.js 43/0, onboard.test.js 140/0.
`git diff --stat d92dbca -- harness/bin/install-project.sh`: empty.

## Fix round 1
- Two cases added to `onboard.test.js`, no production change:
  - F-2 (QA): CB-2 `a U+202E in a target path is printed with ?`.
  - F-3 (QA): CB-8 `the hooks state changed after the list: not applied, nothing else changed`.
- Suite: `agency: 583 passed, 0 failed`, exit 0.
- `git diff --numstat d92dbca`: agency.js 72/7 (unchanged this round), modes.test.js 43/0, onboard.test.js 153/0.
- Both cases shown red with the behavior removed (QA round 2, mutations M7 and M8; each turns only its own case red).
- Audit A-2 (accepted): the new cases were not run against the unfixed agency.js; M7 and M8 show that each can fail.

## Rulings
- CB-8 compares the raw paths, the hooks state and the bytes of project.yml, not the printed lines: two names that print alike still count as a change.
- The installer's standard error is written to the command's standard output, so its order before `settings:` holds.
- The exclude rule and the old-entry test are copied from install-project.sh (cost accepted in the spec).

## Refusals (reasons of 1-3 shortened; none was repeated)
1. First engineer: python3 heredoc appending cases to onboard.test.js (interpreter reading its program from stdin in a command that names a protected module).
2. First engineer: compound run of onboard.test.js with cd, redirect, grep and `;` (a glob word that could expand to the desk config folders).
3. First engineer: grep naming the session-start file (hook files are not named in Bash).
4. Second engineer, after the green run: `grep -nE "^(---|FAIL|agency:|Error|mutation|==)" /private/tmp/claude-501/s/590573289285/scratchpad/f0046/run-mutations.log | head -20`
   `PreToolUse:Bash hook error: [node "$CLAUDE_PROJECT_DIR/harness/guard.js" || exit 2]: BLOCKED by company guard: agency adının geçtiği komut izin listesinde değil: yalnız tek başına `[node] <yol>/agency.js models [--lane 1-3] [--all]`, salt okuyucu veya yalnız ekrana yazan komut geçer (fail closed).`
   Consequence: the CB-5/CB-6 swapped-word and altered-literal outputs in that log were not re-read.

The CEO allowed the Edit/Write route on 2026-12-23.

## Not run
`harness/bin/check` (only agency.sh); the CB-5 to CB-7 mutation shows (first engineer's work).
