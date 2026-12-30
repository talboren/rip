![A moonlit pixel-art graveyard. The sign reads: The Midnight Architect, 107 projects started, 83 went quiet.](docs/images/graveyard.png)

# rip

**Here lie the projects you were definitely going to finish.**

rip scans local Git repos, including the ones you never pushed. The planned year-end report draws a pixel-art graveyard for the projects that went quiet. Each headstone tells you when you started, how long you lasted and what you wrote in the last commit.

**Prototype** — Today's scanner prints a text summary. The graveyard, filters and share cards below describe the [v1 design](docs/CONTRACT.md). Your repos stay where they are.

[![Recording: ripgit scans a folder, then the cemetery, one inscription and the share card](docs/images/rip.webp)](docs/images/rip.mp4)

The projects in every picture are fictional. The command, its output and the scan time are real.

## Install from source

With [Blood](https://blood-lang.org) 0.0.27, Clang 19 and lld 19 installed, run these commands from the repository root in Bash. Choose an unused install path if you already have a command called `ripgit`.

```sh
blood build --release -o build/ripgit &&
mkdir -p "$HOME/.local/bin" &&
install -m 755 build/ripgit "$HOME/.local/bin/ripgit"
```

**Use the full command name `ripgit`.** The shorter name can invoke a file removal tool.

```sh
"$HOME/.local/bin/ripgit" ~/Developer
```

Replace `~/Developer` with your projects folder. If `~/.local/bin` is on your PATH, you can use `ripgit ~/Developer`.

Linux x86-64 has run. The Apple silicon binary has been built but **has yet to run on a Mac**. The install sequence above still needs a clean-machine test.

## Privacy

The scan runs locally. No account, API key, telemetry or uploads. Terminal output can include paths and commit messages. Review it before sharing a screenshot.

The planned HTML report also runs offline. Keep the full file private. The default share card omits names, paths and identities, but may show common commit phrases such as “fix”. Check the preview before exporting.

![A share card: 83 of 107 projects went quiet, median life 48 minutes](docs/images/card.png)

## Which projects get a headstone?

The v1 rules count a repo as yours if you made its root commit or at least half its commits. The 2026 view covers projects whose first commit was in 2026. Silence starts at the most recent commit. Lifespan runs from first commit to last.

Apply the first matching rule.

| Condition | Result |
| --- | --- |
| You corrected the status | Your choice, including finished |
| First commit less than 14 days ago | Young |
| Silent for at least 90 days | Abandoned |
| Lifespan under 7 days and silent for at least 30 days | Abandoned |
| Silent for at least 30 days | Dormant |
| Anything else | Active |

A single commit followed by a quiet month earns a headstone. That might also describe a perfectly good shell script. Git can tell when you stopped committing. It can't tell why.

A commit after a gap of at least 90 days counts as a resurrection.

![A wooden cross and its inscription: hackathon-pivot, one commit, last words “initial commit”](docs/images/headstone.png)

## Options

- **Now** — Pass one or more folder paths to scan.
- **Planned** — Choose a year or all years. Use `--anonymous` to replace project names and leave paths and first and last commit messages out of the report file. The prototype does not provide this protection.

## Limits

Only local history counts. The prototype walks from HEAD, so other branches and missing history in shallow clones can change the picture. It searches eight directory levels including the starting folder and skips dependency, build and cache folders such as `node_modules`, `target` and `dist`. It can miss unreadable directories. A folder without a Git repo leaves no trace.

## Building

For a native build, run `blood build --release -o build/ripgit`. See [Building](docs/BUILDING.md) for static Linux and macOS cross-compilation.

## Built with Blood

[Blood](https://blood-lang.org) is a pre-alpha programming language. The scanner uses its Git library to read local history. In the v1 design, Blood computes the statistics and the browser draws the cemetery.
