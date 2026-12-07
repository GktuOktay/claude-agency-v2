Audit report: 0017 desk-rollout | Round 2 | Code head 38d52598cf55f13d3b2a661984627ccfa6190773 | PR head 74eb969 (docs only)
Verdict: CLEAN. AC-1 and AC-9 (post-CEO-step digest) UNPROVEN until P-5 by design; main merge goes to the CEO (I-2).

Round 1 (head 6ed1bb3, FIX REQUIRED): F-1 HIGH lint() inherited CI=true, 192 CI failures; F-2 MEDIUM hook.test.js username `runner` exempt; F-3 HIGH QA on stale head; F-4 MEDIUM gates passed without reading CI; F-5..F-8 INFO/LOW. A-3: CEO approved an extra AppSec round (2026-12-06).

Round 2 evidence:
- Signature: `node harness/approval.js verify ...0017...` APPROVED.
- CI 38d5259 run 47756212082 success; CI 74eb969 run 47759200531 success.
- 74eb969 diff: M docs/kanit/0017-appsec.md, M docs/kanit/0017-qa.md only.
- Local: lint-rules.sh 689/0 with and without CI; hook.test.js 51/0.
- F-1, F-2 closed (38d5259); F-3, F-4 closed (QA round 3, AppSec round 4 on 38d5259 with CI read); I-3 refspec fixed.
- Rule 7: `git diff 6ed1bb3 38d5259 -- harness/test`: no assertion removed, no expected value changed.
- Scope: all changed files in Unlocks and work packets P-2/P-4.

| # | Sev | Finding | Triage | Action |
|---|---|---|---|---|
| I-1 | INFO | 0017-folds.md lists I-3 as residual though 38d5259 fixed it | defer | add closure line to folds |
| I-2 | INFO | harness/test lines and .github/workflows changed | real (routing) | CEO approves main merge |
| I-3 | INFO | reports name 38d5259, PR head 74eb969 docs only | noise for dev | for main, CEO decides |

Required: A-5 fold I-1; A-6 CEO approves main merge; A-7 after main, P-5/P-6 then QA re-proves AC-1, AC-9.
Scorecard: AppSec 4 rounds, QA 3, audit 2. Round 2: 3 INFO. No regression.
