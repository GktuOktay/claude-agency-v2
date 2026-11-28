# Spec 0011 delivery record (T-2, T-3), polyglot-engineer

Spec `specs/active/0011-harness-gaps.md` (sha12 9e54dbc45555). Method: 0010 §10 with worktrees `.claude/worktrees/0011-hooks` (W) and `.claude/worktrees/0011-head` (P). Open for the main session: T-1 (plan), T-4 (verification chain, live `auto` record, ACIK-ISLER edits, merge).

## Red first (AC-1..AC-5)
- Added section in `harness/test/guard.sh` (`0011 ...` cases, each run with no mode and in `auto`; refusals in six modes).
- Run in W against P's `guard.js` (override `GUARD=`): 86 `0011` cases red + the one named flip (`guard.sh:275`, +feat/0007-x: no opinion -> ask) red = 87 red. 14 further reds in that run are artifacts of the override (P's guard reads the key next to P, the suite copies keys next to its own temp harness); they are green with the real guard.
- Already closed, no code written: `AC-1 a=b:main asks` (both modes); the fsmonitor cases and every "no opinion" case were green before. Correction: two AC-4 ask cases (`upstream origin/main`, `broken .git/config`) were first green on the old guard for the wrong reason (the cwd text held two lines, so every lookup failed and the old guard asked). Fixed (`>/dev/null`) after the first red run; they pass with the new guard, but were not re-run red against P. The main session's mutation run (T-4) should cover them.
- Final: `guard.sh --bench` GUARD TESTS GREEN 1318 passed, 0 failed, bench p95 41 ms per Bash call (200 calls, limit 150 ms). Main root `./harness/bin/check`: CHECK GREEN (full).

## Live write (R-6)
- `harness/guard.js` brought to the main root by one complete `Write`; `cmp` with W identical; `node --check` ok.
- Canaries: `git status --short` ran; `echo git --no-verify` blocked by the guard; this file written with the file tool (third canary).
- One live write used (of three allowed). `guard.sh`, README and units edited with file tools mirroring W; `site/index.html` regenerated in W and in the main root, identical.

## AC-6, AC-7 (T-3)
- `grep -c "no write tool"`: 0 for both units. Frontmatter untouched (one line changed in each).
- Footprint: internal-auditor 2734 -> 2769 (+35), appsec 3521 -> 3573 (+52), both under +80.
- README: rows G-28..G-37 added; G-23 and G-26 no longer name spec 0011; B32 bullet says spec 0011 closes B32 except G-32; B34 (j) bullet added.

## Not done here
- AC-8 live `auto` session record, qa/appsec/internal-auditor/quality-office chain, ACIK-ISLER marking, merge: main session (T-4).
- Test file `guard.sh` newline fix (heredoc cases) was applied with a one-off `python3` rewrite inside W (a test file, not a hook source); no hook source was written by any Bash writer.

## AppSec tur 1 kapanışı (ana oturum, 2026-11-28)
- S-01 kodda düzeltildi (eb3830a): `git checkout main --` ve `switch` + boş `--` dal değişimi sayılıyor; iki yeni vaka, önce kırmızı. guard.sh 1321/0.
- S-02..S-05: README G-38..G-40 bilinen açık.
- QA: PASS (mutasyon kapsamı doğrulandı). AppSec: PASS WITH CONDITIONS, şartlar kapandı.
- Açık: AC-8 canlı `auto` oturum kaydı yapılmadı (yalnız dummy JSON probları).
- Merge: CEO imzası merge onayı sayılır (`docs/KARARLAR.md` 2026-11-28).
