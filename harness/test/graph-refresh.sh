#!/bin/sh
# harness/test/graph-refresh.sh: tests for harness/bin/graph-refresh.sh (spec 0015).
# Hermetic by default (stub graphify, temp repos). GRAPH_REFRESH_REAL=1 adds the real-tool section.
set -u
HERE=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
SCRIPT_SRC="$HERE/bin/graph-refresh.sh"
REPO_SRC=$(dirname "$HERE")
T=$(mktemp -d /tmp/grt.XXXXXX); T=$(CDPATH= cd -- "$T" && pwd -P)
pass=0; fail=0
cleanup() { for p in $(cat "$T/pids" 2>/dev/null); do kill "$p" 2>/dev/null; done; rm -rf "$T"; }
trap cleanup EXIT
t() { if [ "$2" = "$3" ]; then pass=$((pass+1)); echo "ok    $1"; else fail=$((fail+1)); echo "FAIL  $1 (expected '$2', got '$3')"; fi; }
tm() { if printf '%s' "$3" | grep -Eq -- "$2"; then pass=$((pass+1)); echo "ok    $1"; else fail=$((fail+1)); echo "FAIL  $1 (no match for '$2' in '$3')"; fi; }
IS_DARWIN=0; [ "$(uname)" = Darwin ] && IS_DARWIN=1
NOSB=""; [ "$IS_DARWIN" = 0 ] && NOSB="GRAPH_REFRESH_ALLOW_NO_SANDBOX=1"
HOMEX="$T/home"; mkdir -p "$HOMEX/.local/bin"

# ---- stub graphify (outside any repo); knobs are files next to it ----
SB="$T/sb"; mkdir -p "$SB"; STUB="$SB/graphify"
cat > "$STUB" <<'EOF'
#!/bin/sh
D=$(dirname "$0")
if [ "${1:-}" = "--version" ]; then
  echo "$@" >> "$D/log"
  if [ -f "$D/version" ]; then cat "$D/version"; else echo "graphify 0.9.54"; fi
  exit 0
fi
echo "$@" >> "$D/log"
env | cut -d= -f1 | sort | tr '\n' ' ' >> "$D/envnames"; echo >> "$D/envnames"
n=$(cat "$D/count" 2>/dev/null || echo 0); echo $((n+1)) > "$D/count"
pwd > "$D/lastcwd"
if [ -f "$D/netprobe" ]; then (exec 3<>/dev/tcp/127.0.0.1/1) 2>/dev/null; curl -s --max-time 2 "http://127.0.0.1:$(cat "$D/netprobe")/" >/dev/null 2>&1 && echo connected >> "$D/net"; fi
if [ -f "$D/wait" ]; then w=$(cat "$D/wait"); i=0; while [ ! -e "$w" ] && [ $i -lt 600 ]; do sleep 0.1; i=$((i+1)); done; fi
if [ -f "$D/hang" ]; then sleep 100; fi
[ -f "$D/exit" ] && exit "$(cat "$D/exit")"
if [ -f "$D/elsewhere" ]; then mkdir -p "$PWD/elsewhere-out"; echo '{}' > "$PWD/elsewhere-out/graph.json"; exit 0; fi
dest="$3/graphify-out"; mkdir -p "$dest"; echo '{"nodes":[]}' > "$dest/graph.json"
exit 0
EOF
chmod +x "$STUB"
stub_reset() { (cd "$SB" && rm -f log envnames count lastcwd netprobe net wait hang exit elsewhere version); }
scount() { cat "$SB/count" 2>/dev/null || echo 0; }

# ---- temp repo with the script copied in ----
nrepo=0
mkrepo() {
  nrepo=$((nrepo+1)); R="$T/repo$nrepo"; mkdir -p "$R/harness/bin"
  cp "$SCRIPT_SRC" "$R/harness/bin/graph-refresh.sh"
  printf '# scope\nharness\n' > "$R/harness/graph-paths.txt"
  printf 'graphify-out/\n' > "$R/.gitignore"
  printf 'console.log(1)\n' > "$R/harness/a.js"; printf 'echo hi\n' > "$R/harness/b.sh"
  ( cd "$R" && git init -q . && git config user.email t@t && git config user.name t && git add -A && git commit -qm init ) >/dev/null 2>&1
}
# gr <args>: manual mode run in $R, stub as GRAPHIFY_BIN; sets RC OUT ERR
gr() {
  ( cd "$R" && env HOME="$HOMEX" GRAPHIFY_BIN="$STUB" $NOSB sh harness/bin/graph-refresh.sh "$@" ) >"$T/out" 2>"$T/err"; RC=$?
  OUT=$(cat "$T/out"); ERR=$(cat "$T/err")
}
poll() { i=0; while ! eval "$1" 2>/dev/null; do i=$((i+1)); [ $i -gt 300 ] && return 1; sleep 0.1; done; return 0; }
now() { date +%s; }

stub_reset; mkrepo

# ---- CB-1 locate, version ----
OUT1=$(cd "$R" && env -i PATH= HOME= /bin/sh harness/bin/graph-refresh.sh 2>&1); RC1=$?
t "CB-1 empty PATH/HOME: exit 3" 3 "$RC1"
t "CB-1 exact not-found line" "graph-refresh: graphify not found; install: uv tool install graphifyy==0.9.54 (or set GRAPHIFY_BIN)" "$OUT1"
( cd "$R" && env -i PATH= HOME= /bin/sh harness/bin/graph-refresh.sh --hook ) >/dev/null 2>&1; t "CB-1 hook mode not found: exit 0" 0 $?
printf '#!/bin/sh\nexit 1\n' > "$T/notexec"
( cd "$R" && env HOME="$T/emptyhome" PATH="/usr/bin:/bin" GRAPHIFY_BIN="$T/notexec" sh harness/bin/graph-refresh.sh ) >/dev/null 2>&1; t "CB-1 non-executable GRAPHIFY_BIN falls through (exit 3 or tool found)" 1 "$( [ $? = 3 ] || command -v graphify >/dev/null 2>&1 || [ -x "$HOME/.local/bin/graphify" ] && echo 1 || echo 0)"
stub_reset; mkdir -p "$R/inrepo"; cp "$STUB" "$R/inrepo/graphify"
( cd "$R" && env HOME="$T/emptyhome" PATH="/usr/bin:/bin" GRAPHIFY_BIN="$R/inrepo/graphify" $NOSB sh harness/bin/graph-refresh.sh ) >"$T/out" 2>&1; t "CB-1 stub inside repo refused: exit 3" 3 $?
rm -rf "$R/inrepo"
for v in "graphify 0.9.53" "" "graphify 0.9.54rc1"; do
  stub_reset; printf '%s\n' "$v" > "$SB/version"; gr
  t "CB-1 version '$v' -> exit 8" 8 "$RC"
done
stub_reset; echo "graphify 0.9.53" > "$SB/version"
( cd "$R" && env HOME="$HOMEX" GRAPHIFY_BIN="$STUB" GRAPHIFY_ALLOW_VERSION=0.9.53 $NOSB sh harness/bin/graph-refresh.sh ) >"$T/out" 2>&1; t "CB-1 GRAPHIFY_ALLOW_VERSION lets it pass (manual)" 0 $?
t "CB-1 only --version and update were called" 0 "$(grep -vcE '^(--version|update --no-cluster harness)$' "$SB/log")"
tm "CB-1 version line" "graph-refresh: updated [0-9]+ files in [0-9]+s \(graphify 0\.9\.53\)" "$(cat "$T/out")"
# hook mode ignores GRAPHIFY_BIN: only the fixed PATH and HOME/.local/bin count
stub_reset; rm -f "$R/graphify-out/refresh.log"
( cd "$R" && env HOME="$T/emptyhome" GRAPHIFY_BIN="$STUB" sh harness/bin/graph-refresh.sh --hook-run ) >/dev/null 2>&1; t "CB-1 hook mode ignores GRAPHIFY_BIN (counter 0)" 0 "$(scount)"
# hook mode never runs a graphify planted first in the caller's PATH (appsec M2)
stub_reset; rm -f "$R/graphify-out/refresh.log"; mkdir -p "$T/fakebin" "$T/emptyhome2"; rm -f "$T/fakebin/count"
printf '#!/bin/sh\necho x >> "%s/fakebin/count"\nexit 0\n' "$T" > "$T/fakebin/graphify"; chmod +x "$T/fakebin/graphify"
( cd "$R" && env HOME="$T/emptyhome2" PATH="$T/fakebin:/usr/bin:/bin" sh harness/bin/graph-refresh.sh --hook-run ) >/dev/null 2>&1
t "CB-1 hook mode ignores graphify first in PATH (fake counter 0)" 0 "$(cat "$T/fakebin/count" 2>/dev/null | wc -l | tr -d ' ')"

# ---- CB-2 AST only, source scan ----
SRC="$SCRIPT_SRC"
WORDS='--mode|deep|extract|query|claude|curl|wget|ANTHROPIC|OPENAI'
t "CB-2 no forbidden word on unmarked non-comment lines" 0 "$(grep -v '^[[:space:]]*#' "$SRC" | grep -v '#lit' | grep -ciE -- "$WORDS")"
echo "marked #lit lines:"; grep -n '#lit' "$SRC" | sed 's/^/      /' | cut -c1-150
t "CB-2 marked lines are clean" 0 "$(grep '#lit' "$SRC" | grep -ciE -- 'curl|wget|--mode|deep|extract|query|ANTHROPIC|OPENAI')"
t "CB-2 graphify invoked as fixed argv" 1 "$(grep -c 'update --no-cluster' "$SRC" | awk '{print ($1>=1)?1:0}')"
stub_reset; touch "$R/harness/c.js"; mkdir -p "$T/canary"
for c in curl claude wget; do printf '#!/bin/sh\ntouch "%s/%s.fired"\n' "$T/canary" "$c" > "$T/canary/$c"; chmod +x "$T/canary/$c"; done
( cd "$R" && env PATH="$T/canary:$PATH" HOME="$HOMEX" GRAPHIFY_BIN="$STUB" $NOSB sh harness/bin/graph-refresh.sh ) >/dev/null 2>&1
t "CB-2 canary silent" 0 "$(ls "$T/canary" | grep -c fired)"
t "CB-2 stub saw update --no-cluster harness" 1 "$(grep -c '^update --no-cluster harness$' "$SB/log")"

# ---- CB-3 confinement ----
stub_reset; echo "// n" >> "$R/harness/a.js"
( cd "$R" && env ANTHROPIC_API_KEY=x OPENAI_API_KEY=x GH_TOKEN=x HTTPS_PROXY=x CLAUDE_CODE_OAUTH_TOKEN=x GIT_DIR=/nonexistent GIT_INDEX_FILE=/nonexistent HOME="$HOMEX" GRAPHIFY_BIN="$STUB" $NOSB sh harness/bin/graph-refresh.sh ) >"$T/out" 2>"$T/err"; RC=$?
t "CB-3 run with hostile env ok" 0 "$RC"
names=$(tr ' ' '\n' < "$SB/envnames" | grep -v '^$' | sort -u | tr '\n' ' ')
badnames() { for n in $names; do case $n in PATH|HOME|LANG|LC_ALL|TMPDIR|PWD|SHLVL|_|OLDPWD|__CF_USER_TEXT_ENCODING) ;; *) echo "$n" ;; esac; done; }
t "CB-3 stub env names within allowlist" 0 "$(badnames | wc -l | tr -d ' ')"
t "CB-3 no GIT_/KEY/TOKEN/PROXY/CLAUDE names" 0 "$(echo "$names" | grep -cE 'GIT_|KEY|TOKEN|PROXY|CLAUDE|SECRET|PASSWORD')"
if [ "$IS_DARWIN" = 1 ]; then
  stub_reset; echo "// n2" >> "$R/harness/a.js"
  # a local listener the stub tries to reach; the sandbox must stop it
  python3 -c "
import socket,sys
s=socket.socket(); s.bind(('127.0.0.1',0)); s.listen(5); print(s.getsockname()[1], flush=True)
import time; time.sleep(25)" > "$T/port" 2>/dev/null &
  echo $! >> "$T/pids"; poll '[ -s "$T/port" ]'; echo "$(cat "$T/port")" > "$SB/netprobe"
  gr; t "CB-3 sandboxed stub run ok" 0 "$RC"
  t "CB-3 sandbox: stub could not connect to listener" 0 "$(cat "$SB/net" 2>/dev/null | wc -l | tr -d ' ')"
  # sandbox-exec unavailable: fail closed (PATH without it; /usr/bin symlinks minus sandbox-exec)
  stub_reset; mkdir -p "$T/nosb"
  for b in git sh perl shasum awk sed grep cut tr sort date mkdir mv rm cp cat env dirname basename uname touch find ls head tail wc mktemp tee kill sleep test true; do p=$(command -v $b 2>/dev/null); [ -n "$p" ] && ln -sf "$p" "$T/nosb/$b"; done
  echo "// n3" >> "$R/harness/a.js"
  ( cd "$R" && env PATH="$T/nosb" HOME="$HOMEX" GRAPHIFY_BIN="$STUB" /bin/sh harness/bin/graph-refresh.sh ) >"$T/out" 2>"$T/err"; RC=$?
  t "CB-3 no sandbox-exec: exit 8" 8 "$RC"; t "CB-3 no sandbox-exec: graphify not called" 0 "$(scount)"
fi

# ---- CB-4 path parsing ----
stub_reset; mkrepo
ln -s /tmp "$R/lnk"; mkdir -p "$R/.env.d" "$R/with space" "$R/approvals" "$R/.claude"
for p in . "" /abs ../x lnk .git approvals .claude .env.d "with space" "harness/.." "a;b"; do
  gr "$p"; t "CB-4 refused '$p' exit 4" 4 "$RC"
done
t "CB-4 refused inputs never called graphify" 0 "$(scount)"
pf="$R/harness/graph-paths.txt"
try_pf() { # content
  printf "$1" > "$pf"; gr; echo $RC
}
t "CB-4 zero lines" 4 "$(try_pf '# only\n\n')"
t "CB-4 two lines" 4 "$(try_pf 'harness\nharness\n')"
t "CB-4 bad char" 4 "$(try_pf 'har ness\n')"
t "CB-4 CRLF valid" 0 "$(printf 'harness\r\n' > "$pf"; gr; echo $RC)"
t "CB-4 spaces and comment valid" 0 "$(printf '# c\n  harness  \n' > "$pf"; gr; echo $RC)"
rm "$pf"; mkdir "$pf"; gr; t "CB-4 directory instead of file" 4 "$RC"; rmdir "$pf"
printf 'harness\n' > "$T/realpaths"; ln -s "$T/realpaths" "$pf"; gr; t "CB-4 symlinked file" 4 "$RC"; rm "$pf"
printf 'harness\n' > "$pf"
t "CB-4 valid harness manual arg" 0 "$(gr harness; echo $RC)"
stub_reset; ( cd "$R" && env HOME="$HOMEX" sh harness/bin/graph-refresh.sh --hook-run . ) >/dev/null 2>&1; t "CB-4 hook-mode args ignored (no exit)" 0 $?

# ---- CB-5 included files, secret exclusion ----
stub_reset; mkrepo
H="$R/harness"; mkdir -p "$H/keys"
for f in .env secrets.yml a.pem b.key credentials.json .npmrc .netrc id_rsa keys/x.pem; do echo SECRET_SENTINEL > "$H/$f"; done
echo SECRET_SENTINEL > "$H/secrets.local.yml"
echo SECRET_SENTINEL > "$T/outside"; ln -s "$T/outside" "$H/link.js"
mkfifo "$H/fifo.js" 2>/dev/null
printf 'x=1\n' > "$H/a b
c.sh"; printf 'x=1\n' > "$H/-x.sh"; printf '# SECRET_SENTINEL\n' > "$H/notes.md"
( cd "$R" && git add harness/.env harness/secrets.yml >/dev/null 2>&1 ) # tracked secret names are still excluded
gr
t "CB-5 run ok" 0 "$RC"
ST="$R/graphify-out/stage/harness"
nbad=$(( $(find "$ST" ! -name graphify-out 2>/dev/null | grep -cE '\.env|secrets|\.pem|\.key|credentials|npmrc|netrc|id_rsa|link\.js|fifo|notes\.md') + $(grep -rl SECRET_SENTINEL "$ST" 2>/dev/null | wc -l) ))
t "CB-5 staged: no secret names or sentinel" 0 "$nbad"
t "CB-5 staged: code and odd names present" 3 "$(n=0; [ -f "$ST/a.js" ] && n=$((n+1)); [ -f "$ST/-x.sh" ] && n=$((n+1)); [ -f "$ST/a b
c.sh" ] && n=$((n+1)); echo $n)"
gr --status; tm "CB-5 status excluded count" "excluded: 1[0-9]" "$OUT"
tm "CB-5 status included count (a.js b.sh -x.sh a b c.sh, script)" "included: 5" "$OUT"
t "CB-5 published at scope" 1 "$([ -f "$R/harness/graphify-out/graph.json" ] && echo 1 || echo 0)"
t "CB-5 state files in repo-root graphify-out" 1 "$([ -f "$R/graphify-out/.stamp" ] && echo 1 || echo 0)"

# symlinked directory inside scope pointing outside the repo (appsec M5)
stub_reset; mkrepo; H="$R/harness"; mkdir -p "$T/outdir/sub"
echo 'SECRET_SENTINEL' > "$T/outdir/leak.js"; echo 'SECRET_SENTINEL' > "$T/outdir/sub/leak2.js"
ln -s "$T/outdir" "$H/linkdir"
gr; t "CB-5 dir symlink: run ok" 0 "$RC"
ST="$R/graphify-out/stage/harness"
t "CB-5 dir symlink: nothing staged from it" 0 "$(find "$ST" -name 'leak*' -o -name linkdir 2>/dev/null | wc -l | tr -d ' ')"
t "CB-5 dir symlink: sentinel not in stage" 0 "$(grep -rl SECRET_SENTINEL "$ST" 2>/dev/null | wc -l | tr -d ' ')"
t "CB-5 dir symlink: not in published graph" 0 "$(grep -rl 'SECRET_SENTINEL\|leak' "$R/harness/graphify-out" 2>/dev/null | wc -l | tr -d ' ')"

# ---- CB-6 skip when unchanged ----
stub_reset; mkrepo
gr; tm "CB-6 first run updates" "^graph-refresh: updated [0-9]+ files in [0-9]+s \(graphify 0\.9\.54\)$" "$OUT"
gr; tm "CB-6 second run up to date" "^graph-refresh: up to date \([0-9]+ files\)$" "$OUT"; t "CB-6 counter still 1" 1 "$(scount)"
bump() { gr; }
echo "// c" >> "$R/harness/a.js"; gr; t "CB-6 content change reruns" 2 "$(scount)"
echo x > "$R/harness/new.js"; gr; t "CB-6 untracked file reruns" 3 "$(scount)"
rm "$R/harness/graphify-out/graph.json"; gr; t "CB-6 missing graph reruns" 4 "$(scount)"
echo "graphify 0.9.54" > "$SB/version"; gr; t "CB-6 same version no rerun" 4 "$(scount)"
echo x > "$R/harness/ignored.js"; echo 'harness/ignored.js' >> "$R/.gitignore"; gr; t "CB-6 ignored file added: first run after gitignore edit may rerun" 1 "$( [ "$(scount)" -le 5 ] && echo 1 || echo 0)"
c0=$(scount); echo y > "$R/harness/ignored.js"; echo z > "$R/harness/.env"; gr; t "CB-6 ignored/excluded change does not rerun" "$c0" "$(scount)"

# ---- CB-7 update, stamp, failure, timeout ----
stub_reset; mkrepo; gr; gr
t "CB-7 run, run: counter 1" 1 "$(scount)"
echo "// d" >> "$R/harness/a.js"; echo 9 > "$SB/exit"; gr
t "CB-7 failure exit 5" 5 "$RC"; tm "CB-7 failure line" "^graph-refresh: graphify failed \(harness, exit 9\)$" "$ERR"
rm "$SB/exit"; gr; t "CB-7 retry after failure runs again" 3 "$(scount)" ; tm "CB-7 retry updates" "updated" "$OUT"
echo "// e" >> "$R/harness/a.js"; touch "$SB/hang"
( cd "$R" && env HOME="$HOMEX" GRAPHIFY_BIN="$STUB" GRAPH_REFRESH_TIMEOUT=2 $NOSB sh harness/bin/graph-refresh.sh ) >"$T/out" 2>"$T/err"; RC=$?
t "CB-7 timeout exit 5" 5 "$RC"; tm "CB-7 timeout line" "^graph-refresh: graphify timed out \(harness, 300s\)$" "$(cat "$T/err")"
t "CB-7 lock released after timeout" 0 "$([ -d "$R/graphify-out/.refresh.lock" ] && echo 1 || echo 0)"
rm "$SB/hang"; g0=$(cat "$R/harness/graphify-out/graph.json"); touch "$SB/elsewhere"; echo "// f" >> "$R/harness/a.js"; gr
t "CB-7 output elsewhere: exit 5" 5 "$RC"; rm "$SB/elsewhere"

# ---- CB-8 hook mode ----
stub_reset; mkrepo; rm -f "$HOMEX/.local/bin/graphify"; cp "$STUB" "$HOMEX/.local/bin/graphify"
# the stub finds its knobs next to itself, so use a copy dir as HOME stub dir
HS="$HOMEX/.local/bin"; SBK="$SB"; SB="$HS"; STUBK="$STUB"; STUB="$HS/graphify"
echo "// h" >> "$R/harness/a.js"; echo "$T/go" > "$SB/wait"
s0=$(now); OUTH=$( cd "$R" && env HOME="$HOMEX" sh harness/bin/graph-refresh.sh --hook 2>&1 ); e0=$(now)
BOUND=10; [ "${GRAPH_REFRESH_STRICT:-0}" = 1 ] && BOUND=1
t "CB-8 hook returns fast, silent" "" "$OUTH"; t "CB-8 hook return within bound" 1 "$([ $((e0-s0)) -le $BOUND ] && echo 1 || echo 0)"
if [ "$IS_DARWIN" = 1 ]; then
poll '[ "$(cat "$HS/count" 2>/dev/null || echo 0)" = 1 ]'; touch "$T/go"
poll 'grep -q "updated" "$R/graphify-out/refresh.log"'
tm "CB-8 log line format" "^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9:]{8}Z graph-refresh: updated [0-9]+ files in [0-9]+s \(graphify 0\.9\.54\)$" "$(tail -1 "$R/graphify-out/refresh.log")"
t "CB-8 log has one line, no stub output" 1 "$(wc -l < "$R/graphify-out/refresh.log" | tr -d ' ')"
rm -f "$HS/wait"; i=0; while [ $i -lt 250 ]; do ( cd "$R" && env HOME="$HOMEX" sh harness/bin/graph-refresh.sh --hook-run ) >/dev/null 2>&1; i=$((i+1)); done
t "CB-8 250 runs keep log at 200 lines" 200 "$(wc -l < "$R/graphify-out/refresh.log" | tr -d ' ')"
echo 3 > "$HS/exit"; echo "// i" >> "$R/harness/a.js"; ( cd "$R" && env HOME="$HOMEX" sh harness/bin/graph-refresh.sh --hook ) >/dev/null 2>&1; t "CB-8 failing stub: hook exit 0" 0 $?
poll 'grep -q "graphify failed" "$R/graphify-out/refresh.log"'; t "CB-8 failure logged" 1 "$(grep -c 'graphify failed' "$R/graphify-out/refresh.log")"
else
  echo "SKIP (linux): CB-8 hook log lines, 200-line cap, failure line: hook mode needs sandbox-exec (macOS-only) and refuses to run graphify unconfined"
  touch "$T/go"; sleep 2
  t "CB-8 linux: hook refuses unconfined, graphify not called" 0 "$(cat "$HS/count" 2>/dev/null || echo 0)"
  rm -f "$HS/wait"; echo 3 > "$HS/exit"; echo "// i" >> "$R/harness/a.js"; ( cd "$R" && env HOME="$HOMEX" sh harness/bin/graph-refresh.sh --hook ) >/dev/null 2>&1; t "CB-8 failing stub: hook exit 0" 0 $?
  sleep 2; t "CB-8 linux: graphify still not called" 0 "$(cat "$HS/count" 2>/dev/null || echo 0)"
  mkdir -p "$R/graphify-out"; rm -f "$R/graphify-out/refresh.log"; ( cd "$R" && env HOME="$HOMEX" sh harness/bin/graph-refresh.sh --hook-run ) >/dev/null 2>&1
  tm "CB-8 linux: hook-run logged the sandbox refusal" "graph-refresh: sandbox-exec unavailable; refusing to run graphify unconfined" "$(cat "$R/graphify-out/refresh.log" 2>/dev/null)"
  t "CB-8 linux: refusal run did not call graphify" 0 "$(cat "$HS/count" 2>/dev/null || echo 0)"
fi
rm -f "$HS/exit"
SB="$SBK"; STUB="$STUBK"

# ---- CB-9 single flight ----
stub_reset; mkrepo; echo "// j" >> "$R/harness/a.js"; echo "$T/go9" > "$SB/wait"
( cd "$R" && env HOME="$HOMEX" GRAPHIFY_BIN="$STUB" $NOSB sh harness/bin/graph-refresh.sh >"$T/o1" 2>&1 ) & P1=$!; echo $P1 >> "$T/pids"
poll '[ "$(scount)" = 1 ]'
gr; tm "CB-9 second run busy" "^graph-refresh: busy$" "$OUT"; t "CB-9 busy exit 0" 0 "$RC"
echo "// k" >> "$R/harness/a.js"; touch "$T/go9"; wait $P1
t "CB-9 holder reran once (pending)" 2 "$(scount)"
# TERM releases the lock
stub_reset; echo "// l" >> "$R/harness/a.js"; echo "$T/never" > "$SB/wait"
( cd "$R" && exec env HOME="$HOMEX" GRAPHIFY_BIN="$STUB" $NOSB sh harness/bin/graph-refresh.sh >/dev/null 2>&1 ) & P2=$!; echo $P2 >> "$T/pids"
poll '[ "$(scount)" = 1 ]'; kill -TERM $P2; wait $P2 2>/dev/null
t "CB-9 TERM releases the lock" 0 "$([ -d "$R/graphify-out/.refresh.lock" ] && echo 1 || echo 0)"
# stale lock takeover
stub_reset; mkdir -p "$R/graphify-out/.refresh.lock"; echo 99999999 > "$R/graphify-out/.refresh.lock/pid"; touch -t 202001010000 "$R/graphify-out/.refresh.lock"
echo "// m" >> "$R/harness/a.js"; gr; t "CB-9 old lock + dead pid taken over" 1 "$(scount)"
mkdir -p "$R/graphify-out/.refresh.lock"; echo $$ > "$R/graphify-out/.refresh.lock/pid"; touch -t 202001010000 "$R/graphify-out/.refresh.lock"
echo "// n" >> "$R/harness/a.js"; gr; tm "CB-9 old lock + live pid not taken" "busy" "$OUT"
rm -rf "$R/graphify-out/.refresh.lock" "$R/graphify-out/.refresh.pending"
rm -rf "$R/graphify-out"; mkdir -p "$T/elsewhere"; ln -s "$T/elsewhere" "$R/graphify-out"; gr
t "CB-9 graphify-out symlink: exit 7" 7 "$RC"; t "CB-9 nothing written through symlink" 0 "$(ls -A "$T/elsewhere" | wc -l | tr -d ' ')"; rm "$R/graphify-out"

# ---- CB-12 ignore rule ----
stub_reset; mkrepo; : > "$R/.gitignore"; ( cd "$R" && git add -A && git commit -qm x ) >/dev/null 2>&1
gr; t "CB-12 no ignore rule: exit 7" 7 "$RC"; t "CB-12 no ignore rule: not called" 0 "$(scount)"
printf 'graphify-out/\n' > "$R/.gitignore"; gr; t "CB-12 with rule ok" 0 "$RC"
t "CB-12 porcelain lists nothing under graphify-out" 0 "$(cd "$R" && git status --porcelain | grep -c graphify-out)"

# ---- CB-10 install / uninstall / status ----
inst() { cf=INSTALL; [ "$1" = --uninstall-hooks ] && cf=UNINSTALL; ( cd "$R" && printf '%s\n' "${CONF:-$cf}" | env COMPANY_TEST_MODE="${CTM-1}" HOME="$HOMEX" $NOSB sh harness/bin/graph-refresh.sh "$@" ) >"$T/out" 2>"$T/err"; RC=$?; OUT=$(cat "$T/out"); ERR=$(cat "$T/err"); }
stub_reset; mkrepo; GH="$R/.git/hooks"
CTM= inst --install-hooks; t "CB-10 no test seam, not a tty: exit 6" 6 "$RC"; unset CTM
CONF=nope inst --install-hooks; t "CB-10 wrong confirmation: exit 6" 6 "$RC"; unset CONF
t "CB-10 nothing installed yet" 0 "$(ls "$GH" | grep -vc sample)"
inst --install-hooks; t "CB-10 install ok" 0 "$RC"
t "CB-10 two hook files executable" 2 "$(n=0; for h in post-commit post-merge; do [ -x "$GH/$h" ] && n=$((n+1)); done; echo $n)"
t "CB-10 one block each" 2 "$(cat "$GH/post-commit" "$GH/post-merge" | grep -c '^# >>> graph-refresh (spec 0015)$')"
t "CB-10 shebang" '#!/bin/sh' "$(head -1 "$GH/post-commit")"
cp "$GH/post-commit" "$T/pc1"; inst --install-hooks; t "CB-10 idempotent" 0 "$(cmp -s "$GH/post-commit" "$T/pc1" && echo 0 || echo 1)"
t "CB-10 still one block" 1 "$(grep -c '^# >>> graph-refresh' "$GH/post-merge")"
if [ "$IS_DARWIN" = 1 ]; then
# real commit and merge each add one log line
echo "// c1" >> "$R/harness/a.js"; ( cd "$R" && git add -A && env HOME="$HOMEX" git commit -qm c1 ) >/dev/null 2>&1
poll '[ -s "$R/graphify-out/refresh.log" ]'; sleep 1
l1=$(wc -l < "$R/graphify-out/refresh.log" | tr -d ' ')
t "CB-10 commit added a log line" 1 "$([ "$l1" -ge 1 ] && echo 1 || echo 0)"
( cd "$R" && git switch -qc side && echo "// m1" >> harness/b.sh && git commit -qam side && git switch -q - && git merge -q --no-ff side -m merge ) >/dev/null 2>&1
poll '[ "$(wc -l < "$R/graphify-out/refresh.log" | tr -d " ")" -gt "'"$l1"'" ]'; t "CB-10 merge added a log line" 1 "$([ "$(wc -l < "$R/graphify-out/refresh.log" | tr -d ' ')" -gt "$l1" ] && echo 1 || echo 0)"
else
  echo "SKIP (linux): CB-10 commit/merge log lines: hook-run needs sandbox-exec (macOS-only)"
  echo "// c1" >> "$R/harness/a.js"; ( cd "$R" && git add -A && env HOME="$HOMEX" git commit -qm c1 ); t "CB-10 linux: commit succeeds with hook installed" 0 $?
  ( cd "$R" && git switch -qc side && echo "// m1" >> harness/b.sh && git commit -qam side && git switch -q - && git merge -q --no-ff side -m merge ); t "CB-10 linux: merge succeeds with hook installed" 0 $?
  sleep 2; t "CB-10 linux: graphify not called by hooks" 0 "$(cat "$HS/count" 2>/dev/null || echo 0)"
  mkdir -p "$R/graphify-out"; rm -f "$R/graphify-out/refresh.log"; ( cd "$R" && env HOME="$HOMEX" sh harness/bin/graph-refresh.sh --hook-run ) >/dev/null 2>&1
  tm "CB-10 linux: hook-run logged the sandbox refusal" "graph-refresh: sandbox-exec unavailable; refusing to run graphify unconfined" "$(cat "$R/graphify-out/refresh.log" 2>/dev/null)"
fi
# status
gr --status; for k in "graphify:" "scope: harness" "included:" "excluded:" "post-commit: installed" "post-merge: installed" "hashes match" "graph: "; do tm "CB-10 status has '$k'" "$k" "$OUT"; done
( cd "$R" && env HOME="$HOMEX" GRAPHIFY_BIN="$STUB" $NOSB sh harness/bin/graph-refresh.sh --status ) >"$T/out" 2>&1; echo "// s" >> "$R/harness/a.js"
if [ "$IS_DARWIN" = 1 ]; then
gr --status; tm "CB-10 status stale after edit" "graph: stale \(included files changed since the last successful run\)" "$OUT"
else
echo "SKIP (linux): CB-10 status stale after edit: needs a prior successful run (stamp), which needs sandbox-exec"
gr --status; tm "CB-10 linux: status says never built (no stamp, no run)" "^graph: never built$" "$OUT"
fi
# uninstall
inst --uninstall-hooks; t "CB-10 uninstall ok" 0 "$RC"; t "CB-10 own-only files deleted" 0 "$(ls "$GH" | grep -vc sample)"
# guarded installs
stub_reset; mkrepo; GH="$R/.git/hooks"; printf '#!/bin/sh\necho mine\n' > "$GH/post-commit"; chmod +x "$GH/post-commit"; cp "$GH/post-commit" "$T/foreign"
inst --install-hooks; t "CB-10 foreign hook: exit 6" 6 "$RC"; t "CB-10 foreign hook unchanged" 0 "$(cmp -s "$GH/post-commit" "$T/foreign" && echo 0 || echo 1)"
t "CB-10 foreign: second hook not installed (all-or-nothing)" 0 "$([ -e "$GH/post-merge" ] && echo 1 || echo 0)"
tm "CB-10 foreign: prints lines to add" "graph-refresh \(spec 0015\)" "$OUT$ERR"
printf 'echo noshebang\n' > "$GH/post-commit"; cp "$GH/post-commit" "$T/foreign2"; inst --install-hooks; t "CB-10 no shebang: exit 6" 6 "$RC"; t "CB-10 no shebang unchanged" 0 "$(cmp -s "$GH/post-commit" "$T/foreign2" && echo 0 || echo 1)"
# hand-added block in a foreign hook: uninstall restores byte for byte
printf '#!/bin/sh\necho mine\n' > "$GH/post-commit"; cp "$GH/post-commit" "$T/orig"
stub_reset; mkrepo2=1; mkrepo; GH2="$R/.git/hooks"; inst --install-hooks; sed -n '/^# >>> graph-refresh/,/^# <<< graph-refresh/p' "$GH2/post-commit" > "$T/blk"
cp "$T/orig" "$GH2/post-commit"; cat "$T/blk" >> "$GH2/post-commit"; rm -f "$GH2/post-merge"
inst --uninstall-hooks; t "CB-10 uninstall of foreign+block ok" 0 "$RC"; t "CB-10 foreign restored byte for byte" 0 "$(cmp -s "$GH2/post-commit" "$T/orig" && echo 0 || echo 1)"
# one marker only
printf '#!/bin/sh\n# >>> graph-refresh (spec 0015)\necho x\n' > "$GH2/post-commit"; cp "$GH2/post-commit" "$T/onem"
inst --uninstall-hooks; t "CB-10 single marker: exit 6" 6 "$RC"; t "CB-10 single marker unchanged" 0 "$(cmp -s "$GH2/post-commit" "$T/onem" && echo 0 || echo 1)"
# core.hooksPath, symlinked dir, symlinked file, script path with space
stub_reset; mkrepo; ( cd "$R" && git config core.hooksPath .githooks ); inst --install-hooks; t "CB-10 core.hooksPath: exit 6" 6 "$RC"
stub_reset; mkrepo; mv "$R/.git/hooks" "$T/realhooks"; ln -s "$T/realhooks" "$R/.git/hooks"; inst --install-hooks; t "CB-10 symlinked hooks dir: exit 6" 6 "$RC"
stub_reset; mkrepo; ln -s "$T/elsewhere" "$R/.git/hooks/post-commit"; inst --install-hooks; t "CB-10 symlinked hook file: exit 6" 6 "$RC"; rm -f "$R/.git/hooks/post-commit"
SP="$T/sp ace"; mkdir -p "$SP"; cp -R "$R" "$SP/r"; rm -f "$SP/r/.git/hooks/post-commit"
( cd "$SP/r" && printf 'INSTALL\n' | env COMPANY_TEST_MODE=1 HOME="$HOMEX" $NOSB sh harness/bin/graph-refresh.sh --install-hooks ) >/dev/null 2>&1; t "CB-10 script path with space: exit 6" 6 $?
# rollback on injected failure of the second hook
stub_reset; mkrepo; GH="$R/.git/hooks"
( cd "$R" && printf 'INSTALL\n' | env COMPANY_TEST_MODE=1 GRAPH_REFRESH_FAIL_HOOK=post-merge HOME="$HOMEX" $NOSB sh harness/bin/graph-refresh.sh --install-hooks ) >/dev/null 2>&1; t "CB-10 injected failure: nonzero" 1 "$([ $? -ne 0 ] && echo 1 || echo 0)"
t "CB-10 injected failure: first hook rolled back" 0 "$(ls "$GH" | grep -vc sample)"

# ---- CB-11 hook trust ----
stub_reset; mkrepo; GH="$R/.git/hooks"; inst --install-hooks
echo "# changed" >> "$R/harness/bin/graph-refresh.sh"
( cd "$R" && env HOME="$HOMEX" git commit -qam "edit script" --allow-empty ) >/dev/null 2>&1
t "CB-11 script edit: committed" 0 $?
poll 'grep -q refused "$R/graphify-out/refresh.log"' || { mkdir -p "$R/graphify-out"; ( cd "$R" && echo "// z" >> harness/a.js && git commit -qam z ) >/dev/null 2>&1; poll 'grep -q refused "$R/graphify-out/refresh.log"'; }
tm "CB-11 refused line logged" "graph-refresh: refused: script or paths file changed since install; run --install-hooks to re-approve" "$(cat "$R/graphify-out/refresh.log" 2>/dev/null)"
inst --install-hooks; : > "$R/graphify-out/refresh.log"; printf 'harness\n# edited\n' > "$R/harness/graph-paths.txt"
( cd "$R" && git commit -qam "edit paths" ) >/dev/null 2>&1; poll 'grep -q refused "$R/graphify-out/refresh.log"'
tm "CB-11 paths file edit refused" "refused" "$(cat "$R/graphify-out/refresh.log")"
t "CB-11 counter stayed 0" 0 "$(scount)"
inst --install-hooks; : > "$R/graphify-out/refresh.log"; rm "$R/harness/bin/graph-refresh.sh"
( cd "$R" && git commit -qam "rm script" ) >/dev/null 2>&1; t "CB-11 script deleted: commit succeeds" 0 $?
t "CB-11 script deleted: silent" 0 "$(wc -c < "$R/graphify-out/refresh.log" | tr -d ' ')"

# ---- CB-13 time budget (stub, no change) ----
stub_reset; mkrepo; gr
s0=$(now); gr; e0=$(now); LIM=10; [ "${GRAPH_REFRESH_STRICT:-0}" = 1 ] && LIM=2
t "CB-13 no-change run within $LIM s" 1 "$([ $((e0-s0)) -le $LIM ] && echo 1 || echo 0)"

# ---- CB-14 docs ----
t "CB-14 skill mentions the script" 1 "$([ "$(grep -c 'graph-refresh' "$REPO_SRC/.claude/skills/graph-usage/SKILL.md")" -ge 1 ] && echo 1 || echo 0)"
t "CB-14 README mentions install" 1 "$([ "$(grep -c 'graph-refresh' "$HERE/README.md")" -ge 1 ] && echo 1 || echo 0)"

# ---- real tool section ----
if [ "${GRAPH_REFRESH_REAL:-0}" = 1 ]; then
  RG=""; for c in "$HOME/.local/bin/graphify" /opt/homebrew/bin/graphify /usr/local/bin/graphify; do [ -x "$c" ] && RG=$c && break; done
  [ -z "$RG" ] && RG=$(command -v graphify 2>/dev/null)
  if [ -z "$RG" ]; then echo "toolchain not installed"; exit 1; fi
  echo "---- real section ($RG) ----"
  snap() { ( cd "$REPO_SRC" && git status --porcelain; ls -l .git/hooks 2>/dev/null; ls -ld "$HOME/.claude" 2>/dev/null ) | shasum -a 256; }
  SNAP0=$(snap)
  RR="$T/real"; mkdir -p "$RR"; git -C "$REPO_SRC" ls-files harness | while IFS= read -r f; do [ -f "$REPO_SRC/$f" ] && { mkdir -p "$RR/$(dirname "$f")"; cp "$REPO_SRC/$f" "$RR/$f"; }; done
  cp "$SCRIPT_SRC" "$RR/harness/bin/graph-refresh.sh"; printf 'graphify-out/\n' > "$RR/.gitignore"
  printf 'harness\n' > "$RR/harness/graph-paths.txt"
  H="$RR/harness"; mkdir -p "$H/keys"; echo REAL_SENTINEL > "$H/.env"; echo REAL_SENTINEL > "$H/keys/x.pem"; echo REAL_SENTINEL > "$H/secrets.local.yml"
  echo "# REAL_SENTINEL heading" > "$H/sentinel.md"; echo REAL_SENTINEL > "$T/outside2"; ln -s "$T/outside2" "$H/lnk.js"
  ( cd "$RR" && git init -q . && git config user.email t@t && git config user.name t && git add -A && git commit -qm init ) >/dev/null 2>&1
  mkdir -p "$T/rc"; for c in curl claude wget; do printf '#!/bin/sh\ntouch "%s/rc/%s.fired"\n' "$T" "$c" > "$T/rc/$c"; chmod +x "$T/rc/$c"; done
  rr() { ( cd "$RR" && env PATH="$T/rc:$PATH" "$@" sh harness/bin/graph-refresh.sh $RARGS ) >"$T/out" 2>"$T/err"; RC=$?; OUT=$(cat "$T/out"); ERR=$(cat "$T/err"); }
  RARGS=""; s0=$(now); rr env -u ANTHROPIC_API_KEY -u OPENAI_API_KEY HOME="$HOME"; e0=$(now)
  t "REAL first run ok" 0 "$RC"; echo "      real full update: $((e0-s0)) s; $OUT $ERR"
  t "REAL full update within 120 s" 1 "$([ $((e0-s0)) -le 120 ] && echo 1 || echo 0)"
  G="$RR/harness/graphify-out/graph.json"; t "REAL graph published" 1 "$([ -s "$G" ] && echo 1 || echo 0)"
  t "REAL no sentinel, secret names or outside link in output" 0 "$(grep -rl -e REAL_SENTINEL "$RR/harness/graphify-out" | wc -l | tr -d ' ')"
  t "REAL no secret file names in graph" 0 "$(grep -cE '\.env|x\.pem|secrets\.local|lnk\.js|sentinel\.md' "$G")"
  s0=$(now); rr env HOME="$HOME"; e0=$(now); echo "      real no-change run: $((e0-s0)) s (recorded, not gated)"
  tm "REAL second run up to date" "up to date" "$OUT"
  g1=$(shasum -a 256 "$G" | cut -d' ' -f1)
  echo "// r" >> "$H/a.js" 2>/dev/null || echo "// r" >> "$H/guard.js"
  rr env ANTHROPIC_API_KEY=garbage OPENAI_API_KEY=garbage HOME="$HOME"; t "REAL keys set to garbage: ok" 0 "$RC"
  t "REAL canary silent" 0 "$(ls "$T/rc" | grep -c fired)"
  qn=$( cd "$RR" && "$RG" query "approval" --graph harness/graphify-out/graph.json 2>&1 | grep -c '^NODE' )
  t "REAL graphify query finds harness nodes" 1 "$([ "$qn" -ge 1 ] && echo 1 || echo 0)"
  t "REAL porcelain clean of graphify-out" 0 "$(cd "$RR" && git status --porcelain | grep -c graphify-out)"
  t "REAL side effects: status, .git/hooks listing, ~/.claude unchanged" "$SNAP0" "$(snap)"
  t "REAL graph is git-ignored" 0 "$(cd "$RR" && git check-ignore -q harness/graphify-out/graph.json; echo $?)"
fi

echo; if [ "$fail" -eq 0 ]; then echo "GRAPH REFRESH TESTS GREEN: $pass passed, 0 failed"; else echo "GRAPH REFRESH TESTS FAILED: $pass passed, $fail failed"; fi
[ "$fail" -eq 0 ]
