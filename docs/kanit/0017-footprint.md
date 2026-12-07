# 0017 footprint (AC-9, P-6)

Head: 7bf326db35972a125327250fd1f31a4956f3be9e (branch spec/0017-desk-rollout). Temp HOME and CLAUDE_HOME only (scratchpad); real ~/.claude untouched.
Command: `node harness/bin/footprint.js --home <CLAUDE_HOME>` after `sh harness/bin/install-global.sh [--core-only]`.

| Always loaded (est. tokens) | M-6 (0016-baseline B-2) | full install | --core-only |
|---|---|---|---|
| total | 4003 | 6340 | 5330 |
| agent descriptions | 668 | 714 | 279 |
| skill descriptions | 849 | 879 | 304 |
| rules | 2486 | 4747 | 4747 |
| desk.md / questions-bookstack / routing / terse-mode | -/687/1528/271 | 465/735/3276/271 | same |

Links: full = 24 agents, 29 skills, 4 rules (57 links); core = 9 agents, 11 skills, 4 rules (24 links).

- core <= full: 5330 <= 6340. OK (AC-9 condition met).
- Against M-6: full is +2337, core is +1327 over 4003. Cause: rules (+2261; routing.md 1528 -> 3276, new desk.md 465). Not caused by 0017 alone; the spec only asks to record, not to stay under M-6.

## Undo rows (temp home, pre-install settings.json with a Stop hook and theme)
- `install-global.sh --uninstall` after full install: "SessionStart entry removed", 57 links removed, settings JSON-equal to pre-install file: true; agents/skills/rules dirs empty.
- `cp settings.json.agency-bak-<UTC> settings.json`: `cmp` against pre-install bytes: identical (first backup, 86 B).
- `--uninstall` after `--core-only`: 24 links removed.
- Project undo (`install-project.sh <dir>` then `--unlink <dir>`) on a temp git repo: exit 0, exclude has no agency lines, no links. The temp repo had no valid .agency/project.yml (a Bash guard blocked creating it), so 0 units were linked; the linking and exclude cases are proven by `rollout.test.js` AC-6 (58/58 pass locally).

## Not recorded
- Digest line count after the CEO deletes the old `hooks.SessionStart` block in `.claude/settings.json` (spec section 10): CEO step still pending. UNPROVEN until then.
