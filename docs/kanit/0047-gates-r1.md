# 0047 — pre-signature gates, round 1

Spec: `specs/active/0047-backend-only-and-standards-gaps.md` (in `specs/draft/` when the gates read it). Head: b9c3cac. C = `spec-critic`, S = `appsec`.

Verdicts: `spec-critic` PASS (0 HIGH, 4 MEDIUM, 3 LOW); `appsec` PASS (0 HIGH, 1 MEDIUM, 4 LOW, 2 INFO). No round 2: nothing HIGH. All findings are folded into the spec text before signature.

| Id | Gate | Severity | Finding | Section / AC changed |
|---|---|---|---|---|
| C1 | spec-critic | MEDIUM | AC-2 command used a redirect and `&&`, and did not name the output shape | AC-2 |
| C2 | spec-critic | MEDIUM | Placing rule had a `solo-web` clause that contradicts the YAML | §7.1, AC-4 (see update below) |
| C3 | spec-critic | MEDIUM | Spec file and gate table missing from the packet files (merge rule exception 1) | Work packets, F1-T2 |
| C4 | spec-critic | MEDIUM | "Whichever merges second" binds no later spec | Summary (Risk), §6 F7 (see update below) |
| C5 | spec-critic | LOW | `models: {}` versus absent key, and two headings without content | §7.1, AC-4 |
| C6 | spec-critic | LOW | Disabled units not named; "UI units" left out marketing | Summary, §1, REQ-1, §6 heading |
| C7 | spec-critic | LOW | Diff against `main` instead of the implementation base SHA | §5 intro, AC-10, AC-12 |
| S-01 | appsec | MEDIUM | LOG-3 action, page and object id could carry tokens or personal data | §7.4, AC-9, §8 |
| S-02 | appsec | LOW | LOG-3 actor source, page-entry scope and retention owner not stated | §7.4, §8, §11 |
| S-03 | appsec | LOW | No checks for the new LOG-3, LOG-4 and RT-5 duties | §7.3, §7.4, §7.5, AC-8, AC-9, AC-10 |
| S-04 | appsec | LOW | CEO decision (b) named only the metrics route, HRD-1 covers five | For the CEO (b), §8 |
| S-05 | appsec | LOW | DOC-2 changelog line could carry a secret, personal data or internal address | §7.2, §8 |
| S-06 | appsec | INFO | RT-5 retries not re-signed | §7.3, AC-8, §8 |
| S-07 | appsec | INFO | DOC-3 contract could list operations the outside team may not call | §7.7, AC-8, §8 |

## Update after the gates

The sessions preparing specs 0040 and 0041 supplied facts that replace the C2 and C4 folds: delivery order 0042, 0045, 0040, 0041, 0044, 0047; every catalog unit starts enabled, so a unit missing from the profile is enabled.

| Change | Section / AC |
|---|---|
| Implementation waits for 0040, 0041 and 0044 on `main` | Header, §12 |
| Placing rule rewritten; expected unit changes listed; unknown names refused | §7.1, §6 F1, Summary, REQ-1, Assumptions |
| New units checked present or absent | AC-2 |
| Claim about sibling drafts removed; a later spec must add its unit | Summary (Risk), §6 F2, F7 |
| `standards-index.md` edit stated against the implementation base | AC-10, §7 |
| The `node -e` check was refused by the session guard (it read a word as a glob that could reach the desk folders); replaced by a file read | AC-3, §9 |
| `database-engineer` moved from disabled to enabled: 0041 REQ-2 calls it on a Lane 3 schema change and this profile keeps Lane 3; new units other than stack and UI units follow `audit-heavy` | Summary, REQ-1, AC-2, §7.1, Assumptions |

## Diff read after the update

`spec-critic`, diff b9c3cac to eec0126: PASS (0 HIGH, 0 MEDIUM, 1 LOW, 1 INFO).

| Id | Severity | Finding | Section changed |
|---|---|---|---|
| D-1 | LOW | "the profile that also has Lane 3" is not unique to `audit-heavy` (`mobile-studio` has it too) | §7.1 |
| D-2 | INFO | the profile widens what 0040 and 0041 say about where the new units are enabled, without saying so | §7.1 |

AC-1 and AC-2 were tried on a scratch copy of `harness/` and `profiles/` with the §7.1 block for today's units: `validate` printed `ok`, `effective.units` and `effective.lanes.max` matched.
