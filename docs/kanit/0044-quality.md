# Quality office report: spec 0044, round 1

```
Spec: 0044
Gate: quality-office
Round: 1
Head: 34692a536fdd570b8c9b4a96d67c32fc2d587cb4
Verdict: pass
Open findings: 23 (0 CRITICAL, 0 HIGH, 0 MEDIUM, 6 LOW, 17 INFO): 16 carried over, 7 new (INFO)
Result: OPEN ITEMS. No criterion failed. AC-13 is UNPROVEN, AC-14 is UNPROVEN in part. No lawyer question arises from this delivery.
```

- Base: c63ef1668deddf3a4908172eee4ea9e3fc022770 (head of 0041). Lane 3.
- Gate round 2 ran on 2a6ea801cd9d024c452170525b66b7c2fcc02f2b, the internal audit on 76aa4534ebb79aa40b31090f468cd921f6d3d79f. `git diff --stat 2a6ea80 HEAD` lists five files, all under `docs/kanit/` (appsec, folds, notes, qa, trials), so code, rule, eval, catalog and page inputs are unchanged (own check).
- Read-only. I ran no suite, lint, eval, installer or signature check. Test evidence below belongs to QA, AppSec or the audit.
- CI on the final head has not run. I made no GitHub query.
- **New findings need no code commit.** None blocks `dev` or `main`.

## New findings

| Id | Severity | Where | Finding | Action | Blocks | Where recorded |
|---|---|---|---|---|---|---|
| QO44-1 | INFO | spec REQ-2; `.claude/rules/routing.md`, row `graphic-designer` | REQ-2 names four jobs; the row says "icons, animation, store visuals" and omits the video plan. The agent description does name video plans. No criterion checks that the main session calls the unit with the asset list or brief | The next spec that opens `routing.md` (with Q44-8) adds "video plan" | nothing | folds line |
| QO44-2 | INFO | `evals/visual-assets.md` case 3; spec REQ-4 | The trials try the refusal of an upload and a paid tool only. The refusal of product code and final copy is instruction text (AC-4) and was never tried | A later eval change adds one case | nothing | delivery record |
| QO44-3 | INFO | `.claude/skills/visual-assets/SKILL.md` | Accessibility reaches `title` and reduced motion only. No contrast check for drawn assets, no alt text column in the output (the asset brief of `marketing` asks for alternative text), no captions or transcript in the video plan | Carrier: add these to the playbook | nothing | folds line |
| QO44-4 | INFO | `.claude/skills/visual-assets/SKILL.md`, point 5 | Store visuals need "real screens". The playbook forbids customer data for the unit, but does not say that a screen used for a store image shows only demo data; the screenshot itself is taken outside the unit | Carrier: add "real screens with demo data, no real person's data" | nothing | folds line |
| QO44-5 | INFO | `docs/kanit/0044-folds.md` | The reports name 2a6ea80 and the audit 76aa453, the head is 34692a5. `routing.md` voids a report on an older head when its input changed. Here only `docs/kanit/` changed, but 0044 records no ruling for that, as 0041 did | Record the ruling: documents-only commits do not void the reports; CI runs again on the final head; no basis for an automatic `main` merge | nothing | delivery record |
| QO44-6 | INFO | carrier quick spec (section 4) | The planned single quick spec does not fit lane 1 as announced, and one item in it (Q44-11) loosens an eval criterion | See section 4 before the carrier is drafted | nothing | delivery record |
| QO44-7 | INFO | scratchpad | The audit report, this report and the AC-13 script exist only in the session scratchpad, and the script points at the tree there. A cleanup or reboot loses them | Commit the two reports on the `docs/` branch soon; run AC-13 while the tree exists | nothing | delivery record |

## 1. Traceability

Sources: QA1 and QA2 = `0044-qa.md` rounds 1 and 2; AS = `0044-appsec.md`; TR = `0044-trials.md`; AU = the audit report.

### Requirement to criterion to evidence

| Requirement | Criteria | Evidence | State |
|---|---|---|---|
| REQ-1 unit and rules | AC-1, 2, 4, 5, 8 (cited ids and sources: AC-3, 9) | QA2 rows AC-1, 2, 3, 5, 9; QA1 rows AC-4, 8; AU rows AC-1, 2, 4, 5, 8 | MET |
| REQ-2 when the unit is called | AC-6, AC-7 (partial) | QA1 rows AC-6, AC-7 | MET as text for icons, animation, store visuals; video plan and the call itself have no criterion (QO44-1) |
| REQ-3 fallback where the unit is off | AC-6 (the line of 7.5 in `product-design`), AC-8 | QA1 rows AC-6, AC-8 | MET as text; not tried. The routing row points only at the new unit (Q44-8) |
| REQ-4 refuse and name the owner | AC-4, AC-12 case 3 | QA1 row AC-4; TR visual-assets case 3; Q44-5 closed in QA2 | MET as text; upload and paid tool tried, product code and final copy not (QO44-2) |
| REQ-5 0039 rules hold; departures go to `appsec` | AC-1, AC-6, AC-9, AC-10 | QA2 rows AC-1, 9, 10; QA1 row AC-6; AU rows AC-6, AC-10 | MET |

### Criterion to evidence

| Criterion | Proving line | State |
|---|---|---|
| AC-1, 2, 3 | QA2 rows AC-1, 2, 3 | MET |
| AC-4 | QA1 row AC-4 (input unchanged, QA2); AU | MET |
| AC-5 | QA2 row AC-5 and the 7.4 table, all `same`; AU | MET |
| AC-6, AC-7 | QA1 rows AC-6, AC-7 (+43 bytes of 50); AU | MET |
| AC-8 | QA1 row AC-8 (`init`, `effective` run); AU | MET |
| AC-9, AC-10 | QA2 rows AC-9, AC-10 | MET |
| AC-11 | QA2 row AC-11: `EVAL SET OK` with 3, 9 and 6 cases | MET |
| AC-12 | TR round 2: 5 of 5; AU graded and read them again | MET. Fresh agents with one file each is the main session's statement; no control run |
| AC-13 | none | **UNPROVEN** (CEO's terminal; script read by AU, not run) |
| AC-14 | QA2 row AC-14: 33 paths, lint and `site-data.js --check` on 2a6ea80; AU | **UNPROVEN in part**: `CHECK GREEN (full)` on the PR head, and the `main...HEAD` list |

### Breaks in the chain
- **Requirement without a criterion:** none wholly; part of REQ-2 (QO44-1).
- **Criterion without evidence:** AC-13; part of AC-14.
- **Test without a requirement:** none. No file under `harness/test/` is in the diff; the three eval sets belong to AC-11.
- **Older evidence:** reports name 2a6ea80 or 76aa453; later commits change only `docs/kanit/` (QO44-5).
- **Folds traced:** every gate and audit finding that is open has a line with id and report path. `0044-audit.md`, named by the IA44 lines, is not on this branch by plan and arrives with the documents PR.

## 2. IA44-2 and IA44-4

| Finding | State on 34692a5 | Basis |
|---|---|---|
| IA44-2 (closing count) | **Closed** | "Open after the internal audit" in `0044-folds.md` says LOW 6, INFO 10, and the lines support it |
| IA44-4 (work log) | **Closed** | `0044-notes.md` now has the fix round 1 entry (three commits, red runs) and the AppSec round 2 refused command, and says both were added late |

**The count is right.**
- LOW 6: A44-04 second part; Q44-6 = A44-11; Q44-8; Q44-9; A44-15; IA44-1.
- INFO 10: A44-10; A44-13 = Q44-13; A44-14 = Q44-12; Q44-7; Q44-10; Q44-11; Q44-14; A44-05 engineer part; A44-06 write-area part; IA44-3.

Six LOWs are above the limit of three, so **the CEO decides**. If the three "folds line" findings of this report are added, the file's count becomes LOW 6, INFO 13; the other four INFOs stay in the delivery record.

I support the audit: accept the six LOWs, on the condition that the carrier comes before the first Next.js or Astro job and before the first forged-header test, and that no forged-header test runs on a live site.

## 3. Compliance checklist

Spec section 11: asset licences go to `SOURCES.md`, unclear cases to `quality-office`. The delivery is instruction text and catalog. It produces no asset, processes no personal data and adds no dependency. This is not a legal opinion.

| Item | Status | Basis |
|---|---|---|
| Personal data processed by this delivery | NOT APPLICABLE | Rules, agent, evals and catalog text only; trial samples hold no real data |
| Dependency licences | NOT APPLICABLE | No manifest or lock file in the diff |
| Assets delivered and their origin | NOT APPLICABLE | No asset in the diff; `docs/design/` does not exist on this head |
| Rule for origin and licence of future assets (`SOURCES.md`) | MET as text | Point 7, checklist, Prohibitions; unclear licence waits for `quality-office`. That unit has no web access, so the licence page must be brought to it |
| Licences and terms of named products (Next.js, Astro, Tailwind, shadcn/ui, Material/MUI, Maestro, Lottie players) | Not verified | Named as candidates only; no adoption. The board record must state the licence |
| Remotion terms | MET as text; terms not verified by me | Point 6: free only for individuals and small companies [S20], read again before use, board and CEO. Notes section 3 records the page as confirmed on 2026-12-20 |
| AI image or video tool | NOT APPLICABLE now | Needs the board and the CEO's payment. Terms on ownership and store use of output are to be read then |
| Store visual rules | Not verified | Point 5 gives the two size pages [S19], read again on the day of use; upload by the CEO. Sizes and content rules of the stores are not copied, and I opened no page |
| Real person's face or voice; customer data | MET as text | Point 6 and Prohibitions; gap on screenshots (QO44-4) |
| Accessibility rules added by the delivery | MET as text, with gaps | DSG-2 (contrast, 200%, 320 CSS px), DSG-3 and point 4 (reduced motion), UI-5 (keyboard, focus, ARIA), UI-6; gaps in the asset playbook (QO44-3) |
| Accessibility of the changed page lines | Not verified | Only counts (30 to 31) and map data changed; the page was not opened in a browser |
| Claims in human-facing text | MET, with the open points of section 3.1 | README row and open list, page source |
| Sources of cited figures | MET as recorded; pages not opened | LCP, INP, CLS [S3]; WCAG 2.2 figures [S16]; Server Action, Astro, Tailwind, shadcn statements [S12] to [S15]; Lottie 20 KB `starting value`; 24 px and 375 px design choices. All listed in notes section 3 as confirmed 2026-12-20; S3 as in 0039 |
| Secrets, home paths, user names | MET | AU pattern search on the added lines |
| Security gate | MET | AppSec round 2 verdict pass, no MEDIUM or higher |

**Question for the lawyer from 0044: none.** Nothing is produced or published yet. Raise one only if, before the first use of Remotion or an AI tool, the terms read on that day leave eligibility or rights in the output unclear. The lawyer question of 0041 (QO41-4: backups, logs, erasure list) stays open.

### 3.1 Human-facing text

| Place | What it says | Note |
|---|---|---|
| README roster row | `graphic-designer`, write area `docs/design/assets/`, "deneme yok" | Untried mark present. The write area is instruction only (spec section 8); the unit is on only in `mobile-studio`, which the row does not say |
| README "Henüz yapılmadı" | names `graphic-designer` as untried | Correct |
| Page, hero, organisation heading and call to action | "31 agent" | Matches the catalog count QA1 saw (31) |
| Page, organisation cards | no `graphic-designer` | Q44-10, open |
| Page, map detail | "Doğrulanmadı: deneme yok" (QA1) | The only place on the page that says it |

## 4. Open items and the carrier

All 16 carried findings have a line in `0044-folds.md`. "Owner" there is sometimes a role at run time (main session, `qa-engineer`, `graphic-designer`) and sometimes "a later spec"; the announced carrier is the place for the latter. It has no desk issue yet; recommend one issue for the carrier and one per LOW.

### Files the carrier would have to unlock (input for its spec)

| File (under the repository root) | Items from 0041 | Items from 0044 |
|---|---|---|
| `.claude/rules/routing.md` | Q41-4, QO41-2 | Q44-8, QO44-1 |
| `.claude/skills/business-analysis/refs/standards-index.md` | PREP-1, PREP-2, A41-07 | Q44-9, A44-14 (Cites cell) |
| `.claude/skills/devops-sre/refs/release-steps.md` | REL-5 wording (A41-01), A41-08, A41-09 | |
| `.claude/skills/devops-sre/refs/linux-server.md` | A41-13 | |
| `.claude/skills/software-architecture/refs/data-core.md` | A41-10, A41-12, Q41-7 | |
| `.claude/skills/software-architecture/refs/data-scaling-search.md` | A41-12, Q41-7 | |
| `.claude/skills/data-engineering/SKILL.md` | A41-11 = Q41-10 | `git status` wording at line 51 |
| `.claude/skills/software-architecture/refs/ui-frameworks.md` | | IA44-1, A44-14 = Q44-12 (pointer) |
| `.claude/skills/qa-verification/refs/web-perf-seo.md` | | A44-15 |
| `.claude/skills/product-design/SKILL.md` | | A44-04 second part, A44-06 write-area part |
| `.claude/skills/visual-assets/SKILL.md` | | A44-05 engineer part, IA44-3, Q44-14, A44-13 = Q44-13, QO44-3, QO44-4 |
| `.claude/skills/mobile-common/SKILL.md` | | Q44-6 = A44-11 |
| `.claude/skills/application-security/SKILL.md` | | A44-10 |
| `evals/visual-assets.md`, `evals/software-architecture.md`, `evals/qa-verification.md` | | Q44-7, Q44-11 (and new cases for any changed rule) |
| `site/index.html`, `README.md` | QO41-3 | Q44-10 |

Possible additions, the drafter's choice: the playbook that holds the A44-05 engineer part may be a stack engineer's (for web, `.claude/skills/react-engineering/SKILL.md`) rather than `visual-assets`, because the engineer does not load the latter.

**Not for this carrier:** Q41-6 (lint; `harness/bin/lint.js` is in the protected set, so Lane 3); a technical write limit for A41-02 (`harness/policy.js`, own spec); Q41-8 (repeat of AC-14, no file); QO41-4 (lawyer); IA41-3 to IA41-5 and QO41-5 (process). The 0040 folds that 0041 did not take are not in this list; QO40-3 says the next spec that opens the eval sets takes it, so the drafter reads `docs/kanit/0040-folds.md` too.

**Shape of the carrier (QO44-6).**
- About 17 files and well over 5 separate jobs. A batch quick spec is lane 1 only, up to 5 jobs with disjoint files and 15 criteria, and `routing.md` calls a job with more than 8 files large.
- IA44-1, A41-10, A41-12 and REL-5 change access, data and release rules. My recommendation: one full spec, Lane 2 with the `appsec` gate, unlocking the list above. Alternative: a lane 1 quick spec for wording and page lines only, and a Lane 2 spec for the rule lines.
- Q44-11 adds `own` to a `contains` pattern, which lets more answers pass. The spec says so openly and adds a wrong-answer sample that still fails (rule 7).
- `routing.md` is loaded every session; lint `index-budget` limits its growth.

**Deadlines on the carrier:** before the first server release or data job (0041: no release package with a server build until `release-steps.md` is corrected), before the first Next.js or Astro job and before the first forged-header test (0044).

## 5. What the delivery record must contain

The project has a desk config, so no `teslim` file. Create the record once, when figures are final (`create_delivery`; `update_delivery` is not supported on this backend). No absolute path or user name in it.

- **Assumptions:** A-1 (Type 3: unit on only as in 7.1; `starting value` numbers unmeasured), A-2 (Type 3: sources checked 2026-12-20).
- **Rulings:** R-1 (references, not skills), R-2 (no architect design), and the documents-only ruling of QO44-5.
- **Missed or unusual steps:**
  - no separate architect step (R-2), a departure from the Lane 3 order;
  - QA round 1: two refused commands; the trials record was then written with the file tool from grades already printed; all five trials were repeated in round 2;
  - AppSec round 2: one refused command; the plan agent: one refused read;
  - two fix commits made on Haiku although the plan names `sonnet` (commit trailers);
  - two work log entries added after the fact (IA44-4);
  - documents commits after gate round 2;
  - AC-13 open until the CEO's run; one audit round, one quality round.
- **Ratings:** Q44-9 and A44-15 raised to LOW by the audit; six open LOWs and the CEO's decision on them, with the conditions.
- **Limits:** instruction text, not enforcement; unit untried and never sees its drawings; write area not technically limited; trials had the project context and no control; no architect step; no framework adopted.
- **CI:** run id and conclusion for every head that had a run (QA names pull request 131; a check on 75c462f was still running at the audit's last look; the push of later commits may have cancelled it) and the run on the final head. Not yet run; I have no run id.
- **SHAs:** 75c462f (gate round 1), 2a6ea80 (round 2), 76aa453 (audit), 34692a5 (quality), the final PR head, and the merged SHA (none yet).
- **Evidence:** the AC-13 output line; the report paths.
- **Scorecard** from `templates/scorecard.md` (spec, last section; AU has the figures except tokens).

## 6. Order of the remaining steps

### What must happen before `dev`, before `main` and after it?

```mermaid
flowchart LR
  A[Last documents commit] --> B[CI green on final head]
  B --> C[0041 in dev, then 0044]
  C --> D[test]
  D --> E[0040 and 0041 on main, AC-13, AC-14]
  E --> F{{CEO approves main}}
  F --> G[install-global, closing]
```
Description: one serial chain; the hexagon is the CEO gate. Text equivalent: the lists below.

**Before `dev`**
1. If the three folds lines (QO44-1, 3, 4) are taken, add them with the corrected count in one commit, then push once. Stage by exact path.
2. `CHECK GREEN (full)` with conclusion success on that head; the diff from 2a6ea80 shows only `docs/kanit/`.
3. 0041 is in `dev` first: its head c63ef16 is not in the local `origin/dev` ref (not fetched). Then 0044; `test` through a `dev` to `test` PR with green CI.

**Before `main`**
1. 0040, then 0041, on `main` (neither is in the local `origin/main` ref, not fetched).
2. AC-14: the raw diff `main...HEAD` lists only the spec's paths.
3. AC-13: the CEO runs `sh /private/tmp/claude-501/s/590573289285/scratchpad/ac13-0044.sh`; expected line `SONUC 0044: tam kurulum 4/4, cekirdek kurulum 3/3`. The script exits 0 also when a file is missing, so only that line counts. By reading, it writes only into a new temporary folder.
4. CI green on the PR head; the signature verifies against that head's copy of the spec (the record lives in the main checkout).
5. The CEO's explicit approval. **Exception 1 does not apply** (`harness/` changes, open AppSec findings, reports do not name the merged head). He is told: six open LOWs and the recommendation; a public Next.js or Astro page or a sign-in action fails `check UI-2` as written, so such a project records a departure; no forged-header test on a live site; in `solo-web` and `audit-heavy` the routing row points at a unit that is off and `product-designer` still draws; the unit is untried.

**After `main`**
1. The CEO runs `harness/bin/install-global.sh` once; the unit can be called from the next session.
2. Closing audit: `node harness/bin/usage-report.js --job 0044`, then `talent-capacity` writes `0044-closing.md`.
3. Delivery record on the desk; move the spec to `specs/done/`.
4. `docs/<name>` PR, added files only: `0044-audit.md`, `0044-quality.md`.
5. Carrier spec drafted and signed.

## 7. Process points for the closing report

1. **A criterion only the CEO can prove was signed again** (AC-13, third time after 0040 and 0041). `routing.md` calls this a spec defect. Change: installer checks move into CI.
2. **Check lines and eval criteria caused the fix round** (three MEDIUMs: a check weaker than its rule). Change: before signature, or in the packet, each check line is compared clause by clause with its rule; each new eval case ships with a hand-made wrong answer that must fail.
3. **Both gates missed IA44-1**, a check that fails the file's own main use case. Change: each check is read against one normal, legitimate example.
4. **Too many open LOWs for the limit** (6 of 3), most because a signed AC froze a file that needed one more line (AC-6, AC-7). Change: criteria say "at least" for index and routing files.
5. **Carry-over has no tracker** (as QO41 noted): two specs now wait on one unwritten carrier. Change: one desk issue per open LOW.
6. **Guard refusals cost evidence** again (QA round 1). Change: briefs carry tested literal commands.
7. **Volume:** QA, AppSec, folds, audit and this report repeat the same findings; the two gate reports are about 53 KB for a text-only delivery. Change: one findings table in the folds file, reports refer to ids.
8. **CI on the final head still not seen** when the chain ended. Change: collect documents, push once, read CI before the audit.

## Not run / not proven
- No suite, lint, eval, installer or signature check by me. No GitHub query; CI on the final head has not run.
- `origin` refs are local and were not fetched.
- Source pages, store rules and licence pages were not opened; the site page was not opened in a browser.
- I did not read `0044-appsec.md` in full, only its verdict lines, round 2 tables and limits.
- Author of the fold lines, fidelity of stored gate texts and freshness of trial agents: not visible in files or git.
- Tokens per unit: not available to me.
- The playbook's files under `docs/kalite/` and `docs/uyum/` were not written: the brief allows only this scratchpad file.
- No command was refused.
