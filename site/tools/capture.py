#!/usr/bin/env python3
"""capture.py COLUMNS OUT.cast COMMAND...

Runs COMMAND in a real pseudo-terminal and saves what it printed and when,
as an asciicast v2 file. The time stamps are the measured ones.
"""
import fcntl, json, os, pty, struct, sys, termios, time

cols, out, cmd = int(sys.argv[1]), sys.argv[2], sys.argv[3:]
start = time.monotonic()
pid, fd = pty.fork()
if pid == 0:
    fcntl.ioctl(0, termios.TIOCSWINSZ, struct.pack("HHHH", 50, cols, 0, 0))
    os.environ["TERM"] = "xterm-256color"
    os.execvp(cmd[0], cmd)
chunks = []
while True:
    try:
        data = os.read(fd, 65536)
    except OSError:
        break
    if not data:
        break
    chunks.append((time.monotonic() - start, data))
code = os.waitstatus_to_exitcode(os.waitpid(pid, 0)[1])
end = time.monotonic() - start
with open(out, "w", encoding="utf-8") as f:
    f.write(json.dumps({"version": 2, "width": cols, "height": 50, "duration": round(end, 3)}) + "\n")
    pending = b""
    for t, data in chunks:
        pending += data
        try:
            text = pending.decode()
        except UnicodeDecodeError:
            continue
        pending = b""
        f.write(json.dumps([round(t, 3), "o", text], ensure_ascii=False) + "\n")
sys.exit(code)
