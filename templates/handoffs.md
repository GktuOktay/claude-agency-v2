# Handoff shapes

Rule: a long report is a defect. Long evidence goes on disk (scratchpad, never the repo), the handback names the path.

## A. Unit handback (non-gate units), at most 10 lines
```
status: done | partial | blocked
head_sha: <sha>
artifact_path: <path>
findings: <total count>; <id> <severity> <one line> ...   (none when empty)
files / evidence / assumptions: only when they apply
```
A `DESK` block is not counted. Security findings follow in full text, outside the count. If findings do not fit: give the total count and every HIGH+ and MEDIUM, never drop one silently.

## B. Gate report (spec-critic, appsec, architecture-board, qa-engineer, internal-auditor, quality-office), handed back in full
```
Spec: <NNNN>
Gate: <unit>
Round: <n>
Head: <40-char sha | draft>
Verdict: pass | fail
Open findings: <count; every unfixed finding, accepted LOW and INFO included>
Result: <the unit's own word, e.g. CLEAN>
```
`pass` = no open CRITICAL or HIGH. Exactly one `Verdict:` line.

| AC / threat area | Evidence | Status |
|---|---|---|

| Id | Severity | file:line | Finding | Action |
|---|---|---|---|---|

## Not run / not proven
none, or one item per line with the reason. CI evidence: `CHECK_PENDING: <40-char head>`; never wait for it (TST-10).

A Write-capable unit or the main session writes the report file from the received text. Durable gate reports stay in `docs/kanit/`. Test reports: exit code, every runner summary line with counts, SHA, command, log path `scratchpad/<name>.log`, text of every FAIL and SKIP.

## C. Closing summary to the CEO (Turkish)
- Delivery: spec, what changed for the CEO
- Merged SHA
- Scorecard: figures and path
- Token card: used; baseline if one exists
- Rulings and assumptions
- Open risk
- One next recommendation

## Question package (one decision, at most 8 lines)
| Part | DESK field | Hook check |
|---|---|---|
| the decision, one question | title | at most one `?` |
| source | `source=` | none |
| recommendation and reason | `recommendation=` | exactly one, has a letter or digit |
| context, options A/B, cost of reversal | `body=` or second word | at most 5 non-empty lines, 1,500 characters |

## Start/end checklist (work without an issue)
Start: signature verified; brief (code, AC, files, budget); API contract known or `none`.
End: checklist complete; fresh SHA; changelog line (one user-visible sentence; PR body unless `CHANGELOG.md` is owned); secret scan green.
