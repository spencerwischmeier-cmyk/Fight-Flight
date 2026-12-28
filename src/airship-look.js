// How the Long Night is drawn: the Nightwharf's own shader (src/fortress-look.js; her skin is a paragraph of it), one hull near and one far, the ribs that are left when the skin has burnt, and turrets,
// barrels, the lookout's dish and the six propellers as instanced pieces: seven draws at most near by, two from far off.
import * as THREE from 'three';
import { fortressMaterial, PART_SLOTS } from './fortress-look.js';
import { wornMaterial, wear } from './foe-worn.js';
import { buildFortressPiece } from './fortress-shape.js';
import { SCALE, PARTS, RIBS, airshipSteps, buildAirship, buildBones, buildProp } from './airship-shape.js';

const TURRETS = PARTS.filter(p => p.kind === 'turret'), RADAR = PARTS.find(p => p.kind === 'radar'), ENGINES = PARTS.filter(p => p.kind === 'engine'), GUN = 1.75;
const _e = new THREE.Euler(0, 0, 0, 'YXZ'), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _p = new THREE.Vector3(), _m = new THREE.Matrix4(), _one = new THREE.Vector3(1, 1, 1), _gun = new THREE.Vector3(GUN, GUN, GUN), _flat = new THREE.Vector3(GUN, GUN * 0.45, GUN), FLIP = new THREE.Quaternion(0, 0, 1, 0);
export { GUN }; void RIBS;

export class AirshipMeshes {
  constructor(far, many) {
    this.life = { value: new Float32Array(PART_SLOTS).fill(1) }; this.lights = { value: 1 }; this.skin = { value: new THREE.Vector4(-1e6, 0, 0, 1) }; this.far = far;
    this.mat = fortressMaterial(far, this.life, this.lights, 0, { scale: SCALE, marks: false, thin: 0.45, ports: [20.4, -84, -50, 0.34], skin: this.skin });
    const speck = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['color', 3], ['aTag', 2]]) speck.setAttribute(k, new THREE.BufferAttribute(new Float32Array(3 * n), n));
    const one = () => { const m = new THREE.Mesh(speck, this.mat); m.visible = false; m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; m.frustumCulled = false; return m; };
    this.hull = one(); this.simple = one(); this.bones = one(); this.house = many(speck, TURRETS.length); this.barrels = many(speck, TURRETS.length); this.dish = many(speck, 1); this.prop = many(speck, 6); this.pieces = [this.house, this.barrels, this.dish, this.prop];
    this.worn = wornMaterial(far, far?.uGrit?.value, 1); this.all = [this.hull, this.simple, this.bones, ...this.pieces]; this.built = false;
  }
  *ahead() {
    if (this.built) return; this.hull.geometry = yield* airshipSteps(false); yield; this.simple.geometry = buildAirship(true); yield; this.bones.geometry = buildBones(); for (const m of [this.hull, this.simple, this.bones]) m.geometry.computeBoundingSphere();
    for (const k of ['house', 'barrels', 'dish', 'prop']) { yield; wear(this[k], this.worn, k === 'prop' ? buildProp() : buildFortressPiece(k)); } this.built = true;
  }
  build() { for (const _ of this.ahead()) void _; }
  hide() { for (const m of this.all) { m.visible = false; if (m.isInstancedMesh) m.count = 0; } }
  _put(mesh, body, at, quat, scale, shade) { _m.compose(at, quat, scale).premultiply(body); const i = mesh.count++, c = mesh.instanceColor.array; c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = shade; mesh.setMatrixAt(i, _m); }
  // state: { near, aim, dish, props: [angle, ...], bones: are the ribs to be seen, burnt: how much of the skin is gone (metres from the middle) }
  draw(halves, state) {
    const L = this.life.value, body = halves[0]; this.hull.visible = state.near; this.simple.visible = !state.near; (state.near ? this.hull : this.simple).matrixWorld.copy(body); this.bones.visible = !!state.bones; if (state.bones) this.bones.matrixWorld.copy(body); for (const m of this.pieces) m.count = 0;
    if (state.near) for (let i = 0; i < TURRETS.length; i++) { const p = TURRETS[i], life = L[p.tag], live = life > 0.5, s = live ? 1 + (life - 1) * 1.6 : 0.12; _p.fromArray(p.at); _q.setFromEuler(_e.set(0, state.aim[i][0], live ? 0 : 0.14)); if (p.up < 0) _q.premultiply(FLIP); this._put(this.house, body, _p, _q, live ? _gun : _flat, s); _p.y += p.up * (live ? 0.9 : 0.2) * GUN; _q2.setFromEuler(_e.set(live ? state.aim[i][1] : -0.3, state.aim[i][0], 0)); if (p.up < 0) _q2.premultiply(FLIP); this._put(this.barrels, body, _p, _q2, _gun, s); }
    { const dead = L[RADAR.tag] < 0.5; _q.setFromEuler(_e.set(dead ? 0.9 : 0, state.dish, dead ? 0.5 : 0)); _p.fromArray(RADAR.at); if (dead) _p.y -= 4; if (state.near) this._put(this.dish, body, _p, _q, _gun, dead ? 0.12 : 1 + (L[RADAR.tag] - 1) * 1.6); }
    for (let i = 0; i < ENGINES.length; i++) { const p = ENGINES[i], live = L[p.tag] > 0.5; _p.fromArray(p.nozzle); _p.z += 3; this._put(this.prop, body, _p, _q.setFromEuler(_e.set(live ? 0 : 0.35, 0, state.props[i])), _one, live ? 1 : 0.3); }
    for (const m of this.pieces) { m.visible = m.count > 0; if (m.count) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }
  }
}
// For the model viewer: modelshot.mjs <worktree> src/airship-look.js:buildAirshipPreview shots/x.png '{"args":[{}]}'
export function buildAirshipPreview(o = {}) {
  const g = new THREE.Group(), stand = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.2 }), m = new THREE.Mesh(buildAirship(!!o.far), stand); g.add(m); if (o.bones) { m.visible = false; g.add(new THREE.Mesh(buildBones(), stand)); }
  if (!o.far) { const prop = buildProp(); for (const p of ENGINES) { const q = new THREE.Mesh(prop, stand); q.position.fromArray(p.nozzle); q.position.z += 3; g.add(q); } const house = buildFortressPiece('house'), barrels = buildFortressPiece('barrels'); for (const p of TURRETS) for (const s of [house, barrels]) { const q = new THREE.Mesh(s, stand); q.position.fromArray(p.at); q.scale.setScalar(GUN); if (p.up < 0) q.rotation.z = Math.PI; g.add(q); } }
  return g;
}
