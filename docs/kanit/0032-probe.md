# 0032 probe (read-only, before signature)

Run from the repository root (main checkout). No environment variables, tokens, user names or home paths are recorded. The GitHub owner segment of the origin URL is replaced by `<owner>`, and the credential filter `sed 's#//[^/@]*@#//<cred>@#'` is kept on P-5.

## P-1 flags of `gh api`

Command: `gh api --help`
Output (trimmed to the first 40 lines): usage text; `--method` overrides the request method; `-f/--raw-field` and `-F/--field` add payload fields; `-p/--preview` opts into preview endpoints; `-F` supports `@file` and `-` for stdin.
Expected: help text lists the flags named in the notes.
Match: yes (help text printed locally, no network call).

## P-2 versions

Command: `git --version; node -p 'process.version + " unicode " + process.versions.unicode'`
Output:
```
git version 2.54.0 (Apple Git-157)
v26.13.1 unicode 17.0
```
Expected: versions reported.
Match: yes (no expected value fixed by the notes).

## P-3 lost and gained code points of `ESC_RE` in `harness/bin/desk/tabtab.js`

Command: the node one-liner from `docs/kanit/0032-notes.md` P-3.
Output: NOT RUN. The company PreToolUse guard (`harness/guard.js`) refused the `node -e` call with: "node -e/-p/-r/--import ile masa modülü veya tt.js yüklenemez". I did not rewrite the same code into a file to get around the block.
Expected: `lost 31`.
Match: NOT VERIFIED. Needs the main session or the CEO to run it (or decide on a guard exception) before the spec relies on the count.

## P-4 options of `get-url`

Command: `git remote get-url -h`
Output:
```
usage: git remote get-url [--push] [--all] <name>

    --[no-]push           query push URLs rather than fetch URLs
    --[no-]all            return all URLs
```
Expected: usage text; exit 129 is normal.
Match: yes for the flags (the exit code was not captured because of the pipe to `head`; re-run without the pipe if the spec cites it).

## P-5 `-c` redirects show in the answer

Filter on every variant: `sed 's#//[^/@]*@#//<cred>@#'`

| Variant | Output | Differs from first line |
|---|---|---|
| a. no `-c` | `https://github.com/<owner>/claude-agency-v2.git` | (baseline) |
| b. `-c remote.origin.url=https://example.invalid/x.git` | `https://github.com/<owner>/claude-agency-v2.git` and `https://example.invalid/x.git` | yes (second line added) |
| c. `-c remote.origin.pushurl=https://example.invalid/y.git` | `https://example.invalid/y.git` | yes (replaced) |
| d. `-c url.https://example.invalid/.pushInsteadOf=https://github.com/` | `https://example.invalid/<owner>/claude-agency-v2.git` | yes (rewritten) |

Expected: each `-c` variant output differs from the first line, so the redirect shows in the answer.
Match: yes. P-5 holds: all three `-c` variants change the output.

## P-6 exit code for a missing remote

Command: `git remote get-url --push --all no-such-remote; echo "rc=$?"`
Output:
```
error: No such remote 'no-such-remote'
rc=2
```
Expected: 2.
Match: yes.

## P-7 spelling of the keys

Command: `git config --get-regexp '^(remote\.pushdefault|branch\..*\.(pushremote|remote))$' | head -n 20`
Output (first 20 lines): 20 `branch.<name>.remote origin` lines; no `remote.pushdefault` line; no `pushremote` line. Keys are in lower case and the branch names are written as in git.
Expected: section and key in lower case, branch name as written.
Match: yes.

## P-8 flake frequency of `harness/test/tool-watch.sh`

Command: 10 runs of `sh harness/test/tool-watch.sh | grep 'two parallel runs'` in a clean scratch clone (scratchpad, not the repo).
Result: 10 runs, 8 ok, 2 FAIL (runs 4 and 7).
Failing line (identical in both):
```
FAIL  CB-5 two parallel runs: one set of requests, one B (expected [2,1], got [2,0])
```
Expected: the flake shows only on loopback stub and temp folders; the notes give no fixed rate.
Match: yes for the count (2 of 10); the failure is real and reproduces in a clean clone, so the spec's "flake" premise holds.
