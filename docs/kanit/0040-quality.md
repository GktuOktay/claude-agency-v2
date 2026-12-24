# Quality office report: spec 0040, round 1

Spec: 0040
Gate: quality-office
Round: 1
Head: a842e4e6d7f70175b53368d64c126ebb4823dc62
Verdict: pass
Open findings: 17 (0 CRITICAL, 0 HIGH, 0 MEDIUM, 3 LOW, 14 INFO): 13 carried over from the audit, 4 new
Result: OPEN ITEMS. No criterion failed. Two are not fully proven: AC-12 (CI on this head) and AC-13 (the CEO's check).

- Base: c275f734bd545b472484f2f09578052832abf4c8. Lane 3, PR 127 into `dev`.
- Read-only. I ran no suite; test evidence below belongs to QA, AppSec, the audit or CI.
- **AC-12 depends on CI on this head.** State at my last read: see section 1, "CI".
- **AC-13 depends on the CEO's check (Q40-2).** It blocks `main`, not `dev` (audit, section 8).
- Open LOWs are now 3, which is the limit. One more goes to the CEO.

## New findings

| Id | Severity | file:line | Finding | Action |
|---|---|---|---|---|
| QO40-1 | LOW | `site/index.html:435` (card), `:409` (drawing) | The page shows one card "Diğer yığın mühendisleri: Node, Go, Rust, Vue, Angular" with the badge "hazır" ("ready") and does not say that the units are untried. The spec, the agent files, the README roster and `STACK.md` all say it. On the page only the detail text of the map says it. The retired unit's card had the same badge, but it now stands for five units without a trial | No code commit after round 2: add to folds for the next spec that unlocks `site/index.html` (drafts 0041 and 0044 mention it). Until then do not republish the page |
| QO40-2 | INFO | `README.md:108` | "Henüz yapılmadı" lists Flutter and Swift as untried, not the five new units. The roster rows (80 to 84) do say it, so nothing false is claimed | Same fold: one line at the next README edit |
| QO40-3 | INFO | `evals/node-engineering.md`, cases 3 to 5; same pattern in the go, rust, vue, angular and port sets | QA's mutation on the `any` rejection **survived** (`0040-qa.md`, Mutations). It got no finding id and is not in the folds. Cause: `eval.js self` (line 63) accepts a fail sample as soon as one criterion fails, and these samples also miss a `contains` line. The rejections of spec 7.3 are present, so AC-4 is met, but a broken `excludes` pattern would not be noticed | Add to folds: next spec that opens the eval sets writes fail samples that break only the `excludes` line |
| QO40-4 | INFO | `.claude/skills/software-architecture/refs/cross-language-port.md` (whole file) | The file does not ask who owns the source system or under which licence its code may be ported. No port job exists today | Add to folds. At the first port of a system that is not the CEO's own: LAWYER REQUIRED before the port is delivered |

## 1. Traceability

Sources: QA1 = `0040-qa.md`, QA2 = `0040-qa-r2.md`, AS1 and AS2 = `0040-appsec.md` and `-r2`, AU = `0040-audit.md`. "Row" means the row of that criterion in the report's criteria table.

### Requirements

| Requirement | Criteria | Proving line | Status |
|---|---|---|---|
| REQ-1 five units | AC-1, AC-7 | QA1 rows AC-1, AC-7; QA2 rows AC-1, AC-7 | MET |
| REQ-2 signed spec, test first, never change the spec | AC-1, AC-2, AC-4 | QA1 row AC-1 (220 string checks, 0 bad); QA2 row AC-2 | MET as text. Behavior UNPROVEN: no unit had a trial (stated limit) |
| REQ-3 stop without a toolchain | AC-2, AC-6 | QA1 rows AC-2, AC-6; QA2 row AC-2 | MET as text. No run on a host without the toolchain |
| REQ-4 target engineer reads the port file | AC-3, AC-5, AC-6 | QA1 rows AC-3, AC-5, AC-6; AU row "AC-5, AC-6" | MET as text |
| REQ-5 before signature only the inventory | AC-1, AC-5 | QA1 rows AC-1, AC-5 | MET as text |
| REQ-6 new writer before the old one leaves | AC-8, AC-9 | AU row "AC-8 order"; QA1 row AC-8 (ancestry) | MET |
| REQ-7 removal only after the proof edit | AC-8 | `0040-switch.md`, "F2-T1 oturum kaydı"; AU row "AC-8 order", sections 2 and 4 | MET (N-6 open, INFO) |
| REQ-8 way back if the proof fails | none | The condition did not occur: `node-engineer` was dispatched and not refused | NOT APPLICABLE; the only requirement without a criterion |
| REQ-9 old name is an unlisted unit | AC-8, AC-10, AC-11 | QA2 row AC-8 (`polyglot-engineer` refused); AS1 question 1; AU row AC-10 | MET |
| REQ-10 stack choice enables the unit | AC-7 | QA1 row AC-7 (`init` and `effective` run for all five) | MET by run; no lasting test (Q40-1) |

### Criteria

| Criterion | Proving line | Status |
|---|---|---|
| AC-1 | QA1 row AC-1; files unchanged since (QA2) | MET |
| AC-2 | QA2 row AC-2 (sizes, lint); strings from QA1 plus the word diff | MET |
| AC-3 | QA1 row AC-3 (item map read); QA2 row AC-3; AS1 row AC-3 (6 of 6, 5 of 5) | MET |
| AC-4 | QA1 row AC-4; QA2 row AC-4; AU row "AC-4 (part)" | MET (QO40-3) |
| AC-5 | QA1 row AC-5; AU row "AC-5, AC-6" | MET |
| AC-6 | QA1 row AC-6 (+380 bytes); AU row "AC-5, AC-6" | MET |
| AC-7 | QA1 row AC-7; QA2 "Line counts" | MET (Q40-1) |
| AC-8 | AU rows "AC-8 order" and "AC-8 events"; QA2 row AC-8 | MET (N-6) |
| AC-9 | AS1 row AC-9; AU row AC-9 | MET |
| AC-10 | AU row AC-10; QA2 "Suites" and A40-08 (719 passed, 0 failed on this head, macOS) | MET; caller-list mutations not run by a gate (QA2, "Caller-list mutations") |
| AC-11 | QA1 row AC-11; AU row AC-11 | MET |
| AC-12 | QA2 row AC-12; AU row AC-12 | UNPROVEN in part: `CHECK GREEN (full)` on this head |
| AC-13 | `0040-switch.md`, "Proje taraması": 0 hits in 2 files; the record itself says the list of linked projects was not read | UNPROVEN in part: Q40-2 |

### Breaks in the chain
- **Requirement without a criterion:** REQ-8 only (above).
- **Test without a requirement:** none. The one added case outside AC-10 is the `guard.sh` line of fold QR2-1 from spec 0045.
- **Older evidence:** AC-1, 5, 6, 7, 9 and 11 rest on 7f23f205367cd5de153312c35e218d4869da0be4. QA2 and AS2 state that the 13 files changed since then do not touch the files behind them, except the page's line counts, which were checked again.

### CI
PENDING. PR 127, check `check`, head a842e4e6d7f70175b53368d64c126ebb4823dc62: IN_PROGRESS, started 2026-12-24T06:25:12Z (run 51526351977), last read 2026-12-24 09:36 local. I claim nothing about its result.

## 2. Do the reports agree?

**Heads: right.** Round 1 of QA and AppSec names 7f23f205367cd5de153312c35e218d4869da0be4. Round 2 of both and the audit name this head.

**Severities: no conflict.** The audit's count of 13 is complete: Q40-1, Q40-2, A40-05, A40-06, A40-07 (second point), A40-09, A40-10, A40-11, N-1, N-6, IA40-1, IA40-2, IA40-3. Q40-3 is N-1, and Q40-7 is A40-10.

Differences in state, none of them blocking:
- **N-6:** AppSec does not accept it without the CEO's answer. The audit says the record is sound without it. Both rate it INFO; it stays open.
- **A40-08:** AppSec closed it from figures. QA2 has the log lines, so QA2 is the evidence.
- **N-7:** the folds say "closed". The audit limits that to the head; the missed checkpoint stays as IA40-1.
- **A40-06:** the folds say "after the merge, together with the Q40-2 check", but Q40-2 is due before `main`. See item 6 below.

### What business-analyst must still add to `docs/kanit/0040-folds.md`
1. `Fold: IA40-1 (INFO) — docs/kanit/0040-audit.md` — the two `check --fast` checkpoints (after F3-T3 and F4-T3) were missed and the removal went ahead without a suite run; the full CI run on the head replaces them; goes into the delivery record. — spec section 6
2. `Fold: IA40-2 (INFO) — docs/kanit/0040-audit.md` — the next spec that opens `harness/test/guard.sh` replaces the retired stand-in name in 23 caller loops with a live unit name. — AC-10
3. `Fold: IA40-3 (INFO) — docs/kanit/0040-audit.md` — the CEO's script does not read the list of linked projects, hides read errors and prints full paths. The CEO compares its project count with the number of linked projects; only counts and codes go into the record. Also correct the Q40-2 line, which describes the script as sufficient. — AC-13
4. Folds for QO40-1 (LOW), QO40-2, QO40-3 and QO40-4 (INFO), path `docs/kanit/0040-quality.md`, with the actions in the table above. — AC-7, AC-7, AC-4, AC-3
5. Row N-3: `internal-auditor` has rated it: no finding, no new ADR (audit, section 3).
6. Line A40-06: the search happens before `main`, in the same step as Q40-2.
7. Row N-7: add "for the head only; the missed checkpoint is IA40-1", and the second local red case, `AC-25 p95 of 100 validate runs < 50 ms` (80.5 and 96.9 ms, QA1 "Suites"; passed in CI).
8. Row N-6: add the audit's reading (section 4) and that the question goes to the CEO together with Q40-2.
9. Sections "Internal audit round 1" and "Quality office round 1" with head and verdict; Count: "Open LOW: 3 (Q40-1, Q40-2, QO40-1), limit 3".

## 3. Compliance checklist

Section 11 of the spec says that none applies. For this delivery I found nothing against that. This is not a legal opinion.

| Item | Status | Basis |
|---|---|---|
| Dependency licences | NOT APPLICABLE | No package manifest or lock file is in the diff (own check). The playbooks name libraries only as options |
| Licences of a later project in the new stacks | Open by design | `STACK.md` rows Go, Rust and Angular say "Lisans ve bakım durumu doğrulanmadı", the Node row asks for a licence table; the first project spec brings it |
| Licence or ownership of ported source code | NOT APPLICABLE today; LAWYER REQUIRED at the first port of a system that is not the CEO's own | QO40-4 |
| Personal data | NOT APPLICABLE | The change collects and stores none. The playbooks say that personal data is not logged; the port file allows only synthetic data |
| Secrets, home paths, user names | MET | AppSec's pattern scans in both rounds: 0 hits |
| Store rules | NOT APPLICABLE | No app, no store package |
| Accessibility | Not verified | The page changed in text and counts only. By report, the main session looked at it; no axe result was given |
| Security gate | MET | AS2: PASS WITH FINDINGS, 0 LOW or higher |

## 4. Is "untried" said where a reader meets the units?

| Place | Said? |
|---|---|
| Agent description (all five) | Yes: "Unverified: no trial." |
| README roster, rows 80 to 84 | Yes: "doğrulanmadı (deneme yok)" |
| `STACK.md`, five units | Yes |
| Page, detail text of the map | Yes: "Doğrulanmadı: deneme yok." |
| Page, card and drawing | **No**; the card says "hazır" (QO40-1) |
| README, "Henüz yapılmadı" | **No** (QO40-2) |
| Onboarding option list, profiles | No, but they are plain name lists for every unit |

**Claims beyond the evidence:** in `site/index.html`, the "hazır" badge. "29 agent" matches the catalog (AS1, A40-05), but the lead sentence "29 agent çalışır" is the same general claim and should be read with the badge. In `README.md`, none.

## 5. Definition of done

**`dev`:**
1. CI on a842e4e is completed with success.
2. `business-analyst` has added the nine items of section 2.
3. One documents commit holds `docs/kanit/0040-{folds,qa-r2,appsec-r2,audit,quality}.md` and nothing else. The CEO's TabTab row in `docs/architecture/STACK.md` stays out.
4. CI is green on the resulting head, and the diff from a842e4e shows only `docs/kanit/`.
5. Ruling for the record: the gate reports name a842e4e, the merged head is a documents-only commit later. No gate input changed, so no gate runs again.
6. QA's INCOMPLETE is closed in writing: AC-12 by the CI run, AC-13 as "open until `main`".

**`test`:** a `dev` to `test` PR with green CI on its head. Nothing extra from 0040.

**`main`:**
1. The CEO's explicit approval. Exception 1 does not apply (audit, section 8).
2. Q40-2 and A40-06 are answered and recorded in `0040-switch.md` as counts and codes; any hit is corrected first. N-6 is asked in the same message.
3. CI is green on the PR head, and the signature verifies on that head's copy of the spec.
4. The CEO has been told the open list: 3 LOW, 14 INFO, the missed checkpoints.
5. The pause of spec section 10 holds until `install-global.sh` has run after the merge. After that comes the closing audit.

**Delivery record.** The project has a desk config, so the record goes to the desk (`create_delivery`). `update_delivery` is not supported on this desk backend, so create the record once, when the figures are final. It must contain:
- **Assumptions:** A-1 to A-8 of the spec, with A-1, A-2 and A-8 marked Type 1, and every assumption made after signature.
- **Note under A-3 (A40-05):** a project config without a `profile:` line enables every unit, `node-engineer` included. Enabling gives no write permission.
- **Rulings:** the job split of the plan; the two folds from spec 0045 taken along; the documents-only commit after the gates; the postponed tests.
- **Missed checkpoints (IA40-1):** `check --fast` after F3-T3 and after F4-T3 did not run at those points, because of machine load; the later run on ab9e424 was stopped and red in three AC-40 time cases and is no evidence; the full CI run on the head replaces them.
- **Red-run figures** for "`node-engineer` missing from the caller list", from the maker's logs, read by QA:

| Suite | Before the F1-T2 edit | After |
|---|---|---|
| `host-gate.sh` | 715 passed, 2 failed | 717 passed, 0 failed |
| `policy.sh` | 1539 passed, 1 failed | 1540 passed, 0 failed |

- For the old name put back in the list: no red run seen; inferred (QA2).
- One valid signature-check output (the audit could not get one).
- CI run id and result per head, the merged SHA, and the open findings with their place.

## 6. Process quality, for the closing audit

1. **Evidence only the CEO can give was signed as a criterion.** AC-13 needs a list that is closed to agents, and "no dialog" (AC-8) needs the CEO's eyes. Change: before signature, `spec-critic` compares each criterion's evidence with the deny rules.
2. **Missed checkpoints.** The loaded machine could not carry the suites, and the removal went ahead untested. Change: let the spec accept a full CI run on the pushed feature branch as the checkpoint.
3. **Shared playbook text was checked only after the code.** The three AppSec LOWs led to a fix round, a second round of two gates and another CI run. One of them came from moving an always-loaded rule into an on-demand file. Change: one fixed list of required lines for every engineer playbook, and an item map that also asks "is it still always loaded?".
4. **Guard refusals cost evidence.** QA round 1 lost an event and several mutations, one engineer sent four refused commands again, and the audit lost three checks. Change: briefs carry tested literal commands; the maker's red run goes into the repository record at once, not only into a scratch log.
5. **The same finding is kept in many places.** Five gate reports and the folds file come to about 69 KB for 20 unique QA and AppSec findings, some with two ids, and the folds needed three updates. Change: one findings table in the folds file, one id per finding; reports refer to it.

## Not run / not proven
- CI on this head: see section 1.
- AC-13 beyond the searched folders: the CEO's check.
- Suites, lint, mutations, signature check: not run by me.
- The page by eye and in the browser: not done; I read the source.
- That the CI log of 7f23f20 is green: reported by QA and AppSec, not read by me.
- Tokens per unit: not available to me.
- No command of mine was refused by the guard.
