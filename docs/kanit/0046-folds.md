# Spec 0046: folds after signature

Folds only add; on conflict the signed spec wins. Source: QA round 1 and round 2 (`docs/kanit/0046-qa.md`; round 1 PASS with 3 LOW, 2 INFO; round 2 PASS, 1 LOW open, 3 INFO); internal audit round 1 (A-1 to A-3).

## Added test cases (fix round 1; closed by QA round 2)

Fold: F-2 (LOW) — `docs/kanit/0046-qa.md` — add one test case: a control or format character in the project path is shown as `?` on the `target:` lines — CB-2
Status: closed by QA round 2 (`docs/kanit/0046-qa.md`, part "Round 2"); the case goes red when the behavior is removed (M7).

Fold: F-3 (LOW) — `docs/kanit/0046-qa.md` — add one test case: a change of the hooks state alone, made while the final question waits, gives `changed since shown: not applied` — CB-8
Status: closed by QA round 2 (`docs/kanit/0046-qa.md`, part "Round 2"); the case goes red when the behavior is removed (M8).

## Residual, no code change

Fold: F-1 (LOW, open) — `docs/kanit/0046-qa.md` — nothing tightens. A backslash in the project path is rewritten by the installer's `echo`, so the merge line is not found. The signed CB-4 names the exact start of that line and PB-1 keeps `install-project.sh` unchanged. Effect: a wrong report (`onboard: links failed`, exit 1) and the merge list is shown; nothing wrong is written. A later spec may change the installer to `printf`. — CB-4, PB-1

Fold: F-4 (INFO) — `docs/kanit/0046-qa.md` — nothing tightens. The `Hooks:` line prints a state read before the compared one (not reproduced); the older `project.yml` diff uses the content read before the questions. — CB-8

Fold: F-5 (INFO) — `docs/kanit/0046-qa.md` — nothing tightens. The list does not name the creation of an absent `.git/info`, or the re-creation of a link whose name differs only in letter case; both need hand-made project state and write nothing outside the expected places. — CB-2

Fold: F-6 (INFO) — `docs/kanit/0046-qa.md`, part "Round 2" — nothing tightens. `listLine` also cleans the directory part of `remove:` lines, and no case puts a `remove:` line under a directory with a control or format character (remainder of round 1 mutation M7). The code is correct; residual, no change now. — CB-2

## Counts

- QA, rounds 1 and 2: 3 LOW (F-2 and F-3 closed; F-1 residual), 3 INFO (F-4, F-5, F-6; residual).
- Audit, round 1: 3 INFO. A-1 done by this file (F-6 added; F-2 and F-3 stated closed). A-2 accepted. A-3 done in the notes.

## Open LOW count

1 (F-1); limit 3.
