# Spec 0017 — Desk rollout

- Status: Draft
- Tier: full · Lane 3.
- Source: stub (0016 T-18); CEO Q-1, Q-2 (2026-12-05); notes and folds: `docs/kanit/0017-notes.md`
- Previous spec: 0016 (`specs/done/0016-desk-bridge.md`)
- Self-critique: done
- Unlocks: `CLAUDE.md`, `harness/desk-floor.js`, `harness/desk-hook.js`, `harness/session-start.js`, `harness/loop.js`, `harness/bin/company-run.sh`, `harness/bin/install-global.sh`, `harness/bin/install-project.sh`, `harness/bin/lint.js`, `harness/bin/tt.js`, `harness/bin/desk/common.js`, `harness/bin/footprint.js`, `harness/README.md`, `harness/test/desk.sh`, `harness/test/lint-rules.sh`, `harness/test/fixtures/desk/paths.test.js`, `harness/test/fixtures/desk/retention.test.js`, `harness/test/fixtures/desk/rollout.test.js`, `harness/test/fixtures/desk/hook.test.js`, `harness/test/fixtures/desk/settings.test.js`, `.claude/rules/desk.md`, `.claude/skills/delivery-management/SKILL.md`, `.claude/skills/business-analysis/SKILL.md`, `.claude/skills/devops-sre/SKILL.md`, `.claude/skills/dotnet-engineering/SKILL.md`, `.claude/skills/flutter-engineering/SKILL.md`, `.claude/skills/internal-audit/SKILL.md`, `.claude/skills/react-engineering/SKILL.md`, `.claude/skills/rn-engineering/SKILL.md`, `.claude/skills/swift-engineering/SKILL.md`, `.claude/rules/questions-bookstack.md`, `.claude/agents/ops-steward.md`, `.claude/agents/delivery-manager.md`, `.claude/skills/ops-stewardship/SKILL.md`

## Summary
- **Change:** REQ-1 to 15 (§3): desk is the live record, per-user detector, bounded path-free cache.
- **Not changed:** signing, envelope, `harness/desk-policy.json`, the pinned `1. ` line (`harness/bin/lint.js:394,449`), md history.
- **Preconditions:** P-5 waits for `docs/kanit/0016-pilot.md` on `main` (0016 AC-45) and a valid `.agency/project.yml` here.
- **Delivery:** 6 packets, sequential (G-14); P-5 is a second PR (§10). **Risk:** the user-scope hook runs in every repo (T-1).

## 1. Intent
CEO (0016 Q-3, Q-11; 2026-12-05): the desk is the live record, md history stays, the detector works in every project, BookStack stays until every project has a desk. Success: the digest is the only status read at session start, md counts equal desk counts, the cache is bounded and path-free. Not done: deleting md history or `questions-bookstack.md`, `tt migrate`, TabTab changes.

## 2. Market summary (Product)
None: internal tooling.

## 3. Requirements (EARS)
- REQ-1 — When P-5a runs in a repo with a valid desk config, the system shall create one desk record per open source item and delete no source line.
- REQ-2 — When an md file carries a freeze pointer, lint shall fail if any byte after the pointer changes.
- REQ-3 — The constitution shall name the desk as the live record for decisions (per backend), delivery records and stop-time state, and allow, before a project's first signed spec, creating only `.agency/project.yml`, without changing the rule-1 line.
- REQ-4 — When `install-global.sh` runs, it shall register one user-scope SessionStart entry that runs only the agency main worktree's detector and never runs a file or program of the session's repo or its environment.
- REQ-5 — If the user settings are malformed or a symlink, the installer shall change nothing; installing twice shall leave one entry; `--uninstall` shall remove only its own entry.
- REQ-6 — With `--core-only` only the core units shall be linked; `install-project.sh` shall link a project's configured units into it, exclude them locally from git, and write no project-scope SessionStart.
- REQ-7 — `questions-bookstack.md` shall state that `desk.md` supersedes it where `.agency/project.yml` is valid and when it may be deleted.
- REQ-8 — Agent, playbook and harness texts shall name the desk for state, delivery and decisions, keeping md files only where a project has no desk config.
- REQ-9 — The rollout shall record the footprint before and after `--core-only` and be undoable by the commands of §10.
- REQ-10 — The cache shall keep at most 200 rejected records, none 30 days or older, pruned oldest first, each leaving one labels-only summary line.
- REQ-11 — A valid queue entry shall be deleted only after the backend accepts it; one older than 7 days shall be reported; a write past 1,000 entries shall be refused, deleting nothing.
- REQ-12 — A queue entry that is invalid or holds a path or the OS username shall never be sent; it shall be quarantined with its body for 30 days or until the CEO clears it in his terminal, never dropped silently.
- REQ-13 — Only `ops-steward`'s reconcile shall prune, through a command no DESK line reaches, deleting only record-named regular files in the cache directories.
- REQ-14 — A DESK line or `tt` write argument holding an absolute path, a home reference or the OS username shall be refused whole; nothing of it shall reach the backend or the queue.
- REQ-15 — Records, summaries and logs written by the hook, `tt` and the prune shall hold no absolute path and no OS username.

## 4. User experience
No screen. Text: digest `warn:` lines, `ERR` codes (§7.2), installer results; owner: the harness.

## 5. Acceptance criteria
- [ ] AC-1 — `docs/desk/drafts/0017-migration.md` lists each item line (`- `, `N. `, table row) of `STATE.md` `## Next to sign`, `## Follow-ups`, `docs/ACIK-ISLER.md` sections A, B, B2, E, and each open BookStack `Sorular` row by id (S-n) from the export file whose path heads the inventory, with `file:line` (BookStack: `<export>:<id>`) and `open|done` (done if it holds `~~`, `[x]`, `✅`, or the whole word `Yapıldı` or `tamam`, any case); `open` rows = desk records holding `src: <file>:<line>` in `node harness/bin/tt.js export`; `git diff main -- STATE.md docs/ACIK-ISLER.md` has no `-` line.
- [ ] AC-2 — With the §7.3 pointer as line 1, `node harness/bin/lint.js` passes; one byte added, removed or changed below it, a wrong hash, a malformed pointer, or a line 1 differing from `git show main:<file>` line 1 when that is a pointer fails with `md-freeze: <file>`; a file without pointer on either side is not checked.
- [ ] AC-3 — `CLAUDE.md` holds §7.1 (a)-(d) verbatim; the `1. ` line equals `RULE1`; lint `texts-0004` passes.
- [ ] AC-4 — Temp `CLAUDE_HOME`: install writes one entry with the §7.2 command; a second install leaves one; `settings.json.agency-bak-<UTC>` (600) exists before the write; malformed JSON, a non-object or a symlinked file → exit 1, bytes unchanged; `--uninstall` removes only the agency entry (suffix match), the result JSON-equal to the pre-install file; install from a linked worktree writes the main worktree path.
- [ ] AC-5 — Canary repo with a valid `.agency/project.yml`, planted `harness/session-start.js`, `harness/bin/tt.js`, `harness/bin/desk/common.js`, a `node_modules` module, a `git` first in `PATH`, `.git/config` `core.fsmonitor` and a `core.hooksPath` hook, and `NODE_OPTIONS=--require <planted>`: the installed command with cwd there (digest included), and `C.git(['status'])` run there, create no marker; `<cacheRoot>/optout/<repoId>` silences it; outside git it prints nothing; p95 of 20 runs ≤ 2.1 s.
- [ ] AC-6 — `--core-only` links exactly the §7.2 core set; `install-project.sh <dir>` links the effective `units:` into `<dir>/.claude/agents|skills`, adds each once to `<dir>/.git/info/exclude` under `# agency 0017`, writes no `hooks.SessionStart` and removes an entry equal to `node "<agency repo>/harness/session-start.js"` (its pre-0017 form) and no other; `--unlink <dir>` removes only links into the agency repo and its own exclude lines.
- [ ] AC-7 — §7.1 (e) is inserted as line 3 of `.claude/rules/questions-bookstack.md` with a blank line after it; the diff adds only those two lines; the file exists.
- [ ] AC-8 — The §7.4 grep prints nothing; in `harness/loop.js` (line 63) `update STATE.md` is replaced by `write the summary to the desk (save_work_summary), or update STATE.md where the project has no desk config`, in `harness/bin/company-run.sh` (line 91) `durum için STATE.md` by `durum için desk digest (masa yapılandırması yoksa STATE.md)`; all other bytes of both files unchanged.
- [ ] AC-9 — `docs/kanit/0017-footprint.md` records `node harness/bin/footprint.js --home <dir>` "Always loaded" for full and `--core-only` installs against M-6 (`docs/kanit/0016-baseline.md` B-2), core ≤ full; the §10 commands, run on a temp home and repo, restore the pre-install state: settings JSON-equal, links and exclude lines gone; the `cp` row restores bytes.
- [ ] AC-10 — Fake clock: 201 rejected records, 5 at 31 days, 1 at exactly 30 days, 1 dated in the future, by ULID time → after `tt prune` ≤ 200 remain, none ≥ 30 days, oldest removed first, the future one kept; one §7.2 summary line per removed record, no `line`, no path; summary line 1,001 drops the oldest; `hook.log` cut to 2,000 lines; a second prune changes nothing; the hook still writes a 201st record and the digest shows `warn: rejected_over_cap`.
- [ ] AC-11 — A valid entry with `at` 400 days old and 300 entries survive prune; digest `warn: queue_stale 300`; `fake-tabtab` flush: unlink only after `write` returns; a throw or `Unreachable` keeps the entry; a legacy entry with `/Users/x/y` in its args stays queued, unsent, `warn: queue_rejected 1`; a crash before unlink resends, one backend record; a held lock → `queueAdd`, `flush` exit 1 `ERR maintenance lock-timeout` after 5 s, queue unchanged; at 1,000 entries a write → `ERR queue_full`, exit 1, count unchanged; 1,000 queue files + 200 rejected: `tt digest` ≤ 2 s, ≤ 6 lines, ≤ 1,600 B.
- [ ] AC-12 — Bad MAC, non-JSON, disallowed role, and a valid entry whose args hit `scanPaths` each move to `quarantine/<ULID>.json` byte-identical, leave a rejected record (`queue_invalid`; `path_in_payload` for the last), count in `warn: queue_quarantined`; removal only at ≥ 30 days or by `tt prune --quarantine-clear` with a TTY (no TTY → exit 1).
- [ ] AC-13 — `prune` is in hook `DENY`, absent from `STEWARD_OPS`; `harness/desk-policy.json` unchanged; DESK line `prune` → `op_not_allowed`; `tt prune <arg>` → exit 2; a symlink, directory or name outside `^[0-9A-HJKMNP-TV-Z]{26}\.json$` / `^[0-9]{6}\.json$` is untouched (lstat); an fs-wrapper records every unlink/rename/rm of a prune run, all inside `rejected/`, `queue/`, `quarantine/`, `hook.log`, the summary; the hook has no unlink/rm call.
- [ ] AC-14 — `scanPaths` returns a name for each positive and none for each negative, never the matched text. Positives: `/Users/x/y`, `/private/tmp/z`, `/tmp`, `x=/a/b`, `file:///etc/x`, `~/x`, `~bob/x`, `$HOME/x`, `${HOME}`, `%userprofile%`, `C:\x\y`, `c:/x`, `\\srv\share`, `\/Users\/x`, `／Users／x／y`, `%2FUsers%2Fx%2Fy`, `%252FUsers`, `%EF%BC%8FUsers%EF%BC%8Fx`, base64 of `/Users/x/y`, the OS username upper-cased. Negatives: `docs/kanit/0017-x.md`, `a/b/c`, `https://h/p/q`, `https://h/Users/x/y`, `http://h:8080/Users/x`, `/`, `/api`, `and/or`, `12/05/2026`, `~5 min`, `users`, `name=@<file>`, a 2-letter username, `root cause` with user `root`.
- [ ] AC-15 — Hook + `fake-tabtab`: of 3 lines, line 2 with `/Users/x/y` is rejected `path_in_payload` (`{op,key,code}`, no `line`), lines 1 and 3 are sent, the hook emits the §7.2 hint as a non-blocking `systemMessage`; secret + path → `secret_in_payload`; `@<file>` content with a path is rejected and stored lines show `@<file>`; one read per `@` file and the argv sent equals the scanned buffer; `tt <op> /Users/x/y` → exit 1, queue unchanged; prune rewrites a planted record with a path (no `line`, key `?`), reports `sanitized=1`; `hook.log` passes `scanPaths`.

## 6. Architecture and technology decision
### How does the user-scope detector reach the desk without running the open repo's code?
Code comes only from the agency main worktree (user entry → `session-start.js`); the open repo is data (config read with git flags off, `tt digest` under `env -i`). `ops-steward` runs `tt flush`, `tt prune`. Diagram: notes §F. Choices and alternatives: §A. No new dependency.

## 7. Data and API contract
### 7.1 Exact texts
(a) Rule 6: `record it in \`docs/KARARLAR.md\`` → `record it in the decision log (TabTab decision records where the desk backend is \`tabtab\`, otherwise \`docs/KARARLAR.md\`; \`.claude/rules/desk.md\`)`.
(b) Uncertainty: `After signature they go to \`docs/kanit/<NNNN>-teslim.md\`, never into the signed spec.` → `After signature they go to the delivery record on the desk (\`create_delivery\`, \`update_delivery\`), or to \`docs/kanit/<NNNN>-teslim.md\` where the project has no desk config, never into the signed spec; evidence files a signed criterion names stay in git.`
(c) Stop and report: `Update \`STATE.md\` before stopping.` → `Before stopping, write the summary and task states to the desk (\`save_work_summary\`, \`update_issue\`); where the project has no desk config, update \`STATE.md\`.`
(d) New line under the `1. ` line: `   Bootstrap exception (spec 0016 AC-29): in a project with no signed spec, an agent may create only \`.agency/project.yml\`, once, when it does not exist in the tree or HEAD and its content passes the floor; every other file waits for a signed spec.`
(e) `questions-bookstack.md` line 3: `Superseded by \`.claude/rules/desk.md\` in a project with a valid \`.agency/project.yml\`; in force elsewhere. Deleted only when every active project has a desk config (spec 0017, CEO 2026-12-05).`
(f) `loop.js`, `company-run.sh`: AC-8.
An anchor missing after 0024 is a spec gap: stop, delta plan.

### 7.2 Contracts
- **User entry** in `$CLAUDE_HOME/settings.json` (default `~/.claude`): `hooks.SessionStart[]` item `{hooks:[{type:"command",command:"/usr/bin/env -u NODE_OPTIONS -u NODE_PATH '<node>' '<main>/harness/session-start.js'"}]}`; `<node>` = `process.execPath` at install; `<main>` = parent of `git rev-parse --path-format=absolute --git-common-dir`; `<git>` = absolute `git` at install, kept in `<cacheRoot>/git-path` (600; none → `/usr/bin/git`); a `'`, `"`, `$`, backtick or newline in any → exit 1. Write: backup, temp file 600, rename. Uninstall matches an agency entry by its `<main>/harness/session-start.js` suffix.
- **Detector:** requires only its own directory and Node built-ins; each child (digest too) runs via `/usr/bin/env -i` with only `HOME`, `LANG`, `PATH=/usr/bin:/bin`, then `process.execPath`; git only as `<git> -c core.fsmonitor= -c core.hooksPath=/dev/null`, here and in `C.git`; repo files read as data with the 0016 size cap. Exempt: `toolWatchLines` (spec 0020; agency main worktree only, `session-start.js:38`) keeps its own env; AC-5's 2.1 s bound is measured in the canary repo.
- **Core set:** agents `business-analyst`, `spec-critic`, `qa-engineer`, `appsec`, `internal-auditor`, `quality-office`, `delivery-manager`, `software-architect`, `ops-steward`; their front-matter `skills:`; all `.claude/rules/*.md`.
- **`scanPaths(text, {user, home}) -> string[]`** (`harness/desk-floor.js`): names `posix_path`, `file_url`, `home_tilde`, `home_var`, `windows_path`, `unc_path`, `username`, `base64:<name>`; never the match. Forms: raw and backslash-stripped text, each as `NFKC(pctdecode^k(s))` for k = 0, 1, 2, and base64 runs (as `scanSecrets`). POSIX: `/` at start or after a char outside `[A-Za-z0-9._~%+-]`, ≥2 segments, outside `https?://` URLs; one segment only from the closed list `/Users /home /root /private /tmp /var /Volumes /mnt /opt /etc /usr /Library /System /srv /run /proc /nix /snap`. Also `file:`, `~/`, `~name/`, `$HOME`, `${HOME}`, `%USERPROFILE%` (any case), `X:\`, `X:/`, `\\host`. Username: `os.userInfo().username` and `basename(os.homedir())`, whole word (neighbours outside `[A-Za-z0-9_.-]`), any case; path-only if under 3 chars or in `root admin dev runner user ubuntu ec2-user vagrant guest test node app`. An `@<path>` token is exempt; its content is scanned (hook and `tt`).
- **Hook precedence per line** (no line affects another): `too_many_lines` > `line_too_long` > `secret_in_payload` > `path_in_payload` > `username_in_payload` (raw and backslash-stripped line) > `bad_line` > `op_not_allowed` > reserved `bad_line` > `verdict_mismatch` > `at_path_*` > the three scans per arg after `@` expansion > value `bad_line`. Each `@` file is read once; that buffer is scanned and sent. Hint: `ERR path_in_payload use a project-relative path or @<file> in the scratchpad`.
- **`tt` writes** (CEO ops included): every arg, `--json-args` and `@` content scanned before send and `queueAdd`; hit → exit 1 `ERR path_in_payload` or `ERR username_in_payload`.
- **Rejected record** `<cache>/rejected/<ULID>.json` (600, dir 700): `{op, key, code, line?}`; `line` only with no secret, path or username hit, each `@\S+` replaced by `@<file>`; `key` = `keyLabel` (`^(?:[A-Za-z]{1,10}-[0-9]{1,6}|spec-[0-9]{4})$`, else `?`, none `-`), then `scanPaths` (hit → `?`).
- **Queue** `<cache>/queue/<NNNNNN>.json`: fields unchanged; age = MAC-covered `at` (ISO 8601 UTC); cap 1,000 → `ERR queue_full`.
- **Quarantine** `<cache>/quarantine/<ULID>.json`: the invalid file renamed, bytes unchanged; age = ULID time.
- **Summary** `<cache>/rejected-summary.log` (600; outside `rejected/`, not counted): `<YYYY-MM-DDTHH:MM:SSZ> <op> <key> <code> <rejected|quarantine>`, date = ULID time UTC; 1,000 lines, oldest dropped. `hook.log`: labels; a field hitting `scanPaths` → `<path>`; prune keeps the newest 2,000 lines.
- **`node harness/bin/tt.js prune [--quarantine-clear]`** (`LOCAL_CMDS`, hook `DENY`): steps: (1) list names once; (2) invalid queue → quarantine + rejected record; (3) quarantine ≥ 30 days; (4) rejected ≥ 30 days, then oldest to ≤ 200; (5) records hitting `scanPaths`: drop `line`, `key` → `?`; (6) trim summary and `hook.log`. Age by ULID time, a future time counts as now. Per file: summary line, then unlink. Out: `prune rejected=<n> quarantined=<n> expired=<n> sanitized=<n>`. Exit 0; 1 `ERR prune_io <step>` (stops; a crash leaves at most one duplicate summary line); 2 other args. `--quarantine-clear` needs `FL.confirmTty`.
- **Lock:** `queueAdd`, `flush` (per entry, so `queueAdd` waits one send at most) and `prune` (per run) share the cache lock (`withLock`, 5 s), never nested; timeout → exit 1 `ERR maintenance lock-timeout`, nothing changed. Rejected records take no lock, only new names.
- **Drain** `tt flush` (hook `DENY`, `ops-steward`), per entry: MAC, role, `scanSecrets`, `scanPaths` on args; a hit stays queued, unsent, counted in `warn: queue_rejected <n>` (prune quarantines it); ack = adapter `write` returned without throw → unlink; a throw keeps it, `Unreachable` ends the run; a crash before unlink resends with the same `idem`.
- **Digest** (`tt digest`, ≤ 6 lines): `rejected` = files in `rejected/` + invalid queue entries; `warn: rejected_over_cap` when `rejected/` holds > 200; `warn: queue_stale <n>`, valid entries with `at` ≥ 7 days; `warn: queue_quarantined <n>`, files in `quarantine/`; `warn: queue_full` at 1,000. Up to 5 `warn:` lines fill the 6 lines; tool-watch then gets n=0 (`session-start.js:39`), so `warn:` lines take priority.
- **Reconcile trigger** (`.claude/rules/desk.md`, Digest bullet): the main session spawns `ops-steward` when the digest shows `rejected` > 0, `queue` > 0 or a `warn:` line; it runs `tt flush`, then `tt prune`.

### 7.3 Freeze pointer
Line 1: `<!-- frozen: spec 0017; live record: desk; body-sha256 <64 lowercase hex> -->`, hash of all bytes after line 1's `\n` (`tail -n +2 <file> | shasum -a 256`). Files: `STATE.md`, `docs/ACIK-ISLER.md`; `docs/KARARLAR.md` only if this repo's backend is `tabtab`.

### 7.4 References grep
`grep -nE 'STATE\.md|KARARLAR|-teslim\.md' .claude/agents/delivery-manager.md .claude/skills/{delivery-management,business-analysis,devops-sre,dotnet-engineering,flutter-engineering,internal-audit,react-engineering,rn-engineering,swift-engineering}/SKILL.md harness/loop.js harness/bin/company-run.sh | grep -vE 'no desk config|backend is .?tabtab|masa yapılandırması yoksa|^[^:]+:[0-9]+:> '` prints nothing (`> ` = quoted history).

## 8. Threat model and security
Sensitive area: none new (extends the 0016 floor; protects host layout and account name).
- **T-1 hostile repo vs user-scope hook:** planted code via relative path, `PATH`, `NODE_OPTIONS`, `node_modules`, git config. Mitigation: §7.2 detector; AC-5. Residual: it runs what the agency main worktree has checked out; exempt tool-watch inherits `PATH` (notes §G).
- **T-2 settings damage:** refuse malformed/symlink, backup, atomic rename, suffix-match uninstall (AC-4).
- **T-3 prune as deletion primitive:** no file-selecting arg, closed names, lstat, unreachable from DESK (AC-13).
- **T-4 queue flood:** cap; refusal deletes nothing (AC-11).
- **T-5 leak to TabTab or records:** `scanPaths` at hook, `tt`, flush (AC-11, 14, 15); quarantine bytes: 600, under the agent deny on `~/.cache/agency/**`.
- **T-6 migration text:** passes the secret and path floors.
- **T-7 bootstrap line:** no more than the gate; with no `specs/` the text is the only control.
- **T-8 md freeze:** stops accidents only; `main`'s line 1 anchors it (AC-2).
- **Residual → `harness/README.md` Bilinen boşluklar:** paths split across lines or args; relative layout (`Users/x`); unlisted one-segment roots; generic usernames.

## 9. Test and evidence plan
| Criterion | Test | Layer | Profile |
|---|---|---|---|
| AC-1 | inventory vs `tt export`; `git diff` | integration (QA) | full |
| AC-2, 3, 7, 8 | `harness/test/lint-rules.sh` (added cases), §7.4 grep | unit | fast |
| AC-4, 5, 6, 9 | `fixtures/desk/rollout.test.js` (temp home, canary, 20-run timing) | integration | full |
| AC-10..13, 15 | `fixtures/desk/retention.test.js` (fake clock, fs-wrapper, `fake-tabtab`) | unit + integration | fast |
| AC-14 | `fixtures/desk/paths.test.js` | unit | fast |

New test files join `harness/test/desk.sh` by added lines only. Evidence: `docs/kanit/0017-qa.md`, `-appsec.md`, `-footprint.md`.

## 10. Deployment and disaster recovery
CEO's machine only. PR 1: P-1..P-4 → `dev` → gates → `test` → `main` (exception 1) → CEO runs `sh harness/bin/install-global.sh`. PR 2 after pilot evidence: P-5a, P-5b, `qa-engineer` on its head, the CEO merges it into `main`; the spec moves to `specs/done/` after that merge.

**CEO step after install (this repo):** the `hooks.SessionStart` entry in `.claude/settings.json` whose command is `node "$CLAUDE_PROJECT_DIR/harness/session-start.js"` (AC-6 does not match it). The CEO deletes that block by hand (after: key absent); until then the digest and tool-watch print twice. No agent writes that file. P-6 records the digest line count after the step.

| Undo | Command |
|---|---|
| user hook, links | `sh harness/bin/install-global.sh --uninstall` |
| project links | `sh harness/bin/install-project.sh --unlink <dir>` |
| project-scope detector | `git revert <0017 merge>`, then `sh harness/bin/install-project.sh <dir>` |
| freeze | `git revert <freeze commit>` |
| settings | `cp settings.json.agency-bak-<UTC> settings.json` |
| migration | `ops-steward`: `withdraw_question` / `update_issue` closed, per inventory row; md unchanged |
Monitoring: digest `warn:` lines.

## 11. Legal and compliance
- [x] Personal data: username and home layout stay off the backend (REQ-14).
- [x] Licences: no dependency.

## 12. Task list (atomic)
See Work packets.

## Work packets
| Task | Read (sections / AC ids) | Files touched | Unit |
|---|---|---|---|
| P-1 [none] | §7.2 scanPaths; AC-14 | `harness/desk-floor.js`, `harness/test/fixtures/desk/paths.test.js`, `harness/test/desk.sh` | polyglot-engineer |
| P-2 [P-1] | §7.2 precedence to reconcile; AC-10..13, 15 | `harness/desk-hook.js`, `harness/bin/tt.js`, `harness/bin/desk/common.js`, `harness/test/fixtures/desk/retention.test.js`, `harness/test/fixtures/desk/hook.test.js`, `harness/test/desk.sh`, `.claude/agents/ops-steward.md`, `.claude/skills/ops-stewardship/SKILL.md`, `.claude/rules/desk.md` | polyglot-engineer |
| P-3 [P-2] | §7.2 entry, detector, core set; §8 T-1, T-2; §10; AC-4..6, 9 (adds `--home <dir>` to `footprint.js`) | `harness/bin/install-global.sh`, `harness/bin/install-project.sh`, `harness/session-start.js`, `harness/bin/desk/common.js`, `harness/bin/footprint.js`, `harness/test/fixtures/desk/rollout.test.js`, `harness/test/fixtures/desk/settings.test.js`, `harness/test/desk.sh` | polyglot-engineer |
| P-4 [P-3] | §7.1, §7.3, §7.4, §8 residual; AC-2, 3, 7, 8 | `harness/bin/lint.js`, `harness/test/lint-rules.sh`, `CLAUDE.md`, `.claude/rules/questions-bookstack.md`, `harness/loop.js`, `harness/bin/company-run.sh`, `harness/README.md`, `.claude/agents/delivery-manager.md`, the 9 `SKILL.md` of §7.4 | polyglot-engineer |
| P-5a [P-4 on main, pilot evidence] | REQ-1; AC-1 | `docs/desk/drafts/0017-migration.md`, desk via `tt` | ops-steward |
| P-5b [P-5a] | §7.3; AC-2 | `STATE.md`, `docs/ACIK-ISLER.md`, `docs/KARARLAR.md` (tabtab only) | polyglot-engineer |
| P-6 [P-3] | AC-9 | `docs/kanit/0017-footprint.md` | qa-engineer |
Enforcement and protected files: main checkout, one packet after another (G-14).

## 13. Out of scope
§1 Not done; Summary Not changed; freezing other projects.

## 14. Open questions and Spec critic findings
None open. Folds: notes §D.

---
## Signature record (CEO only)
Approved by / on:

## Assumptions (for the end-of-job report)
- Type 3: limits, core set, username and root lists are unmeasured; pilot contradiction → delta plan. Rulings: notes §G.
- Type 3: `rollout.test.js` runs in the full check only.
- Type 1: P-5 after 0016 pilot evidence, PR 2 (§10).
