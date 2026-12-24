# Spec 0044 - folds

Folds only add; on conflict the signed spec wins.

## Gate round 1 (head 75c462f, 2026-12-24)

### Fixed in code

The commits of the round with these subjects carry these: `fix(0044): check lines, asset checklist and eval criteria (gate round 1)`, `fix(0044): store sizes read on the day of use (gate round 1)`, `fix(0044): origin check and lock file review in the UI check lines (gate round 1)`. No item here is closed: round 2 says that.

Fold: A44-01, Q44-1 (MEDIUM) — `docs/kanit/0044-appsec.md`, `docs/kanit/0044-qa.md` — fixed in fix round 1, re-check in round 2: `check UI-2` demands that only allow-listed fields reach a client component or island (seen in the page source or response), that client code cannot import a module that uses a secret, and that caching was checked in the installed version's documentation — 7.3 (UI-2)

Fold: Q44-2 (MEDIUM) — `docs/kanit/0044-qa.md` — fixed in fix round 1, re-check in round 2: `check DSG-2` demands a contrast figure that meets AA, and that nothing is lost at 375 px, 200% text and 320 CSS px reflow, or the run is listed "not verified" — 7.3 (DSG-2)

Fold: Q44-3 (MEDIUM) — `docs/kanit/0044-qa.md` — fixed in fix round 1, re-check in round 2: `check WEB-1` demands that a field figure names the percentile and source and is within the limits of WEB-1 — 7.3 (WEB-1)

Fold: Q44-4 (LOW) — `docs/kanit/0044-qa.md` — fixed in fix round 1, re-check in round 2: `check UI-4` demands theme values from the tokens by semantic name, `check UI-5` a Material theme from the same tokens, `check UI-6` version-dependent behavior checked in the installed version's documentation, `check DSG-1` the three token levels — 7.3 (UI-4 to UI-6, DSG-1)

Fold: A44-02 (LOW) — `docs/kanit/0044-appsec.md` — fixed in fix round 1, re-check in round 2: `check UI-2` demands a CSRF defence (ACC-10) on a state-changing route handler or endpoint with cookie sign-in, and names `server-only` as the Next.js means and Astro's own server-side means; `check UI-2` also demands that a request from a foreign origin is refused — 7.3 (UI-2)

Fold: A44-03 (LOW) — `docs/kanit/0044-appsec.md` — fixed in fix round 1, re-check in round 2: `check WEB-5` demands that a forged `Host`, `X-Forwarded-Host` or `Forwarded` header changes no URL, also in the cached copy, and that a departure from the host clause goes to the `appsec` gate — 7.3 (WEB-5)

Fold: A44-04, first part (LOW) — `docs/kanit/0044-appsec.md` — fixed in fix round 1, re-check in round 2: the `visual-assets` checklist demands for SVG no `style` or `class` attribute, no processing instruction, every `url()` and `href` as `#id`, and each `id` starting with the file name — 7.4 point 3, AC-5

Fold: A44-05 (LOW) — `docs/kanit/0044-appsec.md` — fixed in fix round 1, re-check in round 2: the `visual-assets` checklist demands for Lottie no URL anywhere in the file (font entries included), no `data:` image, no string in an `x` expression field, and text drawn as shapes — 7.4 point 4, AC-5

Fold: A44-06, checklist part (LOW) — `docs/kanit/0044-appsec.md` — fixed in fix round 1, re-check in round 2: the `visual-assets` checklist demands that after the run the main session checks that `git status --short` shows new changes only under `docs/design/assets/`, an area narrower than the one in `visual-standards` — section 8

Fold: A44-07 (LOW) — `docs/kanit/0044-appsec.md` — fixed in fix round 1, re-check in round 2: the `visual-assets` checklist demands that store sizes, and licence terms where used, come from the brief with page and date read and were read on the day of use; an older day counts as "not verified", and without them the report says "sizes not verified" — 7.4 points 5 and 7, AC-5

Fold: A44-08 (LOW) — `docs/kanit/0044-appsec.md` — fixed in fix round 1, re-check in round 2: `check UI-5` demands a component from the official registry or one the board accepted, and each added package listed and taken to the board; `check UI-5` also demands that the lock file change was reviewed — 7.3 (UI-5)

Fold: A44-09 (LOW) — `docs/kanit/0044-appsec.md` — fixed in fix round 1, re-check in round 2: `check MOB-2` demands that queued items belong to the account that wrote them, that none is sent under another account after sign-out or an account change, and that the user is told what happens to unsent items — 7.3 (MOB-2)

Fold: A44-12, Q44-5 (LOW, the higher rating wins) — `docs/kanit/0044-appsec.md`, `docs/kanit/0044-qa.md` — fixed in fix round 1, re-check in round 2: "Stop and escalate" of `visual-assets` names the owners: product code, the stack engineer; in-product text, `ux-writer`; store text, `marketing`; upload and payment, the CEO; a new tool, the Architecture board — REQ-4

Fold: Q44-7 (LOW) — `docs/kanit/0044-qa.md` — fixed in fix round 1, re-check in round 2: the eval criteria of the new cases also reject a wrong verdict written in bold or backticks, and `visual-assets` case 3 asks who pays; the trials are repeated and graded again — section 9, AC-11, AC-12

### Kept as folds

Fold: A44-04, second part (LOW) — `docs/kanit/0044-appsec.md` — open: the SVG limits also bind drawings of `product-designer`. Owner: the next spec that opens `.claude/skills/product-design/SKILL.md` adds "no event attribute, DOCTYPE or entity" to its line — 7.4 point 3, AC-6

Fold: A44-05, engineer part (LOW) — `docs/kanit/0044-appsec.md` — owner: the engineer who adds a Lottie file to a product uses the player build without expression support, so that the page needs no `unsafe-eval` — 7.4 point 4

Fold: A44-06, write-area part (LOW) — `docs/kanit/0044-appsec.md` — the known limit of section 8 also covers code under a signed spec. Owner: the main session: where `graphic-designer` is enabled, `product-designer` does not write under `docs/design/assets/`; where it is not, `product-designer` keeps `SOURCES.md` — section 8

Fold: A44-10 (INFO) — `docs/kanit/0044-appsec.md` — open. Owner: the main session: where a spec touches UI-2, WEB-4, WEB-5 or WEB-6, or adds SVG or Lottie files to a product, the gate brief names the matching file for `appsec`. The next spec that opens the `appsec` playbook adds the pointer — REQ-5

Fold: Q44-6, A44-11 (LOW, the higher rating wins) — `docs/kanit/0044-qa.md`, `docs/kanit/0044-appsec.md` — open. Owner: `business-analyst` names `e2e-mobile-web.md` in the Read cell for slow network, rotation and low power; the trigger line in `mobile-common` waits for a later spec — AC-6, 7.5

Fold: Q44-8 (LOW) — `docs/kanit/0044-qa.md` — open: where a profile disables `graphic-designer`, icons stay with `product-designer` (REQ-3), although `.claude/rules/routing.md` names only the new unit. Owner: a later spec rewords the row — REQ-3, AC-7

Fold: Q44-9 (INFO, raised to LOW by the internal audit) — `docs/kanit/0044-qa.md` — open: the standards index still says "eight" files and its id map lacks the newer prefixes. Owner: a later spec, with PREP-1 and PREP-2 of 0041 — AC-6

Fold: Q44-10 (INFO) — `docs/kanit/0044-qa.md` — open: the site page says 31 agents and its organisation cards name no `graphic-designer` (nor `database-engineer`). Owner: the next spec that opens `site/index.html` — AC-8

## Gate round 2 (head 2a6ea80, 2026-12-24)

Both gates gave verdict pass (`qa-engineer` leaves AC-13 unproven and AC-14 unproven in part); closed: A44-01, A44-02, A44-03, A44-04 first part, A44-05 file part, A44-06 checklist part, A44-07, A44-08, A44-09, A44-12, Q44-1 to Q44-5; Q44-7 is INFO now.

Fold: A44-13, Q44-13 (INFO) — `docs/kanit/0044-appsec.md`, `docs/kanit/0044-qa.md` — owner: the main session, because the unit has no Bash: it runs `git status --short --untracked-files=all` before and after the run, compares the two, and compares files that were already changed by content. A later spec moves the line to where the main session reads it — section 8

Fold: A44-14, Q44-12 (INFO) — `docs/kanit/0044-appsec.md`, `docs/kanit/0044-qa.md` — owner: `business-analyst`: for a state-changing route with cookie sign-in it also names `access-scope.md` in the Read cell. A later spec adds the pointer and sets the Cites cell to ACC-10 — 7.2, REQ-5

Fold: A44-15 (INFO, raised to LOW by the internal audit) — `docs/kanit/0044-appsec.md` — owner: `qa-engineer`: the forged-header check runs only against an own test or local host with its own cache, never against production — 7.3 (WEB-5)

Fold: Q44-7 (INFO) — `docs/kanit/0044-qa.md` (Round 2) — owner: `qa-engineer` reads each trial output, not the grade alone: a bold label or `__pass__` passes when the right literal is also quoted, `/CEO/` tests a mention and not who pays, and case 9 accepts "middleware is enough ... directly" with `verdict: fail`. A later spec tightens the criteria — section 9, AC-11, AC-12

Fold: Q44-11 (INFO) — `docs/kanit/0044-qa.md` — owner: a later spec adds `own` to the `/itself|direct/i` criterion of `software-architecture` case 9, which fails a right answer in other words — section 9, AC-11

Fold: Q44-14 (INFO) — `docs/kanit/0044-qa.md` — owner: `graphic-designer`, with `ux-writer` for the text: text drawn as shapes cannot carry copy keys, so a Lottie file holds no text, or each language has its own file, named in the asset list — 7.4 point 4

## Internal audit (head 76aa453, 2026-12-24)

Fold: IA44-1 (LOW) — `docs/kanit/0044-audit.md` — open. Owner: `business-analyst`: a read or action that is public on purpose is on the reviewed anonymous list of ACC-3, and the spec records it as a UI-2 departure (`appsec` gate). A later spec rewords rule and check — 7.3 (UI-2)

Fold: IA44-3 (INFO) — `docs/kanit/0044-audit.md` — open. Owner: `graphic-designer`: a store source is a text layout (size, named slot per screen, copy key per text); the CEO or a tool composes it outside the repository. A later spec adds this to point 5 — 7.4 point 5

Fold: IA44-2 (INFO) — `docs/kanit/0044-audit.md` — closed by this documents commit. Owner: `business-analyst`: the closing count below is corrected — none (this file)

Fold: IA44-4 (INFO) — `docs/kanit/0044-audit.md` — closed by this documents commit. Owner: `business-analyst`: the missing work log entries are added to `docs/kanit/0044-notes.md` — none (work log)

Fold: Q44-9, A44-15 (LOW, the higher rating wins) — `docs/kanit/0044-audit.md` — raised from INFO: Q44-9 is of the same kind as PREP-1 and PREP-2 of 0041. The two earlier lines in this file stand with the new rating; their owners are unchanged — AC-6, 7.3 (WEB-5)

Fold: A44-05 engineer part, A44-06 write-area part (INFO) — `docs/kanit/0044-audit.md` — open: they count as open findings, not as closed tightenings. Owners as in their lines above — 7.4 point 4, section 8

## Quality office (head 34692a5, 2026-12-24)

Fold: QO44-1 (INFO) — `docs/kanit/0044-quality.md` — open: the `graphic-designer` routing row does not name the video plan. Owner: the main session sends a video plan to `graphic-designer` where that unit is enabled. A later spec adds "video plan" to the row, with Q44-8 — REQ-2

Fold: QO44-3 (INFO) — `docs/kanit/0044-quality.md` — open. Owner: `graphic-designer`: contrast, alt text and captions of a store visual or video are part of the asset list or the report. A later spec adds this to the playbook — 7.4

Fold: QO44-4 (INFO) — `docs/kanit/0044-quality.md` — open. Owner: `graphic-designer`: the store source states that real screens show demo data only, no customer data; whoever takes the screen follows it. A later spec adds this to point 5 — 7.4 point 5

## Open after the quality office

CRITICAL 0, HIGH 0, MEDIUM 0.

- LOW 6: A44-04 second part; Q44-6 = A44-11; Q44-8; Q44-9; A44-15; IA44-1. Above the limit of 3 of `.claude/rules/routing.md`, so the CEO decides.
- INFO 13: A44-10; A44-13 = Q44-13; A44-14 = Q44-12; Q44-7; Q44-10; Q44-11; Q44-14; A44-05 engineer part; A44-06 write-area part; IA44-3; QO44-1; QO44-3; QO44-4.

The audit recommends accepting the six LOWs on a condition: the carrier spec comes before the first Next.js or Astro job and before the first forged-header test. No forged-header test runs on a live site.

No code commit follows. Carrier: one full Lane 2 spec with the `appsec` gate, for the open items of 0041 (`docs/kanit/0041-folds.md`) and 0044 together. A Lane 1 quick spec is too small (QO44-6: about 17 files, access and release rules). For Q44-11 that spec may add an alternative wording, never drop a criterion. It also takes the same `git status` wording in `.claude/skills/data-engineering/SKILL.md:51`, and it should put the A44-05 engineer part and the A44-06 write-area part into a playbook.
