# 0040 notes: reasons, diagram, sources and input for 0041

Not criteria. The signed spec wins on any conflict. Written by `business-analyst` on 2026-12-20 from file reads only (no shell): nothing here was run.

## 1. Where `polyglot-engineer` is named
`grep -i polyglot` over the checkout before 0040 was drafted: 324 matching lines in 83 files, worktrees under `.claude/worktrees/` not counted.

| Area | Files (matching lines) | In 0040 |
|---|---|---|
| Caller list | `harness/policy.js` (1, line 417) | changed F1-T2, F4-T1 |
| Harness text and catalog | `harness/README.md` (1), `harness/agency/core.yml` (1), `harness/bin/site-data.js` (5: one card, three edge lines, one write-area line) | changed |
| Harness tests, name must be allowed | `host-gate.sh:308`, `policy-driver.js:443` | one name swapped on each line |
| Harness tests, outcome does not depend on the list | `host-gate.sh:593`, `policy-driver.js:444`, `guard.sh` (21 on 2026-12-21, incl. 0042 desk cases), `fixtures/loop/usage.test.js` (3, sample name from 0038) | lines unchanged, new cases added beside the first three; `usage.test.js` allowed in AC-11 |
| Unit | agent file (3), playbook (3), eval set (1) | removed after the port skill exists |
| Rules and other playbooks | `routing.md` (3), `software-architecture/SKILL.md` (2) | changed |
| Roster | `README.md` (1), six `profiles/` files (9), `site/index.html` (3, mostly the generated block) | changed |
| Live architecture docs | `STACK.md` (1), ADR 0001 (1), ADR 0002 (1) | row changed; one dated line added to each ADR |
| Unsigned drafts | 0005, 0006, 0007, 0019, 0026, 0027, 0028, 0029, 0033, 0037 (71 lines) | not edited (A-5); 0037 ships first with the old name |
| History | `specs/done`, `specs/active/0036`, `plans/`, `docs/kanit`, `docs/talent`, `docs/KARARLAR.md`, `docs/ACIK-ISLER.md`, old design documents | not edited |

No hit: `CLAUDE.md`, `harness/desk-policy.json`, `templates/`, `.agency/project.yml`, `.claude/settings.json`.

`UNLOCK_CALLERS` is read in one place, `policy.js:475`. The `guard.sh` results therefore do not depend on it. But at `guard.sh:558, 782, 783` the name stood for a listed enforcement caller ("an agent_type changes nothing"), so after the removal nothing would show that a listed caller gets no Bash opening. AC-10 repeats those three cases for `node-engineer`; the old lines stay, so no test line is changed beyond the two swaps. Cost: a stale name in a test. A red `guard.sh` stops F4-T1.

## 2. Order of the handover
### Who can write enforcement files at each step?
```mermaid
flowchart LR
  A[F1: old unit writes node unit and caller list] --> B{{CEO: new session}}
  B --> C[F2-T1: node-engineer edits policy.js]
  C -->|no refusal| D[F2, F3: units, catalog]
  C -->|refused or not found| X[dotnet-engineer reverts F1-T2, no merge, delta plan to the CEO]
  D --> E[F4-T1 to F4-T3: old unit removed]
  E --> F[Verification chain]
```
Description: the old unit is removed only after the new one has written an enforcement file in a new session. If that fails, the caller list goes back to the old four, nothing is merged and the CEO gets a delta plan. Text equivalent:

| Step | Writer | Caller list |
|---|---|---|
| before | polyglot-engineer | polyglot, dotnet, react, devops-sre |
| F1 | polyglot-engineer | the four plus node from F1-T2 on |
| restart | the CEO opens a session | five |
| F2-T1 to F3-T3 | node-engineer | five |
| F2-T1 fails | dotnet-engineer reverts F1-T2, job stops | polyglot, dotnet, react, devops-sre |
| F4-T1 to F4-T3 | node-engineer | node, dotnet, react, devops-sre |

That a new agent file needs a new session is taken from the brief and is tested by F2-T1. If the running session turns out to pick up the new unit, the restart costs nothing but is still done, because AC-8 asks for it.

Only `harness/policy.js` is an enforcement path here (`policy.js:24-26, 203-221`). Agent files, skills, rules, evals, profiles and the rest of `harness/` are product configuration: a signed spec opens them for any writing unit. They are still given to listed callers, so that one unit does all gated packets.

`git rm` is not in the engineers' allowed command lists and passes the host guard only through a known gap (`harness/README.md`, G-17). The packet names the three paths; a refusal stops the packet.

## 3. Reasons for the decisions
- **Why split here.** A full draft with the database unit and the data playbooks had 15 criteria and measured between 27,500 and 32,000 bytes. Gate findings add text, so a draft at the limit cannot take them. The split follows `routing.md`: the parts have different lanes. Only the caller list and its tests need Lane 3.
- **Why not leave the old name in the caller list.** That would avoid two changed test lines and possibly the CEO's merge. It would also leave an enforcement permission with no owner. The test expectation is a fact about the list, so it moves with the list; refusal cases are added. The two changed lines send the `main` PR to the CEO.
- **Type 1 decisions** (A-1 split, A-2 units without toolchain) go to the CEO in one line with the spec. Undo: draft 0041 first; or drop packet F2-T2 before signature.
- **Vue and Angular off by default.** Profiles decide which units a project install links. After the full global install every project still pays the index lines of all units, so being off saves no index cost there.
- **Index cost.** Agents: five in, one out. Skills: five in, one out. At 200 characters that is at most 1,600 net characters of description, about 400 tokens (ESTIMATE, characters / 4), before names. No measurement exists, so the spec claims none.
- **Port text as a reference file.** AGNCY's item asks for a skill. The installers link only skills that an agent lists in `skills:` (`install-project.sh:58`, `install-global.sh:115`), so an unlisted skill would be missing in project-only installs. `software-architecture/refs/` is linked with its playbook. Rejected: a copy in each playbook.
- **Rejected for enforcement writes:** nobody new, `dotnet-engineer` only; leaving the old name listed. **Rejected for Vue and Angular:** one shared playbook, because a unit loads its whole playbook at every dispatch. They name the `react-engineering` steps they need, so the rest of that file is not read.
- **PHP and Java.** The old playbook developed in any stack a signed spec named. No unit has that job after 0040, so this is a lost capability and a Type 1 assumption (A-8). Undo: open a unit.
- **Node only in `audit-heavy`.** Its `STACK.md` status is "değerlendir"; only the company's own harness work needs it by default.
- **Go to "değerlendir".** It has no toolchain and no trial, the same state as Flutter and Swift.
- **Start after 0042.** Draft 0042 edits `agency-config.js`, `site-data.js`, `guard.sh`, `harness/README.md`, `routing.md` and `site/index.html`, which 0040 also edits.
- **Pause in linked projects.** Their links and hooks point into this checkout, where the branch is worked on. Three gate reports proposed three scopes; the strictest was taken.
- **Packets split.** At 15 calls per file the old F3-T2 and F4-T1 passed the 120-call limit of draft 0038.
- **Escalation model** is `opus` per `routing.md`, not the items' model names.
- **RFC number.** AGNCY-12 cites RFC 7807. The spec uses the media type `application/problem+json` and no RFC number, so that no claim needs a source.
- **`npm ci --ignore-scripts`** is the default. A package that needs its install script is a project decision recorded as a ruling.

## 4. Where the items and the repo differ (the repo wins)
| Item | Says | Handling |
|---|---|---|
| AGNCY-6 | `brief-compiler` unit | a script in 0037 |
| AGNCY-6 | `api-doc-writer`; `live-support` removed | not in this scope and no such unit exists in `.claude/agents/`; to be decided separately |
| AGNCY-6 | 33 positions | not a target. 25 agent files today, plus `reader` if 0037 ships it; 0040 adds four net |
| AGNCY-10, 15 | escalation to a "frontier" model or Fable | `routing.md` Models: `opus` |
| AGNCY-12 | strict typing everywhere | not for `harness/`, which is dependency-free JavaScript |
| AGNCY-13 | Nuxt 3/4 | no version number without a source |
| AGNCY-14, 16, 17 | five UI skills, six data skills | merged, see section 5 |
| AGNCY-25 | release steps | `CLAUDE.md` rule 4 already separates preparation, approval and deploy; 0041 makes the playbook say so |

## 5. Input for spec 0041
Recommended shape: Lane 2, no caller-list change, no line changed under `harness/test/`. The catalog edits again send the `main` PR to the CEO, as 0030 did. If it passes 15 criteria, data comes first.

**Data part (AGNCY-15 to 17, merges draft 0033).**
- `database-engineer`: tools `Read, Grep, Glob, Write, Edit` (no Bash), writes `docs/data/` only, playbook `data-engineering`. It reviews schema, index, isolation and migration SQL and reads plans others produced. Called for a Lane 3 schema or scaling job, data shared by several services, or a destructive migration. Enabled in `audit-heavy`.
- Files: `data-engineering/SKILL.md`, a reference file `data-engineering/scaling-search.md` read only when named, `messaging-engineering/SKILL.md`. Six skills of the items become two index lines.
- Strings, from 0033 AC-2 plus AGNCY-16: `EXPLAIN (ANALYZE, BUFFERS)`, `SET STATISTICS XML ON`, `equality columns before range`, `partial index`, `INCLUDE`, `over-index`, `keyset`, `CREATE INDEX CONCURRENTLY`, `AsNoTracking`, `N+1`, `HasIndex`, `isolation level`, `rowversion`, `FOR UPDATE SKIP LOCKED`, `NUMERIC`, `timestamptz`, `UUIDv7`, `row-level security`, `NOLOCK` (prohibited), `soft delete`, `KVKK`, `connection pool`, `REFRESH MATERIALIZED VIEW CONCURRENTLY`.
- Reference file, from AGNCY-17: `replication lag`, `partitioning`, `sharding`, `failover`, `PITR`, `WAL`, `RPO`, `RTO`, `restore drill` (run by `devops-sre`), `strict mapping`, `alias`, `hypertable`, `ClickHouse`, `pgvector`, `HNSW`, `IVFFlat`, `embedding version`.
- Messaging, from 0033 AC-5 plus AGNCY-16: `cache-aside`, `jitter`, `stampede`, `maxmemory-policy`, `at-least-once`, `idempotency key`, `partition key`, `dead letter`, `outbox`, `prefetch`, `consumer lag`, `backoff`.
- Rules that came from the 0033 gates and must survive: evidence fields and the label `predicted` (AC-3 a); plans that execute the statement run inside `BEGIN ... ROLLBACK` (S-08); backup-restore proof, expand/contract, `lock_timeout`, batched deletes (S-07); safety content and its grep strings (S-06); no published port for the trial database (C1, S-01); closed Docker command list and static checks (S-02, S-13, S-14, S-16); `Data touched:` line only on named triggers (C2); advice step before the gates (C7); forbidden files for an advice review (S-09).
- 0033's packets name the old unit and edit its playbook; 0041 uses `node-engineer` and drops that pointer. Draft 0033 is untouched and is retired when 0041 is signed.

**Other parts.** AGNCY-14: one skill with a section per framework, so that one index line covers five items. AGNCY-23: `mobile-testing` should extend `mobile-common`. AGNCY-25: extend `devops-sre`; `linux-sysadmin` as its reference file. AGNCY-26: `graphic-designer` unit; `design-systems` should extend `product-design`, after reading what that playbook already covers. Maestro is already "dene" in `STACK.md`, while Detox is recorded there as not accepted; AGNCY-23 names both, so Detox needs the Architecture board.

## 6. Sources
- Items: the planning export for AGNCY-6, 9 to 17, 23, 25, 26, read as data.
- Pattern for a new unit: `specs/done/0030-python-engineer.md`; `.claude/agents/python-engineer.md`; `.claude/skills/python-engineering/SKILL.md`.
- Lint rules: `harness/bin/lint.js:48` (playbook format), `:205-216` (eval sets), `:691-711` (`index-budget`; `ok`/`WARN` prefixes at `:14`, `:277`); `eval.js:75` (`EVAL SET OK`); `check:141` (`CHECK GREEN (full)`).
- Catalog (line numbers of 2026-12-21, before 0042 merges): `agency-config.js` `recommendDesign` (264), `STACK_UNIT` (656, used at 706); `core.yml:6-7`; `onboarding.yml:20`; `site-data.js` `UNITS` (27-52), `EDGES` (77, unit edges 87-100), `WRITE` (113-116), `--check` (252).
- Caller list: `policy.js:416-417` (comment, `UNLOCK_CALLERS`), read at `:475`; row 2 `ANYWHERE` at `:26` holds `policy.js`.
- Links: `install-project.sh:58` (project install: listed skills only); `install-global.sh:115` (`--core-only`), `:147` (dead links), `:153` (full install links every skill folder).
- Run counts: `docs/kanit/0037-baseline.md:28` (83 runs) and `:3` (687 in total).
- Index budget and derived counts: `specs/done/0037-reading-cost.md` REQ-11, REQ-12, sections 7.4 and 7.5.

**Anchor re-check, 2026-12-21** (business-analyst, Grep/Read only, branch `spec/0042-modes-onboarding` with 0042 F1-T1 committed and `guard.js`/`guard.sh` edits uncommitted). Unchanged: `UNLOCK_CALLERS` and its comment line; `host-gate.sh:308-309` loop; `policy-driver.js:443-444`; `guard.sh:558, 782, 783`; `routing.md` "other stack" row (10), toolchain line (24), "Known blocker" bullet; 0042 E-1/E-2 touch only the Models section; `core.yml` `units:`/`stacks:`; onboarding `stacks` `options:`; `STACK.md:16, 18`; ADR 0001, 0002; `software-architecture/SKILL.md:14, 77` (the two lines of AC-5); python marker and `new package source -> CEO`. `modes.yml` names only gate and design units, so 0040 adds nothing there. `helper.js` and `detector.test.js` count units at run time (`helper.js:214, 233`; `detector.test.js:91`), so step 0's second condition already holds. Changed in the spec: Previous spec line; step 0 now waits only for 0042 and also needs it in `specs/done/` (its packets name the old unit, AC-11); AC-10 names the `for a in` line; AC-11 allows `usage.test.js`, a 0038 fixture whose name AC-10 forbids changing; §13 0039 line.

Not checked: whether Go or Rust is installed on the host; the byte sum of `CLAUDE.md` and `.claude/rules/*.md` against `SESSION_BUDGET` 33,539 after 0042 E-2 and 0040 R-1 to R-3 (no shell; AC-12 fails on a `WARN`); the step numbers 5, 6, 8, 9, 10, 12 of `react-engineering` after 0039; lines 0042 F1-T2 to F2-T1 still to change in `guard.sh`, `site-data.js`, `routing.md` and `harness/README.md` (re-check at F1-T1); the tool commands named in the playbooks, which are standard names and were not run.

## 7. Delta 2026-12-23
The signed text (sha256 `3b5812eb0727...`) no longer fits the base, because 0042, 0045, 0046 and 0048 were delivered before 0040. Four points change; the scope, `Unlocks:`, the lane and the number of criteria do not. Facts marked (session) come from the preparing session and were not re-run by `business-analyst`, which has no shell.

1. **AC-11, two more paths.** 0048 froze two roster files that hold the old unit name: `harness/test/fixtures/agency/roster-43fd998/core.yml` and `harness/test/fixtures/agency/roster-43fd998/profiles/mobile-studio.yml`. Evidence: 0048 CB-1 runs the two roster pins on these files, and CB-2 requires each to be a byte copy of the file at `origin/dev`, so 0040 may not edit the name out.
2. **AC-12, moves of shipped specs.** The moves of 0045, 0046 and 0048 to `specs/done/` reach `main` only with the next delivery, so `main...HEAD` shows them on this branch (session). Evidence: the signed AC-12 allowed status `D` for three paths only, and with `--no-renames` each move is one `D` and one `A`. Allowed are these three file names with an unchanged blob, no other shipped spec. "Any" means that a move already on `main` need not appear. 0042 is already in `specs/done/` on `main` (checked with `git ls-tree` on 2026-12-23), so its move is not in the list (F-1 of the spec-critic: checked, not confirmed).
3. **F4-T4, record files.** The chain also writes audit, quality and trial records. Evidence: 0042 has `docs/kanit/0042-audit.md` and `docs/kanit/0042-quality.md`; the signed list `{qa,appsec,folds}` has no such names.
4. **Section 9, row AC-7, method.** The 0045 guard refuses `recommendDesign` called from `node -e` in `auto` mode (session; 0045 REQ-2 covers inline programs that name `harness`). The value is read from the `design` block that `agency-config.js init --accept-all --answers '<file>'` prints. Evidence: `agency-config.js:720` sets that block from `recommendDesign` when the answers file has no `design` key; measured (session): vue and angular `penpot`, go `none`. AC-7 is unchanged. (F-2) Three runs, one answers file each, without a `design` key: `{"surface":"none","stacks":["vue"]}`, `{"surface":"none","stacks":["angular"]}`, `{"surface":"none","stacks":["go"]}`; expected under `design:` are `tool: penpot`, `tool: penpot`, `tool: none`. The surface must be `none`, because `recommendDesign` returns `penpot` for `web`, `mobile` and `both` whatever the stack is.
5. **Move commits (F-4).** The main session commits the moves of 0045, 0046 and 0048 unchanged before F1-T1, because the gate needs exactly one active spec; records of other specs stay off the 0040 branch (docs PR, rule 4 exception 2).

Section 6 step 0 stays as signed, because it is met: 0042 is on `main` and in `specs/done/` on `dev` (session).

spec-critic on the delta, round 1, 2026-12-23: 2 MEDIUM (F-1 not confirmed, F-2 folded), 1 LOW (F-3 folded in section 8), 1 INFO (F-4 folded); nothing HIGH, no round 2.
