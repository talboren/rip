#!/usr/bin/env python3
"""Second opinion on `ripgit --json`: every project, the summary, the epitaph and the insights,
recomputed from real `git` by following docs/METHODOLOGY.md. Shares no code with the scanner.

Usage: tests/qa/oracle.py RIPGIT DIR [--year N | --all-time] [--author WHO]... [--all-authors] [--ignore NAME]...
Set HOME and RIPGIT_NOW as for tests/crosscheck.py. --ignore leaves out folders git itself can't read.
Exits 1 and prints each difference.
"""
import argparse, collections, datetime as dt, json, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor

DAY = 86400
GENERIC = None
LANG = {}
for names, lang in {
    "blood": "Blood", "ts tsx mts cts": "TypeScript", "js jsx mjs cjs": "JavaScript", "py pyw": "Python", "ipynb": "Jupyter Notebook",
    "rs": "Rust", "go": "Go", "rb erb": "Ruby", "java": "Java", "kt kts": "Kotlin", "swift": "Swift", "m mm": "Objective-C", "c h": "C",
    "cc cpp cxx hpp hh hxx ino": "C++", "cs": "C#", "php": "PHP", "lua": "Lua", "pl pm": "Perl", "r": "R", "jl": "Julia", "zig": "Zig",
    "sh bash zsh fish": "Shell", "ps1": "PowerShell", "vim": "Vim Script", "el lisp scm rkt": "Lisp", "html htm": "HTML", "css": "CSS",
    "scss sass": "SCSS", "sql": "SQL", "vue": "Vue", "svelte": "Svelte", "s asm": "Assembly", "tex": "TeX", "hs": "Haskell", "ex exs": "Elixir",
    "ml mli": "OCaml", "nix": "Nix", "less": "Less", "glsl wgsl hlsl frag vert": "Shader", "clj cljs cljc": "Clojure", "erl hrl": "Erlang",
    "scala sc": "Scala", "dart": "Dart", "nim": "Nim", "v sv": "Verilog", "gradle groovy": "Groovy", "tf hcl": "HCL", "elm": "Elm", "cr": "Crystal",
}.items():
    for n in names.split(): LANG[n] = lang
SPECIAL = {"Dockerfile": "Dockerfile", "Makefile": "Makefile", "makefile": "Makefile", "GNUmakefile": "Makefile", "CMakeLists.txt": "CMake", "Rakefile": "Ruby", "Gemfile": "Ruby", "Justfile": "Just", "justfile": "Just"}
VENDOR = re.compile(r"(^|/)(node_modules|vendor|third_party|dist|build|target|Pods|\.venv|venv|bower_components)/")


def git(repo, *a, ok=False):
    env = dict(os.environ, GIT_OPTIONAL_LOCKS="0", GIT_NO_REPLACE_OBJECTS="1", GIT_CONFIG_COUNT="1", GIT_CONFIG_KEY_0="safe.directory", GIT_CONFIG_VALUE_0="*")
    p = subprocess.run(["git", "-C", repo, *a], capture_output=True, env=env)
    if p.returncode and not ok: raise RuntimeError(p.stderr.decode())
    return p.stdout


def tidy(s):
    s = re.sub(r"\x1b\][^\x07\x1b]*(\x07|\x1b\\\\)|\x1b\[[ -?]*[@-~]", "", s)
    return re.sub(r"\s+", " ", "".join(c for c in s if c.isprintable() or c.isspace())).strip()
def norm(s):
    s = re.sub(r"\s+", " ", s).strip()
    s = "".join(c.lower() if c.isascii() else c for c in s)
    return re.sub(r"[.!… ]+$", "", s)


def generic_list(here):
    text = open(os.path.join(here, "../../docs/METHODOLOGY.md"), encoding="utf-8").read()
    block = re.search(r"exact\*\* match.*?```text\n(.*?)```", text, re.S).group(1)
    return {w.strip() for w in block.replace("\n", " ").split(",") if w.strip()}


def noreply(mail):
    m = re.fullmatch(r"(?:.*?\+)?(.+)@users\.noreply\.github\.com", mail)
    return m.group(1) if m else None


class Me:
    def __init__(s, repos, o):
        s.all, s.mails, s.names, s.logins = o.all_authors, set(), set(), set()
        if o.author:
            for a in o.author: (s.mail(a) if "@" in a else s.names.add(a.strip().lower()))
        elif not s.all:
            for where in [["--global"]] + [["-C", r, "--local"] for r in repos]:
                c = where[:-1]; scope = where[-1]
                for key, add in (("user.email", s.mail), ("user.name", s.name), ("github.user", s.login)):
                    out = subprocess.run(["git", *c, "config", scope, "--get-all", key], capture_output=True).stdout.decode()
                    for v in out.splitlines(): add(v)
    def mail(s, v):
        v = v.strip().lower()
        if v: s.mails.add(v); (noreply(v) and s.logins.add(noreply(v)))
    def login(s, v): s.logins.add(v.strip().lower())
    def name(s, v):
        v = v.strip().lower()
        if len(v) >= 5 and v not in ("admin", "developer", "ubuntu", "unknown", "your name", "test user"): s.names.add(v)
    def owns(s, name, mail): return s.all or mail in s.mails or name in s.names or (noreply(mail) or "\0") in s.logins


def remote_key(u):
    u = u.strip()
    if not u or u.startswith("."): return ""
    u = re.sub(r"^(https?|ssh|git)://", "", u, flags=re.I)
    u = re.sub(r"^[^/@]*@", "", u)
    m = re.match(r"^([^/:]*)([:/])(.*)$", u)
    if m: u = m[1].lower() + "/" + m[3]
    return re.sub(r"\.git$", "", u.rstrip("/"))


def find(root, ignore):
    out = []
    for d, dirs, files in os.walk(root):
        if ".git" in dirs or ".git" in files: out.append(d)
        elif "HEAD" in files and "objects" in dirs and "refs" in dirs: out.append(d); dirs[:] = []; continue
        base = os.path.basename(d)
        if d != root and base in ("target", "vendor", "dist", "build", "out", "_build", "deps", "third_party", "external", "bin", "obj", "coverage"): dirs[:] = []; continue
        dirs[:] = sorted(x for x in dirs if x not in ignore and not x.startswith(".") and x not in ("node_modules", "venv", "__pycache__", "site-packages"))
    return out


def read(repo, me, now):
    raw = git(repo, "log", "--topo-order", "--date=raw", "--format=%x00%H%x01%P%x01%at%x01%ct%x01%ad%x01%an%x01%ae%x01%s", "HEAD", "--branches", "--remotes", "--")
    ok = lambda t: min(t, now) if 631152000 <= t <= now + DAY else 0
    rows, sign, parents, ids = [], 0, {}, set()
    for i, e in enumerate(reversed(raw.decode("utf-8", "replace").split("\0")[1:])):
        h, ps, at, ct, ad, an, ae, sub = e.rstrip("\n").split("\x01"); ids.add(h); parents[h] = ps.split()
        an, ae = an.strip().lower(), ae.strip().lower()
        if "[bot]" in an + "\n" + ae or an in ("dependabot", "renovate", "github-actions"): continue
        at, ct = int(at or 0), int(ct or 0); z = (ad.split() or ["+0000"])[-1]
        tz = (int(z[1:3]) * 60 + int(z[3:5])) * (-1 if z[0] == "-" else 1); tz = tz if abs(tz) <= 840 else 0
        rows.append(dict(id=h, key=(at, ae, sub), t=ok(at) or ok(ct), sign=max(ok(at), ok(ct)), tz=tz, who=ae or an, mine=me.owns(an, ae), sub=tidy(sub)[:200], ps=ps.split(), order=i, merge=len(ps.split()) > 1))
    head = git(repo, "rev-parse", "HEAD").decode().strip(); shallow = git(repo, "rev-parse", "--is-shallow-repository").strip() == b"true"
    root = head
    while parents.get(root): root = parents[root][0]
    tree = [l for l in git(repo, "ls-tree", "-r", "-l", "-z", "HEAD").decode("utf-8", "replace").split("\0") if l and not l.startswith("160000")]
    langs, size, names = collections.Counter(), 0, []
    for l in tree:
        meta, name = l.split("\t", 1); n = int(meta.split()[3]); size += n; names.append(name); f = os.path.basename(name)
        lang = SPECIAL.get(f) or (None if ".min." in f or f.endswith((".d.ts", "_pb2.py", ".pb.go")) else LANG.get(f.rsplit(".", 1)[-1].lower() if "." in f.lstrip(".") else ""))
        if lang and not VENDOR.search(name): langs[lang] += n
    lang = min(langs, key=lambda k: (-langs[k], k)) if langs else None
    readme = bool(names) and any(n.startswith("README") for n in names) and all(n.startswith(("README", "LICENSE")) or n in (".gitignore", ".gitattributes") for n in names)
    remotes = git(repo, "remote", ok=True).split(); url = git(repo, "config", "--local", "--get", "remote.origin.url", ok=True).decode().split("\n")[0]
    bare = git(repo, "rev-parse", "--is-bare-repository").strip() == b"true"
    return dict(path=repo, rows=rows, ids=ids, head=head, root=None if shallow else root, shallow=shallow, remote=remote_key(url), has_remote=bool(remotes),
                tags=len(git(repo, "tag").split()), files=len(tree), size=size, lang=lang, readme=readme, bare=bare,
                common=os.path.realpath(os.path.join(repo, git(repo, "rev-parse", "--git-common-dir").decode().strip())), linked=os.path.isfile(os.path.join(repo, ".git")))


def ordered(rows):
    """By date; ties keep parent before child, then the smaller id."""
    out, by = [], collections.defaultdict(list)
    for r in rows: by[r["t"]].append(r)
    for t in sorted(by):
        left = {r["id"]: r for r in by[t]}
        while left:
            free = [h for h, r in left.items() if not any(p in left for p in r["ps"])]
            h = min(free); out.append(left.pop(h))
    return out


def lines(group, picks):
    a = d = 0
    for r, h in picks:
        if h["merge"]: continue
        for l in git(r["path"], "show", "--format=", "--numstat", "--no-renames", "--no-ext-diff", "--no-textconv", "--ignore-submodules=all", "-z", h["id"]).decode("utf-8", "replace").split("\0"):
            f = l.strip("\n").split("\t")
            if len(f) == 3 and f[0] != "-": a += int(f[0]); d += int(f[1])
    return a, d


def local(t, tz): return dt.datetime.fromtimestamp(t + tz * 60, dt.timezone.utc)


def build(group, now, rules_gap=90):
    mine_of = lambda r: [x for x in r["rows"] if x["mine"]]
    lead = min(group, key=lambda r: (-len(mine_of(r)), -max([x["t"] for x in mine_of(r)] or [0]), r["path"].encode()))
    full = [r for r in group if not r["shallow"]]; seen, rows = set(), []
    for r in [lead] + [r for r in group if r is not lead]:
        for x in sorted(r["rows"], key=lambda x: x["order"]):
            if x["key"] not in seen: seen.add(x["key"]); rows.append((r, x))
    own = [(r, x) for r, x in rows if x["mine"]]
    if not own: return "no_commits_by_you"
    home = next((r for r in [lead] + group if not r["shallow"]), None)   # clones pooled by address can have several roots
    founder = home is not None and any(x["mine"] and x["id"] == home["root"] for x in home["rows"])
    if not (2 * len(own) >= len(rows) or founder and 4 * len(own) >= len(rows)): return "not_yours"
    dated = ordered([x for _, x in own if x["t"]])
    if not dated: return "bad_dates"
    ts = [x["t"] for x in dated]; gaps = [b - a for a, b in zip(ts, ts[1:])]; shallow = not full; first, last = dated[0], dated[-1]
    sign = max(x["sign"] for r in group for x in r["rows"]); life = ts[-1] - ts[0]; silent = now - sign
    if not shallow and now - ts[0] < 14 * DAY: st = "young"
    elif not shallow and life < 7 * DAY and silent >= 30 * DAY: st = "abandoned"
    else: st = "abandoned" if silent >= 90 * DAY else "dormant" if silent >= 30 * DAY else "active"
    big = max(gaps) if gaps else None
    return dict(path=lead["path"], status=st, born=None if shallow else ts[0], died=ts[-1], tz_min=first["tz"], lifespan_s=None if shallow else life, silent_s=silent,
        commits=len(own), active_days=len({local(x["t"], x["tz"]).date() for x in dated}), contributors=len({0 if x["mine"] else x["who"] for _, x in rows}),
        language=lead["lang"], files=lead["files"], size_bytes=lead["size"], first_words=None if shallow else first["sub"] or None, last_words=last["sub"] or None,
        resurrections=0 if shallow else sum(g >= rules_gap * DAY for g in gaps), longest_gap_s=None if shallow else big, has_remote=lead["has_remote"], tags=lead["tags"], shallow=shallow,
        _dated=dated, _readme=lead["readme"], _readmes=sum("readme" in x["sub"].lower() for _, x in own), _after=None if big is None or shallow else len(gaps) - gaps.index(big), _own=own, _group=group, _copies=len(rows) != sum(len(r['rows']) for r in group))


def dur(n):
    for lim, d, w in ((60, 0, ""), (5400, 60, "minute"), (172800, 3600, "hour"), (60 * DAY, DAY, "day"), (730 * DAY, 30.44 * DAY, "month")):
        if n < lim:
            if not d: return "under a minute"
            k = int(n / d); return f"{k:,} {w}" + ("" if k == 1 else "s")
    return f"{int(n * 10 / (365 * DAY)) / 10:.1f} years"


def pl(n): return f"{n:,} project" + ("" if n == 1 else "s")
def quiet(q, w): return "" if not q else f" {q:,} {'has' if q == 1 else 'have'} {w}"


def tell(P, rest, year, now, anon=False):
    A = [p for p in P if p["status"] == "abandoned"]; n, a = len(P), len(A); S = collections.Counter(p["status"] for p in P)
    hours, week, months = [0] * 24, [0] * 7, [0] * 12
    for p in P:
        for x in p["_dated"]: l = local(x["t"], x["tz"]); hours[l.hour] += 1; week[l.isoweekday() % 7] += 1
    for p in A: months[local(p["died"], p["tz_min"]).month - 1] += 1
    lives = sorted(p["lifespan_s"] for p in A if p["lifespan_s"] is not None); m = len(lives) // 2
    born = lambda p: None if p["born"] is None else local(p["born"], p["tz_min"])
    def phrase(ws):
        c = collections.Counter(w for w in map(norm, (w or "" for w in ws)) if w and (not anon or w in GENERIC))
        if not c: return None
        t = min(c, key=lambda k: (-c[k], k not in GENERIC, k.encode())); return None if c[t] < 2 else dict(text=t, count=c[t], generic=t in GENERIC)
    langs = collections.defaultdict(lambda: [0, 0])
    for p in A:
        if p["language"]: langs[p["language"]][0] += 1; langs[p["language"]][1] += p["commits"]
    top = min(langs, key=lambda k: (-langs[k][0], -langs[k][1], k)) if langs else None
    best = lambda ps, key: min(ps, key=key)["id"] if ps else None; idx = lambda p: int(p["id"][1:])
    one = sum(p["commits"] == 1 for p in A); mid = [p for p in P if born(p) and born(p).hour < 5]; res = [p for p in P if p["resurrections"]]
    gapped = [p for p in P if p["longest_gap_s"] is not None]
    s = dict(started=n, **{k: S[k] for k in ("abandoned", "dormant", "active", "young", "finished")}, one_commit=one, dead_within_day=sum(x < DAY for x in lives), dead_within_week=sum(x < 7 * DAY for x in lives),
        median_lifespan_s=None if not lives else lives[m] if len(lives) % 2 else (lives[m - 1] + lives[m]) // 2, commits_total=sum(p["commits"] for p in P), commits_in_abandoned=sum(p["commits"] for p in A),
        resurrected=len(res), longest_gap_s=max((p["longest_gap_s"] for p in gapped), default=None), after_midnight=len(mid), peak_hour=hours.index(max(hours)) if any(hours) else None,
        peak_weekday=week.index(max(week)) if any(week) else None, by_hour=hours, by_weekday=week, deaths_by_month=months, top_language_abandoned=top and dict(name=top, count=langs[top][0]),
        common_first=phrase(p["first_words"] for p in P), common_last=phrase(p["last_words"] for p in A), longest=best([p for p in A if p["lifespan_s"] is not None], lambda p: (-p["lifespan_s"], idx(p))),
        shortest=best([p for p in A if p["commits"] >= 2 and p["lifespan_s"] is not None], lambda p: (p["lifespan_s"], idx(p))), biggest=best(A, lambda p: (-p["commits"], -p["files"], idx(p))))
    # the numbers of sections 5 and 6
    dead = lambda ps: sum(p["status"] == "abandoned" for p in ps); T = f"in {year}" if year else "on record"
    reb = sum(any(q is not p and q["born"] is not None and 0 < q["born"] - p["died"] <= DAY for q in P) for p in A)
    W = [p for p in P if born(p) and born(p).isoweekday() > 5]; wl = sum(p["status"] == "abandoned" and all(local(x["t"], x["tz"]).isoweekday() > 5 for x in p["_dated"]) for p in W)
    E = [p for p in P if p["born"] is not None and now - p["born"] >= 90 * DAY]; sw = sum(p["lifespan_s"] >= 7 * DAY for p in E)
    J = [p for p in P if year and born(p) and born(p).month == 1 and born(p).day <= 14]; jl = sum(p["status"] == "abandoned" and (local(p["died"], p["tz_min"]).year, local(p["died"], p["tz_min"]).month) == (year, 1) for p in J)
    word = lambda p, w: re.search(r"(?<![^\W_])(" + w + r")(?![^\W_])", (p["last_words"] or "").lower())
    fin = sum(bool(word(p, "final|finally|done|finished|complete")) for p in A); fix = sum(bool(re.match(r"(fix|fixes|fixed)(?![^\W_])", norm(p["last_words"] or ""))) for p in A)
    ro = sum(p["_readme"] for p in A); r = sum(p["_readmes"] for p in P); L = sum(v[0] for v in langs.values())
    old = sum(p["status"] == "abandoned" and local(p["died"], p["tz_min"]).year == year and p["born"] is not None and born(p).year < year for p in rest) if year else 0; med = s["median_lifespan_s"] or 0
    def ep():
        if n == 0: return "empty-plot", f"No new projects {T}. Either you rested, or Git was not told."
        if n == 1:
            p = P[0]; c = f"{p['commits']:,} commit" + ("" if p["commits"] == 1 else "s")
            return "one-true-repo", {"abandoned": "One project, one commit. It said what it came to say." if p["commits"] == 1 else f"One project, {c}, then quiet. At least it had your full attention.", "dormant": "One project, currently resting. We would not want to wake it.",
                "active": f"One project, {c}, still breathing. This is a graveyard. Please behave.", "young": "One project, under two weeks old. We will not be measuring it for a stone.", "finished": "One project, and you marked it finished. We have nothing to add."}[p["status"]]
        if n < 5: return "family-plot", (f"{n} projects, all under two weeks old. Far too early for flowers." if S["young"] == n else f"{n} projects, none abandoned. We dug for nothing." if not a else f"{n} projects, all quiet now. A small service, close friends only." if a == n else f"{n} projects, {a} gone quiet. A tasteful amount.")
        if S["finished"] >= 3 and S["finished"] * 4 >= n: return "suspected-finisher", f"You marked {S['finished']:,} of {n:,} projects as finished. We have only your word for it."
        if not a: return "groundskeeper", f"{n:,} projects started, none abandoned. A cemetery with nothing but lawn."
        if len(res) >= 3 and len(res) * 100 >= 15 * n: return "resurrection-specialist", f"{pl(len(res))} came back after 90 days or more of silence." + quiet(dead(res), "gone quiet again.")
        if one >= 5 and one * 10 >= 4 * a: return "initial-commit-specialist", f"{one:,} of {a:,} abandoned projects never reached a second commit. The first ones were excellent."
        if r >= 10 and r * 100 >= 15 * s["commits_total"]: return "readme-writer", f"{r:,} of {s['commits_total']:,} commits mention the README. The documentation is survived by its author."
        if len(mid) >= 5 and len(mid) * 4 >= n: return "midnight-architect", f"{pl(len(mid))} began after midnight." + quiet(dead(mid), "since gone quiet.")
        if len(W) >= 5 and len(W) * 100 >= 55 * n: return "weekend-entrepreneur", f"{len(W):,} of {n:,} projects began on a weekend. Then came Monday."
        if len(J) >= 3 and len(J) * 4 >= n: return "january-optimist", f"{len(J):,} of {n:,} projects began in the first two weeks of January. The year had other ideas."
        if fix >= 5 and fix * 4 >= a: return "famous-last-fixer", f"{fix:,} abandoned projects ended on a fix. History does not record whether it worked."
        if reb >= 5 and reb * 10 >= 4 * a: return "fast-mover", f"{pl(reb)} went quiet within a day of the next one starting. A brief period of mourning."
        if a >= 5 and med >= 60 * DAY: return "long-goodbye", f"Your abandoned projects lasted a median of {dur(med)}. You gave them every chance."
        if n >= 20 and a * 2 >= n: return "serial-founder", f"{n:,} projects started, {a:,} abandoned. The founding is going very well."
        return "eternal-optimist", f"{n:,} projects started, {a:,} gone quiet. The next one is different."
    eid, line = ep(); I = []; add = lambda i, h, t, safe=True: I.append(dict(id=i, headline=h, text=t, share_safe=safe)); cl = s["common_last"]
    if reb >= 3: add("rebound", f"{reb:,}", f"{pl(reb)} went quiet within a day of you starting another. You were not single for long.")
    if cl and cl["count"] >= 3: add("last_words", f"{cl['count']:,}", f"{cl['count']:,} abandoned projects ended with the commit \"{cl['text']}\"." + (" History does not record whether it did." if cl["text"].startswith("fix") else ""), cl["generic"])
    if len(E) >= 5 and sw < len(E): add("second_week", f"{sw:,} of {len(E):,}", f"{sw:,} of {len(E):,} projects saw a commit after their first week. The rest had a very good weekend.")
    if jl >= 2: add("january", f"{jl:,}", f"{pl(len(J))} began in the first two weeks of January. {jl:,} never saw February.")
    if fin >= 2: add("final_words", f"{fin:,}", f"{fin:,} abandoned projects have \"final\", \"done\" or similar in their last commit. In a way, they were right.")
    if one >= 2: add("one_commit", f"{one:,}", f"{one:,} abandoned projects have exactly one commit. No notes.")
    if gapped:
        g = max(gapped, key=lambda p: (p["longest_gap_s"], -idx(p)))
        if g["longest_gap_s"] >= 90 * DAY: k = g["_after"]; add("long_gap", dur(g["longest_gap_s"]), f"You returned to a project after {dur(g['longest_gap_s'])} of silence and made {k:,} more commit{'' if k == 1 else 's'}." + (" It was good to catch up." if k <= 3 else ""))
    if len(mid) >= 3: add("after_midnight", f"{len(mid):,}", f"{pl(len(mid))} began between midnight and 5 am." + quiet(dead(mid), "since gone quiet."))
    if wl >= 3: add("weekend_only", f"{wl:,}", f"{pl(len(W))} began on a weekend. {wl:,} never met a Monday to Friday.")
    if ro >= 2: add("readme_only", f"{ro:,}", f"{ro:,} abandoned projects contain a README and nothing to read about.")
    if top and langs[top][0] >= 3: add("language", f"{langs[top][0]:,}", f"{langs[top][0]:,} of {L:,} abandoned projects were mostly {top}. The language is not a suspect.")
    if old: add("older_deaths", f"{old:,}", f"{old:,} older project{'' if old == 1 else 's'} also went quiet {T}. {'It is' if old == 1 else 'They are'} not in the numbers above.")
    hide = {"resurrection-specialist": "long_gap", "initial-commit-specialist": "one_commit", "midnight-architect": "after_midnight", "weekend-entrepreneur": "weekend_only", "january-optimist": "january", "famous-last-fixer": "last_words", "fast-mover": "rebound"}.get(eid)
    return s, dict(id=eid, line=line), [i for i in I if i["id"] != hide]


def main():
    global GENERIC
    GENERIC = generic_list(os.path.dirname(os.path.abspath(__file__)))
    p = argparse.ArgumentParser(); p.add_argument("bin"); p.add_argument("dir"); p.add_argument("--year", type=int); p.add_argument("--all-time", action="store_true"); p.add_argument("--anonymous", action="store_true")
    p.add_argument("--author", action="append", default=[]); p.add_argument("--all-authors", action="store_true"); p.add_argument("--ignore", action="append", default=[]); p.add_argument("--no-lines", action="store_true"); o = p.parse_args()
    root = os.path.realpath(o.dir); args = [o.bin, root, "--json"] + (["--all-time"] if o.all_time else ["--year", str(o.year)] if o.year else []) + [x for a in o.author for x in ("--author", a)] + ["--all-authors"] * o.all_authors + ["--anonymous"] * o.anonymous + [x for i in o.ignore for x in ("--exclude", i)]
    got = json.loads(subprocess.run(args, capture_output=True, check=True).stdout); now = got["generated_at"]
    year = None if o.all_time else o.year or dt.datetime.fromtimestamp(now, dt.timezone.utc).year
    found = find(root, set(o.ignore)); skip = collections.Counter(); keep = {}
    for f in found:
        if any("\ud800" <= c <= "\udfff" for c in f):   # not UTF-8: left out, and only noticed if its parent has a readable name
            if not any("\ud800" <= c <= "\udfff" for c in os.path.dirname(f)): skip["unsupported_name"] += 1
            continue
        gd = os.path.realpath(os.path.join(f, git(f, "rev-parse", "--absolute-git-dir").decode().strip()))
        if "/.git/modules/" in gd: skip["submodule"] += 1; continue
        if not git(f, "for-each-ref", "refs/heads", "refs/remotes") and subprocess.run(["git", "-C", f, "rev-parse", "-q", "--verify", "HEAD"], capture_output=True).returncode: skip["empty"] += 1; continue
        c = os.path.realpath(os.path.join(f, git(f, "rev-parse", "--git-common-dir").decode().strip())); linked = os.path.isfile(os.path.join(f, ".git"))
        if c not in keep or not linked: keep[c] = f
    me = Me(list(keep.values()), o)
    with ThreadPoolExecutor(os.cpu_count()) as ex: R = list(ex.map(lambda f: read(f, me, now), keep.values()))
    of = list(range(len(R)))
    for i, x in enumerate(R):
        for j in range(i):
            y = R[j]
            if (x["remote"] and x["remote"] == y["remote"]) or (x["root"] and x["root"] == y["root"] and (x["head"] in y["ids"] or y["head"] in x["ids"])):
                a, b = of[i], of[j]; of = [min(a, b) if k in (a, b) else k for k in of]
    P, rest = [], []
    for g in sorted(set(of)):
        members = [R[i] for i in range(len(R)) if of[i] == g]; skip["duplicate_clone"] += len(members) - 1; b = build(members, now)
        if isinstance(b, str): skip[b] += 1
        elif year and b["born"] is None: skip["shallow_history"] += 1
        else: (rest if year and local(b["born"], b["tz_min"]).year != year else P).append(b)
    P.sort(key=lambda p: (p["born"] is None, p["born"] or 0, p["path"].encode()))
    for i, q in enumerate(P): q["id"] = f"p{i + 1}"
    bad = []
    def diff(what, a, b):
        if a != b: bad.append(f"{what}: ripgit {a!r}, git says {b!r}")
    s, e, ins = tell(P, rest, year, now, o.anonymous)
    for k in s: diff("summary." + k, got["summary"].get(k), s[k])
    for k in e: diff("epitaph." + k, got["epitaph"][k], e[k])
    diff("insight ids", [i["id"] for i in got["insights"]], [i["id"] for i in ins])
    for a, b in zip(got["insights"], ins): diff("insight " + b["id"], a, b)
    diff("skipped", {x["reason"]: x["count"] for x in got["scan"]["skipped"] if x["reason"] != "excluded"}, {k: v for k, v in skip.items() if v})
    diff("found = analysed + skipped", got["scan"]["repos_found"], got["scan"]["repos_analyzed"] + sum(x["count"] for x in got["scan"]["skipped"]))
    diff("projects", len(got["projects"]), len(P)); nl = 0
    for a, b in zip(got["projects"], P):
        for k, v in b.items():
            if k[0] == "_" or k == "path" or o.anonymous and k in ("first_words", "last_words"): continue
            diff(f"{a['id']} {os.path.relpath(b['path'], root)!r} {k}", a.get(k), v)
        if o.anonymous: diff("anonymous fields", [a["name"], a["path"], a["first_words"], a["last_words"]], [f"Unnamed No. {a['id'][1:]}", None, None, None])
    if not o.no_lines:
        todo = [(a, b) for a, b in zip(got["projects"], P) if a["lines_added"] is not None and not b["_copies"]]; nl = len(todo)  # which copy survives is not specified
        with ThreadPoolExecutor(os.cpu_count()) as ex:
            for (a, b), v in zip(todo, ex.map(lambda ab: lines(ab[1]["_group"], ab[1]["_own"]), todo)): diff(f"{a['id']} {os.path.relpath(b['path'], root)!r} lines", (a["lines_added"], a["lines_removed"]), v)
    for b in bad[:40]: print("  DIFF ", b)
    print(f"{'FAIL' if bad else 'ok'}: {len(P)} projects ({len(R)} repositories read, lines checked in {nl}), epitaph {e['id']}, {len(ins)} insights, {len(bad)} differences")
    sys.exit(bool(bad))


if __name__ == "__main__": main()
