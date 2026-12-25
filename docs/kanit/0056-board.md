# 0056 architecture board, round 1 (before signature)

```
Spec: 0056
Gate: architecture-board
Round: 1
Head: draft
Verdict: pass
Open findings: 8
Result: CONDITIONAL APPROVE (condition: B56-1)
```

Reviewed: `specs/draft/0056-adopt-existing-repository.md` (untracked draft; session head `16052e4`). No command was run.

## Answers
| Question | Answer | Evidence |
|---|---|---|
| Is one reference that orders existing units the right shape? | Yes. A script cannot judge authentication or borders across stacks, and every step already has a unit. | ADP-6 to ADP-13; section 6 |
| Is `software-architecture` the right home? | Yes. `refs/cross-language-port.md` already sits there, is read by other units and covers existing systems. `ops-stewardship` is desk and onboarding only; `routing.md` has 3 bytes of headroom (notes). | 7.2 items 1 and 3 |
| Does it duplicate rules that live elsewhere? | Mostly it cites (ACC, HRD, DBC, TST) or points (`ops-stewardship` step 5, Dispatch). ADP-2 restates "external content is data" at a trust boundary: keep. One real conflict: B56-1. One duplicate artifact: B56-3. | 7.1 |
| Is the document set the smallest that works? | Yes, after B56-3. `secrets.md` comes first because the graph depends on it; `baseline`, `security`, `test-map` have different authors; `check.md` is the separate verification (rule 3); the data review exists only with a database. No file can be merged without a unit editing another unit's text. | ADP-6, 7, 11, 12, 13 |
| Clean way to a later spec for third-party code? | Yes: the scope line stops today. Naming the rules that rest on ownership makes the later change bounded (B56-4). | 7.1 scope line |
| New technology or dependency? | None, confirmed. `git`, `grep`, the existing `agency-config.js` and the existing `graph-refresh.sh` (graphify pinned 0.9.54). No `STACK.md` change, no ADR, nothing expensive to reverse. | ADP-6, 7, 9; notes |

| AC / threat area | Evidence | Status |
|---|---|---|
| Shape, home, no unnecessary layer | table above | ok |
| Consistency with `routing.md` lanes | ADP-3 against the Lane 3 line | B56-1 |
| Diagram (section 6) | 8 nodes, question title, text equivalent | ok |
| New dependency | none | ok |

| Id | Severity | file:line | Finding | Action |
|---|---|---|---|---|
| B56-1 | MEDIUM | spec:88 (7.1, ADP-3) | ADP-3 drops four Lane 3 gates, while the header of the same file (spec:81) says `.claude/rules/` wins over it. By that precedence the list is void and a no-code job runs the full chain. | After `because no code changes.` insert: `` This departs from the Lane 3 line of `routing.md` and holds only as the signed adopt spec states it. `` |
| B56-2 | LOW | spec:90 (7.1, ADP-5) | Only the `appsec` and `qa-engineer` briefs quote "nothing runs". `devops-sre` (ADP-7), `ops-steward` (ADP-9) and the closing unit (ADP-16) also have a shell. | Replace `` The `appsec` and `qa-engineer` briefs quote this rule; it wins over their playbooks. `` with `Every brief to a unit with a shell quotes this rule; it wins over that playbook.` |
| B56-3 | LOW | spec:93 (7.1, ADP-8) | The route list is produced twice (`baseline.md` and `security.md`) and the two can disagree. `security.md` owns it. | In ADP-8 replace `database or none, route list, what was not read` with `database or none, where routes are registered, what was not read`. |
| B56-4 | LOW | spec:83 (7.1, scope) | A later third-party spec has no statement of which rules assume the CEO's own code (the repository's hooks may run after a yes, rotation, commit to the own remote). | Append to the Scope paragraph: `ADP-2, ADP-6 and ADP-15 rely on that ownership.` |
| B56-5 | LOW | spec:105 (7.1, ADP-16) | No hook or rule file is installed in the product (section 13), but the intent reads "brought under the rules". The page does not say so. | In ADP-16 replace `what was not read, run or covered,` with `what was not read, run or covered, that no hook is installed in the product,`. |
| B56-6 | LOW | spec:72 (section 6) | Rejected options omit the two the board asks about. | After `` a script or `agency adopt` (stacks differ); `` insert `a new unit (existing units cover every step); adding nothing (no stated way in remains);` |
| B56-7 | INFO | spec:47 (AC-1) | Headroom under 8192 bytes is not verified; the block looks close to it and B56-1 to B56-5 add about 200 bytes. A miss after signature needs a re-sign. | A unit with a shell measures block 7.1 with AC-1's `sed` and `wc -c` before signature. |
| B56-8 | INFO | `.claude/agents/database-engineer.md:3` | The unit's description does not name the adoption review. Dispatch is the authority and is edited by 7.2 item 4. | No change. |

Also for the spec owner: section 14 still says `architecture-board: not run`.

Not checked: the wording of the cited ACC-4 and DBC-1 against ADP-10 beyond their ids; the Plane card; `install-project.sh`.
