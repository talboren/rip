// Does anything in the cemetery stand behind the words in the sky?
// Usage: node tests/qa/header.cjs REPORT.html...        Needs Playwright. Prints each overlap; exits 1 if there is one.
//
// Opens each report with every epitaph the program can write, at five screen sizes. It takes the letter pixels of
// the title, the line and the facts from a screenshot without the scene, then walks for as long as those words
// show and looks for any painted pixel of the ground rows (stones, trees, tower, lanterns, gate, grass) within one
// scene pixel of a letter. It knows nothing about how the layout avoids overlaps. SHOTS=DIR saves the worst views.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const SIZES = [[1440, 900], [1440, 810], [1024, 768], [768, 1024], [390, 844]];
const SAID = [ // id and title from stats.blood; the lines are its longest forms with large but possible numbers
  ['The Empty Plot', 'No new projects in 2026. Either you rested, or Git was not told.'],
  ['One True Repo', 'One project, under two weeks old. We will not be measuring it for a stone.'],
  ['The Small Family Plot', '4 projects, all quiet now. A small service, close friends only.'],
  ['The Suspected Finisher', 'You marked 1,234 of 2,345 projects as finished. We have only your word for it.'],
  ['The Groundskeeper', '1,234 projects started, none abandoned. A cemetery with nothing but lawn.'],
  ['The Resurrection Specialist', '1,234 projects came back after 90 days or more of silence. 1,111 have gone quiet again.'],
  ['The Initial Commit Specialist', '1,234 of 2,345 abandoned projects never reached a second commit. The first ones were excellent.'],
  ['The Initial Commit Specialist', '14 of 32 abandoned projects never reached a second commit. The first ones were excellent.'],
  ['Professional README Writer', '1,234 of 12,345 commits mention the README. The documentation is survived by its author.'],
  ['The Midnight Architect', '1,234 projects began after midnight. 1,111 have since gone quiet.'],
  ['The Weekend Entrepreneur', '1,234 of 2,345 projects began on a weekend. Then came Monday.'],
  ['The January Optimist', '1,234 of 2,345 projects began in the first two weeks of January. The year had other ideas.'],
  ['The Famous Last Fixer', '1,234 abandoned projects ended on a fix. History does not record whether it worked.'],
  ['The Fast Mover', '1,234 projects went quiet within a day of the next one starting. A brief period of mourning.'],
  ['The Long Goodbye', 'Your abandoned projects lasted a median of 11 months. You gave them every chance.'],
  ['Serial Founder, Serial Abandoner', '1,234 projects started, 1,111 abandoned. The founding is going very well.'],
  ['The Eternal Optimist', '1,234 projects started, 1,111 gone quiet. The next one is different.'],
];
const HOOK = String.raw`
  globalThis.qaRows = () => { scene.keeper = null; const rows = scene.rows.map(r => ({ p: r.p, top: r.top, w: r.c.width, h: r.c.height, d: r.c.getContext('2d').getImageData(0, 0, r.c.width, r.c.height).data }));
    return { rows, scale, W: scene.W, H: scene.H, L: scene.L, end: scene.L > scene.W * .4 ? Math.floor(scene.W * .3) : Math.floor(scene.L) }; };
  globalThis.qaLook = c => { cam = goal = c; dirty = true; place(); };
`;
const DATA = /(<script type="application\/json" id="rip-data">)([\s\S]*?)(<\/script>)/;
const esc = s => JSON.stringify(s).replace(/[<>&\u2028\u2029]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
(async () => {
  const browser = await chromium.launch(), jobs = []; let views = 0, bad = 0, seen = 0;
  for (const file of process.argv.slice(2)) { const src = fs.readFileSync(file, 'utf8').replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/i, ''), end = src.lastIndexOf('})();'), data = JSON.parse(src.match(DATA)[2]);
    for (const [title, line] of [[data.epitaph.title, data.epitaph.line], ...SAID]) jobs.push({ file, title, html: (src.slice(0, end) + HOOK + src.slice(end)).replace(DATA, (_, a, b, c) => a + esc({ ...data, epitaph: { ...data.epitaph, title, line } }) + c) }); }
  const work = async () => { const page = await browser.newPage({ reducedMotion: 'reduce' }); page.on('pageerror', e => { console.error('page error', e.message); process.exitCode = 1; });
    for (let j; (j = jobs.shift());) for (const [width, height] of SIZES) {
      await page.setViewportSize({ width, height }); await page.setContent(j.html); await page.waitForSelector('html[data-ready]'); await page.evaluate(() => document.fonts.ready);
      const css = await page.addStyleTag({ content: '#world,#bar,#card,#where{visibility:hidden!important}html,body{background:#000!important}#sky,#sky *{opacity:1!important;transition:none!important;color:#fff!important;text-shadow:none!important}' });
      const box = await page.evaluate(() => { const b = document.querySelector('#sky').getBoundingClientRect(); return [...document.querySelectorAll('#sky > *')].filter(e => e.textContent.trim()).map(e => { const q = document.createRange(); q.selectNodeContents(e); const r = q.getBoundingClientRect(); return [e.id || e.className, r.top, r.bottom]; }); });
      const shot = (await page.screenshot()).toString('base64'); await css.evaluate(e => e.remove());
      const o = await page.evaluate(async ([b64, box]) => { const i = new Image(); i.src = 'data:image/png;base64,' + b64; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data;
        const { rows, scale, W, H, L, end } = qaRows(), ink = new Map(); let letters = 0; // scene pixel -> which element
        for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4] > 100) { letters++; const id = (box.find(b => y >= b[1] - 2 && y < b[2] + 2) || ['?'])[0]; for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (Math.floor(y / scale) + b) * 4096 + Math.floor(x / scale) + a; if (!ink.has(k)) ink.set(k, id); } }
        const worst = {}; for (let cam = 0; cam <= end; cam++) { const n = {}; for (const [k, id] of ink) { const y = k >> 12, x = k & 4095; if (rows.some(r => { const X = x + Math.round(cam * r.p), Y = y - r.top; return Y >= 0 && Y < r.h && X >= 0 && X < r.w && r.d[(Y * r.w + X) * 4 + 3] > 0; })) n[id] = (n[id] || 0) + 1; }
          for (const id in n) if (n[id] > (worst[id]?.n || 0)) worst[id] = { n: n[id], cam, first: worst[id]?.first ?? cam }; }
        return { worst, letters, end, L, ink: ink.size }; }, [shot, box]);
      views += o.end + 1; seen++; if (!o.letters) { console.log(`no letters found in ${path.basename(j.file)} at ${width}x${height}, so nothing was checked`); process.exitCode = 1; }
      const hits = Object.entries(o.worst); if (!hits.length) continue; bad++;
      const name = `${path.basename(j.file, '.html')} ${width}x${height} "${j.title}"`; console.log(`  FAIL  ${name}: ` + hits.map(([id, w]) => `#${id} ${w.n} pixels at step ${w.cam} (from ${w.first}, words show until ${o.end})`).join('; '));
      if (process.env.SHOTS) { fs.mkdirSync(process.env.SHOTS, { recursive: true }); await page.evaluate(c => qaLook(c), hits.sort((a, b) => b[1].n - a[1].n)[0][1].cam); await page.waitForTimeout(150); await page.screenshot({ path: path.join(process.env.SHOTS, name.replace(/[^\w]+/g, '-') + '.png') }); }
    } };
  await Promise.all(Array.from({ length: 3 }, work)); await browser.close();
  if (!seen) { console.error('no reports given'); process.exit(1); }
  console.log(`${bad ? 'FAIL' : 'PASS'}: ${seen} layouts, ${views} camera steps, ${bad} layouts with something behind the words`); if (bad) process.exitCode = 1;
})();
