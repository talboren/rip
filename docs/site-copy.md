# rip landing page

## Page title

rip — A pixel-art graveyard for your side projects

## Social preview

Here lie the projects you were definitely going to finish.

See which of your 2026 side projects went quiet. Turn local Git history into a pixel-art graveyard, including the repos you never pushed.

## Hero

# Here lie the projects you were definitely going to finish.

You started a lot of software this year. Some of it made it to a second commit.

rip scans local Git repos and draws a pixel-art graveyard for the projects that went quiet. Pick a headstone to read your last commit subject.

**See the demo** · **Install rip**

## Demo caption

Fictional repos. Familiar last words.

## What counts as dead?

A project goes in the ground after 90 days without human Git activity. If the time from your first commit to your last was under a week, 30 quiet days will do. Sometimes that means you finished it.

[Read the rules](METHODOLOGY.md)

## Privacy

### Even the embarrassing ones stay here.

The scan and the report run on your machine. No account, API key, telemetry or uploads. The full report can include folder paths and commit messages. Keep it private. Use `--anonymous` to omit project names, paths and commit messages from the report.

## Install

The one-line installer goes live with the first release. It installs to `~/.local/bin`. Add that folder to your PATH.

```sh
curl -fsSL https://raw.githubusercontent.com/talboren/rip/main/install.sh | sh
ripgit ~/Developer
```

Until then, build locally with Blood 0.0.27, Clang 19 and lld 19. From the project root, run

```sh
blood build --release -o build/ripgit
./build/ripgit ~/Developer
```

Replace ~/Developer with your projects folder. The command is **ripgit**. The shorter name belongs to a file removal tool.

[Build instructions](BUILDING.md) · [View on GitHub](https://github.com/talboren/rip)

Linux x86-64 binary tested. Apple silicon binary built, still untested on a Mac.

## Footer

Built with [Blood](https://blood-lang.org), a pre-alpha programming language.
