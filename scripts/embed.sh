#!/bin/sh
# Rebuilds page.blood from the report page. With --check, only says whether it is current.
set -eu
cd "$(dirname "$0")/.."
page=web/report.html
[ -f "$page" ] || page=web/placeholder.html
if [ "${1:-}" = --check ]; then
    tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
    blood run scripts/embed.blood -- "$page" "$tmp/page.blood"
    cmp -s "$tmp/page.blood" page.blood || { echo "page.blood is stale: run scripts/embed.sh" >&2; exit 1; }
else
    blood run scripts/embed.blood -- "$page" page.blood
fi
