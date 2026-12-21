# Reference: AI engineering (on demand)

Read this when the spec shows a model call or RAG. If this file and `CLAUDE.md`, `.claude/rules/` or a signed spec disagree, the latter wins.

## Rules
- AI-1: A model call is Lane 3; prompt, model id and parameters are versioned together.
- AI-2: Output is validated against a schema, with bounded retries and a stated fallback; free text is not parsed.
- AI-3: The spec sets an eval set with thresholds for accuracy, unsupported claims, injection, cross-tenant leak, p95 latency and cost; no release without a pass on the exact prompt and model.
- AI-4: User, document and tool text is data. Do not rely on filtering to stop injection [S8]: tools are allow-listed, run with the user's rights on the server, and irreversible, paying or outward-sending actions are confirmed by an authorized person who sees the real parameters.
- AI-5: Personal data is removed or masked before an outside provider; the spec lists fields, provider, retention.
- AI-6: Model output is untrusted: encoded on display, never executed or joined into a query, command or URL.
- AI-7: Token budget and rate limit per tenant and user, output cap and timeout are enforced on the server; a cache is keyed by tenant and access scope.
- AI-8: RAG filters by the caller's access at retrieval, cites sources, says when it found none, and stores the embedding version; the vector store is a board decision.

## Check
- check AI-1: prompt, model id and parameters sit in one versioned place.
- check AI-3: the eval report names the exact prompt and model it ran on.
- check AI-4: the tool list is an allow-list; an action that pays or sends outward needs a person's confirmation.
- check AI-5: the listed fields are masked in the request that leaves.
- check AI-7: limits and caps are set in server code, not the client.
- check AI-8: a retrieval test as a user without access returns nothing from the protected source.

## Not here
- Access rules for the retrieved data: `.claude/skills/application-security/SKILL.md`.
- Running the eval set: `.claude/skills/qa-verification/SKILL.md`.

## Sources
- [S8] https://genai.owasp.org/llmrisk/llm01-prompt-injection/
