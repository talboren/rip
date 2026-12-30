# Building

Blood **0.0.27** (pinned in `package.blood`), Clang 19, lld 19.

- Native: `blood build --release -o build/ripgit`
- Static Linux x86-64: `BLOOD_MUSL_SYSROOT=<musl sysroot> BLOOD_CPU=generic blood build --release --target x86_64-unknown-linux-musl`
- macOS arm64 from Linux: `--target macos-arm64` with `BLOOD_CC` set to a `clang` wrapper passing
  `--target=arm64-apple-macos15.0 -isysroot <sdk> -fuse-ld=lld`. `<sdk>/usr/lib/libSystem.tbd` comes from
  Zig 0.17.1, run through `scripts/normalize_tbd.py` (lld 19 rejects the `arm64e.x1` target). lld ad-hoc signs it.

Verification status: Linux x86-64 runs. The macOS arm64 binary links and is signed, **but has not been run on a Mac yet**.

## The report page

`page.blood` is generated from `web/report.html`. After changing the page run `scripts/embed.sh`; `scripts/embed.sh --check` fails if it is stale.

## Tests

| Command | What it covers |
|---|---|
| `blood check && blood lint && blood test` | Types, lints and unit tests. Required before every merge |
| `tests/selftest.sh BINARY` | A finished binary against about 60 generated repositories: the worked examples of the methodology, broken and unsupported formats, hostile names, privacy, exit codes, and that nothing in a repository changes |
| `node tests/signboards.mjs [DATASETS] [SEED]` | The report page: every signboard stays readable from everywhere on the walk, over random cemeteries at 1440, 1024 and 390 px, and nothing reaches into the title for any epitaph. Needs Playwright with Chromium. 60 datasets take about a minute |
| `node tests/cards.mjs` | The share cards: the last words on the stone are fully visible for every generic message, on both cards. Needs Playwright with Chromium |
| `scripts/fixtures.sh DIR`, then `tests/crosscheck.py BINARY DIR/code` | Every number against real `git`. Set `HOME=DIR/home` and `RIPGIT_NOW=1798718400` |
| `tests/install_test.sh LINUX_BINARY` | `install.sh` against a local file server. A real GitHub release is untested: there is none yet |
| `scripts/mac-selftest.sh BINARY` | For an Apple silicon Mac: signature, then the same self-test |

`RIPGIT_NOW` sets the current time in Unix seconds, for tests.

## Release files

`install.sh` expects `ripgit-linux-x86_64`, `ripgit-macos-arm64` and `SHA256SUMS` (from `sha256sum ripgit-* > SHA256SUMS`) in a GitHub release tagged `v0.1.0`.
