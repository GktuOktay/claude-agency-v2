# Reference: data core (on demand)

Read this when the spec shows a new or changed table, a migration or a transaction. If this file and `CLAUDE.md`, `.claude/rules/` or a signed spec disagree, the latter wins.

## Rules
- DBC-1: One schema source: the ORM model and its migrations, or SQL migrations where there is no ORM. What the model cannot express is SQL inside a migration. The stack engineer writes both; `database-engineer` only proposes. Policies and grants are SQL in the same migration; CI fails on a tenant table without a forced policy. Generated SQL is read before it ships.
- DBC-2: Money is `NUMERIC` or minor units, an instant is `timestamptz`; unique, foreign key and check constraints live in the database.
- DBC-3: Key: `BIGINT` inside one database; `UUIDv7` [S1] when ids are created elsewhere; it reveals the creation time, and in SQL Server it is not sequential: keep it out of the clustered key.
- DBC-4: The spec names the `isolation level` per invariant. Default is an optimistic lock (`rowversion`, `xmin`); `FOR UPDATE SKIP LOCKED` is for work queues only. An invariant over several rows needs a constraint, a lock on the parent row, or `SERIALIZABLE` with bounded retry of the whole transaction.
- DBC-5: Migrations follow `expand/contract`, set `lock_timeout`, backfill and delete in batches. A destructive one (drop, truncate, narrowing, bulk overwrite or delete) is Lane 3, ships after no running version uses the data, and needs the CEO's explicit decision and a `backup-restore` proof (DBS-3) of a backup taken just before: `down` cannot restore dropped data.
- DBC-6: The application role has no DDL right; migrations use another role, whose credential the running application does not have. `row-level security` follows ACC-4.
- DBC-7: `soft delete` has a partial unique index and a purge rule; erasure reaches copies. Duties under `KVKK`: lawyer.
- DBC-8: Queries are parameterized, sort and field names allowlisted; request values are bound as typed scalars, never as operator, script or query language (`$where`, `query_string`). Credentials by variable name; no personal data or secret in logs.

## Check
- check DBC-1: every schema change is in a migration, a tenant table has a forced policy that CI checks (shared PostgreSQL; on another engine the central filter of ACC-4 with its tests), and the generated SQL was read.
- check DBC-2: money and instant columns use the named types; each unique, foreign key and check rule is a database constraint.
- check DBC-3: the key type matches where ids are created.
- check DBC-4: the spec names the isolation level per invariant; a test with parallel writers covers an invariant over several rows.
- check DBC-5: the migration expands before it contracts and sets `lock_timeout`; a destructive one has the CEO's decision and the restore proof. A backfill of tenant rows sets the tenant per batch or runs under a migration-only role that may bypass the policy; the policy is never switched off, and rows expected and rows changed are compared before the contract step.
- check DBC-6: the running application holds no migration credential and its role cannot run DDL.
- check DBC-7: the partial unique index and the purge rule exist; erasure covers each copy.
- check DBC-8: no query is built from request text; sort and field names come from an allowlist; logs hold no secret or personal data.

## Not here
- Indexes, plans and paging: `.claude/skills/software-architecture/refs/data-index-plan.md`.
- Backup, restore and copies of the data: `.claude/skills/software-architecture/refs/data-scaling-search.md`.

## Sources
- [S1] https://www.rfc-editor.org/rfc/rfc9562
