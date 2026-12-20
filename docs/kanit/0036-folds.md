# 0036 folds (after signature)

Fold: QA F-1 (LOW) — docs/kanit/0036-qa.md — AC-11 is read as "the stored line holds no file name and no file content; each `@<path>` shows as the literal `@<file>`". Intent met by the delivered test; no code change. — AC-11

Fold: QA F-2 (INFO) — docs/kanit/0036-qa.md — A later hook change that touches this code also asserts the exact stored line. Residual for 0036. — AC-11

Fold: QA not-run item — docs/kanit/0036-qa.md — The mutation probe of the hook tests was refused by the gate; boundary cases were checked by reading only. Recorded as a known evidence gap, not as proven. — AC-9..13

Fold: AppSec S-01 (INFO) — docs/kanit/0036-appsec.md — A quoted `@"name with spaces"` is only partly masked in the stored rejected record (tail of the file name stays; content never does). Proposed fix: mask from the tokens, add a test with a quoted name. Residual risk accepted for 0036, per the fold rule for INFO; to be fixed in the next spec that unlocks `harness/desk-hook.js`. — 7.4, AC-11

Fold: AppSec S-02 (INFO) — docs/kanit/0036-appsec.md — The "secret scan" checklist item in `templates/issue.md` proves only that no Anthropic key or private-key header is present; the narrow pattern in `harness/bin/check` predates 0036. Follow-up spec. — 7.1
