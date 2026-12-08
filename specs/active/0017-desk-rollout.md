# Spec 0017 — Desk rollout

- Status: Awaiting approval
- Tier: full · Lane 3.
- Source: CEO Q-1, Q-2 (2026-12-05); notes: `docs/kanit/0017-notes.md`
- Previous spec: 0016 (`specs/done/0016-desk-bridge.md`)
- Self-critique: done
- Unlocks: `.github/workflows/check.yml`, `CLAUDE.md`, `harness/desk-floor.js`, `harness/desk-hook.js`, `harness/session-start.js`, `harness/loop.js`, `harness/bin/company-run.sh`, `harness/bin/install-global.sh`, `harness/bin/install-project.sh`, `harness/bin/lint.js`, `harness/bin/tt.js`, `harness/bin/desk/common.js`, `harness/bin/desk/tabtab.js`, `harness/bin/footprint.js`, `harness/README.md`, `harness/test/desk.sh`, `harness/test/lint-rules.sh`, `harness/test/fixtures/desk/paths.test.js`, `harness/test/fixtures/desk/retention.test.js`, `harness/test/fixtures/desk/rollout.test.js`, `harness/test/fixtures/desk/hook.test.js`, `harness/test/fixtures/desk/settings.test.js`, `harness/test/fixtures/desk/tt-read.test.js`, `.claude/rules/desk.md`, `.claude/skills/delivery-management/SKILL.md`, `.claude/skills/business-analysis/SKILL.md`, `.claude/skills/devops-sre/SKILL.md`, `.claude/skills/dotnet-engineering/SKILL.md`, `.claude/skills/flutter-engineering/SKILL.md`, `.claude/skills/internal-audit/SKILL.md`, `.claude/skills/react-engineering/SKILL.md`, `.claude/skills/rn-engineering/SKILL.md`, `.claude/skills/swift-engineering/SKILL.md`, `.claude/rules/questions-bookstack.md`, `.claude/agents/ops-steward.md`, `.claude/agents/delivery-manager.md`, `.claude/skills/ops-stewardship/SKILL.md`

## Summary
- **Change:** REQ-1 to 15 (§3): desk is the live record, per-user detector, bounded path-free cache.
- **Not changed:** signing, envelope, `harness/desk-policy.json`, the pinned `1. ` line, md history.
- **Preconditions:** PR 2 head carries a tracked, valid `.agency/project.yml`; before P-5a the CEO binds TabTab, QA checks `tt doctor` (Folds SC-D5-2, F-1).
- **Delivery:** 8 packets, sequential (G-14); PR 2: §10. **Risk:** the user-scope hook runs in every repo (T-1).

## 1. Intent
CEO (0016 Q-3, Q-11; 2026-12-05): the desk is the live record, md history stays, the detector works in every project. Success: the digest is the only status read at session start, md counts equal desk counts, the cache is bounded and path-free. Not done: deleting md history or `questions-bookstack.md`, `tt migrate`, TabTab changes.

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
- [ ] AC-1 — `docs/desk/drafts/0017-migration.md` lists each item line (`- `, `N. `, table row) of `STATE.md` `## Next to sign`, `## Follow-ups`, `docs/ACIK-ISLER.md` sections A, B, B2, E, with `file:line` (P-5a commit) and `open|done` (done if it holds `~~`, `[x]`, `✅`, or the whole word `Yapıldı` or `tamam`, any case); `open` rows = non-archived AGNCY issues whose body is `src: <file>:<line>` (Folds SC-N1, SC-BA1..3), one-to-one (missing, extra, duplicate: fail), per `qa-engineer`'s `tt.js` reads (AC-16): `list_issues` pages to the last (keys = `total`), then `get_issue` per key, no `sc_truncated`; commands, counts, row↔key table in `docs/kanit/0017-ac1.md`; `git diff main -- STATE.md docs/ACIK-ISLER.md` has no `-` line.
- [ ] AC-2 — With the §7.3 pointer as line 1, lint passes; a byte added, removed or changed below it, a wrong hash, a malformed pointer, or line 1 differing from main's pointer line 1 → `md-freeze: <file>`; no pointer on either side: unchecked; CI fetches main; no main ref in CI: each tracked file fails.
- [ ] AC-3 — `CLAUDE.md` holds §7.1 (a)-(d) verbatim; the `1. ` line equals `RULE1`; lint `texts-0004` passes.
- [ ] AC-4 — Temp `CLAUDE_HOME`: install writes one entry with the §7.2 command; a second install leaves one; `settings.json.agency-bak-<UTC>` (600) exists before the write; malformed JSON, a non-object or a symlinked file → exit 1, bytes unchanged; `--uninstall` removes only the agency entry, the result JSON-equal to the pre-install file; install from a linked worktree writes the main worktree path.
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
- [ ] AC-15 — Hook + `fake-tabtab`: of 3 lines, line 2 with `/Users/x/y` is rejected `path_in_payload` (`{op,key,code}`, no `line`), lines 1 and 3 are sent, the hook emits the §7.2 hint (`systemMessage`); secret + path → `secret_in_payload`; `@<file>` content with a path is rejected and stored lines show `@<file>`; one read per `@` file and the argv sent equals the scanned buffer; `tt <op> /Users/x/y` → exit 1, queue unchanged; prune rewrites a planted record with a path (no `line`, key `?`), reports `sanitized=1`; `hook.log` passes `scanPaths`.
- [ ] AC-16 — Loopback stub, summary in `content[0].text`, records in `structuredContent`: each `tt` read prints `untrusted:summary=<s>`, then one escaped `untrusted:<path>=<value>` line per leaf (cut to 120; a `scanSecrets` hit → `<secret>`), at most 400, then `warn: sc_truncated <n>`; a `nextCursor` prints `next: <cursor>`, `--cursor <it>` gets that page; `get_issue <key>` sends only `{idOrKey}`, `list_issues` only `project`, `cursor`, `limit`; no token or URL printed; `create_issue` sends `main`'s request, after `validation_failed` only `{projectId, title, body, idempotencyKey}` (Fold S-03); other ops' requests and answers without `structuredContent` as on `main`; `init`, `doctor` byte-unchanged vs `main`. Detail: Folds S-01..07, SC-F1..4.

## 6. Architecture and technology decision
### How does the user-scope detector reach the desk without running the open repo's code?
Per §7.2 User entry and Detector (summary: notes §H). Diagram and alternatives: notes §F, §A. No new dependency.

## 7. Data and API contract
### 7.1 Exact texts
(a) Rule 6: `record it in \`docs/KARARLAR.md\`` → `record it in the decision log (TabTab decision records where the desk backend is \`tabtab\`, otherwise \`docs/KARARLAR.md\`; \`.claude/rules/desk.md\`)`.
(b) Uncertainty: `After signature they go to \`docs/kanit/<NNNN>-teslim.md\`, never into the signed spec.` → `After signature they go to the delivery record on the desk (\`create_delivery\`, \`update_delivery\`), or to \`docs/kanit/<NNNN>-teslim.md\` where the project has no desk config, never into the signed spec; evidence files a signed criterion names stay in git.`
(c) Stop and report: `Update \`STATE.md\` before stopping.` → `Before stopping, write the summary and task states to the desk (\`save_work_summary\`, \`update_issue\`); where the project has no desk config, update \`STATE.md\`.`
(d) New line under the `1. ` line: `   Bootstrap exception (spec 0016 AC-29): in a project with no signed spec, an agent may create only \`.agency/project.yml\`, once, when it does not exist in the tree or HEAD and its content passes the floor; every other file waits for a signed spec.`
(e) `questions-bookstack.md` line 3: `Superseded by \`.claude/rules/desk.md\` in a project with a valid \`.agency/project.yml\`; in force elsewhere. Deleted only when every active project has a desk config (spec 0017, CEO 2026-12-05).`
### 7.2 Contracts
- **User entry** in `$CLAUDE_HOME/settings.json` (`~/.claude`): `hooks.SessionStart[]` item `{hooks:[{type:"command",command:"/usr/bin/env -u NODE_OPTIONS -u NODE_PATH '<node>' '<main>/harness/session-start.js'"}]}`; `<node>` = `process.execPath` at install; `<main>` = parent of `git rev-parse --path-format=absolute --git-common-dir`; `<git>` = install-time `git`, in `<cacheRoot>/git-path` (600; none → `/usr/bin/git`); a `'`, `"`, `$`, backtick or newline in any → exit 1. Write: backup, 600 temp, rename. Uninstall: suffix `<main>/harness/session-start.js`.
- **Detector:** requires only its own directory and Node built-ins; each child (digest too) runs via `/usr/bin/env -i` with only `HOME`, `LANG`, `PATH=/usr/bin:/bin`, then `process.execPath`; git only as `<git> -c core.fsmonitor= -c core.hooksPath=/dev/null`, here and in `C.git`; repo files read as data with the 0016 size cap. Exempt: `toolWatchLines` (notes §H).
- **Core set:** agents `business-analyst`, `spec-critic`, `qa-engineer`, `appsec`, `internal-auditor`, `quality-office`, `delivery-manager`, `software-architect`, `ops-steward`; their front-matter `skills:`; all `.claude/rules/*.md`.
- **`scanPaths(text, {user, home}) -> string[]`** (`harness/desk-floor.js`): names `posix_path`, `file_url`, `home_tilde`, `home_var`, `windows_path`, `unc_path`, `username`, `base64:<name>`; never the match. Forms: raw and backslash-stripped text, each as `NFKC(pctdecode^k(s))` for k = 0, 1, 2, and base64 runs (as `scanSecrets`). POSIX: `/` at start or after a char outside `[A-Za-z0-9._~%+-]`, ≥2 segments, outside `https?://` URLs; one segment only from the closed list `/Users /home /root /private /tmp /var /Volumes /mnt /opt /etc /usr /Library /System /srv /run /proc /nix /snap`. Also `file:`, `~/`, `~name/`, `$HOME`, `${HOME}`, `%USERPROFILE%` (any case), `X:\`, `X:/`, `\\host`. Username: `os.userInfo().username` and `basename(os.homedir())`, whole word (neighbours outside `[A-Za-z0-9_.-]`), any case; path-only if under 3 chars or in `root admin dev runner user ubuntu ec2-user vagrant guest test node app`. An `@<path>` token is exempt; its content is scanned (hook and `tt`).
- **Hook precedence per line** (no line affects another): `too_many_lines` > `line_too_long` > `secret_in_payload` > `path_in_payload` > `username_in_payload` (raw and backslash-stripped line) > `bad_line` > `op_not_allowed` > reserved `bad_line` > `verdict_mismatch` > `at_path_*` > the three scans per arg after `@` expansion > value `bad_line`. Each `@` file is read once; that buffer is scanned and sent. Hint: `ERR path_in_payload use a project-relative path or @<file> in the scratchpad`.
- **`tt` writes** (CEO ops included): every arg, `--json-args` and `@` content scanned before send and `queueAdd`; hit → exit 1 `ERR path_in_payload` or `ERR username_in_payload`.
- **Rejected record** `<cache>/rejected/<ULID>.json` (600, dir 700): `{op, key, code, line?}`; `line` only with no secret, path or username hit, each `@\S+` replaced by `@<file>`; `key` = `keyLabel` (`^(?:[A-Za-z]{1,10}-[0-9]{1,6}|spec-[0-9]{4})$`, else `?`, none `-`), then `scanPaths` (hit → `?`).
- **Queue** `<cache>/queue/<NNNNNN>.json`: fields unchanged; age = MAC-covered `at` (ISO 8601 UTC); cap 1,000 → `ERR queue_full`.
- **Quarantine** `<cache>/quarantine/<ULID>.json`: the invalid file renamed, bytes unchanged; age = ULID time.
- **Summary** `<cache>/rejected-summary.log` (600; outside `rejected/`, not counted): `<YYYY-MM-DDTHH:MM:SSZ> <op> <key> <code> <rejected|quarantine>`, date = ULID time UTC; 1,000 lines, oldest dropped. `hook.log`: labels; a field hitting `scanPaths` → `<path>`; prune keeps the newest 2,000 lines.
- **`node harness/bin/tt.js prune [--quarantine-clear]`** (`LOCAL_CMDS`, hook `DENY`): steps: (1) list names once; (2) invalid queue → quarantine + rejected record; (3) quarantine ≥ 30 days; (4) rejected ≥ 30 days, then oldest to ≤ 200; (5) records hitting `scanPaths`: drop `line`, `key` → `?`; (6) trim summary and `hook.log`. ULID age; a future time = now. Per file: summary line, then unlink. Out: `prune rejected=<n> quarantined=<n> expired=<n> sanitized=<n>`. Exit 0; 1 `ERR prune_io <step>` (stops; a crash leaves at most one duplicate summary line); 2 other args. `--quarantine-clear` needs `FL.confirmTty`.
- **Lock:** `queueAdd`, `flush` (per entry, so `queueAdd` waits one send at most) and `prune` (per run) share the cache lock (`withLock`, 5 s), never nested; timeout → exit 1 `ERR maintenance lock-timeout`, nothing changed. Rejected records take no lock, only new names.
- **Drain** `tt flush` (hook `DENY`, `ops-steward`), per entry: MAC, role, `scanSecrets`, `scanPaths` on args; a hit stays queued, unsent, counted in `warn: queue_rejected <n>` (prune quarantines it); ack = adapter `write` returned without throw → unlink; a throw keeps it, `Unreachable` ends the run; a crash before unlink resends with the same `idem`.
- **Digest** (`tt digest`, ≤ 6 lines): `rejected` = files in `rejected/` + invalid queue entries; `warn: rejected_over_cap` when `rejected/` holds > 200; `warn: queue_stale <n>`, valid entries with `at` ≥ 7 days; `warn: queue_quarantined <n>`, files in `quarantine/`; `warn: queue_full` at 1,000.
- **Reconcile trigger:** `.claude/rules/desk.md` Digest bullet as delivered (P-2; notes §H).

### 7.3 Freeze pointer
Line 1: `<!-- frozen: spec 0017; live record: desk; body-sha256 <64 lowercase hex> -->`, hash of all bytes after line 1's `\n` (`tail -n +2 <file> | shasum -a 256`). Files: `STATE.md`, `docs/ACIK-ISLER.md`; `docs/KARARLAR.md` only if this repo's backend is `tabtab`.

### 7.4 References grep
`grep -nE 'STATE\.md|KARARLAR|-teslim\.md' .claude/agents/delivery-manager.md .claude/skills/{delivery-management,business-analysis,devops-sre,dotnet-engineering,flutter-engineering,internal-audit,react-engineering,rn-engineering,swift-engineering}/SKILL.md harness/loop.js harness/bin/company-run.sh | grep -vE 'no desk config|backend is .?tabtab|masa yapılandırması yoksa|^[^:]+:[0-9]+:> '` prints nothing (`> ` = quoted history).

## 8. Threat model and security
Sensitive area: none new.
- **T-1 hostile repo vs user-scope hook:** planted code via relative path, `PATH`, `NODE_OPTIONS`, `node_modules`, git config. Mitigation: §7.2 detector; AC-5. Residual: notes §G, §H.
- **T-2 settings damage:** refuse malformed/symlink, backup, atomic rename, suffix-match uninstall (AC-4).
- **T-3 prune as deletion primitive:** no file-selecting arg, closed names, lstat, unreachable from DESK (AC-13).
- **T-4 queue flood:** cap; refusal deletes nothing (AC-11).
- **T-5 leak to TabTab or records:** `scanPaths` at hook, `tt`, flush (AC-11, 14, 15); quarantine bytes: 600, under the agent deny on `~/.cache/agency/**`.
- **T-6 migration text:** passes the secret and path floors.
- **T-7 bootstrap line:** no more than the gate; with no `specs/` the text is the only control.
- **T-8 md freeze:** stops accidents only; `main`'s line 1 anchors it (AC-2).
- **T-9 adapter:** never prints the configured address or token; response values are data; `create_issue`: no new trust (same token, queue, MAC, scans) (AC-16). Residual: Folds S-07, S-09.
- **Residual:** `harness/README.md` Bilinen boşluklar.

## 9. Test and evidence plan
| Criterion | Test | Layer | Profile |
|---|---|---|---|
| AC-1 | inventory vs `tt.js` reads; `git diff` | integration (QA) | full |
| AC-2, 3, 7, 8 | `harness/test/lint-rules.sh` (added cases), §7.4 grep | unit | fast |
| AC-4, 5, 6, 9 | `fixtures/desk/rollout.test.js` | integration | full |
| AC-10..13, 15 | `fixtures/desk/retention.test.js` | unit + integration | fast |
| AC-14 | `fixtures/desk/paths.test.js` | unit | fast |
| AC-16 | `fixtures/desk/tt-read.test.js` | unit | fast |

New test files join `harness/test/desk.sh` by added lines only. Evidence: `docs/kanit/0017-qa.md`, `-appsec.md`, `-footprint.md`, `-ac1.md`.

## 10. Deployment and disaster recovery
CEO's machine only. PR 1 (P-1..P-4) merged (#70); the CEO runs `sh harness/bin/install-global.sh`. PR 2: P-0, P-5a, P-5b, P-6, the lane 3 chain on its head, the CEO merges it into `main`; the spec moves to `specs/done/` after that merge.

**CEO step after install (this repo):** notes §H; P-6 records the digest line count after it.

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
| P-3 [P-2] | §7.2 entry, detector, core set; §8 T-1, T-2; §10; AC-4..6, 9 | `harness/bin/install-global.sh`, `harness/bin/install-project.sh`, `harness/session-start.js`, `harness/bin/desk/common.js`, `harness/bin/footprint.js`, `harness/test/fixtures/desk/rollout.test.js`, `harness/test/fixtures/desk/settings.test.js`, `harness/test/desk.sh` | polyglot-engineer |
| P-4 [P-3] | §7.1, §7.3, §7.4, §8 residual; AC-2, 3, 7, 8 | `harness/bin/lint.js`, `harness/test/lint-rules.sh`, `.github/workflows/check.yml`, `CLAUDE.md`, `.claude/rules/questions-bookstack.md`, `harness/loop.js`, `harness/bin/company-run.sh`, `harness/README.md`, `.claude/agents/delivery-manager.md`, the 9 `SKILL.md` of §7.4 | polyglot-engineer |
| P-0 [none] | AC-16; Folds D7-4, S-*, SC-F*; test first | `harness/bin/desk/tabtab.js`, `harness/bin/desk/common.js`, `harness/test/fixtures/desk/tt-read.test.js`, `harness/test/desk.sh` | devops-sre |
| P-5a [P-0, P-4 on main] | REQ-1; AC-1; Folds SC-F6, S-08 | `docs/desk/drafts/0017-migration.md`, `.agency/project.yml`, desk via `tt` | ops-steward |
| P-5b [P-5a] | §7.3; AC-2 | `STATE.md`, `docs/ACIK-ISLER.md`, `docs/KARARLAR.md` (tabtab only) | polyglot-engineer |
| P-6 [P-3] | AC-9 | `docs/kanit/0017-footprint.md` | qa-engineer |
Protected files: main checkout, one after another (G-14).

## 13. Out of scope
§1 Not done; Summary Not changed; freezing other projects.

## 14. Open questions and Spec critic findings
None open. Folds: notes §D.

---
## Signature record (CEO only)
Approved by / on:

## Assumptions (for the end-of-job report)
- Type 3: limits, core set, username and root lists are unmeasured; Pilot B contradiction → new spec. Rulings: notes §G.
- Deltas 5-7 (CEO 2026-12-07, 08): `docs/kanit/0017-delta.md`; re-sign.
