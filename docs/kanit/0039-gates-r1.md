# Spec 0039: gate round 1, findings and folds

Date: 2026-12-20. Draft reviewed: 24,905 bytes, base c108eb1. Gates: `spec-critic` (C), `appsec` (S).
Verdicts: `spec-critic` 1 HIGH, 7 MEDIUM, 5 LOW, 1 INFO, not ready before folding; `appsec` PASS on condition (0 HIGH, 14 MEDIUM, 4 LOW, 1 INFO). Sources were checked separately (notes section 5).
Overlaps take the higher severity. AC numbers did not change. "Taken" means folded as the gate proposed.

| Id | Severity | Ruling | Section / AC changed |
|---|---|---|---|
| C-1 = S-01 | HIGH | No file cap. Index has a Cites column; a packet names the matching files and the files whose ids a chosen rule cites | REQ-2, REQ-3, 7.2, 7.4, AC-3, AC-4, §9 business-analysis case |
| C-2 = S-09 | MEDIUM | Taken, joined: never a secret; personal data only in activity and forensic, in named fields; forensic events listed | LOG-2, LOG-4 |
| C-3 | MEDIUM | Check lines open `- check <ID>:`; ARC-2 and TST-1 are plain lines, no table | 7.1, ARC-2, TST-1, AC-2 |
| C-4 = S-18 | MEDIUM | Rule text word for word, checked by `grep -cFx`; a clause dropped for lack of a source goes to the folds file | 7.1, 7.5, AC-2 |
| C-5 | MEDIUM | Taken: lines carry the signal, path form stated | 7.4, AC-5 |
| C-6 | MEDIUM | Taken: criteria per case are in the signed text | §9, AC-11 |
| C-7 | MEDIUM | Main session spawns, one fresh sonnet per case, two controls; `qa-engineer` grades | §9, AC-12 |
| C-8 | MEDIUM | Taken: starts after 0036 and 0037 are on `main` | header, AC-6 |
| C-9 | LOW | Taken | CI-1 |
| C-10 | LOW | Taken | OBS-2, REQ-5, R-4 |
| C-11 | LOW | Taken; a law number names the lawyer instead of a source | AC-7, OBS-2 |
| C-12 | LOW | Taken | AC-1, AC-5, AC-15, A-3, packet F2-T1 |
| C-13 | LOW | Taken: 401 | ACC-6 |
| C-14 | INFO | Taken | packet F1-T5 |
| S-02 | MEDIUM | Taken | PAY-5 |
| S-03 | MEDIUM | Taken | RT-4 |
| S-04 | MEDIUM | Taken | ACC-10 (new) |
| S-05 | MEDIUM | Taken | HRD-9 (new) |
| S-06 | MEDIUM | Taken | HRD-6 |
| S-07 | MEDIUM | Taken | ACC-4 |
| S-08 | MEDIUM | Taken | ACC-5 |
| S-10 | MEDIUM | Taken | REQ-5 |
| S-11 | MEDIUM | Taken | AI-3, AI-4, AI-7 |
| S-12 | MEDIUM | Taken | RT-2 |
| S-13 | MEDIUM | Taken | API-8 (new) |
| S-14 | MEDIUM | Taken | PAY-6 |
| S-15 | LOW | Taken | RT-5 |
| S-16 | LOW | Taken | HRD-8, CI-1 |
| S-17 | LOW | Taken | ACC-3 |
| S-19 | INFO | No change: the CEO approves each deploy package, which lists the open risk | none |
| Sources | n/a | RFC 6585 added (S9), PostgreSQL pinned to 17, RT-3 backoff and jitter labelled, OWASP sentence softened, F1-T1 only files the result | API-7, RT-3, AI-4, 7.5, packet F1-T1 |

## Round 2 (`spec-critic`, all LOW, all taken)

| Id | Severity | Ruling | Section / AC changed |
|---|---|---|---|
| N-1 | LOW | Taken: engineer line adds "a cited file only if the packet's Read cell names it" | 7.4 |
| N-2 | LOW | Taken: AppSec case (1) adds `contains` `verdict: fail` | §9 |
| N-3 | LOW | Taken: the exception reads "dropped under 7.5 and listed in `0039-folds.md`"; "no other line in the eight rule files matches" | AC-2 |
| N-4 | LOW | Taken: BA trigger ends "an event, a live update, a sensitive field, CI, load or rollback" in place of "test speeds" | 7.4 |

## Size
All folds together came to about 27,300 bytes. Cutting duplicated and explanatory text was not enough, so `web-perf-seo.md`, the least security-relevant topic, moved out of scope (notes section 9). No security rule was shortened. What was cut stands in notes sections 3, 6 and 9.
