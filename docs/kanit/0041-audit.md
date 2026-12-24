# Spec 0041 - internal audit

# Spec 0041 - internal audit before delivery

findings[]: 5 new (CRITICAL 0, HIGH 0, MEDIUM 1, LOW 0, INFO 4). With the gate findings still open: 17.

```
Spec: 0041
Gate: internal-auditor
Round: 1
Head: 402a9dbb8ff051e66ed8fedd5543c71da61fe5c5
Verdict: pass
Open findings: 17
Result: FIX REQUIRED (documents only, no code commit)
```

- **Count:** 5 from this audit, 7 from AppSec (A41-07 to A41-13), and 5 from QA or preparation (PREP-1, PREP-2, Q41-4, Q41-6, Q41-7). Q41-9 and Q41-10 are the same as A41-08 and A41-11. Q41-8 is counted in IA41-1.
- **Code, rules, evals and catalog:** no fix needed.
- **Before `dev`:** a green full CI run. None exists on any head yet.
- **Before `main`:** IA41-1, AC-13, the AC-14 diff against `main`, and the CEO's decision. It is cheapest to fix IA41-1 before `dev`.

## Findings

| Id | Severity | file:line | Finding | Triage and reason | Action | Blocks |
|---|---|---|---|---|---|---|
| IA41-1 | MEDIUM | `docs/kanit/0041-qa-r2.md`, `docs/kanit/0041-appsec-r2.md`; spec lines 54, 199 | AC-14 fails on this head. It allows only `Unlocks:` paths, work-packet files, the spec and its signature. F3-T1 is a closed list: `trials, qa, appsec, folds, teslim, notes, gates-r1` plus the plan. The two `-r2` files are not in it. QA's count of 34 paths was right on 5a6bb96; commit 402a9db added these two (36 now). Spec 0040 could use `-r2` files because its packet said `0040-*.md` | Real. A signed criterion fails, and a fold may not loosen it | Append each round 2 text to `0041-qa.md` and `0041-appsec.md`, remove the `-r2` files, correct the paths in the folds file. One documents commit | `main` |
| IA41-2 | INFO | `.claude/skills/devops-sre/refs/release-steps.md:10,14,17`; folds file, lines on A41-08 to A41-13 | These folds live only in `docs/kanit/`. A unit in a later job loads the reference file, not the folds. Draft 0044 unlocks `routing.md` and `standards-index.md`, so it can carry PREP-1, PREP-2, Q41-4 and A41-07. Neither 0044 nor 0045 unlocks `release-steps.md`, `linux-server.md`, `data-core.md`, `data-scaling-search.md` or `data-engineering/SKILL.md` | Defer. The defects are already rated; only their carrier is missing | A quick spec for these five files, before the first server release or data job | nothing |
| IA41-3 | INFO | `plans/0041-plan.md:17,19` | The plan names `opus` for `qa-engineer` and `quality-office`. Their frontmatter says `sonnet`. `routing.md` (Models, Lane 3) keeps frontmatter for them, and no mode in `harness/agency/modes.yml` raises them | Real, cost only. A stronger model does not weaken a gate | Run `quality-office` on `sonnet`, or record a ruling | nothing |
| IA41-4 | INFO | commits ff558a5, 700118a, 900104c; `plans/0041-plan.md:38,42` | Three small departures. The plan was committed 17 seconds after the first packet, though the spec says plan first. F1-T2 has two commits (the second is fold F1T2-1). The plan wants red runs and checkpoints in the notes at once, but the notes were never touched after d90af44 | Real, no effect on the product. Git shows commit order, not when the plan was written | Name them in the delivery record; if there were red runs, list them there | nothing |
| IA41-5 | INFO | `docs/kanit/0041-folds.md:75` | The ruling "a `docs/kanit/`-only commit does not void the reports" is sound for `dev`. It cannot serve rule 4, exception 1, which wants reports naming the PR head SHA | Accept for `dev`: the diff 5a6bb96..402a9db holds four `docs/kanit/` files only | Do not use it as a basis for an automatic merge into `main` | nothing |

## Answers

**1. Signature: valid.**
- `approval.js verify` printed `APPROVED`, and this head's copy is byte-equal to the verified one.
- Signed 2026-12-22 08:42 UTC. The first commit is from 2026-12-24, so none precedes the signature.
- All 26 code and config paths are in `Unlocks:`, and each packet commit holds only its packet's files. The only paths outside the list are those of IA41-1.

**2. Evidence: it holds, and AC-11 is proven.**
- I ran `eval.js self` once per set on this head: `EVAL SET OK (4 cases)`, `(8 cases)`, `(4 cases)`. This closes QA's open point.
- AC-13 and AC-14 are honestly named as unproven.
- **Correction to the brief:** CI on 32b5583 did not finish its check. `gh run list` shows `completed cancelled`. The run on 5a6bb96 was `in_progress` at my last look, inside the step `harness/bin/check`.
- 402a9db is not on the pull request, whose head is still 5a6bb96. The workflow has `cancel-in-progress: true`, so a push now cancels the running check. Make the IA41-1 commit first, push once, then wait for green.

**3. Fix round: clean.**
- 433e123 changes nine check lines, adds one checklist item and two eval criteria, and changes one line of `site/index.html`. No rule line changed.
- Both gates re-checked on 5a6bb96, which contains the fix.
- Keeping the wrong locator in REL-5 is right. AC-2 binds the rule line to the signed text, so changing it needs a re-sign. The duty itself, running digest against approved digest, is correct, and the check line in the same file names the right value. I confirmed in `harness/approval.js` that the printed `sha256:` is the package hash and is not printed for a used record.

**4. Folds: none loosens the signed spec.**
- The closest is A41-06. For a server build, `check REL-5` compares the archive that went into the build, while signed REL-5 compares the running digest. The signed rule wins, and A41-08 restores the link to the running container.
- The four open LOWs (PREP-1, PREP-2, Q41-4, A41-08) are complete, and LOW is right for each. A41-08 stays LOW because it touches only server builds and the CEO runs every deploy.
- No security finding is HIGH or higher, and no security MEDIUM is open.

**5. Roles: acceptable, with limits on proof.**
- The packet and fix commits carry a Sonnet trailer, the document commits an Opus trailer. All share one git identity, so git cannot prove which unit wrote the folds or reports.
- `appsec` and `internal-auditor` have no write tool, and `templates/handoffs.md` lets the main session store a gate report from the handback. I could not compare the stored AppSec text with the handback.
- The main session's change of a model name in the plan has no effect on the product. By `routing.md` it belonged to `delivery-manager` or a small subagent. Git shows one version of the plan, so the edit itself is not visible.
- The REL-5 wording came from AppSec, and AppSec also closed the finding. QA found and closed it independently, so the check does not rest on its author alone.

**6. Process: followed, apart from IA41-1, IA41-3 and IA41-4.**
- Every subject names 0041.
- Pull request 130 is a draft against `dev`. Rule 4 allows opening a pull request without asking, except into `main`. I found no rule against opening it before 0040 is on `main`. Plan risk 3 covers the effect: the diff against `main` lists 81 paths for now.

**7. Before `main`: exception 1 does not apply. The CEO decides.**
- Reason: the delivery changes `harness/`, and AppSec has open findings; accepted INFO counts as open. The reports also do not name the head that will be merged.
- The CEO should be told:
  1. Four LOWs are open, one above the limit. I recommend accepting them, on the condition that no release package with a server build is prepared until `release-steps.md` is corrected.
  2. The signed REL-5 line names the wrong value. The line below it corrects this; the rule itself needs a later spec.
  3. AC-13 needs his terminal. The commands are in the QA round 2 text.
  4. The write limit of `database-engineer` is instruction only. Under a signed spec it could also write code.
  5. The unit has had no real job. The six trials show right answers with the file given, not that the file caused them.
  6. 0040 goes to `main` first; then the AC-14 diff is taken again.
  7. After the merge he runs `harness/bin/install-global.sh` once.

## Criteria checked by this audit

| AC / threat area | Evidence | Status |
|---|---|---|
| AC-1 | `wc -c`: 3,654, 3,948, 3,058, 3,194, 2,868, 2,336 (limit 5,000) | PASS on size; the form is QA's evidence |
| AC-2 | The sorted rule lines of spec 7.3 and of the six files have the same SHA-256 (`e7809008...`), so there is no missing, extra or duplicate line. Placement per file is QA's evidence | PASS |
| AC-4 | Agent file read: tools, model, effort, turns, skills, triggers, ending, write area and "Never" line match 7.1 | PASS |
| AC-6 | Full diff of the index and the three `SKILL.md` files read: only the 7.2 and 7.5 changes | PASS |
| AC-7 | Only the two rows of 7.5 added. The size (+136 bytes) is QA's figure | PASS |
| AC-8 | `core.yml` in alphabetical position; unit enabled only in `audit-heavy`, disabled in the other two, in `.yml` and `.md`; README rows; `UNITS`, `WRITE` and edges present. `init` was not repeated | PASS |
| AC-10 | No hit for the three words in the added lines; no diff in `STACK.md`, `CLAUDE.md`, `harness/test/` | PASS |
| AC-11 | Three `EVAL SET OK` lines on this head; no removed line in the two existing sets | PASS |
| AC-12 | I graded all six stored outputs again: cases 1 to 4, 8 and 4 PASSED. Fresh agents with one file each is the main session's statement | PASS |
| AC-13 | CEO's terminal | UNPROVEN |
| AC-14 | Path list: fails (IA41-1). Lint: `LINT GREEN: 100 ok, 0 failed`, no `WARN  index-budget`. `site map data is current`. `CHECK GREEN (full)`: no finished run | FAIL in part, UNPROVEN in part |
| Test weakening, workflows, `approvals/` | No diff in `harness/test/`, `.github/`, `approvals/` | Clean |

AC-3, AC-5 and AC-9 rest on QA's evidence.

## Scorecard

| Item | Value |
|---|---|
| Spec revisions after signature | 0 |
| Fix rounds | 1 code round; 1 documents commit still needed |
| Gate rounds | QA 2, AppSec 2, audit 1 |
| QA findings | round 1: 10 including PREP-1 and PREP-2; round 2: 2 new INFO |
| AppSec findings | round 1: 7; round 2: 6 new (1 LOW, 5 INFO) |
| Audit findings | 5: 3 real, 1 deferred, 1 accepted; 0 noise |
| Regressions, escaped defects | none known |
| Tokens | not available to this unit |

Resource notes: one CI run was cancelled by a later push. Collect the remaining documents into one push.

## Not run / not proven
- `CHECK GREEN (full)`: CI in progress on 5a6bb96, nothing on 402a9db. No full suite run locally, by brief.
- AC-13: CEO's terminal.
- AC-14 against `main`: waits for 0040 there. `origin/main` was read from the local ref, not fetched.
- Author of the folds, fidelity of the stored AppSec text, and freshness of the trial agents: not visible in files or git.
- When the prepared package was built, relative to the signature: not established.
- QA's probes and AppSec's `sshd` tests were not repeated; source URLs were not opened.
- Refused commands: none.
- This report must stay out of the delivery pull request (plan line 44), otherwise it breaks AC-14 as well.
- `quality-office` still has to report before the Lane 3 chain is complete.
