// Finds where water runs on the worn islands and draws its line into their pictures (art/worn-<island>.webp -> art/brook-<island>.webp), once, on the build machine:
// (what the baker of the land wrote, without the burns, is kept in tools/land/; if bakeland.mjs is run again its new art/worn-<island>.webp is taken: move it there afterwards)
//   node tools/bakeburns.mjs [island ...]      (about half a minute; after tools/bakeland.mjs, if that is run again)
// Every point drains to the sea (tools/bakeburns.py); where enough comes together there is a burn. Its line is written into the picture's b, which says hollow or spur:
// within 40 m of a burn b is 0.1 + 0.1 * (metres to its right or left) / 40, so the shader finds the middle of the water to a metre or two between points 12 m apart.
import { spawnSync } from 'node:child_process';
import { writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs';
globalThis.window ??= { matchMedia: () => ({ matches: false }), addEventListener() {} };
const { buildIslands, heightAt } = await import('../src/island-shape.js'), { wear, PICTURES } = await import('../src/land-worn.js');
const all = buildIslands(), want = process.argv.slice(2), dir = `/tmp/burns-${process.pid}/`; mkdirSync(dir);
for (const s of all) wear(s);
for (const name of want.length ? want : ['Harrow', 'Stonewake', 'Kiln Head', 'Cleftmoor']) {
  const s = all.find(i => i.name === name), n = PICTURES[name], h = new Float32Array(n * n), cell = s.radius * 2 / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) h[j * n + i] = heightAt(all, s.x - s.radius + (i + 0.5) * cell, s.z - s.radius + (j + 0.5) * cell);
  writeFileSync(dir + 'h.bin', h);
  const slug = name.toLowerCase().replace(/\W+/g, '-');
  spawnSync('python3', [import.meta.dirname + '/bakeburns.py', dir + 'h.bin', String(n), String(cell), existsSync(`art/worn-${slug}.webp`) ? `art/worn-${slug}.webp` : `tools/land/worn-${slug}.webp`, `art/brook-${slug}.webp`, `shots/burn-${slug}.png`], { stdio: 'inherit' });
}
rmSync(dir, { recursive: true });
