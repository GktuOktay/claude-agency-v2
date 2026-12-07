#!/bin/sh
# company-run.sh <workspace-dir> "<task>" [agent-name]
# Host-side, trusted. Runs a headless Claude INSIDE a hardened container.
# The container's mounts are chosen from the CEO signature:
#   signed spec  -> BUILD mode: workspace writable
#   no signature -> PLAN mode : workspace read-only except specs/ and docs/   (enforced by the OS, not by a hook)
# The token file is handed to docker with --env-file; this script never reads or prints it.
set -eu
HERE=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)        # <repo>/harness
REPO=$(dirname "$HERE")
WS=$(cd "$1" && pwd); TASK=$2; AGENT=${3:-}
ENVF="${COMPANY_TOKEN_FILE:-$HOME/.company/agent.env}"
PUB="$HERE/keys/ceo.pub.pem"
IMAGE="${COMPANY_IMAGE:-company-agent:dev}"
MODEL="${COMPANY_MODEL:-haiku}"

[ -f "$PUB" ]  || { echo "missing $PUB: run harness/bin/ceo-keygen.sh first"; exit 1; }
[ -f "$ENVF" ] || { echo "missing $ENVF: create the agent token file first (see harness/README.md)"; exit 1; }
# GNU first: on Linux `stat -f` is filesystem mode and prints junk with exit 0 or 1
perm=$(stat -c %a "$ENVF" 2>/dev/null || stat -f %Lp "$ENVF")
[ "$perm" = 600 ] || { echo "token file must be mode 600 (is $perm)"; exit 1; }
docker ps --format '{{.Names}}' | grep -qx company-proxy || { echo "proxy not running: harness/bin/proxy-up.sh"; exit 1; }
mkdir -p "$WS/specs/active" "$WS/docs"

# Spec 0022 (G-14): which approvals/ counts. A plain workspace: its own, as before. A linked git worktree ($WS/.git is a file): only the
# approvals/ of the main checkout $REPO, resolved on the host (never through $WS/.git), and only if $REPO is a main checkout, $WS is listed
# by `git -C $REPO worktree list --porcelain`, and that approvals/ is a real directory. Anything else: no approvals, PLAN mode.
# $WS/approvals is never created or mounted for a linked worktree.
LINKED=no; [ -f "$WS/.git" ] && LINKED=yes
APPR=""
if [ "$LINKED" = yes ]; then
  # Every git call has a 2 s limit (perl alarm; `timeout` is not on macOS). A timeout or a missing perl fails the check: PLAN, never BUILD.
  g() { perl -e 'alarm 2; exec @ARGV' git "$@"; }
  gd=$(g -C "$REPO" rev-parse --git-dir 2>/dev/null) || gd=""
  gc=$(g -C "$REPO" rev-parse --git-common-dir 2>/dev/null) || gc=""
  WSP=$(cd "$WS" && pwd -P)
  if [ -d "$REPO/.git" ] && [ ! -L "$REPO/.git" ] && [ -n "$gd" ] && [ "$gd" = "$gc" ] \
     && g -C "$REPO" worktree list --porcelain 2>/dev/null | grep -qxF "worktree $WSP" \
     && [ -d "$REPO/approvals" ] && [ ! -L "$REPO/approvals" ]; then
    APPR="$(cd "$REPO" && pwd -P)/approvals"
  fi
else
  mkdir -p "$WS/approvals"; APPR="$WS/approvals"
fi

# Which mode? Exactly one active spec with a valid CEO signature -> build.
n=$(ls "$WS/specs/active"/*.md 2>/dev/null | wc -l | tr -d ' ')
MODE=plan
if [ "$n" = 1 ] && [ -n "$APPR" ]; then
  spec=$(cd "$WS" && ls specs/active/*.md)
  active_ok=yes
  if [ "$LINKED" = yes ]; then   # REQ-4: the same file name must be active in the anchor
    [ -f "$REPO/$spec" ] || active_ok=no
  fi
  if [ "$active_ok" = yes ] && (cd "$WS" && node "$HERE/approval.js" verify "$spec" "$APPR" "$PUB" >/dev/null 2>&1); then MODE=build; fi
fi
echo "[company-run] mode=$MODE active_specs=$n workspace=$WS" >&2

if [ "$MODE" = build ]; then
  WSMOUNT="-v $WS:/work:rw"
else
  WSMOUNT="-v $WS:/work:ro -v $WS/specs:/work/specs:rw -v $WS/docs:/work/docs:rw"
fi
APPRMOUNT=""
if [ -n "$APPR" ]; then APPRMOUNT="-v $APPR:/work/approvals:ro"
elif [ "$LINKED" = yes ]; then   # no trusted approvals: an empty read-only directory shadows any approvals/ planted in the worktree
  EMPTYAPPR=$(mktemp -d); trap 'rmdir "$EMPTYAPPR" 2>/dev/null || true' EXIT
  APPRMOUNT="-v $EMPTYAPPR:/work/approvals:ro"
fi
AGENTFLAG=""; [ -n "$AGENT" ] && AGENTFLAG="--agent $AGENT"
CLAUDE_DIR=""
# The company's agents and skills are mounted read-only so the agent cannot rewrite its own playbooks (SOP-03).
[ -d "$REPO/.claude/agents" ] && CLAUDE_DIR="-v $REPO/.claude/agents:/home/node/.claude/agents:ro -v $REPO/.claude/skills:/home/node/.claude/skills:ro"
[ -f "$REPO/CLAUDE.md" ] && CLAUDE_DIR="$CLAUDE_DIR -v $REPO/CLAUDE.md:/home/node/.claude/CLAUDE.md:ro"

# The CEO is notified when a run ends, whatever the result (B7); the notifier fails open and never changes the exit code.
# shellcheck disable=SC2086
rc=0
docker run --rm --network company-int --read-only --cap-drop ALL --security-opt no-new-privileges \
  --user 1000:1000 --memory "${COMPANY_MEMORY:-4g}" --pids-limit 512 --cpus 2 \
  --tmpfs /tmp:rw,size=512m --tmpfs /home/node:rw,size=1g,uid=1000,gid=1000 \
  --tmpfs /home/node/.claude:rw,size=64m,uid=1000,gid=1000 -e HOME=/home/node \
  -e HTTPS_PROXY=http://company-proxy:3128 -e HTTP_PROXY=http://company-proxy:3128 \
  -e DISABLE_TELEMETRY=1 -e DISABLE_AUTOUPDATER=1 -e CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC=1 \
  --env-file "$ENVF" \
  $WSMOUNT $APPRMOUNT \
  -v "$HERE":/harness:ro $CLAUDE_DIR -w /work \
  "$IMAGE" claude -p "$TASK" --model "$MODEL" --max-turns "${COMPANY_MAX_TURNS:-12}" \
  --settings /harness/container-settings.json --permission-mode acceptEdits $AGENTFLAG || rc=$?
if [ "$rc" = 0 ]; then node "$HERE/notify.js" "Şirket: koşu bitti" "$(basename "$WS") (mod: $MODE)" || true
else node "$HERE/notify.js" "Şirket: koşu DURDU" "$(basename "$WS") çıkış kodu $rc, durum için desk digest (masa yapılandırması yoksa STATE.md)" || true; fi
exit "$rc"
