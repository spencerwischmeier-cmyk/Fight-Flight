// An icebreaker for the northern water: a ship target like the escort and the freighter (`combat.spawnShips([{ kind: 'breaker', x, z, heading,
// goal, ... }])`, and in a mission's list of ships), slow and thick-skinned, with one light gun forward and one aft and no missiles. It leaves
// a lane of broken ice behind it. This file is its numbers, its shape and the floes; the fleet (src/ships.js) draws and sinks it like any other.
// Cost: one draw call for the ship and one for the floes, only while there is one.
import * as THREE from 'three';
import { game } from './game.js';
import { SHIPS, SHIP_SCALE } from './weapon-data.js';
import { part, finish, MAX_SHIPS, hurtRoom } from './ships.js';
import { madeOf } from './foe-worn.js';

const GROWN = 1.5;          // (half as large again as the ships she leads, round 33: 290 m, a cliff of a ship)
export const BREAKER = SHIPS.breaker = {
  ...SHIPS.escort, id: 'breaker', name: 'Icebreaker', many: 'icebreakers', tag: 'ICEBREAKER', armour: 420, score: 500, speed: 7, turn: 1.6 * Math.PI / 180, length: 122 * SHIP_SCALE * GROWN, beam: 24 * SHIP_SCALE * GROWN, deck: 11 * SHIP_SCALE * GROWN,
  gunRange: 1900, gunEvery: 0.17, gunHit: 2, gunSpread: 0.036, flakRange: 2800, flakEvery: 2.2, flakHit: 6, flakNear: 48, mslMin: 0, mslRange: 0, mslEvery: 0,
};
const HULL = [0.045, 0.05, 0.06], RED = [0.42, 0.075, 0.03], OCHRE = [0.58, 0.36, 0.09], PALE = [0.62, 0.62, 0.58], DECK = [0.2, 0.24, 0.2], DARK = [0.05, 0.055, 0.065], STEEL = [0.3, 0.32, 0.34];

export function buildBreaker() {
  const o = { pos: [], col: [] };
  // a deep, round-shouldered hull: black, a red belt where the ice rubs, a bow like the bowl of a spoon
  part(o, 24, 12, 122, 0, 4, 0, HULL, [0.12, 0.62, 0.9, 1, 1, 1, 0.98, 0.86], 0.62); part(o, 24.5, 3, 121, 0, 1.6, 0.4, RED, [0.2, 0.66, 0.92, 1, 1, 1, 0.98, 0.86], 0.9);
  part(o, 21, 3.4, 40, 0, 11.4, -38, HULL, [0.2, 0.72, 0.94, 1], 0.96); part(o, 20, 0.5, 38, 0, 13.2, -37, DECK, [0.18, 0.7, 0.93, 1]); part(o, 22, 0.5, 70, 0, 10.2, 22, DECK);
  // a tall square house forward, floor on floor, a bridge as wide as the ship, two funnels abreast, a mast like a gallows
  part(o, 19, 8, 30, 0, 14.4, -4, OCHRE); part(o, 16.5, 5, 22, 0, 20.6, -6, PALE); part(o, 23, 3.6, 9, 0, 24.8, -10, PALE); part(o, 23.3, 1.2, 9.3, 0, 25.4, -10.1, DARK); part(o, 12, 2.4, 8, 0, 27.8, -8, OCHRE);
  for (const s of [1, -1]) { part(o, 4.4, 10, 7, s * 5.2, 23, 14, OCHRE); part(o, 4.7, 2.2, 7.3, s * 5.2, 28.2, 14, DARK); part(o, 0.8, 12, 0.8, s * 3.4, 34, -6, STEEL); part(o, 1.8, 2.2, 7, s * 11, 13.4, 2, RED); }
  part(o, 8.6, 0.8, 1, 0, 39.4, -6, STEEL); part(o, 5, 1.4, 1, 0, 37, -7, PALE); part(o, 0.7, 6, 0.7, 0, 42.6, -6, DARK);
  // aft: a landing pad on legs, a crane laid along the deck, winches, and the notch a ship under tow is hauled into
  part(o, 19, 0.7, 22, 0, 14.2, 47, STEEL); part(o, 9, 0.12, 9, 0, 14.62, 47, PALE); part(o, 5.6, 0.14, 5.6, 0, 14.68, 47, STEEL); for (const s of [1, -1]) for (const z of [38, 56]) part(o, 0.9, 4, 0.9, s * 8, 12.2, z, DARK);
  part(o, 3, 6, 3, 7, 13, 25, RED); part(o, 1.4, 1.4, 20, 7, 16.4, 33, RED); part(o, 8, 2.6, 5, -4, 11.6, 27, DARK);
  // its two light guns, on the places the fight fires from
  for (const z of [-42, 57]) { const y = z < 0 ? 14.4 : 11.4; part(o, 4, 2.2, 4.6, 0, y, z, STEEL); part(o, 0.7, 0.7, 6, 0, y + 0.6, z - Math.sign(-z) * 4.4, DARK); }
  // rows of lit portholes along her sides, and a lamp at each corner of the bridge
  for (const s of [1, -1]) for (let z = -30; z < 44; z += 8.4) part(o, 0.3, 0.9, 1.1, s * 12.05, 7.4, z, [0.9, 0.62, 0.3]);
  for (let i = 0; i < o.pos.length; i++) o.pos[i] *= GROWN;
  return finish(o);
}
// One floe: a flat plate of six uneven sides, 1 m across, its top a hand above the water
export function buildFloe() {
  const p = [], c = [], R = [1, 0.86, 1.08, 0.8, 1.02, 0.9], at = (k, r, y) => { const a = k / 6 * Math.PI * 2; return [Math.cos(a) * R[k % 6] * 0.5 * r, y, Math.sin(a) * R[k % 6] * 0.5 * r]; }, ICE = [0.72, 0.78, 0.84], EDGE = [0.3, 0.52, 0.62];
  for (let k = 0; k < 6; k++) { p.push(0, 1, 0, ...at(k + 1, 0.92, 1), ...at(k, 0.92, 1)); for (let i = 0; i < 3; i++) c.push(...ICE); p.push(...at(k, 0.92, 1), ...at(k + 1, 0.92, 1), ...at(k + 1, 1, 0), ...at(k, 0.92, 1), ...at(k + 1, 1, 0), ...at(k, 1, 0)); for (let i = 0; i < 6; i++) c.push(...EDGE); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
}

const of0 = {}, FLOES = 120, STEP = 9, _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _p = new THREE.Vector3(), _s = new THREE.Vector3(), rnd = (k = 1) => (Math.random() * 2 - 1) * k;
export class Breakers {
  constructor(combat) {
    this.C = combat; const F = combat.fleet, one = (n, cast) => { const m = new THREE.InstancedMesh(new THREE.BufferGeometry(), F.skin(0, cast), n); m.count = 0; m.frustumCulled = false; m.visible = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); return m; };
    this.ship = F.mesh.breaker = one(MAX_SHIPS, [[0, -5, 10.5, 26], [0, 14, 7, 31]]); this.floe = one(FLOES); this.list = Array.from({ length: FLOES }, () => ({ on: false, x: 0, z: 0, vx: 0, vz: 0, t: 0, size: 1, a: 0, s: 0 })); this.next = 0; this.any = false;
  }
  get meshes() { return [this.ship, this.floe]; }
  build() { if (this.built) return; this.built = true; const floe = buildFloe();
    // (her side, her deck, her windows; the floes are ice, which nothing wears: src/foe-worn.js)
    this.ship.geometry = madeOf(buildBreaker(), null, q => { const f = of0; f.n = q.n; f.c = q.c; for (const k of ['x0', 'x1', 'y0', 'y1', 'z0', 'z1']) f[k] = q[k] / GROWN; return (Math.abs(f.n[1]) < 0.7 && f.y0 < 3 && f.z1 - f.z0 + f.x1 - f.x0 > 5 ? 6 : f.n[1] > 0.9 && f.y1 < 15 && f.z1 - f.z0 > 5 ? 7 : f.c[0] < 0.09 && Math.abs(f.n[1]) < 0.6 && f.y1 - f.y0 < 1.8 && f.x1 - f.x0 + f.z1 - f.z0 > 4 ? 4 : 0); });
    this.floe.geometry = madeOf(floe, new Array(floe.attributes.position.count).fill(8)); this.floe.geometry.userData.nook = false; hurtRoom(this.ship); hurtRoom(this.floe); }
  // Is this the water of the cold north? (within 26 km of the mouth of the Long Sound: a convoy there has an icebreaker for its escort)
  cold(x, z) { const M = game.scenery?.north?.mouth; if (!M) return false; const W = 65536, w = d => d - Math.round(d / W) * W; return Math.hypot(w(x - M.x), w(z - M.z)) < 26000; }
  clear() { for (const f of this.list) f.on = false; this.any = false; this.floe.count = 0; this.floe.visible = this.ship.visible = false; }
  shift(v) { for (const f of this.list) { f.x += v.x; f.z += v.z; } }
  update(dt) {
    let n = 0; const E = this.C.enemies;
    for (let i = 0; i < E.length; i++) {
      const e = E[i]; if (e.kind !== 'breaker' || !e.ship || !(e.alive || e.sink > 0)) continue; n++; this.build();
      if (!e.alive || e.dist > 9000) continue;
      e.iced = (e.iced ?? 0) + e.speed * dt; if (e.iced < STEP) continue; e.iced = 0;
      // the bow splits it: a plate each side is shoved away, and small stuff closes in astern
      for (const s of [1, -1]) this._lay(e, s, 0.36, e.k.beam * (0.42 + Math.random() * 0.12), 7 + Math.random() * 12, 1.5 + Math.random());
      this._lay(e, Math.random() < 0.5 ? 1 : -1, -0.5, Math.random() * e.k.beam * 0.3, 2.5 + Math.random() * 4, 0.4);
    }
    if (!n && !this.any) return; this.any = false;
    for (const f of this.list) if (f.on) { f.t += dt; if (f.t > 90) { f.on = false; continue; } this.any = true; const k = Math.exp(-dt * 0.35); f.x += f.vx * dt; f.z += f.vz * dt; f.vx *= k; f.vz *= k; f.a += f.s * dt; f.s *= k; }
  }
  _lay(e, side, along, out, size, push) {
    const f = this.list[this.next = (this.next + 1) % FLOES], rx = -e.fwd.z, rz = e.fwd.x, l = e.k.length * along;
    f.on = true; f.t = 0; f.size = size; f.a = Math.random() * 6.28; f.s = rnd(0.5); f.x = e.pos.x + e.fwd.x * l + rx * side * out; f.z = e.pos.z + e.fwd.z * l + rz * side * out; f.vx = rx * side * push + rnd(0.3); f.vz = rz * side * push + rnd(0.3);
  }
  draw(now) {
    this.ship.visible = this.ship.count > 0; const m = this.floe; m.count = 0; m.visible = this.any; if (!this.any) return;
    for (const f of this.list) if (f.on) { const k = Math.min(1, f.t * 1.5, (90 - f.t) / 8), roll = 0.16 * Math.exp(-f.t * 0.5); m.setMatrixAt(m.count++, _m.compose(_p.set(f.x, 0.25 + 0.2 * Math.sin(now * 0.9 + f.a), f.z), _q.setFromEuler(_e.set(roll * Math.sin(f.t * 2.2 + f.size), f.a, roll * Math.cos(f.t * 1.9))), _s.set(f.size * k, 0.9, f.size * k * 0.85))); }
    m.instanceMatrix.needsUpdate = true;
  }
}
