// What turns by itself on the big aircraft: the gunship's four turrets, which follow what it is shooting at, the wide
// disc on the jammer's tail, and the fans in the transport's engines. Each kind is one instanced mesh, drawn only for
// those near enough to be in their close shape: one more draw call while there is one, none otherwise. combat.js lays
// them out with the jets and starts a gunship's rounds from the barrels that are drawn.
import * as THREE from 'three';
import { GUNSHIP_TURRETS, SKIMMER_TURRETS, DISC_AT, FANS_AT, ROTORS, buildMoving, buildRotor } from './enemy-shapes.js';
import { withFar } from './effects.js';

const DEG = Math.PI / 180, clamp = (x, a, b) => (x < a ? a : x > b ? b : x), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const GUNS = { gunship: GUNSHIP_TURRETS, skimmer: SKIMMER_TURRETS };          // (whose turrets follow what they fire at)
const SLEW = 1.9, OUT = 2.5, REACH = 3800;          // how fast a turret turns (radians a second); its barrels' length for its size; past this from the player it goes for its other prey (m)
const _q = new THREE.Quaternion(), _i = new THREE.Quaternion(), _t = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _v = new THREE.Vector3(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _m = new THREE.Matrix4();

// Thin things seen through: a helicopter's rotor, and the submarine's shape under the water (src/submarine-look.js). The submarine has a far side, which must be drawn before the near one: three.js draws
// such a thing twice and looks its shader up afresh both times, every frame. A rotor is one shallow dish without another side behind it: `once` draws it once.
const veils = [null, null];
export function veilMesh(geometry, n, far, once = false) {
  const veil = veils[+once] ??= withFar(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: once }), far);
  const m = new THREE.InstancedMesh(geometry, veil, n); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3);
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor.setUsage(THREE.DynamicDrawUsage); m.count = 0; m.visible = false; m.frustumCulled = false; m.renderOrder = 2;
  return m;
}

export class MovingParts {
  constructor(many, far = {}) { this.rotor = veilMesh(buildRotor(), 24, far, true); this.turret = many(buildMoving('turret'), 16); this.disc = many(buildMoving('disc'), 4); this.fan = many(buildMoving('fan'), 16); }
  get meshes() { return [this.turret, this.disc, this.fan, this.rotor]; }
  _put(mesh, e, at, turn, scale, shade) {
    if (mesh.count >= mesh.instanceMatrix.count) return;
    const i = mesh.count++; mesh.setMatrixAt(i, _m.compose(_p.set(at[0], at[1], at[2]).applyQuaternion(e.quat).add(e.pos), turn, _s.setScalar(scale))); mesh.instanceColor.array.fill(shade, i * 3, i * 3 + 3);
  }
  // Where each turret of a gunship looks, [turn left, raise] in its own body's frame, moved on to `now`
  aim(e, now, P) {
    const L = GUNS[e.kind], A = e.turrets?.of === e.kind ? e.turrets : (e.turrets = { of: e.kind, t: now, at: L.map(T => [-T.yaw * DEG, T.pitch * DEG]) }), dt = clamp(now - A.t, 0, 0.1); A.t = now;
    if (!dt || !e.alive) return A.at;
    const near = !P.dead && P.pos.distanceToSquared(e.pos) < REACH * REACH, M = near ? P : e.prey && e.prey.alive !== false ? e.prey : null;
    if (M?.pos) _v.subVectors(M.pos, e.pos).applyQuaternion(_i.copy(e.quat).invert()).normalize();
    for (let k = 0; k < L.length; k++) {
      const T = L[k], a = A.at[k], rest = -T.yaw * DEG;
      let h = rest, v = T.pitch * DEG;
      if (M?.pos) { const wantH = Math.atan2(-_v.x, -_v.z), wantV = Math.asin(clamp(_v.y, -1, 1)); if (Math.abs(wrap(wantH - rest)) < T.swing * DEG && wantV > T.low * DEG - 0.2 && wantV < T.high * DEG + 0.2) { h = wantH; v = clamp(wantV, T.low * DEG, T.high * DEG); } }
      // (round the side it can turn through, never through its own hull)
      const off = wrap(a[0] - rest); a[0] = rest + off + clamp(wrap(h - rest) - off, -SLEW * dt, SLEW * dt); a[1] += clamp(v - a[1], -SLEW * dt, SLEW * dt);
    }
    return A.at;
  }
  // One enemy in its close shape
  add(e, now, P) {
    const L = GUNS[e.kind]; if (!L && e.kind !== 'jammer') return;
    const shade = !e.alive ? 0.3 : now < e.hitT ? 2 : 1;
    if (e.kind === 'jammer') { if (e.alive) e.discAt = now * 1.1; this._put(this.disc, e, DISC_AT, _t.copy(e.quat).multiply(_q.setFromEuler(_e.set(0, e.discAt ?? 0, 0))), 1, shade); return; }
    const A = this.aim(e, now, P);
    for (let k = 0; k < L.length; k++) { const T = L[k]; this._put(this.turret, e, T.at, _t.copy(e.quat).multiply(_q.setFromEuler(_e.set(A[k][1], A[k][0], 0))), T.r, shade); }
  }
  // a helicopter's rotors, near and far: a blur that turns, leaning a little the way it goes. (Shot down, it has lost them.)
  rotors(e, now) {
    const R = ROTORS[e.kind]; if (!R || !e.alive) return;
    for (let k = 0; k < R.length; k++) { const r = R[k]; this._put(this.rotor, e, r, _t.copy(e.quat).multiply(_q.setFromEuler(_e.set(-0.03, (k ? -1 : 1) * (now * 9.4 + e.orbit), 0))), r[3], 1); }
  }
  // the fans of a transport on the friends' side
  fans(f, now) { const a = f.alive ? (f.fanAt = now * 23) : f.fanAt ?? 0; for (let k = 0; k < 4; k++) this._put(this.fan, f, FANS_AT[k], _t.copy(f.quat).multiply(_q.setFromEuler(_e.set(0, 0, a + k))), 1, 1); }
  // Where a gunship's next round leaves: the ends of the barrels of the turret on that side.
  // null for anything else, or one that has not been drawn close up yet.
  muzzle(e, side, out) {
    const L = GUNS[e.kind], A = L && e.turrets?.of === e.kind ? e.turrets : null; if (!A) return null;
    const k = side > 0 ? 0 : 1, T = L[k], [h, v] = A.at[k], c = Math.cos(v) * T.r * OUT;
    return out.set(T.at[0] - Math.sin(h) * c, T.at[1] + Math.sin(v) * T.r * OUT, T.at[2] - Math.cos(h) * c).applyQuaternion(e.quat).add(e.pos);
  }
}
