// The game's scripts laid together into a few files, in game/, comments out: what a player's page starts (index.html). The sources stay as they are, and stay what every tool and test on this
// machine uses: on localhost, or with ?src=1, the page starts src/main.js; ?joined=1 starts these here too.
//
//   node tools/preload.mjs join         writes src/sources.js as ever, then this: once, after the last merge and before going live (tools/loadlisttest.node.mjs fails if it was forgotten)
//   node tools/join.mjs one <folder>    the same as one single file, with its page and sw.js, for a place that takes few files (art/, audio/, icons/ and manifest.json go beside them)
//
// Every name says what is in the file (esbuild's hash, over what it asks for as well): game/main-<hash>.js can only ever bring the files it was made with, so half of one version and half of
// another is not possible, whatever a phone has kept and whenever a new version goes live. The files of the version that is live now (origin/main, as this machine knows it) stay in the folder for
// somebody who has the page open at that moment and asks for one of them later.
//
// How they are cut: what main.js needs to begin (`core`); what it asks for at once by import() and does not begin without (`flight`); the menus, the missions and the hangar (`menus`); and one each
// for what comes only when it is wanted (the aircraft's shapes, the hologram table, the hall). The library and the long numbers have files of their own: they do not change from one version to the next.
// A piece that comes later may count on the ones before: what they have is not packed a second time, nor cut into small files of its own (`leans`).
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { bareGlsl } from './bareglsl.mjs';
const root = path.resolve(import.meta.dirname, '..'), dir = path.join(root, 'game'), END = '/*whole*/';
const read = f => fs.readFileSync(path.join(root, f), 'utf8'), exists = f => fs.existsSync(path.join(root, f));
const three = 'lib/three-0.187.0/three.module.js', LONG = ['src/land-worn-data.js'];
const DYN = /import\('(\.[^']+)'\)/g, FROM = /^(?:import|export)\s[^'"`;]*?from\s*['"](\.[^'"]+)['"]|^import\s*['"](\.[^'"]+)['"]/gm;
const beside = (f, s) => path.posix.join(path.posix.dirname(f), s);

// What the joined files are made from: the sources, the library, this tool. tools/loadlisttest.node.mjs works it out again.
export function madeFrom() {
  const h = crypto.createHash('sha256'), all = [...fs.readdirSync(path.join(root, 'src'), { recursive: true }).map(f => 'src/' + f.replaceAll('\\', '/')).filter(f => f.endsWith('.js') && f !== 'src/sources.js').sort(), three, 'lib/three-0.187.0/three.core.js', 'tools/join.mjs', 'tools/bareglsl.mjs'];
  for (const f of all) h.update(f + '\0' + read(f) + '\0');
  return h.digest('hex').slice(0, 16);
}
// (nothing is installed for this: wherever esbuild is already. ESBUILD=<a folder whose node_modules has it>)
function esbuild() {
  for (const at of [process.env.ESBUILD, root, '/home/claude/run/bundle', '/opt/npm-tools']) if (at) try { return createRequire(path.join(at, 'x.js'))('esbuild'); } catch (e) { /* the next */ }
  throw new Error('no esbuild on this machine: ESBUILD=<a folder whose node_modules has it>');
}
const closure = from => { const seen = [...from]; for (let i = 0; i < seen.length; i++) for (const m of read(seen[i]).matchAll(FROM)) { const f = beside(seen[i], m[1] ?? m[2]); if (!seen.includes(f)) seen.push(f); } return seen; };

// The painter beside the game (src/painter-worker.js) runs in a thread of its own, where neither this page's files nor its import map can be had: one plain script with everything in it, and in place of three.js the
// little of it that is asked for as those files are read (the painting itself uses none)
export async function painter({ maps = false } = {}) {
  const bare = { name: 'bare', setup(b) { b.onResolve({ filter: /^three$/ }, () => ({ path: 'three', namespace: 'bare' })); b.onLoad({ filter: /./, namespace: 'bare' }, () => ({ contents: 'export class Vector3 { constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; } }' })); } };
  const r = await esbuild().build({ entryPoints: { painter: 'src/painter-worker.js' }, bundle: true, minify: !maps, format: 'iife', target: 'safari16', charset: 'utf8', legalComments: 'none', footer: { js: END }, write: false, plugins: [bare], logLevel: 'error', absWorkingDir: root, outdir: path.join(root, 'game'), entryNames: '[name]-[hash]' });
  return { name: path.basename(r.outputFiles[0].path), text: r.outputFiles[0].text };
}

// The threads that work out the heights of another country (src/areas/making-worker.js): the countries' plain numbers in one script. What they fetch to draw with (`import(...)`, their things) stays out of it.
export async function areaWorker({ maps = false } = {}) {
  const plain = { name: 'plain', setup(b) { b.onLoad({ filter: /\/src\/areas\/.*\.js$/ }, a => ({ contents: fs.readFileSync(a.path, 'utf8').replace(DYN, 'Promise.reject(new Error("not here"))'), loader: 'js', resolveDir: path.dirname(a.path) })); } };
  const r = await esbuild().build({ entryPoints: { 'area-worker': 'src/areas/making-worker.js' }, bundle: true, minify: !maps, format: 'iife', target: 'safari16', charset: 'utf8', legalComments: 'none', footer: { js: END }, write: false, plugins: [plain], logLevel: 'error', absWorkingDir: root, outdir: path.join(root, 'game'), entryNames: '[name]-[hash]' });
  return { name: path.basename(r.outputFiles[0].path), text: r.outputFiles[0].text };
}

export async function join({ one = false, out = dir, maps = false } = {}) {
  const main = read('src/main.js'), GROUPS = ['flight', 'menus'], lists = [...main.matchAll(/Promise\.all\(\[\s*((?:import\('\.\/[^']+'\),?\s*)+)\]\)/g)].map(m => [...m[1].matchAll(DYN)].map(q => 'src/' + q[1].slice(2)));
  if (lists.length !== 2) throw new Error('src/main.js asks for its scripts in another way than tools/join.mjs knows');
  const core = closure(['src/main.js']), group = new Map(), alone = f => LONG.includes(f);      // file: which group has it
  for (const f of core) group.set(f, 'core');
  lists.push([...lists.shift(), 'src/aircraft/shapes.js']); lists.reverse();
  lists.forEach((l, i) => { for (const f of closure(l)) if (!group.has(f)) group.set(f, GROUPS[i]); });
  const files = g => [...group].filter(([f, h]) => h === g && f !== 'src/main.js').map(([f]) => f);
  // everything asked for by import() that no group has: a file of its own each
  const later = [], wanted = new Map();                 // wanted: what of a group is asked for by import() (`file` to its name there)
  for (const q = [...group.keys()]; q.length;) { const f = q.pop(); for (const m of read(f).matchAll(DYN)) { const t = beside(f, m[1]); if (group.has(t)) wanted.set(t, 'm' + [...group.keys()].indexOf(t)); else if (!later.includes(t)) { later.push(t); q.push(...closure([t]).filter(x => !group.has(x))); } } }
  const leans = g => ({ core: '', flight: "import 'group:core';\n", menus: "import 'group:flight';\n", later: "import 'group:flight';\n", table: "import 'group:menus';\n" })[g];
  const needs = f => (closure([f]).some(x => group.get(x) === 'menus') ? 'table' : 'later');
  const mark = f => (one ? '' : files(f).filter(x => !alone(x)).map(x => `import '${path.join(root, x)}';\n`).join(''));
  const plugin = { name: 'groups', setup(b) {
    b.onResolve({ filter: /^group:/ }, a => ({ path: a.path.slice(6), namespace: 'group' }));
    b.onLoad({ filter: /./, namespace: 'group' }, a => {
      const n = a.path, i = GROUPS.indexOf(n), of = f => `m${[...group.keys()].indexOf(f)}`, list = lists[i] ?? [];
      const named = [...new Set([...list, ...[...wanted.keys()].filter(f => group.get(f) === n)])];
      return { resolveDir: root, contents: leans(n) + mark(n) + named.map(f => `import * as ${of(f)} from '${path.join(root, f)}';\n`).join('') + (named.length ? `export { ${named.map(of).join(', ')} };\n` : '') + (n === 'core' ? '' : `export const all = [${(i === 0 ? list.slice(0, -1) : list).map(of).join(', ')}];`) };
    });
    b.onLoad({ filter: /\/src\/.*\.js$/ }, a => {
      const f = path.relative(root, a.path); let s = bareGlsl(read(f), f), k = 0;      // (its shaders without their comments: tools/bareglsl.mjs)
      // (from game/ a file finds its pictures only as one that lies in src/ itself does: '../art/...')
      for (const m of s.matchAll(/new URL\(\s*[`'"]([^`'"]*)[`'"]\s*,\s*import\.meta\.url/g)) if (!m[1].startsWith('../art/') || f.split('/').length !== 2) throw new Error(`${f}: ${m[0]} would not be found from game/: ask for it as '../art/...' from a script in src/ itself, or as 'art/...' from the page`);
      if (f === 'src/main.js') s = s.replace(/Promise\.all\(\[\s*(?:import\('\.\/[^']+'\),?\s*)+\]\)/g, was => `import('group:${GROUPS[k++]}').then(m => m.all)` + '\n'.repeat(was.split('\n').length - 1));      // (as many lines as before: tools/where.mjs counts them)
      s = s.replace(DYN, (was, t) => { const to = beside(f, t); return group.has(to) ? `import('group:${group.get(to)}').then(m => m.${wanted.get(to)})` : was; });
      if (later.includes(f) && !one) s = leans(needs(f)) + s;
      return { contents: s, loader: 'js', resolveDir: path.dirname(a.path) };
    });
  } };
  const common = { bundle: true, minify: true, format: 'esm', target: 'safari16', charset: 'utf8', alias: { three: path.join(root, three) }, legalComments: 'none', footer: { js: END }, metafile: true, write: false, plugins: [plugin], logLevel: 'error', absWorkingDir: root, outdir: path.join(root, 'game'), entryNames: '[name]-[hash]', chunkNames: '[name]-[hash]' };
  if (maps) common.sourcemap = 'external';      // (for tools/where.mjs only: a place in a joined file back to its source)
  // (the library and the long numbers are entries too, only so that they are cut off by themselves: nobody asks for these two doors)
  const r = await esbuild().build(one ? { ...common, entryPoints: ['src/main.js'] } : { ...common, splitting: true, entryPoints: { main: 'src/main.js', lib: three, ...Object.fromEntries(LONG.map((f, i) => ['long' + i, f])) } });
  const metas = r.metafile.outputs, name = f => path.basename(f), text = new Map(r.outputFiles.map(o => [name(o.path), o.text])), info = new Map(Object.entries(metas).map(([f, o]) => [name(f), o]));
  const door = src => [...info].find(([, o]) => o.entryPoint === src)?.[0], begin = door('src/main.js');
  const reach = (n, into = []) => { if (into.includes(n)) return into; into.push(n); for (const i of info.get(n).imports) if (i.kind === 'import-statement') reach(name(i.path), into); return into; };
  const first = reach(begin), soon = one ? [] : [door('group:flight'), door('group:menus')].flatMap(n => reach(n)), rest = [...new Set(one ? [] : later.flatMap(f => reach(door(f))))];
  const P = await painter(); text.set(P.name, P.text); rest.push(P.name); info.set(P.name, { imports: [] });
  const W = await areaWorker(); text.set(W.name, W.text); rest.push(W.name); info.set(W.name, { imports: [] });
  const kb = n => Math.max(1, Math.round(zlib.gzipSync(text.get(n)).length / 1024)), use = [...new Set([...first, ...soon, ...rest])];
  const J = { from: madeFrom(), main: begin, files: use.map(n => [n, kb(n), first.includes(n) ? 1 : soon.includes(n) ? 2 : 0]), at: Object.fromEntries([...(one ? [] : later.map(f => [f.slice(4), door(f)])), ['painter-worker.js', P.name], ['areas/making-worker.js', W.name]]) };
  for (const n of use) if (!text.get(n).trimEnd().endsWith(END) || !/^[\w.-]+-[A-Z0-9]{8}\.js$/.test(n)) throw new Error('not whole, or an unexpected name: ' + n);
  return { J, text: new Map(use.map(n => [n, text.get(n)])), info, ...(maps ? { maps: new Map(use.map(n => [n, text.get(n + '.map')])) } : {}) };
}

// Into index.html, between the "joined" comments
export const page = (html, J) => {
  const made = html.replace(/(<!-- joined:[^>]*-->\n)[\s\S]*?(<!-- end of joined -->)/, (_, a, b) => `${a}<script>window.__joined = ${JSON.stringify(J).replaceAll('],[', '],\n[')};</script>\n${b}`);
  if (!/<!-- end of joined -->/.test(html)) throw new Error('no joined comments in index.html');
  return made;
};
export const joinedOf = html => JSON.parse(/<script>window\.__joined = (\{[\s\S]*?\}|null);<\/script>/.exec(html)?.[1] ?? 'null');
export const sumOf = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16);

// The files of the version that is live, from what git knows of it here (nothing is fetched)
function live() {
  const git = (...a) => execFileSync('git', a, { cwd: root, maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] });
  try { const was = JSON.parse(git('show', 'origin/main:game/list.json')); return Object.fromEntries(Object.entries(was.now).map(([n, sum]) => [n, { sum, text: git('show', `origin/main:game/${n}`).toString('utf8') }])); } catch (e) { return {}; }
}
export function dropStale() {
  const html = read('index.html'), J = joinedOf(html); if (!J || J.from === madeFrom()) return;
  fs.writeFileSync(path.join(root, 'index.html'), page(html, null)); console.log('game/ is made from older sources: a player\'s page starts the sources until node tools/preload.mjs join');
}
export async function writeJoined() {
  const { J, text } = await join(), kept = live(), now = {}, before = {}, sum = w => J.files.filter(f => w.includes(f[2])).reduce((a, f) => a + f[1], 0), count = w => J.files.filter(f => w.includes(f[2])).length;
  fs.mkdirSync(dir, { recursive: true });
  for (const [n, s] of text) now[n] = sumOf(s);
  for (const [n, o] of Object.entries(kept)) if (!now[n] && sumOf(o.text) === o.sum) before[n] = o.sum;
  for (const f of fs.readdirSync(dir)) if (!now[f] && !before[f]) fs.rmSync(path.join(dir, f), { recursive: true });
  for (const [n, s] of text) fs.writeFileSync(path.join(dir, n), s);
  for (const n in before) fs.writeFileSync(path.join(dir, n), kept[n].text);
  fs.writeFileSync(path.join(dir, 'list.json'), JSON.stringify({ from: J.from, now, before }, null, 1) + '\n');
  fs.writeFileSync(path.join(root, 'index.html'), page(read('index.html'), J));
  console.log(`game/: ${J.files.length} files, ${sum([0, 1, 2])} KB as sent; the game begins after ${count([1])} of them, ${sum([1])} KB; with ${count([2])} more, ${sum([2])} KB, the title is whole${Object.keys(before).length ? `; and ${Object.keys(before).length} files of the version that is live` : ''}`);
}

if (import.meta.filename === process.argv[1]) {
  const [, , what, to] = process.argv;
  if (what !== 'one' || !to) { console.log('usage: node tools/preload.mjs join, or node tools/join.mjs one <folder>'); process.exit(1); }
  const { J, text } = await join({ one: true }); fs.mkdirSync(path.join(to, 'game'), { recursive: true });
  for (const [n, s] of text) fs.writeFileSync(path.join(to, 'game', n), s);
  fs.writeFileSync(path.join(to, 'index.html'), page(read('index.html'), J)); fs.copyFileSync(path.join(root, 'sw.js'), path.join(to, 'sw.js'));
  console.log(`one file: game/${J.main}, ${J.files[0][1]} KB as sent, with index.html and sw.js in ${to}`);
}
