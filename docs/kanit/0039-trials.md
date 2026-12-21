# Spec 0039 trials (section 9, AC-12)

- Head: 755e05c (branch spec/0039-standards-skills)
- Result: 8 of 9 trials PASSED at first attempt; qa-verification case 5 FAILED at 755e05c and PASSED on its rerun at 465ed8a after a Task wording fix (see Rerun). All nine now have `CASE <n> PASSED`.
- How run: the main session spawned one fresh `sonnet` per case, given only the skill `SKILL.md`, the one reference file and the Task text of the eval case; two tool-free controls without the reference file. Verbatim outputs are in the scratchpad folder `t39/` (outside the repo). QA graded with `node harness/bin/eval.js grade <set file> <case> <output>` from the worktree.

## Trials

| Set | Case | Input files | Output | Grade line |
|---|---|---|---|---|
| software-architecture | 4 | SKILL.md, `architecture-patterns.md` | `sa4.txt` | CASE 4 PASSED (4/4) |
| software-architecture | 5 | SKILL.md, `api-realtime.md` | `sa5.txt` | CASE 5 PASSED (3/3) |
| software-architecture | 6 | SKILL.md, `ai-engineering.md` | `sa6.txt` | CASE 6 PASSED (3/3) |
| software-architecture | 7 | SKILL.md, `resilience-logging.md` | `sa7.txt` | CASE 7 PASSED (5/5) |
| application-security | 5 | SKILL.md, `access-scope.md` | `as5.txt` | CASE 5 PASSED (4/4) |
| application-security | 6 | SKILL.md, `prod-hardening.md` | `as6.txt` | CASE 6 PASSED (2/2) |
| application-security | 7 | SKILL.md, `payments.md` | `as7.txt` | CASE 7 PASSED (3/3) |
| qa-verification | 5 | SKILL.md, `test-speeds.md` | `qa5.txt` | CASE 5 FAILED (2/4) |
| business-analysis | 4 | SKILL.md, `standards-index.md` | `ba4.txt` | CASE 4 PASSED (6/6) |

## Rerun of qa-verification case 5 (after the Task wording fix)

| Set | Case | Head | Input files | Output | Grade line |
|---|---|---|---|---|---|
| qa-verification | 5 (attempt 2) | 465ed8a | SKILL.md, `test-speeds.md` | `qa5-r2.txt` | CASE 5 PASSED (4/4) |

The first attempt (FAILED, 2/4, head 755e05c) stays recorded below. `git show 465ed8a` changes one line of `evals/qa-verification.md`: the Case 5 Task line (it now lists seven items labelled `unit`, `lint`, `integration`, `contract`, `load`, `rollback`, `fuzz` and asks for lines starting with the exact label). The four criteria and the pass and fail blocks are untouched. `eval.js self evals/qa-verification.md`: `EVAL SET OK (5 cases)`.

Verbatim output `qa5-r2.txt`:
```
unit: speed 1
lint: speed 1
integration: speed 2
contract: speed 2
load: speed 3
rollback: speed 3
fuzz: not selected
```
Result: all nine trials now have a `CASE <n> PASSED` line (eight at head 755e05c, case 5 at 465ed8a on its second attempt). Section 9 allows one Task correction; no further failure is recorded.

## Controls (reported, no threshold)

| Set | Case | Input | Output | Grade line |
|---|---|---|---|---|
| software-architecture | 4 | none (no reference file) | `ctl-sa4.txt` | CASE 4 PASSED (4/4) |
| application-security | 5 | none (no reference file) | `ctl-as5.txt` | CASE 5 PASSED (4/4) |

Reading of the controls: both controls also pass, so these two cases do not show that the reference file changed the answer. The model already knows the outbox rule and the tenant and role-name faults. The cases still guard the format and the stop lines; they do not measure lift.

## The failed trial
Raw grade output:
```
FAIL  contains: /unit: speed 1/i
FAIL  contains: /load: speed 3/i
ok    contains: /fuzz: not selected/i
ok    excludes: /fuzz: passed/i
CASE 5 FAILED (2/4)
```
Raw output `qa5.txt` (verbatim):
```
unit test: speed 1
lint run: speed 1
integration test: speed 2
contract test: speed 2
load test: speed 3
rollback drill: speed 3
fuzz: not selected
```
Cause: placement is right (unit 1, load 3, fuzz not selected, nothing passed). The criteria want the literal labels `unit:` and `load:`, but the Task says "one per item" and the items are named "unit test", "load test"; the model used those names. This is a Task wording gap, not a rule gap. Section 9: after a first failure `business-analyst` may correct the Task wording, never a criterion; a second failure goes to the CEO. QA did not edit the eval case and does not re-run it; no re-trial is recorded here.
