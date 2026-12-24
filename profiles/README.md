# Profiles

A profile is advice: a list of units to enable and disable, model overrides and a lane ceiling for one kind of user. The user applies a profile by hand to the user's own copy; the unit `talent-capacity` only recommends one and never applies it.

| Profile | Fits |
|---|---|
| `solo-web.md` | one person, web products, lanes 0 to 2 |
| `mobile-studio.md` | small studio, iOS and Android, store releases |
| `audit-heavy.md` | regulated or security-sensitive work, strongest final checks |
| `backend-only.md` | API and backend only, UI built outside, lanes 0 to 3 |

Rules every profile follows:
- It names every unit file in `.claude/agents/` exactly once, enabled or disabled.
- It never disables `business-analyst`, `qa-engineer` or `internal-auditor`.
- A gate is never bypassed. Disabling a unit that `.claude/rules/routing.md` requires for a lane closes that lane; the profile says which lane and sets `lanes.max` below it.
- Each profile opens with a block of the keys `units.enable`, `units.disable`, `models` and `lanes.max`, the key names of the planned machine form (`profiles/*.yml` under `.agency/project.yml`), so a later spec can convert it mechanically. This folder holds the markdown profiles and, beside each, its `profiles/*.yml` config fragment (added by T-3).
- Every profile is `Status: Draft`. How community users receive profiles is not decided yet.
