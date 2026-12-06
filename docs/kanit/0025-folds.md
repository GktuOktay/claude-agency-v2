# 0025 — Folds

Fold: F-1 — docs/kanit/0025-audit.md — commit 4dd76e0 `chore(0020)` (spec 0020 active→done) rides on the 0025 branch; it is named in the `main` PR body and that PR goes to the CEO (it goes there anyway for the changed lines in `harness/test/fake-tabtab.js`). Accepted residual risk (LOW). — Delivery / rule 4
Fold: F-2 — docs/kanit/0025-audit.md — the pre-signature live read of `list_projects` (docs/kanit/0025-live-shape.md) was made by the main session through the session's TabTab MCP connection (stored credentials), not by a Bash-capable unit without credentials as the routing probe rule asks. Read-only; only key names and counts recorded. Accepted residual risk (LOW), CEO acknowledgement asked at delivery. — §7 live shape
Fold: I-1 — docs/kanit/0025-audit.md — "G-14 closed by 0022" in the teslim conflicts with routing.md and teslim follow-up (a): a worktree spec is seen as unsigned unless it is the single active spec of the main checkout. Correct the routing.md wording through its own spec. (INFO) — Work packets
Fold: I-2 — docs/kanit/0025-audit.md — teslim omits commit 4dd76e0 and docs/kanit/0025-live-shape.md; add them when teslim is next touched. (INFO) — Delivery
F-2 acknowledged by the CEO in chat on 2026-12-06 ("Acknowledged"): accepted residual risk, closed.
