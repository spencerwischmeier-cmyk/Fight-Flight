// What each of the twenty aircraft costs a frame: draws (its shadow's included), triangles with the wheels up and down, the longest single shape, how long its
// moving parts take to place, the rubbish that leaves, and what it holds in memory. Plain Node, no browser, half a minute.
// usage: node tools/twentycost.node.mjs [one id, or several with commas]
import * as THREE from 'three';
import { buildAircraft } from '../src/aircraft/index.js';
import { SHAPES } from '../src/aircraft/shapes.js';
import { mountAircraft, poseMovers } from '../src/jet-mount.js';
import { withMoves, places } from '../src/jet-join.js';
const ids = process.argv[2]?.split(',') ?? ['sf26', ...SHAPES], mat = () => new THREE.MeshBasicMaterial();
const tris = g => Math.min(g.index ? g.index.count : g.attributes.position.count, g.drawRange.count) / 3;
const kinds = () => { const legs = places(), M = { skin: withMoves(mat()), gear: withMoves(mat(), legs), tyre: withMoves(mat(), legs), blade: withMoves(mat()) }; return new Proxy(M, { get: (t, k) => t[k] ??= mat(), has: () => true }); };
const seen = (group, input) => { let n = 0, t = 0, most = 0, what = ''; group.traverseVisible(m => { if (!m.isMesh || m.layers.mask !== 1) return; const k = Math.round(tris(m.geometry)); if (!k) return; n++; t += k; if (k > most) { most = k; what = m.name; } }); return { n, t, most, what }; };
const out = [];
for (const id of ids) {
  const t0 = process.cpuUsage(), M = buildAircraft(id), built = (process.cpuUsage(t0).user + process.cpuUsage(t0).system) / 1000, body = mountAircraft(M, kinds(), null), pose = {};
  const up = { roll: 0.3, pitch: 0.2, yaw: 0, flap: 0, brake: 0, thrust: 0.6, gear: 0, bay: 0, sweep: 0.3, turn: 0 }, down = { ...up, gear: 1, bay: 0, flap: 1 };
  poseMovers(M, body.movers, up, pose); body.group.updateMatrixWorld(true); const a = seen(body.group);
  poseMovers(M, body.movers, down, pose); body.group.updateMatrixWorld(true); const b = seen(body.group);
  const run = (input, n) => { for (let i = 0; i < n; i++) { input.roll = Math.sin(i * 0.1); input.pitch = Math.cos(i * 0.07); input.turn = i * 0.1; poseMovers(M, body.movers, input, pose); } };
  const time = input => { run(input, 3000); let best = 1e9; for (let k = 0; k < 6; k++) { const c = process.cpuUsage(); run(input, 2000); const d = process.cpuUsage(c); best = Math.min(best, (d.user + d.system) / 2000); } return best; };
  const tu = time(up), td = time(down); globalThis.gc?.(); const h = process.memoryUsage().heapUsed; run(up, 4000); const made = (process.memoryUsage().heapUsed - h) / 4000;
  let mb = 0; const had = new Set(); body.group.traverse(m => { const g = m.geometry; if (!g || had.has(g)) return; had.add(g); for (const x of [...Object.values(g.attributes), g.index]) if (x) mb += x.array.byteLength; });
  out.push({ id, 'draws up': a.n, 'tris up': a.t, 'draws down': b.n, 'tris down': b.t, longest: `${a.what} ${a.most}`, movers: body.movers.length, 'us up': +tu.toFixed(1), 'us down': +td.toFixed(1), 'bytes a frame': Math.round(made), 'MB': +(mb / 1048576).toFixed(1), 'built ms': Math.round(built) });
}
console.table(out);
