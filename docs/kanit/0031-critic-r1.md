# Spec critique: specs/draft/0031-agency-tower-split.md  Round: 1

Summary: Not ready for signature. No CRITICAL. One HIGH (C-1) must be folded first; eight MEDIUM (C-2..C-9) folded in the same pass. Saved by the main session from the spec-critic handback (unit has no Write).

| # | Severity | Section | Finding | Recommendation | Type |
|---|---|---|---|---|---|
| C-1 | HIGH | §10 C-3; Summary; AC-1; P2 | `git clone --no-local <checkout>` copies only refs/heads and tags; `<base>` (origin/main SHA) may be unreachable, so `git subtree split ... <base>` fails. P2/QA clone source unnamed. | Name the clone source; fetch `refs/remotes/origin/main:refs/base` and `test` it equals `<base>`; same procedure in P2, AC-1, C-3; stop on any failed step. | fixable |
| C-2 | MEDIUM | AC-8..AC-11 | `git diff <base> HEAD` picks up other in-flight specs on dev/test. | Measure 0031 commits only (`git show --numstat <P4>`; AC-9 P4 parent vs P4); find README lines by content. | fixable |
| C-3 | MEDIUM | AC-14 vs §13, REQ-9 | Units merged to dev after `<base>` (0030, 0028) make roster:check red at PR head. | Compare at P4 parent, or define the accepted diff exactly (`agent without overlay entry: <unit>` for units added after `<base>`). | fixable |
| C-4 | MEDIUM | §10 Rollback | Reverting the test->main merge reverts other carried specs. | Revert P4/P5 commits by SHA on a feature branch from dev. | fixable |
| C-5 | MEDIUM | §5; P4/P5 in main checkout | No AC limits the changed-file set; uncommitted settings.json and STACK.md hunks can leak in. | AC: `git diff --name-status <P4 parent>..HEAD` lists only the packet files; stage by explicit path; say how the uncommitted STACK.md hunk stays out. | fixable |
| C-6 | MEDIUM | AC-6; Assumptions | Tree check runs after C-3; a stale split needs force-push or repo delete (not in checklist). AC-5 stop has no next step. | Run the AC-6 check at P2 and right before C-3; add a CEO branch for a stale split; define the step after an AC-5 stop. | fixable |
| C-7 | MEDIUM | AC-4 vs §7.1 | Fresh `<base>` needs a fetch, which changes refs/remotes; AC-4 cannot pass. | Fetch before the "before" snapshot, or limit AC-4 to refs/heads and refs/tags. | fixable |
| C-8 | MEDIUM | AC-12 | The digest is main-session only; counters include other traffic; issue content undefined. | Prove by this line's desk result (issue id / hook accept log); fix title and items. | fixable |
| C-9 | MEDIUM | REQ-6, AC-5, C-1/C-2 vs §13, §11, README text | Visibility may be non-private, yet public is out of scope; CEO choice unrecorded. | Private is mandatory in this spec; going public is a separate spec. | Type 1 |
| C-10 | LOW | AC-3 | "Same command over `<split>`" keeps a pathspec absent in the split; no stop on mismatch. | Write both commands in full; mismatch stops before C-3. | fixable |
| C-11 | LOW | "PR head" in AC-6,7,10,13,14 | Three PRs; which head is unstated. | Name it (feature->dev head for AC-6..11; test head of test->main for AC-13 and gate reports). | fixable |
| C-12 | LOW | P4; §12 | `rm -r` is refused by the guard in auto mode. | State `git rm -r -q showcase/agency-tower`. | fixable |
| C-13 | LOW | AC-2, §8 | Only author e-mails counted; committer e-mails cross too; `noreply@github.com` miscounted; no threshold; misses `.npmrc`/`_authToken`. | Count `%ae` and `%ce`; allow-list users.noreply.github.com and noreply@github.com, else stop; add patterns. | fixable |
| C-14 | LOW | REQ-4, §8 | "Agents never write the new repo" has no AC or control. | QA repeats the AC-5 ls-remote check at QA time; AppSec rules on credential scope. | fixable |
| C-15 | LOW | REQ-7 | Nothing stops a signed tower spec (draft 0003) changing the tower path before the split. | Stop rule before P2 and P4: no active spec names `showcase/agency-tower/**` in Unlocks or packet files. | fixable |
| C-16 | LOW | AC-11, §7.5, P5 | Untracked draft 0030 edit invisible on PR head; two Playwright rows in STACK.md; loose 0007 clause. | Record the 0030 check in the P5 report; name STACK.md rows by first cell; quote the exact 0007 substring. | fixable |
| C-17 | LOW | §14 | Q-1 to be recorded in KARARLAR.md, but backend is tabtab. | Record Q-1 as a TabTab decision and cite its id. | fixable |
| C-18 | LOW | Summary and probe facts | Probe facts not marked `(probe)`. | Mark them with row numbers in 0031-probe.md. | fixable |
| C-19 | INFO | §14 Q-1, rule 7 | Removal rationale sound and CEO-resolved; the PR routes other carried specs to the CEO too. | Mention the side effect at C-4. | fixable |
| C-20 | INFO | §7.4 | tool-watch.sh line 28 never matches the literal grep. | Remove or keep. | fixable |

Rule checks: rules 1, 2, 3 OK; rule 4 OK with C-9, C-14 noted; rule 7 see C-19.
Agent-provability: AC-12 (C-8) and the AC-5 alternative (C-9) not agent-readable; others provable, given network for AC-14.
Size and shape: Summary 15 lines, Work packets present, no Size exception line.
