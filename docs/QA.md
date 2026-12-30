# QA record

Independent test of `ripgit` 0.1.0 and its report, on 30 December 2026, at commit `cf76d42`.
Static Linux x86-64 binary built from that commit; Git 2.47.3; headless Chromium.

## Verdict: no-ship for now

The numbers, privacy and read-only promises hold. These need fixing first; each has been reported to its owner:

| # | Severity | Defect | Status |
|---|---|---|---|
| 1 | High | The README describes an older prototype: it calls the report, `--year` and `--anonymous` "planned" | open |
| 2 | Medium | `ripgit mark` on one project also marks other projects started from the same template | open |
| 3 | Medium | Only the first line of a commit subject is read. Git joins the whole first paragraph, so last words can be cut short and two commits can be counted as one | open |
| 4 | Medium | A folder whose name is not valid UTF-8 is skipped and not mentioned | open |
| 5 | Medium | The last words on the landscape share card are half hidden by the ground | open |
| 6 | Low | One unreadable date drops the whole repository as "damaged" | open |
| 7 | Low | "done…" is not recognised as the word "done" | open |
| 8 | Low | U+061C, a text direction control, is not removed from names | open |
| 9 | Low | At 58 to 63 columns the line of three counts can be up to 6 columns too wide | open |
| 10 | Low | Commits stored as ISO-8859-1 show a replacement character | open |
| 11 | Low | The page and the terminal round years differently (1.9 and 2.0 for 730 days) | open |

One more low-severity robustness problem was reported privately and will be listed here once fixed.

## What ran

| Area | How | Result |
|---|---|---|
| Accuracy, fixtures | `tests/qa/oracle.py` recomputes every project field, the summary, epitaph and insights from `git`, following `METHODOLOGY.md` | match on 37 to 41 projects in three views |
| Accuracy, random | 8 sets of 50 random repositories aimed at midnight, New Year, time zones, wrong clocks, bots, shared work, clones and worktrees; year, all-time and `--author` with `--anonymous` | all 24 comparisons match with defects 3 and 7 masked; without the mask those two are the only differences |
| Accuracy, real | 30 public repositories, 22,711 commits after collapsing copies | 1 commit differs (defect 3) |
| Accuracy, synthetic | 500 repositories from `bench/make_repos.py`, year view, without line counts | match |
| Odd input | empty, bare, mirror, shallow, partial, damaged, unreadable, SHA-256, reftable, detached, worktrees, submodules, alternates, separate Git folder, octopus merge, named pipes in place of Git files, symlink loops, 1,000 repositories, no repositories | a clear result or a stated reason each time, except defects 4 and 6 |
| Read-only | content, size, mode and times of every file hashed before and after scans and `mark`, four data sets | nothing changed |
| No network, CLI | run under a seccomp filter that kills the process at its first `socket` or `connect`; the filter was shown to kill a control program | never triggered |
| No network, page | request log in every browser test | no requests |
| Hostile text | `tests/qa/hostile.py`: 23 hostile names, messages and authors on a pseudo-terminal | nothing executed; no escape codes printed; the browser gets one argument. Defects 4 and 8 |
| `--anonymous` | a marker word in every name, path, author, branch, remote and message, searched in the raw files | not found |
| Share cards | two reports that differ only in names, paths, authors and messages | default cards are identical, byte for byte. No image metadata. Names only after the toggle, which resets after each export |
| Visuals | `tests/qa/visual.sh`: 0, 1, 5, 30, 100 and 400 stones at 1440, 1024 and 390 px, keyboard, touch, reduced motion, both card sizes; screenshots also checked by eye | pass, except defect 5. 400 stones at about 60 frames a second |
| Installer | `tests/install_test.sh`, plus a cut-off binary, a cut-off script and a machine with only `wget` | pass; wrong checksums install nothing |
| Existing tests | `blood check`, `blood lint`, `blood test`, `tests/selftest.sh` | pass (48 unit tests, 51 self-test checks) |
| Benchmarks | `bench/run.py` on the documented folders | 308, 455 and 1,137 ms against the documented 324, 468 and 1,115 ms |

The whole public Git history (every file version on every branch and pull request, and every message) was searched for
secrets, keys and private details, with planted examples to prove the search works. None were found.

## Not tested

- **macOS: nothing.** The Apple silicon binary, its signature, the installer on a Mac and opening Safari have not been run.
- A real GitHub release: there is none yet, so the installer has only met a local server.
- Firefox, Safari and real phones. Touch was simulated in Chromium.
- A clean machine, a first run after a restart, network drives, and Linux on ARM.
- Screen readers. Labels and focus order were checked, not listened to.
- The landing page in `site/`. It merged during this test and needs its own check.

## Run it again

```sh
tests/qa/random_repos.py /tmp/r1 1 50
HOME=/tmp/r1/home RIPGIT_NOW=1798718400 tests/qa/oracle.py build/ripgit /tmp/r1/code
tests/qa/hostile.py build/ripgit
tests/qa/visual.sh build/ripgit            # --update accepts the current look as the new baseline
```

The first two and `hostile.py` fail until the defects above are fixed. `visual.sh` compares a coarse colour grid of each
screenshot, so it notices layout changes and not single pixels. Look at the screenshots after a change.
