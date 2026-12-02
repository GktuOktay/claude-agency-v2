#!/bin/sh
# harness/test/desk.sh: desk port tests (spec 0016). T-4 part: core, floor, local adapter, event signing. T-5 part: tabtab adapter.
# The node file prints "ok"/"FAIL" lines; exit non-zero when any case failed.
set -u
HERE=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
node "$HERE/fixtures/desk/core.test.js"
# T-5: TabTab adapter against the in-process fake (AC-7, 14..17). Live probes P-4/P-7 are OPEN (need a real token).
node "$HERE/fixtures/desk/tabtab.test.js"
# T-6: parity matrix and check (AC-18, REQ-21)
node "$HERE/fixtures/desk/parity.test.js"
# T-7: DESK hook (AC-20..24)
node "$HERE/fixtures/desk/hook.test.js"
# T-8: session-start detector (AC-39, 40, 27)
node "$HERE/fixtures/desk/detector.test.js"
# T-11: settings entries and installer (AC-31, 32)
node "$HERE/fixtures/desk/settings.test.js"
