#!/usr/bin/env python3
"""pty-seq.py <json-script> <cmd> [args...]: run cmd on a real pty and answer prompts in order.

json-script: list of [pattern, reply]; when pattern shows in the output (after the previous match)
the reply plus a newline is typed (after a short pause, so a hidden prompt has echo off).
Prints the terminal output, exits with the command's exit code. 20 s idle kills the child.
"""
import json
import os
import pty
import select
import sys
import time

script = json.loads(sys.argv[1])
cmd = sys.argv[2:]
pid, fd = pty.fork()
if pid == 0:
    os.execvp(cmd[0], cmd)
buf = b""
pos = 0
step = 0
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
    if step < len(script):
        pat = script[step][0].encode()
        i = buf.find(pat, pos)
        if i >= 0:
            pos = i + len(pat)
            time.sleep(0.4)
            os.write(fd, script[step][1].encode() + b"\n")
            step += 1
_, status = os.waitpid(pid, 0)
sys.stdout.write(buf.decode("utf8", "replace").replace("\r\n", "\n"))
sys.exit(os.waitstatus_to_exitcode(status))
