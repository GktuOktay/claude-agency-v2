# Quality and compliance record: spec 0019 (Penpot setup)

Head: db93ad4f5a62c651e9b69f2b723f38b4022ab174 (code head f8174c84e03cfcd303e9fbb5d4d88484f826e2ce; later commits only docs/kanit). Lane 3. Date: 2026-12-04.
Verdict: PASS (traceability). Compliance: OPEN ITEMS (3). Not a legal opinion.
Inputs read: specs/active/0019-penpot-setup.md (Test and evidence table, Assumptions), docs/kanit/0019-qa.md, 0019-appsec.md, 0019-audit.md, 0019-pb1.md, 0019-probes.md, 0019-notes.md. I did not re-run any test; all run evidence below is QA's, AppSec's or the auditor's, not mine.

## 1. Traceability (requirement, criterion, test, evidence)
QA's table (docs/kanit/0019-qa.md, "Criteria <-> evidence") is the matrix; not duplicated. Spec "Test and evidence" table gives the criterion-to-test mapping. This record adds chain checks and later-gate closures.

| Requirement | Test (spec table) | Evidence owner and result | Status |
|---|---|---|---|
| CB-1, CB-2, CB-4, CB-5, CB-6, CB-16 | penpot.sh sections | QA: penpot 406/0 at f8174c8; mutant killed on CB-1..6 group | MET (QA) |
| CB-3 | penpot.sh up_fresh | QA: PASSED; size-cap mutant M4 survives (cap covered by hash check only) | MET with gap (see Break 3) |
| CB-7 | penpot.sh link section | QA: PASSED, 2 mutants killed; real Penpot endpoints untested | MET against fake server only (Break 4) |
| CB-8, CB-9, CB-13, CB-14, CB-15, PB-2 | agency.sh | QA: agency 381/0; read only, no mutants | MET (QA, no mutation) |
| CB-10, CB-11 | evals + text check | QA: by diff read; visual "not verified" | MET by review |
| CB-12 | penpot.sh settings | QA re-verify f8174c8: PASSED, M5/M6 killed. AppSec: S-01 CLOSED, PASS | MET (pattern-level; engine not run) |
| CB-17 | penpot.sh seams | QA: PASSED, M1-M3 killed. AppSec: S-03 CLOSED | MET |
| PB-1 | probes hashes before/after | QA: UNPROVEN. Audit r1: blocker. docs/kanit/0019-pb1.md (CEO-run shasum, 3 compose files) vs probes.md:10-12; audit r2 CLEAN | MET (audit r2; CEO-run hashes, auditor could not re-hash) |
| PB-3 | agency.sh + check | `CHECK GREEN (full)` at f8174c8 and f14a292 | MET |
| PB-4 | git diff | QA: UNPROVEN. Audit r1: product-designer.md unchanged, ops-steward.md one appended sentence, prohibitions byte-identical, PASS | MET (audit) |
| PB-5 | check + harness/test diff | Audit: 3 removed lines are extensions only, rule 7 PASS | MET (audit) |
| S-07 (site/index.html) | git diff main | QA: only map-data line | MET |

Chain checks:
- Signature: audit r1 `approval.js verify` APPROVED, spec sha256 b940d791c4b1 matches.
- Gates on same code head f8174c8: QA, AppSec, audit r1 on f14a292 (docs-only over f8174c8), r2 on 0472ca6. Diff f8174c8..db93ad4 is docs/kanit only (stated by caller and audit r2); I did not diff it myself. No fix commit after the gates changed code.
- Breaks:
  1. Orphan test: none found by QA or audit; not independently searched by me.
  2. Criterion without test: none; every CB/PB row has a test column entry.
  3. Weak test: CB-3 1 MB cap not isolated (QA note A; audit finding 3, deferred).
  4. Unproven against reality: CB-7 endpoints (get-teams, get-projects, create-project) tested only on a fake server by the same maker (QA note 3, P-3). Real-install failure possible. No real token was used.
  5. Stale evidence: QA report at 1235e69 is void for changed inputs; the f8174c8 re-verification replaces it for CB-3, CB-12, CB-17. CB-1..11 evidence at 1235e69 was re-covered by full check and penpot/agency runs at f8174c8 (406/0, 381/0).
  6. Timing: AC-40 p95 passed under host load avg 17-21, not repeated 5x (QA note 4). Mutants on agency.sh and CB-6 argv not run.
  7. Deferred, not blocking: AppSec N-4 driver.js deny entry (INFO); audit 1a, live install stop at 19:02Z not explained (frontend OOM loop, outside 0019 code).

## 2. Compliance checklist (spec 0019)

### 2.1 Personal data
Spec has no data table; stored items taken from CB-7 and CB-5. Source: spec CB-5, CB-7.
| Data | Purpose | Retention | Deletion path | Third-party transfer | Special area? | Status |
|---|---|---|---|---|---|---|
| Penpot access token, `~/.config/penpot/<code>.token` (mode 600) | authenticate `link` to local Penpot | until user deletes; Penpot may return an expiry, printed | manual file removal; `remove` (CB-15) leaves user-scope files untouched | none: calls go to the local endpoint (loopback default; https remote only with typed confirmation, CB-16) | no | MET (no transfer found; assessment of whether this is personal data is for the lawyer) |
| Penpot URL and project id files (mode 600) | link project to config | same | same | none | no | NOT APPLICABLE (not personal data on its face; lawyer to confirm if desired) |
| Generated `.env` secrets in install dir | Penpot runtime | install lifetime | delete install dir | none | no | NOT APPLICABLE (infrastructure secrets, not user data) |
| Penpot user accounts and design content | design work | in the CEO's local Penpot | Penpot's own | none | not by this job | NOT APPLICABLE (account creation out of scope per Summary) |
- Install is local only (loopback ports, 127.0.0.1 forced; probes.md P-6). Privacy notice: not needed for this job as specified, since no end-user data is collected; the legal assessment is for the lawyer. Status: MET (evidence: spec CB-5/CB-16, probes.md:21).
- Special-area markers (identity, health, payment, location, children): none found in spec.
- Secrets: appsec found none in repo or logs; token never in argv, env, stdout or log (CB-7; AppSec PASS).

### 2.2 Dependency and image licenses
No package manager dependency was added (AppSec: "no dependency change"; I ran no registry query, so package-level licenses are not re-extracted). Container images pinned in harness/penpot/pin.json; license text of images is not readable from this host without network and was not read.
| Component | Version | License | Risk flag | Status |
|---|---|---|---|---|
| Penpot (frontend, backend, exporter, mcp images) | 2.17.2 | MPL-2.0 per spec assumption A-13 / notes (CEO/board knowledge); not verified from the registry or upstream LICENSE | MPL-2.0 is file-level copyleft; interpretation for the lawyer. Using unmodified images; no Penpot source is copied into the repo (per spec, repo holds compose pin and config only; not independently checked) | LAWYER REQUIRED / license NOT VERIFIED (Scout to confirm per A-13 before first release) |
| postgres | 15 | not verified | unclear until read | NOT VERIFIED |
| valkey | 8.1 | not verified | unclear until read | NOT VERIFIED |
| sj26/mailcatcher | v0.11.0 | not verified | unclear until read | NOT VERIFIED |
No GPL/AGPL/SSPL item is known; none was proven absent for the three non-Penpot images.

### 2.3 Store and platform rules
NOT APPLICABLE (no mobile or store work in 0019). Docker Hub / GitHub terms for pulling images and fetching the compose file: not verified (no web tool).

### 2.4 Accessibility and security reference
| Check | Evidence | Status |
|---|---|---|
| AppSec PASS | docs/kanit/0019-appsec.md (f8174c8; 0 findings open; 1 INFO N-4); not-scanned: permission engine, DAST, dependency audit | MET |
| axe (two themes, 375 px) | no UI added by 0019 except a `site/index.html` map-data line (QA) | NOT APPLICABLE (no new screen) |
| Internal audit | docs/kanit/0019-audit.md r2 CLEAN | MET |

## 3. Open items (to the CEO)
| # | Item | Why open | Recommendation |
|---|---|---|---|
| 1 | Penpot MPL-2.0 and the other three image licenses unverified | no web or registry access here; A-13 says Scout confirms before first release | Scout reads the upstream LICENSE files at the pinned tags; lawyer only if redistribution or modification of Penpot is planned |
| 2 | CB-7 never run against a real Penpot (P-3) | fake server written by the maker | one manual `link` against the local install with a throwaway token before release |
| 3 | CB-3 size cap not isolated by a test; main PR needs CEO routing (audit finding 2: harness/test changes, glob-named fixtures) | deferred by audit; envelope rule | CEO decision at merge; cap test as follow-up |

Result line: OPEN ITEMS (3). Delivery is not stopped by this record. No code, test, spec or approvals file touched.
