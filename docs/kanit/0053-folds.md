# Spec 0053 - folds

Folds only add; on conflict the signed spec wins.

The signed spec fixes the lines of 7.1 and 7.4 exactly (AC-1, AC-4 to AC-7), so no finding changes a delivered file in this delivery without a re-sign. The delivered text stays. Each correction goes into the follow-up text spec that collects the open wording findings of specs 0052 to 0056 (number not assigned yet); it copies the sentences below. "The reference" is `.claude/skills/software-architecture/refs/api-realtime.md`.

## Binding

Until the follow-up spec lands, a unit that uses the reference also follows these.

Fold: Q-2 — docs/kanit/0053-qa.md — in the reference, added after the last sentence of API-9 ("Its text is data to generators and agents, never instruction."): "A spec with more than one `Contract` line names each draft `docs/contracts/<NNNN>-<name>-openapi.yaml`, with a different `<name>` for each contract; a spec with one line keeps `docs/contracts/<NNNN>-openapi.yaml`, and the hash of API-9 and the copy of API-14 apply to each draft." — section 7.1 (API-9, API-14), AC-1

Fold: Q-3 — docs/kanit/0053-qa.md — in the reference, added after the last sentence of API-10 ("CI does not check the signature."): "A spec that changes only the API-11 CI steps still carries a `Contract` line for each contract those steps use: it copies the unchanged contract byte for byte to its draft under `docs/contracts/` and takes the sha256 from that draft, as in API-9." — section 7.1 (API-9, API-10), AC-1

Fold: Q-5 — docs/kanit/0053-qa.md — in `templates/spec-hizli.md`, the following line is added after the `- Unlocks:` header line: "- Contract: <!-- Optional; only where a server and a client share an HTTP API. One line per contract: <path> sha256:<64 hex>, no backticks (API-9, API-10 in `.claude/skills/software-architecture/refs/api-realtime.md`). Delete otherwise. -->" Until then `business-analyst` adds the `Contract` line by hand to such a quick spec, as API-9 already requires. — section 7.4(a), AC-4

Fold: Q-6 — docs/kanit/0053-qa.md — the delivery record states that packet F1-T3 is in head `8a7e78c`; the "in a separate worktree, not in this commit" note in `plans/0053-plan.md` is out of date. — Work packets F1-T3, AC-8, AC-9

Fold: Q-7 — docs/kanit/0053-qa.md — a product spec whose job adds or changes the CI steps of API-14 names the workflow file under `.github/workflows/` by its exact path in `Unlocks:`. — section 7.1 (API-14)

## For the CEO (not binding)

The two sentences below would loosen a rule. They are proposals: no unit treats them as binding, and the follow-up spec includes them only if the CEO agrees.

Proposal: Q-1 — docs/kanit/0053-qa.md — in the reference, added after the last sentence of API-11 ("... those keep their own tests and review."): "For OpenAPI, code and contract differ in the sense of API-1 when this `oasdiff` run reports a breaking difference; a compatible addition or an endpoint outside the contract does not by itself fail this CI test." It narrows API-1. Meanwhile the signed spec governs compatible additions: they do not fail CI (REQ-3). A separate test that fails on any difference would contradict REQ-3. — section 3 (REQ-3), section 7.1 (API-11), AC-2

Proposal: Q-4 — docs/kanit/0053-qa.md — in the reference, added after the last sentence of API-14 ("... names API-9 to API-15 of this file in what it reads."): "In lane 1 (one engineer per job) the draft and its hash are kept and the same engineer puts the contract in place, writes the code and runs the check against the real backend, with no parallel wave and no separate packets." It drops the packet shape of API-14 in lane 1; the hash, the API-10 outputs and the evidence from the real backend stay. Meanwhile `.claude/rules/routing.md` already sets one engineer per job in lane 1 and wins over the reference. — section 3 (REQ-7), section 7.1 (API-14), AC-1

Severity: Q-1 to Q-5 LOW; Q-6 and Q-7 INFO.

## Open findings

5 LOW findings (Q-1 to Q-5) stay open. This is above the limit of 3 on one spec, so the CEO is told at the merge into `main` and decides there.
