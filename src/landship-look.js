// How Old Patience is drawn: the Nightwharf's own material (src/fortress-look.js), so no new shader; a hull near and far, the main gun, the line of her great blow on the ground, and guns, plates, cranes and the furnace's two
// doors as instanced pieces: eight draw calls near by, some 32,000 triangles; a tenth of that from far off.
import * as THREE from 'three';
import { fortressMaterial, PART_SLOTS } from './fortress-look.js';
import { wornMaterial, wear } from './foe-worn.js';
import { BeamMesh } from './new-weapons.js';
import { PARTS, CORE, GUN, GROWN, landshipSteps, buildLandship, buildLandshipPiece } from './landship-shape.js';

const TURRETS = PARTS.filter(p => p.kind === 'turret'), PLATES = PARTS.filter(p => p.kind === 'plate'), CRANES = PARTS.filter(p => p.kind === 'crane'), PIECES = { house: 4, barrels: 4, plate: 4, crane: 2, gun: 1, door: 2 };
const _e = new THREE.Euler(0, 0, 0, 'YXZ'), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _m = new THREE.Matrix4(), _one = new THREE.Vector3(1, 1, 1), _flat = new THREE.Vector3(1, 0.5, 1);
// The line her great gun will burn, lying on the salt: a broad band, and along either side of it a thin border, in one draw call. It is the player's own beam laid
// flat, so there is no new shader to wait for in the middle of a fight; its white core is left out until the gun fires (`core`: how far from the core the inside of a strip begins).
const SEG = 28, STRIPS = [[-1, false], [1, false], [-1, true], [1, true]];          // [which side of the line, a border]
class GroundLine {
  constructor() {
    const B = new BeamMesh(), g = this.g = new THREE.BufferGeometry(), n = STRIPS.length * (SEG + 1) * 2, index = []; this.arr = new Float32Array(n * 3); this.uv = new Float32Array(n * 2); this.look = B.look; this.mesh = B.mesh; this.mesh.geometry.dispose(); let v = 0;
    for (let b = 0; b < STRIPS.length; b++) for (let i = 0; i <= SEG; i++) { if (i) index.push(v - 2, v - 1, v, v, v - 1, v + 1); for (let s = 0; s < 2; s++) { this.uv[v * 2] = s; this.uv[v * 2 + 1] = (i / SEG) ** 2; v++; } }
    g.setAttribute('position', new THREE.BufferAttribute(this.arr, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.BufferAttribute(this.uv, 2).setUsage(THREE.DynamicDrawUsage)); g.setIndex(index); this.mesh.geometry = g;
    const m = this.mesh.material; m.polygonOffset = true; m.polygonOffsetFactor = -4; m.polygonOffsetUnits = -4; this.mesh.renderOrder = 1;
  }
  // from (x, z), the way (dx, dz), `reach` metres of it, `half` to each side; strong and hot 0 to 1, fire: it burns; ground(x, z) its height
  lay(x, z, dx, dz, reach, half, strong, hot, fire, now, ground, eye) {
    const a = this.arr, t = this.uv; let v = 0, w = 0; this.mesh.visible = strong > 0.01; if (!this.mesh.visible) return; this.look.value.set(now % 100, strong, hot, reach);
    for (let b = 0; b < STRIPS.length; b++) for (let i = 0; i <= SEG; i++) {
      const side = STRIPS[b][0], edge = STRIPS[b][1], u = 150 + reach * (i / SEG) ** 2, px = x + dx * u, pz = z + dz * u, far = Math.hypot(px - eye.x, pz - eye.z), y = ground(px, pz) + 3 + far * 0.0015, wide = Math.min(half * 0.6, Math.max(9, far * 0.011));
      for (let s = 0; s < 2; s++) { const o = side * (edge ? half + (s * 2 - 1) * wide : s * half); a[v++] = px - dz * o; a[v++] = y; a[v++] = pz + dx * o; t[w] = s ? 1 : edge ? -1 : fire ? 0 : 0.2; w += 2; }
    }
    this.g.attributes.position.needsUpdate = this.g.attributes.uv.needsUpdate = true;
  }
}
export class LandshipMeshes {
  constructor(far, many) {
    this.life = { value: new Float32Array(PART_SLOTS).fill(1) }; this.lights = { value: 1 }; this.mat = fortressMaterial(far, this.life, this.lights, 0, { scale: GROWN, marks: 0, thin: 0.4, ports: [60, 19, 80, 0.32] });
    const speck = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['color', 3], ['aTag', 2]]) speck.setAttribute(k, new THREE.BufferAttribute(new Float32Array(3 * n), n));
    const one = () => { const m = new THREE.Mesh(speck, this.mat); m.visible = false; m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; m.frustumCulled = false; return m; };
    this.hull = one(); this.simple = one(); for (const k in PIECES) this[k] = many(speck, PIECES[k]); this.pieces = Object.keys(PIECES).map(k => this[k]);
    this.worn = wornMaterial(far, far?.uGrit?.value, 0); this.line = new GroundLine(); this.all = [this.hull, this.simple, ...this.pieces, this.line.mesh]; this.built = false;
  }
  *ahead() {
    if (this.built) return; this.hull.geometry = yield* landshipSteps(); yield; this.simple.geometry = buildLandship(true);
    for (const k in PIECES) { yield; wear(this[k], this.worn, buildLandshipPiece(k)); } this.built = true;
  }
  build() { for (const _ of this.ahead()) void _; }
  hide() { for (const m of this.all) { m.visible = false; if (m.isInstancedMesh) m.count = 0; } }
  _put(mesh, body, at, quat, scale, shade) { _m.compose(at, quat, scale).premultiply(body); const i = mesh.count++, c = mesh.instanceColor.array; c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = shade; mesh.setMatrixAt(i, _m); }
  // state: { near, aim, gun: [heading, up, how far it has kicked back (m)], doors: 0 shut to 1 open, plates: [how far each has fallen, 0 on, 1 on the ground and left behind], cranes: [[heading, how far it has come down], ...] }
  draw(halves, state) {
    const L = this.life.value, body = halves[0], lit = p => { const life = L[p.tag]; return life > 0.5 ? 1 + (life - 1) * 1.6 : 0; }; this.hull.visible = state.near; this.simple.visible = !state.near; (state.near ? this.hull : this.simple).matrixWorld.copy(body); for (const m of this.pieces) m.count = 0;
    for (let i = 0; i < TURRETS.length; i++) { const p = TURRETS[i], s = lit(p), [h, v] = state.aim[i]; _p.fromArray(p.at); this._put(this.house, body, _p, _q.setFromEuler(_e.set(0, h, s ? 0 : 0.1)), s ? _one : _flat, s || 0.12); _p.y += s ? 0.8 : -1.4; this._put(this.barrels, body, _p, _q.setFromEuler(_e.set(s ? Math.min(v, 0.9) : -0.12, h, 0)), _one, s || 0.12); }
    { const [h, v, back] = state.gun; _p.set(GUN[0] + Math.sin(h) * back, GUN[1], GUN[2] + Math.cos(h) * back); this._put(this.gun, body, _p, _q.setFromEuler(_e.set(v, h, 0)), _one, L[CORE + 1] > 0.5 ? 1 : 0.35); }
    for (let i = 0; i < PLATES.length; i++) { const p = PLATES[i], k = state.plates[i]; if (k >= 1) continue; _p.fromArray(p.at); _p.x += p.side * k * 17; _p.y -= 50 * k * k; this._put(this.plate, body, _p, _q.setFromEuler(_e.set(0, p.side > 0 ? 0 : Math.PI, -k * 1.7)), _one, lit(p) || 0.45); }
    for (let i = 0; i < CRANES.length; i++) { const p = CRANES[i], [h, down] = state.cranes[i]; _p.fromArray(p.at); this._put(this.crane, body, _p, _q.setFromEuler(_e.set(-down * 1.2, h, down * 0.2)), _one, lit(p) || 0.2); }
    if (state.near) for (let k = 0; k < 2; k++) { _p.fromArray(PARTS[CORE].at); _p.x += k ? 16.5 : -16.5; _p.y -= 0.4; this._put(this.door, body, _p, _q.setFromEuler(_e.set(0, k ? Math.PI : 0, state.doors * 1.9)), _one, 1); }
    for (const m of this.pieces) { m.visible = m.count > 0; if (m.count) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }
  }
}
