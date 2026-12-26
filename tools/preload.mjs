// Writes the list of everything the title needs into index.html, between the "preload" comments: every script main.js
// asks for, however deep, with its size as sent. The browser then fetches them all at once, where it used to find out
// about them a layer at a time (five waits for the network one after another, on a phone about half a second), and the
// loading bar knows how much there is. Run it after adding, removing or renaming a script.
// usage: node tools/preload.mjs          (tools/loadlisttest.node.mjs says when the list has gone stale)
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
const root = path.resolve(import.meta.dirname, '..');
export function scripts() {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8'), three = JSON.parse(/<script type="importmap">(.*?)<\/script>/s.exec(html)[1]).imports.three;
  const seen = [], add = f => { if (!seen.includes(f)) seen.push(f); };
  add('src/main.js'); if (three.startsWith('./')) add(three.slice(2));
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
// the list has not: src/aircraft/shapes.json, for the copy kept on the device (src/main.js hands it to the service worker once the title is up).
export function shapeFiles(have = scripts()) {
  const ids = [...fs.readFileSync(path.join(root, 'src/aircraft/shapes.js'), 'utf8').matchAll(/(\w+): \(\) => import\('\.\/\1\.js'\)/g)].map(m => m[1]), out = [...ids.map(id => `src/aircraft/${id}.js`), ...[...fs.readFileSync(path.join(root, 'src/behind.js'), 'utf8').matchAll(/(\w+): \(\) => import\('\.\/([^']+)'\)/g)].map(m => 'src/' + m[2])];      // (and what comes behind the title: src/behind.js)
  for (let i = 0; i < out.length; i++) for (const m of fs.readFileSync(path.join(root, out[i]), 'utf8').matchAll(/^(?:import|export)\s[^'"`;]*?from\s*['"](\.[^'"]+)['"]|^import\s*['"](\.[^'"]+)['"]/gm)) { const f = path.posix.join(path.posix.dirname(out[i]), m[1] ?? m[2]); if (!out.includes(f) && !have.includes(f)) out.push(f); }
  return out;
}
export const listed = () => [...fs.readFileSync(path.join(root, 'index.html'), 'utf8').matchAll(/<link rel="modulepreload" href="([^"]+)"/g)].map(m => m[1]);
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
  const file = path.join(root, 'index.html'), html = fs.readFileSync(file, 'utf8');
  const made = html.replace(/(<!-- preload:[^>]*-->\n)[\s\S]*?(<!-- end of preload -->)/, (_, a, b) => a + all.map((f, i) => `<link rel="modulepreload" href="${f}" data-kb="${kb(f)}"${i < all.first ? '' : ' fetchpriority="low"'}>\n`).join('') + b);
  if (!/<!-- end of preload -->/.test(made)) throw new Error('no preload comments in index.html');
  fs.writeFileSync(file, made);
  const own = shapeFiles(all); fs.writeFileSync(path.join(root, 'src/aircraft/shapes.json'), JSON.stringify(own, null, 1) + '\n');
  const sum = l => l.reduce((a, f) => a + kb(f), 0);
  console.log(`${all.length} scripts, ${sum(all)} KB as sent; the game begins after the first ${all.first}, ${sum(all.slice(0, all.first))} KB; the aircraft's shapes, one at a time as they are wanted: ${own.length} more, ${sum(own)} KB`);
}
