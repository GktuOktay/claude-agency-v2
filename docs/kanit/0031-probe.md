# 0031 P0 probe results

Spec: `specs/draft/0031-agency-tower-split.md`. Commands from `docs/kanit/0031-notes.md` (P0). Local read-only git; no network, no fetch, no gh, no docker, no env/config reads. Local refs may be stale (no fetch). Run 2026-12-12 by devops-sre. P = `showcase/agency-tower`. Output is counts and hashes only.

| # | Command | Output |
|---|---|---|
| 1 | `git subtree -h; echo $?` | exit 129 (installed; usage line `git subtree add --prefix=...`) |
| 2 | `git rev-parse origin/main origin/dev origin/test` | main `5a5d7303923c393fad8d9cda2102c713f69dd191`; dev `b3603e382d3f25ea1200edb9efd8da5301cd3b1a`; test `a49d202b2d9f2d974a4f69709f660d6385ffa0cf` |
| 3 | `git rev-parse origin/{main,dev,test}:P` | all three `93ed30f93c00c9611e2e76839b967403f30cc915` (trees equal) |
| 4a | `git rev-list --count origin/main -- P` | 166 |
| 4b | `git rev-list --count --no-merges origin/main -- P` | 133 |
| 5a | `git log --format=%ae origin/main -- P \| sort -u \| wc -l` | 1 distinct author email |
| 5b | `... \| sort -u \| grep -vc users.noreply.github.com` | 0 non-noreply emails |
| 6 | `git log -p origin/main -- P \| grep -cE '<secret patterns>'` | 0 |
| 7 | `git log --name-only --format= origin/main -- P \| grep -cE '(^\|/)\.env\|\.pem$\|\.key$'` | 0 |
| 8a | `git ls-tree -r -l origin/main P \| wc -l` | 250 files |
| 8b | `... \| awk '{s+=$4} END {print s}'` | 2051268 bytes |

All 8 commands were read-only and local; none skipped.

Findings:
- git subtree is installed, so D-1 (b) `filter-repo` is not forced.
- The three branch trees for P are equal, but the branch heads differ (main, dev and test are three different commits).
- The single author email is a GitHub noreply address, so no email rewrite is needed (0 non-noreply).
- No secret-pattern or key/env filename hits in P history.
- P is 250 files, about 2.05 MB.

## Round 2 (2026-12-12, devops-sre)

Dry run of §7.6 lines 1-9 (plus line 10 tree check) in a `mktemp -d` clone; `git fetch -q origin` ran (refs/remotes only). No gh, no push, no npm. Counts and hashes only. Temp clone removed.

| # | Check | Result |
|---|---|---|
| 1a | `<base>` (origin/main after fetch) | `5a5d7303923c393fad8d9cda2102c713f69dd191` (same as round 1) |
| 1b | `<split>` | `147521b395074b4f72d46893c34bc2f79dfb88bb` |
| 1c | `<tree>` = `<base>:showcase/agency-tower` | `93ed30f93c00c9611e2e76839b967403f30cc915`; `<split>^{tree}` equal: yes |
| 1d | origin/main, dev, test tower tree (line 10) | all equal `<tree>` |
| 1e | commits: split all / no-merges | 166 / 133; `<base> -- P` path count 166 / 133 (equal) |
| 2a | AC-2 §8 patterns over `git log -p -m <split>` (8.58 MB) | 0 hits for all 13 patterns |
| 2b | AC-2 path scan (`.env`/`.npmrc`/pem/key/p12/pfx) | 1 hit: `.npmrc` (one path, one commit, added in `97b7e05`). Content is 4 config keys (save-exact, registry, ignore-scripts, engine-strict), no `_authToken`, no credential. Benign, but AC-2 pass condition as written ("lists no path matching") FAILS on it. |
| 2c | AC-2 e-mail domains (author+committer, count of lines) | 332 `users.noreply.github.com`, 0 other |
| 2d | `Co-authored-by` trailers | 158 `anthropic.com` domain, 0 outside allow-list. NOTE: allow-list says `noreply@anthropic.com`; probe checked domain only, not the local part. |
| 3 | AC-3 both sides | 133 lines each, sha256 equal (`616965cb...`), `diff` empty. PASS. Path-simplified log on `<base>` and `<split>` agree here; no difference to explain. |
| 4 | C-3 block (lines 116-128 of spec, placeholders filled) | `zsh -n` exit 0; `bash -n` exit 0. `${B}^{commit}` and `refs/src/${b}:${P}` expand correctly in zsh. |

Findings:
- F1 (AC-2): the path class has 1 benign hit (`.npmrc`, config only). Propose: AC-2 path class excludes `.npmrc` by name only if the added blob has no `_authToken`/`:_auth`; or state "path hits are listed (count) and each is content-checked by the §8 patterns; stop only if the content hits". Otherwise the criterion fails and stops C-3 for a false positive.
- F2 (cosmetic): `git subtree split` writes 461 progress lines to stderr; QA/CEO output is noisy. Suggest `2>/dev/null` on line 8 only if exit status is kept (set -e still catches failure), or accept.
- F3: block does not remove its `mktemp -d` clone (cleanup is the runner's). On macOS `mktemp -d` ignores `$TMPDIR` env set in scratch; clone lands under `/var/folders/.../T`. No spec impact.
- F4: the scan in 2d should match the allow-list exactly (`noreply@anthropic.com`) not the domain; re-run with exact match before C-3.
