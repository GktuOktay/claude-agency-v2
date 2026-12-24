# Audit report: spec 0040, round 1

Spec: 0040
Gate: internal-auditor
Round: 1
Head: a842e4e6d7f70175b53368d64c126ebb4823dc62
Verdict: pass
Open findings: 13 (0 CRITICAL, 0 HIGH, 0 MEDIUM, 2 LOW, 11 INFO)
Result: CLEAN for the code, with two proofs outstanding. AC-12 needs CI on this head, which was still running at 09:32 local. AC-13 needs the CEO's check.

- Base: c275f734bd545b472484f2f09578052832abf4c8. Read-only.
- No code fix is asked for.
- Q40-2 does not block `dev`. It blocks `main`.
- The merge into `main` needs the CEO's explicit approval (section 8).

## 1. Evidence against claims

"Own" means I ran or read it myself on this head.

| AC | Evidence (own) | Status |
|---|---|---|
| Signature | The spec's sha256 equals the one in the signature record (b64f7253…f678). The spec text has not changed since 3bb923e. I did not get the signature check itself to run (see "Not run"). Indirect proof: the live gate lets `node-engineer` through, which requires a validly signed single active spec | met, indirectly |
| AC-4 (part) | Old eval set diffed against the port set: only the title line is removed. `eval.js self`: `EVAL SET OK (5 cases)` | met |
| AC-5, AC-6 | Numstat: 2 deleted lines in `software-architecture`, 0 in dotnet, python and react. The `routing.md` diff is R-1 to R-3 only | met |
| AC-8 order | 8d66080 (20:01) → 572dc2f (20:07) → 7b47f5d, 2ebca7a, dc79ab1 (20:59 to 21:01). The record has the new session start (20:06), unit, tool and required text | met |
| AC-8 events | Synthetic `auto` Edit on `harness/policy.js` in the main checkout: `node-engineer` exit 0, no output; `polyglot-engineer` refused | met |
| AC-9 | The `policy.js` diff is the list line and its comment. Four names, used for a decision only at line 475. The README names the same four | met |
| AC-10 | Two removed lines under `harness/test/`, each with only the name swapped; 16 added. `guard.sh` is +4, -0. All named cases are present. QA's macOS log on this head: 719 passed, 0 failed, with the eight "by node-engineer is not opened" cases ok | met |
| AC-11 | `git grep -il polyglot` prints only allowed paths, and `STACK.md` is not among them. At the removal commits 0040 is the only active spec | met |
| AC-12 | The raw diff has only `Unlocks:` paths, work-packet files, the spec and the same-blob move of 0048. `D` appears for the three retired files and that move. No `TabTab` in the committed `STACK.md`. Lint: 98 ok, 0 failed, one known fixture WARN. `site-data.js --check` is current | met except CI on this head |
| AC-13 | The record is in ab9e424, before F4-T1, and itself says the linked-project list was not read | partly met (Q40-2) |

For AC-1, 2, 3 and 7 I rely on QA and AppSec. I did not trace them again.

The merge of this head into the current `dev` gives the same tree as the head (11f3caa7). A green CI run on PR 127 therefore counts for this head.

**Does a report claim more than its evidence?** No claim that carries a criterion does. Four smaller points:
1. AppSec round 1 said the F2-T1 record "shows" that `agent_type` arrives. It does not, and AppSec corrected this in round 2. The ADR text is right.
2. Folds row N-7 says "closed by the CI full run". That run proves the head. It does not prove the checkpoint after F3-T3 (IA40-1).
3. AppSec's N-3 reasoning says a fifth name would need a new ADR, yet the list held five names from F1-T2 to F4-T1. See section 3.
4. The brief says architecture-board sees no need for an ADR. I found no board report on this. What exists is the dated ADR line, which says that no new signed byte gains authority.

## 2. Order and process

- **Signed before code: yes.** Signed 2026-12-23 19:34:06 local. The three F1-T1 files not edited since were written at 19:36, and the first code commit is 19:37:07.
- **F2-T1 in a new session, before the removal: yes**, by record and commit times. The agent file was committed at 19:37 and the session started at 20:06.
- **F4-T1 after the AC-13 record: yes**, but the record was incomplete at that time. A later check can show that no harm was done. It cannot make the search earlier.
- **`check --fast` after F3-T3 and F4-T3 (section 6): not done at those points.** F4-T1 to F4-T3 and 935eceb were committed with "Tests not run yet", which is honest.

What the log on 7f23f20 shows:
- Red so far: three AC-40 time cases, the `desk.sh` line that fails because of them, and AC-25.
- Green: host gate 719, guard 5553, policy 1541.
- The run was still going at 09:31, so it is not a finished result. It will end red because of the time cases.

**Is this enough?** For the product, yes, once CI is green on a842e4e. Nothing under `harness/` changed between 7f23f20 and this head, and the full CI set covers more than `--fast`. I did not read the green line of the 7f23f20 CI log myself; QA and AppSec report it.

**Still owed:**
- CI on this head, and again on the head after the documents commit.
- One line in the delivery record: the two checkpoints were missed, why, and what replaced them.
- The queued ab9e424 run may finish, and its result is noted. It is history and blocks nothing. A red case that is not a time case would need an explanation.

## 3. N-3: my rating

**No finding. No new ADR is needed.**
- The "new ADR" sentence closes the section on the `Unlocks:` grammar. It defines loosening as a new wildcard, a new field that widens authority, accepting a glob that is invalid today, or new authority for an entry type. A swapped caller name is none of these.
- Signed bytes open the same paths as before, and the list again has four names.
- For about an hour five callers were listed on the working branch. The signed spec allows exactly that (section 8, "five from F1 to F4"), and it reached neither `dev` nor `main`. If a five-name list were ever delivered, I would ask for an ADR.
- Trigger (d) fired and is now recorded in ADR 0001.

## 4. N-6: the "no dialog" record

**Sound enough for AC-8. The CEO's answer is not a condition.**
- The tool record alone does not prove it. An agent sees the same result whether or not someone approved a dialog.
- Together with the code it holds. In `auto` the gate never asks, it refuses (`policy.js:466-468`). The project settings have no `ask` list. The live event for `node-engineer` returns no output.
- What remains is a dialog from the app itself. Only the CEO could report that, and routing calls evidence that only the CEO can give a spec defect, not a criterion.
- Action: ask the CEO in the same message as Q40-2. "No" or no answer: the record stands. "Yes": correct the record and look at AC-8 again.

AppSec keeps N-6 open until the answer. We both rate it INFO, so it stays in the count.

## 5. The two folds from spec 0045

**Allowed, not a scope change.**
- `guard.sh` line (QR2-1): an added test case, which the fold rule names. The file is in `Unlocks:` and in packet F1-T2. "Only gains lines" still holds. The 0045 folds bind it to the next spec that changes this file.
- README G-44: text only. The file is in `Unlocks:`, and 0045 binds it to the next README change.
- Neither grows `Unlocks:`, changes the lane or loosens a criterion.
- Side effect: the subject of 935eceb names 0040 and 0045. Under rule 4, exception 1, that alone sends the `main` PR to the CEO.

## 6. Rule 7: weakened tests

**No violation.** No case was deleted or skipped.
- The two changed lines still check four listed callers. The retired name got new cases for "asks" and "refused in auto".
- Some old cases now pass for a second reason: `Polyglot-Engineer`, `polyglot-engineer ` with a trailing space, and "fold signed … by polyglot-engineer". They no longer tell a near miss from a retired name. The new `node-engineer` cases carry that meaning.
- `guard.sh` still uses the old name in 23 caller loops. The verdict does not depend on it, because `guard.js` compares the caller only with `ops-steward`. The name stands for "any other unit", so nothing is lost today (IA40-2).

## 7. Findings and triage

| Id | Severity | Where | Finding | Triage | Recorded place / action |
|---|---|---|---|---|---|
| Q40-1 | LOW | `harness/test/fixtures/agency/helper.js:270` | No test pins that a new stack enables its unit | defer: outside `Unlocks:`, behavior is right | Folds; next spec that unlocks the file |
| Q40-2 | LOW | `docs/kanit/0040-switch.md`, AC-13 record | "Every linked project" is not proven | real, needs the CEO | Folds; before `main` |
| A40-05 | INFO | `harness/bin/agency-config.js:364` | A config without a profile enables every unit | defer | Folds; the note under A-3 in the delivery record is still owed |
| A40-06 | INFO | spec section 8, row 5 | A project's own agent file with a listed name | defer | Folds; same script as Q40-2 |
| A40-07 (second point) | INFO | engineer playbooks | Object-level authorization, server-side request forgery, and the data rule in three older playbooks | defer | Folds |
| A40-09, A40-10 (= Q40-7), A40-11 | INFO (3) | Nuxt, Rust and Angular playbooks | Small text gaps | defer | Folds, not committed yet |
| N-1 (= Q40-3) | INFO | Go playbook | Outdated option banned | accepted, harmless | Folds |
| N-6 | INFO | AC-8 record | Section 4 | not blocking | Folds |
| IA40-1 | INFO | spec section 6 | Both `check --fast` checkpoints were missed; the removal went ahead without a suite run | real, process; the head evidence replaces them | Add to folds and the delivery record |
| IA40-2 | INFO | `harness/test/guard.sh`, 23 loops | The stand-in unit name is retired | defer | Add to folds: next spec that opens the file uses a live unit name |
| IA40-3 | INFO | the CEO's read-only script | It searches the home folder, hides read errors and does not read the linked-project list. It cannot give QA's point 1, and it prints full paths | real, part of Q40-2 | The CEO compares the script's project count with the number of linked projects. Only counts and codes go into the record |

Open LOW: 2 of 3 allowed. No MEDIUM or higher.

**Does each deferred item have a place?** Yes for the older ones, all in the folds file. That file is still uncommitted, so it must go in with the documents commit. Three things have no final place yet:
- the A-3 note (A40-05);
- the red-run figures for the caller-list mutation, which exist only in scratch logs and as a copy in the folds file;
- my three items above.

The `harness/test/loop.sh` case is recorded in the folds file as outside 0040.

## 8. What must be true before each merge

**Into `dev`:**
1. CI on a842e4e is `completed`, `success`.
2. The documents commit holds only the reports, the folds and records. It must not include the CEO's TabTab row in `STACK.md`. CI is green again on the resulting head, and the diff from a842e4e shows no file outside `docs/kanit/`.
3. `quality-office` has reported.
4. QA's INCOMPLETE is closed in writing: AC-12 by the CI result, AC-13 as "open until `main`". No third QA round is needed, because nothing is HIGH.

**Q40-2 does not block `dev`.** That merge changes nothing for linked projects, because they read the main checkout, where this branch is already live. For the same reason the CEO should run the check soon. Until it is clean, nobody should run an installer for a linked project, and the pause of section 10 holds.

**Into `test`:** the `dev` → `test` PR with green CI on its head. 0040 adds no further condition.

**Into `main`:**
1. **The CEO's explicit approval.** Exception 1 does not apply, for these reasons:
   - two changed lines under `harness/test/`;
   - commit subjects that name several specs (935eceb, 196eb0e);
   - open findings in the AppSec report;
   - gate reports that name an older SHA than the PR head will have.
2. Q40-2 is clean and recorded as counts and codes. Any hit is corrected first.
3. CI is green on the PR head.
4. The signature still verifies on that head's copy of the spec. The spec stays unedited in `specs/active/` until the merge.
5. The CEO is told the open list: 2 LOW, the INFO items and the missed checkpoints.

**After `main`:** the CEO runs `install-global.sh`, the pause ends, and the closing audit follows.

## 9. Scorecard

| Measure | Value |
|---|---|
| Spec revisions | 2 signed versions: 2026-12-22, and the delta of 2026-12-23 |
| Pre-signature findings | 37 (16 MEDIUM, 18 LOW, 3 INFO); delta: 4 (2 MEDIUM, 1 LOW, 1 INFO) |
| Fix rounds after code | 1 (e96c08f, a842e4e) |
| AppSec | round 1: 13 (3 LOW, 10 INFO); round 2: 3 new INFO |
| QA | round 1: 6 (2 LOW, 4 INFO); round 2: 1 new INFO |
| Unique findings, AppSec and QA | 20 (5 LOW, 15 INFO): 10 closed, 10 open |
| Internal audit | 3 new INFO |
| Regressions | none seen; CI on this head pending |
| Escaped defects | none known |
| Tokens | not available to me |

Resource note: more than 60 worktrees are registered, many from delivered specs. Cleaning them up is a separate job, and deletion needs the CEO.

## Not run / not proven

- CI on a842e4e: IN_PROGRESS at 09:32 local (run 51526351977, started 09:25). Pending.
- Suites and mutations: not run, by brief.
- Signature check: `approval.js verify` with only the spec path printed "NOT APPROVED: no approval record". I read this as a call without the approvals folder, but could not confirm it, because the command to look up its usage was refused. The matching sha256 and the live gate event stand in its place. The main session should show one valid verify output in the delivery record.
- The F2-T1 session itself: known only from the record, commit times and the brief.
- Guard refusals: three, none sent again in another form.
  1. A diff that included the catalog folder, so I did not read the catalog and profile diff (AC-7) myself.
  2. A summary search in the 7f23f20 CI log.
  3. The usage lookup in the signature scripts.

  For 1, a later command without the catalog paths read only the routing and architecture files from that list. A separate file-time check that had been bundled with 3 was run alone.
