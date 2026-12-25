# 0049 — pre-signature gates, round 1

Spec: `specs/draft/0049-open-items-0040-0044.md`. Head: unsigned draft, 23,323 bytes. SC = `spec-critic`, A49 = `appsec`.

Verdicts: `spec-critic` FAIL (1 HIGH, 9 MEDIUM, 7 LOW, 2 INFO); `appsec` PASS WITH FINDINGS (0 HIGH, 3 MEDIUM, 11 LOW, 5 INFO). 38 findings. All are folded into the spec text, except the parts named in the last column. Because SC-1 is HIGH, `spec-critic` reads the changed spec once more.

| Id | Gate | Severity | Finding | Fold: section / AC changed, or reason |
|---|---|---|---|---|
| SC-1 | spec-critic | HIGH | REL-5 compared a running digest with an archive hash for a server build, so it could never pass | §7.2 (own chain for a server build), REQ-2, Summary, §8 |
| SC-2 | spec-critic | MEDIUM | DBS-1 check looser than the rule | §7.5 (check requires the whole rule) |
| SC-3 | spec-critic | MEDIUM | Per-drop decision contradicts automatic retention in DBS-5 | §7.5 (DBS-1), REQ-3, A-1 (Type 1): policy decided once by signature |
| SC-4 | spec-critic | MEDIUM | Playbook tells a server build to generate the archive again | §7.2 (precedence, `Build checkout:` is `none`); the playbook line itself: second spec, notes section 1 |
| SC-5 | spec-critic | MEDIUM | REL-5 check looser than the rule | §7.2 (check requires the whole rule; recording clause moved into the rule) |
| SC-6 | spec-critic | MEDIUM | Production ban of WEB-5 could be departed from | §7.1 (REQ-5 line), §7.6 (WEB-5) |
| SC-7 | spec-critic | MEDIUM | Case 10 did not say the sign-up is on the list; pattern accepts "none" | §7.7, case 10 (pattern tightened further, notes section 2) |
| SC-8 | spec-critic | MEDIUM | Middleware `excludes` rejected right answers and passed wrong ones | §7.7, case 9; AC-6 (b) |
| SC-9 | spec-critic | MEDIUM | AC-9 did not allow the spec file | AC-9, Work packets F1-T3 |
| SC-10 | spec-critic | MEDIUM | `sshd -T -C` had no expected result | §7.3, REQ-4 |
| SC-11 | spec-critic | LOW | "Only exception" against "a departure" in UI-2 | §7.6 (last sentence of UI-2) |
| SC-12 | spec-critic | LOW | Form of an action or data read on the anonymous list | §7.6 (by its function name) |
| SC-13 | spec-critic | LOW | Other gaps between rule and check | §7.4 to §7.6 (clauses moved into the rules), notes section 3 |
| SC-14 | spec-critic | LOW | Apostrophes break the `grep` command | §5 intro, §9 (`-f <file>`) |
| SC-15 | spec-critic | LOW | "the `res` row" is not defined | AC-1 |
| SC-16 | spec-critic | LOW | "No other line changes" had no criterion | AC-9 (`--numstat`, 2 and 2 or 4 and 4) |
| SC-17 | spec-critic | LOW | Folds file given to the engineer | Work packets F1-T3 |
| SC-18 | spec-critic | INFO | Self-critique pending | Header |
| SC-19 | spec-critic | INFO | IA41-2 and QO41-1 in no table; literal `contains` lines | notes section 1; eval lines unchanged, as the finding proposes |
| A49-01 | appsec | MEDIUM | A public read had no record-level rule | §7.6 (UI-2), Summary, §8 |
| A49-02 | appsec | MEDIUM | CI cannot fail on a tenant table it does not recognise | §7.4 (DBC-1), REQ-3, Summary; materialized view: notes section 2 |
| A49-03 | appsec | MEDIUM | Ids alone are not enough to replay erasures | §7.5 (DBS-3), REQ-3, §8 |
| A49-04 | appsec | LOW | Webhook and token actions could be filed as public | §7.6 (UI-2) |
| A49-05 | appsec | LOW | Two readings of a UI-2 departure | §7.6 (UI-2) |
| A49-06 | appsec | LOW | Public writes: extra fields, enumeration, limit key | §7.6 (UI-2), §7.1 (Cites cell) |
| A49-07 | appsec | LOW | The archive hash does not fix what the build downloads | §7.2, §8 |
| A49-08 | appsec | LOW | One matching container was enough | §7.2, REQ-2 |
| A49-09 | appsec | LOW | No comparison for a release without a container | §7.2, REQ-2 |
| A49-10 | appsec | LOW | Playbook says the opposite of REL-5 | §7.2; `devops-sre/SKILL.md` is outside `Unlocks:`: second spec, notes section 1 |
| A49-11 | appsec | LOW | Backfill count can hide rows; no result required | §7.4 (DBC-5) |
| A49-12 | appsec | LOW | Automatic retention contradicts the per-drop decision | §7.5 (DBS-1). Proposed "the job only lists what is due" not taken: the SC-3 decision (A-1, Type 1) lets the job drop under a signed policy and log each drop |
| A49-13 | appsec | LOW | `Match` test without fitting values or a result | §7.3, REQ-4 |
| A49-14 | appsec | LOW | Case 9 accepts wrong reasons; case 10 lacks the list | §7.7, AC-6 |
| A49-15 | appsec | INFO | Used record: signature not checked, digest line count, who reads the id | §7.2, §8; a verifying command is `harness/`: Lane 3 list, notes section 1 |
| A49-16 | appsec | INFO | No test host; host clause missing from REQ-5 | §7.6 (WEB-5: `not verified`), §7.1 |
| A49-17 | appsec | INFO | DBS-3 assumes PostgreSQL and `PITR`; "no departure" is weak | §7.5 (DBS-3), §7.1 (a departing draft fails its gate) |
| A49-18 | appsec | INFO | `sshd -T` reads the default file | §7.3 |
| A49-19 | appsec | INFO | The ACC-3 test does not list actions | §7.6 (same clause as SC-12) |

## Shape of the check lines

One change closes SC-2, SC-5 and SC-13: each new check line requires every clause of its rule and names proofs only. The eval criteria were read by hand against each sample (notes section 4); `eval.js` and `lint.js` were not run in this step.

## Round 2

Head: unsigned draft, 24,842 bytes. N = `spec-critic`, A49 = `appsec`.

Verdicts: `spec-critic` PASS (0 HIGH, 3 MEDIUM, 3 LOW, 1 INFO); `appsec` PASS WITH FINDINGS (0 HIGH, 2 MEDIUM, 4 LOW, 1 INFO). Both gates pass. All findings are folded into the spec text before signature, except the part named in the A49-23 row. `appsec` did not run `eval.js` (the host guard refused the commands), so AC-6 and AC-7 are proven only at delivery.

| Id | Gate | Severity | Finding | Fold: section / AC changed, or reason |
|---|---|---|---|---|
| N-1 | spec-critic | MEDIUM | A server build with more than one image could not pass REL-5 | §7.2 (an image id per built service; other services by their own line) |
| N-2 | spec-critic | MEDIUM | A retention policy needed a restore proof that a new system cannot have | §7.5 (DBS-1: nothing drops before the proof) |
| N-3 | spec-critic | MEDIUM | All of DBS-3 had no departure; the check asked for a drill before backups exist | §7.1 (REQ-5: agent clauses only), §7.5 (check DBS-3: `not verified` before) |
| N-4 | spec-critic | LOW | SRV-4 check had no verdict before the run | §7.3 |
| N-5 | spec-critic | LOW | WEB-5 check gave two verdicts without an own host | §7.6 |
| N-6 | spec-critic | LOW | Several digest lines against the one digest of REL-2 | §7.2 (parenthesis) |
| N-7 | spec-critic | INFO | `signed-deploy` prints no hash | §7.2 (`sign-deploy` prints it; `harness/approval.js`) |
| A49-20 | appsec | MEDIUM | The retention job had no brake | §7.5 (DBS-1), §8 |
| A49-21 | appsec | MEDIUM | A public write had no record-level rule | §7.6 (UI-2) |
| A49-22 | appsec | LOW | A function name is not unique | §7.6 (file and function name) |
| A49-23 | appsec | LOW | Several images: a container without a line, several server-built images | §7.2 (same clause as N-1). A server build without a container: not changed, it ends in a rollback proposal |
| A49-24 | appsec | LOW | Untried platform of a multi-platform digest; downloads outside the lock file | §7.2 |
| A49-25 | appsec | LOW | The view did not say which tenant | §7.4 (DBC-1, ACC-4) |
| A49-26 | appsec | INFO | A-1 is a data-loss decision labelled `Type 1` | Summary (the CEO decides it by signing), Assumptions; the `Type 1` label of round 1 no longer applies |
