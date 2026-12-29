// The ways the avalanches take through the woods of the Highstair (FIR, round 36): from the couloirs at the tree line down the steepest way to the floor of a valley.
//   node tools/peakstracks.mjs        writes src/areas/peaks-tracks.js. Run it again when the heights of peaks-shape.js have changed: a track that no longer runs downhill is a scar across a slope
import fs from 'node:fs';
import path from 'node:path';
import { height, bare, shore, over } from '../src/areas/peaks-shape.js';
import { lying } from '../src/areas/peaks-ground.js';
const { woods } = lying({ height, shore, bare, tracks: false }), E = 24, grad = (x, z, e = E) => [(height(x + e, z) - height(x - e, z)) / (2 * e), (height(x, z + e) - height(x, z - e)) / (2 * e)], S = 120, got = [];
for (let z = -19000; z < 19000; z += 190) for (let x = -19000; x < 19000; x += 190) {
  // (from a bowl at the tree line; or, round 38, from the foot of a gully in the great walls, whose cone of rubble lies in the woods below it)
  const h = height(x, z), [a, b] = grad(x, z, 60), l = Math.hypot(a, b), foot = l > 1.6 && l < 4 && over(x, z) < 420; if (!foot && (h < 1650 || h > 2250 || l < 0.6 || l > 1.6)) continue; if (foot && h > 2000) continue;
  // (a hollow: the ground beside stands higher than here)
  const u = -b / l, v = a / l, bowl = (height(x + u * 90, z + v * 90) + height(x - u * 90, z - v * 90)) / 2 - h; if (bowl < (foot ? 30 : 14)) continue;
  const line = [[x, z]]; let px = x, pz = z, wx = -a / l, wz = -b / l, trees = 0, n = 0, bad = false, last9 = h;
  for (; n < 26; n++) { for (let q = 0; q < 4; q++) { const [c, d] = grad(px, pz, 55), m = Math.hypot(c, d) || 1; wx = wx * 0.7 - c / m * 0.3; wz = wz * 0.7 - d / m * 0.3; const k = Math.hypot(wx, wz) || 1; wx /= k; wz /= k; px += wx * S / 4; pz += wz * S / 4; if (woods(px, pz, height(px, pz), m) > 0.35) trees++; if (bare(px, pz) > 0.2) bad = true; } if (last9 - height(px, pz) < 26 || Math.hypot(px - line.at(-1)[0], pz - line.at(-1)[1]) < 85) break; last9 = height(px, pz); line.push([px, pz]); if (bad) break; const [c, d] = grad(px, pz, 60); if (Math.hypot(c, d) < 0.24 || shore(px, pz) > -60) break; }
  if (bad || line.length < (foot ? 3 : 4) || trees < (foot ? 5 : 9)) continue; got.push({ line, trees: foot ? trees * 1.6 : trees, bowl, drop: h - height(px, pz) });
}
got.sort((a, b) => b.trees * Math.min(b.bowl, 40) - a.trees * Math.min(a.bowl, 40)); const out = [];
for (const g of got) { if (out.length >= 330) break; if (out.some(o => o.line.some(p => g.line.some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < 250)))) continue; out.push(g); }
const text = out.map(g => { const p = g.line.map(v => v.map(w => Math.round(w / 10))); return '  [' + p.map((v, i) => (i ? [v[0] - p[i - 1][0], v[1] - p[i - 1][1]] : v).join(',')).join(',') + ']'; }).join(',\n');
fs.writeFileSync(path.join(import.meta.dirname, '../src/areas/peaks-tracks.js'), `// Written by tools/peakstracks.mjs: the ways avalanches take through the woods. Tens of metres: where each begins, and then from point to point
export const TRACKS = [\n${text},\n];\n`);
console.log(got.length, 'found', out.length, 'kept; trees on their way', out.reduce((s, g) => s + g.trees, 0), 'longest', Math.max(...out.map(g => g.line.length)));
