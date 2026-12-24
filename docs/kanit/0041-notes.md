# 0041 notes: item map, reasons, diagram and sources

Non-normative. The signed spec (`specs/draft/0041-data-and-release.md`, later `specs/active/`) wins. Notes for the UI and asset half: `docs/kanit/0044-notes.md`. Gate findings and rulings for both: `docs/kanit/0041-gates-r1.md`.

## 1. Item map
The items are planning text, read as data. Where an item and the repository differ, the repository wins.

| Item | Asks for | Where it went | Difference |
|---|---|---|---|
| AGNCY-6 (part) | two units | database unit: 7.1; graphic unit: 0044 | none |
| AGNCY-15 | `database-engineer` | 7.1, 7.4, REQ-2 to REQ-4 | escalation is `opus` (`routing.md`), not Fable; the unit reads plans others ran, because it has no Bash |
| AGNCY-16 | three data skills | `data-core.md`, `data-index-plan.md`, `cache-queue.md` | outbox, idempotency, retry: pointer to EVT-1 to 3 and ACC-4 of 0039 |
| AGNCY-17 | three data skills | `data-scaling-search.md` | no product is adopted; the board decides |
| AGNCY-25 | preparation, OK, deploy; `linux-sysadmin` | `release-steps.md`, `linux-server.md` | the item lets `devops-sre` deploy; `CLAUDE.md` rule 4 and `devops-sre/SKILL.md` say agents only prepare |

What draft 0033 leaves behind:

| 0033 content | Place in 0041 |
|---|---|
| Evidence fields, `predicted` (AC-3 a) | DBI-4 |
| Statements that execute, `BEGIN ... ROLLBACK` (S-08), no production connection (REQ-8) | DBI-5, REQ-8 |
| Backup-restore, expand/contract, `lock_timeout`, batches (S-07) | DBC-5 |
| Safety content (S-06) | DBC-8, CQ-4, DBS-4, DBS-5 |
| No published port, closed command list, static checks, own project name (C1, S-01, S-02, S-13, S-14, S-16) | DBI-8 |
| `Data touched:` only on named triggers (C2) | DBI-1 |
| Advice step before the gates (C7) | ADV-1, ADV-2, the `business-analysis` line |
| Forbidden files for an advice review (S-09, S-15) | ADV-3 |
| Pointer lines in engineer playbooks (AC-10) | dropped (R-3): the analyst's index of 0039 names the file in the packet |
| PostgreSQL trial | dropped, see R-4 below |

Draft 0033 is not edited by this delivery. The main session retires it when 0041 is signed.

## 2. Reasons
- **Split (gate round 1).** The folds did not fit one file of 25,000 bytes. The data and release half ships first because it holds both `appsec` HIGHs and every rule another unit waits for; the UI half depends on nothing in it except the shared index, catalog and routing files.
- **Lane 3.** `harness/agency/core.yml` must list every unit, and `harness/bin/site-data.js` holds the intro page entry. Both are under `harness/`, so `CLAUDE.md` rule 4 asks for Lane 3 and an `appsec` report on the PR head.
- **No enforcement file.** All changed paths are `harness/policy.js` row 4 (product config), or row 5 or 6. The caller list matters only for row 2, so any engineer with the signed spec can write them.
- **Start condition.** The index file and the "On demand" lines that 7.5 edits come from 0039 (on `main`), the engineer `node-engineer` from 0040 (draft; 0040 itself starts after 0042). If 0040 or 0042 is not on `main`: stop and report.
- **A-1 (Type 1).** The CEO runs the deploy. Undoing it means a change of the constitution, not of this spec.
- **REQ-2 triggers.** The CEO's limit is "Lane 3 or heavy data work". Heavy is made checkable: shared data, destructive migration, or a slow query the engineer could not fix.
- **Maker and verifier.** The database unit may design and later review the generated SQL. Its review is extra input; `qa-engineer` and `appsec` still verify.
- **R-1, references not skills.** Rejected: 13 new skills, because each costs a session index line in every project.
- **R-2, no architect design.** `routing.md` puts `software-architect` first in Lane 3. Here the content is rule text and a catalog entry; the board read the draft. `spec-critic` (C-17) judged it acceptable if the CEO is told.
- **R-3, engineer playbooks untouched.** The packet's Read cell names the file.
- **R-4, no trial.** The trial of 0033 needs Docker on the host, which an agent session may be refused, and a criterion must be provable by an agent session. The rules stay, the evidence waits for a real job with its own signed command list.
- **Default units.** `solo-web` and `mobile-studio` do not get the unit, so it costs no index line there.
- **Routing budget.** 0037 leaves 2,048 spare bytes for all rule files (`lint.js` `SESSION_BUDGET = 33539`); 0038 may take 850, 0040 500, 0042 500. That leaves 198. 0043 landed first, but its AC-13 caps its net `routing.md` growth at 8 bytes (it removed the `Order reasons:` line), so at least 190 remain. 0041 may take 140 and 0044 50; that fits. Not measured in bytes on the current tree (no shell in this unit).
- **Relation to 0043 (on `main`, 2026-12-21).** `harness/approval.js` reads only package lines 1 and 2 (`Deploy package: ... | Target: ... | Prepared by: devops-sre | Base: <commit>`, `Build checkout:`); the CEO's `sign-deploy` binds target, version, commit and the package hash, for 24 hours and one use. REL-2 uses the same four, once; the 24-hour window is stricter and does not conflict. So the `Release identity:` line of 7.5 goes after line 2 and repeats line 1 and `Base:`, adding the digest; the hash covers it, and the package cannot hold its own hash. REL-4 matches the template rule that the `CEO approval: [ ]` line stays empty.

## 3. Diagram
### Who does which step of a release?
```mermaid
flowchart LR
  P[Prepare: agents] --> R{Ready? REL-3}
  R -- no --> P
  R -- yes --> A{CEO approves one target, version, commit, package}
  A -- changed build or step --> P
  A -- yes --> D[CEO deploys]
  D --> C[Compare digest, health, errors]
  C -- mismatch --> B[CEO rolls back]
```
Description: a changed build always returns to preparation and loses its approval.

| Step | Owner | Result |
|---|---|---|
| Prepare | `devops-sre`, `tech-comms`, `marketing` | package, manual, announcement draft |
| Ready check | REL-3 list | ready or not ready |
| Approve | CEO | one target, version, commit and package, with its digest |
| Deploy, roll back | CEO | running version |
| Compare | `devops-sre`, from output the CEO passes on | match, or rollback proposal |

## 4. Sources, checked 2026-12-20
Opened by a separate source check before signature (C-3); this table replaces the scout packet. Numbers S12 to S16, S19 and S20 belong to 0044.

| Id | URL | What the page says (short) | Result | Rule |
|---|---|---|---|---|
| S1 | https://www.rfc-editor.org/rfc/rfc9562 | Section 5.7: UUIDv7 has a time-ordered field from the Unix epoch | confirmed | DBC-3 |
| S2 | https://www.postgresql.org/docs/19/sql-createindex.html | concurrent build not in a transaction block; a failure leaves an invalid index | confirmed (19) | DBI-3 |
| S3 | https://www.postgresql.org/docs/19/sql-refreshmaterializedview.html | `CONCURRENTLY` needs a unique index, columns only, no `WHERE` | confirmed (19) | DBI-3 |
| S4 | https://www.postgresql.org/docs/19/sql-explain.html | with `ANALYZE` the statement is executed | confirmed (19) | DBI-5 |
| S5 | https://learn.microsoft.com/en-us/sql/t-sql/statements/set-statistics-xml-transact-sql?view=sql-server-ver17 | the statements are executed, the plan is returned after | confirmed | DBI-5 |
| S6 | https://learn.microsoft.com/en-us/sql/t-sql/queries/hints-transact-sql-table?view=sql-server-ver17 | `NOLOCK` equals `READUNCOMMITTED`; dirty reads are allowed | confirmed, reworded: the claim stands in the `READUNCOMMITTED` section | DBI-6 |
| S7 | https://redis.io/docs/latest/develop/reference/eviction/ | `maxmemory-policy` decides what happens at the `maxmemory` limit | confirmed; the page has no version to pin | CQ-2 |
| S8 | https://kafka.apache.org/44/getting-started/introduction/ | a consumer reads the events of one partition in the order written | confirmed (4.4); old URL was only a redirect | CQ-3 |
| S9 | https://www.postgresql.org/docs/19/continuous-archiving.html | a base backup plus a continuous sequence of archived WAL files | confirmed (19) | DBS-3 |
| S10 | https://clickhouse.com/docs/engines/table-engines/mergetree-family/replacingmergetree | deduplication only during a merge, at an unknown time | confirmed | DBS-5 |
| S11 | https://github.com/pgvector/pgvector | HNSW: better speed and recall trade-off, slower build, more memory than IVFFlat | confirmed as a qualitative claim; version not verified, not pinned | DBS-6 |
| S17 | https://docs.docker.com/engine/network/packet-filtering-firewalls/ | packets to published ports are routed before the ufw rules apply | confirmed for ufw only; rule narrowed to UFW | SRV-3 |
| S18 | https://man.openbsd.org/sshd_config | names and defaults of the three options; password and keyboard-interactive login default to yes | confirmed; undated upstream page, so `sshd -T` on the host decides | SRV-4 |

**From the gates' own knowledge, no source opened:** UUIDv7 order in SQL Server (DBC-3), PostgreSQL does not index foreign keys itself (DBI-2), concurrent build on a partitioned parent (DBI-3), approximate vector indexes filter after the scan (DBS-6), write skew under an optimistic lock (DBC-4). They carry no number, so AC-9 does not ask for a source.

Numbers labelled `starting value`: 100,000 rows (draft 0033), 3 runs after 1 warm-up (draft 0033), disk alarm at 85% (example in the `devops-sre` playbook).

## 5. Not checked
- Anchor re-check, 2026-12-21, by search on the checked-out branch (0036 to 0039 and 0043 on `main`, 0042 signed and in delivery, 0040 draft). Still in place: the `software-architecture` "On demand" line (0039), the `business-analysis` standards-index line, the `standards-index.md` table and its REQ-5 line, the `devops-sre` template, the cited ids ACC-4, ACC-5, API-6, AI-8, EVT-1 to 3, EVT-5, TST-6, HRD-1, HRD-5, HRD-9, 0039 sections 7.1 and 7.3 and REQ-2 to REQ-8, lint's `standard playbook format` and `index-budget`, `eval.js` `EVAL SET OK` and `CASE <n> PASSED`, `install-global.sh --core-only` (with `software-architect` in the core set), `agency-config.js init` and `effective --json`, `site-data.js` `UNITS`, `WRITE`, `EDGES` and `--check`, 0040 AC-7, the six profile files and both existing eval sets.
- Changed and fixed: the start line (0043 merged; order 0042, 0040, 0041); the 7.5 `devops-sre` template edit (0043 fixed package lines 1 and 2); section 13 (0043 no longer a draft).
- 0042 overlap: it also edits `routing.md` (Models bullets E-1, E-2, not the table) and `site-data.js` (the `guard.js` and `session-start.js` entries); 0041 adds table rows and unit entries only. Its AC-5 and AC-6 literals list only units whose model differs from `balanced`; `database-engineer` is `sonnet` in frontmatter and in no mode, so they stay valid.
- 0040 is still a draft: if its R-1 to R-3 change the `routing.md` table again, the two rows of 7.5 are re-anchored before signature.
- Byte sizes (rule files, this spec) were not measured with `wc -c`; no eval or installer command was run while drafting.

Round 2 note: 0033 (`specs/draft/0033-data-messaging-playbooks.md`) is superseded by 0041; its status line is not edited here.
