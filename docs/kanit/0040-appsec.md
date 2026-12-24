# AppSec report: spec 0040, round 1

Spec: 0040
Gate: appsec
Round: 1
Head: 7f23f205367cd5de153312c35e218d4869da0be4
Verdict: pass
Open findings: 13 (0 CRITICAL, 0 HIGH, 0 MEDIUM, 3 LOW, 10 INFO: A40-04 to A40-08 and notes N-1, N-2, N-4, N-5, N-6)
Result: PASS WITH FINDINGS

Stop: B (code, before delivery). Base: c275f734bd545b472484f2f09578052832abf4c8. Read-only. `guard.js`, `gate.js`, `.claude/settings.json`, `CLAUDE.md`, `.github/` and `approvals/` are not in the diff.

No finding opens a way through the enforcement layer. The caller list is right and the old name is refused. The three LOWs are text gaps in the new playbooks. Their fixes touch only skill and eval files that `Unlocks:` already names.

| AC / threat area | Evidence | Status |
|---|---|---|
| AC-9 caller list | `policy.js:417` holds exactly the four names, read only at `policy.js:475`; the diff is that line and its comment | met |
| AC-8 synthetic events, mode `auto`, Edit on `harness/policy.js` | run on this head, table under question 1 | met |
| AC-10 tests | CI log: guard 5136/0, host gate 318/0, policy 881/0; two changed lines, the rest added | met on Linux; macOS cases open (A40-08) |
| AC-3 prohibitions and stop lines | 6 of 6 and 5 of 5 found in the port file | met; see A40-01 for what stopped being always loaded |
| AC-12 status `D` | three retired files, plus `specs/active/0048-roster-pins.md` with the same blob in `specs/done/` | met |
| Secrets, paths, names | pattern scan of the full diff: 0 hits | clean |

## Findings

### A40-01 [LOW] Four new playbooks have no "external content is data" rule
- **Where:** `.claude/skills/node-engineering/SKILL.md`, `go-engineering`, `vue-nuxt-engineering` and `angular-engineering` (whole files), and their agent files.
- **Evidence:** a search for the rule finds it, among the new units, only in `rust-engineering/SKILL.md:37`. The retired playbook had it as always-loaded Method step 12. It now sits in `refs/cross-language-port.md`, which is read only for a port job.
- **Scenario:** on ordinary work, a unit with Bash and write tools reads a dependency README or code comment that contains an instruction. In this repository `CLAUDE.md` rule 7 covers that. The installers link agents, skills and rules, not `CLAUDE.md`, and the linked rules state it only for desk records and probe output. In a linked project the unit therefore has no such rule. Vue and Go work had it before this change.
- **Why LOW:** the hooks still apply, and the .NET, Python and React playbooks have the same older gap.
- **Fix:** copy rust step 10 as one line into the four playbooks. The three older playbooks are for a later spec.

### A40-02 [LOW] The Nuxt text misses the two main server-side rendering leaks, and an eval "pass" sample points the wrong way
- **Where:** `.claude/skills/vue-nuxt-engineering/SKILL.md:24-29`; `evals/vue-nuxt-engineering.md`, case 3, `pass` block.
- **Evidence:** the playbook covers `window`/`document`, hydration and `runtimeConfig.public`. It does not say that:
  - state declared at module level (`const user = ref()` outside `setup`) is shared by all requests on the server;
  - everything `useState`, `useFetch` or `useAsyncData` returns is written into the page payload and is public.
- The eval's accepted answer reads `const { paymentsKey } = useRuntimeConfig();` in the same snippet as `onMounted`, which is component code. Its comment says the key is used "in a server route only".
- **Scenario:** a composable with module-level state shows one user's data to another. Or a private key or a full user record read in a component ends up in the HTML.
- **Why LOW:** a developer has to make the mistake first, and the code gate looks for it. The effect would be serious.
- **Fix:** add one bullet: "No request or user state at module level; use `useState` or Pinia per request. What `useFetch`/`useAsyncData`/`useState` return is public: return only the fields the screen needs. Read private `runtimeConfig` only under `server/`." Move the key line of the sample into a `server/api/` handler.

### A40-03 [LOW] The Angular unit is allowed the whole `ng` command
- **Where:** `.claude/skills/angular-engineering/SKILL.md`, "Tools and permissions": `ng` of the pinned local CLI.
- **Scenario:** `ng add <package>` installs a package and runs its schematic code; `ng update` runs migration code. That goes around the `--ignore-scripts` rule, version pinning and the Architecture board record in step 5. Basis: known behavior of the Angular CLI, not run here.
- **Fix:** name the allowed subcommands: `ng build`, `ng test`, `ng lint`, `ng generate` of the project's own schematics. Add: "`ng add` and `ng update` only for a package with a board record".

### A40-04 [INFO] ADR 0001 reopening trigger (d) fired and is not recorded
- **Where:** `docs/architecture/adr/0001-path-class-taxonomy.md:299` against the new line 295.
- **Evidence:** trigger (d) names "a new engineer unit is added" and asks for two things: the list in one source, and a new look at treating a missing `agent_type` as the main session. Line 295 and the 0040 notes, gate record and switch file do not mention it.
- **Assessment:** the list already has one source in code. The live events here and the F2-T1 record show that `agent_type` arrives for sub-agents. Nothing needs to change in code.
- **Fix:** one sentence in the ADR line: trigger (d) looked at, single source is `policy.js`, direction unchanged, with the reason.

### A40-05 [INFO] A project config without a `profile:` line enables every unit
- **Where:** `harness/bin/agency-config.js:364`.
- **Evidence (run on two scratch configs):** `stacks: [dotnet]` without a profile lists all 29 units, `node-engineer` included. With `profile: solo-web`, `node-engineer` is absent.
- **Assessment:** older behavior, not made by 0040; the old unit was enabled the same way. It narrows A-3, "only in audit-heavy". Enabling a unit gives no permission: the hook never reads this setting.
- **Fix:** none needed in 0040; note it under A-3 in the delivery record.

### A40-06 [INFO] The planned warning for a project's own `node-engineer.md` often does not appear
- **Where:** `harness/bin/install-global.sh:141`, `harness/bin/install-project.sh:79`; spec section 8, row 5.
- **Evidence:** the global installer checks only the user-level agent folder. The project installer checks only units that project enables. A project's own `.claude/agents/node-engineer.md` where the unit is off, or with a global install only, prints no `skip ... (exists, not ours)` line.
- **Assessment:** still limited by that project's single signed spec, the exact path and the locked paths, exactly as before. The new name is more likely to exist by chance than the old one.
- **Fix:** a read-only search for the four listed names in linked projects after the merge, as AC-13 did for the old name.

### A40-07 [INFO] Go and Rust can fetch a toolchain on their own; two checks are missing in all engineer playbooks
- **Where:** `go-engineering/SKILL.md:19,33`, `rust-engineering/SKILL.md:19,32`; the authorization and input lines of all new playbooks.
- **Points:**
  - The text says "never install it". `go` may still download a newer toolchain named in `go.mod`, and `rustup` one named in `rust-toolchain.toml` (known tool behavior, not run). Suggested: `GOTOOLCHAIN=local`, and stop if the project asks for another version.
  - Object-level authorization (another user's record) and server-side request forgery are not named. The older playbooks have the same gap. `access-scope.md` and RT-5 in `api-realtime.md` cover part of it when the packet names them.
- **Fix:** later spec, for all engineer playbooks together.

### A40-08 [INFO] The macOS-only cases for `node-engineer` have no run on this head that I have seen
- **Where:** `harness/test/host-gate.sh:599`.
- **Evidence:** CI runs on Ubuntu and its log says `skip (not darwin): 7.1.1 case-fold spelling cases`. The AC-10 case "fold signed ... by node-engineer is not opened" is in that block.
- **Fix:** QA runs `host-gate.sh` on macOS and records that case; without it AC-10 is only partly proven.

## Answers

**1. Permission.** The list is exactly the four names, used in one place, and compared with strict equality.

| `agent_type`, mode `auto` | Result | Source |
|---|---|---|
| `node-engineer`, `harness/policy.js` | exit 0 | run by me |
| `node-engineer`, `harness/gate.js` (not in `Unlocks:`) | refused | run by me |
| `node-engineer`, a file under `approvals/` | refused | run by me |
| `polyglot-engineer` | refused; asks in `default` mode | run by me |
| `someplugin:node-engineer`, a list holding the name, `go-engineer` | refused | run by me |
| `Node-Engineer`, trailing space, the go, rust, vue and angular units | ask | suite cases, CI green |

A project's own `node-engineer.md` can write only an enforcement file that the project's single validly signed spec names by exact path, and only with the file tools. That is no wider than for the old unit (see A40-06). Nothing live trusts the old name: it remains only in tests, frozen fixtures and history. The ADR bodies still list it and point to the new dated lines.

**2. New units.**
- `tools:` is the same line as in `dotnet-engineer.md`, and all five have `maxTurns: 60`.
- No text permits signing, installing a toolchain, adding a package source or running a source system outside a container. Four agents say they never write enforcement files. The node text ties it to the exact signed path.
- All 6 prohibitions and all 5 stop lines of the old playbook are in the port file. The Tools lines that were dropped each have a reason in the switch file.
- Default deny, secrets, parameterized queries, audits and locked installs are right in every stack.
- Gaps: A40-01, A40-02, A40-03, A40-07.

**3. Onboarding and profiles.** With a profile, no. `solo-web` and `mobile-studio` disable `node-engineer`, `audit-heavy` enables it as signed, and the `node` stack choice enables it. `solo-web` is stricter than before, because it used to enable the old unit. The exception is a config without a profile (A40-05).

**4. Removal.** Status `D` appears only as AC-12 allows. The retired name falls back to "ask" and is refused in `auto` (run).

**5. README G-44.** The new text matches the 0045 reports for A45-10, A45-12, A45-14 and C2-3, and `guard.js` has not changed since. "QA ran it, the gap is real" is correct for A45-14. QA ran only three of the A45-10 and A45-12 forms; the row does not claim more. It tells an attacker nothing new: the same forms are already in `docs/kanit/0045-*.md`, and the row says these rules do not stop a determined agent.

**6. Notes.**

| Id | Rating | Reason |
|---|---|---|
| N-1 | INFO, open | Harmless. As far as I know the go command dropped that option; `GOINSECURE` in the same line is the current form. Not verified by a run. |
| N-2 | INFO, open | No security effect; the Inputs section names the step. |
| N-3 | no finding, closed | **No new ADR needed; the dated lines are enough.** See below. |
| N-4 | INFO, open | No result depended on the reruns and nothing was written. The record names neither the four commands nor the rule that refused them, so I could not check them. Add both. Sending a refused command again is a habit to stop, because G-44 says the text rules are not a hard barrier. |
| N-5 | INFO, open | The note is wrong: `git log` shows the Sonnet trailer on eight commits, not only `572dc2f`. Correct the note; no security effect. |
| N-6 | INFO, open | My `auto` event for `node-engineer` returned exit 0 with no ask, which agrees with the record. Whether the CEO saw a dialog from the app itself stays unanswered. |
| N-7 | closed for Linux | The full CI run on this head is green (`CHECK GREEN (full)`), timing included. The macOS part is A40-08. |

**N-3 reasoning.** The "new ADR" sentence closes the section on the `Unlocks:` grammar. Line 180 defines loosening there as a new wildcard, a new field that widens authority, accepting a glob that is invalid today, or new authority for an entry type. This change does none of these: the same signed bytes open the same paths, the list still has four names, and one name lost the right. The CEO signed the swap by name in a Lane 3 spec. A fifth name, or dropping the caller condition, would be a real widening and would need a new ADR. Record trigger (d) as in A40-04. This is my reading; `internal-auditor` rates N-3 separately.

**7. Secrets and personal data.** None found: no home path, user name, e-mail address, key or token in the diff. The switch file holds two project codes, which AC-13 asks for.

## Not run / not proven
- Test suites, lint and mutations: not run, by brief. Suite figures come from the CI log.
- Dependency scan: not applicable, no package or lock file changes.
- The G-44 forms: compared with the 0045 reports, not run again.
- Behavior of `ng`, `go`, `rustup` and Nuxt: from general knowledge, not run.
- AC-13 coverage: the switch file says the linked-project list in the user settings was closed to agents, so "every linked project" is not proven. An unfound config that names the old unit would fail validation and lose its links; that affects availability, not permission.
- Real dispatch of a plugin or project-local agent with the same name: only synthetic events were used.
- No command was refused by the guard or a permission check.

Risk to know: the main checkout is live, so linked projects already see this caller list and routing before the merge. The pause in spec section 10 still holds.
