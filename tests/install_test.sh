#!/bin/sh
# Tests install.sh against a local file server. Usage: tests/install_test.sh LINUX_BINARY
# It does not cover a real GitHub release: there is none yet.
set -u
bin=$(cd "$(dirname "$1")" && pwd)/$(basename "$1"); here=$(cd "$(dirname "$0")/.." && pwd)
tmp=$(mktemp -d); trap 'kill "$server" 2>/dev/null; rm -rf "$tmp"' EXIT
mkdir -p "$tmp/www/good" "$tmp/www/bad" "$tmp/www/nosum" "$tmp/home"
for d in good bad nosum; do cp "$bin" "$tmp/www/$d/ripgit-linux-x86_64"; done
(cd "$tmp/www/good" && sha256sum ripgit-linux-x86_64 > SHA256SUMS && cp SHA256SUMS ../bad/)
echo tampered >> "$tmp/www/bad/ripgit-linux-x86_64"; echo "0  other" > "$tmp/www/nosum/SHA256SUMS"
python3 -u -m http.server 0 --bind 127.0.0.1 --directory "$tmp/www" > "$tmp/log" 2>&1 & server=$!
for _ in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20; do port=$(sed -n 's/.*port \([0-9]*\).*/\1/p' "$tmp/log"); [ -n "$port" ] && break; sleep 0.1; done
failed=0
# try WHAT EXIT TEXT VAR=VALUE...
try() {
    what=$1; code=$2; text=$3; shift 3
    out=$(env HOME="$tmp/home" "$@" sh "$here/install.sh" 2>&1); got=$?
    if [ $got -eq "$code" ] && printf %s "$out" | grep -q "$text"; then echo "  pass  $what"; else echo "  FAIL  $what (exit $got): $out"; failed=1; fi
}
u=http://127.0.0.1:$port
try "installs a verified binary" 0 "Installed ripgit" RIPGIT_BASE_URL=$u/good
try "updates its own binary" 0 "Installed ripgit" RIPGIT_BASE_URL=$u/good
try "another folder" 0 "not on your PATH" RIPGIT_BASE_URL=$u/good "RIPGIT_INSTALL_DIR=$tmp/a b"
try "refuses a changed binary" 1 "checksum mismatch" RIPGIT_BASE_URL=$u/bad RIPGIT_INSTALL_DIR="$tmp/bad"
try "refuses a missing checksum" 1 "no checksum" RIPGIT_BASE_URL=$u/nosum RIPGIT_INSTALL_DIR="$tmp/bad"
try "says when there is no release" 1 "may not be released yet" RIPGIT_BASE_URL=$u/none RIPGIT_INSTALL_DIR="$tmp/bad"
try "says when the server is away" 1 "cannot reach" RIPGIT_BASE_URL=http://127.0.0.1:9 RIPGIT_INSTALL_DIR="$tmp/bad"
mkdir -p "$tmp/other"; echo other > "$tmp/other/ripgit"
try "leaves another ripgit alone" 1 "different program" RIPGIT_BASE_URL=$u/good RIPGIT_INSTALL_DIR="$tmp/other"
mkdir -p "$tmp/fake"; printf '#!/bin/sh\n[ "$1" = -s ] && echo Linux || echo riscv64\n' > "$tmp/fake/uname"; chmod +x "$tmp/fake/uname"
try "names a platform without a binary" 1 "no ready-made binary for Linux riscv64" PATH="$tmp/fake:$PATH" RIPGIT_BASE_URL=$u/good
if [ -e "$tmp/bad/ripgit" ]; then echo "  FAIL  a refused install left a binary"; failed=1; else echo "  pass  refused installs leave nothing behind"; fi
exit $failed
