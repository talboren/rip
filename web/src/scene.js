// The cemetery. Everything is painted once into wide low-resolution layers, then scrolled.
const SKY = ramp('#0a0920 #100e2b #171338 #201947 #2c2158 #3b2b69 #4e3879 #684a88 #875f94');
const MOON = ramp('#b89a86 #d8bd97 #ecd8a9 #f8ebc6 #fffbe8');
const HAZE = hex('#3d3270'), WARM = hex('#ffb45c');
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const LIVING = new Set(['active', 'young', 'dormant', 'finished']);

function paintSky(W, H, hz, mx, my, mr, seed) {
  const p = new Px(W, H), n = SKY.length - 1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const q = Math.min(1, y / hz), d = Math.hypot(x - mx, y - my), halo = Math.max(0, 1 - (d - mr) / (mr * 2.6));
    const wisps = (noise(x * .012 + seed % 97, y * .05, 3) - .5) * 1.5 * (1 - Math.abs(q - .55));
    let v = q ** 1.5 * (n - .6) + halo * halo * 2.6 + wisps; v = clamp(v, 0, n); const lo = Math.floor(v);
    p.set(x, y, SKY[v - lo > bayer(x, y) ? lo + 1 : lo]);
  }
  const r = rng(seed + 5), stars = [];
  for (let i = 0; i < W * hz / 210; i++) { const x = r() * W | 0, y = (r() ** 1.4) * hz * .9 | 0; if (Math.hypot(x - mx, y - my) < mr * 1.7) continue; const b = r(); p.set(x, y, mix(SKY[4], C.lilac, .25 + b * .6)); if (b > .93) stars.push([x, y, r() * 7]); }
  for (let y = -mr; y <= mr; y++) for (let x = -mr; x <= mr; x++) { const d = Math.hypot(x, y); if (d > mr + .2) continue;
    let v = 3.7 - d / mr * .5 + (x - y) / mr * .35; const a = noise(x * .085 + 40, y * .085 + 11, 8), c = noise(x * .2 + 4, y * .2, 9); if (a > .52) v -= (a - .52) * 6; if (c > .7) v -= .8; if (d > mr - 1.2) v -= .5;
    for (const [cx, cy, cr] of [[-.4, .35, .2], [.28, -.38, .15], [.38, .3, .11], [-.18, -.2, .1], [.05, .62, .12]]) { const e = Math.hypot(x / mr - cx, y / mr - cy); if (e < cr) v -= .75; else if (e < cr + 1.3 / mr && y / mr > cy) v += .6; }
    v = clamp(v, 0, 4); const lo = Math.floor(v); p.set(mx + x, my + y, MOON[v - lo > bayer(x + 64, y + 64) ? Math.min(4, lo + 1) : lo]); }
  return { px: p, stars };
}
function limb(p, x, y, a, len, w, c, r, tips) { // a crooked branch
  for (let i = 0; i < len; i++) { for (let q = 0; q < Math.max(1, w); q++) p.set(x + q - w / 2, y, q >= w - 1 && w > 1.6 ? c[1] : c[0]); x += Math.cos(a); y += Math.sin(a); a += (r() - .5) * .34; w *= .985; }
  if (len < 4) { tips && tips.push([x, y]); return; }
  const n = 2 + (r() < .35 ? 1 : 0); for (let i = 0; i < n; i++) limb(p, x, y, a + (i - (n - 1) / 2) * .85 + (r() - .5) * .4, len * (.6 + r() * .2), w * .62, c, r, tips);
}
function pine(p, x, base, h, c, r) { for (let y = 0; y < h; y++) { const t = y / h, w = (t * h * .23) * (.65 + .35 * ((y % 6) / 6)) + (r() < .4 ? 1 : 0); for (let i = -w; i <= w; i++) p.set(x + i, base - h + y, i > w - 1.5 ? c[1] : c[0]); } }
function paintRidge(W, H, base, amp, cols, seed, kind) { // seamless horizontally
  const p = new Px(W, H), r = rng(seed), top = x => { const a = x / W * Math.PI * 2; return base - amp * (.5 + .28 * Math.sin(a * 2 + seed) + .16 * Math.sin(a * 5 + seed * 2) + .06 * Math.sin(a * 11 + seed)); };
  const wrap = (x, f) => { f(x); if (x < 60) f(x + W); if (x > W - 60) f(x - W); };
  for (let x = 0; x < W; x++) { const y0 = Math.round(top(x)); for (let y = y0; y < H; y++) p.set(x, y, y < y0 + 1 ? cols[1] : (y - y0) / 26 > bayer(x, y) + .3 ? cols[2] : cols[0]); }
  if (kind === 'pines') for (let i = 0; i < W / 9; i++) { if (noise(i * .22, 1, seed) < .42) continue; const x = i * 9 + r() * 7, h = 9 + r() * 15, s = r() * 1e9; wrap(x, X => pine(p, X, top(x) + 3, h, cols, rng(s))); }
  if (kind === 'dead') {
    for (const [fx, h] of [[.12, 15], [.37, 12], [.63, 17], [.86, 13]]) { const s = r() * 1e9; wrap(fx * W, X => limb(p, X, top(fx * W) + 3, -Math.PI / 2 + .06, h, 4.4, cols, rng(s))); }
    const cx = Math.round(W * .5), y = Math.round(top(W * .5)) + 3; // the chapel
    p.rect(cx, y - 17, 24, 17, cols[0]); for (let i = 0; i < 9; i++) p.rect(cx - 2 + i, y - 17 - i, 28 - i * 2, 1, i ? cols[0] : cols[1]);
    p.rect(cx - 9, y - 32, 10, 32, cols[0]); for (let i = 0; i < 15; i++) p.rect(cx - 9 + (i >> 1) * .72, y - 32 - i, Math.max(1, 10 - i * .72), 1, cols[0]); p.rect(cx, y - 32, 1, 32, cols[1]); p.rect(cx - 4, y - 53, 1, 7, cols[0]); p.rect(cx - 5, y - 51, 3, 1, cols[0]);
    for (const [a, b] of [[4, 12], [11, 12], [18, 12], [-5, 26]]) { p.rect(cx + a, y - b, 2, 4, GOLD[2]); p.set(cx + a, y - b, GOLD[3]); }
  }
  return p;
}
function paintTree(seed, size, bloom, stone) { // a living project
  const r = rng(seed), h = Math.round(26 + size * 22), p = new Px(h + 22, h + 16), tips = [], bx = p.w / 2 | 0, by = p.h - 3;
  if (stone) p.blit(stone, bx - (stone.w >> 1), p.h - stone.h);
  limb(p, bx, by, -Math.PI / 2 + (r() - .5) * .12, h * .3, 4 + size * 2, [WOOD[1], WOOD[3]], r, tips);
  if (bloom) { const pal = bloom; const cy = by - h * .74, cw = h * .34, ch = h * .24, blobs = tips.map(([x, y]) => [clamp(x, bx - cw, bx + cw), clamp(y, cy - ch, cy + ch * .9)]); for (let i = 0; i < 20; i++) { const a = i * 2.4, q = Math.sqrt((i + .5) / 20); blobs.push([bx + Math.cos(a) * cw * q + r() * 2, cy + Math.sin(a) * ch * q]); }
    for (const [layer, c, rad, dx, dy] of [[0, 0, 5.4, -1, 2], [1, 1, 5, 0, 0], [2, 2, 3.6, 1, -1], [3, 3, 1.7, 2, -3]]) for (const [x, y] of blobs) { if (layer === 3 && (x < bx - cw * .3 || y > cy + ch * .2) || layer === 2 && y > cy + ch * .6) continue; const q = rad * (.8 + size * .4); for (let j = -q; j <= q; j++) for (let i = -q; i <= q; i++) if (Math.hypot(i, j * 1.2) < q - hash2(x + i | 0, y + j | 0, seed) * 1.6 && (layer < 2 || hash2(x + i | 0, y + j | 0, layer) > .35)) p.set(x + i + dx, y + j + dy, pal[c]); }
  } else for (const [x, y] of tips) if (r() < .3) p.set(x, y, LEAF[5]);
  p.foot = { x: bx, y: p.h - 2, w: 12, h: h + 6, ox: bx - h * .32, oy: 6, sw: h * .64, sh: h + 6 }; return p;
}
const BLOOMS = [ramp('#123440 #1f5552 #3a7c60 #7fb36f'), ramp('#3c2350 #7a4377 #b56a97 #f0b2bd'), ramp('#16304a #2a5570 #4d8a8c #9dcaa4'), ramp('#40263f #84503f #c1834b #f1c873')];
function paintYoung(seed) { const p = new Px(24, 30), r = rng(seed); p.rect(3, 26, 18, 3, SOIL[2]); p.rect(4, 25, 16, 1, SOIL[4]); p.rect(6, 24, 11, 1, SOIL[3]); p.rect(16, 8, 1, 17, WOOD[4]); p.rect(17, 8, 1, 17, WOOD[2]); p.rect(12, 14, 4, 1, C.bone);
  p.rect(11, 9, 1, 16, LEAF[4]); p.rect(10, 17, 1, 8, LEAF[3]); const leaf = (x, y, d) => { p.rect(x, y, 4, 2, LEAF[4]); p.rect(x + (d > 0 ? 1 : 0), y - 1, 4, 2, LEAF[5]); p.set(x + (d > 0 ? 4 : 0), y - 1, MOSS[4]); p.rect(x + 1, y - 1, 2, 1, MOSS[4]); };
  leaf(12, 19, 1); leaf(6, 16, -1); leaf(12, 12, 1); leaf(6, 9, -1); leaf(10, 6, 1); if (r() < .6) { p.rect(10, 3, 3, 3, [C.rose, C.yolk, C.lilac][seed % 3]); p.set(11, 4, C.bone); } p.foot = { x: 11, y: 28, w: 18, h: 25, ox: 3, oy: 2, sw: 18, sh: 27 }; return p; }
function paintFinished(seed) { const R = STONES.marble, p = new Px(23, 46); p.rect(2, 41, 19, 4, R[2]); p.rect(2, 41, 19, 1, R[5]); p.rect(4, 38, 15, 3, R[3]); p.rect(4, 38, 15, 1, R[6]); for (let y = 17; y < 38; y++) for (let x = 6; x < 17; x++) p.set(x, y, R[clamp(1 + (x - 6) * .42 + ((x & 1) ? 0 : 1) + (bayer(x, y) > .6 ? 1 : 0) | 0, 1, 5)]); p.rect(4, 14, 15, 3, R[4]); p.rect(4, 14, 15, 1, R[6]); p.rect(6, 11, 11, 3, WOOD[2]); p.rect(5, 10, 13, 1, WOOD[5]); p.foot = { x: 11, y: 44, w: 19, h: 36, ox: 2, oy: 2, sw: 19, sh: 42 }; p.flame = [11, 9]; return p; }

// bitmap text: rasterise the embedded pixel fonts at their native size, then threshold
const textCache = new Map();
function pixText(str, font, col) { const key = font + '|' + str + '|' + col; let e = textCache.get(key); if (e) return e;
  const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); g.font = font; const w = Math.ceil(g.measureText(str).width) + 4, size = parseInt(font); c.width = w; c.height = Math.ceil(size * 1.5); g.font = font; g.textBaseline = 'alphabetic'; g.fillText(str, 1, size);
  const im = g.getImageData(0, 0, c.width, c.height), p = new Px(c.width, c.height); let x0 = w, x1 = 0, y0 = 999, y1 = 0; for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (im.data[(y * p.w + x) * 4 + 3] > 127) { p.set(x, y, col); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const q = new Px(Math.max(1, x1 - x0 + 1), Math.max(1, y1 - y0 + 1)); for (let y = 0; y < q.h; y++) for (let x = 0; x < q.w; x++) if (p.a(x + x0, y + y0)) q.set(x, y, col); q.base = size - y0; if (textCache.size > 400) textCache.clear(); textCache.set(key, q); return q; }

// a few words per board, so it makes sense before anyone touches it
const BOARD = { rebound: ['replaced', 'within a day'], second_week: ['got past', 'the first week'], january: ['never saw', 'February'], final_words: ['said it was', 'final'], one_commit: ['one commit', 'only'], long_gap: ['of silence,', 'then a commit'], weekend_only: ['weekends', 'only'], readme_only: ['just a', 'README'], older_deaths: ['older ones', 'went quiet too'], after_midnight: ['began after', 'midnight'] };
function boardLines(id, S) { if (id === 'last_words') { const l = S.common_last; return l && l.generic === true && String(l.text).length < 20 ? ['last words:', '“' + l.text + '”'] : ['had the same', 'last words']; } return Object.hasOwn(BOARD, id) ? BOARD[id] : []; }
function paintLandmark(ins, S) { // statistics as things you walk past
  const R = STONES.marble, id = ins.id || '';
  if (id === 'after_midnight' || id === 'peak_hour') { const B = STONES.slate, p = new Px(38, 88); // clock tower
    for (let y = 26; y < 84; y++) for (let x = 7; x < 31; x++) { const e = x > 28 ? 5 : x < 9 ? 1 : 2 + (x - 7) / 14; const brick = ((y % 5) === 0 || ((x + ((y / 5 | 0) % 2) * 4) % 8) === 0) ? -1 : 0; p.set(x, y, B[clamp(Math.floor(e + brick + (bayer(x, y) > .7 ? 1 : 0)), 0, 6)]); }
    for (let i = 0; i < 20; i++) { const w = 1 + i * .72; for (let x = -w; x <= w; x++) p.set(19 + x, 5 + i, x > w - 1.5 ? B[5] : (i % 4 === 3 ? B[0] : B[1])); } p.rect(19, 0, 1, 6, GOLD[2]); p.rect(4, 25, 30, 2, B[4]); p.rect(4, 25, 30, 1, B[6]); p.rect(4, 82, 30, 5, B[2]); p.rect(4, 82, 30, 1, B[5]);
    for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) { const d = Math.hypot(x, y); if (d < 9.4) p.set(19 + x, 39 + y, d > 8 ? B[0] : d > 7 ? GOLD[2] : GOLD[4]); }
    const a = ((S.peak_hour ?? 0) % 12) / 12 * Math.PI * 2 - Math.PI / 2; for (let i = 0; i < 5; i++) p.set(19 + Math.cos(a) * i + .5, 39 + Math.sin(a) * i + .5, C.ink); for (let i = 0; i < 7; i++) p.set(19, 39 - i, C.ink);
    p.rect(15, 70, 8, 12, C.ink); p.rect(16, 69, 6, 1, C.ink); p.rect(17, 55, 4, 7, GOLD[1]); p.rect(18, 56, 3, 5, GOLD[3]); p.foot = { x: 19, y: 86, w: 30, h: 84, ox: 5, oy: 2, sw: 28, sh: 84 }; return p; }
  if (/lang/.test(id)) { const p = new Px(66, 58); // family crypt
    for (let i = 0; i < 13; i++) { const w = 31 - (12 - i) * 2.3; for (let x = -w; x <= w; x++) p.set(33 + x, 4 + i, i === 12 ? R[2] : Math.abs(x) > w - 2.5 ? (x > 0 ? R[6] : R[3]) : R[2]); } p.rect(2, 17, 62, 3, R[4]); p.rect(2, 17, 62, 1, R[6]);
    for (let y = 20; y < 50; y++) for (let x = 5; x < 61; x++) p.set(x, y, R[bayer(x, y) > .5 ? 1 : 2]); for (const cx of [6, 17, 43, 54]) for (let y = 20; y < 50; y++) for (let x = 0; x < 6; x++) p.set(cx + x, y, R[[2, 4, 3, 5, 4, 6][x] - (y > 40 && bayer(x, y) > .5 ? 1 : 0)]);
    p.rect(25, 24, 16, 26, C.ink); p.rect(26, 23, 14, 1, C.ink); for (let x = 27; x < 40; x += 3) p.rect(x, 25, 1, 25, WOOD[3]); p.rect(26, 36, 14, 1, WOOD[3]); p.rect(31, 30, 3, 5, GOLD[2]); p.rect(32, 31, 2, 3, GOLD[4]); p.rect(1, 50, 64, 3, R[3]); p.rect(1, 50, 64, 1, R[6]); p.rect(0, 53, 66, 4, R[2]); p.rect(0, 53, 66, 1, R[5]);
    p.foot = { x: 33, y: 56, w: 62, h: 52, ox: 2, oy: 4, sw: 62, sh: 53 }; return p; }
  // everything else is a painted board
  const head = pixText(String(ins.headline ?? '').slice(0, 14), '18.667px Jersey10', C.ink), notes = boardLines(id, S).map(l => pixText(l, '8px Tiny5', C.ink));
  const w = Math.max(34, head.w + 14, ...notes.map(n => n.w + 10)), bh = notes.length ? 19 + notes.length * 8 : 21, p = new Px(w + 4, bh + 16);
  for (const x of [7, w - 8]) { p.rect(x, 6, 3, bh + 8, WOOD[2]); p.rect(x + 2, 6, 1, bh + 8, WOOD[4]); }
  for (let y = 4; y < 4 + bh; y++) for (let x = 1; x < w; x++) p.set(x, y, y === 4 ? hex('#e2bd8a') : y === 3 + bh || (notes.length ? y === 20 : y === 14) ? WOOD[2] : x > w - 2 ? hex('#d9b080') : !notes.length && hash2(x >> 3, y, 4) > .8 ? WOOD[4] : WOOD[5]);
  p.blit(head, Math.round((w - head.w) / 2), notes.length ? 8 : Math.round(14.5 - head.h / 2)); notes.forEach((n, i) => p.blit(n, Math.round((w - n.w) / 2), 28 + i * 8 - n.base));
  p.face = [1, 4, w, 4 + bh]; p.foot = { x: w / 2, y: bh + 13, w, h: bh + 10, ox: 1, oy: 4, sw: w, sh: bh + 9 }; return p;
}
function paintLantern() { const p = new Px(11, 34); p.rect(2, 4, 1, 29, C.K || WOOD[0]); p.rect(3, 4, 1, 29, STONES.slate[3]); p.rect(3, 4, 6, 1, STONES.slate[4]); p.rect(1, 31, 4, 2, STONES.slate[1]); p.rect(8, 5, 1, 2, STONES.slate[2]); p.rect(6, 7, 5, 1, STONES.slate[2]); p.rect(6, 8, 5, 6, STONES.slate[0]); p.rect(7, 8, 3, 6, GOLD[2]); p.rect(8, 9, 1, 4, GOLD[4]); p.rect(6, 14, 5, 1, STONES.slate[2]); return p; }

// Rows slide past each other as you walk, so a stone that is clear of a board now may cover it three steps later.
// Every item knows the box it draws in, relative to where it stands; every board knows its face.
function drawnBox(it) {
  const { px, t } = it, f = px.foot, fx = Math.round(f.x); let x0 = px.w, x1 = 0, y0 = px.h; for (let y = 0; y < px.h; y++) for (let x = 0; x < px.w; x++) if (px.a(x, y)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); }
  const b = { l: x0 - fx, r: x1 - fx, t: y0 - f.y }; if (px.flame) b.t -= 9;
  if (it.kind === 'stone') { b.l = Math.min(b.l, -f.w / 2 - 3); b.r = Math.max(b.r, f.w / 2 + 4); b.t = Math.min(b.t, -f.h - 5); if (t.risen) { b.r = Math.max(b.r, 22); b.t = Math.min(b.t, -f.h - 12); } }
  return b;
}
// would something at x (box b, ground y, row speed p) cover this board from any place on the walk where the board can be seen?
function covers(x, y, p, b, sign, W, L, pad = 2) {
  const [fl, ft, fr, fb] = sign.px.face, sx = sign.x - Math.round(sign.px.foot.x), sy = sign.y - sign.px.foot.y, sp = sign.row.p;
  if (y + b.t - pad >= sy + fb || y <= sy + ft) return false;
  const c0 = Math.max(0, (sx + fl - W) / sp), c1 = Math.min(L, (sx + fr) / sp); if (c0 > c1) return false;
  const d0 = c0 * (p - sp), d1 = c1 * (p - sp); return x + b.r + pad > sx + fl + Math.min(d0, d1) && x + b.l - pad < sx + fr + Math.max(d0, d1);
}

class Scene {
  constructor(data, W, H, o = {}) { this.pathDrop = o.bar || 0;
    this.data = data; this.W = W; this.H = H; this.o = o; const S = data.summary || {}, P = data.projects || [];
    this.seed = hash(String(S.started) + (data.period?.label || '') + P.length);
    const tall = H > W * 1.15; this.tall = tall;
    this.hz = Math.round(o.hz ?? H * (tall ? .44 : .45)); const mr = this.mr = o.mr ?? Math.round(clamp(Math.min(W, H) * (tall ? .17 : .15), 20, 62));
    this.mx = Math.round(o.mx ?? W * (tall ? .73 : .75)); this.my = Math.round(o.my ?? this.hz * (tall ? .62 : .46));
    const sk = paintSky(W, H, this.hz, this.mx, this.my, mr, this.seed); this.sky = sk.px.canvas(); this.stars = sk.stars;
    const TW = this.TW = Math.max(640, W + 80);
    this.ridges = [[paintRidge(TW, this.hz + 40, this.hz - 2, 46, ramp('#4a3a7c #7a5f9c #3a2f6c'), 11, 'far'), .05], [paintRidge(TW, this.hz + 40, this.hz + 3, 30, ramp('#2f2961 #54478a #292659'), 23, 'pines'), .12], [paintRidge(TW, this.hz + 40, this.hz + 8, 16, ramp('#1c1c48 #40407c #1b1f4a'), 37, 'dead'), .24]].map(([p, k]) => ({ c: p.canvas(), k }));
    this.layout(P, S); this.paintRows(); this.fog = [this.paintFog(1), this.paintFog(2)]; this.front = o.card ? null : this.paintFront();
  }
  layout(P, S) {
    const { W, H, hz, o } = this, dead = P.filter(p => p.status === 'abandoned').sort((a, b) => (a.died ?? 0) - (b.died ?? 0)), live = o.noLiving ? [] : P.filter(p => LIVING.has(p.status));
    const N = dead.length, foot = this.pathH = (o.pathH ?? 27) + this.pathDrop, land = H - foot - hz;
    const R = o.rows ?? clamp(Math.round(land / 33), 3, 7); 
    const kMax = o.k ?? (N <= 2 ? 1.65 : N <= 8 ? 1.35 : 1.12), kMin = kMax * (o.kr ?? .6);
    this.rows = Array.from({ length: R }, (_, i) => { const t = R === 1 ? 1 : i / (R - 1), e = t ** 1.12; return { i, t, y: Math.round(hz + 15 + e * (land - 17)), k: kMin + (kMax - kMin) * t, p: o.flat ? 1 : .62 + .38 * t, items: [], need: 0 }; });
    const rows = this.rows, gap = o.gap ?? 9;
    const make = (kind, ref, px) => ({ kind, ref, px, w: px.foot.w });
    const put = (it, r) => { it.row = r; r.items.push(it); r.need += it.w + gap; };
    const est = Math.max(0, N * 30 / R - W); const cap = r => W + est * r.p;
    const marks = o.noMarks ? [] : (this.data.insights || []).slice(0, Math.min(11, Math.floor((N + 14) / 12)));
    if (!o.noMarks && N > 9 && S.peak_hour != null && (S.commits_total ?? 0) >= 10 && !marks.some(m => m.id === 'after_midnight')) { const h = S.peak_hour, t = (h % 12 || 12) + (h < 12 ? ' am' : ' pm'); marks.push({ id: 'peak_hour', headline: t, text: `The clock stopped at ${t}, the hour you committed most.` }); }
    const tower = marks.findIndex(m => m.id === 'peak_hour' || m.id === 'after_midnight'), clock = tower < 0 ? null : marks.splice(tower, 1)[0], clockAt = Math.floor(Math.min(N * .5, .43 * W * R / 30));
    const every = N / (marks.length + .4) || 1; let mi = 0;
    const board = i => rows[R < 4 ? 1 : 1 + (i * 2 + 1) % (R - 2)] || rows[0];
    dead.forEach((d, i) => {
      if (mi < marks.length && i >= (mi + .45) * every) { const px = paintLandmark(marks[mi], S); put(make('mark', marks[mi], px), px.h > 56 ? rows[Math.min(1, R - 1)] : board(mi)); mi++; }
      if (clock && i === clockAt) put(make('mark', clock, paintLandmark(clock, S)), rows[Math.min(1, R - 1)]);
      const t = traits(d); if (d.id === S.longest && ['round', 'gothic', 'pillar', 'scroll', 'celtic', 'obelisk'].includes(t.shape)) t.shape = 'angel';
      let r = rows[0], bestV = 1e9; const pool = N <= 2 ? [rows[Math.max(0, R - 2)]] : N <= 8 ? rows.filter((_, q) => q % 2 === (R - 1) % 2) : rows; for (const q of pool) { const v = (q.need + 20) / cap(q) + hash2(i, q.i, 77) * .05; if (v < bestV) { bestV = v; r = q; } }
      const it = make('stone', d, drawStone(t, r.k)); it.t = t; put(it, r);
    });
    for (; mi < marks.length; mi++) { const px = paintLandmark(marks[mi], S); put(make('mark', marks[mi], px), px.h > 56 ? rows[0] : board(mi)); }
    if (!N && !o.card) put(make('mark', { id: 'vacancy', headline: 'Vacancy', text: 'Nothing here has gone quiet. The plots are dug and waiting.' }, paintLandmark({ headline: 'Vacancy' }, S)), rows[Math.max(0, R - 2)]);
    if (N <= 2) this.pits = [[.3, R - 1], [.62, R - 1], [.16, R - 3]].filter(([, i], q) => i >= 0 && (!live.length || !q));
    const needA = rows.map(r => r.need); rows.forEach(r => { r.nA = r.items.length; r.need = 0; });
    const order = { finished: 0, dormant: 1, active: 2, young: 3 }; live.sort((a, b) => order[a.status] - order[b.status] || (a.born ?? 0) - (b.born ?? 0));
    live.forEach((d, i) => { const h = hash(d.id + 'tree'), size = clamp(Math.log10(Math.max(1, d.commits || 1)) / 2.5, 0, 1); let px;
      if (d.status === 'finished') px = paintFinished(h); else if (d.status === 'young') px = paintYoung(h);
      else { const back = (d.resurrections || 0) > 0 ? drawStone({ ...traits(d), shape: 'slant', offerings: [], tilt: 1, crack: 1, moss: .6 }, .9) : null; px = paintTree(h, size, d.status === 'active' ? BLOOMS[hash(d.language || '') % BLOOMS.length] : null, back); px.foot.w = d.status === 'active' ? 30 + size * 12 : 24 + size * 8; }
      let r = rows[0], b = 1e9; for (const q of live.length < 12 && R > 3 ? rows.filter((_, q) => q % 2 === (R - 1) % 2) : rows) { const v = q.need / cap(q) + (px.h > 40 && q.i > R - 2 ? .1 : 0) + hash2(i, q.i, 5) * .03; if (v < b) { b = v; r = q; } } put(make(d.status, d, px), r); });
    const m = o.margin ?? 12, mr = o.right ?? m, hasB = live.length > 0, needB = rows.map(r => r.need);
    let cg = 0, L = 0; if (hasB) { rows.forEach((r, i) => cg = Math.max(cg, (needA[i] + m + 24 - W / 2) / r.p)); cg = Math.max(0, cg + (N > 8 ? 12 : 0)); rows.forEach((r, i) => L = Math.max(L, (needB[i] + 58 + m - W / 2 + cg * r.p) / r.p)); L = Math.max(L, cg); } else rows.forEach((r, i) => L = Math.max(L, (needA[i] + m + mr - W) / r.p));
    if (o.fit) { L = 0; cg = 0; }
    const arrange = () => { this.L = Math.ceil(Math.max(0, L)); this.gate = hasB && !o.fit ? cg : null; this.signs = []; let short = '';
      rows.forEach((r, i) => { r.w = Math.ceil(W + this.L * r.p); const g = W / 2 + cg * r.p + this.gateLean(i); const spans = o.fit && !N ? [[m, r.w - mr, r.items, needB[i]]] : hasB ? [[m, g - 8, r.items.slice(0, r.nA), needA[i]], [g + 26, r.w - mr, r.items.slice(r.nA), needB[i]]] : [[m, r.w - mr, r.items, needA[i]]];
        spans.forEach(([a, b, list, need], half) => { if (!this.fillRow(r, a, b, list, need, gap)) short ||= half ? 'garden' : 'graves'; }); });
      return short; };
    // if the boards need more open ground than there is, the walk gets longer
    for (let i = 0, short; i < 200 && (short = arrange() || (this.gate != null && rows.some(r => this.inSky(this.gateX(r), r.y, r.p, this.gateBox(r))) ? 'graves' : '')); i++) { const d = W * .05; if (short === 'graves' && hasB) cg += d; L += d; }
    this.items = rows.flatMap(r => r.items); this.stones = this.items.filter(i => i.kind === 'stone').sort((a, b) => (a.ref.died ?? 0) - (b.ref.died ?? 0));
    this.nav = [...this.items].sort((a, b) => this.camFor(a) - this.camFor(b) || a.row.i - b.row.i);
  }
  fillRow(r, a, b, list, need, gap) { // spread a row evenly, then step aside wherever a board would be covered
    const { W, L, o } = this, n = list.length, each = ((b - a) - (need - n * gap)) / (n || 1), alone = !o.card && this.gate == null && this.data.projects.filter(p => p.status === 'abandoned').length === 1;
    const spread = s => { let x = a; list.forEach((it, j) => { const e = each * s, jit = (hash2(j, r.i, 31) - .5) * Math.max(0, Math.min(e * .7, 26)); it.x = Math.round(x + e / 2 + it.w / 2 + jit); x += it.w + e; it.y = r.y + Math.round((hash2(j, r.i, 9) - .3) * 5); if (alone) it.x = Math.round(W * (it.kind === 'stone' ? .5 : .24)); }); };
    if (o.card) { spread(1); return true; }
    const signs = this.signs.length; for (const s of [1, .75, .5, .25, 0]) {
      spread(s); this.signs.length = signs; let edge = a, ok = true; const queue = [...list], slots = list.map(it => it.x - it.w / 2);
      for (let j = 0; j < n && ok; j++) { const start = it => clamp(slots[j] + it.w / 2, edge + it.w / 2, Math.max(edge + it.w / 2, b - it.w / 2)), under = it => this.inSky(start(it), it.y, r.p, it.box ||= drawnBox(it));
        const next = under(queue[0]) ? Math.max(0, queue.findIndex(q => !under(q))) : 0, it = queue.splice(next, 1)[0], lo = edge + it.w / 2, hi = b - it.w / 2, want = start(it); // too tall for the words above: let a shorter one go first
        const free = x => { it.x = x; return !this.inSky(x, it.y, r.p, it.box) && !this.signs.some(q => covers(x, it.y, r.p, it.box, q, W, L)) && !(it.px.face && (list.some(q => !queue.includes(q) && q !== it && covers(q.x, q.y, r.p, q.box, it, W, L)) || this.gateCovers(it) || this.badView(it))); };
        ok = false; for (let d = 0; !ok && (want + d <= hi || want - d >= lo); d++) ok = want + d <= hi && free(Math.round(want + d)) || d > 0 && want - d >= lo && free(Math.round(want - d));
        edge = it.x + it.w / 2 + Math.min(gap, 5); if (it.px.face) this.signs.push(it); }
      if (ok) return true;
    }
    return false;
  }
  gateBox(r) { return { l: -23, r: 23, t: -Math.round(25 * r.k) - 2 }; }
  gateX(r) { return Math.round(this.W / 2 + this.gate * r.p + 9 + this.gateLean(r.i)); }
  gateCovers(sign) { return this.gate != null && this.rows.some(r => r.i > sign.row.i && covers(this.gateX(r), r.y, r.p, this.gateBox(r), sign, this.W, this.L)); }
  badView(sign) { const [fl, , fr] = sign.px.face, x = sign.x - Math.round(sign.px.foot.x); return x + fl < this.W && x + fr > this.W - 2; } // the opening view is the one people share: no board cut off by its edge
  inSky(x, y, p, b) { // does it reach up into the title and the lines under it, before they fade?
    const { W, L } = this, away = L > W * .4 ? W * .3 : L; return (this.o.head || []).some(([l, , r, bottom]) => y + b.t < bottom + 3 && x + b.l - away * p < r + 5 && x + b.r > l - 5);
  }
  gateLean(i) { return Math.round(((this.rows.length - 1) / 2 - i) * 12); } // the wall runs back at an angle
  camFor(it) { return (it.x - this.W / 2) / it.row.p; }
  camClamp(c) { return clamp(c, 0, this.L); }
  groundY(r, x) { return Math.round(r.y + 2.2 * Math.sin(x * .021 + r.i * 2.1) + 1.5 * Math.sin(x * .057 + r.i)); }
  paintRows() {
    const { rows, H, o } = this; this.lamps = []; this.flames = []; this.ghosts = [];
    const lantern = paintLantern();
    rows.forEach((r, ri) => {
      const next = rows[ri + 1], top = r.y - 98, bottom = next ? next.y + 12 : H, h = bottom - top; r.top = top; const p = new Px(r.w, h), haze = (1 - r.t) * .55, rr = rng(ri * 99 + 7);
      const G = [mix(LEAF[0], HAZE, haze * .6), mix(LEAF[1], HAZE, haze), mix(LEAF[2], HAZE, haze), mix(LEAF[3], HAZE, haze * .9), mix(LEAF[4], HAZE, haze * .75), mix(LEAF[5], HAZE, haze * .55)], last = ri === rows.length - 1;
      const pathTop = H - this.pathH + 8;
      const gy = new Int16Array(r.w); for (let x = 0; x < r.w; x++) gy[x] = this.groundY(r, x) - 12;
      for (let x = 0; x < r.w; x++) for (let y = gy[x]; y < bottom; y++) { const d = y - gy[x], n = noise(x * .045, y * .13, ri + 60) * .7 + noise(x * .22, y * .4, ri + 61) * .3; let v = 3.1 - d * (last ? .035 : .055) + (n - .5) * 2.6; if (d === 0) v = 5; else if (d === 1) v = 4; v = clamp(v, 0, 5); const lo = Math.floor(v); let c = G[v - lo > bayer(x, y) ? Math.min(5, lo + 1) : lo];
        if (last && !o.card) { const e = pathTop + Math.sin(x * .05) * 1.5 + noise(x * .2, 3, 5) * 3; if (y > e && y < e + 16) { const q = y - e; c = SOIL[clamp((q < 1.5 ? 1 : 2.4 + (noise(x * .16, y * .5, 8) - .5) * 3) + (bayer(x, y) > .6 ? 1 : 0) | 0, 1, 4)]; } }
        p.set(x, y - top, c); }
      // blades along the crest
      for (let x = 0; x < r.w; x++) { const q = noise(x * .09, 2, ri); if (rr() < .25 + q * .5) { const n = 1 + (q * 4 * rr() | 0); for (let j = 1; j <= n; j++) p.set(x + (j > 2 ? 1 : 0), gy[x] - top - j, G[j === n ? 5 : 4]); } }
      // things in the grass
      for (let i = 0; i < r.w / 7; i++) { const x = rr() * r.w | 0, y = gy[x] + 4 + rr() * Math.max(4, Math.min(34, (next ? next.y - r.y : 20))) | 0, z = rr(); if (last && !o.card && y > pathTop - 3) continue; if (z < .62) { p.set(x, y - top, G[5]); p.set(x, y - top - 1, G[4]); p.set(x + 1, y - top, G[4]); p.set(x + 2, y - top - 1, G[5]); p.set(x + 2, y - top, G[3]); } else if (z < .76) { const c = [C.rose, C.lilac, C.bone, C.yolk][rr() * 4 | 0]; p.set(x, y - top - 2, mix(c, HAZE, haze * .6)); p.set(x, y - top - 1, G[4]); } else if (z < .82) { p.rect(x, y - top, 3, 1, mix(STONES.slate[3], HAZE, haze)); p.rect(x, y - top - 1, 2, 1, mix(STONES.slate[4], HAZE, haze)); } }
      if (this.gate != null) this.paintGate(p, this.gateX(r), top, r, haze);
      for (const [fx, i] of this.pits || []) if (i === ri && !o.card) this.paintPit(p, Math.round((this.gate != null ? .42 : 1) * fx * this.W), r.y - top, r.k, G);
      const lamps = []; if (!o.noLamps) { const step = o.lampStep ?? (this.tall ? 150 : 190); if (last && !o.card) for (let x = (this.tall ? 34 : 62); x < r.w; x += step) lamps.push([x, pathTop + 3]); else if (ri % 2 === (rows.length % 2 ? 1 : 0) || o.card) for (let x = 110 + ri * 53; x < r.w; x += step * 1.35) lamps.push([x, r.y + 3]); }
      for (const l of lamps) for (const it of r.items) if (it.kind !== 'stone' && it.kind !== 'dormant' && Math.abs(l[0] - it.x) < it.w / 2 + 6) l[0] = it.x + it.w / 2 + 9;
      // a lantern steps aside for any board, here or further back, or stays in the shed
      if (!o.card) for (let i = lamps.length - 1; i >= 0; i--) { const [x0, y] = lamps[i], box = { l: -3, r: 8, t: -32 }, clear = x => x > 4 && x < r.w - 8 && !this.inSky(x, y, r.p, box) && !lamps.some((q, k) => k !== i && Math.abs(q[0] - x) < 60) && !this.signs.some(q => q.row.i <= ri && covers(x, y, r.p, box, q, this.W, this.L, 8)) && !r.items.some(q => q.kind === 'mark' && Math.abs(x - q.x) < q.w / 2 + 6); let d = 0; while (d < 90 && !clear(x0 + d) && !clear(x0 - d)) d++; if (d === 90) lamps.splice(i, 1); else lamps[i][0] = clear(x0 + d) ? x0 + d : x0 - d; }
      const list = [...r.items].sort((a, b) => a.y - b.y);
      for (const it of list) { const f = it.px.foot, X = it.x - Math.round(f.x), Y = it.y - top - f.y; it.X = X; it.Y = Y + top; const hz = haze * (it.kind === 'stone' ? .62 : .5);
        const sp = new Px(it.px.w, it.px.h); sp.d.set(it.px.d); if (hz > .02) sp.tint(HAZE, hz); it.spr = sp;
        // moon shadow falls toward us and to the left
        for (let j = 0; j < Math.min(13, f.h * .4); j++) for (let i = -2; i < f.w * .96; i++) { const x = it.x - f.w / 2 + i - j * .7, y = it.y - top + j; if (p.a(x | 0, y) && bayer(x | 0, y + top) > j / 17) p.set(x, y, G[0], 190); }
        if (it.kind === 'stone' && (it.t.offerings.includes('fresh') || it.t.risen)) for (let j = 0; j < 6; j++) { const w = f.w * .56 - Math.abs(j - 2.5) * 2.2; for (let i = -w; i < w; i++) p.set(it.x + i - 2, it.y - top + j - 1, SOIL[clamp((j < 1 ? 4 : 3) - (hash2(i | 0, j, it.t.seed) > .6 ? 1 : 0), 1, 4)]); }
        p.blit(sp, X, Y);
        for (let x = it.x - f.w / 2 - 3; x < it.x + f.w / 2 + 2; x++) if (hash2(x | 0, ri, 71) < .55) { const n = 1 + (hash2(x | 0, ri, 72) * 4 | 0); for (let j = 0; j < n; j++) p.set(x, it.y - top + 1 - j, G[j === n - 1 ? 5 : j ? 4 : 3]); }
        if (it.kind === 'stone') { let side = 1; for (const q of it.t.offerings) { const s = SPR[q]; if (!s || r.k < .55) continue; const w = s[0].length, x = Math.round(it.x + (side > 0 ? f.w / 2 - w + 3 : -f.w / 2 - 2)); const y = it.y - top + 3 - s.length; const g = new Px(w, s.length).sprite(s, PAL, 0, 0); if (hz > .02) g.tint(HAZE, hz * .7); p.blit(g, x, y); if (q === 'candle') { this.flames.push({ r, x: x + 1, y: y + top - 1, s: it.t.seed % 9 }); lamps.push([x + 1, y + top + 2, 15]); } side = -side; }
          if (it.t.risen) this.ghosts.push({ r, x: it.x + 9, y: it.y - f.h - 9, s: it.t.seed % 7 });
          if (hash2(it.t.seed & 4095, 1, 6) < .05 && f.h > 24 && !['obelisk', 'angel', 'woodcross'].includes(it.t.shape)) p.sprite(SPR.crow, PAL, it.x - 3, it.y - top - f.h - 4); }
        if (it.px.flame) { this.flames.push({ r, x: X + it.px.flame[0], y: it.Y + it.px.flame[1], s: 3, big: 1 }); lamps.push([X + it.px.flame[0], it.Y + it.px.flame[1], 40]); }
        if (it.kind === 'mark' && it.px.h > 80) lamps.push([X + 19, it.Y + 39, 34]);
        if (it.kind === 'mark' && it.px.w === 66) lamps.push([X + 33, it.Y + 40, 26]);
      }
      for (const [x, y, small] of lamps) if (!small) { const s = new Px(lantern.w, lantern.h); s.d.set(lantern.d); if (haze) s.tint(HAZE, haze * .4); p.blit(s, x - 3, y - top - 32); this.lamps.push({ r, x: x + 5, y: y - 21, s: x % 11 }); }
      // lamplight is baked into the ground and stones it touches
      for (const [x, y, small] of lamps) { const rad = small || 50, cx = small ? x : x + 5, cy = (small ? y : y - 12) - top; for (let j = -rad; j <= rad; j++) for (let i = -rad; i <= rad; i++) { const X = cx + i | 0, Y = cy + j | 0; if (!p.a(X, Y)) continue; const d = Math.hypot(i, j * 1.35) / rad; if (d >= 1) continue; const l = Math.floor(((1 - d) ** 1.4) * 5 + bayer(X, Y)) / 5; if (l <= 0) continue; const q = (Y * p.w + X) * 4, D = p.d, lum = (D[q] + D[q + 1] + D[q + 2]) / 765; D[q] += l * (26 + 150 * lum); D[q + 1] += l * (12 + 78 * lum); D[q + 2] -= l * 22 * lum; } }
      r.c = p.canvas(); r.h = h;
    });
  }
  paintPit(p, X, y, k, G) { const w = Math.round(17 * Math.min(k, 1.3)), h = 9; for (let j = 0; j < h; j++) for (let i = -w; i <= w; i++) { const q = i + (j - h / 2) * -.8; if (Math.abs(i) > w - (j < 1 || j > h - 2 ? 2 : 0)) continue; p.set(X + q, y + j, j < 2 ? SOIL[1] : j === h - 1 ? SOIL[4] : C.ink); } for (let i = -11; i < 12; i++) { const t = 8 * Math.sqrt(1 - (i / 12) ** 2) + noise(i * .4, 1, X) * 2; for (let j = 0; j < t; j++) p.set(X + w + 14 + i, y + 6 - j, SOIL[j > t - 2 ? 4 : hash2(i, j, X) > .6 ? 2 : 3]); } const sx = X + w + 17; for (let j = 0; j < 17; j++) p.rect(sx, y - 19 + j, 1, 1, WOOD[j < 1 ? 5 : 4]); p.rect(sx - 2, y - 20, 5, 1, WOOD[5]); p.rect(sx - 2, y - 3, 5, 4, STONES.slate[4]); p.rect(sx - 2, y - 3, 5, 1, STONES.slate[6]); }
  paintGate(p, X, top, r, haze) { // the wall between the graves and the garden
    const h = Math.round(25 * r.k), q = new Px(46, h + 4), S = STONES.slate, W2 = 46; for (let x = 0; x < W2; x += 4) { if (x > 15 && x < 30) continue; q.rect(x, 5, 1, h - 3, S[1]); q.set(x + 1, 6, S[3]); q.set(x, 4, S[4]); } for (const y of [8, h - 5]) { q.rect(0, y, 16, 1, S[1]); q.rect(30, y, 16, 1, S[1]); }
    for (const x of [13, 28]) { for (let y = 3; y < h + 3; y++) for (let i = 0; i < 6; i++) q.set(x + i, y, S[clamp([1, 2, 3, 3, 4, 5][i] - (y % 5 === 0 ? 1 : 0), 0, 6)]); q.rect(x - 1, 2, 8, 2, S[4]); q.rect(x - 1, 2, 8, 1, S[6]); q.rect(x + 1, 0, 4, 2, S[5]); }
    q.tint(HAZE, haze * .6); p.blit(q, X - 23, this.groundY(r, X) - top - h + 2); }
  paintFog(seed) { const W = 512, H = 30, p = new Px(W, H), c = hex('#a9a4e0'); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const u = Math.min(1, x / 90), f = (X) => noise(X * .017, y * .085, seed) * .7 + noise(X * .06, y * .2, seed + 4) * .3; const n = f(x) * u + f(x + W) * (1 - u), v = (n - .43) * 4.4 * Math.sin(Math.PI * (y + .5) / H); const l = Math.floor(v * 3 + bayer(x, y)); if (l > 0) p.set(x, y, c, Math.min(3, l) * 20); } return p.canvas(); }
  paintFront() { const W = Math.max(512, this.W + 40), F = 22 + this.pathDrop, p = new Px(W, F), r = rng(4); this.frontH = F; for (let x = 0; x < W; x++) { const n = noise(x * .035, 0, 90) * 5 + 1 + this.pathDrop | 0; for (let y = F - n; y < F; y++) p.set(x, y, hex('#0a1020')); } for (let i = 0; i < W * .8; i++) { let x = r() * W, n = 2 + r() ** 2 * 10, d = (r() - .5) * .5; for (let j = 0; j < n; j++) p.set(x + d * j * j * .1, F - 1 - this.pathDrop - j, j > n - 3 ? hex('#1b2c40') : hex('#0a1020')); } return p.canvas(); }
  screenX(it, cam) { return it.x - Math.round(cam * it.row.p); }
  hit(x, y, cam, slop = 2) { for (let i = this.rows.length - 1; i >= 0; i--) { const r = this.rows[i], X = x + Math.round(cam * r.p); let best = null, bd = 1e9; for (const it of r.items) { const f = it.px.foot, a = it.X + f.ox, b = it.Y + f.oy; if (X >= a - slop && X <= a + f.sw + slop && y >= b - slop && y <= it.y + 4) { const d = Math.abs(X - it.x); if (d < bd) { bd = d; best = it; } } } if (best) return best; } return null; }
  outline(it) { if (it.out) return it.out; const s = it.spr, p = new Px(s.w + 2, s.h + 2); for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (!s.a(x - 1, y - 1) && (s.a(x, y - 1) || s.a(x - 2, y - 1) || s.a(x - 1, y) || s.a(x - 1, y - 2))) p.set(x, y, GOLD[4]); p.blit(s, 1, 1); for (let i = 0; i < p.d.length; i += 4) if (p.d[i + 3]) { p.d[i] = Math.min(255, p.d[i] * 1.14 + 10); p.d[i + 1] = Math.min(255, p.d[i + 1] * 1.1 + 7); } return it.out = p.canvas(); }
  draw(g, cam, t, sel, still) {
    const { W, H } = this, tick = still ? 0 : t; g.drawImage(this.sky, 0, 0);
    if (!still) for (const [x, y, s] of this.stars) { const v = Math.sin(t * 1.3 + s); if (v > .55) { g.fillStyle = '#fdfaf0'; g.fillRect(x, y, 1, 1); if (v > .93) { g.fillStyle = '#8f7fd0'; g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); g.fillStyle = '#fdfaf0'; g.fillRect(x, y, 1, 1); } } }
    for (const l of this.ridges) { let x = -(Math.round(cam * l.k) % this.TW); while (x < W) { g.drawImage(l.c, x, 0); x += this.TW; } if (l.k === .12) this.drawFog(g, 0, this.hz - 22, tick * 2 + cam * .12, W); }
    if (!this.o.card) this.bats(g, tick, still);
    this.rows.forEach((r, i) => {
      const off = Math.round(cam * r.p); g.drawImage(r.c, off, 0, W, r.h, 0, r.top, W, r.h);
      if (sel && sel.row === r) g.drawImage(this.outline(sel), sel.X - 1 - off, sel.Y - 1);
      for (const q of this.flames) if (q.r === r) this.flame(g, q.x - off, q.y, tick, q);
      for (const q of this.lamps) if (q.r === r) this.glow(g, q.x - off, q.y, tick, q.s);
      if (!this.o.card || this.o.ghosts) for (const q of this.ghosts) if (q.r === r) this.ghost(g, q.x - off, q.y, tick, q.s);
      if (i === this.rows.length - 1 && this.front) { this.keeper && this.keeper(g, cam, tick); let x = -Math.round(cam * 1.18) % this.front.width; while (x < W) { g.drawImage(this.front, x, H - this.frontH); x += this.front.width; } }
      if (i < this.rows.length - 1) this.drawFog(g, i & 1, r.y - 4, tick * (3 + i * 1.6) + i * 131 + cam * r.p, W);
    });
  }
  drawFog(g, k, y, off, W) { const c = this.fog[k]; let x = -Math.round(((off % 512) + 512) % 512); while (x < W) { g.drawImage(c, x, Math.round(y)); x += 512; } }
  flame(g, x, y, t, q) { if (x < -9 || x > this.W + 9) return; const f = Math.floor(t * 7 + q.s) % 3; const b = q.big; g.fillStyle = '#ef9a3f'; g.fillRect(x - (b ? 2 : 0), y - (b ? 4 : 1) - (f === 1 ? 1 : 0), b ? 5 : 1, b ? 5 : 2); g.fillStyle = '#ffd070'; g.fillRect(x - (b ? 1 : 0) + (f === 2 && b ? 1 : 0), y - (b ? 6 : 2) - (f ? 1 : 0), b ? 2 : 1, b ? 6 : 2); if (b) { g.fillStyle = '#fff2bd'; g.fillRect(x, y - 2, 1, 2); } }
  glow(g, x, y, t, s) { if (x < -40 || x > this.W + 40) return; const v = Math.sin(t * 9 + s) + Math.sin(t * 23 + s * 3), a = v > 1.2 ? .75 : 1; const c = glowSprite(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .55 * a; g.drawImage(c, x - 24, y - 24); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  ghost(g, x, y, t, s) { if (x < -9 || x > this.W + 9) return; ghostC ||= new Px(9, 11).sprite(SPR.ghost, PAL, 0, 0).canvas(); g.globalAlpha = .5 + .14 * Math.sin(t * 1.1 + s); g.drawImage(ghostC, Math.round(x + Math.sin(t * .7 + s) * 3), Math.round(y + Math.sin(t * 1.4 + s) * 2)); g.globalAlpha = 1; }
  bats(g, t, still) { batC ||= [0, 1].map(i => new Px(9, 5).sprite(SPR['bat' + i], PAL, 0, 0).canvas()); if (still) { [[-52, 13, 0], [-41, 4, 1], [-63, 1, 1]].forEach(([x, y, f]) => g.drawImage(batC[f], this.mx + x, this.my + y)); return; } const T = 19, u = (t + 14) % T; if (u > 8.5) return; for (let i = 0; i < 4; i++) { const v = (u - i * .35) / 7; if (v < 0 || v > 1.1) continue; const x = this.W * (1.05 - v * 1.15) + Math.sin(t * 2 + i * 2) * 6, y = this.my + (i % 2 ? 9 : -6) + Math.sin(t * 3.3 + i) * 7 - v * 14 + i * 3; g.drawImage(batC[Math.floor(t * 9 + i) & 1], Math.round(x), Math.round(y)); } }
}
let glowC, ghostC, batC;
function glowSprite() { if (glowC) return glowC; const p = new Px(49, 49); for (let y = 0; y < 49; y++) for (let x = 0; x < 49; x++) { const d = Math.hypot(x - 24, y - 24) / 24; if (d >= 1) continue; const l = Math.floor((1 - d) ** 2 * 5 + bayer(x, y) * .9); if (l > 0) p.set(x, y, [Math.min(255, l * 46), l * 23, l * 7], 255); } return glowC = p.canvas(); }
