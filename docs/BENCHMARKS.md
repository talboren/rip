# Benchmarks

Measured on 30 December 2026 with the static Linux binary, version 0.1.0 (`BLOOD_CPU=generic`).
Every number here comes from `bench/run.py`; nothing is estimated.

**Machine:** virtual server, AMD EPYC-Genoa, 8 threads, 16 GB memory, Linux 7.0, ext4. Other work was
running on it (load average 3 to 4), so expect some noise.

| Repositories | Commits of yours | Warm median (min to max) | 1 core, warm | Cold contents | Peak memory |
|---|---|---|---|---|---|
| 100 | 6,460 | 324 ms (297 to 352) | 839 ms | 360 ms | 43 MB |
| 500 | 16,651 | 468 ms (445 to 546) | 2080 ms | 1150 ms | 39 MB |
| 1,000 | 48,410 | 1115 ms (1096 to 1233) | 5661 ms | 2519 ms | 83 MB |

## Method

- **What runs:** `ripgit DIR --all-time --json`, from process start to exit: finding the repositories, reading every commit
  and every `HEAD` tree, counting changed lines, and writing the JSON. `--all-time` is the slowest view, because
  lines are only counted for projects in the period.
- **Repositories:** synthetic, from `bench/make_repos.py` with fixed seeds. Commit counts follow a long-tailed
  distribution (most have a handful, a few have thousands), a tenth belong to someone else, about a fifth are unpacked.
  Real folders also hold large assets and `node_modules`, which these don't. Your numbers will differ.
- **Warm:** all files in the page cache. Median of 9 runs after 2 unmeasured ones.
- **Cold contents:** median of 3 runs, each after dropping the folder's file contents from memory with
  `posix_fadvise(DONTNEED)`. Folder listings and inodes stay cached, because clearing those needs root. A first run after a
  restart is slower than this column. We have not measured that.
- **1 core:** the same warm run pinned to one core. Threads make it 2.6 to 5.1 times faster here.
- **Mac:** not measured. The binary has not run on a Mac.

```sh
bench/make_repos.py /tmp/b100 100 7; bench/make_repos.py /tmp/b500 500 1; bench/make_repos.py /tmp/b1000 1000 3
bench/run.py build/ripgit /tmp/b100 /tmp/b500 /tmp/b1000
```

## Where the time goes

100 repositories take almost as long as 500 because one of them is large. A repository is handled by a single
thread, and a project with 1,500 commits took 235 ms alone: about 10 ms to read its history, the rest to count lines.
Line counting therefore has a fixed budget per project (`lines.blood`). Past it, `lines_added` and `lines_removed` are `null`.
The budget counts bytes, commits and files rather than time, so two runs give the same report.

Tried and dropped: starting the largest projects first made no measurable difference (1 to 2%, within noise).

## Correctness

Speed means nothing if the numbers are wrong. `tests/crosscheck.py` recomputes each project from `git log` and
`git ls-tree` and compares commits, first and last dates, time zone, lifespan, silence, active days, contributors, longest gap,
resurrections, files, size, tags and changed lines. All 447 projects of the 500-repository set matched exactly,
as did all 911 of the 1,000-repository set and all 37 comparable projects in the fixtures. Line counts matched wherever they
were computed; 4 large projects of the 911 were over the budget.
