#!/bin/sh
# harness/bin/graph-refresh.sh (spec 0015): keep the graphify code graph current.
# One fixed AST-only call, zero LLM tokens, no network (sandboxed), one scoped directory.
#   graph-refresh.sh [path]        manual run (path replaces harness/graph-paths.txt)
#   graph-refresh.sh --hook        called by git post-commit/post-merge: detaches, exit 0
#   graph-refresh.sh --status | --install-hooks | --uninstall-hooks   (CEO terminal)
set -u
PINNED=0.9.54
GO=graphify-out                      # state dir at the repo root; the one output-location variable
TIMEOUT_S=300
SBXPROF='(version 1)(allow default)(deny network*)'
SBX=none
MARK1='# >>> graph-refresh (spec 0015)'
MARK2='# <<< graph-refresh (spec 0015)'
case $0 in */*) _d=${0%/*}; _b=${0##*/} ;; *) _d=.; _b=$0 ;; esac
SELF_DIR=$(CDPATH= cd -- "$_d" && pwd -P)
SELF="$SELF_DIR/$_b"
PATHS_FILE="$SELF_DIR/../graph-paths.txt"
NL='
'

MODE=manual; ARG1=""; HAVE_ARG=0
[ "$#" -ge 1 ] && HAVE_ARG=1
case "${1:-}" in
  --hook)       MODE=hook ;;
  --hook-run)   MODE=hookrun ;;
  --status|--install-hooks|--uninstall-hooks) MODE=${1#--} ;;
  *)            ARG1="${1:-}" ;;
esac

# ---- output helpers: in hookrun mode every line goes to the log, nothing to a terminal ----
LOCKED=0; PENDING_ROUNDS=0
utc() { date -u +%Y-%m-%dT%H:%M:%SZ; }
log_line() {
  [ -d "$REPO/$GO" ] && [ ! -L "$REPO/$GO" ] || return 0
  printf '%s %s\n' "$(utc)" "$1" >> "$REPO/$GO/refresh.log"
}
say() { if [ "$MODE" = hookrun ]; then log_line "$1"; else printf '%s\n' "$1"; fi; }
warn() { if [ "$MODE" = hookrun ]; then log_line "$1"; else printf '%s\n' "$1" >&2; fi; }
die() { c=$1; shift; warn "$*"; [ "$MODE" = hookrun ] && exit 0; exit "$c"; }

# ---- hook mode: detach at once, git never waits ----
if [ "$MODE" = hook ]; then
  ( sh "$SELF" --hook-run </dev/null >/dev/null 2>&1 & )
  exit 0
fi

REPO=""
find_repo() {
  for v in $(git rev-parse --local-env-vars 2>/dev/null); do unset "$v"; done
  REPO=$(git rev-parse --show-toplevel 2>/dev/null) || { die 4 "graph-refresh: not inside a git repository"; }
  REPO=$(CDPATH= cd -- "$REPO" && pwd -P) || exit 4
  cd "$REPO" || exit 4
}

# ---- hook-mode environment: fixed PATH, no overrides ----
if [ "$MODE" = hookrun ]; then
  PATH="/usr/bin:/bin:/usr/local/bin:/opt/homebrew/bin:$HOME/.local/bin"; export PATH
  unset GRAPHIFY_BIN GRAPHIFY_ALLOW_VERSION GRAPH_REFRESH_ALLOW_NO_SANDBOX GRAPH_REFRESH_TIMEOUT
  ARG1=""
  find_repo
fi
[ "$MODE" = manual ] || [ "$MODE" = hookrun ] || ARG1=""

# ---- helper program (perl is on macOS and on the CI runner) ----
PL=""
load_pl() {
PL=$(cat <<'PERLEOF'
use strict; use warnings; use Digest::SHA; use File::Copy (); use File::Path ();
my ($m, @a) = @ARGV;
sub readlist { my ($f) = @_; open(my $h, '<', $f) or die; local $/ = "\0"; my @l = <$h>; chomp @l; close $h; return @l; }
if ($m eq 'list') {          # list <outfile> ; stdin = NUL paths ; prints "included excluded skipped"
  my ($out) = @a; local $/ = "\0"; my %seen; my @inc; my ($ex, $sk) = (0, 0);
  my $cls = qr{(^|/)(\.env[^/]*|secrets\.[^/]*|[^/]*\.(pem|key|p12|pfx)|credentials[^/]*|\.npmrc|\.netrc|id_rsa[^/]*|id_ed25519[^/]*)$|(^|/)keys/}; #lit
  my $code = qr/\.(js|mjs|cjs|ts|tsx|jsx|sh|bash|zsh|py|cs|go|java|kt|rb|php|swift|dart|rs|c|h|cpp|cc|hpp|lua)$/;
  while (my $p = <STDIN>) {
    chomp $p; next if $p eq '' || $seen{$p}++;
    next unless -e $p || -l $p;
    if ($p =~ $cls || -l $p || !-f $p) { $ex++; next; }
    if ($p !~ $code) { $sk++; next; }
    push @inc, $p;
  }
  @inc = sort @inc;
  open(my $o, '>', $out) or die; binmode $o; print $o map { "$_\0" } @inc; close $o;
  print scalar(@inc), " $ex $sk\n";
} elsif ($m eq 'fp') {       # fp <version> <listfile>
  my $d = Digest::SHA->new(256); $d->add("v:$a[0]\0");
  for my $p (readlist($a[1])) { open(my $h, '<:raw', $p) or next; local $/; my $c = <$h>; close $h; $c = '' unless defined $c; $d->add($p, "\0", length($c), "\0", $c); }
  print $d->hexdigest, "\n";
} elsif ($m eq 'stage') {    # stage <listfile> <destdir>
  my ($lf, $dst) = @a;
  for my $p (readlist($lf)) {
    my $to = "$dst/$p"; (my $dir = $to) =~ s{/[^/]*$}{};
    File::Path::make_path($dir); File::Copy::copy($p, $to) or die "copy failed";
  }
} elsif ($m eq 'run') {      # run <seconds> cmd... ; kills the whole group on expiry (exit 124)
  my $secs = shift @a; my $pid = fork(); die unless defined $pid;
  if (!$pid) { setpgrp(0, 0); exec @a; exit 127; }
  my $stop = sub { my $c = shift; kill 'TERM', -$pid; select(undef, undef, undef, 1); kill 'KILL', -$pid; exit $c; };
  $SIG{ALRM} = sub { $stop->(124) }; $SIG{TERM} = $SIG{INT} = $SIG{HUP} = sub { $stop->(143) };
  alarm $secs; waitpid($pid, 0); my $s = $?; exit($s & 127 ? 128 + ($s & 127) : $s >> 8);
} elsif ($m eq 'real') {
  use Cwd (); print Cwd::realpath($a[0]) // '', "\n";
}
PERLEOF
)
}
pl() { [ -n "$PL" ] || load_pl; perl -e "$PL" -- "$@"; }

# ---- CB-1: locate graphify ----
GBIN=""
locate_graphify() {
  cand=""
  if [ "$MODE" = manual ] && [ -n "${GRAPHIFY_BIN:-}" ] && [ -f "$GRAPHIFY_BIN" ] && [ -x "$GRAPHIFY_BIN" ]; then cand=$GRAPHIFY_BIN; fi
  [ -n "$cand" ] || cand=$(command -v graphify 2>/dev/null || true)
  if [ -z "$cand" ] || [ ! -x "$cand" ]; then
    cand=""
    for c in "$HOME/.local/bin/graphify" "$HOME/.local/share/uv/tools/graphifyy/bin/graphify" "$HOME/.local/pipx/venvs/graphifyy/bin/graphify" /opt/homebrew/bin/graphify /usr/local/bin/graphify; do
      [ -f "$c" ] && [ -x "$c" ] && { cand=$c; break; }
    done
  fi
  [ -n "$cand" ] || return 1
  GBIN=$cand
}

sandbox_ok() {
  if [ "$(uname)" != Darwin ]; then
    [ "$MODE" = manual ] && [ "${GRAPH_REFRESH_ALLOW_NO_SANDBOX:-}" = 1 ] && { SBX=none; return 0; }
    return 1
  fi
  SBX=$(command -v sandbox-exec 2>/dev/null) || return 1
  "$SBX" -p "$SBXPROF" /usr/bin/true >/dev/null 2>&1 || return 1
  return 0
}

# gcall <seconds> <args...>: one confined graphify call (clean env, no network, new process group)
gcall() {
  secs=$1; shift
  if [ "$SBX" = none ]; then
    env -i PATH="$PATH" HOME="$HOME" LANG="${LANG:-C}" LC_ALL="${LC_ALL:-C}" TMPDIR="${TMPDIR:-/tmp}" "$GBIN" "$@" </dev/null
  else
    env -i PATH="$PATH" HOME="$HOME" LANG="${LANG:-C}" LC_ALL="${LC_ALL:-C}" TMPDIR="${TMPDIR:-/tmp}" "$SBX" -p "$SBXPROF" "$GBIN" "$@" </dev/null
  fi
}

gversion() {
  vout=$(gcall 0 --version 2>/dev/null | head -n 1)
  GVER=""
  for tok in $vout; do case $tok in *[!0-9.]*|.*|*.|"") ;; *) GVER=$tok ;; esac; done
}

# ---- CB-4: one path, parsed strictly ----
SCOPE=""
read_scope() {
  p=""
  if [ "$MODE" = manual ] && [ "$HAVE_ARG" = 1 ]; then p=$ARG1
  else
    if [ -L "$PATHS_FILE" ] || [ ! -f "$PATHS_FILE" ] || [ ! -r "$PATHS_FILE" ]; then die 4 "graph-refresh: path file missing, unreadable or a symlink: harness/graph-paths.txt"; fi
    lines=$(tr -d '\r' < "$PATHS_FILE" | sed -e 's/^[[:space:]]*//' -e 's/[[:space:]]*$//' | grep -v '^#' | grep -v '^$')
    n=$(printf '%s\n' "$lines" | grep -c .)
    [ "$n" = 1 ] || die 4 "graph-refresh: harness/graph-paths.txt must hold exactly one path line (found $n)"
    p=$lines
  fi
  validate_scope "$p"
  SCOPE=$p
}
validate_scope() {
  p=$1
  case $p in ""|.|/*|*..*|.git|.git/*|approvals|approvals/*|.claude|.claude/*|.company|.company/*|.env*|*/.env*|./*|*/|-*) die 4 "graph-refresh: refused path '$p'" ;; esac #lit
  case $p in *[!A-Za-z0-9._/-]*) die 4 "graph-refresh: path has a character outside [A-Za-z0-9._/-]" ;; esac
  [ -d "$REPO/$p" ] || die 4 "graph-refresh: path is not a directory: $p"
  q=$p; while :; do [ -L "$REPO/$q" ] && die 4 "graph-refresh: path or a parent is a symlink: $p"; case $q in */*) q=${q%/*} ;; *) break ;; esac; done
  rp=$(CDPATH= cd -- "$REPO/$p" && pwd -P) || die 4 "graph-refresh: cannot enter $p"
  case $rp in "$REPO"/*) ;; *) die 4 "graph-refresh: path resolves outside the repo" ;; esac
}

# ---- included set, fingerprint ----
LIST=""; N_INC=0; N_EX=0; N_SK=0
build_list() {
  LIST="$REPO/$GO/.list.$$"
  cnt=$(git ls-files -z --cached --others --exclude-standard -- "$SCOPE/" | pl list "$LIST") || return 1
  set -- $cnt; N_INC=$1; N_EX=$2; N_SK=$3
}
fingerprint() { pl fp "$GVER" "$LIST"; }
graph_file() { printf '%s/%s/%s/graph.json' "$REPO" "$SCOPE" "$GO"; }

# ---- CB-12 ignore rule ----
check_ignored() {
  for f in "$GO/graph.json" "$SCOPE/$GO/graph.json" "$GO/stage/x"; do
    git check-ignore -q -- "$f" || return 1
  done
}

# ---- lock (CB-9) ----
LOCK="" ; PEND=""
release() { [ "$LOCKED" = 1 ] && { rotate_log; rm -rf "$LOCK"; LOCKED=0; }; }
rotate_log() {
  L="$REPO/$GO/refresh.log"; [ -f "$L" ] || return 0
  [ "$(wc -l < "$L" | tr -d ' ')" -gt 200 ] || return 0
  tmpf=$(mktemp "$REPO/$GO/.log.XXXXXX") && tail -n 200 "$L" > "$tmpf" && mv "$tmpf" "$L"
}
acquire() {
  if mkdir "$LOCK" 2>/dev/null; then echo $$ > "$LOCK/pid"; LOCKED=1; return 0; fi
  # stale only if older than 10 minutes and the pid is dead; take over by atomic rename
  if [ -n "$(find "$LOCK" -maxdepth 0 -mmin +10 2>/dev/null)" ]; then
    op=$(cat "$LOCK/pid" 2>/dev/null || echo 0)
    if ! kill -0 "$op" 2>/dev/null; then
      old="$LOCK.stale.$$"
      if mv "$LOCK" "$old" 2>/dev/null; then
        rm -rf "$old"
        if mkdir "$LOCK" 2>/dev/null; then echo $$ > "$LOCK/pid"; LOCKED=1; return 0; fi
      fi
    fi
  fi
  return 1
}

# ---- one refresh round: skip, or stage + update + publish + stamp ----
GPID=""
round() {
  build_list || { warn "graph-refresh: cannot list files"; return 5; }
  fp=$(fingerprint) || { warn "graph-refresh: cannot fingerprint"; return 5; }
  stamp="$REPO/$GO/.stamp"
  if [ -f "$stamp" ] && [ "$(cat "$stamp")" = "$fp" ] && [ -f "$(graph_file)" ]; then
    say "graph-refresh: up to date ($N_INC files)"; rm -f "$LIST"; return 0
  fi
  t0=$(date +%s)
  rm -rf "$REPO/$GO/stage"; mkdir -p "$REPO/$GO/stage/$SCOPE"
  ( cd "$REPO" && pl stage "$LIST" "$REPO/$GO/stage" ) || { warn "graph-refresh: staging failed"; rm -f "$LIST"; return 5; }
  rm -f "$LIST"
  secs=$TIMEOUT_S; [ "$MODE" = manual ] && [ -n "${GRAPH_REFRESH_TIMEOUT:-}" ] && secs=$GRAPH_REFRESH_TIMEOUT
  if [ "$SBX" = none ]; then
    ( cd "$REPO/$GO/stage" && exec perl -e "$PL" -- run "$secs" env -i PATH="$PATH" HOME="$HOME" LANG="${LANG:-C}" LC_ALL="${LC_ALL:-C}" TMPDIR="${TMPDIR:-/tmp}" "$GBIN" update --no-cluster "$SCOPE" </dev/null >/dev/null 2>&1 ) &
  else
    ( cd "$REPO/$GO/stage" && exec perl -e "$PL" -- run "$secs" env -i PATH="$PATH" HOME="$HOME" LANG="${LANG:-C}" LC_ALL="${LC_ALL:-C}" TMPDIR="${TMPDIR:-/tmp}" "$SBX" -p "$SBXPROF" "$GBIN" update --no-cluster "$SCOPE" </dev/null >/dev/null 2>&1 ) &
  fi
  GPID=$!; wait "$GPID"; rc=$?; GPID=""
  if [ "$rc" = 124 ]; then warn "graph-refresh: graphify timed out ($SCOPE, 300s)"; return 5; fi
  if [ "$rc" != 0 ]; then warn "graph-refresh: graphify failed ($SCOPE, exit $rc)"; return 5; fi
  out="$REPO/$GO/stage/$SCOPE/$GO"
  [ -f "$out/graph.json" ] || { warn "graph-refresh: graphify failed ($SCOPE, exit 0: no output at the expected place)"; return 5; }
  # publish: copy into a sibling, then swap
  dest="$REPO/$SCOPE/$GO"; new="$dest.new.$$"
  rm -rf "$new"; mkdir -p "$new" || return 5
  for f in graph.json GRAPH_REPORT.md manifest.json graph.html; do [ -f "$out/$f" ] && cp "$out/$f" "$new/$f"; done
  [ -e "$dest" ] && mv "$dest" "$dest.old.$$"
  mv "$new" "$dest" || { [ -e "$dest.old.$$" ] && mv "$dest.old.$$" "$dest"; return 5; }
  rm -rf "$dest.old.$$"
  printf '%s\n' "$fp" > "$stamp"
  t1=$(date +%s)
  say "graph-refresh: updated $N_INC files in $((t1-t0))s (graphify $GVER)"
  return 0
}

# ---- status ----
hook_state() { # hook name -> prints state
  f=$(git rev-parse --git-path hooks)/$1
  if [ ! -f "$f" ]; then echo "not installed"; return; fi
  if [ "$(grep -c "^$MARK1\$" "$f")" != 1 ]; then echo "not installed"; return; fi
  h1=$(sed -n 's/.*= "\([0-9a-f]\{64\}\)".*= "\([0-9a-f]\{64\}\)".*/\1/p' "$f" | head -n 1)
  h2=$(sed -n 's/.*= "\([0-9a-f]\{64\}\)".*= "\([0-9a-f]\{64\}\)".*/\2/p' "$f" | head -n 1)
  c1=$(shasum -a 256 "$SELF" | cut -d' ' -f1); c2=$(shasum -a 256 "$PATHS_FILE" 2>/dev/null | cut -d' ' -f1)
  if [ "$h1" = "$c1" ] && [ "$h2" = "$c2" ]; then echo "installed, hashes match"; else echo "installed, hashes DIFFER (run --install-hooks to re-approve)"; fi
}
do_status() {
  load_pl; find_repo
  if locate_graphify && sandbox_ok; then gversion; echo "graphify: $GBIN ($GVER)"
  elif [ -n "$GBIN" ]; then echo "graphify: $GBIN (version unchecked: no sandbox)"; GVER=""
  else echo "graphify: not found"; GVER=""; fi
  ARG1_SAVE=$ARG1; MODE=status; read_scope
  echo "scope: $SCOPE"
  mkdir -p "$REPO/$GO" 2>/dev/null
  build_list; echo "included: $N_INC"; echo "excluded: $N_EX (non-code skipped: $N_SK)"
  echo "post-commit: $(hook_state post-commit)"; echo "post-merge: $(hook_state post-merge)"
  [ -f "$REPO/$GO/refresh.log" ] && echo "last log: $(tail -n 1 "$REPO/$GO/refresh.log")" || echo "last log: none"
  stamp="$REPO/$GO/.stamp"
  if [ -f "$stamp" ]; then
    mt=$(stat -f %m "$stamp" 2>/dev/null || stat -c %Y "$stamp" 2>/dev/null || echo 0); echo "stamp age: $(( $(date +%s) - mt ))s"
    fp=$(fingerprint)
    if [ "$(cat "$stamp")" = "$fp" ] && [ -f "$(graph_file)" ]; then echo "graph: current"; else echo "graph: stale (included files changed since the last successful run)"; fi
  else echo "stamp age: none"; echo "graph: never built"; fi
  rm -f "$LIST"; exit 0
}

# ---- install / uninstall (CEO only) ----
confirm() {
  if [ "${COMPANY_TEST_MODE:-}" != 1 ]; then [ -t 0 ] && [ -t 1 ] || { echo "graph-refresh: $1 needs a terminal (run it in your own terminal)" >&2; exit 6; }; fi
  printf 'Type %s to continue: ' "$1" >&2; read -r ans
  [ "$ans" = "$1" ] || { echo "graph-refresh: not confirmed" >&2; exit 6; }
}
hook_block() {
  h1=$(shasum -a 256 "$SELF" | cut -d' ' -f1); h2=$(shasum -a 256 "$PATHS_FILE" | cut -d' ' -f1)
  cat <<BLK
$MARK1
S='$SELF'; P='$(CDPATH= cd -- "$SELF_DIR/.." && pwd -P)/graph-paths.txt'
[ -f "\$S" ] && [ -f "\$P" ] || exit 0
if [ "\$(shasum -a 256 "\$S" | cut -d' ' -f1)" = "$h1" ] && [ "\$(shasum -a 256 "\$P" | cut -d' ' -f1)" = "$h2" ]; then
  sh "\$S" --hook
else
  [ -d graphify-out ] && echo "\$(date -u +%Y-%m-%dT%H:%M:%SZ) graph-refresh: refused: script or paths file changed since install; run --install-hooks to re-approve" >> graphify-out/refresh.log
fi
exit 0
$MARK2
BLK
}
hooks_dir() {
  [ -z "$(git config core.hooksPath 2>/dev/null)" ] || { echo "graph-refresh: core.hooksPath is set; refusing" >&2; exit 6; }
  hd=$(git rev-parse --git-path hooks); case $hd in /*) ;; *) hd="$REPO/$hd" ;; esac
  [ -d "$hd" ] && [ ! -L "$hd" ] || { echo "graph-refresh: hooks directory missing or a symlink" >&2; exit 6; }
  HD=$hd
}
check_charset() {
  case $SELF in *[!A-Za-z0-9._/-]*) echo "graph-refresh: script path has a character outside [A-Za-z0-9._/-] or a space" >&2; exit 6 ;; esac
}
# classify a hook file: absent | own | foreign
classify() {
  f=$1
  [ -e "$f" ] || [ -L "$f" ] || { echo absent; return; }
  [ -L "$f" ] && { echo symlink; return; }
  [ -f "$f" ] || { echo foreign; return; }
  [ "$(head -n 1 "$f")" = '#!/bin/sh' ] || { echo foreign; return; }
  a=$(grep -c "^$MARK1\$" "$f"); b=$(grep -c "^$MARK2\$" "$f")
  if [ "$a" = 1 ] && [ "$b" = 1 ]; then
    rest=$(awk -v s="$MARK1" -v e="$MARK2" 'NR==1{next} $0==s{skip=1;next} $0==e{skip=0;next} !skip && $0!=""{print}' "$f")
    [ -z "$rest" ] && { echo own; return; }
  fi
  echo foreign
}
foreign_help() {
  echo "graph-refresh: $1 is not ours or has other content; add these lines by hand:" >&2
  hook_block >&2; exit 6
}
do_install() {
  find_repo; check_charset; hooks_dir; confirm INSTALL
  for h in post-commit post-merge; do
    c=$(classify "$HD/$h"); case $c in absent|own) ;; symlink) echo "graph-refresh: $h is a symlink; refusing" >&2; exit 6 ;; *) foreign_help "$h" ;; esac
  done
  [ -f "$PATHS_FILE" ] || { echo "graph-refresh: path file missing" >&2; exit 6; }
  done_list=""
  for h in post-commit post-merge; do
    f="$HD/$h"; bk="$f.gr-backup.$$"
    if [ -f "$f" ]; then cp -p "$f" "$bk"; else : > "$bk.absent"; fi
    tmpf="$f.gr-new.$$"
    { printf '#!/bin/sh\n'; hook_block; } > "$tmpf" && chmod 755 "$tmpf" && [ "${COMPANY_TEST_MODE:-}.${GRAPH_REFRESH_FAIL_HOOK:-}" != "1.$h" ] && mv "$tmpf" "$f"
    if [ $? -ne 0 ]; then
      rm -f "$tmpf"; echo "graph-refresh: installing $h failed; rolling back" >&2
      for d in $done_list; do if [ -f "$HD/$d.gr-backup.$$" ]; then mv "$HD/$d.gr-backup.$$" "$HD/$d"; else rm -f "$HD/$d"; rm -f "$HD/$d.gr-backup.$$.absent"; fi; done
      rm -f "$bk" "$bk.absent"; exit 1
    fi
    done_list="$done_list $h"
  done
  for h in post-commit post-merge; do rm -f "$HD/$h.gr-backup.$$" "$HD/$h.gr-backup.$$.absent"; done
  echo "graph-refresh: hooks installed (post-commit, post-merge)"; exit 0
}
do_uninstall() {
  find_repo; hooks_dir; confirm UNINSTALL
  for h in post-commit post-merge; do
    f="$HD/$h"; [ -e "$f" ] || continue
    [ -L "$f" ] && { echo "graph-refresh: $h is a symlink; refusing" >&2; exit 6; }
    a=$(grep -c "^$MARK1\$" "$f"); b=$(grep -c "^$MARK2\$" "$f")
    [ "$a" = 0 ] && [ "$b" = 0 ] && continue
    [ "$a" = 1 ] && [ "$b" = 1 ] || { echo "graph-refresh: $h has an unbalanced block; refusing" >&2; exit 6; }
  done
  for h in post-commit post-merge; do
    f="$HD/$h"; [ -f "$f" ] || continue
    [ "$(grep -c "^$MARK1\$" "$f")" = 1 ] || continue
    tmpf="$f.gr-new.$$"
    awk -v s="$MARK1" -v e="$MARK2" '$0==s{skip=1;next} $0==e{skip=0;next} !skip{print}' "$f" > "$tmpf"
    rest=$(awk 'NR==1{next} $0!=""{print}' "$tmpf")
    if [ -z "$rest" ] && [ "$(head -n 1 "$tmpf")" = '#!/bin/sh' ]; then rm -f "$tmpf" "$f"
    else cat "$tmpf" > "$f"; rm -f "$tmpf"; fi
  done
  echo "graph-refresh: hooks removed"; exit 0
}

case $MODE in
  status) do_status ;;
  install-hooks) do_install ;;
  uninstall-hooks) do_uninstall ;;
esac

# ================= run (manual or hookrun) =================
if [ "$MODE" = manual ]; then
  locate_graphify || die 3 "graph-refresh: graphify not found; install: uv tool install graphifyy==$PINNED (or set GRAPHIFY_BIN)"
  find_repo
else
  locate_graphify || die 3 "graph-refresh: graphify not found; install: uv tool install graphifyy==$PINNED (or set GRAPHIFY_BIN)"
fi
load_pl; GBIN=$(pl real "$GBIN"); [ -n "$GBIN" ] || die 3 "graph-refresh: cannot resolve graphify path"
case $GBIN in "$REPO"/*) die 3 "graph-refresh: graphify resolves inside the repo; refused" ;; esac
sandbox_ok || die 8 "graph-refresh: sandbox-exec unavailable; refusing to run graphify unconfined"
gversion
if [ "$GVER" != "$PINNED" ]; then
  if ! { [ "$MODE" = manual ] && [ -n "$GVER" ] && [ "${GRAPHIFY_ALLOW_VERSION:-}" = "$GVER" ]; }; then
    die 8 "graph-refresh: graphify version ${GVER:-unknown} is not the pinned $PINNED"
  fi
fi
read_scope
[ -L "$REPO/$GO" ] && die 7 "graph-refresh: $GO is a symlink; refusing"
check_ignored || die 7 "graph-refresh: $GO/ is not git-ignored; refusing to write graph output"
mkdir -p "$REPO/$GO" || die 7 "graph-refresh: cannot create $GO"
LOCK="$REPO/$GO/.refresh.lock"; PEND="$REPO/$GO/.refresh.pending"
cleanup_run() { [ -n "$GPID" ] && kill -TERM "$GPID" 2>/dev/null; release; }
trap 'cleanup_run' EXIT
trap 'exit 143' INT TERM HUP
if ! acquire; then touch "$PEND"; say "graph-refresh: busy"; exit 0; fi
rm -f "$PEND"
rounds=0; rc=0
while :; do
  round; rc=$?
  if [ "$rc" = 0 ] && [ -e "$PEND" ] && [ "$rounds" -lt 3 ]; then rm -f "$PEND"; rounds=$((rounds+1)); continue; fi
  break
done
rm -f "$PEND"
[ "$MODE" = hookrun ] && rc=0
exit "$rc"
