# Spec 0016 baselines (T-2, AC-44)

Measured by qa-engineer unit (engineer run), 2026-12-02. Head: `origin/feat/0016-desk-bridge` (T-0 plan). Repo: claude-agency-v2.

## B-1 `./harness/bin/check`

- Result: `CHECK GREEN (full)`, exit 0. Wall time 5:09.83 total (user 157.89 s, system 104.07 s), macOS host.
- Last step output: `GRAPH REFRESH TESTS GREEN: 142 passed, 0 failed`; `ok    no token or private key patterns`.
- Zero `FAIL` / `not ok` lines in the output.

## B-2 `node harness/bin/footprint.js` (M-6 "Always loaded" before)

| Item | Est. tokens |
|---|---|
| Always loaded in every chat | 4003 |
| agent descriptions | 668 |
| skill descriptions | 849 |
| rules | 2486 (questions-bookstack 687, routing 1528, terse-mode 271) |
| CLAUDE.md (project only) | 1298 |

Per spawn, largest: devops-sre 4236, software-architect 3765, appsec 3677, react-engineer 3652, marketing 3623. flutter-engineer 2834, swift-engineer 2747.

## B-3 M-0: md baseline of reference job 0012 (lane 2, PR #42, squash `7b5e71d`, base `4631d88`)

Method per E-8: bytes of `STATE.md` read per session x sessions, plus bytes added to `STATE.md`, `docs/kanit`, `docs/qa`, `docs/KARARLAR.md` in its PR, divided by 4.

| Input | Value | Source |
|---|---|---|
| `STATE.md` size at base `4631d88` | 19115 B (= 4779 tokens per session read) | `git show 4631d88:STATE.md \| wc -c` |
| Added to `docs/KARARLAR.md` | +5 lines | `git diff --numstat 4631d88 7b5e71d` |
| Added `docs/kanit/0012-teslim.md` | +41 lines | same |
| Added to `STATE.md`, `docs/qa` | 0 | same (no diff) |
| Added bytes, all four paths (added lines incl. `+` marker) | 5626 B (= 1407 tokens) | `git diff ... \| grep '^+[^+]' \| wc -c` |

M-0 = 4779 x S + 1407 tokens, S = number of sessions job 0012 ran.

**S is not recoverable from the repo.** PR #42 is a squash merge and the session transcripts are not in git. Ruling needed from the main session (Type 2/3): either take S from the CEO's session list for 0012 (record here), or fix S = 1 as a lower bound (M-0 >= 6186 tokens). Exit bar AC-45(d) is 40 % of M-0, so a low S makes the bar stricter, not looser. Not invented here. Note: `0012-teslim.md` itself says its footprint base was "not clean"; the B-2 numbers above are post-0014/0015 and are the reference for M-6.

## Open

- S for M-0 (above).
- M-1..M-5, M-7..M-10 are Pilot B measurements, not part of T-2.
Ruling: S=1 (lower bound) for M-0 — session count not recoverable from git; stricter bar — if wrong, AC-45(d) may fail a pilot that would pass.
