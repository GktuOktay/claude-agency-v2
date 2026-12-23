# Spec 0048: folds after signature

Folds only add; on conflict the signed spec wins. Source: QA and audit round 1, `docs/kanit/0048-qa.md` (verdict UNPROVEN CRITERIA; no finding above INFO).

## Residual, no code change

Fold: QA-48-01 (INFO) — `docs/kanit/0048-qa.md` — nothing tightens. With fewer than six stack options `matrix()` repeats subsets and prints too large a run count. Not reachable while the onboarding pin requires the six options; it would matter only if a later spec changed that pin. — CB-7

Fold: QA-48-02 (INFO) — `docs/kanit/0048-qa.md` — nothing tightens. With an invalid live `core.yml` or profile the test ends with a stack trace, without a `FAIL` or `modes:` line, and the last case is not run. It is still red (by reading, not run). — CB-3

## Run in the CEO's terminal

Fold: CB-5 (a), (b) (no finding id) — `docs/kanit/0048-qa.md` — status: run by the CEO on 2026-12-23, met (see docs/kanit/0048-break.md). The edit gate refuses an agent's edit of the hook script, also in a scratch clone, so the CEO makes these two runs in their own terminal with a script. By the routing rule, a criterion that only the CEO's terminal can prove is a spec defect; the signed criterion stays as it is. — CB-5
