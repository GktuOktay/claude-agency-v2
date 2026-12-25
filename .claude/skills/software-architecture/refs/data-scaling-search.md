# Reference: scaling, backup and search (on demand)

Read this when the spec shows a replica, a partition, a backup, search, analytics or vectors. If this file and `CLAUDE.md`, `.claude/rules/` or a signed spec disagree, the latter wins.

## Rules
- DBS-1: Order for load: measure, query and index, pool, larger server, cache, replica, `partitioning`, `sharding`; each step needs a measurement that the last was not enough. Retention may justify partitions, availability a replica. The partition key is in the main filters and in every unique key; old data leaves by dropping a partition. A retention policy (table, age) is decided once, by the CEO's signature on a Lane 3 spec; its job drops nothing before a restore proof (DBS-3), drops only partitions or chunks wholly older than that age and logs each drop; a changed table or age is a new policy; it drops nothing and alerts when a run would exceed the number of partitions the spec sets or the last backup failed. Every other drop falls under DBC-5 in full, each time.
- DBS-2: A replica has a stated `replication lag` limit, reads after own writes go to the primary, `failover` is tried; a replica is not a backup.
- DBS-3: The spec sets `RPO`, `RTO` and a backup lifetime. `PITR`, where used, needs a base backup and the log archive (`WAL` on PostgreSQL [S9]). Every backup is encrypted, away from the server, its key kept apart and never held by an agent, and not deletable by the server's account. `devops-sre` writes the `restore drill`; the CEO runs it on production backups; agents get only time and row counts. Before a restored database is used, erasures made after the backup are applied again, with retention purges and partition drops, from a list written in the same step as the erasure, kept away from the database and its server at least as long as the backups, holding only tenant, table, internal id, kind and time, never a name, e-mail or other content.
- DBS-4: First the database's own full-text search. A search or analytics store is a rebuildable copy fed by the outbox; each write carries the row version, so an old event never overwrites a newer one. Database row security does not reach a copy: every read is filtered on the server by tenant and caller scope (ACC-4, ACC-5), with a cross-tenant test per store.
- DBS-5: Elasticsearch: `strict mapping`, versioned index behind an `alias`, authenticated. Time series in the main database: `hypertable` with retention. `ClickHouse`: sort key follows the filters, bulk inserts; `ReplacingMergeTree` removes duplicates only at merge, at an unknown time [S10].
- DBS-6: Vectors: consider `pgvector` before a separate store; `HNSW` or `IVFFlat` [S11] by recall measured with the access filter on; store the `embedding version`; AI-8 applies.

## Check
- check DBS-1: every clause of DBS-1 is met, else `verdict: fail`; evidence: the measurement before each step taken, the main filters and unique keys, for a retention policy the signed spec, its restore proof, the job and its drop log, and for any other drop the evidence of check DBC-5.
- check DBS-2: the lag limit is written, a read after own write hits the primary, and the failover trial is recorded.
- check DBS-3: every clause of DBS-3 is met, else `verdict: fail`; evidence: the spec's `RPO`, `RTO` and lifetime, the backup settings (encryption, place, key holder, rights of the server's account), the drill text, the place and fields of the erasure list, its replay in the drill and, once production backups exist, the CEO's time and row counts; before that the drill is `not verified`.
- check DBS-4: a cross-tenant test per store returns nothing; an older event does not replace a newer row. A delete is a versioned event: an older update that arrives after it does not bring the row back.
- check DBS-5: mapping is strict and reads go through the alias; a time series table has retention; no query relies on merge-time deduplication.
- check DBS-6: recall was measured with the access filter on and the embedding version is stored.

## Not here
- Destructive migrations: `.claude/skills/software-architecture/refs/data-core.md`.
- Model calls and retrieval: `.claude/skills/software-architecture/refs/ai-engineering.md`.

## Sources
- [S9] https://www.postgresql.org/docs/19/continuous-archiving.html
- [S10] https://clickhouse.com/docs/engines/table-engines/mergetree-family/replacingmergetree
- [S11] https://github.com/pgvector/pgvector
