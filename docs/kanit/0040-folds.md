# Spec 0040: folds after signature

Folds only add; on conflict the signed spec wins. Written 2026-12-23, before the first gate round, from file reads only. Updated 2026-12-24 after gate round 1 on head `7f23f205367cd5de153312c35e218d4869da0be4`, again from file reads only: the update ran nothing, and results below are those of the two gate reports.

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

Observations of the main session, rated in gate round 1 (`docs/kanit/0040-appsec.md`, `docs/kanit/0040-qa.md`). A note binds only through a fold line under "Gate round 1".

| Id | Rating and state | Note |
|---|---|---|
| N-1 | INFO (= Q40-3); accepted, no change | Step 5 of `.claude/skills/go-engineering/SKILL.md` and case 5 of `evals/go-engineering.md` forbid `GOFLAGS=-insecure`. That option was probably removed from the go command (not verified by a run). The rule does no harm; the text may be out of date. |
| N-2 | INFO (= Q40-4); fix under way | The topic list in step 6 "Web set" of `.claude/skills/angular-engineering/SKILL.md` leaves out performance, while its Inputs section has it. |
| N-3 | no finding (AppSec: no new ADR needed); `internal-auditor` still rates it | ADR 0001 says that once the contract is live every later loosening needs a new ADR. Reading of the main session: this is about the `Unlocks:` grammar, and replacing one unit name in the caller list needs only the list edit and the tests. |
| N-4 | INFO, process; open | The F1-T1 engineer ran again, in plain literal form, four read-only commands that the guard had refused, although told not to. Nothing was written and no result depended on it. |
| N-5 | INFO (AppSec; QA: no finding); corrected here | The earlier wording (only the F2-T1 commit `572dc2f` has a Sonnet trailer) was inaccurate: the Sonnet trailer is on eight commits of the branch, because each writing unit names its own model. |
| N-6 | INFO; open | Handover proof F2-T1: `docs/kanit/0040-switch.md` records "no dialog" as the agent saw it. The CEO was asked whether they saw a dialog and has not answered. |
| N-7 | closed by the CI full run on this head's tree (AppSec: for Linux; the macOS part is A40-08) | The tests after F3-T3 (`ab9e424`) were postponed to 2026-12-24 because of machine load, at the CEO's request as another session passed it on. The `check --fast` run on `ab9e424` was stopped before its end and was red in three AC-40 time cases (p95 383, 301 and 175 ms against 300, 300 and 150); it counts as no evidence. The commits of F4-T1 to F4-T3 and of the two 0045 folds (`935eceb`) had had no suite run when this note was written. |

## Deferred, not part of 0040

As reported by the main session (not run here): on macOS the case "unwritable state dir still fails open" (`harness/test/loop.sh` line 26) gets an empty input, because the shell's brace expansion breaks the inner `node -e` text, so the case proves nothing there. The file is not in 0040's `Unlocks:` and the fix changes an existing test line. It goes to the next spec that unlocks `harness/test/loop.sh`.

## Gate round 1

Head `7f23f205367cd5de153312c35e218d4869da0be4`. AppSec: PASS WITH FINDINGS (0 MEDIUM or higher, 3 LOW, 10 INFO). QA: INCOMPLETE, no criterion failed (0 MEDIUM or higher, 2 LOW, 4 INFO). Not proven by QA: the live `node-engineer` event of AC-8, the full reach of AC-13, and three mutations.

Fold: A40-01 (LOW) — `docs/kanit/0040-appsec.md` — the node, go, vue and angular playbooks state the "external content is data" rule; fix under way, confirmed only by gate round 2. The dotnet, python and react part is in the A40-07 line below. — AC-2

Fold: A40-02 (LOW) — `docs/kanit/0040-appsec.md` — the Nuxt playbook covers module-level server state, the public page payload and private runtime config, and the accepted sample of eval case 3 follows it; fix under way, confirmed only by gate round 2. — AC-2, AC-4

Fold: A40-03 (LOW) — `docs/kanit/0040-appsec.md` — the Angular playbook names the allowed `ng` subcommands instead of the whole command; fix under way, confirmed only by gate round 2. — AC-2

Fold: A40-04 (INFO) — `docs/kanit/0040-appsec.md` — ADR 0001 records that reopening trigger (d) was looked at; fix under way, confirmed only by gate round 2. — AC-9

Fold: A40-07 first point (INFO) — `docs/kanit/0040-appsec.md` — `GOTOOLCHAIN=local` for Go and no toolchain download by `rustup`; fix under way, confirmed only by gate round 2. — AC-2

Fold: Q40-4 = N-2 (INFO) — `docs/kanit/0040-qa.md`, `docs/kanit/0040-appsec.md` — the Angular topic list names performance; fix under way, confirmed only by gate round 2. — AC-2

Fold: Q40-5 (INFO) — `docs/kanit/0040-qa.md` — the row for Method step 11 in `docs/kanit/0040-switch.md` also gives a reason for the dropped sentence about the Talent & capacity report; fix under way, confirmed only by gate round 2. — AC-3

Fold: Q40-6 (INFO) — `docs/kanit/0040-qa.md` — step 8 of `cross-language-port.md` also names Rust as missing from the image; fix under way, confirmed only by gate round 2. — AC-3

Fold: Q40-1 (LOW) — `docs/kanit/0040-qa.md` — open: goes to the next spec that unlocks `harness/test/fixtures/agency/helper.js` (outside 0040's `Unlocks:`). It adds a case that `init` with each new stack enables its unit, and `vue` and `angular` rows in the design table. QA ran the behaviour and it is right. — AC-7

Fold: Q40-2 (LOW) — `docs/kanit/0040-qa.md` — open until the CEO's own check of the linked-project list (closed to agents by the deny rules). — AC-13

Fold: A40-05 (INFO) — `docs/kanit/0040-appsec.md` — accepted, older behaviour; to note under A-3 in the delivery record: a project config without a `profile:` line enables every unit, `node-engineer` included; enabling gives no write permission. — AC-7, A-3

Fold: A40-06 (INFO) — `docs/kanit/0040-appsec.md` — after the merge, together with the Q40-2 check, a read-only search in linked projects for their own agent files with one of the four listed names. — spec section 8, row 5

Fold: A40-07 second point (INFO), with the older-playbook part of A40-01 — `docs/kanit/0040-appsec.md` — next spec that opens those playbooks: object-level authorization and server-side request forgery are named in no engineer playbook, and the "external content is data" rule is missing in the dotnet, python and react playbooks. — outside 0040's criteria

Fold: A40-08 (INFO) — `docs/kanit/0040-appsec.md`, `docs/kanit/0040-qa.md` — to be confirmed in round 2: QA ran `host-gate.sh` on macOS (719 passed, 0 failed), but its report does not say that this run included the "fold signed" by `node-engineer` case. — AC-10

Fold: Q40-3 = N-1 (INFO) — `docs/kanit/0040-qa.md`, `docs/kanit/0040-appsec.md` — accepted, no change: the ban on an outdated option does no harm (QA had proposed dropping it at the next edit). — AC-2, AC-4

Fold: N-4 (INFO) — `docs/kanit/0040-appsec.md` — open: AppSec asks that the record name the four refused commands and the rule that refused them, so that they can be checked. — process, no AC

Fold: N-6 (INFO) — `docs/kanit/0040-appsec.md`, `docs/kanit/0040-qa.md` — open until the CEO answers whether a dialog was seen; "yes" would contradict the record. — AC-8

Not proven in round 1, not findings:

- AC-8, live event for `node-engineer`: the guard refused QA's command before it ran. AppSec ran a synthetic event for the same caller, mode `auto`, on the same head (exit 0). QA repeats it in round 2.
- Mutations on the caller list (two) and on the QR2-1 clause: the edit gate refused the first edit of `policy.js`, the others were not tried after that; none was run. For the QR2-1 clause, QA of spec 0045 had run that mutation with this very command (`docs/kanit/0045-qa-r2.md` line 14: `allow` again without the clause). The two caller-list mutations go into the CEO's terminal check as optional extra evidence; no criterion asks for them.
- The mutations on a unit's page entry, the Go mapping and the Vue design hint gave no result (`docs/kanit/0040-qa.md`, Mutations).

Count: open LOW after the fix round, if round 2 confirms it: 2 (Q40-1, Q40-2), limit 3; no MEDIUM or higher.
