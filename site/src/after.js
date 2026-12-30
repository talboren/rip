// Runs after the report script, with its drawing tools in scope.
{
  // The report wrote its epitaph into the sky. Put the page's own words back before the first layout.
  for (const [e, nodes] of copy) e.replaceChildren(...nodes);
  document.title = pageTitle;

  const soft = matchMedia('(prefers-reduced-motion: reduce)');

  // the stones beside the last words
  for (const c of document.querySelectorAll('#buried canvas')) {
    const p = data.projects.find(p => p.id === c.dataset.id), px = drawStone(traits(p), 1).canvas();
    c.width = px.width; c.height = px.height; c.style.width = px.width * 2 + 'px'; c.getContext('2d').drawImage(px, 0, 0);
  }

  // what lies under a cemetery
  const EARTH = ramp('#0a1420 #0e1424 #130d20 #1b1228 #22162b #2a1b31 #362337'), DEEP = ramp('#0a0920 #0d0b26 #120f2e #171338 #1d1842'), BONE = ramp('#5c5670 #9a90a4 #cfc4b8 #f6ecd2'), ROCK = STONES.plum;
  const earth = document.getElementById('earth'), lights = []; let U = 3, drawn = '';

  function bone(p, x, y, n, flip) { for (let i = 0; i < n; i++) { p.set(x + i, y, BONE[2]); p.set(x + i, y + 1, BONE[1]); } for (const q of [-1, n]) { p.set(x + q, y - 1, BONE[3]); p.set(x + q, y + 2, BONE[1]); p.set(x + q + (flip ? 0 : q < 0 ? 1 : -1), y, BONE[2]); } }
  function rock(p, x, y, r, s) { for (let j = -r; j <= r; j++) for (let i = -r - 2; i <= r + 2; i++) { const d = Math.hypot(i / (r + 2), j / r) + (noise(i * .4 + s, j * .4, s) - .5) * .5; if (d < .95) p.set(x + i, y + j, ROCK[clamp(Math.round(1.7 - j / r * 1.1 + i / r * .4 + bayer(x + i, y + j) - .5), 0, 3)]); } }
  function root(p, x, y, len, s, w = 2) { const r = rng(s); let q = x, dir = (r() - .5) * .8; for (let i = 0; i < len; i++) { dir = clamp(dir + (r() - .5) * .35, -.9, .9); q += dir; const t = Math.max(1, Math.round(w * (1 - i / len))); for (let k = 0; k < t; k++) p.set(q + k, y + i, k ? WOOD[1] : WOOD[2]); if (w > 1 && r() < .06 && len - i > 8) root(p, q, y + i, (len - i) * .5, s + i + 1, 1); } }
  // A coffin with one side cut away. Inside lies what you would expect of a side project.
  const SKULL = ['.www.', 'wkwkw', 'wwwww', '.wkw.'];
  function coffin(p, x, y, kind, s) {
    const w = 62, h = 24;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const taper = i < 9 ? (9 - i) * .55 : (i - 9) * .07, top = Math.floor(taper), a = j - top, b = h - 1 - top - j; if (a < 0 || b < 0) continue;
      const rim = a < 3 || b < 3 || i < 3 || i > w - 4; p.set(x + i, y + j, rim ? WOOD[clamp(a === 0 ? 5 : b === 0 || i === 0 ? 1 : 3 - (hash2(i >> 2, j, s) < .3 ? 1 : 0), 0, 5)] : a === 3 ? C.ink : hex(bayer(i, j) > .7 ? '#1a1230' : '#120c24')); }
    if (kind === 'laptop') { const X = x + 25, Y = y + 6; p.rect(X, Y, 15, 9, STONES.slate[3]); p.rect(X + 1, Y + 1, 13, 7, hex('#0c1a2c')); p.rect(X + 2, Y + 3, 6, 1, LEAF[5]); p.rect(X + 2, Y + 5, 3, 1, LEAF[4]); p.rect(X - 2, Y + 9, 19, 2, STONES.slate[4]); p.rect(X - 2, Y + 11, 19, 1, STONES.slate[1]); lights.push({ x: X + 6, y: Y + 5, w: 2, h: 1, c: '#fffbe8', t: 1.06 }); }
    if (kind === 'bones') { p.sprite(SKULL, { w: BONE[3], k: C.ink }, x + 8, y + 9); for (let i = 0; i < 5; i++) { p.rect(x + 17 + i * 3, y + 8 + (i > 3 ? 1 : 0), 1, i > 3 ? 6 : 8, BONE[2]); } p.rect(x + 15, y + 11, 18, 1, BONE[1]); bone(p, x + 36, y + 9, 14); bone(p, x + 36, y + 14, 14); }
    if (kind === 'papers') { for (let i = 0; i < 6; i++) { const X = x + 10 + i * 7, Y = y + 12 - (hash2(i, 2, s) * 4 | 0); p.rect(X, Y, 6, 7, i & 1 ? BONE[2] : BONE[3]); for (let k = 0; k < 3; k++) p.rect(X + 1, Y + 1 + k * 2, 3 + (hash2(i, k, s) * 2 | 0), 1, BONE[0]); } }
  }

  function dig() {
    const w = below.clientWidth, h = below.clientHeight, key = w + 'x' + h; if (key === drawn) return; drawn = key;
    U = w < 760 ? 2 : 3; const W = Math.ceil(w / U), H = Math.ceil(h / U), p = new Px(W, H), seed = 41, base = below.getBoundingClientRect(); lights.length = 0;
    const small = w < 760, crust = 24;
    for (let x = 0; x < W; x++) { const edge = 4 + noise(x * .05, 1, seed) * 9, vein = [.3, .62].map((q, i) => H * q + (noise(x * .013, i * 9, seed) - .5) * 46);
      for (let y = 0; y < H; y++) { const n = noise(x * .06, y * .11, seed) * .7 + noise(x * .21, y * .27, seed + 1) * .3, deep = clamp((y / H - .45) * 1.9, 0, 1);
        if (deep > bayer(x + 1, y + 2)) { const v = clamp(3.4 - y / H * 3 + (n - .5) * 2.4, 0, 4), lo = Math.floor(v); p.set(x, y, DEEP[v - lo > bayer(x, y) ? Math.min(4, lo + 1) : lo]); }
        else { let v = y < edge ? 0 : y < edge + 10 ? (y - edge) / 10 * 3 : 3.1 + (n - .5) * 3 - y / H * 1.3; for (const e of vein) if (Math.abs(y - e) < 2 + n * 2) v += 1.1; v = clamp(v, 0, 6); const lo = Math.floor(v); p.set(x, y, EARTH[v - lo > bayer(x, y) ? Math.min(6, lo + 1) : lo]); } } }
    // keep clear of the words
    const taken = [...below.querySelectorAll('[data-dig]')].map(e => { const r = e.getBoundingClientRect(); return [(r.left - base.left) / U - 5, (r.top - base.top) / U - 5, (r.right - base.left) / U + 5, (r.bottom - base.top) / U + 5]; });
    const free = (x, y, a, b) => x > 1 && y > 0 && x + a < W - 1 && y + b < H - 2 && !taken.some(t => x < t[2] && x + a > t[0] && y < t[3] && y + b > t[1]);
    const claim = (x, y, a, b, m = 3) => { if (!free(x, y, a, b)) return false; taken.push([x - m, y - m, x + a + m, y + b + m]); return true; };
    const r = rng(seed * 7);
    for (let i = 0; i < W / 26; i++) { const x = r() * W | 0, len = 14 + r() * (small ? 16 : 26) | 0; if (free(x - 6, 6, 12, len)) root(p, x, 3, len, i * 31 + 5); }
    // coffins go in the gaps between sections, and anywhere wide enough
    const kinds = ['laptop', 'bones', 'papers']; let k = 0;
    for (const s of below.querySelectorAll('section + section, footer')) { const gapEnd = (s.querySelector('[data-dig]').getBoundingClientRect().top - base.top) / U, y0 = Math.round(gapEnd - (small ? 52 : 42)); const spots = small ? [.5] : [.12, .46, .8];
      spots.forEach((q, i) => { const x = Math.round(q * (W - 62) + (hash2(i, k, 3) - .5) * W * .08), y = y0 + Math.round((hash2(i, k, 5) - .5) * (small ? 6 : 14)); if ((small || hash2(i, k, 9) < .72) && claim(x, y, 62, 24, 6)) coffin(p, x, y, kinds[k++ % 3], i + k); }); }
    for (let i = 0, n = W * H / 1500; i < n; i++) { const x = r() * W | 0, y = crust + r() * (H - crust) | 0, z = r();
      if (z < .5) { const s = 2 + r() * 4 | 0; if (claim(x, y, s * 2 + 5, s * 2 + 1, 4)) rock(p, x + s + 2, y + s, s, i); }
      else if (z < .62) { if (claim(x, y, 14, 5, 12)) bone(p, x + 2, y + 1, 8 + r() * 4 | 0); }
      else if (z < .66) { if (claim(x, y, 7, 6, 30)) p.sprite(SPR[['duck', 'mug', 'floppy', 'keycap'][r() * 4 | 0]], PAL, x, y); }
      else if (free(x, y, 2, 1)) p.set(x, y, y < H / 2 ? EARTH[6] : DEEP[4]); }
    earth.width = W; earth.height = H; earth.style.width = W * U + 'px'; earth.style.height = H * U + 'px'; earth.getContext('2d').putImageData(new ImageData(p.d, W, H), 0, 0);
  }
  // one patient cursor per buried laptop
  let on = true; setInterval(() => { if (soft.matches && on || onScreen && scrollY < 10) return; on = soft.matches || !on; const g = earth.getContext('2d'); for (const l of lights) { g.fillStyle = on ? l.c : '#0c1a2c'; g.fillRect(l.x, l.y, l.w, l.h); } }, 560);

  let wait; new ResizeObserver(() => { clearTimeout(wait); wait = setTimeout(dig, drawn ? 160 : 0); }).observe(below);
  document.fonts.ready.then(dig);

  // copy the install command
  const button = document.getElementById('copy');
  if (navigator.clipboard) { button.hidden = false; let back; button.addEventListener('click', async () => {
    let ok = true; try { await navigator.clipboard.writeText(document.getElementById('cmd').textContent); } catch { ok = false; }
    button.textContent = ok ? 'Copied' : 'Select it'; document.getElementById('copied').textContent = ok ? 'Command copied.' : 'Could not copy. Select the command instead.'; clearTimeout(back); back = setTimeout(() => { button.textContent = 'Copy'; document.getElementById('copied').textContent = ''; }, 2400);
  }); }
}
