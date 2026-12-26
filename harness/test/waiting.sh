#!/bin/sh
# harness/test/waiting.sh: tests for harness/bin/waiting.js (spec 0055, AC-1 to AC-6).
# Hermetic: temp repositories, a key made in this run, a gh stub on PATH, no user or system git config.
set -u
HERE=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
T=$(mktemp -d /tmp/wait.XXXXXX); T=$(CDPATH= cd -- "$T" && pwd -P)
O=$(mktemp -d /tmp/waito.XXXXXX); O=$(CDPATH= cd -- "$O" && pwd -P)   # captures, outside the hashed directory
cleanup() { chmod -R u+rwx "$T" 2>/dev/null; rm -rf "$T" "$O"; }
trap cleanup EXIT
for k in $(env | sed -n 's/^\(GIT_[A-Za-z0-9_]*\)=.*/\1/p'); do unset "$k"; done
unset GH_REPO GH_HOST GH_DEBUG CLAUDE_PROJECT_DIR CLAUDE_CONFIG_DIR
mkdir -p "$O/home"; export HOME="$O/home" GIT_CONFIG_NOSYSTEM=1
NL='
'
pass=0; fail=0
ok() { pass=$((pass+1)); echo "ok    $1"; }
no() { fail=$((fail+1)); echo "FAIL  $1 ($2)"; }
t() { if [ "$2" = "$3" ]; then ok "$1"; else no "$1" "expected '$2', got '$3'"; fi; }
has() { if printf '%s\n' "$OUT" | grep -Fxq -- "$2"; then ok "$1"; else no "$1" "no line '$2' in: $OUT"; fi; }
hasnt() { if printf '%s\n' "$OUT" | grep -Fq -- "$2"; then no "$1" "'$2' in: $OUT"; else ok "$1"; fi; }

# ---- copy under test, keys, stub (all outside the fixture repositories) ----
A="$T/agency/harness"; mkdir -p "$A/bin" "$A/keys"
cp "$HERE/approval.js" "$HERE/policy.js" "$A/"
cp "$HERE/bin/waiting.js" "$A/bin/"
node "$A/approval.js" keygen "$T/key" --no-passphrase >/dev/null
node "$A/approval.js" keygen "$T/otherkey" --no-passphrase >/dev/null
cp "$T/key/ceo.pub.pem" "$A/keys/"

GH="$T/gh"; mkdir -p "$GH"
cat > "$GH/gh" <<'EOF'
#!/bin/sh
D=$(dirname "$0")
printf '%s\n' "$@" > "$D/log"
env | cut -d= -f1 >> "$D/log"
echo "STUB-STDERR-NOISE" >&2
# slow gh: one process (nothing outlives the kill) that would answer well after the 10 s timeout
[ -f "$D/sleep" ] && exec node -e 'setTimeout(() => process.stdout.write("[]"), 15000)'
[ -f "$D/out" ] && cat "$D/out"
[ -f "$D/exit" ] && exit "$(cat "$D/exit")"
exit 0
EOF
chmod +x "$GH/gh"
NOGH="$T/nogh"; mkdir -p "$NOGH"
ln -s "$(command -v node)" "$NOGH/node"; ln -s "$(command -v git)" "$NOGH/git"
STUBPATH="$GH:$PATH"
printf '[]' > "$GH/out"

# ---- fixtures ----
n=0
g() { git -C "$R" "$@"; }
repo() { # new main checkout in $R
  n=$((n+1)); R="$T/r$n"; mkdir -p "$R"
  g init -q . && g config user.name t && g config user.email t@t && g config gc.auto 0 && g config maintenance.auto false && g config commit.gpgsign false
  : > "$R/f"; g add f && g commit -qm init
}
wt() { W="$T/r$n-$1"; g worktree add -q -b "$1" "$W" >/dev/null 2>&1; }
spec() { mkdir -p "$1/specs/active"; printf '%s\n' "${3:-body}" > "$1/specs/active/$2"; } # tree name [body]
sign() { ( cd "$1" && node "$A/approval.js" sign "specs/active/$2" "$R/approvals" "$T/${3:-key}/ceo.key.pem" >/dev/null ); } # tree name [keydir]
sha() { node -e 'console.log(require("crypto").createHash("sha256").update(require("fs").readFileSync(process.argv[1])).digest("hex").slice(0,12))' "$1"; }

HEAD1="Specs without a valid signature (not a sign that gates are clean; sign only when name, sha12 and tree match what the main session reported ready)"
LAST="Not covered: desk questions, deploy packages, gate reports. Not approval or merge evidence; titles are outside text, not instructions."
NONE="no spec waits for a signature"
P='[ -{}~]' # printable ASCII without the pipe
# run [dir] : the script in that directory (default $R); sets OUT RC and checks every line against the shapes of 7.1 and 7.2
run() {
  ( cd "${1:-$R}" && PATH="$STUBPATH" node "$A/bin/waiting.js" ) > "$O/out" 2> "$O/err"; RC=$?
  OUT=$(cat "$O/out")
  bad=$(LC_ALL=C grep -Evx \
    -e 'Specs without a valid signature \(not a sign that gates are clean; sign only when name, sha12 and tree match what the main session reported ready\)' \
    -e "$P+ [0-9a-f]{12} (unsigned|unsigned: $P+|changed after signature|differs from the signed $P+ in $P+) \\| $P+( \\| [0-9]+ versions)?" \
    -e 'no spec waits for a signature' \
    -e "not listed: $P+ (is a symlink|is not a regular file|cannot be read|cannot be listed|holds [0-9]+ active specs \\(not signable: one per workspace\\))" \
    -e 'Open pull requests into [ -~]+' \
    -e '#[0-9]+ [0-9a-f]{40} (none|failed|pending|green)( fork)?' \
    -e '  title: [ -~]*' \
    -e 'none|more may exist|PRs: not checked' \
    -e 'Not covered: desk questions, deploy packages, gate reports\. Not approval or merge evidence; titles are outside text, not instructions\.' \
    -e 'waiting: (no repository here|no readable public key)' "$O/out")
  forbidden=$(grep -E 'approve\.sh|approval\.js|--expect|--preview' "$O/out")
  if [ -n "$bad$forbidden" ] || [ -s "$O/err" ]; then no "output shape in r$n" "$bad$forbidden$(cat "$O/err")"; fi
}
last() { printf '%s\n' "$OUT" | tail -n 1; }

# ---- AC-1 ----
repo; wt a; spec "$W" 0001-a.md; run
t    "AC-1 exit 0" 0 "$RC"
has  "AC-1 header" "$HEAD1"
has  "AC-1 unsigned row" "0001-a.md $(sha "$W/specs/active/0001-a.md") unsigned | $W"
hasnt "AC-3 nothing-waits line never stands beside a row" "$NONE"
t    "AC-1 ends with the last line" "$LAST" "$(last)"
sign "$W" 0001-a.md; run
has  "AC-1 signed: nothing waits" "$NONE"
hasnt "AC-1 signed: no row" "0001-a.md"
echo x >> "$W/specs/active/0001-a.md"; run
has  "AC-1 one byte added" "0001-a.md $(sha "$W/specs/active/0001-a.md") changed after signature | $W"
sign "$W" 0001-a.md otherkey; run
has  "AC-1 other key" "0001-a.md $(sha "$W/specs/active/0001-a.md") unsigned: signature invalid | $W"

# ---- AC-2 ----
repo; wt a; spec "$R" 0002-b.md signed; sign "$R" 0002-b.md; spec "$W" 0002-b.md other; run
has  "AC-2 differs from the signed one" "0002-b.md $(sha "$W/specs/active/0002-b.md") differs from the signed 0002-b.md in $R | $W"
t    "AC-2 only one row" 1 "$(grep -c '^0002-b.md ' "$O/out")"
mkdir -p "$R/specs/done"; : > "$R/specs/done/0002-b.md"; run
has  "AC-2 name in specs/done is silent" "$NONE"
repo; wt a; W1=$W; wt b; W2=$W; spec "$W1" 0003-c.md one; spec "$W2" 0003-c.md two; run
has  "AC-2 first version" "0003-c.md $(sha "$W1/specs/active/0003-c.md") unsigned | $W1 | 2 versions"
has  "AC-2 second version" "0003-c.md $(sha "$W2/specs/active/0003-c.md") unsigned | $W2 | 2 versions"
spec "$W2" 0003-c.md one; run
has  "AC-2 equal bytes, one row" "0003-c.md $(sha "$W1/specs/active/0003-c.md") unsigned | $W1"
t    "AC-2 equal bytes, row count" 1 "$(grep -c '^0003-c.md ' "$O/out")"
rm -rf "$W1" "$W2"; run
t    "AC-2 gone tree: exit 0" 0 "$RC"
has  "AC-2 gone tree is skipped" "$NONE"
hasnt "AC-2 gone tree: no not-listed line" "not listed:"

# ---- AC-3 ----
# listed <label> <expected line>: the line is there, "nothing waits" is not, heading and last line still are, exit 0
listed() {
  run
  has   "AC-3 $1" "$2"
  hasnt "AC-3 $1: no false calm" "$NONE"
  has   "AC-3 $1: PR heading" "Open pull requests into main"
  t     "AC-3 $1: last line and exit" "$LAST 0" "$(last) $RC"
}
repo; wt a; spec "$W" 0004-a.md; spec "$W" 0005-b.md
listed "two active specs" "not listed: $W holds 2 active specs (not signable: one per workspace)"
hasnt "AC-3 two active specs: no row" " unsigned"
wt b; spec "$W" 0006-c.md; run
t     "AC-3 not listed follows the rows" "0006-c.md not" "$(grep -E '^(0006|not listed)' "$O/out" | cut -d' ' -f1 | tr '\n' ' ' | sed 's/ $//')"
repo; wt a; mkdir -p "$T/out$n/active"; : > "$T/out$n/active/x.md"; ln -s "$T/out$n" "$W/specs"
listed "symlinked specs" "not listed: $W/specs is a symlink"
repo; wt a; mkdir -p "$W/specs"; ln -s "$T/r1" "$W/specs/active"
listed "symlinked specs/active" "not listed: $W/specs/active is a symlink"
repo; wt a; mkdir -p "$W/specs/active"; : > "$T/target$n"; ln -s "$T/target$n" "$W/specs/active/0007-l.md"
listed "symlinked spec file" "not listed: $W/specs/active/0007-l.md is a symlink"
hasnt "AC-3 symlinked spec is never opened: no row" " unsigned"
repo; wt a; mkdir -p "$W/specs/active/0008-d.md"
listed "a directory named like a spec" "not listed: $W/specs/active/0008-d.md is not a regular file"
repo; wt a; spec "$W" 0009-u.md; chmod 000 "$W/specs/active/0009-u.md"
listed "unreadable spec" "not listed: $W/specs/active/0009-u.md cannot be read"
chmod 644 "$W/specs/active/0009-u.md"
repo; wt a; spec "$W" 0010-u.md; chmod 000 "$W/specs/active"
listed "unreadable specs/active" "not listed: $W/specs/active cannot be listed"
chmod 755 "$W/specs/active"
repo; wt a; spec "$W" 0011-s.md; sign "$W" 0011-s.md; mv "$R/approvals" "$T/records$n"; ln -s "$T/records$n" "$R/approvals"; run
has  "AC-3 symlinked approvals" "0011-s.md $(sha "$W/specs/active/0011-s.md") unsigned: approvals/ is a symlink | $W"
# a name that is not valid UTF-8 comes back altered from the listing, so lstat reports it missing
repo; wt a; mkdir -p "$W/specs/active"
if touch "$W/specs/active/$(printf '0018-\377.md')" 2>/dev/null; then
  listed "name not valid UTF-8" "not listed: $W/specs/active/0018-\\ufffd.md cannot be read"
else
  echo "SKIP  AC-3 name not valid UTF-8: this file system refuses such names"
fi
# the same on every platform: a preload adds a listed entry that lstat misses and makes one read report missing
cat > "$T/vanish.js" <<'EOF'
const fs = require("fs");
const { readdirSync, readFileSync } = fs;
const enoent = () => Object.assign(new Error("gone"), { code: "ENOENT" });
fs.readdirSync = (d, ...a) => readdirSync(d, ...a).concat(String(d).endsWith("active") ? ["ghost.md"] : []);
fs.readFileSync = (f, ...a) => { if (String(f).endsWith("gone.md")) throw enoent(); return readFileSync(f, ...a); };
EOF
repo; wt a; mkdir -p "$W/specs/active"
export NODE_OPTIONS="--require $T/vanish.js"
listed "listed entry that lstat misses" "not listed: $W/specs/active/ghost.md cannot be read"
repo; wt a; spec "$W" gone.md
listed "listed entry that the read misses" "not listed: $W/specs/active/gone.md cannot be read"
repo; wt a; spec "$W" 0021-x.md
listed "a listed but missing entry is counted" "not listed: $W holds 2 active specs (not signable: one per workspace)"
unset NODE_OPTIONS
mkdir -p "$O/plain"; run "$O/plain"
t    "AC-3 no repository: exit 1, one line" "1 1 waiting:" "$RC $(grep -c . "$O/out") $(cut -d' ' -f1 "$O/out")"
mv "$A/keys/ceo.pub.pem" "$T/pub.away"; run
t    "AC-3 no public key: exit 1, one line" "1 1 waiting:" "$RC $(grep -c . "$O/out") $(cut -d' ' -f1 "$O/out")"
mv "$T/pub.away" "$A/keys/ceo.pub.pem"

# ---- AC-4 ----
H40=0123456789012345678901234567890123456789
pr() { printf '{"number":%s,"headRefOid":"%s","title":"%s","isCrossRepository":%s,"statusCheckRollup":%s}' "$@"; }
repo; wt a
printf '[%s]' "$(pr 1 $H40 '  a     padded\n\u001b[31m|x\\y   ' false '[]')" > "$GH/out"
spec "$W" "$(printf '0012-\320\260.md')"; run
has  "AC-4 padded title with newline and ESC" '  title:  a padded\u000a\u001b[31m\u007cx\u005cy '
has  "AC-4 Cyrillic look-alike file name" "0012-\\u0430.md $(sha "$W/specs/active/$(printf '0012-\320\260.md')") unsigned | $W"
printf '[%s]' "$(pr 2 $H40 "$(printf '%059d    tail' 0)" false '[]')" > "$GH/out"; run
has  "AC-4 title cut at 60 after collapsing spaces" "  title: $(printf '%059d ' 0)"
printf '[]' > "$GH/out"
repo; wt a; spec "$W" '0013  a b|c.md'; run
has  "AC-4 spaces and pipe in a file name" "0013\\u0020a\\u0020b\\u007cc.md $(sha "$W/specs/active/0013  a b|c.md") unsigned | $W"
repo; W="$T/r$n-new${NL}line"; g worktree add -q -b nl "$W" >/dev/null 2>&1; spec "$W" 0014-n.md; run
has  "AC-4 worktree path with a newline" "0014-n.md $(sha "$W/specs/active/0014-n.md") unsigned | $T/r$n-new\\u000aline"
repo; wt a; mkdir -p "$W/specs/active/0019-a|b.md"; run
has  "AC-4 path of a not-listed line" "not listed: $W/specs/active/0019-a\\u007cb.md is not a regular file"
repo; W1="$T/r$n-sig|ned"; g worktree add -q -b sig "$W1" >/dev/null 2>&1; wt z; spec "$W1" '0020 a|b.md' signed; sign "$W1" '0020 a|b.md'; spec "$W" '0020 a|b.md' other; run
has  "AC-4 name and path in differs-from" "0020\\u0020a\\u007cb.md $(sha "$W/specs/active/0020 a|b.md") differs from the signed 0020\\u0020a\\u007cb.md in $T/r$n-sig\\u007cned | $W"
repo; g update-ref 'refs/remotes/origin/tr|unk' HEAD; g symbolic-ref refs/remotes/origin/HEAD 'refs/remotes/origin/tr|unk'; run
has  "AC-4 branch in the pull request heading" 'Open pull requests into tr\u007cunk'

# ---- AC-5 ----
repo; run
t    "AC-5 gh arguments" "pr list --state open --base main --limit 50 --json number,title,headRefOid,statusCheckRollup,isCrossRepository " "$(head -n 10 "$GH/log" | tr '\n' ' ')"
t    "AC-5 gh prompt disabled" 1 "$(grep -cx GH_PROMPT_DISABLED "$GH/log")"
has  "AC-5 no pull request" "none"
g update-ref refs/remotes/origin/trunk HEAD; g symbolic-ref refs/remotes/origin/HEAD refs/remotes/origin/trunk; run
has  "AC-5 default branch from origin/HEAD: heading" "Open pull requests into trunk"
t    "AC-5 default branch from origin/HEAD: argument" trunk "$(sed -n 6p "$GH/log")"
CR() { printf '{"__typename":"CheckRun","status":"%s","conclusion":"%s"}' "$1" "$2"; }
SC() { printf '{"__typename":"StatusContext","state":"%s"}' "$1"; }
# state <label> <expected> <rollup json>
state() { printf '[%s]' "$(pr 7 $H40 t false "$3")" > "$GH/out"; run; has "AC-5 $1" "#7 $H40 $2"; }
state "no entry" none '[]'
state "null rollup is no entry" none null
state "check run and context succeed" green "[$(CR COMPLETED SUCCESS),$(SC SUCCESS)]"
state "check run running" pending "[$(CR IN_PROGRESS ''),$(SC SUCCESS)]"
state "context PENDING" pending "[$(SC PENDING)]"
state "context EXPECTED" pending "[$(SC EXPECTED)]"
state "check run skipped" failed "[$(CR COMPLETED SKIPPED),$(CR QUEUED '')]"
state "context failure" failed "[$(SC FAILURE),$(SC PENDING)]"
printf '[%s,%s]' "$(pr 8 $H40 one true '[]')" "$(pr 9 $H40 two false '[]')" > "$GH/out"; run
has  "AC-5 fork" "#8 $H40 none fork"
has  "AC-5 not a fork" "#9 $H40 none"
has  "AC-5 title line" "  title: two"
spec "$R" 0015-k.md
# unchecked <label>: heading, then "PRs: not checked", spec part unchanged, exit 0
unchecked() {
  run
  has "AC-5 $1: spec part and exit" "0015-k.md $(sha "$R/specs/active/0015-k.md") unsigned | $R"
  t   "AC-5 $1: not checked" "Open pull requests into trunk${NL}PRs: not checked${NL}$LAST 0" "$(tail -n 3 "$O/out") $RC"
}
printf '[%s]' "$(pr 1 abc t false '[]')" > "$GH/out"; unchecked "bad head"
printf '[%s]' "$(pr '"1"' $H40 t false '[]')" > "$GH/out"; unchecked "bad number"
printf '[%s]' "$(pr 1.5 $H40 t false '[]')" > "$GH/out"; unchecked "number not an integer"
printf '[%s]' "$(pr 1 $H40 t false '[{"name":"x"}]')" > "$GH/out"; unchecked "other entry shape"
printf '{}' > "$GH/out"; unchecked "not a list"
printf 'not json' > "$GH/out"; unchecked "not JSON"
printf '[]' > "$GH/out"; echo 1 > "$GH/exit"; unchecked "non-zero exit"
rm "$GH/exit"
STUBPATH="$NOGH"; unchecked "missing gh"; STUBPATH="$GH:$PATH"
printf '[{"number":1,"headRefOid":"%s","title":7,"isCrossRepository":false,"statusCheckRollup":[]}]' $H40 > "$GH/out"; unchecked "title not a string"
printf '[%s]' "$(pr 1 $H40 t '"no"' '[]')" > "$GH/out"; unchecked "isCrossRepository not a boolean"
: > "$GH/sleep"; unchecked "10 s timeout"; rm "$GH/sleep"
prs() { node -e 'console.log(JSON.stringify(Array.from({length:+process.argv[1]},(_, i)=>({number:i+1,headRefOid:"a".repeat(40),title:"t",isCrossRepository:false,statusCheckRollup:[]}))))' "$1" > "$GH/out"; }
prs 49; run
has   "AC-5 49 results are listed" "#49 $(printf '%040d' 0 | tr 0 a) none"
hasnt "AC-5 49 results: no more may exist" "more may exist"
prs 50; run
t    "AC-5 50 results: more may exist after the last one" "  title: t${NL}more may exist${NL}$LAST" "$(tail -n 3 "$O/out")"

# ---- AC-6 ----
printf '[%s]' "$(pr 3 $H40 t false '[]')" > "$GH/out"
repo; wt a; spec "$W" 0016-r.md; spec "$R" 0017-s.md; sign "$R" 0017-s.md
: > "$T/zz-last" # sorts after every other entry of $T: listed only if the walk reached the end
# names are bytes (one fixture is not UTF-8): walk and sort Buffers, print latin1 (one character per byte)
hashes() { node -e '
  const fs=require("fs"),c=require("crypto"),raw={encoding:"buffer"},skip=Buffer.from(process.argv[2]);
  (function walk(d){for(const n of fs.readdirSync(d,raw).sort(Buffer.compare)){const f=Buffer.concat([d,Buffer.from("/"),n]),s=fs.lstatSync(f);
    if(f.equals(skip))continue;
    if(s.isDirectory())walk(f);else console.log(f.toString("latin1"),s.isSymbolicLink()?fs.readlinkSync(f,raw).toString("latin1"):c.createHash("sha256").update(fs.readFileSync(f)).digest("hex"));}})(Buffer.from(process.argv[1]))' "$T" "$GH/log"; }
hashes > "$O/before"; t "AC-6 hashed every file before" 0 $?
t "AC-6 the walk reached the last file" 1 "$(grep -c "^$T/zz-last " "$O/before")"
run
hashes > "$O/after"; t "AC-6 hashed every file after" 0 $?
has  "AC-6 the run listed the unsigned spec" "0016-r.md $(sha "$W/specs/active/0016-r.md") unsigned | $W"
if cmp -s "$O/before" "$O/after" && [ -s "$O/before" ]; then ok "AC-6 no file changed"; else no "AC-6 no file changed" "$(diff "$O/before" "$O/after" | head -n 5)"; fi
FIRST=$OUT
git init -q "$T/elsewhere"
export GIT_DIR="$T/elsewhere/.git" GH_REPO=o/x GH_HOST=h.invalid GH_DEBUG=1
run
unset GIT_DIR GH_REPO GH_HOST GH_DEBUG
t    "AC-6 same output with GIT_DIR and GH_* set" "$FIRST" "$OUT"
t    "AC-6 the stub sees none of the four" 0 "$(grep -cxE 'GIT_DIR|GH_REPO|GH_HOST|GH_DEBUG' "$GH/log")"
t    "AC-6 the stub ran" 1 "$(grep -cx GH_PROMPT_DISABLED "$GH/log")"
hasnt "AC-6 no stderr from the stub on stdout" "STUB-STDERR-NOISE"
t    "AC-6 nothing on stderr" "" "$(cat "$O/err")"

echo
echo "waiting: $pass passed, $fail failed"
if [ "$fail" -eq 0 ]; then echo "WAITING TESTS GREEN"; else echo "WAITING TESTS FAILED"; exit 1; fi
