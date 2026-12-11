# 0017 Delta 5: drop the 0016 pilot gate from P-5 (CEO 2026-12-07)

Target: `specs/active/0017-desk-rollout.md` (Lane 3), working tree of branch `spec/0017-p5`. The edits below are already applied to the spec text (not committed). `Status:` is set to `Awaiting approval`. The CEO re-signs; the old signature no longer verifies on this text.

## Why
- Deadlock. 0016 Pilot B (0016 AC-43, T-15) needs a real lane 1 or 2 job with its own signed spec. The harness allows one active spec, and 0017 holds that slot. 0017 P-5 waited for `docs/kanit/0016-pilot.md` on `main` (0016 AC-45). Neither can start first.
- CEO decision (2026-12-07): (1) P-5's only precondition is a valid `.agency/project.yml` on the PR 2 head; (2) 0016 Pilot B runs after 0017 closes, and its job is spec 0028 (`specs/draft/0028-chore-agent.md`); (3) the CAG→AGNCY deviation is recorded as a note for the pilot evidence (D-1 below).
- State: PR 1 (P-1..P-4) is merged to `main` (#70) and its QA, AppSec and audit chain is clean. `.agency/project.yml` exists and validates, but it is untracked.

### In what order does delivery run after Delta 5?
```mermaid
flowchart LR
  A[PR 1 merged #70] --> B{CEO re-signs 0017}
  B --> C[P-5a migrate + commit project.yml] --> D[P-5b freeze]
  D --> E[qa-engineer on PR 2 head] --> F{CEO merges PR 2}
  F --> G[0017 to done] -.-> H[0016 Pilot B: job 0028]
```
Description: the pilot no longer gates P-5. It runs after 0017 closes, as the next active spec. Diamonds are CEO steps. The dashed edge marks planned work outside this spec.
Text equivalent: 1. PR 1 merged. 2. CEO re-signs. 3. P-5a migrates items and commits `.agency/project.yml`. 4. P-5b freezes the md files. 5. QA reviews the PR 2 head. 6. CEO merges PR 2. 7. 0017 moves to `specs/done/`. 8. Later: 0016 Pilot B with spec 0028.

## Edits (old → new)
| # | Spec line | Old | New |
|---|---|---|---|
| E-1 | 3, header | `- Status: Draft` | `- Status: Awaiting approval` |
| E-2 | 13, Summary Preconditions | `P-5 waits for \`docs/kanit/0016-pilot.md\` on \`main\` (0016 AC-45) and a valid \`.agency/project.yml\` here.` | `P-5 waits for a valid \`.agency/project.yml\` on the PR 2 head (Delta 5).` |
| E-3 | 120, §10 | `PR 2 after pilot evidence: P-5a, P-5b, …` | `PR 2: P-5a, P-5b, …` (rest of the line unchanged) |
| E-4 | 148, P-5a row | Task `P-5a [P-4 on main, pilot evidence]`; Files `` `docs/desk/drafts/0017-migration.md`, desk via `tt` `` | Task `P-5a [P-4 on main]`; Files `` `docs/desk/drafts/0017-migration.md`, `.agency/project.yml`, desk via `tt` `` |
| E-5 | 164, Assumptions | `…unmeasured; pilot contradiction → delta plan.` | `…unmeasured; Pilot B contradiction → new spec.` |
| E-6 | 166, Assumptions | `- Type 1: P-5 after 0016 pilot evidence, PR 2 (§10).` | `- Delta 5 (CEO 2026-12-07): \`docs/kanit/0017-delta.md\`; re-sign.` |

Not changed: `Unlocks:`, REQ-1..15, AC-1..15 (count 15), §7, §8, §9, P-1..P-4, P-5b, P-6, the §10 undo table, §14. A grep for `pilot` in the spec finds only E-5.

Size: the spec is 25,561 to 25,580 bytes after the edits (byte-regex bounds, not `wc`), so it stays under the lint cap `MAX_BYTES = 25600` (`harness/bin/lint.js:503`). Headroom is at most 39 bytes, so any later fold goes to `docs/kanit/0017-folds.md`, not into the spec.

## Rationale per edit
- E-2, E-3, E-4 (task cell): these apply CEO decision (1). The PR 2 head must carry the config, so the precondition is checked on the PR 2 head, not on the working tree ("here").
- E-4 (files cell): `.agency/project.yml` is untracked today, and no packet named it. The new precondition can be met only if a packet commits it. It is committed as is (content unchanged, already valid). P-5a owns it because the `tt` migration reads it first. Ruling: the P-5a unit commits it as is — Why: otherwise no packet can meet the precondition, and the changed file would fall outside the work-packet files on the PR 2 diff — Cost if wrong: one more file in PR 2, which the CEO merges by hand anyway (§10).
- E-5: once the pilot runs after 0017 closes, a delta plan on 0017 is no longer possible. A limit that Pilot B contradicts goes to a new spec.
- E-6: the old Type 1 assumption is now void. The pointer leads to this record. The PR 2 part of the old assumption is kept in §10.

## Impact on acceptance criteria
- No AC text changes. AC-1 (migration) and AC-2 (freeze on the real files) are still proven on the PR 2 head. AC-9 (digest line count after the CEO step, P-6) is unchanged. This matches audit A-7 (`docs/kanit/0017-audit.md:21`) and QA (`docs/kanit/0017-qa.md:47`).
- Loosening, stated explicitly: no acceptance criterion is removed or loosened. One delivery gate is removed: the precondition "`docs/kanit/0016-pilot.md` on `main` (0016 AC-45)". It was never an AC of 0017. It was the gate that let pilot evidence (digest size, context cost, secret hits on a real job) stop P-5 before the md freeze. After Delta 5, the P-5 migration and freeze run with no pilot measurement, and any contradiction the pilot finds later is handled by a new spec (E-5). The CEO accepts this loss by re-signing.
- Added: E-4 adds one file to P-5a's files. This grows the work-packet files, which is a scope change under the constitution's Folds rule. It is covered by this re-sign and does not change `Unlocks:`.

## Notes for the 0016 pilot evidence (`docs/kanit/0016-pilot.md`, to be read by T-15/T-16 QA)
- D-1 project code: 0016 AC-43 says onboarding creates `.agency/project.yml` with `code: CAG`. The existing TabTab project for this repo is `AGNCY`, and the config that P-5a commits uses `code: AGNCY` with backend `tabtab` (main session's facts, 2026-12-07; this unit did not read the file). The pilot evidence records AGNCY as the code under test. It also states whether the AC-43 touch count was taken against this existing project or a newly created one. (CEO 2026-12-07)
- D-2 md records frozen before Pilot B: 0016 REQ-42 and AC-43 assume that during Pilot B "the constitution's md records are still written alongside the desk", and AC-45 (c) compares the md records with the desk one to one. After 0017 PR 2, P-5b freezes `STATE.md`, `docs/ACIK-ISLER.md` and `docs/KARARLAR.md` (backend `tabtab`, §7.3), and the constitution (PR 1, AC-3) already sends decisions, delivery records and stop-time state to the desk. So job 0028 writes no md record, and AC-45 (c) can check only its second half (no stray md record file). This is a consequence of decision (2), and it is open for the main session (Q-1).
- D-3 0016 AC-45 says that all exit criteria "must hold for 0017 to be written". 0017 was written, signed and PR 1 was merged before the pilot ran. The order is reversed by CEO decision. The pilot evidence states this.

## Gate re-run ruling (routing: Fix rounds, Every lane)
Ruling: run one `spec-critic` pass, fresh context, on this file plus the spec diff (E-1..E-6). Do not re-run `appsec`, `architecture-board` or any PR 1 post-signature gate. PR 2 keeps its §10 chain (`qa-engineer` on the PR 2 head, CEO merge). — Why: the delta changes delivery order, one precondition and one committed config file. It touches no code, trust boundary, input, secret, file operation, external call or dependency. `spec-critic` input changed (the spec text). It checks that every AC stays provable by an agent and that the removed gate is stated as a loss. AppSec's input (PR 1 code, §7, §8) is unchanged, and `.agency/project.yml` is data that 0016's floor already validates. PR 1 is merged, its reports name its own head, and they are not void for PR 2. — Cost if wrong: if `.agency/project.yml` or the earlier freeze has a security angle AppSec would catch, it surfaces at PR 2 QA or the CEO's manual merge. The worst case is one revert of the freeze commit (§10 undo table).
- PR 2 QA additionally confirms that `.agency/project.yml` is tracked and valid on the PR 2 head. This is the new precondition, not a new AC.
- Round count: this `spec-critic` pass is a pre-signature round 1 for Delta 5. A further round runs only on a HIGH+ finding.

## Open for the main session (Delta 5)
- Q-1 (0016, not 0017): D-2 makes 0016 AC-45 (c)'s md-vs-desk comparison empty for Pilot B. Recommendation: accept, and record D-2 in the pilot evidence. QA then judges (c) on its second half plus a desk-completeness check against job 0028's git evidence (spec, gate reports). If the CEO wants the original measurement, it needs a 0016 delta (rule 1), not a 0017 change. Why: un-freezing or delaying P-5b brings back the deadlock the CEO just removed.

## Delta 6: BookStack removed, AC-1 evidence from a TabTab read query (CEO 2026-12-07)

Target: the same spec and working tree, on top of the uncommitted Delta 5 edits. Not committed. `Status:` stays `Awaiting approval`. The CEO re-signs once for Delta 5 and Delta 6 together; the old signature does not verify on this text.

### Why
- CEO decision (2026-12-07, "bookstack kaldırıldı"): BookStack is gone. Every BookStack requirement leaves 0017.
- CEO decision (2026-12-07): the desk backend stays `tabtab` (TabTab installed locally, `http://localhost:7300`). There is no `local` backend.
- CEO decision (2026-12-07, "tabtaba müdahale etme"): TabTab is not changed, and neither are `harness/bin/desk/tabtab.js` or any other harness code. `Unlocks:` does not grow.
- Fact: AC-1's evidence `node harness/bin/tt.js export` cannot be produced on `tabtab`. `harness/bin/desk/tabtab.js` has no `exportAll`, so the command returns `ERR not_supported`. The P-5a draft records this blocker (`docs/desk/drafts/0017-migration.md:71`). Under Delta 5, AC-1 could not be proven without a harness change, which the CEO has ruled out. The draft also found no BookStack export (`docs/desk/drafts/0017-migration.md:3`).

### Edits (old → new)
| # | Spec line | Old | New |
|---|---|---|---|
| E-7 | 17, §1 Intent | `…the detector works in every project, BookStack stays until every project has a desk. Success:` | `…the detector works in every project. Success:` |
| E-8 | 43, AC-1 (inventory scope) | `…sections A, B, B2, E, and each open BookStack \`Sorular\` row by id (S-n) from the export file whose path heads the inventory, with \`file:line\` (BookStack: \`<export>:<id>\`) and \`open\|done\`…` | `…sections A, B, B2, E, with \`file:line\` and \`open\|done\`…` |
| E-9 | 43, AC-1 (evidence) | `` `open` rows = desk records holding `src: <file>:<line>` in `node harness/bin/tt.js export`; `` | `` `open` rows = TabTab records holding `src: <file>:<line>` per a read-only MCP query (`search_records`, `list_issues`; identity `claude-code`), query and result in `docs/kanit/0017-ac1.md`; `` |
| E-10 | 111, §9 test table | `` \| AC-1 \| inventory vs `tt export`; `git diff` \| `` | `` \| AC-1 \| inventory vs TabTab MCP query; `git diff` \| `` (layer `integration (QA)` and profile `full` unchanged) |
| E-11 | 167, Assumptions | (none) | `- Delta 6 (CEO 2026-12-07): \`docs/kanit/0017-delta.md\`; re-sign.` |

Not changed: `Unlocks:`, REQ-1..15, AC-2..15 (count stays 15), §7, §8, §10 (with the undo table), the Work packets (P-5a row included), and §14. The rest of AC-1 is unchanged: the STATE.md sections, the ACIK-ISLER sections A, B, B2 and E, the item-line forms, the `open|done` rule, and the `git diff main -- STATE.md docs/ACIK-ISLER.md` check with no `-` line.
Remaining `bookstack` hits in the spec name only the rule file `.claude/rules/questions-bookstack.md` (header `Unlocks:`, §1 Not done, REQ-7, AC-7, §7.1 (e), P-4 row). That file was changed and verified in PR 1 (#70). See Q-2.
Size: 25,562 bytes after the edits (byte regex `(?s-u)\A(?:.{100}){255}.{62}` matches and `.{63}` does not; this is not `wc`). The lint cap is 25,600, so 38 bytes are left.

### Rationale per edit
- E-7, E-8: these apply "BookStack is gone". The §1 clause was the CEO's 2026-12-05 intent, and the 2026-12-07 decision supersedes it. E-8 removes the BookStack rows and their `<export>:<id>` locator form from the inventory.
- E-9: this replaces an evidence command that cannot run on `tabtab` with one an agent session can run today, without touching TabTab or the harness. The equality stays `open` rows = records, so there are no missing and no extra `src:` records. The query uses only read tools under the `claude-code` identity, and the query text and the full result are written to a new evidence file.
  Ruling: the evidence goes in `docs/kanit/0017-ac1.md`, a new file, and not in `docs/kanit/0017-qa.md`. Why: `0017-qa.md` already holds the PR 1 report on `main`, and a separate file keeps the PR 2 evidence on its own head. Cost if wrong: one renamed file. It is an evidence file like `0017-qa.md`, not a work-packet file, so the Work packets table does not grow.
  Ruling: the query is run by the verifier (`qa-engineer` on the PR 2 head, per §9 "integration (QA)"), never by the P-5a unit (rule 3). A Bash-only unit reports the output, and a Write-capable unit writes the file as given. Why: the maker never verifies. Cost if wrong: one re-run.
- E-10: this mirrors E-9 in §9.
- E-11: this follows the Delta 5 pattern. Both deltas point to this file.

### Impact on acceptance criteria (stated loss)
- Removed from AC-1: the open BookStack `Sorular` rows (S-n). They are no longer inventoried or migrated. Any open BookStack question that lives nowhere else leaves company tracking with this delta. The draft found no export, so the known count is 0. The CEO accepts this loss by re-signing.
- Changed evidence channel: the old evidence was a deterministic harness command (`tt export`). The new one is an agent's MCP read query. The new query depends on how TabTab's search matches text and on its page limits. To compensate, the evidence file must show that the query returned every record holding `src:` (no truncation, all pages). Otherwise AC-1 fails. This is a binding reading of "=", not a new criterion. The criterion is not loosened: the same equality must still hold, on the same records.
- AC-1 stays provable by an agent session. No evidence from the CEO's terminal is needed.
- No other AC is touched.

### Gate re-run ruling
Ruling: one `spec-critic` pass, fresh context, on this Delta 6 section and the spec diff (E-7..E-11). It can be the same pass as the pending Delta 5 pass if that one has not run yet. Do not re-run `appsec` or `architecture-board`. Why: there is no code, dependency, secret or write path; the change is a read-only query to a CEO-owned loopback service through MCP read tools (whether every unit has them is checked at PR 2 QA, not here). Cost if wrong: if the MCP identity or the query exposes something, PR 2 QA or the CEO's manual merge (§10) catches it, and the worst case is one evidence file to redo.
Pending: the `spec-critic` round, then the CEO's re-sign.

### Spec-critic round 1 folds (Delta 5 + 6, chat handback 2026-12-07)
Re-check input: this table plus the spec diff. F-2 and F-3 change the E-9 channel: the AC-1 evidence is now `node harness/bin/tt.js` read ops (identity `claude-code`), not an MCP query; E-9's Ruling (evidence in `docs/kanit/0017-ac1.md`, run by `qa-engineer`) stands.

| Finding | Severity | Section / AC changed | Where |
|---|---|---|---|
| F-1 | HIGH | Summary Preconditions: the CEO binds TabTab before P-5a; QA first checks `tt doctor` (`bound=yes`, no `token_missing`). Detail (localhost, both roles, stop on fail): Fold F-1 | spec line 13; `0017-folds.md` |
| F-2 | HIGH | AC-1: AGNCY records of each type P-5a creates, one-to-one on `src:`, missing, extra or duplicate fails, `--limit 100`, counts < 100. Detail (op word first, 100 = fail, row ↔ key table): Fold F-2 | spec line 43; `0017-folds.md` |
| F-3 | MED | AC-1: channel `node harness/bin/tt.js` `search_records`, `list_issues`, run by `qa-engineer`, identity `claude-code`; §9 AC-1 row `inventory vs \`tt.js\` reads`. Permission facts: Fold F-3 | spec lines 43, 111; `0017-folds.md` |
| F-4 | MED | §9 Evidence list adds `-ac1.md` | spec line 117 |
| F-5 | MED | evidence file content (key and `src` only, no path, username or secret; grep and secrets scan before commit) | `0017-folds.md` only |
| F-6 | LOW | Summary Preconditions reworded: `PR 2 head carries a tracked, valid .agency/project.yml (QA checks, Fold SC-D5-2)` | spec line 13 |
| F-8 | INFO | N-9 marked: BookStack part superseded by Delta 6 | `0017-notes.md` N-9 |
| Q-2 | decided | none in the spec; Assumption below | this file |

Byte trims to fit the 25,600 cap (no AC, REQ or contract changed): header Source `notes and folds:` → `notes:` (folds stay in notes §D and `0017-folds.md`); §6 drops `` `ops-steward` runs `tt flush`, `tt prune`. `` (duplicate of §7.2 Reconcile trigger) and merges `Diagram … Choices and alternatives` into `Diagram and alternatives: notes §F, §A.`; §7.2 Digest drops `, so \`warn:\` lines take priority` (restates the sentence before it); Work packets footer `Enforcement and protected files … one packet after another` → `Protected files … one after another` (enforcement paths are in the protected set, `CLAUDE.md` rule 4); Assumptions drop `Type 3: \`rollout.test.js\` runs in the full check only` (stated by §9, profile `full` for AC-4, 5, 6, 9) and merge the Delta 5 and Delta 6 lines into one.

Assumption (Q-2, main session decision 2026-12-07): REQ-7, AC-7, §7.1 (e), the `Unlocks:` entry and the P-4 row stay as delivered. The rule file `.claude/rules/questions-bookstack.md` now points at a removed system (BookStack). Deleting or rewriting it is a separate lane 1 job, outside 0017.

### Spec-critic round 2 folds (Delta 6, chat handback 2026-12-08)
Decision (CEO 2026-12-08): AC-1 evidence comes from TabTab's own CLI export (`export --project AGNCY --no-encrypt`). TabTab and `harness/` are not changed; the `tabtab` adapter stays as is; `Unlocks:` does not grow.
Re-check input: this table plus the spec diff (AC-1 evidence clause, §9 AC-1 row) and the new lines of `docs/kanit/0017-folds.md` (Superseded F-2, F-3; Fold N-1, N-2, N-3, N-1h). The round 1 F-2 and F-3 rows above are superseded for their command lines; F-2's one-to-one rule stands.

| Finding | Severity | Section / AC changed | Where |
|---|---|---|---|
| N-1 | HIGH | AC-1: evidence is the TabTab CLI export bundle, not `tt.js` reads; manifest `counts.issue` = rows read. Steps (container via compose labels, export to container tmpfs, `cat` out, `rm`, `unzip`, `node` reader): Fold N-1; handling, `0017-ac1.md` content, accepted side effects: Fold N-1h | spec line 43; `0017-folds.md` |
| N-2 | HIGH | AC-1: completeness from the manifest (one read transaction, no page; `counts.issue` = lines of `records/issue.jsonl`; per-entry sha256 match): Fold N-2 | spec line 43; `0017-folds.md` |
| N-3 | HIGH | AC-1: AGNCY `issue` rows whose `body` holds `src:`; P-5a stores `src: <file>:<line>` as the whole `body` of one `create_issue` per open row; counted = not archived; a `src:` line in any other table = extra: Fold N-3 | spec line 43; `0017-folds.md` (P-5a row unchanged: "REQ-1; AC-1") |
| N-4 | MED | F-2's command line void: `Superseded: F-2` | `0017-folds.md` |
| N-5 | LOW | F-3's channel naming void: `Superseded: F-3` (channel is Fold N-1, no MCP; `tt.js` only for `doctor` and P-5a writes) | `0017-folds.md` |
| — | — | §9 AC-1 row: `inventory vs TabTab export; \`git diff\`` | spec line 111 |

Size: the AC-1 clause is about 11 bytes shorter and the §9 cell is the same length, so the spec is about 25,563 bytes (estimate; the main session runs `wc -c` and lint).

Ruling: P-5a creates only `issue` records for inventory rows. Why: open `STATE.md` and `ACIK-ISLER.md` items are work items; one type makes the one-to-one check a single table. Cost if wrong: a row the CEO wanted as a question is re-filed by hand.
Ruling: the bundle is written to the container's `/tmp` tmpfs and streamed out with `docker exec … cat`, never to `/data` (the persistent volume) and never with `docker cp` (it does not read tmpfs mounts). Why: no unencrypted copy is left in TabTab's volume or backups. Cost if wrong: one re-run with another `--out`.

Gate re-run (recommendation, main session decides): run `spec-critic` round 2 re-check on the table above and, unlike the Delta 6 round 1 ruling, also `appsec` once. Why: the new channel gives `qa-engineer` the Docker socket and runs TabTab's CLI as principal `ceo` (`cli/transfer.ts:37`), a wider capability than an MCP read; TabTab treats the Docker socket as the admin boundary (`deploy/stack:309`). Cost if skipped: an agent capability on a CEO-owned service enters the pipeline without a security gate.

## Open for the main session (Delta 6)
- Q-3 (agent-provable?): AC-1 now needs `docker ps` and `docker exec` from `qa-engineer`'s Bash. That works only if the session's OS user reaches the Docker runtime that hosts the local stack and the permission mode lets `docker` run. Neither is verified. If either fails, AC-1 is evidence only the CEO's terminal can produce, which is a spec defect. Recommendation: before the re-sign, a Bash unit runs one read-only check, `docker ps --filter label=com.docker.compose.project=tabtab --format '{{.Names}} {{.Status}}'` (a GET to the local Docker API, no credentials, no registry login); `docs/kanit/0017-probe.md` records the command and whether exactly one running container answered. If it fails, the fallback that keeps TabTab and the harness unchanged is weaker: P-5a reports each created key, QA reads each key's record (missing, duplicate), and the CEO accepts that "extra" is not proven, which is a loosening and needs his explicit decision.
- Q-2 (decided 2026-12-07: keep; see the Assumption above): should REQ-7, AC-7, §7.1 (e) and the `questions-bookstack.md` entries in `Unlocks:` and the P-4 row also leave the spec? Recommendation: keep them. Why: they describe the rule file, not BookStack data. They were delivered and verified in PR 1 (#70, `docs/kanit/0017-qa.md:16`), and removing a delivered criterion counts as loosening. Deleting the rule file itself is a separate lane 1 job (§1 Not done).
- Q-3: superseded by Delta 7 (no Docker command in AC-1; nothing to probe).
- Blocker, not a spec issue: the P-5a draft reports `warn: token_missing agency-gate` and backend `bound=no` (`docs/desk/drafts/0017-migration.md:71`), so no desk record can be written yet. Binding the token is a CEO step outside 0017. P-5a also re-runs the draft without its BookStack header line (draft line 3), because that line is no longer in AC-1's scope.

## Delta 7: AC-1 through our adapter's structured reads (CEO 2026-12-08)

Target: the same spec and working tree, on top of Deltas 5 and 6. Not committed. `Status:` stays `Awaiting approval`; the CEO re-signs once for Deltas 5-7.

Decision (CEO 2026-12-08): drop the Docker / TabTab-CLI export method for AC-1, because it gives an agent the Docker socket and the CEO principal (a trust boundary). Instead, fix our adapter `harness/bin/desk/tabtab.js` so `tt.js` read ops also print the records TabTab returns in MCP `structuredContent`. TabTab is not changed. This reverses Delta 6's "`harness/bin/desk/tabtab.js` is not changed; `Unlocks:` does not grow".

### Why (facts, TabTab source read-only)
- TabTab answers a tool call with `content[0].text` = a summary and the data in `structuredContent` (`apps/server/src/mcp/registry.ts:138-142`); our adapter reads only `content[0].text` (`harness/bin/desk/tabtab.js:122-130`), so `tt` prints a summary such as `3 of 120 issue(s)`, never the records.
- Every TabTab tool input is a `.strict()` zod object, parsed again in `runTool` (`registry.ts:104-112`, `schemas.ts:7`). Our adapter adds `positional`, `project` and (for reads) `limit` to every call (`tabtab.js:134-141,196-197`). `get_issue` takes only `{idOrKey}` (`schemas.ts:91`), so today's `tt get_issue <key>` is refused as `validation_failed`. `list_issues` takes `project` (code or id: `work/issues.ts:114`), `cursor`, `limit` ≤ 200 and answers `{items, nextCursor, total}` (`schemas.ts:20-22,54-67,89`); its items carry no body (`schemas.ts:68-88`) and exclude archived issues (`work/repo.ts:276`). `get_issue` returns the body as `untrusted.description` (`work.ts:97`, `work/mappers.ts:89`) and `issue.archived`.
- `search_records` caps at 50 with no cursor (`tools/docs.ts:183`): not used for completeness.

### What does AC-1 read after Delta 7?
```mermaid
flowchart LR
  A[QA: tt doctor bound=yes] --> B[tt list_issues --limit 15]
  B -->|next: c| B
  B -->|no next:| C[tt get_issue per key]
  C --> D{one-to-one vs inventory open rows}
  D -->|pass| E[docs/kanit/0017-ac1.md]
  D -->|missing, extra, duplicate, malformed, truncated| F[AC-1 fails]
```
Description: QA pages through all AGNCY issues with our adapter, reads each body, and matches the `src:` lines one-to-one against the inventory; any gap fails. The diamond is the pass/fail check; the failure node carries every fail reason in its label.
Text equivalent: 1. F-1 doctor check. 2. `list_issues` page by page until no `next:` line. 3. `get_issue` per key. 4. One-to-one match. 5. Pass: evidence file; any missing, extra, duplicate, malformed or truncated read: fail.

### Edits (old → new)
| # | Spec place | Change |
|---|---|---|
| E-12 | header `Unlocks:` | adds `harness/bin/desk/tabtab.js`, `harness/test/fixtures/desk/tt-read.test.js` (exact paths); `- Tier:` already `Lane 3` |
| E-13 | AC-1 evidence clause | TabTab CLI export bundle + manifest → `qa-engineer`'s `tt.js` reads (AC-16): `list_issues` pages to the last, `get_issue` per key, no `sc_truncated`; counted = non-archived AGNCY issues whose body is `src: <file>:<line>` |
| E-14 | §5 | new AC-16 (adapter reads print `structuredContent`) |
| E-15 | §8 | new T-9 (read output is `untrusted:` data; no token or URL) |
| E-16 | §9 | AC-1 row `inventory vs \`tt.js\` reads`; new row AC-16 `fixtures/desk/tt-read.test.js`, unit, fast |
| E-17 | Work packets | new P-0 [none] (AC-16, test first; `tabtab.js`, `tt-read.test.js`, `desk.sh`; `devops-sre`); P-5a depends on P-0 |
| E-18 | §10, Summary | PR 2 = P-0, P-5a, P-5b + the lane 3 chain on its head; 7 packets |
| E-19 | Assumptions | `Deltas 5-7` |
| E-20 | size trims, no normative change | moved verbatim to notes §H: §10 CEO step text, §7.2 Digest line-order sentence, §7.2 Reconcile trigger text (now a pointer to the delivered `.claude/rules/desk.md` bullet), AC-5 canary sentence in §7.2 Detector, the obsolete §7.1 anchor line, §8 T-1 residual and Residual list wording, §10 PR 1 path, §9 test parentheticals; Summary Preconditions points at Folds SC-D5-2, F-1 |
| E-21 | AC-16 (Q-4) | `` `write`, `init`, `doctor` byte-unchanged vs `main` `` → `` `create_issue` sends only `{projectId, title, body, idempotencyKey}` (positionals 1, 2; `projectId` by one `get_project {idOrCode}` per run), other write ops as on `main`; `init`, `doctor` byte-unchanged vs `main` `` |
| E-22 | §8 T-9 (Q-4) | `T-9 read output` → `T-9 adapter`: read output as before, plus `create_issue` mapping: no new trust (same token, queue, MAC, scans) |
| E-23 | Work packets P-0 (Q-4) | Read column `AC-16, test first` → `AC-16 (reads, \`create_issue\`), test first`; files unchanged (the stub test case goes in the new `tt-read.test.js`) |
| E-24 | size trims for Q-4, no normative change | moved verbatim to notes §H ("Moved for Q-4"): Summary `lint.js:394,449` ref, §6 first sentence (now a pointer to §7.2 User entry and Detector), §7.1 (f) pointer, §8 Sensitive-area parenthetical; §7.2 Reconcile trigger put back on its own line (Delta 7 trim had joined it to the Digest bullet) |
### Fold table (finding / item → section or AC changed)
| Item | Before Delta 7 | After Delta 7 | Where |
|---|---|---|---|
| N-1 (HIGH) | channel = TabTab CLI export inside the container (`docker ps`, `docker exec`, `cat`, `rm`, `unzip`, `node` reader) | void (`Superseded: N-1`); channel = `tt.js` reads, Fold D7-1 | AC-1, §9; `0017-folds.md` |
| N-1h | bundle handling, ac1 content, accepted export side effects (audit event as `ceo`, `migrate()`, spool flush) | void; ac1 content = Fold D7-3; no side effect on TabTab (reads only) | AC-1, §8; `0017-folds.md` |
| N-2 (HIGH) | completeness from manifest (`counts.issue`, sha256) | void; completeness = cursor paging to the last page, key count = `total` (Fold D7-2) | AC-1; `0017-folds.md` |
| N-3 (HIGH) | storage rule + bundle column reading + other-table "extra" check | storage rule kept; bundle reading void; counted = non-archived AGNCY issue with body matching the regex; malformed `src:` body fails (D7-2) | AC-1, P-5a; `0017-folds.md` |
| N-4 (MED) | F-2 commands void | unchanged (F-2's `--limit 100` and count < 100 stay void; one-to-one rule kept) | `0017-folds.md` |
| N-5 (LOW) | F-3 channel void | `Superseded: N-5`: F-3's facts apply again through D7-1 | `0017-folds.md` |
| Docker identity / socket (round 2 gate-re-run note) | appsec once for the Docker channel | gone; appsec now reviews the adapter change (AC-16, T-9) | §8 T-9, AC-16 |
| Q-3 (probe of Docker reach) | open | superseded: no Docker command left | this file |
| F-1 | `tt doctor` precondition | kept | Summary Preconditions |
| Q-4 (CEO 2026-12-08) | adapter sends `{positional, project, idempotencyKey}` to `create_issue`; TabTab refuses it (`validation_failed`), P-5a cannot create records | P-0 maps `create_issue` only to `{projectId, title, body, idempotencyKey}`; other writes, queue, MAC, scans, idempotency unchanged; new stub test case | AC-16, P-0, §8 T-9 |

### Impact on acceptance criteria (stated)
- Added: AC-16. The spec now holds 16 criteria (routing: more than 15 permits a split). Recommendation: do not split (Q-5 below).
- Narrowed against the round 2 draft (never signed): the check that no record of another type (question, decision, document) carries a `src:` line is dropped; MCP reads cannot list every record type completely (`search_records` ≤ 50, no cursor). Covered by N-3's storage rule (P-5a creates issues only). Archived issues are not listed by `list_issues` and do not count (as in N-3).
- Not changed: REQ-1..15, AC-2..15, §7 contracts (wording moved to notes §H only), P-1..P-4, P-5b, P-6, the §10 undo table.

### Rulings
- Ruling: leaf lines are `untrusted:<path>=<value>`, path keys and array indices joined by `.` (Fold D7-1) — deterministic and greppable for QA — cost if wrong: test and fold text change before code.
- Ruling: the 400-line cap and `--limit 15` — a `list_issues` item has about 18 leaves, 15 items ≈ 270 lines — cost if wrong: QA lowers `--limit`; truncation is visible (`warn: sc_truncated`) and fails, never silent.
- Ruling: the AC-16 test uses its own loopback stub, not `harness/test/fake-tabtab.js` — no existing test file changes (rule 7) — cost: a little duplicated stub code.
- Ruling: P-0 goes to `devops-sre` (in `policy.js` `UNLOCK_CALLERS`), main checkout (G-14), test first.

### Gates (pre-signature, one round each)
`spec-critic` (spec text changed) ‖ `appsec` (new harness code reading external data and printing it to agents; T-9). `architecture-board`: not needed, no new dependency (Node built-ins only). After signature PR 2 runs the lane 3 chain: `devops-sre` (P-0) → … → [`qa-engineer` ‖ `appsec`] → `internal-auditor` → `quality-office`; the CEO merges PR 2.

### Decisions (Delta 7)
- Decision Q-4 (CEO 2026-12-08, "Evet, düzeltsin"): P-0 also fixes the adapter's `create_issue` call. `harness/bin/desk/tabtab.js` maps `create_issue` to TabTab's strict input `{projectId (ULID), title, body, idempotencyKey}` (TabTab `packages/api-contract/src/issues.ts:97-101`), `projectId` looked up once per run with `get_project {idOrCode}`; today it sends `{positional, project, idempotencyKey}` (`tabtab.js:134-141,172`). Queue, MAC, scans and idempotency unchanged; no other write op changes. This narrows the CEO's earlier "no change to write ops" to every write op but `create_issue`. Edits E-21..E-24; `appsec` (pre-signature gate and PR 2 chain) also reviews this write path under T-9.
- Ruling Q-5: keep one spec (16 criteria) — AC-2..15 are already delivered in PR 1 (#70); a split costs another signature, a gate round and a delivery chain for one adapter file — cost if wrong: one spec with 16 criteria, one above the routing split threshold, which permits but does not require a split.

### Open for the main session (Delta 7, answered above; kept for the record)
- Q-4 (blocker for P-5a, Type 1 scope): our adapter's writes do not match TabTab's strict inputs either. `create_issue` takes `{projectId (ULID), title, body?, …, idempotencyKey}` (`packages/api-contract/src/issues.ts:97-101`, `schemas.ts:130`); the adapter sends `{positional:[title, body], project:"AGNCY", idempotencyKey}` (`tabtab.js:134-141,172`). TabTab refuses it (`validation_failed`), so P-5a cannot create the records AC-1 counts, and the brief's "no change to write ops" keeps it broken. Recommendation: let P-0 also map `create_issue` only (resolve the code to `projectId` once with `get_project {idOrCode}`, send `title`, `body`, `idempotencyKey`; queue, MAC, scans and idempotency unchanged), with an AC-16 clause and a stub test. Why: without it AC-1 cannot pass and PR 2 stalls; mapping one op is the smallest fix and stays inside the already unlocked file. Cost: one more clause in AC-16 (about 150 B, needs another trim) and a write path for `appsec` to review. Needs the CEO's decision because it changes his "no change to write ops".
- Q-5 (AC count 16 > 15): recommendation: keep one spec. Why: a split adds a signature, a gate round and a delivery chain for one file; AC-2..15 are already delivered in PR 1.

## Gate round 1 (Delta 7)
Input: `spec-critic` (F-1..F-8, here SC-F1..F8; `F-n` already names older folds) and `appsec` (S-01..S-09) chat handbacks, 2026-12-08. Not committed; `Status:` stays `Awaiting approval`; the CEO re-signs once for Deltas 5-7. Re-check input: this table, the spec diff and the new lines of `docs/kanit/0017-folds.md` (from "Gate round 1 on Delta 7"). Wording moved out of the spec: notes §H, "Moved for gate round 1 on Delta 7".

### Fold table (finding id → section / AC / Fold changed)
| Finding | Severity | Spec change | Fold |
|---|---|---|---|
| SC-F1 | HIGH | AC-16: answers without `structuredContent` and other ops' requests as on `main`; pointer to Folds | SC-F1 (compatibility rule) |
| SC-F2 | MED | AC-16 keeps `init`, `doctor` byte-unchanged; `write` exception by Fold | SC-F2 (supersedes D7-4 for `write`), S-02 |
| SC-F3 | MED | P-0 files add `harness/bin/desk/common.js` (`EXIT` `usage: 2`) | SC-F3 (outcomes, ERR codes, per run, stub cases) |
| SC-F4 | MED | AC-16: `escaped`, `per leaf`; detail moved to Fold | SC-F4 |
| SC-F5 | MED | AC-1: `file:line (P-5a commit)` | SC-F5 |
| SC-F6 | MED | P-5a Read: `Folds SC-F6, S-08` | SC-F6 |
| SC-F7 | LOW | Summary: `8 packets … PR 2: §10.`; §10 PR 2 adds P-6 | SC-F7 |
| SC-F8 | LOW | AC-1: `(keys = \`total\`)`, `(title: item cut to 200)` | SC-F8 |
| S-01 | MED | AC-16: `escaped` | S-01 |
| S-02 | MED | none beyond SC-F2 | S-02 |
| S-03 | MED | none (AC-16 pointer) | S-03 |
| S-04 | LOW | AC-16: `(≤ 1,024 chars)` moved to Fold | S-04 (also amends D7-1 quoting) |
| S-05 | LOW | AC-16: `untrusted:summary=<s>` | S-05 |
| S-06 | LOW | none (AC-16 pointer) | S-06 |
| S-07 | LOW | T-9 `Residual: Folds S-07, S-09.` | S-07 (`ack_answers` residual) |
| S-08 | INFO | P-5a Read pointer | in SC-F6 |
| S-09 | INFO | T-9 reworded | S-09 |

Byte trims (no AC, REQ or contract changed; verbatim to notes §H): header Source `stub (0016 T-18); `; §7.2 Detector exemption text → `(notes §H)`; P-3 `(adds --home <dir> to footprint.js)`. Estimate: spec 25,557 → about 25,566 B (net +9 by segment count; not `wc`). The main session runs `wc -c` and lint.

### Rulings (gate round 1)
- Ruling: `create_issue` keeps `main`'s request as its first attempt and maps only after TabTab refuses it (Fold SC-F1) — Why: existing tests may not change; `tabtab.test.js:124` and `:175-191` count one or two `create_issue` requests and `fake-tabtab.js:72` answers `get_*` without `structuredContent`, so any `get_project` before the first send breaks them; the only discriminator that costs no request against the old fake is the server's own refusal; local state (a registry field, a cache file, an env switch) needs a writer outside `init` (byte-unchanged) or a mode the hook never sets — Cost if wrong: against real TabTab each run's first `create_issue` costs 3 requests (refused, `get_project`, mapped) and no audit row (SDK `validateToolInput` refuses before `runTool`; corrected per appsec round 2 N-02, Fold S-N02); P-5a's N creates as N runs cost 3N requests; the refused attempt sends the same title and body to the same server with the same token.
- Ruling: `ERR usage <op>` gets exit 2 through one `EXIT` entry in `common.js` (in `Unlocks:` already) — Why: S-03 asks for exit 2 and `exitOf` maps only `unknown_op` to 2 — Cost if wrong: one line; P-0 grows by one file.
- Ruling: spec-critic findings are folded as `SC-F<n>` — Why: `Fold: F-1`, `F-2` already name round 1 folds of Delta 5/6 — Cost if wrong: renaming only.

### Impact on acceptance criteria
- Tightened, not loosened: AC-1 (pre-freeze line reference, `total`, title rule), AC-16 (escape set, compatibility, error codes, caps). No criterion removed; count stays 16.
- Grown: P-0 files add `harness/bin/desk/common.js` (already in `Unlocks:`); `Unlocks:` unchanged; no new fake file (the stub stays inside `tt-read.test.js`, Delta 7 Ruling).

### Gate re-check
Security findings S-01..S-07 were MED/LOW and SC-F1 HIGH: per routing, a pre-signature gate runs one round and a further round only on HIGH+. Recommendation: one `spec-critic` re-check on SC-F1 only (HIGH) with this table, and one `appsec` look at SC-F1 (b), because the refused first attempt is a new request pattern on the write path.

## Gate round 2 (Delta 7)
Input: `spec-critic` re-check (N-1..N-4, here SC-N1..SC-N4; `Fold: N-1`..`N-3` already name Delta 6 folds) and `appsec` re-check (N-01, N-02, here S-N01, S-N02) chat handbacks, 2026-12-08. Not committed; `Status:` stays `Awaiting approval`. Re-check input: this table, the spec diff and the folds from "Gate round 2 on Delta 7" in `docs/kanit/0017-folds.md`. Wording moved out of the spec: notes §H, "Moved for gate round 2 on Delta 7".

### Fold table (finding id → section / AC / Fold changed)
| Finding | Severity | Spec change | Fold |
|---|---|---|---|
| SC-N1 (N-1) | HIGH | AC-1: `(title: item cut to 200)` → `(title: Fold SC-N1)` | SC-N1 (masking with `<path>`, cut, fallback, secret stop, masked rows in ac1.md; supersedes SC-F8 title text, amends D7-3) |
| SC-N2 (N-2) | MED | AC-16: `create_issue` sends `main`'s request, after `validation_failed` only `{projectId, title, body, idempotencyKey}` (Fold S-03) | SC-N2 |
| SC-N3 (N-3) | LOW | none | SC-N3 (first-attempt 409 → `ERR version_conflict -`, no re-read) |
| SC-N4 (N-4) | LOW | none | SC-N4 (`get_project` 400/422, JSON-RPC `error`, `isError` without "not found" → `ERR maintenance project-id`) |
| S-N01 (N-01) | LOW | none | S-N01 (stub cases: equal `idempotencyKey`, queued `idem`, keys recorded only after parse) |
| S-N02 (N-02) | INFO | none | S-N02; Rulings (gate round 1) cost line corrected above |
| SC-BA1 (BA-1) | Type 1 | AC-1 (Fold) | SC-BA1 (`[ ]` line always `open`) |
| SC-BA2 (BA-2) | Type 1 | AC-1 (Fold) | SC-BA2 (indented `  - ` line is an item) |
| SC-BA3 (BA-3) | Type 1 | AC-1 (Fold) | SC-BA3 (`STATE.md` two sections: each non-empty line is an item) |
| SC-R3-2 (spec-critic round 3) | LOW | none | SC-R3-2 (AC-16 detail includes SC-N2..N4, S-N01; later fold wins, SC-N3 over SC-F1(a)) |
| SC-R3-3 (spec-critic round 3) | LOW | none | SC-R3-3 (under SC-BA2 each line judged on its own text; parent `[x]`/`~~` does not close children) |

Byte estimate (segment count, not `wc`): AC-1 −5, AC-16 +24 → spec 25,566 → about 25,585 B (cap 25,600). The main session runs `wc -c` and lint.

### Which inventory lines trip `scanArgs` under the round 1 title rule (SC-F8)?
Read by hand against `harness/desk-floor.js:49-167` (secret patterns; `scanPaths`: `posix_path`, `file_url`, `home_tilde`, `home_var`, `windows_path`, `unc_path`, `username` with the OS user and home basename) and `harness/bin/desk/common.js:57-65`; not executed (no Bash). Only `open` rows are written; only the first 200 characters of a title reach the scan.

| Line | Status (AC-1 rule) | Hit in the written title | Note |
|---|---|---|---|
| `docs/ACIK-ISLER.md:9` (A3) | open | `home_tilde` (`` `~/.company/agent.env` ``) | trips today; masked by SC-N1 |
| `docs/ACIK-ISLER.md:50` (B30 sub-item) | open, if an indented `  - ` line is an item | `home_tilde` (`` `~/Desktop/Projects/…` ``) | trips today; masked by SC-N1 |
| `docs/ACIK-ISLER.md:11` (A5) | done (`[x]`) | `home_tilde` (6 tokens) | not written |
| `docs/ACIK-ISLER.md:34`, `:43` | done (`[x]`) | `:43` `home_tilde` | not written |
| `docs/ACIK-ISLER.md:46`, `:61` | open | none (`~10`, `~1 sn`: no `/` after `~`) | |
| `docs/ACIK-ISLER.md:60` | open | none (`…/wı/` is one segment, past char 200) | |
| `STATE.md:10`, `:13` | item (SC-BA3) | none | see BA-3 |

No line matches a plain `scanSecrets` pattern, no line holds the OS username, no `$HOME`, `file:`, drive-letter or UNC form. Not checkable by reading: `scanPaths` and `scanSecrets` also decode every run of 12+ (paths) or 24+ (secrets) base64-alphabet characters at four offsets; such noise hits cannot be predicted by hand. SC-N1 step (4) covers them for titles; the body's run `docs/ACIK-ISLER` is the same for every row (offset 0 hand-decoded, no printable 4-run; offsets 1-3 not computed), so a body hit would show on SC-F6's first record and stop P-5a before bulk creation. No hit was found that cannot be masked safely; a secret hit would stop P-5a (SC-N1), never be masked.

### Rulings (gate round 2)
- Ruling: one placeholder `<path>` for path and username hits, whole whitespace token replaced — Why: a span-level mask would need the scan's own normalised forms (NFKC, percent, backslash, base64), which give names, not positions; a token is the smallest unit the plain patterns never cross (none matches whitespace) — Cost if wrong: a title loses a few neighbouring characters (e.g. a trailing comma); the body keeps the source reference.
- Ruling: mask before the cut, re-scan after it, fall back to `<path>` alone — Why: `<path>` (6 characters) can lengthen a title past 200 (SC-F3 refuses over 200), and a cut can create a hit (`username` and `home_var` have look-aheads) — Cost if wrong: one more scan per row.
- Ruling: round 2 findings named `SC-N<n>`, `S-N<nn>` — Why: `Fold: N-1`..`N-3` name Delta 6 folds — Cost if wrong: renaming only.

### Open for the main session (found while reading, not raised by a gate)
- DECIDED (Fold SC-BA1; Type 1 — main session applied the BA recommendation 2026-12-08; CEO told; undone if he objects) BA-1 (AC-1, REQ-1): AC-1's done rule (the whole word `Yapıldı` or `tamam`, any case) marks two `[ ]` rows done, so P-5a would not migrate them: `docs/ACIK-ISLER.md:25` (B5, "Kısmen yapıldı") and `:47` (B30, "kapılar tamam"). Recommendation: a line holding `[ ]` is `open` whatever words it holds; the word rule applies only to lines without a checkbox. Why: both are open work by their checkbox and their text ("Kısmen", "sıradaki"); REQ-1 asks for one record per open item.
- DECIDED (Fold SC-BA2; Type 1 — main session applied the BA recommendation 2026-12-08; CEO told; undone if he objects) BA-2 (AC-1): AC-1 does not say whether an indented `  - ` line (`docs/ACIK-ISLER.md:46`, `:48`-`:50`) is an item line. Recommendation: yes, an indented `- ` line is an item of its own. Why: `:48`-`:50` are separate open tasks (1a/1b, later phases, B26 dependency); folding them into `:47` would hide them.
- DECIDED (Fold SC-BA3; Type 1 — main session applied the BA recommendation 2026-12-08; CEO told; undone if he objects) BA-3 (AC-1): `STATE.md` `## Next to sign` (`:10`) and `## Follow-ups` (`:13`) are plain paragraphs, so they give zero inventory rows under AC-1's item definition. Recommendation: in these two `STATE.md` sections each non-empty line is one item. Why: `:13` holds open work (TabTab fixture date time-bomb, lint pins) that P-5b's pointer would freeze with no desk record; no scan hit on either line.
