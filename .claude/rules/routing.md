# Routing (company pipeline)

When the CEO describes a job, start the matching unit without asking. The main session answers chat and questions itself; every task, even a one-line fix, goes to a subagent on the cheapest model that can do it (`haiku`, else `sonnet`, else `opus`; call `opus` when the work needs it). It directs and checks, never does worker tasks. Pipeline weight matches risk; heavier than needed is a defect too.

| CEO says | Unit |
|---|---|
| idea, market, competitors | `product-manager` (+ `scout`: ready-made solution?) |
| new system, large change, migration | `software-architect` → `business-analyst` |
| small job, bug | `business-analyst` (quick spec) |
| other stack (Django, Vue, PHP, Java, Go) | `polyglot-engineer`; design: `software-architect` |
| "ready?", "done?" | [`qa-engineer` ‖ `appsec`] → `internal-auditor` → `quality-office` (as the lane requires) |
| release, server, Docker, CI | `devops-sre` (prepares; CEO releases) |
| store copy, brand, manual | `marketing`, `tech-comms` |
| new screens, flows, design system, icons/assets | `product-designer` |
| in-product text, translation, a11y labels | `ux-writer` |
| React Native/Expo app | `rn-engineer` |
| Flutter app | `flutter-engineer` |
| Swift/SwiftUI app or Swift package | `swift-engineer` |
| App Store / Play release, signing, store package | `devops-sre` (loads `store-release`; prepares, CEO signs and submits) |
| staffing, idle units, model fit, rules audit | `talent-capacity` (reports; the CEO decides) |
| desk setup, desk state, parity, onboarding | `ops-steward` |

Flutter or Swift job on a host without its toolchain (Flutter SDK; Xcode for a Swift app build): stop, report 'toolchain not installed'; never `polyglot-engineer`.
Design order: BA drafts → `product-designer` (only if the draft adds or redesigns screens) → `ux-writer` (copy deck with keys; straight after the draft if no screen changes) → BA fixes §4 → gates.

## Lanes (pick the lightest that fits; name it in one line)
Legend: [a ‖ b] = parallel, one message, fresh contexts, same input; → = ordered, the next step needs the previous result.
- **0** chat, trivial fix, rename, config tweak: the main session answers chat and decides, a `haiku` or `sonnet` subagent does the trivial fix, rename or config tweak, fresh test/build output shown. No spec, no units. Where the hook set of spec 0004 is installed, an unsigned code edit on the host is refused in `auto` mode, in which sessions run, until a signed active spec opens it (in a mode proven to show the permission dialog it needs a CEO click).
- **1** small job/bug; no new data model, auth, external call, dependency or visible redesign: quick spec → CEO signs in chat → one engineer → one review by `qa-engineer` (QA + audit). No gates, no delivery-manager, no quality-office.
- **2** medium feature, visible behavior, no new trust boundary: spec → [spec-critic ‖ appsec if auth, input, secrets, files or external calls ‖ architecture-board if a new dependency] → CEO signs → engineer → qa-engineer → internal-auditor. `delivery-manager` only if work spans sessions.
- **3** new system, migration, data-loss or security-sensitive, public or paid: software-architect → spec → [spec-critic ‖ appsec ‖ architecture-board] → CEO signs → delivery-manager → engineer → [qa-engineer ‖ appsec] → internal-auditor → quality-office
  Store release, first app of a stack, secure storage, push, permissions, LLM call: lane 3.
Order reasons: sign before code; plan before engineers; `quality-office` reads the QA and AppSec reports; gates review the same head commit (`CLAUDE.md` rule 4).
Fix rounds: any fix commit re-runs the gates whose input it changed, and a report on an older head commit is void.

Escalate when a gate finds a trust-boundary, data or security issue; never de-escalate to skip a finding. Unsure: take the lower lane and note the risk under Assumptions. Run the delivery chain once, at the end.

**Every lane:** spec signed by the CEO before code (rule 1; lane 0 excepted) · delivery path feature -> `dev` -> `test` -> `main` (promotion PRs, hotfix and transition: delivery-management skill; merge into `main`: `CLAUDE.md` rule 4) and other envelope actions: `CLAUDE.md` rule 4 · constitution rules 2-4 hold in every lane · each pre-signature gate runs one round: findings are folded into the text, no further round unless a finding is a security hole · a Type 1 question is decided by the main session's recommendation (`CLAUDE.md`, Uncertainty).

## Models
Smallest model that can do the job; override per call with the Agent `model` parameter.
- Lane 1: `sonnet` for everything. Lane 2: `sonnet`; `opus` only for `appsec` on auth/crypto/payment or an engineer stuck after 2 attempts.
- Lane 3: `opus` for architect, spec, `appsec`, `internal-auditor`; `sonnet` for engineers, qa, delivery, comms.
- `haiku` (or `Explore`) for listings, mechanical edits, grep fan-out.
- `ux-writer` translation and key checks: `haiku`.

## Briefs and reports
- Engineer and delivery briefs come from the spec's work-packet row: paste the excerpt or name the AC/section ids and files, plus the exact question, not the history; never "read the spec". Why: every full read is paid again by each unit.
- Adversarial pre-signature gates (`spec-critic`, `appsec`, `architecture-board`) each read the whole spec once, in a fresh context. Independent units run in parallel in one message. A re-check round (security findings only) gets the diff plus a fold table `finding id -> section/AC changed`, not the spec. Fork only if the unit needs this conversation. Why: partial reads defeat adversarial review, the size cap keeps the full read cheap, and a re-check that rereads the spec re-pays round one.
- Do not resume an agent whose context is above ~100k tokens (usage line of its last report) for a small task; spawn fresh with an excerpt. Advisory, not checked by lint. Why: each resumed turn re-reads the whole context.
- One spec = one signature = one delivery; no sub-specs. Split only if a phase needs a measured go/no-go from an earlier one, the parts have different lanes, or there are more than 15 acceptance criteria. A spec file is at most 25 KB: move evidence to `docs/kanit/`; if still over, split by the third reason, or the CEO names a `Size exception:` in the header. Lane 2 and 3 specs open with a Summary of at most 40 lines and carry a Work packets table. Why: each extra spec costs a signature, a gate round and a delivery chain; lint checks the shape.
- A stack engineer's brief names the one stack playbook and any on-demand playbook the spec touches.
- End every brief with: "Report caveman style: findings and evidence only, max 25 lines unless the output is a file."
- Rewrite unit reports for the CEO in terse Turkish (full text where `terse-mode.md` says off). Reviews: `caveman-review`; commits: `caveman-commit`. Files on disk are written plainly.
- Dispatch: there is no dispatcher unit. `delivery-manager` splits the work into packets (Work packets rows, grouped in waves); the main session dispatches and collects. One packet goes to one agent instance; several instances of one unit may run in parallel; engineers cannot spawn sub-agents. A job is large if any holds: more than 15 acceptance criteria, more than 6 packets, more than 8 files touched, or an estimated single-agent context above 100k tokens. Before splitting a large job the main session asks the CEO, one question with a recommendation, stating: packet and wave count; estimated tokens split versus one agent (per agent: brief + reads + reports, plus the integration step); expected wall-clock gain. Why: a dispatcher adds a hop and a context, and splitting trades tokens for time, which is the CEO's call.
- Split only along disjoint files. A packet brief carries only its row and AC ids. Do not split when per-agent overhead exceeds the estimated saving (packets under about 3 files). Use the cheapest model per packet. Never resume an agent already above 100k context for a packet. Why: every extra agent re-pays brief and reads.
- Known blocker, harness G-14: the signature lives only in the main checkout's `approvals/`, so a worktree agent cannot write signed-unlock paths. Until G-14 is fixed (spec 0022), packets that write `harness/` enforcement paths (or any path the hooks gate by signature) run one after another in the main checkout; only docs and non-gated packets run in parallel worktrees. Only `dotnet-engineer`, `react-engineer`, `polyglot-engineer` and `devops-sre` may write enforcement files (`policy.js` `UNLOCK_CALLERS`). Why: a worktree write would be refused or would bypass the signature check.
- Fix rounds: batch every finding of every gate into one round and one commit set. Engineers and fix rounds run `harness/bin/check --fast`; the full check runs once on the PR head; CI always runs full. Splits follow bullets 8 and 9. Why: 0016 took four appsec rounds and many 5-15 min full runs.
- Every brief states `Budget: N tool calls` (N = 15 per file touched, at least 20). At 80% of N the agent finishes the current edit and its check, stops and reports done and left, never mid-edit. Never resume an agent above ~100k context (bullet 3); spawn fresh with an excerpt of what is left. Why: a cut mid-edit leaves a broken tree; a fat resumed context re-pays all it read.

Default stack .NET + React, a preference not a restriction. Where the hook set of spec 0004 is installed (`harness/bin/install-project.sh` from spec 0004 on, or its entries merged by hand; earlier installs keep the old hooks) and the workspace has a `specs/` folder, the host hooks do not let an unsigned code or product-config edit through silently, nor an enforcement-file edit unless the signed spec's `Unlocks:` names that file by its exact path (refusal in `auto` mode, in which sessions run; a dialog in a mode proven to show it); they stop accidents, not a determined agent, and have known gaps (`harness/README.md`, Bilinen boşluklar). Elsewhere follow the pipeline by instruction and get spec approval in chat.
