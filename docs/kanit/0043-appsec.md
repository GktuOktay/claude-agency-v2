# AppSec report: spec 0043 deploy approval | Rounds 1-3 + final re-check

Final state: final re-check after dev merge, head 0d78acc — PASS (guard.sh confirmation in QA re-check); open: S-01 LOW, S-04 LOW, S-R3-01 INFO (folded residuals, docs/kanit/0043-folds.md).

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

## Round 2 (re-check)

## AppSec report: spec 0043 | Round 2 (re-check)

- Spec: 0043 (deploy approval, Lane 3)
- Gate: appsec
- Round: 2 (re-check)
- Head: c6486e5 (code fix 3303eaa; after it, 905931b and c6486e5 change only docs, the spec delta and site/index.html)
- Verdict: PASS (no CRITICAL or HIGH). 2 LOW findings stay open.
- Open findings: 2 (CRITICAL 0 · HIGH 0 · MEDIUM 0 · LOW 2 · INFO 0): S-01 LOW (partly fixed), S-04 LOW (partly fixed). Closed: S-02, S-03, S-05, S-06, S-07.

Stop: B (code) | Base: 43f66a1 | Head: c6486e5

### Evidence run on c6486e5
- `node harness/test/deploy-approval.test.js`: exit 0, `DEPLOY APPROVAL TESTS GREEN: 157 passed, 0 failed` (AC-9 from 13 to 17: the S-03, S-05 and S-07 tests). No FAIL or SKIP lines. Log: `<scratchpad>/as43/r2-deploy.log`.
- `sh harness/test/guard.sh`: exit 0, `GUARD TESTS GREEN: 3564 passed, 0 failed` (3554 in round 1, plus 10 S-01 cases). Log: `<scratchpad>/as43/r2-guard.log`.
- Guard probes: own PreToolUse events fed to `harness/guard.js` at the head and to the 43f66a1 copy (`git archive` into `<scratchpad>/as43/r2/old`), in a throwaway workspace with `specs/` and no signature. Harness `<scratchpad>/as43/g.js`, commands `<scratchpad>/as43/r2/cmds-r2.txt`. Nothing ran against the real repo or real keys.
- `git diff --numstat 43f66a1 c6486e5 -- harness`: guard.js +2/-1, approval.js +14/-2, deploy-approval.test.js +14/-1, guard.sh +5/-0, README.md +5/-3.

### Final state per finding

#### S-01 [LOW] OPEN, partly fixed. Guard line still misses ANSI-C escapes other than \xNN, and the README states it is closed
- Where: harness/guard.js:776 (the normalisation only decodes `\\x[0-9a-fA-F]{2}`), harness/README.md:310.
- Fixed: every round-1 form is now `ask` in default mode and `deny` in auto mode: `$'sign-deploy'`, `\sign-deploy`, `""sign-deploy`, `$'\x73igned-deploy'`, `cd harness && node approval signed-deploy` and `\keygen`. Also newly caught: `'s'ign-deploy`, `$"sign-deploy"`, `$'\x6b'eygen` and `env node approval`.
- Still allowed in both default and auto mode (head; 43f66a1 gives the same result):

| Command | default | auto |
|---|---|---|
| `node harness/approval.js $'\163ign-deploy' p.md k.pem --expect abc` (octal) | allow | allow |
| `node harness/approval.js $'\u0073ign-deploy' p.md k.pem --expect abc` | allow | allow |
| `node harness/approval.js $'\153'eygen harness/keys --no-passphrase` | allow | allow |
| `node harness/approval.js {sign-deploy,} p.md k.pem --expect abc` (brace) | allow | allow |
| `node harness/approval.js ${X:-sign-deploy} p.md k.pem --expect abc` | allow | allow |
| `cd harness && node --no-warnings approval signed-deploy p.md …` | allow | allow |

  The shell really expands these forms (`echo $'\163ign-deploy' $'\u0073ign-deploy' $'\153'eygen` prints `sign-deploy sign-deploy keygen` in zsh; bash gives the same for the octal form).
- Impact: unchanged from round 1. `sign-deploy` still needs a TTY and the passphrase. Using up an approval through `signed-deploy` is the accepted §8 residual. `$'\153'eygen harness/keys --no-passphrase` runs in auto mode with no dialog and overwrites `harness/keys/ceo.pub.pem`; G-3/G-4 already give an agent that reach. That keeps this at LOW.
- New in this round: the documentation. README:310 says the `$'..'` forms of `sign-deploy`/`signed-deploy` were closed in 0043, but the octal and `\u` forms are still open. The same line says the guard does not see `\keygen`, which is now wrong in the safe direction (`\keygen` is denied in auto mode).
- The fix covers instances, not the class: it decodes \xNN only, not `\NNN`, `\uHHHH` or `\UHHHHHHHH`, and does not handle brace expansion, parameter defaults or node flags before the script name.
- Recommendation: use an allowlist — when the script word matches `approval(\.js)?` after normalisation, call `pathless(SIGNING_WHY)` unless the next word is exactly `verify` or `verify-deploy`; otherwise decode every ANSI-C escape before matching and add one guard.sh case per class. Either way, correct README:310.

#### S-02 [LOW] CLOSED
- README:308 names G-3/G-4 and gives the CEO check `git status --short harness/keys harness/approval.js`.
- A symlink planted before key setup defeats this check; tracked under S-04.

#### S-03 [LOW] CLOSED
- Fix: approval.js:339-343. Before the rename, `dpSign` writes a used mark for the record it replaces (exclusive create, 0600), at the path `dpCheck` lstat()s at approval.js:249.
- Tests "S-03 replaced record has its used mark" and "S-03 put-back superseded record: not approved" pass.
- Regression review: a failed mark write other than EEXIST throws and dpSign exits 2 before the rename (fails closed); EEXIST is tolerated so re-signing over a put-back record still works; an unparsable old record gets no mark (`dpRecord` would refuse it anyway); the mark name is limited by `dpName` and a 32-hex nonce.
- Note (no finding): if the new record is later removed, `verify-deploy` on the old bytes prints "already used … deployed or failed" for a package that was only superseded. Wording only; fails closed.

#### S-04 [LOW] OPEN, partly fixed. `test ! -e` passes on a dangling symlink; `cp` writes through it; `dpDeployPub` follows it
- Where: harness/README.md:298 (step 2) and harness/approval.js:200 (`fs.readFileSync(path.join(__dirname,"keys",f))`, with no lstat or O_NOFOLLOW, unlike `dpRead`).
- Fixed: step 1 has `env -u …` for all three variables plus NODE_OPTIONS, a `test ! -e` guard, and checks for the `Passphrase:` prompt and the ENCRYPTED header.
- Still open, reproduced in `<scratchpad>/as43/r2/ln`: `ln -sf <outside>/ln-target.pem deploy.pub.pem; test ! -e deploy.pub.pem` succeeds; `cp src.pem deploy.pub.pem` then writes the key into the link target.
- Attack: before setup, an agent plants a dangling symlink at `harness/keys/deploy.pub.pem` with an interpreter write (G-3/G-4). The CEO's step 2 passes, the CEO commits a mode-120000 entry, and the agent later rewrites the target with its own key. `dpDeployPub` follows the link, and `git status --short harness/keys` prints nothing because the link itself has not changed. The agent can then sign records that verify as `DEPLOY APPROVED`.
- LOW: needs a determined agent before setup plus the CEO committing a symlink (a mode-120000 entry also sends any PR to the CEO under rule 4).
- Recommendation: in `dpDeployPub`, read the keys through the same no-symlink path as `dpRead` (component lstat plus O_NOFOLLOW) and add a test; the README step can also use `test ! -e … && test ! -L …`.

#### S-05 [INFO] CLOSED
- approval.js:306-307: a key that `createPrivateKey` opens without a passphrase exits 7; test passes. A really encrypted key still signs; an empty passphrase is still refused at :324.

#### S-06 [INFO] CLOSED
- README:309 says the passphrase is the only protection; the 5-word rule is kept.

#### S-07 [INFO] CLOSED
- approval.js:291 escapes `\p{Cc}`, `\p{Cf}`, U+2028 and U+2029, keeping only `\n`; astral Cf characters print as `\u{…}`; test "S-07 U+200B and U+061C printed escaped" passes. `dpEscape` is used only for the preview; the signature covers the raw bytes.
- Not escaped, not a finding: Zs spaces (U+00A0, U+3000) and invisible non-Cf characters (U+3164, U+034F).

### Regressions the fixes add (notes, no finding)
- False asks and denies, fail-safe: stripping quotes, `\` and `$` and the new `node approval` alternative turn some read-only commands into ask (default) and deny (auto), e.g. `cat harness/approval.js $sign`, `grep -n 'node approval sign' notes.md`, `echo node approval keygen done`, `grep -rn "approval.js\" sign" docs`. Usability, not security.
- No new bypass from the normalisation; it only widens the match.
- Rule 4 (process): deploy-approval.test.js has one changed line (a file new in 0043). The round-1 assertion "a second signature replaces the older record" keeps its text and condition and is not weakened.

### Not scanned
- DAST: not applicable. Dependency audit: nothing added.
- Not verified: the `~/.company/deploy-keys` dangling-symlink case for `keygen` (outside allowed reads). Real-key signing and the CEO's terminal flow (as §9 states).
- The spec delta (905931b) and site diff (c6486e5) were not opened (budget).

Accepted: none. This is the last round for LOW findings; S-01 and S-04 go to `docs/kanit/0043-folds.md` as residual risk. Because this delivery changes `harness/`, they still count as open, so the merge goes to the CEO with them.

## Round 3 (CEO-approved, QA F-5 only)

## AppSec report: spec 0043 | Round 3 (CEO-approved, scope QA F-5 only)

- Spec: 0043
- Gate: appsec (code, stop B)
- Round: 3
- Head: 7b65290 (base 6e29eea)
- Verdict: PASS. No CRITICAL, HIGH, MEDIUM or LOW findings. One new INFO (S-R3-01); because harness/README.md is under harness/, rule 4 still counts it as open.
- Open findings: S-R3-01 [INFO]. S-01 and S-04 (LOW) stay as folded residuals in `docs/kanit/0043-folds.md` and were not reopened.

Summary: CRITICAL 0 · HIGH 0 · MEDIUM 0 · LOW 0 · INFO 1

### Scope check
- `git diff --numstat 6e29eea 7b65290`: `1 1 docs/kanit/0043-appsec.md`, `1 1 harness/README.md`. One line replaced in each, nothing else changed.
- harness/README.md:297 (step 1): only the closing sentence changed. It used to name the literal PEM header; it now says to confirm the header word `ENCRYPTED` with `head -n 1 "$HOME/.company/deploy-keys/ceo.key.pem" | grep -q ENCRYPTED`. The leading `test ! -e "$HOME/.company/deploy-keys"`, the `env -u COMPANY_TEST_MODE -u COMPANY_TEST_PASSPHRASE -u COMPANY_NO_PASSPHRASE -u NODE_OPTIONS` prefix and the `Passphrase:` prompt check are unchanged.
- harness/README.md:298 (step 2): `test ! -e harness/keys/deploy.pub.pem` unchanged. The S-04 text is not weakened.
- docs/kanit/0043-appsec.md:66: same rewording of the recommendation line; nothing else changed.

### The check catches an unencrypted key
Throwaway ed25519 PKCS8 PEM keys in `<scratchpad>/as43r3` (same format `keygen` writes, harness/approval.js:57-59, `type: "pkcs8"`, `cipher: "aes-256-cbc"`):
- Unencrypted key (`openssl genpkey -algorithm ed25519`): `grep -c ENCRYPTED` on line 1 = `0`; `… | grep -q ENCRYPTED || echo CHECK-FAILS-unencrypted` printed `CHECK-FAILS-unencrypted`.
- Encrypted key (same plus `-aes-256-cbc`, throwaway passphrase): `grep -c` = `1`; `… && echo CHECK-PASSES-encrypted` printed `CHECK-PASSES-encrypted`.
- A missing key file: `head` errors, grep gets no input, the check fails safe.
- Substring matching is looser than the old exact-header text, but an unencrypted PKCS8 header does not contain `ENCRYPTED`. A traditional-format encrypted key carries `ENCRYPTED` on line 2 and would fail the check; `keygen` never writes that format and the failure is safe.
- Backstop unchanged: harness/approval.js:304-305 `sign-deploy` refuses a key whose text has no `ENCRYPTED` or that opens without a passphrase (exit 7).

### Findings
#### S-R3-01 [INFO] The CEO check prints nothing whether it passes or fails | harness/README.md:297
- Evidence: `head -n 1 <plain key> | grep -q ENCRYPTED` and the same on the encrypted key both print nothing; only the exit status differs, which a default interactive prompt does not show.
- Impact: the CEO could see no output and take a failure as a pass. Very low exploitability: an unencrypted key would have to be written first, which the `env -u` prefix and the `Passphrase:` prompt check guard against, and `sign-deploy` refuses an unencrypted key at approval.js:304.
- Recommendation: make the result visible, e.g. `head -n 1 "$HOME/.company/deploy-keys/ceo.key.pem" | grep -q ENCRYPTED && echo OK` ("OK must be printed").
- Disposition: no fix round is allowed after round 3; for the CEO: a one-line README edit under a fresh decision, or an accepted residual. Counts as open for rule 4 either way.

### Not scanned
Dependencies, secrets history and dynamic scans: out of scope for a two-line docs diff. No code path changed.
Artifacts: throwaway test keys at `<scratchpad>/as43r3/plain.pem` and `<scratchpad>/as43r3/enc.pem`; they protect nothing.

## Final re-check after dev merge (CEO-approved audit bundle A-1..A-3)

- Spec: 0043 · Gate: appsec (B, code review) · Round: final re-check after Round 3 · Head: 0d78acc (base 7b65290)
- Verdict: PASS for code and merge review. `guard.sh` rerun did not finish within the budget; the QA re-check on 0d78acc confirms its final line.
- Open findings: 3 (CRITICAL 0 · HIGH 0 · MEDIUM 0 · LOW 2 · INFO 1): S-01 LOW, S-04 LOW, S-R3-01 INFO, folded residuals (`docs/kanit/0043-folds.md`). Accepted: S-01, S-04, S-R3-01. Because this delivery changes `harness/`, they still count as open for exception 1. No new findings.

Summary (new): CRITICAL 0 · HIGH 0 · MEDIUM 0 · LOW 0 · INFO 0

### 1. The merge did not touch the 0043 security code
- `git diff --stat 7b65290 0d78acc -- harness/approval.js harness/guard.js harness/test/deploy-approval.test.js harness/test/guard.sh` printed nothing.
- `git diff --stat 9cdfc7a^2 0d78acc -- harness .claude` lists only the 0043 Unlocks files (approval.js +214, guard.js +3, deploy-approval.test.js +473, guard.sh +21, run.sh +5, README +27, devops-sre SKILL) plus 2 lines in routing.md: the merge result equals dev plus the 0043 delta, with no foreign change to 0038's `harness/loop.js`, `harness/bin/usage-report.js`, `harness/bin/site-data.js` or the 0039 skill refs.
- harness/README.md: since 7b65290 only the suite list (:262, two loop fixtures) and a new 0038 section (:320-325) change. The 0043 section (:286-310), key setup (:296-301) and `Sınırlar` (:303-310) are intact.

### 2. 0038 loop.js and the 0043 guard deploy rule do not interact
- `.claude/settings.json` registers `loop.js` (:66) and `guard.js` (:75, matcher `Bash`, `|| exit 2`) as separate PreToolUse hooks.
- `harness/loop.js` only exits 0 or 2 and writes nothing to stdout (no `permissionDecision`), so it cannot turn guard's deny or ask into an allow; its only effect is an extra refusal (fails closed for a deploy command).
- Its state files (`company-budget-*`, `company-loop-*` under `COMPANY_LOOP_DIR` or `os.tmpdir()`, `O_NOFOLLOW`, 0600) do not overlap `approvals/`, the deploy record or the used mark.
- loop.js fails open on its own errors: 0038 scope, gated there; does not weaken guard.
- The budget brake fired in this session at 16/20 while guard ran independently on the same call.

### 3. The routing.md resolution adds nothing security-relevant
- Against dev, the head drops `Order reasons: ...` and adds `After each handback compare its Head: ...`, both from 0043 commit 359fc8c as §7.3 prescribes; `.claude/rules/routing.md` is in `Unlocks:`.
- The same-head principle still holds through CLAUDE.md rule 4 and the `Fix rounds:` line.

### Tests (w43, head 0d78acc)
- `node harness/test/deploy-approval.test.js`: `DEPLOY APPROVAL TESTS GREEN: 157 passed, 0 failed`; no FAIL or SKIP.
- `sh harness/test/guard.sh`: not finished within the budget; every visible line `ok` through `REQ-11 corpus`. guard.js and guard.sh are byte-identical to 7b65290, where the suite was green. Final line confirmed by the QA re-check.

Not scanned: dependency audit (none added), DAST (not applicable), 0038 and 0039 content (gated under their own specs).
