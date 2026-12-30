# rip landing page

## Page title

rip — A pixel-art graveyard for your side projects

## Social preview

Here lie the projects you were definitely going to finish.

See which of your 2026 side projects went quiet. Turn local Git history into a pixel-art graveyard, including the repos you never pushed.

## Hero

# Here lie the projects you were definitely going to finish.

You started a lot of software this year. Some of it made it to a second commit.

rip scans local Git repos and draws a pixel-art graveyard for the projects that went quiet. Pick a headstone to read the last commit.

**See the demo** · **Install rip**

## Demo caption

Fictional repos. Familiar last words.

## What counts as dead?

A project goes in the ground after 90 days without a commit. If the time from first commit to last was under a week, 30 quiet days will do. Sometimes that means you finished it.

**Read the rules** (docs/CONTRACT.md)

## Privacy

### Even the embarrassing ones stay here.

The scan and the report run on your machine. No account, API key, telemetry or uploads. The full report can include folder paths and commit messages. Keep it private.

## Install

Build locally with Blood 0.0.27, Clang 19 and lld 19. From the project root, run

```sh
blood build --release -o build/ripgit
./build/ripgit ~/Developer
```

Replace ~/Developer with your projects folder. The command is **ripgit**. The shorter name belongs to a file removal tool.

**Build instructions** · **View on GitHub**

Linux x86-64 binary tested. Apple silicon binary built, still untested on a Mac.

## Footer

Built with [Blood](https://blood-lang.org), a pre-alpha programming language.

---

Editor only — omit this note from the page. These are launch drafts. Verify scan syntax, interaction and rules against the release. Link the demo to the fictional scene, install to the section above and build instructions to docs/BUILDING.md. Switch to a verified binary install when available. Keep repository links private until authorized.
