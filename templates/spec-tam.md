# Spec NNNN — <short name>
<!-- Header fields and Status values stay English (protocol); content is written in English. -->

- Status: Draft | Awaiting approval | Approved | In progress | Shipped
- Tier: full
<!-- Over 25 KB: move non-normative text to docs/kanit/<NNNN>-notes.md, then split. Agents never ask for a `- Size exception:` line. After signature, folds go to docs/kanit/<NNNN>-folds.md, never into this file. -->
- Previous spec: <!-- if any: NNNN/AC-x -->
- Contract: <!-- Optional; only where a server and a client share an HTTP API. One line per contract: <path> sha256:<64 hex>, no backticks (API-9, API-10 in `.claude/skills/software-architecture/refs/api-realtime.md`). Delete otherwise. -->
- Self-critique: pending | done
- Unlocks: <!-- Optional. Delete this line if the job edits no product-config path (`.claude/agents/**`, `.claude/skills/**`, `.claude/rules/**`, `harness/**` outside the enforcement files, `evals/**`, `templates/**`) and no enforcement file. Otherwise replace this comment with a comma-separated list of root-relative globs, for example `templates/x.md`, `harness/test/**`. A glob (an entry with `*` or `?`) never opens an enforcement file; an exact path may (for example `CLAUDE.md`; file tools only), and the signing preview lists such entries apart, under ENFORCEMENT FILES THIS SIGNATURE OPENS. No entry opens the signature directory, the keys or git metadata. Left as it is, the line is an invalid header: lint fails the active spec and the spec cannot be signed. -->
<!-- A spec that grows a `SKILL.md`, or adds or removes a skill, names `harness/skill-ceilings.js` in `Unlocks:` and states the new size. -->

## Summary
<!-- At most 40 lines: problem, rule or change, delivery, not done, risk. Lane-1 specs may delete it. -->

## 1. Intent
<!-- Business language, 3-5 sentences: who, why, what success looks like, what is deliberately NOT done. Start with the CEO's own words, then clarify. -->

## 2. Market summary (Product)
<!-- Competitors/similar products, source URL and date. Decision: do / don't / do differently + rationale + risk. -->

## 3. Requirements (EARS)
<!-- Behavior in the form "the system shall ...". No technical solution. REQ-n on every line. -->
- REQ-1 —

## 4. User experience
<!-- The flow; every state of every screen: empty, loading, error, success, unauthorized. An acceptance criterion for each state. A link to the design (not a copy). Accessibility. If there is no UI: "none". -->
```mermaid
%% Question: which screens does the user pass through in this flow? (at most 9 nodes; no binary image files)
flowchart LR
  A[Start] --> B[Screen]
```

## 5. Acceptance criteria
<!-- Each line is independently testable. Happy path, boundaries, empty, invalid input, authorization. -->
- [ ] AC-1 —

## 6. Architecture and technology decision
<!-- Options (at least 2), the choice, rationale, cost/risk. For a new dependency: need, alternatives, maintenance status, license. Architecture board opinion: -->
```mermaid
%% Question: how do the components connect?
flowchart LR
  C[Client] --> S[Service] --> D[(Data)]
```

## 7. Data and API contract
<!-- Entities, fields, types, constraints; endpoints, request/response, error codes. -->
```mermaid
%% Question: how are the entities related?
erDiagram
  ENTITY_A ||--o{ ENTITY_B : contains
```

## 8. Threat model and security
<!-- Trust boundaries, abuse cases, personal/sensitive data, authorization. Sensitive-area marker: Sensitive area: <name> | none -->
Pre-checks: Token lifetime (TTL, refresh, revocation): <answer or none, reason> | Idempotency of writes and retries: <...> | Tenant isolation (for example row-level security): <...> | Dev and prod secrets separate: <...> | Rollback: <...>

## 9. Test and evidence plan
<!-- Criterion ↔ test map: AC → which test, which layer (unit/integration/e2e), quick or full profile. -->
| Criterion | Test | Layer | Profile |
|---|---|---|---|
| AC-1 | | | |

## 10. Deployment and disaster recovery
<!-- Target (internal server / Plesk / Cloudflare), steps, rollback plan, backup, monitoring. Deploy with CEO approval. -->
```mermaid
%% Question: by which path does the code go live, and how is it rolled back?
flowchart LR
  K[Code] --> B[Build] --> O{CEO approval} --> C[Live]
```

## 11. Legal and compliance
<!-- Privacy law/GDPR, licenses, store rules. A checklist, not a legal opinion. -->

## 12. Task list (atomic)
<!-- Each task: one unique code F<phase>-T<no> (or the Plane id), acceptance-criterion reference, owning unit, Depends on and Blocks (`none` when empty; Blocks is the exact inverse of Depends on). A dependent task is not dispatched while a task in Depends on is open. -->
| Code | Task | AC | Owning unit | Depends on | Blocks |
|---|---|---|---|---|---|
| F1-T1 | | | | none | none |

## Work packets
<!-- List docs/kanit/<NNNN>-*.md in the Files of the row that writes evidence or folds. -->
<!-- Briefs are cut from a row, never "read the spec". The Task cell starts with the task code (F<phase>-T<no>). -->
| Task | Read (sections / AC ids) | Files touched | Unit |
|---|---|---|---|
| <task> | <section / AC ids> | <paths> | <unit> |

## 13. Out of scope
-

## 14. Open questions and Spec critic findings
<!-- If any question is unanswered, the spec does not go to signature. -->

---
## Signature record (CEO only)
Approved by / on: <!-- recorded under approvals/ by harness/approval.js; this line is informational, validity lives in the signature file -->

## Assumptions (for the end-of-job report)
<!-- Type 3 decisions: <what> — <why> -->

## Scorecard (end of job)
| Measure | Value |
|---|---|
| Spec revisions | |
| Fix rounds | |
| Findings: real / noise / deferred | |
| Regressions | |
| Escaped defects | |
| Tokens used | |
