const $ = s => document.querySelector(s), el = (t, x, c) => { const e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; return e; };
const plural = (n, a, b) => Number(n).toLocaleString('en') + ' ' + (n === 1 ? a : b || a + 's');
function span(s) { // METHODOLOGY.md section 4: durations round down
  if (s == null) return null; if (s <= 0) return 'a single commit'; const u = (d, w) => plural(Math.floor(s / d), w); return s < 60 ? 'under a minute' : s < 5400 ? u(60, 'minute') : s < 172800 ? u(3600, 'hour') : s < 60 * DAY ? u(DAY, 'day') : s < 730 * DAY ? u(30.44 * DAY, 'month') : (Math.floor(s * 10 / (365 * DAY)) / 10).toFixed(1) + ' years'; }
const MONTHS = 'January February March April May June July August September October November December'.split(' ');
const when = (t, tz) => { if (t == null) return null; const d = new Date((t + (tz || 0) * 60) * 1000); return d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()] + ' ' + d.getUTCFullYear(); };

const clean = v => typeof v === 'string' ? v.replace(/[\p{Cc}\p{Cf}]+/gu, ' ').trim() : v; // no control or bidi characters
function load() {
  const parse = id => JSON.parse($(id).textContent); const raw = $('#rip-data').textContent.trim();
  const d = raw === '__RIP_' + 'DATA__' || !raw ? parse('#rip-demo') : JSON.parse(raw);
  if (!d || typeof d !== 'object') throw Error('no data'); d.projects = Array.isArray(d.projects) ? d.projects.filter(p => p && typeof p === 'object') : []; d.insights = Array.isArray(d.insights) ? d.insights.filter(Boolean) : []; d.summary = d.summary || {};
  for (const p of d.projects) for (const k of ['name', 'first_words', 'last_words', 'language']) p[k] = clean(p[k]); return d;
}
let data; try { data = load(); } catch { document.body.append(el('p', 'The data in this report could not be read. Run the scan again to rebuild it.', 'fail')); throw Error('rip: unreadable report data'); }
const S = data.summary, calm = matchMedia('(prefers-reduced-motion: reduce)');
const world = $('#world'), ctx = world.getContext('2d', { alpha: false }), card = $('#card'), walk = $('#walk');
let scene, scale = 3, cam = 0, goal = 0, sel = null, pinned = false, dirty = true, vel = 0, drag = null, clock = 0;
const keeper = { x: 40, dir: 1, cat: 10, step: 0, moving: false };

// sky copy
const dead = S.abandoned ?? data.projects.filter(p => p.status === 'abandoned').length;
$('#period').textContent = (data.period?.label || '') + (data.demo ? ', a demo' : '');
$('#title').textContent = data.epitaph?.title || 'Here lie the projects you were definitely going to finish.';
$('#line').textContent = data.epitaph?.line || '';
const n0 = S.started ?? data.projects.length, medS = S.median_lifespan_s;
const told = n0 < 5 || String(data.epitaph?.line || '').startsWith(n0 + ' project'); // the epitaph already gave the count
$('#facts').textContent = !n0 ? '' : `${told ? '' : `${plural(n0, 'project')} started, ${dead ? dead.toLocaleString('en') : 'none'} went quiet.`}${dead >= 3 && medS != null ? medS > 0 ? ' The quiet ones lasted a median of ' + span(medS) + '.' : ' The median lifespan was a single commit.' : ''}`.trim();
$('#open-share').hidden = !data.projects.length;
document.title = 'rip' + (data.period?.label ? ' ' + data.period.label : '');

function build() {
  const vw = innerWidth, vh = innerHeight, dpr = devicePixelRatio || 1, want = clamp(Math.min(vh / 262, vw / (vw < 760 ? 190 : 320)), 1.4, 9), k = Math.max(1, Math.round(want * dpr)); scale = k / dpr;
  const W = Math.ceil(vw / scale), H = Math.ceil(vh / scale), keep = sel && sel.ref, frac = scene && scene.L ? cam / scene.L : 0; world.width = W; world.height = H; world.style.width = W * scale + 'px'; world.style.height = H * scale + 'px';
  const bar = $('#bar').offsetHeight / scale, headBottom = $('#sky').getBoundingClientRect().bottom / scale, tall = H > W * 1.15;
  const lineBottom = $('#line').getBoundingClientRect().bottom / scale, mr = Math.round(clamp(Math.min(W, H) * (tall ? .17 : .15), 20, 62)), my = tall ? Math.min(Math.max(H * .26, lineBottom + mr + 4), H * .4) : undefined;
  const head = [...$('#sky').children].filter(e => e.textContent.trim()).map(e => { const q = document.createRange(); q.selectNodeContents(e); const b = q.getBoundingClientRect(); return [b.left / scale, b.top / scale, b.right / scale, b.bottom / scale]; });
  scene = new Scene(data, W, H, { head, bar: Math.round(bar - 12), mr, my, hz: Math.round(clamp(Math.max(headBottom + 8, tall ? my + mr * .6 : 0), H * (tall ? .38 : .44), H * .52)) }); scene.keeper = drawKeeper;
  cam = goal = frac * scene.L; list(); if (keep) { sel = scene.items.find(i => i.ref === keep) || null; if (sel) show(sel, pinned); }
  $('.walk').style.visibility = scene.L < 4 ? 'hidden' : ''; dirty = true; place();
}
const say = it => it.kind === 'mark' ? it.ref.text || it.ref.headline || '' : (it.ref.name || 'Unnamed') + ', ' + ({ abandoned: 'went quiet', dormant: 'dormant', active: 'active', young: 'newly started', finished: 'finished' }[it.ref.status]) + (it.kind === 'stone' && it.ref.died != null ? ' ' + when(it.ref.died, it.ref.tz_min) : '');
function list() { const ul = $('#stones'), had = ul.contains(document.activeElement); ul.replaceChildren(...scene.nav.map((it, i) => { const b = el('button', say(it)); b.type = 'button'; b.tabIndex = i ? -1 : 0; b.addEventListener('focus', () => { pick(it, true, true); }); it.b = b; const li = el('li'); li.append(b); return li; })); if (had && sel) sel.b?.focus(); }

// inscriptions
function row(dl, k, v) { if (v == null || v === '') return; dl.append(el('dt', k), el('dd', String(v))); }
function show(it, pin) {
  const p = it.ref, dl = card.querySelector('dl'), last = card.querySelector('.last'), h = card.querySelector('h3'); dl.replaceChildren(); last.replaceChildren(); pinned = pin; card.classList.toggle('pin', pin); card.classList.toggle('mark', it.kind === 'mark');
  if (it.kind === 'mark') { card.querySelector('.lies').textContent = ''; h.textContent = p.headline ?? ''; last.append(el('span', p.text ?? '', 'told')); }
  else { const tz = p.tz_min, dead = p.status === 'abandoned';
    card.querySelector('.lies').textContent = { abandoned: 'Here lies', dormant: 'Here sleeps', active: 'Here grows', young: 'Just planted', finished: 'Finished' }[p.status]; h.textContent = p.name || 'Unnamed';
    row(dl, 'Born', when(p.born, tz)); row(dl, dead ? 'Died' : 'Last commit', when(p.died, tz)); if (dead && p.commits !== 1) row(dl, 'Lifespan', p.lifespan_s ? span(p.lifespan_s) : null);
    row(dl, 'Commits', p.commits?.toLocaleString('en')); row(dl, 'Active days', p.active_days?.toLocaleString('en')); row(dl, 'Language', p.language);
    if (p.resurrections > 0) row(dl, 'Resurrected', p.resurrections === 1 ? 'Once' : p.resurrections + ' times'); if (p.status_source === 'manual') row(dl, 'Decided by', 'You');
    if (p.last_words) last.append(el('span', dead ? 'Last words' : 'Latest words'), el('q', p.last_words)); }
  last.hidden = !last.childNodes.length; card.hidden = false; const cs = Math.max(2, Math.round(scale)), w = card.offsetWidth, hh = card.querySelector('.in').offsetHeight, cv = card.querySelector('canvas');
  const t = it.t || { seed: hash(String(p.id)), shape: 'round', mat: 'slate', size: 1, moss: it.kind === 'mark' ? .1 : .3, crack: .1, tilt: 0 }, wood = t.shape === 'woodcross' || it.kind === 'mark';
  const shape = wood ? 'pflat' : { flat: 'pflat', slant: 'pflat', pillar: 'pflat', obelisk: 'pgothic', gothic: 'pgothic', angel: 'pgothic', shoulder: 'pshoulder', scroll: 'pshoulder', celtic: 'pshoulder', cross: 'pshoulder' }[t.shape] || 'pround';
  const px = drawStone({ ...t, moss: t.moss * .8 }, 1, { w: Math.floor(w / cs) - 7, h: Math.floor(hh / cs), shape, wood }), c = px.canvas(); cv.width = c.width; cv.height = c.height; cv.getContext('2d').drawImage(c, 0, 0); cv.style.width = c.width * cs + 'px'; cv.style.top = -5 * cs + 'px';
  place();
}
function place() { if (card.hidden || !sel) return; const w = card.offsetWidth, h = card.offsetHeight, vw = innerWidth, vh = innerHeight, bar = $('#bar').offsetHeight; let x, y;
  if (vw < 760) { x = (vw - w) / 2; y = Math.max(14, Math.min(20, vh - bar - h)); const top = (sel.Y + sel.px.foot.oy) * scale; if (top < h + 24) { const under = sel.y * scale + 16; if (vh - bar - under > h) y = under; } }
  else { const sx = scene.screenX(sel, cam) * scale, half = sel.px.foot.sw * scale / 2 + 22; x = sx < vw / 2 ? sx + half : sx - half - w; x = clamp(x, 16, vw - w - 16); y = clamp(sel.y * scale - h * .72, 24, Math.max(24, vh - bar - h - 6)); }
  card.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`; }
function pick(it, pin, follow) { if (!it) return drop(); const same = sel === it && !card.hidden && pinned === pin; sel = it; if (!same) show(it, pin); if (follow) { const m = scene.W * (innerWidth < 760 ? .2 : .3), sx = it.x - goal * it.row.p; if (sx < m || sx > scene.W - m) go(scene.camFor(it)); } for (const b of $('#stones').querySelectorAll('[tabindex="0"]')) b.tabIndex = -1; it.b.tabIndex = 0; dirty = true; }
function drop() { sel = null; pinned = false; card.hidden = true; dirty = true; }
function go(c) { goal = scene.camClamp(c); vel = 0; if (calm.matches) cam = goal; dirty = true; }

// walking
const at = e => [e.clientX / scale, e.clientY / scale];
world.addEventListener('pointerdown', e => { if (e.button) return; drag = { x: e.clientX, c: cam, moved: false, t: performance.now(), lx: e.clientX, type: e.pointerType }; vel = 0; goal = cam; world.setPointerCapture(e.pointerId); });
world.addEventListener('pointermove', e => {
  if (drag) { const dx = e.clientX - drag.x; if (Math.abs(dx) > 6) { drag.moved = true; world.classList.add('drag'); } if (drag.moved) { const n = performance.now(); vel = vel * .6 + ((drag.lx - e.clientX) / scale / Math.max(8, n - drag.t) * 1000) * .4; drag.lx = e.clientX; drag.t = n; goal = cam = scene.camClamp(drag.c - dx / scale); dirty = true; place(); } return; }
  if (e.pointerType !== 'mouse') return; const it = scene.hit(...at(e), cam); world.classList.toggle('on', !!it); if (pinned) return; if (it) { if (it !== sel) pick(it, false); } else if (sel) drop(); });
const up = e => { if (!drag) return; const d = drag; drag = null; world.classList.remove('drag'); if (e.type === 'pointercancel') return; if (d.moved) { if (performance.now() - d.t > 90 || calm.matches) vel = 0; return; } const it = scene.hit(...at(e), cam, e.pointerType === 'mouse' ? 2 : 6); if (it) { if (it === sel && pinned) drop(); else pick(it, true, innerWidth < 760); } else drop(); };
world.addEventListener('pointerup', up); world.addEventListener('pointercancel', up); world.addEventListener('pointerleave', () => { if (!pinned && !drag) drop(); });
addEventListener('wheel', e => { if (document.querySelector('dialog[open]') || e.ctrlKey) return; const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; go(goal + d * (e.deltaMode ? 16 : 1) / scale * .9); if (!pinned) drop(); }, { passive: true });
walk.addEventListener('input', () => { go(walk.value / 1000 * scene.L); if (sel) drop(); });
card.querySelector('.x').addEventListener('click', () => { const b = sel?.b; drop(); b?.blur(); });
addEventListener('keydown', e => { if (document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === 'Escape') { const b = document.activeElement; drop(); if ($('#stones').contains(b)) b.blur(); return; }
  if (e.target === walk) return; const n = scene.nav; let i = sel ? n.indexOf(sel) : -1; const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 1, ArrowUp: -1 }[e.key]; let to = null; if (step) to = i < 0 ? n.reduce((b, q) => Math.abs(scene.camFor(q) - cam) < Math.abs(scene.camFor(b) - cam) ? q : b, n[0]) : n[clamp(i + step, 0, n.length - 1)]; else if (e.key === 'Home') to = n[0]; else if (e.key === 'End') to = n[n.length - 1]; if (to) { e.preventDefault(); if (document.activeElement === to.b) pick(to, true, true); else to.b.focus({ preventScroll: true }); } });

// the keeper and the cat
let keepC, catC; function drawKeeper(g, c, t) {
  keepC ||= KEEP_LEG.map(l => { const p = new Px(20, 20).sprite(KEEP_TOP.concat(l), PAL, 0, 2); p.rect(12, 12, 1, 2, STONES.slate[3]); p.rect(11, 14, 4, 5, STONES.slate[1]); p.rect(12, 15, 2, 3, GOLD[3]); p.set(12, 16, GOLD[4]); return p.canvas(); }); catC ||= [0, 1].map(i => new Px(8, 7).sprite(SPR['cat' + i], { ...PAL, k: hex('#0d0b1e') }, 0, 0).canvas());
  const y = scene.H - scene.pathH + 19, x = Math.round(keeper.x - c), cx = Math.round(keeper.cat - c), f = keeper.moving ? Math.floor(keeper.step / 5) % 4 : 0;
  g.save(); if (keeper.catDir < 0) { g.translate(cx * 2 + 8, 0); g.scale(-1, 1); } g.drawImage(catC[keeper.catMoving ? Math.floor(keeper.step / 4) % 2 : (Math.sin(t * .8) > .7 ? 1 : 0)], cx, y - 4); g.restore();
  g.save(); if (keeper.dir < 0) { g.translate(x * 2, 0); g.scale(-1, 1); } g.drawImage(keepC[f], x - 7, y - 20); g.restore(); scene.glow(g, x + keeper.dir * 6, y - 3, t, 4);
}
function moveKeeper(dt) { const top = scene.W + scene.L - 14, aim = clamp(sel ? sel.x - cam * sel.row.p + cam - 14 : goal + scene.W * .36, 14, top); if (calm.matches) { keeper.x = aim; keeper.cat = aim - 26; keeper.catDir = 1; keeper.moving = false; return; }
  keeper.x = clamp(keeper.x, cam - 60, cam + scene.W + 60); const d = aim - keeper.x; keeper.moving = Math.abs(d) > 2; if (keeper.moving) { const v = Math.min(Math.abs(d), (38 + Math.abs(d) * .7) * dt); keeper.x += Math.sign(d) * v; keeper.dir = Math.sign(d); keeper.step += v; }
  const cd = keeper.x - keeper.dir * 24 - 4 - keeper.cat; keeper.catMoving = Math.abs(cd) > 5; if (keeper.catMoving) { keeper.catDir = Math.sign(cd); keeper.cat += Math.sign(cd) * Math.min(Math.abs(cd), (34 + Math.abs(cd) * .8) * dt); } }

// a caption in the sky says where you are
let capKey = ''; function caption() { const away = cam > scene.W * .3 && scene.L > scene.W * .4; document.body.classList.toggle('away', away); if (!away) return; const w = $('#where'), mid = scene.gate != null && cam > scene.gate - scene.W * .12; let a = '', b = '';
  if (mid) { a = 'The living'; b = [S.active && S.active + ' growing', S.young && S.young + ' just planted', S.dormant && S.dormant + ' asleep', S.finished && S.finished + ' finished'].filter(Boolean).join(', '); }
  else { let best = null, bd = 1e9; for (const s of scene.stones) { const d = Math.abs(scene.camFor(s) - cam); if (s.ref.died != null && d < bd) { bd = d; best = s; } } if (best) { const d = new Date((best.ref.died + (best.ref.tz_min || 0) * 60) * 1000), m = d.getUTCMonth(); if (data.period?.kind === 'year' && d.getUTCFullYear() === data.period.year) { a = MONTHS[m]; const n = S.deaths_by_month?.[m], soon = Date.UTC(data.period.year, m + 1, 1) / 1000 > (data.generated_at ?? 1e12) - 90 * DAY; b = n ? n + ' went quiet' + (soon ? ' so far. Too soon to tell.' : '') : ''; } else a = String(d.getUTCFullYear()); } }
  if (a + b !== capKey) { capKey = a + b; w.firstChild.textContent = a; w.lastChild.textContent = b; } }

let prev = 0, lastCam = -1; function frame(now) { requestAnimationFrame(frame); const dt = Math.min(.05, (now - prev) / 1000); prev = now; if (!scene) return;
  if (!drag && Math.abs(vel) > 4) { cam = goal = scene.camClamp(cam + vel * dt); vel *= Math.exp(-dt * 3.2); } else if (!drag && cam !== goal) { cam += (goal - cam) * (1 - Math.exp(-dt * 9)); if (Math.abs(goal - cam) < .3) cam = goal; }
  if (calm.matches && !dirty && cam === lastCam) return; clock += dt; if (cam !== lastCam) { if (sel) place(); if (document.activeElement !== walk || drag || sel) walk.value = scene.L ? Math.round(cam / scene.L * 1000) : 0; caption(); lastCam = cam; }
  moveKeeper(dt); scene.draw(ctx, cam, clock, sel, calm.matches); dirty = false; }

// how we decide
function how() {
  const b = $('#how .body'); if (b.childNodes.length) return; const R = data.rules || {}, A = data.scan || {}, pic = (px, s = 2) => { const c = px.canvas(); c.style.width = c.width * s + 'px'; return c; }, t = (o) => ({ seed: 9, shape: 'round', mat: 'slate', size: .3, moss: 0, crack: 0, tilt: 0, ...o });
  const ul = rows => { const u = el('ul'); for (const [px, h, s] of rows) { const li = el('li'), d = el('div'); d.append(el('b', h), el('span', s)); li.append(pic(px, 2), d); u.append(li); } return u; }; const h2 = el('h2', 'How we decide'); h2.id = 'how-t';
  b.append(h2, el('p', 'Silence is only a proxy. Git knows when you last committed. It cannot tell a dead project from a finished one.', 'lead'), el('h3', 'Which plot a project gets'));
  b.append(ul([[drawStone(t({})), 'Went quiet', `No commits for ${R.silence_days ?? 90} days, or for ${R.quick_silence_days ?? 30} if it lived under ${R.quick_life_days ?? 7} days.`], [paintTree(5, -.25, null), 'Asleep', `No commits for ${R.dormant_days ?? 30} days, but not long enough for a stone.`], [paintTree(8, -.4, BLOOMS[0]), 'Growing', 'Still getting commits.'], [paintYoung(3), 'Just planted', `Born less than ${R.young_days ?? 14} days ago. Too soon to say.`], [paintFinished(1), 'Finished', 'Only you can say so. Run ripgit mark PATH finished, then scan again. Your mark beats every rule here.']]));
  b.append(el('p', `A project is yours if you made at least half of its commits, or its first commit and at least a quarter. It is resurrected if it was silent for ${R.resurrection_gap_days ?? 90} days or more and then got another commit. Lifespan runs from your first commit to your last. It is not time spent.`), el('h3', 'How to read a stone'));
  b.append(ul([[drawStone(t({ shape: 'woodcross' })), 'Shape is lifespan', 'A wooden cross or a small nub had one commit. Tall crosses, obelisks and angels lasted months.'], [drawStone(t({ mat: 'sand', size: 1, shape: 'shoulder' })), 'Colour is language, size is commits', 'Projects in the same language are cut from the same rock.'], [drawStone(t({ moss: .8, crack: .9, seed: 21 })), 'Moss and cracks are silence', 'The longer the silence, the more the weather has had its way.'], [new Px(14, 16).sprite(SPR.ghost, PAL, 2, 2), 'A ghost came back at least once', 'Fresh soil means the last commit was recent. A candle means 25 commits or more.']]));
  const skip = (A.skipped || []).filter(s => s && s.count > 0).map(s => s.count + ' ' + ({ no_commits_by_you: 'had no commits by you', not_yours: 'were mostly other people’s work', empty: 'were empty', excluded: 'were excluded', unreadable: 'could not be read', submodule: 'were submodules', duplicate_clone: 'were second clones', bad_dates: 'had no usable dates', shallow_history: 'were shallow clones with no known birth' }[s.reason] || String(s.reason).replace(/_/g, ' ')));
  b.append(el('h3', 'This scan')); if (A.repos_found != null) b.append(el('p', `${plural(A.repos_found, 'repo')} found, ${plural(A.repos_analyzed ?? 0, 'repo')} read${A.ms != null ? ' in ' + (A.ms < 1000 ? A.ms + ' ms' : (A.ms / 1000).toFixed(1) + ' s') : ''}.${skip.length ? ' Left out: ' + skip.join(', ') + '.' : ''}`)); b.append(el('p', 'This page makes no network requests. It contains project names and commit messages, so treat the file as private.', 'fine'));
}
$('#open-how').addEventListener('click', () => { how(); drop(); $('#how').showModal(); }); $('#open-share').addEventListener('click', () => { drop(); $('#share').showModal(); preview(); });
for (const d of document.querySelectorAll('dialog')) d.addEventListener('click', e => { if (e.target === d) d.close(); });

// share cards
const opt = () => [document.querySelector('[name=fmt]:checked').value, $('#names').checked && !data.anonymous]; let current;
function preview() { const [f, n] = opt(); current = drawCard(data, f, n); const c = $('#preview'); c.width = current.width; c.height = current.height; c.getContext('2d').drawImage(current, 0, 0); c.setAttribute('aria-label', `Preview of the ${f} card. ${data.epitaph?.title || ''}. ${dead} went quiet.`); $('#privacy').textContent = (n ? 'Project names will be visible in this image. ' : 'No project names or paths. Commit text appears only when it is as generic as “fix”. ') + 'Share the card, not this file.'; }
$('#names-l').hidden = !!data.anonymous || !cardNames(data).length; for (const i of document.querySelectorAll('.opts input')) i.addEventListener('change', preview);
$('#save').addEventListener('click', () => { const [f] = opt(); current.toBlob(b => { const a = document.createElement('a'), u = URL.createObjectURL(b); a.href = u; a.download = 'rip-' + (data.period?.kind === 'year' ? data.period.year : 'all') + (f === 'portrait' ? '-portrait' : '') + '.png'; a.click(); if ($('#names').checked) { $('#names').checked = false; preview(); } setTimeout(() => URL.revokeObjectURL(u), 5000); }, 'image/png'); });

let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(build, 120); }); calm.addEventListener('change', () => dirty = true);
Promise.all(['43px Jacquard24', '18.667px Jersey10', '27px Jersey15', '8px Tiny5'].map(f => document.fonts.load(f))).catch(() => {}).then(() => { textCache.clear(); build(); requestAnimationFrame(frame); document.documentElement.dataset.ready = '1'; });
