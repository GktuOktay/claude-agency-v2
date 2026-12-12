# AppSec report: spec 0031 agency-tower split (pre-signature)

Stop: A · Base: e3533fd; history scans at origin/main 5a5d730 · Saved by the main session from the appsec handback (unit has no Write).
Summary: CRITICAL 0 · HIGH 0 · MEDIUM 3 · LOW 4 · INFO 3 · Verdict: PASS; fold S-01..S-03 before signature.

- S-01 [MEDIUM] Nested clone's `.git/` is not hard-denied: harness/policy.js:204 row 1 matches `.git` only at the root or a `.claude/worktrees/*` root; `showcase/agency-tower/.git/hooks/post-checkout` is row 6. With a signed active spec, an agent could write a hook or `core.fsmonitor`/`core.hooksPath` that runs in the CEO's terminal. Fix: §8 names the surface; (a) row-1 match at any depth in policy.js (enforcement change) or (b) known gap in harness/README.md plus accepted residual risk.
- S-02 [MEDIUM] C-3 checks content, not destination; visibility/emptiness checked only after the irreversible push. Fix: before `git push`: `test "$(gh repo view <owner>/agency-tower --json visibility,isEmpty -q '.visibility+" "+(.isEmpty|tostring)')" = "PRIVATE true" &&`.
- S-03 [MEDIUM] REQ-4 has no mechanical control: guard.js:648 `toProtected` covers `main` only and never checks the remote URL; guard.js:701 `gh api` counts as a write only with explicit `-X`. Push to another branch of a non-origin URL and `gh api ... -f` pass. Not in the README known gaps. Fix: §8 says REQ-4 is instruction-only; AC re-runs the AC-5 `ls-remote` (exactly `HEAD` and `refs/heads/main` = `<split>`) at the final gate head; separate harness item for both gaps.
- S-04 [LOW] Throwaway clone cannot see `<base>` (same as C-1). Fix: fetch `<base>` explicitly and `git cat-file -e <base>^{commit}` before the split.
- S-05 [LOW] AC-2 scan gaps (6 patterns, no merge diffs, author e-mails only). Extra scan on origin/main tower path: 0 hits, 0 non-noreply committer e-mails, 0 home paths, 0 binaries. Fix: add `-m` or per-blob scan, the extra token/key/IP/credential-URL classes, committer and trailer e-mails.
- S-06 [LOW] Checking out a pre-0031 commit can overwrite and delete files in the ignored nested clone (documented git behaviour, not reproduced). Fix: README run note and C-5: commit tower work or move the clone aside first.
- S-07 [LOW] AC-14 runs npm on the remote HEAD. Fix: check `git -C showcase/agency-tower rev-parse HEAD` = `<split>` first.
- I-01 [INFO] §7.2 edit accurate; after the move three, @types/three, vitest, jsdom have no version watch: add a `create_issue` to the AC-12 block.
- I-02 [INFO] Tree: 250 text files; no credential, CLAUDE.md, `.claude/` or `.github/`.
- I-03 [INFO] Rollback sound; agency history never rewritten.

Not scanned: secret file names beyond .env/.pem/.key; gitleaks/trufflehog absent; GitHub side; S-06 repro; dependency audit (no new dependency).
