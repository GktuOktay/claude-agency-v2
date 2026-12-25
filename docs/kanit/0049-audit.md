# 0049 internal audit

Spec: 0049
Gate: internal-auditor
Round: 1
Head: 17511e8d3b41e11c04b32df8d546a2965ef26754
Verdict: pass (CLEAN; CI on PR #141 pending; one limit on check 3)
Open findings: 6 (A-1 LOW, A-2 and A-3 INFO, QA49-7 LOW, QA49-5 and QA49-6 INFO); no MEDIUM or higher

**Evidence**
1. Signature: `approval.js verify` prints APPROVED (rc 0).
2. Scope: all changed files are in `Unlocks:`, `specs/active/0049-*` or `docs/kanit/0049-*`. No `D`, nothing under `harness/`, `.github/` or `approvals/`. All commit subjects name 0049.
3. Rule lines: LIMIT. The guard refused my whole-line comparison of the sampled lines ("komut ya da betik sözcüğü düz metin değil"). I did not rephrase it, so byte-exact presence (AC-1 to AC-5) rests on QA's counts. From a word diff of all seven rule files, the changed text matches what I read in the section 7 blocks. I found no lost or loosened clause beyond those the spec names: the UI-2 public exception and the DBS-1 retention drop.
4. Retention: DBS-1 matches "For the CEO" (one signature for table and age, restore proof first, then drops without asking; every other drop falls under DBC-5 each time). See A-3.
5. AC-9: lint `102 ok, 0 failed`; `site map data is current`; numstat matches (2/2 five files, 4/4 two, 1/1 site). `eval.js self`: 10 and 7 cases OK. The only removed eval line is the case 9 `contains` (AC-8). I did not run AC-6's six scratch copies (they need writes); that rests on QA round 2.
6. Process: QA round 2 names this head. Signed text after signing changed only in c6d736f (delta 1), and the current signature verifies. I cannot prove from files that QA and engineers were different agents. CI: pending.

**Triage of QA findings**
- QA49-5 INFO: real, defer to the second spec. The unconditional evidence list can cause a false fail (e.g. row counts on an expand-only migration), which errs on the safe side.
- QA49-6 INFO: real, defer. It is a limit of regex graders.
- QA49-7 LOW: real; accepting it as residual is sound. It is tied to no criterion, affects only eval grading (the wrong case 9 answers still need `verdict: fail`), changes no rule, and QA has used its two rounds. It is the only open LOW.

**My findings**
| Id | Severity | Finding | Triage and action |
|---|---|---|---|
| A-1 | LOW | `docs/kanit/0049-folds.md` does not exist, so QA49-7 is not yet recorded as accepted residual risk, as routing requires | real; record it (QA49-5 and 6 too). If the commit moves the head, re-check the reports that name it |
| A-2 | INFO | `docs/kanit/0049-qa.md` is untracked, so it is not on the PR head | real; main session decides where it lands, same head caveat |
| A-3 | INFO | A retention drop needs no backup taken just before (DBC-5 does). It stops only if the last backup failed, and the Summary does not say this outright. Text: `.claude/skills/software-architecture/refs/data-scaling-search.md`, DBS-1 | real, covered by the signed block 7.5. Tell the CEO in one line; no change in this delivery |

**Scorecard**
| Measure | Value |
|---|---|
| Spec revisions | 1 after signature (delta 1); 2 pre-signature gate rounds |
| Fix rounds | 1 (QA round 1 to 2) |
| Findings: real / noise / deferred | QA 7: 4 closed, 3 open (all real; 2 deferred, 1 accepted). Audit 3: real 3, noise 0 |
| Regressions | 0 seen |
| Escaped defects | not known yet |
| Tokens used | not measured |

Spec: `specs/active/0049-open-items-0040-0044.md`
QA report: `docs/kanit/0049-qa.md`
