# 0036 folds (after signature)

Written by business-analyst after gate round 1.

Fold: QA F-1 (LOW) — docs/kanit/0036-qa.md — AC-11 is read as "the stored line holds no file name (except the tail of a quoted name with spaces, see S-01) and no file content; each `@<path>` shows as the literal `@<file>`". Intent met by the delivered test; no code change. — AC-11 Corrected by A-1 (docs/kanit/0036-audit.md).

Fold: QA F-2 (INFO) — docs/kanit/0036-qa.md — A later hook change that touches this code also asserts the exact stored line. Residual for 0036. — AC-11

Fold: A-2 (LOW) — docs/kanit/0036-audit.md (first noted in 0036-qa.md) — The mutation probe of the hook tests was refused by the gate; boundary cases were checked by reading only. Recorded as a known evidence gap, not as proven. The auditor ran the new tests on the commit before the hook change: 27 failed, so they depend on it. The planned mutations stay unrun; run them when a later spec unlocks the hook. — AC-9..13

Fold: AppSec S-01 (INFO) — docs/kanit/0036-appsec.md — A quoted `@"name with spaces"` is only partly masked in the stored rejected record (tail of the file name stays; content never does). Proposed fix: mask from the tokens, add a test with a quoted name. Deferred, the CEO decides at the `main` merge; proposed fix in the next spec that unlocks `harness/desk-hook.js`. — 7.4, AC-11

Fold: AppSec S-02 (INFO) — docs/kanit/0036-appsec.md — The "secret scan" checklist item in `templates/issue.md` proves only that no Anthropic key or private-key header is present; the narrow pattern in `harness/bin/check` predates 0036. Follow-up spec. — 7.1

Fold: A-3 (INFO) — docs/kanit/0036-audit.md — later specs list their gate and notes files in a work-packet row, so rule 4 does not send the PR to the CEO for them alone. — Work packets

Fold: A-5 (INFO) — docs/kanit/0036-audit.md — R-1 says the 10-line report limit is also written to the decision log; no such entry was found. Open until the closing record carries it. — R-1
