# 0031 P2 split proof

Counts only. No addresses, matched values or home paths.

- base = `5a5d7303923c393fad8d9cda2102c713f69dd191` (origin/main after `git fetch origin`)
- tree = `93ed30f93c00c9611e2e76839b967403f30cc915`
- split = `147521b395074b4f72d46893c34bc2f79dfb88bb`
- owner = `GktuOktay`

## Results (run in a throwaway clone, removed afterwards; §7.6 lines 1-10 without the gh guard and push)
- AC-1: lines exit 0; `git rev-parse <split>^{tree}` equals `<tree>`.
- AC-2: pattern matches over `git log -p -m <split>`: 0 lines. Path-class hits: 1 (`.npmrc`); `.npmrc` blobs in history: 1, containing `_auth`, `_authToken` or a pattern: 0. Author/committer addresses outside allow-list: 0. `Co-authored-by` trailers: 158, exactly `noreply@anthropic.com`: 158, other: 0.
- AC-3: `<base>` tower history 133 lines, `<split>` 133 lines; sha256 equal (prefix 616965cbb5c98dd4).
- AC-4: ref snapshot sha256 before = after (prefix b312c7c18b6f5b8a), snapshot taken after the initial fetch.
- AC-6: tower tree at origin/main, origin/dev, origin/test equals `<tree>` (3 of 3). Other specs in `specs/active/` naming the tower path: 0 (only 0031 itself is active).

## C-2 (CEO, empty private repo)
```bash
gh repo create GktuOktay/agency-tower --private
```

## C-3 (CEO, paste from the agency checkout root)
```bash
( set -e
B="5a5d7303923c393fad8d9cda2102c713f69dd191"; P=showcase/agency-tower; R="GktuOktay/agency-tower"; A="$PWD"
git fetch -q origin
d="$(mktemp -d)"; git clone -q --no-local --no-checkout "$A" "$d/a"; cd "$d/a"
for b in main dev test; do git fetch -q origin "+refs/remotes/origin/${b}:refs/src/${b}"; done
git cat-file -e "${B}^{commit}"
git checkout -q --detach "$B"
S="$(git subtree split --prefix="$P" "$B")"; T="$(git rev-parse "${B}:${P}")"
test "$(git rev-parse "${S}^{tree}")" = "$T"; echo "$S"
for b in main dev test; do test "$(git rev-parse "refs/src/${b}:${P}")" = "$T"; done
test "$S" = "147521b395074b4f72d46893c34bc2f79dfb88bb"
test "$(gh repo view "$R" --json visibility,isEmpty -q '.visibility+" "+(.isEmpty|tostring)')" = "PRIVATE true"
git push "https://github.com/${R}.git" "${S}:refs/heads/main" )
```
