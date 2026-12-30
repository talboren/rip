#!/usr/bin/env python3
"""Replays every defect QA has found in the scanner, from the original steps, plus close variants.

Usage: tests/qa/regressions.py RIPGIT      Needs git. Works in a temporary folder with its own home.
"""
import hashlib, json, os, re, resource, shutil, signal, subprocess, sys, tempfile, time, zlib

B = os.path.abspath(sys.argv[1]); T = tempfile.mkdtemp(prefix="ripgit-regress."); failed = 0
os.makedirs(T + "/home"); open(T + "/home/.gitconfig", "w").write("[user]\n\tname = Maya Fixture\n\temail = maya@example.com\n[init]\n\tdefaultBranch = main\n")
ENV = {"PATH": os.environ["PATH"], "HOME": T + "/home", "RIPGIT_NOW": "1798718400", "RIP_CONFIG_DIR": T + "/cfg", "COLUMNS": "80", "GIT_CONFIG_NOSYSTEM": "1"}
MARCH = 1772366400


def check(what, ok, seen=""):
    global failed
    failed += not ok; print(f"  {'pass' if ok else 'FAIL'}  {what}" + ("" if ok else f": {seen}"[:400]))
def sh(*a, cwd=None, data=None, env={}, **k): return subprocess.run(a, cwd=cwd, input=data, env={**ENV, **env}, capture_output=True, check=True, **k).stdout
def commit(repo, msg, t, zone="+0000"): sh("git", "commit", "-q", "--allow-empty", "--cleanup=verbatim", "-m", msg, cwd=repo, env={"GIT_AUTHOR_DATE": f"@{t} {zone}", "GIT_COMMITTER_DATE": f"@{t} {zone}"})
def new(area, name): p = f"{T}/{area}/{name}"; sh("git", "init", "-q", p); return p
def scan(area, *a): return json.loads(sh(B, f"{T}/{area}", "--json", *a))
def by(d): return {p["name"]: p for p in d["projects"]}
def status(area): return {n: p["status"] for n, p in by(scan(area)).items()}
def mark(p, s): return sh(B, "mark", p, s).decode()
def raw(repo, body, ref="refs/heads/main"):
    o = sh("git", "hash-object", "-t", "commit", "-w", "--stdin", "--literally", cwd=repo, data=body).decode().strip(); sh("git", "update-ref", ref, o, cwd=repo); return o
def tree(repo, lines): return sh("git", "mktree", cwd=repo, data="".join(lines).encode()).decode().strip()
WHO = "Maya Fixture <maya@example.com>"

# Marks belong to one project.
t = new("tpl", "tpl"); commit(t, "template", MARCH)
for x in "abc":
    sh("git", "clone", "-q", t, f"{T}/marks/{x}"); sh("git", "remote", "remove", "origin", cwd=f"{T}/marks/{x}"); commit(f"{T}/marks/{x}", "work on " + x, MARCH + 86400 + ord(x))
mark(T + "/marks/a", "finished"); s = status("marks")
check("a mark leaves projects from the same template alone", s == {"a": "finished", "b": "abandoned", "c": "abandoned"}, s)
mark(T + "/marks/b", "clear"); s = status("marks"); check("clearing one leaves the other marked", s["a"] == "finished", s)
os.rename(T + "/marks/a", T + "/marks/moved"); s = status("marks"); check("a mark follows a moved folder", s == {"moved": "finished", "b": "abandoned", "c": "abandoned"}, s)
commit(T + "/marks/moved", "more", MARCH + 200000); s = status("marks"); check("and still does after another commit", s.get("moved") == "finished", s)
mark(T + "/marks/moved", "clear"); s = status("marks"); check("a mark can be cleared after a move", s.get("moved") == "abandoned", s)
sh("git", "clone", "-q", T + "/marks/b", T + "/marks/b2"); mark(T + "/marks/b2", "ignore"); s = status("marks"); check("a mark on a clone covers its project", "b" not in s and "b2" not in s and "c" in s, s)
mark(T + "/marks/b", "finished"); s = status("marks"); check("the later mark on another clone wins", "finished" in (s.get("b"), s.get("b2")), s)
sh("git", "worktree", "add", "-q", T + "/marks/c-tree", "-b", "t", cwd=T + "/marks/c"); mark(T + "/marks/c-tree", "finished"); s = status("marks")
check("a mark made in a linked worktree covers its project", s.get("c") == "finished", s)

# The subject is the first paragraph.
r = new("subject", "two"); commit(r, "Fix the parser\nfor empty input", MARCH); commit(r, "Fix the parser\nfor long input\n\nbody", MARCH)
p = by(scan("subject"))["two"]; want = sh("git", "log", "-1", "--format=%s", cwd=r).decode().strip()
check("two commits that differ on the second line stay two", p["commits"] == 2 and p["last_words"] == want == "Fix the parser for long input", p)

# Dates.
for name, line in {"huge": f"author {WHO} 99999999999999999999 +0000", "missing": f"author {WHO}", "negative": f"author {WHO} -5 +0000", "words": f"author {WHO} soon +0000", "zone": f"author {WHO} {MARCH} +9999"}.items():
    r = new("dates", name); commit(r, "good", MARCH); a = sh("git", "rev-parse", "HEAD", cwd=r).decode().strip(); tr = sh("git", "rev-parse", "HEAD^{tree}", cwd=r).decode().strip()
    raw(r, f"tree {tr}\nparent {a}\n{line}\ncommitter {WHO} {MARCH + 60} +0000\n\nodd\n".encode())
d = scan("dates"); n = {k: p["commits"] for k, p in by(d).items()}
check("a commit with an unreadable date still counts", n == dict.fromkeys(["huge", "missing", "negative", "words", "zone"], 2), (n, d["scan"]))

# Text.
for name, msg in {"e": "done…", "f": "done🎉", "g": "all done"}.items(): commit(new("words", name), msg, MARCH)
for i in range(4): commit(new("words", f"x{i}"), "wip", MARCH)
i = [x for x in scan("words")["insights"] if x["id"] == "final_words"]; check('"done…" and "done🎉" are the word done', i and i[0]["headline"] == "3", i)
odd = "".join(map(chr, [0x61C, 0x200E, 0x200F, 0x202A, 0x202E, 0x2066, 0x2069, 0x9B, 0x85, 0x1B, 0x7F])); r = new("bidi", "a" + odd.replace("\x85", "") + "b"); commit(r, "x" + odd + "y", MARCH)
out = sh(B, T + "/bidi", "--json").decode() + sh(B, T + "/bidi", "--no-open", "-o", T + "/b.html").decode() + mark(r, "finished") + json.loads('"%s"' % re.search(r'"last_words":"([^"]*)"', sh(B, T + "/bidi", "--json").decode()).group(1))
check("no direction or control character gets through", not [c for c in odd if c in out], [hex(ord(c)) for c in odd if c in out])
r = new("latin", "latin"); sh("git", "config", "i18n.commitEncoding", "ISO-8859-1", cwd=r); raw(r, f"tree {tree(r, [])}\nauthor {WHO} {MARCH} +0000\ncommitter {WHO} {MARCH} +0000\nencoding ISO-8859-1\n\n".encode() + b"caf\xe9\n")
p = by(scan("latin"))["latin"]; check("ISO-8859-1 messages are read", p["last_words"] == "café", p["last_words"])

# Names that are not UTF-8.
os.makedirs(os.fsencode(T) + b"/bytes/dir\xff/deep"); sh("git", "init", "-q", os.fsencode(T) + b"/bytes/caf\xe9"); commit(new("bytes", "fine"), "x", MARCH)
d = scan("bytes"); k = {x["reason"]: x["count"] for x in d["scan"]["skipped"]}; txt = sh(B, T + "/bytes", "--no-open", "-o", T + "/n.html").decode()
check("a repository with an unreadable name is counted as left out", d["scan"]["repos_found"] == 2 and k == {"unsupported_name": 1}, d["scan"]); check("and the terminal says so", "name" in txt.lower() and "UTF-8" in txt, txt)

# Width, with enough projects for three-digit counts. Each is a copy with a commit object of its own.
r = new("wide", "r0"); e = tree(r, []); bad = []
for i in range(1, 450): shutil.copytree(r + "/.git", f"{T}/wide/r{i}/.git", ignore=shutil.ignore_patterns("hooks"))
for i in range(450):
    t0 = MARCH + i * 7 if i < 390 else 1798718400 - 5 * 86400 - i
    body = f"tree {e}\nauthor {WHO} {t0} +0000\ncommitter {WHO} {t0} +0000\n\nstart\n".encode(); o = b"commit %d\0" % len(body) + body; h = hashlib.sha1(o).hexdigest(); g = f"{T}/wide/r{i}/.git"
    os.makedirs(f"{g}/objects/{h[:2]}", exist_ok=True); open(f"{g}/objects/{h[:2]}/{h[2:]}", "wb").write(zlib.compress(o)); open(g + "/refs/heads/main", "w").write(h + "\n")
for w in range(40, 100):
    o = sh(B, T + "/wide", "--no-open", "--all-time", "-o", T + "/w.html", env={"COLUMNS": str(w)}).decode()
    bad += [(w, len(l)) for l in o.split("\n") if len(l) > w and "/" not in l]
check("450 projects fit in 40 to 99 columns", not bad and "390 abandoned" in o, (bad[:5], o[:600]))

# Small repositories that unfold into enormous ones: each must end quickly in little memory.
def bomb(name, leaf, width, depth, mine=True, twice=False):
    r = new("bomb-" + name, name); t = leaf(r)
    for _ in range(depth): t = tree(r, [f"040000 tree {t}\td{i:03}\n" for i in range(width)])
    who = WHO if mine else "Sam <sam@example.org>"
    a = raw(r, f"tree {t}\nauthor {who} {MARCH} +0000\ncommitter {who} {MARCH} +0000\n\nroot\n".encode())
    if twice: raw(r, f"tree {tree(r, [])}\nparent {a}\nauthor {WHO} {MARCH + 60} +0000\ncommitter {WHO} {MARCH + 60} +0000\n\ngone\n".encode())
def blobs(r): b = [sh("git", "hash-object", "-w", "--stdin", cwd=r, data=f"{i}\n".encode()).decode().strip() for i in range(10)]; return tree(r, [f"100644 blob {o}\tf{i}.rs\n" for i, o in enumerate(b)])
def empty(r): return tree(r, [])
def huge(r):
    open(T + "/zeros", "wb").truncate(400_000_000); o = sh("git", "hash-object", "-w", T + "/zeros", cwd=r).decode().strip(); os.remove(T + "/zeros"); return tree(r, [f"100644 blob {o}\tzero.rs\n"])
bomb("files", blobs, 10, 9); bomb("theirs", blobs, 10, 9, mine=False); bomb("folders", empty, 10, 9); bomb("deep", blobs, 1, 3000); bomb("removed", blobs, 10, 9, twice=True); bomb("wide", blobs, 900, 3); bomb("zeros", huge, 1, 0)
for name in ["files", "theirs", "folders", "deep", "removed", "wide", "zeros"]:
    t0 = time.time(); q = subprocess.Popen([B, f"{T}/bomb-{name}", "--json", "--all-authors", "-o", T + "/bomb.json"], env=ENV, preexec_fn=lambda: (resource.setrlimit(resource.RLIMIT_AS, (3 << 30, 3 << 30)), signal.alarm(20)))
    _, code, use = os.wait4(q.pid, 0); q.returncode = code; took = time.time() - t0; peak = use.ru_maxrss // 1024
    p = json.load(open(T + "/bomb.json"))["projects"] if not code else []
    check(f"bomb '{name}' ends quickly ({took:.1f} s, {peak} MB, lines {p[0]['lines_added'] if p else '?'})", not code and took < 5 and peak < 300, code)

shutil.rmtree(T); print("PASS" if not failed else f"{failed} FAILED"); sys.exit(bool(failed))
