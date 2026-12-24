# Quality office report: spec 0041, round 1

```
Spec: 0041
Gate: quality-office
Round: 1
Head: 482a18df6957f1343e2162bf30b9e4db73eaa0ed
Verdict: pass
Open findings: 22 (0 CRITICAL, 0 HIGH, 0 MEDIUM, 4 LOW, 18 INFO): 17 carried over, 5 new (INFO)
Result: OPEN ITEMS. No criterion failed. AC-13 is UNPROVEN, AC-14 is UNPROVEN in part, one item is LAWYER REQUIRED.
```

- Base: 57d4352 (`origin/dev`, local ref, not fetched). Lane 3, PR 130 (draft) into `dev`.
- Gate round 2 ran on 5a6bb968712093f6dbfba0b8baafb2333a38f2aa, the internal audit on 402a9dbb8ff051e66ed8fedd5543c71da61fe5c5. `git diff --stat 5a6bb96 HEAD` shows four files, all under `docs/kanit/`, so code, rule, eval and page inputs are unchanged (own check).
- Read-only. I ran no suite, lint or eval. Test evidence below belongs to QA, AppSec or the audit.
- CI: run 51542822923 on 5a6bb96 was `in_progress` at 2026-12-24 11:21 (+03). Head 482a18d is not on the PR. No head has a finished green run.
- **New findings need no commit on code.** None blocks `dev` or `main`.

## New findings

| Id | Severity | Where | Finding | Action | Blocks |
|---|---|---|---|---|---|
| QO41-1 | INFO | `docs/kanit/0041-folds.md`; `specs/draft/0044-ui-and-assets.md` AC-6 | The open items have no working carrier. Folds say "a later spec" and name no owner. IA41-2 says draft 0044 can carry PREP-1, PREP-2 and A41-07, but its AC-6 allows "no other change" to `standards-index.md` as drafted. `release-steps.md` has no carrier at all | Before 0044 is signed, `business-analyst` adds PREP-1, PREP-2, A41-07 (and Q41-4, if 0044 changes the routing rows) to its text, or the delivery record names another quick spec. A quick spec for `release-steps.md` before the first release package with a server build | nothing |
| QO41-2 | INFO | spec REQ-2, REQ-3; `routing.md:9` | REQ-3 has no criterion (the delivered-text side is Q41-4). REQ-2 is only partly tied: the four triggers are in the agent description (AC-4), but "otherwise it shall not" is in no delivered text, and the order (design note before gates, review before QA) is only in the unit's playbook, which the main session does not load | Carry with Q41-4 into the next spec that opens `routing.md` | nothing |
| QO41-3 | INFO | `site/index.html:409`, `:435` | The card of the five units still has the badge "hazır" and the drawing keeps the "ready" colour, next to the text that says they are untried. Also, `README.md` row 79 (`database-engineer`) lacks the "doğrulanmadı (deneme yok)" mark that the rows of the five units carry. See section 4 | Next spec that opens the page: a "denenmedi" badge instead of "hazır" on this card, and one look by eye at desktop and 375 px in both themes; add the mark to row 79 at the next README edit | nothing |
| QO41-4 | INFO | data, cache and server references | The new rules set no retention period for logs and do not speak of where off-server backups may be stored or of the status of the list of erased ids (A41-12 fold) | Lawyer question in section 3, before the first project that stores personal data uses these rules | nothing |
| QO41-5 | INFO | scratchpad | The audit report, this report and the AC-13 script exist only in the session scratchpad; the script also points at the tree there. A reboot or cleanup loses them | Commit the two reports on the `docs/` branch soon; run AC-13 while the tree exists, or change the path `R` in the script to another checkout of the same head | nothing |

## 1. Traceability

Sources: QA1 and QA2 = `0041-qa.md` rounds 1 and 2; AS1 and AS2 = `0041-appsec.md` rounds 1 and 2; TR = `0041-trials.md`; AU = the audit report. "Row" is the row of that criterion in the report's criteria table.

### Requirement to criterion

| Requirement | Criteria | Proving line | State |
|---|---|---|---|
| REQ-1 unit and rules | AC-1, 2, 4, 5, 6, 8 | QA2 rows AC-1, 2, 5, 6; QA1 rows AC-4, 8; AU rows AC-2, 4, 8 | MET |
| REQ-2 when the unit is called | AC-4, AC-7 (partial) | QA1 rows AC-4, AC-7 | MET as text for the triggers; the rest has no criterion (QO41-2) |
| REQ-3 fallback where the unit is off | none | none | NO CRITERION, UNPROVEN as behaviour; no delivered text (Q41-4) |
| REQ-4 refuse ORM and code | AC-4, AC-12 | QA1 row AC-4; TR data-engineering case 3 | MET |
| REQ-5 changed release voids approval | AC-2, AC-12 | QA2 row AC-2; TR devops-sre case 4 | MET as text; no real release (A41-08, A41-09) |
| REQ-6 never sign or infer approval | AC-1, AC-2 | QA1 row AC-1 (REQ-6 sentence), REL-4 by QA2 row AC-2 | MET as text; no eval case |
| REQ-7 0039 rules hold; no departure | AC-1, AC-6 | QA2 rows AC-1, AC-6; AU row AC-6 | MET |
| REQ-8 no production database, data or key | AC-2, AC-4 | AS1 threat rows (tools: no Bash, no web); QA1 row AC-4 | MET; the unit cannot connect. Reading a local dump or key file is forbidden by text only (AS1); A41-07 |

### Criterion to evidence

| Criterion | Proving line | State |
|---|---|---|
| AC-1, AC-2, AC-3 | QA2 rows AC-1, AC-2, AC-3; AU rows AC-1, AC-2 | MET |
| AC-4 | QA1 row AC-4 (input unchanged, QA2); AU row AC-4 | MET |
| AC-5 | QA2 row AC-5 and 7.4 table, all `same` | MET |
| AC-6 | QA2 row AC-6; AU row AC-6 | MET |
| AC-7 | QA1 row AC-7 (+136 bytes of 140) | MET |
| AC-8 | QA1 row AC-8 (`init`, `effective` run) | MET; no lasting test for a missing profile line or README row (Q41-6) |
| AC-9, AC-10 | QA2 rows AC-9, AC-10 | MET |
| AC-11 | QA2 row AC-11; AU answer 2: three `EVAL SET OK` lines (4, 8, 4 cases) on 402a9db | MET |
| AC-12 | TR: 6 of 6, round 2 5 of 5; AU row AC-12 (outputs graded again) | MET; fresh agents with one file each is the main session's statement, and no control run was made |
| AC-13 | none | **UNPROVEN** (CEO's terminal; script not run) |
| AC-14 | path list: own check below; lint and `site-data.js --check`: QA2, AU | **UNPROVEN in part**: diff against `main`, `CHECK GREEN (full)` |

### Breaks in the chain
- **Requirement without a criterion:** REQ-3; part of REQ-2.
- **Criterion without evidence:** AC-13; part of AC-14.
- **Test without a requirement:** none. No file under `harness/test/` is in the diff. The two added eval criteria (Q41-5) belong to AC-11 and have a fold.
- **Older evidence:** none that matters. Reports name 5a6bb96 or 402a9db; later commits change only `docs/kanit/`, covered by the first ruling in the folds file. The audit ran before 482a18d; its one MEDIUM is re-checked in section 2.
- **Folds traced:** every gate finding has a line with id and report path. PREP-1 to 3, F1T2-1, F2T2-1 and F2T3-1 come from preparation or maker reports, and the file says so. QO40-1, QO40-2 and PREP-3 are done (QA1, "Folds tested").

## 2. IA41-1: closed on this head

`git -c core.quotePath=true diff --raw --no-renames origin/dev...HEAD` lists 34 paths: 26 code, config and page paths, and these eight:

| Status | Path | In the closed list |
|---|---|---|
| A | `docs/kanit/0041-appsec.md` | yes, F3-T1 |
| A | `docs/kanit/0041-folds.md` | yes, F3-T1 |
| A | `docs/kanit/0041-gates-r1.md` | yes, F3-T1 |
| A | `docs/kanit/0041-notes.md` | yes, F3-T1 |
| A | `docs/kanit/0041-qa.md` | yes, F3-T1 |
| A | `docs/kanit/0041-trials.md` | yes, F3-T1 |
| A | `plans/0041-plan.md` | yes, F3-T1 |
| A | `specs/active/0041-data-and-release.md` | the spec |

No `-r2` file remains, and both round 2 texts stand at the end of the two signed report files. **IA41-1 is closed.** `0041-audit.md` and `0041-quality.md` must stay out of this PR. No `teslim` file is needed: the project has a desk config.

## 3. Compliance checklist

Spec section 11: "`KVKK`: lawyer, through `quality-compliance`". The delivery is text and catalog; it collects, stores and sends no personal data. This is not a legal opinion.

| Item | Status | Basis |
|---|---|---|
| Personal data processed by this delivery | NOT APPLICABLE | Rules, agent and catalog text only; trials and examples hold no real data |
| Erasure and copies, as the new rules say it | MET as text | DBC-7 (purge rule, erasure reaches copies, duties: lawyer); `check DBS-4` (delete is a versioned event); CQ-2 (cache key removed after commit) |
| Backups, as the new rules say it | MET as text | DBS-3 (encrypted, away from the server, key apart, CEO runs the drill, agents get only time and row counts); `check DBS-3` (written backup lifetime, later erasures applied again after a restore); A41-12 fold (erasure list outside the restored database, ids only) |
| Logs and traces | MET as text, with a gap | DBC-8 and CQ-4 (no personal data or secret in logs or keys); DBI-5 (literals removed from plans); SRV-5 (logs rotate, no period set: QO41-4) |
| Test data | MET as text | DBI-5, DBI-8, playbook: synthetic or no production data |
| Legal sufficiency of the above | **LAWYER REQUIRED** | Question below. Due before the first project with personal data relies on these rules |
| Dependency licences | NOT APPLICABLE | No manifest or lock file in the diff; no product adopted |
| Licences of products the rules name (Redis, Kafka, Elasticsearch, ClickHouse, pgvector and others) | Not verified | Named as options only. A product not in `STACK.md` goes to the board (SRV-1, CQ-1); the board record must state the licence |
| Cited sources (S1 to S11, S17, S18) | Links only; terms of use not verified | Each rule file lists URLs; notes section 4 records them as confirmed on 2026-12-20. I opened no page, so I did not compare wording for copied text. `release-steps.md` cites none |
| Secrets, home paths, user names | MET | AppSec pattern searches, both rounds |
| Store rules | NOT APPLICABLE | No app, no store package |
| Accessibility of the changed page lines | Not verified | Section 4; no axe result, no record of a look by eye |
| Security gate | MET | AS2: PASS WITH FINDINGS, no MEDIUM or higher open |

**Question for the lawyer.** For a project that stores personal data under `KVKK`: is it enough that backups are not edited, expire after a written lifetime, and that later erasures are applied again before a restored copy is used? What lifetime and what log retention period apply? May an id list of erased persons be kept for this? Does storing off-server backups with an outside provider need anything further (place, contract, notice)?

## 4. Human-facing text and the changed page lines

| Place | Says "untried"? |
|---|---|
| Agent description of `database-engineer` | yes, "Unverified: no trial." |
| README roster row 79 | no; unlike the rows of the five units, it has no "doğrulanmadı" mark (QO41-3) |
| README "Henüz yapılmadı", line 110 | yes, five units and `database-engineer` (QO40-2 done) |
| Page, drawing (line 409) | yes, "denenmedi" |
| Page, card (line 435) | yes, "doğrulanmadı: deneme yok", with the badge "hazır" |
| Page, map detail of `database-engineer` | yes, "Doğrulanmadı: deneme yok." |

- **Is "hazır" misleading?** QO40-1 asked that the page say the units are untried "instead of showing them only as ready". The text now does, so QO40-1 is done. The badge can still mislead a reader who scans badges only: "hazır" there means built, and I found no line on the card that says so. Recorded as QO41-3, not as a failed fold.
- "30 agent" matches the catalog (QA1: 30 units). `database-engineer` has no card or drawing entry of its own, only the map (F2T3-1).
- The README claim for the unit's write area ("yalnız `docs/data/`") is an instruction, not a technical limit (A41-02, AS1).
- **Accessibility:** the status is carried by text, not only by colour. The drawing's `aria-label` does not mention it; the card list serves as the text equivalent. The changed drawing line is 10.5 px, under the 11 px of the house visual standard; this size is used by the other cards too and was not introduced here. Fit inside the box, both themes and 375 px: not verified.

## 5. Open items and the delivery record

### Open

| Item | Severity | Owner | Place |
|---|---|---|---|
| PREP-1, PREP-2 | LOW | none named; needs one (QO41-1) | folds: "a later spec" |
| Q41-4 | LOW | none named | folds: next spec that opens `routing.md` |
| A41-08 | LOW | **CEO** (fourth open LOW) | folds, gate round 2 |
| A41-07 | INFO | none named | folds: later spec |
| A41-09 to A41-13 | INFO | none named; A41-09 has a place (next spec opening `release-steps.md`) | folds |
| Q41-6, Q41-7 | INFO | Q41-7 waits for a decision | folds |
| Q41-8 | INFO | main session | repeat AC-14 once 0040 is on `main` |
| IA41-2 to IA41-5 | INFO | none named | **audit report only**, not in the folds file; the delivery record must carry them |
| QO41-1 to QO41-5 | INFO | main session | this report |

Q41-9 and Q41-10 are the same as A41-08 and A41-11 and are not counted twice. Four LOWs are one over the limit, so the CEO decides. I support AU's recommendation: accept them, on the condition that no release package with a server build is prepared until `release-steps.md` is corrected.

### The delivery record must contain
Create it once, when figures are final (`create_delivery`; backend `tabtab`, `update_delivery` is not supported).
- **Assumptions:** A-1 (Type 1: the CEO deploys), A-2 (Type 3: unit on only in `audit-heavy`, `starting value` numbers unmeasured), A-3 (source changes go to a fold).
- **Rulings:** R-1 to R-4 of the spec; the two in the folds file (a documents-only commit does not void the round 2 reports; round 2 texts stand in the two signed files).
- **Note:** a project config without `profile:` enables every unit, `database-engineer` included (F2T2-1).
- **Missed or unusual steps:**
  - no separate architect step (R-2), a departure from the Lane 3 order;
  - plan committed just after the first packet; F1-T2 has two commits; notes not updated after d90af44 (IA41-4); list any red runs of the maker or say there is no record;
  - plan names `opus` for QA and quality-office against their frontmatter; this quality run was on Sonnet (IA41-3);
  - CI run 51541572403 on 32b5583 cancelled by a later push;
  - documents commits after the gates (402a9db, 482a18d); the first broke AC-14 until the second (IA41-1);
  - PR 130 opened as a draft before 0040 was on `main`;
  - guard refusals: one in each QA round, three in AppSec round 1; no printed `EVAL SET OK` from QA round 2;
  - AC-13 open until the CEO's run.
- **Limits:** instruction text, not enforcement; unit untried; trials had the project context and no control; no PostgreSQL trial.
- **CI:** run id and result for every head, at least 51542822923 (5a6bb96) and the run of the final head.
- **SHAs:** PR head at each gate and the merged SHA (none yet).
- **Open findings** with their place, and the AC-13 output line.

## 6. Order of the remaining steps

### What must happen before `dev`, `test` and `main`?

```mermaid
flowchart LR
  A[Folds if any, one push] --> B[CI green on final head]
  B --> C[dev]
  C --> D[test]
  D --> E[0040 on main, AC-13, AC-14]
  E --> F{{CEO approves main}}
  F --> G[install-global, closing]
```
Description: six steps in one line; the CEO gate is the hexagon. Text equivalent: the lists below.

**`dev`**
1. Put any further `docs/kanit/` text of this PR into one commit, then push once (a push cancels a running check).
2. `CHECK GREEN (full)` with conclusion success on that head; the diff from 5a6bb96 shows only `docs/kanit/`.
3. PR out of draft, merge.

**`test`:** `dev` to `test` PR with green CI.

**`main`**
1. 0040 is on `main` first (it is not in the local `origin/main` ref, not fetched).
2. AC-14: the raw diff `main...HEAD` lists only the spec's paths.
3. AC-13: the CEO runs `sh /private/tmp/claude-501/s/590573289285/scratchpad/ac13-0041.sh`; expected last line `SONUC: tam kurulum 6/6, cekirdek kurulum 4/4`. By reading, the script writes only into a new temporary folder and deletes nothing. I did not run it.
4. CI green on the PR head; the signature verifies on that head's copy of the spec.
5. CEO's explicit approval. Exception 1 does not apply (`harness/` changes, open AppSec findings, reports do not name the merged head). He is told the open list, the REL-5 wording and the instruction-only write limit (AU answer 7).

**After `main`**
1. The CEO runs `harness/bin/install-global.sh` once; the unit can be called from the next session.
2. Closing audit: `usage-report.js --job 0041`, then `talent-capacity` writes `0041-closing.md`.
3. Delivery record on the desk; move the spec to `specs/done/`.
4. `docs/<name>` PR with `0041-audit.md` and `0041-quality.md`, added files only.

## 7. Process points for the closing report

1. **A criterion only the CEO can prove was signed again** (AC-13, as in 0040). `routing.md` calls this a spec defect. Change: `spec-critic` compares each criterion's evidence with what the guard allows; installer criteria move into CI.
2. **Closed file list against round 2 files.** AC-14 plus a closed packet row broke on `-r2` files (IA41-1). Change: work-packet rows use `<NNNN>-*.md` or say that rounds are appended.
3. **A wrong wording entered a signed rule line from a gate's narrow re-check** (A41-01), and AC-2 then froze it. Change: a pre-signature check of each rule that names a command's output against the code.
4. **The fix round was caused by check lines and eval criteria**, not by code; two wrong answers passed the eval sets in round 1. Change: each new eval case ships with one hand-made wrong answer that must fail.
5. **CI was cancelled by a push** and no head was green while gates and audit ran. Change: collect documents and push once; read CI before the audit.
6. **Volume.** QA and AppSec reports are about 54 KB for this spec and the same findings appear in the folds, the audit and here. Change: one findings table in the folds file; reports refer to ids.
7. **Guard refusals cost evidence again.** Change: briefs carry tested literal commands.
8. **Carry-over has no tracker.** Folds say "a later spec" without an owner (QO41-1). Change: one desk issue per open LOW.

## Not run / not proven
- No suite, lint, eval, installer or signature check by me.
- CI result: still pending at my last read.
- `origin` refs were not fetched.
- The page was not opened in a browser; I read the source lines.
- Source pages were not opened; licences not verified.
- Author of the fold lines, fidelity of the stored gate texts and freshness of trial agents: not visible in files or git (AU).
- Tokens per unit: not available to me.
- No guard refusal. I used read-only `gh pr view`, `gh pr checks` and `gh run list` for the CI state; the first call had a wrong repository name and returned "Could not resolve", then was repeated with the name from the merge log. Three search commands of mine failed on the local `grep` syntax and were rewritten.
- The playbook's files `docs/kalite/` and `docs/uyum/` were not written: the brief allows only this scratchpad file.
