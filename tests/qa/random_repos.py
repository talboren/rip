#!/usr/bin/env python3
"""Writes random small repositories that aim at the edges of docs/METHODOLOGY.md: midnight, New Year,
odd time zones, wrong clocks, bots, shared projects, equal times, copies, merges, clones and templates.

Usage: tests/qa/random_repos.py DIR SEED [COUNT]      Same seed, same repositories. Then:
  HOME=DIR/home RIPGIT_NOW=1798718400 tests/qa/oracle.py RIPGIT DIR/code
"""
import os, random, subprocess, sys
from concurrent.futures import ThreadPoolExecutor

NOW, DAY = 1798718400, 86400
Y26 = 1767225600
ME = ["Maya Fixture <maya@example.com>"] * 8 + ["Maya F <MAYA@Example.com>", "maya fixture <old@example.net>", "Maya <42+mayaf@users.noreply.github.com>", "Someone <mayaf@users.noreply.github.com>"]
PAL = ["Sam Other <sam@example.org>", "Kim Third <kim@example.org>", "maya <other-maya@example.org>", "Bob <1+bob@users.noreply.github.com>"]
BOT = ["dependabot[bot] <49699333+dependabot[bot]@users.noreply.github.com>", "Renovate <bot@renovateapp.com>", "github-actions <a@example.org>"]
ZONES = ["+0000", "+0200", "-0800", "+0530", "+1400", "-1200", "+1245", "-0330"]
TEXT = ["initial commit", "Initial commit.", "init", "wip", "WIP!", "fix", "Fix", "fix login", "fixes #12", "fixture data", "final", "finally done", "unfinished", "done…", "Update README.md", "readme tweaks", "add  parser", "refactor", "Merge branch 'x'", "", "v1", "completely new", "日本語"]
FILES = ["README.md", "LICENSE", ".gitignore", "main.ts", "src/a.py", "src/b.rs", "vendor/x.js", "dist/app.js", "package-lock.json", "data.json", "deep/er/c.go", "Makefile", "sub/README.md", "a.min.js", "types.d.ts"]


def moment(r):
    pick = r.random()
    if pick < .15: return Y26 + r.randint(-15, 15) * 3600 + r.choice([-1, 0, 1])                      # New Year in some zone
    if pick < .30: return NOW - r.choice([7, 14, 30, 90, 91]) * DAY + r.choice([-1, 0, 1])               # exactly on a limit
    if pick < .40: return Y26 + r.randint(0, 20) * DAY + r.randint(0, DAY)
    if pick < .50: return Y26 + r.randint(0, 360) * DAY + r.choice([0, 1, -1, 5 * 3600, 5 * 3600 - 1])   # midnight and five
    if pick < .60: return NOW - r.randint(400, 2000) * DAY
    return Y26 + r.randint(0, 364 * DAY)


def stream(r, start, n, mostly, pooled):
    used = set(); out, t, files, heads, last = [], start, set(), [], None
    for i in range(1, n + 1):
        who = r.choice(ME if r.random() < mostly else PAL); who = r.choice(BOT) if r.random() < .05 else who
        a = t if pooled or r.random() > .03 else r.choice([0, 1, 631151999, NOW + 3600, NOW + DAY, NOW + DAY + 1, NOW + 400 * DAY])
        c = a if r.random() > .1 else r.choice([a + r.randint(0, 200 * DAY), 0, NOW + 400 * DAY])
        text = r.choice(TEXT)
        z = r.choice(ZONES)
        if last and r.random() < .06: who, a, text, z = last   # a copy, as a rebase or cherry-pick leaves behind
        elif (a, text) in used: text = f"{text} {i}"           # no accidental copies: which one survives is not specified
        used.add((a, text)); last = (who, a, text, z); m = text.encode()
        body = m + r.choice([b"\n", b"\n\nlonger body\n", b"\nsecond line of the subject\n" if m else b"\n"])
        out.append(b"commit refs/heads/%s\nmark :%d\nauthor %s %d %s\ncommitter %s %d %s\ndata %d\n%s\n" % (b"side" if heads and r.random() < .15 else b"main", i, who.encode(), a, z.encode(), who.encode(), c, z.encode(), len(body), body))
        if heads:
            out.append(b"from :%d\n" % r.choice(heads[-1:] * 5 + heads))
            if len(heads) > 3 and r.random() < .1: out.append(b"merge :%d\n" % r.choice(heads[:-1]))
        heads.append(i)
        for f in r.sample(FILES, r.randint(0, 3)) if r.random() < .8 else []:
            blob = b"".join(b"line %d\n" % r.randint(0, 9) for _ in range(r.randint(0, 9))); out.append(b"M 100644 inline %s\ndata %d\n%s\n" % (f.encode(), len(blob), blob))
        t += r.choice([0, 0, 1, 60, 3600, DAY - 1, DAY, 2 * DAY, 7 * DAY - 1, 7 * DAY, 30 * DAY, 90 * DAY - 1, 90 * DAY, 100 * DAY])
        if t > NOW: t = NOW - r.randint(0, 5 * DAY)
    return b"".join(out)


def run(*a, **k): subprocess.run(["git", *a], check=True, capture_output=True, **k)


def make(code, seed, i):
    r = random.Random(seed * 1000 + i); p = os.path.join(code, f"r{i:03}")
    remote = r.choice([f"git@Example.com:maya/r{i}.git", "https://x:y@example.com/team/shared/", "ssh://git@example.com/team/shared.git", "../up"]) if r.random() < .3 else ""; pooled = "shared" in remote
    run("init", "-q", "-b", "main", p); run("-C", p, "fast-import", "--force", "--quiet", input=stream(r, r.randint(Y26, NOW) if pooled else moment(r), r.choice([1, 1, 2, 2, 3, 5, 9, 25]), r.choice([1, 1, 1, .5, .3, 0]), pooled))
    if r.random() < .15: run("-C", p, "config", "user.email", "sam@example.org") if seed % 5 == 0 else None
    if r.random() < .2: run("-C", p, "tag", "v1", "main")
    if remote: run("-C", p, "remote", "add", "origin", remote)
    if r.random() < .5: run("-C", p, "read-tree", "main")
    if r.random() < .1: run("-C", p, "checkout", "-q", "-f", "--detach", "main")
    if r.random() < .2:   # a clone, perhaps with more work, perhaps diverged, perhaps shallow
        q = p + "-copy"; depth = ["--depth", "1"] if r.random() < .3 else []
        run("clone", "-q", *depth, "file://" + p, q); run("-C", q, "remote", "remove", "origin") if r.random() < .6 else None
        if r.random() < .6:
            who = r.choice(ME); t = moment(r); n, m = who.split(" <"); env = dict(os.environ, GIT_AUTHOR_NAME=n, GIT_AUTHOR_EMAIL=m[:-1], GIT_AUTHOR_DATE=f"@{t} +0200", GIT_COMMITTER_NAME=n, GIT_COMMITTER_EMAIL=m[:-1], GIT_COMMITTER_DATE=f"@{t} +0200")
            run("-C", q, "commit", "-q", "--allow-empty", "-m", r.choice(TEXT) or "x", env=env)
            if r.random() < .4: run("-C", p, "commit", "-q", "--allow-empty", "-m", "diverged", env=dict(env, GIT_AUTHOR_DATE=f"@{t + 5} -0800"))
    if r.random() < .1: run("-C", p, "worktree", "add", "-q", p + "-tree", "-b", "tree", "main")
    if r.random() < .3: run("-C", p, "gc", "-q")


def main():
    root, seed = os.path.abspath(sys.argv[1]), int(sys.argv[2]); n = int(sys.argv[3]) if len(sys.argv) > 3 else 60
    code = os.path.join(root, "code"); os.makedirs(code); os.makedirs(os.path.join(root, "home")); open(os.path.join(root, "home/.gitconfig"), "w").write("[user]\n\tname = Maya Fixture\n\temail = Maya@Example.com\n[github]\n\tuser = MayaF\n")
    with ThreadPoolExecutor(os.cpu_count()) as ex: list(ex.map(lambda i: make(code, seed, i), range(n)))


if __name__ == "__main__": main()
