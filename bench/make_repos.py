#!/usr/bin/env python3
"""Writes a folder of synthetic Git repositories for benchmarks. Same seed, same history.

Usage: bench/make_repos.py DIR [COUNT] [SEED]     (DIR must not exist)

Sizes follow side projects: most have a handful of commits, a few have thousands. A tenth belong
to someone else, and a fifth are left unpacked, as Git leaves small repositories.
"""
import os
import random
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor

NOW = 1798718400
DAY = 86400
WORDS = "cache parser login button index queue render token layout worker socket schema retry colour".split()
KINDS = [("ts", "TypeScript"), ("py", "Python"), ("rs", "Rust"), ("go", "Go"), ("js", "JavaScript"), ("swift", "Swift")]


def line(r):
    return "    " * r.randint(0, 3) + " ".join(r.choice(WORDS) for _ in range(r.randint(1, 8)))


def history(r, commits, who):
    ext = r.choice(KINDS)[0]
    files = {}
    t = NOW - r.randint(1, 900) * DAY
    out = []
    for n in range(commits):
        out.append(f"commit refs/heads/main\nmark :{n + 1}\nauthor {who} {t} +0200\ncommitter {who} {t} +0200\n")
        text = "initial commit" if n == 0 else f"{r.choice(['fix', 'add', 'wip', 'tidy'])} {r.choice(WORDS)} {n}"
        out.append(f"data {len(text)}\n{text}\n")
        if n:
            out.append(f"from :{n}\n")
        for _ in range(r.randint(8, 30) if n == 0 else r.randint(1, 4)):
            if not files or n == 0 or r.random() < 0.2:
                name = f"src/{r.choice(WORDS)}/{r.choice(WORDS)}{len(files)}.{ext}"
                files[name] = [line(r) for _ in range(r.randint(5, 200))]
            else:
                name = r.choice(list(files))
                body = files[name]
                for _ in range(r.randint(1, 12)):
                    body.insert(r.randint(0, len(body)), line(r))
                del body[r.randint(0, len(body) - 1)]
            blob = "\n".join(files[name]) + "\n"
            out.append(f"M 100644 inline {name}\ndata {len(blob)}\n{blob}\n")
        t = min(t + int(r.expovariate(1 / (r.choice([0.05, 0.5, 3]) * DAY))) + 60, NOW)
    return "".join(out), commits


def build(root, i, seed):
    r = random.Random(seed * 100_003 + i)
    commits = max(1, min(4000, int(r.lognormvariate(2.6, 1.6))))
    who = "Other Person <other@example.org>" if r.random() < 0.1 else "Bench User <bench@example.com>"
    path = os.path.join(root, f"group{i % 12:02}", f"project-{i:04}")
    subprocess.run(["git", "init", "-q", "-b", "main", path], check=True)
    stream, n = history(r, commits, who)
    subprocess.run(["git", "-C", path, "fast-import", "--quiet"], input=stream.encode(), check=True)
    if r.random() < 0.2 and n < 100:
        packs = os.path.join(path, ".git/objects/pack")
        for name in [f for f in os.listdir(packs) if f.endswith(".pack")]:
            aside = os.path.join(path, ".git", name)
            os.rename(os.path.join(packs, name), aside)
            for f in os.listdir(packs):
                os.unlink(os.path.join(packs, f))
            with open(aside, "rb") as f:
                subprocess.run(["git", "-C", path, "unpack-objects", "-q"], stdin=f, check=True)
            os.unlink(aside)
    subprocess.run(["git", "-C", path, "reset", "-q", "--hard"], check=True)
    return n


def main():
    if len(sys.argv) < 2 or os.path.exists(sys.argv[1]):
        sys.exit(__doc__)
    root = os.path.abspath(sys.argv[1])
    count = int(sys.argv[2]) if len(sys.argv) > 2 else 500
    seed = int(sys.argv[3]) if len(sys.argv) > 3 else 1
    os.makedirs(os.path.join(root, "home"))
    with open(os.path.join(root, "home/.gitconfig"), "w") as f:
        f.write("[user]\n\tname = Bench User\n\temail = bench@example.com\n")
    code = os.path.join(root, "code")
    with ThreadPoolExecutor(os.cpu_count()) as pool:
        total = sum(pool.map(lambda i: build(code, i, seed), range(count)))
    print(f"{count} repositories, {total} commits in {code}")


main()
