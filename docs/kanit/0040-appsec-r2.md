# AppSec report: spec 0040, round 2

Spec: 0040
Gate: appsec
Round: 2
Head: a842e4e6d7f70175b53368d64c126ebb4823dc62
Verdict: pass
Open findings: 8 (0 CRITICAL, 0 HIGH, 0 MEDIUM, 0 LOW, 8 INFO: A40-05, A40-06, A40-07 second point, N-1, N-6, and new A40-09, A40-10, A40-11)
Result: PASS WITH FINDINGS

Stop: B (code, before delivery). Base of this round: 7f23f205367cd5de153312c35e218d4869da0be4. Read-only; no suite run, by brief.

All three LOWs of round 1 are closed. The fix round changed no enforcement file and widened no permission. Three small text gaps remain in the new wording, all INFO. None needs a third round.

| AC / threat area | Evidence | Status |
|---|---|---|
| Enforcement code since round 1 | `git diff --quiet 7f23f20 a842e4e` over `harness`, `.claude/settings.json`, `.claude/rules`, `.claude/agents`, `.github`, `approvals`, `CLAUDE.md`, `specs`: no difference. Working tree of `harness` and `.claude` equals the head | unchanged |
| Changed files | 13: 11 `M`, 2 `A` (gate reports), all mode `100644`, no `D` | clean |
| Secrets, home paths, user names | pattern scan of the added lines outside `site/`: 0 hits; in `site/index.html` only four line-count figures change | clean |
| AC-2, AC-4 playbook and eval text | read line by line, below | met; A40-09 to A40-11 are INFO |
| AC-9 caller list | `harness/policy.js:417`, four names, used only at line 475 | met |
| AC-10 macOS case | see A40-08 | met |

## 1. Findings of round 1

| Finding | State | Evidence |
|---|---|---|
| A40-01 LOW | **closed** | The data rule is in node (`SKILL.md:40`, step 12), go (`:39`), vue-nuxt (`:37`) and angular (`:39`), with the same meaning as rust `:37` |
| A40-02 LOW | **closed** | `vue-nuxt-engineering/SKILL.md:26` covers module-level state, the public payload and private config. "Only under `server/`" is stricter than Nuxt requires, which is the safe side. In `evals/vue-nuxt-engineering.md:47-51` the key is now read in a `server/api/` handler with `useRuntimeConfig(event)` and is not returned. By reading, the sample still meets the case's four patterns. Remainder: A40-09 |
| A40-03 LOW | **closed** | `angular-engineering/SKILL.md:65` names the subcommands; `ng add` and `ng update` need a board record. Remainder: A40-11 |
| A40-04 INFO | **closed** | ADR 0001, the dated 0040 line, records trigger (d); see question 3 |
| A40-05 INFO | open, accepted | Older behavior; goes under A-3 in the delivery record |
| A40-06 INFO | open, accepted | Read-only search in linked projects after the merge |
| A40-07 first point | **closed** | go `:19`, `GOTOOLCHAIN=local` and stop on another version: right and safe. rust `:19`: right instruction. Remainder: A40-10 |
| A40-07 second point | open, accepted | Fold for the next spec that opens the engineer playbooks |
| A40-08 INFO | **closed** | `host-gate.sh:599` stands in the block that otherwise prints `skip (not darwin)`. QA's macOS run had 719 passed, 0 failed, against 707 at base with 12 cases added. The harness is unchanged since. This is inferred from the figures and the file; I did not see the case line in a log |
| N-1 INFO | open, accepted | Harmless outdated option |
| N-2 = Q40-4 | **closed** | "performance" is in angular `:34` |
| N-4 INFO | **closed** | See question 4 |
| N-5 INFO | **closed** | Corrected in the folds file |
| N-6 INFO | open | Waits for the CEO's answer about the dialog |
| Q40-5, Q40-6 (QA's findings) | text is there | Switch file row 11 gives a reason, and `talent-capacity/SKILL.md:19-21` does collect repeated deviations. Port file step 8 names Rust |

## 2. New in the fix round

Nothing was loosened. The Angular Bash line became narrower: before, it allowed all of `ng`. The gaps below are in new text.

| Id | Severity | file:line | Finding | Action |
|---|---|---|---|---|
| A40-09 | INFO | `.claude/skills/vue-nuxt-engineering/SKILL.md:26` | The bullet recommends Pinia for per-request user state, but its list of what lands in the public page payload names only `useState`, `useFetch` and `useAsyncData`. With server-side rendering, Pinia state is also written into the payload (general knowledge, not run). A user record or token placed in a store on the server would be readable in the HTML. INFO because the same bullet states the principle | Add "and Pinia state" to that sentence; next spec that opens the playbook |
| A40-10 | INFO | `.claude/skills/rust-engineering/SKILL.md:19` | "Do not let `rustup` fetch it" gives no means. A plain `cargo` call may start the download by itself, and the older file name `rust-toolchain` is not mentioned (general knowledge, not run) | Name both files, check with `rustup toolchain list` first, and set `RUSTUP_AUTO_INSTALL=0` if the installed version supports it; next spec |
| A40-11 | INFO | `.claude/skills/angular-engineering/SKILL.md:65` against `:33` | `ng add` and `ng update` stand in the list of allowed commands. The sentence says that they run package code, but not how that fits step 5 (`--ignore-scripts`, pinned version). A unit could read the board record as a release from both. The text is what I proposed in round 1; the gap is mine | Add "with an exact version; step 5 still applies"; next spec |

These three go to the folds file. Under the round limit, no code commit follows round 2 for an INFO.

## 3. The ADR line

**Agree, with one limit.**
- `harness/test/fixtures/pretooluse-subagent.json` is a recorded sub-agent event with `"agent_type": "t1-probe"`, and `docs/kanit/0004-t1.md:16` lists the field.
- `harness/policy.js:475` refuses only when the field is present and not in the list. If the field were missing, the F2-T1 edit would have passed too. So that record does not prove that the field arrives.
- My round 1 sentence that the F2-T1 record "shows" it was too strong. The ADR text is the correct version.
- Limit: the recorded event is from the time of spec 0004. It does not prove the behavior of a later app version. If the field disappeared, the caller condition would open silently. The first part of trigger (d) covers that case and stays in force. A live refusal of a unit that is not on the list would be the fresh proof.

## 4. N-4

**Closed, as a process note.**
- The rule on globs that could reach the closed config folders is `harness/guard.js:2052` (`globState`, line 167). It explains the first three refusals: `?` counts as a glob character, so an added `$?` is a word that could expand to anything, and so is a variable followed by `*`. By reading, these were refusals of the added shell text, not of the files being read.
- The rule on variables or globs in interpreter commands is at line 2048. It exists as described. `shasum` is not in the interpreter list (line 86), so I cannot derive the fourth refusal from the description alone.
- As described, the reruns removed exactly the parts that the rules object to, only read data, and opened no closed path. I have the description, not the literal commands.
- The habit remains wrong: a refused command is reported, not sent again in another form.
- The folds file still lists N-4 as open. This section can serve as the record it asks for.

## 5. Enforcement code

Unchanged since round 1: `harness/*.js`, `harness/bin`, `harness/test` and the settings. The round 1 results on the caller list therefore still hold for this head.

## Accepted residual

Accepted: A40-05
Accepted: A40-06
Accepted: A40-07 (second point)
Accepted: A40-09
Accepted: A40-10
Accepted: A40-11
Accepted: N-1

N-6 is not accepted; it needs the CEO's answer. This delivery changes files under `harness/`, so accepted INFOs still count as open. Exception 1 of rule 4 asks for a report with no open finding, so **the merge into `main` goes to the CEO**.

## Not run / not proven
- Test suites, lint, evals and mutations: not run, by brief.
- CI on this head: still running when I looked (run 51526351977). It must be green before the merge; I claim nothing about it.
- Behavior of Nuxt, Pinia, `ng`, `go` and `rustup`: general knowledge, not run.
- Dependency scan: not applicable, no package or lock file changed.
- AC-13 coverage of the linked-project list: unchanged from round 1, open as Q40-2.
- No command of mine was refused.
