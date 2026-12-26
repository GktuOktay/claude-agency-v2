# Spec 0054 - folds

Folds only add; on conflict the signed spec wins.

The signed spec fixes `.claude/skills/devops-sre/refs/local-infra.md` byte for byte (AC-1), so no finding below changes that file in this delivery without a re-sign. The delivered text stays. Each correction goes into the follow-up text spec that collects the open wording findings of specs 0052 to 0056 (number not assigned yet); it copies the sentences below. Until then a unit that uses `local-infra.md` follows the corrected reading. For Q-1, `.claude/rules/routing.md` already wins.

Fold: Q-1 — docs/kanit/0054-qa.md — LOC-1, the last sentence is replaced by: "An engineer reports a change to that file; the main session dispatches it to `devops-sre` when no other packet is running." — section 7.1 (LOC-1), AC-1

Fold: Q-2 — docs/kanit/0054-qa.md — added after the last sentence of LOC-3: "An existing `wt_<key>` is not created again: new migrations are applied to it with the product's migration tool; if it cannot be migrated forward, or a `<tpl>_build` is left over, stop and report, and the main session checks that no build is running and drops the database only with the CEO's approval (`CLAUDE.md` rule 4)." — section 7.1 (LOC-3, LOC-4), AC-1

Fold: Q-3 — docs/kanit/0054-qa.md — LOC-1, the sentence on starting is replaced by: "A worktree starts it with `docker compose -f <infrastructure file> up -d --no-recreate` and never runs `down` on it." — section 7.1 (LOC-1), AC-1

Fold: Q-4 — docs/kanit/0054-qa.md — Check section, added after the check lines of LOC-2 and LOC-14: "A search of test, seed and development code finds no `FLUSHDB`, `FLUSHALL` or drop of a database other than its own worktree's; an index whose delivery says `predicted` instead of holding the plan from `scale` is reported as a finding." — section 7.1 (Check: LOC-2, LOC-14), AC-1

Severity: Q-1 to Q-4 LOW; Q-5 to Q-7 INFO.

## INFO

- Q-5: accepted. The odd bucket name is not verified on S3Mock or R2, and what clean-up leaves behind is local development data.
- Q-6: accepted. The extra sentence in `docs/architecture/STACK.md` is true and harmless; AC-4 and AC-5 hold.
- Q-7: order of landing. 0053 lands in `dev` first; QA then reruns AC-3, AC-5 and AC-6.

## Open findings

4 LOW findings (Q-1 to Q-4) stay open. This is above the limit of 3 on one spec, so the CEO decides when asked for the merge into `main`.
