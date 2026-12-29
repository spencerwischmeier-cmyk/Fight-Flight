// What the ten missions of the fourth act share (src/mission-act4.js has the list; docs/MISSIONS.md, "Act four", the story): where the places of the Thousand Mouths are, the rivers as
// roads (a boat goes along one, a transport over one), and `Reed`, what every class of theirs begins from: `Sand` of the third act (a part's own clock, places in his own lap of the world,
// marks, words said once), with the eyes over the edge of the trees (src/unseen.js) beside it. No page in it: it runs in Node.
import { Sand, foe, pal, me, clamp, rnd, turned, DEG, O } from './mission-sand.js';
import { Road } from './rides.js';
import { COURSES, PLACES, water, height } from './areas/delta-shape.js';
export { foe, pal, me, clamp, rnd, turned, DEG, O, Road };

// Metres from the middle of the country, x to the east and z to the south (docs/AREAS.md, "The delta, laid out")
export const DELTA = {
  'Amber Roads': [-1000, 18200], 'The Mouths': [4000, 13000], Stiltmarket: [2700, 8780], 'The Sleeping Pool': [-600, 6200], 'Lantern Island': [500, -900], 'The Long Veil': [-5200, -11000],
  'The Teeth': [9200, -3200], 'Hundred Steps': [-9300, 4200], Cutgrass: [12600, 5200], 'The High Green': [3000, -15500],
};
for (const p of PLACES) DELTA[p.name] = [p.x, p.z];          // (as the country itself has them: the great fall stands 180 m from where the map says)
// A mission's data has its places in metres from its goal: this takes them from the map as it is written.  at('Cutgrass')(x, z, y)
export const at = name => { const [gx, gz] = DELTA[name]; return (x, z, y) => (y == null ? { x: x - gx, z: z - gz } : { x: x - gx, y, z: z - gz }); };
export const p2 = q => [q.x, q.z];

// ---- a river as a line of points in metres from the goal: river('The Amber', 'Lantern Island', { from: [x, z], to: [x, z] }) , both on the map; downstream as it is laid, upstream if `to` lies above `from`
export function river(name, goal, { from = null, to = null, side = 0 } = {}) {
  const C = COURSES.find(c => c.name === name)?.points ?? [], [gx, gz] = DELTA[goal], near = p => { let b = 0, bd = 1e18; C.forEach((q, i) => { const d = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2; if (d < bd) { bd = d; b = i; } }); return b; };
  let a = from ? near(from) : 0, b = to ? near(to) : C.length - 1; const out = [], s = b >= a ? 1 : -1; for (let i = a; s > 0 ? i <= b : i >= b; i += s) out.push([C[i][0] - gx, C[i][1] - gz, C[i][2]]);
  clear(out, gx, gz);
  if (side) for (let i = 0; i < out.length; i++) { const p = C[clamp(a + s * i, 1, C.length - 2)], q = C[clamp(a + s * i + 1, 1, C.length - 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; out[i] = [out[i][0] - (q[1] - p[1]) / l * side, out[i][1] + (q[0] - p[0]) / l * side, out[i][2]]; }
  return out;
}
// The middle of a river as it is laid goes straight over the islands in it: there the way is led round them, on the side with more water, and keeps to that side
function clear(L, gx, gz) {
  const n = L.length, off = new Float32Array(n), way = i => { const p = L[Math.max(0, i - 1)], q = L[Math.min(n - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l]; }; let side = 0;
  for (let i = 0; i < n; i++) { const [x, z] = L[i], here = shore(x + gx, z + gz); if (here > Math.min(110, 0.5 * L[i][2])) { side = 0; continue; } const [nx, nz] = way(i); let best = -1e9; for (let o = -640; o <= 640; o += 32) { const s = Math.min(130, shore(x + nx * o + gx, z + nz * o + gz)) - Math.abs(o) * 0.08 - (side && Math.sign(o) !== side ? 400 : 0); if (s > best) { best = s; off[i] = o; } } if (best < 20) off[i] = 0; else side = Math.sign(off[i]); }
  for (let r = 0; r < 4; r++) for (let i = 1; i < n - 1; i++) { const m = (off[i - 1] + 2 * off[i] + off[i + 1]) / 4; off[i] = Math.abs(m) > Math.abs(off[i]) ? m : off[i] * 0.7 + m * 0.3; }
  const at = L.map((p, i) => { const [nx, nz] = way(i); return [p[0] + nx * off[i], p[1] + nz * off[i]]; }); at.forEach((q, i) => { L[i][0] = q[0]; L[i][1] = q[1]; }); return L;
}
const W = {};
// metres to the nearest bank there, over 0 in the water (metres from the country's middle); the level of water or ground, trees with it
export const shore = (x, z) => water(x, z, W), level = height;

export class Reed extends Sand {
  constructor(...a) { super(...a); this.mid = DELTA[this.m.goal.island]; this.eyes = null; this.word = null; this.high = false; }
  _smoke() { this.smoked = true; }          // (the burning wells are the desert's)
  // metres from the country's middle, of a place in the world; and the other way
  map(p, out = {}) { out.x = p.x - this.goal.x + this.mid[0]; out.z = p.z - this.goal.z + this.mid[1]; out.x -= 65536 * Math.round(out.x / 65536); out.z -= 65536 * Math.round(out.z / 65536); return out; }
  world(x, z, y = 0, out) { return this.here(x - this.mid[0], z - this.mid[1], y, out); }
  // metres to the bank, over 0 on the water, of a place in the world (999 far out at sea)
  bank(p) { const q = this.map(p, this._bq ??= {}); return shore(q.x, q.z); }
  // what stands, floats and flies there (RIVER: src/areas/delta-things*.js), or null while it is missing: this.thing('boats')
  thing(name) { return this.tell.scenery?.()?.[name] ?? null; }
  update(dt, run) { super.update(dt, run); const E = this.eyes; if (E) { this.sure = E.off ? null : E.m; this.word = E.word; this.high = E.over >= E.o.room && !!E.by; } }
  release() { super.release(); this.eyes?.release(); }
}
