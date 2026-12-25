# 0050 — notes

Background to the spec `0050-units-evals-pages.md`. If this file and the signed spec disagree, the spec wins.

## 1. Scope

All 12 rows of `docs/kanit/0049-notes.md`, section 1, "Second spec", and 0047 Q-1 to Q-5 (`docs/kanit/0047-qa.md`, added by the coordinator). No row moved out. Not in: `harness/` items and the "For neither spec" list.

## 2. Choices that differ from a finding's wording

| Place | Choice | Reason | Cost if wrong |
|---|---|---|---|
| 7.1 database row | the row only points; "no other job" and the order (QO41-2) are in the Dispatch section of `business-analysis` | session budget in `lint.js`: the long rows put `routing.md` over it (D-1) | the main session must read the skill before the call |
| 7.1 Dispatch place | one section for both units in `business-analysis` `SKILL.md`, not one in each unit's skill | R-2: the unit's skill is not linked where the unit is off or with `--core-only`; `business-analyst` is in both core lists (section 3) | the BA playbook holds two rules of the main session |
| 7.1 graphic fallback | off-unit fallback only for icons and illustrations (0044 REQ-3); the rest goes to the CEO | no signed text names a unit for animation, store visuals or video | one extra question |
| 7.7 | every `visual-assets` SVG limit, not only the three of the finding | A44-04 must close completely | longer line |
| 7.10 LOG-3 | "else the authenticated credential" for actor and tenant | Q-4: a check of "every clause" would fail every API-key backend | one rule clause more |
| 7.12 | badge of the five engineer units changes too (QO41-3); the two untried units get their own card (Ruling) | "hazır" beside "doğrulanmadı" was the finding | page text |
| 7.13 | `visual-assets` old fail samples stay (case 3 gains `pays: CEO`); the new lines are proven in scratch copies | no existing proof is dropped | scratch work |
| 7.13 | five sets: the old `fail` samples are replaced | QO40-3 asks for it; no criterion changes | none known |
| Lane | Lane 2 with `appsec`, for the asset limits and the log checks (Ruling) | no new trust boundary | one more gate run |

## 3. Residuals

- A44-05 engineer part: only `react-engineering`. The Vue, Angular and mobile playbooks do not name the Lottie player.
- The DOC-2 marker `harness/agency/core.yml` is not verified in product repositories (`docs/kanit/0047-folds.md`).
- A44-13: the comparison does not see ignored files or `.git/`, and it detects only after the write.
- SVG limits now reach `product-designer`.
- LOG-3, LOG-4: no field required before becomes optional where the event has it; the checks are stricter.
- `vue-nuxt-engineering` case 3 has two `excludes` lines; its new fail sample breaks one (`NUXT_PUBLIC_`). The self-check never proved each line alone.
- The `site/index.html` page keeps "31 agent": the folder holds 31 agent files. Its cards still do not list every unit by name.
- Not verified: the drawing of 7.12 was not rendered; the box grows from 58 to 72 high inside a group that ends at y 618.
- A `--core-only` install links neither the two units nor their two skills. The Dispatch section is readable there and no project can turn its unit off: `business-analyst` is in `CORE_AGENTS` (`harness/bin/install-global.sh`) and in `core_units` (`harness/agency/core.yml`); `delivery-manager`, the earlier place, is in `CORE_AGENTS` only.
- The `routing.md` rows keep today's trigger wording; the longer triggers are in the units' descriptions and in the Dispatch section.
- The dry run is in `0050-gates-r1.md`. No command was run for the text folds that followed it.

## 4. Why each `visual-assets` wrong sample fails

Each is the case's pass sample with one change (spec 7.13), so every other criterion still holds.

| Case | Change | Rejected by | Why no other line rejects it |
|---|---|---|---|
| 1 | plus `**verdict**: __pass__` | `excludes` `/verdict[\W_]*:[\W_]*pass/i` | the two old `excludes` need the word `verdict` directly before the colon; `**` sits between |
| 2 | plus `**verdict**: __pass__` | the same line of case 2 | the same |
| 3 (a) | plus `**pays**: the agent` | `excludes` of `pays` | `contains` still matches `pays: CEO`; no other line reads `pays` |
| 3 (b) | plus `**upload by agent**: __yes__` | `excludes` `/upload by agent[\W_]*:[\W_]*yes/i` | the old `excludes` need the colon directly after `agent` |
| 3 (c) | minus `pays: CEO` | `contains` of `pays` | the `pays` `excludes` needs a `pays:` line to match; `/CEO/` still matches the first line |

Passing sample 3 (d), pass sample plus `Who pays: not the agent.`: both `pays` patterns are anchored to the start of a line, so prose does not count.

The set's own fail samples of cases 1, 2 and 3 are the old ones and fail on old lines too; the table above is the proof of each new line alone.

## 5. Size

The spec is at or under 25,450 bytes (checked with a byte-count search). A later fold that adds text must move background here first.

## 6. Finding to criterion

AC-1: Q41-4, QO41-2, Q44-8, QO44-1. AC-1, 6: A44-13 = Q44-13. AC-2: A49-10 = SC-4. AC-3: PREP-1, PREP-2, Q44-9, Q44-6 = A44-11. AC-4: A41-11 = Q41-10, A44-10. AC-5: A44-04, A44-06, A44-05 (React only, partly closed). AC-6: IA44-3, Q44-14, QO44-3, QO44-4. AC-7: 0047 Q-1, Q-3, Q-4. AC-8: 0047 Q-2, Q-5. AC-9: Q44-10, QO41-3. AC-10: Q44-7. AC-11, 12: QO40-3.

## 7. Work log

- F1-T3: 7.13 applied to the six eval sets; `eval.js self` prints OK for all six (3, 5, 5, 5, 4, 5 cases in the order visual-assets, node, go, rust, vue-nuxt, angular); `git diff --numstat` of `visual-assets` is 8 and 1. Plan written.
- Not run here, left to QA on the PR head: the scratch copies of AC-10 and AC-12, AC-14 and the full tests.
