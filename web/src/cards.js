// Share cards, drawn on a small canvas and enlarged by a whole number.
const FMT = { landscape: { w: 1600, h: 900, s: 4 }, portrait: { w: 1080, h: 1350, s: 3 } };
const F43 = '43px Jacquard24', F15 = '27px Jersey15', F10 = '18.667px Jersey10', BIG = hex('#fffbe8'), DIM = hex('#d3cbee');
function scaled(p, n) { const q = new Px(p.w * n, p.h * n); for (let y = 0; y < q.h; y++) for (let x = 0; x < q.w; x++) if (p.a(x / n | 0, y / n | 0)) q.set(x, y, p.get(x / n | 0, y / n | 0)); q.base = p.base * n; return q; }
function wrapText(str, font, max, lines) { const words = str.split(/\s+/), out = []; let cur = ''; for (const w of words) { const t = cur ? cur + ' ' + w : w; if (!cur || pixText(t, font, BIG).w <= max) cur = t; else { out.push(cur); cur = w; } } if (cur) out.push(cur); return out.length <= lines ? out : null; }
function fitTitle(str, max, lines) { for (const [f, lh] of [[F43, 34], [F15, 21], [F10, 15]]) { const l = wrapText(str, f, max, lines); if (l && l.every(s => pixText(s, f, BIG).w <= max)) return { f, lh, l }; } let s = str.slice(0, 60); while (s && pixText(s + '…', F10, BIG).w > max) s = s.slice(0, -1); return { f: F10, lh: 15, l: [s + '…'] }; }
function cardNames(d) { if (d.anonymous) return []; const S = d.summary || {}, dead = d.projects.filter(p => p.status === 'abandoned' && p.name), pick = []; for (const id of [S.longest, S.biggest]) { const p = dead.find(p => p.id === id); if (p && !pick.includes(p)) pick.push(p); } for (const p of [...dead].sort((a, b) => (b.commits || 0) - (a.commits || 0))) if (!pick.includes(p)) pick.push(p); return pick.map(p => String(p.name)); }
function drawCard(d, fmt, names) {
  const F = FMT[fmt], W = F.w / F.s, H = F.h / F.s, land = fmt === 'landscape', S = d.summary || {}, N = d.projects.filter(p => p.status === 'abandoned').length;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), M = 18, footH = 27;
  const area = W * (land ? 92 : 185), k = clamp(Math.sqrt(area / Math.max(1, N) / 900), .42, 1.15), rows = N <= 3 ? 2 : clamp(Math.round((land ? 92 : 185) / (27 * k + 6)), 2, 9);
  const used = new Scene({ ...d, insights: [] }, W, H, { card: true, fit: true, noLiving: true, noMarks: true, k: k * 1.12, kr: .8, gap: k * 5, rows, flat: true, hz: land ? 112 : 236, mx: land ? 338 : 268, my: land ? 56 : 172, mr: land ? 38 : 50, pathH: footH - 6, margin: 6, noLamps: false, lampStep: 180 });
  used.draw(g, 0, 5, null, true);
  const put = (p, x, y) => { const sh = new Px(p.w, p.h); sh.d.set(p.d); sh.tint(C.ink, 1); const a = sh.canvas(); g.drawImage(a, x + 1, y + 1); g.drawImage(a, x, y + 1); g.drawImage(p.canvas(), x, y); };
  const text = (s, f, x, base, col = BIG, n = 1) => { let p = pixText(s, f, col); if (n > 1) p = scaled(p, n); put(p, Math.round(x), Math.round(base - p.base)); return p.w; };
  const T = fitTitle(String(d.epitaph?.title || 'Rest in Git'), W - M * 2 - (land ? 62 : 0), land ? 1 : 2);
  let y = land ? 38 : 48; T.l.forEach(l => { text(l, T.f, M, y); y += T.lh + 2; });
  const n = String(S.abandoned ?? N), med = S.median_lifespan_s == null ? null : span(S.median_lifespan_s, true), when = d.period?.kind === 'year' ? 'in ' + d.period.year : 'in all';
  if (land) { const w = text(n, F43, M, 92, C.yolk, 2), x = M + w + 9; text(S.abandoned === 1 ? 'project' : 'projects', F15, x, 73); text('went quiet ' + when, F10, x, 91, DIM);
    if (med) { const a = Math.max(x + 116, 178); text(med, F15, a, 73); text('median life', F10, a, 91, DIM); } }
  else { y += 36; const w = text(n, F43, M, y + 22, C.yolk, 3), x = M + w + 12; text(S.abandoned === 1 ? 'project' : 'projects', F15, x, y - 2); text('went quiet ' + when, F10, x, y + 18, DIM); y += 60; if (med) { text(med, F15, M, y, BIG, 1); text('median life', F10, M, y + 18, DIM); } }
  // the stone everybody reads
  const sw = land ? 98 : 128, sh = land ? 84 : 112, st = drawStone({ seed: 11, shape: 'round', mat: 'slate', size: 1, moss: .42, crack: .3, tilt: 0 }, 1, { w: sw, h: sh, shape: 'pshoulder' }), sx = land ? W - sw - 26 : Math.round((W - sw) / 2) - 5, sy = H - footH - sh + 2;
  g.fillStyle = '#0a1420'; for (let j = 0; j < 12; j++) for (let i = -4; i < st.w; i++) if (bayer(i, j) > j / 13) g.fillRect(sx + i - j, H - footH - 1 + j - 6, 1, 1);
  g.drawImage(st.canvas(), sx, sy - 5); const cx = sx + 7 + sw / 2, mid = (s, f, b, col) => { const p = pixText(s, f, col); put(p, Math.round(cx - p.w / 2), Math.round(b - p.base)); };
  mid('REST', F15, sy + (land ? 41 : 52), BIG); mid('IN GIT', F15, sy + (land ? 61 : 74), BIG);
  g.fillStyle = '#0a0f20'; g.fillRect(0, H - footH + 3, W, footH); for (let x = 0; x < W; x++) { const q = 1 + hash2(x, 3, 2) * 5 | 0; g.fillRect(x, H - footH + 3 - q, 1, q); }
  const rw = pixText('rip', F43, C.yolk).w; text('rip', F43, W - M - rw, H - 9, C.yolk);
  const room = W - M * 2 - rw - 14; let foot = ''; const list = names ? cardNames(d) : [];
  if (list.length) { for (const q of list.slice(0, 6)) { const t = foot ? foot + ', ' + q : 'Here lie ' + q; if (pixText(t, F10, DIM).w > room) { if (!foot) { let s = t; while (s.length > 10 && pixText(s + '…', F10, DIM).w > room) s = s.slice(0, -1); foot = s + '…'; } break; } foot = t; } }
  else { const l = S.common_last; if (l && l.generic === true && l.text) foot = 'Most common last words: “' + String(l.text) + '”'; if (!foot || pixText(foot, F10, DIM).w > room) foot = S.started != null ? S.started + ' started ' + when : ''; }
  if (foot) text(foot, F10, M, H - 9, DIM);
  const out = document.createElement('canvas'); out.width = F.w; out.height = F.h; const o = out.getContext('2d'); o.imageSmoothingEnabled = false; o.drawImage(c, 0, 0, F.w, F.h); return out;
}
