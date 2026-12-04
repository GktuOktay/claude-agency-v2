#!/bin/sh
# harness/test/penpot.sh: Penpot setup command (spec 0019 CB-1..CB-7, CB-12, CB-14, CB-16).
# Shim docker on PATH, a fake HTTP server, scratch $HOME and $PENPOT_HOME. Never touches the live Penpot install.
# Needs node and python3 (python3 drives a real pty for the consent cases).
set -u
HERE=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
H="$HERE/fixtures/penpot/helper.js"
unset COMPANY_TEST_MODE AGENCY_TEST_TTY PENPOT_HOME PENPOT_SETUP_DEFAULT_URL PENPOT_PIN_FILE
pass=0; fail=0
for part in url detect up_existing up_fresh link link_url static add settings seams; do
  echo "--- $part"
  out=$(node "$H" "$part" 2>&1); rc=$?
  printf '%s\n' "$out"
  p=$(printf '%s\n' "$out" | grep -c '^ok  ')
  f=$(printf '%s\n' "$out" | grep -c '^FAIL')
  pass=$((pass+p)); fail=$((fail+f))
  if [ "$rc" != 0 ] && [ "$f" = 0 ]; then fail=$((fail+1)); echo "FAIL  $part helper crashed (rc=$rc)"; fi
done
echo "penpot: $pass passed, $fail failed"
[ "$fail" = 0 ]
