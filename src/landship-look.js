// How Old Patience is drawn: the Nightwharf's own material (src/fortress-look.js), so no new shader; a hull near and far, the main gun, and guns, plates, cranes and the furnace's two
// doors as instanced pieces: eight draw calls near by, some 32,000 triangles; a tenth of that from far off.
import * as THREE from 'three';
import { fortressMaterial, PART_SLOTS } from './fortress-look.js';
import { wornMaterial, wear } from './foe-worn.js';
import { PARTS, CORE, GUN, landshipSteps, buildLandship, buildLandshipPiece } from './landship-shape.js';

const TURRETS = PARTS.filter(p => p.kind === 'turret'), PLATES = PARTS.filter(p => p.kind === 'plate'), CRANES = PARTS.filter(p => p.kind === 'crane'), PIECES = { house: 4, barrels: 4, plate: 4, crane: 2, gun: 1, door: 2 };
const _e = new THREE.Euler(0, 0, 0, 'YXZ'), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _m = new THREE.Matrix4(), _one = new THREE.Vector3(1, 1, 1), _flat = new THREE.Vector3(1, 0.5, 1);
export class LandshipMeshes {
  constructor(far, many) {
    this.life = { value: new Float32Array(PART_SLOTS).fill(1) }; this.lights = { value: 1 }; this.mat = fortressMaterial(far, this.life, this.lights, 0);
    const speck = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['color', 3], ['aTag', 2]]) speck.setAttribute(k, new THREE.BufferAttribute(new Float32Array(3 * n), n));
    const one = () => { const m = new THREE.Mesh(speck, this.mat); m.visible = false; m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; m.frustumCulled = false; return m; };
    this.hull = one(); this.simple = one(); for (const k in PIECES) this[k] = many(speck, PIECES[k]); this.pieces = Object.keys(PIECES).map(k => this[k]);
    this.worn = wornMaterial(far, far?.uGrit?.value, 0); this.all = [this.hull, this.simple, ...this.pieces]; this.built = false;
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
