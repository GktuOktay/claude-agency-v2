# Spec 0046: internal audit, round 1 (before the commit)

(Saved by the main session from the unit's handback; the unit has no Write tool.)

Base `d92dbca` plus an uncommitted change. Verdict: CLEAN with conditions. Pinned sha256:
- `harness/bin/agency.js` `51aadf77c8556f3db7e5563df0b4fabf41ef3822475f79ae84c03ab5a2633b84`
- `harness/test/fixtures/agency/onboard.test.js` `99377c5091bf6a270c3687e3d946272c16c10ca27e8936bbd5f03516d703523f`
- `harness/test/fixtures/agency/modes.test.js` `8526cf1ab280486648cb16291529ab4bd46474ae5364623b2480e293ae601cd8`

## Evidence
- Spec signature: `approval.js verify` gave `APPROVED`.
- Suite not re-run (by brief). `run-green2.log` ends `agency: 583 passed, 0 failed`; QA round 2 ties it to these hashes.
- `run-red.log`, `run-mutations.log`, `run-mut-a.log` and `run-mut-b.log` read; they match the reports.

## Conformance (sampled: CB-2, CB-4, CB-8)
| Criterion | Code (`agency.js`) | Test (`onboard.test.js`) | Result |
|---|---|---|---|
| CB-2 | 269-276, 341-347 | `cb2`; M7 turns the `target:` case red | met |
| CB-4 | 514-524 | `cb4` (a), (b), (c); unfixed code red | met; F-1 follows the signed text |
| CB-8 | 479-494 | `cb8`, three cases; M8 turns the state case red | met |

The list logic matches `install-project.sh` (links, exclude block, old entry). No behaviour beyond CB-1 to CB-8 found. CB-5 to CB-7 were seen failing when broken.

## Scope
- Changed: the three `Unlocks:` files, plus `docs/kanit/0046-folds.md` and `0046-notes.md` (work packet).
- `install-project.sh` unchanged. Deleted lines under `harness/test/`: 0 (`modes` 43/0, `onboard` 153/0).

## Findings
| Id | Severity | Finding | Triage | Action |
|---|---|---|---|---|
| F-1 | LOW | Backslash in the project path gives a false `links failed` | real, accepted residual | Rating and record correct. CB-4 names the exact start of the merge line, the installer's `echo` rewrites it, and PB-1 freezes the installer, so the code follows the signed text. Matching the line another way would change CB-4. |
| F-4 | INFO | `Hooks:` prints a state read earlier than the compared one | real, deferred | Rating and record correct |
| F-5 | INFO | Two writes the list does not name | real, deferred | Rating and record correct; both need hand-made state |
| F-6 | INFO | No test for the cleaned directory part of `remove:` lines | real, deferred | In QA round 2 only; see A-1 |
| A-1 | INFO | `0046-folds.md` lacks F-6, still says "open until QA round 2 confirms" and counts "3 LOW, 2 INFO" | real, fix before commit | QA or business-analyst adds the F-6 fold and states that F-2 and F-3 are closed |
| A-2 | INFO | The two cases added in the fix round were not run against the unfixed `agency.js`, as "Test and evidence" asks of new CB-2 and CB-8 cases | real, accepted | M7 and M8 show each can fail, and the unfixed code has neither the filter nor the re-check |
| A-3 | INFO | `0046-notes.md` is stale (581 passed, `onboard` 140/0, no fix round) | real, deferred | Update with the folds |

Noise: QA probe scripts ran `onboard` with a temporary HOME from script files, and `mut.js` wrote a temporary test copy into the clone (removed). No refusal preceded these actions, and the pinned hashes hold.

## Process
- Maker and verifier are separate: engineers wrote, QA verified, this unit has no write tool and changed nothing. The author of the folds file cannot be told from the file.
- Refusals: the notes list four for the engineers (1 to 3 shortened, not verbatim), QA round 1 lists one. None was repeated.
- Refusals 1 and 2 (heredoc edit, compound test run) were followed by another route to the same end: Edit/Write and the spec's test commands. The notes and the audit brief say the CEO allowed this on 2026-12-23. This unit cannot verify that approval from any other source.
- Limits: `agency.js` and `onboard.test.js` are within it. `modes.test.js` is not named in it; its last write (13:53) precedes the red run, so it appears to predate the refusals (inference from file times).
- Audit's own calls: no guard refusal. One signature check run from the wrong folder returned `NOT APPROVED: spec not readable`; rerun as `cd <signed copy> && node ...` returned `APPROVED`.

## Conditions for the later commit
1. The committed blobs of the three files have the hashes above. Any change voids this report and re-runs the gates.
2. The commit also carries the signed spec byte-identical in `specs/active/` (not in the audited clone), `0046-qa.md` with both rounds (the folds cite that name), the corrected folds, the notes and this report. Nothing else. The subject names 0046.
3. `sh harness/test/agency.sh` runs again on the merged base (0045 order). If the merge touches any of the three files, the gates run again.
4. The full `harness/bin/check` passes on the PR head. Neither it nor lint has been run for this change.
5. The merge into `main` is asked from the CEO (Lane 2 change under `harness/test/`). The reports name content hashes, not a commit SHA; state the PR head SHA when asking.
6. The delivery record carries the CEO's 2026-12-23 decision and the F-1 residual.

## Scorecard
Fix rounds: 1 (tests only). QA: 3 LOW (2 closed, 1 accepted), 3 INFO. Audit: 3 INFO. Deleted test lines: 0. Token use: not measured.
