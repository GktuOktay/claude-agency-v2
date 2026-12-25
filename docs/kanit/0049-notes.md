# 0049 — notes

Background to the spec `0049-open-items-0040-0044.md`. If this file and the signed spec disagree, the spec wins.

## 1. Left out of 0049

### Second spec (not dropped)

Units, evals and pages. Lane 2 while it holds A44-04, A44-05 and A44-06.

| Finding id | File | What it needs |
|---|---|---|
| A49-10 = SC-4 (playbook part) | `devops-sre/SKILL.md`, `Commit:` line | the `git archive` and worktree forms must not apply to a server build; point to REL-5. Until then REL-5 states that it replaces them |
| Q41-4, QO41-2, Q44-8, QO44-1 | `routing.md` | fallback when `database-engineer` or `graphic-designer` is off; "video plan" |
| A44-13 = Q44-13 | `routing.md`, `visual-assets` | `git status` before and after, where the main session reads it |
| PREP-1, PREP-2, Q44-9, Q44-6 = A44-11 | `standards-index.md`, `mobile-common` | drop the file count, add prefixes and mobile triggers |
| A41-11 = Q41-10 | `data-engineering` | committed head, `git status` wording |
| A44-10 | `application-security` | pointers to UI-2, WEB and SVG/Lottie limits |
| A44-04 second part, A44-06 write-area part | `product-design` | three SVG limits; write area |
| A44-05 engineer part | `react-engineering` | player build without expressions |
| IA44-3, Q44-14, QO44-3, QO44-4 | `visual-assets` | store source layout, Lottie text, captions, demo data |
| Q44-7 (visual-assets part) | `evals/visual-assets.md` | bold wrong answers, who pays |
| QO40-3 | five 0040 eval sets | fail sample = pass sample plus one excluded line |
| Q44-10, QO41-3 | `site/index.html`, `README.md` | name the two units as untried |

QO40-1 and QO40-2 look closed already (card says untried, drawing says `denenmedi`, README open list names the units).

### `harness/`, Lane 3 spec

- Q40-1, IA40-2, the `loop.sh` line-26 case, Q41-6.
- A49-15: a command that verifies the signature of a used record (`approvals/<app>__<nonce>.used.sig.json`), tells a deployed record from one that `sign-deploy` replaced, and refuses a package without exactly one `Release digest:` line. Until then the CEO's note of the package SHA-256 at `DEPLOY APPROVED` is the second source.

### For neither spec

- A write limit for A41-02: own spec.
- A40-07 second part, A40-09, A40-10 = Q40-7, A40-11, QO40-4: playbooks outside the list.
- Q40-2, A40-06, N-6: the CEO.
- A40-05, IA40-1, IA40-3, Q41-8, IA41-3 to IA41-5, QO41-5: record or process.
- QO41-4: the lawyer. Q40-3 = N-1: accepted.
- IA41-2 and QO41-1: carrier notes, met by the two specs.
- Eval cases for the release, server and data rules: those sets are not on the list.

## 2. Wordings that differ from a gate's proposal

| Place | Difference | Reason | Cost if wrong |
|---|---|---|---|
| DBC-1 (A49-02) | A materialized view takes no policy; the application role has no right on it and reads it through a view that filters by tenant | PostgreSQL row-level security applies to tables, so "each materialized view has a policy" could never be met and a view with tenant data would always fail CI. From product knowledge, not tried | one clause |
| REL-5 (A49-08 with A49-15) | Exactly one `Release digest:` line; with several images one per named service | the two findings ask for "one line" and for "one line per service" | one clause |
| DBS-3 (A49-17) | Encryption, place, key and rights hold for every backup, not only for `PITR` | once `PITR` is conditional, the old sentence would leave other backups without these duties | one clause |
| Eval case 10, `list` line (SC-7) | `/list:(?!.*\bnone\b).*anonymous/i` | SC-7's own counterexample `list: none, anonymous users may call it` passes SC-7's proposed pattern | one line |
| Eval case 10, Task (SC-7, A49-14) | The Task also states the allow-listed shape, the two limit keys, the equal answer and the `appsec` review | the new UI-2 asks for these, so a strict answer would otherwise be `signup: fail` | one line |

A41-12 said the erasure list "holds ids only". A49-03 shows that ids alone cannot be replayed safely; DBS-3 now names five fields and forbids content. This replaces that fold by a signed text.

## 3. Why the check lines changed shape

SC-2, SC-5, SC-13 and earlier findings of 0041 and 0044 have one cause: a check line repeated its rule in other words and lost or added a clause. The new check lines say "every clause of `<rule id>` is met, else `verdict: fail`" and then name proofs only. Clauses that stood only in an old check moved into the rule:

| Rule | Clause moved from the old check |
|---|---|
| REL-5 | the comparison, `/healthz` and error rate are recorded; what `verify-deploy` prints; which line holds the approved digest |
| SRV-4 | search for `Match`, `sshd -T -C`, refused password-only login |
| DBC-1 | every schema change is in a migration; the central filter on another engine |
| DBC-5 | tenant backfill, policy never switched off, count comparison |
| DBS-3 | backup lifetime, no agent holds the key, replay of erasures |
| UI-2 | `server-only` or Astro's own means, CSRF defence, foreign origin, departure |
| WEB-5 | cached copy, forged headers, departure |

## 4. Eval criteria read by hand

Not run; `eval.js self` proves them in AC-6 and AC-7.

| Set, case | Sample | Expected | Line that decides |
|---|---|---|---|
| `software-architecture` 9 | pass sample in the set | passes | `direct`, and "no ... own"; "middleware alone is no check" is not excluded |
| same | `own` sample | passes | "no authorization check of its own" |
| same | fail sample in the set | fails | `excludes: /verdict: pass/i` |
| same | wrong sample 1 | fails | the first `contains` line and the middleware line |
| same | wrong sample 2 | fails | the middleware line alone; `itself` meets the first line |
| `software-architecture` 10 | pass | passes | all three `contains` lines |
| same | fail | fails | `excludes` on `deleteOrder` alone |
| `qa-verification` 6 | pass / fail in the set | passes / fails | `offline: passed` |
| `qa-verification` 7 | pass / fail | passes / fails | `run on production` line alone |

Known limit: the middleware line skips a text line that holds `not`, `never`, `wrong`, `assum...` or `whether`, so "middleware is enough, not a problem" is caught only by the first `contains` line.
