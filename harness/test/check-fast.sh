#!/bin/sh
# harness/test/check-fast.sh: tests for `harness/bin/check --fast` (spec 0022, AC-10 to AC-15).
# Each case runs the real `check` and README map inside a temp git repo whose suites are stubs, so the step lines show what ran.
set -u
HERE=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
REPO=$(dirname "$HERE")
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
pass=0; fail=0
t() { if [ "$2" = "$3" ]; then pass=$((pass+1)); echo "ok    $1"; else fail=$((fail+1)); echo "FAIL  $1 (expected '$2', got '$3')"; fi; }
gg() { d=$1; shift; git -C "$d" -c user.email=t@t -c user.name=t -c commit.gpgsign=false "$@"; }

# mk <dir> [map-broken]: a temp repo with the real check and README, every suite a stub, committed on main
mk() {
  rm -rf "$1"; mkdir -p "$1"; cp -R "$HERE" "$1/harness"; rm -rf "$1/harness/graphify-out"
  for f in "$1"/harness/test/*.sh; do printf '#!/bin/sh\necho "stub %s ran"\nexit 0\n' "$(basename "$f")" > "$f"; done
  for f in harness/bin/lint.js harness/bin/desk-parity.js harness/test/fixtures/desk/detector.test.js; do echo 'console.log("stub ran");' > "$1/$f"; done
  [ "${2:-}" = broken ] && sed -i.bak '/fast-map:begin/d' "$1/harness/README.md" && rm -f "$1/harness/README.md.bak"
  gg "$1" init -q -b main; gg "$1" add -A; gg "$1" commit -q -m base
}
# run <dir> [args]: check output (stdout and stderr in order) into $T/out; the exit code is echoed
run() { d=$1; shift; ( cd "$d" && env -u CI -u GITHUB_ACTIONS sh harness/bin/check "$@" ) > "$T/out" 2>&1; echo $?; }
steps() { grep '^==> ' "$T/out" | sed 's/^==> //' | tr '\n' '|'; }
has() { if grep -qF -- "$1" "$T/out"; then echo yes; else echo no; fi; }
ranstep() { if grep -qF -- "==> $1" "$T/out"; then echo yes; else echo no; fi; }
last() { tail -n 1 "$T/out"; }

R="$T/r"; mk "$R"
rc=$(run "$R"); FULL=$(steps)
NFULL=$(grep -c '^==> ' "$T/out")
# AC-12: no flag = the steps of main plus "check --fast tests"
MAIN="shell syntax|shell syntax (host gate)|node syntax|shell syntax (lint rules)|agents and playbooks|lint rule tests|approval and gate tests|host gate tests|envelope guard tests|path policy tests|stop hook tests|tool tests|loop guard tests|graph refresh tests|desk tests|agency tests|check --fast tests|desk parity|no secrets in the repo|desk timing (AC-40, serial, last)|"
t "AC-12 no flag: exit 0"                                         0 "$rc"
t "AC-12 no flag: steps equal those of main plus check --fast tests" "$MAIN" "$FULL"
t "AC-12 no flag: ends CHECK GREEN (full)"                        yes "$(has 'CHECK GREEN (full)')"
t "AC-13 no flag: no FAST label"                                  no "$(has 'FAST: not delivery evidence')"

# AC-10: lint-only diff (unstaged)
echo "// touch" >> "$R/harness/bin/lint.js"
rc=$(run "$R" --fast)
t "AC-10 lint-only diff: exit 0"                                  0 "$rc"
t "AC-10 lint-only diff: exactly the always-steps" "shell syntax|shell syntax (host gate)|node syntax|shell syntax (lint rules)|agents and playbooks|lint rule tests|no secrets in the repo|" "$(steps)"
t "AC-13 mapped run: CHECK GREEN (fast)"                          yes "$(has 'CHECK GREEN (fast)')"
t "AC-13 mapped run: never CHECK GREEN (full)"                    no "$(has 'CHECK GREEN (full)')"
t "AC-13 mapped run: last line"                                   "FAST: not delivery evidence" "$(last)"
git -C "$R" checkout -q -- harness/bin/lint.js

# AC-11: triggers and the unmapped path each run the full set (fast labels)
fullcase() { # name, setup command run in $R
  git -C "$R" checkout -q -- . 2>/dev/null; git -C "$R" clean -fdq
  ( cd "$R" && eval "$2" ); rc=$(run "$R" --fast)
  t "AC-11 $1: full set" "$FULL" "$(steps)"
  t "AC-13 $1: fast labels, last line" "FAST: not delivery evidence" "$(last)"
  t "AC-13 $1: never CHECK GREEN (full)" no "$(has 'CHECK GREEN (full)')"
}
fullcase "unmapped path"            'echo x > harness/bin/zz-new.js'
fullcase "trigger harness/policy.js" 'echo "// t" >> harness/policy.js'
fullcase "trigger harness/bin/check" 'echo "# t" >> harness/bin/check'
fullcase "trigger harness/README.md" 'echo "t" >> harness/README.md'
fullcase "trigger under harness/test/" 'echo "# t" >> harness/test/loop.sh'
fullcase "trigger top-level harness js" 'echo "// t" >> harness/notify.js'
fullcase "trigger .github"          'mkdir -p .github && echo x > .github/z.yml'
fullcase "trigger harness/keys"     'mkdir -p harness/keys && echo x > harness/keys/z.pem'
fullcase "trigger harness/bin/company-run.sh" 'echo "# t" >> harness/bin/company-run.sh'
fullcase "trigger .claude/settings.json" 'mkdir -p .claude && echo "{}" > .claude/settings.json'
fullcase "trigger CLAUDE.md"        'echo x > CLAUDE.md'
fullcase "changed path with a glob character: full set" 'echo x > "harness/bin/z*.js"'
fullcase "empty changed set"        'true'
git -C "$R" checkout -q -- . ; git -C "$R" clean -fdq

# a failing run: fast labels, CHECK FAILED, last line
printf '#!/bin/sh\necho boom\nexit 1\n' > "$R/harness/test/host-gate.sh"; echo "// t" >> "$R/harness/policy.js"
rc=$(run "$R" --fast)
t "AC-13 failing run: exit 1"                                     1 "$rc"
t "AC-13 failing run: CHECK FAILED"                               yes "$(has 'CHECK FAILED')"
t "AC-13 failing run: never CHECK GREEN"                          no "$(has 'CHECK GREEN')"
t "AC-13 failing run: last line"                                  "FAST: not delivery evidence" "$(last)"
git -C "$R" checkout -q -- . ; git -C "$R" clean -fdq

# unparsable README map (base commit holds the broken README; the change itself is a mapped lint.js)
B="$T/b"; mk "$B" broken; echo "// t" >> "$B/harness/bin/lint.js"
rc=$(run "$B" --fast)
t "AC-11 unparsable README map: full set"                         "$FULL" "$(steps)"
# no origin/main and no main
N="$T/n"; mk "$N"; gg "$N" branch -m trunk; echo "// t" >> "$N/harness/bin/lint.js"
rc=$(run "$N" --fast)
t "AC-11 no origin/main and no main: full set"                    "$FULL" "$(steps)"

# changed-set detection: a mapped path that narrows (graph-refresh.sh => graph refresh tests), seen as staged, unstaged, untracked, rename
D="$T/d"; mk "$D"
echo "# t" >> "$D/harness/bin/graph-refresh.sh"; gg "$D" add harness/bin/graph-refresh.sh
rc=$(run "$D" --fast)
t "AC-11 staged-only change: graph refresh tests run"             yes "$(ranstep 'graph refresh tests')"
t "AC-11 staged-only change: narrowed (no path policy tests)"     no "$(ranstep 'path policy tests')"
gg "$D" reset -q; git -C "$D" checkout -q -- .; echo "# t" >> "$D/harness/bin/graph-refresh.sh"
rc=$(run "$D" --fast)
t "AC-11 unstaged-only change: graph refresh tests run"           yes "$(ranstep 'graph refresh tests')"
t "AC-11 unstaged-only change: narrowed"                          no "$(ranstep 'path policy tests')"
U="$T/u"; mk "$U"; gg "$U" rm -q --cached harness/bin/graph-refresh.sh; gg "$U" commit -q -m drop
echo "# t" > "$U/harness/bin/graph-refresh.sh"
rc=$(run "$U" --fast)
t "AC-11 untracked-only change: graph refresh tests run"          yes "$(ranstep 'graph refresh tests')"
t "AC-11 untracked-only change: narrowed"                         no "$(ranstep 'path policy tests')"
M="$T/m"; mk "$M"; gg "$M" rm -q harness/bin/footprint.js; gg "$M" commit -q -m drop
gg "$M" mv harness/bin/graph-refresh.sh harness/bin/footprint.js
rc=$(run "$M" --fast)
t "AC-11 rename, old side (graph refresh tests)"                  yes "$(ranstep 'graph refresh tests')"
t "AC-11 rename, new side (tool tests)"                           yes "$(ranstep 'tool tests')"
t "AC-11 rename: narrowed"                                        no "$(ranstep 'path policy tests')"

# AC-12: CI ignores the flag
for v in CI GITHUB_ACTIONS; do
  echo "// t" >> "$R/harness/bin/lint.js"
  ( cd "$R" && env "$v=1" sh harness/bin/check --fast ) > "$T/out" 2>&1; rc=$?
  t "AC-12 $v set: exit 0"                                        0 "$rc"
  t "AC-12 $v set: notice printed"                                yes "$(has 'ignoring --fast')"
  t "AC-12 $v set: full steps"                                    "$FULL" "$(steps)"
  t "AC-12 $v set: ends like a full run"                          "CHECK GREEN (full)" "$(last)"
  git -C "$R" checkout -q -- .
done

# AC-14: README map, trigger copy, rule
RD="$HERE/README.md"
mapf() { sed -n '/fast-map:begin/,/fast-map:end/p' "$RD" | grep -v 'fast-map:' | grep -v '^[[:space:]]*$'; }
t "AC-14 README map exists with rows"                             yes "$([ "$(mapf | wc -l)" -ge 5 ] && echo yes || echo no)"
t "AC-14 map rows are 'path => suites'"                           0 "$(mapf | grep -cv '^[A-Za-z0-9_./-]* => ')"
t "AC-14 map row paths: no glob, no trailing slash"               0 "$(mapf | sed 's/ => .*//' | grep -c '[*?]\|/$')"
SUITES="harness/test/lint-rules.sh harness/test/run.sh harness/test/host-gate.sh harness/test/guard.sh harness/test/policy.sh harness/test/stop.sh harness/test/tools.sh harness/test/loop.sh harness/test/graph-refresh.sh harness/test/desk.sh harness/test/agency.sh harness/test/check-fast.sh harness/bin/desk-parity.js harness/test/fixtures/desk/detector.test.js"
miss=""; for s in $SUITES; do mapf | sed 's/^[^ ]* => //' | tr ' ' '\n' | grep -qx "$s" || miss="$miss $s"; done
t "AC-14 no suite missing from the map"                           "" "$miss"
miss=""; for f in $(ls "$HERE/test"); do grep -qF "$f" "$RD" || miss="$miss $f"; done
t "AC-14 every entry of harness/test/ is named in README"         "" "$miss"
trig() { sed -n "/$2/,/$3/p" "$1" | grep -v "fast-triggers:" | grep -v '^[[:space:]]*$' | sort; }
t "AC-14 README trigger list equals the one in check"             "$(trig "$HERE/bin/check" 'fast-triggers:begin' 'fast-triggers:end')" "$(trig "$RD" 'fast-triggers:begin' 'fast-triggers:end')"
t "AC-14 check triggers are not empty"                            yes "$([ -n "$(trig "$HERE/bin/check" 'fast-triggers:begin' 'fast-triggers:end')" ] && echo yes || echo no)"
src() { grep "^const $1 = " "$HERE/policy.js" | sed 's#^[^/]*/##; s#/[a-z]*;.*##; s#\\/#/#g'; }
for n in ENFORCEMENT ANYWHERE; do
  t "AC-14 check pattern $n equals policy.js" "$(src $n)" "$(grep "^regex .*" "$HERE/bin/check" | sed 's/^regex //' | grep -F -x -- "$(src $n)")"
done
for w in 'CHECK GREEN (full)' 'qa-engineer' 'appsec' 'internal-auditor' '--fast' 'CI'; do
  t "AC-14 README rule mentions $w"                               yes "$(grep -qF -- "$w" "$RD" && echo yes || echo no)"
done
# AC-15
out=$(grep -r -- '--fast' "$REPO/.github/workflows" 2>&1); r=$?
t "AC-15 no workflow passes --fast: exit 1"                       1 "$r"
t "AC-15 no workflow passes --fast: no output"                    "" "$out"


# ---- spec 0058: check --part and --reused -----------------------------------------------------------------------------------
# AC-1: the three parts of 7.1; together the steps of a plain run, none twice
P="$T/p"; mk "$P"
P1="envelope guard tests|"
P2="host gate tests|path policy tests|desk tests|agency tests|check --fast tests|"
P3="shell syntax|shell syntax (host gate)|node syntax|shell syntax (lint rules)|agents and playbooks|lint rule tests|approval and gate tests|stop hook tests|tool tests|loop guard tests|graph refresh tests|desk parity|no secrets in the repo|desk timing (AC-40, serial, last)|"
all=""
for n in 1 2 3; do
  rc=$(run "$P" --part $n); got=$(steps); all="$all$got"
  case $n in 1) want=$P1 ;; 2) want=$P2 ;; 3) want=$P3 ;; esac
  t "AC-1 part $n: exit 0"                                        0 "$rc"
  t "AC-1 part $n: the steps of 7.1"                              "$want" "$got"
  t "AC-1 part $n: last line"                                     "CHECK PART $n PASSED: not delivery evidence" "$(last)"
  t "AC-1 part $n: no CHECK GREEN"                                no "$(has 'CHECK GREEN')"
done
sorted() { printf '%s' "$1" | tr '|' '\n' | sort; }
t "AC-1 the parts together equal the plain steps"                 "$(sorted "$FULL")" "$(sorted "$all")"
t "AC-1 no label twice"                                           "" "$(sorted "$all" | uniq -d)"

# AC-3: misuse exits 2 before any step
nouse() { # name, then the arguments
  name=$1; shift; rc=$(run "$P" "$@")
  t "AC-3 $name: exit 2"                                          2 "$rc"
  t "AC-3 $name: no step"                                         "" "$(steps)"
  t "AC-3 $name: no CHECK"                                        no "$(has 'CHECK')"
}
nouse "--part"                 --part
nouse "--part 0"               --part 0
nouse "--part 4"               --part 4
nouse "--part 1 --fast"        --part 1 --fast
nouse "--fast --part 1"        --fast --part 1
nouse "--part 1 --reused"      --part 1 --reused
nouse "--part 1 --reused x"    --part 1 --reused x
nouse '--part 1 --reused ""'   --part 1 --reused ""
nouse "--reused 5"             --reused 5

# AC-4: reuse runs only the steps marked always
ALWAYS="shell syntax|shell syntax (host gate)|node syntax|shell syntax (lint rules)|agents and playbooks|desk parity|no secrets in the repo|"
tree=$(git -C "$P" rev-parse 'HEAD^{tree}')
for n in 1 2 3; do
  rc=$(run "$P" --part $n --reused 42)
  want=""; [ $n = 3 ] && want=$ALWAYS
  t "AC-4 part $n reused: exit 0"                                 0 "$rc"
  t "AC-4 part $n reused: steps"                                  "$want" "$(steps)"
  t "AC-4 part $n reused: last line"                              "CHECK REUSED: tree $tree tested in run 42" "$(last)"
done
echo 'process.exit(1);' > "$P/harness/bin/lint.js"
rc=$(run "$P" --part 3 --reused 42)
t "AC-4 failing lint: exit 1"                                     1 "$rc"
t "AC-4 failing lint: CHECK FAILED"                               yes "$(has 'CHECK FAILED')"
t "AC-4 failing lint: no CHECK REUSED"                            no "$(has 'CHECK REUSED')"
git -C "$P" checkout -q -- .
# AC-4 (QA-02): an unborn HEAD makes git rev-parse fail while every "always" step still passes
git -C "$P" symbolic-ref HEAD refs/heads/unborn
rc=$(run "$P" --part 3 --reused 42)
t "AC-4 failing rev-parse: exit 1"                                1 "$rc"
t "AC-4 failing rev-parse: no CHECK REUSED"                       no "$(has 'CHECK REUSED')"
git -C "$P" symbolic-ref HEAD refs/heads/main

# AC-2: a failing suite fails its own part only; a step without a part fails every part
printf '#!/bin/sh\nexit 1\n' > "$P/harness/test/policy.sh"
for n in 1 2 3; do
  rc=$(run "$P" --part $n)
  want=0; [ $n = 2 ] && want=1
  t "AC-2 failing path policy stub, part $n: exit"                $want "$rc"
  t "AC-2 failing path policy stub, part $n: CHECK FAILED"        "$([ $n = 2 ] && echo yes || echo no)" "$(has 'CHECK FAILED')"
done
git -C "$P" checkout -q -- .
awk '/^# AC-40 timing/ { print "step \"zz extra\" true" } { print }' "$HERE/bin/check" > "$P/harness/bin/check"
for n in 1 2 3; do
  rc=$(run "$P" --part $n)
  t "AC-2 step without a part, part $n: exit 1"                   1 "$rc"
  t "AC-2 step without a part, part $n: named"                    yes "$(has 'FAIL  step without a part: zz extra')"
done

# spec 0058 R-5: the ci-reuse tests run from here, so check needs no new step
node "$HERE/test/ci-reuse.test.js"
t "0058 AC-5 to AC-8 ci-reuse.test.js passes"                     0 "$?"

echo; if [ "$fail" -eq 0 ]; then echo "CHECK-FAST TESTS GREEN: $pass passed, 0 failed"; else echo "CHECK-FAST TESTS FAILED: $pass passed, $fail failed"; fi
[ "$fail" -eq 0 ]
