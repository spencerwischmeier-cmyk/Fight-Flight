// Writes src/sources.js: the list of everything the title needs when the page starts the sources (on localhost, with ?src=1, or when a file of game/ is missing or fails: see index.html): every script main.js
// asks for, however deep, with its size as sent. The browser then fetches them all at once, where it would find out
// about them a layer at a time (five waits for the network one after another), and the loading bar knows how much there is. Run it after adding, removing or renaming a script.
// It also gives every script an address that says what is in it (`src/hud.js?h=3f9a...`, the first ten figures of its SHA-256), by the import map: every import in the game goes through that, however
// it is written, and nothing old that a phone has kept can be taken for it. src/main.js alone keeps its plain address.
// usage: node tools/preload.mjs          (tools/loadlisttest.node.mjs says when the list has gone stale)
//        node tools/preload.mjs join     the same, and then the few files that a player's page starts (game/, tools/join.mjs): once, after the last merge, before going live. (Without it, after a change, a player's page starts the sources.)
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
const root = path.resolve(import.meta.dirname, '..'), THREE = 'lib/three-0.187.0/three.module.js';
export function scripts() {
  const seen = [], add = f => { if (!seen.includes(f)) seen.push(f); };
  add('src/main.js'); add(THREE);
  const later = [...fs.readFileSync(path.join(root, 'src/main.js'), 'utf8').matchAll(/import\('\.\/([^']+)'\)/g)].map(m => 'src/' + m[1]);
  // (breadth first: what main.js itself needs, then what those need. Then the same for what main.js asks for without waiting)
  for (let i = 0; i < seen.length || later.length; i++) {
    if (i === seen.length) { seen.first ??= i; add(later.shift()); if (i === seen.length) { i--; continue; } }
    const s = fs.readFileSync(path.join(root, seen[i]), 'utf8');
    for (const m of s.matchAll(/^(?:import|export)\s[^'"`;]*?from\s*['"](\.[^'"]+)['"]|^import\s*['"](\.[^'"]+)['"]/gm)) add(path.posix.join(path.posix.dirname(seen[i]), m[1] ?? m[2]));
  }
  seen.first ??= seen.length;                  // (how many the game waits for before it begins)
  return seen;
}
// The aircraft's own shapes are not on it: each is fetched when that aircraft is wanted (src/aircraft/shapes.js). Which files they are, with all they bring that
// the list has not.
export function shapeFiles(have = scripts()) {
  const ids = [...fs.readFileSync(path.join(root, 'src/aircraft/shapes.js'), 'utf8').matchAll(/(\w+): \(\) => import\('\.\/\1\.js'\)/g)].map(m => m[1]), out = [...ids.map(id => `src/aircraft/${id}.js`), ...[...fs.readFileSync(path.join(root, 'src/behind.js'), 'utf8').matchAll(/(\w+): \(\) => import\('\.\/([^']+)'\)/g)].map(m => 'src/' + m[2])];      // (and what comes behind the title: src/behind.js)
  for (let i = 0; i < out.length; i++) for (const m of fs.readFileSync(path.join(root, out[i]), 'utf8').matchAll(/^(?:import|export)\s[^'"`;]*?from\s*['"](\.[^'"]+)['"]|^import\s*['"](\.[^'"]+)['"]/gm)) { const f = path.posix.join(path.posix.dirname(out[i]), m[1] ?? m[2]); if (!out.includes(f) && !have.includes(f)) out.push(f); }
  return out;
}
// what src/sources.js says now: { imports, list: [[file, KB, 1 if the game waits for it before it begins], ...] }; and its import map as a page has it (for a tool that makes a page of its own)
export const sources = (dir = root) => JSON.parse(/^const SOURCES = (\{[\s\S]*?\});$/m.exec(fs.readFileSync(path.join(dir, 'src/sources.js'), 'utf8'))[1]);
export const importMap = () => `<script type="importmap">${JSON.stringify({ imports: sources().imports })}</script>`;
export const listed = () => sources().list.map(l => l[0]);
export const hashOf = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex').slice(0, 10);
// The addresses: { './src/hud.js': './src/hud.js?h=...' } for every script of the game in a folder but main.js
export const addresses = (dir = root) => Object.fromEntries(fs.readdirSync(path.join(dir, 'src'), { recursive: true }).map(f => 'src/' + f.replaceAll('\\', '/')).filter(f => f.endsWith('.js') && f !== 'src/main.js' && f !== 'src/sources.js').sort().map(f => [`./${f}`, `./${f}?h=${hashOf(path.join(dir, f))}`]));
const written = (imports, list) => `// Written by tools/preload.mjs: run it, do not edit. The sources' addresses and the list of those the title needs, for a page that starts them (index.html). A player's page starts game/ and never reads this.
const SOURCES = ${JSON.stringify({ imports, list }).replaceAll('],[', '],\n[').replaceAll('","./', '",\n"./')};
(() => {
  const at = f => (SOURCES.imports['./' + f] ?? './' + f).slice(2), link = (f, kb, first) => \`<link rel="modulepreload" href="\${at(f)}" data-kb="\${kb}"\${first ? '' : ' fetchpriority="low"'}>\`;
  let own = null; try { own = JSON.parse(localStorage['sft-pilot'] ?? '{}').selected?.jet; } catch (e) { /* it comes a moment later */ }
  document.write(\`<script type="importmap">\${JSON.stringify({ imports: SOURCES.imports })}<\\/script>\` + SOURCES.list.map(l => link(...l)).join('') + (SOURCES.imports[\`./src/aircraft/\${own}.js\`] ? link(\`src/aircraft/\${own}.js\`, 1, 0) : ''));      // (the map before the first script: Safari ignores one that comes after)
})();
`;
// The parked aircraft of the airfield: everything about them but their long numbers, which come behind the title (src/behind.js)
export async function smallJets() {
  const { MADE, JETS } = await import('../src/base-yard-jets.js'), small = Object.fromEntries(Object.entries(JETS).map(([id, { data, ...rest }]) => [id, rest]));
  return `// Written by tools/preload.mjs from base-yard-jets.js: the parked aircraft without their shapes' long numbers. Those are \`data\` here too, but only
// once behind('parked') is (scenery.js begins the airfield's crew no sooner); if they never come, an empty shape.
import { behind } from './behind.js';
export const MADE = ${JSON.stringify(MADE)};
export const JETS = ${JSON.stringify(small)};
for (const id in JETS) Object.defineProperty(JETS[id], 'data', { get: () => behind('parked')?.JETS[id].data ?? 'AAAAAA==' });
`;
}
if (import.meta.filename === process.argv[1]) {
  fs.writeFileSync(path.join(root, 'src/base-yard-small.js'), await smallJets());
  const all = scripts(), kb = f => Math.max(1, Math.round(zlib.gzipSync(fs.readFileSync(path.join(root, f))).length / 1024));
  const own = shapeFiles(all);
  fs.writeFileSync(path.join(root, 'src/sources.js'), written({ three: './' + THREE, ...addresses() }, all.map((f, i) => [f, kb(f), i < all.first ? 1 : 0])));
  const sum = l => l.reduce((a, f) => a + kb(f), 0);
  console.log(`${all.length} scripts, ${sum(all)} KB as sent; the game begins after the first ${all.first}, ${sum(all.slice(0, all.first))} KB; the aircraft's shapes, one at a time as they are wanted: ${own.length} more, ${sum(own)} KB`);
  // (joined files made from other sources than these are not started any more: the page starts the sources, slower but right, until they are joined again)
  const { writeJoined, dropStale } = await import('./join.mjs'); if (process.argv[2] === 'join') await writeJoined(); else dropStale();
}
