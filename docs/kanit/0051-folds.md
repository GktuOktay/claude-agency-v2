# Spec 0051 - folds

Folds only add; on conflict the signed spec wins.

Fold: FL51-1 — main session report 2026-12-25 (flaky "0037 AC-6 agent description of 201 characters", rm: .git: Directory not empty) — harness/test/lint-rules.sh switches off git background maintenance for its temporary repositories (gc.auto=0, maintenance.auto=false), added lines only, no assertion changed — AC-6

Severity: FL51-1 LOW.
