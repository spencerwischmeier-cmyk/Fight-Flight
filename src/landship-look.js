// How Old Patience is drawn: the Nightwharf's own material (src/fortress-look.js), so no new shader; a hull near and far, and turrets, barrels, plates and cranes as instanced
// pieces: five draw calls near by, three from far off. (The guns are the Ironwake's: the Charter bought them by weight.)
import * as THREE from 'three';
import { fortressMaterial, PART_SLOTS } from './fortress-look.js';
import { wornMaterial, wear } from './foe-worn.js';
import { buildCruiserPiece } from './cruiser-shape.js';
import { PARTS, landshipSteps, buildLandship, buildLandshipPiece } from './landship-shape.js';

const TURRETS = PARTS.filter(p => p.kind === 'turret'), PLATES = PARTS.filter(p => p.kind === 'plate'), CRANES = PARTS.filter(p => p.kind === 'crane'), GUN = 0.78;
const _e = new THREE.Euler(0, 0, 0, 'YXZ'), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _p = new THREE.Vector3(), _m = new THREE.Matrix4(), _one = new THREE.Vector3(1, 1, 1), _gun = new THREE.Vector3(GUN, GUN, GUN), _flat = new THREE.Vector3(GUN, GUN * 0.5, GUN);
export class LandshipMeshes {
  constructor(far, many) {
    this.life = { value: new Float32Array(PART_SLOTS).fill(1) }; this.lights = { value: 1 }; this.mat = fortressMaterial(far, this.life, this.lights, 0);
    const speck = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['color', 3], ['aTag', 2]]) speck.setAttribute(k, new THREE.BufferAttribute(new Float32Array(3 * n), n));
    const one = () => { const m = new THREE.Mesh(speck, this.mat); m.visible = false; m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; m.frustumCulled = false; return m; };
    this.hull = one(); this.simple = one(); this.house = many(speck, 4); this.barrels = many(speck, 4); this.plate = many(speck, 8); this.crane = many(speck, 2); this.pieces = [this.house, this.barrels, this.plate, this.crane];
    this.worn = wornMaterial(far, far?.uGrit?.value, 0); this.all = [this.hull, this.simple, ...this.pieces]; this.built = false; this.fell = PLATES.map(() => 0); this.swing = CRANES.map(() => 0);
  }
  *ahead() {
    if (this.built) return; this.hull.geometry = yield* landshipSteps(); yield; this.simple.geometry = buildLandship(true);
    for (const k of ['house', 'barrels', 'plate', 'crane']) { yield; wear(this[k], this.worn, k === 'house' || k === 'barrels' ? buildCruiserPiece(k) : buildLandshipPiece(k)); } this.built = true;
  }
  build() { for (const _ of this.ahead()) void _; }
  hide() { for (const m of this.all) { m.visible = false; if (m.isInstancedMesh) m.count = 0; } }
  _put(mesh, body, at, quat, scale, shade) { _m.compose(at, quat, scale).premultiply(body); const i = mesh.count++, c = mesh.instanceColor.array; c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = shade; mesh.setMatrixAt(i, _m); }
  // state: { near, aim, plates: [how far each has fallen, 0 on, 1 on the ground and left behind], cranes: [[heading, how far it has come down], ...] }
  draw(halves, state) {
    const L = this.life.value, body = halves[0]; this.hull.visible = state.near; this.simple.visible = !state.near; (state.near ? this.hull : this.simple).matrixWorld.copy(body); for (const m of this.pieces) m.count = 0;
    TURRETS.forEach((p, i) => { const life = L[p.tag], live = life > 0.5, s = live ? 1 + (life - 1) * 1.6 : 0.12, [h, v] = state.aim[i]; _p.fromArray(p.at); this._put(this.house, body, _p, _q.setFromEuler(_e.set(0, h, live ? 0 : 0.1)), live ? _gun : _flat, s); _p.y += live ? 0.4 : -0.8; this._put(this.barrels, body, _p, _q2.setFromEuler(_e.set(live ? Math.min(v, 0.9) : -0.12, h, 0)), _gun, s); });
    PLATES.forEach((p, i) => { const k = state.plates[i]; if (k >= 1) return; const life = L[p.tag], s = life > 0.5 ? 1 + (life - 1) * 1.6 : 0.4; _p.fromArray(p.at); _p.x += p.side * (k * 9); _p.y -= 27 * k * k; this._put(this.plate, body, _p, _q.setFromEuler(_e.set(0, p.side > 0 ? 0 : Math.PI, -k * 1.7)), _one, s); });
    CRANES.forEach((p, i) => { const [h, down] = state.cranes[i], life = L[p.tag], s = life > 0.5 ? 1 + (life - 1) * 1.6 : 0.2; _p.fromArray(p.at); this._put(this.crane, body, _p, _q.setFromEuler(_e.set(-down * 1.25, h, down * 0.2)), _one, s); });
    for (const m of this.pieces) { m.visible = m.count > 0; if (m.count) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }
  }
}
