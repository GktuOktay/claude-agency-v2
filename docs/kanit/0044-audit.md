# Spec 0044 - internal audit

findings[]: 4 new (CRITICAL 0, HIGH 0, MEDIUM 0, LOW 1, INFO 3). Open on the whole spec: 18 (LOW 6, INFO 12).

```
Spec: 0044
Gate: internal-auditor
Round: 1
Head: 76aa4534ebb79aa40b31090f468cd921f6d3d79f
Verdict: pass
Open findings: 18
Result: FIX REQUIRED (documents only, no code commit); the CEO decides on `main`
```

- **Rules, catalog, evals:** no defect needs a code commit. No HIGH+, no open MEDIUM.
- **The LOW count of 3 is wrong; I count 6.** Two findings were rated too low, and both gates missed one. More than 3 open LOWs go to the CEO (`routing.md`, Fix rounds).
- **Before `dev`:** a green full CI run on the final head. Correct the folds file first (IA44-2), so that one push carries everything.
- **Before `main`:** 0040 and 0041 on `main`, AC-13, the AC-14 list, `quality-office`, and the CEO's decision.

## Findings

| Id | Severity | file:line | Finding | Triage and reason | Action | Blocks |
|---|---|---|---|---|---|---|
| IA44-1 | LOW | `.claude/skills/software-architecture/refs/ui-frameworks.md:7,15` | `check UI-2` gives `verdict: fail` to every action, endpoint, route handler and data read without its own authentication. A public article page or a sign-in action cannot have one. UI-1 in the same file names "public pages needing server rendering" as the reason for Next.js, so the check fails its own main use case | Real, missed by both gates. It errs on the safe side, so not higher. The rule line is signed, and a fold may not loosen it | Fold, adding a duty only: a read or action that is public on purpose is on the reviewed anonymous list of ACC-3, and the spec records it as a UI-2 departure (`appsec` gate). A later spec rewords rule and check | nothing |
| IA44-2 | INFO | `docs/kanit/0044-folds.md:45,53,65,77-79` | The closing count is wrong. See "Severity and count" | Real. The CEO would decide on a wrong figure | Documents fix in that file: LOW 6 and the INFO list below. Add the IA44 folds in the same commit | `main` |
| IA44-3 | INFO | `.claude/skills/visual-assets/SKILL.md:19,21,41` | Store visuals need "real screens" and "text as copy keys", but the SVG limits allow neither a bitmap nor a `text` element. The playbook does not say what form the store source takes. An agent that chooses SVG must break one of the two points | Real. The unit is untried, and its first store job will meet this | Fold: a store source is a text layout (size, named slot per screen, copy key per text); the CEO or a tool composes it outside the repository. A later spec adds this to point 5 | nothing |
| IA44-4 | INFO | `docs/kanit/0044-notes.md:77-85`; `plans/0044-plan.md:42` | The work log is incomplete. It has no entry for the three fix commits (red runs, or "none"), and it lacks the refused command of AppSec round 2. All entries came in one commit after round 1, although the plan says "at once" | Real, no effect on the product. A repeat of part of IA41-4 | Documents fix: add the two entries in the IA44-2 commit | nothing |

## Severity and count

The rule is `CLAUDE.md`, Uncertainty: if units rate a finding differently, the higher rating wins.

| Finding | Was | Now | Reason |
|---|---|---|---|
| Q44-9 (index says "eight" files, id map incomplete) | INFO | **LOW** | Its own text says "same as PREP-1 and PREP-2 of 0041". Both are LOW there and counted toward the CEO limit. 0044 makes the gap larger (UI, DSG, MOB, WEB) |
| A44-15 (forged headers, no limit on the target) | INFO | **LOW** | The line asks for the test "also in the cached copy", and by `STACK.md` the shared cache in front (Cloudflare) belongs to production. That pushes the tester toward the live site, where the test itself would serve foreign URLs to visitors if the defect exists. The AppSec playbook forbids active scans on production; the QA playbook and this reference do not. AppSec rated its own wording |
| A44-05 engineer part, A44-06 write-area part | "not open" | open INFO | Nobody loads the folds of 0044 in a later job; AppSec says so itself. An unfixed point counts as open |
| A44-04 second part, Q44-6 = A44-11, Q44-8 | LOW | LOW | Right |

- **LOW 6:** A44-04 second part, Q44-6, Q44-8, Q44-9, A44-15, IA44-1.
- **INFO 12:** A44-10, A44-13 = Q44-13, A44-14 = Q44-12, Q44-7, Q44-10, Q44-11, Q44-14, A44-05 engineer part, A44-06 write-area part, IA44-2, IA44-3, IA44-4.
- After the documents commit, IA44-2 and IA44-4 close: LOW 6, INFO 10.

I recommend accepting the six LOWs. The condition is that the carrier quick spec comes before the first Next.js or Astro job and before the first forged-header test.

## Answers

**1. Signature: valid.**
- In H, `approval.js verify` printed `NOT APPROVED: no approval record`, exit 1. H has no `approvals/` folder, because the signature lives only in the main checkout (G-14).
- In the main checkout, on the same head, it printed `APPROVED`. The spec copy in H has the same SHA-256 as the signed record (`3b2e9e7a...`).
- Signed 2026-12-22 08:42 UTC. The first commit is from 2026-12-24.
- The 20 signed rule lines and the delivered ones have the same sorted hash (`d988dbfb...`).

**2. Scope: clean.**
- 33 paths: 26 from `Unlocks:`, five `docs/kanit/0044-*` files, the plan and the spec. F3-T1 is a closed list and is kept.
- All statuses are `A` or `M`, all new modes `100644`.
- No diff in `harness/test/`, `.github/`, `approvals/`, `CLAUDE.md`, `STACK.md`, `.claude/settings.json` or `harness/policy.js`.
- 2a6ea80 to 76aa453 changes four `docs/kanit/` files only.

**3. Evidence redone:** see the criteria table.

**4. Fix round.**
- No changed check line contradicts or loosens its rule.
- Two lines are wrong or risky for a real project: `check UI-2` (IA44-1, already present before the fix round) and `check WEB-5` (A44-15, added by it).
- The eval changes only add criteria; none was removed. Two `fail` samples of the new cases were made harder. Existing cases have no removed or changed line.

**5. Count:** wrong, see above.

**6. Process.**
- The plan (12:04:11) is committed before the first packet (12:05:34). There is one commit per packet, each with only its packet's files. Every subject names 0044.
- Two gate rounds ran, and no code commit landed after round 2.
- Models: by commit trailer, packets ran on Sonnet and two of the three fix commits on Haiku, although the plan says `sonnet`. `routing.md` allows `haiku` for mechanical edits, so this is no finding.
- All commits share one git identity. Git cannot prove which unit wrote the folds or stored the reports.
- QA disclosed that after a refused inline script it wrote the round 1 trials record with the file tool. Round 2 graded five new outputs with separate allowed commands, and I graded them again. Settled.

| Lesson | Kept? |
|---|---|
| IA41-1, no `-r2` files | Yes |
| IA41-2, folds without a carrier | Not yet. A quick spec is only announced |
| IA41-3, `sonnet` for `qa-engineer` and `quality-office` | Yes, in the plan |
| IA41-4, plan first, one commit per packet, log at once | First two yes, log no (IA44-4) |
| IA41-5, a documents commit is no basis for an automatic `main` merge | Yes, if the CEO decides |

**7. What must happen, and does exception 1 apply?**

Exception 1 does **not** apply. The delivery changes `harness/`, AppSec has open findings, and the reports name 2a6ea80, not the head to be merged.

- **Before `dev`:**
  1. One documents commit with IA44-2, IA44-4 and the IA44 folds.
  2. One push, then `CHECK GREEN (full)` on that head. CI on 75c462f was still running at my last look. The push may cancel it, which is fine.
  3. 0041 goes to `dev` first.
- **Before `main`:**
  1. 0040, then 0041, on `main`.
  2. The AC-14 list taken again. `origin/main...HEAD` shows 99 paths today.
  3. AC-13 from the CEO's terminal, the `quality-office` report and the CEO's decision.
  4. This report goes in the separate documents pull request, not on this branch.
- **After `main`:** the CEO runs `harness/bin/install-global.sh` once; the closing audit (`usage-report.js`, `talent-capacity`); the carrier quick spec.
- **Tell the CEO:**
  1. Six LOWs are open, above the limit of three, with my recommendation above.
  2. As written, a public Next.js or Astro page or a sign-in action fails `check UI-2`. Until a later spec, such a project records a departure.
  3. No forged-header test on a live site.
  4. In `solo-web` and `audit-heavy` the routing table sends icons to a unit that is off; `product-designer` still draws them.
  5. The new unit is untried, never sees its drawings, and its write area is instruction only.
  6. The trials show right answers with the file given, not that the file caused them.
  7. No architect step was run (R-2), and no framework is adopted.

**AC-13 script (`scratchpad/ac13-0044.sh`): it proves the criterion.**
- `cmp` through the installed links succeeds only if each file opens. It tests four files after the full install and three after `--core-only`.
- `HOME` and `CLAUDE_HOME` both point to a new temporary folder, so the installer's cache and settings writes stay there.
- The script ends with exit 0 even when a file is missing. Only the printed line counts: `tam kurulum 4/4, cekirdek kurulum 3/3`, together with the commit line.
- It tests the checkout at 76aa453. That stays valid if later commits touch only `docs/kanit/`.

## Criteria checked by this audit

| AC / threat area | Evidence | Status |
|---|---|---|
| AC-1 | `wc -c`: 3,754, 1,618, 3,062, 2,308 (limit 5,000); three files `A`; `e2e-mobile-web.md` has no removed line; form read | PASS |
| AC-2 | Equal hashes; 6, 4, 4, 6 rule-form lines, each in its own file. Outside the four files and the spec, only their older source `docs/kanit/0039-notes.md:95-100` | PASS |
| AC-4 | Agent file read against 7.1; lint `valid` | PASS; lengths are QA's figures |
| AC-5 | All eight points of 7.4 compared with `SKILL.md:12,18-24`: same. 5,130 bytes; lint "standard playbook format" | PASS (IA44-3 concerns the signed text itself) |
| AC-6, AC-7 | Diffs read: only the changes of 7.2 and 7.5. `routing.md` 14,517 to 14,560 bytes, +43 of 50 | PASS |
| AC-8 | Diff read. `effective --json` on three configs: unit on in `mobile-studio`, off in `solo-web` and `audit-heavy`. `init` not repeated, because it writes a file | PASS |
| AC-10 | No hit for the three words; no diff in the named files | PASS |
| AC-11 | `EVAL SET OK (3 cases)`, `(9 cases)`, `(6 cases)` | PASS |
| AC-12 | Five round 2 outputs graded again and read: CASE 1 (4/4), 2 (4/4), 3 (5/5), 9 (5/5), 6 (3/3). All right in substance. Fresh agents with one file each is the main session's statement | PASS |
| AC-13 | CEO's terminal | UNPROVEN |
| AC-14 | Paths clean against the 0041 head. `LINT GREEN: 102 ok, 0 failed`, no `WARN  index-budget`; `site map data is current`. No finished full CI run; the list against `main` waits | UNPROVEN in part |
| Secrets, home paths, user name | None in the added product lines I searched, nor in the 0044 documents | Clean |

AC-3 and AC-9 rest on QA's evidence.

## Scorecard

| Item | Value |
|---|---|
| Spec revisions after signature | 0 |
| Fix rounds | 1 code round (3 commits); 1 documents commit needed |
| Gate rounds | QA 2, AppSec 2, audit 1 |
| QA findings | round 1: 10 (3 MEDIUM, 5 LOW, 2 INFO); round 2: 4 new INFO |
| AppSec findings | round 1: 12 (1 MEDIUM, 8 LOW, 3 INFO); round 2: 3 new INFO |
| Audit findings | 4: all real, 0 noise; 2 closed by folds, 2 by a documents fix |
| Ratings raised by this audit | 2 (Q44-9, A44-15) |
| Regressions, escaped defects | none known |
| Tokens | not available to this unit |

Resource notes:
- The base c63ef16 has a successful CI run.
- The main checkout holds uncommitted changes that are not part of 0044: `STACK.md` modified, the 0040 and 0041 specs moved to `specs/done/`, and many drafts. Stage the documents commit by exact path.

## Not run / not proven
- `CHECK GREEN (full)` on this head: not pushed. No full suite run locally, by brief.
- AC-13: CEO's terminal. The script was read, not run.
- AC-14 against `main`: waits for 0040 and 0041. `origin/main` was read from the local ref, not fetched.
- Author of the folds, fidelity of the stored gate reports, freshness of the trial agents: not visible in files or git.
- Source URLs, framework and player behavior, and the site page in a browser: not checked.
- Refused commands: none.
- `quality-office` still has to report before the Lane 3 chain is complete.
