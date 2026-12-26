# 0059 appsec report

AppSec report: 0059 open findings of 0052 to 0058 | Stop: B (code) | Base: c11532e09bcd8880113c456406ef09a84d0816a7

Spec: 0059
Gate: appsec
Round: 1
Head: 096719e3dbf7f3130434458dbad33e96e7d43414
Verdict: pass
Open findings: 3
Result: PASS WITH ONE MEDIUM (S-02). It exists without 0059, and 0059 does not make it worse. CRITICAL 0, HIGH 0, MEDIUM 1, LOW 1, INFO 1. No HIGH+, so no security stop.

**Two parts of the brief are not fully covered:**
- I did not read the live body of PR 170, only the local draft `pr-0059.md`. Before relying on this report, compare the two.
- The live guard refused my own old-against-new comparison run. The guard statements rest on reading, the repository's own suite (run by me) and existing probe records.

Scope: `git diff c11532e..096719e`, 19 files. Spec blob sha256 starts with `19ce2417553d`, the value in the delivery record. I did not run the signature check.

## Findings

| Id | Severity | file:line | Finding | Action |
|---|---|---|---|---|
| S-02 | MEDIUM (exists today) | `harness/guard.js:1839`, `:1872-1879`; spec section 8, second bullet | Silent merge routes: section 8 names only part of them and rates them LOW | One fold line in 0059; the code fix is 0060 |
| S-01 | LOW | `harness/README.md:275`; spec 7.1; `docs/kanit/0059-notes.md:13` | The texts say a guard question is a refusal in `auto` mode. That is not proven | Correct the text; make the line mode-aware in 0060 |
| S-03 | INFO | `harness/bin/graph-digest.js:36` | Some odd outside paths still count as inside | None needed; same class as the accepted S-08 of the pre-signature gate |

### S-02 [MEDIUM, exists today] Section 8 understates the silent merge routes
- **Scenario:** an agent uses an ordinary command and a merge goes through with no question, into `main` too. No hostile intent is needed.
- **Evidence, run by another unit** (`docs/kanit/0060-probe.md`, guard at bf043cc; `guard.js`, `policy.js` and `guard.sh` do not differ between that commit and this head):
  - `cd <other repo> && gh pr merge 5 --merge`: silent, although the base there is `main`.
  - `cd <worktree> && gh pr merge --merge` and `git switch feat/x && gh pr merge --merge`: silent, although the base is `main`.
  - `gh mg 5`, `gh pr mg 5`, `gh alias set mg 'pr merge'`: silent.
- **Evidence, my reading:**
  - `gh pr update-branch 5`: the `pr` entry of `GH_GUARDED` (`:1839`) holds only `merge`, so no rule sees it.
  - `gh pr edit 5 --base main && gh pr merge 5`: the base is looked up before the command runs, so the old base is judged.
  - `git co feat/x && gh pr merge`: the lookup runs on the branch before the switch.
- **Without 0059 too?** Yes, for all of them. 0059 adds one line inside the `pr merge` branch, and that line can only add a question. A route that is silent with it was silent before.
- **What section 8 lacks:** `update-branch`, the base change, the branch switch before an unnumbered merge, and that the folder case also reaches `main`.
- **Why MEDIUM:** it can bypass constitution rule 4 through normal use. The 0060 gate already rated `update-branch` MEDIUM (`docs/kanit/0060-gates-r1.md:22`), and the higher rating wins. It is not HIGH: it needs an agent with merge rights, and a merge can be reverted. The 0058 notes also record a required check on `main`, which I did not check.
- **Smallest fix:** no code in 0059. Add one line to `docs/kanit/0059-folds.md` naming these routes, the rating MEDIUM and 0060 as the closing spec. If it is still open after round 2, it goes to the CEO.

### S-01 [LOW] A question in `auto` mode is not proven to be a refusal
- **What:** the new line uses `envelope`, which emits `ask` in every mode (`guard.js:1330`). The new README line says "`auto` modda ret". Spec 7.1 says the call "is refused, because nobody sees a dialog".
- **Evidence against that:**
  - README G-9 (`:364`) says these older envelope questions come out as "ask" in every mode, and give no CEO decision where the app passes them silently.
  - `docs/kanit/0004-t1.md:24-41` (B-1) records that in `auto` no dialog opened and the harmless test commands ran.
  - I found no later record that disproves this.
- **Scenario:** in `auto`, `gh pr merge 5` into `dev` runs while the CI query fails. The guard asks, but the app's own classifier decides and may let it run. The reader of README believes it was refused.
- **Why LOW:** it is still stricter than today's silence, it needs a failed lookup, and `dev` and `test` can be repaired. It also applies to every older envelope question, merges into `main` included.
- **Smallest fix:** the README sentence is signed text (7.2), so correct it in 0060, for example "`auto` modda pencere açılmaz, kararı uygulama verir (G-9)". For a real refusal, use the existing mode-aware helper `pathless` (`guard.js:1335`) instead of `envelope` in this line. Its refusal text is fixed and does not say why, so the reason text needs care.

### S-03 [INFO] Digest: remaining odd path spellings
- Still treated as inside (run on a copy of the pattern): a leading space, tab or NUL before `file:`, `file%3A///`, `my_scheme:/`, `1a:/`, `~/p/x.js`. All were inside before 0059.
- The other direction: a relative path whose first folder looks like a scheme (`a.b:c/x.js`) now shows only its base name and is not counted in a module. Nothing leaks.
- `graph.json` is made by our own tool and the digest stays out of git.

## Checks

| Question | Result | Evidence |
|---|---|---|
| Every failed or unreadable CI query asks | Yes | Read: `ghLook` returns `null` on any failure. Known base: the new line asks. Unknown base or timeout: the older line asks. Run (`guard.sh`): exit 1, oversized answer, base `main`, base query failing, each in `default` and `auto` |
| Readable but wrong answers | Refused as before | Run: empty, other shape, `null`, bare list, running check |
| A refusal turned into a question | No | Read: both refusals stand before the new line, and deny wins over ask |
| An earlier rule skipped | No | Read: one added line, none deleted, no new `return` |
| Three changed expectations | All allow to ask | Read: the only removed lines under `harness/test/` are 42, 2205 and 3003 |
| Other test lines | Only additions | Read: numstat 51/3, 49/0, 3/0 |
| New rows bite | Yes | Log `0059-t1-red.log` (engineer's run): 10 `FAIL` lines on the base guard. My run: the four break cases pass |
| Guard suite on this head | rc 0, 5595 passed, 0 failed | Run by me: `sec59r1-guard.log` |
| `usage.test.js`, `tools.sh` | 8 of 8; 123 passed, 0 failed | Run by me |
| `--desc` allowlist | Clean | Run on a copy of the function: all 1,114,112 code points, none outside the allowlist survives. Line break, `\|`, ESC, C1, bidi, zero width, lone surrogate and U+2028 become `?` |
| `--desc` cut and columns | Clean | Cut after cleaning, at most 60. No `\|` can appear, so no forged column or row |
| Output without `--desc` | Unchanged | Read: header and rows differ only when the flag is set. Run: older tests that fix whole rows pass. I made no byte comparison of old and new |
| Digest | Clean for `file:`, `FILE:`, `vscode-remote:`, `git+ssh:`, drive letters | Run. Every path the old pattern caught is still caught (read) |
| `adopt.md` patterns | Print no value | Run on a throwaway repository with fake values: tree gives file and line, history gives commit and file, messages give commit only. A colon in a file name shortens the output and shows no content |
| `adopt.md` stop rule | Sound | Read: the stop waits only for the remaining searches, which open no file. ADP-7 and later need the CEO's word after a found secret |
| `local-infra.md` | Sound | Read: `devops-sre` drops one named database, after checking that no build runs, only with the CEO's approval |
| `README.md`, `routing.md` | No route around the merge rule | Read: one retry, only when all checks are green, judged by the guard again; then stop. Exception: the wording in S-01 |
| Secrets, personal data, internal addresses | None | Pattern search over diff, commit messages and PR draft: no key, home path, user name or internal address. Only `127.0.0.1` and `noreply@anthropic.com` |
| Protected paths | Clean | Raw diff: nothing under `.github/workflows/` or `approvals/`, no `D` under `harness/`, no mode change. The spec 0057 move keeps its blob |

## Process question: Bash edit refused, then the Edit tool
**Judgement: the intended path, not a workaround. Severity: none (no finding).**
- `harness/README.md:174` requires file tools for this work and forbids Bash writers, scripts and interpreters for hook source.
- README, section "Zorlama dosyasını ne açar?", says a signed `Unlocks:` does not open Bash writes to enforcement files, while the file tools are the way it does open.
- The Edit call goes through its own hook, which judges the path. The file is in the signed `Unlocks:` by exact path, and `node-engineer` is an allowed caller.
- The reverse order (Edit refused, then Bash) would be a workaround.
- I know the event only from your brief; I did not see the refusal text. Recommendation: one line in `docs/kanit/0059-teslim.md`.

## Accepted residual risks of section 8

| Risk | Still LOW and correctly described? |
|---|---|
| Wrong folder, `gh` alias | No: see S-02 |
| Non-JSON answer split at commas | Yes, LOW (read). A bare `SUCCESS` reads as green. Only commas read as an empty list, which is refused at the root of a repository with workflows |
| 60 plain characters of a description | Yes, LOW. A path keeps its words (`?Users?someone?.ssh?id`), so a user name or a short token can survive. The header says "do not copy" |

## Not run / not proven
- Live PR body: not read. The brief excludes the real `gh` credentials, and my playbook allows no other network access.
- CI: `CHECK_PENDING: 096719e3dbf7f3130434458dbad33e96e7d43414`. Not read. The PR draft reports one local `check --fast` failure, a timing limit in the tool-watch suite.
- What the `auto` classifier does with a question about a real merge: not tested, because that would be an envelope action.
- Signature verification: not run.
- Dependency scan: not run; the diff adds no dependency.

**Guard refusal (not worked around):** one command, which was to write and run a probe script comparing the base and head guard with a stub `gh`. The rule on commands naming the agency tool refused it ("agency adının geçtiği komut izin listesinde değil"). My extra states (other exit codes, killed `gh`, URL and `-R` spellings) and my own run of the S-02 routes were therefore not run.

No merge was executed, and the real `gh` was not used. The worktree is unchanged (`git status` empty, same head). Temporary files are in `/private/tmp/claude-501/s/016870603725/scratchpad/`: `sec59r1-guard.log`, `sec59r1-pat/`, `sec59-text.txt`.
