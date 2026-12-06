#!/bin/sh
# install-global.sh [--uninstall] [--core-only] : make the company units available in EVERY project and chat.
# Symlinks agents, skills and the routing rules into ~/.claude (or $CLAUDE_HOME). Single source of truth stays in this repo,
# so a `git pull` updates every project. Existing real files are never overwritten; --uninstall removes only our links.
# --core-only: link only the core set (spec 0017 §7.2): the nine core agents, their front-matter skills, every rule.
# Spec 0017: also registers ONE user-scope SessionStart entry in $CLAUDE_HOME/settings.json (the detector of the agency
# main worktree; it never runs a file of the repo being opened). Malformed, non-object or symlinked settings: exit 1,
# nothing changed. A backup settings.json.agency-bak-<UTC> (600) precedes every write. --uninstall removes only the exact entry.
set -eu
REPO=$(CDPATH= cd -- "$(dirname -- "$0")/../.." && pwd)
H="${CLAUDE_HOME:-$HOME/.claude}"
mode=install; core=0
for a in "$@"; do
  case "$a" in
    --uninstall) mode=uninstall;;
    --core-only) core=1;;
    *) echo "usage: install-global.sh [--uninstall] [--core-only]"; exit 2;;
  esac
done

# ---- settings entry (node: JSON edit, nothing is changed unless every check passes) ----
GITBIN=$(command -v git 2>/dev/null || true)
case "$GITBIN" in /*) ;; *) GITBIN=/usr/bin/git;; esac
MODE="$mode" REPO="$REPO" H="$H" GITBIN="$GITBIN" node - <<'JS' || exit 1
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const die = (m) => { console.error('install-global: ' + m); process.exit(1); };
const { MODE, REPO, H, GITBIN } = process.env;
const bad = (s) => /['"$`\n\r]/.test(s);
const f = path.join(H, 'settings.json');
let st = null;
try { st = fs.lstatSync(f); } catch (e) { if (e.code !== 'ENOENT') die('cannot stat ' + f); }
if (st && !st.isFile()) die(f + ' is a symlink or not a regular file: nothing changed');
let obj = {}; let raw = null;
if (st) {
  raw = fs.readFileSync(f, 'utf8');
  try { obj = JSON.parse(raw); } catch (e) { die(f + ' is not valid JSON: nothing changed'); }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) die(f + ' is not a JSON object: nothing changed');
  if ('hooks' in obj && (!obj.hooks || typeof obj.hooks !== 'object' || Array.isArray(obj.hooks))) die('hooks is not an object: nothing changed');
  if (obj.hooks && 'SessionStart' in obj.hooks && !Array.isArray(obj.hooks.SessionStart)) die('hooks.SessionStart is not an array: nothing changed');
}
const safeGit = ['-c', 'core.fsmonitor=', '-c', 'core.hooksPath=/dev/null'];
let common;
try { common = cp.execFileSync(GITBIN, safeGit.concat(['-C', REPO, 'rev-parse', '--path-format=absolute', '--git-common-dir']), { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch (e) { die('cannot find the main worktree (git rev-parse failed)'); }
if (path.basename(common) !== '.git') die('the git common dir is not a .git directory: no main worktree path');
const main = path.dirname(common);
const nodeBin = process.execPath;
for (const v of [nodeBin, main, GITBIN]) if (bad(v)) die('a quote, dollar, backtick or newline in a path: nothing changed');
const command = "/usr/bin/env -u NODE_OPTIONS -u NODE_PATH '" + nodeBin + "' '" + main + "/harness/session-start.js'";
// an agency entry is any command ending in this main worktree's script path (a node-path change must not orphan it)
const suffix = "' '" + main + "/harness/session-start.js'";
const mine = (h) => !!(h && typeof h.command === 'string' && h.command.endsWith(suffix));
const groups = (o) => (o.hooks && Array.isArray(o.hooks.SessionStart) ? o.hooks.SessionStart : []);
const has = (o) => groups(o).some((g) => g && Array.isArray(g.hooks) && g.hooks.some(mine));
const isExact = (o) => { const m = []; for (const g of groups(o)) if (g && Array.isArray(g.hooks)) for (const h of g.hooks) if (mine(h)) m.push(h.command); return m.length === 1 && m[0] === command; };
function strip(o) {
  const keep = [];
  for (const g of groups(o)) {
    if (!g || !Array.isArray(g.hooks)) { keep.push(g); continue; }
    const hs = g.hooks.filter((h) => !mine(h));
    if (hs.length === g.hooks.length) keep.push(g); else if (hs.length) keep.push(Object.assign({}, g, { hooks: hs }));
  }
  return keep;
}
const cache = path.join(os.homedir(), '.cache', 'agency');
const gp = path.join(cache, 'git-path');

function write(o) {
  fs.mkdirSync(H, { recursive: true });
  if (st) {
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
    for (let i = 0; i < 100; i++) {
      const b = f + '.agency-bak-' + stamp + (i ? '-' + i : '');
      try { fs.copyFileSync(f, b, fs.constants.COPYFILE_EXCL); fs.chmodSync(b, 0o600); break; } catch (e) { if (e.code !== 'EEXIST' || i === 99) die('cannot write the backup'); }
    }
  }
  const tmp = f + '.tmp' + process.pid;
  fs.writeFileSync(tmp, JSON.stringify(o, null, 2) + '\n', { mode: 0o600, flag: 'wx' });
  fs.renameSync(tmp, f);
}

if (MODE === 'install') {
  fs.mkdirSync(cache, { recursive: true, mode: 0o700 });
  const tg = gp + '.tmp' + process.pid;
  fs.writeFileSync(tg, GITBIN, { mode: 0o600, flag: 'wx' });
  fs.renameSync(tg, gp);
  if (isExact(obj)) { console.log('settings: entry present'); process.exit(0); }
  obj.hooks = obj.hooks || {};
  obj.hooks.SessionStart = (has(obj) ? strip(obj) : (obj.hooks.SessionStart || [])).concat([{ hooks: [{ type: 'command', command }] }]);
  write(obj);
  console.log('settings: SessionStart entry added');
} else {
  try { if (fs.lstatSync(gp).isFile()) fs.unlinkSync(gp); } catch (e) { /* none */ }
  if (!st || !has(obj)) { console.log('settings: no entry'); process.exit(0); }
  const keep = strip(obj);
  if (keep.length) obj.hooks.SessionStart = keep; else delete obj.hooks.SessionStart;
  if (!Object.keys(obj.hooks).length) delete obj.hooks;
  write(obj);
  console.log('settings: SessionStart entry removed');
}
JS

# ---- links ----
CORE_AGENTS="business-analyst spec-critic qa-engineer appsec internal-auditor quality-office delivery-manager software-architect ops-steward"
# front-matter `skills:` list of one agent file
skills_of() {
  awk 'NR==1{ if ($0!="---") exit; next } $0=="---"{exit} /^skills:[ \t]*$/{s=1;next} s&&/^[ \t]+-[ \t]+[^ \t]+[ \t]*$/{sub(/^[ \t]+-[ \t]+/,"");sub(/[ \t]+$/,"");print;next} {s=0}' "$1"
}
ALLOW=""
if [ "$core" = 1 ]; then
  for a in $CORE_AGENTS; do
    ALLOW="$ALLOW
$H/agents/$a.md"
    [ -f "$REPO/.claude/agents/$a.md" ] || continue
    for s in $(skills_of "$REPO/.claude/agents/$a.md"); do ALLOW="$ALLOW
$H/skills/$s"; done
  done
fi
# 0 = linked or kept, 1 = outside the core set
allowed() {
  [ "$core" = 0 ] && return 0
  case "$1" in "$H"/rules/*) return 0;; esac
  case "$ALLOW
" in *"
$1
"*) return 0;; esac
  return 1
}
n=0; skipped=0
link() {
  src=$1; dst=$2
  if [ "$mode" = uninstall ]; then
    if [ -L "$dst" ] && [ "$(readlink "$dst")" = "$src" ]; then rm "$dst"; n=$((n+1)); fi
    return 0
  fi
  allowed "$dst" || return 0
  mkdir -p "$(dirname "$dst")"
  if [ -L "$dst" ]; then
    [ "$(readlink "$dst")" = "$src" ] && return 0
    case "$(readlink "$dst")" in "$REPO"/*) rm "$dst";; *) echo "skip $dst (points elsewhere)"; skipped=$((skipped+1)); return 0;; esac
  elif [ -e "$dst" ]; then echo "skip $dst (exists, not ours)"; skipped=$((skipped+1)); return 0; fi
  ln -s "$src" "$dst"; n=$((n+1))
}
# drop our own links whose target was renamed or removed, and (core-only) our links outside the core set
# (never touches files that are not links into this repo)
if [ "$mode" = install ]; then
  for l in "$H"/agents/* "$H"/skills/* "$H"/rules/*; do
    [ -L "$l" ] || continue
    case "$(readlink "$l")" in "$REPO"/*) if [ ! -e "$l" ] || ! allowed "$l"; then rm "$l"; n=$((n+1)); fi;; esac
  done
fi
for f in "$REPO"/.claude/agents/*.md; do [ -e "$f" ] && link "$f" "$H/agents/$(basename "$f")"; done
for d in "$REPO"/.claude/skills/*/; do d=${d%/}; [ -d "$d" ] && link "$d" "$H/skills/$(basename "$d")"; done
for f in "$REPO"/.claude/rules/*.md; do [ -e "$f" ] && link "$f" "$H/rules/$(basename "$f")"; done
echo "$mode: $n link(s) changed, $skipped skipped, target $H"
