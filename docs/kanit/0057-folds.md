# 0057 folds

Fold: F1 — docs/kanit/0057-qa.md — the fence-line case uses a line whose path would be a span without the skip (start with four backticks and a space, then the backticked missing path), so removing the skip fails it — AC-6, section 7.3
Fold: F2 — docs/kanit/0057-qa.md — add a case: an existing path then a missing path on one line fails `path-refs` and names the second — AC-6
Fold: F3 — docs/kanit/0057-qa.md — one `path-refs` case also asserts the file name in the FAIL line — AC-6

F4 and F5 (INFO): no change; accepted as recorded in `docs/kanit/0057-qa.md` (spec sections 8 and 7.3).

F1, F2, F3: implemented in b640a1b (checked by QA round 2, `docs/kanit/0057-qa.md`).
