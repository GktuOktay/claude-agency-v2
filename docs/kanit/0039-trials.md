# Spec 0039 trials (section 9, AC-12)

- Head: 755e05c (branch spec/0039-standards-skills)
- Result: NOT RUN. AC-12 is UNPROVEN at this gate.

## Why not run
- Section 9 says the main session spawns one fresh `sonnet` per case, with only the needed files and the Task. The QA unit has no tool that spawns an agent.
- Running the nine Tasks in the QA context would not be a trial: this context has read the whole spec and every rule line, so it is not a fresh context and the answer would carry no signal about the reference files. The two controls (without the file) cannot be run in it at all.
- Nothing was graded. No `CASE <n> PASSED` line exists for any of the nine trials. No output is recorded here because none was produced.

## What is ready for the trials
- Each case exists in its eval set and `node harness/bin/eval.js self <set>` prints `EVAL SET OK`: software-architecture 7 cases (new 4 to 7), application-security 7 cases, qa-verification 5 cases (new 5), business-analysis 4 cases.
- The main session runs, per case: a fresh `sonnet` with the listed reference files and the Task; the output is saved to a file under the scratchpad; then `node harness/bin/eval.js grade <set> <case> <output>`.
- Controls (reported, no threshold): software-architecture case 4 and application-security case 4 (the first new case of each, section 9 item (1)), run without the reference file.
- Case numbers of the nine trials as in the eval sets at this head: software-architecture 4, 5, 6, 7; application-security 5, 6, 7 (the three new cases); qa-verification 5; business-analysis 4.

## Table to fill

| Set | Case | Head | Output file | Grade line | Control |
|---|---|---|---|---|---|
| software-architecture | 4 | | | | yes |
| software-architecture | 5 | | | | |
| software-architecture | 6 | | | | |
| software-architecture | 7 | | | | |
| application-security | 5 | | | | yes |
| application-security | 6 | | | | |
| application-security | 7 | | | | |
| qa-verification | 5 | | | | |
| business-analysis | 4 | | | | |
