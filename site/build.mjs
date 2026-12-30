// node site/build.mjs  ->  site/dist (static files, no dependencies)
// SITE_URL=https://example.com/ makes the social preview address absolute, which link previews need.
//
// The cemetery is the report itself: script, style, fonts, markup and demo data are read from web/.
// Where the report's code must differ on a page, swap() changes it and fails if the original line is gone.
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync } from 'node:fs';
const at = p => new URL(p, import.meta.url), read = p => readFileSync(at(p), 'utf8'), out = p => at('dist/' + p);
const swap = (s, from, to, times = 1) => { const n = s.split(from).length - 1; if (n !== times) throw Error(`expected ${times} of, found ${n}: ${from}`); return s.split(from).join(to); };
const escape = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const between = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < 0) throw Error(`web/src/index.html changed: ${a} … ${b}`); return s.slice(i, j); };

let url = process.env.SITE_URL || process.env.CF_PAGES_URL || ''; if (url && !url.endsWith('/')) url += '/';
if (!url) console.warn('SITE_URL is not set: og:image stays relative, and most link previews will ignore it');

// --- script
let app = read('../web/src/app.js');
app = swap(app, 'const at = e => [e.clientX / scale, e.clientY / scale];', 'const at = e => { const r = world.getBoundingClientRect(); return [(e.clientX - r.left) / scale, (e.clientY - r.top) / scale]; };');
app = swap(app, ".getBoundingClientRect().bottom / scale", ".getBoundingClientRect().bottom / scale - stage.getBoundingClientRect().top / scale", 2);
app = swap(app, 'const b = q.getBoundingClientRect(); return [b.left / scale, b.top / scale, b.right / scale, b.bottom / scale]', 'const b = q.getBoundingClientRect(), o = stage.getBoundingClientRect().top; return [b.left / scale, (b.top - o) / scale, b.right / scale, (b.bottom - o) / scale]');
app = swap(app, "$('#line').getBounding", "$('#facts').getBounding"); // the buttons sit below the line here
app = swap(app, 'lineBottom + mr + 4), H * .4)', 'lineBottom + mr + 4), H * .5)'); // more words in the sky, so a lower moon on phones
app = swap(app, 'This page makes no network requests. It contains project names and commit messages, so treat the file as private.', 'These projects are fictional. Your own report is a single file that makes no network requests. It contains project names and commit messages, so treat it as private.');
app = swap(app, "'Share the card, not this file.'", "'These projects are fictional. Yours never leave your machine.'");
const js = '"use strict";(() => {\n' + [read('src/before.js'), ...['art', 'scene', 'cards'].map(f => read(`../web/src/${f}.js`)), app, read('src/after.js')].join('\n') + '})();\n';

// --- style
let css = read('../web/src/style.css'); for (const f of ['jacquard24', 'jersey10', 'jersey15', 'tiny5']) css = swap(css, `__F_${f}__`, `fonts/${f}.woff2`);
css += read('src/site.css');

// --- terminal: a recorded run of the real command, colour codes turned into spans
function terminal(cols) {
  const raw = read(`src/terminal-${cols}.cast`).trim().split('\n').slice(1).map(l => JSON.parse(l)[2]).join('');
  const text = raw.slice(raw.lastIndexOf('\r\x1b[K') + 4).replace(/\r/g, '').replace(/^\n+|\s+$/g, ''); let open = false, html = '';
  for (const part of text.split(/(\x1b\[[\d;]*m)/)) { const m = /^\x1b\[([\d;]*)m$/.exec(part);
    if (!m) { if (part.includes('\x1b')) throw Error('unexpected escape in terminal output'); html += escape(part); continue; }
    if (open) html += '</span>'; const code = m[1].split(';').pop(); open = code !== '0'; if (open) html += `<span class="a${code}">`; }
  return `<span class="a90">$</span> ripgit ~/Developer\n\n` + html + (open ? '</span>' : '');
}

// --- page
const demo = JSON.parse(read('../web/demo-data.json')), shell = read('../web/src/index.html');
let stage = between(shell, '<canvas id="world"', '<dialog id="how"'); const dialogs = between(shell, '<dialog id="how"', '<noscript>');
stage = swap(stage, '<span id="period"></span>', '<span id="period">Fictional repos. Familiar last words.</span>');
stage = swap(stage, '<h1 id="title"></h1>', '<h1 id="title">Here lie the projects <span>you were definitely going to finish.</span></h1>');
stage = swap(stage, '<p id="line" class="say"></p>', '<p id="line" class="say">rip scans local Git repos and draws a <span class="nb">pixel-art</span> graveyard for the projects that went quiet. Pick a headstone to read your last commit subject.</p>');
stage = swap(stage, '<p id="facts" class="say"></p>', '<p id="facts" class="say"><a class="go" href="#install">Install rip</a> <a href="https://github.com/talboren/rip">View on GitHub</a></p>');
stage = swap(stage, 'aria-label="Report"', 'aria-label="Demo cemetery"');
stage += '<noscript><p class="fail">The cemetery is drawn with JavaScript. The rest of this page works without it.</p></noscript>\n<script type="application/json" id="rip-data">' + JSON.stringify(demo).replace(/</g, '\\u003c') + '</script>';

const WORDS = ['uber-for-houseplants', 'ai-wrapper', 'smart-toaster', 'rust-rewrite-of-my-blog'], D = 86400;
const life = s => s < 5400 ? Math.floor(s / 60) + ' minutes' : s < 2 * D ? Math.floor(s / 3600) + ' hours' : Math.floor(s / D) + ' days';
const buried = WORDS.map(n => { const p = demo.projects.find(p => p.name === n && p.status === 'abandoned'); if (!p) throw Error('no abandoned demo project ' + n); return `<li><canvas data-id="${p.id}" aria-hidden="true"></canvas><div><q>${escape(p.last_words)}</q><span>${escape(p.name)}, ${life(p.lifespan_s)}, ${p.commits} commits</span></div></li>`; }).join('');

let html = read('src/index.html');
for (const [k, v] of Object.entries({ __STAGE__: stage, __DIALOGS__: dialogs, __TERM84__: terminal(84), __TERM44__: terminal(44), __BURIED__: buried, __URL__: escape(url), __CANONICAL__: url ? `<link rel="canonical" href="${escape(url)}">\n` : '' })) html = swap(html, k, v);

rmSync(at('dist'), { recursive: true, force: true }); mkdirSync(out('fonts'), { recursive: true });
writeFileSync(out('index.html'), html); writeFileSync(out('rip.js'), js); writeFileSync(out('rip.css'), css);
for (const f of ['jacquard24', 'jersey10', 'jersey15', 'tiny5']) for (const x of ['.woff2', '-OFL.txt']) cpSync(at(`../web/src/fonts/${f}${x}`), out(`fonts/${f}${x}`));
cpSync(at('src/fonts'), out('fonts'), { recursive: true });
for (const f of ['favicon.svg', 'touch-icon.png', 'og.png', '_headers']) cpSync(at('src/' + f), out(f));
console.log('site/dist', (html.length / 1024).toFixed(0) + ' KB page,', (js.length / 1024).toFixed(0) + ' KB script');
