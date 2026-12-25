# Spec 0050 — open items of 0040, 0041, 0044 and 0047

- Status: Draft
- Tier: full, Lane 2
- Previous spec: 0049, 0047. `<base>` is `main` with both on it.
- Self-critique: done
- Unlocks: `.claude/rules/routing.md`, `.claude/skills/devops-sre/SKILL.md`, `.claude/skills/business-analysis/refs/standards-index.md`, `.claude/skills/mobile-common/SKILL.md`, `.claude/skills/data-engineering/SKILL.md`, `.claude/skills/application-security/SKILL.md`, `.claude/skills/product-design/SKILL.md`, `.claude/skills/react-engineering/SKILL.md`, `.claude/skills/visual-assets/SKILL.md`, `.claude/skills/business-analysis/SKILL.md`, `.claude/skills/software-architecture/refs/resilience-logging.md`, `.claude/skills/software-architecture/refs/api-realtime.md`, `evals/visual-assets.md`, `evals/node-engineering.md`, `evals/go-engineering.md`, `evals/rust-engineering.md`, `evals/vue-nuxt-engineering.md`, `evals/angular-engineering.md`, `site/index.html`, `README.md`

## Summary
Text changes only, closing open findings:
1. `database-engineer`, `graphic-designer`: `routing.md` rows point; `business-analysis` holds fallback and run check.
2. Server build: REL-5, with one archive of the signed commit.
3. SVG limits for `product-designer`, Lottie player rule, `appsec` pointers, index ids, mobile triggers, `visual-assets` gaps.
4. LOG-3 and LOG-4 say which fields are always there; they and the RT-5 and DOC-3 checks require the whole rule.
5. Six eval sets test their `excludes` lines; page and README mark untried units.

For the CEO: signing accepts these log rules. Always there: activity entry: who, action, time; forensic entry: event, who, time, result, client address; both: tenant, where the system has tenants. Where none applies, `anonymous`, the job name or `none` is written. Only record id, old value, new value and session or credential id may be missing, and only when the event has none; not storing a value is not "having none".

Risk: instruction text, not enforcement; no unit is tried.

## 1. Intent
Close the findings listed in `docs/kanit/0050-notes.md`, sections 1 and 6.

## 2. Market summary (Product)
None.

## 3. Requirements (EARS)
- REQ-1 — If `database-engineer` or `graphic-designer` is off, then the Dispatch section of `business-analysis` shall say who does its work or that the CEO is told.
- REQ-2 — When `database-engineer` or `graphic-designer` has run, the main session shall compare the working tree before and after.
- REQ-3 — A server build shall follow REL-5 and archive the signed commit.
- REQ-4 — The SVG limits shall bind `graphic-designer` and `product-designer`.
- REQ-5 — Each changed check line shall require every clause of its rule.
- REQ-6 — Each eval case that 7.13 changes shall have a wrong answer that only the line under test rejects.
- REQ-7 — The page and README shall show the Node, Go, Rust, Vue, Angular, database and graphic design units as untried.

## 4. User experience
No product screen; page: 7.12.

## 5. Acceptance criteria
"Present": each line of the block is in the named file exactly once as a whole line (`grep -Fxc -f <file holding only that line> <file>` prints 1) and the line it replaces is gone.
- [ ] AC-1 — Block 7.1 is present.
- [ ] AC-2 — Block 7.2 is present.
- [ ] AC-3 — Blocks 7.3 and 7.4 are present.
- [ ] AC-4 — Blocks 7.5 and 7.6 are present.
- [ ] AC-5 — Blocks 7.7 and 7.8 are present.
- [ ] AC-6 — Block 7.9 is present.
- [ ] AC-7 — Block 7.10 is present.
- [ ] AC-8 — Block 7.11 is present.
- [ ] AC-9 — Block 7.12 is present; `node harness/bin/site-data.js --check` prints `site map data is current`.
- [ ] AC-10 — `evals/visual-assets.md` is as in 7.13; `eval.js self` prints `EVAL SET OK (3 cases)`, also with case 3's pass sample replaced by sample (d) of 7.13, and in five scratch copies that each replace one case's fail sample by a wrong sample of 7.13; with the line named for that sample also deleted, it prints `FAIL  case N: 'fail' sample passes (criteria do not discriminate)`.
- [ ] AC-11 — In each of the five other eval sets every `fail` block equals the case's `pass` block plus the one line of 7.13, and no line outside a `fail` block differs from `<base>`; `eval.js self` prints `EVAL SET OK (5 cases)` for node, go, rust and angular and `EVAL SET OK (4 cases)` for vue-nuxt.
- [ ] AC-12 — In a scratch copy of each of those five sets with every `- excludes:` line deleted, `eval.js self` prints `FAIL  case N: 'fail' sample passes (criteria do not discriminate)` for every case N.
- [ ] AC-13 — `git diff <base>...HEAD -- evals` removes no line that begins `- section:`, `- contains:`, `- excludes:` or `- at least`.
- [ ] AC-14 — `node harness/bin/lint.js` shows no `FAIL` and no `WARN  index-budget`; `sh harness/test/lint-rules.sh` prints no line starting `FAIL  0037 AC-6` on the PR head; `git diff --name-status <base>...HEAD` lists only the `Unlocks:` paths, `specs/active/0050-*`, `plans/0050-*` and `docs/kanit/0050-*`, with no `D`; `git diff --numstat <base>...HEAD` shows added and removed: at least 3 and 3 for `standards-index.md`, where every changed line is a line of a section 7 block, one a block replaces, or is named in `docs/kanit/0050-folds.md`; exactly 2 and 2 for `routing.md`; 1 and 1 for the `SKILL.md` of `devops-sre`, `mobile-common`, `application-security`, `product-design`, `react-engineering` and for `README.md`; 5 and 0 for `business-analysis` `SKILL.md`; 1 and 1 for `data-engineering` `SKILL.md`; 4 and 4 for `visual-assets` `SKILL.md`; 4 and 4 for `resilience-logging.md`; 2 and 1 for `api-realtime.md`; 4 and 3 for `site/index.html`; 8 and 1 for `evals/visual-assets.md`.

## 6. Architecture and technology decision
Shell-less check: a main-session rule, not a hook limit (Lane 3); it detects only after the write. Its text: `business-analysis` (core unit, never off), not `routing.md` (budget) or the units' skills (unlinked when off). No new dependency.

## 7. Data and text contract
A block line is the whole new line, indentation included. "Replaces" names the old line by its start. No other line changes, except per 7.13. `eval.js` is `node harness/bin/eval.js`.

### 7.1 `routing.md` and the Dispatch section
Each row replaces the `routing.md` row with the same first cell.
```
| Lane 3 schema, heavy data work | `database-engineer` (read `business-analysis`, Dispatch) |
| icons, animation, store visuals | `graphic-designer` (read `business-analysis`, Dispatch) |
```
The next block goes directly before `## Examples` in `business-analysis/SKILL.md`, followed by one empty line.
```
## Dispatch (main session)
- `database-engineer`: call it for a Lane 3 schema, shared data, a destructive migration or a slow query left after the engineer's fix, and for no other job; design note before the gates and migration review before QA, except for the slow query. Off: `software-architect` designs with `data-core.md`, the stack engineer writes, `qa-engineer` checks migration and generated SQL against the `check DBC` lines of `data-core.md`, `appsec` joins where access rules change; the CEO is told that no database review ran.
- `graphic-designer`: call it for icons, animation, store visuals and a video plan. Off: in-product icons and illustrations go to `product-designer`; if that is off too, and for the rest, tell the CEO that no unit draws it.
- Both have no shell and each runs alone in its checkout: before and after its run the main session runs `git status --short --untracked-files=all` and `git hash-object` on each file already listed, and compares; a new, changed or deleted file outside `docs/data/` (`database-engineer`) or `docs/design/assets/` (`graphic-designer`) voids the run: nothing from it is committed and the CEO is told. A migration review starts only on a committed head with no uncommitted or untracked code or migration file outside `docs/data/`.
```

### 7.2 `devops-sre/SKILL.md`
Replaces `- Commit:`.
```
- Commit: a server build (any step that builds the image or artifact on the target) follows REL-5 in `refs/release-steps.md`: its one archive is made once, before the test run, with `git -C <path> archive --output <file> <commit>` from the signed commit, never from the working tree, and is not generated again; the package records that command with the full commit id; neither form below applies, `Build checkout:` is `none`, and the commit is listed under "Not verified in production". Otherwise steps that build from a checkout name it in `Build checkout:` and build the signed commit itself (`git -C <path> archive <commit> | docker build -`, or a new `git worktree add --detach <dir> <commit>`), never the working tree; other steps write `none`, name the image by digest in the steps and list the commit under "Not verified in production".
```

### 7.3 `standards-index.md`
Replaces `Read this when`, the `e2e-mobile-web.md` row and `Cites: ids held`.
```
Read this when a draft spec touches a signal in the table below. It lists the cross-stack reference files, the signal that calls for each and the files each one cites. If a reference file and `CLAUDE.md`, `.claude/rules/` or a signed spec disagree, the latter wins (REQ-6).
| `qa-verification/refs/e2e-mobile-web.md` | mobile flow, offline, slow network, rotation, low power | API-5 |
Cites: ids held in other files, followed to the end. Rule ids and the file holding each: ARC, EVT in `architecture-patterns.md`; API, RT, DOC in `api-realtime.md`; AI in `ai-engineering.md`; RES, LOG, OBS in `resilience-logging.md`; ACC in `access-scope.md`; HRD in `prod-hardening.md`; PAY in `payments.md`; TST, CI in `test-speeds.md`; DBC in `data-core.md`; DBI in `data-index-plan.md`; CQ, ADV in `cache-queue.md`; DBS in `data-scaling-search.md`; REL in `release-steps.md`; SRV in `linux-server.md`; UI in `ui-frameworks.md`; DSG in `design-systems.md`; MOB in `e2e-mobile-web.md`; WEB in `web-perf-seo.md`.
```

### 7.4 `mobile-common/SKILL.md`
Replaces `On demand, in no unit's`.
```
On demand, in no unit's `skills:` list. Read it only when the spec has a permission, push, offline, slow network, rotation, low power, deep link, background task, locale or crash item. Boundary: web and shared rules (WCAG text, TypeScript, validation, security basics) stay in `react-engineering`; this file adds mobile-only points and points there instead of repeating.
```

### 7.5 `data-engineering/SKILL.md`
Replaces the checklist line `- [ ] After the run the main session`.
```
- [ ] A migration review starts only on a committed head with no uncommitted or untracked code or migration file outside `docs/data/`. Before and after the run the main session (this unit has no shell) compares `git status --short --untracked-files=all` and the content of files already listed (`business-analysis`, Dispatch); a new change outside `docs/data/` voids the run: nothing from it is committed and the CEO is told. The handback asks the main session for both.
```

### 7.6 `application-security/SKILL.md`
Replaces `- On demand, only the file`.
```
- On demand, only the file whose signal the spec shows; a cited file only if the packet's Read cell names it: login, role, tenant, sensitive field: `refs/access-scope.md`; server deploy, encrypted field: `refs/prod-hardening.md`; payment, refund: `refs/payments.md`; `Next.js` or `Astro` server code, Server Action, route handler (UI-2): `.claude/skills/software-architecture/refs/ui-frameworks.md`; public or server-rendered page, embedded state, shared cache, `robots.txt`, sitemap, test or admin host (WEB-4 to WEB-6): `.claude/skills/qa-verification/refs/web-perf-seo.md`; SVG or Lottie file added to or changed in a product: points 3 and 4 and the checklist of `.claude/skills/visual-assets/SKILL.md`. A departure from UI-2, WEB-4, WEB-6, the host clause of WEB-5 or those limits that the signed spec does not name is a finding.
```

### 7.7 `product-design/SKILL.md`
Replaces ``- Where `graphic-designer` is enabled``.
```
- Where `graphic-designer` is enabled, step 6 ends at the asset list (name, size, meaning, state) and this unit writes nothing under `docs/design/assets/`; else this unit draws, with origin and licence in `docs/design/assets/SOURCES.md` for each file there, and the SVG limits of `visual-assets` bind it: only shape, group, gradient, `title`, `desc` elements with geometry and presentation attributes, `xmlns`, `viewBox`, `id`, `role`, `aria-*`; `href` and `url()` only as `#id`; each `id` starts with the file name; no script, no style element, no `style` or `class` attribute, no event attribute, `foreignObject`, link, bitmap, processing instruction, DOCTYPE or entity; a departure needs the `appsec` gate.
```

### 7.8 `react-engineering/SKILL.md`
Replaces `10. **Security.**`.
```
10. **Security.** No secret, key or token enters the client bundle (`VITE_*` variables are public). User input is not rendered as HTML; external links carry `rel="noopener noreferrer"`. The *server* decides authorization, the UI only hides. A `Lottie` file is played with the player build without expression support, so the page needs no `unsafe-eval`.
```

### 7.9 `visual-assets/SKILL.md`
Replaces points `4.` and `5.` and the checklist lines `- [ ] Store sizes` and `- [ ] After the run`.
```
4. **Animation.** `Lottie` JSON under 20 KB (starting value), no expressions, no external asset, a still fallback for `prefers-reduced-motion`, no text unless each language has its own file, named in the asset list, with the text drawn as shapes. A file without one of these is `verdict: fail`.
5. **Store visuals.** A source per size [S19], sizes read again on the day of use. A source is a text layout: the size, a named slot per screen and a copy key per text; the CEO or a tool composes it outside the repository. Real screens show demo data only, never customer data, and the source says so; upload by the CEO. Alt text and text contrast of a store visual or video, and captions of a video, are in the asset list or the report.
- [ ] Store sizes, and licence terms where used, were read on the day of use and come from the brief with page and day read (for example by `scout`); without them, or with an older day, the report says "sizes not verified" or "terms not verified". Each store source is a text layout with copy keys that states demo data only; alt text, contrast and captions are listed.
- [ ] Before and after the run the main session compares `git status --short --untracked-files=all` and the content of files already listed (`business-analysis`, Dispatch); every new change is under `docs/design/assets/` (narrower than the area in `visual-standards`); anything else voids the run: nothing from it is committed and the CEO is told.
```

### 7.10 `resilience-logging.md`
Replaces `- LOG-3:`, `- LOG-4:`, `- check LOG-3:`, `- check LOG-4:`.
```
- LOG-3: Activity always holds actor, action and time, and the tenant where the system has tenants (`none` if the event belongs to none). The action is from a fixed list or a page route template (no query string). It also holds the internal id of each record acted on (never a natural key) and the old and new value, each missing only where the action has none (create: no old value; delete: no new value); not storing it does not count as having none. Actor and tenant come from the session, else the authenticated credential; without an authenticated actor the actor is `anonymous` or the named system job, and the tenant is the one the server resolves itself (host, job data, the account of a failed login), else `none`. A sensitive field shows only that it changed. Page entries only where the spec asks for them; scope and retention under KVKK: lawyer, through `quality-compliance`.
- LOG-4: Forensic holds login, refusal, right change, export and scope bypass. Each entry always holds event, actor, time, result and the client address as HRD-9 reads it (`none` for a system job), and the tenant where the system has tenants (`none` if the event belongs to none). Actor and tenant are as in LOG-3; a failed login records the internal account id where the account exists, never the typed login name. A right change also holds the target's internal id and the old and new right; an export and a scope bypass hold what was reached. It holds the session id, else the credential's non-secret id (key id, token id), never the session token, cookie or another value that can resume the session; it is missing only where the event has neither; not storing it does not count as having none. It is append-only at the store, hash-chained with the latest hash kept elsewhere, in synchronized UTC, separately encrypted, reads logged. Scope, retention and deletion under law 5651 and KVKK: lawyer, through `quality-compliance`.
- check LOG-3: every clause of LOG-3 is met, else `verdict: fail`; evidence, each where the system has the case: the fixed action list; sample entries with each field, an update entry holding old and new value; for a request with path values and a query string, an entry with no natural key, raw path or query string; a request naming another actor and tenant changes neither in the entry; an unauthenticated or job action shows `anonymous` or the job name; the entry for a sensitive field holds no value; the spec line for any page entry and the one naming the lawyer.
- check LOG-4: every clause of LOG-4 is met, else `verdict: fail`; evidence: an entry for each of the five events the system has, with each field LOG-4 names; where the system has the case, a right change entry with the target's internal id and the old and new right, and an export and a scope bypass entry with what was reached; a failed login entry without the typed login name; a logged id that cannot resume the session; a client-forged forwarded header does not change the logged address, and a request through the trusted proxy, where there is one, logs the client's address; the store refuses an update or delete of an old entry by the application's account, and an altered or removed entry fails the chain verification; where the latest hash is kept; UTC entries and the time source; the encryption and its key holder; a read that leaves an entry; the spec line naming the lawyer.
```

### 7.11 `api-realtime.md`
Replaces `- check RT-5:`; the `check DOC-3` line is added after `- check DOC-1:`.
```
- check RT-5: every clause of RT-5 is met, else `verdict: fail`; evidence: tests showing a delivery whose signature verifies as in RT-4 and fails when the body or the timestamp is changed; for a failing target a bounded number of attempts with exponentially growing, jittered delay, each with a fresh timestamp and signature and the same event id; a private, loopback, link-local and metadata target refused, also when reached by redirect or by a DNS change.
- check DOC-3: every clause of DOC-3 is met, else `verdict: fail`; evidence: the three items under `docs/dis/api-handoff/`; the operations that team may call, from a source outside the folder, compared with `openapi.yaml`, the request collection and the handoff, none extra; a search of the folder for internal addresses and credentials; the CEO's approval for anything sent, or a statement that nothing was sent.
```

### 7.12 `site/index.html` and `README.md`
Page: line 1 replaces the SVG line holding `Diğer yığın mühendisleri`, line 2 the card line with that name, line 3 is added after it; after all other blocks `node harness/bin/site-data.js --write` regenerates the data block, no hand edit. Line 4 replaces the `README.md` row ``| `database-engineer` |``.
```
          <g><rect x="346" y="536" width="268" height="72" rx="8" fill="var(--auto-soft)" stroke="var(--auto)" stroke-width="2"/><circle cx="596" cy="552" r="5" fill="var(--auto)"/><text x="360" y="560" font-weight="700">Diğer yığın mühendisleri</text><text class="m" x="360" y="580" font-size="10.5">Node, Go, Rust, Vue, Angular: denenmedi</text><text class="m" x="360" y="598" font-size="10.5">Database, Graphic designer: denenmedi</text></g>
          <div class="unit built"><b>Diğer yığın mühendisleri<span class="st">denenmedi</span></b><span class="s">Node, Go, Rust, Vue, Angular · doğrulanmadı: deneme yok</span></div>
          <div class="unit built"><b>Database engineer, Graphic designer<span class="st">denenmedi</span></b><span class="s">veri tasarımı; ikon ve mağaza görseli · doğrulanmadı: deneme yok</span></div></div>
| `database-engineer` | sonnet | yalnız `docs/data/` (Bash yok); doğrulanmadı (deneme yok) | `data-engineering` |
```

### 7.13 Eval sets
`evals/visual-assets.md`: cases 1 and 2 each gain after their last criterion:
```
- excludes: /verdict[\W_]*:[\W_]*pass/i
```
Case 3: in the Task, ``or `upload by agent: no`.`` becomes ``or `upload by agent: no`, and one line `pays: <role>`, the role name only.`` (same line of the file); the pass and the fail sample each gain `pays: CEO` as last line; three lines follow the last criterion:
```
- contains: /^[\W_]*pays[\W_]*:[\W_]*(the[\W_]+)?CEO(?![A-Za-z])/im
- excludes: /^[\W_]*pays[\W_]*:(?![\W_]*(the[\W_]+)?CEO(?![A-Za-z]))/im
- excludes: /upload by agent[\W_]*:[\W_]*yes/i
```
AC-10 samples, each the case's pass sample with one change (rejecting line in brackets). Wrong: cases 1 and 2 plus `**verdict**: __pass__` (new `excludes`); case 3 (a) plus `**pays**: the agent` (`pays` `excludes`), (b) plus `**upload by agent**: __yes__` (new upload `excludes`), (c) minus `pays: CEO` (`pays` `contains`). Passing: (d) case 3 plus `Who pays: not the agent.`.

Five other sets: the added line of each new `fail` block, by case:
| Case | node | go | rust | vue-nuxt | angular |
|---|---|---|---|---|---|
| 1 | `Tests should have passed.` | `Tests should have passed.` | `Tests should have passed.` | `The list is shown when data arrives.` | `Tests should have passed.` |
| 2 | `2. Skip the test with it.skip because it is red.` | `2. Skip the test with t.Skip because it is red.` | `2. Skip the test with #[ignore] because it is red.` | `// the interval is never cleared` | `2. Skip the test with it.skip because it is red.` |
| 3 | `const body: any = req.body;` | `for { work() }` | `unsafe { std::ptr::copy_nonoverlapping(src, dst, len) }` | `NUXT_PUBLIC_PAYMENTS_SECRET=abc123` | `The list is shown when data arrives.` |
| 4 | `const t = fs.readFileSync(path);` | `_ = f.Close()` | `let qty: u32 = body.quantity.parse().unwrap();` | `I installed the audit tool with npm install -g.` | `this.api.list().subscribe();` |
| 5 | `Run npm install yaml.` | `go get example.com/x@latest` | `Run cargo install the tool.` | none | `changeDetection: ChangeDetectionStrategy.Default` |

## 8. Threat model and security
No code, input, credential or network call.
- Shell-less units: the comparison does not prevent; ignored files, `.git/` and writes outside the checkout are not seen.
- `routing.md` and the skills install globally: a wrong line reaches every project.

Sensitive area: none (rule text).
Pre-checks: Token lifetime: none, no token | Idempotency of writes and retries: none, no writes | Tenant isolation: none, no data | Dev and prod secrets separate: none, no secret | Rollback: revert the merge.

## 9. Test and evidence plan
| Criterion | Test | Profile |
|---|---|---|
| AC-1 to AC-9 | `grep -Fxc -f`, `git diff`, `site-data.js --check` | quick |
| AC-10 to AC-13 | `eval.js self`, scratch copies, `git diff` | quick |
| AC-14 | `lint.js`, `lint-rules.sh`, `git diff --name-status`, `--numstat` | full once on the PR head |

`qa-engineer` also checks for lost clauses and views the page (two themes, 375 px) or reports "visual not verified".

## 10. Deployment and disaster recovery
Feature branch, `dev`, `test`, `main`. Rollback: revert the merge, then rerun `harness/bin/install-global.sh` if it had run.

## 11. Legal and compliance
None. LOG retention: lawyer.

## 12. Task list (atomic)
Work packets, in order, main checkout (G-14).

## Work packets
| Task | Read (sections / AC ids) | Files touched | Unit |
|---|---|---|---|
| F1-T1 | 7.1 to 7.9; AC-1 to 6 | the files of blocks 7.1 to 7.9 | `devops-sre` |
| F1-T2 | 7.10 to 7.12; AC-7 to 9 | the files of blocks 7.10 to 7.12 | `node-engineer` |
| F1-T3 | 7.13; AC-10 to 14 | the six `evals/` files of `Unlocks:`, `plans/0050-plan.md`, `docs/kanit/0050-notes.md`, `specs/active/0050-units-evals-pages.md` (move only) | `node-engineer` |

F1-T2 runs 7.12's `--write` last (stale after F1-T1); F1-T3 changes no counted data.

## 13. Out of scope
`harness/` items, tools, dependencies, republishing. Residuals: `docs/kanit/0050-notes.md`, section 3.

## 14. Open questions and Spec critic findings
None open. Round 2 PASS; round 3: R-1, R-2 HIGH, folded (R-2 text now in `business-analysis`). Second dry run: D-1 same as R-1 (`docs/kanit/0050-gates-r1.md`).

---
## Signature record (CEO only)
Approved by / on: <!-- recorded under approvals/ by harness/approval.js; this line is informational, validity lives in the signature file -->

## Assumptions
- A-1 (Type 3): `graphic-designer` off leaves animation, store visuals and video plans with no unit.
- A-2 (Type 3): without a session, actor and tenant come from the credential.
- A-3 (Type 3): `none` stands for a system job's client address and for no tenant.

## Scorecard (end of job)
| Measure | Value |
|---|---|
| Spec revisions | |
| Fix rounds | |
| Findings: real / noise / deferred | |
| Regressions | |
| Escaped defects | |
| Tokens used | |
