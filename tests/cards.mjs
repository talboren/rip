// Can you read the last words on the share cards?
//
//   node tests/cards.mjs [PAGE]        (needs Playwright with Chromium)
//
// Draws both cards for every message on the generic list, each twice with the message in two colours.
// Every pixel of the lettering has to change, or something is covering it.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const PAGE = process.argv[2] || new URL('../web/report.html', import.meta.url), at = p => readFileSync(new URL(p, import.meta.url), 'utf8');
const words = /`generic: true` only[\s\S]*?```text\n([\s\S]*?)```/.exec(at('../docs/METHODOLOGY.md'))[1].split(/,\s*/).map(s => s.trim()).filter(Boolean), demo = JSON.parse(at('../web/demo-data.json'));
const HOOK = String.raw`
  globalThis.readCards = words => { const plain = pixText, sky = paintSky, ridge = paintRidge, kept = new Map(), memo = f => (...a) => { const k = f.name + JSON.stringify(a); if (!kept.has(k)) kept.set(k, f(...a)); return kept.get(k); }; paintSky = memo(sky); paintRidge = memo(ridge);
    const out = []; for (const text of words) for (const fmt of ['landscape', 'portrait']) { const said = '“' + text + '”', d = { ...data, summary: { ...data.summary, common_last: { text, count: 3, generic: true } } }; let ink = 0;
      const [a, b] = [[250, 20, 20], [20, 20, 250]].map(c => { pixText = (s, f, col) => { if (s !== said || f !== F10) return plain(s, f, col); const p = plain(s, f, c); ink = 0; for (let i = 3; i < p.d.length; i += 4) if (p.d[i]) ink++; return p; }; const k = drawCard(d, fmt, false); return k.getContext('2d').getImageData(0, 0, k.width, k.height).data; }); pixText = plain;
      let seen = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) > 100) seen++; out.push({ text, fmt, ink, seen: seen / FMT[fmt].s ** 2 }); } return out; };
`;
const src = readFileSync(PAGE, 'utf8'), end = src.lastIndexOf('})();'), html = (src.slice(0, end) + HOOK + src.slice(end)).replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/i, '').split('__RIP_DATA__').join(JSON.stringify({ ...demo, projects: demo.projects.slice(0, 12) }).replace(/</g, '\\u003c'));
const browser = await chromium.launch(), todo = [...words], all = [];
await Promise.all(Array.from({ length: 4 }, async () => { const page = await browser.newPage(); await page.setContent(html); await page.waitForFunction(() => document.documentElement.dataset.ready); while (todo.length) all.push(...await page.evaluate(w => readCards(w), todo.splice(0, 6))); }));
await browser.close();
const drawn = all.filter(c => c.seen > 0), bad = drawn.filter(c => c.seen !== c.ink); for (const c of bad) console.log(`${c.fmt} "${c.text}": ${c.seen} of ${c.ink} letter pixels visible`);
const n = f => drawn.filter(c => c.fmt === f).length; console.log(`${words.length} messages: drawn on ${n('landscape')} landscape and ${n('portrait')} portrait cards, left out where too long. ${bad.length} covered`);
if (bad.length || !n('landscape') || !n('portrait')) process.exitCode = 1;
