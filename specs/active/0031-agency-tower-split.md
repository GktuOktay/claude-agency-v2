# Spec 0031 — agency-tower moves to its own repository (history kept, as-is)
<!-- Header fields and Status values stay English (protocol); content is written in English. -->

- Status: Awaiting approval
- Tier: full, Lane 3
- Previous spec: 0001, 0002 (built the tower), 0020 (seeded the tower pins in `harness/tools.json`)
- Self-critique: done (`docs/kanit/0031-notes.md`)
- Unlocks: `harness/tools.json`, `harness/test/tool-watch.sh`, `harness/README.md`

## Summary
- Problem: `showcase/agency-tower` (250 files, probe #8a; React/Vite/Three.js demo, own `package.json` and tests) is a separate product inside the agency repository; no agency check runs its tests (`check.yml:31-32`).
- CEO decision (2026-12-12): move it to its own GitHub repository with its history, **as-is**: nothing added to or changed in the tower repository. Same GitHub owner; org transfer out of scope. `roster:check` stays as it is.
- Visibility: **private, mandatory in this spec**; going public is a separate spec.
- Source design: `docs/architecture/tasarim/0031-agency-tower-split.md`; the CEO decisions override its T2 snapshot and tower CI.
- Method: `git subtree split` in a throwaway clone (one procedure, §7.6); agency history never rewritten. Proof: equal tree hashes.
- Local layout (L1): the tower is cloned, gitignored, at `showcase/agency-tower` inside an agency checkout, so its relative reads keep working.
- Agency changes: delete the tracked tower tree; `.gitignore`; two `README.md` lines; 4 rows of `harness/tools.json` and the same expected rows in `harness/test/tool-watch.sh` (rule-7 question Q-1 resolved, §14); one known-gap bullet in `harness/README.md`; notes in `STACK.md` and drafts 0003, 0007, 0030; four desk issues. Historical records and `.claude/launch.json` stay.
- Envelope: every write to the new repository is the CEO's (§10); agents only read it, by instruction, not by a mechanical control (§8).
- Merge: the agency PR changes `harness/test/` lines, so the CEO merges into `main`.
- Known limitations (accepted): §13.
- Delivery: signature → P2 → CEO C-1..C-3 → P3 → P4 → P5 → [qa ‖ appsec] → internal-auditor → quality-office → CEO C-4, C-5. Over 8 files: `delivery-manager` plans.
- Risk: medium; the push exposes commit metadata and cannot be fully undone. A history scan (AC-2) and a destination guard (§7.6) come before it.
- Rollback: before the agency merge the CEO archives the new repository; after it, the two 0031 commits are reverted by SHA (§10).
- Open questions: none.

## 1. Intent
CEO (2026-12-12, via the main session): "Move showcase/agency-tower to its own GitHub repo, with its history. As-is: add nothing to the tower repo. Keep it nested locally so paths keep working. Same account now. roster:check stays as-is."

Interpretation: the head commit of the new repository's `main` has a tree identical to the agency's tower tree at a named base commit, and its history carries every tower commit. The agency stops tracking the tower and stays green. A developer who clones the tower into `showcase/agency-tower` gets today's test results. Not done: any change inside the tower repository, tower CI, an org, a public release.

## 2. Market summary (Product)
Not applicable: internal repository restructuring.

## 3. Requirements (EARS)
- REQ-1 — The tower's files and commit history shall live in their own GitHub repository owned by the owner of this repository's `origin`.
- REQ-2 — The head commit of the new repository's `main` shall have a tree identical to the agency's tower tree at the base commit; this job shall add or change nothing in that repository.
- REQ-3 — The agency repository's existing commits, branches and tags shall never be rewritten.
- REQ-4 — Every write to the new repository shall be done by the CEO; agents shall only read it (instruction-only, §8).
- REQ-5 — If the tower history contains a §8 hit, the move shall stop before any push.
- REQ-6 — The new repository shall be private.
- REQ-7 — From signature until the cleanup merges into `main`, no agency commit other than the cleanup shall change the tower path; while another active spec names that path, the move shall not proceed.
- REQ-8 — When the cleanup merges, the agency repository shall track no file under `showcase/` and shall ignore `/showcase/agency-tower/`.
- REQ-9 — While a tower clone sits at `showcase/agency-tower` in an agency checkout, the tower's tests and `roster:check` shall give the same results as just before the cleanup commit.
- REQ-10 — The agency tool watch shall not list pins whose file is outside the agency repository.
- REQ-11 — Agency documents that point at the tower shall point at the new repository; historical records shall stay unchanged.

## 4. User experience
None: no screen. Users are the CEO (§10 checklist) and developers (README run note, §7.3).

## 5. Acceptance criteria
Names in `<>`: §7.1. AC-6..AC-11, AC-14 and AC-15 are measured at `<F>`; AC-13 and the gate reports at `<T>`. Evidence files: §9.
- [ ] AC-1 — (REQ-2) `docs/kanit/0031-split.md` records `<base>`, `<tree>` and `<split>`; §7.6 lines 1-9 exit 0. QA runs the same lines in its own throwaway clone and gets the same `<split>`.
- [ ] AC-2 — (REQ-5) Over `git log -p -m <split>` every §8 pattern matches 0 times; `git log -m --name-only --format= <split>` lists no path matching `(^|/)\.(env|npmrc)|\.(pem|key|p12|pfx)$`, except `.npmrc`, which passes only if no version of that blob in `<split>` history contains `_auth`, `_authToken` or a §8 pattern; author, committer and `Co-authored-by` addresses outside the §8 allow-list number 0. Any other hit stops before C-3. Expected (probe R2): 1 `.npmrc`, 0 content hits; all 158 `Co-authored-by` trailers are exactly `noreply@anthropic.com`. Evidence holds counts only, never an address or a matched value.
- [ ] AC-3 — (REQ-2) `git log --no-merges --format='%an|%at|%s' <base> -- showcase/agency-tower | LC_ALL=C sort` and `git log --no-merges --format='%an|%at|%s' <split> | LC_ALL=C sort` have equal line counts and equal sha256. A mismatch stops before C-3.
- [ ] AC-4 — (REQ-3) After P2's initial `git fetch origin`, the sha256 of `git for-each-ref --format='%(refname) %(objectname)' refs/heads refs/tags` in the agency checkout is equal before and after the rest of P2.
- [ ] AC-5 — (REQ-1, 2, 4, 6) After C-3 (P3), and again by QA at `<T>`: `git ls-remote https://github.com/<owner>/agency-tower.git` lists exactly `HEAD` and `refs/heads/main`, both `<split>`; `gh repo view <owner>/agency-tower --json visibility,defaultBranchRef` shows `PRIVATE` and `main`. Anything else stops the job (§10, "If a check stops").
- [ ] AC-6 — (REQ-7) At P2, inside C-3 and at P4 start the tower tree of `origin/main`, `origin/dev` and `origin/test` is `<tree>` (§7.6 line 10). At P2 and P4 start no other spec in `specs/active/` names the tower path in `Unlocks:` or its packet files. `git log --format=%H <base>..<F> -- showcase/agency-tower` lists exactly `<P4>`.
- [ ] AC-7 — (REQ-8) `git ls-tree -r --name-only <F> -- showcase` is empty; `.gitignore` holds the line `/showcase/agency-tower/` exactly once; `git check-ignore -q showcase/agency-tower/package.json` exits 0.
- [ ] AC-8 — (REQ-10) `git show --numstat --format= <P4> -- harness/tools.json` is `0 4`; the removed lines are exactly the rows `three`, `@types/three`, `vitest`, `jsdom`.
- [ ] AC-9 — (REQ-10) `git show --numstat --format= <P4> -- harness/test/tool-watch.sh` is `1 2` and the change is exactly §7.2. `bash harness/test/tool-watch.sh` reports 0 failures at `<P4>^` and at `<P4>`, and the pass count drops by exactly 4 (the `CB-10 drift` lines of the removed rows).
- [ ] AC-10 — (REQ-11) `README.md` and `harness/README.md` carry the §7.3 texts; `git grep -n "showcase/agency-tower" <F>` matches only the §7.4 paths.
- [ ] AC-11 — (REQ-11) In `docs/architecture/STACK.md` the rows whose first cell is `three (Three.js, çalışma zamanı)`, `vitest + jsdom (yalnız dev)` and `Playwright (showcase, host koşusu)` each contain `Kod agency-tower reposuna taşındı (spec 0031).`; `git show --numstat --format= <P5>` for that file is `3 3`. Drafts 0003, 0007, 0030 carry the §7.5 texts, except a draft that is signed by then. The P5 report quotes the edited 0030 line (the file may be untracked) and records any skip.
- [ ] AC-12 — (REQ-11) The P5 report ends with a DESK block holding the four `create_issue` lines of §7.5. A read-only `list_issues` afterwards shows each title exactly once; the four issue ids go into the delivery record.
- [ ] AC-13 — (REQ-8, REQ-10) `harness/bin/check` (full) ends `CHECK GREEN (full)` in a clean checkout of `<T>` with no tower clone present; every CI check on `<T>` concludes `success`.
- [ ] AC-14 — (REQ-9) In a scratch agency clone at `<F>` with the new repository cloned to `showcase/agency-tower`: `git -C showcase/agency-tower rev-parse HEAD` is `<split>` (checked before any npm command); the agency clone's `git status --porcelain` is empty; `npm --prefix showcase/agency-tower ci`, then `test` gives the same pass count, fail count and failing test names, and `run roster:check` the same exit code and output, as in a scratch agency clone at `<P4>^` in the same session.
- [ ] AC-15 — (REQ-2, REQ-11) `git diff --name-status --no-renames <P4>^ <F>` lists only the P4 and P5 packet files, `docs/kanit/0031-*` and this spec; under `showcase/` only status `D`, elsewhere no `D` except a move of this spec.

## 6. Architecture and technology decision
No new dependency (`git subtree` is installed on the host, probe #1), no new service. Longer rationale: `docs/kanit/0031-notes.md`.

| Decision | Options | Choice | Why / cost if wrong |
|---|---|---|---|
| D-1 History | (a) `git subtree split` in a throwaway clone; (b) `git filter-repo`; (c) copy without history | (a) | No new tool; deterministic SHA, so QA reproduces it. (b) is a new tool; (c) breaks "history kept". Cost: delete the new repository, redo. |
| D-2 Tower side | (T0) as-is; (T2) snapshot + tower CI | T0 | CEO decision. Cost: tower tests run in no CI, as today. |
| D-3 Local layout | (L1) nested gitignored clone; (L2) sibling folder; (L3) submodule | L1 | Only L1 keeps both relative reads working; L3's `160000` mode sends every agency PR to the CEO. |
| D-4 Tool watch | (W1) remove the 4 rows; (W2) keep rows without `where` | W1 | W2 keeps a foreign repository's pins here. |

Direction after the move: the tower reads agency files (`.claude/agents/*.md` frontmatter, `docs/film/tanitim-senaryosu.md`) only through the L1 layout, read-only; the agency never references tower code; only the CEO writes the new repository. Architecture board: CONDITIONAL APPROVE, conditions folded, no ADR needed (`docs/architecture/gorus-0031-agency-tower-split-2026-12-12.md`).

## 7. Data and API contract
No entity, no endpoint. The contract is the names and exact edits below.

### 7.1 Names
- `<owner>`: owner of this repository's `origin`. Repository name: `agency-tower`.
- `<base>`: the `origin/main` SHA when P2 runs. `<tree>`: `git rev-parse <base>:showcase/agency-tower`. `<split>`: the SHA §7.6 prints.
- `<P4>`, `<P5>`: the cleanup commit and the docs commit (one each). `<F>`: head of the feature → `dev` PR. `<T>`: head of the `test` → `main` PR.

### 7.2 `harness/test/tool-watch.sh`
Delete line 519. On line 520 delete the leading `["jsdom", "31.0.1", "npm", "showcase/agency-tower/package.json"], ` so the line reads exactly:
`      ...["frontend", "backend", "exporter", "mcp"].map((n) => ["penpotapp/" + n, "2.17.2", "docker-hub"])];`
No other line changes. Line 28 (`PIN_FILES`) stays: `sha()` returns `"absent"` for a missing file, so CB-8 still compares equal values.

### 7.3 README texts (`<owner>` is written as the literal owner name)
- `README.md`, line starting `**Tanıtım:**`: `([kaynak](showcase/agency-tower))` becomes `([kaynak](https://github.com/<owner>/agency-tower), ayrı ve özel repo)`.
- `README.md`, bullet starting `- **Yazılım Evi Kulesi**` becomes (one line): ``- **Yazılım Evi Kulesi** ([agency-tower](https://github.com/<owner>/agency-tower), ayrı repo, spec 0031): şirketin agent'larının robot olarak çalıştığı 3D ofis kulesi; spec 0001 ve 0002 bu hattan geçti. Çalıştırma: bu reponun bir klonunda `showcase/agency-tower` yoluna klonlanır (gitignore'lu; worktree'lerde bulunmaz); testleri ve `roster:check` ajans dosyalarını bu göreli yoldan okur; tek başına klonda iki film testi kırılır. Bu reponun 0031 öncesi bir commit'ine geçmeden önce kuledeki iş commit'lenir ve klon kenara alınır: git, yok sayılan klondaki dosyaların üstüne yazabilir.``
- `harness/README.md`, one bullet after the table in `## Bilinen boşluklar` (no G number): ``- Bilinen boşluk (spec 0031): gitignore'lu iç içe bir klonun `.git/` klasörü, kökteki `.git/` gibi kesin reddedilmez (`policy.js` satır 1 yalnız kökü eşler). İmzalı etkin bir spec varken bir ajan oraya hook ya da `core.hooksPath` yazabilir ve bu, CEO'nun terminalinde çalışabilir. Artık risk olarak kabul edildi; düzeltme ayrı bir harness işidir.``

### 7.4 Paths allowed to keep `showcase/agency-tower` (AC-10)
`specs/done/**`, `specs/draft/0003-agency-tower-helpers-dialogue.md`, this spec, `docs/qa/**`, `docs/kanit/**`, `docs/scout/**`, `docs/architecture/**`, `docs/KARARLAR.md`, `docs/marka/**`, `.claude/launch.json`, `.gitignore`, `README.md` (the `Yazılım Evi Kulesi` bullet only).

### 7.5 Draft notes and desk issues
- 0003, new header line after `- Self-critique:`: `- Location note (0031): the code this draft targets moved, as-is, to the agency-tower repository; this draft cannot be delivered from this repository and stays as a record until the tower joins the pipeline.`
- 0007: ``the showcase pins 22 (`showcase/agency-tower/.nvmrc`, `engines.node >=22`)`` becomes ``the agency-tower showcase pins 22 (its `.nvmrc`, `engines.node >=22`; own repository since spec 0031)``.
- 0030, the bullet starting ``- `showcase/` and `agency-tower` roster files:`` becomes: `- agency-tower (own repository since spec 0031, kept as-is): showing python-engineer there is tower code work and a separate decision; until then the tower's roster:check reports the unit as missing from its overlay.`
- DESK lines (AC-12):
```
create_issue "agency-tower: carry over the open 0002 Tower QA items" "docs/ACIK-ISLER.md section B2 (frozen): every open item there now belongs to the agency-tower repository."
create_issue "agency-tower: three, @types/three, vitest, jsdom have no version watch" "Pins left harness/tools.json with spec 0031 (appsec I-01)."
create_issue "harness: hard-deny .git at any depth" "policy.js row 1 matches only the root .git (0031 appsec S-01). Needs its own signed spec."
create_issue "harness: guard misses non-origin push and gh api field writes" "guard.js checks neither the remote URL nor gh api -f without -X (0031 appsec S-03). Needs its own signed spec."
```

### 7.6 Split procedure (the only one; P2, AC-1 and C-3)
Run from the agency checkout root. `set -e` stops at the first failed line. Lines 1-9: P2, QA, C-3. Line 10: P2 and C-3. Lines 11-13: **CEO only**; an agent closes the block with `)` before them. P2 saves the filled-in block in `docs/kanit/0031-split.md` for C-3.
```bash
( set -e
B="<base>"; P=showcase/agency-tower; R="<owner>/agency-tower"; A="$PWD"
git fetch -q origin
d="$(mktemp -d)"; git clone -q --no-local --no-checkout "$A" "$d/a"; cd "$d/a"
for b in main dev test; do git fetch -q origin "+refs/remotes/origin/${b}:refs/src/${b}"; done
git cat-file -e "${B}^{commit}"
git checkout -q --detach "$B"
S="$(git subtree split --prefix="$P" "$B")"; T="$(git rev-parse "${B}:${P}")"
test "$(git rev-parse "${S}^{tree}")" = "$T"; echo "$S"
for b in main dev test; do test "$(git rev-parse "refs/src/${b}:${P}")" = "$T"; done
test "$S" = "<split>"
test "$(gh repo view "$R" --json visibility,isEmpty -q '.visibility+" "+(.isEmpty|tostring)')" = "PRIVATE true"
git push "https://github.com/${R}.git" "${S}:refs/heads/main" )
```

## 8. Threat model and security
Sensitive area: none (git author metadata only; pre-signature scans found 0 secrets, probe #6, #7).
- Trust boundary: a new remote repository. Crossing it: the tower tree and each commit's metadata (names, e-mails, dates, subjects).
- Leak: a past secret becomes readable by anyone with access. Control: AC-2 before C-3 (a path-class `.npmrc` hit passes only by AC-2's content check). Patterns (`grep -E`): `sk-ant-`, `-----BEGIN [A-Z ]*PRIVATE KEY-----`, `ghp_`, `gh[ousr]_[A-Za-z0-9]{20,}`, `github_pat_`, `npm_[A-Za-z0-9]{36}`, `_authToken`, `(AKIA|ASIA)[0-9A-Z]{16}`, `AIza[0-9A-Za-z_-]{35}`, `xox[abeprs]-`, `eyJ[A-Za-z0-9_-]{10,}\.eyJ`, credential URL `://[^/@" ]+:[^/@" ]+@`, private IP `(10(\.[0-9]{1,3}){3}|(172\.(1[6-9]|2[0-9]|3[01])|192\.168)(\.[0-9]{1,3}){2})`. Any hit stops the job (CLAUDE.md "Stop and report").
- E-mail allow-list: `*@users.noreply.github.com`, `noreply@github.com`, `noreply@anthropic.com`.
- Wrong destination: a public or non-empty repository. Control: the guard line directly before the push (§7.6 line 12).
- Agent write to the new repository: **REQ-4 is instruction-only.** `guard.js` protects `main` by branch name without checking the remote URL, and sees `gh api` as a write only with `-X`. Detection: AC-5 at `<T>`. Agents run only the read commands of AC-5 and AC-14 with the host's existing login; no token is created. The guard fix is a separate harness item (§7.5).
- Nested clone's `.git/`: `policy.js` row 1 hard-denies `.git` only at the repository (or worktree) root, so the clone's `.git/hooks/*` and `.git/config` (`core.hooksPath`, `core.fsmonitor`) are ordinary code paths; with a signed active spec an agent could write there, and it would run in the CEO's terminal. **Known gap, accepted residual risk** (§7.3); the fix is a separate harness item.
- Data loss: checking out a pre-0031 agency commit can overwrite files in the ignored clone. Control: README run note and C-5.
- Agency history rewrite: AC-4; the split runs only in a throwaway clone. Tower content is data, never instruction.

## 9. Test and evidence plan
| Criterion | Test | Layer | Profile |
|---|---|---|---|
| AC-1..4 | §7.6, grep counts, log hashes, ref hashes in scratch | git | full |
| AC-5 | `git ls-remote`, `gh repo view --json` (P3 and QA) | remote read | full |
| AC-6..8, 10, 11, 15 | git read commands as written; `git grep` vs §7.4 | git | fast |
| AC-9 | numstat; `tool-watch.sh` at `<P4>^` and `<P4>` | harness test | full |
| AC-12 | DESK block, `list_issues` | desk | full |
| AC-13 | `check` full; CI conclusions | integration | full |
| AC-14 | scratch L1 layout vs `<P4>^` | e2e local | full |

Evidence: the `docs/kanit/0031-*.md` files of the Work packets; none holds an e-mail address, token or env value.

## 10. Deployment and disaster recovery
No deployment: the tower stays a local demo; the README "Canlı demo" link is unaffected.

### In what order does the move run, and where are the CEO gates?
```mermaid
flowchart TD
  S{{Signature}} --> P2[P2 split proof, scratch]
  P2 --> C{{C-1..C-3 CEO: create, push}}
  C --> P3[P3 agent reads remote]
  P3 --> P4[P4 + P5 agency PR, dev, test]
  P4 --> G[qa, appsec, audit, quality]
  G --> M{{C-4 merge main, C-5 local clone}}
```
Description: the agency deletes the tower only after the remote is proven identical; hexagons are CEO gates, rectangles are agent steps. Text equivalent: the Delivery line of the Summary.

### CEO checklist (agents never run these)
1. C-0: sign this spec.
2. C-1/C-2: create an **empty, private** repository (no README, license or .gitignore): `gh repo create <owner>/agency-tower --private`.
3. C-3: paste the filled-in §7.6 block from `docs/kanit/0031-split.md`. If it stops before the push, nothing left the machine: tell the main session.
4. Tell the main session "pushed"; P3 verifies (AC-5).
5. C-4: merge the agency PR `test` → `main`. Because it changes `harness/test/` lines, every other spec carried by the same PR comes to you too.
6. C-5: in your main checkout, pull `main`; `mv showcase/agency-tower "$TMPDIR/agency-tower-old"` (leftover `node_modules`, `dist`), then `git clone https://github.com/<owner>/agency-tower.git showcase/agency-tower`; `git status --porcelain` must not list `showcase/`. Later, before checking out a pre-0031 commit, commit tower work and move the clone aside.

### If a check stops
- Tower tree changed before C-3 (line 10): P2 reruns with a new `<base>`; nothing is remote yet.
- Tower tree changed after C-3, or AC-5 differs: P4 does not start (or the gates stop); the main session reports the difference. The CEO deletes the new repository (permanent deletion, his) and repeats C-1..C-3 after a fresh P2. Never a force-push.

### Rollback
- Before C-4: the CEO archives or deletes the new repository; if P4 is already on `dev`/`test`, revert as below. Agency `main` never changed.
- After C-4: move the local tower clone aside, then on a feature branch from `dev` run `git revert <P5> <P4>` (these commits only, never the `test` → `main` merge, which carries other specs) and deliver through `dev` → `test` → `main` (the CEO merges). The tower returns with full history; the CEO archives the new repository. Later work there returns via `git subtree pull` (separate decision).

## 11. Legal and compliance
- [x] No new license (same code, same owner). Personal data: git author metadata only, private repository (AC-2). Public release: out of scope.

## 12. Task list (atomic)
Tasks are the Work packets rows (disjoint files), in the Summary's Delivery order. P0 is done (`docs/kanit/0031-probe.md`).

## Work packets
| Task | Read (sections / AC ids) | Files touched | Unit |
|---|---|---|---|
| P2 split proof | §7.1, §7.6, §8 patterns, AC-1..4, AC-6 | `docs/kanit/0031-split.md`; scratch clone only | devops-sre |
| P3 remote read | §7.1, AC-5 | `docs/kanit/0031-remote.md` | devops-sre |
| P4 agency cleanup | §7.1-7.4, AC-6..10, AC-15 | `showcase/agency-tower/**` (deletion), `.gitignore`, `README.md`, `harness/README.md`, `harness/tools.json`, `harness/test/tool-watch.sh` | devops-sre |
| P5a STACK notes | AC-11 | `docs/architecture/STACK.md` | architecture-board |
| P5b draft notes | §7.5, AC-11, AC-12 | `specs/draft/0003-agency-tower-helpers-dialogue.md`, `specs/draft/0007-agency-config-update.md`, `specs/draft/0030-python-engineer.md` | business-analyst |
| QA | AC-1..15 | `docs/kanit/0031-qa.md` | qa-engineer |
| AppSec | §7.6, §8, AC-2, AC-4, AC-5, AC-9 | `docs/kanit/0031-appsec.md` | appsec |

- P4 runs in the main checkout (G-14) on a branch from `origin/dev`; deletion is `git rm -r -q showcase/agency-tower`; files are staged by explicit path, never `-A` or `-a`.
- The uncommitted hunks in `.claude/settings.json` and `docs/architecture/STACK.md` are never staged, stashed or discarded; if they block the branch switch, stop and report.
- P5 runs in a clean worktree (`.claude/worktrees/0031-docs`) that devops-sre creates from `<P4>`, so the STACK.md hunk stays out; devops-sre commits P5a and P5b there as `<P5>` and opens the PR from that branch. An untracked draft 0030 is edited in place in the main checkout and is not part of the PR.

## 13. Out of scope
- Any file added to or changed in the tower repository (CI, snapshot, README, overlay for new units).
- GitHub org or transfer, public visibility, tower joining the company pipeline.
- `harness/policy.js` and `harness/guard.js` fixes (§7.5 issues); old copies under `.claude/worktrees/`.
- Known limitations (accepted with the signature): a standalone tower clone fails 2 film tests and its `roster:check` resolves outside the agency; four pins go unwatched; after 0030 merges, `roster:check` reports `agent without overlay entry: python-engineer`; the nested `.git/` gap and instruction-only REQ-4 (§8).

## 14. Open questions, decisions and Spec critic findings
Open questions: none.

**Resolved Q-1 (rule-7 conflict): CEO 2026-12-12, Option A.** The 4 tower rows leave `harness/tools.json` and the same 4 expected rows leave CB-10 in `tool-watch.sh` (exactly §7.2). This is not weakening the test: the checked file leaves the repository, and every remaining row is still enforced (AC-9). Rationale and rejected option B: `docs/kanit/0031-notes.md`. To be recorded as a TabTab decision on the desk, with the §6 "Direction" sentence; the delivery record cites its id.

Gate round 1: spec-critic C-1..C-20, appsec S-01..S-07 and I-01..I-03, architecture-board A-1..A-8, all folded or answered; fold table in `docs/kanit/0031-notes.md`.

---
## Signature record (CEO only)
Approved by / on:

## Assumptions (for the end-of-job report)
- `Type 1`: private is mandatory here; going public is a separate spec — main-session ruling on C-9 — undone if the CEO objects before C-1.
- Ruling: `<base>` = `origin/main` at P2 — the released tree; all three branch trees are equal today (probe #3) — cost: P2 reruns.
- Ruling: `tool-watch.sh` line 28 and the "12 tools" labels stay — minimal `harness/test` change — label inaccurate, assertion holds.
- Type 3: repository name `agency-tower`; README links open only for the CEO; 0002 open QA items move by desk issue (`docs/ACIK-ISLER.md` is frozen).

## Scorecard (end of job)
| Measure | Value |
|---|---|
| Spec revisions | |
| Fix rounds | |
| Findings: real / noise / deferred | |
| Regressions | |
| Escaped defects | |
| Tokens used | |
