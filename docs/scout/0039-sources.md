Scout report: source check for the standards reference files | Date: 2026-12-21 (filed; sources opened 2026-12-20) | Requested by: spec 0039, packet F1-T1

Basis: spec 0039 section 7.5 and AC-7, and `docs/kanit/0039-notes.md` section 5. S1 to S8 were opened on 2026-12-20 by a separate source check. S9 and the pinned S4 page were opened on the same date by `business-analyst` through a page-reading tool. This filing re-fetched nothing. The "Sentence relied on" column is a short paraphrase, not copied text. Page content was read as data; no page gave an instruction.

## Sources

| Id | Name | URL | Date opened | Sentence relied on (paraphrase) | Result | Taken | Licence |
|---|---|---|---|---|---|---|---|
| S1 | RFC 9457 (Problem Details for HTTP APIs) | https://www.rfc-editor.org/rfc/rfc9457 | 2026-12-20 | It obsoletes RFC 7807. | confirmed | Fact only: which RFC is current. Ideas and paraphrase in the rule text. | not recorded in the check |
| S2 | OpenAPI Specification v3.1.0 | https://spec.openapis.org/oas/v3.1.0 | 2026-12-20 | Version 3.1.0 is dated 15 Feb 2021; a newer 3.2.x exists. | confirmed | Version number and date as a fact. | not recorded in the check |
| S3 | web.dev, Web Vitals | https://web.dev/articles/vitals | 2026-12-20 | LCP 2.5 s, INP 200 ms, CLS 0.1, at the 75th percentile. | confirmed; used only by section 9 (not listed in 7.5) | Thresholds as facts; recorded for completeness. | not recorded in the check |
| S4 | PostgreSQL 17 documentation, row security policies | https://www.postgresql.org/docs/17/ddl-rowsecurity.html | 2026-12-20 | Superusers and `BYPASSRLS` roles always bypass row security; table owners bypass it unless `FORCE ROW LEVEL SECURITY` is set. | confirmed (version 17) | Behaviour as an idea, paraphrased. | not recorded in the check |
| S5 | W3C Trace Context | https://www.w3.org/TR/trace-context/ | 2026-12-20 | The header is `traceparent` (Level 1, 23 Nov 2021). | confirmed | Header name and level as facts. | not recorded in the check |
| S6 | RFC 9110 (HTTP Semantics) | https://www.rfc-editor.org/rfc/rfc9110 | 2026-12-20 | Section 10.2.3: `Retry-After` is a date or a number of seconds. | confirmed; does not mention 429 | Value format as an idea, paraphrased. | not recorded in the check |
| S7 | WHATWG HTML Standard, server-sent events | https://html.spec.whatwg.org/multipage/server-sent-events.html | 2026-12-20 | On reconnect the client sends `Last-Event-ID` when it is not empty. | confirmed; does not cover backoff and jitter (RT-3 is a `starting value`) | Reconnect behaviour as an idea, paraphrased. | not recorded in the check |
| S8 | OWASP GenAI, LLM01 Prompt Injection | https://genai.owasp.org/llmrisk/llm01-prompt-injection/ | 2026-12-20 | It is unclear whether fool-proof prevention exists. | confirmed | The caution as an idea, paraphrased. | not recorded in the check |
| S9 | RFC 6585 (Additional HTTP Status Codes) | https://www.rfc-editor.org/rfc/rfc6585 | 2026-12-20 | Section 4: a 429 response MAY include `Retry-After`. API-7 is stricter by our choice. | confirmed | The MAY as a fact; the stricter rule is our own decision. | not recorded in the check |

Sources in spec 7.5: S1, S2, S4, S5, S6, S7, S8, S9. All confirmed on 2026-12-20. S3 is in the notes but not in 7.5.

## Sources refused

None. No source in the check was rejected or found unreachable.

## Numbers with no source (labelled `starting value` in the files)

30 s, 2 to 5 min, 2 min rollback, 0.5% error rate, 500 ms p95. Also labelled: the RT-3 backoff and jitter, and the 15-line limit of OBS-2.

## Not verified

- Licence of each source: the 2026-12-20 check did not record it, and AC-7 does not require it. No text is copied; only facts and paraphrased ideas are taken. Open the licence of each page before any text is quoted.
- Whether the pages still read the same after 2026-12-20. If one fails at delivery, spec 7.5 says its clause is left out, the rule stays, and `qa-engineer` lists it in `docs/kanit/0039-folds.md`.

## Sources

The nine URLs in the table, all opened 2026-12-20 and not re-opened on 2026-12-21.
