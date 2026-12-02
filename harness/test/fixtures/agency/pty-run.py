#!/usr/bin/env python3
"""pty-run.py <y|n|empty|none> <cmd> [args...]: run cmd with a controlling terminal.

y/n/empty: run on a real pty; when the prompt "[y/N]" shows, type y, n or just Enter.
none:      run in a new session with no controlling terminal (so /dev/tty cannot be opened).
Prints the command output, exits with the command's exit code.
"""
import os
import pty
import select
import subprocess
import sys

mode, cmd = sys.argv[1], sys.argv[2:]
if mode == "none":
    r = subprocess.run(cmd, stdin=subprocess.DEVNULL, capture_output=True, text=True, start_new_session=True)
    sys.stdout.write(r.stdout + r.stderr)
    sys.exit(r.returncode)

reply = {"y": b"y\n", "n": b"n\n", "empty": b"\n"}[mode]
pid, fd = pty.fork()
if pid == 0:
    os.execvp(cmd[0], cmd)
buf = b""
sent = False
while True:
    try:
        ready, _, _ = select.select([fd], [], [], 20)
        if not ready:
            os.kill(pid, 9)
            break
        data = os.read(fd, 4096)
    except OSError:
        break
    if not data:
        break
    buf += data
    if not sent and b"[y/N]" in buf:
        os.write(fd, reply)
        sent = True
_, status = os.waitpid(pid, 0)
sys.stdout.write(buf.decode("utf8", "replace").replace("\r\n", "\n"))
sys.exit(os.waitstatus_to_exitcode(status))
