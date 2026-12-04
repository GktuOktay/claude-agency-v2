AppSec report: 0019 penpot-setup, re-check of S-01..S-04 (raised at 1235e69) | Stop: B (code) | Base: 1235e69 | Head: f8174c84e03cfcd303e9fbb5d4d88484f826e2ce
Summary: CRITICAL 0 · HIGH 0 · MEDIUM 0 · LOW 0 · INFO 1 (new)
Verdict: PASS

S-01 [MEDIUM] CLOSED. .claude/settings.json:29-57 — cwd-relative deny patterns (**/penpot/.env, **/penpot/docker-compose*.yaml) removed. Read/Edit/Write/Grep/Glob are denied on ~/.local/share/penpot/**, ~/Desktop/Projects/penpot/**, //**/penpot/**/.env and //**/penpot/**/docker-compose*.yaml; ~/.config/penpot/** kept. Bash denied for *~/.local/share/penpot*, *Projects/penpot*, *penpot/.env* (fold N-3). Evidence: `sh harness/test/penpot.sh` 406 passed, 0 failed; [real settings] checks cover 5 paths x 5 tools; control path ~/Desktop/Projects/other/.env matches no entry; the 3 Bash entries each match a command; README deny list equals settings.

S-02 [LOW] CLOSED as accepted residual risk. harness/README.md:322 states the pty/`script` bypass and the bypass by an unmatched command prefix. Test "README S-02 ... residual text" ok.

S-03 [LOW] CLOSED.
- `grep process.env` in harness/bin/penpot-setup.js, harness/bin/penpot/*.js, harness/bin/agency-config.js finds only install.js:47 PENPOT_HOME (permitted by CB-2).
- Test seams are module-call arguments: penpot-setup.js main(argv, mo), agency-config.js main(argv, mo), link({timeoutMs}). CLI entries pass no seams.
- pinFile honoured only with a loopback --base-url (install.js:220, 239).
- VERSION_RE (install.js:176, 241) runs before every use of pin.version (:186 URL, :249 path, :257 .env); `$` without m flag rejects a trailing "\n".
- Evidence: seams tests ok (static env-read check; hostile PENPOT_PIN_FILE ignored; hostile default URL gets 0 requests; versions "../x", "2.17", "2.17.2/..", "2.17.2\n" give pin_violation with no file, network or docker call).

S-04 [LOW] CLOSED as accepted residual risk. harness/README.md:322 states another local user can bind loopback port 9001 first; the identity check cannot prove the real Penpot.

New:
N-4 [INFO] harness/test/fixtures/penpot/driver.js:10-13 is a committed second entry point calling main(args, mo) with caller-chosen options; its command line matches no Bash deny pattern. No new capability: the /dev/tty gate still applies (install.js:140, link.js:54, agency-config.js:634); pinFile still needs a loopback base; non-loopback link URL already reachable via --base-url with tty confirm (link.js:147). S-02 residual class. Optional fix: add Bash(*fixtures/penpot/driver.js*) to the deny list.

Test-coverage note (not a finding): PENPOT_SETUP_TIMEOUT_MS and PENPOT_ADD_WAIT_MS checked only by static grep; hostile run covers up and detect, not link/add timing.

Diff hygiene: no path under approvals/ or .github/workflows/; every changed file mode 100644.

Not scanned / not verified: Claude Code's permission engine (pattern-level only; APFS case/symlink untested, accepted as N-2); dependency audit (no dependency change); DAST (not run).
