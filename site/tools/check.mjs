// node site/tools/check.mjs   checks the built page in headless Chromium (needs Playwright)
import { createRequire } from 'node:module'; import { serve } from './serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const s = await serve(), b = await chromium.launch(); let bad = 0; const ok = (name, v, extra = '') => { if (!v) bad++; console.log((v ? 'ok    ' : 'FAIL  ') + name, v ? '' : extra); };
async function open(o) { const c = await b.newContext(o), p = await c.newPage(); p.problems = [];
  p.on('console', m => m.type() === 'error' && p.problems.push(m.text())); p.on('pageerror', e => p.problems.push(e.message)); p.on('request', r => { if (!r.url().startsWith(s.url) && !/^(data|blob):/.test(r.url())) p.problems.push('outside request ' + r.url()); });
  await p.goto(s.url); if (o.javaScriptEnabled !== false) { await p.waitForSelector('html[data-ready]'); await p.waitForTimeout(500); } return p; }
const y = p => p.evaluate(() => scrollY), card = p => p.evaluate(() => { const c = document.querySelector('#card'); return c.hidden ? null : c.querySelector('h3').textContent; });
const cam = p => p.evaluate(() => +document.querySelector('#walk').value);
// walk a pixel grid over the front rows until a stone answers
async function findStone(p, box, act) { for (let yy = box.bottom - 150; yy > box.bottom - 300; yy -= 14) for (let x = 40; x < box.width - 40; x += 22) { await act(x, yy); const n = await card(p); if (n) return { x, y: yy, n }; } }

const sizes = [[1440, 900], [1024, 768], [390, 844], [320, 640], [844, 390], [1920, 1080]];
await Promise.all(sizes.map(async ([width, height]) => { const p = await open({ viewport: { width, height } }), n = `${width}x${height}`;
  ok(`${n} no sideways overflow`, await p.evaluate(() => { scrollTo(50, 0); return scrollX === 0; }));
  const o = await p.evaluate(() => { const r = q => document.querySelector(q).getBoundingClientRect(), h = r('#facts'), bar = r('#bar'); return [h.bottom, bar.top, h.right]; }); ok(`${n} sky text clear of the controls`, o[0] < o[1] && o[2] <= width, o.join());
  if (width >= 390 && width < 761) ok(`${n} terminal text fits its frame`, await p.evaluate(() => { const t = document.querySelector('.term'); return t.scrollWidth <= t.clientWidth; }));
  await p.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; scrollTo(0, 1e5); }); await p.waitForTimeout(300); ok(`${n} no errors or outside requests`, !p.problems.length, p.problems.join('; ')); await p.context().close(); }));

await Promise.all([async () => { // mouse
  const p = await open({ viewport: { width: 1440, height: 900 }, acceptDownloads: true }), box = () => p.evaluate(() => { const r = document.querySelector('#stage').getBoundingClientRect(); return { top: r.top, bottom: r.bottom, width: r.width }; });
  ok('title is the page title', /graveyard/.test(await p.title()));
  await p.mouse.move(700, 500); await p.mouse.wheel(0, 200); await p.waitForTimeout(400); ok('wheel scrolls the page', await y(p) === 200, await y(p)); ok('and does not walk', await cam(p) === 0);
  await p.mouse.wheel(300, 0); await p.waitForTimeout(700); ok('sideways wheel walks', await cam(p) > 0); 
  const hit = await findStone(p, await box(), (x, yy) => p.mouse.move(x, yy)); ok('hover finds a stone while scrolled', !!hit);
  if (hit) { await p.mouse.click(hit.x, hit.y); ok('click pins it', await card(p) === hit.n && await p.evaluate(() => document.querySelector('#card').classList.contains('pin'))); const gap = await p.evaluate(x => { const r = document.querySelector('#card').getBoundingClientRect(); return Math.min(Math.abs(r.left - x), Math.abs(r.right - x)); }, hit.x); ok('card sits beside the stone', gap < 140, gap); }
  await p.keyboard.press('Escape'); ok('Escape closes it', await card(p) === null);
  await p.setViewportSize({ width: 1100, height: 800 }); await p.waitForTimeout(500); const hz = await p.evaluate(() => { const r = document.querySelector('#world').getBoundingClientRect(), s = document.querySelector('#stage').getBoundingClientRect(); return r.width >= s.width && r.height >= s.height; }); ok('resize while scrolled still fills the stage', hz);
  await p.click('#open-share'); await p.waitForTimeout(300); ok('card dialog opens in view', await p.evaluate(() => { const r = document.querySelector('#share').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }));
  const [d] = await Promise.all([p.waitForEvent('download'), p.click('#save')]); ok('card downloads', d.suggestedFilename() === 'rip-2026.png'); await p.keyboard.press('Escape');
  await p.click('#open-how'); ok('rules dialog talks about this page', /fictional/.test(await p.textContent('#how'))); await p.keyboard.press('Escape'); ok('no errors', !p.problems.length, p.problems.join('; '));
}, async () => { // keyboard
  const p = await open({ viewport: { width: 1024, height: 768 } });
  await p.keyboard.press('ArrowRight'); const first = await card(p); ok('right arrow opens a stone', !!first); await p.keyboard.press('ArrowRight'); ok('and walks to the next', await card(p) !== first); await p.keyboard.press('Escape');
  await p.keyboard.press('ArrowDown'); await p.waitForTimeout(500); ok('down arrow scrolls the page', await y(p) > 0 && await card(p) === null); await p.keyboard.press('End'); await p.waitForTimeout(1200); ok('End goes to the end', await y(p) > 2000);
  await p.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; scrollTo(0, 0); document.activeElement.blur(); }); await p.reload(); await p.waitForSelector('html[data-ready]');
  const seen = []; for (let i = 0; i < 14; i++) { await p.keyboard.press('Tab'); seen.push(await p.evaluate(() => { const a = document.activeElement; return a.id || (a.closest('#stones') ? 'stone' : a.textContent.trim().slice(0, 30) || a.className); })); }
  ok('tab order', ['Install rip', 'View on GitHub', 'stone', 'x', 'walk', 'open-how', 'open-share'].every((v, i) => seen[i] === v), seen.join(' > ')); ok('one tab stop for all stones', seen.filter(v => v === 'stone').length === 1);
}, async () => { // touch
  const p = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }), cdp = await p.context().newCDPSession(p);
  const swipe = async (x, y, dx, dy) => { const send = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints }); await send('touchStart', [{ x, y }]); for (let i = 1; i <= 15; i++) { await send('touchMove', [{ x: x + dx * i / 15, y: y + dy * i / 15 }]); await p.waitForTimeout(16); } await send('touchEnd', []); };
  await swipe(200, 500, 0, -250); await p.waitForTimeout(300); ok('vertical swipe on the cemetery scrolls the page', await y(p) > 150, await y(p));
  await p.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; scrollTo(0, 0); }); await p.waitForTimeout(200); await swipe(300, 500, -220, 0); await p.waitForTimeout(700); ok('sideways swipe walks', await cam(p) > 0 && await y(p) === 0);
  const b0 = await p.evaluate(() => { const r = document.querySelector('#stage').getBoundingClientRect(); return { bottom: r.bottom, width: r.width }; }); const hit = await findStone(p, b0, (x, yy) => p.touchscreen.tap(x, yy)); ok('tap opens an inscription', !!hit);
  const small = await p.evaluate(() => [...document.querySelectorAll('#stage button:not(.vh *),#facts a,#copy')].filter(e => e.offsetParent && e.getBoundingClientRect().height < 44).map(e => e.id || e.textContent)); ok('touch targets are 44 px', !small.length, small.join()); ok('no errors on touch', !p.problems.length, p.problems.join('; '));
}, async () => { // reduced motion
  const p = await open({ viewport: { width: 1024, height: 768 }, reducedMotion: 'reduce' }), pic = () => p.evaluate(() => document.querySelector('#world').toDataURL() + document.querySelector('#earth').toDataURL()); const a = await pic(); await p.waitForTimeout(1500); ok('reduced motion holds still', a === await pic());
}, async () => { // no script
  const p = await open({ viewport: { width: 1024, height: 768 }, javaScriptEnabled: false }); ok('readable without script', await p.isVisible('h1') && await p.isVisible('#cmd') && await p.isVisible('#stage .fail') && !await p.isVisible('#bar')); if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT });
}].map(f => f()));
await b.close(); s.close(); console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
