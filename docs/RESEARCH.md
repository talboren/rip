# The repos you never pushed

Public evidence reviewed 30 December 2026. All counts below are snapshots of indexed pages on that date. Stars measure interest in a repository. They cannot tell us how many people installed it.

## Recommendation

Lead with a single headstone whose first and last commit are the same. Pull back to show the year. Developers who spent 2026 trying a new idea every weekend can recognize the pattern before learning a command. Put local processing beside the install step, where a developer has to decide whether to point an unfamiliar binary at a private folder.

## What travelled

| Public evidence | What it suggests for rip |
| --- | --- |
| [Project Graveyard](https://github.com/riccardomerenda/project-graveyard) scans local folders using commits, README language and file activity, then offers decisions about revival or burial. [GitHubGraveyard](https://github.com/goprocker/GitHubGraveyard) makes a walkable 3D cemetery from GitHub accounts, with larger monuments for stars. Both pages showed zero stars. | Neither local scanning nor cemetery art is unique. Demand for this exact combination is unproven. Show a year of unpushed experiments in a single frame, without asking people to maintain an archive or rank projects by popularity. |
| A [13 December 2023 GitHubUnwrapped submission](https://news.ycombinator.com/item?id=38623317) drew 2 points and 3 comments. The submitter reported finding it through a friend's Twitter share. A [separate animated GitHub recap](https://news.ycombinator.com/item?id=50854266) drew 59 points and 38 comments. Readers described gaps around organization repos and reluctance to share a zero-star card. | A personal result can carry the link between friends. A public profile can miss the work people care about. Show a funny count someone might volunteer, such as one-commit projects. The posts differ in audience and timing, so the scores cannot establish why one did better. |
| [Git Quick Stats](https://github.com/git-quick-stats/git-quick-stats) showed 7.0k stars for convenient access to repository statistics. | Familiar Git questions have an audience. Change the unit from commits in one repo to the lifespan of each project across a folder. Let readers inspect the dates behind the joke. |
| [npkill](https://github.com/voidcosmos/npkill) showed 9.9k stars. It lists bulky dependency folders and lets users remove them. | A visible payoff like recovered disk space may explain interest. A graveyard also sounds destructive. State that rip leaves the repos alone before the command appears. |

## Command risk

Keep **ripgit** for the executable. [deathbyknowledge/ripgit](https://github.com/deathbyknowledge/ripgit) is an exact name match for a Cloudflare Git remote. Its setup uses Wrangler. I found no documented competing executable there. Ordinary searches for the exact spelling with CLI, install, brew, pip, npm and cargo and site searches of Homebrew Formulae, PyPI, npm and crates.io surfaced no established same-command tool. Index coverage is incomplete. Search confusion is real. Use “rip — pixel-art Git graveyard” in titles and link directly to the release.

The severe collision is the short spelling. [Homebrew's rm-improved](https://formulae.brew.sh/formula/rm-improved) installs a [removal utility](https://github.com/nivekuil/rip) that accepts directories. Never shorten the executable or suggest an alias. Before release, check command resolution with `type -a ripgit` on each test host and stop if it points to an unrelated tool.

## Test after an authorized launch

Use only approved aggregate counts if available. In the first 48 hours compare release asset downloads with unique repository visitors over the same window. At 100 or more visitors, fewer than 10 downloads per 100 visitors triggers a review of install friction and platform coverage. Otherwise retain the current install treatment for the next comparison. Below 100 visitors call the result inconclusive. This is a proposed threshold. Repeat downloads, direct links and source builds distort the ratio. It measures trial interest only. Record unavailable counts as unknown. Add no tracking to the report or CLI.
