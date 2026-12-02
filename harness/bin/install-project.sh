#!/bin/sh
# install-project.sh <project-dir> [--config <draft>] : add the host hook set of spec 0004 and the desk entries of
# spec 0016 to a project: the signature gate in host mode for the file tools, the envelope guard for Bash, the loop,
# stop and notify hooks, the SubagentStop desk hook, the SessionStart detector and the deny rules for the desk and
# transcript directories.
# Hooks point at this repo's harness by absolute path, so updates arrive with `git pull`. Does not touch existing
# settings: for a project that already has .claude/settings.json it prints the entries to merge by hand and exits 1.
# --config <draft>: validates the draft with the config validator and writes <project-dir>/.agency/project.yml only
# if that file is absent; if it exists the script prints "exists <path>" and exits 1 without writing anything.
set -eu
[ -n "${1:-}" ] && [ -d "$1" ] || { echo "usage: install-project.sh <project-dir> [--config <draft>]"; exit 2; }
REPO=$(CDPATH= cd -- "$(dirname -- "$0")/../.." && pwd)
P=$(CDPATH= cd -- "$1" && pwd)
DRAFT=""
if [ "${2:-}" = "--config" ]; then
  [ -n "${3:-}" ] && [ -f "$3" ] || { echo "usage: install-project.sh <project-dir> --config <draft>"; exit 2; }
  DRAFT="$3"
elif [ -n "${2:-}" ]; then
  echo "usage: install-project.sh <project-dir> [--config <draft>]"; exit 2
fi
F="$P/.claude/settings.json"
FILE_TOOLS='Write|Edit|MultiEdit|NotebookEdit'
if [ -n "$DRAFT" ]; then
  node "$REPO/harness/bin/agency-config.js" validate "$DRAFT" --root "$REPO" >/dev/null || { echo "config draft invalid: nothing written"; exit 1; }
  if [ -e "$P/.agency/project.yml" ]; then echo "exists $P/.agency/project.yml"; exit 1; fi
fi
if [ -e "$F" ]; then
  echo "$F exists: merge the hooks by hand (see $REPO/.claude/settings.json, replace \$CLAUDE_PROJECT_DIR/harness with $REPO/harness)"
  echo "Entries of spec 0004 to merge into hooks.PreToolUse (projects installed earlier keep the old hooks until this is done):"
  echo "  1. add or replace, matcher \"$FILE_TOOLS\": node \"$REPO/harness/gate.js\" --host || exit 2"
  echo "  2. add or replace, matcher \"Bash\": node \"$REPO/harness/guard.js\" || exit 2"
  echo "  3. remove the entry with matcher \"$FILE_TOOLS\" that runs guard.js: the gate alone decides file-tool writes"
  echo "Entries of spec 0016 (the desk) to merge:"
  echo "  4. permissions.deny: Read, Edit, Write, Grep and Glob for ~/.config/tabtab/**, ~/.config/agency/** and ~/.cache/agency/**; Edit and Write for ~/.claude/projects/**"
  echo "  5. add hooks.SubagentStop, no matcher: node \"$REPO/harness/desk-hook.js\" (no || exit 2)"
  echo "  6. add hooks.SessionStart, no matcher: node \"$REPO/harness/session-start.js\" (no || exit 2)"
  exit 1
fi
mkdir -p "$P/.claude" "$P/specs/active" "$P/approvals" "$P/docs"
REPO="$REPO" FILE_TOOLS="$FILE_TOOLS" node -e '
const r = process.env.REPO + "/harness/";
// A gate or guard hook that crashes or is missing must block: "|| exit 2". The other hooks never block on a crash.
const cmd = (f, tail) => ({ type: "command", command: "node \"" + r + f + "\"" + (tail || "") });
const deny = ["Read(~/.company/**)", "Edit(~/.company/**)", "Write(~/.company/**)"];
for (const d of ["~/.config/tabtab/**", "~/.config/agency/**", "~/.cache/agency/**"]) for (const t of ["Read", "Edit", "Write", "Grep", "Glob"]) deny.push(t + "(" + d + ")");
for (const t of ["Edit", "Write"]) deny.push(t + "(~/.claude/projects/**)");
const s = { permissions: { deny }, hooks: {
  PreToolUse: [{ hooks: [cmd("loop.js")] }, { matcher: "Bash", hooks: [cmd("guard.js", " || exit 2")] }, { matcher: process.env.FILE_TOOLS, hooks: [cmd("gate.js", " --host || exit 2")] }],
  Notification: [{ hooks: [cmd("notify.js")] }],
  SubagentStop: [{ hooks: [cmd("desk-hook.js")] }],
  SessionStart: [{ hooks: [cmd("session-start.js")] }],
  Stop: [{ hooks: [cmd("stop.js")] }] } };
require("fs").writeFileSync(process.argv[1], JSON.stringify(s, null, 2) + "\n");' "$F"
echo "installed: $F (hooks -> $REPO/harness). Specs go in $P/specs/active, signatures in $P/approvals."
if [ -n "$DRAFT" ]; then
  mkdir -p "$P/.agency"
  cp "$DRAFT" "$P/.agency/project.yml"
  echo "wrote $P/.agency/project.yml"
fi
