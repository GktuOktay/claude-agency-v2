# Reference: design systems (on demand)

Read this when the spec shows design tokens or shared components. If this file and `CLAUDE.md`, `.claude/rules/` or a signed spec disagree, the latter wins.

## Rules
- DSG-1: Tokens have three levels: primitive, semantic, component. Screens use semantic ones; one source feeds web and mobile.
- DSG-2: Each pair has light and dark values and measured contrast; `WCAG 2.2 AA` [S16]; at 375 px and at 200% text nothing is lost, and web content reflows at 320 CSS px [S16].
- DSG-3: Motion has duration and easing tokens; under `prefers-reduced-motion` movement is removed, the information stays.
- DSG-4: A shared component lists purpose, states, when not to use it, name pattern, tokens. Removing or renaming a token is a breaking change: an alias stays for one release.

## Check
- check DSG-1: tokens have three levels; screens reference semantic tokens only; web and mobile values come from one source.
- check DSG-2: every pair has light and dark values with a measured contrast figure that meets `WCAG 2.2 AA` [S16]; at 375 px, at 200% text and at 320 CSS px reflow [S16] nothing is lost, or the run is listed "not verified".
- check DSG-3: duration and easing are tokens; with reduced motion on, no movement and no lost information.
- check DSG-4: each shared component has the five fields; a removed or renamed token has an alias.

## Not here
- Screen flows and state tables: `.claude/skills/product-design/SKILL.md`.
- Framework theming: `.claude/skills/software-architecture/refs/ui-frameworks.md`.

## Sources
- [S16] https://www.w3.org/TR/2024/REC-WCAG22-20241212/
