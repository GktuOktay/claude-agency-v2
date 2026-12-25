# 0051 — appsec code review (stop B)

```
Spec: 0051
Gate: appsec
Round: 1
Head: 37de1fc0a07fef904444274e0dd9cac19c6e5507
Verdict: pass
Open findings: 3
Result: PASS WITH FINDINGS
```

Base: `cb61444`. Lane 3.
Summary: CRITICAL 0 · HIGH 0 · MEDIUM 0 · LOW 1 · INFO 2.
No finding needs a stop. All three are open. This delivery changes `harness/`, so an accepted LOW or INFO still counts as open.

Without write access to `approvals/` or the deploy private key, the only wrong exit 0 I found is S51-1. The digest look-alikes in S51-3 also give exit 0, but there the package text itself is what the CEO signed. Replay protection in `verify-deploy` and `signed-deploy` is not weaker, for old or new marks.

## Checks

| AC / threat area | Evidence | Status |
|---|---|---|
| Protected functions byte-identical (AC-15) | `git diff -U0` on `approval.js`: no removed line. Hunks go in after base lines 111, 282, 340 and 347. Base ranges are `verify`/`verifyBuffer` 32-50, `sign` branch 65-87, `dpRecord`/`dpMessage` 207-219, `dpCheck` 230-252. All hunks are outside them. No new `require`, no new top-level statement, no name declared twice | ok |
| Signed spec on this code | `approval.js verify` on the 0051 spec prints `APPROVED` | ok |
| Forged or changed mark | Suite: changed `expiresAt` and a foreign key give `signature invalid`. Probe: a desk-event signature made with the same key gives `signature invalid` (domain prefix holds) | ok |
| Moved, copied or replaced mark | Suite: other nonce name, other package path, other app prefix and a `sign-deploy` mark all exit 1. Probe: an upper-case nonce in the name gives `record malformed` with the fixed text | ok |
| Expired, never used | Moved to the mark name without `usedBy`: `use not recorded`, exit 1. With `usedBy` set by hand: accepted in section 8, not reopened | ok |
| Live-record check | Mode 000, symlink, dangling symlink, oversized, directory, and same nonce with `usedBy`: all `live record still present`, exit 1. FIFO: see S51-2. State after an interrupted use: see S51-1 | S51-1, S51-2 |
| Live record not signature-checked | A live record with another nonce and a bad signature, or with the nonce as an array, gives exit 0. This needs write access to `approvals/`, where deleting the live record does the same. Covered by section 8, no finding | ok |
| JSON oddities | `__proto__` (two forms), `toJSON`, `format` as a string, `commit` or `usedBy` as an array, `usedBy: null`, newline in the signature, 30,000-level nesting: `record malformed`. `nonce` as an array: `signature invalid`. `packageSha256` as an array, BOM, `null`, array root: ignored. Duplicate keys: the last one wins and is the one checked. All exit 1, except a duplicate `usedBy` whose last value is `signed-deploy` (same as setting it by hand) | ok |
| Mark file type and size | Directory, FIFO, symlink, symlinked `approvals/`, mode 000, 65,537 bytes: `no used record`, exit 1, no hang | ok |
| TOCTOU | `dpRead` opens with `O_NOFOLLOW`, then `fstat`, and reads that descriptor. The mark is parsed from one read, the package is hashed and parsed from one buffer. Swapping a mark for a FIFO between `lstat` (386) and `open` (179) can only hang the command. By reading | ok |
| Terminal injection | Printed fields are the validated package fields, the digest (fixed character set), the file name (fixed pattern or fixed text) and `signedAt` after an exact ISO round trip. ESC in `signedAt` gives `-`. ESC and a newline in the name give `(unexpected file name)` | ok |
| Digest line | CRLF, lone CR, NUL at the end, NBSP after the colon, 900 KB name: refused. A second line hidden behind CR: `several`. Lines of about 900 KB finish in at most 123 ms. Look-alikes: S51-3 | S51-3 |
| Mark writes | `wx` and mode 600 unchanged, suite checks 600. Order is still mark, unlink, print. A crash before the mark leaves the live record untouched. A crash with an empty mark: `verify-deploy` says `already used`, `used-deploy` says `no used record` | ok |
| Replay | Record put back beside an old or a new mark: `already used`. New mark moved to the live name: `record malformed` on both commands. Old mark moved: as in section 8 | ok |
| Installer trial | `HOME` and `CLAUDE_HOME` point below a `mkdtemp` folder before the first installer call, and `sh()` passes `HOME` again. The installer removes only entries that are links, with plain `rm`. The clean-up is `fs.rmSync` on the temporary folder, which removes links and not their targets. After the run, `git status` on `harness`, `.claude`, `README.md` and `profiles` is empty | ok |
| `GIT_CONFIG_*` in `lint-rules.sh:8` | Two keys, `gc.auto` and `maintenance.auto`, for this script and its children only. They replace a caller's own `GIT_CONFIG_COUNT` set; nothing in `harness/` or `.github/` sets one. No hook, identity or signing key is touched | ok |
| Secrets | Pattern scan of the added lines (private keys, AWS, GitHub, Slack, JWT) plus a read of all `password`, `token`, `secret` and home-path hits: none. Test keys are made at run time | ok |
| Dependencies | No manifest or lock file is tracked and no `require` is added, so there is nothing to audit | ok |

Runs on this head:

| Command | Result | Log |
|---|---|---|
| `node harness/test/deploy-approval.test.js` | `DEPLOY APPROVAL TESTS GREEN: 218 passed, 0 failed` | `scratchpad/s51/deploy.log` |
| `DESK_TIMING=skip node harness/test/fixtures/desk/rollout.test.js` | `rollout: 80 passed, 0 failed` | `scratchpad/s51/rollout.log` |
| `sh harness/test/lint-rules.sh` | `LINT RULE TESTS GREEN: 715 passed, 0 failed` | `scratchpad/s51/lint-rules.log` |
| `scratchpad/s51/probe.js` (throwaway keys and folders) | results in the table above | not logged |

## Findings

| Id | Severity | file:line | Finding | Action |
|---|---|---|---|---|
| S51-1 | LOW | `harness/approval.js:345`, `:376`, `:286-288` | An interrupted `signed-deploy` later reads as a valid use | One README sentence, or accept |
| S51-2 | INFO | `harness/approval.js:374` (through `:179`) | A FIFO at the live record name hangs `used-deploy` | One added line, or accept |
| S51-3 | INFO | `harness/approval.js:358` | Look-alike digest lines are not counted as a second line | Wider pattern plus test rows, or accept |

### S51-1 [LOW] An interrupted `signed-deploy` later reads as a valid use
**What:** `signed-deploy` writes the mark with `usedBy: "signed-deploy"` before it removes the live record. If it stops there (crash, or the removal fails), no `DEPLOY APPROVED` is printed. `used-deploy` then correctly says `live record still present, approval not released`.

That answer depends only on the live record. The CEO's natural next step is a new signature. `sign-deploy` finds the mark already there and ignores `EEXIST` (line 345), so the mark keeps `signed-deploy`. It then replaces the live record with one that has another nonce, and the condition on line 376 no longer holds.

**Evidence** (probe, valid signatures, states built by hand):
```
step 1, mark + live record with the same nonce:  exit 1  live record still present, approval not released
step 2, live record replaced by a new signature: exit 0  USED DEPLOY RECORD VALID ... | used by signed-deploy
step 2, verify-deploy:                           DEPLOY APPROVED ...   (the new approval is still unused)
live record deleted by hand instead:             exit 0  USED DEPLOY RECORD VALID ...
```
That `sign-deploy` leaves the mark as it is comes from reading line 345. I did not run it through a terminal.

**Impact:** a use that never released an approval is reported as used, without anyone editing a mark. The code follows the state table in 7.2, but the threat table in section 8 does not list this case. No deploy right is gained: the package is signed by the CEO, the old nonce stays dead, and the note line says a deploy is not proven. It needs a rare interruption, hence LOW.

**Minimal fix:** one sentence in `harness/README.md`, "Sınırlar", and a fold: after an interrupted `signed-deploy`, a new signature or removal of the live record makes the old mark read as used. I do not recommend rewriting the mark in `sign-deploy`. That would break the exclusive create of 7.1, and it would turn a real use into "replaced" when an old record was put back.

### S51-2 [INFO] A FIFO at the live record name hangs `used-deploy`
**What:** `dpMarks` checks the file type before it opens a mark, but the live record goes straight to `dpRead`. That opens without `O_NONBLOCK`, so a FIFO blocks before the type check on line 181.

**Evidence:** probe "live is a FIFO": no output, killed after 5,007 ms. The other unreadable forms gave exit 1 in about 50 ms.

**Impact:** no wrong answer, only a hang, and it needs write access to `approvals/`. By reading, `verify-deploy` has the same weakness at line 234, from before 0051. Section 7.2 says a live record that cannot be read gives `live record still present`.

**Minimal fix:** one added line before line 374 that uses `lstat` and returns that state when the entry exists and is not a regular file. This keeps the "no removed line" rule. Add one test row.

### S51-3 [INFO] Look-alike digest lines are not counted as a second line
**What:** a line counts only if it holds `release digest` with exactly one ordinary space. One correct line plus a second line written differently gives exit 0 instead of `several Release digest: lines`.

**Evidence:** exit 0 in the probe with a second line that has:
- two spaces between the words
- an NBSP
- a zero-width space
- a NUL or an invalid UTF-8 byte
- a Cyrillic letter
- a full-width colon with no 64-hex value

**Impact:** small. The rule in 7.2 is written this way, the CEO signs the whole text, and the command prints the value it used. The realistic case is a typing slip, such as two spaces, in a package with several services: one service's digest is confirmed and the other goes unmentioned.

**Minimal fix:** match `/release[\W_]*digest/i`, slice after the actual match length, and accept `：` as a colon. Add rows for two spaces and NBSP. This only refuses more, so it can go in as a fold on AC-10. Look-alike letters stay open.

## Not run / not proven
- `signed-deploy` and `sign-deploy` were not run through a terminal by me. The suite does that with its own driver. I did not start a pseudo-terminal, because the company guard forbids it.
- A real crash between mark and unlink, and a real `lstat`/`open` race: judged by reading and by hand-built states.
- `run.sh`, `guard.sh`, `loop.sh`, `agency.sh`, `host-gate.sh`, the full check and CI: not run here (QA). The 20-run timing case of `rollout.test.js` was skipped (`DESK_TIMING=skip`).
- `docs/kanit/0051-break.md` says the AC-3 (a) break case and the AC-1 `onboard` run were not done, and that AC-7 trial 2 needs a repeat. That is for QA.
- Secret scan: the diff only, not the repository history.
- Other projects' `approvals/` folders and the real `~/.claude`: not looked at.
- Dynamic scan: not applicable, there is no server.
- The guard refused no command of mine.

## Round 2

```
Spec: 0051
Gate: appsec
Round: 2
Head: d7cb49730a515150da4514e4900b7a101b900ac1
Verdict: pass
Open findings: 3
Result: PASS WITH FINDINGS
```

Stop B (code). Round 1 head: `37de1fc0a07fef904444274e0dd9cac19c6e5507`. Base: `cb61444`. Lane 3.
Open: CRITICAL 0 · HIGH 0 · MEDIUM 0 · LOW 2 (S51-1, S51-4) · INFO 1 (the rest of S51-3).
Accepted: S51-1
Accepted: S51-3 (look-alike letters only)
S51-4 is new and not accepted by a fold yet. This delivery changes `harness/`, so accepted findings still count as open.

### Status of the round 1 findings

| Id | Severity | Status | Evidence |
|---|---|---|---|
| S51-1 | LOW | Accepted residual, still open | The answer of `used-deploy` is unchanged, as the fold says. The sentence is at `harness/README.md:312`. It covers both triggers (new signature, live record removed), but its advice is ambiguous: S51-4 |
| S51-2 | INFO | Fixed | `harness/approval.js:374-376`. A FIFO at the live name now gives exit 1 and `live record still present, approval not released` in 30 ms (round 1: killed after 5 s). The suite has a FIFO row and a directory row |
| S51-3 | INFO | Fixed, except the accepted rest | `harness/approval.js:358`. Two spaces, NBSP, zero-width space, NUL, no space, underscore, U+FFFD, CR and the full-width colon all give `several Release digest: lines` and exit 1. A Cyrillic letter still gives exit 0, accepted in the fold |

### Checks

| AC / threat area | Evidence | Status |
|---|---|---|
| Protected functions byte-identical (AC-15) | `git diff -U0 cb61444 d7cb497 -- harness/approval.js`: no removed line. The four hunks go in after base lines 111, 282, 340 and 347, as in round 1, all outside `verify`, `verifyBuffer`, the `sign` branch, `dpRecord`, `dpMessage` and `dpCheck` | ok |
| Signed spec | `approval.js verify` on `specs/active/0051-harness-open-items.md` prints `APPROVED` | ok |
| Pattern running time | Eight packages just below 1 MiB: `release` plus 1,040,000 spaces, the same with `_ ` and a cut-off `diges`, `release_` repeated, 1,030 times `release` plus 1,000 spaces, separators only, `release digest` repeated, separators plus 63-hex runs, an NBSP run. Slowest: 62 ms for the whole process | ok |
| False `several` on normal text | Still valid beside one good line: `Release notes. Digest: ...`, `Release: 1.2.3`, `Digest: sha256:...`, `Compare the image digest before release: yes`. Newly refused: `This release. Digest: ...`, `New release (digest: ...)`, a table row `Release`, `Digest` with a colon, `Release/digest check: ...`, `docs/release-digest.md: ...`. This follows the fold and only refuses more (exit 1, compare by hand). No other line of the package template in the devops-sre playbook matches | ok |
| Colon only between the words | `Release: digest none` is not counted, because no colon or 64-hex value follows `digest`. With a 64-hex value it would count (by reading). Matches the rule in the fold | ok |
| Symlinked live record | Link to the same record, to another valid record, to nothing, to a FIFO: all exit 1, `live record still present` | ok |
| `lstat` error other than "not found" | Fault injection with EACCES, EIO and ELOOP on `lstat` only. Live record present: exit 1. Live record absent: exit 0, which is right, because `open` then reports ENOENT. Error on both `lstat` and `open`: exit 1. The empty `catch` hides nothing, `dpRead` decides | ok |
| `lstat`/`open` race | Live record swapped just before `open`. For a symlink to a record with another nonce, or a directory: exit 1. For a FIFO: the command hangs and gives no wrong answer. This needs write access to `approvals/` and exact timing; same as the mark case in round 1, no finding | ok |
| Live record check unchanged otherwise | Regular live record with another nonce: exit 0. Mode 000: exit 1 | ok |
| Tests not weakened | `deploy-approval.test.js`: 19 lines added, 0 removed. README: 1 added, 0 removed | ok |
| Secrets | Pattern scan of the added lines in `37de1fc..d7cb497` (private keys, AWS, GitHub, Slack, JWT, home paths, password, token, secret): three hits, no secret. Two are report text. One is the made-up passphrase of a key the test generates | ok |
| Dependencies | No manifest, lock file or `require` added, nothing to audit | ok |

Runs on this head (`git diff d7cb497 -- harness` is empty before and after):

| Command | Result | Log |
|---|---|---|
| `node harness/test/deploy-approval.test.js` | `DEPLOY APPROVAL TESTS GREEN: 228 passed, 0 failed` | `scratchpad/s51/deploy-r2.log` |
| `node probe-r2.js` (throwaway keys and folders, in the scratchpad) | results in the table above | `scratchpad/s51/probe-r2.log` |

### New finding

| Id | Severity | file:line | Finding | Action |
|---|---|---|---|---|
| S51-4 | LOW | `harness/README.md:312` | The README points to a line that two commands print | Accept as residual and correct the sentence in the next harness spec |

#### S51-4 [LOW] The README points to a line that two commands print
**What:** the new sentence says that, to be sure, one looks at the `DEPLOY APPROVED` line in the deploy output. `verify-deploy` and `signed-deploy` print exactly the same line. Both call `dpApproved`, at `harness/approval.js:262` and `:289`. Step 1 of every deploy package runs `verify-deploy` first and `signed-deploy` after it (`.claude/skills/devops-sre/SKILL.md:50`).

**Evidence:** after a `signed-deploy` that stopped between mark and unlink, the deploy output already holds one `DEPLOY APPROVED` line, from `verify-deploy`. The missing one is the second. The sentence does not say which command must have printed it. It also leaves out what the fold asks for: that no approval was released in this case.

**Impact:** in the one case the sentence is written for, a reader can take the `verify-deploy` line as proof of a completed use. No deploy right is gained and no command answers differently. It needs the same rare interruption as S51-1, hence LOW.

**Minimal fix:** one replaced sentence, for example: "Yarıda kesilen bir `signed-deploy` onay vermez; ama sonra yeni imza atılır ya da canlı kayıt silinirse eski işaret "used by signed-deploy" görünür. Emin olmak için deploy çıktısında `signed-deploy` komutundan sonra gelen `DEPLOY APPROVED` satırına bakılır; `verify-deploy` aynı satırı basar, o kanıt değildir."

### Not run / not proven
- `signed-deploy` and `sign-deploy` were not run through a terminal by me; the suite does that with its own driver. A real crash between mark and unlink was not produced. S51-4 rests on the code and the playbook step order.
- The race and the `lstat` errors were made by fault injection in a throwaway copy, not by a real parallel process or a real disk error.
- `rollout.test.js`, `lint-rules.sh`, the other shell suites, the full check and CI were not run in this round. The changed files under `harness/` are `README.md`, `approval.js` and `deploy-approval.test.js`.
- `docs/kanit/0051-qa.md` and the change to `docs/kanit/0051-break.md` were not reviewed, only covered by the secret scan.
- Secret scan: the diff only, not the repository history.
- Dynamic scan: not applicable, there is no server.
- No command of mine was refused.

