# Notes on Blood

What building rip in Blood 0.0.27 was like. Everything below was seen in this project; the snippets were run.
Nothing has been filed upstream.

## Good parts

- **The `git` package.** Commits, trees, refs, packs, SHA-256 repositories, linked worktrees and shallow clones, without
  starting `git` once. Across 1,395 projects it agreed with real `git` on every field we compare, line counts included.
- **Effects in signatures.** `scan` declares `needs { World }`, a list of the services it may use, and the network
  is not on it. Calling an undeclared service doesn't compile, so the scan can't start using the network by accident:

  ```blood
  pub bundle Local = { std.sys.Fs, std.sys.Stdio }
  pub fn work() needs { Local } { let _ = std.sys.Env.var("HOME") }
  // rejected service_wiring: this call needs `std.sys.Env`, which the enclosing definition does not hold
  ```

  Dependencies are held to it too: `package.blood` grants `git` files and environment, nothing else.
- **Typed failures.** `fails { git.Error, std.sys.IoError }` makes each caller decide. "One bad repository never stops the
  run" is one `catch` in `read_repo`.
- **Threads in one line.** `std.tasks.par_map_dynamic(repos, 1, { c => read_repo(c, id, now) })` made the 500-repository
  run 4.4 times faster on 8 threads, with results in the original order.
- **Derived JSON.** `@derive(std.Json)` on the structs in `types.blood` is the whole encoder.
- **Turnaround.** A release build of the whole program takes about 8 seconds on 8 threads. Tests take 2 to 3 and cache.
- **Small, self-contained binaries.** 2.6 MB for static Linux and 1.6 MB for macOS, including the report page and its fonts.
- **Diagnostics that contain the fix.** Most rejections say what to write instead, and `blood lint` caught a `catch _`
  that would have hidden read errors.

## Limits we worked around

| Limit | What rip does |
|---|---|
| `git` can't read reftable refs, version 1 pack indexes or a multi-pack-index (its README says so) | Finds out which one it is after the failed read, counts the repository and names the reason |
| No way to include a file at compile time | `scripts/embed.blood` writes the page into `page.blood` as a raw string; `scripts/embed.sh --check` finds a stale copy |
| `git.open` searches parent folders, so a broken `.git` inside another repository opens the outer one | Compares the opened root with the folder that was asked for |
| `git.object.parse_commit` refuses a whole commit when its date overflows or is missing, takes only the first line of a subject, and ignores the `encoding` header; `git log` handles all three | Own parser in `commit.blood`, on top of `Store.read` |
| `git.diff.diff_trees` returns every changed file at once, with no limit to pass in | Own walk in `lines.blood` that pays for each folder before opening it |
| `std.sys.Fs.list` leaves out names that aren't UTF-8 (documented, easy to miss), and `git.open` takes only a `str` | `Fs.list_lossless` finds them; rip counts and names them, but can't read them |
| `std.sys.Fs.stat` gives a file's mode but not its owner. The owner needs `std.os.Libc`, which means granting the package raw system calls | rip never has to ask: a report that can't go in the cache gets a new folder of its own, made with `Fs.create_dir_mode` |
| Native builds use the build machine's CPU features | `BLOOD_CPU=generic` for the binaries we hand out |
| No macOS SDK on Linux | Cross-links with lld and a stub `libSystem`. See `BUILDING.md` |

## Surprises

- **`.None` needs a type from its left.** The other branch of an `if` doesn't provide one inside a closure:

  ```blood
  fn pick(n: u64) -> Option<u64> { if n == 0 { .None } else { .Some(n) } }
  // rejected unsupported_type: .None has no expected type here to name its enum
  let ys = Vec.from_fn(2, { i => if xs[i] == 0 { .None } else { pick(xs[i]) } })
  ```

  Moving the check into the called function is the simplest way out.
- **`try` makes a `Result` from one failure type only.** A call that `fails { A, B }` needs `Option` or a `catch`:
  `let x: Option<bool> = try f()`.
- **`blood run` checks only what `main` reaches.** An unused function with an error in it passes. `blood check` finds it.

## Not tried

The interpreter, the UI packages, any networking, and running on macOS. The macOS binary links and is signed, but nobody has started it.
