# 0042 notes (non-normative)

Background for `specs/draft/0042-modes-and-onboarding.md`. If this file and the signed spec differ, the spec wins. Split from 0038 after gate round 1 (`docs/kanit/0038-gates-r1.md`).

## 1. Coverage of the Plane items
| Item part | Result |
|---|---|
| AGNCY-3 user profile outside git | kept; path `~/.config/agency/` instead of `~/.agency/` |
| AGNCY-3 `agency plan`, `agency mode` | kept |
| AGNCY-3 four modes | kept; Fable replaced by `opus` |
| AGNCY-3 main session (GM) model | advice only; the CEO picks it when he starts the session |
| AGNCY-3 ask once when the plan drops | kept: `plan` asks once about the mode |
| AGNCY-3 languages, working style in the profile | dropped: language is a project answer today, nothing reads a style field |
| AGNCY-5 two-stage wizard | kept |
| AGNCY-5 desk `none` | dropped: the config knows `local` and `tabtab`; needs a desk change |
| AGNCY-5 TabTab settings screen | dropped: other repository |

## 2. Which model does a unit get?
```mermaid
flowchart LR
  F[Agent frontmatter] --> M{Mode names the unit in this lane?}
  M -->|yes| MM[Mode model]
  M -->|no| FM[Frontmatter model]
  MM --> P{Own models: entry in project.yml?}
  FM --> P
  P -->|yes| PM[Project model]
  P -->|no| K[Keep]
```
Text equivalent: the frontmatter is the base; the mode replaces it for the units it names in that lane; an entry written in `.agency/project.yml` itself replaces both. Models of a named profile never enter. Every source is checked against the gate floor when it is loaded, and the hook of 0038 checks the Agent call.

## 3. What does `onboard` do?
```mermaid
flowchart LR
  A[Check directory] --> B[Plan and mode, if no profile]
  B --> C[Config questions or keep]
  C --> D[Show all writes]
  D --> E{CEO types y?}
  E -->|yes| G[Config, profile, installer]
  E -->|no| N[Nothing written]
  G --> H[onboard: done or merge by hand]
```
Text equivalent: an unsafe directory or invalid config is refused first; plan and mode are asked only without a profile; a valid config can be kept; everything to be written is shown; only the CEO's `y` starts the writes; the last line says whether the hooks are in place.

## 4. How named profiles enter the resolver (ruling T1-1)
`agency-config.js effective` takes the named profile's `models:` into the resolved result. Precedence: frontmatter < mode < named profile `models:` < project file `models:` (ruling T1-1). With `balanced` and an existing user profile the result equals today's behaviour. This repo is on `audit-heavy`, which sets `appsec`, `internal-auditor`, `qa-engineer` and `quality-office` to `opus`; `qa-engineer` and `quality-office` stay `opus` here.

## 5. Draft 0007
Its lane-to-model table (REQ-7 to REQ-9) is absorbed and changed: data in `modes.yml` with a resolver and a test, not a lint rule over a Markdown table. The `Run default:` line for container runs is not taken. The other parts: `docs/kanit/0038-notes.md` section 5.

## 6. Interplay
- `harness/test/**`: only added lines and new files.
- 0037 sets the session budget for `CLAUDE.md` and the rules at today's size plus 2,048 bytes. 0038 takes at most 850 of it, 0042 at most 500.
- The word `agency` is also a folder name (`harness/agency/`, `.agency/`, `.config/agency/`). A plain addition to the guard's stem list would refuse harmless commands that name those folders; hence 7.3 and the comparison in AC-3.
- ADR 0008 limits user scope to the TabTab address, token and role names; ADR 0010 records the new user layer.
