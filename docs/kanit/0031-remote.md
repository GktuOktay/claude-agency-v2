# 0031 P3 remote verified

Date: 2026-12-12. Read-only; nothing written to the new repository.

- `git ls-remote https://github.com/GktuOktay/agency-tower.git` lists exactly two refs: `HEAD` and `refs/heads/main`, both `147521b395074b4f72d46893c34bc2f79dfb88bb` (= `<split>` in `docs/kanit/0031-split.md`).
- `gh repo view GktuOktay/agency-tower --json visibility,defaultBranchRef`: visibility `PRIVATE`, default branch `main`.
- AC-5: pass.
- Note: an earlier run, before the push landed, failed (repo not found / no default branch); P4 was not started then.
