# 0018 notes: Type 2 and Type 3 rulings and assumptions (moved out of the spec to keep it under the 25 KB cap)

Not part of the signed text. Type 1 assumptions stay in the spec (A-10, A-11, A-13).

- A-1 (Type 3) — Merge order 0013, 0014, 0018, enforced by the Precondition. Recommendation: cut the delivery branch after both merge.
- A-2 (Type 3) — The growth of always-loaded `routing.md` (~4 KB with the dispatch, fix-round and budget bullets) is accepted. Recommendation: accept; revisit in 0014's follow-up.
- A-3 (Type 3) — Gate and BA playbooks are not edited, except the one `application-security` item (CB-14); the rule lives in `routing.md`, which the orchestrator loads. Recommendation: wait for CB-8 evidence first.
- A-4 (Type 2) — Ruling: grandfather by file number (`NEW_FROM = 18`) — deterministic, no git needed — cost if wrong: a spec numbered low to dodge the rule (visible in review; numbers are sequential).
- A-5 (Type 2) — Ruling: draft warns, active fails (spec 0004 R-10) — so the BA can write step by step — cost if wrong: a bad draft is noticed one step later.
- A-6 (Type 2) — Ruling: size in bytes, 25600 — lint has no tokenizer — cost if wrong: multi-byte text is counted a little high.
- A-7 (Type 3) — Evidence goes to `docs/kanit/<NNNN>-<topic>.md`, the existing folder. Recommendation: no new folder.
- A-8 (Type 3) — Lint checks table shape only, not that the ids exist. Recommendation: keep lint simple; wrong ids are a review finding.
- A-9 (Type 3) — CB-8 uses unit reports and footprint data only; no transcript access. Recommendation: accept the limited signal; a measuring hook is a separate spec.
- A-12 (Type 3) — Dispatch rules live in `routing.md` only (the delivery-management skill is not in `Unlocks:`). Packets run sequentially until T-6 lands. Recommendation: keep.
- A-14 (Type 3) — Turn budget formula (15 tool calls per file touched, at least 20) and the 80% stop point are a starting guess, not measured. Recommendation: accept; tune from the first deliveries' usage lines.
- A-15 (Type 3) — No new eval case for the `application-security` item (CB-14): `evals/` is not unlocked and the item adds a check, not a new deviation class. Recommendation: accept; add a case in the next eval pass.
- A-16 (Type 3) — The G-14 symptom is the `company-run.sh` container path reading the worktree's `approvals/` (`harness/README.md` G-14 row); the host hook path already resolves the main worktree (`policy.js` `mainWorktree`). T-6 starts by reproducing it and adds tests either way. Recommendation: accept; the fix site is the engineer's choice among the three unlocked paths.
