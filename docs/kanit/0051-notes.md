# 0051 — notes

Background to the spec `0051-harness-open-items.md`. If this file and the signed spec disagree, the spec wins. Section 8 is binding where a criterion of the spec names it. The spec names the SHA-256 of this file (section 5, AC-15), so the signature covers it: no edit after the signature. Written 2026-12-24, changed after gate round 2 on 2026-12-25, from file reads only; nothing was run.

## 1. Where each item comes from

| Item | Source | What the source shows today |
|---|---|---|
| 1 | Q40-1, `docs/kanit/0040-folds.md` | `onboard()` runs `init` with every stack option alone, but checks only the exit code. The design table has no `vue` or `angular` row, while `recommendDesign` names both |
| 2 | IA40-2, same file | 30 lines of `guard.sh` hold the retired name: 23 loop headers and 7 single uses |
| 3 | same file, "Deferred" | Reported by the main session: on macOS the inner `node -e` text is broken by brace expansion, so the hook gets an empty input. Not reproduced here (no shell) |
| 4 | Q41-6, `docs/kanit/0041-folds.md` | see section 2 |
| 5 | A49-15, `docs/kanit/0049-notes.md` | see section 3 |
| 6 | AC-13 of 0041 and 0044 (UNPROVEN in QA, needed the CEO's terminal) and the install step of 0040 | see section 4 |

## 2. Q41-6: which of the three

| Case | Decision | Reason |
|---|---|---|
| Lost README roster row | Lint rule `roster-readme` | Nothing checks it. Only the name in the first cell is read, so the rule freezes no text. All 31 unit files have such a row today, counted by reading, so the rule starts green |
| Unit missing from a profile | The list of profiles is read from `profiles/*.yml` | `profiles()` in `helper.js` (AC-35, line 216) names three of the four profiles; `backend-only` (0047) is not among them, so a unit missing there passes the full run (SC-1). An earlier version of this file said the opposite |
| Changed rule text | Left out | Lint could only hold it by carrying the text or its hash, as `texts-0004` does for three lines. Every later spec that changes a rule would then also unlock `lint.js`. Rule files are product config: an edit needs a signed spec that names the file, and a file outside `Unlocks:` sends the merge to the CEO |

`backend-only` against the seven AC-35 assertions, by reading `profiles/backend-only.yml`, `profiles/backend-only.md` and `core.yml`:

| Assertion | Met |
|---|---|
| `.yml` lists equal the markdown lists | yes: 22 enabled, 9 disabled in both |
| `lanes.max` equal | yes: 3 in both |
| models equal | yes: `models: {}` and no `models:` block |
| every catalog unit named exactly once | yes: 22 + 9 = 31, the catalog has 31 |
| `ops-steward` enabled | yes |
| bullet list equals the enable line, `ops-steward` once | yes |
| `validate` accepts the `.yml` | expected: no core or gate unit is disabled. Not run; AC-7 shows it |

A later profile needs no unlock if it has a `.md` beside the `.yml` in the same form, with a `lanes.max` line in both. The added case with the four known names keeps the test as strict as today: a profile that disappears is still red.

## 3. The used mark today

- `signed-deploy` writes the raw live record to `approvals/<app>__<nonce>.used.sig.json` and then removes the live record (`harness/approval.js`, `dpUse`, line 283).
- `sign-deploy` writes the raw older record to the same kind of name before it replaces it (`dpSign`, line 341, S-03 of 0043).
- Both files have the same bytes as the record. Nothing in name or content tells them apart. File times do not help: they change on a copy.
- Smallest change: one more JSON field, `usedBy`, written by both paths. Two readers exist: `dpCheck` looks only at whether the file exists, and `dpUsedByHash` parses the JSON and reads `packageSha256`. Both work with the extra field, in old and new code.
- Marking only the replaced ones is smaller by one line and wrong: an old replaced mark would then read as used.
- Moved marks: today a mark renamed to the live name is a usable record again until its 24 hours are over, because the rename also removes the used mark. A new mark is refused there as `record malformed`, because `dpRecord` allows no extra field. Whoever also removes `usedBy` still gets through; the package, commit and target are the signed ones.
- If `signed-deploy` writes the mark but cannot remove the live record, it prints no approval. Without the state `live record still present` the new command would have called that a valid use (A51-2).
- Old marks: the signature is checked, the state is `use not recorded`, exit 1. In this repository there is none and no `harness/keys/deploy.pub.pem` either, so no deploy has been approved here. Other projects were not looked at. There, for 24 hours after the last signature by the old code, a `DEPLOY APPROVED` for a package already deployed is not to be trusted.
- `.gitignore` holds `*.sig.json`. A mark is therefore in the main checkout only, unless someone adds it by force. `used-deploy` must run there, as `verify-deploy` does.

## 4. Installer trial

`harness/test/fixtures/desk/rollout.test.js` already runs the installer with a temporary `HOME` and `CLAUDE_HOME`, from `desk.sh`, in every full check and in CI. What it did not check:

| Install | Checked before 0051 | Added |
|---|---|---|
| full | exit code, number of agents | names, targets and readable files of agents, skills and rules |
| `--core-only` | names of agents, skills and rules; target of one agent | every target, readable files |
| both | nothing about the caller's `CLAUDE_HOME` | the decoy |

So the brief's new test file became added lines in this one. A criterion such as 0044 AC-13 ("these files open under the skills folder") is covered from now on by the general case, because every file below every linked skill folder is read through the link. The real install after a merge stays the CEO's act. Only the installer and the test read `CLAUDE_HOME`, so the decoy changes no other case. The last installer call of the file is in the canary block (line 262), outside the `FUNC` part; the decoy check therefore stands after it.

## 5. Rulings (Type 2)

- Ruling: stand-in `node-engineer` — it took the retired unit's place in the caller list with 0040 — cost if wrong: one word in 23 lines.
- Ruling: only the 23 loops change — the finding names them, and the 7 others keep testing an unknown caller — cost if wrong: 7 lines.
- Ruling: break cases for items 3, 5 and 6 are part of the test files — the edit gate refuses an agent's edit of `approval.js`, `loop.js` or the installer also in a scratch copy, as `docs/kanit/0048-break.md` shows for the session start script; a test that writes an altered copy into its own temporary folder is what `lint-rules.sh` does already — cost if wrong: a few test lines.
- Ruling: the command name does not start with `sign` — the guard then leaves it open to agents, as `verify-deploy`, and it writes nothing — cost if wrong: one name.
- Ruling: the 24-hour window is not checked for a used record — it is over by nature; `signed-deploy` checked it at use — cost if wrong: one condition.
- Ruling: a live record that cannot be read as a record counts as still present — it cannot be shown to be another one — cost if wrong: one condition.
- Ruling: no new ADR — ADR 0011 reopens when the record or the package format changes; both stay — cost if wrong: one ADR.
- Ruling: the text to write is changed on an added line before each mark write, and both write lines stay — PB-1 allows no removed line in `approval.js` (section 10) — cost if wrong: two lines.
- Ruling: `site/index.html` is regenerated instead of indenting the two new lines of `loop.sh` so that the page does not count them — the page then shows the real number — cost if wrong: one more file in `Unlocks:`.
- Ruling: `approval.js` is prepared in a linked worktree under `.claude/worktrees/`, not in a copy outside the checkout — see section 7 — cost if wrong: one paragraph of section 10.

## 6. REL-5 and the digest line

REL-5 as worded in 0049 section 7.2: exactly one `Release digest:` line; with several images one line per named service. No text defines how a service is named in the line, so the command cannot tell two services from two contradicting values.

- One line in the exact form: judged. All kinds of REL-5 (registry digest, image id, SHA-256 of a file or of the source archive) are SHA-256 values and fit `<value>`.
- Several lines, also in the form `Release digest (api): x`: valid for REL-5, so the reason is `several Release digest: lines, compare by hand (REL-5)`, not a malformed package.
- Known effect: a sentence in the package that names the line, such as "compare with the `Release digest:` line", counts as a line and also leads to the comparison by hand. The error is on the safe side.

A later spec can fix the form in the `devops-sre` template and let the command read it. The digest line is checked after the use, not at `sign-deploy`. Checking it before the signature would be earlier, but changes what the CEO can sign and was not asked for.

## 7. Where `approval.js` is prepared

- `policy.js` puts `harness/approval.js` into the enforcement class anywhere on disk. Outside every root no `Unlocks:` opens it, so the gate refuses the file tools in a scratch clone (verbatim refusal for the session start script: `docs/kanit/0048-break.md`).
- A copy of the folder under another name escapes that rule, and 0043 QA used one for the deploy test. `run.sh` (through `desk.sh`) and `host-gate.sh` need the real layout with a folder named `harness`, so they cannot run there. Renaming the folder back and forth would be a way round the gate.
- In a linked worktree under `.claude/worktrees/` the signature of the main checkout counts since spec 0022 (`anchorOf` in `policy.js`; cases "G-14 AC-1" and others in `harness/test/policy.sh`; README row G-14: closed). It is also the way the README prescribes for hook sources, and there the layout is complete. The sentence in the routing rule that G-14 is still open is older than that; it is not changed here.
- Not run for an enforcement path in this job. If the gate refuses, the engineer stops and reports.

After delivery the architecture board adds a note to ADR 0011, whose section "Yer" names three subcommands; there will be four (AB-6). That edit is not part of this spec's diff.

## 8. Binding lists

### 8.1 `guard.sh`: old and new loop headers (AC-4)

Nothing else in a header changes.

| Old header | New header | Lines at `ff9ff09` |
|---|---|---|
| `for who in - ops-steward polyglot-engineer qa-engineer; do` | `for who in - ops-steward node-engineer qa-engineer; do` | 927 |
| `for who in - polyglot-engineer qa-engineer; do` | `for who in - node-engineer qa-engineer; do` | 962, 1077, 1142, 2586, 2695 |
| `for who in - ops-steward polyglot-engineer; do` | `for who in - ops-steward node-engineer; do` | 1002, 1013 (indented), 1032, 1048, 1062, 1084, 1103, 1125, 1153, 1175, 1261, 1364, 1425, 2334, 2399 |
| `for who in - polyglot-engineer qa-engineer ops-steward; do` | `for who in - node-engineer qa-engineer ops-steward; do` | 2465, 2664 |

Why it proves at least as much: commands, modes, expected answers and case count are the same. `guard.js` compares the caller's name only with `ops-steward` (lines 2006, 2070, 2080), and the caller list of `policy.js` is not reached for shell writes (line 473). `node-engineer` is on that list (line 417), so a refusal now also holds for the most trusted kind of caller. The seven uses outside the loops (lines 558, 783, 785, 970, 985, 989, 2603) keep the old name and go on testing a caller the harness does not know.

### 8.2 `loop.sh`: old and new text (AC-5)

Old line 26:
```
t "unwritable state dir still fails open"            0 "$(COMPANY_LOOP_DIR=/nonexistent/dir sh -c 'node -e "process.stdout.write(JSON.stringify({session_id:\"a\",tool_name:\"Bash\",tool_input:{command:\"x\"}}))" | node "'"$HERE"'/loop.js" >/dev/null 2>&1; echo $?')"
```
New lines in its place:
```
t "unwritable state dir still fails open"            0 "$( export COMPANY_LOOP_DIR=/nonexistent/dir; call a Bash x )"
t "0051 unwritable state dir: the event is read"     2 "$( export COMPANY_LOOP_DIR=/nonexistent/dir COMPANY_LOOP_MAX=1; call a Bash x )"
mkdir "$T/brk"; sed 's|/\* read-only temp: still evaluate \*/|process.exit(3);|' "$HERE/loop.js" > "$T/brk/loop.js"
t "0051 a hook that stops there turns the case red"  3 "$( HERE="$T/brk"; export COMPANY_LOOP_DIR=/nonexistent/dir; call a Bash x )"
```
Why it proves at least as much: the same event goes to the same hook with the same directory and the same expected exit 0; `call` (line 10) builds it, as in the cases before. With threshold 1 an event that is read gives exit 2 and an empty input 0, so the second case fails if the input is ever empty again. The last case is the break test; if `sed` finds nothing to replace, it is red.

The page `site/index.html` shows how many lines of `loop.sh` start with `t "` (18 at `ff9ff09`, 20 afterwards), and lint fails when the page is stale. After the edits of `loop.sh` and `guard.sh`, in the same commit: `node harness/bin/site-data.js --write`, then `--check`. The data stands on one line of the page; in it only the `tests` values of `loop.js` change (two entries), and those of `guard.js` if an added case of AC-4 starts its line with `t "`.

### 8.3 Cases of `used-deploy`

Reasons are the texts of 7.2 of the spec. "Valid mark" = correctly signed, `usedBy: "signed-deploy"`, own file name, live record gone.

(a) AC-8

| Case | Exit | Must appear |
|---|---|---|
| signed and used through the pseudo-terminal | 0 | the whole output: first line, digest line, one record line, note line |
| signed twice, not used | 1 | `replaced by sign-deploy, not used` |
| signed twice, then used | 0 | both record lines, each with its own state, sorted by file name |
| a mark without `usedBy` | 1 | `use not recorded` |
| no mark | 1 | `no used record` |
| only a mark of another package | 1 | `no used record` |
| a valid mark, and the live record with the same nonce still there | 1 | `live record still present, approval not released` |
| the same, the live record is not JSON | 1 | the same reason |
| a valid mark, and a live record with another nonce (new signature) | 0 | `used by signed-deploy` |
| a valid mark with `signedAt` 48 hours ago, `expiresAt` 24 hours ago | 0 | `used by signed-deploy` |
| a valid mark beside one with an invalid signature | 0 | both listed, result unchanged |
| a replaced mark beside one with an invalid signature | 1 | reason `replaced by sign-deploy, not used`, both listed |

(b) AC-9, all exit 1

| Case | Reason |
|---|---|
| changed `expiresAt` in the mark | `signature invalid` |
| mark signed with another key | `signature invalid` |
| valid mark copied under another nonce's file name, the original gone | `record malformed` |
| same package bytes at another path, asked for that path | `record malformed` |
| `usedBy: "x"` | `record malformed` |
| `format` 2 | `record malformed` |
| one more unknown field beside `usedBy` | `record malformed` |
| matching JSON in a file whose name after `<app>__` holds ESC, a newline and `USED DEPLOY RECORD VALID` | `record malformed`; `(unexpected file name)` printed, neither the name nor the byte 0x1b |
| mark under another app's prefix | `no used record` |
| mark that is a symlink | `no used record` |
| one package byte changed after use | `no used record` |
| no `deploy.pub.pem` | `no deploy key` |

(c) AC-10

| Digest lines in the package | Exit | Reason |
|---|---|---|
| none; the value `none`; 63 hex characters; upper-case hex; text after the value; `- Release digest: <64 hex>` alone | 1 | `the package needs one line …` |
| a correct line plus: an equal one; one with another value; `- release digest: x`; `1. Release digest: x`; a table cell `\| Release digest: x \|`; `Release digest (api): x`; a line with `release digest` and 64 hex characters without a colon | 1 | `several Release digest: lines, compare by hand (REL-5)` |
| one line with `<64 hex>`, `sha256:<64 hex>` or `reg.example/app@sha256:<64 hex>` | 0 | none |

(d) AC-12, one check switched off at a time

| Check off | Wrong answer that must appear |
|---|---|
| signature | the changed `expiresAt` case gives exit 0 |
| `usedBy` value (always `signed-deploy`) | "signed twice, not used" gives exit 0 |
| absent `usedBy` (treated as `signed-deploy`) | the mark without `usedBy` gives exit 0 |
| file name against nonce | the copied mark gives exit 0 |
| live record | the case with the live record still there gives exit 0 |
| digest count | two different lines give exit 0 |
| printed name | the byte 0x1b is in the output |

### 8.4 Texts in `harness/README.md`, section "Dağıtım onayı (spec 0043)" (AC-14)

- `üç dağıtım komutu ekler` becomes `dört dağıtım komutu ekler`.
- After the `signed-deploy` item: ``- `used-deploy <paket>`: hiçbir şey yazmaz, terminal istemez. Ana çalışma ağacının kökünden çalıştırılır; başka yerde `no used record` der. Bu paketin kullanılmış kayıtlarını (`approvals/<app>__<nonce>.used.sig.json`) imzasıyla doğrular. `signed-deploy` kullandıysa ve canlı kayıt silinmişse `USED DEPLOY RECORD VALID` basar, çıkış kodu 0. Kaydı `sign-deploy` yenisiyle değiştirdiyse, kayıtta kullanım yazmıyorsa (spec 0051 öncesi), canlı kayıt hâlâ duruyorsa ya da pakette SHA-256 değerli tam bir `Release digest:` satırı yoksa nedenini basar, çıkış kodu 1. Birden çok `Release digest:` satırında karşılaştırma elle yapılır (REL-5).``
- Last items of "Sınırlar":
  - ``- `usedBy` alanı imzalı değildir: `approvals/` dizinine yazabilen, hiç kullanılmamış, süresi dolmuş ya da yenisiyle değiştirilmiş bir onayı kullanılmış gösterebilir; imzasız bir paketi imzalı gösteremez. İmza, CEO'nun bu paketi onayladığını kanıtlar. `used by signed-deploy` onayın tüketildiğini gösterir, dağıtımın çalıştığını ya da başardığını değil.``
  - ``- İşaret dosyası canlı kaydın adına taşınırsa: spec 0051 öncesi işaretler 24 saatleri dolana kadar yeniden geçerli olur; yeni işaretler, `usedBy` alanı da silinmedikçe reddedilir. Kabul edildi: yalnız aynı paket, commit ve hedef için.``

### 8.5 Commands for section 10 of the spec

`<wt>` = `.claude/worktrees/0051-hooks`, made from the main root with `git worktree add --detach .claude/worktrees/0051-hooks HEAD`. `<repo>` = the main checkout. The gate reads `specs/active/` of the worktree, so the signed spec must be in `HEAD`, alone in that folder.

| Step | Command | Expected |
|---|---|---|
| 1, in `<repo>`, before `git worktree add` | `git ls-tree --name-only HEAD specs/active/` | only `specs/active/0051-harness-open-items.md` |
| 1, in `<repo>`, before `git worktree add` | `git diff --quiet HEAD -- specs/active/0051-harness-open-items.md` | exit 0 |
| 2, in `<wt>` | `node --check harness/approval.js` | exit 0 |
| 2, in `<wt>` | `node harness/test/deploy-approval.test.js` | `DEPLOY APPROVAL TESTS GREEN` |
| 2, in `<wt>` | `sh harness/test/run.sh` | `HARNESS TESTS GREEN` |
| 2, in `<wt>` | `sh harness/test/host-gate.sh` | green, 0 failed |
| 4, in `<repo>` | `cmp harness/approval.js .claude/worktrees/0051-hooks/harness/approval.js` | no output, exit 0 |
| 4, in `<repo>` | `node harness/approval.js verify specs/active/0051-harness-open-items.md approvals harness/keys/ceo.pub.pem` | `APPROVED` |
| 4, in a scratch folder that holds a changed copy as `specs/active/0051-harness-open-items.md` | `node <repo>/harness/approval.js verify specs/active/0051-harness-open-items.md <repo>/approvals <repo>/harness/keys/ceo.pub.pem` | `NOT APPROVED: spec changed after approval` |

The relative path must be the same in the scratch folder; under another path the answer is `no approval record` and proves nothing.

How an agent proves the part of AC-15 on `approval.js`: `git diff -U0 <base> HEAD -- harness/approval.js`. It has no line that starts with a single `-`: the mark writes of `dpUse` and `dpSign` (283 and 341 at `ff9ff09`) stay, each with one added line directly before it. Why that is enough: `r` in `dpUse` is a constant object whose `raw` can be set, and `oldRaw` in `dpSign` is a `let` of the enclosing block, already parsed as JSON there. Both are read only by the write that follows; the live record is then removed or replaced by its path, with no comparison to these bytes. If an older record already has a `usedBy` (a mark moved to the live name), `dpMark` overwrites it. Every hunk only adds, and its place in the old file is outside the ranges `verify` and `verifyBuffer` 32 to 50, `sign` branch 65 to 87, `dpRecord` and `dpMessage` 207 to 219, `dpCheck` 230 to 252 (numbers at `ff9ff09`; taken again if the file differs at `<base>`). No added line declares a name the file already has.

### 8.6 Cases of the installer trial (AC-13)

- `linkProblems(home, repo, expected)` returns every difference: a missing or extra name, an entry that is no symlink, a link target other than `<repo>/.claude/<kind>/<name>`, and a file below a skill folder that cannot be read through the link. A case passes only on an empty list.
- Homes: an empty home after a full install; the existing `HF` home after its last full install (it was core-only before, as an older home that lacks new files); the existing `HC` home after `--core-only`.
- Break cases: `mkrepo` with a copy of the installer and one agent, one skill and one rule. Unchanged copy: no problem. With the `for` line of agents, of skills or of rules removed: a problem that names the missing entry. A removal that changes nothing fails the case.
- Isolation break case: `process.env.CLAUDE_HOME` is set to a second, empty decoy of its own for this one call, the small repository's installer is called without passing `CLAUDE_HOME`, and the second decoy is no longer empty. The first decoy is set again afterwards.

## 9. Not checked

- No suite was run; the pass counts of `<base>` are taken by the engineer.
- The standards index names `release-steps.md` for a server release; no other reference file fits these items.
- Extra time in CI: about five more `init` calls, some installer runs and some deploy cases. Estimated below one minute; AC-15 records the real figure against the limit of 20 minutes (the last known runs took 11 to 14).

## 10. Tests and checks that pin a changed file

Searched in `harness/test/`, `harness/bin/` and the workflows after N-1: git diffs, `merge-base`, hashes, line counts, and tests that read one of the files of `Unlocks:`. By reading; nothing was run.

| Pin | File | Passes with the planned change |
|---|---|---|
| PB-1, `core.test.js:380-401`: no removed line against the merge-base with `origin/main` | `approval.js` | Yes, with the added lines of 7.1; the first plan with two removed lines failed it |
| `site-data.js:134,136` through `lint.js:267`: number of lines that start with `t "` | `guard.sh`, `loop.sh` | Only with `site/index.html` regenerated: 18 becomes 20 for `loop.sh`. New in `Unlocks:` and AC-5. `guard.sh` (277): the changed loop headers do not count |
| `deploy-approval.test.js:255-279, 364-371`: the mark holds the record's nonce; a replaced record has a mark and stays dead when put back | `approval.js` | Yes: the checks read the nonce, the name and the exit code, not the bytes |
| `texts-0004`, `texts-0010` and their cases in `lint-rules.sh`; `check-fast.sh:124`; `fixtures/penpot/helper.js:842-850`; `tool-watch.sh:573-580`; `graph-refresh.sh:352` | `harness/README.md` | Yes: they read other sections, rows and a minimum count; 8.4 changes only the deploy approval section |
| `lint-rules.sh:46`: a negative case may fail its own rule only | `lint.js` | Yes: the fixture is the tracked tree with `README.md`, and no existing case adds a unit file or removes a roster row |
| `lint-rules.sh:321`, `qa-0004-owner-duplicate.js`; `tool-watch.sh:583` | `lint.js` | Yes: whole tracked tree, or the real repository, where all 31 rows exist |
| `check-fast.sh:127` and the fast map: names of the suites | `guard.sh`, `loop.sh`, `lint-rules.sh` | Yes: no name changes |
| `guard.sh:1462`: at least 400 cases | `guard.sh` | Yes: no case is removed |

No pin was found for `lint-rules.sh`, `deploy-approval.test.js`, `fixtures/agency/helper.js` or `fixtures/desk/rollout.test.js`; the hashes in the tests are taken over files the tests make themselves. The workflows hold no diff or count of these files.
