# 0044 notes: item map, reasons and sources

Non-normative. The signed spec (`specs/draft/0044-ui-and-assets.md`, later `specs/active/`) wins. Split from 0041 after its gate round 1; findings and rulings: `docs/kanit/0041-gates-r1.md`.

## 1. Item map
| Item | Asks for | Where it went | Difference |
|---|---|---|---|
| AGNCY-6 (rest) | two units | graphic unit: 7.1; database unit: 0041 | with both the roster item closes |
| AGNCY-14 | five UI skills | `ui-frameworks.md` (UI-1 to 6) | one file, read only when a packet names it; no framework is adopted (A-02) |
| AGNCY-22 (rest) | `web-perf-seo` | `web-perf-seo.md` (WEB-1 to 6) | text from `docs/kanit/0039-notes.md` section 9; WEB-4, WEB-5 and WEB-6 each gained one clause in round 2 (R2-6, R2-7) |
| AGNCY-23 | `mobile-testing`, Swift process | MOB-1 to 4 in `e2e-mobile-web.md` | Detox is not accepted in `STACK.md`; `swift-engineering` already has toolchain, preflight and evidence steps, and only a trial is missing, which needs Xcode |
| AGNCY-26 | `graphic-designer`, `design-systems` | 7.1, 7.4, `design-systems.md` | rendered images and video stay outside the repository; an AI video tool costs money and is the CEO's decision |

## 2. Reasons
- **Lane 3, no enforcement file, R-1, R-2:** as 0041 notes section 2.
- **Order.** Both specs edit the index, the catalog, the profiles, `routing.md` and the On demand line of `software-architecture`. Parallel delivery would conflict, so 0044 waits.
- **Icons: one owner at a time (C-7).** `product-design` step 6 draws icons today. The added line hands drawing over only where `graphic-designer` is enabled, so no project is left without an owner.
- **375 px (C-16, A-16).** `visual-check.sh`, `react-engineering` and `visual-standards` use 375 px; the 360 px of the Plane item had no tool behind it. WCAG 2.2 tests reflow at 320 CSS px, so DSG-2 names that width next to the AA claim; otherwise a 375 px check could be read as proof of AA.
- **UI-1 (A-02).** `STACK.md` holds React, TypeScript and Vite; none of the named frameworks has a row.
- **Wide trigger.** UI-2, WEB-4 and WEB-6 hold access and data rules, as do the SVG and Lottie limits; a departure goes to `appsec`.
- **WEB rules and the gates.** Round 1 ran on the joint draft, which listed them as out of scope. They were added after it, so the round 2 diff held them: `spec-critic` raised R2-6 (MEDIUM, WEB-4) and R2-7 (LOW, WEB-5, WEB-6), both folded; `appsec` passed its re-check of the diff plus S-01, S-02 and C-2; the board did not see them. `docs/kanit/0041-gates-r1.md` line 64 and the round 2 table.

## 3. Sources, checked 2026-12-20
S3 keeps the number it has in 0039, because WEB-1 is copied unchanged; it is not the S3 of 0041.

| Id | URL | What the page says (short) | Result | Rule |
|---|---|---|---|---|
| S3 | https://web.dev/articles/vitals | LCP 2.5 s, INP 200 ms, CLS 0.1, 75th percentile | confirmed (0039 notes section 5) | WEB-1 |
| S12 | https://nextjs.org/docs/app/guides/data-security | an exported Server Action is reachable by a direct POST request; check authorization inside it | confirmed | UI-2 |
| S13 | https://docs.astro.build/en/concepts/islands/ | client script is removed by default; a `client:` directive makes an island | confirmed; no version on the page | UI-3 |
| S14 | https://tailwindcss.com/docs/detecting-classes-in-source-files | class names built by concatenation or interpolation are not understood | confirmed (v4 docs) | UI-4 |
| S15 | https://ui.shadcn.com/docs | it hands over the component code, which is edited directly | confirmed, reworded: the page does not say "copied into the project" | UI-5 |
| S16 | https://www.w3.org/TR/2024/REC-WCAG22-20241212/ | AA: contrast 4.5:1 (large text 3:1), text to 200%, reflow at 320 CSS px | confirmed, pinned to 12 December 2024 | DSG-2 |
| S19 | https://developer.apple.com/help/app-store-connect/reference/screenshot-specifications and https://support.google.com/googleplay/android-developer/answer/9866151 | image sizes per store | confirmed; undated and changing, so read again on the day of use | 7.4 point 5 |
| S20 | https://www.remotion.dev/docs/license/pricing.md | free for individuals and companies of up to 3 people, above that a paid licence | confirmed; old URL was only an index; no price is copied | 7.4 point 6 |

Not from a source: the remarks on public-prefix variables, route handlers and middleware (UI-2) come from the `appsec` gate's own knowledge.

Number labelled `starting value`: 20 KB Lottie file (AGNCY-26). The 24 px grid and the 375 px width are design choices.

## 4. Anchor re-check, 2026-12-21
Done against the tree on branch `spec/0042-modes-onboarding` (0036 to 0039 and 0043 in `specs/done/`, 0042 signed in `specs/active/`, 0040 and 0041 still drafts). Each quote was found by `grep`:

| Anchor in the spec | Found at | Result |
|---|---|---|
| 7.5 `software-architecture` "On demand" line of 0039 | `software-architecture/SKILL.md:16` | holds |
| 7.5 `qa-verification` 0039 line; line naming `e2e-mobile-web.md` | `qa-verification/SKILL.md:17`, `:16` | holds |
| 7.5 `product-design` step 6 | `product-design/SKILL.md:22` (`6. **Assets.**`) | holds |
| 7.5 `business-analysis` 0039 line | `business-analysis/SKILL.md:16` | holds |
| 7.5 `routing.md` row with ", icons/assets" | `routing.md:15` | holds; 0042 E-1, E-2 edit only the Models bullets |
| AC-6 index REQ-5 line; table form | `standards-index.md:22`; rows `:7-14` write `none` in Cites | holds; empty Cites cells of 7.2 set to `none` |
| 7.2 `e2e-mobile-web.md` exists, has no `## Device conditions` and no `^- [A-Z]+-[0-9]+: ` line (AC-1, AC-2) | sections at `:5-26` | holds |
| 7.2 Cites API-5 | `api-realtime.md:10` | holds |
| REQ-5: 0039 REQ-2 to REQ-8; AC-1: 0039 section 7.1 | `specs/done/0039-standards-skills.md:24-30`, `:57` (`### 7.1 Form`) | holds; path moved from draft to done |
| WEB-1 to 6 source, S3 | `docs/kanit/0039-notes.md:59`, `:95-100` | holds |
| AC-8 0040 AC-7 (`UNITS`, `WRITE`, edges) | `specs/draft/0040-engineering-units.md:51`; `site-data.js:27`, `:113` | holds; 0040 is still a draft |
| AC-8 `init`, `effective --json`; guard | `agency-config.js:6`; guard refuses only `apply` (`guard.js:1323`) and `agency.js` except `models` (`:1334`) | holds |
| AC-5, AC-14 lint lines | `lint.js:48`, `:709-711` | holds |
| AC-11, AC-12 eval output | `eval.js:75` (`EVAL SET OK (<n> cases)`), `:82` (`CASE <n> PASSED (...)`) | holds as substrings |
| AC-13 `CLAUDE_HOME`, `--core-only` | `install-global.sh:5`, `:11`, `:104` | holds; core agents include `software-architect` and `qa-engineer` |
| AC-14 `site-data.js --check`, `CHECK GREEN (full)` | `site-data.js:246-253`; `check:141` | holds |
| MOB-1 Detox, UI-1 stack | `STACK.md:30`, `:10` (working-tree copy, modified, not committed) | holds |
| notes 375 px | `react-engineering/SKILL.md`, `visual-standards/SKILL.md`, `harness/bin/visual-check.sh` exists | holds |
| Header order | 0043 is on `main`; 0041 waits for 0040 and 0042 | header line rewritten |
| Work packets: round 2 "is appended" | already in `0041-gates-r1.md:68-84` | reworded |

## 5. Not checked
- No eval, installer, lint or `check` command was run (no shell in this unit).
- Session file budget (`lint.js:695`, 33,539 bytes): 0042 E-2 adds a bullet to `routing.md`, so the room for AC-7 is smaller; measured only on the PR head (AC-14).
- AC-7 bound (2026-12-21): 0041 is on `main` before 0044 starts and AC-7 measures against `git merge-base HEAD origin/dev`, so only 0044's own growth counts; AC-7 now states the 50-byte bound alone ("with 0041 at most 190" dropped).
- 0040 and 0041 may still change before 0044 starts; AC-8 cites 0040 AC-7 and AC-3 cites 0041 section 7.3. Re-check both anchors when 0041 is on `main`.
- Whether `appsec` re-read WEB-4 after the R2-6 fold: the round 2 record shows the re-check ran on the diff, and folds follow a round, so this is inferred, not recorded.

## 6. Do WEB-1 to 6 still need a gate read before signature?
No. `spec-critic` read them in round 2 (R2-6, R2-7) and `appsec` passed the diff that held them. Both findings were MEDIUM or LOW, and a pre-signature gate runs one round unless a finding is HIGH+ (`routing.md`, Every lane). This re-check changed no rule text. WEB-1 to 3 add no product, so the board has nothing to judge. The folded WEB-4 text is read again by `appsec` in F3-T1 on the delivered file (section 8, "`appsec` gate on 7.3 and 7.4").

## Work log (red runs, refused commands)

- Base: `c63ef16`, the green head of 0041.
- Red runs: F1-T1, F1-T2 and F2-T1 ended with one expected lint failure each (page data stale until F2-T2). F2-T2 was green (102 ok, 0 failed).
- F1-T1 had one read-only listing that exited 2 (wrong path).
- Hash differences: two, both expected from the fix round of 0041 and applied by anchor: `evals/software-architecture.md` (F1-T1) and `site/index.html` (F2-T2).
- Refused: the plan agent's first read was refused by the guard (glob word) and was not repeated.
- Refused, QA round 1, first: a read that named the config file of the catalog. Not sent again.
- Refused, QA round 1, second: an inline `node` script that would have graded the outputs again and written the trials file. Not sent again. The trials record was written with the file tool from the grades already printed; all five trials are to be repeated and graded anew on the fixed head.
- Fix round 1, three commits: `7eb4787` (red by design: the five bold wrong answers failed on their new excludes lines; `site-data.js --check` was stale once and was written anew), `b1f2939` and `4266b17` (no red run; one lint call was interrupted by a queued message and run again unchanged). The last two were made by a `haiku` engineer (one and two lines).
- AppSec round 2: one refused command (a combined read-only search that named the catalog word), not sent again; quoted in `docs/kanit/0044-appsec.md`.
- The two entries above (fix round 1, AppSec round 2) were added after the fact, on the audit's finding IA44-4 (`docs/kanit/0044-audit.md`).
