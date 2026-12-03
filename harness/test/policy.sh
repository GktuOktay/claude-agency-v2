#!/bin/sh
# harness/test/policy.sh: tests for harness/policy.js (spec 0004: AC-1 matrix, AC-2 superset, AC-6 header grammar, AC-11 source order).
# The cases live in policy-driver.js; this script builds the temp tree they run on (real symlinks, temp HOME, throwaway key).
set -u
HERE=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
D="$HERE/test/policy-driver.js"
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
pass=0; fail=0

# --- temp tree -------------------------------------------------------------------------------
# ws1: main matrix workspace (has specs/active, no spec file)   ws2: real approvals/, CLAUDE.md -> AGENTS.md
# ws3: no specs/ directory, CLAUDE.md -> docs/x.md              out: files outside every workspace
# home: temp HOME (settings.json -> dotfiles/s.json)            cfg: a CLAUDE_CONFIG_DIR
mkdir -p "$T/out/appr" "$T/home/.claude" "$T/home/dotfiles" "$T/cfg"
W="$T/ws1"
mkdir -p "$W/src" "$W/docs" "$W/specs/active" "$W/plans" "$W/harness/keys" "$W/harness/bin" "$W/harness/test" \
  "$W/.claude/agents" "$W/.claude/worktrees/w1/src" "$W/templates" "$W/evals"
echo x > "$W/CLAUDE.md"; echo '{}' > "$W/.claude/settings.json"; echo x > "$W/harness/gate.js"
echo x > "$W/docs/real.md"; echo x > "$W/src/a.cs"; echo x > "$T/out/o.cs"; echo x > "$T/out/o.md"; echo x > "$T/out/plain.txt"
ln -s ../.claude/settings.json "$W/src/link-settings"
ln -s ../harness/gate.js       "$W/src/gate-link.cs"
ln -s ../harness/keys          "$W/src/lnk-keys"
ln -s ../src                   "$W/docs/lnk-src"
ln -s ../docs                  "$W/src/lnk-docs"
ln -s ../CLAUDE.md             "$W/docs/x.md"
ln -s "$T/out/appr"            "$W/approvals"
ln -s "$T/out/o.cs"            "$W/src/out.cs"
ln -s "$T/out/none.cs"         "$W/src/dangling.cs"
ln -s "$T/out/o.md"            "$W/docs/out.md"
ln -s "$T/out/none.md"         "$W/docs/dangling.md"
ln -s loop                     "$W/src/loop"
ln -s "$W/src/a.cs"            "$T/out/in.cs"
mkdir -p "$T/ws2/approvals" "$T/ws2/specs/active"
echo x > "$T/ws2/AGENTS.md"; ln -s AGENTS.md "$T/ws2/CLAUDE.md"
ln -s "$T/ws2/approvals" "$T/out/l2"
mkdir -p "$T/ws3/docs" "$T/ws3/src" "$T/ws3/.git"
echo x > "$T/ws3/docs/x.md"; echo x > "$T/ws3/src/b.cs"; ln -s docs/x.md "$T/ws3/CLAUDE.md"
echo '{}' > "$T/home/dotfiles/s.json"; ln -s "$T/home/dotfiles/s.json" "$T/home/.claude/settings.json"

# dws: a spec signed with a throwaway key; dws-edited: the same, then edited only in its Unlocks: line
node "$HERE/approval.js" keygen "$T/dkeys" --no-passphrase >/dev/null
for w in dws dws-edited; do
  mkdir -p "$T/$w/specs/active" "$T/$w/src" "$T/$w/docs" "$T/$w/templates" "$T/$w/evals" "$T/$w/harness" "$T/$w/plans" "$T/$w/.claude/agents"
  printf '%s\n' '# Spec 0001' '- Status: Draft' '- Unlocks: `templates/**`, `harness/test/*.sh`, `harness/**`' '' '## 1. Intent' 'x' > "$T/$w/specs/active/0001.md"
  ( cd "$T/$w" && node "$HERE/approval.js" sign specs/active/0001.md approvals "$T/dkeys/ceo.key.pem" </dev/null >/dev/null )
done
printf '%s\n' '# Spec 0001' '- Status: Draft' '- Unlocks: `templates/**`, `harness/test/*.sh`, `harness/**`, `evals/**`' '' '## 1. Intent' 'x' > "$T/dws-edited/specs/active/0001.md"

# lit1..lit3 (spec 0004 AC-16, delta 2026-11-22): literal enforcement entries, signed with the same throwaway key; dkeys2: another key
#   lit1: CLAUDE.md, harness/<NFD-encoded name>.js, .claude/settings.json, cfg/agents/x.md, templates/**   (docs/l.md -> ../CLAUDE.md)
#   lit2: claude.md (another case)        lit3: as lit1, then one more literal entry added after signing
node "$HERE/approval.js" keygen "$T/dkeys2" --no-passphrase >/dev/null
LITU='`CLAUDE.md`, `harness/re\314\201sume\314\201.js`, `.claude/settings.json`, `cfg/agents/x.md`, `templates/**`'
for w in lit1 lit2 lit3; do
  mkdir -p "$T/$w/specs/active" "$T/$w/src" "$T/$w/docs" "$T/$w/templates" "$T/$w/harness" "$T/$w/.claude" "$T/$w/cfg/agents"
  u=$LITU; if [ "$w" = lit2 ]; then u='`claude.md`'; fi
  printf "# Spec 0001\n- Status: Draft\n- Unlocks: $u\n\n## 1. Intent\nx\n" > "$T/$w/specs/active/0001.md"
  ( cd "$T/$w" && node "$HERE/approval.js" sign specs/active/0001.md approvals "$T/dkeys/ceo.key.pem" </dev/null >/dev/null )
done
echo x > "$T/lit1/CLAUDE.md"; ln -s ../CLAUDE.md "$T/lit1/docs/l.md"
printf "# Spec 0001\n- Status: Draft\n- Unlocks: $LITU, \`harness/gate.js\`\n\n## 1. Intent\nx\n" > "$T/lit3/specs/active/0001.md"

# sfiss (spec 0004 §7.1.1, appsec recheck of 2026-11-23): trees for the case-fold spellings. The name holds "s", "ss" and "fi",
# so U+017F (long s), U+00DF (sharp s) and U+FB01 (fi ligature) can each respell the root prefix; home and cfg are scratch.
#   fw: specs/active without a spec file   fg: .git, no specs/   fsig: signed, Unlocks: harness/stop.js, .mcp.json, templates/**
X="$T/sfiss"
mkdir -p "$X/fw/src" "$X/fw/docs" "$X/fw/templates" "$X/fw/specs/active" "$X/fw/approvals" "$X/fw/harness/keys" "$X/fw/.claude" \
  "$X/fg/.git" "$X/fg/src" "$X/home/.claude/agents" "$X/home/.company/keys" "$X/cfg/agents" \
  "$X/fsig/specs/active" "$X/fsig/src" "$X/fsig/harness" "$X/fsig/templates"
for f in fw/src/sfiss.cs fw/docs/sfiss.md fw/templates/sfiss.md fw/approvals/x.json fw/harness/keys/x.pem fw/harness/stop.js fw/.claude/settings.json \
  fw/.mcp.json fg/.git/config home/.claude.json home/.claude/settings.json home/.claude/agents/x.md home/.company/keys/x.pem cfg/agents/sfiss.md \
  cfg/settings.json fsig/harness/stop.js fsig/.mcp.json fsig/src/sfiss.cs; do echo x > "$X/$f"; done
printf '%s\n' '# Spec 0001' '- Status: Draft' '- Unlocks: `harness/stop.js`, `.mcp.json`, `templates/**`' '' '## 1. Intent' 'x' > "$X/fsig/specs/active/0001.md"
( cd "$X/fsig" && node "$HERE/approval.js" sign specs/active/0001.md approvals "$T/dkeys/ceo.key.pem" </dev/null >/dev/null )

# --- cases -----------------------------------------------------------------------------------
# suite <name> <driver args...>: prints the driver's lines and counts them; a driver crash is one failure.
suite() {
  name=$1; shift
  out=$(node "$D" "$@" 2>&1); rc=$?
  printf '%s\n' "$out" | grep -E '^FAIL ' || true
  ok=$(printf '%s\n' "$out" | grep -c '^ok ')
  bad=$(printf '%s\n' "$out" | grep -c '^FAIL ')
  pass=$((pass+ok)); fail=$((fail+bad))
  if [ "$rc" -ne 0 ] && [ "$bad" -eq 0 ]; then fail=$((fail+1)); echo "FAIL  $name: driver stopped (exit $rc)"; printf '%s\n' "$out" | tail -n 5; fi
  if [ "$ok" -eq 0 ]; then fail=$((fail+1)); echo "FAIL  $name: no case ran"; fi
  echo "ok    $name: $ok cases, $bad failed"
}

# AC-2: the ENFORCEMENT literal is read from guard.js at test time
ENF=$(sed -n 's|^const ENFORCEMENT = /\(.*\)/[a-z]*;[[:space:]]*$|\1|p' "$HERE/guard.js")
if [ -n "$ENF" ]; then pass=$((pass+1)); echo "ok    ENFORCEMENT literal extracted from guard.js"; else fail=$((fail+1)); echo "FAIL  ENFORCEMENT literal not found in guard.js"; fi

suite "AC-1 path-class matrix"                 matrix "$T"
suite "AC-2 superset of the guard expression"  superset "$T" "$ENF"
suite "AC-6 Unlocks: header grammar"           header
suite "decisions, signature, permission modes" decide "$T"
suite "AC-11 source order, no allow"           source
suite "AC-16 literal enforcement entries"      literal "$T"
suite "7.3 S-05 header characters"             header-chars
suite "0010 R-5 secret names, allowed location" names "$T"
# §7.1.1: path aliases of macOS (data-volume firmlink prefix, volfs); elsewhere the skip is said aloud
if [ "$(uname -s)" = Darwin ]; then suite "7.1.1 path aliases (firmlink, volfs)" alias "$T"; else echo "skip (not darwin): 7.1.1 path aliases (firmlink, volfs)"; fi
# §7.1.1: spellings that name a file only through the full case folding of the volume (U+017F, U+00DF, U+FB01)
if [ "$(uname -s)" = Darwin ]; then suite "7.1.1 case-fold spellings (U+017F, U+00DF, U+FB01)" fold "$T"; else echo "skip (not darwin): 7.1.1 case-fold spellings (U+017F, U+00DF, U+FB01)"; fi

n=$(node "$D" paths "$T" | wc -l | tr -d ' ')
if [ "$n" -ge 100 ]; then pass=$((pass+1)); echo "ok    matrix path list for the consistency loop: $n rows"; else fail=$((fail+1)); echo "FAIL  matrix path list too short ($n rows)"; fi

# --- spec 0004 T-6: gate/guard consistency loop (AC-1) and the broken policy.js copy (AC-11) -----
# Both run a temp copy of the harness *.js with a throwaway public key and the temp HOME (the real key is never read).
t() { if [ "$2" = "$3" ]; then pass=$((pass+1)); echo "ok    $1"; else fail=$((fail+1)); echo "FAIL  $1 (expected $2, got $3)"; fi; }
HC="$T/hc/harness"; mkdir -p "$HC/keys"; cp "$HERE"/*.js "$HC/"; cp "$T/dkeys/ceo.pub.pem" "$HC/keys/ceo.pub.pem"
HB="$T/hb/harness"; mkdir -p "$HB/keys"; cp "$HERE"/*.js "$HB/"; cp "$T/dkeys/ceo.pub.pem" "$HB/keys/ceo.pub.pem"
printf '%s\n' '"use strict";' 'throw new Error("policy broken on purpose");' > "$HB/policy.js"
# hook <entry file> <args|-> <project dir> <event json>  ->  deny | ask | none | error; stdout in $T/h.out, stderr in $T/h.err
hook() {
  entry=$1; harg=$2; proj=$3
  if [ "$harg" = "-" ]; then harg=""; fi
  # shellcheck disable=SC2086
  printf '%s' "$4" | env -u COMPANY_PUBKEY -u COMPANY_SPEC -u COMPANY_HARNESS_DIR -u COMPANY_PR_BASE -u COMPANY_PR_CI \
    HOME="$T/home" CLAUDE_PROJECT_DIR="$proj" node "$entry" $harg > "$T/h.out" 2> "$T/h.err"
  hrc=$?
  cat "$T/h.out" >> "$T/h.all"
  if [ "$hrc" = 2 ]; then echo deny; return; fi
  if [ "$hrc" != 0 ]; then echo "error(rc=$hrc)"; return; fi
  if [ ! -s "$T/h.out" ]; then echo none; return; fi
  if grep -q '"permissionDecision":"ask"' "$T/h.out"; then echo ask; else echo error; fi
}
# evj <tool> <cwd> <file_path or command> [permission_mode]
evj() {
  node -e 'const [tool, cwd, x, mode] = process.argv.slice(1);
    const e = { hook_event_name: "PreToolUse", tool_name: tool, cwd, tool_input: tool === "Bash" ? { command: x } : { file_path: x } };
    if (mode) e.permission_mode = mode;
    process.stdout.write(JSON.stringify(e));' "$@"
}
case "$(uname -s)" in Darwin) PLAT=darwin;; *) PLAT=linux;; esac
rows=0; bad=0
node "$D" paths "$T" > "$T/paths.tsv"
while IFS="$(printf '\t')" read -r cls plat ws p; do
  [ "$plat" = "$PLAT" ] || continue
  rows=$((rows+1))
  gd=$(hook "$HC/gate.js" --host "$T/$ws" "$(evj Write "$T/$ws" "$p")")
  bd=$(hook "$HC/guard.js" - "$T/$ws" "$(evj Bash "$T/$ws" "cp /tmp/x $p")")
  case "$cls" in
    hard-deny)   want="deny/ask" ;;
    enforcement) want="ask/ask" ;;
    free|outside) want="none/none" ;;
    refused)     want="deny/deny" ;;
    # a nested root without specs/ gives no opinion for code (Ruling R-3); every other unauthorised code or product-config path asks
    *)           case "$p" in */.claude/worktrees/w1/*) want="none/none" ;; *) want="ask/ask" ;; esac ;;
  esac
  if [ "$gd/$bd" != "$want" ]; then bad=$((bad+1)); echo "FAIL  consistency $cls $p (expected gate/guard $want, got $gd/$bd)"; fi
done < "$T/paths.tsv"
t "AC-1 gate/guard consistency: every matrix path of this platform agrees ($rows rows)" 0 "$bad"
t "AC-1 gate/guard consistency: the loop is not vacuous (50+ rows)" yes "$([ "$rows" -ge 50 ] && echo yes || echo no)"
t "AC-10 consistency loop: no allow decision was ever printed" no "$(if grep -q '"permissionDecision":"allow"' "$T/h.all" 2>/dev/null; then echo yes; else echo no; fi)"

# AC-11: a harness copy whose policy.js throws at load
t "AC-11 broken policy.js: gate --host file write is blocked"   deny "$(hook "$HB/gate.js" --host "$W" "$(evj Write "$W" "$W/src/a.cs")")"
t "AC-11 broken policy.js: guard asks for ls (repair ask)"      ask  "$(hook "$HB/guard.js" - "$W" "$(evj Bash "$W" 'ls')")"
t "AC-11 broken policy.js: the dialog names policy.js"          yes  "$(if grep -qF 'policy.js' "$T/h.out"; then echo yes; else echo no; fi)"
t "AC-11 broken policy.js: guard asks for git push origin main" ask  "$(hook "$HB/guard.js" - "$W" "$(evj Bash "$W" 'git push origin main')")"
t "AC-11 broken policy.js: ls in acceptEdits is refused"        deny "$(hook "$HB/guard.js" - "$W" "$(evj Bash "$W" 'ls' acceptEdits)")"
t "AC-11 broken policy.js: that refusal names the mode"         yes  "$(if grep -qF "permission mode 'acceptEdits'" "$T/h.err"; then echo yes; else echo no; fi)"
t "AC-11 broken policy.js: that refusal is the path-less text"  yes  "$(if grep -qF 'switch to default mode or run the command in his own terminal' "$T/h.err"; then echo yes; else echo no; fi)"
t "AC-11 broken policy.js: ls in default mode asks"             ask  "$(hook "$HB/guard.js" - "$W" "$(evj Bash "$W" 'ls' default)")"
t "AC-11 broken policy.js: --no-verify stays a refusal"         deny "$(hook "$HB/guard.js" - "$W" "$(evj Bash "$W" 'git commit --no-verify -m x')")"
t "AC-11 broken policy.js: garbage input blocks the gate"       deny "$(hook "$HB/gate.js" --host "$W" 'not json')"
t "AC-11 broken policy.js: garbage input blocks the guard"      deny "$(hook "$HB/guard.js" - "$W" 'not json')"
t "AC-11 healthy copy: garbage input blocks the gate"           deny "$(hook "$HC/gate.js" --host "$W" 'not json')"
t "AC-11 healthy copy: garbage input blocks the guard"          deny "$(hook "$HC/guard.js" - "$W" 'not json')"
t "AC-11 healthy copy: guard has no opinion on ls"              none "$(hook "$HC/guard.js" - "$W" "$(evj Bash "$W" 'ls')")"

# --- spec 0016 T-10 (AC-28): desk paths ----------------------------------------------------------------------------
# <root>/.agency/project.yml, profiles/x.yml and profiles/x.md are row 4; session-start.js, desk-hook.js, desk-floor.js, agency-floor.js
# are row 2; each lexically and through a symlinked path. Own driver, built here: policy-driver.js is not in the signed Unlocks.
A28="$T/ac28"; mkdir -p "$A28/specs/active" "$A28/harness" "$A28/profiles" "$A28/.agency" "$A28/src" "$A28/out" "$T/ac28home"
for f in harness/session-start.js harness/desk-hook.js harness/desk-floor.js harness/agency-floor.js .agency/project.yml .agency/other.yml profiles/x.yml profiles/x.md profiles/sub.txt; do echo x > "$A28/$f"; done
ln -s ../harness/desk-floor.js "$A28/src/l-floor.js"; ln -s ../harness/session-start.js "$A28/src/l-ss.js"
ln -s ../harness/desk-hook.js "$A28/src/l-hook.js"; ln -s ../harness/agency-floor.js "$A28/src/l-af.js"
ln -s ../.agency/project.yml "$A28/src/l-proj.yml"; ln -s ../profiles/x.yml "$A28/src/l-py.yml"; ln -s ../profiles/x.md "$A28/src/l-pm.md"
ln -s ../.agency "$A28/src/l-dir"; ln -s ../profiles "$A28/src/l-prof"
cat > "$T/ac28.js" <<'JS'
"use strict";
const path = require("path");
const [HARNESS, T] = process.argv.slice(2);
const policy = require(path.join(HARNESS, "policy.js"));
const root = path.join(T, "ac28");
const env = { HOME: path.join(T, "ac28home"), CLAUDE_PROJECT_DIR: root, PATH: process.env.PATH };
const ctx = policy.context({ cwd: root }, { mode: "host", env, harnessDir: HARNESS });
let failed = 0;
const t = (n, want, got) => { if (want === got) console.log("ok    " + n); else { failed++; console.log("FAIL  " + n + " (expected " + want + ", got " + got + ")"); } };
const cls = (rel) => { try { return policy.classify(path.join(root, rel), ctx).label; } catch (e) { return "refused"; } };
for (const [rel, want] of [
  [".agency/project.yml", "product-config"], ["profiles/x.yml", "product-config"], ["profiles/x.md", "product-config"],
  ["harness/session-start.js", "enforcement"], ["harness/desk-hook.js", "enforcement"], ["harness/desk-floor.js", "enforcement"], ["harness/agency-floor.js", "enforcement"],
  ["PROFILES/X.YML", "product-config"], ["HARNESS/DESK-FLOOR.JS", "enforcement"],
  [".agency/other.yml", "code"], ["profiles/sub.txt", "code"], ["profiles/new/x.yml", "code"], [".agency/project.yml.bak", "code"],
  ["src/l-floor.js", "enforcement"], ["src/l-ss.js", "enforcement"], ["src/l-hook.js", "enforcement"], ["src/l-af.js", "enforcement"],
  ["src/l-proj.yml", "product-config"], ["src/l-py.yml", "product-config"], ["src/l-pm.md", "product-config"],
  ["src/l-dir/project.yml", "product-config"], ["src/l-prof/x.yml", "product-config"],
]) t("AC-28 " + rel, want, cls(rel));
// a harness copy elsewhere on disk is row 2 too (enforcement files hold anywhere)
for (const n of ["session-start", "desk-hook", "desk-floor", "agency-floor"]) {
  let l; try { l = policy.classify(path.join(T, "ac28home", "elsewhere", "harness", n + ".js"), ctx).label; } catch (e) { l = "refused"; }
  t("AC-28 outside every root: harness/" + n + ".js", "enforcement", l);
}
process.exit(failed ? 1 : 0);
JS
out=$(node "$T/ac28.js" "$HERE" "$T" 2>&1); rc=$?
printf '%s\n' "$out" | grep -E '^FAIL ' || true
ok=$(printf '%s\n' "$out" | grep -c '^ok '); bad=$(printf '%s\n' "$out" | grep -c '^FAIL ')
pass=$((pass+ok)); fail=$((fail+bad))
if [ "$rc" -ne 0 ] && [ "$bad" -eq 0 ]; then fail=$((fail+1)); echo "FAIL  AC-28: driver stopped"; printf '%s\n' "$out" | tail -n 5; fi
if [ "$ok" -lt 26 ]; then fail=$((fail+1)); echo "FAIL  AC-28: too few cases ran ($ok)"; fi
echo "ok    AC-28 desk paths: $ok cases, $bad failed"

# --- spec 0022 T-1 (G-14): signature lookup from a linked worktree -------------------------------------------------------
# One temp main repo with a harness copy, a signed active spec and linked worktrees; the gate runs as the host hook
# (CLAUDE_PROJECT_DIR = the worktree) and company-run.sh runs against a stub `docker`. Records are signed with the throwaway key.
G="$T/g14"; NODE=$(command -v node); mkdir -p "$G/stubbin"
gg() { d=$1; shift; git -C "$d" -c user.email=t@t -c user.name=t -c commit.gpgsign=false "$@"; }
mkrepo() {   # <dir>: repo with a harness copy (throwaway pub key), signed specs/active/0001.md, src/a.cs; approvals/ ignored
  mkdir -p "$1/harness/bin" "$1/harness/keys" "$1/specs/active" "$1/specs/done" "$1/src"
  cp "$HERE"/*.js "$HERE"/*.json "$1/harness/" 2>/dev/null; cp "$HERE/bin/company-run.sh" "$1/harness/bin/"
  cp "$T/dkeys/ceo.pub.pem" "$1/harness/keys/"; printf 'approvals/\n' > "$1/.gitignore"; echo x > "$1/src/a.cs"
  printf '%s\n' '# Spec 0001' '- Status: Draft' '- Unlocks: `src/**`' > "$1/specs/active/0001.md"
  printf '%s\n' '# Spec 0000' '- Status: Draft' '- Unlocks: `src/**`' > "$1/specs/active/0000.md"
  ( cd "$1" && for s in 0001 0000; do "$NODE" "$HERE/approval.js" sign "specs/active/$s.md" approvals "$T/dkeys/ceo.key.pem" </dev/null >/dev/null; done )
  mv "$1/specs/active/0000.md" "$1/specs/done/0000.md"
  gg "$1" init -q -b main; gg "$1" add -A; gg "$1" commit -q -m init
}
mkrepo "$G/main"
for w in wt1 wt2 wt3 wt4a wt4b wt4c wt4d wt5a wt5b wt6 wt8; do gg "$G/main" worktree add -q -b "b-$w" "$G/$w" >/dev/null 2>&1; done
# gate(harness-dir, project-dir, path-var): allow | ask | deny, the host hook on a Write of src/a.cs
gate() {
  ev=$(printf '{"tool_name":"Write","cwd":"%s","permission_mode":"default","tool_input":{"file_path":"%s/src/a.cs","content":"x"}}' "$2" "$2")
  out=$(printf '%s' "$ev" | env -i PATH="${3:-$PATH}" HOME="$T/home" CLAUDE_PROJECT_DIR="$2" "$NODE" "$1/gate.js" --host 2>"$G/gate.err"); rc=$?
  if [ "$rc" -eq 2 ]; then echo deny; elif printf '%s' "$out" | grep -q '"ask"'; then echo ask; else echo allow; fi
}
notallow() { if [ "$1" = allow ]; then echo allowed; else echo refused; fi; }
GH="$G/main/harness"
t "G-14 AC-1 linked worktree, spec signed in the anchor: host hook allows"            allow "$(gate "$GH" "$G/wt1")"
echo extra >> "$G/wt2/specs/active/0001.md"
t "G-14 AC-2 linked worktree, spec unsigned (bytes changed): host hook asks"          ask   "$(gate "$GH" "$G/wt2")"
mkdir -p "$G/slowbin"; printf '#!/bin/sh\nsleep 3\nexec %s "$@"\n' "$(command -v git)" > "$G/slowbin/git"; chmod +x "$G/slowbin/git"
t "G-14 AC-3 lookup slower than 2 s: refused"                                         refused "$(notallow "$(gate "$GH" "$G/wt1" "$G/slowbin:$PATH")")"
t "G-14 AC-3 no git on PATH: refused"                                                 refused "$(notallow "$(gate "$GH" "$G/wt1" "/nonexistent")")"
printf 'gitdir: /nonexistent/x\n' > "$G/wt3/.git"
t "G-14 AC-3 broken .git file: refused"                                               refused "$(notallow "$(gate "$GH" "$G/wt3")")"
# forged sources: a fake repository holding a copy of a REAL record (valid under the harness key) and the same spec
mkdir -p "$G/fake/specs/active" "$G/fake/approvals"; cp "$G/main/specs/active/0001.md" "$G/fake/specs/active/"; cp "$G/main/approvals/"* "$G/fake/approvals/"
gg "$G/fake" init -q -b main; gg "$G/fake" add -A; gg "$G/fake" -c core.excludesFile=/dev/null commit -q -m f
gg "$G/fake" worktree add -q -b fw "$G/fakewt" >/dev/null 2>&1
cp "$G/fakewt/.git" "$G/wt4a/.git"
t "G-14 AC-4a .git file rewritten to a fake repository with a real record: unsigned"  refused "$(notallow "$(gate "$GH" "$G/wt4a")")"
printf '%s\n' "$G/fake/.git" > "$G/main/.git/worktrees/wt4b/commondir"
t "G-14 AC-4b commondir redirect to a fake repository: unsigned"                      refused "$(notallow "$(gate "$GH" "$G/wt4b")")"
# L-1: the fake repository's own worktree record lists the real worktree, so the fake vouches for it; the harness's main checkout lists it too and differs
gg "$G/main" worktree add -q -b b-wt4e "$G/wt4e" >/dev/null 2>&1
gg "$G/fake" worktree add -q -b fw2 "$G/fakewt2" >/dev/null 2>&1
printf '%s\n' "$G/wt4e/.git" > "$G/fake/.git/worktrees/fakewt2/gitdir"
printf 'gitdir: %s\n' "$G/fake/.git/worktrees/fakewt2" > "$G/wt4e/.git"
t "G-14 AC-4e fake anchor that lists the worktree, real record: unsigned"              refused "$(notallow "$(gate "$GH" "$G/wt4e")")"
# F-2: each anchor check alone refuses (the other checks would pass)
gg "$G/main" worktree add -q -b b-wt9a "$G/wt9a" >/dev/null 2>&1
# 4f: common dir not named .git (known gap 3, fail closed). Git resolves a symlinked x.git to .git itself, so the basename check cannot be
# isolated; this case (x.git a real copy) is refused by the basename and the git-dir checks together.
cp -R "$G/main/.git" "$G/main/x.git"; printf '%s\n' "$G/main/x.git" > "$G/main/.git/worktrees/wt9a/commondir"
t "G-14 AC-4f common dir not named .git: refused (known gap 3, fail closed)"          refused "$(notallow "$(gate "$GH" "$G/wt9a")")"
rm -rf "$G/main/x.git"; printf '../..\n' > "$G/main/.git/worktrees/wt9a/commondir"
t "G-14 AC-4f control: the same worktree with its real commondir: allowed"            allow "$(gate "$GH" "$G/wt9a")"
# 4g: the anchor's .git is a symlink to a directory (not a directory itself); the other checks would pass
mkrepo "$G/m2"; gg "$G/m2" worktree add -q -b b-wt9b "$G/wt9b" >/dev/null 2>&1
mv "$G/m2/.git" "$G/m2.real"; ln -s "$G/m2.real" "$G/m2/.git"; printf '%s\n' "$G/m2/.git" > "$G/m2.real/worktrees/wt9b/commondir"
t "G-14 AC-4g anchor .git is a symlink, not a directory: refused"                     refused "$(notallow "$(gate "$G/m2/harness" "$G/wt9b")")"
mv "$G/main/approvals" "$G/main/approvals.real"; ln -s approvals.real "$G/main/approvals"
t "G-14 AC-4c approvals/ in the anchor is a symlink: unsigned"                        refused "$(notallow "$(gate "$GH" "$G/wt1")")"
rm "$G/main/approvals"; mv "$G/main/approvals.real" "$G/main/approvals"
ln -s "$G/main/approvals" "$G/wt2/approvals"
t "G-14 AC-4c approvals/ in the worktree is a symlink, spec unsigned: unsigned"       refused "$(notallow "$(gate "$GH" "$G/wt2")")"
rm "$G/wt2/approvals"
rm "$G/wt4d/specs/active/0001.md"; cp "$G/main/specs/done/0000.md" "$G/wt4d/specs/active/0000.md"
t "G-14 AC-4d signed bytes of a done spec in the worktree's specs/active: unsigned"   refused "$(notallow "$(gate "$GH" "$G/wt4d")")"
mkdir -p "$G/wt5a/approvals"; echo junk > "$G/wt5a/approvals/junk.json"
t "G-14 AC-5 worktree with its own approvals/, spec signed in the anchor: allowed"    allow "$(gate "$GH" "$G/wt5a")"
mkdir -p "$G/wt5b/approvals"; cp "$G/main/approvals/"* "$G/wt5b/approvals/"; echo extra >> "$G/wt5b/specs/active/0001.md"
t "G-14 AC-5 worktree approvals/ with a copied record, spec changed: unsigned"        ask "$(gate "$GH" "$G/wt5b")"
t "G-14 AC-6 gate run from the harness copy inside a linked worktree: refused"        refused "$(notallow "$(gate "$G/wt6/harness" "$G/wt6")")"
# AC-7: installed project, harness repo apart from the product repo; only the product's main approvals/ counts
mkrepo "$G/hmain"; rm -rf "$G/hmain/approvals"; mkrepo "$G/pmain"; gg "$G/pmain" worktree add -q -b pw "$G/pwt" >/dev/null 2>&1
t "G-14 AC-7 installed project, product worktree, signed in product main: allowed"    allow "$(gate "$G/hmain/harness" "$G/pwt")"
# company-run.sh against a stub docker: the mode, the approvals mount, no approvals/ in the worktree
printf '#!/bin/sh\ncase "$1" in ps) echo company-proxy ;; run) echo "$*" >> "%s/docker.log" ;; esac\nexit 0\n' "$G" > "$G/stubbin/docker"; chmod +x "$G/stubbin/docker"
printf 'CLAUDE_CODE_OAUTH_TOKEN=fake-test-token-not-a-credential\n' > "$G/agent.env"; chmod 600 "$G/agent.env"
crun() { PATH="$G/stubbin:$PATH" COMPANY_TOKEN_FILE="$G/agent.env" COMPANY_NOTIFY=off sh "$G/main/harness/bin/company-run.sh" "$1" probe >/dev/null 2>"$G/crun.err"; grep -o 'mode=[a-z]*' "$G/crun.err" | head -n 1; }
: > "$G/docker.log"
t "G-14 company-run: signed linked worktree runs in build mode"                       mode=build "$(crun "$G/wt8")"
t "G-14 company-run: approvals mounted from the anchor, read-only"                    1 "$(grep -c -- "-v $(cd "$G/main" && pwd -P)/approvals:/work/approvals:ro" "$G/docker.log")"
t "G-14 AC-8 company-run twice: second run builds too"                                mode=build "$(crun "$G/wt8")"
t "G-14 AC-8 company-run: no approvals/ in the linked worktree afterwards"            no "$(if [ -e "$G/wt8/approvals" ]; then echo yes; else echo no; fi)"
# token file mode guard: 644 refused, 600 passes the guard
cp "$G/agent.env" "$G/agent644.env"; chmod 644 "$G/agent644.env"
cmode() { PATH="$G/stubbin:$PATH" COMPANY_TOKEN_FILE="$1" COMPANY_NOTIFY=off sh "$G/main/harness/bin/company-run.sh" "$G/wt8" probe >"$G/cmode.out" 2>&1; echo "rc=$?"; }
t "0022 company-run: token file mode 644 exits non-zero"                               rc=1 "$(cmode "$G/agent644.env")"
t "0022 company-run: token file mode 644 prints the mode message"                      1 "$(grep -c 'token file must be mode 600' "$G/cmode.out")"
t "0022 company-run: token file mode 600 passes the guard"                             rc=0 "$(cmode "$G/agent.env")"
t "0022 company-run: token file mode 600 reaches mode output"                          1 "$(grep -c '\[company-run\] mode=' "$G/cmode.out")"
t "G-14 company-run: unsigned linked worktree gives plan mode"                      mode=plan "$(crun "$G/wt2")"
cp -R "$G/wt1" "$G/notlisted"
t "G-14 AC-6 company-run: workspace not listed by git worktree list gives plan"       mode=plan "$(crun "$G/notlisted")"
crun6() { PATH="$G/stubbin:$PATH" COMPANY_TOKEN_FILE="$G/agent.env" COMPANY_NOTIFY=off sh "$G/wt6/harness/bin/company-run.sh" "$G/wt6" probe >/dev/null 2>"$G/crun.err"; grep -o 'mode=[a-z]*' "$G/crun.err" | head -n 1; }
t "G-14 AC-6 company-run: script run from a harness copy in a linked worktree gives plan" mode=plan "$(crun6)"
# L-3: a git slower than 2 s (it would answer correctly afterwards) must give plan, never build
crunslow() { PATH="$G/slowbin:$G/stubbin:$PATH" COMPANY_TOKEN_FILE="$G/agent.env" COMPANY_NOTIFY=off sh "$G/main/harness/bin/company-run.sh" "$1" probe >/dev/null 2>"$G/crun.err"; grep -o 'mode=[a-z]*' "$G/crun.err" | head -n 1; }
t "G-14 L-3 company-run: slow git on a signed linked worktree gives plan"             mode=plan "$(crunslow "$G/wt8")"
# L-2: no trusted approvals (not listed): an empty directory is mounted over /work/approvals, never the planted one
mkdir -p "$G/notlisted/approvals"; echo planted > "$G/notlisted/approvals/planted.json"; : > "$G/docker.log"
crun "$G/notlisted" >/dev/null
apmount=$(grep -o -- '-v [^ ]*:/work/approvals:ro' "$G/docker.log" | head -n 1 | sed 's/^-v //; s/:\/work\/approvals:ro$//')
t "G-14 L-2 company-run: plan mode mounts an approvals directory read-only"           yes "$([ -n "$apmount" ] && echo yes || echo no)"
t "G-14 L-2 company-run: that directory is not the workspace's approvals/"             yes "$([ "$apmount" != "$G/notlisted/approvals" ] && [ "$apmount" != "$(cd "$G/notlisted" && pwd -P)/approvals" ] && echo yes || echo no)"
t "G-14 L-2 company-run: the empty mountpoint is removed afterwards"                    no "$([ -e "$apmount" ] && echo yes || echo no)"

echo; if [ "$fail" -eq 0 ]; then echo "POLICY TESTS GREEN: $pass passed, 0 failed"; else echo "POLICY TESTS FAILED: $pass passed, $fail failed"; fi
[ "$fail" -eq 0 ]
