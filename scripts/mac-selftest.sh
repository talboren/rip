#!/bin/sh
# One command to try ripgit on an Apple silicon Mac:
#   scripts/mac-selftest.sh PATH/TO/ripgit-macos-arm64
# It checks the binary's signature, then runs it against generated repositories in a temporary
# folder. It doesn't read your own projects, open a browser or install anything.
set -u
here=$(cd "$(dirname "$0")/.." && pwd)
bin=${1:-$here/dist/ripgit-macos-arm64}
[ "$(uname -s)" = Darwin ] || { echo "This check is for macOS. On Linux run tests/selftest.sh BINARY." >&2; exit 2; }
if [ "$(uname -m)" != arm64 ] && [ "$(sysctl -n sysctl.proc_translated 2>/dev/null)" != 1 ]; then echo "FAIL: this binary needs an Apple silicon Mac" >&2; exit 1; fi
[ -f "$bin" ] || { echo "usage: $0 PATH/TO/ripgit-macos-arm64" >&2; exit 2; }
xcrun --find git > /dev/null 2>&1 || command -v git > /dev/null 2>&1 || { echo "git is missing: run xcode-select --install" >&2; exit 2; }
version=$(sw_vers -productVersion)
echo "macOS $version, $(sysctl -n machdep.cpu.brand_string), $(git --version)"
[ "${version%%.*}" -ge 15 ] || echo "note: the binary targets macOS 15 or later"
chmod +x "$bin"
if codesign --verify --strict "$bin" 2>/dev/null; then echo "  pass  signature is valid (ad hoc)"; else echo "  FAIL  codesign rejects the binary"; exit 1; fi
if ! "$bin" --version; then
    echo "  FAIL  the binary does not start"
    echo "        If you downloaded it with a browser: xattr -d com.apple.quarantine '$bin'"
    exit 1
fi
sh "$here/tests/selftest.sh" "$bin"
