# Shared contract (v1)

Everyone builds against this file. Change it only by PR, and say so in the PR title.

## Name

Brand: **rip**. Command: **`ripgit`**. Never document `rip <dir>` as a command:
`rip` / `rip2` (Homebrew) is an `rm` replacement, so on those machines
`rip ~/Developer` would bury the user's whole folder. No `rip` alias by default.

## Layout

| Path | Owner | What |
|---|---|---|
| `*.blood`, `package.blood`, `tests/`, `bench/`, `.github/`, `install.sh` | Engineering | CLI, all analysis, report writer, release |
| `web/report.html` | Design | Single self-contained file: cemetery + share cards. No network requests at all |
| `web/demo-data.json` | Design | Fictional data in the schema below |
| `site/` | Design / Frontend, copy by Growth | Landing page, reuses the report scene |
| `docs/METHODOLOGY.md` | Product | Classification, statistics, epitaph rules |
| `docs/BLOOD_NOTES.md` | Engineering | Blood experience, bugs, limits |
| `README.md`, `docs/LAUNCH.md` | Growth | Launch copy (drafts only, nothing gets published) |

All numbers are computed in Blood. The page only draws what the JSON says;
it never recomputes statistics or classifications.

## Handoff: how data reaches the page

`web/report.html` contains exactly one line `<script type="application/json" id="rip-data">__RIP_DATA__</script>`.
Blood replaces `__RIP_DATA__`, writing `<`, `>`, `&`, U+2028 and U+2029 as `\uXXXX`.
The page falls back to embedded demo data if the token is still there, inserts strings
with `textContent` only, and carries a CSP that blocks all network access.

## Data schema 1

Times are Unix seconds; `tz_min` is the author's UTC offset. Unknown = `null`, never a guess.

```jsonc
{
  "schema": 1, "tool_version": "0.1.0", "generated_at": 1798675200, "demo": false,
  "anonymous": false,
  "period": { "kind": "year", "year": 2026, "label": "2026" },       // kind: year | all
  "author": { "mode": "auto", "identities": 2 },                       // auto | explicit | all
  "scan": { "ms": 412, "repos_found": 212, "repos_analyzed": 180,
            "skipped": [{ "reason": "no_commits_by_you", "count": 21 }] },
  "rules": { "young_days": 14, "quick_life_days": 7, "quick_silence_days": 30,
             "silence_days": 90, "dormant_days": 30, "resurrection_gap_days": 90 },
  "summary": {
    "started": 147, "abandoned": 103, "dormant": 9, "active": 21, "young": 10, "finished": 4,
    "one_commit": 31, "dead_within_day": 58, "dead_within_week": 77,
    "median_lifespan_s": 2820, "commits_total": 2210, "commits_in_abandoned": 1304,
    "resurrected": 6, "longest_gap_s": 18230400, "after_midnight": 39,
    "peak_hour": 23, "peak_weekday": 6,                                 // weekday 0 = Sunday
    "by_hour": [24 ints], "by_weekday": [7 ints], "deaths_by_month": [12 ints],
    "top_language_abandoned": { "name": "TypeScript", "count": 61 },
    "common_first": { "text": "initial commit", "count": 64, "generic": true },
    "common_last":  { "text": "fix", "count": 12, "generic": true },
    "longest": "p17", "shortest": "p3", "biggest": "p88"               // project ids or null
  },
  "epitaph": { "id": "midnight-architect", "title": "The Midnight Architect",
               "line": "39 projects began after midnight. 34 have since gone quiet." },
  "insights": [ { "id": "after_midnight", "headline": "39", "text": "...", "share_safe": true } ],
  "projects": [ {
    "id": "p1", "name": "my-next-billion-dollar-idea", "path": "~/Developer/...",
    "status": "abandoned",                       // abandoned | dormant | active | young | finished
    "status_source": "rule",                     // rule | manual
    "born": 1773500000, "died": 1773590000, "tz_min": 120,             // your first / last commit; born and lifespan_s
                                                                        // are null for shallow clones (all view only)
    "lifespan_s": 90000, "silent_s": 25000000,
    "commits": 7, "active_days": 2, "contributors": 1,
    "language": "TypeScript", "files": 41, "size_bytes": 180233,
    "lines_added": 4120, "lines_removed": 310,                          // null when not computed
    "first_words": "initial commit", "last_words": "fix auth",
    "resurrections": 0, "longest_gap_s": 3600,
    "has_remote": false, "tags": 0, "shallow": false
  } ]
}
```

`scan.skipped` reasons are listed in `METHODOLOGY.md`, plus those for repositories that can't be read: `corrupt`, `unsupported_format`,
`unsupported_reftable`, `unsupported_pack_index`, `unsupported_multi_pack_index` and `unsupported_name` (a folder name that isn't UTF-8). The page shows an unknown reason as plain words.

With `--anonymous`, Blood replaces names with "Unnamed No. 12", and writes `null` for
`path`, `first_words`, `last_words` before anything reaches the file.

## Classification v1 (summary; `METHODOLOGY.md` has the full rules and wins on conflict)

Silence = now minus the latest sign of life (use `silent_s`; do not derive it from `died`). A project is the user's when they made at least half of its
commits, or its root commit and at least a quarter. The year view covers projects *born* in that year.

1. Manual correction wins. 2. Born under 14 days ago: `young`. 3. Lived under 7 days and silent
30+ days, or silent 90+ days: `abandoned`. 4. Silent 30+ days: `dormant`. 5. Otherwise `active`.

A resurrection is a gap of 90+ days between commits followed by another commit.
Silence is a proxy. Copy says "went quiet", and the method is one click away in the report.

## Privacy

Share cards contain aggregates, languages and an unlabelled miniature of the cemetery. Never
names, paths, identities or commit text, except first/last words whose text is on the
built-in `generic` list ("initial commit", "wip", "fix", ...). Names need an explicit toggle.
Exporting is always a click by the user. No network access in the CLI or the report.
