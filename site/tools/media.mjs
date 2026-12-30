// node site/tools/media.mjs DIR [stills] [video] [encode]    DIR comes from site/tools/demo.sh
// stills: docs/images/{graveyard,headstone,card}.png, site/src/{og,touch-icon}.png
// video:  docs/images/rip.mp4 and rip.webp
// Everything shown is the report and terminal output of a real ripgit run on fictional repositories.
// Pages run on a clock that advances one frame at a time, so the recording never drops frames or changes speed.
import { createRequire } from 'node:module'; import { mkdirSync, readFileSync, writeFileSync, rmSync, statSync } from 'node:fs'; import { execFile } from 'node:child_process'; import { promisify } from 'node:util'; import { join, resolve } from 'node:path'; import { pathToFileURL } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const dir = resolve(process.argv[2]), want = process.argv.slice(3), all = !want.length, REPORT = pathToFileURL(join(dir, 'home/.cache/rip/rip-2026.html')).href;
const repo = p => new URL('../../' + p, import.meta.url), images = p => repo('docs/images/' + p).pathname; mkdirSync(repo('docs/images/'), { recursive: true });
const b = await chromium.launch(), ready = p => p.waitForSelector('html[data-ready]');
const HERO = 'hackathon-pivot'; // one commit, and its only words are "initial commit"

async function stills() {
  const shot = async (w, h, dsf, f) => { const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dsf, reducedMotion: 'reduce', acceptDownloads: true }); await p.goto(REPORT); await ready(p); await p.waitForTimeout(400); await f(p); await p.close(); };
  await Promise.all([
    shot(1440, 810, 1, p => p.screenshot({ path: images('graveyard.png') })),
    shot(1200, 675, 1, async p => { await p.locator('#stones button', { hasText: HERO }).focus(); await p.waitForTimeout(300); await p.screenshot({ path: images('headstone.png') }); }),
    shot(1280, 800, 1, async p => { await p.click('#open-share'); const [d] = await Promise.all([p.waitForEvent('download'), p.click('#save')]); await d.saveAs(images('card.png')); }),
    shot(1200, 630, 1, async p => { // the scene and the page's headline, without controls
      await p.evaluate(() => { document.querySelector('#bar').style.visibility = 'hidden'; const t = document.querySelector('#title'); t.textContent = 'Here lie the projects'; const l = document.querySelector('#line'); l.textContent = 'you were definitely going to finish.'; l.style.font = '43px/44px Jacquard24'; l.style.maxWidth = 'none'; document.querySelector('#facts').textContent = ''; document.querySelector('#period').textContent = 'A graveyard for your side projects'; dispatchEvent(new Event('resize')); });
      await p.waitForTimeout(500); await p.screenshot({ path: repo('site/src/og.png').pathname }); }),
    (async () => { const p = await b.newPage({ viewport: { width: 180, height: 180 } }); await p.setContent(readFileSync(repo('site/src/favicon.svg'), 'utf8') + '<style>body{margin:0;background:#0a0920}svg{display:block;width:160px;margin:10px}</style>'); await p.screenshot({ path: repo('site/src/touch-icon.png').pathname }); await p.close(); })()
  ]);
}

const FPS = 30, W = 1280, H = 800, frames = join(dir, 'frames');
const CLOCK = () => { let now = 0, q = []; performance.now = () => now; window.requestAnimationFrame = f => q.push(f); window.__step = ms => { now += ms; const r = q; q = []; for (const f of r) f(now); }; };
const OVERLAY = font => { // caption and pointer, set through the DOM because the report allows no added styles
  const put = (t, s) => { const e = document.createElement(t); Object.assign(e.style, s); document.documentElement.append(e); return e; };
  const cap = put('div', { position: 'fixed', left: '48px', top: '44px', zIndex: 9, font: '40.5px/45px Jersey15', color: '#ffd070', background: '#0a0920', padding: '4px 16px 8px', display: 'none' });
  const cur = put('canvas', { position: 'fixed', left: 0, top: 0, zIndex: 10, imageRendering: 'pixelated', width: '33px', height: '48px', display: 'none', pointerEvents: 'none' }); cur.width = 11; cur.height = 16; const g = cur.getContext('2d');
  ['k', 'kk', 'kwk', 'kwwk', 'kwwwk', 'kwwwwk', 'kwwwwwk', 'kwwwwwwk', 'kwwwwwwwk', 'kwwwwwkkkk', 'kwwkwwk', 'kwk kwwk', 'kk  kwwk', 'k    kwwk', '     kwwk', '      kk'].forEach((r, y) => [...r].forEach((c, x) => { if (c !== ' ') { g.fillStyle = c === 'k' ? '#0a0920' : '#fffbe8'; g.fillRect(x, y, 1, 1); } }));
  window.__cap = t => { cap.textContent = t || ''; cap.style.display = t ? '' : 'none'; }; window.__cur = (x, y) => { cur.style.display = x == null ? 'none' : ''; cur.style.transform = `translate(${x}px,${y}px)`; };
};
async function reel(name, dsf = 1, [from, to] = [0, Infinity]) {
  const c = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: dsf }), p = await c.newPage(), cdp = await c.newCDPSession(p), out = join(frames, name); mkdirSync(out, { recursive: true }); await p.addInitScript(CLOCK); let n = 0;
  const r = { p, async frame(clip) { await p.evaluate(ms => __step(ms), 1000 / FPS); if (n < from || n >= to) return void n++; const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 96, optimizeForSpeed: true, ...(clip && { clip: { ...clip, scale: W / clip.width } }) }); writeFileSync(join(out, String(n++).padStart(5, '0') + '.jpg'), Buffer.from(data, 'base64')); },
    async hold(s, f, clip) { const k = Math.round(s * FPS); for (let i = 0; i < k; i++) { if (f) await f(i / Math.max(1, k - 1), i); await r.frame(typeof clip === 'function' ? clip(i / k) : clip); } } };
  r.step = async k => { for (let i = 0; i < k; i++) await p.evaluate(() => __step(33)); }; return r;
}
const report = async (name, dsf, range) => { const r = await reel(name, dsf, range); await r.p.goto(REPORT); await ready(r.p); await r.p.evaluate(OVERLAY); await r.step(5); return r; };
const ease = t => t * t * (3 - 2 * t);
// walk to the grave, and find where on screen it stands
async function toGrave(r) { const { p } = r; await p.locator('#stones button', { hasText: HERO }).evaluate(b => b.focus()); await r.step(90); await p.keyboard.press('Escape'); await r.step(5);
  const g = await p.evaluate(([name, W]) => { const world = document.querySelector('#world'), c = document.querySelector('#card'), move = (x, y) => world.dispatchEvent(new PointerEvent('pointermove', { clientX: x, clientY: y, pointerType: 'mouse' }));
    for (let y = 700; y > 330; y -= 10) for (let x = 60; x < W - 60; x += 12) { move(x, y); if (!c.hidden && c.querySelector('h3').textContent === name) { move(4, 4); return { x: x + 6, y: y - 12 }; } } }, [HERO, W]);
  if (!g) throw Error('grave not found'); await r.step(3); return g; }

async function sceneGrave() { const r = await report('1', 2), g = await toGrave(r); await r.p.evaluate(() => { document.querySelector('#bar').style.visibility = document.querySelector('#where').style.visibility = 'hidden'; });
  const box = (w, cx, cy) => { const h = w * H / W; return { x: Math.min(W - w, Math.max(0, cx - w / 2)), y: Math.min(H - h, Math.max(0, cy - h / 2)), width: w, height: h }; };
  await r.p.evaluate(() => { __cap('One commit.'); const c = document.documentElement.lastElementChild.previousElementSibling; c.style.zoom = .25; });
  await r.hold(2.6, async () => { const q = box(W / 4, g.x, g.y); await r.p.evaluate(q => { const c = document.documentElement.lastElementChild.previousElementSibling; c.style.left = (q.x + 12) * 4 + 'px'; c.style.top = (q.y + 11) * 4 + 'px'; }, q); }, () => box(W / 4, g.x, g.y)); }

async function sceneTerminal() { const r = await reel('2'), { p } = r, lines = readFileSync(join(dir, '84.cast'), 'utf8').trim().split('\n').slice(1).map(l => JSON.parse(l)), mono = readFileSync(repo('site/src/fonts/dejavu-mono-subset.woff2')).toString('base64');
  const jersey = readFileSync(repo('web/src/fonts/jersey15.woff2')).toString('base64');
  await p.goto('about:blank'); await p.setContent(`<style>@font-face{font-family:M;src:url(data:font/woff2;base64,${mono})}@font-face{font-family:Jersey15;src:url(data:font/woff2;base64,${jersey})}html{background:#0a0920}#w{position:fixed;inset:0;overflow:hidden;background:#0d0b1e}pre{margin:0;padding:28px 0 28px 110px;font:20px/25px M;color:#d9d3ef;font-variant-ligatures:none}.a90{color:#9a92c0}.a31{color:#ef7f8e}.a32{color:#93b765}.a33{color:#ffd070}.a34{color:#7fb7de}.a35{color:#d0a6f2}.a36{color:#8fd6cf}.a1{color:#fffbe8}i{background:#ffd070}</style><div id=w><pre id=t></pre></div>`);
  await p.evaluate(() => Promise.all(['M', 'Jersey15'].map(f => document.fonts.load('20px ' + f, 'a█')))); await p.evaluate(OVERLAY);
  const paint = (s, cursor, top) => p.evaluate(([s, cursor, top]) => { // carriage return, erase line and colours are all ripgit uses
    const rows = ['']; for (const part of s.split(/(\r\n|\r|\x1b\[K)/)) { if (part === '\r\n') rows.push(''); else if (part === '\r') rows.back = true; else if (part === '\x1b[K') rows[rows.length - 1] = ''; else if (part) { if (rows.back) rows[rows.length - 1] = ''; rows[rows.length - 1] += part; } if (part && part !== '\r') rows.back = false; }
    const t = document.querySelector('#t'), w = document.querySelector('#w'); t.replaceChildren(); let cls = ''; for (const part of rows.join('\n').split(/(\x1b\[[\d;]*m)/)) { const m = /^\x1b\[([\d;]*)m$/.exec(part); if (m) { cls = 'a' + m[1].split(';').pop(); continue; } const e = document.createElement('span'); e.className = cls; e.textContent = part; t.append(e); } if (cursor) { const i = document.createElement('i'); i.textContent = ' '; t.append(i); }
    const max = t.offsetHeight - w.offsetHeight; w.scrollTop = top == null ? Math.max(0, max) : top * Math.max(0, max); }, [s, cursor, top]);
  const PS = '\x1b[35m~\x1b[0m $ ', CMD = 'ripgit ~/Developer'; 
  await r.hold(.4, (_, i) => paint(PS, true)); await r.hold(1.1, t => paint(PS + CMD.slice(0, Math.ceil(t * CMD.length)), true)); await r.hold(.35, () => paint(PS + CMD, true));
  const end = JSON.parse(readFileSync(join(dir, '84.cast'), 'utf8').split('\n')[0]).duration; // real time stamps, real speed
  await r.hold(end, (_, i) => paint(PS + CMD + '\r\n' + lines.filter(l => l[0] <= i / FPS).map(l => l[2]).join(''), true));
  const full = PS + CMD + '\r\n' + lines.map(l => l[2]).join('') + PS; await r.hold(1.3, () => paint(full, true)); await r.hold(.6, t => paint(full, true, 1 - ease(t))); await r.hold(2.4, () => paint(full, true, 0)); }

// The clock makes every run identical, so several pages can each capture a part of this scene.
async function sceneReport(range) { const r = await report('3', 1, range), { p } = r;
  await r.hold(3); const start = await p.evaluate(() => +document.querySelector('#walk').value);
  const g = await toGrave(r), cam = await p.evaluate(() => +document.querySelector('#walk').value); const slide = v => p.evaluate(v => { const w = document.querySelector('#walk'); w.value = v; w.dispatchEvent(new Event('input')); }, v);
  await slide(start); await r.step(90); await r.hold(1.6, t => slide(start + (cam - start) * ease(t))); await r.hold(.3);
  let c = { x: 900, y: 640 }; const move = async (to, s) => { const from = c; await r.hold(s, async t => { const q = ease(t), x = from.x + (to.x - from.x) * q, y = from.y + (to.y - from.y) * q; await p.mouse.move(x, y); await p.evaluate(([x, y]) => __cur(x, y), [x, y]); }); c = to; };
  await move(g, .8); await p.mouse.click(g.x, g.y); await r.hold(3.6);
  const box = await p.locator('#open-share').boundingBox(); await move({ x: box.x + box.width / 2, y: box.y + box.height / 2 }, .7); await p.mouse.click(c.x, c.y); await r.hold(.5); await p.evaluate(() => __cur()); await r.hold(3.2);
}

async function sceneEnd() { const r = await report('4'), { p } = r; await r.step(60); await p.evaluate(() => { document.querySelector('#title').textContent = 'Run ripgit'; for (const q of ['#line', '#facts']) document.querySelector(q).textContent = ''; });
  await r.hold(2.6, () => p.evaluate(() => dispatchEvent(new WheelEvent('wheel', { deltaX: 3 })))); }

async function video() {
  rmSync(frames, { recursive: true, force: true }); await Promise.all([sceneGrave(), sceneTerminal(), sceneEnd(), ...[[0, 150], [150, 300], [300, Infinity]].map(sceneReport)]); await encode(); }
async function encode() {
  const run = promisify(execFile), ins = ['1', '2', '3', '4'].flatMap(n => ['-framerate', String(FPS), '-i', join(frames, n, '%05d.jpg')]), join4 = end => ['-filter_complex', `[0:v]setsar=1[a];[1:v]setsar=1[b];[2:v]setsar=1[c];[3:v]setsar=1[d];[a][b][c][d]concat=n=4:v=1,${end}[v]`, '-map', '[v]', '-map_metadata', '-1'];
  await Promise.all([['rip.mp4', 'format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '24', '-movflags', '+faststart'], ['rip.webp', 'fps=10,scale=800:-1:flags=area', '-c:v', 'libwebp_anim', '-quality', '60', '-compression_level', '2', '-loop', '0']]
    .map(([f, filter, ...o]) => run('ffmpeg', ['-v', 'error', '-y', ...ins, ...join4(filter), ...o, images(f)])));
  for (const f of ['rip.mp4', 'rip.webp']) console.log(f, (statSync(images(f)).size / 1e6).toFixed(1) + ' MB'); }

await Promise.all([(all || want.includes('stills')) && stills(), (all || want.includes('video')) && video(), want.includes('encode') && encode()]); await b.close();
