// How the Ironwake is drawn: the Nightwharf's own material (src/fortress-look.js, told it is at sea), so no new shader;
// a hull near and far, and turrets, barrels, dish and hatch as instanced pieces. Six draw calls at most near by with
// its wake, two from far off.
import * as THREE from 'three';
import { fortressMaterial, PART_SLOTS } from './fortress-look.js';
import { beamMesh, layBeam } from './hideout-look.js';
import { PARTS, CORE, LONG, cruiserSteps, buildCruiserHull, buildCruiserPiece } from './cruiser-shape.js';

const TURRETS = PARTS.filter(p => p.kind === 'turret'), RADAR = PARTS.find(p => p.kind === 'radar');
const _e = new THREE.Euler(0, 0, 0, 'YXZ'), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _p = new THREE.Vector3(), _m = new THREE.Matrix4(), _one = new THREE.Vector3(1, 1, 1), _flat = new THREE.Vector3(1, 0.5, 1), _v = new THREE.Vector3();

// A great ship's wake (the submarine's too): foam is the material the fleet's wakes are drawn with
export function wakeMesh(foam) {
  if (!foam) return null;
  // the wake: a long patch of foam that spreads astern, and one either side of the bow
  // (in twelve rows of four: one wide patch of two triangles bends the pattern on it, and one arm of the wake is lost)
  const g = new THREE.BufferGeometry(), pos = [], uv = [], idx = [];
  for (const [w0, w1, far0, from, rows] of [[10, 74, 1, 0.12, 12], [14, 36, 0.24, 0.05, 3]]) {
    const o = pos.length / 3;
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= 4; i++) { const t = j / rows, u = i / 2 - 1; pos.push(u * (w0 + (w1 - w0) * t), from < 0.1 ? 0.05 : 0, t * far0); uv.push(u, from + (1 - from) * t); }
    for (let j = 0; j < rows; j++) for (let i = 0; i < 4; i++) { const a = o + j * 5 + i; idx.push(a, a + 1, a + 5, a + 5, a + 1, a + 6); }
  }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2)); g.setIndex(idx);
  const w = new THREE.Mesh(g, foam);
  w.visible = false; w.frustumCulled = false; w.renderOrder = 3; w.matrixAutoUpdate = false; w.matrixWorldAutoUpdate = false;
  return w;
}

export class CruiserMeshes {
  // foam: the material the fleet's wakes are drawn with (src/ships.js)
  constructor(far, many, foam) {
    this.life = { value: new Float32Array(PART_SLOTS).fill(1) }; this.lights = { value: 1 };
    this.mat = fortressMaterial(far, this.life, this.lights, 1);
    // (the shapes are built when it is first wanted: ahead())
    const speck = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['color', 3], ['aTag', 2]]) speck.setAttribute(k, new THREE.BufferAttribute(new Float32Array(3 * n), n));
    const one = mat => { const m = new THREE.Mesh(speck, mat); m.visible = false; m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; return m; };
    this.hull = one(this.mat); this.simple = one(this.mat);
    this.house = many(speck, 3); this.barrels = many(speck, 3); this.dish = many(speck, 1); this.leaf = many(speck, 2); this.pieces = [this.house, this.barrels, this.dish, this.leaf];
    this.wake = wakeMesh(foam);
    this.beams = beamMesh(far, 2);
    this.all = [this.hull, this.simple, ...this.pieces, this.beams, ...(this.wake ? [this.wake] : [])]; this.built = false;
  }
  *ahead() {
    if (this.built) return;
    this.hull.geometry = yield* cruiserSteps(); yield; this.simple.geometry = buildCruiserHull(true);
    for (const k of ['house', 'barrels', 'dish', 'leaf']) this[k].geometry = buildCruiserPiece(k);
    this.built = true;
  }
  build() { for (const _ of this.ahead()) void _; }
  hide(warm = false) { for (const m of this.all) { m.visible = false; if (m.isInstancedMesh) m.count = 0; } void warm; }          // (its shader is the Nightwharf's, which is ready from the title on)
  _put(mesh, body, at, quat, scale, shade) {
    _m.compose(at, quat, scale).premultiply(body);
    if (_v.setFromMatrixPosition(_m).y < 2) return;          // (gone under: the sea is painted, and would not hide it)
    const i = mesh.count++, c = mesh.instanceColor.array; c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = shade; mesh.setMatrixAt(i, _m);
  }
  // state: { near, aim, dish, open, speed (m/s, for the wake) }
  draw(halves, state) {
    const L = this.life.value, body = halves[0];
    this.hull.visible = state.near; this.simple.visible = !state.near; (state.near ? this.hull : this.simple).matrixWorld.copy(body);
    for (const m of this.pieces) m.count = 0;
    // (turrets are drawn from far off too: without them it is a barge)
    TURRETS.forEach((p, i) => {
      const life = L[p.tag], live = life > 0.5, s = live ? 1 + (life - 1) * 1.6 : 0.12, [h, v] = state.aim[i];
      _p.fromArray(p.at); this._put(this.house, body, _p, _q.setFromEuler(_e.set(0, h, live ? 0 : 0.1)), live ? _one : _flat, s);
      _p.y += live ? 0.4 : -0.8; this._put(this.barrels, body, _p, _q2.setFromEuler(_e.set(live ? Math.min(v, 0.9) : -0.12, h, 0)), _one, s);
    });
    if (state.near) {
      const r = RADAR, dead = L[r.tag] < 0.5, c = PARTS[CORE];
      _p.fromArray(r.at); if (dead) _p.y -= 9; this._put(this.dish, body, _p, _q.setFromEuler(_e.set(dead ? 1.1 : 0, state.dish, dead ? 0.6 : 0)), _one, dead ? 0.12 : 1 + (L[r.tag] - 1) * 1.6);
      for (let s = 0; s < 2; s++) { _q.setFromEuler(_e.set(0, s * Math.PI, 0)).multiply(_q2.setFromEuler(_e.set(0, 0, state.open * 1.95))); _p.set(s ? 6 : -6, c.at[1] + 0.1, c.at[2]); this._put(this.leaf, body, _p, _q, _one, L[c.tag] < 0.5 ? 0.12 : 1); }
    }
    for (const m of this.pieces) { m.visible = m.count > 0; if (m.count) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }
  }
  // its searchlights' beams: at[i] a place in the world, lamps[i] where it looks (none: no beam, no draw call)
  search(at, lamps, lit) {
    const m = this.beams; m.count = 0; if (lit) for (let i = 0; i < lamps.length; i++) if (!lamps[i].out) layBeam(m, at[i].x, at[i].y, at[i].z, lamps[i].h, lamps[i].v);
    m.visible = m.count > 0; if (m.count) { m.instanceMatrix.needsUpdate = true; m.material.uniforms.uStrong.value = 0.7; }
  }
  // its wake on the water: from its bow, `long` metres of it
  foam(x, z, heading, speed) {
    const w = this.wake; if (!w) return;
    w.visible = speed > 1.5; if (!w.visible) return;
    const f = Math.min(1, speed / 16), back = LONG * 0.47;
    w.matrixWorld.compose(_p.set(x - Math.sin(heading) * back, 1.2, z - Math.cos(heading) * back), _q.setFromEuler(_e.set(0, heading, 0)), _v.set(0.55 + 0.45 * f, 1, (LONG + 900) * (0.35 + 0.65 * f)));
  }
}
