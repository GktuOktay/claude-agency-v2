# 0036 notes (non-normative)

Written 2026-12-20 by `business-analyst` from reading the sources; updated after gate round 1 (`docs/kanit/0036-gates-r1.md`, F-1..F-22). Nothing here was executed. Byte figures are hand counts, not `wc -c` output. The cut list is now normative inside the spec (E-5, first words); the full sentences are kept here.

## 1. What already existed

| Item | Already in force | Gap closed by 0036 |
|---|---|---|
| AGNCY-33 | Dependencies and file ownership in `templates/issue.md`; dependency graph in `delivery-management` step 2; `Dependency` column in `spec-tam.md` section 12 | Unique code, `Blocks`, "open dependency = not dispatched", skills to load |
| AGNCY-32 | Issue template without goal ancestry or scope; rule 5 asks for a recommendation; scorecard template | Title pattern, five sections, package shape, hook refusal, three report shapes, start/end checks |
| AGNCY-2 | Diff + fold table, but worded "(security findings only)"; batched fix rounds | Wording covers every second round of a code-reviewing gate; only affected engineers are woken |
| AGNCY-35 | Short chat, "do not poll", 25-line report limit | One line per stage, 10 lines, exception-only tests, no live following |

## 2. Frozen test cases that meet the new check

Four lines reach the hook through `handle()` and carry no recommendation; only three are frozen cases of the check (line 686 is refused as `usage` first).

| Case | Line sent | Expected today |
|---|---|---|
| `harness/test/fixtures/desk/hook.test.js:46-49` | `ask_question "Which DB?" body="Pick one"` | applied, 8 other lines rejected |
| `harness/test/fixtures/desk/hook.test.js:250-251` | `ask_question "Real Q?" body="b"` | applied on the local backend |
| `harness/test/fixtures/desk/tabtab.test.js:686` | read 2026-12-20: `ask_question "Valid one" recommendation="because"` (has one) plus `ask_question "Bad one" foo=1` (none; existing checks refuse it as `usage` before the package check) | unchanged either way: not a frozen case of the check; dropped from the spec's list |
| `harness/test/fixtures/desk/tabtab.test.js:695-696` (driver at line 101 calls `handle(payload, {})`) | `ask_question "Valid but refused"` | reaches the server, stored as `validation_failed` |

`main()` calls `handle(p, {})` as well, so today the entries are identical. After 0036 `main()` passes `questionPackage: true`. The settings wire the hook as a process, so production always has the check.

## 3. Cut list (full sentences; first words are in spec section 7.3, E-5)

Sentences removed from `routing.md`, kept here so that the reasoning is not lost.

| Id | Bullet | Removed sentence |
|---|---|---|
| C-1 | Dispatch | "Why: a dispatcher adds a hop and a context; a split that costs far more tokens is the CEO's call, a normal one is not." |
| C-2 | One spec = one signature | "Why: each extra spec costs a signature, a gate round and a delivery chain; lint checks the shape." |
| C-3 | Engineer and delivery briefs | "Why: every full read is paid again by each unit." |
| C-4 | Split only along disjoint files | "Why: every extra agent re-pays brief and reads." |
| C-5 | Budget | "Why: a cut mid-edit leaves a broken tree; a fat resumed context re-pays all it read." |
| C-6 | Fix rounds | "Why: 0016 took four appsec rounds and many 5-15 min full runs." |
| C-7 | Do not resume an agent | "Why: each resumed turn re-reads the whole context." |

Further cuts, only if AC-8's sum is above zero (the only "Why:" sentences left outside the Lanes section):

| Id | Bullet | Sentence |
|---|---|---|
| W-1 | Adversarial pre-signature gates | "Why: partial reads defeat adversarial review, the size cap keeps the full read cheap, and a re-check that rereads the spec re-pays round one." |
| W-2 | Known blocker, harness G-14 | "Why: a worktree write would be refused or would bypass the signature check." |

Repeats of the 100k rule removed by E-5, because bullet 3 states it:
- Split bullet: "Never resume an agent already above 100k context for a packet."
- Budget bullet: "Never resume an agent above ~100k context (bullet 3); spawn fresh with an excerpt of what is left." becomes "What is left goes to a fresh agent with an excerpt (bullet 3)."

## 4. Planned byte change (recount after round 1, estimate)

| File | Edits | Net |
|---|---|---|
| `.claude/rules/routing.md` | E-1 about +225 (shape B field names added), E-2 about +200 (code-reviewing gates, diff from round-1 head), E-3 +24, E-4 about +125 (event list), E-5 about +55 -63 -37 | about +15 before the cuts |
| | C-1..C-7 about -515 | about -500 |
| | W-1, W-2 about -218 | about -718 |
| `.claude/rules/desk.md` | E-6 about +340 (resend step added), minus the 0013 reference -66, minus the `create_delivery` example -120 | about +155 |
| `.claude/rules/terse-mode.md` | "follow live" +38, test-results line about +85 (the "Noisy output" sentence is kept, F-15) | about +120 |
| Sum | | about +70 with W-1 and W-2; about +290 without |

The round-1 texts are longer than the draft's (draft estimate was -65 to -70). The test-report detail is placed in `qa-verification` (E-8) and `templates/handoffs.md`, which are read on demand and not counted by AC-8, to keep E-7 short. The margin is thinner than the hand-count error, so spec Q-1 asks the main session how to treat a measured result above zero. Files read on demand grow: `templates/handoffs.md` is new (cap 5,000 bytes), and the issue and plan templates gain a few lines.

## 5. Why a gate report cannot be a 10-line handback

`CLAUDE.md` rule 4: the main session "merges only on reports it received itself as unit handbacks in this session, and a report file is never read as evidence". `delivery-management` step 9 compares the report file with the handback text. With a short handback that comparison has nothing to match, and every such PR would go to the CEO. Hence shape B in full.

`desk-hook.js` reads a gate verdict only when the report has exactly one line starting with `Verdict:` and its value is `pass` or `fail`. Shape B therefore keeps the unit's own scale on a `Result:` line (F-5).

## 6. Alternatives for where to refuse a question

| Where | For | Against | Chosen |
|---|---|---|---|
| a. In the hook, switched on by `main()` | One file; production always passes it; frozen tests stay true | Library default and production differ; must be documented and tested | yes |
| b. In the hook, always on | Simplest code | Breaks frozen cases `hook.test.js:46-49`, `:250-251`, `tabtab.test.js:686` and `:695-696` | no |
| c. In the port (`tt.js`) or adapters | Covers the CLI too | Breaks frozen cases that call the port (`core.test.js:114,255`, `tabtab.test.js:548`); more files | no |
| d. A key in `.agency/project.yml` | Opt-in per project | New schema field across enforcement files; off by default, so easily forgotten | no |
| e. Instruction only | Lane 2 | Does not deliver what AGNCY-32 asks | no |

Rejected trick: storing the refusal under `validation_failed` would keep `tabtab.test.js:696` green on paper while the server case it tests never runs. That hollows out a test (`CLAUDE.md` rule 7).

## 7. Ruling reasons

- R-1: the newest item and the structured fields fit 10 lines, and `ops-steward` already uses 10.
- R-2: rule 4 compares file and received text, and most gate units cannot write files.
- R-3: the template is read on demand, so sessions do not pay for it.
- R-4: frozen tests assert the default and may not change.
- R-5: two question marks in the title is the only deterministic signal found.
- R-6: title, source and recommendation make up the other 3 of 8 lines; the character limit stops very long lines.
- R-7: the intro page counts the cases of `hook.test.js`.
- R-8: the QA playbook keeps logs out of the repo.
- R-9: A-5 of the draft; confirmed by the board in round 1 (F-20).
- Intent, lane and baseline: the "Lane" recommendation is to keep one spec. The code change is small, in one file; dropping it would save the Lane 3 chain and lose the check AGNCY-32 asks for. After delivery the separately measured baseline is repeated with the same method and the result goes to the delivery record; it is information, not a criterion, and the spec predicts no figure.

## 8. Round 1 fold map

| Finding | Where applied in the spec |
|---|---|
| F-1 | Summary Risk, 7.4, section 8 row 3, E-6, AC-11 |
| F-2 | AC-11, 7.2 table, 7.4 |
| F-3 | REQ-11, E-7, E-8, section 8 |
| F-4 | REQ-7, E-1, 7.2 shape A |
| F-5 | 7.2 shape B, AC-4, section 8 |
| F-6 | E-5, AC-5, AC-8 |
| F-7 | REQ-14, E-2 |
| F-8 | REQ-12, E-4 |
| F-9 | A-4 |
| F-10 | AC-12, section 6, section 9, notes section 2 |
| F-11 | 7.4, section 9 |
| F-12 | 7.4 |
| F-13 | REQ-11, section 8 |
| F-14 | REQ-8 |
| F-15 | E-7 |
| F-16 | R-1 |
| F-17 | AC-1 |
| F-18 | 7.2 table, AC-9 |
| F-19 | REQ-6 |
| F-20 | AC-13, AC-8, R-9 |
| F-21 | Known limits (section 8) |
| F-22 | size: rationale moved here; no rule, criterion or cut list left the spec |

## 9. Not verified

- The live TabTab behaviour; field limits come from the adapter table in `harness/bin/desk/tabtab.js`.
- Whether the intro page data goes stale through these edits; F2-T1 checks it.
- Whether the final texts keep the intent of every cut: only the byte sums were measured, not the rule text by a second reader.

## 10. Moved out of the spec (size cut, 2026-12-20)

Flow diagram of section 6 (`CLAUDE.md` rule 9):

```mermaid
%% Question: what happens to an ask_question line in the hook?
flowchart LR
  A[DESK line] --> B[Existing checks: secret, path, policy]
  B -->|fail| R[Refused: stored and counted]
  B -->|pass| C{Package valid?}
  C -->|no| H[Refused: stored, counted, hint]
  C -->|yes| S[Sent to the desk]
```

Alternatives of section 6, with reasons: (a) chosen, one file, production always passes `main()`; (b) always on breaks `hook.test.js:46-49`, `:250-251`, `tabtab.test.js:695-696`; (c) port or adapters break frozen port cases and touch more files; (d) a `.agency/project.yml` key is a new schema field in enforcement files, off by default; (e) instruction only is Lane 2, but AGNCY-32 asks for refusal.

Cut from the spec text without losing a rule: the log path "is a convenience: every independent gate reruns the command itself" (REQ-11); the sentence that a refused line "keeps no `@<file>` text" (E-6; still in 7.4); the old E-5 paragraph on how to reach the AC-8 margin (W-1 and W-2 had to go, see section 11); the Q-1 text; the long intent sentence (now in the Summary); a baseline repeat after delivery is information only (section 8).

## 11. AC-8, measured on copies (2026-12-20)

Method: the three rule files copied to the scratchpad, edits E-1..E-7 and cuts C-1..C-7, W-1, W-2 applied by a script, `wc -c`.

| Variant | routing.md | desk.md | terse-mode.md | Sum | Delta |
|---|---|---|---|---|---|
| today | 13,259 | 3,900 | 1,081 | 18,240 | 0 |
| first wording of 7.3 (draft), W-1 and W-2 kept | 13,325 | 4,146 | 1,209 | 18,680 | +440 |
| shortened, W-1 and W-2 kept | 13,181 | 4,027 | 1,185 | 18,393 | +153 |
| shortened, W-1 cut | 13,039 | 4,027 | 1,185 | 18,251 | +11 |
| final, W-1 and W-2 cut | 12,934 | 4,025 | 1,177 | 18,136 | -104 |

The hand count of section 4 (+70 with W-1 and W-2) was low by about 370 bytes. The margin of 100 bytes below today's sum is reached only with both W-1 and W-2 cut; the reasons of the two ("partial reads defeat adversarial review, the size cap keeps the full read cheap, a re-check that rereads the spec re-pays round one"; "a worktree write would be refused or would bypass the signature check") are kept only here. Lanes section, last paragraph of `routing.md` and the Off paragraph of `terse-mode.md` are byte-identical in the measured copies.

## 12. Owners of F1-T2 and F1-T3

The draft gave both to `tech-comms`. Its agent file says "Writes only to docs/dis/". 0024 gave the rule, template and skill edits (P-1, P-2) to `polyglot-engineer` (an `UNLOCK_CALLERS` unit, main checkout); 0018 used an unnamed "engineer (sonnet)" for routing, templates and skill lines (T-1, T-2, T-5, T-6); no done spec gave such edits to `tech-comms`. Changed to `polyglot-engineer`.
