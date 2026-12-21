# 0038 notes (non-normative)

Background for `specs/draft/0038-budget-brake.md`. If this file and the signed spec differ, the spec wins. After gate round 1 (`0038-gates-r1.md`) modes and onboarding moved to 0042 (`0042-notes.md`).

## 1. What exists already
| Need | Already there | Gap closed by 0038 or 0042 |
|---|---|---|
| Budget per packet | `routing.md`: `Budget: N tool calls`, 15 per file, at least 20, stop at 80% | text only; no code counts |
| Brake | `harness/loop.js`: same call 5 times, or a 2/3-call cycle 3 times; registered for all tools in `.claude/settings.json`, by `install-project.sh`, and in `container-settings.json` | no count per agent |
| Turn limit | `maxTurns` 20 to 60 in each agent file | stops without a warning; not tied to the job |
| Model per project | `.agency/project.yml` `models:`; onboarding answer `budget` low/balanced/high; `session-start.js` prints a `models:` line | no user-level choice, no lane, no table of the result |
| Gate floor | `agency-floor.js`: six gate units, floor `sonnet`; enforced on config files | an Agent call with a lower `model` is not refused |
| Onboarding | nine questions, `agency-config.js init / answers / apply`, `install-project.sh` | four steps by hand, no single command |
| Org audit | `talent-capacity` playbook: bottlenecks, idle units, model fit, token cost from scorecards | not due after a job; no per-run token source |

## 2. What the hook can see
From `harness/test/fixtures/pretooluse-subagent.json`: `session_id`, `transcript_path` (main session), `cwd`, `scratchpad_dir`, `prompt_id`, `permission_mode`, `agent_id`, `agent_type`, `effort`, `tool_name`, `tool_input`, `tool_use_id`. No token, usage or prompt field. `agent_transcript_path` appears only in `subagentstop.json`.

Observed once, 2026-12-20, by this author during its own run (Grep on its own transcript, counts and field names only):
- `<session>/subagents/agent-<id>.jsonl` and `.meta.json` exist while the agent runs.
- The first user record holds the brief, including its `Budget:` line. `content` is a string there.
- `usage` fields and the latest tool calls were present at that moment.

So a token source probably exists. It was not chosen for the brake because: one observation, undocumented format and write timing, a file of several MB parsed on every call, and no agreed token limit per job. Reading the brief's number has a safe fallback (the ceiling), so the same uncertainty is acceptable there.

Not proven: that the hook itself, which runs before the tool, sees the file on the agent's very first call. Design answer: if the file is not there yet, the ceiling applies for that call and the number is read on a later one; only a successful read is kept.

`subagent_type` and `model` as fields of the Agent call come from the transcript recipe in the `talent-capacity` playbook; there is no payload fixture for that tool. If a field is missing, the floor check lets the call pass.

## 3. Why the warning is a refused call
`loop.js` already refuses with exit 2 and the text reaches the agent. Adding context to a passing call is another channel of the host, not used or tested in this repo. A later change can switch once it is proven.

## 4. Coverage of the Plane items
| Item part | Result |
|---|---|
| AGNCY-4 80% / 100% | kept, on tool calls |
| AGNCY-27 four-part audit, BA pre-checks | kept |
| AGNCY-3, AGNCY-5 | 0042, `0042-notes.md` section 1 |

## 5. Draft 0007
| 0007 part | Result |
|---|---|
| Lane-to-model table (REQ-7 to REQ-9) | absorbed by 0042, see its notes |
| Ask rules in settings (REQ-1 to REQ-6) | not absorbed; would need a settings patch today |
| Preload trimming (REQ-10 to REQ-13) | not absorbed; belongs to reading cost, after 0037 is measured |
| Path-scoped rules, Node pin, CEO commands (REQ-14 to REQ-23) | not absorbed |

0007 counts 18 units and builds on drafts 0005 and 0006; today there are 25 units. What is left of it must be rewritten before use. Neither spec edits or moves the file.

## 6. Split
The joint draft had 15 criteria and about 23,600 bytes. Gate round 1 added criteria and, by two HIGH findings, files to `Unlocks:`. So it was cut in two:
1. 0038: brake, hook floor, usage report, closing audit, pre-checks (AGNCY-4, 27).
2. 0042: modes and onboarding (AGNCY-3, 5). Onboarding needs the modes, so these stay together.

The model floor has two halves. The check on the Agent call is in 0038: it needs only `agency-floor.js`, and the live hook is then written once. The check on mode and profile entries is in 0042, in the config validator that has the rule already.

## 7. Interplay
- `harness/test/**`: only added lines and new files, so the `main` PR does not go to the CEO for that reason.
- 0036 rewrites the Budget bullet and the handback bullet of `routing.md`; E-1 is added at the end of the rewritten bullet.
- 0037 adds the `index-budget` warning and derives unit counts; 0038 adds no unit.
- `talent-capacity/SKILL.md` is already above 9,000 bytes; the closing audit replaces the old token step to stay under 10,000.
- Parallel subagents share one `session_id`, so the repeat guard mixes their histories today. 0038 does not change that; it only keys its own counter per agent.

## 8. What happens to a subagent's tool call?
```mermaid
flowchart LR
  A[Tool call] --> B{Saves state?}
  B -->|yes, at most 30 above the limit| P[Pass]
  B -->|no| C{Count vs limit}
  C -->|under 80%| P
  C -->|80%, first time| W[Refuse once: warning]
  C -->|above limit| E{File edit, grace left?}
  E -->|yes| P
  E -->|no| S[Refuse: stop and report]
```
Text equivalent: state-saving calls pass, above the limit at most 30 of them, the final report always; under 80% every call passes; from 80% on, the first call that is not a file edit is refused once as the warning; above the limit only up to 10 file edits pass.
