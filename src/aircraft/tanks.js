// Drop tanks (round 12, DETAIL): a pair of long fuel tanks on pylons under the wings from the take-off on, for the aircraft
// that have room for them. They are let go by themselves when the first fight begins (an enemy within REACH, a missile
// about, or the first shot): a clunk, a puff at each pylon, and they fall away behind, tumbling. Nothing is asked of the
// player and nothing about the flying changes. One mesh drawn twice (one draw call, 2 x 380 triangles) while there is
// anything of them to see, and nothing at all after that. Not in the showroom, not in a replay (they are long gone).
import * as THREE from 'three';
import { addFits } from './fits.js';
import * as K from '../airframe-kit.js';

// where they hang: metres out from the middle, how far back along the wing's chord the tank's middle is, how long it is
// (clear of the missiles' rails, the wheels and their doors: tools/tanktest.node.mjs)
export const TANKS = {
  sf26: { x: 3.55, at: 0.3, long: 4.7 }, fs17: { x: 2.45, at: 0.3, long: 4.4 }, cj3: { x: 1.95, at: 0.35, long: 3.7 },
  dl9: { x: 2.65, at: 0.4, long: 4.2 }, st44: { x: 3.7, at: 0.35, long: 4.8 }, vt70: { x: 3.5, at: 0.4, long: 4.6 },
};
addFits(TANKS, 'tank');
export const R = 0.29, DROP = 0.27, REACH = 6500, EARLIEST = 2.5;      // radius; pylon's height; metres; seconds from the start of the flying

// One tank, 4.6 m long, nose along -Z, the ORIGIN AT THE TOP OF ITS PYLON (on the wing's skin, over the tank's middle).
let made = null;
export function buildTank() {
  if (made) return made;
  const uv = () => K.DARK_UV(), y = -DROP - R * 0.94, L = 2.3, list = [];
  // (turned like wood on a lathe, tail to nose: radius, distance)
  const line = [[0.0, L], [0.33, L - 0.3], [0.72, L - 0.95], [0.93, 1.0], [1, 0.45], [1, -0.75], [0.94, -1.1], [0.78, -L + 0.8], [0.5, -L + 0.4], [0.2, -L + 0.1], [0.0, -L]].map(([r, z]) => new THREE.Vector2(r * R, -z));
  const body = new THREE.LatheGeometry(line, 14).rotateX(-Math.PI / 2).translate(0, y, 0);
  const tint = (geo, f) => { const P = geo.attributes.position, C = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) C.set(f(P.getX(i), P.getY(i), P.getZ(i)), i * 3); geo.setAttribute('color', new THREE.BufferAttribute(C, 3)); return geo; };
  // (grey, a darker nose cap; its joints are its paint's: store-look.js)
  for (const g of [body]) list.push(tint(g, (px, py, pz) => (pz < -L + 0.4 ? [0.37, 0.385, 0.40] : [0.41, 0.43, 0.45])));
  for (const g of K.pylon({ x: 0, y: 0, z0: -0.95, z1: 0.75, drop: DROP + 0.05, thick: 0.05, rail: 0, sunk: 0.015, n: 5, uv })) list.push(tint(g, () => [0.36, 0.38, 0.40]));
  // two flat fins and an upright one under the tail
  const fin = a => { const c = Math.cos(a), s = Math.sin(a), p = (r, z) => [c * r, y + s * r, z]; return K.slab([[p(0.05, L - 0.95), p(0.46, L - 0.5)], [p(0.05, L - 0.12), p(0.46, L - 0.02)]], 0.014, uv, [-s, c, 0]); };
  for (const a of [0, Math.PI, -Math.PI / 2]) for (const g of [fin(a)].flat()) list.push(tint(g, () => [0.36, 0.38, 0.40]));
  for (const g of list) for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(n)) g.deleteAttribute(n);
  // (its paint is told how far from the nose each corner lies and how far its middle line hangs: store-look.js)
  for (const g of list) for (let i = 0, U = g.attributes.uv, P = g.attributes.position; i < P.count; i++) U.setXY(i, 30 + Math.max(0, P.getZ(i) + L), -y);
  return (made = joined(list));
}
// (K.merge knows nothing of colours)
function joined(list) {
  let n = 0, m = 0; for (const g of list) { n += g.attributes.position.count; m += g.index ? g.index.count : g.attributes.position.count; }
  const out = new THREE.BufferGeometry(), I = new Uint16Array(m); let a = 0, b = 0;
  for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) { const all = new Float32Array(n * size); let o = 0; for (const g of list) { all.set(g.attributes[name].array, o); o += g.attributes[name].count * size; } out.setAttribute(name, new THREE.BufferAttribute(all, size)); }
  for (const g of list) { const c = g.attributes.position.count; if (g.index) for (let i = 0; i < g.index.count; i++) I[b++] = g.index.getX(i) + a; else for (let i = 0; i < c; i++) I[b++] = i + a; a += c; }
  out.setIndex(new THREE.BufferAttribute(I, 1));
  return out;
}

// Where the right one's origin is on this aircraft, and how long it is against the tank as built; null: carries none.
export function tankPlace(model) {
  const T = TANKS[model?.id], W = model?.paint?.WING, skin = model?.parts?.skin; if (!T || !W || !skin) return null;
  if (model.tankAt) return model.tankAt;
  const back = W.slice(2).sort((a, b) => a[0] - b[0]), on = (l, x) => { let i = 1; while (i < l.length - 1 && l[i][0] < x) i++; const [a, b] = [l[i - 1], l[i]]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0] || 1); };
  const lead = on([W[0], W[1]], T.x), z = lead + (on(back, T.x) - lead) * T.at, P = skin.attributes.position, I = skin.index.array, n = skin.userData.open?.gear ?? I.length;
  // (the wing's underside there: the lowest triangle over the spot, near the wing's own height)
  let y = null;
  for (let t = 0; t < n; t += 3) {
    const [a, b, c] = [I[t], I[t + 1], I[t + 2]], ax = P.getX(a), az = P.getZ(a), bx = P.getX(b), bz = P.getZ(b), cx = P.getX(c), cz = P.getZ(c), d = (bx - ax) * (cz - az) - (cx - ax) * (bz - az); if (Math.abs(d) < 1e-9) continue;
    const u = ((T.x - ax) * (cz - az) - (cx - ax) * (z - az)) / d, v = ((bx - ax) * (z - az) - (T.x - ax) * (bz - az)) / d; if (u < 0 || v < 0 || u + v > 1) continue;
    const h = P.getY(a) + u * (P.getY(b) - P.getY(a)) + v * (P.getY(c) - P.getY(a)); if (y === null || h < y) y = h;
  }
  return y === null ? null : (model.tankAt = { x: T.x, y: y + 0.015, z, k: T.long / 4.6 });
}

const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(1, 1, 1), _m = new THREE.Matrix4(), _i = new THREE.Quaternion(), _t = new THREE.Quaternion();
const G = 9.8, DRAG = 0.0011;

export class Tanks {
  constructor(jet, game, on) {
    this.jet = jet; this.game = game; this.on = false; this.mesh = null; this.at = null; this.loose = null; this.t = 0; this.near = 0;
    // (they hang there from the first picture of the take-off film)
    on('begin', () => this.hang()); on('end', () => this.away()); on('launch', m => { if (m?.mine) this.now = true; });
    on('ahead', () => { if (!this.mesh && !this.on) { this.hang(); this.away(); } });      // (made behind the title, out of sight: made as a flight began, the whole scene had to be got ready over again for them)
  }
  hang() {
    this.away(); this.at = tankPlace(this.jet.model); if (!this.at) return;
    const mat = this.jet.stores?.mesh?.short?.material; if (!mat) return;
    if (!this.mesh) { this.mesh = new THREE.InstancedMesh(buildTank(), mat, 2); this.mesh.name = 'drop-tanks'; this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = true; this.jet.group.add(this.mesh); }
    _q.identity(); _s.set(1, 1, this.at.k);
    [1, -1].forEach((s, i) => this.mesh.setMatrixAt(i, _m.compose(_v.set(s * this.at.x, this.at.y, this.at.z), _q, _s)));
    this.mesh.instanceMatrix.needsUpdate = true; this.mesh.count = 2; this.mesh.visible = true; this.on = true; this.t = 0; this.now = false; this.bent = this.bentL = 0;
  }
  // (they go up and down with the wing they hang on)
  bend() {
    const y = this.jet.flex?.lift(this.at.x) ?? 0, z = this.jet.flex?.lift(-this.at.x) ?? 0; if (Math.abs(y - this.bent) + Math.abs(z - this.bentL) < 0.002) return;
    this.bent = y; this.bentL = z; _q.identity(); _s.set(1, 1, this.at.k); this.mesh.setMatrixAt(0, _m.compose(_v.set(this.at.x, this.at.y + y, this.at.z), _q, _s)); this.mesh.setMatrixAt(1, _m.compose(_v.set(-this.at.x, this.at.y + z, this.at.z), _q, _s));
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  away() { if (this.mesh) this.mesh.visible = false; this.on = false; this.loose = null; }
  // is the first fight beginning?
  due() {
    const C = this.game.combat, P = this.jet.group.position; if (!C || this.t < EARLIEST) return false;
    if (this.now || C.player?.dead) return true;
    for (const e of C.enemies ?? []) if (e.alive && !e.quiet && e.pos.distanceToSquared(P) < REACH * REACH) return true;
    for (const m of C.missiles ?? []) if (m.alive && !m.mine) return true;
    return false;
  }
  release(flight) {
    const g = this.jet.group; this.on = false; this.t = 0;
    this.loose = [1, -1].map(s => ({
      pos: new THREE.Vector3(s * this.at.x, this.at.y - DROP, this.at.z).applyQuaternion(g.quaternion).add(g.position), quat: g.quaternion.clone(),
      vel: new THREE.Vector3(s * 1.6, -5, 0).applyQuaternion(g.quaternion).addScaledVector(flight.path ?? flight.forward, flight.speed), spin: new THREE.Vector3(-0.5 - 0.25 * s, 0.22 * s, 0.9 * s), k: 0,
    }));
    const C = this.game.combat;
    for (const l of this.loose) C?._spawn?.('puff', l.pos, l.vel.x * 0.9, l.vel.y * 0.9, l.vel.z * 0.9, 0.7, 0.5, 3.2);
    this.game.sound?.play?.('tankDrop', { dry: true }); this.game.haptics?.pulse?.(0.35, 0.5, 90);
  }
  update(dt, studio, flight, flying) {
    if (!this.on && !this.loose) return;
    if (studio || this.game.replay?.on) { this.away(); return; }
    if (this.on) { this.bend(); if (!flying || !(dt > 0)) return; this.t += dt; if (this.due()) this.release(flight); return; }
    if (!(dt > 0)) return;
    this.t += dt;
    const g = this.jet.group; _i.copy(g.quaternion).invert(); let seen = false;
    this.loose.forEach((l, i) => {
      // it falls, the air holds it back (a tank broadside holds back more), and it turns over faster and faster
      l.k = Math.min(1, l.k + dt * 0.7); const v = l.vel.length();
      l.vel.multiplyScalar(Math.max(0, 1 - DRAG * (0.35 + l.k) * v * dt)); l.vel.y -= G * dt; l.pos.addScaledVector(l.vel, dt);
      const w = l.spin; _t.set(w.x * l.k * 2.6 * dt / 2, w.y * l.k * 2.6 * dt / 2, w.z * l.k * 2 * dt / 2, 1).normalize(); l.quat.multiply(_t);
      if (l.pos.distanceToSquared(g.position) < 810000 && l.pos.y > (this.game.scenery?.heightAt?.(l.pos.x, l.pos.z) ?? 0)) seen = true;
      // (drawn in the aircraft's own space, as everything on it is: no jitter far from the middle of the world)
      _v.set(0, DROP, 0).applyQuaternion(l.quat).add(l.pos).sub(g.position).applyQuaternion(_i); _s.set(1, 1, this.at.k);
      this.mesh.setMatrixAt(i, _m.compose(_v, _q.copy(_i).multiply(l.quat), _s));
    });
    this.mesh.instanceMatrix.needsUpdate = true;
    if (!seen || this.t > 9) this.away();
  }
}
