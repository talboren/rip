#!/usr/bin/env python3
"""Times ripgit on folders made by bench/make_repos.py and prints a Markdown table.

Usage: bench/run.py BINARY DIR...
Warm: every file already in memory; median of 9 runs after 2 unmeasured ones. Cold: the median of
3 runs, each after asking the kernel to drop the folder's file contents (posix_fadvise). That needs
no root, but folder listings and inodes stay cached, so a first run after a reboot is slower.
"""
import json
import os
import re
import statistics as st
import subprocess
import sys
import time

NOW = "1798718400"


def once(binary, root, cores=None):
    env = dict(os.environ, HOME=os.path.join(root, "home"), RIPGIT_NOW=NOW)
    pre = (lambda: os.sched_setaffinity(0, range(cores))) if cores else None
    t = time.perf_counter()
    p = subprocess.Popen([binary, os.path.join(root, "code"), "--all-time", "--json", "--output", "/dev/shm/ripgit-bench.json"], env=env, preexec_fn=pre)
    _, status, use = os.wait4(p.pid, 0)
    p.returncode = status
    if status:
        sys.exit(f"ripgit failed on {root}")
    return (time.perf_counter() - t) * 1000, use.ru_maxrss / 1024


def drop(root):
    os.sync()
    for d, _, names in os.walk(root):
        for n in names:
            fd = os.open(os.path.join(d, n), os.O_RDONLY)
            os.posix_fadvise(fd, 0, 0, os.POSIX_FADV_DONTNEED)
            os.close(fd)


def main():
    binary, *roots = sys.argv[1:]
    cpu = re.search(r"model name\s*: (.*)", open("/proc/cpuinfo").read()).group(1)
    print(f"{cpu}, {os.cpu_count()} threads, Linux {os.uname().release}\n")
    print("| Repositories | Commits | Warm median (min to max) | 1 core, warm | Cold contents | Peak memory |\n|---|---|---|---|---|---|")
    for root in map(os.path.abspath, roots):
        for _ in range(2):
            once(binary, root)
        runs = [once(binary, root) for _ in range(9)]
        single = [once(binary, root, 1)[0] for _ in range(3)]
        cold = []
        for _ in range(3):
            drop(root)
            cold.append(once(binary, root)[0])
        d = json.load(open("/dev/shm/ripgit-bench.json"))
        ms = [r[0] for r in runs]
        print(f"| {d['scan']['repos_found']:,} | {d['summary']['commits_total']:,} | {st.median(ms):.0f} ms ({min(ms):.0f} to {max(ms):.0f}) "
              f"| {st.median(single):.0f} ms | {st.median(cold):.0f} ms | {max(r[1] for r in runs):.0f} MB |", flush=True)
    os.unlink("/dev/shm/ripgit-bench.json")


main()
