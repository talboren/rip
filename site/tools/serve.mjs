// node site/tools/serve.mjs [PORT]   serves site/dist on this machine with the headers from _headers
import { createServer } from 'node:http'; import { readFileSync } from 'node:fs'; import { extname } from 'node:path'; import { pathToFileURL } from 'node:url';
const root = new URL('../dist/', import.meta.url), TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
export function serve(port = 0) {
  const headers = readFileSync(new URL('_headers', root), 'utf8').split('\n/')[0].split('\n').slice(1).filter(Boolean).map(l => { const i = l.indexOf(':'); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; });
  return new Promise(ok => { const s = createServer((q, r) => { let p = new URL(q.url, 'http://x').pathname.slice(1) || 'index.html'; let b; try { if (p.includes('..')) throw 0; b = readFileSync(new URL(p, root)); } catch { r.writeHead(404); return r.end(); } r.writeHead(200, { ...Object.fromEntries(headers), 'Content-Type': TYPE[extname(p)] || 'text/plain' }); r.end(b); }).listen(port, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${s.address().port}/`, close: () => s.close() })); });
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) console.log((await serve(+process.argv[2] || 4173)).url);
