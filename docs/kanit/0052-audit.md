Spec: 0052
Gate: internal-auditor
Round: 1
Head: 4df00de79a0234d8ff04c540e52c0652f52f275a
Verdict: pass
Open findings: 4
Result: CLEAN (2 LOW deferred, 2 INFO; no fix commit needed)

Paths below are relative to `<scratch>/qa0052`.

| AC / threat area | Evidence | Status |
|---|---|---|
| AC-1, AC-3 to AC-7, AC-9 | Cases per criterion in `harness/test/tools.sh`, traced to the code of both scripts, both read in full; suite run by me | proven |
| AC-2 (sampled, `affected-dotnet.js`) | `document()` matches 7.1 step 3; the cases for docs only, `specs/x.json` and `.md` inside a project are green | proven |
| AC-8 (sampled, `graph-digest.js`) | Link filter, allowlist, 60 cut, 1,536 cap and absolute label match 7.2; cases green | proven (see A-2) |
| AC-10 (sampled, rule text) | Both 7.3 lines present, `Known blocker` 0 (`grep -c` of the three patterns gives 2); numstat 2/1; 14,976 to 14,965 bytes; `index-budget` ok; `UNLOCK_CALLERS` at `harness/policy.js:417` matches the sentence | proven |
| AC-11, AC-12 | Diff read; numstat 5/1 and 1/1 | proven |
| AC-13 | Under `harness/test/` only `tools.sh`, 190/1; the deleted line is the line 2 header comment; new cases only appended. No test weakened (rule 7) | proven |
| AC-14 | CI run 51818354718, head 102da84, success, `CHECK GREEN (full)`; `102da84..4df00de` adds only `0052-qa.md` and `0052-folds.md`; `site-data.js --check` on 4df00de: `site map data is current` | proven |
| Signature | `approval.js verify`, run from the worktree: `APPROVED` | ok |
| Scope, modes, deletes | All modes 100644. Delivered files are the six in `Unlocks:`. No real delete (0051 move, A-4). No new dependency. Base matches `plans/0052-plan.md` | ok |
| Security lens | git by argument array, no shell; `lstat` and size caps; `unlink` then `wx`; fixed error phrases; no home path or user name in the committed files I grepped | ok |
| Gate rounds and folds | QA two rounds (fail, then pass); `spec-critic` two, `appsec` one before signature. Folds only add, nothing loosened, no HIGH+ or MEDIUM open | ok |

| Id | Severity | file:line | Finding | Action |
|---|---|---|---|---|
| A-1 | LOW | `harness/bin/affected-dotnet.js:78`; `docs/kanit/0052-folds.md:19,25` | A symlinked directory in one project that points into another gives a smaller selection, against the intent of REQ-2. QA gave it no severity and the folds count "Open LOWs are 0". I rate it LOW. Triage: defer (real, iteration only; delivery runs everything) | Already recorded as accepted residual; count it as LOW. No code change |
| A-2 | LOW | `harness/bin/graph-digest.js:36`; `docs/kanit/0052-folds.md:21` | A `file:///...` `source_file` is not treated as absolute, so up to 60 characters of it, possibly the home folder name, would reach `hot-digest.md` and a reader agent. Confirmed by reading the regex, not run. The probe shows graphify writing relative paths; the file stays in the git-ignored graph folder. I rate it LOW. Triage: defer | Same as A-1. Fix it the next time this script is opened |
| A-3 | INFO | `harness/bin/affected-dotnet.js` (`raw.includes` guard) | QA R2-1: the CDATA / `<?` guard has no case of its own. Triage: noise for this delivery; it only adds `ALL:` | None |
| A-4 | INFO | `specs/done/0051-harness-open-items.md` (commit de77e8b) | The finished spec 0051 is moved to `done/` on this branch, outside the 0052 packets (identical content). Triage: noise (housekeeping) | Name it in the PR body |

Process (not a finding): the two refused inline script edits redone with the Edit tool are acceptable. The Edit tool is the normal path, it is checked file by file against the signed `Unlocks:`, and every delivered file is inside them. So the refusal was of the command form, not of the change. I did not see the refusal text; my judgement rests on your brief and `docs/kanit/0052-qa.md`. It would differ if a refusal had named a file outside `Unlocks:`.

For the merge (CEO, `CLAUDE.md` rule 4): neither exception applies. This is a Lane 2 change under `harness/`, with a changed line in `harness/test/`. The merge note must name `harness/bin/affected-dotnet.js`, `harness/bin/graph-digest.js` and `harness/test/tools.sh`. `origin/dev` is 2 docs commits ahead of this head.

Scorecard:
- Spec revisions: 2 pre-signature gate rounds plus rehearsal folds; 0 after signature.
- Fix rounds: 1 (limit 2).
- Findings, code review: QA round 1 had 4 LOW plus 1 fixed spec note, all real and fixed; round 2 had 1 INFO. Audit: 2 LOW deferred, 2 INFO noise, 0 to fix.
- Regressions: none seen. Escaped defects: not known yet. Tokens used: not available to this unit.

Resource notes: no unused dependency. `tools.sh` grew from 26 to 121 cases.

Test evidence: `sh harness/test/tools.sh` at 4df00de, exit 0, `TOOLS TESTS GREEN: 121 passed, 0 failed`, no FAIL or SKIP line. Log: `<scratch>/audit52/tools.log`. `node harness/bin/lint.js`: `LINT GREEN: 103 ok, 0 failed` (1 WARN, `fixture-sanitized harness/test/fixtures/pretooluse-main.json is missing`, not from this delivery). CI SKIP lines (Linux, macOS-only features): CB-8 hook log lines, CB-10 commit/merge log lines, CB-10 status stale after edit.

My own slips, neither a guard refusal: a first `tools.sh` start failed because the log folder did not exist (I created it); a first `verify` run from the wrong directory said `no approval record`. The loop hook gave its 80% budget warning at call 32 of 40 and did not run one read, which I then replaced with a narrower one.

## Not run / not proven
- `harness/bin/check` locally: not run; AC-14 rests on the CI run.
- Break-the-code probes on copies: not repeated by me (they need file writes); they rest on the QA table.
- Real .NET repository and real `graphify` graph: not run; `dotnet test` on a printed library project stays unverified (no SDK).
