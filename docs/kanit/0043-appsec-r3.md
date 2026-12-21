# AppSec report: spec 0043 | Round 3 (CEO-approved, scope QA F-5 only)

- Spec: 0043
- Gate: appsec (code, stop B)
- Round: 3
- Head: 7b65290 (base 6e29eea)
- Verdict: PASS. No CRITICAL, HIGH, MEDIUM or LOW findings. One new INFO (S-R3-01); because harness/README.md is under harness/, rule 4 still counts it as open.
- Open findings: S-R3-01 [INFO]. S-01 and S-04 (LOW) stay as folded residuals in `docs/kanit/0043-folds.md` and were not reopened.

Summary: CRITICAL 0 · HIGH 0 · MEDIUM 0 · LOW 0 · INFO 1

## Scope check
- `git diff --numstat 6e29eea 7b65290`: `1 1 docs/kanit/0043-appsec.md`, `1 1 harness/README.md`. One line replaced in each, nothing else changed.
- harness/README.md:297 (step 1): only the closing sentence changed. It used to name the literal PEM header; it now says to confirm the header word `ENCRYPTED` with `head -n 1 "$HOME/.company/deploy-keys/ceo.key.pem" | grep -q ENCRYPTED`. The leading `test ! -e "$HOME/.company/deploy-keys"`, the `env -u COMPANY_TEST_MODE -u COMPANY_TEST_PASSPHRASE -u COMPANY_NO_PASSPHRASE -u NODE_OPTIONS` prefix and the `Passphrase:` prompt check are unchanged.
- harness/README.md:298 (step 2): `test ! -e harness/keys/deploy.pub.pem` unchanged. The S-04 text is not weakened.
- docs/kanit/0043-appsec.md:66: same rewording of the recommendation line; nothing else changed.

## The check catches an unencrypted key
Throwaway ed25519 PKCS8 PEM keys in `<scratchpad>/as43r3` (same format `keygen` writes, harness/approval.js:57-59, `type: "pkcs8"`, `cipher: "aes-256-cbc"`):
- Unencrypted key (`openssl genpkey -algorithm ed25519`): `grep -c ENCRYPTED` on line 1 = `0`; `… | grep -q ENCRYPTED || echo CHECK-FAILS-unencrypted` printed `CHECK-FAILS-unencrypted`.
- Encrypted key (same plus `-aes-256-cbc`, throwaway passphrase): `grep -c` = `1`; `… && echo CHECK-PASSES-encrypted` printed `CHECK-PASSES-encrypted`.
- A missing key file: `head` errors, grep gets no input, the check fails safe.
- Substring matching is looser than the old exact-header text, but an unencrypted PKCS8 header does not contain `ENCRYPTED`. A traditional-format encrypted key carries `ENCRYPTED` on line 2 and would fail the check; `keygen` never writes that format and the failure is safe.
- Backstop unchanged: harness/approval.js:304-305 `sign-deploy` refuses a key whose text has no `ENCRYPTED` or that opens without a passphrase (exit 7).

## Findings
### S-R3-01 [INFO] The CEO check prints nothing whether it passes or fails | harness/README.md:297
- Evidence: `head -n 1 <plain key> | grep -q ENCRYPTED` and the same on the encrypted key both print nothing; only the exit status differs, which a default interactive prompt does not show.
- Impact: the CEO could see no output and take a failure as a pass. Very low exploitability: an unencrypted key would have to be written first, which the `env -u` prefix and the `Passphrase:` prompt check guard against, and `sign-deploy` refuses an unencrypted key at approval.js:304.
- Recommendation: make the result visible, e.g. `head -n 1 "$HOME/.company/deploy-keys/ceo.key.pem" | grep -q ENCRYPTED && echo OK` ("OK must be printed").
- Disposition: no fix round is allowed after round 3; for the CEO: a one-line README edit under a fresh decision, or an accepted residual. Counts as open for rule 4 either way.

## Not scanned
Dependencies, secrets history and dynamic scans: out of scope for a two-line docs diff. No code path changed.
Artifacts: throwaway test keys at `<scratchpad>/as43r3/plain.pem` and `<scratchpad>/as43r3/enc.pem`; they protect nothing.
