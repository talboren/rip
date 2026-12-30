# Methodology (v1)

How `ripgit` decides what is dead, whose it was, and what to carve on the stone.
Schema and field names: [`CONTRACT.md`](CONTRACT.md). Where the two differ on rules, this file wins.

Two limits shape everything below, including the copy:

- **Git silence is a proxy.** A quiet project may be done, moved, or resting. We say "went quiet".
- **Commit span is not working time.** First to last commit is a "lifespan", never "time spent".

Never claim that a project shipped, earned money, had users, or was AI-generated.

Notation: `now` = `generated_at`. 1 day = 86,400 s. All comparisons are on seconds, `>=` inclusive.

## 1. From commits to a project

**Commits read.** Everything reachable from `HEAD`, `refs/heads/*` and `refs/remotes/*`. Not tags, stash or notes.
Merge commits count. Then, in order:

1. **Date each commit.** Use author time. If it is before 1990-01-01 or more than 1 day after `now`, use
   committer time. If that is also out of range the commit is *undated*: it counts in `commits` and in ownership,
   but in no time statistic. Times up to 1 day ahead of `now` are clamped to `now`.
2. **Drop bots.** Author name or email contains `[bot]`, or the name is `dependabot`, `renovate` or `github-actions`.
3. **Collapse copies.** Commits with equal (author time, lowercased author email, subject) are one commit. This handles
   rebases, cherry-picks and stale remote branches. (Test fixtures: give commits distinct times or subjects.)
4. **Order** by date; ties keep parent before child, then smaller commit id first.

**Project fields** (*yours* = commits matching section 3):

| Field | Definition |
|---|---|
| `born`, `died` | First and last of *your* dated commits. `died` is just "last commit" when the project is not abandoned |
| `lifespan_s` | `died - born`. A single commit is `0` |
| `silent_s` | `now` minus the latest *sign of life*: the latest valid author **or** committer time of **any** human commit |
| `commits` | Number of your commits |
| `active_days` | Distinct local dates among your dated commits |
| `contributors` | Distinct human author emails, all of yours counting as one |
| `tz_min` | UTC offset of your first dated commit. Used for `born` and `died` dates |
| `first_words`, `last_words` | Subject of your first and last dated commit |
| `longest_gap_s` | Largest gap between two consecutive dated commits of yours. `null` below 2 such commits |
| `resurrections` | Number of those gaps `>=` 90 days |
| `language` | Language with most bytes in the `HEAD` tree, by a built-in extension table. Skip `node_modules`, `vendor`, `dist`, `build`, `target`, lockfiles, Markdown, text, JSON, YAML, TOML, XML, CSV, SVG. Ties: name A to Z. None: `null` |

`silent_s` is deliberately generous: a rebase, or a friend still committing, keeps a project out of the ground.
So `now - died` can exceed `silent_s`. The page must use `silent_s`, never derive it.

**One project, several folders**

- Linked worktrees are the same repo: count once. Submodules are skipped (`submodule`).
- Two repos are clones of one project if they have the same normalised `origin` URL (drop scheme, credentials, `.git`,
  trailing `/`; lowercase the host; `git@host:a/b` = `host/a/b`), **or** the same root commit and one's `HEAD` is contained in the other.
  Same root but diverged history and different origins means two projects from one template: keep both.
- Pool the clones' commits, then apply the steps above. Name, path and tree come from the clone with most of your commits,
  then the latest commit, then path in byte order. Each extra clone adds 1 to `duplicate_clone`.

**Shallow clones.** The beginning is missing, so `born`, `lifespan_s`, `longest_gap_s` and `first_words` are `null`,
and `resurrections` is `0`. If a full clone is in the same group, use the pooled history and ignore the shallowness.

**`scan.skipped` reasons:** `unreadable`, `empty`, `submodule`, `duplicate_clone`, `excluded`, `no_commits_by_you`,
`not_yours`, `bad_dates` (no dated commit of yours), `shallow_history` (year view only: birth year unknown).
One reason per repo. `repos_found = repos_analyzed + sum(skipped.count)`. Projects born outside the chosen year are analysed, not skipped.

## 2. Classification

First match wins.

| # | Condition | `status` |
|---|---|---|
| 1 | Manual correction exists | as set; `status_source: "manual"` |
| 2 | `now - born < 14 d` | `young` |
| 3 | `lifespan_s < 7 d` and `silent_s >= 30 d` | `abandoned` |
| 4 | `silent_s >= 90 d` | `abandoned` |
| 5 | `silent_s >= 30 d` | `dormant` |
| 6 | otherwise | `active` |

With `born: null`, rules 2 and 3 cannot match. `finished` is **only ever manual**: tags, remotes and releases prove nothing.

**Year view** (`period.kind = "year"`): projects whose `born` falls in that year, in `tz_min` local time.
Status is always as of `now`, also for past years. **All view:** every project of yours, including `born: null`.

An old project that went quiet this year is not in the year view. It appears only in the `older_deaths` insight.

**Recent months are undercounted.** Nothing can be abandoned until 30 days after its last commit, and most need 90.
On 31 December, October to December are incomplete. The page marks months overlapping the last 90 days
"too soon to tell" and no copy may call them quiet or safe.

### Worked examples

`now` = 2026-12-31 12:00 UTC. Commits at 12:00 UTC, by you, in 2026, unless stated.

| # | Case | Commits | Lifespan | Silent | Status | 2026 view |
|---|---|---|---|---|---|---|
| 1 | Single commit | 1 Mar | 0 | 305 d | `abandoned` | yes |
| 2 | Single, exactly 30 d | 1 Dec | 0 | 30 d | `abandoned` | yes |
| 3 | Single, 26 d | 5 Dec | 0 | 26 d | `active` | yes |
| 4 | Born 13 d ago | 18 Dec | 0 | 13 d | `young` | yes |
| 5 | Born exactly 14 d ago | 17 Dec | 0 | 14 d | `active` | yes |
| 6 | Lived 6 d | 1 Nov, 7 Nov | 6 d | 54 d | `abandoned` | yes |
| 7 | Lived exactly 7 d | 1 Nov, 8 Nov | 7 d | 53 d | `dormant` | yes |
| 8 | Silent 89 d | 10 Jan, then weekly, last 3 Oct | 266 d | 89 d | `dormant` | yes |
| 9 | Silent exactly 90 d | 10 Jan, then weekly, last 2 Oct | 265 d | 90 d | `abandoned` | yes |
| 10 | Resurrected, died again | 5 Jan, 7 Jan, 1 Jul | 177 d | 183 d | `abandoned`, 1 resurrection, gap 175 d | yes |
| 11 | Resurrected, breathing | 5 Jan, 7 Jan, 10 Dec | 339 d | 21 d | `active`, 1 resurrection, gap 337 d | yes |
| 12 | Old, died this year | 1 May 2024, then monthly, last 1 Feb 2026 | 641 d | 333 d | `abandoned` | no, `older_deaths` |
| 13 | Rebased lately | authored 1 and 2 Mar, both committed 20 Dec | 1 d | 11 d | `active`, `died` 2 Mar | yes |
| 14 | 1970 author date | authored 1970, committed 4 Apr | 0 | 271 d | `abandoned`, `born` 4 Apr | yes |
| 15 | Future dates only | authored and committed Jun 2027 | | | skipped, `bad_dates` | no |
| 16 | Shallow clone | visible: 1 Apr | `null` | 274 d | `abandoned`, `born: null` | no, `shallow_history` |
| 17 | Two clones | A: 1 Feb; B: 1 Feb, 15 Dec | 317 d | 16 d | one project, `active`, 1 resurrection, gap 317 d | yes |
| 18 | Friend carried on | yours 1 Mar, 1 Apr; theirs 20 Dec | 31 d | 11 d | `active`, `died` 1 Apr | yes |
| 19 | New Year, UTC+2 | 1 Jan 00:30 local (31 Dec 22:30 UTC) | 0 | 364 d | `abandoned` | yes |
| 20 | Marked finished | 1 Mar, manual `finished` | 0 | 305 d | `finished`, `manual` | yes |

## 3. Whose project is it

**Who you are** (`author.mode = "auto"`). A commit is yours if its author:

- has an email (case-insensitive) equal to the global `user.email`, or to any scanned repo's own `user.email`; or
- has the GitHub noreply address of the same login (`login@` or `123+login@users.noreply.github.com`) as a configured noreply email or `github.user`; or
- has a name equal to a configured `user.name` (trimmed, case-insensitive), if that name has 5+ characters and is not
  `admin`, `developer`, `ubuntu`, `unknown`, `your name` or `test user`.

One pass only: names found on matched commits do not add more names. `Co-authored-by` is ignored.
`explicit` uses only the emails or names given. `all` treats every human as you and labels the report "everyone".
`author.identities` = distinct matched emails. Never write the emails themselves to the file.

**Which projects are yours.** Let `share` = your commits / all human commits. The project is yours if

- `share >= 50%`, or
- you wrote its root commit **and** `share >= 25%`.

The root is where first parents lead from `HEAD`, so merged-in libraries don't count. A shallow clone has no known root, so it needs 50%.
No commits by you: `no_commits_by_you`. Some, but under the bar: `not_yours`.

| Repo | Result |
|---|---|
| Cloned open source, 0 commits by you | `no_commits_by_you` |
| Fork with 3 of 900 commits yours | `not_yours` |
| Employer repo you scaffolded, now 40 of 5,000 | `not_yours` |
| Side project with a friend, your root, 45 of 100 | yours |
| Starter template, their root, 30 of 50 yours | yours; `born` is your first commit, not theirs |
| Employer repo you wrote alone | yours. Git cannot tell. Offer path exclusion |

The report always states how many repos were left out and why.

## 4. `summary`

**P** = your projects in the period. **A** = those in P with status `abandoned`.
"Local" for a commit means that commit's own UTC offset; for a project, `tz_min`.

| Field | Unit | Formula |
|---|---|---|
| `started` | projects | \|P\|. Always equals `abandoned + dormant + active + young + finished` |
| `abandoned`, `dormant`, `active`, `young`, `finished` | projects | P by `status` |
| `one_commit` | projects | A with `commits = 1` |
| `dead_within_day` | projects | A with `lifespan_s < 86400`. Includes `one_commit` |
| `dead_within_week` | projects | A with `lifespan_s < 604800`. Includes `dead_within_day` |
| `median_lifespan_s` | seconds | Median of non-null `lifespan_s` in A. Even count: mean of the middle two, rounded down. None: `null` |
| `commits_total` | commits | Sum of `commits` over P |
| `commits_in_abandoned` | commits | Sum of `commits` over A |
| `resurrected` | projects | P with `resurrections >= 1`, whatever the status |
| `longest_gap_s` | seconds | Max `longest_gap_s` over P. None: `null` |
| `after_midnight` | projects | P with `born` at local 00:00 to 04:59 |
| `by_hour`, `by_weekday` | commits | Your dated commits in P by local hour (0 to 23) and weekday (0 = Sunday) |
| `peak_hour`, `peak_weekday` | index | Largest bucket; tie: lowest index. All zero: `null` |
| `deaths_by_month` | projects | A by local month of `died`, January first. Sums to `abandoned` |
| `top_language_abandoned` | projects | Most frequent non-null `language` in A. Tie: more commits across those projects, then name A to Z. None: `null` |
| `common_first` | projects | Most frequent normalised `first_words` over P |
| `common_last` | projects | Most frequent normalised `last_words` over A |
| `longest` | id | A, largest `lifespan_s` |
| `shortest` | id | A with `commits >= 2`, smallest `lifespan_s` |
| `biggest` | id | A, most `commits`, then most `files`. Label it "most commits" |

- **Commit text** is normalised by trimming, collapsing whitespace, lowercasing ASCII and removing trailing `.`, `!` and `…`.
  Empty results are ignored. `count` must be 2 or more, otherwise the whole object is `null`. Tie: generic first, then byte order.
- **Project ties** in `longest`, `shortest`, `biggest`: earlier `born` (`null` last), then path in byte order. No candidate: `null`.
- **Ids** `p1`, `p2`, ... are assigned over P in that same order.
- `commits_total` covers commits *in these projects*, at any date. Never label it "your commits this year".
- Hours come from the clock recorded in the commit. Containers often record UTC.

**Formatting in copy.** Thousands separator `1,304`. Durations round down: under 60 s "under a minute"; under 90 min in minutes;
under 48 h in hours; under 60 d in days; under 730 d in months (30.44 d); then years (365 d) with one decimal. Use singular nouns and verbs when the number is 1 ("1 project has").
A median of `0` reads "a single commit".

## 5. Insights

Emit in this order, omitting any below its minimum and the one already used as the epitaph (section 6). Everything is over P and A as above.
`{n}` is the headline unless stated. `{period}` is "in 2026" or, in the all view, "on record".

| # | `id` | Formula | Show if | `text` | `share_safe` |
|---|---|---|---|---|---|
| 1 | `rebound` | n = A having another project in P with `0 < other.born - died <= 1 d` | n >= 3 | "{n} projects went quiet within a day of you starting another. You were not single for long." | true |
| 2 | `last_words` | `common_last` | count >= 3 | "{n} abandoned projects ended with the commit \"{text}\"." If text starts with `fix`, add " History does not record whether it did." | = `generic` |
| 3 | `second_week` | E = P with `born` at least 90 d ago; n = E with `lifespan_s >= 7 d`; headline "{n} of {E}" | E >= 5 and n < E | "{n} of {E} projects saw a commit after their first week. The rest had a very good weekend." | true |
| 4 | `january` | Year view. J = P born 1 to 14 January; n = J in A with `died` before 1 February | n >= 2 | "{J} projects began in the first two weeks of January. {n} never saw February." | true |
| 5 | `final_words` | n = A whose `last_words` contain the whole word final, finally, done, finished or complete | n >= 2 | "{n} abandoned projects have \"final\", \"done\" or similar in their last commit. In a way, they were right." | true |
| 6 | `one_commit` | `one_commit` | n >= 2 | "{n} abandoned projects have exactly one commit. No notes." | true |
| 7 | `long_gap` | Project in P with the largest `longest_gap_s`; k = your commits after that gap; headline = the gap | gap >= 90 d | "You returned to a project after {gap} of silence and made {k} more commits." If k <= 3, add " It was good to catch up." | true |
| 8 | `after_midnight` | `after_midnight`; q = those in A | n >= 3 | "{n} projects began between midnight and 5 am. {q} have since gone quiet." | true |
| 9 | `weekend_only` | W = P born on a local Saturday or Sunday; n = W in A with no commit of yours on a weekday | n >= 3 | "{W} projects began on a weekend. {n} never met a Monday to Friday." | true |
| 10 | `readme_only` | n = A whose `HEAD` tree is non-empty and holds only README*, LICENSE*, `.gitignore`, `.gitattributes`, with at least one README | n >= 2 | "{n} abandoned projects contain a README and nothing to read about." | true |
| 11 | `language` | `top_language_abandoned`; L = A with a language | n >= 3 | "{n} of {L} abandoned projects were mostly {language}. The language is not a suspect." | true |
| 12 | `older_deaths` | Year view. Your projects born before the year, `abandoned`, `died` in the year | n >= 1 | "{n} older projects also went quiet {period}. They are not in the numbers above." | true |

Insight text never contains a project name, path or exact date. `last_words` may quote your own commit, which is why it is only shareable when generic. Cards may use only `share_safe: true`; prefer the first three.

## 6. Epitaphs

Exactly one per report. Check from the top; first match wins. Percentages are exact ratios, not rounded ones.
N = `started`, A = `abandoned`. Rules 4 to 16 therefore always have N >= 5.

| # | `id` | Title | Trigger | `line` |
|---|---|---|---|---|
| 1 | `empty-plot` | The Empty Plot | N = 0 | "No new projects {period}. Either you rested, or Git was not told." |
| 2 | `one-true-repo` | One True Repo | N = 1 | See below |
| 3 | `family-plot` | The Small Family Plot | N = 2 to 4 | See below |
| 4 | `suspected-finisher` | The Suspected Finisher | `finished` >= 3 and >= 25% of N | "You marked {finished} of {N} projects as finished. We have only your word for it." |
| 5 | `groundskeeper` | The Groundskeeper | A = 0 | "{N} projects started, none abandoned. A cemetery with nothing but lawn." |
| 6 | `resurrection-specialist` | The Resurrection Specialist | `resurrected` >= 3 and >= 15% of N | "{resurrected} projects came back after 90 days or more of silence. {q} have gone quiet again." |
| 7 | `initial-commit-specialist` | The Initial Commit Specialist | `one_commit` >= 5 and >= 40% of A | "{one_commit} of {A} abandoned projects never reached a second commit. The first ones were excellent." |
| 8 | `readme-writer` | Professional README Writer | r >= 10 and >= 15% of `commits_total` | "{r} of {commits_total} commits mention the README. The documentation is survived by its author." |
| 9 | `midnight-architect` | The Midnight Architect | `after_midnight` >= 5 and >= 25% of N | "{after_midnight} projects began after midnight. {q} have since gone quiet." |
| 10 | `weekend-entrepreneur` | The Weekend Entrepreneur | w >= 5 and >= 55% of N | "{w} of {N} projects began on a weekend. Then came Monday." |
| 11 | `january-optimist` | The January Optimist | Year view; J >= 3 and >= 25% of N | "{J} of {N} projects began in the first two weeks of January. The year had other ideas." |
| 12 | `famous-last-fixer` | The Famous Last Fixer | f >= 5 and >= 25% of A | "{f} abandoned projects ended on a fix. History does not record whether it worked." |
| 13 | `fast-mover` | The Fast Mover | `rebound` n >= 5 and >= 40% of A | "{n} projects went quiet within a day of the next one starting. A brief period of mourning." |
| 14 | `long-goodbye` | The Long Goodbye | A >= 5 and `median_lifespan_s` >= 60 d | "Your abandoned projects lasted a median of {median}. You gave them every chance." |
| 15 | `serial-founder` | Serial Founder, Serial Abandoner | N >= 20 and A >= 50% of N | "{N} projects started, {A} abandoned. The founding is going very well." |
| 16 | `eternal-optimist` | The Eternal Optimist | Fallback | "{N} projects started, {A} gone quiet. The next one is different." |

- `q`: projects in the same row's count with status `abandoned`. If q = 0, drop that sentence.
- `r`: your commits in P whose subject contains `readme`, any case. `w`: P born on a local Saturday or Sunday.
- `J` as in insight 4. `f`: A whose normalised `last_words` start with the whole word `fix`, `fixes` or `fixed`.
- Suppress the insight that repeats the epitaph: `resurrection-specialist` hides `long_gap`, `initial-commit-specialist` hides `one_commit`,
  `midnight-architect` hides `after_midnight`, `weekend-entrepreneur` hides `weekend_only`, `january-optimist` hides `january`,
  `famous-last-fixer` hides `last_words`, `fast-mover` hides `rebound`.

**N = 1**, by status:

| Status | `line` |
|---|---|
| `abandoned`, 1 commit | "One project, one commit. It said what it came to say." |
| `abandoned` | "One project, {commits} commits, then quiet. At least it had your full attention." |
| `dormant` | "One project, currently resting. We would not want to wake it." |
| `active` | "One project, {commits} commits, still breathing. This is a graveyard. Please behave." |
| `young` | "One project, under two weeks old. We will not be measuring it for a stone." |
| `finished` | "One project, and you marked it finished. We have nothing to add." |

**N = 2 to 4**, first match:

| Condition | `line` |
|---|---|
| All `young` | "{N} projects, all under two weeks old. Far too early for flowers." |
| A = 0 | "{N} projects, none abandoned. We dug for nothing." |
| A = N | "{N} projects, all quiet now. A small service, close friends only." |
| otherwise | "{N} projects, {A} gone quiet. A tasteful amount." |

"Abandoned" always links to this footnote: *"Abandoned means no commits for 90 days, or for 30 if it lived under a week.
Git can only see silence. If a project is finished, mark it, and accept our apologies."*

## 7. Commit text allowlist and sharing

`generic: true` only on an **exact** match of the normalised text (section 4) with this list:

```text
initial commit, first commit, init, initial, initial version, initial import, start, begin, setup, project setup,
initial commit from create next app, initialize project using create react app,
wip, work in progress, fix, fixes, fixed, fix bug, fix bugs, bug fix, bugfix, bug fixes, hotfix, fix typo, typo, typos,
fix build, fix tests, fix test, fix ci, fix lint, fix it, small fix, small fixes, minor fix, minor fixes, quick fix,
update, updates, updated, update readme, update readme.md, readme, readme.md, add readme, add readme.md, create readme.md,
change, changes, minor changes, small changes, more changes, more, stuff, misc, tweak, tweaks, cleanup, clean up,
refactor, refactoring, test, tests, testing, add tests, lint, format, formatting, style, styling, docs, update docs,
temp, tmp, asdf, foo, save, checkpoint, backup, commit, final, final commit, done, finished, last commit,
it works, works, working, almost done, deploy, bump version, update dependencies, add license, add gitignore, update gitignore
```

No substring or prefix matches: "fix acme login" is not generic. `Merge branch ...` is never generic, because it names branches.

**Share cards**

1. Allowed: the epitaph, counts, durations, hours and weekdays, languages from the built-in table, `share_safe` insights, generic first or last words, and the unlabelled miniature.
2. Never: names, paths, emails, author names, remotes, branch names, file names, non-generic commit text, or the dates and sizes of a single project.
   If `common_first` or `common_last` is not generic, omit that element. Do not replace it with a hint.
3. Project names need a toggle, off by default and off again for every export. When on, say: "Project names will be visible in this image."
4. The preview is exactly what is exported. Export needs a click. Never auto-copy, auto-open a social site, or put data in a URL.
5. The report file is **not** a share card: it contains names, paths and commit messages. Say so by the export button: "Share the card, not this file."
6. Strip image metadata. File name `rip-2026.png` (or `rip-all.png`), with no user or machine name.

**`--anonymous`** also covers derived text: compute `common_first` and `common_last` from generic messages only, and number the names
in id order. Exact dates and sizes remain, so someone who knows a public repo could still recognise it. Call it "names removed", not "untraceable".

## 8. From someone's screenshot to yours

| Step | They need | We show |
|---|---|---|
| 1. See a card | The joke in one glance | Title, one line, one big number, tagline, and "made with rip" |
| 2. Reach the landing page | "What is this, is it safe?" | Same scene, the install command, "Runs locally. Uploads nothing." |
| 3. Run it | A result without setup | `ripgit` plus one folder. Progress with counts. No questions on the way |
| 4. Terminal result | A first laugh, a next step | Epitaph, three numbers, what was left out, path of the report |
| 5. Open the report | To recognise their own projects | Cemetery, epitaph, details on click, method one click away |
| 6. Object | "That one is finished!" | Mark finished or still alive, with the exact `ripgit` command to re-run. Numbers change only after re-running |
| 7. Share | To trust the picture | Card preview, "No project names, paths or messages", then Save image |

Suggested caption, copied only on click: "{N} projects started. {A} abandoned. Here lie the projects I was definitely going to finish."
With N < 5 or A = 0, use the epitaph line instead.

**Empty states.** Exact flag names are Engineering's; substitute the real ones.

| State | Copy | Next step |
|---|---|---|
| No repos in the folder | "No Git repositories here. Nothing buried, nothing to dig up." | Try the folder where you keep code |
| No Git identity configured | "Git does not know who you are, so neither do we." | List the 5 most common root-commit authors in the terminal only, with the author option to copy |
| Repos, no commits by you | "{n} repositories, none with a commit by {email}." (terminal only) | Pass another email; Git may know you by an older one |
| Commits, but none of the projects are yours | "{n} repositories, all mostly other people's work." | Explain the 50% / 25% rule |
| Nothing born this year, older projects exist | Epitaph 1, plus "{m} older projects are waiting." | Offer the all view |
| Everything still alive | Epitaph 5, or its N < 5 line | Show the lawn. The card is still shareable |
| Everything `young` | N < 5 line, or epitaph 5 | "Come back in a month." |
| Some repos unreadable | Normal result plus "{n} could not be read." | List them in the terminal |

With N = 0 the report still opens, with an empty lawn and the epitaph. Hide the charts, superlatives and miniature. Never render `null`, `NaN`, or 0%.
Hide the hour and weekday charts below 10 commits, and the median below 3 abandoned projects.
