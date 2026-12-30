#!/usr/bin/env python3
"""Recomputes every project in `ripgit --json` from real `git log` output and compares.

Usage: tests/crosscheck.py RIPGIT DIR [ripgit options...]
Independent of the Blood code on purpose: it follows docs/METHODOLOGY.md, sections 1 and 2.
Projects pooled from several clones are checked only when git can see one repository.
"""
import datetime as dt
import json
import os
import subprocess
import sys

DAY = 86400
EARLIEST = 631152000


def git(repo, *args):
    env = dict(os.environ, GIT_OPTIONAL_LOCKS="0", GIT_CONFIG_COUNT="1", GIT_CONFIG_KEY_0="safe.directory", GIT_CONFIG_VALUE_0="*")
    return subprocess.run(["git", "-C", repo, *args], capture_output=True, env=env, check=True).stdout


def believable(t, now):
    return min(t, now) if EARLIEST <= t <= now + DAY else 0


def zone(z):
    m = (int(z[1:3]) * 60 + int(z[3:5])) * (-1 if z[0] == "-" else 1)
    return m if -840 <= m <= 840 else 0


def facts(repo, now, mine):
    raw = git(repo, "log", "--topo-order", "--reverse", "--format=%x00%at%x01%ct%x01%ai%x01%an%x01%ae%x01%s", "HEAD", "--branches", "--remotes")
    rows, seen, sign = [], set(), 0
    for entry in raw.decode("utf-8", "replace").split("\0")[1:]:
        at, ct, ai, name, mail, subject = entry.rstrip("\n").split("\x01")
        name, mail = name.strip().lower(), mail.strip().lower()
        if "[bot]" in name or "[bot]" in mail or name in ("dependabot", "renovate", "github-actions"):
            continue
        a, c = believable(int(at), now), believable(int(ct), now)
        sign = max(sign, a, c)
        if (at, mail, subject) in seen:
            continue
        seen.add((at, mail, subject))
        rows.append((a or c, zone(ai.split()[-1]), mine(name, mail), mail, subject))
    own = [r for r in rows if r[2]]
    dated = sorted((r for r in own if r[0]), key=lambda r: r[0])
    times = [r[0] for r in dated]
    gaps = [b - a for a, b in zip(times, times[1:])]
    local = lambda r: dt.datetime.fromtimestamp(r[0] + r[1] * 60, dt.timezone.utc).date()
    files = [l for l in git(repo, "ls-tree", "-r", "-l", "-z", "HEAD").split(b"\0") if l and not l.startswith(b"160000")]
    return {
        "commits": len(own),
        "born": times[0],
        "died": times[-1],
        "tz_min": dated[0][1],
        "lifespan_s": times[-1] - times[0],
        "silent_s": now - sign,
        "active_days": len({local(r) for r in dated}),
        "contributors": len({"me" if r[2] else r[3] for r in rows}),
        "longest_gap_s": max(gaps) if gaps else None,
        "resurrections": sum(g >= 90 * DAY for g in gaps),
        "files": len(files),
        "size_bytes": sum(int(l.split(b"\t")[0].split()[3]) for l in files),
        "tags": len(git(repo, "tag").splitlines()),
    }


def main():
    binary, root, *options = sys.argv[1:]
    out = subprocess.run([binary, root, "--all-time", "--json", *options], capture_output=True, check=True).stdout
    data = json.loads(out)
    home = os.environ["HOME"]
    everyone = "--all-authors" in options
    emails = set()
    if not everyone:
        listed = subprocess.run(["git", "config", "--global", "--get-all", "user.email"], capture_output=True, text=True).stdout
        emails = {e.strip().lower() for e in listed.split()}
    bad = compared = skipped = 0
    for p in data["projects"]:
        repo = p["path"].replace("~", home, 1) if p["path"].startswith("~") else p["path"]
        if p["shallow"] or not os.path.isdir(repo):
            skipped += 1
            continue
        local = subprocess.run(["git", "-C", repo, "config", "--local", "user.email"], capture_output=True, text=True).stdout.strip().lower()
        want = facts(repo, data["generated_at"], lambda name, mail: everyone or mail in emails or mail == local)
        compared += 1
        wrong = {k: (p[k], v) for k, v in want.items() if p[k] != v}
        if wrong:
            bad += 1
            print(f"DIFF {repo}: " + ", ".join(f"{k}: ripgit {a}, git {b}" for k, (a, b) in wrong.items()))
    total = data["scan"]["repos_analyzed"] + sum(s["count"] for s in data["scan"]["skipped"])
    if total != data["scan"]["repos_found"]:
        bad += 1
        print(f"DIFF scan: {total} accounted for, {data['scan']['repos_found']} found")
    print(f"{compared} projects compared with git, {bad} differ, {skipped} not comparable")
    sys.exit(1 if bad or not compared else 0)


main()
