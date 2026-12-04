#!/bin/sh
# Test shim for `docker` (spec 0019 W-2). Logs "<cwd>|<argv>" to $SHIM_LOG; answers from env:
#   SHIM_CONFIG       JSON printed for `compose ... config --format json` when the pin override is among the files
#   SHIM_BASE_CONFIG  JSON printed when it is not (defaults to SHIM_CONFIG)
#   SHIM_UP_FLAG      file touched on `up -d` (tests start a fake Penpot after it)
#   SHIM_VERSION      printed for `compose version --short` (default 5.7.0)
echo "$PWD|$*" >> "$SHIM_LOG"
case "$1" in
  info) exit 0 ;;
  compose)
    case "$*" in
      *"version --short"*) echo "${SHIM_VERSION:-5.7.0}"; exit 0 ;;
      *"config --format json"*)
        case "$*" in
          *docker-compose.pin.yaml*) cat "$SHIM_CONFIG" ;;
          *) cat "${SHIM_BASE_CONFIG:-$SHIM_CONFIG}" ;;
        esac
        exit 0 ;;
      *"up -d"*) [ -n "${SHIM_UP_FLAG:-}" ] && : > "$SHIM_UP_FLAG"; exit 0 ;;
      *" ps"*) exit 0 ;;
    esac
    exit 1 ;;
esac
exit 1
