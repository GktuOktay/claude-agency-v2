# 0059 - gates before signature, round 1 (2026-12-26)

Draft: `specs/draft/0059-open-findings-0052-0058.md`. Written by `business-analyst` from the texts the main session passed on.

- `architecture-board`: pass, A-01 to A-04.
- `appsec`: pass, S-01 to S-09. Its statements about the merge path come from reading the source, not from a run.
- `spec-critic`: NOT CLEAN, C-1 to C-8 (its findings 1 to 8). C-1 is HIGH, so round 2 on the changed spec is due.

| Id | Severity | What | Changed, or accepted why |
|---|---|---|---|
| C-1, A-01 | HIGH (C-1) / MEDIUM (A-01) | The allowed diff left out evidence files and the signature record | AC-13; row F2-T1 |
| C-2 | MEDIUM | New `t` lines at the line start change the count of `site-data.js --check` | 7.1, tests |
| C-3, S-09 | MEDIUM (C-3) / INFO (S-09) | A report that quotes the new patterns fails the ADP-13 check | 7.2, new P item: only hits in ADP-4's files are treated as for P3 |
| C-4, S-03, A-02 | LOW | A merge into `main` did not say that the CI state was unread | 7.1 (one line after the chain), new row; AC-1, section 8 |
| C-5 | LOW | The ADP-7 span to replace was not exact | 7.2, Places |
| C-6, S-06 | LOW | After a found secret the survey needs the CEO's word | 7.2, ADP-14 text |
| C-7 | LOW | Module wording for the URI node | AC-11 |
| C-8 | LOW | Order of cleaning and cutting; astral characters | 7.3, AC-9 |
| S-01, S-02 | LOW | Wrong folder judged from a subfolder or after `cd`; a `gh` alias hides a merge | Section 8, residual risk, follow-up spec; 7.1 forbids `gh alias` |
| S-04 | LOW | The description can hold a token; do not copy it | 7.3 header, section 8 |
| S-05 | LOW | Limits of the XML and Rails patterns were not stated | 7.2, `secrets.md` sentence |
| S-07 | LOW | Retry only when every check is green; the reason text names the next step | 7.1, 7.2 README text |
| S-08 | INFO | A percent-encoded `file:` URI keeps its folder names in the digest, which stays out of git | Accepted by the main session, no text |
| A-03 | INFO | Do not edit the closed plan of 0053 | `plans/0053-plan.md` removed; 0053 Q-6 left out (section 13) |
| A-04 | INFO | Rollback per packet | Section 10 |

## Round 2 (spec-critic)

Verdict: PASS. C-1 (HIGH) closed.

| Id | Severity | What | Changed, or accepted why |
|---|---|---|---|
| R2-1 | MEDIUM | AC-13 did not allow the move of a finished spec to `specs/done/`; AC-13 | AC-13 now allows unchanged moves of finished specs to `specs/done/` |
| R2-2 | INFO | Stale gate sentence: round 2 still shown as due; section 14 | Section 14 replaced by the gate status line |
| R2-3 | INFO | A sentence in section 8 promised more than is delivered (packet and round naming); section 8 | Section 8 sentence now says the header tells the unit not to paste the column |
