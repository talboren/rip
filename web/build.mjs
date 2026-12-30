// node web/build.mjs  ->  web/report.html (one self-contained file, no dependencies)
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const at = p => new URL(p, import.meta.url), read = p => readFileSync(at(p), 'utf8'), put = (s, k, v) => s.split(k).join(v);
const sha = s => `'sha256-${createHash('sha256').update(s).digest('base64')}'`;
let css = read('src/style.css'); for (const f of ['jacquard24', 'jersey10', 'jersey15', 'tiny5']) css = put(css, `__F_${f}__`, 'data:font/woff2;base64,' + readFileSync(at(`src/fonts/${f}.woff2`)).toString('base64'));
const js = '\n"use strict";(() => {\n' + ['art', 'scene', 'cards', 'app'].map(f => read(`src/${f}.js`)).join('\n') + '})();\n';
if (js.includes('</script') || js.includes('__RIP_DATA__')) throw Error('script would break the page');
const esc = { '<': '\\u003c', '>': '\\u003e', '&': '\\u0026', '\u2028': '\\u2028', '\u2029': '\\u2029' };
const demo = JSON.stringify(JSON.parse(read('demo-data.json'))).replace(/[<>&\u2028\u2029]/g, c => esc[c]);
let html = read('src/index.html');
html = put(html, '__CSP__', `default-src 'none'; script-src ${sha(js)}; style-src ${sha(css)}; font-src data:; img-src data: blob:; base-uri 'none'; form-action 'none'`);
html = put(put(put(html, '__CSS__', css), '__DEMO__', demo), '__JS__', js);
if (html.split('__RIP_DATA__').length !== 2) throw Error('data token must appear exactly once');
writeFileSync(at('report.html'), html); console.log('web/report.html', (html.length / 1024).toFixed(0) + ' KB');
