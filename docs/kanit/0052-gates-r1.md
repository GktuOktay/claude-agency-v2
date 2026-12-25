# 0052 pre-signature gates, round 1: fold table

Gates: `spec-critic` FAIL (2 HIGH); `appsec` pass (2 MEDIUM). Findings as relayed by the main session. All folded into the unsigned draft except S-10. `Unlocks:` unchanged; 14 criteria before and after.

| Finding | Severity | What changed, where |
|---|---|---|
| SC-1 | HIGH | 7.1 order: build-wide or missing project file, then project folder, then document, else `ALL:`; AC-1 case: test project under `specs/`; AC-2 |
| SC-2 | HIGH | 7.4 `check TST-8`: whole suite, no selection argument, no cached result; 7.3 line 2 names TST-8, TST-9 in engineer and `qa-engineer` briefs |
| SC-3 | MEDIUM | 7.4 TST-8: deleted or renamed file, `ALL:`, `NONE`. The deleted or renamed rule binds Vitest, Jest and Go; for .NET the script decides (SC-6): a deleted source file selects its project and dependants |
| SC-4 | MEDIUM | 7.1 step 2 (`\` as `/`, unresolved `ProjectReference`, `props`/`targets` rules); AC-4 case for `*.props` |
| SC-5 | MEDIUM | 7.1 numbered precedence; AC-2, AC-4 wording |
| SC-6 | MEDIUM | 7.4 TST-8 separates .NET from JS and Go |
| SC-7 | MEDIUM | 7.2 Modules and Most connected order, module definition, empty `source_file`; AC-7, AC-8 |
| SC-8 | LOW | Header `<base>` definition and where its sha is recorded |
| SC-9 | LOW | AC-10 2/1, AC-11 4/0, AC-12 1/1 |
| SC-10 | LOW | REQ-3, TST-8: documents outside every project folder |
| SC-11 | LOW | 7.1 step 1; AC-6 |
| SC-12 | LOW | 7.1 step 1 (git top level); TST-8 runs `dotnet test` in the project repository; AC-6 |
| SC-13 | LOW | With S-04 |
| SC-14 | LOW | Summary "For the CEO" names three `harness/` files; `appsec` removed from F2-T1 (section 12, work packets) |
| SC-15 | INFO | 7.2 and R-6 cite the probe; section 9: `grep -Fxc -f <file>`, pattern files by QA |
| S-01 | MEDIUM | 7.5 excerpt rule (fence, heading, stripping, symbol quoting); section 8 names two channels; REQ-6 |
| S-02 | MEDIUM | As SC-2 |
| S-03 | LOW | 7.1 step 2 `Include` rule; AC-4 |
| S-04 | LOW | 7.2 allowlist, 60 cut, backticks; AC-8 |
| S-05 | LOW | 7.1 `<reason>`; 7.2 absolute or `..` `source_file`; AC-8 absolute path never appears |
| S-06 | LOW | 7.1 output `./` and `ALL: unsafe path`; TST-8 quoting; AC-1, AC-4 |
| S-07 | LOW | 7.1 `lstat`, 1 MB, visited set, git options; 7.2 50 MB, `Map`; AC-1 cycle, AC-4 symlink |
| S-08 | LOW | 7.2 base name, `unlink`, `wx`; AC-9 |
| S-09 | LOW | 7.5: unit without Bash and gate unit do not run the script |
| S-10 | INFO | Not folded (optional; its text was not given to this unit) |

Added from the probe: `links` instead of `edges` (7.2); R-7 (`contains`, `method` not counted), R-8 (only `EXTRACTED`).

## Round 2 (`spec-critic`, LOW only) and rehearsal findings (from reading)

Folded into the unsigned draft except R2-8. `Unlocks:` and lane unchanged; 14 criteria.

| Finding | Severity | What changed, where |
|---|---|---|
| R2-1 | LOW | 7.1 step 3: document = `.md` or image under root `docs/` (extension list added); AC-2 case `specs/x.json` |
| R2-2 | LOW | 7.4 TST-8: `.md` sentence; Go whole-suite command |
| R2-3 | LOW | 7.4 replaces line 3 of `test-speeds.md`; AC-11 5/1 |
| R2-4 | LOW | 7.3 line 2: packet briefs, "when a graph exists" |
| R2-5 | LOW | 7.5 and section 8: line break kept |
| R2-6 | LOW | 7.5: digest sentence reordered |
| R2-7 | LOW | 7.2: module link count cut; no criterion needed it |
| R2-8 | LOW | Not folded: contradicts F5 (documents are checked before project shape, so REQ-3 holds in any repository); the smaller text, REQ-3 unchanged, was kept |
| R2-9 | LOW | 7.4 `check TST-9`: only where tests are added or removed |
| R2-10 | LOW | AC-4: three cases |
| F1 | rehearsal | AC-14: rerun once for the timing case only; check not loosened |
| F2 | rehearsal | AC-4: unsafe path on an affected project |
| F3 | rehearsal | AC-8: long labels and paths, 8 long module names |
| F4 | rehearsal | 7.1 step 4: XML comments, literal `Include`; AC-4 case unterminated comment |
| F5 | rehearsal | 7.1: list (step 2), documents (step 3), shape checks (step 4). Effect: a documents-only change gives `NONE` even if a project links such a file with a `..` `Include`; iteration only |
| F6 | rehearsal | 7.1 sort order; libraries stay printed (7.1 says so, AC-1 and TST-8 unchanged). `dotnet test` on a library being harmless is not verified (no SDK) |
| F7 | rehearsal | 7.2: self and repeated links, degree 0, line formats, invalid input, `lstat`, stdout and stderr texts, absolute path in a label (rule defined here); AC-8 |
| F8 | rehearsal | AC-13: header comment line may change; Summary "For the CEO" |
| Rehearsal 2 F-1 | INFO | 7.1 step 4: "not absolute" defined (no leading `/`, no letter and `:`) |
| Rehearsal 2 F-2 | INFO | 7.2: a path glued to a preceding letter or digit is not detected (accepted limit) |

Rehearsal 2: AC-10 to AC-12 checked by reading and byte arithmetic only on the changed lines (the guard refused the run); the first rehearsal had run them on the earlier text.
