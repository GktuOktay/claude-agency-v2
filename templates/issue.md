<!-- One issue per atomic task. Opened only in the CEO's own repositories. A unit can work from the issue without reading the spec. -->
**Title:** [<Area/Phase> · <Module>] short action
**Code:** F<phase>-T<no> (or the Plane id)
**Labels:** spec-NNNN, <unit>, <type: feature | change | bug>
**Depends on:** <codes, or none>
**Blocks:** <codes, or none; the exact inverse of Depends on>
**Skills to load:** <skills the unit loads>
**Plan:** `plans/NNNN-plan.md`

## Goal
<!-- Goal -> Spec (path) -> AC ids, with the text of each AC pasted. -->

## Scope
<!-- In: ... Out: ... -->

## File ownership
<!-- The paths this task may write. Does not conflict with another task. `CHANGELOG.md` only if listed here; otherwise the changelog line goes in the PR body. -->

## Checklist
<!-- Start checks, work items, end checks. -->
- [ ] Signature: the spec is signed and still verifies
- [ ] Brief: code, AC, files, budget
- [ ] API contract: known, or `none`
- [ ] <work item>
- [ ] Checklist complete
- [ ] Fresh SHA (head commit of the evidence)
- [ ] Changelog line: one user-visible sentence (in `CHANGELOG.md` if owned, else in the PR body)
- [ ] Secret scan: the `no secrets in the repo` step of `harness/bin/check` is green

## Definition of done
- Verification command: `<command>`
- Expected marker: `CHECK GREEN (full, ...) @<sha>`
- A clean independent audit report.
