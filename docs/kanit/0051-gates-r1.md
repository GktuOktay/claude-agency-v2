# 0051 — pre-signature gates, rounds 1 to 3

## Round 1

Spec: `specs/draft/0051-harness-open-items.md`. Head: unsigned draft; `appsec` read sha256 `eede9aaf53d8`, code at `ff9ff09`. SC = `spec-critic`, A51 = `appsec`, AB = `architecture-board`.

| Gate | Verdict | Findings |
|---|---|---|
| `spec-critic` | FAIL | 1 HIGH, 5 MEDIUM, 3 LOW |
| `appsec` | PASS with folds | 2 MEDIUM, 4 LOW, 1 INFO |
| `architecture-board` | APPROVE | 4 LOW, 2 INFO |

22 findings (1 HIGH, 7 MEDIUM, 11 LOW, 3 INFO). 21 are folded into the spec or its binding notes; AB-6 needs no spec change. The last column names what was taken differently from the proposal. Because SC-1 is HIGH, `spec-critic` reads the changed spec once more.

| Id | Severity | Finding | Fold: section / AC changed, or reason |
|---|---|---|---|
| SC-1 | HIGH | A unit missing from `backend-only` passes the full run | Summary 4, REQ-5, 7.3 (c), AC-7 (third red run), AC-15 and Merge line (1 removed line in `helper.js`), section 13; notes 2. The list is read from `profiles/`, not extended by one name; an added case keeps the four known names required |
| SC-2 | MEDIUM | Raw file name of a mark in the output | 7.2, AC-9, notes 8.3 (b) and (d). Fixed text `(unexpected file name)` for every name that does not match (wording of A51-1) |
| SC-3 | MEDIUM | The window rule stood only in section 8 | 7.2, AC-8, notes 8.3 (a) |
| SC-4 | MEDIUM | Isolation check contradicts its own place | 7.7, notes 8.6. The check runs after the canary block (A51-5), not after the last `FUNC` call; the break case has its own second decoy, so its order does not matter |
| SC-5 | MEDIUM | Missing cases: other path, other app, mixed marks, reason order, line format, absent `usedBy` | AC-8, AC-9, AC-12, notes 8.3. The mixed marks and the reason order stand under AC-8 (a), because one of them exits 0 |
| SC-6 | MEDIUM | Place of the candidate; undo after a commit | Section 10, notes 7 and 8.5. The candidate is prepared in a linked worktree, not in a scratch copy: the gate refuses this path outside every root, and G-14 is closed by spec 0022. Undo after a commit: the previous commit's file with one `Write`, else the CEO reverts (the guard accepts `git restore` only with `--source=HEAD`) |
| SC-7 | LOW | Some second digest lines are not counted | 7.2 step 2, AC-10, notes 8.3 (c). Wording of A51-7, wider than "containing `release digest:`" |
| SC-8 | LOW | `<base>` | Section 5: the commit the branch is created from; it holds `profiles/backend-only.yml` |
| SC-9 | LOW | No case for a missing `README.md`; no terminal not stated | AC-6, AC-8. The case with the missing file does not ask that this rule fails alone, because other rules may read the file |
| A51-1 | MEDIUM | Forged terminal output through a file name | 7.2, AC-9, AC-12, section 8, notes 8.3 |
| A51-2 | MEDIUM | "Used" reported when it was not; the output does not say that the use is unsigned | Summary, REQ-8, 7.2 (state, reason order, note line), AC-8, AC-12, section 8, notes 8.4. Added: a live record that cannot be read counts as still present |
| A51-3 | LOW | Moved marks not safely tested; functions not pinned | 7.1, AC-11, AC-15, notes 8.5. The functions are pinned through the diff: two removed lines, additions only outside them, no second declaration of an existing name |
| A51-4 | LOW | Residual risk of moved marks not recorded | Section 8, notes 8.4 (README limit) |
| A51-5 | LOW | Isolation case contradicts its own place | 7.7, notes 8.6 |
| A51-6 | LOW | Checks before and after the live write; undo after the commit | Section 10, notes 8.5. The changed scratch copy keeps the same relative path, so the answer is `spec changed after approval` and not only a missing record |
| A51-7 | INFO | Some second digest lines are not counted | 7.2 step 2, AC-10, notes 6 and 8.3 (c). Several lines get their own reason, "compare by hand", in agreement with REL-5 of 0049 |
| AB-1 | LOW | The mark was defined as rebuilt from ten fields | 7.1: both paths add one key to the parsed record and keep the rest, same condition as today |
| AB-2 | LOW | Behaviour for another `format` | 7.1, 7.2 (state `record malformed`), AC-9 |
| AB-3 | LOW | Nothing calls `used-deploy` | Section 13 |
| AB-4 | LOW | Isolation case contradicts its own place | 7.7. Not under `if (FUNC)`: the canary block also runs in the timing mode, so the check runs in every mode |
| AB-5 | INFO | Load order of the file | 7.1, AC-15: function declarations only, no new `require` or top-level statement |
| AB-6 | INFO | ADR 0011 names three subcommands | No spec change: the board adds a note after delivery; recorded in notes 7 |

Round 2 replaced two folds above: the two removed lines of A51-3 (now none, N-1), and "as committed with this spec" for the notes (now a SHA-256, N-2).

## Round 2

Head: unsigned draft with the folds of round 1. Only `spec-critic` read it again.

| Gate | Verdict | Findings |
|---|---|---|
| `spec-critic` | FAIL | 1 CRITICAL, 1 MEDIUM, 1 LOW |

It found SC-1 closed and the order of section 10 safe.

| Id | Severity | Finding | Fold: section / AC changed |
|---|---|---|---|
| N-1 | CRITICAL | Two removed lines in `approval.js` fail the existing test PB-1, so the full check can never be green | 7.1, AC-15, notes 5, 8.5 and 10. Reviewer's text taken: both write lines stay, one added line before each. Section 10 needs no other text, because its step 2 can now pass. PB-1 is not touched |
| N-2 | MEDIUM | The signature does not cover the notes | Section 5 and AC-15 name the SHA-256 of the notes; notes, first paragraph |
| N-3 | LOW | The worktree has no signed spec, or a second one, if `HEAD` is not in order | Section 10 step 1; notes 8.5, two commands |

Found while looking for more pins like PB-1 (notes 10): the two new cases of `loop.sh` make the test count in `site/index.html` stale, and lint fails on that. `site/index.html` is now in `Unlocks:`, the Merge line, AC-5 and packet F1-T1; notes 8.2 has the command. Because N-1 is CRITICAL, `spec-critic` reads the changed parts once more.

## Round 3

Head: unsigned draft with the folds of round 2. Only `spec-critic`, a narrow re-check.

| Gate | Verdict | Findings |
|---|---|---|
| `spec-critic` | PASS | 1 LOW |

It found N-1 closed. No finding is open.

| Id | Severity | Finding | Fold: section / AC changed |
|---|---|---|---|
| R-1 | LOW | Section 10 step 1 and AC-15: another active spec at `<base>` would make AC-15 fail | Section 10 step 1 |
