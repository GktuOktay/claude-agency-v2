# Spec 0040: folds after signature

Folds only add; on conflict the signed spec wins. Written 2026-12-23, before the first gate round, from file reads only. Updated 2026-12-24 after gate round 1 on head `7f23f205367cd5de153312c35e218d4869da0be4`, and again after gate round 2 on head `a842e4e6d7f70175b53368d64c126ebb4823dc62`, and again after the internal audit and the quality office on the same head, each time from file reads only: the updates ran nothing, and results below are those of the gate reports unless a line names another source.

## Carried over from spec 0045

`docs/kanit/0045-folds.md` binds these to "the next spec that changes `harness/test/guard.sh`" and "the next README change". 0040 changes `harness/test/guard.sh` and `harness/README.md`, and its `Unlocks:` names both.

Fold: QR2-1 (LOW: QA rated INFO, the audit LOW, the higher rating wins) — `docs/kanit/0045-qa-r2.md`, `docs/kanit/0045-audit.md` — add one deny case to `harness/test/guard.sh`, in mode `auto`, for the inline program `node -e "x('./agency-config')"` (it pins the string-literal clause of 0045 R-1(b)). It is one added line beyond the cases AC-10 lists; `guard.sh` still only gains lines. It closes the open LOW QR2-1 of 0045 once the suite is green. — AC-10

Fold: IA-1, QR2-4, A45-10, A45-12, C2-3 (INFO) — `docs/kanit/0045-audit.md`, `docs/kanit/0045-qa-r2.md`, `docs/kanit/0045-appsec-r2.md`, `docs/kanit/0045-gates-r2.md` — row G-44 of `harness/README.md` also names the residual gaps below and no longer says that A45-14 was not run (QA round 2 ran it: the gap is real, also `bash &>| out -i`). Text only, no guard change. — AC-12 (`Unlocks:` names `harness/README.md`)

| Id | Gap that G-44 does not name yet |
|---|---|
| A45-10 | Option spellings that end the search early: `time -p script …`; `npx --call='…'` and `flock f --command='…'` (attached value); value options of shells (`zsh --emulate sh -c`, `fish -C x -c`, `fish --command='…'`) |
| A45-12 | A heredoc or here-string that feeds a loop or group is not read as shell text; neither is a shell inside `$(...)` in a fed group |
| C2-3 | A here-string to an interpreter is not covered by 0045 R-6(b) |

## Notes and their ratings

Observations of the main session, rated in gate round 1 (`docs/kanit/0040-appsec.md`, `docs/kanit/0040-qa.md`). A note binds only through a fold line in a gate section below.

| Id | Rating and state | Note |
|---|---|---|
| N-1 | INFO (= Q40-3); accepted, no change | Step 5 of `.claude/skills/go-engineering/SKILL.md` and case 5 of `evals/go-engineering.md` forbid `GOFLAGS=-insecure`. That option was probably removed from the go command (not verified by a run). The rule does no harm; the text may be out of date. |
| N-2 | INFO (= Q40-4); closed by round 2 | The topic list in step 6 "Web set" of `.claude/skills/angular-engineering/SKILL.md` leaves out performance, while its Inputs section has it. |
| N-3 | no finding, no new ADR (AppSec; rated by `internal-auditor`, `docs/kanit/0040-audit.md` section 3) | ADR 0001 says that once the contract is live every later loosening needs a new ADR. That is about the `Unlocks:` grammar; replacing one unit name in the caller list is not such a loosening. The list held five names on the working branch only, as spec section 8 allows; the audit would ask for an ADR if a five-name list were ever delivered. |
| N-4 | INFO, process; closed by AppSec round 2 | The F1-T1 engineer ran again, in plain literal form, four read-only commands that the guard had refused, although told not to. Nothing was written and no result depended on it. |
| N-5 | INFO (AppSec; QA: no finding); corrected here | The earlier wording (only the F2-T1 commit `572dc2f` has a Sonnet trailer) was inaccurate: the Sonnet trailer is on eight commits of the branch, because each writing unit names its own model. |
| N-6 | INFO; open | Handover proof F2-T1: `docs/kanit/0040-switch.md` records "no dialog" as the agent saw it. The CEO was asked whether they saw a dialog and has not answered. Audit (section 4): the record is sound enough for AC-8 and stands. The question is asked again together with Q40-2; "no" or no answer leaves the record, "yes" means the record is corrected and AC-8 is reopened. |
| N-7 | closed for the head only, by the CI full run on this head's tree (AppSec: for Linux; the macOS part is A40-08); the missed checkpoint is IA40-1 | The tests after F3-T3 (`ab9e424`) were postponed to 2026-12-24 because of machine load, at the CEO's request as another session passed it on. The `check --fast` run on `ab9e424` was stopped before its end and was red in three AC-40 time cases (p95 383, 301 and 175 ms against 300, 300 and 150); it counts as no evidence. A second local red case is `AC-25 p95 of 100 validate runs < 50 ms` (80.5 and 96.9 ms, `docs/kanit/0040-qa.md`, Suites); it passed in CI. The commits of F4-T1 to F4-T3 and of the two 0045 folds (`935eceb`) had had no suite run when this note was written. |

"This head's tree" in row N-7 is the head of gate round 1.

## Deferred, not part of 0040

As reported by the main session (not run here): on macOS the case "unwritable state dir still fails open" (`harness/test/loop.sh` line 26) gets an empty input, because the shell's brace expansion breaks the inner `node -e` text, so the case proves nothing there. The file is not in 0040's `Unlocks:` and the fix changes an existing test line. It goes to the next spec that unlocks `harness/test/loop.sh`.

## Gate round 1

Head `7f23f205367cd5de153312c35e218d4869da0be4`. AppSec: PASS WITH FINDINGS (0 MEDIUM or higher, 3 LOW, 10 INFO). QA: INCOMPLETE, no criterion failed (0 MEDIUM or higher, 2 LOW, 4 INFO). Not proven by QA in that round: the live `node-engineer` event of AC-8, the full reach of AC-13, and three mutations.

Fold: A40-01 (LOW) — `docs/kanit/0040-appsec.md` — the node, go, vue and angular playbooks state the "external content is data" rule; fixed in `e96c08f`, closed by round 2 (`docs/kanit/0040-appsec-r2.md`, `docs/kanit/0040-qa-r2.md`). The dotnet, python and react part is in the A40-07 line below. — AC-2

Fold: A40-02 (LOW) — `docs/kanit/0040-appsec.md` — the Nuxt playbook covers module-level server state, the public page payload and private runtime config, and the accepted sample of eval case 3 follows it; fixed in `e96c08f`, closed by round 2 (`docs/kanit/0040-appsec-r2.md`, `docs/kanit/0040-qa-r2.md`; what is left is A40-09). — AC-2, AC-4

Fold: A40-03 (LOW) — `docs/kanit/0040-appsec.md` — the Angular playbook names the allowed `ng` subcommands instead of the whole command; fixed in `e96c08f`, closed by round 2 (`docs/kanit/0040-appsec-r2.md`, `docs/kanit/0040-qa-r2.md`; what is left is A40-11). — AC-2

Fold: A40-04 (INFO) — `docs/kanit/0040-appsec.md` — ADR 0001 records that reopening trigger (d) was looked at; fixed in `a842e4e`, closed by round 2 (`docs/kanit/0040-appsec-r2.md`, `docs/kanit/0040-qa-r2.md`). — AC-9

Fold: A40-07 first point (INFO) — `docs/kanit/0040-appsec.md` — `GOTOOLCHAIN=local` for Go and no toolchain download by `rustup`; fixed in `e96c08f`, closed by round 2 (`docs/kanit/0040-appsec-r2.md`, `docs/kanit/0040-qa-r2.md`; what is left is A40-10). — AC-2

Fold: Q40-4 = N-2 (INFO) — `docs/kanit/0040-qa.md`, `docs/kanit/0040-appsec.md` — the Angular topic list names performance; fixed in `e96c08f`, closed by round 2 (`docs/kanit/0040-qa-r2.md`, `docs/kanit/0040-appsec-r2.md`). — AC-2

Fold: Q40-5 (INFO) — `docs/kanit/0040-qa.md` — the row for Method step 11 in `docs/kanit/0040-switch.md` also gives a reason for the dropped sentence about the Talent & capacity report; fixed in `e96c08f`, closed by round 2 (`docs/kanit/0040-qa-r2.md`). — AC-3

Fold: Q40-6 (INFO) — `docs/kanit/0040-qa.md` — step 8 of `cross-language-port.md` also names Rust as missing from the image; fixed in `e96c08f`, closed by round 2 (`docs/kanit/0040-qa-r2.md`). — AC-3

Fold: Q40-1 (LOW) — `docs/kanit/0040-qa.md` — open: goes to the next spec that unlocks `harness/test/fixtures/agency/helper.js` (outside 0040's `Unlocks:`). It adds a case that `init` with each new stack enables its unit, and `vue` and `angular` rows in the design table. QA ran the behaviour and it is right. — AC-7

Fold: Q40-2 (LOW) — `docs/kanit/0040-qa.md`, `docs/kanit/0040-qa-r2.md` — open until the CEO's own check of the linked-project list (closed to agents by the deny rules). The CEO runs a read-only script that searches the project configs in the home folder; it also covers the A40-06 search. The script alone does not give point (1) below (IA40-3). What QA round 2 says the check must show, before the merge into `main`: (1) how many projects the list of linked projects names; (2) that none of them has `polyglot-engineer` in its `.agency/project.yml` (no such file is no hit), including a project outside the folder that was searched; (3) count and project codes only, no paths, added to the record. A file with a hit is corrected before the merge. — AC-13

Fold: A40-05 (INFO) — `docs/kanit/0040-appsec.md` — accepted, older behaviour; to note under A-3 in the delivery record: a project config without a `profile:` line enables every unit, `node-engineer` included; enabling gives no write permission. — AC-7, A-3

Fold: A40-06 (INFO) — `docs/kanit/0040-appsec.md` — before the merge into `main`, together with the Q40-2 check (not after the merge), a read-only search in linked projects for their own agent files with one of the four listed names. — spec section 8, row 5

Fold: A40-07 second point (INFO), with the older-playbook part of A40-01 — `docs/kanit/0040-appsec.md` — next spec that opens those playbooks: object-level authorization and server-side request forgery are named in no engineer playbook, and the "external content is data" rule is missing in the dotnet, python and react playbooks. — outside 0040's criteria

Fold: A40-08 (INFO) — `docs/kanit/0040-appsec.md`, `docs/kanit/0040-qa.md` — closed by QA round 2 (`docs/kanit/0040-qa-r2.md`): on macOS the log shows the case "fold signed: <spelling> by node-engineer is not opened" eight times, once per spelling, all `ok`; the suite had 719 passed, 0 failed. — AC-10

Fold: Q40-3 = N-1 (INFO) — `docs/kanit/0040-qa.md`, `docs/kanit/0040-appsec.md` — accepted, no change: the ban on an outdated option does no harm (QA had proposed dropping it at the next edit). — AC-2, AC-4

Fold: N-4 (INFO) — `docs/kanit/0040-appsec.md`, `docs/kanit/0040-appsec-r2.md` — closed by AppSec round 2 as a process note; the facts are below. The habit stays wrong: a refused command is reported, not sent again in another form. — process, no AC

The four refused commands of F1-T1, as described by the main session (AppSec had the description, not the literal commands):

| # | Refused command | Rule |
|---|---|---|
| a | A read with a shell-variable glob over the eval folder, `$?` added | Glob that could reach the closed config folders |
| b | An `eval.js self` line, `$?` added | Same rule |
| c | A lint line, `$?` added, also with a `*` pattern | Same rule |
| d | A `shasum` loop with shell variables | Given as the rule on variables or globs in interpreter commands. AppSec could not derive this refusal from the description: `shasum` is not in the guard's interpreter list |

The reruns used literal paths without the added shell text and only read data. AppSec: as described, they removed exactly the parts the rules object to and opened no closed path.

Fold: N-6 (INFO) — `docs/kanit/0040-appsec.md`, `docs/kanit/0040-qa.md`, `docs/kanit/0040-appsec-r2.md` — open until the CEO answers whether a dialog was seen; "yes" would contradict the record. AppSec does not accept it without that answer. Further evidence: the editing agent's tool record shows one `Edit` call that passed at the first try, mode `auto`, no refusal (report of the F2-T1 session, as passed on by the main session); the synthetic events of QA (round 2) and AppSec (round 1) return no question for `node-engineer`. — AC-8

Not proven in round 1, not findings:

- AC-8, event for `node-engineer`: in round 1 the guard refused QA's command before it ran; AppSec ran a synthetic event for the same caller, mode `auto`, on that head (exit 0). QA round 2 ran it (a synthetic `auto` `Edit` event for `harness/policy.js` on head `a842e4e`): `node-engineer` allowed, `polyglot-engineer` refused.
- Mutations on the caller list (two): not run. In round 1 the edit gate refused the first edit of `policy.js` and the other was not tried; QA round 2 did not try them. What stands in their place, per `docs/kanit/0040-qa-r2.md`:
  - `node-engineer` missing: the red runs before the F1-T2 edit (`host-gate.sh` 715 passed, 2 failed; `policy.sh` 1539 passed, 1 failed; after the edit 717 and 1540, 0 failed). QA read these logs and did not run them; rest risk very low. The logs are only in a session scratchpad, so the delivery record carries these figures.
  - `polyglot-engineer` back in the list: no red run seen. A case that was green with the old name listed now expects ask and deny, and the event above is refused; rest risk low, inferred.
- Mutation on the QR2-1 clause: no new run. QA of spec 0045 had run it with this very command (`docs/kanit/0045-qa-r2.md` line 14: `allow` again without the clause).
- The mutations on a unit's page entry, the Go mapping and the Vue design hint gave no result (`docs/kanit/0040-qa.md`, Mutations).

## Gate round 2

Head `a842e4e6d7f70175b53368d64c126ebb4823dc62`.

- AppSec (`docs/kanit/0040-appsec-r2.md`): PASS WITH FINDINGS. 0 MEDIUM or higher, 0 LOW, 8 INFO.
- QA (`docs/kanit/0040-qa-r2.md`): INCOMPLETE (UNPROVEN CRITERIA), no criterion failed. 0 MEDIUM or higher, 2 LOW, 2 INFO. Unproven: the CI result on this head (AC-12, still running when both reports were written) and the CEO's check (AC-13).
- AppSec also states: the delivery changes files under `harness/`, so accepted INFOs still count as open, and exception 1 of rule 4 asks for a report with no open finding. The merge into `main` therefore goes to the CEO.

All three folds below are accepted, for the next spec that opens the playbook. No code commit follows round 2 for them.

Fold: A40-09 (INFO) — `docs/kanit/0040-appsec-r2.md` — the Nuxt playbook sentence on what lands in the public page payload also names Pinia state. — AC-2

Fold: A40-10 = Q40-7 (INFO) — `docs/kanit/0040-appsec-r2.md`, `docs/kanit/0040-qa-r2.md` — the Rust playbook also names the file `rust-toolchain`, checks the toolchain file with `rustup toolchain list` before the first `cargo` call, and sets `RUSTUP_AUTO_INSTALL=0` if the installed version supports it. — AC-2

Fold: A40-11 (INFO) — `docs/kanit/0040-appsec-r2.md` — the Angular playbook says that `ng add` and `ng update` take an exact version and that step 5 still applies. — AC-2

## Internal audit

Round 1, head `a842e4e6d7f70175b53368d64c126ebb4823dc62` (`docs/kanit/0040-audit.md`). Verdict: pass, no code fix asked for. Open: 13 (0 MEDIUM or higher, 2 LOW, 11 INFO). Clean for the code, with two proofs outstanding then: AC-12 (CI on this head) and AC-13 (the CEO's check).

Fold: IA40-1 (INFO) — `docs/kanit/0040-audit.md` — both `check --fast` checkpoints of section 6 (after F3-T3 and after F4-T3) were missed, because the tests were postponed for machine load, and the removal went ahead without a suite run. What replaces them: the CI full run on `7f23f20` (green, as QA and AppSec report it) and the CI full run on the delivered head. Goes into the delivery record too. — spec section 6

Fold: IA40-2 (INFO) — `docs/kanit/0040-audit.md` — the next spec that opens `harness/test/guard.sh` replaces the retired stand-in unit name in its caller loops (23) by a live one. — AC-10

Fold: IA40-3 (INFO) — `docs/kanit/0040-audit.md` — the CEO's script searches the project configs in the home folder. It does not read the linked-project list, hides read errors and prints full paths. The CEO therefore compares its project count with the projects they know as linked. Only counts and codes go into the record. — AC-13

## Quality office

Round 1, head `a842e4e6d7f70175b53368d64c126ebb4823dc62` (`docs/kanit/0040-quality.md`). Verdict: pass. Open: 17 (0 MEDIUM or higher, 3 LOW, 14 INFO): 13 from the audit, 4 new. Result: open items; no criterion failed, AC-12 and AC-13 not fully proven then. No code commit follows for the folds below.

Fold: QO40-1 (LOW) — `docs/kanit/0040-quality.md` — the page card and drawing show the new units as ready without saying they are untried: fixed by the next spec that unlocks `site/index.html`; the page is not republished before that. — AC-7

Fold: QO40-2 (INFO) — `docs/kanit/0040-quality.md` — at the next README edit, the open list ("Henüz yapılmadı") also names the five new units as untried. — AC-7

Fold: QO40-3 (INFO) — `docs/kanit/0040-quality.md` — eval fail samples break more than one criterion, so a broken `excludes` pattern goes unnoticed: the next spec that opens the eval sets writes fail samples that break only the `excludes` line. — AC-4

Fold: QO40-4 (INFO) — `docs/kanit/0040-quality.md` — `cross-language-port.md` does not ask for the owner and licence of the source system. At the first port of a system that is not the CEO's own: LAWYER REQUIRED before the port is delivered. — AC-3

## Count

Open LOW: 3 (Q40-1, Q40-2, QO40-1), limit 3; one more goes to the CEO. No MEDIUM or higher.

## Delivery

Ruling: no gate runs again for a commit that holds only the reports and folds under `docs/kanit/` — they are the gates' own output, not their input — cost if wrong: one more gate round. CI must still be green on the head that holds that commit.

QA's INCOMPLETE is closed in writing:

- AC-12: by the CI result on `a842e4e` (PR 127), which must be completed with success. CI result recorded in the pull request.
- AC-13: open until `main`.

Signature check on 2026-12-24, as reported by the main session: `approval.js verify` printed APPROVED. The audit's own call, with the spec path only, printed NOT APPROVED; the audit read that as a call without the approvals folder and could not confirm it.

The merge into `main` needs the CEO's explicit approval (`docs/kanit/0040-audit.md`, section 8).
