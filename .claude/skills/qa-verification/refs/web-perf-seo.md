# Reference: web performance and SEO (on demand)

Read this when the spec shows a public web page, a bundle or a rendering item. If this file and `CLAUDE.md`, `.claude/rules/` or a signed spec disagree, the latter wins.

## Rules
- WEB-1: 75th percentile in the field: LCP at most 2.5 s, INP at most 200 ms, CLS at most 0.1 [S3]. A lab run is relative evidence.
- WEB-2: The spec sets a bundle budget per route; CI fails above it.
- WEB-3: Images have dimensions, a modern format and lazy loading, except the LCP image; fonts do not block text.
- WEB-4: Server and first client render are identical; embedded state and structured data hold only allow-listed fields and are escaped for a script context; no user data in shared cached HTML.
- WEB-5: Public pages have semantic HTML, title, description, canonical, OpenGraph, sitemap, and structured data matching the content. Their URLs use the configured host, never the request's, also in the cached copy; a departure from this host clause needs the `appsec` gate. It is tested with forged `Host`, `X-Forwarded-Host` and `Forwarded` headers, only against an own test or local host with its own cache, never against production (no departure); without such a host the item is `not verified`.
- WEB-6: `robots.txt` is not access control; test and admin hosts need sign-in and `noindex`. It and the sitemap name no private path.

## Check
- check WEB-1: a field figure names the percentile and source and is within the limits of WEB-1; a lab run is reported as relative, never as the field value.
- check WEB-2: a budget per route is in the spec and CI fails a build above it.
- check WEB-3: images carry dimensions, a modern format and lazy loading except the LCP image; text shows while fonts load.
- check WEB-4: no hydration mismatch; embedded state and structured data hold only allow-listed, script-escaped fields; shared cached HTML holds no user data. A departure needs the `appsec` gate.
- check WEB-5: every clause of WEB-5 is met for each public page, else `verdict: fail` (no own host: `not verified`); evidence: the page source with the listed elements, the forged requests with the name of the host they went to, and the first and the cached response.
- check WEB-6: test and admin hosts ask for sign-in and send `noindex`; `robots.txt` and the sitemap name no private path. A departure needs the `appsec` gate.

## Not here
- Server-side rendering access checks: `.claude/skills/software-architecture/refs/ui-frameworks.md`.
- Measuring a performance criterion: `.claude/skills/qa-verification/SKILL.md`, Method 6.

## Sources
- [S3] https://web.dev/articles/vitals
