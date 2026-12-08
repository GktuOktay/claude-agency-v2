# Spec 0017 notes (non-normative)

Moved out of `specs/draft/0017-desk-rollout.md` to stay near the 25,600-byte cap. Nothing here is under the signature; the AC-14 fixture lists (formerly §B) now live in spec AC-14.

## A. Architecture alternatives (spec §6)
- Detector: A) per-project entry (today; misses repos where the project install was not run); B) user scope, absolute node and main worktree path, env scrubbed (chosen, 0016 Q-11); C) plugin (no channel in the harness). Risk: spec §8 T-1.
- Prune owner: A) the hook (must never block or delete, so rejected); B) `tt prune` run by `ops-steward` (chosen); C) cron (new infrastructure).
- Path hit: A) redact (can change the meaning of a line); B) whole-line reject (chosen, same as `secret_in_payload`).
- Bootstrap text: A) edit the `1. ` line (pinned at `harness/bin/lint.js:394,449` and protected tests); B) separate indented line (chosen, CEO Q-1, 2026-12-05).
- Flush locking: A) one lock for the whole drain (a `queueAdd` can wait for 1,000 sends and time out); B) lock per entry (chosen; a `queueAdd` waits one send at most; a prune may run between entries, a vanished file is skipped).
- Git path for the user-scope detector: A) `git` from the session's `PATH` (a hostile repo env can plant one); B) absolute path recorded at install in `<cacheRoot>/git-path`, fallback `/usr/bin/git` (chosen; keeps the `env -i` allowlist to `HOME`, `LANG`, `PATH`).

## B. AC-14 fixture lists
Moved into spec AC-14 (round 2, A-2), so they sit under the signature.

## C. CEO decisions (2026-12-05, chat)
- Q-1: bootstrap exception goes as a separate indented line under rule 1, the `1. ` line stays unchanged -> spec §7.1 (d), REQ-3, AC-3, T-7.
- Q-2: `.claude/rules/questions-bookstack.md` is marked superseded, not deleted -> spec §7.1 (e), REQ-7, AC-7, §13.

## D. Fold tables
### Round 1 (verified by spec-critic round 2)
| Finding | Fold (spec section / AC) | Status |
|---|---|---|
| C-1 | Summary, REQ-1..15, AC-1..15, Work packets, Unlocks | closed |
| C-2 | §7.2, §8 T-1/T-2, AC-4, AC-5 | closed |
| C-3 | -> N-1 | round 2 |
| C-4 | §7.1 (e), REQ-7, AC-7, §13 | closed |
| C-5 | -> N-3 | round 2 |
| C-6 | REQ-12, AC-12 | closed |
| C-7 | §7.2, AC-12 | closed |
| C-8 | §7.2, AC-15 | closed |
| C-9 | §7.2, AC-14 | closed |
| C-10 | §7.2, AC-14 | closed |
| C-11 | AC-10, AC-15 | closed |
| C-12 | AC-10..12 | closed |
| C-13 | -> N-5 | round 2 |
| C-14 | -> N-4 | round 2 |
| C-15 | | closed |
| C-16 | | closed |
| C-17 | -> N-6 | round 2 |
| C-18 | | closed |
| C-19 | | closed |
| S-01 | | closed |
| S-02 | hook part closed; rest -> A-1, A-3 | round 2 |
| S-03 | | closed |
| S-04 | | closed |
| S-05 | | closed |

### Round 2 (spec-critic N-n, AppSec A-n), folded by the BA
| Finding | Fold (spec section / AC) | Status |
|---|---|---|
| N-1 / A-1 (High) | §7.1 (d) narrowed to the 0016 gate (`.agency/project.yml` only, once, absent in tree and HEAD, floor passed); REQ-3; AC-3 (verbatim); §8 T-7 (text grants no more than the gate; no `specs/` = text is the only control) | folded |
| A-2 | AC-14 holds the full positive/negative lists inline; added negatives `https://h/Users/x/y`, `http://h:8080/Users/x`; positives `\/Users\/x`, `%252FUsers`, `%EF%BC%8FUsers%EF%BC%8Fx`; spec §9 pointer removed | folded |
| A-5 | §7.2 scanPaths forms: raw and backslash-stripped, each `NFKC(pctdecode^k(s))`, k = 0..2 | folded |
| N-2 (High) | §7.2 Drain (scanPaths per entry before send; hit stays queued, counted in `warn: queue_rejected`; prune quarantines it, then `warn: queue_quarantined`); REQ-12; AC-11 (legacy path entry under `fake-tabtab`); §8 T-5 | folded |
| N-3 | §7.2 Drain (ack = adapter `write` returned without throw; throw or `Unreachable` keeps; crash before unlink resends with the same `idem`); REQ-11; AC-11 | folded |
| N-4 | §7.2 Lock (5 s `withLock`; `queueAdd`, `flush` exit 1 `ERR maintenance lock-timeout`, nothing changed; flush locks per entry, chosen, §A); AC-11; Assumptions Type 3 | folded |
| N-5 | §7.2 Reconcile trigger carried by `.claude/rules/desk.md` (Unlocks, P-2); §7.2 Digest (`rejected` = `rejected/` files + invalid queue entries; `rejected_over_cap` > 200; `queue_stale <n>` = valid entries ≥ 7 days; ≤ 6 lines); AC-11 (2 s, 1,000 queue + 200 rejected, ≤ 6 lines, ≤ 1,600 B) | folded |
| N-6 | AC-4 and AC-9 compare settings JSON-equal; bytes only for the `cp` backup row (AC-9) | folded |
| N-7 / A-4 | §7.2 User entry (`<git>` recorded at install in `<cacheRoot>/git-path`); §7.2 Detector (`/usr/bin/env -i`, `HOME`, `LANG`, `PATH=/usr/bin:/bin`; same `-c` flags in `C.git`); AC-5 (planted `git` first in `PATH`, `C.git(['status'])`); P-3 adds `harness/bin/desk/common.js`; §6 diagram | folded |
| N-8 (Type 1) | §10 (PR 2: P-5a, P-5b, QA on its head, CEO merges; spec to done after that merge); Summary Delivery; Assumptions Type 1 | folded |
| N-9 | AC-1 (BookStack rows by id from a named export file; done words whole-word, any case) | folded; BookStack part superseded by Delta 6 (`docs/kanit/0017-delta.md`, E-8), done-word rule still in force |
| N-10 | AC-7 (inserted as line 3, blank line after, diff adds only those two lines) | folded |
| N-11 | §7.2 prune step (5) (drop `line`, key `?`), steps (3)-(4) `≥ 30 days`, future ULID counts as now; AC-10; AC-15 | folded |
| N-13 | AC-8 pins both replacement strings and "all other bytes unchanged"; §7.1 (f) points to AC-8 | folded |
| A-3 | §8 T-8 (md-freeze stops accidents only); AC-2 fails when line 1 differs from `git show main:<file>` line 1 | folded |

Unlocks trimmed in round 2: non-`harness/`, non-protected files that a Work packets row already names by exact path (`.claude/agents/*`, `ops-stewardship`, `questions-bookstack.md`, `STATE.md`, `docs/*`) were dropped from `Unlocks:`; `.claude/rules/desk.md` and the 9 §7.4 `SKILL.md` stay there by exact path. Round 3 re-added four of them (finding 4).

### Round 3 (anchor check after 0024/0020)
| Finding | Fold (spec section / AC) | Status |
|---|---|---|
| 1 (Medium) size | header: `Size exception:` line removed; moved to notes: §6 and §10 diagrams (§F), Rulings and Type 3 detail (§G); wording trimmed in Summary, §4, §8, §10, Assumptions, AC-14 (username sentence duplicated in §7.2) | folded; byte count NOT confirmed (see report) |
| 2 (Medium) env / 2.1 s | §7.2 Detector "Exempt: `toolWatchLines`"; §8 T-1 residual; Ruling in §G | folded |
| 3 (Medium) duplicate hook | AC-6 (removes only `node "<agency repo>/harness/session-start.js"`); §10 "CEO step after install"; Ruling in §G | folded |
| 4 (Medium) Unlocks | header Unlocks: + `questions-bookstack.md`, `ops-steward.md`, `delivery-manager.md`, `ops-stewardship/SKILL.md` | folded |
| 5 (Low) 0024 met | Summary Preconditions (met, `0d3f1d2`); P-1 `[none]`; §10 first sentence | folded |
| 6 (Low) digest lines | §7.2 Digest last sentence (`warn:` lines take priority, tool-watch n=0) | folded |
| 7 (Low) fast-map | Assumptions Type 3 (no fast-map row; `rollout.test.js` full check only); P-3 Read cell (`footprint.js` gets `--home <dir>`) | folded |
| size | sections trimmed: header comment and Tier parenthetical; §6 flow sentence (diagram in §F); §7.2 Exempt timing parenthetical; §8 T-1/T-2 residuals (to §G); §10 diagram pointer; §12 and §14 repeats; Assumptions `README.md:236` detail (to §G); Scorecard table (end-of-job, lint does not need it) | folded; byte count by main session |

## F. Diagrams moved out of the spec
### How does the user-scope detector reach the desk without running the open repo's code? (spec §6)
```mermaid
flowchart LR
  S[Session, any repo] --> H[user entry: absolute node + main worktree path]
  H --> D[session-start.js]
  D -->|git -c flags off| R[(repo config, read as data)]
  D -->|env -i| T[tt digest] --> K[(cache)]
  O[ops-steward] --> P[tt flush, tt prune] --> K
```
Description: code comes only from the agency main worktree; the open repo is data.

### Which steps deliver the rollout and how does each revert? (spec §10)
```mermaid
flowchart LR
  A[PR 1: P-1..P-4] --> B{CEO: install-global}
  B --> C[P-5a migrate] --> D[P-5b freeze] --> E{CEO merges PR 2}
  D -.-> F[rollback table]
```
Description: code, install, migration, freeze; each reverts by one command (spec §10 table).

## G. Assumptions, Rulings (moved from the spec)
- Type 3: 200 records; 30 days (rejected, quarantine); 7 days stale; 1,000 queue; 1,000 summary lines; 2,000 `hook.log` lines; 5 s lock wait (today's `withLock`). No M-value measures them.
- Type 3: core set, generic usernames, closed root list (§7.2); `/api/v1`-style routes are refused, units drop the leading slash; the `tt` check covers CEO ops.
- Ruling: valid queue entries never age out — unsent CEO-visible writes — cost: a large queue in a long outage, bounded by the cap.
- Ruling: whole-line rejection, not redaction — redaction can change meaning — cost: unit retries.
- Ruling: `hook.log` lines appended during a trim may be lost — diagnostic only — cost: a log gap.
- Ruling (finding 2): `toolWatchLines` stays exempt from `env -i` and from the 2.1 s bound — smaller change than pinning 0020's env — cost: agency repo up to 3.0 s, inherited `PATH`.
- Moved from §8: T-1 residual: the exempt tool-watch child inherits `PATH` in the agency repo (agency repo: 2.0 s digest + 1.0 s tool-watch). T-2 residual: a concurrent settings write is lost; the backup restores.
- Moved from Assumptions: `harness/README.md:236` maps `footprint.js` to `tools.sh`.
- Scorecard (end of job) was cut from the spec; measures: spec revisions, fix rounds, findings real/noise/deferred, regressions, escaped defects, tokens used. Record them in `docs/kanit/0017-teslim.md`.
- Ruling (finding 3): the duplicate project hook in this repo is removed by the CEO by hand — agents never write `.claude/settings.json` — cost: double digest until then.

### Round 3 re-check folds
| finding | -> |
|---|---|
| critic R3-1 (Low, no diagram in signed spec) | Ruling: rule 9 met (diagrams are text in repo, notes §F); kept out of the spec because of the 25,600 B cap; text equivalent is the §6 and §10 prose. Cost if wrong: diagrams may drift from §10 unsigned. |
| critic R3-2 (Low, CEO step by line number, no evidence) | §10 CEO step names the block by its command; P-6 records the digest line count after the step. |
| appsec R3 LOW-1 (no test for toolWatchLines exemption) | deferred to follow-up: AC-5 canary assertion that toolWatchLines returns [] outside the agency repo. |

## Delta 1 (after signature, 2026-12-06)
- Cause: P-2 (3085aeb) applied the §7.2 precedence; two old `hook.test.js` S-02 cases carry an absolute path (`JF`) and now get `path_in_payload` before reserved `bad_line`. `hook.test.js` was not in Unlocks.
- Change: `harness/test/fixtures/desk/hook.test.js` added to Unlocks and P-2; those two cases switch to a relative path so they still assert `bad_line`. No assertion removed or weakened (rule 7).
- Ruling (Type 2): the AC-15 hint reaches the unit through the hook output channel of its event — invisible detail — cost if wrong: one hook edit.
- CEO approved the delta in chat; re-sign required.

## Delta 2 (after signature, 2026-12-06)
- Cause: P-3 (e81c134) implements AC-6 (install-project.sh writes no SessionStart); `settings.test.js` `ac31()` asserted exactly one SessionStart entry in installed settings (lines ~42-44, "AC-32 empty dir"): 2 FAIL. Not in Unlocks.
- Change: `harness/test/fixtures/desk/settings.test.js` added to Unlocks and P-3; `ac31()` for installed settings asserts the SessionStart entry is absent (AC-6). Repo-settings check (line ~38) unchanged. No assertion removed; the expectation follows the new requirement (rule 7).
- Scan: no other harness/test file is broken by P-4 (Explore scan 2026-12-06).
- CEO approved in chat; re-sign required.

## Delta 3 (after signature, 2026-12-06)
- Cause: delivery AppSec S-03 (bare `env` resolves via PATH), S-06 (exact-string uninstall misses after a node upgrade), QA AC-15 (the unit has already stopped at SubagentStop and cannot see the hint).
- Change: §7.2 user entry uses `/usr/bin/env`; uninstall matches an agency entry by its `<main>/harness/session-start.js` suffix (§7.2, AC-4, §8 T-2); AC-15 hint = non-blocking `systemMessage` from the hook. Summary trimmed (0024 precondition met) to stay under 25,600 B.
- CEO approved in chat; re-sign required.

## Delta 4 (after signature, 2026-12-06)
- Cause: delivery AppSec round 2 S-02 (MEDIUM, open after round 2 -> security stop): CI shallow checkout (`.github/workflows/check.yml`, depth 1, no main ref) lets a PR remove the pointer from a frozen file and pass md-freeze; N-1 (LOW): once pointers land on main, every PR CI run fails with no anchor.
- Change: `.github/workflows/check.yml` added to Unlocks and P-4; AC-2: CI fetches main; with no main ref in CI each tracked file fails md-freeze. Wording trimmed in §7.2 (user entry, prune) and AC-2 to stay under 25,600 B; no normative change there.
- Also in this fix round (no spec change): N-2 (LOW) per-repo empty-tree id for GIT_ATTR_SOURCE (SHA-256 repos).
- CEO chose Delta 4 in chat (2026-12-06); re-sign required. A workflow diff sends the main PR to the CEO (rule 4).

N-8 Type 1 superseded by Delta 5 (`docs/kanit/0017-delta.md`).

## H. Moved from the spec (Delta 7, 2026-12-08, 25,600 B cap)
Texts moved verbatim; no behavior changed. Delivered by PR 1 (#70) unless marked.
- §10 CEO step after install (this repo): the `hooks.SessionStart` entry in `.claude/settings.json` whose command is `node "$CLAUDE_PROJECT_DIR/harness/session-start.js"` (AC-6 does not match it). The CEO deletes that block by hand (after: key absent); until then the digest and tool-watch print twice. No agent writes that file. P-6 records the digest line count after the step.
- §7.2 Digest, line order: up to 5 `warn:` lines fill the 6 lines; tool-watch then gets n=0 (`session-start.js:39`).
- §7.2 Reconcile trigger (`.claude/rules/desk.md`, Digest bullet): the main session spawns `ops-steward` when the digest shows `rejected` > 0, `queue` > 0 or a `warn:` line; it runs `tt flush`, then `tt prune`.
- §7.2 Detector: AC-5's 2.1 s bound is measured in the canary repo.
- §7.1: an anchor missing after 0024 was a spec gap (stop, delta plan); P-4 is delivered, so the line is history.
- §8 T-1 residual: it runs what the agency main worktree has checked out; exempt tool-watch inherits `PATH` (§G).
- §8 Residual list (`harness/README.md` Bilinen boşluklar): paths split across lines or args; relative layout (`Users/x`); unlisted one-segment roots; generic usernames.
- §10 PR 1 path: P-1..P-4 → `dev` → gates → `test` → `main` (exception 1), merged as #70.
- §9: `rollout.test.js` covers temp home, canary, 20-run timing; `retention.test.js` uses a fake clock, an fs-wrapper and `fake-tabtab`.
Moved for Q-4 (Delta 7, CEO 2026-12-08), verbatim, no behavior changed:
- Summary, Not changed: the pinned `1. ` line (`harness/bin/lint.js:394,449`).
- §6: Code comes only from the agency main worktree (user entry → `session-start.js`); the open repo is data (config read with git flags off, `tt digest` under `env -i`).
- §7.1 (f) `loop.js`, `company-run.sh`: AC-8.
- §8: Sensitive area: none new (extends the 0016 floor; protects host layout and account name).
Moved for gate round 1 on Delta 7 (2026-12-08), verbatim; normative detail now in `0017-folds.md` (SC-F*, S-*):
- Header Source: `stub (0016 T-18); ` (before `CEO Q-1, Q-2 (2026-12-05)`).
- §7.2 Detector: `Exempt: \`toolWatchLines\` (spec 0020; agency main worktree only, \`session-start.js:38\`) keeps its own env.`
- Work packets P-3 Read: `(adds \`--home <dir>\` to \`footprint.js\`)`.
- AC-16 (detail now Folds SC-F3, SC-F4, S-04): `(one line, cut to 120 chars; …)`, `(≤ 1,024 chars)`, `(positionals 1, 2; \`projectId\` by one \`get_project {idOrCode}\` per run), other write ops as on \`main\``.
- §8 T-9 (reworded per S-09): `read output is \`untrusted:\` data, no token or URL; \`create_issue\` mapping:`.
- Summary Delivery (corrected per SC-F7, not moved): `7 packets, …; P-5 is a second PR (§10).`
Moved for gate round 2 on Delta 7 (2026-12-08), verbatim; normative detail now in `0017-folds.md` (SC-N1, S-03):
- AC-1: `(title: item cut to 200)` (now `(title: Fold SC-N1)`; Fold SC-N1 supersedes SC-F8's title text).
- AC-16: `\`create_issue\` sends only \`{projectId, title, body, idempotencyKey}\`, \`projectId\` from \`get_project\`;` (reworded per spec-critic N-2; the `projectId` source stays in Fold S-03).
