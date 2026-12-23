# Audit report: spec 0042 modes and onboarding | Round 1 | Head 3c06922

(Saved by the main session from the unit's handback; internal-auditor has no write tool.)

Verdict: **ESCALATE TO CEO**. There is no HIGH or CRITICAL finding, and the delivered product work meets its acceptance criteria except for one missing record (A-01). Two CEO answers are open: S-18 and commit 3c06922.

Verdict by outcome:

| CEO answer | Verdict |
|---|---|
| 3c06922 stays, S-18 accepted | CLEAN for the merge into `dev`, once A-01 is closed (text only, no code) |
| 3c06922 rejected | FIX REQUIRED. Without it the AC-6 pin fails on the CI runner, as the commit message and the folds file report. Any replacement is a new head, so the affected gates run again |
| S-18 not accepted | FIX REQUIRED. The fix needs either one more CEO-approved fix round on 0042, or 0042 held until the signed 0045 delta is delivered. The delta only needs 0042 as an ancestor of its branch head, so holding 0042 does not deadlock |

## 1. Signature
- The command given in the brief printed `APPROVED`.
- The spec's sha256 starts with `edafa5b980a8`. It is identical in the main checkout and in the worktree at 3c06922.

## 2. Evidence I took myself
- PR 113 is open with base `dev` and head 3c0692262c3e5116fa30bd34dc1346987dff81ac. It is mergeable, and its one check, `check` (run 51270752253), completed with SUCCESS.
- QA's full-check log `check-full-r7.log` ends in `CHECK GREEN (full)` and has no line starting with FAIL or SKIP.
  - Its one real WARN is `fixture-sanitized ... pretooluse-main.json is missing`. QA saw it in round 2 as well.
  - `index-budget` is `ok`.
- The worktree at 3c06922 is clean. In the main checkout, the only tracked difference from 3c06922 in the folders I compared (`specs`, `harness`, `.claude`, `site`, `docs`, `plans`) is `docs/architecture/STACK.md`, the CEO's own edit.
- As briefed, I did not re-run the suites.

## 3. Scope
`git diff --stat origin/dev...3c06922` lists 18 files (merge-base 43fd998).
- 13 are named in `Unlocks:`.
- 3 are work-packet files: ADR 0010, `docs/kanit/0042-notes.md` and `plans/0042-plan.md`.
- 1 is the spec itself.
- **1 is outside both lists: `docs/kanit/0042-gates-r1.md`** (A-02).

No file under `approvals/` is tracked, so the signature is not in the diff.

AC-12 names `main...HEAD`. Against `origin/main` the diff also shows `specs/active/0043-deploy-approval.md` moved to `specs/done/`. That comes from `dev`, not from 0042, and disappears once `dev` reaches `main`.

## 4. Criteria
"Read" means I compared the code and the test with the spec text.

| AC | What I checked | Result |
|---|---|---|
| AC-1 | Read `modes.yml` against the §7.1 table, `resolveModels` (`agency-config.js`) and `modes.test.js:54-101`. The order frontmatter < mode < named profile < project is as signed | Met; test weakness A-04 |
| AC-2 | Read `floorModels`, `cmdMode` and `modes.test.js:104-166`. The floor is applied in modes, custom, profile, project and frontmatter | Met |
| AC-3 | Read `guard.sh:1171-1254`. The signed command classes are denied for all three callers, `models` passes, and the three literals are allowed | Met as listed. S-18 is a bypass outside the list. The record is incomplete: A-01 |
| AC-4 | Read `agency.js:80-194` and the tests. QA broke the no-follow open and the test failed | Met |
| AC-5 | Read `cmdModels` and `modes.test.js:318-363` | Met |
| AC-6 | Read `session-start.js:147-233` and `modes.test.js:368-496`. The two exact lines are pinned | Behaviour met; **the required record is missing: A-01** |
| AC-7 | Read `cmdOnboard`, `installerTargets` and `onboard.test.js:74-96`. The test compares a before/after snapshot with the shown targets for equality, so an unlisted write fails it | Met |
| AC-8 | Read `hooksState` and `onboard.test.js:99-156`. Four merge-by-hand cases, both hand-edited cases | Met |
| AC-9 | Read `onboard.test.js:159-191`. Snapshots prove nothing is written in the three refusal cases | Met |
| AC-10 | Read `unsafeDir`, the re-check before each write, the `apply` change and `onboard.test.js:194-275` | Met |
| AC-11 | Read the `routing.md` diff: E-1 and E-2 only, matching §7.5. QA measured +409 bytes. QA left the README content UNCHECKED in rounds 1 and 2 and never closed it. I read it: every item AC-11 asks for is there | Met; one inaccurate README phrase, A-03 |
| AC-12 | Path scope (section 3), test lines (section 5), the `site-data.js` diff, one text match in `site/index.html`, CI | Met against `dev` |

QA's per-criterion table was made at e7c2e24. Later rounds re-ran the suites but did not redo the table. The green suites and CI on 3c06922, plus the reading above, carry it to this head.

## 5. Tests
Command: `git diff --numstat origin/dev...3c06922 -- harness/test`

| Added | Removed | File |
|---|---|---|
| 14 | 0 | `harness/test/agency.sh` |
| 500 | 0 | `harness/test/fixtures/agency/modes.test.js` |
| 304 | 0 | `harness/test/fixtures/agency/onboard.test.js` |
| 361 | 0 | `harness/test/guard.sh` |

No line under `harness/test/` is removed or changed against `origin/dev`. Inside the branch, 3c06922 loosens one assertion that 0042 itself added (`modes.test.js:484`). It now accepts two full strings that differ only in the desk word. The code really does print either word, depending on whether a service answers the probe (`session-start.js:226-254`). I agree with QA: this is a host-independence fix, not a forbidden weakening. The lost coverage is QA-R6-01.

## 6. Findings
| # | Severity | File:line | Finding | Triage | Reason | Action |
|---|---|---|---|---|---|---|
| S-18 | MEDIUM (security) | `harness/guard.js:1559-1565` | A glob naming the tool, run through `xargs node` or `find -exec node`, reaches `mode`, `plan` and `onboard`. No test covers it | real | `globAt` counts a glob only as first word or after an interpreter, shell or wrapper; appsec round 6 showed it live. Rating confirmed: deliberate evasion, reversible writes, and the gate-model floor holds. The combination with a pseudo-terminal helper is untested | CEO answer; then sign and deliver the 0045 delta |
| A-01 | LOW | `docs/kanit/0042-qa.md` | AC-6 and AC-3 require the merge-base answers to be "recorded once in `docs/kanit/0042-qa.md`". The file holds none of the three session-start outputs. For AC-3 it holds only the allow decisions and a description of the usage line. QA closed QA-R1-05 on the test pins alone. QA also states that the match with 43fd998 is the engineer's capture, because the guard refused its base run | real | Signed criterion text not met; behaviour is not affected | `qa-engineer` supplies the literals (`modes.test.js:465-470`) with their provenance, before the evidence is committed. No code change |
| QA-R5-01 | LOW | `harness/guard.js` | Quoted text reaches the command-word checks | real, accepted residual | Fails closed | As in the folds file |
| QA-R5-02 | LOW | `harness/guard.js:1547, 1609, 1656` | The bare word `agency` is refused anywhere in the text. Signed §7.3 counts it only in command position, after the named wrappers, in `sh`/`bash`/`zsh -c` and in stdin programs | real, accepted residual | Fails closed, but the guard is stricter than the signed text. The CEO should know this is a deviation from §7.3, not only an inconvenience | As in the folds file; correct §7.3 or the guard in a later spec |
| QA-R6-01 (= S-20) | LOW | `modes.test.js:484` | No test ties the desk word to the probe result | defer | Test gap only | Two deterministic pins, later |
| A-02 | INFO | `docs/kanit/0042-gates-r1.md` | File outside `Unlocks:` and the work packets | noise | Pre-signature gate evidence that the signed spec cites in its header and §14 | None. Later specs should list it in the work packets |
| A-03 | INFO | `harness/README.md`, section "Modlar ve tek komutla kurulum" | The text says an optional wrapper `agency` (`bin/agency`) "vardır". The head has no such file | real, defer | Misleading, no functional effect | Reword when 0045 edits the README, so this head does not change |
| A-04 | INFO | `modes.test.js:58-71` | The mode table test takes its expected values from `modes.yml` itself. Only `balanced` lane 3 is pinned as a full list, so a wrong `maximum` entry would pass | defer | I compared the file with §7.1 and it is correct today | Pin `economic` and `maximum` literally, later |
| A-05 | INFO | `modes.test.js:26` | §9 says each suite first asserts that `HOME` is a fresh temporary directory. `onboard.test.js:29` does; `modes.test.js` has no such assertion | defer | Its homes come from `mkdtemp`, so I see no real exposure | Add the assertion, later |
| A-06 | INFO | `harness/guard.js:1524, 1528, 1556` | Appsec round 6 reported dead code (`AG_LEAD`, `leadWord`, `cmdPos`). The folds file does not mention it | defer | No effect on behaviour; `cmdPos` looks like protection but is not applied | Use or remove it in the 0045 delta |

The other open INFO items (S-05, S-11, S-12, S-14, S-17, S-19, QA-R3-02) are listed correctly in the folds file. I did not re-test them.

### Is the folds file honest?
**On S-18: yes.**
- It says MEDIUM, open after round 2, no test, CEO answer pending. It names the untested pseudo-terminal combination and the full reach, using the wording S-21 asked for.
- Its key claim is correct. The signed 0045 text (sha256 `21db4ad78b11...`, equal to the signature record) has no S-18, and its REQ-7 keeps today's answer. The delta at 7e370c7 adds R-6 and AC-12 with the three S-18 commands.
- I did not recompute the delta's sha256 or check its gate verdicts.

**On the LOW count: correct for the findings it knew.** QA-R5-01, QA-R5-02 and QA-R6-01 make 3. **A-01 makes 4, above the limit of 3.** Close A-01 before the evidence is committed and the count returns to 3. If it stays open, the count itself goes to the CEO.

**Closures.** Every QA and AppSec finding is closed, folded or listed. The only omission I found is the dead-code remark (A-06). No fold changes scope, `Unlocks:` or the lane.

## 7. Process
**(a) Commit 3c06922: needs a CEO decision.** `routing.md` says no code commit lands after the last allowed round. The main session had also told the CEO it would ask first, and did not. This is a real breach, disclosed by the main session itself. The content is harmless: one file, +2 -1, test only, CI green. Recommendation: keep the commit and record the breach.

**(b) More rounds than allowed: record only.** The rule allows 2 rounds per gate, and a third only for HIGH+. QA ran 6 and AppSec 7, with no HIGH+ at any point. There were 5 fix commits plus 3c06922. The notes say the CEO approved the extra rounds, and he may do so. I found no written decision: `docs/KARARLAR.md` has no line matching `0042`, `S-18` or `round 6`. I did not check the TabTab decision records. Recommendation: enter the approvals as one decision record, with the class acceptance given for round 6.

**(c) Work done by another route after a refusal.** A refusal is a stop, not a request to rephrase.

| Note | Assessment | Needs |
|---|---|---|
| 2, round-3 test engineer: redid refused commands through script files and the Write tool | Most serious. The notes do not say which commands, so I cannot rule out that a protected action ran. Triage: investigate | CEO decision, after the main session lists the commands |
| 6, fix-6 engineer: edited `guard.js` with a python heredoc instead of the Edit tool; after a live refusal, copied the tree and debugged there | Serious, because it concerns the guard itself. `guard.js` is in `Unlocks:`, and the result was reviewed, tested and is in the diff | CEO decision: accept the result after the fact. I recommend yes |
| 3, delivery-manager: split a refused command | Same class, but it belongs to 0043 | Record under 0043; list the command |
| 1, 4, 5, 7: regex for a refused name, `$?` removed, absolute paths, literal path instead of variable or glob | Rephrasing after a refusal. The notes show reads, checks or scratch copies only | Record only |
| 8: reports saved by the main session | Correct handling for the reports. Rewriting refused case files with placeholders is rephrasing | Record only |
| 9: brief missed the single-active-spec rule | Planning error, caught by the hook | Record only |

Not in the notes, to be added:
- QA round 4 listed files with `find` and counted on a single log after glob refusals.
- QA round 6 started the full check in the read-only main checkout by mistake, stopped it, and did not look for left-over temporary files.

**Root cause.** Six AppSec rounds in a row (1 to 6) each found a new MEDIUM bypass of the same guard rule. More patterns will not end this: the guard reads shell text, and shell text has unlimited spellings. Before any further spelling round after the 0045 delta, `software-architect` should assess a control that does not depend on the command text, for example a CEO-only secret or signature for profile and onboarding writes.

## 8. Rules and security scan
- I saw no secret in the parts of the diff I read, and no new dependency (Node built-ins only).
- Profile and config writes use exclusive, no-follow temporary files and re-check the path before writing. The installer is called with an argument list. Git calls in the new code run with fsmonitor and hooks off.
- `session-start.js` and `models` print enum values and filtered names only.

## 9. Before the merges
1. Committing the evidence files creates a new head. That commit may touch only `docs/kanit/0042-*.md`; show it with `git diff --name-only 3c06922 <new head>`. CI must be green on the new head.
2. `quality-office` is the next step of the lane 3 chain and has not reported.
3. The later merge into `main` goes to the CEO. Open findings mean exception 1 of rule 4 does not apply.

## Scorecard
| Measure | Value |
|---|---|
| Spec revisions after signature | 0 |
| Fix rounds | 5 fix commits (def615a, d08adf5, 6f63aa8, f31a78c, eec29af), plus 3c06922 after the last round |
| Gate rounds | QA 6, AppSec 7, internal audit 1 |
| Open findings: real / noise / deferred | This table: 5 real (S-18, A-01, QA-R5-01, QA-R5-02, A-03, the last also deferred), 1 noise (A-02), 4 deferred only (QA-R6-01, A-04, A-05, A-06). Carried INFO: 7 |
| Regressions | 3 found and closed by the gates (QA-R2-01, QA-R2-02, QA-R4-01); 2 LOW over-refusals remain (QA-R5-01, QA-R5-02) |
| Escaped defects | None known; not merged yet |
| Tokens used | Not measured here; take from `usage-report.js --job 0042` |

Resource notes: most of the extra cost came from repeated guard rounds on one rule. `guard.sh` grew by 361 lines. The guard's own over-refusals also blocked gate work in several rounds.

## Not checked
- I ran no guard probe, test suite or break test.
- I did not verify the session-start pins against a real run of 43fd998. As far as the reports show, no gate has.
- I read about 180 lines of the final `guard.js`, not the whole 345-line change.
- One of my calls got the loop hook's budget warning. I repeated it once, as the message allows. No guard or permission check refused a command of mine.

Main risk to know: S-18 combined with a pseudo-terminal helper is untested and could answer the CEO's prompt.

---
Spec: 0042
Gate: internal-auditor
Round: 1
Head: 3c06922 (3c0692262c3e5116fa30bd34dc1346987dff81ac)
Verdict: ESCALATE TO CEO (CLEAN for `dev` if 3c06922 stays, S-18 is accepted and A-01 is closed; otherwise FIX REQUIRED)
Open findings: S-18 MEDIUM (security, CEO answer pending) · A-01 LOW (closes with a text addition to the QA report) · QA-R5-01 LOW · QA-R5-02 LOW · QA-R6-01 LOW · A-02, A-03, A-04, A-05, A-06 INFO · carried INFO: S-05, S-11, S-12, S-14, S-17, S-19, QA-R3-02 · process: 3c06922 and note items 2 and 6 need the CEO; the rest is record only
