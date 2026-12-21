#!/bin/sh
# harness/test/desk.sh: desk port tests (spec 0016). T-4 part: core, floor, local adapter, event signing. T-5 part: tabtab adapter.
# The node files print "ok"/"FAIL" lines; exit non-zero when any file failed.
# DESK_TIMING=skip leaves out the AC-40 timing cases; harness/bin/check runs them last, serially, with DESK_TIMING=only.
set -u
HERE=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
rc=0
run() { node "$1" || rc=1; }
run "$HERE/fixtures/desk/core.test.js"
# T-5: TabTab adapter against the in-process fake (AC-7, 14..17). Live probes P-4/P-7 are OPEN (need a real token).
run "$HERE/fixtures/desk/tabtab.test.js"
# T-6: parity matrix and check (AC-18, REQ-21)
run "$HERE/fixtures/desk/parity.test.js"
# T-7: DESK hook (AC-20..24)
run "$HERE/fixtures/desk/hook.test.js"
# T-8: session-start detector (AC-39, 40, 27)
run "$HERE/fixtures/desk/detector.test.js"
# T-11: settings entries and installer (AC-31, 32)
run "$HERE/fixtures/desk/settings.test.js"
# fix round 2: fastTop git-dir check, AC-40 timing isolation
run "$HERE/fixtures/desk/round2.test.js"
# 0017 P-1: scanPaths (AC-14)
run "$HERE/fixtures/desk/paths.test.js"
# 0017 P-2: prune, queue cap, quarantine, path scan in hook and tt (AC-10..13, 15)
run "$HERE/fixtures/desk/retention.test.js"
# 0017 P-3: user entry, canary, core set, project links, footprint --home (AC-4..6, 9)
run "$HERE/fixtures/desk/rollout.test.js"
# 0017 P-0: adapter vs a strict stub, structuredContent reads, create_issue mapping (AC-16)
run "$HERE/fixtures/desk/tt-read.test.js"
# 0036: question package check of the hook (AC-9..13)
run "$HERE/fixtures/desk/question.test.js"
exit "$rc"
