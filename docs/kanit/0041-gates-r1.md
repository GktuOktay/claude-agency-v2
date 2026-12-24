# Specs 0041 and 0044: gate round 1, findings and folds

Date: 2026-12-20. Draft reviewed: the joint draft `0041-data-ui-ops-units.md`, 23,975 bytes, base be22bf1. Gates: `spec-critic` (C), `appsec` (S), `architecture-board` (A). Sources were checked separately.
Verdicts: `spec-critic` 3 HIGH, 9 MEDIUM, 4 LOW, 1 INFO, not ready; `appsec` FAIL, 2 HIGH, 12 MEDIUM, 7 LOW, 1 INFO; `architecture-board` conditional approve, 1 HIGH, 10 MEDIUM, 6 LOW, 1 INFO.
The folds did not fit one file, so the draft was split: 0041 (data, cache, release, server) and 0044 (UI, assets, mobile, web performance). AC numbers changed; the last column uses the new ones. Overlaps take the higher severity. "Taken" means folded as the gate proposed.

| Id | Severity | Ruling | Spec: section / AC changed |
|---|---|---|---|
| S-01 | HIGH | Taken: tenant and access scope in cache keys; server-side filter and a cross-tenant test per copy; Cites `ACC-4, ACC-5` | 0041: CQ-2, DBS-4, 7.2, section 8, eval |
| S-02 | HIGH | Taken and widened: agents never touch production data or backup keys | 0041: DBS-3, REQ-8, 7.1, For the CEO |
| C-1 = A-11 | HIGH | Cap 190 bytes for both specs together (140 + 50), stricter than A-11's 400. ADV-2 step moved to the `business-analysis` line. `WARN  index-budget` stays a failure, because the cap makes it reachable | 0041: AC-7, AC-14, 7.5; 0044: AC-7, AC-14, 7.5 |
| C-2 = S-04 = A-15 | HIGH | Widest trigger; REL-1, REL-2, REL-4 allow no departure; the index carries it | 0041: REQ-7, AC-6; 0044: REQ-5, AC-6 (UI-2, WEB-4, WEB-6, SVG and Lottie limits) |
| C-3 | HIGH | Sources checked before signature, 2026-12-20; URLs corrected and pinned, weak claims reworded; scout packet and the "unconfirmed" exception dropped | 0041: AC-9, A-3, DBI-3, DBI-6, CQ-3, SRV-3, notes 4; 0044: AC-9, A-2, UI-2, UI-5, 7.4, notes 3 |
| A-01 = C-6 | HIGH | Taken: the signal no longer depends on a line defined inside the file; the analyst's line names DBI-1 and ADV-2. The same loop in the `cache-queue.md` signal is removed | 0041: 7.2, 7.5 |
| S-03 | MEDIUM | Taken | 0041: DBI-7, 7.2 |
| S-05 | MEDIUM | Taken | 0041: DBI-5, REQ-8 |
| S-06 | MEDIUM | Taken | 0041: DBI-8 |
| S-07 | MEDIUM | Taken | 0041: DBC-5, REQ-2 |
| S-08 | MEDIUM | Taken, joined with C-8 and A-03 | 0041: DBC-1, DBC-6 |
| S-09 | MEDIUM | Taken | 0041: DBC-8 |
| S-10 | MEDIUM | Taken; the island clause stands in UI-2 | 0044: UI-2 |
| S-11 | MEDIUM | Taken; REL-2 also binds the package text, as draft 0043 does | 0041: REQ-5, REL-2, REL-3, 7.5 |
| S-12 | MEDIUM | Taken | 0041: SRV-4 |
| S-13 | MEDIUM | Taken, Lottie clause included | 0044: 7.4 points 3 and 4 |
| S-14 | MEDIUM | Taken | 0041: ADV-3 |
| C-4 | MEDIUM | Taken: catalog packet split; no packet above 8 files | 0041, 0044: section 12, Work packets |
| C-5 = A-12 | MEDIUM | Taken, joined: triggers (a) to (d), call time, note path, fallback `software-architect` | 0041: REQ-2, REQ-3, AC-4 |
| C-7 | MEDIUM | Taken | 0044: REQ-2, REQ-3, 7.4 point 1, 7.5 |
| C-8 = A-03 | MEDIUM | Taken, joined with S-08 | 0041: DBC-1, REQ-4 |
| C-9 | MEDIUM | Taken | 0041: DBI-8 |
| C-10 | MEDIUM | Taken; a security item is never "not applicable" unless `appsec` says so | 0041: REL-2, REL-3 |
| C-11 | MEDIUM | Taken: file and criteria per case; the main session spawns, `qa-engineer` grades | 0041, 0044: section 9, AC-12 |
| C-12 | MEDIUM | Taken | 0041, 0044: AC-9, AC-10 |
| A-02 | MEDIUM | Taken: `STACK.md` decides, candidates go to the board first | 0044: UI-1, For the CEO |
| A-04 | MEDIUM | Taken | 0041: DBC-4 |
| A-05 | MEDIUM | Taken; unsourced, listed in notes 4 | 0041: DBC-3 |
| A-06 | MEDIUM | Taken | 0041: CQ-1, 7.2 |
| A-07 | MEDIUM | Taken, joined with S-01 | 0041: CQ-2 |
| A-08 | MEDIUM | S-15's text instead (S-15 is stricter: only fields the spec lists); erasure in copies is already DBC-7 | 0041: CQ-4 |
| A-09 | MEDIUM | Taken | 0041: DBS-1 |
| A-10 | MEDIUM | Taken, joined with S-01; product clauses moved to DBS-5, vectors to DBS-6 | 0041: DBS-4, DBS-5, DBS-6 |
| S-15 | LOW | Taken word for word | 0041: CQ-4 |
| S-16 | LOW | Taken | 0041: REL-5 |
| S-17 | LOW | Taken; the rule now speaks of a source that changes later | 0041: A-3; 0044: A-2 |
| S-18 | LOW | Taken | 0041, 0044: section 8 |
| S-19 | LOW | Taken | 0044: 7.4 point 7 |
| S-20 | LOW | Taken: the Kafka case became the tenant search case; eleven cases in total, 6 and 5 | 0041: section 9 |
| S-21 | LOW | Taken | 0041: 7.2, SRV-3 |
| C-13 | LOW | Taken: exact line match; the QA table stays only for 7.4 | 0041, 0044: AC-2, AC-5 |
| C-14 | LOW | Taken; `teslim` added too | 0041, 0044: Work packets |
| C-15 | LOW | Taken | 0041: header, packets note |
| C-16 = A-16 | LOW | 375 px; `UNITS`, `WRITE` and edges; "the repository the session runs in"; one firewall manager. DSG-2 also names the 320 CSS px reflow width of WCAG | 0041: AC-8, ADV-3, SRV-3; 0044: AC-8, UI-6, DSG-2 |
| A-13 | LOW | Taken; unsourced parts listed in notes 4 | 0041: DBI-2, DBI-3, DBS-6 |
| A-14 | LOW | Taken | 0041: CQ-3; 0044: MOB-2, 7.2 |
| A-17 | LOW | Taken | 0041: DBI-4, REL-2 |
| C-17 | INFO | Taken | 0041, 0044: For the CEO, R-2 |
| A-18 | INFO | Taken | 0041, 0044: Summary, Rollback |
| S-22 | INFO | No change asked; the path classes also hold for the new 0044 paths by kind, not run | none |

Cuts the gates offered to pay for text:
- Taken: the Alpine and OpenRC clause (no source, not in `STACK.md`), the rejected options of section 6 and the long form of R-1 to R-4 (notes section 2).
- Not needed after the split: the ClickHouse and time series sentences, DBI-9, the section 12 table, "encrypted, away from the server".

Added without a finding: WEB-1 to 6 from `docs/kanit/0039-notes.md` section 9 (0044); WEB-4, WEB-5 and WEB-6 were then changed in round 2 (R2-6, R2-7), the rest is unchanged. No gate of this round read them.

Re-check round 2: the diff plus the HIGH rows above, for `appsec` (S-01, S-02, C-2) and `spec-critic` (C-1, C-3, A-01).

## Round 2 (appsec re-check PASS, spec-critic: 3 MEDIUM, 4 LOW; all folded)
| id | severity | taken | section |
|---|---|---|---|
| R2-1 | LOW | Taken | 0041: REL-3, 7.2 Cites |
| R2-2 | LOW | Taken | 0044: AC-6 |
| R2-3 | LOW | Taken | 0044: 7.5 `product-design` |
| R2-4 | LOW | Taken | 0044: 7.4 point 3 |
| R2-5 | LOW | Taken | 0044: UI-2 |
| R2-6 | MEDIUM | Taken | 0044: WEB-4 |
| R2-7 | LOW | Taken | 0044: WEB-5, WEB-6 |
| C-2 (rest) | MEDIUM | Taken | 0041: AC-6; 0044: AC-6 |
| N-1 | MEDIUM | Taken; both specs say 0044 and 0041 land before 0043; no 0043 file edited (its line 5 and AC-13 stay with its rewriter) | 0041: header; 0044: header |
| N-2 | MEDIUM | Taken | 0041: 7.2 header and Cites |
| N-3 | LOW | Taken; Summary Lane 3 bullet and the second sentence of section 14 cut | 0041: Summary, 14 |
| N-4 | LOW | Taken; round 2 goes into this file, no new file | 0041, 0044: work packets |
| N-5 | LOW | Taken in 0040 (one reference); 0033 untouched, see `docs/kanit/0041-notes.md` | 0040: line 173 |
| N-6 | LOW | Taken | 0044: header; both AC-7 |

## Narrow re-check after re-anchoring (appsec, 2026-12-21)
Scope: 0041 section 7.5. Verdict PASS; both findings folded into the draft.
| id | severity | taken | section |
|---|---|---|---|
| S-01 | LOW | Taken; the template line is `Release digest: <digest>`, after the `Build checkout:` line; line 1 and `Base:` stay the single source for target, version and commit (no unchecked copy) | 0041: 7.5 `devops-sre` |
| S-02 | INFO | Taken; the approved digest is the one on the package line whose `sha256` `verify-deploy` printed for the used record | 0041: REL-5 |
