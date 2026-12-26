#!/bin/sh
# harness/test/lint-rules.sh: tests for the lint rules of spec 0004 (AC-6, AC-11, AC-13 lint parts; rule ids in spec §9).
# A fixture is a copy, in a temp dir, of the tracked repository tree (the working-tree files `git ls-files` lists) plus
# only the change under test, so every other lint rule passes on it. lint.js reads the fixture through COMPANY_LINT_ROOT.
# Every negative case asserts exit 1, the FAIL line of its own rule id, and that no other rule fails.
set -u
# FL51-1: no background git maintenance in the temporary repositories; it races the rm -rf of fresh().
export GIT_CONFIG_COUNT=2 GIT_CONFIG_KEY_0=gc.auto GIT_CONFIG_VALUE_0=0 GIT_CONFIG_KEY_1=maintenance.auto GIT_CONFIG_VALUE_1=false
HERE=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
REPO=$(dirname "$HERE")
LINT="$HERE/bin/lint.js"
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
pass=0; fail=0
BASE="$T/base"; C="$T/c"

t() { # t <name> <expected> <actual>
  if [ "$2" = "$3" ]; then pass=$((pass+1)); echo "ok    $1"; else fail=$((fail+1)); echo "FAIL  $1 (expected $2, got $3)"; fi
}

# --- fixture base: the tracked tree, copied file by file ------------------------------------
mkdir -p "$BASE"
node -e '
const fs = require("fs"), path = require("path"), cp = require("child_process");
const [repo, dst] = process.argv.slice(1);
const names = cp.execFileSync("git", ["-C", repo, "ls-files", "-z"], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }).split("\0").filter(Boolean);
let n = 0;
for (const f of names) {
  const from = path.join(repo, f), to = path.join(dst, f);
  let st; try { st = fs.lstatSync(from); } catch { continue; }           // tracked, deleted in the working tree
  fs.mkdirSync(path.dirname(to), { recursive: true });
  if (st.isSymbolicLink()) fs.symlinkSync(fs.readlinkSync(from), to); else if (st.isFile()) fs.copyFileSync(from, to); else continue;
  n++;
}
console.log(n);
' "$REPO" "$BASE" > "$T/base.count" 2> "$T/base.err"
n=$(cat "$T/base.count")
if [ "${n:-0}" -ge 50 ] 2>/dev/null; then pass=$((pass+1)); echo "ok    fixture base: $n tracked files copied"; else fail=$((fail+1)); echo "FAIL  fixture base not built: $(head -n 2 "$T/base.err")"; fi

fresh() { rm -rf "$C"; cp -R "$BASE" "$C"; }
lintrun() { if [ -n "${LINTCI:-}" ]; then CI=true node "$LINT"; else env -u CI node "$LINT"; fi; } # CI only via lintci
lint() { # lint <root|->: runs lint.js, output in $T/out, exit code in $rc
  if [ "$1" = "-" ]; then ( unset COMPANY_LINT_ROOT; lintrun ) > "$T/out" 2>&1; rc=$?
  else COMPANY_LINT_ROOT="$1" lintrun > "$T/out" 2>&1; rc=$?; fi
}
has()  { if grep -Eq "$1" "$T/out"; then echo yes; else echo no; fi; }
fails() { grep -c '^FAIL ' "$T/out"; }
others() { grep '^FAIL ' "$T/out" | grep -Evc "^FAIL  $1( |:|\$)"; }
neg() { # neg <name> <rule id>: the fixture in $C must fail with that rule and no other
  lint "$C"
  t "$1: exit 1" 1 "$rc"
  t "$1: FAIL  $2" yes "$(has "^FAIL  $2( |:|\$)")"
  t "$1: no other rule fails" 0 "$(others "$2")"
}
# spec 0010 REQ-6: the fixture builds its own active spec, so a copy whose specs/active/ is absent works too
mkdir -p "$BASE/specs/active"; rm -f "$BASE/specs/active/"*.md
printf '%s\n' '# Spec 0001: lint fixture' '- Status: Active' '- Unlocks: `evals/y.md`' '' '## 1. Intent' 'x' > "$BASE/specs/active/0001-lint-fixture.md"
ACTIVE=$(cd "$BASE" 2>/dev/null && ls specs/active/*.md 2>/dev/null | head -n 1)
ceil() { # ceil <root> <js on the ceilings `o`, with size(<skill>)>: rewrites <root>/harness/skill-ceilings.js (spec 0057)
  node -e 'const fs=require("fs"),path=require("path");const r=process.argv[1],f=path.join(r,"harness","skill-ceilings.js");const o=require(f);const size=(n)=>fs.statSync(path.join(r,".claude","skills",n,"SKILL.md")).size;new Function("o","size",process.argv[2])(o,size);fs.writeFileSync(f,"module.exports = "+JSON.stringify(o,null,2)+";\n");' "$1" "$2"
}
ceil "$BASE" 'o["graph-usage"] += 200;' # spec 0057 §7.4: room for the 0037 AC-6 description cases
unlocks() { # unlocks <value>: replaces the Unlocks: line of the active spec in $C
  sed "s|^- Unlocks: .*\$|- Unlocks: $1|" "$C/$ACTIVE" > "$T/spec.tmp" && cp "$T/spec.tmp" "$C/$ACTIVE"
}
draft() { # draft <value>: adds one draft spec with that Unlocks: line to $C
  mkdir -p "$C/specs/draft"
  printf '%s\n' '# Spec 9999: lint case' '- Status: Draft' "- Unlocks: $1" '' '## 1. Intent' 'x' > "$C/specs/draft/9999-lint-case.md"
}
jedit() { # jedit <file> <js statements on `j`>: edits a JSON file in $C
  node -e 'const fs=require("fs");const f=process.argv[1];const j=JSON.parse(fs.readFileSync(f,"utf8"));new Function("j",process.argv[2])(j);fs.writeFileSync(f,JSON.stringify(j,null,2)+"\n");' "$C/$1" "$2"
}
HOSTSET=".claude/settings.json"; CONTSET="harness/container-settings.json"; FX="harness/test/fixtures"

t "fixture base has one active spec with an Unlocks: line" 1 "$(grep -c '^- Unlocks: ' "$BASE/$ACTIVE" 2>/dev/null)"

# --- AC-6: COMPANY_LINT_ROOT, baseline, real repository --------------------------------------
fresh; lint "$C"
t "AC-6 baseline fixture: exit 0" 0 "$rc"
t "AC-6 baseline fixture: no FAIL line" 0 "$(fails)"
t "AC-6 override: first line is LINT ROOT OVERRIDDEN: <path>" "LINT ROOT OVERRIDDEN: $C" "$(head -n 1 "$T/out")"
t "AC-6 baseline fixture: header rule reports ok" yes "$(has '^ok    unlocks-header')"
t "AC-6 baseline fixture: row-2 rule reports ok" yes "$(has '^ok    unlocks-row2')"
t "AC-11 baseline fixture: wrapper rule reports ok" yes "$(has '^ok    hook-wrapper')"
t "AC-13 baseline fixture: fixture rule reports ok" yes "$(has '^ok    fixture-sanitized')"
lint -
t "AC-6 real repository: exit 0" 0 "$rc"
t "AC-6 real repository: no override line" no "$(has '^LINT ROOT OVERRIDDEN')"
t "AC-6 real repository: no FAIL line" 0 "$(fails)"
# the override really moves the root: an empty directory cannot pass
mkdir -p "$T/empty"; lint "$T/empty"
t "AC-6 override to an empty directory does not lint the real repository" no "$(if [ "$rc" -eq 0 ]; then echo yes; else echo no; fi)"

# check unsets the override before lint runs (asserted on the file text)
CHK="$HERE/bin/check"
u=$(grep -n '^unset COMPANY_LINT_ROOT' "$CHK" | head -n 1 | cut -d: -f1)
l=$(grep -n 'bin/lint\.js"' "$CHK" | grep -n 'step ' | head -n 1 | cut -d: -f2)
t "AC-6 check unsets COMPANY_LINT_ROOT" yes "$(if [ -n "$u" ]; then echo yes; else echo no; fi)"
t "AC-6 check unsets it before the lint step" yes "$(if [ -n "$u" ] && [ -n "$l" ] && [ "$u" -lt "$l" ]; then echo yes; else echo no; fi)"
t "check runs lint-rules.sh" yes "$(if grep -q 'test/lint-rules\.sh' "$CHK"; then echo yes; else echo no; fi)"

# --- AC-6: Unlocks: header rule (active FAIL) ------------------------------------------------
for v in '`harness/test/{a,b}.sh`' '`templates/[ab].md`' '`!templates/x.md`' '`../x`' '`/abs/x`' '`~/x`' '`$X/y`' '`templates/a**`' '`./templates/x.md`' '`templates/x.md`, , `evals/y.md`'; do
  fresh; unlocks "$v"; neg "AC-6 active spec, invalid header $v" unlocks-header
done
fresh; printf '%s\n' '# Spec' '- Unlocks: `templates/x.md`' '- Unlocks: `evals/y.md`' '' '## 1. Intent' 'x' > "$C/specs/active/0002-twice.md"
neg "AC-6 active spec, Unlocks: twice" unlocks-header
fresh; unlocks '`templates/x.md`, `evals/**`'; lint "$C"
t "AC-6 active spec, valid product-config globs: exit 0" 0 "$rc"

# --- AC-6: row-2 overlap rule (active FAIL) --------------------------------------------------
for v in '`harness/**`' '`.claude/**`' '`**/CLAUDE.md`' '`harness/*.js`' '`harness/bin/*.sh`' '`**`' '`.github/**`' '`harness/keys/*`' 'HARNESS/GATE.JS'; do
  fresh; unlocks "$v"; neg "AC-6 active spec, glob reaches enforcement $v" unlocks-row2
done
# a sample-list path that is no file of the tree still counts
fresh; unlocks '`.claude/commands/*.md`'; neg "AC-6 active spec, glob reaches a sample-list path" unlocks-row2
fresh; unlocks '`harness/x.js`'; lint "$C"; t "AC-17 active spec, exact path of a future harness script is valid: exit 0" 0 "$rc"
# --- AC-17 (delta 2026-11-22): an exact path may open an enforcement file, a glob never does --
# The three literal items that left the two lines above are valid now; each has a glob twin that still fails.
t "AC-17 exact harness/x.js: no FAIL line" 0 "$(fails)"
t "AC-17 exact harness/x.js: row-2 rule reports ok" yes "$(has '^ok    unlocks-row2')"
fresh; unlocks '`.mcp.json`'; lint "$C"
t "AC-17 exact .mcp.json: exit 0" 0 "$rc"
t "AC-17 exact .mcp.json: no FAIL line" 0 "$(fails)"
fresh; unlocks '`templates/**`, `harness/container-settings.json`'; lint "$C"
t "AC-17 exact harness/container-settings.json next to a product-config glob: exit 0" 0 "$rc"
t "AC-17 exact harness/container-settings.json: no FAIL line" 0 "$(fails)"
fresh; unlocks '`CLAUDE.md`, `harness/gate.js`, `harness/x.js`, `.mcp.json`, `harness/container-settings.json`, `templates/**`'; lint "$C"
t "AC-17 six entries, five exact enforcement paths: exit 0" 0 "$rc"
t "AC-17 six entries: no FAIL line" 0 "$(fails)"
t "AC-17 six entries: row-2 rule reports ok" yes "$(has '^ok    unlocks-row2')"
for v in '`CLAUDE.m?`' '`harness/gate.j*`' '`harness/?.js`' '`.mcp.jso?`' '`templates/**`, `harness/container-settings.jso?`'; do
  fresh; unlocks "$v"; neg "AC-17 active spec, glob twin reaches enforcement $v" unlocks-row2
done
for v in '`approvals/x.json`' '`.git/config`' '`harness/keys/ceo.pub.pem`' '`src/approvals/x.json`' '`.claude/settings.local.json`' '`harness/bin/ceo-keygen.sh`' '`CLAUDE.md`, `harness/keys/k.pem`'; do
  fresh; unlocks "$v"; neg "AC-17 active spec, locked literal $v" unlocks-row2
  t "AC-17 locked literal $v: the message says no header opens it" yes "$(has '^FAIL  unlocks-row2 .*no header opens signatures, keys or git metadata')"
done
for v in '`claude.md`' '`Harness/Gate.js`' '`.MCP.json`' '`CLAUDE.md`, `harness/GUARD.js`'; do
  fresh; unlocks "$v"; neg "AC-17 active spec, wrongly cased literal $v" unlocks-row2
done
fresh; draft '`harness/keys/ceo.pub.pem`'; lint "$C"
t "AC-17 draft, locked literal: exit 0" 0 "$rc"
t "AC-17 draft, locked literal: WARN  unlocks-row2" yes "$(has '^WARN  unlocks-row2( |:)')"
t "AC-17 draft, locked literal: the WARN line names the draft" yes "$(has '^WARN  unlocks-[a-z0-9]* "specs/draft/9999')"
t "AC-17 draft, locked literal: no FAIL line" 0 "$(fails)"
fresh; draft '`CLAUDE.md`'; lint "$C"
t "AC-17 draft, exact CLAUDE.md: exit 0" 0 "$rc"
t "AC-17 draft, exact CLAUDE.md: no WARN line for it" no "$(has '^WARN  unlocks-[a-z0-9]* "specs/draft/9999')"
t "AC-17 draft, exact CLAUDE.md: no FAIL line" 0 "$(fails)"
fresh; draft '`CLAUDE.m?`'; lint "$C"
t "AC-17 draft, glob twin: WARN  unlocks-row2 names the draft" yes "$(has '^WARN  unlocks-row2 "specs/draft/9999')"
# carve-outs stay unlockable: no false alarm
fresh; unlocks '`.claude/agents/**`, `.claude/skills/**`, `.claude/rules/**`, `harness/test/**`, `harness/bin/check`, `harness/bin/lint.js`'; lint "$C"
t "AC-6 active spec, product-config globs under .claude/ and harness/: exit 0" 0 "$rc"
t "AC-6 active spec, product-config globs: no FAIL line" 0 "$(fails)"

# --- AC-6 / Ruling R-10: drafts get WARN -----------------------------------------------------
fresh; draft '`harness/test/{a,b}.sh`'; lint "$C"
t "R-10 draft, invalid header: exit 0" 0 "$rc"
t "R-10 draft, invalid header: WARN  unlocks-header" yes "$(has '^WARN  unlocks-header( |:)')"
t "R-10 draft, invalid header: no FAIL line" 0 "$(fails)"
fresh; draft '`harness/**`'; lint "$C"
t "R-10 draft, glob reaches enforcement: exit 0" 0 "$rc"
t "R-10 draft, glob reaches enforcement: WARN  unlocks-row2" yes "$(has '^WARN  unlocks-row2( |:)')"
t "R-10 draft, glob reaches enforcement: no FAIL line" 0 "$(fails)"
fresh; draft '`templates/x.md`'; lint "$C"
t "R-10 draft, valid header: no WARN for it" no "$(has '^WARN  unlocks-[a-z0-9]* "specs/draft/9999')"

# --- AC-11: hook-wrapper rule ----------------------------------------------------------------
W='|| exit 2'
fresh; jedit "$HOSTSET" 'for (const e of j.hooks.PreToolUse) for (const h of e.hooks) if (e.matcher === "Bash") h.command = h.command.replace(" || exit 2", "");'
neg "AC-11 host guard command for Bash without the wrapper" hook-wrapper
fresh; jedit "$HOSTSET" 'for (const e of j.hooks.PreToolUse) for (const h of e.hooks) if (/Write/.test(e.matcher || "")) h.command = h.command.replace(" || exit 2", "");'
neg "AC-11 host guard command for file tools without the wrapper" hook-wrapper
fresh; jedit "$HOSTSET" 'for (const e of j.hooks.PreToolUse) for (const h of e.hooks) h.command = h.command.replace("|| exit 2", "|| exit 1");'
neg "AC-11 host guard command with exit 1 instead of exit 2" hook-wrapper
fresh; jedit "$HOSTSET" 'for (const e of j.hooks.PreToolUse) for (const h of e.hooks) h.command = h.command.replace(" || exit 2", " || exit 2; true");'
neg "AC-11 host guard command where the wrapper is not the suffix" hook-wrapper
fresh; jedit "$HOSTSET" 'j.hooks.PreToolUse.push({ matcher: "NotebookEdit", hooks: [{ type: "command", command: "node \"$CLAUDE_PROJECT_DIR/harness/gate.js\" --host" }] });'
neg "AC-11 host gate command without the wrapper" hook-wrapper
fresh; jedit "$HOSTSET" 'j.hooks.PreToolUse.push({ matcher: "NotebookEdit", hooks: [{ type: "command", command: "node \"$CLAUDE_PROJECT_DIR/harness/gate.js\" --host || exit 2" }] });'; lint "$C"
t "AC-11 host gate command with the wrapper: hook-wrapper does not fail" no "$(has '^FAIL  hook-wrapper')"
fresh; jedit "$HOSTSET" 'for (const e of j.hooks.Stop) for (const h of e.hooks) h.command += " || exit 2";'
neg "AC-11 host stop command with the wrapper" hook-wrapper
fresh; jedit "$CONTSET" 'for (const e of j.hooks.PreToolUse) for (const h of e.hooks) h.command = h.command.replace(" || exit 2", "");'
neg "AC-11 container gate command without the wrapper" hook-wrapper
t "AC-11 the wrapper text is present in the tracked settings" yes "$(if grep -qF "$W" "$BASE/$HOSTSET" && grep -qF "$W" "$BASE/$CONTSET"; then echo yes; else echo no; fi)"

# --- AC-13: fixture-sanitized rule -----------------------------------------------------------
FIRST=$(cd "$BASE/$FX" 2>/dev/null && ls *.json 2>/dev/null | head -n 1)
t "AC-13 the tracked tree has a fixture to test with" yes "$(if [ -n "$FIRST" ]; then echo yes; else echo no; fi)"
fresh; jedit "$FX/$FIRST" 'j.cwd = "/Users/" + "someone/project";'
neg "AC-13 fixture with a /Users/ path" fixture-sanitized
fresh; jedit "$FX/$FIRST" 'j.cwd = "/home/" + "someone/project";'
neg "AC-13 fixture with a /home/<name> path" fixture-sanitized
fresh; jedit "$FX/$FIRST" 'j.session_id = ["0f8fad5b", "d9cb", "469f", "a165", "70867728950e"].join("-");'
neg "AC-13 fixture with a UUID" fixture-sanitized
fresh; jedit "$FX/$FIRST" 'j.session_id = ["0F8FAD5B", "D9CB", "469F", "A165", "70867728950E"].join("-");'
neg "AC-13 fixture with an upper-case UUID" fixture-sanitized
fresh; printf '%s\n' '{ "cwd": "/work/agency", ' > "$C/$FX/broken.json"
neg "AC-13 fixture that does not parse" fixture-sanitized
fresh; printf '%s\n' '{ "transcript_path": "/Users/'"x"'/t.jsonl" }' > "$C/$FX/extra.json"
neg "AC-13 a new fixture file with a home path" fixture-sanitized
fresh; rm -f "$C/$FX"/*.json
neg "AC-13 no fixture left" fixture-sanitized
fresh; jedit "$FX/$FIRST" 'j.cwd = "/home-dir/project"; j.note = "abcdef12-34";'; lint "$C"
t "AC-13 sanitized placeholders pass" no "$(has '^FAIL  fixture-sanitized')"

# --- AC-14: texts-0004 rule (README and template parts) --------------------------------------
# redit <file> <js expression on the text `s`>: rewrites a text file in $C; prints yes when the text changed (a case
# whose edit changes nothing would test nothing).
redit() {
  node -e 'const fs=require("fs");const f=process.argv[1];const s=fs.readFileSync(f,"utf8");const o=new Function("s","return ("+process.argv[2]+");")(s);fs.writeFileSync(f,o);process.stdout.write(o!==s?"yes":"no");' "$C/$1" "$2" 2>/dev/null || printf error
}
tneg() { # tneg <name> <file> <edit> <message pattern>: the edited fixture fails texts-0004 alone, with that message
  fresh; t "$1: the edit changed the file" yes "$(redit "$2" "$3")"
  neg "$1" texts-0004
  t "$1: the message" yes "$(has "^FAIL  texts-0004 .*$4")"
}
RD="harness/README.md"; TT="templates/spec-tam.md"; TQ="templates/spec-hizli.md"
fresh; lint "$C"
t "AC-14 baseline fixture: texts rule reports ok" yes "$(has '^ok    texts-0004')"
# Ruling P-5: the cases T-8 ran by hand, now permanent (checks written in T-8)
tneg "AC-14 README without the section Bilinen boşluklar" "$RD" 's.replace("\n## Bilinen boşluklar\n", "\n## Bilinen eksikler\n")' "section '## Bilinen boşluklar' missing"
tneg "AC-14 README gap table without the row G-7" "$RD" 's.split("\n").filter((l) => !l.startsWith("| G-7 |")).join("\n")' "lacks G-7(;|\$)"
tneg "AC-14 README gap table without the row G-22 (the mention G-1..G-22 is no row)" "$RD" 's.split("\n").filter((l) => !l.startsWith("| G-22 |")).join("\n")' "lacks G-22(;|\$)"
tneg "AC-14 README row G-2 moved out of the section" "$RD" '((l) => l.filter((x) => !x.startsWith("| G-2 |")).join("\n") + "\n## Ek\n\n" + l.find((x) => x.startsWith("| G-2 |")) + "\n")(s.split("\n"))' "lacks G-2(;|\$)"
tneg "AC-14 README without the section Yol sınıfları" "$RD" 's.replace("\n## Yol sınıfları\n", "\n## Yollar\n")' "section '## Yol sınıfları' missing"
tneg "AC-14 README without the strength order" "$RD" 's.split("hard-deny > enforcement > product-config").join("hard-deny > product-config > enforcement")' "lacks the strength order"
tneg "AC-14 README without the two-path rule name" "$RD" 's.split("stronger class wins").join("the stronger one wins")' "lacks the rule 'classify both"
tneg "AC-14 spec-tam template without the Unlocks: line" "$TT" 's.split("\n").filter((l) => !l.startsWith("- Unlocks: ")).join("\n")' "templates/spec-tam.md: the header must carry .* found 0"
tneg "AC-14 spec-hizli template with the Unlocks: line twice" "$TQ" 's.replace(/^(- Unlocks: .*)$/m, "$1\n$1")' "templates/spec-hizli.md: the header must carry .* found 2"
tneg "AC-14 spec-hizli template with the Unlocks: line below the first section" "$TQ" '((l) => l.filter((x) => !x.startsWith("- Unlocks: ")).join("\n") + "\n" + l.find((x) => x.startsWith("- Unlocks: ")) + "\n")(s.split("\n"))' "templates/spec-hizli.md: the header must carry .* found 0"
# delta 2026-11-22 (T-8b): the three README sections of the delta and the G-1 row
EXACT='an exact path may open an enforcement file, a glob never does'
BLOCKHEAD='ENFORCEMENT FILES THIS SIGNATURE OPENS'
tneg "AC-14 README Yol sınıfları without the rule name of 7.3" "$RD" 's.split("an exact path may open an enforcement file").join("an exact path opens an enforcement file")' "'## Yol sınıfları' lacks the rule '$EXACT'"
tneg "AC-14 README rule name of 7.3 only in another section" "$RD" 's.split("an exact path may open an enforcement file").join("an exact path opens an enforcement file") + "\n## Ek\n\nan exact path may open an enforcement file, a glob never does\n"' "'## Yol sınıfları' lacks the rule '$EXACT'"
tneg "AC-14 README without the section CEO nerede ve nasıl imzalar" "$RD" 's.replace("\n## CEO nerede ve nasıl imzalar\n", "\n## İmza\n")' "section '## CEO nerede ve nasıl imzalar' missing"
tneg "AC-14 README signing section without the block heading" "$RD" 's.split("ENFORCEMENT FILES THIS SIGNATURE OPENS").join("ENFORCEMENT FILES")' "'## CEO nerede ve nasıl imzalar' lacks '$BLOCKHEAD'"
tneg "AC-14 README block heading only in another section" "$RD" 's.split("ENFORCEMENT FILES THIS SIGNATURE OPENS").join("ENFORCEMENT FILES") + "\n## Ek\n\nENFORCEMENT FILES THIS SIGNATURE OPENS\n"' "'## CEO nerede ve nasıl imzalar' lacks '$BLOCKHEAD'"
tneg "AC-14 README without the section İzin kipi ve onay penceresi" "$RD" 's.replace("\n## İzin kipi ve onay penceresi\n", "\n## Kipler\n")' "section '## İzin kipi ve onay penceresi' missing"
tneg "AC-14 README section İzin kipi as a level-3 heading" "$RD" 's.replace("\n## İzin kipi ve onay penceresi\n", "\n### İzin kipi ve onay penceresi\n")' "section '## İzin kipi ve onay penceresi' missing"
tneg "AC-14 README G-1 row without Unlocks:" "$RD" 's.split("\n").map((l) => (l.startsWith("| G-1 |") ? l.split("Unlocks:").join("başlık") : l)).join("\n")' "G-1 row .* lacks 'Unlocks:'"

# --- AC-12 (T-9): host-gate-owner rule -------------------------------------------------------
# WIRE writes the hook set of AC-12 into the fixture, so each case below starts from the target wiring whatever the
# tracked settings hold; the tracked settings themselves are asserted at the end of this block.
LOOPC='{ type: "command", command: "node \"$CLAUDE_PROJECT_DIR/harness/loop.js\"" }'
GUARDC='{ type: "command", command: "node \"$CLAUDE_PROJECT_DIR/harness/guard.js\" || exit 2" }'
GATEC='{ type: "command", command: "node \"$CLAUDE_PROJECT_DIR/harness/gate.js\" --host || exit 2" }'
FT='Write|Edit|MultiEdit|NotebookEdit'
WIRE="j.hooks.PreToolUse = [{ hooks: [$LOOPC] }, { matcher: \"Bash\", hooks: [$GUARDC] }, { matcher: \"$FT\", hooks: [$GATEC] }];"
wired() { fresh; jedit "$HOSTSET" "$WIRE $1"; } # wired <js statements on `j`>: the target wiring plus one change
wired ''; lint "$C"
t "AC-12 target wiring: exit 0" 0 "$rc"
t "AC-12 target wiring: no FAIL line" 0 "$(fails)"
t "AC-12 target wiring: owner rule reports ok" yes "$(has '^ok    host-gate-owner')"
t "AC-12 target wiring: wrapper rule reports ok" yes "$(has '^ok    hook-wrapper')"
# the wiring before T-9: the guard on the file tools, no host gate
wired "j.hooks.PreToolUse[2].hooks = [$GUARDC];"
neg "AC-12 guard on the file tools and no host gate (the wiring before T-9)" host-gate-owner
# the host gate is missing for one of the four tools, or for all
for m in 'Edit|MultiEdit|NotebookEdit' 'Write|MultiEdit|NotebookEdit' 'Write|Edit|NotebookEdit' 'Write|Edit|MultiEdit'; do
  wired "j.hooks.PreToolUse[2].matcher = \"$m\";"
  neg "AC-12 host gate wired for $m only" host-gate-owner
done
wired 'j.hooks.PreToolUse.pop();'
neg "AC-12 no host gate entry" host-gate-owner
wired 'j.hooks.PreToolUse[2].matcher = "Bash";'
neg "AC-12 host gate wired for Bash instead of the file tools" host-gate-owner
wired 'j.hooks.PreToolUse[2].hooks[0].command = j.hooks.PreToolUse[2].hooks[0].command.replace(" --host", "");'
neg "AC-12 gate.js on the file tools without --host" host-gate-owner
wired 'j.hooks.PreToolUse[2].hooks[0].command = j.hooks.PreToolUse[2].hooks[0].command.replace("gate.js", "gate2.js");'
neg "AC-12 another script in place of gate.js" host-gate-owner
# one owner: no other file-tool entry runs the guard, or the gate in another form
for m in "$FT" 'Write' 'Edit' 'MultiEdit' 'NotebookEdit' 'Write|Edit' '*' 'Edit.*'; do
  wired "j.hooks.PreToolUse.push({ matcher: \"$m\", hooks: [$GUARDC] });"
  neg "AC-12 guard also wired for matcher $m" host-gate-owner
done
wired "j.hooks.PreToolUse.push({ hooks: [$GUARDC] });"
neg "AC-12 guard also wired with no matcher (all tools)" host-gate-owner
wired "j.hooks.PreToolUse[2].hooks.push($GUARDC);"
neg "AC-12 guard as a second hook of the gate's entry" host-gate-owner
wired "j.hooks.PreToolUse[1].matcher = \"Bash|Edit\";"
neg "AC-12 the Bash entry of the guard also matches Edit" host-gate-owner
wired 'j.hooks.PreToolUse.push({ matcher: "Write", hooks: [{ type: "command", command: "node \"$CLAUDE_PROJECT_DIR/harness/gate.js\" || exit 2" }] });'
neg "AC-12 a second file-tool entry runs gate.js without --host" host-gate-owner
# the guard is not wired for Bash
wired 'j.hooks.PreToolUse[1].matcher = "Read";'
neg "AC-12 guard wired for Read, not for Bash" host-gate-owner
wired 'j.hooks.PreToolUse.splice(1, 1);'; lint "$C"
t "AC-12 no guard entry: exit 1" 1 "$rc"
t "AC-12 no guard entry: FAIL  host-gate-owner" yes "$(has '^FAIL  host-gate-owner( |:|$)')"
wired 'j.hooks.PreToolUse[1].hooks[0].command = j.hooks.PreToolUse[1].hooks[0].command.replace("guard.js", "gate.js");'; lint "$C"
t "AC-12 gate.js in place of the guard on Bash: exit 1" 1 "$rc"
t "AC-12 gate.js in place of the guard on Bash: FAIL  host-gate-owner" yes "$(has '^FAIL  host-gate-owner( |:|$)')"
wired 'delete j.hooks.PreToolUse;'; lint "$C"
t "AC-12 no PreToolUse hooks: exit 1" 1 "$rc"
t "AC-12 no PreToolUse hooks: FAIL  host-gate-owner" yes "$(has '^FAIL  host-gate-owner( |:|$)')"
# the wrapper stays the business of hook-wrapper: the owner rule reads which script runs, not how the command ends
wired 'j.hooks.PreToolUse[2].hooks[0].command = j.hooks.PreToolUse[2].hooks[0].command.replace(" || exit 2", "");'
neg "AC-12 host gate without the wrapper fails the wrapper rule alone" hook-wrapper
# the same owner written in another shape is still one owner (Ruling in the T-9 report)
wired "j.hooks.PreToolUse.pop(); for (const m of [\"Write\", \"Edit\", \"MultiEdit\", \"NotebookEdit\"]) j.hooks.PreToolUse.push({ matcher: m, hooks: [$GATEC] });"; lint "$C"
t "AC-12 host gate as one entry per file tool: exit 0" 0 "$rc"
t "AC-12 host gate as one entry per file tool: owner rule reports ok" yes "$(has '^ok    host-gate-owner')"
wired "j.hooks.PreToolUse.push({ matcher: \"NotebookEdit\", hooks: [$GATEC] });"; lint "$C"
t "AC-12 the host gate command twice for one tool is a second owner (QA D-1)" yes "$(has '^FAIL  host-gate-owner')"
t "AC-12 the host gate command twice for one tool: exit 1" 1 "$rc"
t "AC-12 the host gate command twice for one tool: no other rule fails" 0 "$(others host-gate-owner)"
t "AC-12 the host gate command twice for one tool: the line names the tool and the count" yes "$(has 'NotebookEdit runs the host gate \(gate\.js --host\) 2 times')"
for m in "$FT" 'Write' '*' 'Edit.*'; do
  wired "j.hooks.PreToolUse.push({ matcher: \"$m\", hooks: [$GATEC] });"
  neg "AC-12 a second entry runs the host gate for matcher $m" host-gate-owner
done
wired "j.hooks.PreToolUse.push({ hooks: [$GATEC] });"
neg "AC-12 a second entry runs the host gate with no matcher (all tools)" host-gate-owner
wired "j.hooks.PreToolUse[2].hooks.push($GATEC);"
neg "AC-12 the host gate command twice in the gate's own entry" host-gate-owner
# a duplicate without the wrapper fails lint too, under hook-wrapper's id (the T-7 case of AC-11 above pins that id alone)
wired 'j.hooks.PreToolUse.push({ matcher: "Write", hooks: [{ type: "command", command: "node \"$CLAUDE_PROJECT_DIR/harness/gate.js\" --host" }] });'; lint "$C"
t "AC-12 a second host gate entry without the wrapper: exit 1 (no duplicate passes lint)" 1 "$rc"
t "AC-12 a second host gate entry without the wrapper: FAIL  hook-wrapper" yes "$(has '^FAIL  hook-wrapper( |:|$)')"
# QA's reproduction (spec 0004 T-11, D-1) on a copy of the tracked tree: green once a duplicate fails the rule
t "AC-12 QA repro qa-0004-owner-duplicate.js: exit 0" 0 "$(env -u CI node "$HERE/test/qa-0004-owner-duplicate.js" > "$T/qa-owner.out" 2>&1; echo $?)"
t "AC-12 QA repro qa-0004-owner-duplicate.js: 4 cases ran, none failed" 4,0 "$(grep -c '^ok    ' "$T/qa-owner.out"),$(grep -c '^FAIL  ' "$T/qa-owner.out")"
# the tracked settings are the wiring of AC-12, entry by entry
fresh; lint "$C"
t "AC-12 baseline fixture: owner rule reports ok" yes "$(has '^ok    host-gate-owner')"
wiring() { # wiring <js expression on the hooks object `h`, with cmds(entries) = their command strings>: yes | no
  node -e 'const h = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")).hooks || {};
    const cmds = (entries) => (entries || []).flatMap((e) => (e.hooks || []).map((x) => x.command));
    process.stdout.write(new Function("h", "cmds", "return (" + process.argv[2] + ");")(h, cmds) ? "yes" : "no");' "$BASE/$HOSTSET" "$1" 2>/dev/null || printf error
}
t "AC-12 tracked settings: one entry for the four file tools, and it runs the host gate command alone" yes \
  "$(wiring '((f) => f.length === 1 && f[0].hooks.length === 1 && f[0].hooks[0].type === "command" && f[0].hooks[0].command === "node \"$CLAUDE_PROJECT_DIR/harness/gate.js\" --host || exit 2")(h.PreToolUse.filter((e) => e.matcher === "Write|Edit|MultiEdit|NotebookEdit"))')"
t "AC-12 tracked settings: the guard runs for Bash only, with the wrapper" yes \
  "$(wiring '((g) => g.length === 1 && g[0].matcher === "Bash" && g[0].hooks.length === 1 && g[0].hooks[0].command === "node \"$CLAUDE_PROJECT_DIR/harness/guard.js\" || exit 2")(h.PreToolUse.filter((e) => /guard\.js/.test(JSON.stringify(e))))')"
t "AC-12 tracked settings: gate.js runs in no other entry" 1 "$(grep -c 'gate\.js' "$BASE/$HOSTSET")"
t "AC-12 tracked settings: three PreToolUse entries (loop, guard, gate)" yes "$(wiring 'h.PreToolUse.length === 3')"
t "AC-12 tracked settings: loop for all tools as today" yes \
  "$(wiring '((l) => l.length === 1 && l[0].matcher === undefined && cmds(l).join() === "node \"$CLAUDE_PROJECT_DIR/harness/loop.js\"")(h.PreToolUse.filter((e) => /loop\.js/.test(JSON.stringify(e))))')"
t "AC-12 tracked settings: notify as today" yes "$(wiring 'cmds(h.Notification).join() === "node \"$CLAUDE_PROJECT_DIR/harness/notify.js\""')"
t "AC-12 tracked settings: stop as today" yes "$(wiring 'cmds(h.Stop).join() === "node \"$CLAUDE_PROJECT_DIR/harness/stop.js\""')"

# --- AC-14 (T-9): texts-0004 rule, CLAUDE.md rule 1 and the two routing lines (spec 7.6) ------
CM="CLAUDE.md"; RT=".claude/rules/routing.md"
t "AC-14 CLAUDE.md rule 1 carries the amended words of 7.6" 1 "$(grep -c '^1\. \*\*No signature, no code\.\*\* .*(`harness/`), in his own terminal; an agent does not sign .*sessions run in `auto` mode, where it is refused' "$BASE/$CM")"
t "AC-14 routing lane-0 line carries the amended words of 7.6" 1 "$(grep -c '^- \*\*0\*\* .*an unsigned code edit on the host is refused in `auto` mode' "$BASE/$RT")"
tneg "AC-14 CLAUDE.md rule 1 without the words of the delta" "$CM" 's.replace("(`harness/`), in his own terminal; an agent", "(`harness/`); an agent")' "CLAUDE.md: rule 1 is not the exact text of spec 0004"
tneg "AC-14 CLAUDE.md rule 1 with a sentence added" "$CM" 's.replace(/^(1\. \*\*No signature, no code\.\*\* .*)$/m, "$1 Except on Fridays.")' "CLAUDE.md: rule 1 is not the exact text of spec 0004"
tneg "AC-14 CLAUDE.md rule 1 with an absolute claim" "$CM" 's.replace("do not let an unsigned edit to code or product config through silently", "block every unsigned edit")' "CLAUDE.md: rule 1 is not the exact text of spec 0004"
tneg "AC-14 CLAUDE.md without rule 1" "$CM" 's.split("\n").filter((l) => !l.startsWith("1. ")).join("\n")' "CLAUDE.md: rule 1 is not the exact text of spec 0004"
tneg "AC-14 CLAUDE.md rule 1 text kept, but not as rule 1" "$CM" 's.replace(/^1\. (\*\*No signature, no code\.\*\*)/m, "- $1")' "CLAUDE.md: rule 1 is not the exact text of spec 0004"
tneg "AC-14 routing lane-0 line without the host sentence" "$RT" 's.replace(/^(- \*\*0\*\* .*No spec, no units\.) .*$/m, "$1")' "routing.md: the lane-0 line is not the exact text of spec 0004"
tneg "AC-14 routing lane-0 line with other words" "$RT" 's.replace("is refused in `auto` mode, in which sessions run,", "is always blocked")' "routing.md: the lane-0 line is not the exact text of spec 0004"
tneg "AC-14 routing without the lane-0 line" "$RT" 's.split("\n").filter((l) => !l.startsWith("- **0** ")).join("\n")' "routing.md: the lane-0 line is not the exact text of spec 0004"
tneg "AC-14 routing last line as before T-9" "$RT" 's.replace(/\n[^\n]+\n*$/, "\nDefault stack .NET + React, a preference not a restriction. The signature gate and guard are enforced only where `harness/bin/install-project.sh` ran; elsewhere follow the pipeline by instruction and get spec approval in chat.\n")' "routing.md: the last line is not the exact text of spec 0004"
tneg "AC-14 routing last line without the known-gaps clause" "$RT" 's.replace(" and have known gaps (`harness/README.md`, Bilinen boşluklar)", "")' "routing.md: the last line is not the exact text of spec 0004"
tneg "AC-14 routing exact last line followed by another line" "$RT" 's.replace(/\n*$/, "\n\nThe hooks cannot be bypassed.\n")' "routing.md: the last line is not the exact text of spec 0004"

# --- spec 0010: secret-names.js (AC-4), rule secret-names, rule texts-0010 (AC-7) ---------------
SN="$HERE/bin/secret-names.js"
snrepo() { rm -rf "$T/sn"; mkdir -p "$T/sn"; ( cd "$T/sn" && git init -q . && printf 'ignored.jks\n' > .gitignore ); }
snrun() { node "$SN" "$@" > "$T/sn.out" 2> "$T/sn.err"; echo $?; }
snrepo; ( cd "$T/sn" && mkdir -p a android/app ios/android/app && : > x.jks && : > a/b.keystore && : > c.p12 && : > d.p8 && : > e.mobileprovision && : > f.pfx && : > g.pepk \
  && : > credentials.json && : > android/key.properties && : > ios/android/app/debug.keystore && : > ignored.jks && : > android/app/debug.keystore && git add x.jks )
t "AC-4 scan: findings exit 1" 1 "$(snrun "$T/sn")"
t "AC-4 scan: ten paths, one per line" 10 "$(wc -l < "$T/sn.out" | tr -d ' ')"
t "AC-4 scan: tracked, untracked, key.properties and the nested debug.keystore are listed" 4 "$(grep -cxE 'x.jks|a/b.keystore|android/key.properties|ios/android/app/debug.keystore' "$T/sn.out")"
t "AC-4 scan: the allowed path and the ignored file are not listed" 0 "$(grep -cE '^(android/app/debug.keystore|ignored.jks)$' "$T/sn.out")"
snrepo; ( cd "$T/sn" && mkdir -p android/app && : > android/app/debug.keystore && : > ignored.jks && printf 'not a key\n' > notes.txt )
t "AC-4 scan: only the allowed path and an ignored file: exit 0" 0 "$(snrun "$T/sn")"
t "AC-4 scan: no argument: exit 2" 2 "$(snrun)"
snrepo; printf 'key material %s\n' 'stand-in' > "$T/sn/innocent.txt"
t "AC-4 scan: key content under another name is not reported" 0 "$(snrun "$T/sn")"
fresh; lint "$C"
t "AC-4 baseline fixture: rule secret-names reports ok" yes "$(has '^ok    secret-names')"
fresh; : > "$C/x.jks"; neg "AC-4 planted x.jks" secret-names
t "AC-4 planted x.jks: the line names the file" yes "$(has '^FAIL  secret-names x.jks')"
t "AC-4 lint run does not touch check" 0 "$(git -C "$REPO" diff --stat -- harness/bin/check | wc -l | tr -d ' ')"
fresh; lint "$C"
t "AC-7 baseline fixture: rule texts-0010 reports ok" yes "$(has '^ok    texts-0010')"
t0() { # t0 <name> <edit> <message pattern>: the edited README fails texts-0010 alone
  fresh; t "$1: the edit changed the file" yes "$(redit "$RD" "$2")"
  neg "$1" texts-0010
  t "$1: the message" yes "$(has "^FAIL  texts-0010 .*$3")"
}
for g in G-23 G-24 G-25 G-26 G-27; do t0 "AC-7 README without the row $g" "s.split(\"\\n\").filter((l) => !l.startsWith(\"| $g |\")).join(\"\\n\")" "gap row $g missing"; done
t0 "AC-7 README without the heading Hook kaynağı" 's.replace("## Hook kaynağı güvenle nasıl değiştirilir", "## Hook kaynağı")' "heading '## Hook kaynağı güvenle"
t0 "AC-7 README without the heading CEO'ya ait komutlar" 's.replace("## CEO'"'"'ya ait komutlar", "## CEO komutları")' "heading '## CEO'ya ait"
t0 "AC-7 README names specs/active/0004- again" 's + "\nsee specs/active/0004-x.md\n"' "still names specs/active/0004-"
t0 "AC-7 README G-9 without D2" 's.split("\n").map((l) => (l.startsWith("| G-9 |") ? l.split("D2").join("D-2") : l)).join("\n")' "G-9 entry lacks"
t0 "AC-7 README repair shape missing from Hook'lar kilitlenirse" 's.split("git restore --source=HEAD -- harness/").join("git restore --source=HEAD")' "lacks the repair shape"
t0 "AC-7 README without git rm --cached" 's.split("git rm --cached").join("git rm")' "git rm --cached"
fresh; rm -rf "$C/specs/active"; lint "$C"
t "AC-7 copy without specs/active: lint exit 0" 0 "$rc"
t "AC-7 copy without specs/active: no FAIL line" 0 "$(fails)"

# --- spec 0008 AC-11: a Playbook: skill owned by no unit still needs evals/<name>.md ---------
fresh; mkdir -p "$C/.claude/skills/zz-orphan"
{ printf '%s\n' '---' 'name: zz-orphan' 'description: Playbook: lint fixture owned by no unit, no evaluation set.' '---' '' '# Orphan: playbook v0.1'
  for h in Purpose Inputs Method "Output template" Checklist Prohibitions "Tools and permissions" "Stop and escalate" Examples; do printf '## %s\n' "$h"; [ "$h" = Checklist ] && printf -- '- [ ] x\n'; printf 'x\n\n'; done; } > "$C/.claude/skills/zz-orphan/SKILL.md"
ceil "$C" 'o["zz-orphan"] = size("zz-orphan");' # spec 0057 §7.4
neg "AC-11 Playbook: skill owned by no unit, no eval set" "evaluation sets"
t "AC-11 the line names the missing eval" yes "$(has '^FAIL  evaluation sets: evals/zz-orphan.md missing')"

# --- spec 0016 AC-37, AC-27: agency-config, desk-policy, lane-block ----------------------------
SOLOYML="$FX/agency/ok-solo.yml"
tier() { # tier <text>: gives the active spec in $C a Tier: line
  awk -v tier="- Tier: $1" '{ print } /^- Status: Active$/ { print tier }' "$C/$ACTIVE" > "$T/spec.tmp" && cp "$T/spec.tmp" "$C/$ACTIVE"
}
withcfg() { mkdir -p "$C/.agency"; cp "$C/$SOLOYML" "$C/.agency/project.yml"; }
fresh; lint "$C"
t "0016 baseline: agency-config ok" yes "$(has '^ok    agency-config')"
t "0016 baseline: desk-policy ok" yes "$(has '^ok    desk-policy')"
t "0016 baseline: lane-block ok" yes "$(has '^ok    lane-block')"
fresh; withcfg; lint "$C"
t "0016 valid project config: exit 0" 0 "$rc"
t "0016 valid project config: agency-config ok" yes "$(has '^ok    agency-config')"
fresh; withcfg; sed 's/^stacks: .*/stacks: [bogus-stack]/' "$C/.agency/project.yml" > "$T/p.tmp" && cp "$T/p.tmp" "$C/.agency/project.yml"
neg "0016 AC-37 invalid project.yml" agency-config
fresh; sed 's/^lanes:/lanez:/' "$C/profiles/solo-web.yml" > "$T/p.tmp" && cp "$T/p.tmp" "$C/profiles/solo-web.yml"
neg "0016 AC-37 invalid profile" agency-config
fresh; jedit harness/desk-policy.json 'j.units["no-such-unit"] = ["comment"]'
neg "0016 AC-37 desk-policy key is not an agent" desk-policy
fresh; jedit harness/desk-policy.json 'j.units["business-analyst"].push("ceo-approve")'
neg "0016 AC-37 desk-policy grants a ceo op" desk-policy
fresh; jedit harness/desk-policy.json 'j.default.push("create_project")'
neg "0016 AC-37 desk-policy grants project creation" desk-policy
fresh; jedit harness/desk-policy.json 'j.units["business-analyst"].push("record_gate_result")'
neg "0016 AC-37 desk-policy grants a gate op to a non-gate unit" desk-policy
fresh; withcfg; tier "full · Lane 3 (new system)"; neg "0016 AC-27 blocked spec: lane 3 above lanes.max 2" lane-block
t "0016 AC-27 the line names the lane" yes "$(has '^FAIL  lane-block .*lane 3')"
fresh; withcfg; tier "full · Lane 2 (medium)"; lint "$C"
t "0016 AC-27 allowed spec: lane 2 within lanes.max 2: exit 0" 0 "$rc"
t "0016 AC-27 allowed spec: no lane-block FAIL" 0 "$(grep -c '^FAIL  lane-block' "$T/out")"
fresh; withcfg; sed '/^profile: /d' "$C/.agency/project.yml" > "$T/p.tmp" && printf 'lanes:\n  min: 1\n  max: 1\n' >> "$T/p.tmp" && cp "$T/p.tmp" "$C/.agency/project.yml"; tier "Lane 2 appsec architecture-board"
neg "0016 AC-27 lane 2 above lanes.max 1" lane-block
fresh; tier "Lane 3"; lint "$C"
t "0016 AC-27 no project config: no lane is blocked" 0 "$rc"

# --- spec 0018 ---
# sp <dir> <file> [tier] [summary-lines] [packets-row]: writes a spec into $C/<dir>; tier default "quick"
sp() {
  mkdir -p "$C/$1"; _f="$C/$1/$2"
  { printf '%s\n' '# Spec 0099: x' '- Status: Draft' "- Tier: ${3:-quick}" '- Unlocks: `evals/y.md`' ''
    printf '%s\n' '## Summary'; _i=0; while [ "$_i" -lt "${4:-3}" ]; do printf 'line %s\n' "$_i"; _i=$((_i+1)); done
    printf '\n%s\n' '## Work packets'
    printf '%s\n' '| Task | Read | Files touched | Unit |' '|---|---|---|---|' "${5:-| T-1 | CB-1 | a.md | eng |}"
    printf '\n%s\n' '## Intent' 'x'; } > "$_f"
}
pad() { # pad <file> <bytes>: pads with comment lines to exactly <bytes>
  _n=$(wc -c < "$1" | tr -d ' '); _need=$(( $2 - _n ))
  while [ "$_need" -gt 0 ]; do
    if [ "$_need" -gt 61 ]; then _l=60; else _l=$((_need-1)); fi
    [ "$_l" -lt 1 ] && _l=1
    printf '%*s\n' "$_l" '' | tr ' ' 'x' >> "$1"; _need=$(( $2 - $(wc -c < "$1" | tr -d ' ') ))
  done
}
rep() { # rep <file> <sed expr>
  sed "$2" "$1" > "$T/r.tmp" && cp "$T/r.tmp" "$1"
}
ruleout() { # no spec-* line fails
  t "$1" 0 "$(grep -c '^FAIL  spec-\|^WARN  spec-' "$T/out")"
}
fresh; sp specs/active 0099-ok.md; lint "$C"
t "0018 valid spec: exit 0" 0 "$rc"
for r in spec-size spec-summary spec-packets spec-template; do t "0018 baseline ok $r" yes "$(has "^ok    $r")"; done
fresh; sp specs/active 0099-big.md; pad "$C/specs/active/0099-big.md" 25601; neg "0018 CB-3 oversize active" spec-size
fresh; sp specs/active 0099-big.md; pad "$C/specs/active/0099-big.md" 25600; lint "$C"; t "0018 CB-3 exactly 25600 passes" 0 "$rc"
fresh; sp specs/draft 0099-big.md; pad "$C/specs/draft/0099-big.md" 25601; lint "$C"
t "0018 CB-3 oversize draft: exit 0" 0 "$rc"; t "0018 CB-3 oversize draft: WARN  spec-size" yes "$(has '^WARN  spec-size')"
fresh; sp specs/active 0099-big.md; rep "$C/specs/active/0099-big.md" 's/^- Status: Draft/- Status: Draft\n- Size exception: CEO 2026-12-02/'; pad "$C/specs/active/0099-big.md" 25601; lint "$C"
t "0018 CB-3 size exception passes" 0 "$rc"
fresh; sp specs/active 0099-big.md "Lane 1"; pad "$C/specs/active/0099-big.md" 25601; neg "0018 CB-3 oversize lane-1 still fails" spec-size
fresh; sp specs/active 0099-x.md quick 3; rep "$C/specs/active/0099-x.md" '/^## Summary$/d'; neg "0018 CB-4 no Summary" spec-summary
fresh; sp specs/active 0099-x.md; { printf '%s\n' '## Intent' 'x'; cat "$C/specs/active/0099-x.md"; } > "$T/s.tmp"; head -n 4 "$C/specs/active/0099-x.md" > "$T/h.tmp"; { cat "$T/h.tmp"; printf '%s\n' '' '## Intent' 'x'; sed -n '5,$p' "$C/specs/active/0099-x.md"; } > "$C/specs/active/0099-x.md.n"; mv "$C/specs/active/0099-x.md.n" "$C/specs/active/0099-x.md"
neg "0018 CB-4 Summary not first" spec-summary
fresh; sp specs/active 0099-x.md quick 41; neg "0018 CB-4 41 lines" spec-summary
fresh; sp specs/active 0099-x.md quick 40; lint "$C"; t "0018 CB-4 40 lines pass" 0 "$rc"
fresh; sp specs/active 0099-x.md quick 0; neg "0018 CB-4 empty Summary" spec-summary
fresh; sp specs/active 0099-x.md quick 0; rep "$C/specs/active/0099-x.md" 's/^## Summary$/## Summary\n```\nfenced\n```/'; neg "0018 CB-4 only inside a fence" spec-summary
fresh; sp specs/active 0099-x.md quick 0; rep "$C/specs/active/0099-x.md" 's/^## Summary$/## Summary\n<!-- only a comment -->/'; neg "0018 CB-4 only inside a comment" spec-summary
fresh; sp specs/active 0099-x.md "Lane 1" 3; rep "$C/specs/active/0099-x.md" '/^## Summary$/,/^## Work packets$/{/^## Work packets$/!d;}'; rep "$C/specs/active/0099-x.md" '/^## Work packets$/,/^## Intent$/{/^## Intent$/!d;}'; lint "$C"
t "0018 CB-4/5 lane-1 without Summary and table passes" 0 "$rc"
fresh; sp specs/active 0099-x.md; rep "$C/specs/active/0099-x.md" 's/^## Work packets$/## Other/'; neg "0018 CB-5 no section" spec-packets
fresh; sp specs/active 0099-x.md; rep "$C/specs/active/0099-x.md" 's/Files touched/Paths/'; neg "0018 CB-5 no Files as cell 3" spec-packets
fresh; sp specs/active 0099-x.md; rep "$C/specs/active/0099-x.md" 's/^| Task | Read | Files touched | Unit |$/| Read | Task | Files touched | Unit |/'; neg "0018 CB-5 wrong column order" spec-packets
fresh; sp specs/active 0099-x.md quick 3 "| <task> | <ids> | <paths> |"; neg "0018 CB-5 placeholder row" spec-packets
fresh; sp specs/active 0099-x.md; rep "$C/specs/active/0099-x.md" '/^| T-1 /d'; neg "0018 CB-5 header only" spec-packets
fresh; sp specs/active 0099-x.md; rep "$C/specs/active/0099-x.md" 's/^| Task | Read/```\n| Task | Read/; s/^| T-1 .*$/&\n```/'; neg "0018 CB-5 table only in a fence" spec-packets
fresh; sp specs/active 0099-x.md quick 3 "| T-1 | CB-1 | a.md | eng | extra |"; lint "$C"; t "0018 CB-5 extra column passes" 0 "$rc"
fresh; sp specs/active 0005-x.md quick 0 "| <t> | <r> | <f> |"; pad "$C/specs/active/0005-x.md" 30000; sp specs/active 0017-x.md quick 0 "| <t> | <r> | <f> |"; pad "$C/specs/active/0017-x.md" 30000
sp specs/done 0099-x.md quick 0; pad "$C/specs/done/0099-x.md" 30000; sp specs/active notes.md quick 0; pad "$C/specs/active/notes.md" 30000; lint "$C"
t "0018 CB-6 grandfathered and unnumbered: exit 0" 0 "$rc"; ruleout "0018 CB-6 no spec-* line"
fresh; sp specs/active 0018-x.md quick 0; neg "0018 CB-6 0018 is checked" spec-summary
fresh; rep "$C/templates/spec-hizli.md" 's/^## Work packets$/## Packets/'; neg "0018 CB-7 hizli lacks Work packets" spec-template
fresh; rep "$C/templates/spec-tam.md" 's/^## Summary$/## Brief/'; neg "0018 CB-7 tam lacks Summary" spec-template
fresh; rep "$C/templates/spec-tam.md" 's/Files touched/Paths/'; neg "0018 CB-7 header cell renamed" spec-template
fresh; lint "$C"; for r in spec-size spec-summary spec-packets spec-template; do t "0018 PB-1 real tree ok $r" yes "$(has "^ok    $r")"; done

# --- spec 0017 AC-2: md-freeze (pointer, body hash, line 1 equal to main's) ---------------------
frz() { # frz <file> <body>: writes <file> in $C with the §7.3 pointer over <body>
  mkdir -p "$(dirname "$C/$1")"; printf '%s\n' "$2" > "$T/body.tmp"
  h=$(shasum -a 256 < "$T/body.tmp" | cut -d' ' -f1)
  { printf '<!-- frozen: spec 0017; live record: desk; body-sha256 %s -->\n' "$h"; cat "$T/body.tmp"; } > "$C/$1"
}
gitmain() { ( cd "$C" && git init -q -b main . && git add "$1" && git -c user.email=t@t -c user.name=t commit -qm m ) >/dev/null 2>&1; }
fresh; lint "$C"; t "0017 AC-2 no pointer anywhere: not checked, ok" yes "$(has '^ok    md-freeze')"
fresh; frz STATE.md "# frozen body"; lint "$C"; t "0017 AC-2 valid pointer: exit 0" 0 "$rc"; t "0017 AC-2 valid pointer: ok md-freeze" yes "$(has '^ok    md-freeze')"
fresh; frz STATE.md "# frozen body"; printf 'x\n' >> "$C/STATE.md"; neg "0017 AC-2 byte added below pointer" md-freeze
fresh; frz docs/ACIK-ISLER.md "# a"; sed 's/# a/# b/' "$C/docs/ACIK-ISLER.md" > "$T/x.tmp" && cp "$T/x.tmp" "$C/docs/ACIK-ISLER.md"; neg "0017 AC-2 byte changed below pointer" md-freeze
fresh; frz STATE.md "# frozen body"; sed '1s/[0-9a-f]\{64\}/0000000000000000000000000000000000000000000000000000000000000000/' "$C/STATE.md" > "$T/x.tmp" && cp "$T/x.tmp" "$C/STATE.md"; neg "0017 AC-2 wrong hash" md-freeze
fresh; frz STATE.md "# frozen body"; sed '1s/body-sha256 /body-sha256 X/' "$C/STATE.md" > "$T/x.tmp" && cp "$T/x.tmp" "$C/STATE.md"; neg "0017 AC-2 malformed pointer" md-freeze
fresh; frz docs/KARARLAR.md "# k"; sed '1s/spec 0017/spec 0018/' "$C/docs/KARARLAR.md" > "$T/x.tmp" && cp "$T/x.tmp" "$C/docs/KARARLAR.md"; neg "0017 AC-2 pointer text altered" md-freeze
fresh; frz STATE.md "# one"; gitmain STATE.md; frz STATE.md "# two"; neg "0017 AC-2 line 1 differs from main's pointer" md-freeze
fresh; frz STATE.md "# one"; gitmain STATE.md; lint "$C"; t "0017 AC-2 line 1 equals main's pointer: exit 0" 0 "$rc"
fresh; frz STATE.md "# one"; gitmain STATE.md; printf '%s\n' '# plain, pointer removed' > "$C/STATE.md"; neg "0017 AC-2 pointer on main removed in the file" md-freeze
fresh; lint "$C"; t "0017 PB-1 real tree ok md-freeze" yes "$(has '^ok    md-freeze')"
# appsec S-02: the anchor is origin/main, then main; a pointer-tracked file with no anchor fails in CI only
gitorigin() { ( cd "$C" && git update-ref refs/remotes/origin/main HEAD ) >/dev/null 2>&1; }
lintci() { LINTCI=1; lint "$1"; unset LINTCI; } # an inline CI=true would persist after the call in some shells
gitlocal() { ( cd "$C" && git add "$1" && git -c user.email=t@t -c user.name=t commit -qm local ) >/dev/null 2>&1; }
fresh; frz STATE.md "# one"; gitmain STATE.md; gitorigin; frz STATE.md "# two"; gitlocal STATE.md; neg "0017 S-02 local main rewritten, origin/main pins line 1" md-freeze
fresh; frz STATE.md "# one"; gitmain STATE.md; gitorigin; frz STATE.md "# one"; lint "$C"; t "0017 S-02 line 1 equals origin/main's: exit 0" 0 "$rc"
fresh; frz STATE.md "# one"; ( cd "$C" && git init -q -b work . ) >/dev/null 2>&1; lintci "$C"; t "0017 S-02 CI, pointer file, no main ref: exit 1" 1 "$rc"; t "0017 S-02 CI, pointer file, no main ref: FAIL md-freeze" yes "$(has '^FAIL  md-freeze')"
fresh; frz STATE.md "# one"; ( cd "$C" && git init -q -b work . ) >/dev/null 2>&1; lint "$C"; t "0017 S-02 no CI, pointer file, no main ref: not failed" yes "$(has '^ok    md-freeze')"
fresh; ( cd "$C" && git init -q -b work . ) >/dev/null 2>&1; lintci "$C"; t "0017 S-02 CI, no pointer anywhere, no main ref: exit 1" 1 "$rc"; t "0017 S-02 CI, no pointer anywhere, no main ref: FAIL md-freeze" yes "$(has '^FAIL  md-freeze')"
fresh; ( cd "$C" && git init -q -b work . ) >/dev/null 2>&1; lint "$C"; t "0017 S-02 no CI, no pointer, no main ref: ok" yes "$(has '^ok    md-freeze')"
fresh; frz STATE.md "# one"; gitmain STATE.md; gitorigin; printf '%s\n' '# plain, pointer removed' > "$C/STATE.md"; lintci "$C"; t "0017 N-1 CI, origin/main present, pointer removed on PR side: FAIL" yes "$(has '^FAIL  md-freeze')"
fresh; gitmain STATE.md 2>/dev/null; ( cd "$C" && git init -q -b main . && git add -A && git -c user.email=t@t -c user.name=t commit -qm m ) >/dev/null 2>&1; gitorigin; lintci "$C"; t "0017 N-1 CI, origin/main present, current tree: ok" yes "$(has '^ok    md-freeze')"


# --- spec 0037 AC-6: index-budget (a description above 200 characters fails; the session-file budget only warns)
descr() { # descr <file> <length>: sets the description line of an agent or skill in $C to that many characters
  d=$(node -e 'process.stdout.write("x".repeat(Number(process.argv[1])))' "$2")
  sed "s|^description: .*\$|description: $d|" "$C/$1" > "$T/x.tmp" && cp "$T/x.tmp" "$C/$1"
}
fresh; descr .claude/agents/qa-engineer.md 201; neg "0037 AC-6 agent description of 201 characters" index-budget
fresh; descr .claude/skills/graph-usage/SKILL.md 201; neg "0037 AC-6 skill description of 201 characters" index-budget
fresh; descr .claude/agents/qa-engineer.md 200; lint "$C"; t "0037 AC-6 agent description of 200 characters: exit 0" 0 "$rc"; t "0037 AC-6 agent description of 200 characters: ok index-budget" yes "$(has '^ok    index-budget')"
fresh; descr .claude/skills/graph-usage/SKILL.md 200; lint "$C"; t "0037 AC-6 skill description of 200 characters: exit 0" 0 "$rc"; t "0037 AC-6 skill description of 200 characters: ok index-budget" yes "$(has '^ok    index-budget')"
fresh; node -e 'process.stdout.write("x".repeat(4096) + "\n")' >> "$C/.claude/rules/terse-mode.md"; lint "$C"; t "0037 AC-6 exceeded session budget: exit code unchanged (0)" 0 "$rc"; t "0037 AC-6 exceeded session budget: WARN  index-budget" yes "$(has '^WARN  index-budget')"; t "0037 AC-6 exceeded session budget: nothing fails" 0 "$(fails)"
fresh; lint "$C"; t "0037 AC-6 the repository: ok index-budget" yes "$(has '^ok    index-budget')"

# --- spec 0051 AC-6: roster-readme (every unit in .claude/agents has a README.md row starting with | `<unit>` |) -------
rrow() { # rrow <js expression on the README text `s`>: rewrites README.md in $C
  node -e 'const fs=require("fs");const f=process.argv[1];fs.writeFileSync(f,new Function("s","return "+process.argv[2])(fs.readFileSync(f,"utf8")));' "$C/README.md" "$1"
}
fresh; lint "$C"; t "0051 AC-6 the repository: ok roster-readme" yes "$(has '^ok    roster-readme: every unit has a row in README.md$')"
fresh; rrow 's.split("\n").filter((l) => !l.startsWith("| `qa-engineer` |")).join("\n")'
t "0051 AC-6 the unit name still stands elsewhere in README.md" yes "$(grep -q 'qa-engineer' "$C/README.md" && echo yes || echo no)"
neg "0051 AC-6 qa-engineer row removed" roster-readme
t "0051 AC-6 qa-engineer row removed: names the unit" yes "$(has '^FAIL  roster-readme README.md has no row for: qa-engineer$')"
fresh; rrow 's.replace("\n| `qa-engineer` |", "\n| `qa-engineer2` |")'; neg "0051 AC-6 first cell changed to qa-engineer2" roster-readme
t "0051 AC-6 first cell changed to qa-engineer2: names the unit" yes "$(has '^FAIL  roster-readme README.md has no row for: qa-engineer$')"
fresh; rm -f "$C/README.md"; lint "$C"; t "0051 AC-6 README.md removed: exit 1" 1 "$rc"
t "0051 AC-6 README.md removed: names the units" yes "$(has '^FAIL  roster-readme README.md has no row for: angular-engineer, appsec, .*qa-engineer, .*vue-engineer$')"

# --- spec 0057 AC-2 to AC-4: skill-ceiling ---------------------------------------------------
CEIL="harness/skill-ceilings.js"
fresh; lint "$C"; t "0057 baseline: ok skill-ceiling" yes "$(has '^ok    skill-ceiling')"
fresh; ceil "$C" 'o.scouting = size("scouting") - 1;'; neg "0057 AC-2 ceiling 1 byte below the file" skill-ceiling
t "0057 AC-2 names the skill" yes "$(has '^FAIL  skill-ceiling .*scouting')"
fresh; ceil "$C" 'o.scouting = size("scouting");'; lint "$C"
t "0057 AC-2 a file of exactly its ceiling: exit 0" 0 "$rc"
t "0057 AC-2 a file of exactly its ceiling: no FAIL line" 0 "$(fails)"
cneg() { # cneg <name> <js on `o`> <skill named>
  fresh; ceil "$C" "$2"; neg "0057 AC-3 $1" skill-ceiling
  t "0057 AC-3 $1: names it" yes "$(has "^FAIL  skill-ceiling .*$3")"
}
cneg "entry removed" 'delete o.scouting;' scouting
cneg "entry with no skill" 'o["zz-none"] = 10;' zz-none
cneg "value zero" 'o.scouting = 0;' scouting
cneg "value a string" 'o.scouting = "99999";' scouting
cneg "value a fraction" 'o.scouting = size("scouting") + 0.5;' scouting
fresh; rm -f "$C/$CEIL"; neg "0057 AC-3 ceilings file removed" skill-ceiling
for v in 'module.exports = {' 'module.exports = [];' 'module.exports = null;'; do
  fresh; printf '%s\n' "$v" > "$C/$CEIL"; neg "0057 AC-3 ceilings file holds $v" skill-ceiling
  t "0057 AC-3 $v: no uncaught exception (no stack line, summary printed)" 0,yes "$(grep -c '^    at ' "$T/out"),$(has '^LINT FAILED')"
done
fresh; ceil "$C" 'o.scouting = size("scouting") + 257;'; lint "$C"
t "0057 AC-4 257 bytes of slack: exit 0" 0 "$rc"
t "0057 AC-4 257 bytes of slack: WARN names the skill" yes "$(has '^WARN  skill-ceiling .*scouting')"
fresh; ceil "$C" 'o.scouting = size("scouting") + 256;'; lint "$C"
t "0057 AC-4 256 bytes of slack: exit 0" 0 "$rc"
t "0057 AC-4 256 bytes of slack: no warning" no "$(has '^WARN  skill-ceiling')"

# --- spec 0057 AC-5: agent-model -------------------------------------------------------------
model() { # model <unit> <value>: sets the model line of an agent in a fresh fixture
  fresh; sed "s|^model: .*\$|model: $2|" "$C/.claude/agents/$1.md" > "$T/x.tmp" && cp "$T/x.tmp" "$C/.claude/agents/$1.md"
}
for u in spec-critic appsec architecture-board qa-engineer internal-auditor quality-office; do
  model "$u" haiku; neg "0057 AC-5 $u on haiku" agent-model
done
model react-engineer gpt; neg "0057 AC-5 react-engineer on gpt" agent-model
t "0057 AC-5 ops-steward is haiku in the tree" 1 "$(grep -c '^model: haiku$' "$BASE/.claude/agents/ops-steward.md")"
fresh; lint "$C"; t "0057 AC-5 unchanged tree: ok agent-model" yes "$(has '^ok    agent-model')"

# --- spec 0057 AC-6: path-refs ---------------------------------------------------------------
ref() { # ref <file> <line>: appends <line> to a file of a fresh fixture, with room under the scouting ceiling
  fresh; printf '\n%s\n' "$2" >> "$C/$1"; ceil "$C" 'o.scouting += 200;'
}
AG=".claude/agents/scout.md"; SK=".claude/skills/scouting/SKILL.md"; RU=".claude/rules/terse-mode.md"
for p in refs/zz-missing.md .claude/zz-missing.md templates/zz-missing.md harness/zz-missing.js harness/zz-missing.sh; do
  for f in "$AG" "$SK" "$RU"; do
    ref "$f" "see \`$p\` here"; neg "0057 AC-6 missing $p in $f" path-refs
    t "0057 AC-6 missing $p in $f: names the path" yes "$(has "^FAIL  path-refs .*$p")"
  done
done
t "0057 AC-6 refs/test-speeds.md is another skill's file" no,yes "$(if [ -e "$BASE/.claude/skills/scouting/refs/test-speeds.md" ]; then echo yes; else echo no; fi),$(if [ -e "$BASE/.claude/skills/qa-verification/refs/test-speeds.md" ]; then echo yes; else echo no; fi)"
ref "$SK" 'see `refs/test-speeds.md`'; neg "0057 AC-6 refs/ path of another skill, in a SKILL.md" path-refs
ref "$RU" 'see `refs/test-speeds.md`'; lint "$C"; t "0057 AC-6 refs/ path of any skill, in a rule file: exit 0" 0 "$rc"
ref "$RU" 'see `harness/<x>.js`, `templates/NNNN.md`, `harness/test/*.sh` and `harness/zz-missing.json`'; lint "$C"
t "0057 AC-6 placeholders, globs and .json: exit 0" 0 "$rc"
t "0057 AC-6 placeholders, globs and .json: ok path-refs" yes "$(has '^ok    path-refs')"
ref "$RU" '``` `templates/zz-missing.md`'; lint "$C"; t "0057 AC-6 a line starting with three backticks is skipped" 0 "$rc"
# F1: after four backticks and a space the path is a span for the matcher, so only the fence skip passes it
ref "$RU" '```` `templates/zz-missing.md`'; lint "$C"; t "0057 F1 a fence line holding a path span is skipped" 0 "$rc"
ref "$RU" 'see `templates/spec-hizli.md` and `templates/zz-missing.md`'; neg "0057 F2 existing then missing path on one line" path-refs
t "0057 F2 names the second path" yes "$(has '^FAIL  path-refs .*templates/zz-missing\.md')"
t "0057 F3 names the file that holds the reference" yes "$(has '^FAIL  path-refs .*\.claude/rules/terse-mode\.md.*templates/zz-missing\.md')"

echo; if [ "$fail" -eq 0 ]; then echo "LINT RULE TESTS GREEN: $pass passed, 0 failed"; else echo "LINT RULE TESTS FAILED: $pass passed, $fail failed"; fi
[ "$fail" -eq 0 ]
