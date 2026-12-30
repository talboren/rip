#!/usr/bin/env python3
"""Writes DIR/code with exactly N quiet projects from 2026 plus a few living ones, for the visual tests.

Usage: tests/qa/stones.py DIR N [WORD]     Same N, same histories. WORD goes into every name, path, author and
message, so two folders that differ only in WORD must give the same share cards. N = 0 leaves one old project."""
import os, random, subprocess, sys
from concurrent.futures import ThreadPoolExecutor

DAY, Y26, NOW = 86400, 1767225600, 1798718400
EXT = ["ts", "ts", "ts", "py", "py", "rs", "go", "js", "swift", "c", "rb", "html"]


def make(code, i, dead, word):
    r = random.Random(i * 7919 + dead); p = os.path.join(code, f"{word}-{i:03}" + ("-with-a-much-longer-name-than-anyone-needs" if i % 17 == 3 else ""))
    n = r.choice([1, 1, 1, 2, 3, 6, 14, 40, 90]) if dead else r.choice([4, 12])
    t = (Y26 + r.randint(0, 270) * DAY + r.randint(0, DAY)) if dead else NOW - r.randint(3, 60) * DAY
    step = r.choice([600, 7200, DAY, 3 * DAY]) if dead else 3600
    if dead: step = min(step, (NOW - 91 * DAY - t) // max(1, n)) if t < NOW - 100 * DAY else 60
    out = []
    for k in range(n):
        m = f"{word} secret plan {i}" if k or i % 3 else "initial commit"
        m = "fix" if k == n - 1 and n > 1 and i % 2 else m
        who = f"{word} Person <{word}@example.com>"
        out.append(f"commit refs/heads/main\nauthor {who} {t + k * max(60, step)} +0200\ncommitter {who} {t + k * max(60, step)} +0200\ndata {len(m)}\n{m}\n")
        body = "x\n" * r.randint(1, 60); out.append(f"M 100644 inline {word}{k % 5}.{EXT[(i * 5) % 12]}\ndata {len(body)}\n{body}\n")
    subprocess.run(["git", "init", "-q", "-b", f"{word}-branch", p], check=True)
    subprocess.run(["git", "-C", p, "fast-import", "--quiet"], input="".join(out).replace("refs/heads/main", f"refs/heads/{word}-branch").encode(), check=True)
    subprocess.run(["git", "-C", p, "remote", "add", "origin", f"https://{word}.example/{word}/{i}.git"], check=True)


def main():
    root, n = os.path.abspath(sys.argv[1]), int(sys.argv[2]); word = sys.argv[3] if len(sys.argv) > 3 else "plot"; code = os.path.join(root, word); os.makedirs(code); os.makedirs(root + "/home")
    open(root + "/home/.gitconfig", "w").write(f"[user]\n\temail = {word}@example.com\n")
    with ThreadPoolExecutor(os.cpu_count()) as ex: list(ex.map(lambda i: make(code, i, i < n, word), range(n + (n + 9) // 10 + (n > 4) * 2)))
    if not n:
        p = code + "/" + word + "-old"; subprocess.run(["git", "init", "-q", p], check=True); d = "@1700000000 +0000"
        subprocess.run(["git", "-C", p, "-c", "user.name=x", "commit", "-q", "--allow-empty", "-m", "old"], check=True, env=dict(os.environ, HOME=root + "/home", GIT_AUTHOR_DATE=d, GIT_COMMITTER_DATE=d))


if __name__ == "__main__": main()
