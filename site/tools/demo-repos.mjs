// node site/tools/demo-repos.mjs DIR   (DIR must not exist)
// Builds real Git repositories for the fictional projects in web/src/demo.mjs, so a real
// ripgit run can supply the terminal output, screenshots and recording. Then:
//   HOME=DIR RIPGIT_NOW=1798675200 ripgit DIR/Developer --no-open
import { readFileSync, mkdirSync, existsSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { join, resolve } from 'node:path';
const out = resolve(process.argv[2] || ''); if (!process.argv[2] || existsSync(out)) { console.error('usage: demo-repos.mjs DIR (must not exist)'); process.exit(2); }

// Run the simulation without its two output lines, and take the commit times it made.
const src = readFileSync(new URL('../../web/src/demo.mjs', import.meta.url), 'utf8'), cut = src.indexOf('\nwriteFileSync(');
if (cut < 0) throw Error('demo.mjs changed: no writeFileSync line');
const { projects, commitsOf } = await import('data:text/javascript,' + encodeURIComponent(src.slice(0, cut) + '\nexport { projects, commitsOf };'));

const ME = 'Robin Vale <robin@example.com>', PAL = 'Sam Other <sam@example.org>', dev = join(out, 'Developer');
const env = { PATH: process.env.PATH, HOME: out, GIT_CONFIG_NOSYSTEM: '1' };
const git = (dir, args, input = '') => new Promise((ok, no) => {
  const c = spawn('git', ['-C', dir, ...args], { env, stdio: ['pipe', 'ignore', 'pipe'] }); let err = '';
  c.stderr.on('data', d => err += d); c.on('error', no); c.on('close', code => code ? no(Error(`git ${args[0]} in ${dir}: ${err}`)) : ok()); c.stdin.end(input);
});
const jobs = [], later = f => jobs.push(f);
const EXT = { TypeScript: 'ts', JavaScript: 'js', Python: 'py', Rust: 'rs', Go: 'go', Swift: 'swift', Ruby: 'rb', C: 'c', 'C++': 'cpp', Shell: 'sh', HTML: 'html', Lua: 'lua', Elixir: 'ex', Kotlin: 'kt', Zig: 'zig', Haskell: 'hs' };
const MIDDLE = ['add tests', 'remove tests', 'rename everything', 'tidy up', 'small fix', 'try another way', 'undo that', 'better names', 'make it work', 'add readme', 'handle empty input', 'update deps', 'less clever', 'move files around'];
const bytes = s => Buffer.byteLength(s), data = s => `data ${bytes(s)}\n${s}\n`;

// commits: [{ t, msg, who }]
async function repo(name, language, commits, { tags = 0, remote = false, lines = 40, churn = 0 } = {}) {
  const dir = join(dev, name); mkdirSync(dir, { recursive: true }); await git(dir, ['init', '-q', '-b', 'main']);
  const file = 'main.' + (EXT[language] || 'txt'), n = commits.length, per = Math.max(3, Math.ceil(lines / n)); let text = [], s = '';
  commits.forEach((c, i) => {
    if (i && churn) text.splice(0, Math.min(text.length - 1, Math.round(per * churn)));
    for (let q = 0; q < per; q++) text.push(`${name} ${i}.${q}`);
    s += `commit refs/heads/main\nauthor ${c.who} ${c.t} +0200\ncommitter ${c.who} ${c.t} +0200\n${data(c.msg)}`;
    if (!i) s += `M 100644 inline README.md\n${data('# ' + name + '\n')}`;
    s += `M 100644 inline ${file}\n${data(text.join('\n') + '\n')}\n`;
  });
  for (let i = 1; i <= tags; i++) s += `reset refs/tags/v0.${i}\nfrom refs/heads/main\n\n`;
  await git(dir, ['fast-import', '--quiet'], s); await git(dir, ['reset', '-q', '--hard']);
  if (remote) await git(dir, ['remote', 'add', 'origin', `https://git.example.com/robin/${name}.git`]);
}

mkdirSync(dev, { recursive: true });
writeFileSync(join(out, '.gitconfig'), '[user]\n\tname = Robin Vale\n\temail = robin@example.com\n[gc]\n\tauto = 0\n');
for (const p of projects) {
  const t = commitsOf.get(p), n = t.length, commits = t.map((at, i) => ({ t: at, who: ME, msg: i === 0 ? p.first_words : i === n - 1 ? p.last_words : MIDDLE[(i * 5 + p.name.length) % MIDDLE.length] + (i > MIDDLE.length ? ' ' + Math.ceil(i / MIDDLE.length) : '') }));
  if (p.contributors > 1) commits.splice(1, 0, { t: t[0] + 30, who: PAL, msg: 'sam was here' });
  later(() => repo(p.name, p.language, commits, { tags: p.tags, remote: p.has_remote, lines: p.lines_added, churn: p.lines_added ? p.lines_removed / p.lines_added : 0 }));
}
// Repositories ripgit must leave out: other people's work, and two with nothing in them.
const T0 = projects[0].born;
for (let i = 1; i <= 21; i++) later(() => repo(`reading/library-${i}`, 'C', [1, 2, 3].map(k => ({ t: T0 + (i * 9 + k) * 86400, who: PAL, msg: `upstream change ${k}` }))));
for (let i = 1; i <= 4; i++) later(() => repo(`forks/patched-${i}`, 'Go', [1, 2, 3, 4, 5, 6].map(k => ({ t: T0 + (i * 20 + k) * 86400, who: k === 5 ? ME : PAL, msg: `change ${k}` }))));
for (const n of ['untitled', 'untitled-2']) { mkdirSync(join(dev, n)); later(() => git(join(dev, n), ['init', '-q', '-b', 'main'])); }
await Promise.all(Array.from({ length: Math.min(6, availableParallelism()) }, async () => { for (let j; j = jobs.shift();) await j(); }));
// "Finished" is something only the owner can say, so the caller marks these.
writeFileSync(join(out, 'finished.txt'), projects.filter(p => p.status === 'finished').map(p => join(dev, p.name)).join('\n') + '\n');
console.log(`${projects.length + 27} repositories in ${dev}`);
