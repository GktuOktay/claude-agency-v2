# Desk

The desk is where CEO questions, answers and work records live. Backend `local` keeps them as events on the `agency/desk` branch; backend `tabtab` uses TabTab. Units talk to it through a `DESK` block at the end of their report (grammar: `.claude/rules/desk.md`); a hook sends the lines. Spec: `specs/active/0016-desk-bridge.md`.

## Setup

1. In the project, run `harness/bin/install-project.sh`. On an empty settings file it writes the desk entries; on an existing one it prints the entries and exits 1, and you merge them by hand.
2. Ask `ops-steward` for onboarding. It maps your answers to a draft config and writes `.agency/project.yml` only if the file is absent.
3. Start a new session. The session-start line shows the project code and backend.
4. For `tabtab`: connect the agent in TabTab ("Connect Claude"). Tokens stay in `~/.config/tabtab/` and are never read by agents.

## `local` CEO commands

Run in your own terminal (a TTY and your key are required; agents cannot run them):

- `node harness/bin/tt.js ceo-answer <key> ...` answers a question.
- `node harness/bin/tt.js ceo-accept <D-n>` accepts a decision.
- `node harness/bin/tt.js digest` shows the digest.
- `node harness/bin/tt.js export --md` writes open desk records as markdown outside the repo.

Run `node harness/bin/tt.js` without arguments for the full usage line.

## Reconfigure

Edit `.agency/project.yml` yourself, or ask `ops-steward` for a draft under `docs/desk/drafts/` and review it. It never overwrites an existing config. To opt a repo out of the session-start detector: `node harness/bin/agency-config.js optout` (`--undo` reverses it).

## Uninstall

1. Remove from `.claude/settings.json` the entries added by the install: the `SubagentStop` entry running `desk-hook.js`, the project-scope `SessionStart` entry running `session-start.js`, and the `Read`/`Edit`/`Write`/`Grep`/`Glob` denies for `~/.config/tabtab/**`, `~/.config/agency/**`, `~/.cache/agency/**` plus the `Edit`/`Write` denies for `~/.claude/projects/**`.
2. `.agency/project.yml` may stay; without the hooks it is inert.
3. The `agency/desk` branch and TabTab records are kept; nothing is deleted. Run `export --md` first if you want the full text of open records.
