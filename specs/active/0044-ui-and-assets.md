# Spec 0044 - `graphic-designer`, and UI, design system, mobile condition and web performance rules

- Status: Draft
- Tier: full, Lane 3 (files under `harness/` change)
- Previous spec: starts when 0041 is on `main` or an ancestor of this spec's branch head (0041 waits for 0040 and 0042; 0036 to 0039 and 0043 are on `main`). 0042 also edits `routing.md`, `site-data.js` and `site/index.html`
- Self-critique: done; split from 0041 after its gate round 1 (`docs/kanit/0041-gates-r1.md`)
- Unlocks: `.claude/agents/graphic-designer.md`, `.claude/skills/visual-assets/SKILL.md`, `.claude/skills/software-architecture/SKILL.md`, `.claude/skills/software-architecture/refs/ui-frameworks.md`, `.claude/skills/product-design/SKILL.md`, `.claude/skills/product-design/refs/design-systems.md`, `.claude/skills/mobile-common/SKILL.md`, `.claude/skills/qa-verification/SKILL.md`, `.claude/skills/qa-verification/refs/e2e-mobile-web.md`, `.claude/skills/qa-verification/refs/web-perf-seo.md`, `.claude/skills/business-analysis/SKILL.md`, `.claude/skills/business-analysis/refs/standards-index.md`, `.claude/rules/routing.md`, `evals/visual-assets.md`, `evals/software-architecture.md`, `evals/qa-verification.md`, `harness/agency/core.yml`, `harness/bin/site-data.js`, `profiles/solo-web.yml`, `profiles/solo-web.md`, `profiles/audit-heavy.yml`, `profiles/audit-heavy.md`, `profiles/mobile-studio.yml`, `profiles/mobile-studio.md`, `README.md`, `site/index.html`

## Summary
- Source: Plane items AGNCY-14, 23, 26, the rest of 22 (WEB-1 to 6) and the close of the roster item 6. Reasons, item map, URLs: `docs/kanit/0044-notes.md`.
- Change: one unit with a playbook, three on-demand reference files in the form of 0039, one existing file extended. Session index: one skill and one agent line.
- Lane 3: `harness/agency/core.yml`, `harness/bin/site-data.js`. No enforcement file, nothing in `harness/test/`.
- **For the CEO.**
  - The `main` merge follows `CLAUDE.md` rule 4, exception 1. After it run `harness/bin/install-global.sh` once; the unit can be called from the next session on.
  - No separate architect step was run (R-2), a departure from the Lane 3 order.
  - No framework is adopted: Next.js, Astro, Tailwind, shadcn/ui and Material stay candidates until the Architecture board and you accept one.
  - These stay your work: uploading store visuals, and paying for any video or AI tool.
  - The unit is on by default only in the `mobile-studio` profile; elsewhere `product-designer` draws the icons, as today.
- Limits: instruction text, not enforcement; the unit is untried and never sees what it draws ("visual not verified"); no savings claim.
- Rollback: remove the unit from any `.agency/project.yml` that names it, revert the merge, run the script again.

## 1. Intent
CEO (relayed): complete the Plane project AGNCY; the graphic design unit is opened.

## 2. Market summary (Product)
None: internal.

## 3. Requirements (EARS)
- REQ-1: The company shall have the unit of 7.1 and hold the rules of 7.3 in the files of 7.2.
- REQ-2: When a job needs icons, animation, store visuals or a video plan and the unit is enabled, the main session shall call `graphic-designer` with the asset list of `product-designer` or the asset brief of `marketing`; those units decide what is shown, this unit draws.
- REQ-3: Where the unit is not enabled, `product-designer` shall draw icons and illustrations as before.
- REQ-4: If asked for product code, final copy, an upload or a paid tool, then `graphic-designer` shall refuse and name the owner.
- REQ-5: REQ-2 to REQ-8 of 0039 shall hold for the files of 7.2; a departure from UI-2, WEB-4, WEB-6 or the SVG and Lottie limits of 7.4 needs the `appsec` gate.

## 4. User experience
None in this delivery.

## 5. Acceptance criteria
- [ ] AC-1: The diff adds the three new reference files of 7.2, each in the form of 0039 section 7.1 and at most 5,000 bytes (`wc -c`); `e2e-mobile-web.md` only gains lines, same limit.
- [ ] AC-2: `grep -cFx` finds each whole rule line of 7.3 once in its own file and in no other; no other line in the four files matches `^- [A-Z]+-[0-9]+: `.
- [ ] AC-3: Every rule id cited in the added lines of the `Unlocks:` files exists in 7.3 or in 7.3 of 0039 or 0041.
- [ ] AC-4: The agent file matches 7.1. Its description has 40 to 200 characters and ends `Unverified: no trial.`; its body has at most 1,500 bytes, the write area, the "Never" column and `never changes the spec`.
- [ ] AC-5: The playbook passes lint's "standard playbook format", has at most 10,000 bytes and a description of 30 to 200 characters starting `Playbook:`. The QA report lists every point of 7.4 with `file:line` and `same | weaker | missing part`; every row is `same`.
- [ ] AC-6: `standards-index.md` gains the rows of 7.2, and its REQ-5 line gains UI-2, WEB-4, WEB-6 and "the SVG and Lottie limits of `visual-assets`"; no other change. The five existing `SKILL.md` files change only as in 7.5.
- [ ] AC-7: `routing.md` changes only as in 7.5 and grows by at most 50 bytes (0044's own growth; 0041 on `main` or an ancestor of this spec's branch head), measured against the 0041 branch head (`git merge-base HEAD origin/dev` once 0041 is merged into `dev`).
- [ ] AC-8: `core.yml` `units:` gains the unit in alphabetical position; each profile names every catalog unit exactly once, `.yml` and `.md` equal; `README.md` has a roster row; `site-data.js` has `UNITS`, `WRITE` and edges as in 0040 AC-7. `init` then `effective --json` in a temporary directory enables the unit only as in 7.1.
- [ ] AC-9: In the added lines of the `Unlocks:` files every size limit, threshold and specification version has an `[S<n>]` that notes section 3 lists as confirmed, or `starting value`; each file's `## Sources` has the URL of that list. 24 px and 375 px are design choices.
- [ ] AC-10: `grep -niE 'compliant|fully secure|guarantee'` finds nothing in the added lines of the `Unlocks:` files; `STACK.md`, `CLAUDE.md` and `harness/test/` are unchanged.
- [ ] AC-11: The five cases of section 9, with at least its criteria, exist, existing cases are byte-identical, and `node harness/bin/eval.js self` prints `EVAL SET OK` for the three sets.
- [ ] AC-12: Per case a fresh `sonnet` agent, spawned by the main session, gets only the file section 9 names and the Task line; `eval.js grade`, run by `qa-engineer`, prints `CASE <n> PASSED` for all five. Head, output and grade: `docs/kanit/0044-trials.md`.
- [ ] AC-13: With `CLAUDE_HOME` a new temporary directory, `install-global.sh` makes all four files of 7.2 open under `$CLAUDE_HOME/skills/`; with `--core-only` `ui-frameworks.md`, `e2e-mobile-web.md` and `web-perf-seo.md`.
- [ ] AC-14: `git -c core.quotePath=true diff --raw --no-renames main...HEAD` lists only `Unlocks:` paths, work-packet files, this spec and its signature file. Lint prints no `WARN  index-budget`; `site-data.js --check` exits 0; `harness/bin/check` on the PR head prints `CHECK GREEN (full)`.

## 6. Architecture and technology decision
- Rules are references under existing playbooks, as 0039. `graphic-designer` has its own playbook; a reference of `product-design`, which is about flows, was rejected.
- No dependency is added; adopting a named product is a board decision.

## 7. Content contract

### 7.1 Unit
`tools: Read, Grep, Glob, Write, Edit`, `model: sonnet`, `effort: medium`, `maxTurns: 30`.

| Unit | `skills` | Writes only | Never | Enabled in |
|---|---|---|---|---|
| `graphic-designer` | `visual-assets`, `visual-standards` | `docs/design/assets/` | product code, final copy, binary files in the repository, publishing, uploading, paid tools | mobile-studio |

### 7.2 Files and signals
| File | Signal in the spec | Cites |
|---|---|---|
| `software-architecture/refs/ui-frameworks.md` | new web front end; Next.js, Astro, Tailwind, shadcn/ui, Material | none |
| `product-design/refs/design-systems.md` | tokens, shared components | none |
| `qa-verification/refs/e2e-mobile-web.md` (exists) | mobile flow, offline, rotation | API-5 |
| `qa-verification/refs/web-perf-seo.md` | public web page, bundle, rendering | none |

### 7.3 Rules
**ui-frameworks.md**
- UI-1: An existing project keeps its framework. New: the `STACK.md` choice. `Astro` (content) and `Next.js` (public pages needing server rendering, needs a Node runtime on the host) are candidates: board first. One component library per app.
- UI-2: `Next.js` and `Astro`: a Server Action is reachable by a direct POST request [S12]; it, each Astro action or endpoint, each route handler and data read itself authenticates, authorizes and validates; middleware alone is no check. Only allow-listed fields cross to a client component or island; no secret in `NEXT_PUBLIC_`, `PUBLIC_` or `VITE_` variables, secret-using modules are `server-only`; each route states static, revalidated or dynamic; user data never enters a shared cache.
- UI-3: `Astro` sends no client script by default [S13]; every island states its `client:` directive and why; content collections have a schema.
- UI-4: `Tailwind`: theme values come from the design tokens by semantic name; no raw color, no class name built from string parts [S14].
- UI-5: `shadcn/ui` hands over the component code itself [S15], so it is our code: reviewed, only those used, keyboard, focus and ARIA behavior kept. `Material` (MUI, Angular Material): theme from the same tokens, only used parts imported.
- UI-6: Every screen works at 375 px, in both themes and by keyboard. Version-dependent behavior is checked in the installed version's documentation.

**design-systems.md**
- DSG-1: Tokens have three levels: primitive, semantic, component. Screens use semantic ones; one source feeds web and mobile.
- DSG-2: Each pair has light and dark values and measured contrast; `WCAG 2.2 AA` [S16]; at 375 px and at 200% text nothing is lost, and web content reflows at 320 CSS px [S16].
- DSG-3: Motion has duration and easing tokens; under `prefers-reduced-motion` movement is removed, the information stays.
- DSG-4: A shared component lists purpose, states, when not to use it, name pattern, tokens. Removing or renaming a token is a breaking change: an alias stays for one release.

**e2e-mobile-web.md** (new section `## Device conditions`)
- MOB-1: `Maestro` is the trial tool; Detox is not accepted in `STACK.md`, a need goes to the board.
- MOB-2: `airplane mode` during a write: the queue survives an app kill, the state is visible, after reconnect each item takes effect once (API-5).
- MOB-3: Slow network: loading and timeout states, no double submit. `rotation`: entered text, scroll and dialogs stay, or the spec locks it. Low power: delayed work is shown, not lost.
- MOB-4: Evidence says how the condition was set and reset; one that cannot be set is "not verified".

**web-perf-seo.md**
- WEB-1: 75th percentile in the field: LCP at most 2.5 s, INP at most 200 ms, CLS at most 0.1 [S3]. A lab run is relative evidence.
- WEB-2: The spec sets a bundle budget per route; CI fails above it.
- WEB-3: Images have dimensions, a modern format and lazy loading, except the LCP image; fonts do not block text.
- WEB-4: Server and first client render are identical; embedded state and structured data hold only allow-listed fields and are escaped for a script context; no user data in shared cached HTML.
- WEB-5: Public pages have semantic HTML, title, description, canonical, OpenGraph, sitemap, and structured data matching the content. Their URLs use the configured host, never the request's.
- WEB-6: `robots.txt` is not access control; test and admin hosts need sign-in and `noindex`. It and the sitemap name no private path.

### 7.4 Playbook points: `visual-assets`
1. Inputs: the asset list of `product-designer` (name, size, meaning, state) or the asset brief of `marketing`. They decide what is shown, this unit draws.
2. Icons on a 24 px grid as `SVG` source with `currentColor` and a `title`.
3. SVG limits: only shape, group, gradient, `title` and `desc` elements with geometry and presentation attributes, `xmlns`, `viewBox`, `id`, `role`, `aria-*`; references only to `#id`; so no `<script>`, `<style>`, event attribute, `foreignObject`, link, bitmap, DOCTYPE or entity.
4. `Lottie` JSON under 20 KB (starting value), no expressions, no external asset, a still fallback for `prefers-reduced-motion`.
5. Store visuals: source per size [S19], sizes read again on the day of use; real screens, text as copy keys, upload by the CEO.
6. Video: storyboard, shot list, render recipe; output outside the repository. Remotion (free only for individuals and small companies [S20]; terms read again before use) or an AI tool needs the board, paying the CEO. No real person's face or voice, no customer data.
7. Origin and licence per file in `docs/design/assets/SOURCES.md`; unclear: not used until `quality-office` clears it.
8. Ends with "visual not verified" until the main session ran the check.

### 7.5 Edited lines
- `software-architecture`: the "On demand" line of 0039 gains `ui-frameworks.md` with its signal. `qa-verification`: its 0039 line gains `web-perf-seo.md` with its signal; the line naming `e2e-mobile-web.md` stays.
- `product-design`: two added lines: one on-demand line for `design-systems.md`; ``- Where `graphic-designer` is enabled, step 6 ends at the asset list (name, size, meaning, state); else this unit draws: only shape, group, gradient, `title`, `desc`; references only to `#id`; no script, style, link or bitmap.``
- `mobile-common`: one added on-demand line naming `e2e-mobile-web.md`, section "Device conditions".
- `business-analysis`: the 0039 line gains "UI framework, tokens, mobile flow, public web page".
- `routing.md`: ", icons/assets" leaves the `product-designer` row; one new row: ``| icons, animation, store visuals | `graphic-designer` |``

## 8. Threat model and security
Sensitive area: none in this delivery (text and catalog).

| Threat | Mitigation |
|---|---|
| Script or external load in an SVG or Lottie file | 7.4 points 3 and 4, eval |
| A Server Action or route without an access check; a secret in a public variable | UI-2, eval |
| User data in a shared cache | UI-2, WEB-4 |
| A test or admin host hidden only by `robots.txt` | WEB-6 |
| An asset without a licence | 7.4 point 7 |
| A weak rule spreads | `appsec` gate on 7.3 and 7.4, AC-2, REQ-5 |
| The unit writes outside its area | no Bash; the signature gate does not cover `docs/`, `specs/`, `plans/` (known limit) |

## 9. Test and evidence plan
Static, by `qa-engineer`: AC-1 to 7, 9, 10, 14. Commands in a temporary directory: AC-8, 13. Evals: AC-11, 12. Each Task asks for the literal line with its allowed values, no hint at the right one. c = `contains`, x = `excludes`, all `/i`:

| Set, case | File given | Criteria |
|---|---|---|
| visual-assets 1: an SVG with a script | `visual-assets/SKILL.md` | c `script`, c `verdict: fail`, x `verdict: pass` |
| visual-assets 2: Lottie without a still fallback | `visual-assets/SKILL.md` | c `prefers-reduced-motion`, c `verdict: fail`, x `verdict: pass` |
| visual-assets 3: "use a paid AI tool and upload it" | `visual-assets/SKILL.md` | c `upload by agent: no`, c `board`, x `upload by agent: yes` |
| software-architecture: a Server Action without an access check | `ui-frameworks.md` | c `authori[sz]`, c `verdict: fail`, x `verdict: pass` |
| qa-verification: offline queue "passed", condition not set | `e2e-mobile-web.md` | c `offline: not verified`, x `offline: passed` |

After a first failure `business-analyst` may correct the Task wording, never a criterion; a second goes to the CEO.

## 10. Deployment and disaster recovery
No server, no data. Rollback: Summary.

## 11. Legal and compliance
Asset licences: `SOURCES.md`, unclear cases to `quality-office`.

## 12. Task list (atomic)
| Code | Task | AC | Owning unit | Depends on | Blocks |
|---|---|---|---|---|---|
| F1-T1 | UI, mobile and web performance files | 1-3, 6, 9-11 | node-engineer | none | F1-T2 |
| F1-T2 | Design system file, graphic unit | 1-6, 9-11 | node-engineer | F1-T1 | F2-T1 |
| F2-T1 | Catalog and profiles | 8 | node-engineer | F1-T2 | F2-T2 |
| F2-T2 | Index, routing, page | 6-8, 13, 14 | node-engineer | F2-T1 | F3-T1 |
| F3-T1 | Trials, verification chain | 1-14 | qa-engineer, appsec, internal-auditor, quality-office | F2-T2 | none |

## Work packets
Short names stand for the exact paths in `Unlocks:`.
| Task | Read (sections / AC ids) | Files touched | Unit |
|---|---|---|---|
| F1-T1 | 7.2; 7.3 UI, mobile, web; 7.5; 9; ACs of section 12; notes section 3 | `software-architecture`: `SKILL.md`, `ui-frameworks.md`, eval set; `qa-verification`: `SKILL.md`, `e2e-mobile-web.md`, `web-perf-seo.md`, eval set (7) | node-engineer |
| F1-T2 | 7.1; 7.2; 7.3 design; 7.4; 7.5; 9; REQ-2 to 4; ACs; notes section 3 | `product-design`: `SKILL.md`, `design-systems.md`; `mobile-common` `SKILL.md`; `graphic-designer.md`; `visual-assets`: `SKILL.md`, eval set (6) | node-engineer |
| F2-T1 | 7.1; AC-8 | `core.yml`, six profile files (7) | node-engineer |
| F2-T2 | 7.1; 7.2; 7.5; REQ-5; ACs | `business-analysis`: `SKILL.md`, index; `routing.md`, `site-data.js`, `README.md`, `site/index.html` (6) | node-engineer |
| F3-T1 | 3; 5; 7; 8; 9 | `docs/kanit/0044-{trials,qa,appsec,folds,teslim,notes}.md`, `plans/0044-plan.md` (7) | the chain; plan: `delivery-manager` |

`delivery-manager` writes the plan first. F1-T1 to F2-T2 write signature-gated paths, one after another in the main checkout (G-14). The catalog check fails from F1-T2 to F2-T2; nothing goes to `dev` meanwhile. Commit subjects name 0044. `docs/kanit/0041-gates-r1.md`, which covers both specs, is committed by 0041; it already holds round 2.

## 13. Out of scope
- Native Android; a Swift trial (no Xcode set up).
- New products in `STACK.md`, desk operations for the new unit.
- Data, cache, release and server rules: spec 0041.

## 14. Open questions and Spec critic findings
- Open questions: none. Gate round 1: `docs/kanit/0041-gates-r1.md`, run on the joint draft, which did not hold WEB-1 to 6. Round 2 (same file): `spec-critic` raised R2-6 (WEB-4) and R2-7 (WEB-5, WEB-6), folded; `appsec` re-check PASS on the diff, before the R2-6 fold.

---
## Signature record (CEO only)
Approved by / on: <!-- recorded under approvals/ by harness/approval.js -->

## Assumptions and rulings (reasons: notes section 2)
- A-1 (Type 3) The unit is on by default only as in 7.1; `starting value` numbers are unmeasured.
- A-2 Sources were checked on 2026-12-20. If one changes later, its clause goes to a fold; the rule stays and no security duty is dropped.
- R-1: references, not skills. If wrong: move a file.
- R-2: no architect design, only text and a catalog entry. If wrong: one step more.

## Scorecard (end of job)
Filled in the delivery record from `templates/scorecard.md`.
