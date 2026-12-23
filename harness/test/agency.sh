#!/bin/sh
# harness/test/agency.sh: config floor, validator, catalog, questionnaire, profiles, reconfigure
# (spec 0016, AC-25, AC-26, AC-35, AC-38, AC-41; spec 0019 CB-8, CB-9, CB-13, CB-15, PB-2, PB-3). No network, no Docker; temp dirs only.
# Needs node and python3 (python3 drives a real pty for the /dev/tty cases).
set -u
HERE=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
H="$HERE/fixtures/agency/helper.js"
# the real-terminal cases must not see a leaked test override
unset COMPANY_TEST_MODE AGENCY_TEST_TTY
pass=0; fail=0
for part in reject perf floor profiles onboard matrix reconfigure design remove; do
  echo "--- $part"
  out=$(node "$H" "$part" 2>&1); rc=$?
  printf '%s\n' "$out"
  p=$(printf '%s\n' "$out" | grep -c '^ok  ')
  f=$(printf '%s\n' "$out" | grep -c '^FAIL')
  pass=$((pass+p)); fail=$((fail+f))
  if [ "$rc" != 0 ] && [ "$f" = 0 ]; then fail=$((fail+1)); echo "FAIL  $part helper crashed (rc=$rc)"; fi
done
echo "--- modes"
out=$(node "$HERE/fixtures/agency/modes.test.js" 2>&1); rc=$?
printf '%s\n' "$out"
p=$(printf '%s\n' "$out" | grep -c '^ok  ')
f=$(printf '%s\n' "$out" | grep -c '^FAIL')
pass=$((pass+p)); fail=$((fail+f))
if [ "$rc" != 0 ] && [ "$f" = 0 ]; then fail=$((fail+1)); echo "FAIL  modes test crashed (rc=$rc)"; fi
echo "--- onboard"
out=$(node "$HERE/fixtures/agency/onboard.test.js" 2>&1); rc=$?
printf '%s\n' "$out"
p=$(printf '%s\n' "$out" | grep -c '^ok  ')
f=$(printf '%s\n' "$out" | grep -c '^FAIL')
pass=$((pass+p)); fail=$((fail+f))
if [ "$rc" != 0 ] && [ "$f" = 0 ]; then fail=$((fail+1)); echo "FAIL  onboard test crashed (rc=$rc)"; fi
echo "agency: $pass passed, $fail failed"
[ "$fail" = 0 ]
