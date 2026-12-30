![A year of side projects in a pixel-art cemetery](docs/design/report-1440.png)

# rip

**Here lie the projects you were definitely going to finish.**

rip turns your local Git history into a pixel-art graveyard where you can pick a headstone and read your last commit subject, even for projects you never pushed.

## Install

**Available after the first release.** The [installer](install.sh) downloads the latest binary to `~/.local/bin`. Add that directory to your PATH.

```sh
curl -fsSL https://raw.githubusercontent.com/talboren/rip/main/install.sh | sh
```

## Run

```sh
ripgit ~/Developer
```

Replace `~/Developer` with your projects folder. The command is **ripgit**. The shorter `rip` can delete files.

You get a terminal summary and a self-contained HTML report. ripgit tries to open it in your browser and prints the file location.

### Build from source today

From the repository root with Blood 0.0.27, Clang 19 and lld 19, run

```sh
blood build --release -o build/ripgit
./build/ripgit ~/Developer
```

Linux x86-64 has been tested. The Apple silicon binary targets macOS 15 or later. It has been built but has yet to run on a Mac. See [build instructions](docs/BUILDING.md).

[![Recording: ripgit scans a folder, then the cemetery, one inscription and the share card](docs/images/rip.webp)](docs/images/rip.mp4)

## One commit. No sequel.

![A selected headstone with the project’s inscription and last words](docs/design/inscription-1440.png)

An excerpt from ripgit 0.1.0 on Linux using the first nine [fictional repositories](scripts/fixtures.sh), with the test clock set to 31 December 2026 at noon UTC.

```text
$ ripgit code/0* --year 2026 --no-open -o example.html

      ▄▄█████▄▄
    ▄███████████▄      The Weekend Entrepreneur
    ███ R I P ███      6 of 9 projects began on a weekend. Then came Monday.
    ███   4   ███
    ███ 2026  ███      9 started  4 abandoned  5 breathing
    █████████████
  ▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔

  abandoned      4  █████████████████
  dormant        2  ████████
  active         2  ████████
  young          1  ████
```

## What earns a headstone?

A project counts as yours if you wrote at least half the human commits, or at least a quarter and the root commit.

By default you see projects where your first dated commit falls in the current year. Status is measured today, even when you choose a past year.

Silence starts at the latest valid author or committer time on any human commit. A collaborator’s commit or a rebase can restart the clock. Lifespan runs from your first dated commit to your last. A quiet project may simply be finished.

Apply the first matching rule.

| Condition | Result |
| --- | --- |
| You corrected the status | Your choice, including finished |
| First commit less than 14 days ago | Young |
| Silent for at least 90 days | Abandoned |
| Lifespan under 7 days and silent for at least 30 days | Abandoned |
| Silent for at least 30 days | Dormant |
| Anything else | Active |

Finished the job in one commit? Run `ripgit mark ~/Developer/my-script finished`, then scan again. Only you can mark a project finished. Use `clear` to restore the automatic rules.

ripgit searches up to 64 directory levels, skips folders such as `node_modules`, `target` and `dist`, and reports how many directories it couldn’t read. It reads `HEAD`, all local branches and locally stored remote-tracking branches. A shallow clone can hide earlier work. Commit dates can’t tell you how many hours you worked. See the [methodology](docs/METHODOLOGY.md) for ownership, dates, duplicates and edge cases.

## What stays private?

The scan and report work offline. No accounts, keys, telemetry or uploads. Keep the full HTML, JSON and terminal output private. They can include paths, project names and commit subjects. Use `--anonymous` to omit project names, paths and commit messages from HTML or JSON. By default, share cards leave out names and paths and allow only generic commit text. You can choose to show project names. Review the card before sharing it.

![Example landscape share card for fictional projects](docs/design/card-landscape.png)

## Options

| Choose | How |
| --- | --- |
| Folders | Pass one or more paths or omit them for the current directory. Repeat `--exclude 'pattern'` to skip names or paths. Quote wildcards. |
| Period | `--year 2026` or `--all-time` |
| Identity | Defaults to Git configuration. Repeat `--author` with an email or full name, or use `--all-authors` for everyone. |
| Report | `--no-open` skips the browser. `--output FILE` or `-o FILE` selects a destination outside the scanned repos. |
| Data | `--json` writes JSON to stdout or the selected file and skips HTML. Combine with `--anonymous` for less detail. |
| Corrections | `ripgit mark PATH STATUS` accepts `finished`, `active`, `abandoned`, `ignore` or `clear`. Scan again to apply. |
| Reference | `ripgit --help` lists options. `ripgit --version` prints the version. |

### Adjust the thresholds

All values are in days. For example, `ripgit ~/Developer --silence-days 120` changes the usual wait. Short projects still follow their own rule.

| Option and default | Meaning |
| --- | --- |
| `--silence-days 90` | Quiet long enough for a headstone |
| `--quick-life-days 7` | A lifespan shorter than this qualifies for the short-project rule |
| `--quick-silence-days 30` | Quiet days before a short project gets a headstone |
| `--dormant-days 30` | Quiet days before an otherwise active project goes dormant |
| `--young-days 14` | Projects younger than this are too early to judge |
| `--resurrection-gap-days 90` | A return after a gap at least this long counts as a resurrection |

## Speed

On 30 December 2026, `ripgit DIR --all-time --json` took a median **324 ms** for 100 synthetic repositories with 6,460 matching commits. That was nine warm-cache runs after two warm-ups on an eight-thread AMD EPYC-Genoa Linux VM with 16 GB of RAM and ext4, under concurrent load. See [benchmarks and cold-cache conditions](docs/BENCHMARKS.md).

## Built with Blood

[Blood](https://blood-lang.org) is a pre-alpha language. It reads Git history, classifies projects and computes the statistics. The browser draws the cemetery. Read the [Blood development notes](docs/BLOOD_NOTES.md).
