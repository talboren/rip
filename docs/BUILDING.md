# Building

Blood **0.0.27** (pinned in `package.blood`), Clang 19, lld 19.

- Native: `blood build --release -o build/ripgit`
- Static Linux x86-64: `BLOOD_MUSL_SYSROOT=<musl sysroot> BLOOD_CPU=generic blood build --release --target x86_64-unknown-linux-musl`
- macOS arm64 from Linux: `--target macos-arm64` with `BLOOD_CC` set to a `clang` wrapper passing
  `--target=arm64-apple-macos15.0 -isysroot <sdk> -fuse-ld=lld`. `<sdk>/usr/lib/libSystem.tbd` comes from
  Zig 0.17.1, run through `scripts/normalize_tbd.py` (lld 19 rejects the `arm64e.x1` target). lld ad-hoc signs it.

Verification status: Linux x86-64 runs. The macOS arm64 binary links and is signed, **but has not been run on a Mac yet**.
