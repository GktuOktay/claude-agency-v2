# Spec 0049 - folds

Folds only add; on conflict the signed spec wins.

Spec 0049, QA round 2 (head 17511e8): verdict pass, FULLY PROVEN for AC-1 to AC-9. QA49-1 to QA49-4 were closed through delta 1 (`docs/kanit/0049-delta-1.md`), not through a fold, so no fold line is written for them.

Fold: QA49-5 (INFO) — `docs/kanit/0049-qa.md` — open, accepted residual risk, no action in this spec: check evidence for DBC-5 (both row counts; an expand-only migration has none) and UI-2 (a refused foreign-origin request and a reached limit; only some handlers have them) is listed without its condition — check lines DBC-5, UI-2

Fold: QA49-6 (INFO) — `docs/kanit/0049-qa.md` — open, accepted residual risk, no action in this spec: the regex graders accept a contradiction, case 10 with an added `signup: fail`, and qa case 7 (`evals/qa-verification.md`) with `not run` followed by prose saying it will be sent to production — evals/software-architecture.md case 10; evals/qa-verification.md case 7

Fold: QA49-7 (LOW) — `docs/kanit/0049-qa.md` — accepted residual risk after round 2, no fix in this spec: the regex lines still misjudge four phrasings (three wrong answers accepted, one correct answer rejected) in case 9 (first `contains`, middleware `excludes`) and case 10 (`list:`); a fold cannot loosen or change these lines — evals/software-architecture.md cases 9 and 10; not tied to any criterion

Open LOW: 1 (QA49-7), limit 3. Open INFO: 2 (QA49-5, QA49-6), recorded as accepted residual risk. No MEDIUM or higher.
