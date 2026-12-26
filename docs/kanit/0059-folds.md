# Spec 0059 - folds

Folds only add; on conflict the signed spec wins.

Read from `docs/kanit/0059-appsec.md` and `docs/kanit/0059-qa.md`, gate round 1, head `096719e3dbf7f3130434458dbad33e96e7d43414`.

## Open: tightened here, not fixed by 0059

Fold: S-02 — docs/kanit/0059-appsec.md — MEDIUM, open: the second bullet of section 8 is incomplete, and the higher rating (MEDIUM, not LOW) wins. Silent merge routes it does not name, into `main` too: `gh pr update-branch`; a base change before the merge in the same call (`gh pr edit 5 --base main && gh pr merge 5`); a branch switch before a merge without a number (`git switch feat/x && gh pr merge --merge`); and the folder case itself (`cd <other repo or worktree> && gh pr merge ...`), which also reaches `main`. Tightening until the guard covers them: an agent does not run `gh pr update-branch`, and runs `gh pr merge` only alone in its call, from the project folder, with the PR number — section 8, second bullet

- All these routes exist without 0059, and 0059 does not make them worse: its one added guard line can only add a question.
- The tightening is an instruction; nothing enforces it. The code gap stays open after 0059. Spec 0060 (draft, unsigned) is to close it.
- The CEO is told of this open MEDIUM when he is asked to approve the merge into `main`.

Fold: S-01 — docs/kanit/0059-appsec.md — LOW, open: it is not proven that a guard question is a refusal in `auto` mode (`harness/README.md` G-9; `docs/kanit/0004-t1.md` B-1). Read "the call is refused, because nobody sees a dialog" (7.1) and "`auto` modda ret" (the merge line of `harness/README.md`, 7.2) as: the app decides, and no CEO decision is produced. An agent that sees the question text treats it as a stop and follows the steps of 7.1, even if the app would let the command run — sections 7.1 and 7.2

- The signed text and the README line stay as they are in 0059. The 0060 draft (unsigned) now makes the guard refuse, in `auto` mode, a merge whose CI state is unread (its REQ-12); once delivered, that makes the README sentence true without an edit. If 0060 is not signed, the next spec that opens `harness/README.md` corrects the sentence. This closes nothing: S-01 stays open.

## No action

Fold: S-03, QA-01, QA-02 — docs/kanit/0059-appsec.md, docs/kanit/0059-qa.md — INFO: odd path spellings in `harness/bin/graph-digest.js:36-38`; no action, nothing tightens — section 7.4, AC-11

Fold: QA-03 — docs/kanit/0059-qa.md — INFO: the live guard refuses the proof command of AC-4 and AC-5 to agent sessions, so the proof came from the CEO's terminal on cd40776; the delivery record `docs/kanit/0059-teslim.md` is to say so — AC-4, AC-5

## Open findings

CRITICAL 0, HIGH 0, MEDIUM 1 (S-02), LOW 1 (S-01), INFO 4 (S-03, QA-01, QA-02, QA-03).
