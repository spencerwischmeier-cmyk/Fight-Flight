// Makes the land's worn shape, once, on the build machine: rain and rivers cut Harrow for some thousand years (tools/bakeland.py), and
// what comes out is written into src/land-worn-data.js (heights Harrow's grid is given) and art/land-<island>.webp (slope, hollows and
// open sky, which the land's shader reads). Run it again if an island's shape, a town, a road or the airfield changes.
//   node tools/bakeland.mjs [island ...]        (all of them, about two minutes)
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { buildIslands, findBase, findHeadland, levelPad } from '../src/island-shape.js';
import { FIELD, layoutBase } from '../src/base.js';
import { TOWNS, PAD, frameOf, spotOf, roadSegments } from '../src/town.js';
import { RELIEF } from '../src/around.js';
import { placesOn, gorgeLines } from './landplaces.mjs';

const only = process.argv.slice(2), dir = '/tmp/bakeland/', islands = buildIslands(); mkdirSync(dir, { recursive: true });
const big = islands.find(s => s.name === 'Harrow'), heads = islands.filter(s => ['mountain', 'cliffs'].includes(s.kind)).map(s => [s.name, findHeadland(s, 8)]);
const spot = findBase(big), field = layoutBase(spot);      // (in the order scenery.js does it)
for (const [u, v, l, w] of FIELD.flat) { const m = field.at(u, v); levelPad(big, m.x - big.x, m.z - big.z, spot.heading, spot.height, l, w, FIELD.skirt); }
for (const t of TOWNS) { const isl = islands.find(s => s.name === t.island), m = spotOf(t, 0, PAD.mid), f = frameOf(t); levelPad(isl, m.x - isl.x, m.z - isl.z, Math.atan2(f.az, f.ax), t.height, PAD.along, PAD.across, PAD.skirt); }
const list = [];
for (const isl of islands.filter(s => ['mountain', 'cliffs', 'gorge', 'north'].includes(s.kind) && (!only.length || only.includes(s.name)))) {
  isl.grow?.();
  const file = isl.name.toLowerCase().replace(/\W+/g, '-');
  writeFileSync(dir + file + '.h', new Uint8Array(isl.h.buffer)); if (isl.ice) writeFileSync(dir + file + '.ice', isl.ice);
  list.push({ name: isl.name, kind: isl.kind, file, n: isl.n, size: isl.size, peak: isl.peak ?? 0,
    field: isl === big ? { x: spot.x - big.x, z: spot.z - big.z, ax: field.ax, az: field.az, ...RELIEF } : null,
    towns: TOWNS.filter(t => t.island === isl.name).map(t => ({ x: t.x - isl.x, z: t.z - isl.z })),
    roads: TOWNS.filter(t => t.island === isl.name).flatMap(roadSegments).map(s => [s[0] - isl.x, s[1] - isl.z, s[2] - isl.x, s[3] - isl.z]),
    places: placesOn(isl).map(([x, z]) => ({ x, z })), gorge: gorgeLines(isl),
    heads: heads.filter(h => h[0] === isl.name && h[1]).map(h => ({ x: h[1].x - isl.x, z: h[1].z - isl.z })) });
}
writeFileSync(dir + 'list.json', JSON.stringify(list));
const r = spawnSync('python3', [fileURLToPath(new URL('bakeland.py', import.meta.url)), dir, fileURLToPath(new URL('..', import.meta.url))], { stdio: 'inherit', env: { ...process.env, NUMBA_CACHE_DIR: '/tmp/bakeland/cache' } });
process.exit(r.status ?? 1);
