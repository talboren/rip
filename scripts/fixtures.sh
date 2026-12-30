#!/bin/sh
# Builds a folder of small Git repositories with known histories, including broken ones.
# Usage: scripts/fixtures.sh DIR     (DIR must not exist)
#
# Dates are fixed around 2026-12-31 12:00 UTC: run ripgit with RIPGIT_NOW=1798718400.
# The numbered folders are the worked examples in docs/METHODOLOGY.md. Works on Linux and macOS.
set -eu
[ $# -eq 1 ] || { echo "usage: $0 DIR" >&2; exit 2; }
[ ! -e "$1" ] || { echo "$0: $1 already exists" >&2; exit 2; }
mkdir -p "$1"
root=$(cd "$1" && pwd -P)
code=$root/code
mkdir -p "$code" "$root/home" "$root/elsewhere"

HOME=$root/home; export HOME
GIT_CONFIG_NOSYSTEM=1; export GIT_CONFIG_NOSYSTEM
unset GIT_DIR GIT_WORK_TREE GIT_INDEX_FILE XDG_CONFIG_HOME GIT_CONFIG_GLOBAL GIT_AUTHOR_NAME GIT_AUTHOR_EMAIL EMAIL 2>/dev/null || :
cat > "$HOME/.gitconfig" <<'C'
[user]
	name = Maya Fixture
	email = Maya@Example.com
[init]
	defaultBranch = main
[commit]
	gpgsign = false
[gc]
	auto = 0
[advice]
	detachedHead = false
[protocol "file"]
	allow = always
C

ME="Maya Fixture <maya@example.com>"
PAL="Sam Other <sam@example.org>"
DAY=86400
NOW=1798718400

# at MONTH DAY: 12:00 UTC on that day of 2026.
at() {
    set -- "${1#0}" "${2#0}"
    d=0; m=1
    for n in 31 28 31 30 31 30 31 31 30 31 30 31; do
        [ "$m" -lt "$1" ] && d=$((d + n))
        m=$((m + 1))
    done
    echo $((1767225600 + (d + $2 - 1) * DAY + 43200))
}
new() { git init -q ${2:-} "$code/$1"; cd "$code/$1"; }
# say TIME MESSAGE [AUTHOR] [ZONE] [COMMIT_TIME]
say() {
    who=${3:-$ME}; zone=${4:-+0000}; name=${who%% <*}; mail=${who##*<}; mail=${mail%>}
    GIT_AUTHOR_NAME=$name GIT_AUTHOR_EMAIL=$mail GIT_AUTHOR_DATE="@$1 $zone" \
    GIT_COMMITTER_NAME=$name GIT_COMMITTER_EMAIL=$mail GIT_COMMITTER_DATE="@${5:-$1} $zone" \
        git commit -q --allow-empty --allow-empty-message --cleanup=verbatim -m "$2"
}
file() { mkdir -p "$(dirname "$1")"; printf '%s\n' "$2" > "$1"; git add "$1"; }
# weekly FROM TO: a commit every 7 days, then one at TO.
weekly() { t=$1; while [ "$t" -lt "$2" ]; do say "$t" "weekly $t"; t=$((t + 7 * DAY)); done; say "$2" "weekly $2"; }

# --- worked examples -------------------------------------------------------------------------
new 01-single;        file main.ts 'export const a = 1'; say "$(at 3 1)" "Initial commit"
new 02-thirty-days;   say "$(at 12 1)" "Initial commit"
new 03-twenty-six;    say "$(at 12 5)" "init"
new 04-thirteen;      say "$(at 12 18)" "init"
new 05-fourteen;      say "$(at 12 17)" "init"
new 06-lived-six;     say "$(at 11 1)" "first"; say "$(at 11 7)" "fix"
new 07-lived-seven;   say "$(at 11 1)" "first"; say "$(at 11 8)" "fix"
new 08-silent-89;     weekly "$(at 1 10)" "$(at 10 3)"
new 09-silent-90;     weekly "$(at 1 10)" "$(at 10 2)"
new 10-died-again;    say "$(at 1 5)" "start"; say "$(at 1 7)" "more"; say "$(at 7 1)" "fix again"
new 11-breathing;     say "$(at 1 5)" "start"; say "$(at 1 7)" "more"; say "$(at 12 10)" "back"
new 12-old;           t=1714564800; for i in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20 21; do say "$t" "month $i"; t=$((t + 30 * DAY)); done; say "$(at 2 1)" "last"
new 13-rebased;       say "$(at 3 1)" "one" "$ME" +0000 "$(at 12 20)"; say "$(at 3 2)" "two" "$ME" +0000 "$(at 12 20)"
new 14-epoch;         say 0 "dead battery" "$ME" +0000 "$(at 4 4)"
new 15-future;        say 1812542400 "from the future"
new 16-source;        say "$(at 2 1)" "hidden"; say "$(at 4 1)" "visible"
mv "$code/16-source" "$root/elsewhere/16-source"
git clone -q --depth 1 "file://$root/elsewhere/16-source" "$code/16-shallow"; git -C "$code/16-shallow" remote remove origin
new 17-clone-a;       say "$(at 2 1)" "seed"
git clone -q "$code/17-clone-a" "$code/17-clone-b"; cd "$code/17-clone-b"; git remote remove origin; say "$(at 12 15)" "continued"
new 18-friend;        say "$(at 3 1)" "mine"; say "$(at 4 1)" "mine too"; say "$(at 12 20)" "theirs" "$PAL"
new 19-new-year;      say 1767220200 "happy new year" "$ME" +0200
new 20-finished;      say "$(at 3 1)" "shipped, honest"

# --- ownership -------------------------------------------------------------------------------
new own-cloned;       say "$(at 3 1)" "theirs" "$PAL"; say "$(at 3 2)" "theirs again" "$PAL"
new own-small-part;   for i in 1 2 3 4 5 6 7 8 9; do say $(($(at 3 1) + i * DAY)) "theirs $i" "$PAL"; done; say "$(at 4 1)" "my one fix"
new own-template;     say "$(at 1 1)" "template" "$PAL"; say "$(at 5 1)" "mine 1"; say "$(at 5 2)" "mine 2"
new own-local-email;  git config user.email work@corp.test; say "$(at 5 3)" "at work" "Work Me <work@corp.test>"
new own-bots;         say "$(at 5 4)" "mine"; for i in 1 2 3; do say $(($(at 6 1) + i)) "bump $i" "dependabot[bot] <bot@users.noreply.github.com>"; done

# --- hostile text ----------------------------------------------------------------------------
new '</script><script>alert(1)</script>' ; say "$(at 2 3)" '</script><img src=x onerror=alert(1)>'
new "quote'\"\`\$(touch pwned)" ; say "$(at 2 4)" "\"; rm -rf ~ #"
new "$(printf 'esc\033[31mred\033]0;title\007')" ; say "$(at 2 5)" "$(printf 'clear\033[2J\033[H screen \342\200\256gnp')"
new "$(printf 'new\nline')" ; say "$(at 2 6)" "$(printf 'subject\r\n\nbody')"
new "-rf"             ; say "$(at 2 7)" "--output"
new "spaces and ünïcödé 日本語 🪦" ; say "$(at 2 8)" "日本語のコミット 🪦"
new empty-message     ; say "$(at 2 9)" ""

# --- formats and layouts ---------------------------------------------------------------------
new sha256 --object-format=sha256; file app.py 'print(1)'; say "$(at 6 1)" "sha256"; git repack -q -a -d
new packed;           for i in 1 2 3 4 5 6 7 8; do file src/a.rs "// $i"; say $(($(at 6 2) + i * 60)) "step $i"; done; git pack-refs --all; git repack -q -a -d
git init -q --bare "$code/bare.git"; git -C "$code/packed" push -q "$code/bare.git" main:main; git -C "$code/bare.git" symbolic-ref HEAD refs/heads/main
git -C "$code/packed" commit-tree -m x "$(git -C "$code/packed" write-tree)" >/dev/null 2>&1 || :
new worktrees;        say "$(at 6 3)" "main tree"; git worktree add -q "$code/worktrees-feature" -b feature; cd "$code/worktrees-feature"; say "$(at 6 4)" "on a branch"
new outer;            say "$(at 6 5)" "outer"; git init -q inner; cd inner; say "$(at 6 6)" "inner"
new with-submodule;   say "$(at 6 7)" "parent"; git submodule --quiet add "file://$root/elsewhere/16-source" lib; say "$(at 6 8)" "add lib"
new branches;         say "$(at 6 9)" "trunk"; git checkout -q -b idea; say "$(at 6 10)" "idea"; git checkout -q main; say "$(at 6 11)" "trunk 2"; say "$(at 6 12)" "merge me"
GIT_AUTHOR_DATE="@$(at 6 13) +0000" GIT_COMMITTER_DATE="@$(at 6 13) +0000" git merge -q --no-ff -m "merge idea" idea
new readme-only;      file README.md hello; file .gitignore x; say "$(at 6 14)" "Add README"
new detached;         say "$(at 6 15)" "a"; say "$(at 6 16)" "b"; git checkout -q --detach HEAD~1
new tagged;           say "$(at 6 17)" "release"; git tag v1; git tag -a -m two v2
git clone -q --filter=blob:none "file://$code/packed" "$root/elsewhere/partial" 2>/dev/null || :
mkdir -p "$code/node_modules/dep"; git init -q "$code/node_modules/dep"
mkdir -p "$code/loop"; ln -s .. "$code/loop/up"; ln -s . "$code/loop/self"

# --- commits real Git accepts ----------------------------------------------------------------
new long-subject;     say "$(at 6 18)" "$(printf 'Fix the parser\nfor empty input')"; say "$(at 6 18)" "$(printf 'Fix the parser\nfor long input\n\nbody')"
# raw AUTHOR_DATE MESSAGE: a commit written byte by byte, which git commit would refuse.
raw() {
    { echo "tree $(git write-tree)"; p=$(git rev-parse -q --verify HEAD) && echo "parent $p"
      echo "author $ME$1"; echo "committer $ME $(at 6 20) +0000"; printf "$2"; } | git hash-object -t commit -w --stdin --literally
}
new bad-dates;        say "$(at 6 19)" "good"; git update-ref HEAD "$(raw ' 99999999999999999999 +0000' '\nhuge')"; git update-ref HEAD "$(raw '' '\nmissing')"
new latin1;           git update-ref HEAD "$(raw " $(at 6 20) +0000" 'encoding ISO-8859-1\n\ncaf\351')"
new template;         say "$(at 6 21)" "template"
for x in twin-a twin-b; do git clone -q "$code/template" "$code/$x"; cd "$code/$x"; git remote remove origin; say "$(at 6 22)" "work on $x"; done
rm -rf "$code/template"
# Ten entries, each of them the folder below, ten levels deep: ten billion files in a few bytes.
new nested-trees;     o=$(echo x | git hash-object -w --stdin); t=$(for i in 0 1 2 3 4 5 6 7 8 9; do printf '100644 blob %s\tf%s\n' "$o" "$i"; done | git mktree)
for level in 1 2 3 4 5 6 7 8 9; do t=$(for i in 0 1 2 3 4 5 6 7 8 9; do printf '040000 tree %s\td%s\n' "$t" "$i"; done | git mktree); done
c=$(GIT_AUTHOR_DATE="@$(at 6 23) +0000" GIT_COMMITTER_DATE="@$(at 6 23) +0000" git -c user.name="${ME%% <*}" -c user.email=maya@example.com commit-tree -m nested "$t"); git update-ref HEAD "$c"
# Only some file systems allow a name that isn't UTF-8.
odd=$(printf 'caf\351')
if mkdir "$code/$odd" 2>/dev/null; then cp -R "$code/01-single/.git" "$code/$odd/.git"; mkdir -p "$code/$odd-group"; cp -R "$code/01-single" "$code/$odd-group/below"; : > "$code/$odd.txt"; fi

# --- broken or unsupported -------------------------------------------------------------------
new empty
new broken-head;      say "$(at 7 1)" "x"; echo garbage > .git/HEAD
new broken-object;    say "$(at 7 2)" "x"; o=$(git rev-parse HEAD); f=.git/objects/$(echo "$o" | cut -c1-2)/$(echo "$o" | cut -c3-); chmod u+w "$f"; echo garbage > "$f"
new broken-missing;   say "$(at 7 3)" "x"; o=$(git rev-parse HEAD); say "$(at 7 4)" "y"; rm -f ".git/objects/$(echo "$o" | cut -c1-2)/$(echo "$o" | cut -c3-)"
new broken-pack;      for i in 1 2 3 4; do file a "$i"; say $(($(at 7 5) + i)) "p$i"; done; git repack -q -a -d; for p in .git/objects/pack/*.pack; do chmod u+w "$p"; head -c 60 "$p" > "$p.t"; mv "$p.t" "$p"; done
mkdir -p "$code/outer/hollow/.git"
mkdir -p "$code/pointer"; echo "gitdir: /nowhere/at/all" > "$code/pointer/.git"
new pack-v1;          for i in 1 2 3; do file a "$i"; say $(($(at 7 6) + i)) "v$i"; done; git -c pack.indexVersion=1 repack -q -a -d
new midx;             for i in 1 2 3; do file a "$i"; say $(($(at 7 7) + i)) "m$i"; git repack -q -d; done; git multi-pack-index write 2>/dev/null; rm -f .git/objects/pack/*.idx
new midx-with-idx;    for i in 1 2 3; do file a "$i"; say $(($(at 7 8) + i)) "m$i"; git repack -q -d; done; git multi-pack-index write 2>/dev/null
if git init -q --ref-format=reftable "$code/reftable" 2>/dev/null; then cd "$code/reftable"; say "$(at 7 9)" "table"; fi
new unreadable;       say "$(at 7 10)" "secret"; chmod 000 .git/objects

cd "$root"
echo "Fixtures in $root. Run:"
echo "  HOME='$root/home' RIPGIT_NOW=$NOW ripgit '$code' --no-open"
echo "Clean up with: chmod -R u+rwX '$root' && rm -rf '$root'"
