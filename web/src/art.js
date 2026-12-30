// Pixel primitives and the gravestone generator. All artwork is drawn by this code.
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const ramp = s => s.split(' ').map(hex);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
const bayer = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
const hash2 = (x, y, s = 0) => { let h = Math.imul(x, 0x9E3779B1) ^ Math.imul(y, 0x85EBCA77) ^ Math.imul(s + 1, 0xC2B2AE3D); h = Math.imul(h ^ h >>> 15, 0x85EBCA6B); h = Math.imul(h ^ h >>> 13, 0xC2B2AE35); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
function noise(x, y, s = 0) { const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, f = u * u * (3 - 2 * u), g = v * v * (3 - 2 * v); const a = hash2(X, Y, s), b = hash2(X + 1, Y, s), c = hash2(X, Y + 1, s), d = hash2(X + 1, Y + 1, s); return a + (b - a) * f + (c - a) * g + (a - b - c + d) * f * g; }

class Px { // raw RGBA pixel buffer
  constructor(w, h) { this.w = w = Math.max(1, w | 0); this.h = h = Math.max(1, h | 0); this.d = new Uint8ClampedArray(w * h * 4); }
  set(x, y, c, a = 255) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= this.w || y >= this.h || !c) return; const i = (y * this.w + x) * 4, d = this.d; if (a === 255 || !d[i + 3]) { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = a; } else { const t = a / 255; d[i] += (c[0] - d[i]) * t; d[i + 1] += (c[1] - d[i + 1]) * t; d[i + 2] += (c[2] - d[i + 2]) * t; d[i + 3] = Math.max(d[i + 3], a); } }
  a(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : this.d[(y * this.w + x) * 4 + 3]; }
  get(x, y) { const i = (y * this.w + x) * 4; return [this.d[i], this.d[i + 1], this.d[i + 2]]; }
  rect(x, y, w, h, c, a) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c, a); }
  sprite(rows, pal, x, y, flip) { rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const c = pal[r[flip ? r.length - 1 - i : i]]; if (c) this.set(x + i, y + j, c); } }); return this; }
  blit(p, x, y) { for (let j = 0; j < p.h; j++) for (let i = 0; i < p.w; i++) { const a = p.a(i, j); if (a) this.set(x + i, y + j, p.get(i, j), a); } }
  tint(c, t) { const d = this.d; for (let i = 0; i < d.length; i += 4) if (d[i + 3]) { d[i] += (c[0] - d[i]) * t; d[i + 1] += (c[1] - d[i + 1]) * t; d[i + 2] += (c[2] - d[i + 2]) * t; } return this; }
  canvas() { const c = document.createElement('canvas'); c.width = this.w; c.height = this.h; c.getContext('2d').putImageData(new ImageData(this.d, this.w, this.h), 0, 0); return c; }
}

// dark -> light
const STONES = {
  slate: ramp('#15162f #232748 #363d66 #525d8a #7886ae #aab8d3 #e2eaf2'),
  marble: ramp('#1f2040 #363a60 #565d86 #808aae #aab4cc #d0d8e4 #f7f6ee'),
  sand: ramp('#1f1730 #3a2a45 #5c4358 #84646c #ab8a82 #cfb39c #f3e2c2'),
  plum: ramp('#17112e #2a2048 #433462 #61507f #8772a0 #b3a0c4 #e4d6ea'),
  moss: ramp('#101a2e #1c2d42 #2f4656 #48656c #6d8987 #9db3a6 #d8e2c8'),
  rust: ramp('#1b112a #351f38 #553444 #785050 #9a6f5f #c09b7c #ecd2a8'),
  basalt: ramp('#0c0d20 #171a34 #252a49 #383f62 #535c82 #7d88aa #bcc8de')
};
const WOOD = ramp('#170f22 #2c1a2c #4a2d36 #6e4740 #94684f #ba9068');
const MOSS = ramp('#12302f #1f4a3c #35694a #5c8f55 #93b765');
const SOIL = ramp('#130d20 #22162b #362337 #4e3545 #6b4c55');
const LEAF = ramp('#0b1a2a #113038 #1b4544 #2a5e4f #437b58 #74a067');
const GOLD = ramp('#6b2f3a #b8583a #ef9a3f #ffd070 #fff2bd');
const C = { ink: hex('#0a0a1c'), bone: hex('#f6ecd2'), rose: hex('#e0607a'), roseD: hex('#93385c'), lilac: hex('#c7b2f0'), white: hex('#fdfaf0'), yolk: hex('#f4c95a'), sky: hex('#7fb7de') };

const LANG_STONE = { TypeScript: 'slate', JavaScript: 'sand', Python: 'moss', Rust: 'rust', Go: 'marble', Ruby: 'plum', Swift: 'rust', C: 'basalt', 'C++': 'basalt', Shell: 'basalt', HTML: 'sand', CSS: 'plum', Java: 'rust', Kotlin: 'plum', Elixir: 'plum', Haskell: 'plum', Zig: 'sand', Lua: 'slate', PHP: 'slate' };
const STONE_KEYS = Object.keys(STONES);
const DAY = 86400;

// Same project, same stone. Every visible trait is read from the record.
function traits(p) {
  const h = hash((p.id || '') + '|' + (p.born || 0) + '|' + (p.commits || 0)), r = rng(h);
  const life = (p.lifespan_s ?? 0) / DAY, commits = Math.max(1, p.commits || 1), silent = (p.silent_s ?? 0) / DAY;
  let shape;
  if (commits === 1) shape = r() < .55 ? 'woodcross' : 'nub';
  else if (life < 1) shape = ['round', 'nub2', 'slant', 'round'][r() * 4 | 0];
  else if (life < 7) shape = ['round', 'shoulder', 'flat', 'gothic'][r() * 4 | 0];
  else if (life < 45) shape = ['gothic', 'shoulder', 'cross', 'scroll', 'round'][r() * 5 | 0];
  else if (life < 180) shape = ['celtic', 'gothic', 'pillar', 'scroll'][r() * 4 | 0];
  else shape = ['obelisk', 'celtic', 'angel'][r() * 3 | 0];
  if (p.contributors > 1 && !['woodcross', 'nub'].includes(shape)) shape = 'twin';
  const mat = (Object.hasOwn(LANG_STONE, String(p.language)) && LANG_STONE[p.language]) || STONE_KEYS[hash(String(p.language || 'none')) % STONE_KEYS.length];
  const size = clamp(Math.log10(commits) / 2.3, 0, 1);
  const lost = p.lines_removed != null && p.lines_added ? p.lines_removed / p.lines_added : 0;
  const offerings = [];
  if (silent < 75) offerings.push('fresh');
  if (commits === 1) { if (r() < .35) offerings.push('mug'); }
  else {
    if (life >= 1 && r() < .6) offerings.push(['roses', 'daisies', 'tulip'][r() * 3 | 0]);
    if (commits >= 25) offerings.push('candle');
    if (p.has_remote === false && r() < .09) offerings.push('duck');
    else if (r() < .13) offerings.push(['mug', 'floppy', 'keycap'][r() * 3 | 0]);
  }
  if (p.tags > 0) offerings.push('ribbon');
  if (silent > 200 && r() < .2) offerings.push('shroom');
  return { seed: h, shape, mat, size, moss: clamp((silent - 60) / 420, 0, .8), crack: clamp(silent / 700 + lost * .4, 0, 1), tilt: silent > 150 && r() < .3 ? (r() < .5 ? -1 : 1) : 0, offerings, risen: (p.resurrections || 0) > 0 };
}

function shapeMask(shape, w, h) {
  const m = new Uint8Array(w * h), cx = (w - 1) / 2;
  const fill = f => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (f(x, y, Math.abs(x - cx), cx + .5)) m[y * w + x] = 1; };
  const R = w / 2;
  switch (shape) {
    case 'round': case 'nub': fill((x, y, d) => y >= R * .85 || (d / R) ** 2 + ((R * .85 - y) / (R * .85)) ** 2 <= 1.02); break;
    case 'nub2': fill((x, y, d) => { const q = h * .35; return y >= q || (d / R) ** 2.6 + ((q - y) / q) ** 2.6 <= 1.02; }); break;
    case 'slant': fill((x, y) => y >= (x / w) * h * .22 + (x < 2 ? 2 - x : 0) + (x > w - 3 ? x - w + 3 : 0)); break;
    case 'flat': fill((x, y, d) => y + (R - d) > w * .16 + .3); break;
    case 'gothic': fill((x, y, d) => { const q = w * .72; if (y >= q) return true; const t = 1 - y / q; return d <= R * Math.sqrt(Math.max(0, 1 - t ** 1.7)); }); break;
    case 'shoulder': fill((x, y, d) => { const s = Math.round(w * .18); const n = R - s, q = n * .9; return y >= q + 2 || (d <= n && (y >= q || (d / n) ** 2 + ((q - y) / q) ** 2 <= 1.05)); }); break;
    case 'scroll': fill((x, y, d) => { const n = R * .62, q = n; if (y >= q * 1.35) return true; if ((d / n) ** 2 + ((q - y) / q) ** 2 <= 1.05) return true; const e = R * .3; return (d - (R - e)) ** 2 + (y - q * 1.2) ** 2 <= e * e + 1; }); break;
    case 'cross': { const a = Math.max(2.5, w * .17), bar = h * .24; fill((x, y, d) => d < a || (y >= bar && y < bar + a * 2) || (y > h * .86 && d < a * 2.1)); break; }
    case 'woodcross': { const a = Math.max(1, Math.round(w * .11)); fill((x, y, d) => d <= a || (y >= Math.round(h * .24) && y < Math.round(h * .24) + a * 2 + 1)); break; }
    case 'celtic': { const a = Math.max(2.5, w * .15), cy = w * .5; fill((x, y, d) => { const q = Math.hypot(d, y - cy), o = w * .43; return d < a + (y > cy ? (y - cy) * .06 : 0) || Math.abs(y - cy) < a && d <= R || (q <= o && q >= o - Math.max(2.4, w * .12)) || (y > h * .84 && d < w * .36); }); break; }
    case 'pillar': fill((x, y, d) => y < h * .07 ? d < R * .5 : y < h * .15 ? true : y < h * .84 ? d < R * .74 : true); break;
    case 'obelisk': fill((x, y, d) => { const t = y / h; return t < .13 ? d < R * .55 * (t / .13) + .6 : t < .8 ? d < R * (.55 + .12 * t) : t < .87 ? d < R * .82 : true; }); break;
    case 'twin': fill((x, y) => { const hw = w / 2, lx = x < hw ? x : x - hw, o = x < hw ? 0 : Math.round(h * .07), r = hw / 2, d = Math.abs(lx - (hw - 1) / 2); return y - o >= r * .8 || (d / r) ** 2 + ((r * .8 - (y - o)) / (r * .8)) ** 2 <= 1.05 && y >= o; }); break;
    case 'angel': fill((x, y, d) => { // bowed figure between raised wings, on a plinth
      const t = y / h;
      if (t > .78) return d < R * (t > .84 ? .92 : .74);
      if (((x - cx) / (w * .13)) ** 2 + ((y - h * .2) / (h * .085)) ** 2 <= 1) return true;
      if (t > .26 && d < w * (.1 + (t - .26) * .3)) return true;
      const u = d / R; if (u < .28 || t > .66) return false;
      return t > .05 + (1 - u) * .3 && t < .34 + (1 - u) * .62 - (((x | 0) % 3) === 0 ? .04 : 0);
    });
      break;
    case 'pround': { const q = w * .2; fill((x, y, d) => y >= q || (d / R) ** 2.2 + ((q - y) / q) ** 2.2 <= 1.01); break; }
    case 'pgothic': { const q = w * .24; fill((x, y, d) => y >= q || d <= R * Math.sqrt(Math.max(0, 1 - (1 - y / q) ** 1.5))); break; }
    case 'pshoulder': { const n = R * .84, q = w * .17; fill((x, y, d) => y >= q + 3 || (d <= n && (y >= q || (d / n) ** 2.2 + ((q - y) / q) ** 2.2 <= 1.02))); break; }
    case 'pflat': fill((x, y, d) => y + (R - d) > 5); break;
    default: fill(() => true);
  }
  return m;
}

const STONE_SIZE = { nub: [13, 12], nub2: [17, 16], slant: [18, 19], woodcross: [13, 20], round: [19, 24], flat: [19, 24], shoulder: [22, 27], gothic: [20, 31], scroll: [24, 28], cross: [19, 31], celtic: [23, 37], pillar: [17, 37], obelisk: [16, 47], twin: [35, 25], angel: [25, 47] };

// Draws the lit face. The moon is up and to the right, so tops and right edges catch light.
function drawStone(t, k = 1, over) {
  const r = rng(t.seed ^ 0x51ed), [bw, bh] = STONE_SIZE[t.shape];
  const g = over ? 1 : k * (.9 + t.size * .32);
  let w = over ? over.w : Math.max(7, Math.round(bw * g)), h = over ? over.h : Math.max(8, Math.round(bh * g * (.95 + r() * .13)));
  if (!over && t.shape !== 'twin' && !(w & 1)) w++;
  const shape = over ? over.shape : t.shape, wood = shape === 'woodcross' || !!(over && over.wood);
  const R = wood ? [WOOD[0], WOOD[1], WOOD[2], WOOD[3], WOOD[4], WOOD[5], ramp('#e2bd8a')[0]] : STONES[t.mat];
  const m = shapeMask(shape, w, h), at = (x, y) => x >= 0 && x < w && y < h && y >= 0 && m[y * w + x];
  const depth = wood ? 1 : over ? 7 : Math.max(2, Math.round(3 * g));
  // chips out of the outline
  const chips = wood ? 0 : Math.round(t.crack * (over ? 5 : 2));
  for (let i = 0; i < chips; i++) { const y = r() * h * .7 | 0, right = r() < .5, s = over ? 2 + r() * 4 : 1 + r() * 1.5; for (let q = 0; q < w; q++) { const x = right ? w - 1 - q : q; if (at(x, y)) { for (let a = -s | 0; a <= s; a++) for (let b = 0; b < s; b++) { const X = right ? x - b : x + b; if (y + a >= 0 && y + a < h && X >= 0 && X < w && Math.abs(a) + b <= s) m[(y + a) * w + X] = 0; } break; } } }
  const pad = over ? 0 : 7, base = wood || shape === 'nub' || shape === 'angel' || shape === 'obelisk' || shape === 'pillar' ? 0 : over ? 0 : Math.max(2, Math.round(3 * g));
  const W = w + depth + pad * 2, H = h + base + 6, px = new Px(W, H), ox = pad + depth, oy = 5;
  const lean = t.tilt && !over ? t.tilt : 0, sh = y => lean ? Math.round(lean * (h - y) / 9) : 0;
  // side of the slab
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (at(x, y)) for (let q = 1; q <= depth; q++) if (!at(x - q, y) || q) px.set(ox + x - q + sh(y), oy + y + (over ? 0 : 0), q === depth && !at(x - 1, y) ? R[0] : (hash2(x, y, t.seed) < .12 ? R[2] : R[1]));
  const f = over ? .09 : .22, inner = over ? 5 : 2;
  const deep = (x, y, n) => { for (let q = 1; q <= n; q++) if (!at(x - q, y) || !at(x + q, y) || !at(x, y - q)) return false; return true; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!at(x, y)) continue;
    const n = noise(x * f, y * f, t.seed & 1023) * .65 + noise(x * f * 3.1, y * f * 3.1, t.seed & 511) * .35;
    let v = 3.05 + (x / w - .5) * .9 + (.42 - y / h) * 1.5 + (n - .5) * 1.5; // backlit falloff toward the soil
    if (wood) v = 2.6 + (hash2(over ? (x + (y / 16 | 0) * 37) >> 5 : x, over ? y : y >> 2, t.seed) - .5) * (over ? .7 : 1.1) + (.4 - y / h);
    if (over) { v = wood ? (y % 16 === 15 ? 1 : 1.75 + (v - 2.6) * .5) : 1.05 + (v - 1.5) * .42; v = clamp(v, 1, wood ? 2.2 : 1.95); }
    const up = !at(x, y - 1), rt = !at(x + 1, y), lf = !at(x - 1, y);
    if (up) v = 6; else if (rt) v = 5.1 - y / h * 1.4; else if (!at(x, y - 2) && !wood) v += 1.2; else if (lf) v -= .5;
    if (!wood && w > 12 && !['cross', 'celtic', 'angel', 'nub', 'obelisk', 'pillar'].includes(shape)) { // carved border
      const a = deep(x, y, inner), b = deep(x, y, inner + 1); if (a && !b) v -= 1.05;
      else if (deep(x, y, inner + 1) && !deep(x, y, inner + 2) && over) v += .35;
    }
    if (hash2(x, y, t.seed & 255) < .035) v -= 1;
    v = clamp(v, 1, 6); const lo = Math.floor(v); px.set(ox + x + sh(y), oy + y, R[v - lo > bayer(x, y) ? Math.min(6, lo + 1) : lo]);
  }
  if (shape === 'angel') { const cx = ox + (w >> 1), q = w / 25; for (let y = Math.round(h * .3); y < h * .77; y++) { const e = Math.round(w * (.1 + (y / h - .26) * .3)); px.set(cx - e - 1 + sh(y), oy + y, R[0]); px.set(cx + e + 1 + sh(y), oy + y, R[1]); if (y > h * .46 && y % 4) { px.set(cx - Math.round(q) + sh(y), oy + y, R[1]); px.set(cx + Math.round(2 * q) + sh(y), oy + y, R[2]); } } px.rect(cx - 1 + sh(h * .2), oy + Math.round(h * .19), 3, Math.max(2, Math.round(3 * q)), R[1]); px.rect(cx - 2, oy + Math.round(h * .38), 5, 2, R[5]); }
  if (shape === 'celtic') { const cx = ox + (w >> 1), cy = oy + Math.round(w * .5); px.rect(cx - 1, cy - 1, 3, 3, R[1]); px.set(cx, cy, R[6]); for (let y = cy + 4; y < oy + h * .82; y += 3) { px.set(cx - 1, y, R[1]); px.set(cx + 1, y + 1, R[1]); } }
  if (shape === 'obelisk' || shape === 'pillar') { const cx = ox + (w >> 1); for (let y = Math.round(h * .3); y < h * .7; y += 3) px.rect(cx - 2, oy + y, 3 + (hash2(y, 1, t.seed) * 3 | 0), 1, R[1]); }
  // engraved lines that read as writing
  if (!over && w >= 15 && ['round', 'flat', 'gothic', 'shoulder', 'scroll', 'slant', 'nub2', 'twin'].includes(shape)) {
    const cells = shape === 'twin' ? [[w * .25, .6], [w * .75, .6]] : [[(w - 1) / 2, 1]];
    for (const [cx, s] of cells) { let y = Math.round(h * (shape === 'gothic' ? .42 : .38)); const half = Math.max(2, Math.round((w * (shape === 'twin' ? .25 : .5) - 5)));
      if (r() < .45 && h > 20 && s === 1) { const yy = y - 5; px.rect(ox + cx, oy + yy - 1, 1, 5, R[1]); px.rect(ox + cx - 1, oy + yy, 3, 1, R[1]); }
      for (let l = 0; l < 3 && y < h - 6; l++, y += 3) { const q = Math.max(1, half - (l ? r() * half * .6 | 0 : 0)); for (let x = -q; x <= q; x++) if (hash2(x, y, t.seed) > .2) { px.set(ox + cx + x + sh(y), oy + y, R[1]); if (hash2(x, y, t.seed) > .6) px.set(ox + cx + x + sh(y), oy + y + 1, R[5]); } } }
  }
  // cracks
  if (!wood && t.crack > .25) for (let c = 0; c < (over ? 2 : 1); c++) { let x = w * (.25 + r() * .6), y = over ? (c ? h : 0) : 0, dir = c && over ? -1 : 1; const len = h * t.crack * (over ? .3 : .6); for (let i = 0; i < len; i++) { const X = Math.round(x), Y = Math.round(y); if (at(X, Y)) { px.set(ox + X + sh(Y), oy + Y, R[0]); if (at(X + 1, Y) && i % 2) px.set(ox + X + 1 + sh(Y), oy + Y, R[5]); } x += (r() - .5) * 2.4; y += dir * (.5 + r() * .8); } }
  // moss creeps up from the soil and settles on ledges
  if (t.moss > .05) for (let y = 0; y < h; y++) for (let x = -depth; x < w; x++) { if (!px.a(ox + x + sh(y), oy + y)) continue; const n = noise(x * f * 1.3 + 9, y * f * 1.3, t.seed & 2047), low = y / h, ledge = at(x, y) && !at(x, y - (over ? 4 : 2)) ? .32 : 0, e = over ? Math.max(0, .3 - Math.min(x, w - x) / w * 1.6) - .22 : 0; const v = n * .75 + low * low * .42 + ledge + e - (1.02 - t.moss * .52); if (v > 0) px.set(ox + x + sh(y), oy + y, MOSS[clamp((v * 9 + hash2(x, y) * 1.8 + (at(x, y - 1) ? 0 : 1)) | 0, 0, 4)]); }
  if (base) { const bw2 = Math.round(w * .1) + 1; for (let y = 0; y < base; y++) for (let x = -bw2 - depth; x < w + bw2; x++) px.set(ox + x, oy + h + y, y === 0 ? R[x > 0 ? 5 : 3] : R[x < -bw2 + 1 ? 1 : 2 + (hash2(x, y, t.seed) > .6 ? 1 : 0)]); }
  px.foot = { x: ox + w / 2, y: H - 1, w: w + depth, h: h + base, ox, oy, sw: w, sh: h }; return px;
}

const PAL = { k: C.ink, K: hex('#1c1a38'), w: C.white, b: C.bone, r: C.rose, R: C.roseD, y: C.yolk, l: C.lilac, g: LEAF[4], G: LEAF[3], s: C.sky, S: hex('#4b7cab'), o: GOLD[2], O: GOLD[1], Y: GOLD[3], W: GOLD[4], m: STONES.slate[3], M: STONES.slate[5], d: WOOD[2], D: WOOD[1], e: WOOD[4], c: hex('#33264e'), p: hex('#e8b58e'), P: hex('#a8705f'), v: hex('#5b4280'), V: hex('#3f2d61') };
const SPR = {
  roses: ['.r.r..', 'rRrRr.', '.gr.gR', '.gGgg.', '..GG..'],
  daisies: ['.w...w', 'wyw.wy', '.w.w.w', '.g.g.g', '..GGG.'],
  tulip: ['l.l', 'lvl', '.g.', 'GgG'],
  mug: ['.bbbb.', '.bddbb', '.bbbbb', '.bbbb.'],
  duck: ['.yy...', 'okyy..', '.yyyyy', '.yyyy.'],
  floppy: ['SwwS', 'SwwS', 'SSSS', 'SkkS'],
  keycap: ['.MMMM.', 'MwwwwM', 'mMMMMm', 'mmmmmm'],
  candle: ['.b.', '.b.', 'bbb', 'bbb'],
  shroom: ['.rr..', 'rbrr.', '.b..r', '.b..b'],
  ribbon: ['ooo', 'oWo', 'ooo', 'O.O'],
  crow: ['...kk..', '..kkkko', 'kkkkk..', '.kkkk..', '...k...', '..kk...'],
  bat0: ['k.......k', 'kk.k.k.kk', 'kkkkkkkkk', '.kk.k.kk.', '....k....'],
  bat1: ['...k.k...', '.kkkkkkk.', 'kkkkkkkkk', 'kk..k..kk', 'k.......k'],
  ghost: ['...www...', '.wwwwwww.', '.wkwwkww.', '.wkwwkww.', '.wwwwwww.', '.wwwkwww.', 'wwwwwwwww', '.wwwwwww.', '.wwwwwww.', '.wwwwwww.', '.w.ww.ww.'],
  cat0: ['.....k.k', '.....kkk', 'k....kyk', 'k..kkkkk', '.kkkkkk.', '.kkkkkk.', '.k.k.kk.'],
  cat1: ['.....k.k', 'k....kkk', '.k...kyk', '.k.kkkkk', '.kkkkkk.', '.kkkkkk.', '..kk.kk.']
};
// The keeper. Four walk frames share one torso.
const KEEP_TOP = ['....cccc....', '...cvvvvc...', '..cvvvvvvc..', '.cccccccccc.', '...cpPkp....', '...cpppp....', '....bbbb....', '...cvbbvc...', '..cvvvvvvc..', '..cvVvvVvcc.', '..cvVvvVvpp.', '..cvVvvVvc..', '..cvVvvVvc..', '..cVVvvVVc..', '..cVVVVVVc..'];
const KEEP_LEG = [['...kk.kk....', '...kk.kk....', '...ddkdd....'], ['...kk..kk...', '..kk...kk...', '..dd...ddd..'], ['....kkkk....', '....kkk.....', '....dddd....'], ['....kkkk....', '...kk.kkk...', '...dd..dd...']];
