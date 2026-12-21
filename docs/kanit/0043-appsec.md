# AppSec report: spec 0043 deploy approval | Round 1

- Spec: 0043 (signed deploy approval, Lane 3)
- Gate: appsec (B, code review before delivery)
- Round: 1
- Head: 516a48e (0043 code is 38e35e2..359fc8c. `git diff --stat 359fc8c 516a48e` on the 8 files in scope prints nothing, so the merge and the 0037 move do not touch them.)
- Verdict: PASS. Nothing is CRITICAL or HIGH, so no stop and no CEO escalation. Seven findings are open. This delivery changes `harness/`, so until they are fixed, folded or accepted, this report does not meet the "no open finding" condition of exception 1 in `CLAUDE.md` rule 4.
- Open findings: 7 (CRITICAL 0 · HIGH 0 · MEDIUM 0 · LOW 4 · INFO 3): S-01 LOW, S-02 LOW, S-03 LOW, S-04 LOW, S-05 INFO, S-06 INFO, S-07 INFO

Stop: B (code) | Base: 38e35e2 | Head: 516a48e
Summary: CRITICAL 0 · HIGH 0 · MEDIUM 0 · LOW 4 · INFO 3

## Tests run (fresh, at head 516a48e)
- `node harness/test/deploy-approval.test.js`: exit 0, `DEPLOY APPROVAL TESTS GREEN: 153 passed, 0 failed` (AC-1 4, AC-2 20, AC-3 13, AC-4 1, AC-5 13, AC-6 5, AC-7 9, AC-8 7, AC-9 13, AC-10 16, AC-11 52). No FAIL lines, no SKIP lines. Log: `<scratchpad>/as43/deploy.log`.
- `sh harness/test/guard.sh`: exit 0, `GUARD TESTS GREEN: 3554 passed, 0 failed`. Log: `<scratchpad>/as43/guard.log`.
- Guard probes: own PreToolUse events fed to `harness/guard.js` from a throwaway workspace (`<scratchpad>/as43/g.js`, `cmds*.txt`). Nothing was run against the real repo or the real keys.

## What was checked and found sound
- **Domain separation.** Each signature kind has its own prefix: `company-deploy-approval-v1\n`, `company-approval-v1\n` and `company-desk-event-v1\n`. None is a prefix of another. AC-7 proves all six cross-kind directions.
- **Key separation.** `dpDeployPub()` (approval.js:199) compares the SPKI DER of the two keys and refuses a deploy key equal to `ceo.pub.pem`. It accepts only ed25519.
- **Record parsing.** `dpRecord` requires the exact field set, so a `__proto__` key or any extra key makes the record malformed. It checks every field's type and pattern, requires strict ISO dates, and requires canonical base64 of exactly 64 bytes. OpenSSL enforces S < L, so the signature cannot be altered into a second valid form.
- **One use.** The mark is created exclusively (`wx`, 0600) and then the record is deleted. Of two calls started together exactly one passes (AC-5).
- **Paths.** Each path component is checked for a symlink, and the file is opened with `O_NOFOLLOW` and checked with `fstat`. Size is capped and each file is read once. Values come from the verified record or are constrained by 7.1, so printed shell commands are safe; the script path goes through `dpQ`.
- **Environment.** The `dp*` code reads no environment variable.
- **Key handling.** The private key is read only after the terminal check. Nothing in the diff signs on export.
- **Secrets.** The diff contains no private key, token or passphrase. Test keys are generated at run time in `mkdtemp` and removed on exit.
- **Removed lines.** `git diff --numstat` shows 0 removed lines in `approval.js`, `guard.js` and `harness/test/`.
- **Dependencies.** None added; Node built-ins only.

## Findings

### S-01 [LOW] The new guard line misses several shell quoting forms that REQ-8 covers
- Where: harness/guard.js:775 (the base `SIGNING` at guard.js:288 has the same gap)
- Evidence: decisions from `guard.js` at head, in a workspace with `specs/` and no signature.

| Command | default | auto |
|---|---|---|
| `node harness/approval.js sign-deploy p.md k.pem --expect abc` | ask | deny |
| `node harness/approval.js $'sign-deploy' p.md k.pem --expect abc` | allow | allow |
| `node harness/approval.js \sign-deploy p.md k.pem --expect abc` | allow | allow |
| `node harness/approval.js ""sign-deploy p.md k.pem --expect abc` | allow | allow |
| `node harness/approval.js \signed-deploy …` and `$'\x73igned-deploy' …` | allow | allow |
| `script -q /dev/null node harness/approval.js \signed-deploy docs/ops/p.md …` | allow | allow |
| `node harness/approval.js \keygen harness/keys --no-passphrase` | allow | allow |
| `cd harness && node approval signed-deploy …` (no slash, accepted by REQ-8) | allow | allow |

- Impact: `$'…'` is a quoted subcommand, which REQ-8 says must be caught like an unquoted one; the backslash and `""` forms are shell quoting too. `sign-deploy` through these forms still needs a terminal and the passphrase, so no forgery follows. `signed-deploy` through `script` uses up an approval (the residual already accepted in §8). `\keygen <dir> --no-passphrase` runs in `auto` mode with no dialog and overwrites `<dir>/ceo.key.pem` and `<dir>/ceo.pub.pem`; with `<dir>` = `harness/keys` it replaces the spec-signing public key that policy.js:391/406 trusts. The `\keygen` gap predates 0043, and README G-3/G-4 already give the same reach (`node -e` writes are allowed in `auto`). That, plus the passphrase and terminal controls, keeps this at LOW.
- Recommendation: before matching line 775, remove `\`, empty `""`/`''` pairs and the `$` of `$'`, or widen the match. Add one `guard.sh` case per form. Otherwise name these forms in README Sınırlar as accepted bypasses.

### S-02 [LOW] The README limit claims `deploy.pub.pem` is locked for agents; an interpreter write in `auto` mode is allowed
- Where: harness/README.md:308; spec §8 last residual line.
- Evidence: in `auto` mode the guard returns `allow` for `python3 -c 'open("harness/keys/deploy.pub.pem","w").write("x")'` and for `node -e 'require("fs").writeFileSync("harness/keys/ceo.pub.pem","x")'`. `approval.js` is also in the same working tree (G-3, G-4).
- Impact: a determined agent can put its own public key in `deploy.pub.pem` and sign a record with its own key in a script; `verify-deploy` then prints `DEPLOY APPROVED` for a package the CEO never signed. The signed spec accepts "whoever can replace deploy.pub.pem can approve". The defect is that the stated protection is wider than what holds.
- Recommendation: change README:308 to name G-3/G-4; add a CEO-side check before trusting `DEPLOY APPROVED`: `git status --short harness/keys harness/approval.js` prints nothing in the main checkout; optionally, `verify-deploy` and `signed-deploy` refuse when the working copy of `harness/keys/deploy.pub.pem` differs from `HEAD`.

### S-03 [LOW] A superseded approval is not revoked; an earlier record for the same app, version and target stays usable for 24 hours
- Where: harness/approval.js:332 (`renameSync` replaces the record); harness/approval.js:249 (only the mark for this record's own nonce is checked).
- Evidence (from reading the code; not run, because it needs a signed record from a terminal): when the CEO signs a revised package, the older record is overwritten, but no mark is written for its nonce. If a copy of the older record and the older package bytes are put back at the same paths, every check in `dpCheck` passes.
- Impact: a deliberate actor can bring back a package the CEO meant to replace within 24 hours. It needs an intentional copy, not an accident.
- Recommendation: in `dpSign`, before the rename, if a record exists at `recRel` and parses, create its `<app>__<nonce>.used.sig.json` mark (exclusive create). Add one test. Otherwise add the case to README Sınırlar.

### S-04 [LOW] The key setup steps are not proof against the environment or a planted path
- Where: harness/approval.js:17 (`COMPANY_TEST_MODE`/`COMPANY_TEST_PASSPHRASE` replace the prompt) and :55 (`COMPANY_NO_PASSPHRASE`); harness/README.md:297–298; spec §10 steps 1–2.
- Evidence: REQ-7 protects only the three deploy commands. `keygen` reads all three variables. If the CEO's shell has `COMPANY_TEST_MODE=1` and `COMPANY_TEST_PASSPHRASE` set, step 1 encrypts the new deploy key with that known passphrase and never prompts (fails open). `COMPANY_NO_PASSPHRASE=1` fails safe (`sign-deploy` exits 7). `keygen` overwrites existing keys and follows a symlinked target directory; the `cp` in step 2 writes through a symlink planted at `harness/keys/deploy.pub.pem`.
- Impact: low. Each case needs the CEO's shell environment or the paths to have been changed first.
- Recommendation: step 1 `env -u COMPANY_TEST_MODE -u COMPANY_TEST_PASSPHRASE -u COMPANY_NO_PASSPHRASE -u NODE_OPTIONS node harness/approval.js keygen …` after `test ! -e` on the target directory; after step 1 confirm a `Passphrase:` prompt appeared and the first line of `ceo.key.pem` names an ENCRYPTED private key (the PEM header word `ENCRYPTED`; check with `head -n 1 <file> | grep -q ENCRYPTED`); before step 2 `test ! -e harness/keys/deploy.pub.pem`.

### S-05 [INFO] The "key is encrypted" check is a text match
- Where: harness/approval.js:303 (`/ENCRYPTED/.test(pem)`)
- Evidence: a plaintext PKCS#8 PEM preceded by the line `ENCRYPTED` matches, and `crypto.createPrivateKey({key, passphrase: "anything"})` accepts it.
- Impact: needs a plaintext key that matches `deploy.pub.pem`, i.e. the key is already exposed. Only REQ-2's robustness is affected.
- Recommendation: if `crypto.createPrivateKey({ key: pem })` succeeds without a passphrase, exit 7.

### S-06 [INFO] The deploy key's encryption is only as strong as the passphrase
- Where: harness/approval.js `keygen` (pkcs8, `aes-256-cbc`); PBKDF2, 16-byte salt, 2048 iterations.
- Impact: an encrypted key read by a process running as the same user (G-4) can be attacked offline. The §10 rule of 5 random words (about 64 bits) is adequate; a weaker passphrase would not be.
- Recommendation: keep the 5-word rule; say plainly in the README that the passphrase is the only protection.

### S-07 [INFO] The package preview leaves some invisible format characters unescaped
- Where: harness/approval.js:289 (`dpEscape`)
- Evidence: the escaped set leaves out U+200B–U+200F, U+2060–U+2064, U+061C and U+180E.
- Impact: the signature still covers the exact bytes; only the CEO's reading of the preview is affected.
- Recommendation: escape every `\p{Cf}` character (keeping `\n`); add a test case.

## Notes (no finding)
- The gap between the per-component `lstat` and `open` for parent directories (approval.js:162–177), and between the symlink re-check and the rename in `dpSign`, is the known G-20 class. The final component is protected by `O_NOFOLLOW`.
- `NODE_OPTIONS` or any preload can change any Node tool (same class as README line 199). The deploy commands themselves read no environment variable.
- `require("./harness/approval.js")` from `node -e` does not run `main()`; `node harness/approval.js -- signed-deploy` prints the usage error. Neither is a bypass.

## Not scanned
- DAST: not applicable (no server, no network surface). Dependency audit: nothing added.
- Real-key use, the CEO reading the package, and what a server runs: not proven, as §9 states.
- S-03: established by reading the code; not run.

Accepted: none. Each LOW and INFO stays open until the next round or a fold.
