#!/bin/sh
# Installs ripgit for the current user. No root, no changes to shell files.
#
#   RIPGIT_VERSION      a release such as 0.1.0 (default: the latest)
#   RIPGIT_INSTALL_DIR  where the command goes (default: ~/.local/bin)
#   RIPGIT_BASE_URL     where the files are, for mirrors and tests
set -eu

say() { printf '%s\n' "$*"; }
die() { printf 'ripgit install: %s\n' "$*" >&2; exit 1; }
source_help="Build it from source instead: https://github.com/talboren/rip/blob/main/docs/BUILDING.md"

platform() {
    os=$(uname -s); arch=$(uname -m)
    # A shell running under Rosetta says x86_64 on an Apple silicon Mac.
    if [ "$os" = Darwin ] && [ "$(sysctl -n sysctl.proc_translated 2>/dev/null || :)" = 1 ]; then arch=arm64; fi
    case "$os $arch" in
        "Linux x86_64" | "Linux amd64") echo linux-x86_64 ;;
        "Darwin arm64") echo macos-arm64 ;;
        *) die "there is no ready-made binary for $os $arch. $source_help" ;;
    esac
}

# fetch URL FILE: prints the HTTP status, 000 when there was no answer.
fetch() {
    if command -v curl > /dev/null 2>&1; then
        case $1 in https://*) only='=https' ;; *) only='=http,https' ;; esac
        curl -sSL --proto "$only" --proto-redir "$only" --retry 2 --connect-timeout 15 -o "$2" -w '%{http_code}' "$1" 2> "$tmp/why" || :
    elif command -v wget > /dev/null 2>&1; then
        if wget -q -O "$2" "$1" 2> "$tmp/why"; then echo 200; elif [ $? -eq 8 ]; then echo 404; else echo 000; fi
    else die "curl or wget is needed"; fi
}

sha256() {
    if command -v sha256sum > /dev/null 2>&1; then sha256sum "$1" | cut -d' ' -f1
    elif command -v shasum > /dev/null 2>&1; then shasum -a 256 "$1" | cut -d' ' -f1
    else die "sha256sum or shasum is needed to check the download"; fi
}

main() {
    [ -n "${HOME:-}" ] || [ -n "${RIPGIT_INSTALL_DIR:-}" ] || die "HOME is not set"
    file=ripgit-$(platform)
    dir=${RIPGIT_INSTALL_DIR:-$HOME/.local/bin}
    releases=https://github.com/talboren/rip/releases
    if [ -n "${RIPGIT_BASE_URL:-}" ]; then base=${RIPGIT_BASE_URL%/}
    elif [ -n "${RIPGIT_VERSION:-}" ]; then base=$releases/download/v${RIPGIT_VERSION#v}
    else base=$releases/latest/download; fi

    tmp=$(mktemp -d "${TMPDIR:-/tmp}/ripgit-install.XXXXXX") || die "cannot make a temporary folder"
    staged=
    trap 'rm -rf "$tmp"; [ -z "$staged" ] || rm -f "$staged"' EXIT
    trap 'exit 130' INT TERM

    status=$(fetch "$base/SHA256SUMS" "$tmp/SHA256SUMS")
    case $status in
        200) ;;
        404) die "no release found at $base. ripgit may not be released yet. $source_help" ;;
        000 | "") die "cannot reach $base: $(cat "$tmp/why")" ;;
        *) die "$base answered with HTTP $status" ;;
    esac
    want=$(awk -v f="$file" '$2 == f || $2 == "*" f { print $1; exit }' "$tmp/SHA256SUMS")
    [ ${#want} -eq 64 ] || die "the release has no checksum for $file"
    say "Downloading $file"
    status=$(fetch "$base/$file" "$tmp/$file")
    [ "$status" = 200 ] || die "could not download $base/$file (HTTP $status)"
    got=$(sha256 "$tmp/$file")
    [ "$got" = "$want" ] || die "checksum mismatch, nothing was installed (expected $want, got $got)"

    mkdir -p "$dir" || die "cannot create $dir"
    [ ! -d "$dir/ripgit" ] || die "$dir/ripgit is a folder"
    # Other tools are called ripgit too. Ours carries this marker.
    if [ -e "$dir/ripgit" ] && ! grep -q __RIP_DATA__ "$dir/ripgit"; then
        die "$dir/ripgit already exists and is a different program. Set RIPGIT_INSTALL_DIR to another folder"
    fi
    staged=$dir/.ripgit.$$
    cp "$tmp/$file" "$staged" && chmod 755 "$staged" || die "cannot write to $dir"
    "$staged" --version > /dev/null 2>&1 || die "the binary does not run on this machine. $source_help"
    mv -f "$staged" "$dir/ripgit"
    staged=
    say "Installed $("$dir/ripgit" --version) in $dir"
    case ":${PATH:-}:" in
        *":$dir:"*) say "Try: ripgit ~/Developer" ;;
        *) say "$dir is not on your PATH. Try: $dir/ripgit ~/Developer" ;;
    esac
}

# Last line on purpose: a download cut short defines functions and runs nothing.
main "$@"
