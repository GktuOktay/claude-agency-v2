# Reference: release steps (on demand)

Read this when the spec shows a release to a server. If this file and `CLAUDE.md`, `.claude/rules/` or a signed spec disagree, the latter wins.

## Rules
- REL-1: Three steps: prepare (`devops-sre` package, `tech-comms` manual, `marketing` draft), approve (CEO), deploy (CEO runs the package). No step starts the next.
- REL-2: The package names one target, version, commit and digest (image digest, or SHA-256 of the artifact). The CEO's approval covers exactly that target, version, commit and package text, once; a rebuild, new commit or changed step voids it.
- REL-3: "Ready" needs AppSec PASS and the QA table on that commit, the same digest tried in test, a timed rollback drill (TST-6), a snapshot with the CEO's restore proof (DBS-3), and the firewall and rate rules. A missing item means "not ready". An item that cannot apply is `not applicable: <reason>`, shown in the package; for a security item only `appsec` may say so. For target test, a local run replaces "tried in test".
- REL-4: An agent never signs or fills an approval and never infers one from chat, an older approval, a merge or green CI. Where a merge triggers a deploy, the merge is the deploy.
- REL-5: After the deploy the running digest, read on the host and not from a public route (HRD-1), is compared with the approved digest (the package line `sha256` `verify-deploy` printed for the used record), then `/healthz` and error rate. A mismatch leads to a rollback proposal; the CEO runs it.

## Check
- check REL-1: the package, manual and draft exist before approval, and no agent ran a deploy step.
- check REL-2: the package names one target, version, commit and digest, and they match what was approved.
- check REL-3: each "ready" item has its evidence on that commit or a `not applicable: <reason>` line; a security one names `appsec`.
- check REL-4: no approval field was filled by an agent; a merge that deploys was treated as the deploy.
- check REL-5: the digest comparison, `/healthz` and error rate are recorded after the deploy.

## Not here
- Signing and verifying the package (`sign-deploy`, `verify-deploy`): `harness/README.md`.
- The package template: `.claude/skills/devops-sre/SKILL.md`.

## Sources
none
