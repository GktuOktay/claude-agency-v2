Spec: 0056
Gate: appsec
Round: 2
Head: 6a83ed062d042899d25d0a17a89166b46756b897
Verdict: pass
Open findings: 2
Result: PASS. CRITICAL 0, HIGH 0, MEDIUM 0, LOW 2 (both accepted), INFO 0

Stop: B (code review, delivery). Round 1 head: 1bfef6b55098001bc50950078d3c27b21e65de23. In `.claude`, only `software-architecture/refs/adopt.md` changed between the two heads (ADP-2, ADP-6, ADP-7, ADP-13).

| AC / threat area | Evidence | Status |
|---|---|---|
| Signed block equals the delivered file (AC-1) | The `sed ... \| diff` command of AC-1 printed nothing. A separate byte comparison of both blobs at this head is equal. Size 12,281 bytes, limit 12,288. | pass |
| Delivered patterns are the tested ones | P3, its joined end and P4, extracted from the delivered file, equal the literals in the test script byte for byte. The script builds P2 from the spec text and holds no literal for P1, so P1 and P2 are proven by the rerun, not by a literal comparison. | pass |
| Rerun with the delivered patterns | New test repository, git 2.54.0 (Apple), 45 made-up secret lines and 32 harmless ones. P1 4 of 4, P2 16 of 16, P4 3 of 3. P3 lists 20 of 22; P3 with its end lists 17 of 22 (see S-13, S-14). | pass |
| Search forms | For every pattern the tree, history, message and new-file forms gave the same set, with no error line. | pass |
| No value is printed | None of the test values appeared in the output of any form. | pass |
| Commands usable as written | One tree (P3 with its end), one history (P4) and one message (P1) command were run directly, with only `-C <repo>` added. The guard allowed all three. They printed only `file:line`, commit and file, or commit. | pass |
| Patterns valid, no single quote (part of AC-9) | Four pattern lines. No pattern holds a single quote. Each returns 0 or 1, never 128; run against a test file, not `README.md`. | pass |
| S-05 locale | `LC_ALL=C` stands before every `git grep`, `git log` and `cut` of a secret search in ADP-6 and ADP-13. | closed |
| S-06 commit messages | ADP-6 has the message search. Tag messages are named as not covered. | closed |
| S-07 path starting with `-` | ADP-2 sends such a path into no command. ADP-5 extends this to every command that takes a path from the repository. | closed |
| QA-1, S-08 to S-11 | P1 to P4 and the joined end are delivered. `SECRET_KEY`, `AWS_SECRET_ACCESS_KEY` and a URL with an empty user name are found. The long hyphenated names are no longer hit. | closed |
| Secret scan of 14f4ca6..6a83ed0 | All five searches over 467 added lines, the commit messages and each commit's patch: 0 hits. | pass |
| Modes and links in the same range | 12 files, all mode 100644. No symlink, no submodule. | pass |

What the changed text newly allows:
- A source file with only `name only` places may be read, and its directory may be graphed. Config, data and text files stay closed. This is S-14.
- P3 hits in the adopt reports no longer fail the ADP-13 check by themselves. They are listed and the checker reads each place. P1, P2 and P4 must still find nothing. No finding.
- `<dir>` in ADP-7 is a top-level source folder, never the root, and a found secret still excludes the whole directory. No finding.
- False alarms remain in the safe direction: 3 of 32 harmless lines through P3 with its end and 1 through P4. Each costs a question to the CEO.

| Id | Severity | file:line | Finding | Action |
|---|---|---|---|---|
| S-13 | LOW | `.claude/skills/software-architecture/refs/adopt.md`, ADP-6, P3 | Two forms are not listed at all: `secret_key_base: <value>` and `<password><value></password>`. Evidence: test cases `m-railsbase` and `m-tag` are missed by P3 in all four forms. Impact: if nothing else names the file, a unit may open it and the value enters its context. LOW because the patterns are a stated minimum and ADP-6 tells `appsec` to add patterns for the stack. | Accepted: S-13. For a Rails or XML-configured product, the ADP-6 brief should ask for these two forms. |
| S-14 | LOW | same file, ADP-6, P3 `name only` | Some real secrets are only `name only`: a short one, one with spaces, and an unquoted all-letter value after `key: `. Evidence: cases `m-short`, `m-phrase` and `m-yamlword` are listed by P3 but not by P3 with its end. Impact: in source code the file may be read and graphed, with no HIGH stop and no rotation request. The third form is usual in YAML, where the file stays closed but the secret is not reported as found. LOW because the place is still listed in `secrets.md` and the rule says "In doubt: found secret". | Accepted: S-14. The signed text chooses this trade so that ordinary login code does not stop every survey. |

Accepted: S-13
Accepted: S-14

## Not run / not proven
- Linux git and a real repository: not run. The results hold for git 2.54.0 (Apple) and made-up lines.
- The CEO's signature on this head's copy of the spec: not verified by this gate.
- Dependency audit: not run. The delivery adds no dependency or manifest.
- The 0055 files merged into this branch (`harness/bin/waiting.js`, `harness/test/waiting.sh`, `harness/README.md`): not reviewed here, they belong to the 0055 gate.
- A search for home paths in the 0056 documents: not run. The budget hook stopped the call at 24 of 30 and it was not repeated.
- One guard refusal: the AC-1 command with an exit-status `echo` and a `wc` appended was refused because of a glob word. The AC-1 `sed ... | diff` command without those additions was allowed; its result is above.
- Record difference: `docs/kanit/0056-gates-r1.md` says 42 made-up secret lines, the test script holds 45. No effect on the result.

---
For the main session, not part of the report file:
- The residual had no finding ids before. I gave it S-13 and S-14 because shape B counts accepted LOW findings as open. So `Open findings` is 2, not 0. If a changed file of this PR is in the protected set, that count sends the merge to the CEO.
- Rerun script: <scratch>/appsec56r2/run.py (its test repository is next to it). Nothing was written to the worktree under review.
