# rip launch drafts · 31 December 2026

Hold for release verification and separate publication approval. Replace [link] with the approved public demo URL.

## X · single post

Here lie the projects you were definitely going to finish.

rip turns your local Git repos into a pixel-art graveyard. Even the ones you never pushed.

A moment of silence for the projects whose first and last words were “initial commit”.

[link]

## X · thread

**1/3** How many side projects did you start in 2026? How many made it to a second commit?

rip draws a pixel-art graveyard from the Git repos on your machine. [link]

**2/3** Pick a headstone to read your last commit subject. A project gets one after 90 quiet days, or just 30 if it lasted less than a week.

Yes, sometimes the script was finished.

**3/3** The command is ripgit. It reads local history, including repos you never pushed. No sign-in, API key, telemetry or uploads. Your repos stay put.

Built with Blood, a pre-alpha language.

## Hacker News

**Title**

Show HN: rip – A pixel-art graveyard for your local Git projects, built in Blood

**First comment**

I wanted a year in review that included the projects that never made it to GitHub. Especially the ones that took a whole evening to name and twelve minutes to abandon.

Point ripgit at a projects folder. Blood reads the Git history and writes a self-contained HTML report. You can try the demo with fictional repos before installing anything. The scan and report work offline. The full report can contain paths and commit messages, so keep that file private.

The year comes from your first dated commit. You need at least half the human commits, or at least a quarter if you wrote the root commit. Status is measured today. A collaborator’s commit or a rebase can restart the clock. A project goes quiet for 90 days before it gets a headstone, or 30 days if your first and last commits were less than a week apart.

A small tool that still works can end up buried. Mark it finished with `ripgit mark PATH finished` and scan again. What would help distinguish a finished script from an abandoned one using only local history?

## Recording · 22 seconds, silent

| Time | Picture and action | On-screen copy |
| --- | --- | --- |
| 0–3 s | Open on a single fictional headstone with a matching first and last commit. | One commit. |
| 3–6 s | Cut to a clean terminal. Run `ripgit ~/Developer` against the staged demo folder. | Local Git repos |
| 6–10 s | Cut to the completed report. Hold the full cemetery and year in frame. | Your 2026 side projects |
| 10–15 s | Select that first grave. Hold its actual last message long enough to read. | Last words |
| 15–19 s | Show the default card preview with no identifying details. | No uploads. |
| 19–22 s | Hold the wide scene with the brand and full executable name. | rip · Run ripgit |

Use a fixture with one “initial commit” repo. Cut between steps without implying elapsed scan time. Keep the terminal prompt, file paths and browser chrome free of real identities.

## Launch-day checklist

- [ ] Confirm scope and approval for each public surface. Hold posts for approval.
- [ ] Verify the actual release on clean Linux x86-64 and Apple silicon hosts. Retain the untested Mac warning until a native run succeeds. Check `type -a ripgit` and test the exact install and scan instructions.
- [ ] Reconcile README and site with shipped options, classification thresholds, overrides and report opening steps. Check the first-release notice against the live installer.
- [ ] Test an offline scan and report with fictional repos. Check for network requests, inspect anonymous HTML and review the exported card for names, paths, identities and non-generic commit text.
- [ ] Verify the three existing README images and alt text. Reuse the site recording and check any replacements in `docs/images/` before switching links. Check demo, mobile crop, social preview, release assets and build links.
- [ ] Replace [link], confirm the HN destination is usable without signing in and have the author verify first-person wording. Recheck all commands and character counts.
- [ ] If authorized aggregate figures exist, record a baseline for the [48-hour test](RESEARCH.md). Leave missing data unknown.
