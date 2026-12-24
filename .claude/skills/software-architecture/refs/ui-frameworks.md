# Reference: UI frameworks (on demand)

Read this when the spec shows a new web front end, or names Next.js, Astro, Tailwind, shadcn/ui or Material. If this file and `CLAUDE.md`, `.claude/rules/` or a signed spec disagree, the latter wins. This file adopts no framework.

## Rules
- UI-1: An existing project keeps its framework. New: the `STACK.md` choice. `Astro` (content) and `Next.js` (public pages needing server rendering, needs a Node runtime on the host) are candidates: board first. One component library per app.
- UI-2: `Next.js` and `Astro`: a Server Action is reachable by a direct POST request [S12]; it, each Astro action or endpoint, each route handler and data read itself authenticates, authorizes and validates; middleware alone is no check. Only allow-listed fields cross to a client component or island; no secret in `NEXT_PUBLIC_`, `PUBLIC_` or `VITE_` variables, secret-using modules are `server-only`; each route states static, revalidated or dynamic; user data never enters a shared cache.
- UI-3: `Astro` sends no client script by default [S13]; every island states its `client:` directive and why; content collections have a schema.
- UI-4: `Tailwind`: theme values come from the design tokens by semantic name; no raw color, no class name built from string parts [S14].
- UI-5: `shadcn/ui` hands over the component code itself [S15], so it is our code: reviewed, only those used, keyboard, focus and ARIA behavior kept. `Material` (MUI, Angular Material): theme from the same tokens, only used parts imported.
- UI-6: Every screen works at 375 px, in both themes and by keyboard. Version-dependent behavior is checked in the installed version's documentation.

## Check
- check UI-1: the framework is the existing one or the `STACK.md` choice, or a board record exists; one component library.
- check UI-2: each Server Action, action, endpoint, route handler and data read has its own authentication, authorization and validation, else `verdict: fail`; only allow-listed fields reach a client component or island, seen in the page source or response and not only on the screen; modules that use a secret cannot be imported by client code (`server-only` in Next.js, in Astro its own server-side means); no secret in a public variable; a state-changing route handler or endpoint with cookie sign-in has a CSRF defence (ACC-10) and refuses a request from a foreign origin; each route states its caching, checked in the installed version's documentation; no user data in a shared cache. A departure needs the `appsec` gate.
- check UI-3: each island has a `client:` directive with a reason; each content collection has a schema.
- check UI-4: theme values come from the design tokens by semantic name; no raw color and no class name built from string parts.
- check UI-5: component code was reviewed, unused components are absent, keyboard, focus and ARIA behavior is kept; Material imports only used parts; the component comes from the official registry or one the board accepted; each package it adds is listed and went to the board, and the lock file change was reviewed; the Material theme comes from the same tokens.
- check UI-6: each screen was run at 375 px, in both themes and by keyboard, or is listed "not verified"; version-dependent behavior was checked in the installed version's documentation.

## Not here
- Tokens and shared components: `.claude/skills/product-design/refs/design-systems.md`.
- Public page performance and SEO: `.claude/skills/qa-verification/refs/web-perf-seo.md`.

## Sources
- [S12] https://nextjs.org/docs/app/guides/data-security
- [S13] https://docs.astro.build/en/concepts/islands/
- [S14] https://tailwindcss.com/docs/detecting-classes-in-source-files
- [S15] https://ui.shadcn.com/docs
