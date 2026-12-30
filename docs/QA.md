# QA record

Independent test of `ripgit` 0.1.0, its report, the README and the landing page, on 30 December 2026, at commit `3ed011f`.
Git 2.47.3; headless Chromium. Both release candidates were rebuilt from that commit and came out identical:

```text
965de7ee8e03ff65a38ae57e76777cb0571fc4092fb612e83631ec7023c5d385  ripgit-linux-x86_64
6184eb1e641f7e19cdd822ab23cfbd44015be54b48ead536bccffba5222f62ad  ripgit-macos-arm64
```

## Verdict: 0.1.0 is OK to announce

The released files, the installer and the live page were checked on 30 December 2026, after the launch. The files on the
release are the two above. On Linux x86-64 everything below passes. **QA has not run anything on a Mac.** The project owner
ran `scripts/mac-selftest.sh` with the Mac file above on an Apple silicon Mac and reported that it passed.

One low-severity defect is open, 17, and does not hold up the announcement.

### The live release and page

| Area | How | Result |
|---|---|---|
| Release files | all three downloaded from the `v0.1.0` release | match `SHA256SUMS` and the files tested here |
| Install command | the exact command from the README, in an empty home folder with a bare environment; then again over the first install, with `RIPGIT_VERSION=0.1.0`, and with the folder on the PATH | installs the tested binary each time |
| Missing version | `RIPGIT_VERSION=9.9.9` | clear message, exit code 1, nothing installed |
| Installed program | a report of the test fixtures, and `tests/selftest.sh` | works; all 64 checks pass |
| Live page | the checks of `site/tools/check.mjs` against https://rip.tal.bo, and a visit at 1440, 1024 and 390 px | all 45 pass; no sideways scroll, errors, failed files or outside requests |
| Copy button | clicked at all three widths, then the clipboard read | exactly the README command |
| Links and preview | every link on the page; `og:image` | all answer 200; the image is a 1200 x 630 PNG |
| Headers | read from the live address | the content policy, `nosniff`, referrer and permissions policies from `site/build.mjs` are served |
| Live files | each compared with a build of the tagged commit | identical |
| Availability | every file requested over and over for five minutes, half with a random query added | all 1,826 answered 200, each in under half a second |

An earlier "ship" on commit `35bddb0` was withdrawn: the checks had missed defect 15. `tests/qa/header.cjs` now looks for it.

| # | Severity | Defect | Status |
|---|---|---|---|
| 1 | High | The README described an older prototype | fixed |
| 2 | Medium | `ripgit mark` on one project also marked others started from the same template | fixed |
| 3 | Medium | Only the first line of a commit subject was read, not the whole first paragraph | fixed |
| 4 | Medium | A folder whose name is not valid UTF-8 was skipped and not mentioned | fixed |
| 5 | Medium | The last words on the landscape share card were half hidden by the ground | fixed |
| 6 | Low | One unreadable date dropped the whole repository as "damaged" | fixed |
| 7 | Low | "done…" was not recognised as the word "done" | fixed |
| 8 | Low | U+061C, a text direction control, was not removed from names | fixed |
| 9 | Low | At 58 to 63 columns the line of three counts could be too wide | fixed |
| 10 | Low | Commits stored as ISO-8859-1 showed a replacement character | fixed |
| 11 | Low | The page and the terminal rounded years differently | fixed |
| 12 | Low | A tiny repository whose folders all point at each other made line counting run away in time and memory. Seven variants now end within 1 second and 11 MB | fixed |
| 13 | Low | `ripgit mark` on a linked worktree said "Marked" but had no effect, and removed a mark on the main folder | fixed |
| 14 | Low | The README said share cards leave out names, without saying that "Show project names" adds them | fixed after this test |
| 15 | Medium | When the title takes two lines, the clock tower could stand behind the words under it, in the opening view and while walking | fixed |
| 16 | Low | When the cache folder could not be used, the report went to a temporary folder with a fixed name, which another user of the machine could have made first. It now goes to a new private folder each time | fixed |
| 17 | Low | `http://rip.tal.bo` shows the page without moving to `https`. The copy button is hidden there, and someone on the same network could change the install command shown. Links with `https` are not affected | **open** |

## What ran before the release

| Area | How | Result |
|---|---|---|
| Accuracy, fixtures | `tests/qa/oracle.py` recomputes every project field, the summary, epitaph and insights from `git`, following `METHODOLOGY.md` | no differences in any project, summary, epitaph or insight in three views (42 to 44 projects), leaving out the repositories Git or `ripgit` cannot read |
| Accuracy, random | 2 new sets of 40 random repositories aimed at midnight, New Year, time zones, wrong clocks, bots, shared work, clones and worktrees; year, all-time and `--all-authors`. 4 other sets on `35bddb0`, also with `--author` and `--anonymous` | no differences |
| Accuracy, real | 30 public repositories, all authors, without line counts | match |
| Accuracy, synthetic | 500 repositories from `bench/make_repos.py`: `35bddb0` compared with Git, then this build compared with `35bddb0` | match |
| Odd input | empty, bare, mirror, shallow, partial, damaged, unreadable, SHA-256, reftable, detached, worktrees, submodules, alternates, separate Git folder, octopus merge, named pipes in place of Git files, symlink loops, 1,000 repositories, no repositories | a clear result or a stated reason each time (1,000 repositories and the full list: first round; the self-test's set: again now) |
| Read-only | content, size, mode and times of every file hashed before and after scans and `mark`, on the fixtures and the 30 public repositories | nothing changed |
| No network, CLI | run under a seccomp filter that kills the process at its first `socket` or `connect`; the filter was shown to kill a control program | never triggered |
| No network, page | request log in every browser test | no requests |
| Hostile text | `tests/qa/hostile.py`: 23 hostile names, messages and authors on a pseudo-terminal | nothing executed; no escape codes printed; the browser gets one argument |
| `--anonymous` | a marker word in every name, path, author, branch, remote and message, searched in the raw files | not found |
| Share cards | two reports that differ only in names, paths, authors and messages | default cards are identical, byte for byte. No image metadata. Names only after the toggle, which resets after each export |
| Visuals | `tests/qa/visual.sh`: 0, 1, 5, 30, 100 and 400 stones at 1440, 1024 and 390 px, keyboard, touch, reduced motion, both card sizes; screenshots also checked by eye | 269 checks pass. 400 stones at about 60 frames a second |
| Words in the sky | `tests/qa/header.cjs`: 5 reports, every epitaph, five screen sizes, every camera step at which the words show | nothing behind the words in 450 layouts; the build before failed in 81 |
| Installer | `tests/install_test.sh`; in the first round also a cut-off binary, a cut-off script and a machine with only `wget` | pass; wrong checksums install nothing |
| Existing tests | `blood check`, `blood lint`, `blood test`, `tests/selftest.sh`, `tests/cards.mjs`, `tests/signboards.mjs` | pass (59 unit tests, 64 self-test checks) |
| Old defects | `tests/qa/regressions.py` replays each scanner defect and close variants | all 23 pass |
| Marks | `mark` and `clear` from the main folder, a linked and a detached worktree, a bare repository and its worktree, a separate Git folder, a submodule and a symbolic link | each reaches the right project; a submodule is refused with a reason |
| Temporary report | cache inside a scanned repository, directly or through links; a temporary folder that is open to all, missing, relative, read-only or inside the repository; the old fixed name already taken by a folder or a link | always a new folder with mode 0700, never inside a scanned repository. Not tried with a second real user |
| README | options, defaults, rules, links, file names and the printed excerpt compared with the binary | true, except defect 14 |
| Landing page | `site/tools/check.mjs`, then the built page with its own security policy at 1440, 1024 and 390 px | pass; no sideways scroll, console errors or outside requests |
| Benchmarks | `bench/run.py` on the documented folders, on `35bddb0`, with a load average near 8 instead of 3 to 4. Then this build and that one in turns on 500 repositories | 271, 540 and 1,410 ms against the documented 324, 468 and 1,115, on a busier machine. This build is no slower: 550 ms against 576 |

The whole public Git history (every file version on every branch and pull request, and every message) was searched for
secrets, keys and private details, with planted examples to prove the search works. None were found.

## Not tested

- **macOS, by QA: nothing.** The self-test result is the owner's. The installer on a Mac and opening Safari have no recorded result.
- Firefox, Safari and real phones. Touch was simulated in Chromium.
- A clean machine, a first run after a restart, network drives, and Linux on ARM.
- Screen readers. Labels and focus order were checked, not listened to.
- The live page from other countries or networks: every request came from one place.

## Run it again

```sh
tests/qa/random_repos.py /tmp/r1 1 50
HOME=/tmp/r1/home RIPGIT_NOW=1798718400 tests/qa/oracle.py build/ripgit /tmp/r1/code
tests/qa/regressions.py build/ripgit
tests/qa/hostile.py build/ripgit
tests/qa/visual.sh build/ripgit            # --update accepts the current look as the new baseline
node tests/qa/header.cjs REPORT.html...    # with the reports visual.sh leaves in its folder, or any other
```

`visual.sh` compares a coarse colour grid of each
screenshot, so it notices layout changes and not single pixels. Look at the screenshots after a change.
