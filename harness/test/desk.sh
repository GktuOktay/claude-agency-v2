#!/bin/sh
# harness/test/desk.sh: desk port tests (spec 0016). T-4 part: core, floor, local adapter, event signing.
# The node file prints "ok"/"FAIL" lines; exit non-zero when any case failed.
set -u
HERE=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
node "$HERE/fixtures/desk/core.test.js"
