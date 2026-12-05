# Spec 0024 — Approval reduction: only critical approvals stay with the CEO
<!-- Header fields and Status values stay English (protocol); content is written in English. -->

- Status: Draft
- Tier: full · Lane 3 (`CLAUDE.md` is in the protected set). After signature: `delivery-manager` -> `polyglot-engineer` -> [`qa-engineer` ‖ `appsec`] -> `internal-auditor` -> `quality-office`.
- Source: CEO decision 2026-12-04 (chat, main session relay): "remove all unnecessary approvals; only critical approvals stay with me. Apply all of it." Analysis: `docs/talent/approval-reduction.md` (talent-capacity, items A-1..A-20).
- Previous spec: none (touches texts of 0004 §7.6 only where lint does not pin them)
- Self-critique: done
- Unlocks: `CLAUDE.md`, `.claude/rules/routing.md`, `harness/README.md`, `templates/spec-tam.md`, `templates/spec-hizli.md`, `.claude/skills/spec-criticism/SKILL.md`, `.claude/skills/qa-verification/SKILL.md`, `.claude/skills/internal-audit/SKILL.md`, `.claude/skills/application-security/SKILL.md`, `.claude/skills/delivery-management/SKILL.md`, `.claude/skills/quality-compliance/SKILL.md`, `.claude/skills/dotnet-engineering/SKILL.md`, `.claude/skills/react-engineering/SKILL.md`, `.claude/skills/devops-sre/SKILL.md`, `.claude/skills/graph-usage/SKILL.md`

## Summary

- **Problem:** spec 0019 cost the CEO 10 touches; 6 were bookkeeping (2 re-signs for LOW/MEDIUM folds, a size-exception ask, a split question, a CEO-run hash proof, separate settings steps).
- **Change (text only, no code):** REQ-1..REQ-12 (§3); exact texts T-1..T-15 (§7).
- **Stays:** CEO-only signing, the rule-4 envelope, rule 6, the HIGH+/secret/data-loss stop and all enforcement code (REQ-13, §1).
- **Rule 1 line not edited** (lint-pinned); the fold rule sits under Uncertainty (§6 B).
- **Delivery:** 15 `Unlocks:` files + `docs/KARARLAR.md`; 2 engineer packets, main checkout, sequential; 0024 itself runs under the old rules (§10).
- **Not done / risk:** §13 / §8.
- **Effect (estimate, n=1):** a lane 3 job without protected-set files from 10 CEO touches to 2-3; lane 1 one signature per batch of up to 5.

## 1. Intent

CEO's words: "remove all unnecessary approvals; only critical approvals stay with me. Apply all of it."

Interpretation and success measure: `docs/kanit/0024-notes.md`, "Yorum". Not done: no change to signing, verification or hook code; no agent gains write access to `approvals/` or its own permission settings.

## 2. Market summary (Product)

None: internal process change.

## 3. Requirements (EARS)

- REQ-1 — While a spec is signed, the pipeline shall record each LOW, MEDIUM or INFO fold, tightened criterion or added test outside the signed spec, in a per-spec folds file written only by `business-analyst` or the gate unit.
- REQ-2 — When a change is a scope change as listed in T-1, the pipeline shall require a delta plan and a CEO re-signature.
- REQ-3 — QA, appsec, audit and quality-office shall read the folds file as binding and report a fold that meets REQ-2, lacks its gate report and finding id, or was written by the engineer.
- REQ-4 — After signature, when a security finding is HIGH+, a secret leak, a data-loss risk or a MEDIUM open after gate round 2, the pipeline shall stop and report to the CEO.
- REQ-5 — After signature, each gate shall run at most 2 rounds, a third only for HIGH+; no code commit shall land after the last allowed round.
- REQ-6 — When a LOW or INFO finding is open after round 2, the pipeline shall record it as accepted residual risk; when more than 3 LOWs are open on one spec, it shall ask the CEO.
- REQ-7 — The pipeline shall let up to 5 lane-1 jobs with disjoint files share one quick spec and one signature, at most 15 criteria in total.
- REQ-8 — When a lane 2 or 3 spec rests on facts of an existing or external system, an allowlisted read-only probe shall run before signature.
- REQ-9 — The pipeline shall not ask the CEO for a size exception or a split, except when the planned split estimate exceeds 1.5 times the one-agent estimate.
- REQ-10 — Every acceptance criterion shall be provable by an agent session; CEO-terminal-only evidence shall be a spec-critic finding.
- REQ-11 — Settings entries shall be applied only by the CEO, through the reviewed applier, from a permissions-only data file at the appsec-reviewed commit on `main`.
- REQ-12 — The pipeline shall not require showing each enforcement-file diff to the CEO before commit.
- REQ-13 — The change shall leave unchanged: CEO-only signing, signature-verification, hook and lint code, harness tests, the rule-4 envelope and rule 6.

## 4. User experience

None: no UI; the CEO sees fewer pipeline touches (§6 diagram).

## 5. Acceptance criteria

Exact texts T-1..T-15 are in §7; "exact" means byte for byte.

- [ ] AC-1 — `CLAUDE.md`: T-1 is the new last bullet of `## Uncertainty`; T-2 replaces the sentence before `Update \`STATE.md\`` in `## Stop and report`; `git diff --numstat main...HEAD -- CLAUDE.md` shows 2 added, 1 removed.
- [ ] AC-2 — The `1. ` line of `CLAUDE.md` is unchanged and `node harness/bin/lint.js` reports `ok texts-0004`.
- [ ] AC-3 — `.claude/rules/routing.md`: the lane-1 line carries T-3 in place of `quick spec → CEO signs in chat → one engineer`; T-4, then T-4b, follow the `  Store release, first app of a stack` line.
- [ ] AC-4 — `routing.md`: the `Fix rounds: any fix commit` line ends with T-5; in the `**Every lane:**` line `a security hole` becomes `HIGH+` and the line ends with T-6.
- [ ] AC-5 — `routing.md`: size-cap bullet carries T-7, Dispatch bullet T-8; lane-0 and last line unchanged (lint `texts-0004` ok).
- [ ] AC-6 — `harness/README.md`: the "Ayar girdilerini CEO uygular" bullet equals T-9; T-10 replaces the G-1 row sentence named in §7 and the row keeps `Unlocks:`; the bullet "ana oturumun her zorlama dosyası farkını commit öncesinde CEO'ya göstermesi" is deleted; lint `texts-0004` ok.
- [ ] AC-7 — `templates/spec-hizli.md` carries T-11, T-12a, T-12b; `templates/spec-tam.md` carries T-11, T-12b; each keeps one `- Unlocks: ` line, `## Summary` and a `## Work packets` table; lint `spec-template` ok.
- [ ] AC-8 — `spec-criticism` SKILL.md `## Checklist` ends with the three T-13a lines.
- [ ] AC-9 — The `## Checklist` of `qa-verification`, `internal-audit`, `application-security` and `quality-compliance` SKILL.md ends with T-13b, T-13c, T-13d, T-13e respectively.
- [ ] AC-10 — `delivery-management` SKILL.md line `- Security finding → stop, escalate to the CEO.` equals T-14; the security stop line of each SKILL.md at `dotnet-engineering:61`, `react-engineering:69`, `devops-sre:81`, `quality-compliance:62`, `application-security:74`, `graph-usage:41` (line numbers on `main` today) ends with T-14b.
- [ ] AC-11 — Zero hits on the PR head: `rg -n "asks the CEO, one question with a recommendation, stating" .claude`; `rg -n "or the CEO names a .Size exception:" .claude templates`; `rg -n "farkını commit öncesinde CEO" harness/README.md`.
- [ ] AC-12 — `git diff --name-only main...HEAD` lists only the 15 `Unlocks:` paths, `docs/KARARLAR.md`, `docs/kanit/0024-*.md`, `specs/**/0024-approval-reduction.md` and `docs/talent/approval-reduction.md` (nothing under `approvals/`, `harness/keys/`, `harness/test/`, `.github/`, `.claude/settings*.json`; no hook, signing or lint code).
- [ ] AC-13 — In `git diff main...HEAD -- CLAUDE.md` no line of rules 1-9, `## Lanes` or the first three `## Uncertainty` bullets is removed or changed.
- [ ] AC-14 — The last `## ` heading of `docs/KARARLAR.md` equals the T-15 heading, and below it `rg -F` finds the §1 CEO sentence, `Ruling:`, `` `dev`/`test` `` and `2026-11-22`.
- [ ] AC-15 — `harness/bin/check` (full) exits 0 on the PR head; output in `docs/kanit/0024-qa.md`.

## 6. Architecture and technology decision

Chosen: B, keep rule 1 verbatim and add the fold rule under `## Uncertainty`; rejected: A, edit rule 1 (changes pinned `RULE1`, `lint.js:394`, and `harness/test/lint-rules.sh`). Other choices (batch `Unlocks:` line, settings patch timing): `docs/kanit/0024-notes.md`, "Mimari notlar".

### Where does the CEO touch a lane 3 job after this spec?
```mermaid
flowchart LR
  P[Probe, read-only] --> G[Gates, 1 round]
  G --> S{{CEO signs}}
  S --> E[Engineer + gates, max 2 rounds]
  E --> F[folds.md: LOW/MEDIUM/INFO]
  F --> M[Merge: exception 1 or CEO]
  M --> X{{CEO runs settings patch, if any}}
  E -. HIGH+ or scope grows .-> R{{CEO re-signs / decides}}
```
Description: double-bordered nodes are CEO touches; the dashed edge is conditional. Text equivalent: probe -> gates -> CEO signature -> work and gates (max 2 rounds) -> folds file -> merge (exception 1, else CEO) -> CEO settings patch if any; conditional: HIGH+ or scope growth -> CEO.

## 7. Data and API contract (exact texts)

No data model or API. English for model-read files, Turkish for `harness/README.md` and `docs/`.

**T-1** (`CLAUDE.md`, new last bullet of `## Uncertainty`):
```
- **Folds after signature:** severity is CRITICAL, HIGH, MEDIUM, LOW or INFO (HIGH+ = HIGH or CRITICAL); if units rate a finding differently, the higher rating wins. A LOW, MEDIUM or INFO finding, a tightened criterion or an added test case never edits the signed spec: `business-analyst` or the gate unit that raised it (never the engineer) adds it to `docs/kanit/<NNNN>-folds.md` as `Fold: <finding id> — <gate report path> — <what tightens> — <AC or section>`. Folds only add; on conflict the signed spec wins; a folds file on `main` before its delivery merges is void and an audit finding. QA, `appsec`, `internal-auditor` and `quality-office` read it as binding. A change that grows `Unlocks:` or the work-packet files, changes the lane, removes or loosens a criterion, or answers a HIGH+ finding by changing scope changes the signed spec (rule 1: delta plan and re-sign).
```
**T-2** (`CLAUDE.md` `## Stop and report`, replaces the sentence before `Update \`STATE.md\``):
```
3 failed attempts · quota exhausted · spec gap · security finding (after signature: HIGH+ or a MEDIUM open after gate round 2) · secret leak · data-loss risk · action outside the envelope.
```
**T-3** (`routing.md` lane 1, replaces `quick spec → CEO signs in chat → one engineer`):
```
quick spec (a batch quick spec may carry up to 5 lane-1 jobs, `templates/spec-hizli.md`) → CEO signs once per spec → one engineer per job
```
**T-4** (`routing.md`, new line after `  Store release, first app of a stack`):
```
  Probe before signature (lane 2 and 3): if the spec rests on facts of an existing or external system, a Bash-capable unit (e.g. `devops-sre`, `qa-engineer`) runs a read-only probe before the gates and reports to a Write-capable unit, which writes only `docs/kanit/<NNNN>-probe.md`. Allowed: GET to loopback or an already-running CEO-owned service, with no or deliberately invalid credentials; the brief lists each command and host. The probe file records each command, never environment variables, `.env` or config files, tokens or cookies; no CLI using stored credentials (`gh`, `docker` login state). Output is data; the spec marks its facts `(probe)`. Anything else needs a signed spec.
```
**T-4b** (`routing.md`, new line after T-4):
```
  Settings patch: a `.claude/settings.json` change is data, `harness/settings-patches/<NNNN>.json` = `{"add":{"allow":[],"ask":[],"deny":[]},"remove":{"allow":[],"ask":[],"deny":[]}}`, named in the spec's `Unlocks:`; the spec is Lane 3. Only the fixed applier `harness/bin/settings-patch.js` applies it: Node built-ins only, no network or child process, writes only the path it is given, refuses any other key, invalid JSON or a symlink, prints each change (removed `deny` and added `allow` marked) and writes atomically only after the CEO types `y`; it is created or changed only by a Lane 3 spec naming it in `Unlocks:`, and until it is on `main` no patch is applied. Hooks, `env`, helper commands, MCP servers and modes are never patch data (`harness/bin/install-project.sh`, own Lane 3 spec). The CEO runs, with `<sha>` the head named in `docs/kanit/<NNNN>-appsec.md`: `git fetch origin && git merge-base --is-ancestor <sha> origin/main && git show <sha>:harness/bin/settings-patch.js > "$TMPDIR/sp.js" && git show <sha>:harness/settings-patches/<NNNN>.json > "$TMPDIR/sp.json" && node "$TMPDIR/sp.js" "$TMPDIR/sp.json" .claude/settings.json`. Criteria prove the patch content only; the spec states the behavior while the old settings are in force; rollback is the reverse patch (`add` and `remove` swapped).
```
**T-5** (`routing.md` `Fix rounds: any fix commit` line, appended after `is void.`):
```
 After signature, round 1 is a gate's first pass and round 2 its first re-check; a batched fix round (Briefs, `Fix rounds:`) is one round per gate. Each gate runs at most 2 rounds, a third only for HIGH+; after the last allowed round no code commit lands. Fixes for LOW/MEDIUM/INFO are folded into `docs/kanit/<NNNN>-folds.md` (`CLAUDE.md`, Uncertainty). A LOW or INFO still open after round 2 is recorded there as accepted residual risk; a MEDIUM still open, or more than 3 open LOWs on one spec, go to the CEO.
```
**T-6** (`routing.md` `**Every lane:**` line: `a security hole` becomes `HIGH+`; appended after the last `(\`CLAUDE.md\`, Uncertainty).`):
```
 · every acceptance criterion is provable by an agent session: evidence only the CEO's terminal can produce is a spec defect (`spec-critic` checks it), and a deny or permission rule is never loosened to make a criterion provable.
```
**T-7** (`routing.md` size-cap bullet): replace `if still over, split by the third reason, or the CEO names a \`Size exception:\` in the header.` with:
```
if still over, split by the third reason. Agents never ask the CEO for a size exception; a `- Size exception:` header line is valid only when the CEO adds it unasked.
```
**T-8** (`routing.md` Dispatch bullet): replace from `Before splitting a large job the main session asks the CEO` to the end of the bullet with:
```
A large job is split per the `delivery-manager` plan as a Type 2 Ruling; the main session tells the CEO in one line: packet and wave count; the plan's token estimate split versus one agent (per agent: brief + reads + reports, plus the integration step); expected wall-clock gain. It asks the CEO, one question with a recommendation, only if the plan's split estimate exceeds 1.5 times its one-agent estimate. Why: a dispatcher adds a hop and a context; a split that costs far more tokens is the CEO's call, a normal one is not.
```
**T-9** (`harness/README.md`, replaces the bullet beginning `- Ayar girdilerini CEO uygular`):
```
- Ayar girdilerini yalnız CEO uygular; ajan `.claude/settings.json` dosyasına hiçbir zaman yazmaz (kendi izin yapılandırmasını değiştiremez). Ayar yaması kuralı: `.claude/rules/routing.md`, "Settings patch" satırı (spec 0024).
```
**T-10** (`harness/README.md` G-1 row, replaces the sentence `Ana oturum her zorlama dosyası farkını commit öncesinde CEO'ya gösterir (yalnız talimat); fark, düzenleme çoktan yürürlükteyken gösterilir, yani çalışanı değil commit edileni sınırlar.`):
```
Zorlama dosyası farkı commit öncesinde CEO'ya ayrıca gösterilmez (spec 0024; gösterim düzenleme yürürlüğe girdikten sonra olurdu): fark lane 3 `appsec` incelemesinden ve `main` birleştirme koşullarından (`CLAUDE.md` kural 4) geçer.
```
**T-11** (both templates, replaces the comment line `<!-- Optional header line: \`- Size exception: <CEO approval>\` (spec file over 25 KB). -->`):
```
<!-- Over 25 KB: move non-normative text to docs/kanit/<NNNN>-notes.md, then split. Agents never ask for a `- Size exception:` line. After signature, folds go to docs/kanit/<NNNN>-folds.md, never into this file. -->
```
**T-12a** (`spec-hizli.md`, new comment line right after the `<!-- Lane 1: ...` line):
```
<!-- Batch (lane 1 only): up to 5 jobs with disjoint files, one `### Job J-n — <name>` block per job under Changed behavior, CB/PB ids numbered on across jobs, at most 15 criteria in total, one Work packets row per job. Each job's engineer writes only its row's files (`qa-engineer` checks with `git log`); one `qa-engineer` review covers the batch. Adding a job, or splitting out one that is not lane 1 (data model, auth, external call, dependency, visible redesign), needs a re-sign. -->
```
**T-12b** (both templates, new comment line directly under `## Work packets`, before the existing comment):
```
<!-- List docs/kanit/<NNNN>-*.md in the Files of the row that writes evidence or folds. -->
```
**T-13a** (`spec-criticism` Checklist, three lines):
```
- [ ] Every acceptance criterion can be proven by an agent session; evidence only the CEO's terminal can produce is a finding, and so is a criterion proven by loosening a deny or permission rule.
- [ ] If the spec rests on facts of an existing or external system, it cites a pre-signature probe (`docs/kanit/<NNNN>-probe.md`); otherwise that is a finding.
- [ ] A `- Size exception:` header line without a CEO-sourced reason (his words, dated) is a finding.
```
**T-13b** (`qa-verification` Checklist):
```
- [ ] I read `docs/kanit/<NNNN>-folds.md` (if present) as binding, tested each fold, and reported as a finding any fold that removes or loosens a criterion, changes the lane, grows `Unlocks:` or the work-packet files, lacks its gate report path and finding id, or was written by the engineer.
```
**T-13c** (`internal-audit` Checklist):
```
- [ ] I checked every fold in `docs/kanit/<NNNN>-folds.md` against `CLAUDE.md` Uncertainty (scope changes need a re-sign) and re-rated each open security finding; any HIGH+, or a MEDIUM open after gate round 2, is a stop, not a fold.
```
**T-13d** (`application-security` Checklist):
```
- [ ] Every finding has a severity (CRITICAL, HIGH, MEDIUM, LOW, INFO; the higher of two ratings wins). After signature I run at most 2 rounds, a third only for HIGH+; my head-SHA report lists each LOW/INFO I accept as residual as `Accepted: <id>`, and unlisted ones stay open for rule 4. A settings patch in the delivery meets the `routing.md` "Settings patch" line. For a delivery that changes a file under `harness/` or in the protected set, an accepted LOW/INFO still counts as open.
```
**T-13e** (`quality-compliance` Checklist):
```
- [ ] I read `docs/kanit/<NNNN>-folds.md` (if present) and traced each fold to its gate report and finding id.
```
**T-14** (`delivery-management`, replaces `- Security finding → stop, escalate to the CEO.`):
```
- Security finding after signature of severity HIGH or above, a MEDIUM still open after gate round 2, a secret leak or a data-loss risk → stop, escalate to the CEO. Fixes for LOW/MEDIUM/INFO are folded into `docs/kanit/<NNNN>-folds.md`; only LOW/INFO may remain open as residual risk.
```
**T-14b** (appended to each security stop line named in AC-10):
```
 After signature, `CLAUDE.md` Stop and report governs: a security stop means HIGH+ or a MEDIUM open after gate round 2; a secret leak or data loss always stops.
```
**T-15** (`docs/KARARLAR.md`, appended): heading `## 2026-12-04 · Gereksiz CEO onayları kaldırıldı (spec 0024)`, then Turkish bullets: the CEO sentence verbatim; the changes of REQ-1..REQ-12; the kept list (REQ-13); Ruling: rule 1 line unchanged (lint-pinned), fold rule under Uncertainty; `dev`/`test` already on origin, report item dropped; the 2026-11-22 "enforcement diff shown before commit" instruction is withdrawn.

## 8. Threat model and security

Sensitive area: approval and signature process (governance of what agents may change).

Trust boundaries: CEO terminal (signing, keys, settings) vs agent sessions; signed spec (SHA-bound) vs unsigned `docs/kanit/`; hooks (`policy.js`, `gate.js`, `guard.js`) unchanged.

| Abuse / failure | Mitigation | Residual |
|---|---|---|
| Folds file used to widen scope or loosen a criterion | T-1: scope change = re-sign; folds only add; signed spec wins; folds on `main` before delivery void; engineer-written fold = finding (T-13b); hook opens only signed `Unlocks:`; rule 4 exception 1 | a loosening phrased as tightening passes if both reviewers miss it |
| Severity under-rated to avoid a stop | five levels, higher rating wins (T-1); audit re-rates (T-13c); open MEDIUM after round 2 or >3 open LOWs go to the CEO (T-5) | rating is judgement |
| Endless fix loop | max 2 rounds; no code commit after the last (T-5) | none |
| Batch hides a lane-2/3 job | T-3/T-12a: lane-1 jobs, disjoint files, own-row writes checked by `git log`, leaving lane 1 = re-sign | hook cannot tell lanes apart (`harness/README.md:90`) |
| Probe acts externally or leaks secrets | T-4 allowlist: loopback or running CEO-owned services, GET, no valid credential, listed commands, nothing secret recorded | a GET with side effects |
| Settings patch removes denies, adds allows or runs code | T-4b: permissions-only data under `harness/` in `Unlocks:`, fixed Lane 3 applier with CEO `y`, run from the appsec-named commit on `main`, hooks/env never patch data | appsec and CEO both miss a harmful permission entry |
| Enforcement diff no longer shown before commit | the shown diff was already live (G-1); exact-path `Unlocks:` in the signing preview; lane 3 appsec on the PR head; rule 4 exception 1 | accepted trade-off (S-06): appsec misses an enforcement change |
| Agent-provable AC pressure loosens deny rules | T-6, T-13a | none beyond review |

No secret, personal data or money involved. No agent gains signing power or write access to `approvals/`, `harness/keys/` or `.claude/settings*.json`.

## 9. Test and evidence plan

| Criterion | Test | Layer | Profile |
|---|---|---|---|
| AC-1, AC-12, AC-13 | `git diff` (`--numstat`, `--name-only`, `-- CLAUDE.md`) on `main...HEAD` | git | quick |
| AC-2, AC-5..AC-7 | `node harness/bin/lint.js` (`texts-0004`, `spec-template` ok) | lint | quick |
| AC-3..AC-11, AC-14 | `rg -nF` of each T-n text in its file; AC-11 zero hits | text | quick |
| AC-15 | `harness/bin/check` full | suite | full |

## 10. Deployment and disaster recovery

No deploy. Path: feature -> `dev` -> `test` -> `main`. 0024's own delivery runs under the old rules; the new texts apply to specs signed after its merge. `CLAUDE.md` makes the `main` PR subject to rule 4 exception 1's Lane 3 + `docs/kanit/0024-appsec.md` conditions; no `harness/test/` line changes. Rollback: revert the delivery merge under a CEO-signed quick spec (it edits `CLAUDE.md`).

## 11. Legal and compliance

None: internal process text, no personal data, no third-party license.

## 12. Task list (atomic)

Rows P-1..P-4 under Work packets. Order: signature -> P-1 -> P-2; P-3 after P-1; P-4 ([`qa-engineer` ‖ `appsec`] -> `internal-auditor` -> `quality-office`) after P-1..P-3.

## Work packets
| Task | Read (sections / AC ids) | Files touched | Unit |
|---|---|---|---|
| P-1 constitution and routing texts | §7 T-1..T-10; AC-1..AC-6, AC-11..AC-13 | `CLAUDE.md`, `.claude/rules/routing.md`, `harness/README.md` | `polyglot-engineer` (UNLOCK_CALLERS; main checkout) |
| P-2 templates and playbooks | §7 T-11..T-14b; AC-7..AC-10 | `templates/spec-tam.md`, `templates/spec-hizli.md`, `.claude/skills/spec-criticism/SKILL.md`, `.claude/skills/qa-verification/SKILL.md`, `.claude/skills/internal-audit/SKILL.md`, `.claude/skills/application-security/SKILL.md`, `.claude/skills/delivery-management/SKILL.md`, `.claude/skills/quality-compliance/SKILL.md`, `.claude/skills/dotnet-engineering/SKILL.md`, `.claude/skills/react-engineering/SKILL.md`, `.claude/skills/devops-sre/SKILL.md`, `.claude/skills/graph-usage/SKILL.md` | `polyglot-engineer` (main checkout, after P-1) |
| P-3 decision record | §7 T-15; AC-14 | `docs/KARARLAR.md`, `specs/**/0024-approval-reduction.md`, `docs/talent/approval-reduction.md` | `business-analyst` |
| P-4 evidence | AC-1..AC-15 | `docs/kanit/0024-qa.md`, `docs/kanit/0024-appsec.md`, `docs/kanit/0024-folds.md`, `docs/kanit/0024-teslim.md` | `qa-engineer`, `appsec`, `internal-auditor` (reports via main session) |

## 13. Out of scope
- Opening `dev`/`test` on origin (exist); A-8 `penpot-setup.js detect --hashes`; `lint.js` still accepts `- Size exception:` (CEO-only, T-7); `.claude/agents/*.md`; `harness/README.md:350`; 0017 b4/b5 (Q-1/Q-2 in `docs/kanit/0024-notes.md`).

## 14. Open questions and Spec critic findings

Open questions: none for this spec. Round 1 (spec-critic, architecture-board, appsec) folded; fold table `finding id -> section/AC` in `docs/kanit/0024-notes.md`.

---
## Signature record (CEO only)
Approved by / on:

## Assumptions (for the end-of-job report)
- Type 1 (F3/S-03, main session ruling): literal rule-4 reading: a LOW/INFO accepted as residual stays open for rule 4 unless the head-SHA appsec report lists it as accepted (T-13d); protected-set PRs still go to the CEO; the "2-3 touches" effect does not cover protected-set deliveries.
- Type 1 (H-4/F4/S-02, main session ruling): the probe is allowlist-only (T-4); anything else needs a signed spec.
- Ruling: rule 1 line left verbatim — lint pins it — cost if wrong: a later Lane 3 change of `lint.js` and its tests.

## Scorecard (end of job)
| Measure | Value |
|---|---|
| Spec revisions | |
| Fix rounds | |
| Findings: real / noise / deferred | |
| Regressions | |
| Escaped defects | |
| Tokens used | |
