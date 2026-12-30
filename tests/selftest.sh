#!/bin/sh
# Runs a finished ripgit binary against generated repositories and prints pass or fail.
# Usage: tests/selftest.sh BINARY      Needs git and a POSIX shell; works on Linux and macOS.
# Everything happens in a temporary folder, with its own home, that is removed at the end.
set -u
[ $# -eq 1 ] && [ -x "$1" ] || { echo "usage: $0 BINARY" >&2; exit 2; }
bin=$(cd "$(dirname "$1")" && pwd)/$(basename "$1")
here=$(cd "$(dirname "$0")/.." && pwd)
tmp=$(mktemp -d "${TMPDIR:-/tmp}/ripgit-selftest.XXXXXX") || exit 2
tmp=$(cd "$tmp" && pwd -P)
trap 'chmod -R u+rwX "$tmp" 2>/dev/null; rm -rf "$tmp"' EXIT
trap 'exit 130' INT TERM
passed=0; failed=0
ok() { passed=$((passed + 1)); echo "  pass  $1"; }
no() { failed=$((failed + 1)); echo "  FAIL  $1"; }
check() { what=$1; shift; if "$@"; then ok "$what"; else no "$what"; fi; }

echo "Making repositories..."
sh "$here/scripts/fixtures.sh" "$tmp/fx" > "$tmp/fixtures.log" 2>&1 || { cat "$tmp/fixtures.log"; echo "could not make the fixtures"; exit 2; }
code=$tmp/fx/code
export HOME="$tmp/fx/home" RIPGIT_NOW=1798718400 RIP_CONFIG_DIR="$tmp/config" COLUMNS=80
unset XDG_CONFIG_HOME XDG_CACHE_HOME GIT_CONFIG_GLOBAL GIT_AUTHOR_EMAIL EMAIL NO_COLOR 2>/dev/null || :

# Contents, names and times of everything in the repositories.
state() { (cd "$code" && find . -type f -exec cksum {} + ; find . -exec ls -ldn {} +) 2>/dev/null | sort | cksum; }
before=$(state)

# Splits the JSON so that every project is one line ending in a comma.
split() { tr '{}' '\n,' < "$1"; }
"$bin" "$code" --json > "$tmp/year.json" 2> "$tmp/year.err"; check "a folder with broken repositories still gives a report" [ $? -eq 0 ]
"$bin" "$code" --json --all-time > "$tmp/all.json" 2>/dev/null
split "$tmp/year.json" > "$tmp/year"; split "$tmp/all.json" > "$tmp/all"

# want VIEW NAME FIELD:VALUE...
want() {
    view=$1; name=$2; shift 2
    line=$(grep -F "\"name\":\"$name\"," "$tmp/$view" | head -1)
    [ -n "$line" ] || { no "$name is in the $view view"; return; }
    for pair in "$@"; do
        case $line in *"\"${pair%%:*}\":${pair#*:},"*) ;; *) no "$name has $pair"; return ;; esac
    done
    ok "$name: $*"
}
absent() { if grep -qF "\"name\":\"$1\"," "$tmp/year"; then no "$1 is not listed"; else ok "$1 is not listed"; fi; }
skipped() { if grep -qF "\"reason\":\"$1\",\"count\":$2," "$tmp/year"; then ok "left out: $2 $1"; else no "left out: $2 $1"; fi; }

echo "Worked examples from the methodology"
A='status:"abandoned"' D='status:"dormant"' L='status:"active"'
d() { echo $(($1 * 86400)); }
want year 01-single       "$A" lifespan_s:0 "silent_s:$(d 305)" commits:1 'language:"TypeScript"'
want year 02-thirty-days  "$A" "silent_s:$(d 30)"
want year 03-twenty-six   "$L" "silent_s:$(d 26)"
want year 04-thirteen     'status:"young"'
want year 05-fourteen     "$L"
want year 06-lived-six    "$A" "lifespan_s:$(d 6)"
want year 07-lived-seven  "$D" "lifespan_s:$(d 7)"
want year 08-silent-89    "$D" "silent_s:$(d 89)"
want year 09-silent-90    "$A" "silent_s:$(d 90)"
want year 10-died-again   "$A" resurrections:1 "longest_gap_s:$(d 175)"
want year 11-breathing    "$L" resurrections:1 "longest_gap_s:$(d 337)"
want all  12-old          "$A"
absent 12-old
want year 13-rebased      "$L" "lifespan_s:$(d 1)" "silent_s:$(d 11)"
want year 14-epoch        "$A" "silent_s:$(d 271)"
skipped bad_dates 1
want all  16-shallow      "$A" born:null lifespan_s:null first_words:null
absent 16-shallow
want year 17-clone-b      "$L" commits:2 "lifespan_s:$(d 317)" resurrections:1
want year 18-friend       "$L" commits:2 contributors:2 "silent_s:$(d 11)"
want year 19-new-year     "$A" tz_min:120
want year 20-finished     "$A" 'status_source:"rule"'

echo "Formats and broken repositories"
want year sha256          commits:1 'language:"Python"'
want year bare            commits:8 'language:"Rust"' lines_added:8 lines_removed:7
absent packed
want year branches        commits:5
want year inner           commits:1
want year own-bots        commits:1
want year own-template    commits:2
want year long-subject    commits:2 'last_words:"Fix the parser for long input"'
want year bad-dates       commits:3 "$A"
want year latin1          'last_words:"café"'
want year nested-trees    commits:1 lines_added:null files:null
skipped no_commits_by_you 1
skipped not_yours 1
skipped empty 1
skipped unsupported_pack_index 1
skipped unsupported_multi_pack_index 1
[ -d "$code/reftable" ] && skipped unsupported_reftable 1
if [ "$(id -u)" -ne 0 ]; then skipped unreadable 1; fi

echo "Hostile names, privacy and output"
"$bin" "$code" --no-open --output "$tmp/report.html" > "$tmp/term" 2>&1; check "the report is written" [ -s "$tmp/report.html" ]
esc=$(printf '\033')
check "a piped summary has no escape codes" sh -c '! grep -q "$1" "$2"' - "$esc" "$tmp/term"
check "commit text cannot open a tag in the report" sh -c '! grep -qF "<img src=x" "$1"' - "$tmp/report.html"
check "the data slot was filled" sh -c '! grep -qF ">__RIP_DATA__<" "$1"' - "$tmp/report.html"
check "no address of yours is in the data" sh -c '! grep -qi "maya" "$1"' - "$tmp/all.json"
"$bin" "$code" --json --all-time --anonymous 2>/dev/null | split /dev/stdin > "$tmp/anon"
check "--anonymous removes names, paths and messages" sh -c 'grep -q "Unnamed No. 1\"" "$1" && ! grep -qE "own-local|clone-b|continued|happy new year|\"(path|first_words|last_words)\":\"" "$1"' - "$tmp/anon"

echo "Corrections, options and exit codes"
"$bin" mark "$code/20-finished" finished > /dev/null; "$bin" "$code" --json 2>/dev/null > "$tmp/m.json"; split "$tmp/m.json" > "$tmp/marked"
want marked 20-finished 'status:"finished"' 'status_source:"manual"'
"$bin" mark "$code/20-finished" clear > /dev/null; "$bin" "$code" --json 2>/dev/null > "$tmp/m.json"; split "$tmp/m.json" > "$tmp/cleared"
want cleared 20-finished "$A" 'status_source:"rule"'
"$bin" "$code" --json --exclude '01-*' 2>/dev/null > "$tmp/m.json"; check "--exclude leaves a folder out" sh -c '! grep -q 01-single "$1"' - "$tmp/m.json"
"$bin" mark "$code/twin-a" finished > /dev/null; "$bin" "$code" --json 2>/dev/null > "$tmp/m.json"; split "$tmp/m.json" > "$tmp/twins"
want twins twin-a 'status:"finished"'
want twins twin-b "$A" 'status_source:"rule"'
"$bin" mark "$code/twin-b" clear > /dev/null; "$bin" "$code" --json 2>/dev/null > "$tmp/m.json"; split "$tmp/m.json" > "$tmp/twins"
want twins twin-a 'status:"finished"'
"$bin" mark "$code/worktrees" finished > /dev/null; "$bin" mark "$code/worktrees-feature" finished > /dev/null; "$bin" "$code" --json 2>/dev/null > "$tmp/m.json"; split "$tmp/m.json" > "$tmp/trees"
want trees worktrees 'status:"finished"'
"$bin" mark "$code/worktrees-feature" clear > /dev/null; "$bin" "$code" --json 2>/dev/null > "$tmp/m.json"; split "$tmp/m.json" > "$tmp/trees"
want trees worktrees 'status_source:"rule"'
if [ -d "$code/$(printf 'caf\351')" ]; then
    skipped unsupported_name 1
    check "folders with unreadable names are mentioned" grep -q "1 folder skipped with a name" "$tmp/term"
fi
code_of() { "$@" > /dev/null 2>&1; echo $?; }
check "wrong usage exits 2" [ "$(code_of "$bin" --nonsense)" = 2 ]
check "a missing folder exits 1" [ "$(code_of "$bin" "$tmp/nowhere")" = 1 ]
check "--output inside a repository is refused" [ "$(code_of "$bin" "$code" --no-open --output "$code/01-single/r.html")" = 1 ]
# With the cache inside a scanned repository the report goes to a temporary folder. Someone else may have made one first.
mkdir -p "$tmp/shared/rip-report"; chmod 777 "$tmp/shared/rip-report"
for run in 1 2; do XDG_CACHE_HOME="$code/01-single" TMPDIR="$tmp/shared" "$bin" "$code" --no-open > /dev/null 2>&1; done
check "a temporary report goes to a new private folder each time" sh -c '[ -z "$(ls "$1/rip-report")" ] && [ "$(ls -ld "$1"/rip-report-* | grep -c "^drwx------")" = 2 ] && [ "$(ls "$1"/rip-report-*/rip-*.html | wc -l)" -eq 2 ]' - "$tmp/shared"
check "no Git identity exits 1 and explains --author" sh -c 'HOME=$2/none "$1" "$2/fx/elsewhere" --json 2>&1 | grep -q -- "--author"' - "$bin" "$tmp"
check "no repository was changed" [ "$before" = "$(state)" ]
mv "$code/twin-a" "$code/twin-moved"; "$bin" "$code" --json 2>/dev/null > "$tmp/m.json"; split "$tmp/m.json" > "$tmp/twins"; mv "$code/twin-moved" "$code/twin-a"
want twins twin-moved 'status:"finished"'

echo
if [ "$failed" -eq 0 ]; then echo "PASS: all $passed checks"; else echo "FAIL: $failed of $((passed + failed)) checks"; exit 1; fi
