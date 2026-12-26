# Reference: indexes and query plans (on demand)

Read this when the spec shows a new or changed table, index or migration, a query over more than 100,000 rows (starting value) or a reported slow query. If this file and `CLAUDE.md`, `.claude/rules/` or a signed spec disagree, the latter wins.

## Rules
- DBI-1: A spec has `Data touched: <table, change, size>` only for a new or changed table, index or migration, a query over more than 100,000 rows (starting value), or a reported slow query.
- DBI-2: Composite index: `equality columns before range`, sort columns between. Index the referencing column of a foreign key. Consider a `partial index`, `INCLUDE`, GIN, BRIN; do not `over-index`, each one costs writes.
- DBI-3: On a live PostgreSQL table use `CREATE INDEX CONCURRENTLY`, outside a transaction; a failed run leaves an invalid index to drop [S2]; on a partitioned table build per partition, then attach. `REFRESH MATERIALIZED VIEW CONCURRENTLY` needs a unique index on plain columns, without `WHERE` [S3].
- DBI-4: Evidence: same rows, query and parameters; plan node, estimated and actual rows, buffers, median of 3 runs after 1 warm-up (starting value), index size, insert cost. Without a real run the claim is `predicted`.
- DBI-5: `EXPLAIN (ANALYZE, BUFFERS)` [S4] and `SET STATISTICS XML ON` [S5] execute the statement: only on local synthetic data, writes also inside `BEGIN ... ROLLBACK`. Agents never connect to production; there the CEO runs plain `EXPLAIN` and removes literals.
- DBI-6: Use `keyset` paging (API-6), remove `N+1`; in EF Core `AsNoTracking` for reads, `HasIndex` in the model. `NOLOCK` is forbidden: it equals `READUNCOMMITTED`, which allows dirty reads [S6].
- DBI-7: The `connection pool` is sized for all instances together; the tenant is always set per transaction, never per session (ACC-4). Long transactions block vacuum.
- DBI-8: Only for a separate measurement database; an engineer's own plan runs on the project's compose database (SRV-1) with synthetic data. It is throwaway, run by `devops-sre` from a closed command list in a signed spec: tag and digest, no `ports:` key, `internal: true` network, no `.env`, no `${`, no bind mount except the script folder, no external volume, its own project name (`-p`). Another unit checks `docker compose config` and each `.sql` file (no shell, file or network access) first; it ends with `down -v` under that `-p`.
- DBI-9: `Not run in company trials:` names every engine.

## Check
- check DBI-1: the `Data touched:` line is present when its signal holds and absent otherwise.
- check DBI-2: column order follows the rule; each new index names the query it serves.
- check DBI-3: a live index build is concurrent and outside a transaction; no invalid index is left.
- check DBI-4: each speed claim has the named evidence from a real run, or says `predicted`.
- check DBI-5: the recorded runs used local synthetic data; no connection to production.
- check DBI-6: paging is keyset, no `N+1` in the changed path, no `NOLOCK` in the diff.
- check DBI-7: pool size times instance count fits the server limit; the tenant is set inside the transaction.
- check DBI-8: the compose config and each `.sql` file were checked by another unit before the run, and `down -v` ran after.
- check DBI-9: the report has the `Not run in company trials:` line.

## Not here
- Schema, locks and migrations: `.claude/skills/software-architecture/refs/data-core.md`.
- The local compose database: `.claude/skills/devops-sre/refs/linux-server.md`.
- Seed profiles for plan evidence: `.claude/skills/devops-sre/refs/local-infra.md` (LOC-12, LOC-14).

## Sources
- [S2] https://www.postgresql.org/docs/19/sql-createindex.html
- [S3] https://www.postgresql.org/docs/19/sql-refreshmaterializedview.html
- [S4] https://www.postgresql.org/docs/19/sql-explain.html
- [S5] https://learn.microsoft.com/en-us/sql/t-sql/statements/set-statistics-xml-transact-sql?view=sql-server-ver17
- [S6] https://learn.microsoft.com/en-us/sql/t-sql/queries/hints-transact-sql-table?view=sql-server-ver17
