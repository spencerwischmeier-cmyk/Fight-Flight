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
  for (let i = 0; i < seen.length; i++) {      // (breadth first: what main.js itself needs, then what those need)
    const s = fs.readFileSync(path.join(root, seen[i]), 'utf8');
    for (const m of s.matchAll(/^(?:import|export)\s[^'"`;]*?from\s*['"](\.[^'"]+)['"]|^import\s*['"](\.[^'"]+)['"]/gm)) add(path.posix.join(path.posix.dirname(seen[i]), m[1] ?? m[2]));
  }
  return seen;
}
export const listed = () => [...fs.readFileSync(path.join(root, 'index.html'), 'utf8').matchAll(/<link rel="modulepreload" href="([^"]+)"/g)].map(m => m[1]);
if (import.meta.filename === process.argv[1]) {
  const all = scripts(), kb = f => Math.max(1, Math.round(zlib.gzipSync(fs.readFileSync(path.join(root, f))).length / 1024));
  const file = path.join(root, 'index.html'), html = fs.readFileSync(file, 'utf8');
  const made = html.replace(/(<!-- preload:[^>]*-->\n)[\s\S]*?(<!-- end of preload -->)/, (_, a, b) => a + all.map(f => `<link rel="modulepreload" href="${f}" data-kb="${kb(f)}">\n`).join('') + b);
  if (!/<!-- end of preload -->/.test(made)) throw new Error('no preload comments in index.html');
  fs.writeFileSync(file, made);
  console.log(`${all.length} scripts, ${all.reduce((a, f) => a + kb(f), 0)} KB as sent`);
}
