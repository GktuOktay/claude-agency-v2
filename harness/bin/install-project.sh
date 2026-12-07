#!/bin/sh
# install-project.sh <project-dir> [--config <draft>] : add the host hook set of spec 0004 and the desk entries of
# spec 0016 to a project: the signature gate in host mode for the file tools, the envelope guard for Bash, the loop,
# stop and notify hooks, the SubagentStop desk hook and the deny rules for the desk and transcript directories.
# Spec 0017: the SessionStart detector is user-scope now (install-global.sh), so no project-scope SessionStart is written
# and the pre-0017 entry `node "<this repo>/harness/session-start.js"` is removed (and no other). The project's configured
# units (.agency/project.yml, effective `units:`) are linked into <project-dir>/.claude/agents and /skills and excluded
# locally from git (.git/info/exclude, block `# agency 0017`).
# install-project.sh --unlink <project-dir> : remove only the links into this repo and our own exclude lines.
# Hooks point at this repo's harness by absolute path, so updates arrive with `git pull`. Does not touch existing
# settings except for the pre-0017 entry: for a project that already has .claude/settings.json it prints the entries to
# merge by hand and exits 1 (links, exclude lines and the entry removal are done first).
# --config <draft>: validates the draft with the config validator and writes <project-dir>/.agency/project.yml only
# if that file is absent; if it exists the script prints "exists <path>" and exits 1 without writing anything.
set -eu
USAGE="usage: install-project.sh <project-dir> [--config <draft>] | --unlink <project-dir>"
REPO=$(CDPATH= cd -- "$(dirname -- "$0")/../.." && pwd)
UNLINK=0
if [ "${1:-}" = "--unlink" ]; then
  UNLINK=1; shift
  [ -n "${1:-}" ] && [ -d "$1" ] && [ -z "${2:-}" ] || { echo "$USAGE"; exit 2; }
fi
[ -n "${1:-}" ] && [ -d "$1" ] || { echo "$USAGE"; exit 2; }
P=$(CDPATH= cd -- "$1" && pwd)
DRAFT=""
if [ "${2:-}" = "--config" ] && [ "$UNLINK" = 0 ]; then
  [ -n "${3:-}" ] && [ -f "$3" ] || { echo "usage: install-project.sh <project-dir> --config <draft>"; exit 2; }
  DRAFT="$3"
elif [ -n "${2:-}" ]; then
  echo "$USAGE"; exit 2
fi
F="$P/.claude/settings.json"
FILE_TOOLS='Write|Edit|MultiEdit|NotebookEdit'

# links, exclude block and the pre-0017 SessionStart entry (node; every failure is a printed note, never a partial write)
links_step() {
  MODE="$1" REPO="$REPO" P="$P" node - <<'JS'
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const { MODE, REPO, P } = process.env;
const HEADER = '# agency 0017';
const OWN = /^\/\.claude\/(agents\/[^\/]+\.md|skills\/[^\/]+)$/;
const ours = (l) => { try { return fs.lstatSync(l).isSymbolicLink() && fs.readlinkSync(l).startsWith(REPO + '/'); } catch (e) { return false; } };
const fm = (text) => { const m = text.match(/^---\n([\s\S]*?)\n---\n/); return m ? m[1] : ''; };

// wanted links: unit agent files and their front-matter skills
const want = []; // {src, dst, pat}
if (MODE === 'link') {
  let units = [];
  try { units = require(REPO + '/harness/bin/agency-config.js').effectiveOf(path.join(P, '.agency', 'project.yml'), 'project', REPO).units || []; } catch (e) { console.log('note: no valid .agency/project.yml, no units linked'); }
  const seen = new Set();
  const add = (kind, name, src) => { const k = kind + '/' + name; if (seen.has(k) || !fs.existsSync(src)) return; seen.add(k); want.push({ src, dst: path.join(P, '.claude', kind, name), pat: '/.claude/' + k }); };
  for (const u of units) {
    if (!/^[a-z0-9-]{1,40}$/.test(u)) continue;
    const af = path.join(REPO, '.claude', 'agents', u + '.md');
    if (!fs.existsSync(af)) continue;
    add('agents', u + '.md', af);
    for (const m of fm(fs.readFileSync(af, 'utf8')).matchAll(/^\s+-\s+(\S+)$/gm)) if (/^[a-z0-9-]{1,60}$/.test(m[1])) add('skills', m[1], path.join(REPO, '.claude', 'skills', m[1]));
  }
}
// appsec S-05: a symlinked <P>/.claude, agents or skills dir is refused (links would be written through it)
const isLink = (p) => { try { return fs.lstatSync(p).isSymbolicLink(); } catch (e) { return false; } };
const badDir = [path.join(P, '.claude'), path.join(P, '.claude', 'agents'), path.join(P, '.claude', 'skills')].find(isLink);
if (badDir) { console.log('refused: ' + badDir + ' is a symlink: no links, no exclude lines, no settings edit'); process.exit(0); }
// 1. links
let made = 0, dropped = 0;
const wantDst = new Set(want.map((w) => w.dst));
for (const kind of ['agents', 'skills']) {
  const dir = path.join(P, '.claude', kind);
  let names = []; try { names = fs.readdirSync(dir); } catch (e) { /* none */ }
  for (const nme of names) { const l = path.join(dir, nme); if (ours(l) && !wantDst.has(l)) { fs.unlinkSync(l); dropped++; } }
}
const mine = [];
for (const w of want) {
  fs.mkdirSync(path.dirname(w.dst), { recursive: true });
  let ls = null; try { ls = fs.lstatSync(w.dst); } catch (e) { /* free */ }
  if (ls) {
    if (ls.isSymbolicLink() && fs.readlinkSync(w.dst) === w.src) { mine.push(w); continue; }
    if (ours(w.dst)) fs.unlinkSync(w.dst); else { console.log('skip ' + w.dst.slice(P.length + 1) + ' (exists, not ours)'); continue; }
  }
  fs.symlinkSync(w.src, w.dst); made++; mine.push(w);
}
// 2. exclude block
let ex = null;
// the git recorded at install (<cache>/git-path, regular file), else /usr/bin/git; never a PATH lookup
let GB = '/usr/bin/git';
try { const gf = path.join(process.env.HOME || '', '.cache', 'agency', 'git-path'); if (fs.lstatSync(gf).isFile()) { const g = fs.readFileSync(gf, 'utf8').trim(); if (path.isAbsolute(g) && fs.statSync(g).isFile()) GB = g; } } catch (e) { /* default */ }
try { ex = cp.execFileSync(GB, ['-c', 'core.fsmonitor=', '-c', 'core.hooksPath=/dev/null', '-C', P, 'rev-parse', '--path-format=absolute', '--git-common-dir'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() + '/info/exclude'; } catch (e) { /* not a repo */ }
let exNote = 'no git repo: no exclude lines';
if (ex && (isLink(ex) || isLink(path.dirname(ex)))) { console.log('refused: ' + ex + ' (or its directory) is a symlink: no exclude lines'); ex = null; exNote = 'exclude refused (symlink)'; }
if (ex) {
  let text = ''; try { text = fs.readFileSync(ex, 'utf8'); } catch (e) { /* new file */ }
  const lines = text.split('\n');
  const i = lines.indexOf(HEADER);
  let rest = lines; let j = 0;
  if (i >= 0) { j = i + 1; while (j < lines.length && OWN.test(lines[j])) j++; rest = lines.slice(0, i).concat(lines.slice(j)); }
  const desired = MODE === 'link' ? mine.map((w) => w.pat).filter((p) => !rest.includes(p)) : [];
  let out = rest;
  if (desired.length) {
    if (i >= 0) out = lines.slice(0, i).concat([HEADER], desired, lines.slice(j));
    else out = rest[rest.length - 1] === '' ? rest.slice(0, -1).concat([HEADER], desired, ['']) : rest.concat([HEADER], desired, ['']);
  }
  const next = out.join('\n');
  if (next !== text) { fs.mkdirSync(path.dirname(ex), { recursive: true }); const fd = fs.openSync(ex, fs.constants.O_WRONLY | fs.constants.O_CREAT | fs.constants.O_TRUNC | fs.constants.O_NOFOLLOW, 0o644); try { fs.writeSync(fd, next); } finally { fs.closeSync(fd); } }
  exNote = 'exclude: ' + desired.length + ' line(s) under ' + HEADER;
}
console.log(MODE + ': ' + made + ' link(s) made, ' + dropped + ' dropped; ' + exNote);
// 3. the pre-0017 project-scope SessionStart entry (link mode only)
if (MODE === 'link') {
  const f = path.join(P, '.claude', 'settings.json');
  const OLD = 'node "' + REPO + '/harness/session-start.js"';
  try {
    const st = fs.lstatSync(f);
    if (!st.isFile()) throw new Error('not a regular file');
    const raw = fs.readFileSync(f, 'utf8');
    const o = JSON.parse(raw);
    const ss = o && o.hooks && o.hooks.SessionStart;
    if (Array.isArray(ss) && ss.some((g) => g && Array.isArray(g.hooks) && g.hooks.some((h) => h && h.command === OLD))) {
      const keep = [];
      for (const g of ss) {
        if (!g || !Array.isArray(g.hooks)) { keep.push(g); continue; }
        const hs = g.hooks.filter((h) => !(h && h.command === OLD));
        if (hs.length === g.hooks.length) keep.push(g); else if (hs.length) keep.push(Object.assign({}, g, { hooks: hs }));
      }
      if (keep.length) o.hooks.SessionStart = keep; else delete o.hooks.SessionStart;
      if (!Object.keys(o.hooks).length) delete o.hooks;
      const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
      const b = f + '.agency-bak-' + stamp;
      fs.copyFileSync(f, b, fs.constants.COPYFILE_EXCL); fs.chmodSync(b, 0o600);
      const tmp = f + '.tmp' + process.pid;
      fs.writeFileSync(tmp, JSON.stringify(o, null, 2) + '\n', { mode: st.mode & 0o777, flag: 'wx' });
      fs.renameSync(tmp, f);
      console.log('settings: pre-0017 SessionStart entry removed (backup ' + path.basename(b) + ')');
    }
  } catch (e) { if (e.code !== 'ENOENT') console.log('settings: not edited (' + (e instanceof SyntaxError ? 'not valid JSON' : 'unreadable or not a regular file') + ')'); }
}
JS
}

if [ "$UNLINK" = 1 ]; then links_step unlink; exit 0; fi
if [ -n "$DRAFT" ]; then
  node "$REPO/harness/bin/agency-config.js" validate "$DRAFT" --root "$REPO" >/dev/null || { echo "config draft invalid: nothing written"; exit 1; }
  if [ -e "$P/.agency/project.yml" ]; then echo "exists $P/.agency/project.yml"; exit 1; fi
fi
if [ -e "$F" ]; then
  links_step link
  echo "$F exists: merge the hooks by hand (see $REPO/.claude/settings.json, replace \$CLAUDE_PROJECT_DIR/harness with $REPO/harness)"
  echo "Entries of spec 0004 to merge into hooks.PreToolUse (projects installed earlier keep the old hooks until this is done):"
  echo "  1. add or replace, matcher \"$FILE_TOOLS\": node \"$REPO/harness/gate.js\" --host || exit 2"
  echo "  2. add or replace, matcher \"Bash\": node \"$REPO/harness/guard.js\" || exit 2"
  echo "  3. remove the entry with matcher \"$FILE_TOOLS\" that runs guard.js: the gate alone decides file-tool writes"
  echo "Entries of spec 0016 (the desk) to merge:"
  echo "  4. permissions.deny: Read, Edit, Write, Grep and Glob for ~/.config/tabtab/**, ~/.config/agency/** and ~/.cache/agency/**; Edit and Write for ~/.claude/projects/**"
  echo "  5. add hooks.SubagentStop, no matcher: node \"$REPO/harness/desk-hook.js\" (no || exit 2)"
  echo "  6. hooks.SessionStart (spec 0017): none at project scope; the detector is the user-scope entry of install-global.sh; remove a project entry that runs session-start.js"
  exit 1
fi
[ ! -L "$P/.claude" ] || { echo "refused: $P/.claude is a symlink: nothing written"; exit 1; }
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
  Stop: [{ hooks: [cmd("stop.js")] }] } };
require("fs").writeFileSync(process.argv[1], JSON.stringify(s, null, 2) + "\n");' "$F"
echo "installed: $F (hooks -> $REPO/harness). Specs go in $P/specs/active, signatures in $P/approvals."
if [ -n "$DRAFT" ]; then
  mkdir -p "$P/.agency"
  cp "$DRAFT" "$P/.agency/project.yml"
  echo "wrote $P/.agency/project.yml"
fi
links_step link
