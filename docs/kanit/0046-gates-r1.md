# 0046 — pre-signature gates, round 1

| Gate | Verdict | Findings |
|---|---|---|
| `spec-critic` | PASS (no HIGH+), NOT CLEAN | 3 MEDIUM (K-1 to K-3), 7 LOW (K-4 to K-10) |
| `appsec` | PASS (no HIGH+), NOT CLEAN | 2 LOW (T-1, T-2), 4 INFO (T-3 to T-6) |

Both read the unsigned draft (repo 30d3b8c), code reading only. All 16 findings are folded into the draft in one round; there is no HIGH+, so no second round.

| Id | Severity | Changed | Folded |
|---|---|---|---|
| K-1 | MEDIUM | CB-3; test CB-4(c) | yes |
| K-2 | MEDIUM | test CB-2 (run in state `other`) | yes |
| K-3 | MEDIUM | CB-2 (link text, not resolved) | yes |
| K-4 | LOW | CB-3 | yes |
| K-5 | LOW | CB-4 (not on `hooks: failed`, order, no-line case) | yes; cut line recognised as in T-5 |
| K-6 | LOW | CB-4; test CB-4(b); Assumptions; Out of scope | yes |
| K-7 | LOW | CB-2; Security and operations | yes; the character rule is T-2's, which is wider |
| K-8 | LOW | CB-5 (`http://127.0.0.1:<port>`) | yes |
| K-9 | LOW | Test and evidence (intro, row CB-2) | yes |
| K-10 | LOW | Out of scope | yes |
| T-1 | LOW | CB-8 (new); test CB-8; Security; Work packets | yes |
| T-2 | LOW | CB-2; test CB-2 and CB-4(b); Security | yes; newline and tab stay in installer lines |
| T-3 | INFO | CB-3 | yes; covered by K-4's sentence |
| T-4 | INFO | test CB-1 (third case) | yes |
| T-5 | INFO | CB-4 | yes for the cut rule; the optional `links: failed` marker is not folded, K-6's ending replaces it |
| T-6 | INFO | CB-5 | yes |

Added while folding, beyond the finding texts:

- CB-8 reads `project.yml` again for every config, not only a kept one (T-1 named the kept config): a regenerated config would otherwise overwrite a concurrent edit.
- CB-8 runs after the existing safety check, so the existing `unsafe_file` refusals keep their line.
- CB-4 keeps the count of other hooks on the `hooks:` line when it ends `onboard: links failed`.
- Test CB-4(b) puts U+202E in a parent directory name, so the replacement in installer lines has a test.
- Test CB-8 has a second case for a `project.yml` edit.

T-1 test feasibility: `harness/test/fixtures/penpot/pty-seq.py` cannot change a file between the prompt and the answer. The existing `.agency` swap case in `onboard.test.js` already writes its own pty script at run time that does; the CB-8 cases do the same. No new fixture file, no change to an existing line, `Unlocks:` unchanged.
