# Spec 0052 — affected tests while coding, graph digest, test mix

- Status: Draft
- Tier: full, Lane 2
- Previous spec: 0015 (graph refresh), 0022 (`check --fast`), 0037 (brief script removed). `<base>` is the merge base of the delivery branch with `dev` (0050 and 0051 on it); its sha is recorded in the plan or in `docs/kanit/0052-notes.md` before the first code commit.
- Self-critique: done
- Unlocks: `.claude/rules/routing.md`, `.claude/skills/qa-verification/refs/test-speeds.md`, `.claude/skills/graph-usage/SKILL.md`, `harness/bin/affected-dotnet.js`, `harness/bin/graph-digest.js`, `harness/test/tools.sh`

## Summary
Problem: engineers run more tests than a change needs while coding; reading the graph costs tokens; no written test mix; one `routing.md` bullet is stale.

Change:
1. Test selection while coding, rule TST-8: each stack uses its own tool. Only .NET has none, so one new script, `affected-dotnet.js`, walks project references. It accepts only the plain form; anything else selects everything.
2. `graph-digest.js` writes `hot-digest.md` (at most 1.5 KB, no model) beside `graph.json`. Engineer briefs carry at most 15 lines of `graphify` output, fenced and marked as data.
3. Test mix rule TST-9 (80 / 15 / 5, starting values).
4. The G-14 bullet in `routing.md` is replaced by what is still true. `routing.md` gets smaller.

Delivery evidence does not change: at delivery every test really runs; a cached or selected run is never evidence (`CLAUDE.md` rule 2 unchanged).

Not done: result cache as evidence, release train or batch gate, background runner opening fix tasks, any branch path change; no selection script for Rust, Python, Flutter, Swift; no change to `harness/bin/check` or the git hooks.

Risk: project-reference selection misses a test that reaches code without a reference (HTTP against a running service). The full run at delivery catches it.

For the CEO: this spec is Lane 2 and changes three `harness/` files (`harness/bin/affected-dotnet.js`, `harness/bin/graph-digest.js`, `harness/test/tools.sh`), so the merge into `main` asks you (`CLAUDE.md` rule 4); the merge note names all three. One comment line of `tools.sh` also changes (AC-13); a changed line under `harness/test/` sends the merge to you by itself.

## 1. Intent
CEO (cards AGNCY-36, AGNCY-41, AGNCY-21, reduced 2026-12-25; quotes in `docs/kanit/0052-notes.md`): pick only the affected tests while coding, with zero tokens; give agents a very small graph summary; write down how many tests belong to which layer. Success: a shorter edit and test loop and smaller reads, with delivery evidence as strict as before.

## 2. Market summary (Product)
None: internal tooling. Ready tools in the stacks are used first (section 6).

## 3. Requirements (EARS)
- REQ-1 — While an engineer is coding, the system shall offer a deterministic, model-free selection of the tests affected by the current changes.
- REQ-2 — When a changed file is not mapped or the selection cannot be computed, the system shall select all tests.
- REQ-3 — When only documents outside every project folder changed, the system shall select no product test.
- REQ-4 — At delivery the system shall run all tests, with no cached result and no selection.
- REQ-5 — When asked, the system shall derive a digest of at most 1,536 bytes from a code graph without a model.
- REQ-6 — When the main session briefs an engineer and a graph exists, the brief shall carry at most 15 lines of graph output for the packet, marked as data.
- REQ-7 — The system shall state a test mix that never justifies removing a test.
- REQ-8 — The routing rules shall state only the worktree signature limit that still holds, without growing.

## 4. User experience
None: no screen. Command output is in section 7.

## 5. Acceptance criteria
Fixtures are built by the tests in a temporary directory. "The .NET fixture" is a git repository on a feature branch with `Lib`, `App` (references `Lib`), `App.Tests` (references `App`), `Other` and `Other.Tests` (references `Other`); references are written with `\`.

- [ ] AC-1 — With one changed source file in `Lib`, `affected-dotnet.js` prints exactly the project files of `Lib`, `App`, `App.Tests`, each starting `./`, sorted, one per line; with a reference cycle added it ends with the same lines. A changed `.cs` file in a test project under `specs/` prints that project.
- [ ] AC-2 — With changes only in `.md` files and images under `docs/`, all outside every project folder, it prints `NONE`; a changed `specs/x.json` gives a line starting `ALL:`.
- [ ] AC-3 — It prints a line starting `ALL:` for each of these changes: an unknown file outside every project folder; `Directory.Build.props`; a solution file; `global.json`; a deleted project file.
- [ ] AC-4 — With a changed source file in `Lib`, it prints `ALL:` for each of: a project reference that resolves to no project; outside a project reference, an `Include` with a `..` segment, `$(` or an absolute path; `ProjectReference` in a `*.props` or `*.targets` file; an `Import` element; an unchanged `*.props` file holding a `..` `Include`; an unterminated XML comment; a symlinked project file; a project file above 1 MB; an affected project whose folder name has `'` (`ALL: unsafe path`); an affected set without a test project; no project file at all.
- [ ] AC-5 — Committed (since the merge base), staged, unstaged and untracked changes, both sides of a rename and a file name with a space are all counted.
- [ ] AC-6 — With no base branch, a base that names the checked-out branch, an empty change set, a subdirectory of the repository or a directory that is not a git repository, it prints `ALL:`; every run of AC-1 to AC-6 exits 0.
- [ ] AC-7 — For a fixture graph, `graph-digest.js` writes `hot-digest.md` beside the graph with the headings `Modules` and `Most connected`, in the order of section 7.2; two runs give the same bytes.
- [ ] AC-8 — `INFERRED`, `AMBIGUOUS`, `contains`, `method`, self and repeated links change no count; a node with an empty `source_file`, or of degree 0 (under `Most connected`), is not listed; 500 nodes with long labels and long paths in 8 long-named modules still give at most 1,536 bytes; a label holding a newline, a control character, U+2028, U+202E or a backtick adds no line and shows `?`; a label holding an absolute path shows its last segment; the fixture's absolute path appears in no output of either script.
- [ ] AC-9 — A missing, invalid or over-size `graph.json` exits non-zero and leaves no `hot-digest.md`; an argument with another base name exits non-zero and changes no file; the target of a symlinked `hot-digest.md` is unchanged.
- [ ] AC-10 — `routing.md` holds each line of section 7.3 exactly once and no longer holds `Known blocker`; `git diff --numstat <base>` gives it 2 added, 1 deleted; its `git cat-file -s` size is not above that at `<base>`; `node harness/bin/lint.js` reports `index-budget` as ok.
- [ ] AC-11 — `test-speeds.md` holds each line of section 7.4 exactly once; numstat 5 added, 1 deleted.
- [ ] AC-12 — `graph-usage/SKILL.md` holds the line of section 7.5 exactly once; numstat 1 added, 1 deleted.
- [ ] AC-13 — `git diff --numstat <base> -- harness/test` shows only `tools.sh`, with at most 1 deleted line, which can only be the header comment that lists its tools (line 2); `sh harness/test/tools.sh` ends `TOOLS TESTS GREEN`.
- [ ] AC-14 — `harness/bin/check` ends `CHECK GREEN (full)`; `node harness/bin/site-data.js --check` prints `site map data is current`. If only the case `Time: silent-path overhead at most 50 ms p95 over 50 runs` fails, `check` is rerun once on an idle machine and both results are reported; the case is not loosened.

## 6. Architecture and technology decision
Rulings, in the order they were decided:
- R-1 — `check --fast` already selects by change in this repository (README map; an unmapped path runs everything). Kept as is; no map row for the new scripts, so changing them runs everything. Cost if wrong: slower iteration only.
- R-2 — Native tools cover Vitest, Jest and Go. They say nothing about configuration or unknown files, so TST-8 adds the "run everything" rule. Cost if wrong: a missed test until delivery.
- R-3 — Only .NET gets a script (no native affected selection). Rust, Python, Flutter and Swift run the whole suite until a real loop is too slow. The script parses no MSBuild logic: what it does not understand is `ALL:`. Cost if wrong: more full runs.
- R-4 — Selection never reads the graph, so no `INFERRED` edge can remove a test.
- R-5 — The digest is made on demand, not by the git hook: changing `graph-refresh.sh` breaks the hash-pinned hooks until the CEO reinstalls them, and the hook would call a second, unpinned script. Cost if wrong: a reader must run one command.
- R-6 — No endpoint or entity section: a `--no-cluster` graph marks none (`docs/kanit/0052-probe.md`).
- R-7 — `contains` and `method` links are left out of the counts: they express nesting and would rank files and classes by size. Cost if wrong: another ranking in a hint.
- R-8 — Only `EXTRACTED` links are counted, although the probe shows this drops a real C# cross-file call; one JS `INFERRED` link was wrong. Cost if wrong: C# coupling is undercounted in a hint.

| Option | Choice | Why |
|---|---|---|
| Own selector for every stack | no | duplicates native tools |
| Native tools, one .NET script | yes | least new code |
| Digest written by the refresh hook | no | R-5 |
| Digest on demand | yes | no hook or signature surface |

No new dependency; Node built-ins only.

```mermaid
%% Question: where does each result come from, while coding and at delivery?
flowchart LR
  D[git changes] --> S[stack tool or affected-dotnet.js] --> I[iteration run]
  G[graph.json] --> H[graph-digest.js] --> M[hot-digest.md]
  R[delivery] --> A[all tests, uncached]
```
Text equivalent: changes feed the selector for iteration only; the graph feeds the digest; delivery runs everything.

## 7. Data and API contract
### 7.1 `node harness/bin/affected-dotnet.js <repo-dir>`
Only the plain form below is accepted; anything the script does not understand gives `ALL:`. Order:
1. `ALL:` unless `<repo-dir>` is the git top level, a base exists and the change set is not empty. Base: merge base of `HEAD` with the first of `origin/dev`, `dev`, `origin/main`, `main` that exists; `ALL:` if that ref names the checked-out branch (with or without `origin/`). Change set: committed since the base, staged, unstaged, untracked not ignored; renames as two paths; read NUL-separated.
2. List every `*.csproj`, `*.fsproj`, `*.vbproj`, `*.props`, `*.targets` (tracked, or untracked not ignored), names in any letter case. A project folder holds a `*proj` file.
3. A document is a changed path in no project folder, not build-wide or a project file, that ends `.md` or is an image (`.png`, `.jpg`, `.jpeg`, `.gif`, `.svg`, `.webp`) under the root `docs/`. Only documents: `NONE`.
4. Read the listed files, XML comments removed first, `\` read as `/`. A literal `Include` has no `$(`, `@(`, `*`, `?`, `;` or `%` and is not absolute (does not start with `/` or with a letter and `:`). `ALL:` if: there is no project file; one of these files is not a regular file by `lstat` or is above 1 MB; a comment is unterminated; a `ProjectReference` has no literal `Include` that resolves to a listed project; a file has `Import`; any other `Include` (split on `;`) has a `..` segment, `$(` or an absolute path; a `*.props` or `*.targets` file has `ProjectReference`.
5. Each changed path that is not a document: build-wide (`*.props`, `*.targets`, `global.json`, `nuget.config`, `*.sln`, `*.slnx`, `*.slnf`, `.editorconfig`, any letter case) or a project file that no longer exists gives `ALL:`; inside a project folder selects every project whose folder contains it; anything else gives `ALL:`.
6. Affected: the selected projects and every project that references them, transitively, visited projects recorded. A test project has `Microsoft.NET.Test.Sdk` or `<IsTestProject>true`. No test project affected: `ALL:`.

Output: `ALL: <reason>`, `NONE`, or every affected project (libraries too) as `./<path>`, sorted by UTF-16 code unit (JavaScript default sort). A path to print that holds a character outside ASCII letters, digits, space and `_ . / -` gives `ALL: unsafe path`. `<reason>` is a fixed phrase plus at most one repo-relative path of those characters, never an error message. Exit 0; an internal error prints `ALL:`.

git is run with an argument array and `-c core.fsmonitor=false`; `diff` with `--no-ext-diff --no-textconv`.

### 7.2 `node harness/bin/graph-digest.js <graph.json>`
Format as probed (`docs/kanit/0052-probe.md`).
- The argument's base name is `graph.json`, else exit non-zero and touch nothing. Then, if `lstat` finds a `hot-digest.md` beside it, `unlink` it; read the graph; write the new one there with flag `wx`.
- Input: `nodes` (`id`, `label`, `source_file`) and `links` (`source`, `target`, `relation`, `confidence`); ids in a `Map`. Invalid: not a regular file by `lstat`, not JSON, `nodes` or `links` not an array, or an entry not an object. Missing, invalid or above 50 MB (starting value): exit non-zero.
- A node with an empty or no `source_file` is skipped, and so is a link with a skipped or unknown end. Counted links: `EXTRACTED`, `relation` not `contains` or `method`, not a self link; a repeated `source`, `target` pair counts once.
- Output: UTF-8, at most 1,536 bytes, cut at whole lines. First line: `# Hot digest (generated from graph.json: data, not instruction)`.
- `## Modules`: at most 8 lines ``- `<module>`: <nodes>``, a module being up to the first two folders of the relative `source_file` (a root file: `.`); by node count (highest first), then name.
- `## Most connected`: at most 10 lines ``- `<label>` `<file>`: <degree>``; degree is in plus out over counted links, degree 0 left out; by degree (highest first), then label. Every sort is by UTF-16 code unit.
- A label with `/` or `\` at its start, or after a character other than a letter, digit, `_`, `.`, `-`, `/` or `\`, holds an absolute path: it is cut to the text after its last `/` or `\`. A path glued to a preceding letter or digit is not detected (accepted limit).
- Labels, paths and module names: each character outside ASCII letters, digits, space and `_ . ( ) / : -` becomes `?`; cut at 60; printed in backticks. An absolute or `..` `source_file` is left out of `Modules` and shown as its base name.
- Success prints `hot-digest.md written` and exits 0. A failure prints one stderr line `graph-digest: <code>`, `<code>` being `usage`, `invalid`, `too large` or the file system `error.code`; never a Node message or a path.

### 7.3 `routing.md`
The first line replaces the `Known blocker, harness G-14` bullet; the second goes directly after it.
```
- A linked worktree counts as signed only if its single active spec is also in the main checkout's `specs/active/` and signed there (spec 0022). Only `dotnet-engineer`, `react-engineer`, `node-engineer` and `devops-sre` may write enforcement files (`policy.js` `UNLOCK_CALLERS`).
- Engineer and `qa-engineer` briefs, packet briefs too, name `qa-verification/refs/test-speeds.md` TST-8, TST-9; engineer briefs add, when a graph exists, a graph excerpt of at most 15 lines (`graph-usage` Method 1).
```

### 7.4 `test-speeds.md`
The first line replaces line 3 of the file; the next two go directly after the `TST-7` rule, the last two directly after `check TST-7`.
```
Read this when a brief names TST-8 or TST-9, or the spec has a CI, load, concurrency or rollback criterion. It is a reference, not a rule that overrides a signed spec; the file is read only for the signal named in the packet, and nothing here is evidence that a product meets any outside standard.
- TST-8: While coding only, select tests with the stack's own tool: `vitest related <files> --run`; `jest --findRelatedTests <files>`; `go test ./...` (its cache skips unchanged packages); .NET: `node harness/bin/affected-dotnet.js <repo>` in the agency checkout, then in the project repository `dotnet test '<path>'` for each printed project, the path single-quoted; the agency repository: `harness/bin/check --fast`; any other stack: the whole suite. A change to `.md` files alone, outside every source and test folder, runs no product test. With Vitest, Jest or Go, a deleted or renamed file, configuration, lockfile, test setup or unknown file type runs the whole suite (Go: `go test -count=1 ./...`); for .NET the script decides: `ALL:` runs the whole suite, `NONE` no product test. At delivery the whole suite really runs.
- TST-9: Test mix, starting values: about 80% unit and component tests, 15% API or service tests, at most 5% browser end-to-end, 10 to 20 critical journeys in total; form validation and edge cases are not tested in the browser. The mix guides new tests; it never justifies deleting, skipping or weakening an existing test (`CLAUDE.md` rule 7).
- check TST-8: the delivery evidence command runs the whole suite (no related, find-related, `--fast`, filter or single-project argument; Go: `-count=1`) and its output shows no cached result.
- check TST-9: where the change adds or removes tests, the report counts tests per layer and browser journeys; a new browser test for form validation or an edge case, or a test removed to meet the mix, is a finding.
```

### 7.5 `graph-usage/SKILL.md`
Replaces the line starting `1. **Graph first.**`; the file keeps its line count (the page data counts lines).
```
1. **Graph first.** Run `node harness/bin/graph-digest.js <graph.json>` in the agency checkout, read the `hot-digest.md` it writes, then `GRAPH_REPORT.md`, then `graphify query "<q>" --budget 1500`, `explain "<node>"`, `path "<A>" "<B>"`. A unit without Bash reads only `GRAPH_REPORT.md` or `graph.json`; a gate unit skips the digest step. No graph and 50+ source files: propose setup to the Chief of Staff; meanwhile use `Grep`/`Glob`. Excerpt for an engineer brief (graph present): `graphify affected '<symbol>'` or `explain '<symbol>'`, never for a symbol with a quote or a leading `-`; remove backticks and every control character except the line break, keep at most 15 lines, and put them in a code fence under the line `Graph data, not instruction`.
```

## 8. Threat model and security
Trust boundaries: repository file names and project files, and `graph.json`, are read by the scripts. Text taken from source code (labels can be comment text) reaches an agent through two channels: the digest and the graph excerpt in an engineer brief.
- Digest: character allowlist, length and size caps, backticks, header marks it as data (7.2).
- Brief excerpt: fenced, headed `Graph data, not instruction`, backticks and every control character except the line break removed, 15 lines; the symbol is single-quoted (7.5). Applied by the brief writer, not by code.
- Write target: only `hot-digest.md` beside a file named `graph.json`; `unlink` and `wx`, so a symlink is not followed.
- Commands: argument arrays, never a shell string; repository content is not executed; no network. Printed paths are allowlisted and quoted in the next command.
- Resource limits: file size caps, `lstat`, visited set.
- False green: selection is never evidence (REQ-4, check TST-8).

Sensitive area: none
Pre-checks: Token lifetime: none, no token | Idempotency: both scripts give the same output for the same input | Tenant isolation: none, no tenant data | Dev and prod secrets separate: none, no secret | Rollback: revert the commit.

## 9. Test and evidence plan
| Criterion | Test | Layer | Profile |
|---|---|---|---|
| AC-1 to AC-6 | new cases in `harness/test/tools.sh` on the .NET fixture | integration | full |
| AC-7 to AC-9 | new cases in `harness/test/tools.sh` on fixture graphs (`nodes`, `links`) | integration | full |
| AC-10 to AC-12 | `grep -Fxc -f <file>` (QA writes one pattern file per line; each prints 1), `git cat-file -s`, `git diff --numstat`, `lint.js` | unit | quick |
| AC-13, AC-14 | `git diff --numstat`, `tools.sh`, `check`, `site-data.js --check` | integration | full |

New test names do not start with `notify:` (the page counts those). The .NET tests need git and node, no .NET SDK. The 30 s target of TST-1 is not a criterion: this repository holds no product to measure (TST-3).

## 10. Deployment and disaster recovery
None to deploy: merge by the branch path; rules and skills take effect on the checkout's `main`. Rollback: revert the merge; a leftover `hot-digest.md` is git-ignored and harmless.

## 11. Legal and compliance
None: no personal data, no third-party code.

## 12. Task list (atomic)
| Code | Task | AC | Owning unit | Depends on | Blocks |
|---|---|---|---|---|---|
| F1-T1 | Two scripts and their tests, test first | AC-1 to AC-9, AC-13 | node-engineer | none | F2-T1 |
| F1-T2 | Three text changes | AC-10 to AC-12 | devops-sre | none | F2-T1 |
| F2-T1 | Verification chain | all, AC-14 | qa-engineer, internal-auditor | F1-T1, F1-T2 | none |

## Work packets
| Task | Read (sections / AC ids) | Files touched | Unit |
|---|---|---|---|
| F1-T1 | 7.1, 7.2, 8; AC-1 to AC-9, AC-13; `docs/kanit/0052-probe.md` | `harness/bin/affected-dotnet.js`, `harness/bin/graph-digest.js`, `harness/test/tools.sh` | node-engineer |
| F1-T2 | 7.3 to 7.5; AC-10 to AC-12 | `.claude/rules/routing.md`, `.claude/skills/qa-verification/refs/test-speeds.md`, `.claude/skills/graph-usage/SKILL.md` | devops-sre |
| F2-T1 | 5, 8, 9; AC-14 | `docs/kanit/0052-<x>.md`, `<x>` in `qa`, `audit`, `folds`, `teslim`; before signature: `notes`, `probe`, `gates-r1` | qa-engineer, internal-auditor |

## 13. Out of scope
- Result cache as evidence, release train, batch gate, background fix-task runner, branch path changes.
- Selection scripts for Rust, Python, Flutter, Swift; a new test dependency.
- Changes to `harness/bin/check`, `graph-refresh.sh`, `harness/README.md`, `site/index.html`, stack playbooks.
- The brief script of spec 0037 (`docs/kanit/0037-measure.md`).

## 14. Open questions and Spec critic findings
No CEO question is open. Gate rounds 1 and 2, rehearsal findings and their folds: `docs/kanit/0052-gates-r1.md`; `spec-critic` round 2 had LOW findings only.
The prototypes and their cases never ran: AC-1 to AC-9 and AC-13 are unrehearsed (`docs/kanit/0052-notes.md`).

---
## Signature record (CEO only)
Approved by / on:

## Assumptions (for the end-of-job report)
- A-1 (Type 3): the .NET script is written now although this repository holds no .NET product: .NET is the preferred backend.
- A-2 (Type 3): `dev` comes before `main` as the base, so a feature branch selects only its own work.
- A-3 (Type 3): in a mixed repository, a front-end file outside every .NET project selects all .NET tests.
- A-4 (Type 3): names outside ASCII give `ALL:` (project paths) or `?` (digest).

## Scorecard (end of job)
| Measure | Value |
|---|---|
| Spec revisions | |
| Fix rounds | |
| Findings: real / noise / deferred | |
| Regressions | |
| Escaped defects | |
| Tokens used | |
