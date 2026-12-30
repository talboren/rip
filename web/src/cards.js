// Share cards, drawn on a small canvas and enlarged by a whole number.
const FMT = { landscape: { w: 1600, h: 900, s: 4 }, portrait: { w: 1080, h: 1350, s: 3 } };
const F43 = '43px Jacquard24', F15 = '27px Jersey15', F10 = '18.667px Jersey10', BIG = hex('#fffbe8'), DIM = hex('#d3cbee');
function scaled(p, n) { const q = new Px(p.w * n, p.h * n); for (let y = 0; y < q.h; y++) for (let x = 0; x < q.w; x++) if (p.a(x / n | 0, y / n | 0)) q.set(x, y, p.get(x / n | 0, y / n | 0)); q.base = p.base * n; return q; }
function wrapText(str, font, max, lines) { const words = str.split(/\s+/), out = []; let cur = ''; for (const w of words) { const t = cur ? cur + ' ' + w : w; if (!cur || pixText(t, font, BIG).w <= max) cur = t; else { out.push(cur); cur = w; } } if (cur) out.push(cur); return out.length <= lines ? out : null; }
function fitTitle(str, max, lines) { for (const [f, lh] of [[F43, 34], [F15, 21], [F10, 15]]) { const l = wrapText(str, f, max, lines); if (l && l.every(s => pixText(s, f, BIG).w <= max)) return { f, lh, l }; } let s = str.slice(0, 60); while (s && pixText(s + '…', F10, BIG).w > max) s = s.slice(0, -1); return { f: F10, lh: 15, l: [s + '…'] }; }
function cardNames(d) { if (d.anonymous) return []; const S = d.summary || {}, dead = d.projects.filter(p => p.status === 'abandoned' && p.name), pick = []; for (const id of [S.longest, S.biggest]) { const p = dead.find(p => p.id === id); if (p && !pick.includes(p)) pick.push(p); } for (const p of [...dead].sort((a, b) => (b.commits || 0) - (a.commits || 0))) if (!pick.includes(p)) pick.push(p); return pick.map(p => String(p.name)); }
function drawCard(d, fmt, names) {
  const F = FMT[fmt], W = F.w / F.s, H = F.h / F.s, land = fmt === 'landscape', S = d.summary || {}, N = d.projects.filter(p => p.status === 'abandoned').length;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), M = 18, footH = 41;
  const hz = land ? 110 : 246, moon = land ? [354, 82, 33] : [300, 176, 44], deep = H - footH - hz, k = clamp(Math.sqrt(W * deep / Math.max(1, N) / 900), .42, 1.15), rows = N <= 3 ? 2 : clamp(Math.round(deep / (21 * k + 5)), 2, 9);
  const alive = !N; const sc = new Scene({ ...d, insights: [] }, W, H, { card: true, fit: true, noLiving: !alive, noMarks: true, k: N <= 3 ? 1.3 : k * 1.12, kr: .8, gap: k * 5, rows: Math.max(rows, land ? 3 : 5), flat: true, hz, mx: moon[0], my: moon[1], mr: moon[2], pathH: footH - 6, margin: 8, right: N < 40 ? (land ? 128 : 160) : 6, lampStep: 180 });
  sc.draw(g, 0, 5, null, true);
  const put = (p, x, y) => { const sh = new Px(p.w, p.h); sh.d.set(p.d); sh.tint(C.ink, 1); const a = sh.canvas(); g.drawImage(a, x + 1, y + 1); g.drawImage(a, x, y + 1); g.drawImage(p.canvas(), x, y); };
  const text = (s, f, x, base, col = BIG, n = 1) => { let p = pixText(s, f, col); if (n > 1) p = scaled(p, n); put(p, Math.round(x), Math.round(base - p.base)); return p.w; };
  const T = fitTitle(String(d.epitaph?.title || 'Rest in Git'), W - M * 2, land ? 1 : 2); let y = land ? 38 : 44; T.l.forEach(l => { text(l, T.f, M, y); y += T.lh + 2; });
  // one very big number, then how long they lasted
  const n = S.abandoned ?? N, main = n ? n : S.started ?? 0, noun = main === 1 ? 'project' : 'projects', what = n ? 'went quiet' : 'none went quiet', med = n >= 3 && S.median_lifespan_s != null ? span(S.median_lifespan_s) : null, m = med && /^([\d.]+) (.+)$/.exec(med);
  const pair = (num, a, b, x, base, z) => { const w = num ? text(num, F43, x, base, C.yolk, z) + 8 : 0; const up = z === 3 ? 30 : z === 2 ? 17 : 0; return Math.max(w + text(a, F15, x + w, base - up), w + text(b, F10, x + w, base - up + 17, DIM)); };
  const num = Number(main).toLocaleString('en'), wide = (z, s) => pixText(s, F43, C.yolk).w * z + 8;
  if (land) { let w = pair(num, noun, what, M, 90, 2), x = M + w + 14; if (med) { const lim = moon[0] - moon[2] - 4, t = m ? m[2] : med; if (m && x + wide(2, m[1]) + pixText(t, F15, BIG).w <= lim) pair(m[1], t, 'median life', x, 90, 2); else pair('', med, 'median life', Math.min(x, lim - pixText(med, F15, BIG).w), 73, 0); } }
  else { const z = [4, 3, 2].find(z => wide(z, num) <= 122) || 2, base = 156 + z * 8, x = M + wide(z, num) + 3; text(num, F43, M, base, C.yolk, z); let b = base - z * 22 + 17; text(noun, F15, x, b); text(what, F10, x, b + 17, DIM); if (med) { b += 48; text(med, F15, x, b); text('median life', F10, x, b + 17, DIM); } }
  // the stone everybody reads
  const sw = land ? 100 : 132, sh = land ? 78 : 116, st = drawStone({ seed: 11, shape: 'round', mat: 'slate', size: 1, moss: .42, crack: .3, tilt: 0 }, 1, { w: sw, h: sh, shape: 'pshoulder' }), sx = W - sw - (land ? 24 : 26), sy = H - footH - sh + 2;
  g.fillStyle = '#0a1420'; for (let j = 0; j < 12; j++) for (let i = -4; i < st.w; i++) if (bayer(i, j) > j / 13) g.fillRect(sx + i - j, H - footH - 1 + j - 6, 1, 1);
  g.drawImage(st.canvas(), sx, sy - 5); const cx = sx + 7 + sw / 2, mid = (s, f, b, col, z = 1) => { let p = pixText(s, f, col); if (z > 1) p = scaled(p, z); put(p, Math.round(cx - p.w / 2), Math.round(b - p.base)); };
  const L = S.common_last, lw = L && L.generic === true && L.text ? '“' + String(L.text) + '”' : '', showLast = lw && pixText(lw, F10, DIM).w <= sw - 18, up = showLast ? 0 : land ? 5 : 10;
  mid('REST', F15, sy + (land ? 35 : 44) + up, BIG); mid('IN GIT', F15, sy + (land ? 53 : 65) + up, BIG); if (showLast) mid(lw, F10, sy + (land ? 71 : 92), DIM);
  g.fillStyle = '#0a0f20'; g.fillRect(0, H - footH + 3, W, footH); for (let x = 0; x < W; x++) { const q = 1 + hash2(x, 3, 2) * 5 | 0; g.fillRect(x, H - footH + 3 - q, 1, q); }
  const tag = [d.period?.kind === 'year' ? String(d.period.year) : ''].filter(Boolean).join(''), rp = pixText('rip', F43, C.yolk), rx = W - M - rp.w, rb = H - 13; text('rip', F43, rx, rb, C.yolk);
  const tw = tag ? pixText(tag, F10, DIM).w : 0, room = rx - M - 14 - tw, list = names ? cardNames(d) : [], max = 2; let foot = 'Here lie the projects you were definitely going to finish.', lines = [foot]; for (let q = room; q > 60; q -= 6) { const l = wrapText(foot, F10, q, max); if (!l) break; lines = l; } // balanced
  if (list.length) { const cut = s => { s = s.slice(0, 80); if (pixText(s, F10, DIM).w <= room) return s; while (s.length > 4 && pixText(s + '…', F10, DIM).w > room) s = s.slice(0, -1); return s + '…'; }; lines = [cut('Here lie ' + list[0])]; for (const q of list.slice(1, 9)) { const t = lines[lines.length - 1] + ', ' + q; if (pixText(t, F10, DIM).w <= room) lines[lines.length - 1] = t; else if (lines.length < max && pixText(q, F10, DIM).w <= room) { lines[lines.length - 1] += ','; lines.push(q); } } }
  lines.forEach((l, i) => text(l, F10, M, H - 9 - (lines.length - 1 - i) * 15, DIM));
  if (tag) text(tag, F10, rx - tw - 6, rb, DIM);
  const out = document.createElement('canvas'); out.width = F.w; out.height = F.h; const o = out.getContext('2d'); o.imageSmoothingEnabled = false; o.drawImage(c, 0, 0, F.w, F.h); return out;
}
