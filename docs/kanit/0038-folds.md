# Folds, spec 0038

Fold: F-1 — docs/kanit/0038-qa.md — `docs/kanit/0038-measure.md` states that zero-call runs are excluded from the per-type table and that run counts can differ by a few between runs because live transcripts grow; the ceiling stays 120 — AC-8
Fold: S-04 — docs/kanit/0038-appsec-r2.md — accepted residual (INFO): the pre-existing `harness/test/loop.sh` garbage-input line throws a SyntaxError and passes without testing; out of 0038 scope, fix under its own spec (a `harness/test` change goes to the CEO) — §8
Fold: S-06 — docs/kanit/0038-appsec-r2.md — accepted residual (INFO): the state-file edit refusal can be bypassed on APFS with a Unicode case-fold equivalent (U+017F for `s`) in the directory part; deliberate-only; a later spec compares dev/ino of the parent with the state dir — AC-3 (last sentence), §8
