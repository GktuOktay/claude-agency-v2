# Spec 0047 - folds

Folds only add; on conflict the signed spec wins.

Spec 0047 (Lane 2), head ff9ff09: QA PASS for AC-1 to AC-12, audit without a finding that needs a code fix; AC-13 and CI results are named in the delivery record.

Fold: Q-1 (LOW) — `docs/kanit/0047-qa.md` — open, carried by draft 0050: `check LOG-4` tests the client address in one direction only and has no check for the `result` field or the session id; the signed text fixes the line word for word, so it cannot change in this delivery — AC-10

Fold: Q-2 (LOW) — `docs/kanit/0047-qa.md` — open, carried by draft 0050: `check RT-5` passes a sender that reuses the first timestamp and signature or gives each retry a new event id; the signed text fixes the line word for word, so it cannot change in this delivery — AC-8

Fold: Q-3 (LOW) — `docs/kanit/0047-qa.md` — open, carried by draft 0050: `check LOG-3` tests only the query string, not a natural key in the record id or path, or an actor or tenant taken from the request; the signed text fixes the line word for word, so it cannot change in this delivery — AC-9

Fold: Q-4 (INFO) — `docs/kanit/0047-qa.md` — open, carried by draft 0050: LOG-3 and LOG-4 ask for a record id and a session id without "where one exists"; the signed text fixes these lines word for word, so they cannot change in this delivery — AC-9, AC-10

Fold: Q-5 (INFO) — `docs/kanit/0047-qa.md` — open, carried by draft 0050: the DOC-3 limit on operations has no check line; the signed text fixes the DOC-3 line word for word, so it cannot change in this delivery — AC-8

Fold: A-1 (INFO) — `docs/kanit/0047-audit.md` — exception 1 of rule 4 cannot apply; the CEO approves the merge into `main` — rule 4

Fold: A-2 (INFO) — `docs/kanit/0047-audit.md` — closed: the reports and this file are committed on the branch — delivery record

Fold: QA and audit note (INFO) — `docs/kanit/0047-qa.md`, `docs/kanit/0047-audit.md` — open: not shown that an installed product repository lacks the file that the DOC-2 sentence uses as marker; if the installer copies it, the sentence never applies there. No acceptance criterion depends on it — REQ-5, AC-7

Open LOW: 3 (Q-1, Q-2, Q-3), limit 3; one more goes to the CEO. No MEDIUM or higher.
