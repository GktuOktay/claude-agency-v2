# Spec 0044 - AppSec, round 1

findings[]: 12 (CRITICAL 0, HIGH 0, MEDIUM 1, LOW 8, INFO 3)

```
Spec: 0044
Gate: appsec
Round: 1
Head: 75c462f22291c87355408ed88172f6a7b0f14401
Verdict: pass
Open findings: 12
Result: PASS WITH FINDINGS
```

AppSec report: Spec 0044 | Stop: B (code, before delivery) | Base: c63ef1668deddf3a4908172eee4ea9e3fc022770
Summary: CRITICAL 0, HIGH 0, MEDIUM 1, LOW 8, INFO 3.
There is no HIGH+, so this is not a security stop. The delivery changes files under `harness/`, so any finding still open, accepted LOW and INFO included, sends the merge to the CEO (`CLAUDE.md` rule 4, exception 1).
No fix below changes a signed rule line, `Unlocks:` or the signature. One part of A44-04 (the short line in `product-design/SKILL.md`) can only be corrected by a later spec.

## Threat areas

| AC / threat area | Evidence | Status |
|---|---|---|
| Rule lines equal the signed text | `sort \| uniq -c` over the spec and the four files: all 20 rule lines (UI 6, DSG 4, MOB 4, WEB 6) occur exactly twice | Equal |
| UI-2: Server Actions, public variables, caches | Rule covers own check per action, endpoint, route handler and data read; middleware is not enough; field allow-list; no user data in a shared cache | Rule good. Check line drops parts: A44-01. Gaps: A44-02 |
| UI-5: copied component code | "reviewed, only those used" | Good for the code; its source and packages are open: A44-08 |
| WEB-4: embedded state, structured data | Check line carries the allow-list, script escaping, shared cached HTML and the `appsec` departure | Same as the rule |
| WEB-5: host | Rule: "never the request's". Check: only "a forged host header" | A44-03 |
| WEB-6: `robots.txt`, test and admin hosts | Check asks for sign-in, `noindex` and no private path | Same in substance |
| Other check lines | UI-1, UI-3, WEB-1 to 3, MOB-1, MOB-3, MOB-4, DSG-1, DSG-3, DSG-4 match. UI-4 omits "from the design tokens", DSG-2 omits the AA level, WEB-5 omits "structured data matching the content" | Not security; for `qa-engineer` |
| SVG limits (7.4 point 3) | `visual-assets/SKILL.md:19` holds the signed text and adds `verdict: fail`. It is an allow-list, so `use`, `animate`, `image`, `filter` and `foreignObject` are out | Not weaker than the spec. Clarify: A44-04 |
| Lottie limits (7.4 point 4) | `visual-assets/SKILL.md:20`, same text plus `verdict: fail` | Not weaker than the spec. Clarify: A44-05 |
| New unit: tools | Read, Grep, Glob, Write, Edit (`graphic-designer.md:4`). No Bash, no web tool | Upload, purchase and download blocked technically |
| New unit: enforcement files | `UNLOCK_CALLERS` (`harness/policy.js:417`) is unchanged and does not name the unit | Blocked in `auto` mode, by code reading |
| New unit: write area | Instruction only; lies inside the `product-designer` area | A44-06 |
| External content, real person, customer data, licence, paid tool | `visual-assets/SKILL.md:22,23,25,48-51` | Covered by text. Reading store sizes and terms is not possible for the unit: A44-07 |
| Catalog and profiles | One name added per list. `mobile-studio`: enabled; `audit-heavy`, `solo-web`: disabled. No other name moved; `appsec` stays enabled in all three; `core_units` has no diff | No other unit's permission changes |
| Enforcement, hooks, settings, workflows, tests | Raw diff, 29 paths: none of `policy.js`, `guard.js`, `.claude/settings.json`, `.github/workflows/`, `approvals/`, `CLAUDE.md`, `harness/test/`. No `D` status, no mode change | Not touched |
| `routing.md` | "icons/assets" leaves one row, one row added; no gate or lane text changed | Not weakened. The row also points to the unit where a profile disables it; REQ-3 is only in `product-design/SKILL.md:24`. Functional, for `qa-engineer` |
| Standards index, REQ-5 | Adds UI-2, WEB-4, WEB-6 and the SVG and Lottie limits; removes nothing | Good, except A44-03 and A44-10 |
| Secrets, personal data, home paths | Pattern search over all added lines, `site/index.html` included: no hit | Clean |
| Supply chain | No install or fetch command added; URLs are sources only | Good |

## Findings

| Id | Severity | file:line | Finding | Action |
|---|---|---|---|---|
| A44-01 | MEDIUM | `.claude/skills/software-architecture/refs/ui-frameworks.md:15,19` | The check for UI-2 drops the field allow-list and the server-only modules | Code commit and fold |
| A44-02 | LOW | `ui-frameworks.md:7,15` | UI-2 has no CSRF point, and `server-only` does not fit Astro | Code commit and fold |
| A44-03 | LOW | `.claude/skills/qa-verification/refs/web-perf-seo.md:10,18`; `standards-index.md:32` | WEB-5 check covers one header only; the host clause has no `appsec` trigger | Code commit and fold |
| A44-04 | LOW | `.claude/skills/visual-assets/SKILL.md:19,41`; `.claude/skills/product-design/SKILL.md:24` | SVG: `style` attribute, processing instruction and `id` names are not addressed; the `product-designer` line is shorter | Code commit and fold |
| A44-05 | LOW | `visual-assets/SKILL.md:20,41` | Lottie: font URLs, embedded images and what counts as an expression are not named | Code commit and fold |
| A44-06 | LOW | `graphic-designer.md:15`; `visual-assets/SKILL.md:14,54`; spec section 8, line 132 | The write area is not enforced; the A41-02 fix was not carried over; overlap with `docs/design/` | Code commit and fold |
| A44-07 | LOW | `visual-assets/SKILL.md:21,22,42` | The unit must confirm store sizes and terms it cannot read | Code commit and fold |
| A44-08 | LOW | `ui-frameworks.md:10,18` | Component source and the packages it brings are not checked | Code commit and fold |
| A44-09 | LOW | `.claude/skills/qa-verification/refs/e2e-mobile-web.md:27,32` | An offline queue can be sent under another account | Code commit and fold |
| A44-10 | INFO | `.claude/skills/application-security/SKILL.md:17` (unchanged) | `appsec` has no pointer to the new references | Fold |
| A44-11 | INFO | `.claude/skills/mobile-common/SKILL.md:8,16` | Maker's note 1: the new line may not be reached | Fold, accept |
| A44-12 | INFO | `graphic-designer.md:17`; `visual-assets/SKILL.md:48` | Maker's note 2: "name the owner" without owners | One line in the same commit |

### A44-01 [MEDIUM] The UI-2 check passes a page that sends a full record to the browser
- **Evidence:** the rule (line 7) says "Only allow-listed fields cross to a client component or island" and "secret-using modules are `server-only`". The check (line 15) has neither. It lists access checks, public variables, caching and shared cache. `check UI-6` (line 19) also drops "Version-dependent behavior is checked in the installed version's documentation", which matters for UI-2 because caching defaults depend on the version.
- **Scenario:** a server component loads a user row and passes the whole object to a client component. The screen shows only the name, but the password hash or internal fields are in the page data. Every item of the check is met.
- **Why MEDIUM:** it is a data leak that nobody sees on the screen, and the check is the list a reviewer ticks. It is not HIGH, because the correct rule stands eight lines above in the same file. This is the weak spot found in 0041 again: rule and check disagree.
- **Smallest fix, `check UI-2`:** add "only allow-listed fields reach a client component or island, seen in the page source or response and not only on the screen; modules that use a secret cannot be imported by client code; caching was checked in the installed version's documentation".

### A44-02 [LOW] UI-2 is silent on CSRF, and names a Next.js tool for Astro
- **Evidence:** a search for "csrf" in the skills finds only ACC-10 (`access-scope.md:15`) and the `appsec` playbook. The index row of `ui-frameworks.md` cites `none` (`standards-index.md:21`), so ACC-10 is read only if the spec also shows a login signal.
- **Scenario (a):** a route handler that changes data authenticates by session cookie, authorizes and validates, and so meets UI-2. Another site can still trigger it with the user's cookie. The built-in origin comparison of Server Actions does not cover route handlers.
- **Scenario (b):** UI-2 covers `Next.js` and `Astro`, but the `server-only` package works through a React server condition. In Astro the import is expected to fail, and an agent may then remove the protection instead of replacing it.
- **Basis:** the framework behavior is this gate's own knowledge, not tested here.
- **Smallest fix, `check UI-2`:** add "a state-changing route handler or endpoint with cookie sign-in has a CSRF defence (ACC-10), and a request from a foreign origin is refused; `server-only` is the Next.js means, Astro uses its server-side environment module or an equal block".

### A44-03 [LOW] The host check covers one header and has no `appsec` trigger
- **Evidence:** rule WEB-5: "the configured host, never the request's". Check (line 18): "a forged host header does not change any URL". Production sits behind Cloudflare and Plesk, where a framework may take the host from `X-Forwarded-Host`. REQ-5 of the index names UI-2, WEB-4 and WEB-6, not WEB-5. The `web-perf-seo.md` check for WEB-5 has no departure sentence either.
- **Scenario:** the test forges `Host` and passes. With `X-Forwarded-Host` the canonical and OpenGraph URLs point to a foreign host, and a shared cache serves that page to everyone.
- **Smallest fix, `check WEB-5`:** "a forged `Host`, `X-Forwarded-Host` or `Forwarded` header changes no URL, also in the cached copy; a departure from the host clause needs the `appsec` gate". AC-6 does not allow a further index change, so the trigger stands in the check line and the fold.

### A44-04 [LOW] SVG: three points an agent can read two ways
- **Evidence:** the limits are an allow-list, so a strict reader rejects everything else. The list of examples leaves these open:
  - **`style` attribute:** only the `<style>` element is named. `style="fill:url(https://...)"` looks like a presentation attribute and loads from outside.
  - **`url()` in `fill`, `filter`, `mask`, `clip-path`:** covered by "references only to `#id`", but not named.
  - **Processing instruction:** `<?xml-stylesheet ...?>` is neither element nor attribute, and can load a style sheet when the file is opened directly.
  - **`id`:** `currentColor` takes the page color only when the SVG is inlined. Then a repeated `id` makes one icon use another icon's gradient, and an `id` equal to a global name can shadow it in page script.
- **Second place:** `product-design/SKILL.md:24` is the signed short form. It names neither event attributes nor DOCTYPE or entity, and that unit draws where `graphic-designer` is disabled (REQ-3), as in `solo-web`. The full limits still apply through REQ-5 of the index, but the unit does not see them in its own playbook.
- **Impact:** script or external load inside a product page. It needs a copied or hostile source file, so LOW.
- **Smallest fix, checklist line 41 of `visual-assets`:** add "no `style` or `class` attribute, no processing instruction, every `url()` and `href` is `#id`, each `id` starts with the file name". Fold: the same limits apply to drawings of `product-designer`; the next spec that opens `product-design/SKILL.md` adds "no event attribute, DOCTYPE or entity". That file cannot change here (AC-6, 7.5).

### A44-05 [LOW] Lottie: "no external asset" can be read as the `assets` list only
- **Evidence:** line 20 says "no expressions, no external asset" and does not say where to look. A Lottie file also has a font list with a URL field (`fonts.list[].fPath`). From this gate's own knowledge, not tested here: the common web player loads that URL, for one font origin as a script. An image embedded as `data:` is not "external", although SVG forbids bitmaps.
- **Scenario:** an agent finds an empty `assets` list and writes `verdict: pass`; the player then loads from the font URL.
- **Smallest fix, checklist line 41:** add "Lottie: no URL anywhere in the file, font entries included; no `data:` image; no string in an `x` expression field; text is drawn as shapes". Fold for the engineer: use the player build without expression support, so that the page needs no `unsafe-eval`.

### A44-06 [LOW] The write area is an instruction, and the 0041 fix is missing
- **Evidence:** `policy.js:546` lets any caller write code once the single active spec is signed; line 548 does the same for product config named in `Unlocks:`. Spec section 8 names only `docs/`, `specs/` and `plans/` as the known limit. This is A41-02 again. There it was solved by a checklist item (`data-engineering/SKILL.md:51`); the new playbook has none.
- **Overlap:** `docs/design/assets/` lies inside the `product-designer` area `docs/design/`. Either unit can overwrite the other's file. `SOURCES.md` is asked only of `graphic-designer`.
- **Wider text:** the second loaded playbook, `visual-standards/SKILL.md:47`, allows `docs/`, `specs/` and `site/`. The agent file's "only" should win, but nothing says so.
- **Impact:** a misplaced edit is visible in the diff and later gates still run.
- **Smallest fix, one checklist item:** "After the run the main session checks that `git status --short` shows new changes only under `docs/design/assets/`; anything else is returned. This area is narrower than the one in `visual-standards`." Fold on section 8: the known limit also covers code under a signed spec; where `graphic-designer` is enabled, `product-designer` does not write under `docs/design/assets/`; where it is not, `product-designer` keeps `SOURCES.md`.

### A44-07 [LOW] The unit has to confirm something it cannot read
- **Evidence:** line 21 "sizes read again on the day of use", line 22 "terms read again before use", checklist line 42 "Store sizes were read on the day of use". The unit has no web tool and no Bash (`graphic-designer.md:4`). The `marketing` unit has no web tool either; `scout` does.
- **Scenario:** the unit ticks the box from memory. The report then holds false evidence, against constitution rule 2, and the CEO uploads wrong sizes or relies on old licence terms.
- **Smallest fix, line 42:** "Store sizes, and licence terms where used, come from the brief with page and date read (for example by `scout`); without them the report says 'sizes not verified'." Line 21 stays as signed.

### A44-08 [LOW] Copied components: source and packages are open
- **Evidence:** UI-5 and its check ask for a review of the component code only. From this gate's own knowledge: the command line tool also accepts registries and URLs of third parties and installs npm packages with the component. `react-engineering/SKILL.md:27` already sends a new dependency to the board; this file does not repeat it.
- **Scenario:** an agent adds a block from an unknown registry. The component is read, the packages it brought are not.
- **Smallest fix, `check UI-5`:** add "the component comes from the official registry or one the board accepted; each package it adds is listed and went to the board; its lock file change was reviewed".

### A44-09 [LOW] The offline queue is not tied to an account
- **Evidence:** MOB-2 requires that the queue survives an app kill. Neither MOB-2, its check, nor `mobile-common/SKILL.md:21` says what happens at sign-out. `mobile-masvs.md:15` asks to clear personal data at sign-out but does not mention sending the queue.
- **Scenario:** user A writes offline and signs out, user B signs in on the same device, and the connection returns. A's entries are sent with B's session.
- **Smallest fix, `check MOB-2`:** add "queued items belong to the account that wrote them; after sign-out or an account change none is sent under another account, and the user is told what happens to unsent items".

### A44-10 [INFO] Signals that lead to the `appsec` gate
- **Evidence:** the index sends only a departure to `appsec`. In lane 2, `routing.md` calls the gate for "auth, input, secrets, files or external calls". A Server Action is input, so it is covered. A public page that embeds user data in its state may show none of these words. The on-demand list of the `appsec` playbook (line 17) names three references, none of them new.
- **Action, fold:** where a spec touches UI-2, WEB-4, WEB-5 or WEB-6, or adds SVG or Lottie files to a product, the gate brief names the matching file for `appsec`. The next spec that opens the `appsec` playbook adds the pointer.

### A44-11 [INFO] Maker's note 1: `mobile-common` line 8
- **Rating:** INFO, no security effect. Line 8 does not name slow network, rotation or low power, so with only these signals the added line 16 may not be reached. The file is still reached by two other ways: the index row "mobile flow, offline, rotation" and `qa-verification/SKILL.md:16`.
- **Action:** 7.5 and AC-6 allow only the one added line, so line 8 cannot change here. Fold: the analyst names `e2e-mobile-web.md` in the Read cell for these signals. I propose acceptance.

### A44-12 [INFO] Maker's note 2: no named owner
- **Rating:** INFO. Refusal is clear and is what protects. Upload and payment (CEO), tool choice (board) and licence (`quality-office`) are named in the playbook. Product code and final copy have no owner.
- **Smallest fix, one line under "Stop and escalate" of `visual-assets`:** "Owners: product code, the stack engineer; in-product text, `ux-writer`; store text, `marketing`; upload and payment, the CEO; a new tool, the Architecture board."

## For the fix round
- One commit can carry all code changes. Files: `ui-frameworks.md`, `web-perf-seo.md`, `e2e-mobile-web.md`, `visual-assets/SKILL.md`; all are in `Unlocks:`.
- Sizes now: 2,965, 2,118, 2,887 and 4,258 bytes, against limits of 5,000 for the references and 10,000 for the playbook. There is room.
- Rule lines stay byte-equal. Put the text into the existing `check` lines, so that no new line matches the pattern of AC-2. The numbered points of 7.4 stay as they are; the clarifications go to the checklist (AC-5).
- The changed files are the input of all five eval cases. Trials already run on the old text must be repeated (AC-12).
- The new head voids this report; round 2 reads that diff.

Accepted: none yet. A44-10 and A44-11 are proposed for acceptance.

## Not run / not proven
- **Dependency and image scan:** not run; the delivery adds no dependency or image.
- **Live hook decision for the new unit:** not run; the statements on `policy.js` come from reading the code.
- **Framework and player behavior** (Next.js, Astro, `server-only`, component registry, Lottie player): own knowledge, not tested, no web access used. This concerns A44-02, A44-05 and A44-08.
- **Source URLs:** not opened; the claims were compared only with notes section 3.
- **`site/index.html`:** the visible text changes were read. The generated data line was only pattern-searched, and `site-data.js --check` was not run.
- **Lint, evals, installer, full check:** not run, as instructed.
- **Refused commands:** none. One search named a folder that does not exist (`vue-engineering`), so the Vue playbook was not searched for host and dependency rules.

---

# Round 2

findings[]: 6 open (CRITICAL 0, HIGH 0, MEDIUM 0, LOW 2, INFO 4)

```
Spec: 0044
Gate: appsec
Round: 2
Head: 2a6ea801cd9d024c452170525b66b7c2fcc02f2b
Verdict: pass
Open findings: 6
Result: PASS WITH FINDINGS (no code commit needed)
```

AppSec report: Spec 0044 | Stop: B (code, re-check) | Base: 75c462f22291c87355408ed88172f6a7b0f14401

- The MEDIUM (A44-01) is closed. Every fix that landed in code asks for what round 1 asked.
- The new text contradicts or loosens no signed rule. It brings three INFO points, and a fold is enough for each.
- There is no HIGH+, so this is not a security stop and no further code commit is needed.
- The delivery changes files under `harness/`, so accepted LOW and INFO findings still count as open. The merge into `main` therefore goes to the CEO (`CLAUDE.md` rule 4, exception 1).

## 1. Round 1 findings

Short names: `ui-frameworks.md`, `web-perf-seo.md`, `e2e-mobile-web.md` and `visual-assets/SKILL.md` are the files under `.claude/skills/` named in round 1.

| Id | Status | Text that closes it | Does it demand what the fix asked? |
|---|---|---|---|
| A44-01 MEDIUM | Closed | `ui-frameworks.md:15` | Yes. It covers the field allow-list "seen in the page source or response and not only on the screen", secret modules that client code cannot import, and caching checked in the installed version's documentation. `:19` adds the UI-6 version part |
| A44-02 LOW | Closed | `ui-frameworks.md:15` | Yes. It asks for a CSRF defence (ACC-10) and refusal of a foreign origin, with `server-only` for Next.js and "its own server-side means" for Astro. Small follow-up: A44-14 |
| A44-03 LOW | Closed | `web-perf-seo.md:18` | Yes. It names all three headers, the cached copy and the `appsec` departure. Small follow-up: A44-15 |
| A44-04 LOW, first part | Closed | `visual-assets/SKILL.md:42` | Yes, all four points |
| A44-04 LOW, second part | Open, LOW, accepted as a fold | `0044-folds.md:41` | See section 2 |
| A44-05 LOW, file part | Closed | `visual-assets/SKILL.md:43` | Yes, all four points |
| A44-05, engineer part | Recorded tightening, not open | `0044-folds.md:43` | See section 2 |
| A44-06 LOW, checklist part | Closed | `visual-assets/SKILL.md:48` | Yes. Limit of the command: A44-13 |
| A44-06, write-area part | Recorded tightening, not open | `0044-folds.md:45` | See section 2 |
| A44-07 LOW | Closed | `visual-assets/SKILL.md:44` | Yes. The unit no longer ticks the box from memory: figures come from the brief with page and day, else "not verified" |
| A44-08 LOW | Closed | `ui-frameworks.md:18` | Yes. It covers the registry, the package list, the board and the lock file change |
| A44-09 LOW | Closed | `e2e-mobile-web.md:32` | Yes. It covers account binding, no sending under another account, and telling the user |
| A44-10 INFO | Open, accepted as a fold | `0044-folds.md:47` | See section 2 |
| A44-11 INFO | Open, accepted as a fold | `0044-folds.md:49` | Counts as LOW, because `qa-engineer` rated the same point LOW (Q44-6) |
| A44-12 INFO | Closed | `visual-assets/SKILL.md:60` | Yes. All five owners are named |

## 2. Are the remaining folds enough?

- **A44-04, second part: open LOW, fold is enough.** The short line in `product-design/SKILL.md` is signed text and cannot change here (AC-6, 7.5). It is itself an allow-list ("only shape, group, gradient, `title`, `desc`"), so a strict reader already rejects the missing items. The defect stays in the text until a later spec, so it counts as open.
- **A44-05, engineer part: recorded tightening.** The file check at `:43` already refuses an expression, so a player without expression support is a second layer. Weak point: the engineer who adds a Lottie file later does not read the folds of 0044. The quick spec named at `0044-folds.md:61` should put this into a playbook.
- **A44-06, write-area part: recorded tightening.** A misplaced file is a question of order between two units, not a security hole. The same weak point applies, so carry it in the same quick spec.
- **A44-10: open INFO, fold is enough.** The main session names the files in the gate brief. Departures from UI-2, WEB-4 and WEB-6 already go to `appsec` through the index, and WEB-5 now does through its check line.
- **A44-11: open, fold is enough.** The file is still reached through the index row and the QA playbook.

## 3. New text, line by line

| Text | Contradicts or loosens the rule? | Can an agent check it? | Technical fact |
|---|---|---|---|
| `check UI-2` (`ui-frameworks.md:15`) | No, stricter | Yes, by reading the response, by a build or import test, and by a request with a foreign `Origin` | Matches this gate's knowledge. "Its own server-side means" names no Astro module that could go stale |
| `check UI-4` (`:17`) | No, now equal to the rule | Yes | Good |
| `check UI-5` (`:18`) | No, stricter | Yes. Board record, package list and lock file diff are readable | Good |
| `check UI-6` (`:19`) | No, now equal | Yes, or "not verified" | Good |
| `check DSG-1` (`design-systems.md:12`) | No, now equal | Yes | Good |
| `check DSG-2` (`:13`) | No. The reflow run is asked of every screen, while the rule limits it to web content; that is stricter and has the "not verified" way out | Yes | 320 CSS px and 200% carry [S16], as in the rule |
| `check WEB-1` (`web-perf-seo.md:14`) | No. "Within the limits of WEB-1" carries the 75th percentile with it. A strict text would say "names the 75th percentile"; not a security point | Yes | Good |
| `check WEB-5` (`:18`) | No, stricter | Yes, against a test host. See A44-15 | The three header names are right |
| `check MOB-2` (`e2e-mobile-web.md:32`) | No. "Each item applied once" and "none is sent under another account" fit together, because the second concerns sign-out | Yes, with two test accounts, else "not verified" under MOB-4 | Good |
| SVG line (`visual-assets/SKILL.md:42`) | No, stricter than point 3. It does not forbid `xmlns`, whose value is a URL | Yes, by reading | Good |
| Lottie line (`:43`) | No, stricter than point 4 | Yes, by reading | An `x` field also exists in easing and split position data, but there it holds numbers, lists or objects. "No string" separates the cases correctly |
| Store size line (`:44`) | No. Points 5 and 6 still ask for a reading on the day of use. "Terms not verified" is no permission: point 7 and the prohibition at `:52` still block an unclear licence | Yes | Good |
| `git status` line (`:48`) | No | By the main session only; the line says so | The command shows less than the line suggests: A44-13 |
| Owners line (`:60`) | No. Agrees with points 5 to 7 and with `:62-63` | Yes | Good |

## 4. New findings

| Id | Severity | file:line | Finding | Action |
|---|---|---|---|---|
| A44-13 | INFO | `.claude/skills/visual-assets/SKILL.md:48` | `git status --short` hides files in an untracked folder | Fold, accept |
| A44-14 | INFO | `.claude/skills/software-architecture/refs/ui-frameworks.md:15`; `.claude/skills/business-analysis/refs/standards-index.md:21` | The check cites ACC-10, the index row says it cites `none` | Fold, accept |
| A44-15 | INFO | `.claude/skills/qa-verification/refs/web-perf-seo.md:18` | The forged-header check does not say where it may run | Fold, accept |

### A44-13 [INFO] The write-area check can show only a folder name
- **Evidence:** `docs/design` does not exist on this head (`ls: docs/design: No such file or directory`). In a throwaway repository with two untracked files, `docs/design/screen.md` and `docs/design/assets/icon.svg`, the command printed only `?? docs/`. With `--untracked-files=all` it printed both files. After overwriting `screen.md`, still untracked, the output was the same as before.
- **Scenario:** on the unit's first run the main session sees a parent folder instead of `docs/design/assets/`. It either returns correct work or accepts a stray file it cannot see. A second change to a file that was already untracked or modified never shows.
- **Why INFO:** this can happen only by mistake. Edits to clean tracked files outside the area do show, and later gates read the diff.
- **Fold (section 8):** the main session runs `git status --short --untracked-files=all` before and after the run and compares the two. A file that was already changed before the run is compared by content. The same wording stands in `data-engineering/SKILL.md:51`, so the later quick spec corrects both.

### A44-14 [INFO] ACC-10 is cited, but the index does not lead there
- **Evidence:** `ui-frameworks.md:15` now names ACC-10, which is held in `application-security/refs/access-scope.md:15`. The Cites column for `ui-frameworks.md` still says `none`. REQ-2 of the index uses that column to choose the files for a packet.
- **Why INFO:** the check line states the demand in full ("has a CSRF defence and refuses a request from a foreign origin"), so it works without the other file. REQ-3 of the index also lets a unit open a file holding a cited id.
- **Fold (7.2, REQ-5):** where a spec has a state-changing route with cookie sign-in, `business-analyst` also names `access-scope.md` in the Read cell. The next spec that opens the index sets the column to ACC-10. AC-6 does not allow that change here.

### A44-15 [INFO] Forged headers belong on a test host only
- **Evidence:** `web-perf-seo.md:18` asks for forged `Host`, `X-Forwarded-Host` and `Forwarded` headers "also in the cached copy". Neither the line nor the file limits the target. The wording came from this gate's own round 1 proposal.
- **Scenario:** someone runs the check against the live site. If the page has the defect, the test itself puts a page with foreign URLs into the shared cache, and visitors receive it.
- **Why INFO:** it needs both a live target and an existing defect, and the lane's checks run before a release.
- **Fold (7.3, WEB-5):** the forged-header check runs only against an own test or local host with its own cache, never against production.

## 5. Unchanged text and scope

- **Rule lines:** all 20 signed rule lines occur exactly twice over the spec and the four files (`sort | uniq -c`), so they are byte-equal to the signed text.
- **Method points of `visual-assets`:** the diff from 75c462f touches only the checklist and one line under "Stop and escalate". The numbered points are byte-equal to 75c462f.
- **Scope:** 14 paths changed. Nine are named in `Unlocks:`: five skill files, three eval sets and `site/index.html`. Five are under `docs/kanit/`. There is no deletion, no mode change, and no change under `harness/`, `specs/`, `approvals/`, `.github/`, `profiles/` or `.claude/agents/`.
- **`site/index.html`:** the word diff shows one change, the line count of `visual-assets` from 71 to 75.
- **Eval sets:** only cases of 0044 changed. Criteria were added, none removed, and two `fail` samples were made harder.
- **Sizes:** the references have 3,754, 1,618, 3,062 and 2,308 bytes (limit 5,000), the playbook 5,130 (limit 10,000).
- **Secrets, personal data, home paths:** a pattern search over all added lines, `docs/kanit/` included, gave one hit. It is the single long generated data line of `site/index.html`, whose only change is the number above. No secret, name or home path was added.

## 6. Open after this round

| Source | LOW | INFO |
|---|---|---|
| This gate | A44-04 second part; A44-11 (as Q44-6) | A44-10, A44-13, A44-14, A44-15 |
| `qa-engineer`, from `0044-folds.md`; its round 2 may change this | Q44-8 | Q44-9, Q44-10 |
| Whole spec | 3 | 6 |

There is no open MEDIUM, and 3 open LOWs is exactly the limit. One more LOW from the QA round sends the spec to the CEO for that reason too. `0044-folds.md:59` still says INFO 3; it becomes 6 once A44-13 to A44-15 are added.

Accepted: A44-04 (second part), A44-10, A44-11, A44-13, A44-14, A44-15.

Fold lines for `0044-folds.md`:
- Fold: A44-13 (INFO) — `docs/kanit/0044-appsec.md` — the main session compares `git status --short --untracked-files=all` from before and after the run, and compares files that were already changed by content — section 8
- Fold: A44-14 (INFO) — `docs/kanit/0044-appsec.md` — for a state-changing route with cookie sign-in `business-analyst` also names `access-scope.md` in the Read cell; a later spec sets the Cites column to ACC-10 — 7.2, REQ-5
- Fold: A44-15 (INFO) — `docs/kanit/0044-appsec.md` — the forged-header check runs only against an own test or local host with its own cache, never against production — 7.3 (WEB-5)

## Not run / not proven

- **ACC-10 in 7.3 of 0039 or 0041 (AC-3):** not confirmed, because the search was in the refused command below. ACC-10 does exist in `access-scope.md:15`. `qa-engineer` should confirm it, since its round 1 list of cited ids was made before this citation.
- **Eval trials on this head:** not run here. `0044-trials.md` still names head 75c462f, and AC-12 needs the repeat that the folds file announces.
- **Framework, player and cache behavior** (Next.js, Astro, Lottie, forwarded headers): own knowledge, not tested, no web access used.
- **Dependency and image scan:** not run; the delivery adds no dependency or image.
- **Lint, `eval.js self`, `site-data.js --check`, full check, signature verification:** not run, as instructed or left to `qa-engineer`.
- **Refused command, one, not sent again.** It combined read-only searches in `specs`, `site/index.html` and two playbooks with a `git diff --stat`. Verbatim: "BLOCKED by company guard: agency adının geçtiği komutta NODE_OPTIONS, NODE_PATH, --env-file veya ön yükleme bayrağı (-r, --require, --import, --loader) reddedildi. · agency adının geçtiği komut izin listesinde değil: yalnız tek başına `[node] <yol>/agency.js models [--lane 1-3] [--all]`, salt okuyucu veya yalnız ekrana yazan komut geçer (fail closed)."
- **Side effect:** the A44-13 demonstration left a small throwaway repository, `appsec44r2`, in the scratchpad. Nothing in the reviewed tree was changed.
