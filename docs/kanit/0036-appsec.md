Spec: 0036
Gate: appsec
Round: 1
Head: f262d35fe7c5d2a46c39a7dc8f26f2bdf84ced30
Verdict: pass
Open findings: 2
Result: PASS. CRITICAL 0, HIGH 0, MEDIUM 0, LOW 0, INFO 2. Neither INFO needs a CEO stop.

Stop: B (code). Base: `origin/dev` = merge base = fe02b3833eaf41c4c9338a4af0ef330fdf364e4d. 17 files, +761/-44. I changed no repo file.

## Threat areas

| AC / threat area | Evidence | Status |
|---|---|---|
| Signature | `approval.js verify` on the active spec: `APPROVED`, exit 0 | ok |
| Old vs new hook | I read the base version (existing worktree at fe02b38) and the head version in full. The only differences are the header comments, `PKG_HINT`, `packageCode` (:179-198), the check block (:305-308) and the option passed in `main()` (:335). Nothing else in `handle()` changed. | ok |
| Leak through `systemMessage` | It prints only `sum.hints`. These are the constant `HINT` (:37) or `PKG_HINT[pc]` (:181-185), and `pc` is always one of three literals. No text from the line, file or key reaches it. | ok |
| Leak through the stored record or log | The refusal calls the existing `reject(op, pos[0] \|\| '-', pc, raw)` with the unexpanded `raw` (:307). `storeRejected` rescans for secret, path and username (:121-124), and the file is written 0600. File content is never stored. One file-name gap: S-01. | ok, see S-01 |
| Existing floors | The new check runs after every one of them: line count, 1,024-byte limit, raw secret, path/username, op allow-list and role, reserved names, `@file` gate, secret/path/username on expanded values, `bad_line` (:252-304). It can only add a refusal. | not weakened |
| Crash / fail open | `packageCode` has its own try. A throw gives `recommendation_missing` for that line only (:306), so it fails closed. The valid question and the comment in the same block are still applied (AC-12 test). | ok |
| Hang, huge `@file`, odd Unicode | No nested quantifiers in the regexes. Files are capped at 16 KB before the check (:161). I probed a verbatim copy of the function with 16 KB of letters, LF, CR, spaces, `?`, lone surrogates, NUL and combining marks. Worst case was 0.51 ms, with no throw. | ok |
| Switching the option off from outside | `main()` passes the literal `{ questionPackage: true }`. No environment variable, policy key or payload field is read for it. The comparison is `=== true` on `opts`, never on the payload. Only a direct `handle()` caller can omit it (documented, R-4). | not possible through the process entry |
| Field-name bypass | Names are compared lower-cased, so `Body=`, `Title=` and a second `Recommendation=` are checked. `bin/desk/tabtab.js:180-182` accepts no other name for title, body or recommendation. | ok |
| Rules: Type 1, envelope, stop-and-report | `CLAUDE.md`, settings, policy, port and adapters are not in the diff. The `routing.md` Lanes section has the same hash at base and head. The `terse-mode.md` Off paragraph is unchanged. E-4 still lists signature, rule 4 approval, rule 6 objection, Type 1 notice, Stop-and-report and escalation as full-detail events. Only reasons ("Why:") and duplicated sentences were cut. | not weakened |
| Merge-gate text | Shape B (`Head`, one `Verdict`, `Open findings` counting accepted LOW/INFO) matches the merge checklist in `delivery-management/SKILL.md` step 9, which is unchanged. | ok |
| AC-8 sizes | 18,240 -> 18,147 (-93), as the spec states. | ok |
| Frozen tests | No removed or changed line under `harness/test/`. `desk.sh` gains one comment line and one `run` line. | ok |
| Secrets in the diff | Pattern scan of all added lines, including absolute paths and the user name. The only hit is a fake token built at runtime in `question.test.js:68`. | ok |
| Dependencies | No package or lock file in the diff. | none added |

**Test evidence**
- Command: `sh harness/test/desk.sh`, run in a fresh scratch clone at the head SHA.
- Result: exit 0, 774 `ok` lines, 0 FAIL, 0 SKIP.
- Summary lines:
  - desk-core 93/0
  - desk-tabtab 207/0
  - desk parity 16/0
  - hook 51/0
  - detector 43/0
  - settings 27/0
  - round2 9/0
  - paths 83/0
  - unnamed suite 60/0
  - rollout 72/0
  - tt-read 68/0
  - question 45/0
- Log: `scratchpad/appsec36/desk.log`.
- The test's own scratch directories were removed at exit.
- `site-data.js --check`: exit 0.

**Earlier security findings (`0036-gates-r1.md`)**

| Fold | Closed by |
|---|---|
| F-1 | `reject` with unexpanded `raw`; E-6 resend step in `desk.md` |
| F-2 | `@file` and inline body tests; split on CRLF, LF, CR, U+2028, U+2029 |
| F-3 | `qa-verification` checklist line, `terse-mode.md` line, `handoffs.md` shape B |
| F-4 | shape A overflow rule; E-1 names the shape B fields |
| F-5 | shape B fields and the mandatory "Not run / not proven" section |
| F-6 | Lanes hash equal; cuts match the C and W list |
| F-7 | E-2 text in `routing.md` |
| F-8 | E-4 event list in `routing.md` |
| F-10 | valid and refused question on the `tabtab` fake: one request, then none |
| F-11 | 0700 `mkdtemp` removed at exit; `main()` passes only the one option |
| F-12 | own try, fails closed |
| F-13 | relative log path in `terse-mode.md` and `handoffs.md`. The "check excerpts for secrets, a secret in a log is a stop" part exists only in the signed spec (REQ-11) and `CLAUDE.md`, not in the new templates. Section 7.2 does not require it there. |
| F-21 | limits listed in `harness/README.md` |

## Findings

| Id | Severity | file:line | Finding | Action |
|---|---|---|---|---|
| S-01 | INFO | `harness/desk-hook.js:122` (old code, newly reached from :307) | Part of a quoted `@` file name stays in the stored record | Fix in a later hook change, or accept |
| S-02 | INFO | `templates/issue.md`, checklist "Secret scan"; `harness/bin/check:135` | The new "secret scan green" end check points to a step that knows only two patterns | Follow-up spec, or accept |

**S-01 [INFO] A quoted `@` file name with spaces is only partly masked.**
- Evidence: the mask is `replace(/@\S+/g, '@<file>')`, which stops at the first space. The tokenizer accepts `body=@"two words.txt"` as one reference (:95-101). A copy of the regex turned `body=@"notes for acme merger.txt"` into `body=@<file> for acme merger.txt"`.
- Scenario: a unit sends a question with such a file and a body that is too long. The line used to be sent and not stored. Now it is refused, and the tail of the file name is kept in the local `rejected` record. The code comment says each `@<path>` is stored as `@<file>`, which is not true here.
- Impact: very low. It exposes a file name only, never content. The unit chose the name, the record is a 0600 file of the same user, and the digest does not print it. The secret, path and username scans still run on the line.
- Fix: mask from the tokens instead of the raw text, or also match `@"[^"]*"`. Add a test with a quoted name containing spaces. This does not block 0036.

**S-02 [INFO] The issue checklist's secret scan is narrower than its name.**
- Evidence: `harness/bin/check:135` searches only for `sk-ant-...` and private-key headers. A `ghp_` + 36-character sample gave 0 matches against that pattern.
- Scenario: a unit commits a GitHub token, the step stays green, and the unit ticks "Secret scan".
- Impact: false assurance in a checklist. The scanner gap is older than this delivery, and the signed spec (7.1) names this exact step, so the template is compliant.
- Fix: a separate small spec that extends the step to the patterns `desk-floor.js` already knows. Until then, read the tick as "no Anthropic key or private key found".

**Checked, not counted as findings (they follow the signed wording)**
- A recommendation made only of U+3164 or U+115F passes, because Unicode classes these blank-looking characters as letters. This is the same class as the documented "a meaningless recommendation passes".
- VT, FF and U+0085 do not count as line breaks. The 1,500-character limit still applies.

## Files against `Unlocks:` and work packets
- 14 of the 17 changed files are named in `Unlocks:`, and all 14 are also in a work packet. `site/index.html` is unlocked but unchanged.
- Outside both lists are only the three you listed as known, all added in c108eb1: `specs/active/0036-process-standards.md`, `docs/kanit/0036-gates-r1.md` and `docs/kanit/0036-notes.md`.
- Merge note: `CLAUDE.md` rule 4, exception 1 sends a PR to the CEO when a changed file is outside the spec's Unlocks or work-packet files. Read literally, the two `docs/kanit` files meet that condition. Rule 4 also requires "no open finding" in the appsec report, and I have not accepted S-01 or S-02. The `test` -> `main` merge of this delivery therefore goes to the CEO unless both points are settled first.
- All four commit subjects name 0036.

## Not run / not proven
- `harness/bin/check` full profile: not run (QA and CI).
- S-01 through the live hook process: not run, because the guard refuses Bash commands that name the hook. Proven on a copy of the regex plus reading.
- One read-only Bash command that searched the adapters and also used `node -e` was refused: "BLOCKED by company guard: tt.js yazma işlemi ("harness/bin/desk/*.js") yalnız ops-steward birimi içindir. · node -e/-p/-r/--import ile masa modülü veya tt.js yüklenemez." I did not rerun it. I read the adapter files with Read instead, and did not list the question-like ops in the tool snapshot.
- Live TabTab server behaviour: not tested, only the in-process fake.
- Full git-history secret scan and dependency audit: not run. The diff adds no dependency.
- DAST and image scan: not applicable, no running application.

Budget: about 17 of 50 tool calls. Nothing left to do for round 1.