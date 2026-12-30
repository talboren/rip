// Generates web/demo-data.json. Commits are simulated, then every number is derived from them.
import { writeFileSync } from 'node:fs';
const NOW = 1798675200, TZ = 120, D = 86400, Y0 = Date.UTC(2026, 0, 1) / 1000 - TZ * 60;
let s = 20260313; const R = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const L = { ts: 'TypeScript', js: 'JavaScript', py: 'Python', rs: 'Rust', go: 'Go', sw: 'Swift', rb: 'Ruby', c: 'C', cpp: 'C++', sh: 'Shell', html: 'HTML', lua: 'Lua', ex: 'Elixir', kt: 'Kotlin', zig: 'Zig', hs: 'Haskell', '-': null };
// name | language | status | month born | lifespan | commits | first words | last words | flags
// flags: m = started after midnight, r = remote, t = tag, g<days> = longest gap, c = second contributor
const T = `
todo-app-but-calm|ts|x|1|0|1|initial commit||m
todo-app-but-calm-2|ts|x|1|48m|3|initial commit|remove calm|m
my-next-billion-dollar-idea|ts|x|3|25h|7|initial commit|fix auth|m
uber-for-houseplants|ts|x|2|3d|19|initial commit|plants do not need rides|r
second-brain|ts|x|1|11d|34|initial commit|migrate notes to new notes app|
third-brain|rs|x|2|38m|5|this time in rust|fight borrow checker, lose|m
is-it-friday|js|x|2|21m|3|initial commit|it is not|r
startup-name-generator|py|x|1|39m|9|initial commit|add "ly" to everything|m
rust-rewrite-of-my-blog|rs|x|4|38d|61|initial commit|still no posts|r
blog-v4|ts|x|3|2d|14|initial commit|change font|
blog-v5|ts|x|5|6h|8|initial commit|change font back|m
blog-v6-final|ts|x|8|0|1|new beginnings||m
ai-wrapper|py|x|1|41m|4|initial commit|api key was load bearing|m
ai-wrapper-wrapper|py|x|2|35m|2|initial commit|wip|m
agent-that-replies-to-mom|py|x|5|4d|22|initial commit|mom noticed|m
smart-toaster|c|x|3|9d|17|blink led|toast is a hard problem|
sourdough-tracker|sw|x|1|13d|26|initial commit|the starter died too|
habit-tracker|sw|x|1|2d|11|day one|day two|
habit-tracker-streaks|sw|x|1|0|1|day one||
learn-haskell|hs|x|2|47m|4|initial commit|what is a monad|m
learn-haskell-again|hs|x|7|40m|2|initial commit|oh no|m
dotfiles-but-perfect|sh|x|2|74d|88|initial commit|break shell on all machines|r
note-taking-app|ts|x|2|16d|41|initial commit|taking notes about the note app|
kubernetes-for-my-lamp|go|x|4|5d|31|initial commit|lamp is in crashloopbackoff|m
minecraft-in-excel|py|x|6|7h|12|initial commit|row 1048576|m
roommate-chore-dao|ts|x|2|2d|9|initial commit|roommate moved out|c
gym-buddy|kt|x|1|4d|13|initial commit|skip leg day endpoint|
chess-engine|rs|x|5|52d|97|initial commit|loses to nephew|r
chess-engine-nn|py|x|7|1d|6|initial commit|loses to nephew faster|m
crypto-tax-thing|py|x|3|28m|3|initial commit|there is nothing to tax|
meal-planner|ts|x|4|6d|18|initial commit|it is always pasta|
just-one-css-trick|html|x|4|12m|2|initial commit|center div|
portfolio-3d|js|x|6|8d|37|initial commit|laptop fan disagrees|m
portfolio-plain-html|html|x|6|33m|4|initial commit|this is better actually|r
regex-dating|js|x|2|44m|3|initial commit|no match|m
linux-from-scratch-notes|sh|x|9|10h|7|initial commit|reinstalled mac|m
vim-config-journey|lua|x|3|66d|72|initial commit|works, do not touch|r
vim-config-journey-2|lua|x|6|31m|15|touched it|revert everything|m
pomodoro-timer|js|x|1|18m|2|initial commit|break time|
pomodoro-timer-2|js|x|4|0|1|initial commit||
screenshot-to-prod|ts|x|5|22h|16|initial commit|it went to prod|m
email-client-for-one|ts|x|3|31d|58|initial commit|reply to nobody|
wordle-but-harder|js|x|2|36m|6|initial commit|word is always "xylyl"|m
wordle-but-easier|js|x|2|25m|2|initial commit|word is always "a"|m
music-visualizer|js|x|5|2d|13|initial commit|headphones only|m
ascii-aquarium|go|x|7|12d|29|initial commit|goldfish leaks memory|r
fridge-inventory|py|x|8|0|1|one yogurt||
split-the-bill|kt|x|7|5d|15|initial commit|friends use a calculator|c
game-of-life-sim|rs|x|3|43m|5|initial commit|everything died|m
os-in-a-weekend|zig|x|4|2d|21|boot|it was not a weekend|m
compiler-for-fun|zig|x|7|19d|44|hello lexer|fun has ended|r
self-hosted-everything|sh|x|3|24d|39|initial commit|host nothing|
weather-cli|go|x|5|26m|5|initial commit|open window instead|
standup-bot|py|x|9|29m|8|initial commit|no blockers|
excuse-generator|js|x|6|9m|2|initial commit|will finish later|m
discord-bot-for-3-people|js|x|4|45d|53|initial commit|2 people|c
recipe-scaler|rb|x|5|0|1|initial commit||
tab-hoarder|ts|x|8|3d|12|initial commit|closed the wrong tab|m
tiny-crm|rb|x|1|15d|30|initial commit|customer count: mom|
cat-door-computer-vision|py|x|8|6d|27|initial commit|cat refuses testing|r
real-time-collab-shopping-list|ex|x|6|21d|46|initial commit|buy milk (conflict)|
monorepo-of-abandoned-repos|ts|x|9|0|1|initial commit||m
super-secret-saas|ts|x|3|0|1|initial commit||m
new-folder|-|x|2|0|1|initial commit||
new-folder-2|-|x|2|0|1|initial commit||m
test|js|x|1|0|1|test||
test2|js|x|4|0|1|test||
asdf|js|x|6|0|1|asdf||m
untitled-game|lua|x|5|0|1|initial commit||m
untitled-game-engine|cpp|x|5|90d|64|initial commit|add engine, remove game|m
sketchbook-api|go|x|9|0|1|initial commit||
hackathon-winner|ts|x|10|31h|42|initial commit|we did not win|mc
hackathon-pivot|ts|x|10|0|1|initial commit||m
advent-of-code-day-1|py|x|11|30m|2|day 1|fix|
wedding-website|html|x|2|0|1|she said yes||
ergonomic-keyboard-firmware|c|x|4|0|1|initial commit||m
raytracer|cpp|x|8|45m|9|initial commit|one sphere, 40 minutes|m
language-learning-app|sw|x|9|3d|10|hola|adios|
haunted-mansion-smart-home|py|x|6|0|1|initial commit||m
time-tracker|ts|x|9|14m|3|initial commit|no time for this|
perfect-date-picker|ts|x|3|163d|112|initial commit|timezones won|mrg97
lost-and-found|rb|x|1|205d|38|initial commit|found it, lost interest|g128
one-more-framework|ts|x|10|2d|24|initial commit|now there are n + 1|m
map-of-every-bench|ts|d|6|140d|83|initial commit|bench 412 needs a photo|r
synth-in-the-browser|js|d|8|74d|57|initial commit|oscillator drifts, so do i|m
bird-call-id|py|d|9|46d|35|initial commit|it is always a pigeon|
tiny-postgres-gui|rs|d|7|101d|126|initial commit|wip|mr
family-tree|ex|d|10|25d|20|initial commit|ask aunt vera|
split-keyboard-layout|c|d|9|33d|28|initial commit|typo|m
train-delay-stats|go|d|10|19d|16|initial commit|delayed|
invoice-thing|ts|a|1|355d|241|initial commit|fix totals again|rt
garden-watering-cron|py|a|3|290d|64|initial commit|skip watering, rain|rg112
work-notes|-|a|1|362d|318|initial commit|notes|
dotfiles|sh|a|2|325d|143|initial commit|update aliases|r
lobste-reader|sw|a|8|134d|97|initial commit|fix scroll position|rt
kid-spelling-game|js|a|7|160d|51|initial commit|add dinosaur level|g94
pixel-font-editor|rs|a|10|78d|88|initial commit|kerning pairs|mr
home-lab|sh|a|4|251d|109|initial commit|replace fan|
local-first-notes|ts|a|11|38d|73|initial commit|sync works on tuesdays|m
book-club-picker|rb|a|9|105d|31|initial commit|nobody read it|c
year-in-review|ts|y|12|5d|14|initial commit|add confetti|m
new-years-resolutions-app|ts|y|12|2h|4|initial commit|this year will be different|m
gift-tracker|js|y|12|3d|6|initial commit|too late|
snow-shader|cpp|y|12|1d|9|initial commit|more snow|m
backup-script|sh|f|2|6d|17|initial commit|v1.0, done|rt
wedding-website-2|html|f|3|68d|49|initial commit|thank you page|r
json-diff-cli|go|f|5|23d|45|initial commit|release 1.2.0|rt`.trim().split('\n');
const ST = { x: 'abandoned', d: 'dormant', a: 'active', y: 'young', f: 'finished' };
const dur = v => v === '0' ? 0 : Math.round(parseFloat(v) * { m: 60, h: 3600, d: D }[v.at(-1)] * (0.96 + R() * .08));
const local = t => new Date((t + TZ * 60) * 1000);
const dayOf = t => Math.floor((t + TZ * 60) / D);
const HOURS = [23, 23, 22, 22, 21, 21, 20, 23, 0, 19, 14, 11, 16, 10];
const all = [], commitsOf = new Map(), projects = T.map((row, i) => {
  const [name, lg, st, mo, life, nn, first, last, fl = ''] = row.split('|'); let n = +nn, L0 = dur(life);
  const night = fl.includes('m'), gap = +(/g(\d+)/.exec(fl)?.[1] || 0) * D; let born;
  for (let k = 0; ; k++) { if (k > 9000) throw Error('no date for ' + name);
    const dom = st === 'y' ? 17 + (R() * 13 | 0) : 1 + (R() * (st === 'a' && +life.slice(0, -1) > 349 ? 5 : 28) | 0), hr = night ? R() * 4.6 : HOURS[R() * HOURS.length | 0] + R();
    born = Date.UTC(2026, mo - 1, dom) / 1000 - TZ * 60 + Math.round((hr === 0 ? .3 : hr) * 3600);
    if (!night && local(born).getUTCHours() < 5) continue;
    let e = born + L0; if (e > NOW - 1800) { if (st !== 'a') continue; }
    const sil = NOW - e, ok = { x: L0 < 7 * D ? sil >= 30 * D : sil >= 90 * D, d: sil >= 30 * D && sil < 90 * D && L0 >= 7 * D, a: sil > 0 && sil < 30 * D && NOW - born >= 14 * D, y: NOW - born < 14 * D && sil > 0, f: true }[st];
    if (ok) break; if (k % 40 === 39 && (st === 'a' || st === 'd')) L0 = Math.round(L0 * (.9 + R() * .19)); }
  const times = [born]; if (n > 1) { const died = born + L0; // commits come in sittings
    const gs = born + (L0 - gap) * .55; let at = [];
    const sittings = Math.max(1, Math.min(n - 2, Math.ceil(L0 / D * .22 + 1)));
    const sit = Array.from({ length: sittings }, () => { let t = born + R() * L0; if (L0 > 2 * D) { let day = dayOf(t); if (R() < .45) day += [0, -1, -2, 3, 2, 1, 0][((day + 4) % 7 + 7) % 7]; t = day * D - TZ * 60 + (19.5 + R() * 5.5) * 3600; } return t; });
    for (let q = 0; q < n - 2; q++) { let t = Math.round(sit[R() * sittings | 0] + R() * 9000); t = Math.max(born + 60, Math.min(died - 60, t)); if (L0 < 180) t = born + Math.round(R() * L0);
      if (gap && t > gs && t < gs + gap) t = R() < .6 ? Math.round(gs - R() * 5400) : Math.round(gs + gap + R() * 5400); at.push(t); }
    times.push(...at, died); times.sort((a, b) => a - b); }
  // no accidental resurrections: fill long quiet stretches
  if (!gap) for (let q = 1; q < times.length; q++) if (times[q] - times[q - 1] >= 70 * D) { times.splice(q, 0, Math.round((times[q] + times[q - 1]) / 2)); q = 0; }
  n = times.length; all.push(...times);
  let lg0 = 0, res = 0; for (let q = 1; q < n; q++) { const g = times[q] - times[q - 1]; lg0 = Math.max(lg0, g); if (g >= 90 * D) res++; }
  const files = Math.max(1, Math.round(n * (.6 + R() * 2.2)) + 2), add = Math.round(files * (30 + R() * 90) + n * 40), rem = n === 1 ? 0 : Math.round(add * (.04 + R() * .5));
  const ps = st === 'f' ? 'manual' : 'rule';
  const rec = { id: '', name, path: ['~/Developer/', '~/Developer/', '~/code/', '~/Developer/experiments/'][R() * 4 | 0] + name, status: ST[st], status_source: ps, born, died: times.at(-1), tz_min: TZ, lifespan_s: times.at(-1) - born, silent_s: NOW - times.at(-1), commits: n, active_days: new Set(times.map(dayOf)).size, contributors: fl.includes('c') ? 2 : 1, language: L[lg], files, size_bytes: files * (900 + R() * 5200 | 0), lines_added: add, lines_removed: rem, first_words: first, last_words: n === 1 ? first : last, resurrections: res, longest_gap_s: n === 1 ? null : lg0, has_remote: fl.includes('r'), tags: fl.includes('t') ? 1 + (R() * 3 | 0) : 0, shallow: false };
  commitsOf.set(rec, times); return rec;
}).sort((a, b) => a.born - b.born || (a.path < b.path ? -1 : 1));
projects.forEach((p, i) => p.id = 'p' + (i + 1));
const dead = projects.filter(p => p.status === 'abandoned'), c = f => projects.filter(f).length, dc = f => dead.filter(f).length;
const top = (list, k) => { const m = new Map(); for (const p of list) if (p[k] != null) m.set(p[k], (m.get(p[k]) || 0) + 1); return [...m].sort((a, b) => b[1] - a[1])[0]; };
const GENERIC = new Set(['initial commit', 'wip', 'fix', 'typo', 'test', 'update']);
const w = ([t, n]) => ({ text: t, count: n, generic: GENERIC.has(t.toLowerCase()) });
const med = a => { a = [...a].sort((x, y) => x - y); const h = a.length >> 1; return a.length & 1 ? a[h] : Math.floor((a[h - 1] + a[h]) / 2); };
const by_hour = Array(24).fill(0), by_weekday = Array(7).fill(0), deaths = Array(12).fill(0);
for (const t of all) { by_hour[local(t).getUTCHours()]++; by_weekday[local(t).getUTCDay()]++; } for (const p of dead) deaths[local(p.died).getUTCMonth()]++;
const night = p => local(p.born).getUTCHours() < 5, imax = a => a.indexOf(Math.max(...a));
const best = (f, l = dead) => l.reduce((a, b) => f(b) > f(a) ? b : a), tl = top(dead, 'language'), long = best(p => p.lifespan_s), big = best(p => p.commits), gone = dead.filter(night);
const S = { started: projects.length, abandoned: dead.length, dormant: c(p => p.status === 'dormant'), active: c(p => p.status === 'active'), young: c(p => p.status === 'young'), finished: c(p => p.status === 'finished'),
  one_commit: dc(p => p.commits === 1), dead_within_day: dc(p => p.lifespan_s < D), dead_within_week: dc(p => p.lifespan_s < 7 * D), median_lifespan_s: med(dead.map(p => p.lifespan_s)), commits_total: all.length, commits_in_abandoned: dead.reduce((a, p) => a + p.commits, 0),
  resurrected: c(p => p.resurrections > 0), longest_gap_s: Math.max(...projects.map(p => p.longest_gap_s || 0)), after_midnight: c(night), peak_hour: imax(by_hour), peak_weekday: imax(by_weekday), by_hour, by_weekday, deaths_by_month: deaths,
  top_language_abandoned: { name: tl[0], count: tl[1] }, common_first: w(top(projects, 'first_words')), common_last: w(top(dead, 'last_words')), longest: long.id, shortest: dead.filter(p => p.commits > 1).reduce((a, b) => b.lifespan_s < a.lifespan_s ? b : a).id, biggest: big.id };
// insights follow docs/METHODOLOGY.md section 5, in its order
const wd = t => local(t).getUTCDay(), word = (p, re) => re.test(p.last_words.toLowerCase()), P90 = projects.filter(p => NOW - p.born >= 90 * D), alive7 = P90.filter(p => p.lifespan_s >= 7 * D);
const jan = projects.filter(p => local(p.born).getUTCMonth() === 0 && local(p.born).getUTCDate() <= 14), janDead = jan.filter(p => p.status === 'abandoned' && local(p.died).getUTCMonth() === 0);
const rebound = dead.filter(p => projects.some(o => o !== p && o.born - p.died > 0 && o.born - p.died <= D)).length, finals = dead.filter(p => word(p, /\b(final|finally|done|finished|complete)\b/)).length;
const gapP = projects.reduce((a, b) => (b.longest_gap_s || 0) > (a.longest_gap_s || 0) ? b : a), gt = commitsOf.get(gapP), gi = gt.findIndex((t, i) => i && t - gt[i - 1] === gapP.longest_gap_s), after = gt.length - gi;
const wk = projects.filter(p => [0, 6].includes(wd(p.born))), wkOnly = wk.filter(p => p.status === 'abandoned' && commitsOf.get(p).every(t => [0, 6].includes(wd(t)))).length;
const months = s => `${Math.floor(s / (30.44 * D))} months`, I = (id, headline, text, ok = true, share_safe = true) => ok && { id, headline: String(headline), text, share_safe };
const insights = [
  I('rebound', rebound, `${rebound} projects went quiet within a day of you starting another. You were not single for long.`, rebound >= 3),
  I('last_words', S.common_last.count, `${S.common_last.count} abandoned projects ended with the commit "${S.common_last.text}".`, S.common_last.count >= 3, S.common_last.generic),
  I('second_week', `${alive7.length} of ${P90.length}`, `${alive7.length} of ${P90.length} projects saw a commit after their first week. The rest had a very good weekend.`),
  I('january', janDead.length, `${jan.length} projects began in the first two weeks of January. ${janDead.length} never saw February.`, janDead.length >= 2),
  I('final_words', finals, `${finals} abandoned projects have "final", "done" or similar in their last commit. In a way, they were right.`, finals >= 2),
  I('one_commit', S.one_commit, `${S.one_commit} abandoned projects have exactly one commit. No notes.`),
  I('long_gap', months(S.longest_gap_s), `You returned to a project after ${months(S.longest_gap_s)} of silence and made ${after} more commits.${after <= 3 ? ' It was good to catch up.' : ''}`),
  I('weekend_only', wkOnly, `${wk.length} projects began on a weekend. ${wkOnly} never met a Monday to Friday.`, wkOnly >= 3),
  I('language', S.top_language_abandoned.count, `${S.top_language_abandoned.count} of ${dc(p => p.language)} abandoned projects were mostly ${tl[0]}. The language is not a suspect.`)
].filter(Boolean);
const out = { schema: 1, tool_version: '0.1.0', generated_at: NOW, demo: true, anonymous: false, period: { kind: 'year', year: 2026, label: '2026' }, author: { mode: 'auto', identities: 2 },
  scan: { ms: 412, repos_found: projects.length + 27, repos_analyzed: projects.length, skipped: [{ reason: 'no_commits_by_you', count: 21 }, { reason: 'not_yours', count: 4 }, { reason: 'empty', count: 2 }] },
  rules: { young_days: 14, quick_life_days: 7, quick_silence_days: 30, silence_days: 90, dormant_days: 30, resurrection_gap_days: 90 }, summary: S,
  epitaph: { id: 'midnight-architect', title: 'The Midnight Architect', line: `${S.after_midnight} projects began after midnight. ${gone.length} have since gone quiet.` }, insights, projects };
writeFileSync(new URL('../demo-data.json', import.meta.url), JSON.stringify(out, null, 1) + '\n');
console.log(out.epitaph.line, out.insights.map(i => i.headline + ' | ' + i.text));
