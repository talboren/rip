#!/bin/sh
# site/tools/demo.sh RIPGIT DIR    (DIR must not exist)
# Runs the real command on the fictional repositories and records the terminal. Leaves in DIR:
#   home/.cache/rip/rip-2026.html  the report ripgit wrote
#   84.cast, 44.cast               the terminal, with measured times
set -eu
[ $# -eq 2 ] || { echo "usage: $0 RIPGIT DIR" >&2; exit 2; }
here=$(cd "$(dirname "$0")" && pwd); bin=$(cd "$(dirname "$1")" && pwd)/$(basename "$1")
[ ! -e "$2" ] || { echo "$0: $2 already exists" >&2; exit 2; }
mkdir -p "$2/bin"; dir=$(cd "$2" && pwd)
node "$here/demo-repos.mjs" "$dir/home"
cp "$bin" "$dir/bin/ripgit"
# The report would open in a browser. Here nothing should.
for n in xdg-open open; do printf '#!/bin/sh\n' > "$dir/bin/$n"; chmod +x "$dir/bin/$n"; done
unset XDG_CACHE_HOME XDG_CONFIG_HOME XDG_DATA_HOME XDG_STATE_HOME NO_COLOR
HOME=$dir/home PATH=$dir/bin:$PATH RIPGIT_NOW=1798675200; export HOME PATH RIPGIT_NOW
cd "$HOME"
while read -r p; do ripgit mark "$p" finished > /dev/null; done < finished.txt
for c in 44 84; do python3 "$here/capture.py" $c "$dir/$c.cast" sh -c 'exec ripgit ~/Developer'; done
