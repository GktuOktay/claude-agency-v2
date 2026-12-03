# Spec 0018 — work distribution: one spec, work packets, small briefs (quick)
<!-- Header fields and Status values stay English (protocol); content is written in English. -->

- Status: Awaiting approval
- Tier: quick (Lane 2: no enforcement file, no new dependency, no new trust boundary; `spec-critic` before signing, `qa-engineer` and `internal-auditor` after; G-14 and `check --fast` moved to spec 0022, lane 3)
- Source: CEO rule 2026-12-02 ("orchestrator distributes work; no sub-specs") and lead-time measures 2026-12-03. Needs specs 0013 and 0014 merged first (Precondition).
- Related: 0022 (harness speed: G-14, check --fast)
- Unlocks: `.claude/rules/routing.md`, `templates/spec-hizli.md`, `templates/spec-tam.md`, `harness/bin/lint.js`, `harness/test/lint-rules.sh`, `.claude/skills/talent-capacity/SKILL.md`, `.claude/skills/application-security/SKILL.md`, `site/index.html`
<!-- No enforcement file opened. Not touched: CLAUDE.md, guard, agents, evals, existing specs, harness files other than lint.js and its test. -->

## Summary
- Problem: every engineer and delivery brief says "read the spec", and resumed agents carry 100k+ tokens into small tasks. Cost grows with spec size times readers.
- Rule (CEO, 2026-12-02): the orchestrator distributes work; there are no sub-specs.
  1. One spec = one signature = one delivery. Split only if (a) a phase needs a measured go/no-go from an earlier one, (b) parts have different lanes, (c) more than 15 acceptance criteria.
  2. Lane 2 and 3 specs carry a Work packets table; briefs are cut from a row, never "read the spec".
  3. They open with a Summary of at most 40 lines; gates read the whole spec once; a security re-check gets the diff plus a fold table.
  4. No resuming an agent above about 100k tokens for a small task (advisory).
  5. A spec file is at most 25 KB; evidence moves to `docs/kanit/`; still over: split by 1(c) or a CEO size exception.
  6. `talent-capacity` reports files read in full repeatedly.
  7. Dispatch (CEO, 2026-12-02): no dispatcher unit; a large job is split only after the CEO answers one question (CB-10 to CB-13); until G-14 is fixed (spec 0022), gated packets run sequentially in the main checkout.
  8. Lead time (CEO, 2026-12-03): `appsec` attack classes and allowlist (CB-14); batched fix rounds (CB-17); packet tool-call budget (CB-18). `check --fast` and the G-14 fix are in spec 0022 (harness speed).
- Delivery: routing.md bullets (twelve, each with a why); `## Summary` and `## Work packets` in both templates; four lint rules (`spec-size`, `spec-summary`, `spec-packets`, `spec-template`) for specs 0018 and up, tested in `lint-rules.sh`; skill items for talent-capacity and application-security.
- Not done: no change to lanes, gate order, signing or existing specs; no harness file other than `lint.js` and its test; no AC counting in lint.
- Risk: `routing.md` is always loaded and grows by about 4 KB (A-2). Lint covers new specs only; a lane-1 label is the orchestrator's call (A-10). Bullets 10 and 11 name features delivered by 0022 (Precondition). 20 AC, above the 15 of its own split rule 1 (c).

## Precondition
Delivery starts only when specs 0013 and 0014 are merged into `main`: per merge commit `<sha>`, `git merge-base --is-ancestor <sha> main` exits 0 (record both in the delivery note); the delivery branch is cut from that `main`. Why: all three specs edit `routing.md` (0013: line 3, lane-0, Models; 0014: whys, parallelism, a diff check forbidding hunks in "Briefs"); 0013 also edits `lint.js` and the talent-capacity skill. After any rebase rerun `node harness/bin/lint.js` and `sh harness/test/lint-rules.sh`, show output. Routing bullets 10 and 11 name G-14 and `check --fast`, delivered by spec 0022; until 0022 merges, those two bullets state a plan, not a working tool.

## Intent
CEO: "orchestrator distributes work; no sub-specs." Interpretation: one signature and one delivery per job; reading cost proportional to need, via a packet table to cut briefs from and a spec size cap, enforced by lint for lane 2 and 3. CEO, 2026-12-03: add lead-time measures (CB-14, CB-17, CB-18); the other two (G-14, `check --fast`) moved to spec 0022.

## Changed behavior
- [ ] CB-1 — `.claude/rules/routing.md`, section "## Briefs and reports" (untouched by 0013), becomes exactly the text in "Final section text". Old bullet 1 ("Give a unit the spec path and the exact question, not the history. Independent gates get a fresh context. Parallel units in one message. Fork only if the unit needs this conversation.") is rewritten into new bullets 1 and 2; old bullets 2 to 4 are kept word for word as 5 to 7; new bullets 8 to 12 (dispatch, split cost rules, G-14, fix rounds, turn budget) follow. The pinned last line of the file is untouched.
- [ ] CB-2 — `templates/spec-hizli.md` and `templates/spec-tam.md` each carry, directly after the header fields and before the Intent section, a `## Summary` section (comment: at most 40 lines; problem, rule or change, delivery, not done, risk; lane-1 specs may delete it) and, as a later section, a `## Work packets` section with the table `| Task | Read (sections / AC ids) | Files touched | Unit |` and the placeholder example row `| <task> | <section / AC ids> | <paths> | <unit> |`. In the tam template `## Work packets` follows `## 12. Task list (atomic)`; in the quick template it follows `## Test and evidence`. The quick template's header comment says: "Lane 1: write `Lane 1` in the Tier line; Summary and Work packets are then optional." Both templates mention the optional header line `- Size exception: <CEO approval>` in a comment.
- [ ] CB-3 — `lint.js` rule `spec-size`: a checked spec file (see Rule contract) larger than 25600 bytes is reported with its size, unless its header has a non-empty `- Size exception:` line. Applies to every lane.
- [ ] CB-4 — `lint.js` rule `spec-summary`: a checked spec of lane 2 or 3 is reported unless its first `## ` heading is `## Summary` and the section has 1 to 40 lines.
- [ ] CB-5 — `lint.js` rule `spec-packets`: a checked spec of lane 2 or 3 is reported unless it has a `## Work packets` section with a valid table (see Rule contract).
- [ ] CB-6 — Grandfather and scope: files whose name does not start with four digits and a dash, specs numbered below 0018, and every file in `specs/done/` are never checked by CB-3 to CB-5. The threshold is the constant `NEW_FROM = 18` in `lint.js`.
- [ ] CB-7 — `lint.js` rule `spec-template`: lint fails if either template lacks a `## Summary` section or a `## Work packets` section with the header row of CB-2 (same parsing as the Rule contract).
- [ ] CB-8 — `.claude/skills/talent-capacity/SKILL.md` gets one new item 4 in "## Method", exact text in "Skill line" below.
- [ ] CB-9 — This spec passes CB-3 to CB-5 (checked by running lint with the file in `specs/active/`).
- [ ] CB-10 — Dispatch (CEO, 2026-12-02), bullet 8: no dispatcher unit; `delivery-manager` splits the work into packets, the main session dispatches and collects; one packet goes to one agent instance; instances of one unit may run in parallel; engineers cannot spawn sub-agents.
- [ ] CB-11 — Bullet 8 defines "large" (more than 15 AC, 6 packets or 8 files, or an estimated single-agent context above 100k tokens) and requires the main session to ask the CEO before splitting: one question with a recommendation stating packet and wave count, tokens split versus one agent (brief + reads + reports, plus integration) and wall-clock gain.
- [ ] CB-12 — Bullet 9, split cost rules: only along disjoint files; a brief carries its row and AC ids; no split under about 3 files per packet; cheapest model; never resume an agent above 100k context.
- [ ] CB-13 — Bullet 10, blocker G-14: the signature lives only in the main checkout's `approvals/`; until spec 0022 lands, packets writing enforcement or hook-gated paths run one after another in the main checkout, only docs and non-gated packets in parallel worktrees; only `dotnet-engineer`, `react-engineer`, `polyglot-engineer`, `devops-sre` write enforcement files (`UNLOCK_CALLERS`). This delivery obeys it (Work packets order).
- [ ] CB-14 — Design-time security: the `appsec` skill gets item 6 ("Skill line 2"): for any external input or exec surface the pre-signature review lists attack classes, not instances, and requires an allowlist design; a blocklist-only design is a finding.
- [ ] CB-17 — Bullet 11: a fix round batches every finding of every gate into one round and one commit set; engineers and fix rounds run `check --fast`, the full check runs once on the PR head, CI always runs full; splitting follows bullets 8 and 9.
- [ ] CB-18 — Bullet 12: a brief states `Budget: N tool calls` (N = 15 per file touched, at least 20); at 80% of N the agent finishes the current edit and its check, stops and reports done and left, never mid-edit; main never resumes an agent above ~100k context (bullet 3), it spawns fresh with an excerpt of what is left.

## Preserved behavior (at least 2)
- [ ] PB-1 — `node harness/bin/lint.js` prints the same `ok` lines as before plus `ok spec-size`, `ok spec-summary`, `ok spec-packets`, `ok spec-template`; nothing else changes; spec 0004's pinned texts (lane-0 line, last line of `routing.md`, `- Unlocks:` in both templates) pass.
- [ ] PB-2 — No existing spec file changes; lint reports no new FAIL or WARN for any (drafts 0014 to 0017 and active 0013 included).
- [ ] PB-3 — Old bullets 2 to 4 of "Briefs and reports" keep their text; lanes, models, gate order and the signature rule are untouched.
- [ ] PB-4 — The talent-capacity skill keeps items 1 to 3; `evals/talent-capacity.md` is unchanged (3 self-checking cases exist; item 4 adds no new deviation class).

## Final section text (routing.md, "## Briefs and reports")
```
- Engineer and delivery briefs come from the spec's work-packet row: paste the excerpt or name the AC/section ids and files, plus the exact question, not the history; never "read the spec". Why: every full read is paid again by each unit.
- Adversarial pre-signature gates (`spec-critic`, `appsec`, `architecture-board`) each read the whole spec once, in a fresh context. Independent units run in parallel in one message. A re-check round (security findings only) gets the diff plus a fold table `finding id -> section/AC changed`, not the spec. Fork only if the unit needs this conversation. Why: partial reads defeat adversarial review, the size cap keeps the full read cheap, and a re-check that rereads the spec re-pays round one.
- Do not resume an agent whose context is above ~100k tokens (usage line of its last report) for a small task; spawn fresh with an excerpt. Advisory, not checked by lint. Why: each resumed turn re-reads the whole context.
- One spec = one signature = one delivery; no sub-specs. Split only if a phase needs a measured go/no-go from an earlier one, the parts have different lanes, or there are more than 15 acceptance criteria. A spec file is at most 25 KB: move evidence to `docs/kanit/`; if still over, split by the third reason, or the CEO names a `Size exception:` in the header. Lane 2 and 3 specs open with a Summary of at most 40 lines and carry a Work packets table. Why: each extra spec costs a signature, a gate round and a delivery chain; lint checks the shape.
- A stack engineer's brief names the one stack playbook and any on-demand playbook the spec touches.
- End every brief with: "Report caveman style: findings and evidence only, max 25 lines unless the output is a file."
- Rewrite unit reports for the CEO in terse Turkish (full text where `terse-mode.md` says off). Reviews: `caveman-review`; commits: `caveman-commit`. Files on disk are written plainly.
- Dispatch: there is no dispatcher unit. `delivery-manager` splits the work into packets (Work packets rows, grouped in waves); the main session dispatches and collects. One packet goes to one agent instance; several instances of one unit may run in parallel; engineers cannot spawn sub-agents. A job is large if any holds: more than 15 acceptance criteria, more than 6 packets, more than 8 files touched, or an estimated single-agent context above 100k tokens. Before splitting a large job the main session asks the CEO, one question with a recommendation, stating: packet and wave count; estimated tokens split versus one agent (per agent: brief + reads + reports, plus the integration step); expected wall-clock gain. Why: a dispatcher adds a hop and a context, and splitting trades tokens for time, which is the CEO's call.
- Split only along disjoint files. A packet brief carries only its row and AC ids. Do not split when per-agent overhead exceeds the estimated saving (packets under about 3 files). Use the cheapest model per packet. Never resume an agent already above 100k context for a packet. Why: every extra agent re-pays brief and reads.
- Known blocker, harness G-14: the signature lives only in the main checkout's `approvals/`, so a worktree agent cannot write signed-unlock paths. Until G-14 is fixed (spec 0022), packets that write `harness/` enforcement paths (or any path the hooks gate by signature) run one after another in the main checkout; only docs and non-gated packets run in parallel worktrees. Only `dotnet-engineer`, `react-engineer`, `polyglot-engineer` and `devops-sre` may write enforcement files (`policy.js` `UNLOCK_CALLERS`). Why: a worktree write would be refused or would bypass the signature check.
- Fix rounds: batch every finding of every gate into one round and one commit set. Engineers and fix rounds run `harness/bin/check --fast`; the full check runs once on the PR head; CI always runs full. Splits follow bullets 8 and 9. Why: 0016 took four appsec rounds and many 5-15 min full runs.
- Every brief states `Budget: N tool calls` (N = 15 per file touched, at least 20). At 80% of N the agent finishes the current edit and its check, stops and reports done and left, never mid-edit. Never resume an agent above ~100k context (bullet 3); spawn fresh with an excerpt of what is left. Why: a cut mid-edit leaves a broken tree; a fat resumed context re-pays all it read.
```
Twelve bullets: new 1 to 4, old 2 to 4 as 5 to 7, new 8 to 12. Every sentence of old bullet 1 survives in new bullet 2.

## Skill line (talent-capacity SKILL.md)
Anchor: after item `3. **Playbook deviation (SOP-05):** ...` in "## Method" (re-anchored by text after 0013 merges). New item, exact text:
```
4. **Repeated reads:** list each file read in full more than once in one job, by one unit or several, with the count and the units; take it from unit reports and footprint data when present, and say "not measurable" where neither shows it. Report only; never change a brief.
```

## Skill line 2 (application-security SKILL.md)
Anchor: after `5. For a gap finding, propose the smallest spec fix.` in "## Method". New item 6, exact text:
```
6. **Attack classes, not instances:** for any external input or exec surface (command, path, URL, file, query, deserialization), list the attack classes it is open to, not single payloads, and require an allowlist design with a test per class; a blocklist-only design is a finding. Why: one blocklist cost four review rounds in spec 0016.
```

## Rule contract (lint)
Rule ids (first word after `FAIL  ` or `WARN  `, as spec 0004): `spec-size`, `spec-summary`, `spec-packets`, `spec-template`. Active fails, draft warns (R-10 pattern). One `ok` line per clean rule. Insert in `lint.js` as a block directly before the comment `// secret-names (spec 0010 REQ-5, D2-15)`, using `ROOT`, `fail`, `warn`, `ok`, `q`.
- Checked files: `specs/active/*.md` and `specs/draft/*.md` named `^\d{4}-` with number >= `NEW_FROM`; all else and `specs/done/` skipped.
- Parsing: split into lines. Lines inside a fenced block (opened and closed by a line starting with three backticks) or an HTML comment (`<!--` to `-->`, one or more lines) are invisible for headings and table rows but count for size. Headings start `## ` outside both.
- Lane: a `- Tier:` header line containing `Lane 1` (case-insensitive, word boundary) is lane 1, else lane 2 or 3. Lane 1 skips only `spec-summary` and `spec-packets`.
- Summary: the first heading is `## Summary`; its lines run to the next heading or end of file, leading and trailing blanks dropped; interior blank, comment and fenced lines count. Valid: 1 to 40 lines, one non-blank.
- Work packets: a `## Work packets` heading, then its first table: header cells 1 to 3 begin `Task`, `Read`, `Files` (case-insensitive; a 4th is free), a separator row, and at least one data row whose cells 1 to 3 are non-empty and not wholly a `<...>` placeholder.
- Size: file bytes, threshold 25600; skipped when the header has `- Size exception:` with non-empty text (visible in the signed text).
- Template rule: both templates must contain a `## Summary` heading and a `## Work packets` heading followed by a table whose header row passes the same check; placeholder data rows are allowed there.

## Work packets
| Task | Read (sections / AC ids) | Files touched | Unit |
|---|---|---|---|
| T-0 precondition | Precondition | none (git check only) | main session |
| T-1 routing text | CB-1, CB-10 to CB-13, CB-17, CB-18, PB-3, "Final section text" | `.claude/rules/routing.md` | engineer (sonnet) |
| T-2 templates | CB-2, PB-1 | `templates/spec-hizli.md`, `templates/spec-tam.md` | engineer (sonnet); after T-0 |
| T-3 lint rules | CB-3 to CB-7, CB-9, PB-1, PB-2, "Rule contract" | `harness/bin/lint.js` | engineer (sonnet); after T-2 (the template rule reads the new headings) |
| T-4 lint tests | Test and evidence table, Rule contract | `harness/test/lint-rules.sh` (new `# --- spec 0018 ---` block placed before the block that prints the pass/fail totals) | engineer (sonnet); after T-3 (rule ids and messages exist) |
| T-5 skill line | CB-8, PB-4, "Skill line" | `.claude/skills/talent-capacity/SKILL.md` | engineer (sonnet); after T-0 |
| T-6 appsec skill | CB-14, "Skill line 2" | `.claude/skills/application-security/SKILL.md` | engineer (sonnet); after T-0 |
Order: T-0, T-1, T-2, T-5, T-6, T-3, T-4, one after another in the main checkout: every file here is a signed-unlock path, so under G-14 (CB-13) no packet runs in a worktree. No file appears twice.

## Test and evidence
Fixtures: the tracked-tree copy of `lint-rules.sh` plus one change each. Oversize = a valid spec padded with a comment line to 25601 bytes. Spec file names in fixtures: `0099-x.md` (checked), `0017-x.md`, `0005-x.md` (grandfathered), `notes.md` (unnumbered).

| Criterion | Test | Profile |
|---|---|---|
| CB-1 | grep for the twelve bullets in order and nine `Why:` markers in `routing.md`; the old sentence "the spec path and the exact question" is absent; old bullets 2 to 4 byte for byte; last line unchanged (lint pin green) | quick |
| CB-10 | grep in bullet 8 (each once): `no dispatcher unit`, `splits the work into packets`, `main session dispatches and collects`, `one agent instance`, `may run in parallel`, `cannot spawn sub-agents` | quick |
| CB-11 | grep in bullet 8: `more than 15 acceptance criteria`, `more than 6 packets`, `more than 8 files`, `above 100k tokens`, `asks the CEO`, `wave count`, `split versus one agent`, `integration step`, `wall-clock gain` | quick |
| CB-12 | grep in bullet 9: `disjoint files`, `its row and AC ids`, `about 3 files`, `cheapest model`, `above 100k context` | quick |
| CB-13 | grep in bullet 10: `G-14`, `approvals/`, `one after another`, `parallel worktrees`, `UNLOCK_CALLERS`, the four unit names | quick |
| CB-14 | grep item 6 in the application-security skill: `attack classes, not instances`, `allowlist`, `blocklist-only`; lint green | quick |
| CB-17, CB-18 | grep bullet 11: `one round`, `check --fast`, `PR head`, `CI always runs full`, `bullets 8 and 9`; bullet 12: `Budget:`, `15 per file`, `80%`, `mid-edit`, `bullet 3` | quick |
| CB-2 | in each template `grep -c '^## Summary'` and `'^## Work packets'` = 1; tam: Work packets after Task list; quick: after Test and evidence; lint `ok spec-template` | quick |
| CB-3 | `0099-big.md` oversize in active: exit 1, `FAIL  spec-size`, no other rule fails; at 25600 bytes passes; oversize in draft: `WARN  spec-size`, exit 0; oversize with `- Size exception: CEO 2026-12-02` passes; oversize lane-1 spec still fails | quick |
| CB-4 | each FAIL `spec-summary`, no other rule: no Summary; Summary not first; 41 lines; empty; only inside a fence; only inside an HTML comment. Pass: 40 lines with interior blanks; lane-1 without Summary | quick |
| CB-5 | each FAIL `spec-packets`: no section; no `Files` as cell 3; wrong column order; header only; placeholder row `<task>`; table only inside a fence. Pass: one row with a 4th column; lane-1 without table | quick |
| CB-6 | `0005-x.md` and `0017-x.md` oversize with no Summary: exit 0, no spec-* line; `specs/done/0099-x.md` oversize: exit 0; `notes.md` oversize in active: exit 0, no spec-* line; `0018-x.md` is checked | quick |
| CB-7 | `## Work packets` removed from `templates/spec-hizli.md`: exit 1, `FAIL  spec-template`, no other rule; same for `## Summary` in `templates/spec-tam.md`; header cell `Files` renamed: FAIL | quick |
| CB-8 | grep the exact item 4 in the skill; lint green (evaluation-set rule) | quick |
| CB-9 | `node harness/bin/lint.js` with this file in `specs/active/` shows the three `ok spec-*` lines; `wc -c` of this file is at most 25600 | quick |
| PB-1 to PB-4 | `sh harness/test/run.sh` and `node harness/bin/lint.js` green before and after, same `ok` lines plus the four new ones; `git diff --stat main` lists only unlocked paths, this spec, `docs/kanit/0018-notes.md` and `docs/kanit/0018-teslim.md`; no existing spec changed | quick |

## Out of scope
- Counting AC in lint; retro-fitting specs 0013 to 0017 or `specs/done/`; editing the `spec-critic`, BA or delivery-manager playbooks (A-3).
- A tool measuring agent context or tool calls (the 100k and budget rules are the orchestrator's); any change to the signing tool or to harness files other than `lint.js` and its test; G-14 and `check --fast` (spec 0022).

## Open questions
None.

## Assumptions
Type 2 and Type 3 rulings and assumptions (A-1 to A-9, A-12, A-14, A-15) are in `docs/kanit/0018-notes.md`, not signed text. Type 1:
- A-10 (Type 1, main session) — Lane-1 specs are exempt from Summary and Work packets (the size cap applies); lint reads `Lane 1` in the Tier line, written by the orchestrator at routing and visible in the signed text. Undo if the CEO objects: remove the lane test from CB-4 and CB-5.
- A-11 (Type 1, main session) — Adversarial pre-signature gates read the whole spec once; the excerpt rule covers engineer and delivery briefs and re-check rounds (diff plus fold table `finding id -> section/AC changed`, security findings only). Undo: restore Summary-plus-sections reading for gates.

## Delta 1 (2026-12-03)

- `site/index.html` added to Unlocks: it is derived data regenerated by `node harness/bin/site-data.js --write`; the template and skill edits make the site lint (`node-map data is stale`) fail without it. Regeneration only, no hand edits. CEO approved in chat; re-signature required.
