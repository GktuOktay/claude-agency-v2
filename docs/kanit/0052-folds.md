# Spec 0052 - folds

Folds only add; on conflict the signed spec wins.

Lines below are read from `docs/kanit/0052-qa.md`, Round 2, head `102da84cb15a464d4d35b31a37443b935372e47c`.

Fold: Q-1 — docs/kanit/0052-qa.md — closed in 102da84; the suite holds that a reference or `Import` behind a CDATA block or a processing instruction gives `ALL: unrecognized markup`, not a smaller selection. — section 7.1, AC-4

Fold: Q-2 — docs/kanit/0052-qa.md — closed in 102da84; the suite holds that the verified base ref is the ref used: a tag `dev` or a local branch `origin/dev` does not drop committed changes from the selection. — section 7.1, AC-5

Fold: Q-3 — docs/kanit/0052-qa.md — closed in 102da84; the suite holds, by a timed case, that an unterminated comment of about 1 MB does not take the old quadratic time (162 ms in the suite; the old pattern took 22,402 ms). — section 7.1, AC-4

Fold: Q-4 — docs/kanit/0052-qa.md — closed in 102da84; the suite holds the four behaviours that had no failing case: a `.md` inside a project folder is not excluded as a document, the base order, the `&` check and the NUL check. — section 7.1, AC-2, AC-4, AC-5

Fold: spec note 1 (`%` / `@(`) — docs/kanit/0052-qa.md — closed in 102da84; an `Include` with `%` or `@(` gives `ALL:`, with one case for each. — section 7.1, AC-4

Fold: R2-1 — docs/kanit/0052-qa.md — INFO, recorded, no change: the CDATA / `<?` guard has no case of its own; it only adds caution (a commented-out CDATA block or `<?` also gives `ALL:`). — section 7.1, AC-4

Fold: spec note 2 (symlinked directory) — docs/kanit/0052-qa.md — accepted residual, outside the rules of 7.1 (not a finding in the report, no severity given): where a symlinked directory in one project points into another, a change in the target selects only the target's project and its dependents, not the project that holds the link. — section 7.1

Fold: spec note 3 (`file:///` source_file) — docs/kanit/0052-qa.md — accepted residual, outside the rules of 7.2 (not a finding in the report, no severity given; seen by reading only): a `source_file` in URI form is not treated as absolute, so part of its path would be printed under `Modules`. — section 7.2, AC-8

## Open findings

CRITICAL 0, HIGH 0, MEDIUM 0, LOW 0, INFO 1 (R2-1). Open LOWs are 0, within the limit of 3 on one spec. Spec notes 2 and 3 are not counted, because the report does not count them as findings.
