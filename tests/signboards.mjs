// Is every signboard readable from everywhere on the walk?
//
//   node tests/signboards.mjs [DATASETS] [SEED] [PAGE]        (needs Playwright with Chromium)
//
// Builds random cemeteries in the real page at 1440 (two heights), 1024 and 390 px. It paints each one twice, with the
// lettering in two different colours, and walks from end to end. Any letter pixel that does not change
// between the two is hidden behind something. It also looks for boards behind the page's own text, and
// boards cut off by the edge of the opening view. Every epitaph is used in turn, and nothing in the cemetery
// may reach up into the title or the lines under it while they show. This knows nothing about how the layout avoids overlaps.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const COUNT = Number(process.argv[2] || 60), SEED = Number(process.argv[3] || 1), PAGE = process.argv[4] || new URL('../web/report.html', import.meta.url);
const SIZES = [[1440, 900], [1440, 810], [1024, 768], [390, 844]], NOW = 1798675200, DAY = 86400;

function rng(a) { return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const IDS = ['rebound', 'second_week', 'january', 'final_words', 'one_commit', 'long_gap', 'weekend_only', 'readme_only', 'older_deaths', 'after_midnight', 'last_words', 'top_language', 'something_new'];
const HEADS = ['1', '9', '23', '35 of 96', '888 of 999', '1,204', '13 months', '7.5 years', 'WWWWWWWWWWWWWWWW', ''];
const EPITAPHS = [...readFileSync(new URL('../docs/METHODOLOGY.md', import.meta.url), 'utf8').split('## 6. Epitaphs')[1].matchAll(/^\| \d+ \| `[a-z-]+` \| (.+?) \| .+ \| (.+?) \|$/gm)].map(([, title, line]) => [title, line.startsWith('"') ? line.slice(1, -1).replace('{period}', 'in 2026').replace('{median}', '13 months').replace(/{\w+}/g, '188') : 'One project, 12 commits, then quiet. At least it had your full attention.']);
if (EPITAPHS.length !== 16) throw Error('expected 16 epitaphs in METHODOLOGY.md, found ' + EPITAPHS.length);
function dataset(seed) {
  const r = rng(seed * 7919), int = (a, b) => a + Math.floor(r() * (b - a + 1)), pick = a => a[int(0, a.length - 1)];
  const n = pick([int(0, 9), int(10, 40), int(40, 150), int(40, 150), int(150, 400)]), dead = pick([0, .3, .6, .8, .8, 1, 1]), long = r(), langs = ['TypeScript', 'Python', 'Rust', 'Go', 'JavaScript', 'Swift', 'Ruby', null];
  const projects = Array.from({ length: n }, (_, i) => {
    const status = r() < dead ? 'abandoned' : pick(['active', 'active', 'young', 'dormant', 'finished']), commits = r() < .25 ? 1 : Math.ceil(10 ** (r() * 3.3)), life = commits === 1 ? 0 : Math.floor(10 ** (2 + r() * (4 + long * 2))), silent = Math.floor((status === 'abandoned' ? 31 + r() * 900 : r() * 60) * DAY), died = NOW - silent;
    return { id: 'p' + i, name: 'project-' + i, path: null, status, status_source: 'rule', born: died - life, died, tz_min: 0, lifespan_s: life, silent_s: silent, commits, active_days: Math.min(commits, 1 + Math.floor(life / DAY)), contributors: r() < .1 ? 2 : 1, language: pick(langs), lines_added: int(0, 5000), lines_removed: int(0, 5000), first_words: 'initial commit', last_words: 'fix', resurrections: r() < .15 ? int(1, 3) : 0, longest_gap_s: 0 };
  });
  const gone = projects.filter(p => p.status === 'abandoned'), ids = IDS.map(x => [r(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]).slice(0, int(0, IDS.length)), of = s => projects.filter(p => p.status === s).length;
  return { schema: 1, generated_at: NOW, demo: false, anonymous: false, period: pick([{ kind: 'all', label: 'All time' }, { kind: 'year', year: 2026, label: '2026' }]), scan: {}, rules: {},
    summary: { started: n, abandoned: gone.length, active: of('active'), young: of('young'), dormant: of('dormant'), finished: of('finished'), commits_total: projects.reduce((a, p) => a + p.commits, 0), median_lifespan_s: gone.length ? 90000 : null, peak_hour: r() < .7 ? int(0, 23) : null, common_last: { text: pick(['fix', 'wip', 'final final']), count: 3, generic: true }, longest: gone.length ? gone.reduce((a, p) => p.lifespan_s > a.lifespan_s ? p : a).id : null },
    epitaph: { id: 'x', title: EPITAPHS[seed % 16][0], line: r() < .3 ? 'It went quiet.' : EPITAPHS[seed % 16][1] },
    insights: ids.map(id => ({ id, headline: pick(HEADS), text: 'A sentence about ' + id, share_safe: true })), projects };
}

// runs inside the page's own script, where the scene lives
const HOOK = String.raw`
  let LETTER = [10, 10, 28]; const plainText = pixText; pixText = (s, f, c) => plainText(s, f, c === C.ink ? LETTER : c);
  const memo = f => { const kept = new Map(); return (...a) => { const k = JSON.stringify(a); if (!kept.has(k)) kept.set(k, f(...a)); return kept.get(k); }; }; paintSky = memo(paintSky); paintRidge = memo(paintRidge); // same backdrop for both
  globalThis.inspectSigns = () => {
    const paint = c => { LETTER = c; textCache.clear(); build(); return scene; }, A = paint([10, 10, 28]), B = paint([10, 230, 28]), W = A.W, H = A.H, bad = [], cams = new Set([0, A.L]);
    for (let c = 0; c < A.L; c += 12) cams.add(c);
    const signs = A.items.map((a, i) => [a, B.items[i]]).filter(([a]) => a.kind === 'mark').map(([a, b]) => { const ink = []; for (let y = 0; y < a.spr.h; y++) for (let x = 0; x < a.spr.w; x++) { const q = (y * a.spr.w + x) * 4; if (Math.abs(a.spr.d[q + 1] - b.spr.d[q + 1]) > 20) ink.push([x, y]); } return { a, ink }; }).filter(s => s.ink.length);
    const g = [0, 1].map(() => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c.getContext('2d', { willReadFrequently: true }); }), seen = new Set();
    const boxes = [...document.querySelectorAll('#sky > *, #bar')].filter(e => e.textContent.trim() && getComputedStyle(e).visibility !== 'hidden').map(e => { const q = document.createRange(); q.selectNodeContents(e); const b = q.getBoundingClientRect(); return [e.id, b.left / scale, b.top / scale, b.right / scale, b.bottom / scale]; });
    // the same rows with nothing standing in them: whatever else sticks up into the words is scenery
    const bare = Object.assign(Object.create(Scene.prototype), A, { rows: A.rows.map(r => ({ ...r, items: [] })), signs: [], pits: [], gate: null, o: { ...A.o, noLamps: true } }); bare.paintRows();
    const solid = s => s.rows.map(r => r.c.getContext('2d').getImageData(0, 0, r.c.width, r.c.height)), full = solid(A), empty = solid(bare), shown = A.L > W * .4 ? W * .3 : A.L, words = boxes.filter(b => b[0] !== 'bar');
    for (const c of cams) if (c <= shown) for (const [id, l, t, r, b] of words) { let hit = 0; A.rows.forEach((row, i) => { const off = Math.round(c * row.p);
        for (let y = Math.max(t | 0, row.top); y < b; y++) for (let x = l | 0; x < r; x++) { const q = ((y - row.top) * row.c.width + x + off) * 4 + 3; if (full[i].data[q] && !empty[i].data[q]) hit++; }
        for (const it of row.items) if (it.X - off < r && it.X - off + it.spr.w > l && it.Y < b) for (let y = 0; y < it.spr.h; y++) for (let x = 0; x < it.spr.w; x++) if (it.spr.d[(y * it.spr.w + x) * 4 + 3] && it.X - off + x >= l && it.X - off + x < r && it.Y + y >= t && it.Y + y < b) hit++;
        for (const q of A.ghosts) if (q.r === row && q.x - off - 3 < r && q.x - off + 12 > l && q.y - 2 < b && q.y + 13 > t) hit++; });
      if (hit) bad.push({ board: 'scenery', cam: c, lost: hit, into: id }); }
    for (const c of cams) { const near = signs.filter(({ a }) => { const x = a.X - Math.round(c * a.row.p); return x < W && x + a.spr.w > 0; }); if (!near.length) continue;
      keeper.x = c + W * .36; keeper.cat = keeper.x - 26; A.draw(g[0], c, c / 7, null, false); B.draw(g[1], c, c / 7, null, false);
      for (const { a, ink } of near) { const x0 = a.X - Math.round(c * a.row.p), w = a.spr.w, h = a.spr.h, p = g[0].getImageData(x0, a.Y, w, h).data, q = g[1].getImageData(x0, a.Y, w, h).data; let lost = 0;
        for (const [x, y] of ink) if (x0 + x >= 0 && x0 + x < W && a.Y + y < H && a.Y + y >= 0 && Math.abs(p[(y * w + x) * 4 + 1] - q[(y * w + x) * 4 + 1]) < 8) lost++; else if (a.Y + y >= H || a.Y + y < 0) lost++;
        seen.add(a); if (lost) bad.push({ board: a.ref.id, cam: c, lost, of: ink.length });
        if (c === 0 && x0 + 1 < W - 1 && x0 + w - 4 > W) bad.push({ board: a.ref.id, cam: 0, cut: true });
        if (c <= (A.L > W * .4 ? W * .3 : A.L)) for (const [id, l, t, r, b] of boxes) if (x0 < r && x0 + w > l && a.Y + 4 < b && a.Y + h - 12 > t) bad.push({ board: a.ref.id, cam: c, under: id }); } }
    return { boards: signs.length, seen: seen.size, stones: A.stones.length, L: A.L, W, bad };
  };
`;
const esc = s => s.replace(/[<>&\u2028\u2029]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
const src = readFileSync(PAGE, 'utf8'), end = src.lastIndexOf('})();'), page0 = (src.slice(0, end) + HOOK + src.slice(end)).replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/i, '');
const browser = await chromium.launch(), todo = Array.from({ length: COUNT }, (_, i) => SEED + i), total = { layouts: 0, boards: 0, hidden: 0 };
async function worker() {
  const page = await browser.newPage(); page.on('pageerror', e => { console.error('page error', e.message); process.exitCode = 1; });
  for (let seed; (seed = todo.shift()) != null;) {
    const d = dataset(seed); await page.setViewportSize({ width: 1440, height: 900 }); await page.setContent(page0.split('__RIP_DATA__').join(esc(JSON.stringify(d)))); await page.waitForFunction(() => document.documentElement.dataset.ready);
    for (const [width, height] of SIZES) { await page.setViewportSize({ width, height }); const o = await page.evaluate(() => inspectSigns()); total.layouts++; total.boards += o.boards;
      if (o.seen !== o.boards) o.bad.push({ board: 'never seen' }); const names = new Set(o.bad.map(b => b.board)); total.hidden += names.size;
      for (const n of names) { const all = o.bad.filter(b => b.board === n), worst = all.reduce((a, b) => (b.lost || 0) > (a.lost || 0) ? b : a); console.log(`seed ${seed} ${width}x${height} ${o.stones} stones: "${n}" ${worst.into ? `reaches into #${worst.into} at ${worst.cam}/${o.L} (${worst.lost} pixels)` : worst.under ? 'under #' + worst.under : worst.cut ? 'cut off by the edge of the opening view' : `loses ${worst.lost} of ${worst.of} letter pixels at ${worst.cam}/${o.L}`}`); } }
  }
}
await Promise.all(Array.from({ length: 6 }, worker)); await browser.close();
if (!total.boards) { console.error('no boards were drawn, so nothing was checked'); process.exitCode = 1; }
console.log(`${total.boards} boards in ${total.layouts} layouts (${COUNT} datasets, seeds ${SEED} to ${SEED + COUNT - 1}): ${total.hidden} problems`); if (total.hidden) process.exitCode = 1;
