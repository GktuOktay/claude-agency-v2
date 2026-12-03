# Spec 0021 CEO steps (run in your own terminal after the delivery PR merges; agents do not run these)

1. Check the repository is public (protection available):
   `gh repo view --json isPrivate,visibility`
2. Create `dev` and `test` at main's tip:
   `git fetch origin && git push origin origin/main:refs/heads/dev origin/main:refs/heads/test`
3. Protect `main` and `test` (replace OWNER/REPO; confirm required context name `check` with
   `gh api repos/OWNER/REPO/commits/<sha>/check-runs --jq '.check_runs[].name'`):
```
for b in main test; do gh api -X PUT repos/OWNER/REPO/branches/$b/protection --input - <<'EOT'
{"required_status_checks":{"strict":false,"contexts":["check"]},"enforce_admins":false,"required_pull_request_reviews":{"required_approving_review_count":0},"restrictions":null,"allow_force_pushes":false,"allow_deletions":false}
EOT
done
```
4. Protect `dev` against force and deletion only:
```
gh api -X PUT repos/OWNER/REPO/branches/dev/protection --input - <<'EOT'
{"required_status_checks":null,"enforce_admins":false,"required_pull_request_reviews":null,"restrictions":null,"allow_force_pushes":false,"allow_deletions":false}
EOT
```
5. Verify (AC-9): `git ls-remote --heads origin dev test`; for b in main test:
   `gh api repos/OWNER/REPO/branches/$b/protection --jq '.allow_force_pushes.enabled,.enforce_admins.enabled,.allow_deletions.enabled,.required_pull_request_reviews.required_approving_review_count'`
   expect false,false,false,0. For dev: false,false,false and `.required_status_checks` = null.
