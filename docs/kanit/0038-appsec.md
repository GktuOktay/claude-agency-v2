# AppSec report: spec 0038 | Round 1

- Spec: 0038 (budget brake, model floor, usage report; Lane 3)
- Gate: appsec (B, code review)
- Round: 1
- Head: 6c95565 (0038 code diff fdba4ef..4395e7e. The merge commit 6c95565 does not change `harness/loop.js`, `harness/bin/usage-report.js`, `harness/agency-floor.js` or `harness/test/`; `git diff --stat 4395e7e 6c95565` printed nothing.)
- Verdict: PASS. No CRITICAL or HIGH finding, so no CEO stop is needed.
- Open findings: 5 (CRITICAL 0 · HIGH 0 · MEDIUM 0 · LOW 1 · INFO 4). None is accepted as residual. This delivery changes files under `harness/`, so every LOW and INFO here counts as open for exception 1. Before an automatic merge, fold them or record them, or send the merge to the CEO.

Stop: B (code) | Base: fdba4ef | Head: 6c95565
Summary: CRITICAL 0 · HIGH 0 · MEDIUM 0 · LOW 1 · INFO 4

Suites run on `<scratchpad>/w38` at head 6c95565:
- `node harness/test/fixtures/loop/budget.test.js`: tests 15, pass 15, fail 0.
- `node harness/test/fixtures/loop/usage.test.js`: tests 5, pass 5, fail 0.
- `sh harness/test/loop.sh`: `LOOP GUARD TESTS GREEN: 18 passed, 0 failed`. The run also printed a SyntaxError from an older test line; see S-04.

## Findings

### S-01 [LOW] The check that blocks edits to brake state files is case-sensitive, so a case-variant path gets past it on macOS (case-insensitive APFS) and can reset the counter | harness/loop.js:202
- What: the edit refusal only fires when `path.dirname(target) === sd && /^company-/.test(path.basename(target))`. `realResolve()` (loop.js:158) keeps the case the caller gives, and the regex is case-sensitive. On the default macOS volume, `COMPANY-budget-<sid>-<aid>.cnt` and `company-budget-<sid>-<aid>.cnt` are the same file.
- Evidence (scratch state dir `<scratchpad>/as38/st`, `COMPANY_LOOP_DIR` set to it, hook run with a payload on stdin):
  - Write to `.../company-budget-s1-a1.cnt`: exit 2, `BLOCKED by company brake: the brake state files are not editable.`
  - Write to `.../COMPANY-budget-s1-a1.cnt`: exit 0. The call was counted as an ordinary call; `.cnt` went from 1 to 2 bytes.
  - `ls -la .../COMPANY-budget-s1-a1.cnt .../Company-Budget-S1-A1.CNT` lists both names as the same 2-byte, mode-600 file.
  - `budget.test.js` has no case-variant test.
- Exploit: an agent `Read`s the case-variant counter path, then `Write`s it with empty content. The count drops to 0 and the brake starts over. The same works on `.warn`, `.sav` and the repeat-guard file `company-loop-<sid>.json`. The `.lim` file cannot raise the limit, because `readLimit` caps it at 20..120.
- Who it matters for: agents with Bash can already reset state; section 8 and the README list that as a known limit. This bypass is new for the 10 units that have Write/Edit but no Bash: architecture-board, business-analyst, marketing, product-designer, product-manager, scout, software-architect, talent-capacity, tech-comms, ux-writer. scout and product-manager also read web content, which is a prompt-injection path.
- Exploitability conditions: the agent must learn its session and agent id (for example with Glob on the temp dir); the host permission layer must let a file-tool Write outside the workspace through in auto mode (`policy.js:519` returns `none` for row 7 on the host, so Claude Code's own permission decides; not verified).
- Impact: the cost brake can be defeated. No data or privilege impact. This breaks the last sentence of AC-3 ("an edit of a brake state file is refused at any count") on case-insensitive volumes.
- Severity: LOW.
- Recommendation: compare without case on darwin and win32 (lower-case both the dirname and the basename before comparing), or, when the target exists, compare its `dev`/`ino` with each state file's. Add one test per class to `budget.test.js`: upper-case basename, upper-case directory part, mixed case.

### S-02 [INFO] Code edits in a git worktree under the scratchpad count as uncounted "save" calls | harness/loop.js:211
- Evidence: a payload with `scratchpad_dir` = `<scratchpad>/as38` and an `Edit` of `<scratchpad>/as38/w/src/app.js` exited 0, and `.cnt` stayed at 2 bytes.
- Why it matters: in this delivery the worktree itself lives under the scratchpad (`<scratchpad>/w38`). An engineer working in such a worktree makes unlimited code edits under the limit and 30 instead of 10 above it. Reads and Bash are still counted, so the brake still stops the run. This matches spec section 7.1 ("any file under the payload's scratchpad_dir").
- Not verified: whether the real host PreToolUse payload has a `scratchpad_dir` field.
- Recommendation: leave paths inside a git worktree (a `.git` entry in an ancestor below `scratchpad_dir`) out of the save set, or add this to the README "Sınırlar" line.

### S-03 [INFO] An empty, non-numeric or negative `COMPANY_LOOP_MAX` also turns off the whole hook, model floor included | harness/loop.js:21, :247
- Evidence: `printf '{"session_id":"s2","tool_name":"Agent","tool_input":{"subagent_type":"appsec","model":"haiku","prompt":"p"}}' | COMPANY_LOOP_MAX= node harness/loop.js` exited 0. With the default setting the same payload exits 2 (AC-7).
- REQ-4 and section 7.1 name only `COMPANY_LOOP_MAX=0`. The parsing (`!(MAX > 0)`) is older code, but it now also covers the floor and the brake.
- Host environment only; an agent cannot set the hook's environment, and `.claude/settings.json` (`env`) is protected.
- Recommendation: turn the hook off only for exactly `"0"`; treat any other invalid value as the default 5 for the repeat guard and keep the floor and brake on.

### S-04 [INFO] An older `loop.sh` case passes without testing anything | harness/test/loop.sh:26
- Evidence: the run prints `SyntaxError: missing ) after argument list` twice. The braces in the nested `sh -c` string get expanded, the inner `node -e` fails, and loop.js receives empty stdin, so it exits 0 for an unrelated reason.
- The line has not changed since fdba4ef, so it is not a 0038 defect. The behaviour is covered by the AC-5 "unwritable state directory" case in `budget.test.js`, which passes.
- Changing any line under `harness/test/` sends the PR to the CEO (rule 4), so fix it under its own spec.

### S-05 [INFO] `usage-report.js` follows a symlinked `subagents` directory | harness/bin/usage-report.js:47-55
- Evidence (code reading, not run): `take()` calls `fs.readdirSync(sub)` on `<dir>/subagents` and `<session>/subagents` without an `lstat`. Only the session directory and each transcript file are checked for symlinks. Section 7.2 says "symlinks are skipped".
- Output is still counts and filtered names only, so nothing is disclosed.
- Recommendation: `lstat` the `subagents` directory and skip it if it is a symlink.

## Reviewed with no finding
- Floor: runs before the repeat guard and the budget, each step in its own `try`; trims and lower-cases the unit name; `hasOwnProperty` on a frozen `MODEL_RANK` rejects `__proto__` and `constructor`; unknown models are refused; `Agent` and `Task` are both covered; all six verifying units have `model: sonnet` in their frontmatter.
- Main-session lockout: the budget step returns early without an `agent_id`; the floor refuses only a gate unit with a model below `sonnet`.
- Brief spoofing: the limit is read once from the first user record of the host transcript and cached in `.lim` (range 20..120); `transcript_path` and `agent_id` come from the host; `agent_id` is cleaned to `[\w-]`; the file is opened with `O_NOFOLLOW|O_NONBLOCK`, must be a regular file, at most 256 KB read. Text pasted after the brief line can still change the limit, but only up to 120 (accepted in section 8).
- State files: mode 600, `O_NOFOLLOW`, non-regular file fails open; append-only counter; warning marker `wx`; parallel overrun listed in the README; per-user `os.tmpdir()` on macOS.
- Fail open: unparsable JSON, a `null` event and state errors all exit 0 (AC-5 tests pass).
- `usage-report.js`: prints only counts with filtered names, models and job; error path prints only `e.code`; no absolute path, prompt, description text or user name in output; writes nothing; no network or child process; strict `--until`; linear-time anchored regex.
- Secrets: added lines contain no key, token, private-key, home-path or user-name pattern; fixtures use a removed `mkdtemp` directory.
- Diff modes: no `120000`/`160000`, no `.github/workflows/` or `approvals/` path.

## Not scanned
- Dependency audit: not applicable (Node built-ins only).
- DAST and container image scan: not run (no service).
- Real host payload fields (`scratchpad_dir`; no `agent_id` for the main session): not verified beyond the live probe record in `docs/kanit/0038-measure.md`.
- Whether auto-mode permission lets a file-tool Write reach the temp dir (S-01's exploitability): not verified.
- Repo history secret scan: limited to the 0038 range.
