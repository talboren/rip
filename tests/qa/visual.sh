#!/bin/sh
# Makes reports with 0 to 400 stones and checks them in a browser. Usage: tests/qa/visual.sh RIPGIT [--update]
# Needs git, python3 and Playwright. Everything goes to a new folder in $TMPDIR, printed at the end.
set -eu
here=$(cd "$(dirname "$0")" && pwd); bin=$(cd "$(dirname "$1")" && pwd)/$(basename "$1"); tmp=$(mktemp -d "${TMPDIR:-/tmp}/ripgit-visual.XXXXXX")
export RIPGIT_NOW=1798718400 RIP_CONFIG_DIR="$tmp/config"; unset GIT_CONFIG_GLOBAL XDG_CONFIG_HOME XDG_CACHE_HOME 2>/dev/null || :
make() { python3 "$here/stones.py" "$tmp/r/$1-$2" "$1" "$2"; HOME="$tmp/r/$1-$2/home" "$bin" "$tmp/r/$1-$2/$2" --no-open --output "$tmp/$1-$2.html" > /dev/null; }
for n in 0 1 5 30 100 400; do make $n plot & done; make 30 zanzibar; wait
HOME="$tmp/r/30-zanzibar/home" "$bin" "$tmp/r/30-zanzibar/zanzibar" --no-open --anonymous --output "$tmp/30-plot-anon.html" > /dev/null
python3 -I "$here/hostile.py" "$bin" "$tmp/hostile.html" > /dev/null || :   # judged on its own; only the page matters here
if grep -qi zanzibar "$tmp/30-plot-anon.html"; then echo "  FAIL  a name is in the --anonymous file"; exit 1; fi
echo "Reports and screenshots: $tmp"
node "$here/visual.cjs" "$tmp" ${2:-}
