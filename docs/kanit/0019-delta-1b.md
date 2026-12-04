# 0019 Delta 1b: appsec re-check fold (S-01..S-07, INFO)

Target: `specs/active/0019-penpot-setup.md` on branch `spec/0019-penpot-setup` (head `cff450d`), applied on top of Delta 1.

Anchor caveat: `docs/kanit/0019-delta-1.md` and the post-Delta-1 spec were not readable from the main checkout (they exist only on branch `spec/0019-penpot-setup`). The old strings below are taken from the pre-Delta-1 spec text (worktree copy `.claude/worktrees/agent-aa1a54c0bdf274402/specs/active/0019-penpot-setup.md`). The engineer checks each one against `cff450d`. If an old string is no longer in the spec there, the edit is "exact old text to be filled by engineer" at the named section or AC id. The new text stays as written. Every edit only inserts text. Nothing is removed except the anchor, which is kept inside the new text.

Size: about +1.9 KB in the spec. This stays under the CEO size exception that is already granted.

## Fold table
| Finding | Section / AC changed | Edit |
|---|---|---|
| S-01 | CB-1, CB-12, CB-1 test row | E-1, E-4, E-6 |
| S-02 | CB-1, CB-2 (export-file check) | E-1, E-2 |
| S-03 | CB-1 | E-1 |
| S-04 | CB-7 steps 3 and 4 | E-3a, E-3b |
| S-05 | CB-7 step 5 | E-3c |
| S-06 | CB-7 test row | E-8 |
| S-07 | PB-3/4/5 test row | E-9 |
| INFO | CB-6 test row | E-7 |

## Edits

### E-1 CB-1 (S-01, S-02, S-03)
Old:
```
It writes nothing and never opens a token file.
```
New:
```
It writes nothing and never opens a token file. To find an installed-not-running install it checks each candidate compose file only for the substring `penpotapp/`. It does not parse YAML. It opens the file with `lstat` first and refuses a symlink or a non-regular file. It reads at most 64 KB. It catches every read error and treats it as "no install here". It prints nothing from the file to stdout or stderr. The same open rule (`lstat`, regular file only, 64 KB cap) applies to existing installs. `<dir>` is printed with `~` in place of `$HOME` and is cut by the same rule as Penpot response text (CB-7: 80 characters, control characters removed).
```

### E-2 CB-2 export-file check (S-02)
Old: exact old text to be filled by engineer. It is the sentence of CB-2 that Delta 1 added for the export-file check.
New (append to that sentence):
```
The file is opened with `lstat` first. A symlink or a non-regular file is refused (`symlink`). The read is capped at 64 KB.
```

### E-3a CB-7 step 3 (S-04)
Old:
```
(3) validate the token with one authenticated profile call (401 `token_invalid`, 404 `endpoint_missing`, timeout `timeout`, 5xx `server_error`; an expired token is a 401);
```
New:
```
(3) validate the token with one authenticated profile call (401 `token_invalid`, 404 `endpoint_missing`, timeout `timeout`, 5xx `server_error`; an expired token is a 401). The call passes only on HTTP 200 with a body that parses as JSON and whose `id` is a canonical UUID other than the zero UUID. Any other response is `token_invalid`;
```

### E-3b CB-7 step 4 (S-04)
Old:
```
two or more -> `ambiguous_project`, nothing created;
```
New:
```
two or more -> `ambiguous_project`, nothing created. A project list or create call that fails gives 401 `token_invalid`, 404 `endpoint_missing`, timeout `timeout`, 5xx or an unparseable body `server_error`;
```

### E-3c CB-7 step 5 (S-05)
Old:
```
(5) write `~/.config/penpot/<code>.url` and `<code>.project` (mode 600).
```
New:
```
(5) write `~/.config/penpot/<code>.url` and `<code>.project` (mode 600). Every file of this step is first written to a temp file in the same directory, and the temp files are then renamed into place. On any error the temp files are removed and the existing files stay byte-identical.
```

### E-4 CB-12 deny list (S-01)
Old:
```
and on `**/penpot/.env`,
```
New:
```
on `**/penpot/.env` and on `**/penpot/docker-compose*.yaml`,
```
(The CB-12 test row already checks that each deny entry exists. No test-row change is needed.)

### E-6 CB-1 test row (S-01)
Old:
```
no file written, token path made unreadable and never opened |
```
New:
```
no file written, token path made unreadable and never opened; a canary secret in the fixture compose file (well-formed and malformed variants, a > 64 KB variant, a symlinked variant) never appears on stdout or stderr; `<dir>` with `$HOME` prefix and control characters is printed with `~` and cut |
```

### E-7 CB-6 test row (INFO)
Old:
```
warnings shown for each risky fixture;
```
New:
```
warnings shown for each risky fixture, including one where the base compose publishes `0.0.0.0` and only the override binds loopback (non-loopback warning shown);
```

### E-8 CB-7 test row (S-06)
Old:
```
each of identity-fail, 401, 404, timeout, 5xx, zero/one/two same-name projects;
```
New:
```
each of identity-fail, 401, 404, timeout, 5xx, a 200 with non-JSON, a missing or zero-UUID `id`, a project-list 401, zero/one/two same-name projects; on every failure case (both 401s, 404, timeout, 5xx, `ambiguous_project`, a failed rename in step 5) the user-scope files are absent or byte-identical and the canary token is absent from stdout and stderr; no temp file is left;
```

### E-9 PB-3/4/5 test row (S-07)
Old:
```
`git diff` checks by QA;
```
New:
```
`git diff` checks by QA, including `git diff main -- site/index.html`, which touches only the `<!--map-data-->` block;
```
