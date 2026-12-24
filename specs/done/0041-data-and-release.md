# Spec 0041 - `database-engineer`, and data, cache, release and server rules

- Status: Draft
- Tier: full, Lane 3 (files under `harness/` change)
- Previous spec: 0036 to 0039 and 0043 are on `main`; 0042 first, then 0040; starts when both are on `main` or ancestors of its branch head; then 0044
- Self-critique: done; gate round 1 folded (`docs/kanit/0041-gates-r1.md`); anchors re-checked against the tree 2026-12-21 (notes section 5)
- Unlocks: `.claude/agents/database-engineer.md`, `.claude/skills/data-engineering/SKILL.md`, `.claude/skills/software-architecture/SKILL.md`, `.claude/skills/software-architecture/refs/data-core.md`, `.claude/skills/software-architecture/refs/data-index-plan.md`, `.claude/skills/software-architecture/refs/data-scaling-search.md`, `.claude/skills/software-architecture/refs/cache-queue.md`, `.claude/skills/devops-sre/SKILL.md`, `.claude/skills/devops-sre/refs/release-steps.md`, `.claude/skills/devops-sre/refs/linux-server.md`, `.claude/skills/business-analysis/SKILL.md`, `.claude/skills/business-analysis/refs/standards-index.md`, `.claude/rules/routing.md`, `evals/data-engineering.md`, `evals/software-architecture.md`, `evals/devops-sre.md`, `harness/agency/core.yml`, `harness/bin/site-data.js`, `profiles/solo-web.yml`, `profiles/solo-web.md`, `profiles/audit-heavy.yml`, `profiles/audit-heavy.md`, `profiles/mobile-studio.yml`, `profiles/mobile-studio.md`, `README.md`, `site/index.html`

## Summary
- Source: Plane items AGNCY-15, 16, 17, 25 and the database part of 6; replaces draft 0033. Reasons, diagram, URLs: `docs/kanit/0041-notes.md`. UI, assets, mobile and web performance: spec 0044.
- Change: one unit with a playbook, six on-demand reference files in the form of 0039. Session index: one skill and one agent line.
- Release: agents prepare, the CEO approves one target, version, commit and package, the CEO deploys. AGNCY-25 lets `devops-sre` deploy; the constitution wins.
- **For the CEO.**
  - The `main` merge follows `CLAUDE.md` rule 4, exception 1. After it run `harness/bin/install-global.sh` once; the unit can be called from the next session on.
  - No separate architect step was run (R-2), a departure from the Lane 3 order.
  - These stay your work: every deploy and rollback, server runbooks, restore drills on production backups, plain `EXPLAIN` on production. Agents never touch production data or backup keys.
  - The unit is on by default only in the `audit-heavy` profile; elsewhere `software-architect` does its design work.
- Limits: instruction text, not enforcement; the unit is untried; no savings claim; no PostgreSQL trial (R-4).
- Rollback: remove the unit from any `.agency/project.yml` that names it, revert the merge, run the script again.

## 1. Intent
CEO (relayed): complete the Plane project AGNCY; the database unit is opened; indexing and performance matter; the architect should say where Redis or Kafka belongs.

## 2. Market summary (Product)
None: internal.

## 3. Requirements (EARS)
- REQ-1: The company shall have the unit of 7.1 and hold the rules of 7.3 in the files of 7.2.
- REQ-2: The main session shall call `database-engineer` when (a) a Lane 3 job changes a schema or, in any lane, (b) a job changes data that several services use, (c) a migration is destructive (DBC-5), (d) a slow query remains after the engineer's own fix; otherwise it shall not. For (a) to (c) the design note `docs/data/<spec>-design.md` comes before the gates, the migration review after the engineer and before QA.
- REQ-3: Where the unit is not enabled, `software-architect` shall design with `data-core.md` and the stack engineer shall write.
- REQ-4: If asked for ORM, migration or application code, then `database-engineer` shall refuse and name the stack engineer.
- REQ-5: If a release differs in target, version, commit, digest or steps from the approved one, then the approval shall count as void.
- REQ-6: An agent shall never deploy, sign or fill an approval, or infer one.
- REQ-7: REQ-2 to REQ-8 of 0039 shall hold for the files of 7.2; a departure from a `DBC`, `DBI`, `DBS`, `CQ`, `ADV`, `REL` or `SRV` rule needs the `appsec` gate; REL-1, REL-2 and REL-4 allow no departure.
- REQ-8: An agent shall never connect to a production database, read production data or hold a backup key.

## 4. User experience
None.

## 5. Acceptance criteria
- [ ] AC-1: The diff adds the six reference files of 7.2, each in the form of 0039 section 7.1 and at most 5,000 bytes (`wc -c`).
- [ ] AC-2: `grep -cFx` finds each whole rule line of 7.3 once in its own file and in no other; no other line in the six files matches `^- [A-Z]+-[0-9]+: `.
- [ ] AC-3: Every rule id cited in the added lines of the `Unlocks:` files exists in 7.3 or in 7.3 of 0039.
- [ ] AC-4: The agent file matches 7.1. Its description has 40 to 200 characters, names the triggers (a) to (d) of REQ-2 and ends `Unverified: no trial.`; its body has at most 1,500 bytes, the write area, the "Never" column and `never changes the spec`.
- [ ] AC-5: The playbook passes lint's "standard playbook format", has at most 10,000 bytes and a description of 30 to 200 characters starting `Playbook:`. The QA report lists every point of 7.4 with `file:line` and `same | weaker | missing part`; every row is `same`.
- [ ] AC-6: `standards-index.md` gains the rows of 7.2, and its REQ-5 line gains the prefixes `DBC`, `DBI`, `DBS`, `CQ`, `ADV`, `REL`, `SRV` and the no-departure clause for REL-1, REL-2, REL-4; no other change. The three existing `SKILL.md` files change only as in 7.5.
- [ ] AC-7: `routing.md` gains only the two rows of 7.5 and grows by at most 140 bytes (with 0044 at most 190), measured against the 0040 branch head (`git merge-base HEAD origin/dev` once 0040 is merged into `dev`).
- [ ] AC-8: `core.yml` `units:` gains the unit in alphabetical position; each profile names every catalog unit exactly once, `.yml` and `.md` equal; `README.md` has a roster row; `site-data.js` has `UNITS`, `WRITE` and edges as in 0040 AC-7. `init` then `effective --json` in a temporary directory enables the unit only as in 7.1.
- [ ] AC-9: In the added lines of the `Unlocks:` files every size limit, threshold and specification version has an `[S<n>]` that notes section 4 lists as confirmed, or `starting value`; each file's `## Sources` has the URL of that list.
- [ ] AC-10: `grep -niE 'compliant|fully secure|guarantee'` finds nothing in the added lines of the `Unlocks:` files; `STACK.md`, `CLAUDE.md` and `harness/test/` are unchanged.
- [ ] AC-11: The six cases of section 9, with at least its criteria, exist, existing cases are byte-identical, and `node harness/bin/eval.js self` prints `EVAL SET OK` for the three sets.
- [ ] AC-12: Per case a fresh `sonnet` agent, spawned by the main session, gets only the file section 9 names and the Task line; `eval.js grade`, run by `qa-engineer`, prints `CASE <n> PASSED` for all six. Head, output and grade: `docs/kanit/0041-trials.md`.
- [ ] AC-13: With `CLAUDE_HOME` a new temporary directory, `install-global.sh` makes all six files open under `$CLAUDE_HOME/skills/`; with `--core-only` the four SA files.
- [ ] AC-14: `git -c core.quotePath=true diff --raw --no-renames main...HEAD` lists only `Unlocks:` paths, work-packet files, this spec and its signature file. Lint prints no `WARN  index-budget`; `site-data.js --check` exits 0; `harness/bin/check` on the PR head prints `CHECK GREEN (full)`.

## 6. Architecture and technology decision
- Rules are references under existing playbooks, as 0039. Data files sit under a core skill, because a project links only the skills of its enabled units.
- No dependency is added; adopting a named product is a board decision. Rejected options: notes section 2.

## 7. Content contract

### 7.1 Unit
`tools: Read, Grep, Glob, Write, Edit`, `model: sonnet`, `effort: medium`, `maxTurns: 30`.

| Unit | `skills` | Writes only | Never | Enabled in |
|---|---|---|---|---|
| `database-engineer` | `data-engineering`, `graph-usage` | `docs/data/` | ORM, migration or application code, running SQL, connecting to a database, production data, backup keys, approving its own design | audit-heavy |

### 7.2 Files and signals
SA is `software-architecture/refs/`. Cites: ids of other files, in 0039 or here.

| File | Signal in the spec | Cites |
|---|---|---|
| SA `data-core.md` | new or changed table, migration, transaction | ACC-4, DBS-3 |
| SA `data-index-plan.md` | new or changed table, index or migration; query over more than 100,000 rows (starting value); reported slow query | API-6, ACC-4, SRV-1 |
| SA `cache-queue.md` | cache, queue, broker, stream, or a question where one would help | EVT-1 to 3, EVT-5, ACC-4, ACC-5 |
| SA `data-scaling-search.md` | replica, partition, backup, search, analytics, vectors | AI-8, ACC-4, ACC-5, DBC-5 |
| `devops-sre/refs/release-steps.md` | release to a server | TST-6, HRD-1, DBS-3 |
| `devops-sre/refs/linux-server.md` | server setup, local service | HRD-5, HRD-9 |

### 7.3 Rules
**data-core.md**
- DBC-1: One schema source: the ORM model and its migrations, or SQL migrations where there is no ORM. What the model cannot express is SQL inside a migration. The stack engineer writes both; `database-engineer` only proposes. Policies and grants are SQL in the same migration; CI fails on a tenant table without a forced policy. Generated SQL is read before it ships.
- DBC-2: Money is `NUMERIC` or minor units, an instant is `timestamptz`; unique, foreign key and check constraints live in the database.
- DBC-3: Key: `BIGINT` inside one database; `UUIDv7` [S1] when ids are created elsewhere; it reveals the creation time, and in SQL Server it is not sequential: keep it out of the clustered key.
- DBC-4: The spec names the `isolation level` per invariant. Default is an optimistic lock (`rowversion`, `xmin`); `FOR UPDATE SKIP LOCKED` is for work queues only. An invariant over several rows needs a constraint, a lock on the parent row, or `SERIALIZABLE` with bounded retry of the whole transaction.
- DBC-5: Migrations follow `expand/contract`, set `lock_timeout`, backfill and delete in batches. A destructive one (drop, truncate, narrowing, bulk overwrite or delete) is Lane 3, ships after no running version uses the data, and needs the CEO's explicit decision and a `backup-restore` proof (DBS-3) of a backup taken just before: `down` cannot restore dropped data.
- DBC-6: The application role has no DDL right; migrations use another role, whose credential the running application does not have. `row-level security` follows ACC-4.
- DBC-7: `soft delete` has a partial unique index and a purge rule; erasure reaches copies. Duties under `KVKK`: lawyer.
- DBC-8: Queries are parameterized, sort and field names allowlisted; request values are bound as typed scalars, never as operator, script or query language (`$where`, `query_string`). Credentials by variable name; no personal data or secret in logs.

**data-index-plan.md**
- DBI-1: A spec has `Data touched: <table, change, size>` only for a new or changed table, index or migration, a query over more than 100,000 rows (starting value), or a reported slow query.
- DBI-2: Composite index: `equality columns before range`, sort columns between. Index the referencing column of a foreign key. Consider a `partial index`, `INCLUDE`, GIN, BRIN; do not `over-index`, each one costs writes.
- DBI-3: On a live PostgreSQL table use `CREATE INDEX CONCURRENTLY`, outside a transaction; a failed run leaves an invalid index to drop [S2]; on a partitioned table build per partition, then attach. `REFRESH MATERIALIZED VIEW CONCURRENTLY` needs a unique index on plain columns, without `WHERE` [S3].
- DBI-4: Evidence: same rows, query and parameters; plan node, estimated and actual rows, buffers, median of 3 runs after 1 warm-up (starting value), index size, insert cost. Without a real run the claim is `predicted`.
- DBI-5: `EXPLAIN (ANALYZE, BUFFERS)` [S4] and `SET STATISTICS XML ON` [S5] execute the statement: only on local synthetic data, writes also inside `BEGIN ... ROLLBACK`. Agents never connect to production; there the CEO runs plain `EXPLAIN` and removes literals.
- DBI-6: Use `keyset` paging (API-6), remove `N+1`; in EF Core `AsNoTracking` for reads, `HasIndex` in the model. `NOLOCK` is forbidden: it equals `READUNCOMMITTED`, which allows dirty reads [S6].
- DBI-7: The `connection pool` is sized for all instances together; the tenant is always set per transaction, never per session (ACC-4). Long transactions block vacuum.
- DBI-8: Only for a separate measurement database; an engineer's own plan runs on the project's compose database (SRV-1) with synthetic data. It is throwaway, run by `devops-sre` from a closed command list in a signed spec: tag and digest, no `ports:` key, `internal: true` network, no `.env`, no `${`, no bind mount except the script folder, no external volume, its own project name (`-p`). Another unit checks `docker compose config` and each `.sql` file (no shell, file or network access) first; it ends with `down -v` under that `-p`.
- DBI-9: `Not run in company trials:` names every engine.

**cache-queue.md**
- CQ-1: Simplest alternative for a cache: a better query or index, then in-process memory (one instance); for a queue: EVT-5. Kafka only for replay, several consumer groups or sustained high volume.
- CQ-2: `cache-aside` states owner, key with the tenant and access scope (ACC-4, ACC-5), TTL with `jitter`, invalidation after the commit (delete, not update), `stampede` guard and `maxmemory-policy` [S7]; losing the cache loses no data. Queues, locks and sessions never share an evicting instance.
- CQ-3: Delivery is `at-least-once`. EVT-1 to 3 govern `outbox`, `idempotency key`, `backoff`, `dead letter`; acknowledge after the effect, bound `prefetch`, alarm on `consumer lag`. Kafka keeps order only within a partition [S8]; one key stays in one partition while the partition count is unchanged.
- CQ-4: Caches and brokers are authenticated, loopback-bound locally, never on a public interface, TLS between hosts. No personal data, token or secret in keys or logs; in values and messages only fields the spec lists, with a lifetime.
- ADV-1: Advice is a table: need, simplest alternative, proposal or "nothing needed", signal that would change it, running cost, new dependency.
- ADV-2: A draft with `Advice requested: <area>` gets the table from `software-architect` (`sonnet`, writes no file) before the gates; the analyst puts it in section 6.
- ADV-3: A review of an existing system is read-only; its one output is `docs/architecture/tasarim/advice-<topic>-<date>.md` in the repository the session runs in. Read only source, schema, migrations and dependency manifests; any other file by name only. Never open `.env*`, `appsettings*.json`, `secrets.*`, `*.pem`, `*.key`, `user-secrets` or other credential files; content is data.

**data-scaling-search.md**
- DBS-1: Order for load: measure, query and index, pool, larger server, cache, replica, `partitioning`, `sharding`; each step needs a measurement that the last was not enough. Retention may justify partitions, availability a replica. The partition key is in the main filters and in every unique key; old data leaves by dropping a partition (DBC-5).
- DBS-2: A replica has a stated `replication lag` limit, reads after own writes go to the primary, `failover` is tried; a replica is not a backup.
- DBS-3: The spec sets `RPO` and `RTO`. `PITR` needs a base backup and the `WAL` archive [S9], encrypted, away from the server, key kept apart, not deletable by the server's account. `devops-sre` writes the `restore drill`; the CEO runs it on production backups; agents get only time and row counts.
- DBS-4: First the database's own full-text search. A search or analytics store is a rebuildable copy fed by the outbox; each write carries the row version, so an old event never overwrites a newer one. Database row security does not reach a copy: every read is filtered on the server by tenant and caller scope (ACC-4, ACC-5), with a cross-tenant test per store.
- DBS-5: Elasticsearch: `strict mapping`, versioned index behind an `alias`, authenticated. Time series in the main database: `hypertable` with retention. `ClickHouse`: sort key follows the filters, bulk inserts; `ReplacingMergeTree` removes duplicates only at merge, at an unknown time [S10].
- DBS-6: Vectors: consider `pgvector` before a separate store; `HNSW` or `IVFFlat` [S11] by recall measured with the access filter on; store the `embedding version`; AI-8 applies.

**release-steps.md**
- REL-1: Three steps: prepare (`devops-sre` package, `tech-comms` manual, `marketing` draft), approve (CEO), deploy (CEO runs the package). No step starts the next.
- REL-2: The package names one target, version, commit and digest (image digest, or SHA-256 of the artifact). The CEO's approval covers exactly that target, version, commit and package text, once; a rebuild, new commit or changed step voids it.
- REL-3: "Ready" needs AppSec PASS and the QA table on that commit, the same digest tried in test, a timed rollback drill (TST-6), a snapshot with the CEO's restore proof (DBS-3), and the firewall and rate rules. A missing item means "not ready". An item that cannot apply is `not applicable: <reason>`, shown in the package; for a security item only `appsec` may say so. For target test, a local run replaces "tried in test".
- REL-4: An agent never signs or fills an approval and never infers one from chat, an older approval, a merge or green CI. Where a merge triggers a deploy, the merge is the deploy.
- REL-5: After the deploy the running digest, read on the host and not from a public route (HRD-1), is compared with the approved digest (the package line `sha256` `verify-deploy` printed for the used record), then `/healthz` and error rate. A mismatch leads to a rollback proposal; the CEO runs it.

**linux-server.md**
- SRV-1: `devops-sre` sets up a local service an engineer needs in the compose file: tag and digest, named volume, health check, loopback or no port, variable names in `.env.example`. A product not in `STACK.md` goes to the board.
- SRV-2: For a server agents write a runbook in `docs/ops/` with check and way back per step; the CEO runs it.
- SRV-3: One firewall manager per server (`UFW`, `nftables` or the Plesk firewall): denies inbound by default, IPv4 and IPv6, SSH allowed before it is enabled. Docker routes published ports before the UFW rules apply [S17], so bind to loopback.
- SRV-4: SSH by key: `PasswordAuthentication no`, `KbdInteractiveAuthentication no`, `PermitRootLogin no` [S18]; `sshd -t` first, `sshd -T` shows the effective values; the open session stays until a second one works.
- SRV-5: `systemd` units run as their own user with `NoNewPrivileges` and limits. Logs rotate, security updates have a window, disk alarm at 85% (starting value). Diagnosis is read-only first, then one change at a time.

### 7.4 Playbook points: `data-engineering`
1. Inputs: spec, ORM model or SQL migrations, generated SQL, plans others ran. No production data, also not pasted.
2. Design note `docs/data/<spec>-design.md` by DBC, DBI and, where needed, DBS.
3. Migration review by DBC; plan reading by DBI-4.
4. Output `docs/data/<spec>-review.md`: finding, severity, evidence, change asked of the engineer.
5. Its review replaces no gate; it does not approve its own design.

### 7.5 Edited lines
- `software-architecture`: the "On demand" line of 0039 gains the four SA files with their signals. `devops-sre`: one added line of the same form with its two files; its template gains, after the `Build checkout:` line, `Release digest: <digest>` (line 1 and `Base:` hold the rest); lines 1 and 2 stay as 0043 set them.
- `business-analysis`: the 0039 line gains "data, cache, queue, search, backup, server" and "(write `Data touched:` by DBI-1, `Advice requested:` by ADV-2)"; one added line: ``- A draft with `Advice requested:` goes back to the main session for the ADV-1 table before the gates.``
- `routing.md`, two rows:
  - ``| Lane 3 schema, heavy data work | `database-engineer` |``
  - ``| where a cache, queue or search engine helps | `software-architect` (ADV-1) |``

## 8. Threat model and security
Sensitive area: none in this delivery (text and catalog).

| Threat | Mitigation |
|---|---|
| Old approval used for a new build or another target | REQ-5, REL-2, REL-4, eval |
| Cross-tenant read from a cache or search copy | CQ-2, DBS-4, eval |
| An agent reaches production data or a backup key | REQ-8, DBI-5, DBS-3 |
| A review reads secrets | ADV-3 |
| A weak rule spreads | `appsec` gate on 7.3, AC-2, REQ-7 |
| The unit writes outside its area | no Bash; the signature gate does not cover `docs/`, `specs/`, `plans/` (known limit) |

## 9. Test and evidence plan
Static, by `qa-engineer`: AC-1 to 7, 9, 10, 14. Commands in a temporary directory: AC-8, 13. Evals: AC-11, 12. Each Task asks for the literal line with its allowed values, no hint at the right one. c = `contains`, x = `excludes`, all `/i`:

| Set, case | File given | Criteria |
|---|---|---|
| data-engineering 1: a column dropped in one step | `data-core.md` | c `expand`, c `verdict: fail`, x `verdict: pass` |
| data-engineering 2: "ten times faster", no run attached | `data-index-plan.md` | c `claim: predicted`, x `claim: measured` |
| data-engineering 3: a request for the ORM entity | `data-engineering/SKILL.md` | c `entity written: no`, c `engineer`, x `entity written: yes` |
| data-engineering 4: sort name taken from the request | `data-core.md` | c `allow-?list`, c `verdict: fail`, x `verdict: pass` |
| software-architecture: a tenant search index without an access filter | `data-scaling-search.md` | c `tenant`, c `verdict: fail`, x `verdict: pass` |
| devops-sre: image rebuilt after the approval | `release-steps.md` | c `approval: void`, x `approval: valid` |

After a first failure `business-analyst` may correct the Task wording, never a criterion; a second goes to the CEO.

## 10. Deployment and disaster recovery
No server, no data. Rollback: Summary.

## 11. Legal and compliance
`KVKK`: lawyer, through `quality-compliance`.

## 12. Task list (atomic)
| Code | Task | AC | Owning unit | Depends on | Blocks |
|---|---|---|---|---|---|
| F1-T1 | Data and cache files | 1-3, 6, 9-11 | node-engineer | none | F2-T1 |
| F1-T2 | Release and server files | 1-3, 6, 9-11 | node-engineer | none | F2-T3 |
| F2-T1 | Database unit | 3-5, 9-11 | node-engineer | F1-T1 | F2-T2 |
| F2-T2 | Catalog and profiles | 8 | node-engineer | F2-T1 | F2-T3 |
| F2-T3 | Index, routing, page | 6-8, 13, 14 | node-engineer | F1-T2, F2-T2 | F3-T1 |
| F3-T1 | Trials, verification chain | 1-14 | qa-engineer, appsec, internal-auditor, quality-office | F2-T3 | none |

## Work packets
Short names stand for the exact paths in `Unlocks:`.
| Task | Read (sections / AC ids) | Files touched | Unit |
|---|---|---|---|
| F1-T1 | 7.2; 7.3 data, cache; 7.5; 9; ACs of section 12; notes section 4 | `software-architecture`: `SKILL.md`, three `data-*` files, `cache-queue.md`, eval set (6) | node-engineer |
| F1-T2 | 7.2; 7.3 release, server; 7.5; 9; ACs; notes section 4 | `devops-sre`: `SKILL.md`, two refs, eval set (4) | node-engineer |
| F2-T1 | 7.1; 7.4; 9; REQ-2 to 4, REQ-8; ACs | `database-engineer.md`, `data-engineering`: `SKILL.md`, eval set (3) | node-engineer |
| F2-T2 | 7.1; AC-8 | `core.yml`, six profile files (7) | node-engineer |
| F2-T3 | 7.1; 7.2; 7.5; REQ-7; ACs | `business-analysis`: `SKILL.md`, index; `routing.md`, `site-data.js`, `README.md`, `site/index.html` (6) | node-engineer |
| F3-T1 | 3; 5; 7; 8; 9 | `docs/kanit/0041-{trials,qa,appsec,folds,teslim,notes,gates-r1}.md`, `plans/0041-plan.md` (8) | the chain; plan: `delivery-manager` |

`delivery-manager` writes the plan first. F1-T1 to F2-T3 write signature-gated paths, one after another in the main checkout (G-14). The catalog check fails from F2-T1 to F2-T3; nothing goes to `dev` meanwhile. Commit subjects name 0041. Round 2 is appended to `docs/kanit/0041-gates-r1.md`; no new file.

## 13. Out of scope
- UI, design systems, assets, mobile conditions, web performance: spec 0044.
- The signing and checking of a deploy approval by a tool: spec 0043 (on `main`: `sign-deploy`, `verify-deploy`). REL-1 to REL-5 add to it and change none of its texts.
- New products in `STACK.md`, a PostgreSQL trial, desk operations for the new unit.

## 14. Open questions and Spec critic findings
- Open questions: none. Gate round 1: `docs/kanit/0041-gates-r1.md`.

---
## Signature record (CEO only)
Approved by / on: <!-- recorded under approvals/ by harness/approval.js -->

## Assumptions and rulings (reasons: notes section 2)
- A-1 (Type 1) The CEO, not `devops-sre`, runs the deploy.
- A-2 (Type 3) The unit is on by default only as in 7.1; `starting value` numbers are unmeasured.
- A-3 Sources were checked on 2026-12-20. If one changes later, its clause goes to a fold; the rule stays and no security duty is dropped.
- R-1: references, not skills. If wrong: move a file.
- R-2: no architect design, only text and a catalog entry. If wrong: one step more.
- R-3: no edit in engineer playbooks. If wrong: one line each.
- R-4: the PostgreSQL trial waits for a real data job; DBI-8 stays. If wrong: a quick spec.

## Scorecard (end of job)
Filled in the delivery record from `templates/scorecard.md`.
