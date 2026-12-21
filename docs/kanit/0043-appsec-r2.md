# AppSec report: spec 0043 | Round 2 (re-check)

- Spec: 0043 (deploy approval, Lane 3)
- Gate: appsec
- Round: 2 (re-check)
- Head: c6486e5 (code fix 3303eaa; after it, 905931b and c6486e5 change only docs, the spec delta and site/index.html)
- Verdict: PASS (no CRITICAL or HIGH). 2 LOW findings stay open.
- Open findings: 2 (CRITICAL 0 · HIGH 0 · MEDIUM 0 · LOW 2 · INFO 0): S-01 LOW (partly fixed), S-04 LOW (partly fixed). Closed: S-02, S-03, S-05, S-06, S-07.

Stop: B (code) | Base: 43f66a1 | Head: c6486e5

## Evidence run on c6486e5
- `node harness/test/deploy-approval.test.js`: exit 0, `DEPLOY APPROVAL TESTS GREEN: 157 passed, 0 failed` (AC-9 from 13 to 17: the S-03, S-05 and S-07 tests). No FAIL or SKIP lines. Log: `<scratchpad>/as43/r2-deploy.log`.
- `sh harness/test/guard.sh`: exit 0, `GUARD TESTS GREEN: 3564 passed, 0 failed` (3554 in round 1, plus 10 S-01 cases). Log: `<scratchpad>/as43/r2-guard.log`.
- Guard probes: own PreToolUse events fed to `harness/guard.js` at the head and to the 43f66a1 copy (`git archive` into `<scratchpad>/as43/r2/old`), in a throwaway workspace with `specs/` and no signature. Harness `<scratchpad>/as43/g.js`, commands `<scratchpad>/as43/r2/cmds-r2.txt`. Nothing ran against the real repo or real keys.
- `git diff --numstat 43f66a1 c6486e5 -- harness`: guard.js +2/-1, approval.js +14/-2, deploy-approval.test.js +14/-1, guard.sh +5/-0, README.md +5/-3.

## Final state per finding

### S-01 [LOW] OPEN, partly fixed. Guard line still misses ANSI-C escapes other than \xNN, and the README states it is closed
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

### S-02 [LOW] CLOSED
- README:308 names G-3/G-4 and gives the CEO check `git status --short harness/keys harness/approval.js`.
- A symlink planted before key setup defeats this check; tracked under S-04.

### S-03 [LOW] CLOSED
- Fix: approval.js:339-343. Before the rename, `dpSign` writes a used mark for the record it replaces (exclusive create, 0600), at the path `dpCheck` lstat()s at approval.js:249.
- Tests "S-03 replaced record has its used mark" and "S-03 put-back superseded record: not approved" pass.
- Regression review: a failed mark write other than EEXIST throws and dpSign exits 2 before the rename (fails closed); EEXIST is tolerated so re-signing over a put-back record still works; an unparsable old record gets no mark (`dpRecord` would refuse it anyway); the mark name is limited by `dpName` and a 32-hex nonce.
- Note (no finding): if the new record is later removed, `verify-deploy` on the old bytes prints "already used … deployed or failed" for a package that was only superseded. Wording only; fails closed.

### S-04 [LOW] OPEN, partly fixed. `test ! -e` passes on a dangling symlink; `cp` writes through it; `dpDeployPub` follows it
- Where: harness/README.md:298 (step 2) and harness/approval.js:200 (`fs.readFileSync(path.join(__dirname,"keys",f))`, with no lstat or O_NOFOLLOW, unlike `dpRead`).
- Fixed: step 1 has `env -u …` for all three variables plus NODE_OPTIONS, a `test ! -e` guard, and checks for the `Passphrase:` prompt and the ENCRYPTED header.
- Still open, reproduced in `<scratchpad>/as43/r2/ln`: `ln -sf <outside>/ln-target.pem deploy.pub.pem; test ! -e deploy.pub.pem` succeeds; `cp src.pem deploy.pub.pem` then writes the key into the link target.
- Attack: before setup, an agent plants a dangling symlink at `harness/keys/deploy.pub.pem` with an interpreter write (G-3/G-4). The CEO's step 2 passes, the CEO commits a mode-120000 entry, and the agent later rewrites the target with its own key. `dpDeployPub` follows the link, and `git status --short harness/keys` prints nothing because the link itself has not changed. The agent can then sign records that verify as `DEPLOY APPROVED`.
- LOW: needs a determined agent before setup plus the CEO committing a symlink (a mode-120000 entry also sends any PR to the CEO under rule 4).
- Recommendation: in `dpDeployPub`, read the keys through the same no-symlink path as `dpRead` (component lstat plus O_NOFOLLOW) and add a test; the README step can also use `test ! -e … && test ! -L …`.

### S-05 [INFO] CLOSED
- approval.js:306-307: a key that `createPrivateKey` opens without a passphrase exits 7; test passes. A really encrypted key still signs; an empty passphrase is still refused at :324.

### S-06 [INFO] CLOSED
- README:309 says the passphrase is the only protection; the 5-word rule is kept.

### S-07 [INFO] CLOSED
- approval.js:291 escapes `\p{Cc}`, `\p{Cf}`, U+2028 and U+2029, keeping only `\n`; astral Cf characters print as `\u{…}`; test "S-07 U+200B and U+061C printed escaped" passes. `dpEscape` is used only for the preview; the signature covers the raw bytes.
- Not escaped, not a finding: Zs spaces (U+00A0, U+3000) and invisible non-Cf characters (U+3164, U+034F).

## Regressions the fixes add (notes, no finding)
- False asks and denies, fail-safe: stripping quotes, `\` and `$` and the new `node approval` alternative turn some read-only commands into ask (default) and deny (auto), e.g. `cat harness/approval.js $sign`, `grep -n 'node approval sign' notes.md`, `echo node approval keygen done`, `grep -rn "approval.js\" sign" docs`. Usability, not security.
- No new bypass from the normalisation; it only widens the match.
- Rule 4 (process): deploy-approval.test.js has one changed line (a file new in 0043). The round-1 assertion "a second signature replaces the older record" keeps its text and condition and is not weakened.

## Not scanned
- DAST: not applicable. Dependency audit: nothing added.
- Not verified: the `~/.company/deploy-keys` dangling-symlink case for `keygen` (outside allowed reads). Real-key signing and the CEO's terminal flow (as §9 states).
- The spec delta (905931b) and site diff (c6486e5) were not opened (budget).

Accepted: none. This is the last round for LOW findings; S-01 and S-04 go to `docs/kanit/0043-folds.md` as residual risk. Because this delivery changes `harness/`, they still count as open, so the merge goes to the CEO with them.
