# Spec 0051 - folds

Folds only add; on conflict the signed spec wins.

Fold: FL51-1 — docs/kanit/0051-qa.md (Q51-4) — harness/test/lint-rules.sh switches off git background maintenance for its temporary repositories (gc.auto=0, maintenance.auto=false), added lines only, no assertion changed — AC-6

Fold: S51-1 — docs/kanit/0051-appsec.md — harness/README.md, section "Dağıtım onayı (spec 0043)", list "Sınırlar", gets one more sentence beside the texts of notes 8.4: if `signed-deploy` stops after it wrote the mark and before it removed the live record, no approval was released, but after a new signature or a removal of the live record `used-deploy` reports the old mark as `used by signed-deploy`. The answer itself is not changed: accepted residual risk — AC-14, section 8

Fold: S51-2 — docs/kanit/0051-appsec.md — a live record that exists and is no regular file (a FIFO, for example) gives `live record still present, approval not released` and exit 1 without being opened, so `used-deploy` does not hang; one added test case with a FIFO — 7.2 (state table), AC-8

Fold: S51-3 — docs/kanit/0051-appsec.md — a line also counts as a digest line when other non-letter, non-digit characters, or none, stand between `release` and `digest` (two spaces, NBSP, zero-width space, NUL), and when its colon is the full-width `：`; a correct line plus such a line gives `several Release digest: lines, compare by hand (REL-5)` and exit 1; the form of the one accepted line does not change; added test cases at least for two spaces, NBSP and the full-width colon. Look-alike letters (Cyrillic, for example) stay uncounted: accepted residual risk — 7.2 step 2, AC-10

Fold: Q51-1 — docs/kanit/0051-qa.md — two added cases for the order of the reasons, both exit 1: a mark without `usedBy` beside a replaced one gives the reason `use not recorded (mark older than spec 0051)`; a mark without `usedBy` beside one whose live record is still there gives `live record still present, approval not released` — 7.2, AC-8, AC-9

Fold: Q51-2 — docs/kanit/0051-qa.md — one added case: a matching mark in a file named `<app>__`, ESC, 32 lowercase hex, `.used.sig.json` gives exit 1 and `(unexpected file name)`; neither the name nor the byte 0x1b is printed — 7.2, AC-9

Fold: S51-4 — docs/kanit/0051-appsec.md (Round 2) — harness/README.md, section "Dağıtım onayı (spec 0043)", list "Sınırlar": the README sentence does not say that the `DEPLOY APPROVED` line must come from `signed-deploy` and not from `verify-deploy`, which prints the same line; no text changed here, accepted residual risk after the last allowed round, corrected by spec 0055 (next harness delivery) — AC-14

Severity: FL51-1 LOW, S51-1 LOW, S51-2 INFO, S51-3 INFO, Q51-1 LOW, Q51-2 LOW, S51-4 LOW.

FL51-1, origin and confirmation: the main session first observed the flaky case on 2026-12-25 ("0037 AC-6 agent description of 201 characters", `rm: .git: Directory not empty`). The line entered with commit 3d787f1. business-analyst confirms it on the basis of docs/kanit/0051-qa.md, which found two added lines, no changed assertion and nothing loosened. The five-times repeat of the flaky case was not run.
