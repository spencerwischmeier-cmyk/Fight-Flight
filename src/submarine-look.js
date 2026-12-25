// How the Hollowtide is drawn: the Nightwharf's own material (told it is at sea, and wet), so no new shader for the boat; its
// guns, doors and the missiles in its wells as instanced pieces; the cruiser's kind of wake; and a dark shape on the water
// when it is under it. Seven draw calls at most near by, three from far off, two when it is under.
import * as THREE from 'three';
import { withFar } from './effects.js';
import { fortressMaterial, PART_SLOTS } from './fortress-look.js';
import { wakeMesh } from './cruiser-look.js';
import { buildEnemyShape } from './enemy-shapes.js';
import { PARTS, DOOR0, WELLS, WELL, SUB_LONG, buildSubHull, buildSubPiece, buildShade } from './submarine-shape.js';

const GUNS = PARTS.filter(p => p.kind === 'turret');
const _e = new THREE.Euler(0, 0, 0, 'YXZ'), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _p = new THREE.Vector3(), _m = new THREE.Matrix4(), _one = new THREE.Vector3(1, 1, 1), _flat = new THREE.Vector3(1, 0.5, 1), _v = new THREE.Vector3();

// Thin things seen through: its shape under the water, and a helicopter's rotor (src/foe-moving.js). One material for both.
let veil = null;
export function veilMesh(geometry, n, far) {
  veil ??= withFar(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }), far);
  const m = new THREE.InstancedMesh(geometry, veil, n); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3);
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor.setUsage(THREE.DynamicDrawUsage); m.count = 0; m.visible = false; m.frustumCulled = false; m.renderOrder = 2;
  return m;
}

export class SubMeshes {
  constructor(far, many, foam) {
    this.life = { value: new Float32Array(PART_SLOTS).fill(1) }; this.lights = { value: 1 };
    this.mat = fortressMaterial(far, this.life, this.lights, 1);
    const speck = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['color', 3], ['aTag', 2]]) speck.setAttribute(k, new THREE.BufferAttribute(new Float32Array(3 * n), n));
    const one = () => { const m = new THREE.Mesh(speck, this.mat); m.visible = false; m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; m.frustumCulled = false; return m; };
    this.whole = one(); this.fore = one(); this.aft = one(); this.simple = one();
    this.gun = many(speck, 2); this.leaf = many(speck, 6); this.bird = many(speck, 3); this.pieces = [this.gun, this.leaf, this.bird];
    this.shade = veilMesh(buildShade(), 1, far);          // (its real shape from the start: four colours a corner is a shader of its own, built on the title screen)
     this.wake = wakeMesh(foam);
    this.all = [this.whole, this.fore, this.aft, this.simple, ...this.pieces, this.shade, ...(this.wake ? [this.wake] : [])]; this.built = false;
  }
  *ahead() {
    if (this.built) return;
    const g = buildSubHull(), half = (from, n) => { const h = new THREE.BufferGeometry(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]); h.setIndex(g.index); h.setDrawRange(from, n); h.boundingSphere = g.boundingSphere; return h; };
    this.whole.geometry = g; this.fore.geometry = half(0, g.cut); this.aft.geometry = half(g.cut, g.index.count - g.cut);          // (three meshes, one shape in memory)
    yield; this.simple.geometry = buildSubHull(true); this.gun.geometry = buildSubPiece('gun'); this.leaf.geometry = buildSubPiece('leaf');
    this.bird.geometry = buildEnemyShape('winged'); this.built = true;
  }
  build() { for (const _ of this.ahead()) void _; }
  hide() { for (const m of this.all) { m.visible = false; if (m.isInstancedMesh) m.count = 0; } }
  _put(mesh, body, at, quat, scale, shade) {
    _m.compose(at, quat, scale).premultiply(body);
    if (_v.setFromMatrixPosition(_m).y < 1.2) return;          // (under: the sea is painted, and would not hide it)
    const i = mesh.count++, c = mesh.instanceColor.array; c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = shade; mesh.setMatrixAt(i, _m);
  }
  // s: { near, broken, sunk (nothing of it above the water), aim, open (0 to 1), birds: [how far each is raised, or -1: gone], wet (0 to 1) }
  draw(halves, s) {
    const L = this.life.value; this.mat.roughness = 0.52 - 0.3 * s.wet; this.mat.metalness = 0.2 + 0.2 * s.wet;
    this.whole.visible = !s.sunk && s.near && !s.broken; this.fore.visible = this.aft.visible = !s.sunk && s.broken; this.simple.visible = !s.sunk && !s.near && !s.broken;
    this.whole.matrixWorld.copy(halves[0]); this.simple.matrixWorld.copy(halves[0]); this.fore.matrixWorld.copy(halves[0]); this.aft.matrixWorld.copy(halves[1]);
    for (const m of this.pieces) m.count = 0;
    if (!s.sunk) {
      GUNS.forEach((p, i) => { const life = L[p.tag], live = life > 0.5, [h, v] = s.aim[i]; _p.fromArray(p.at); if (!live) _p.y -= 0.9; this._put(this.gun, halves[p.half], _p, _q.setFromEuler(_e.set(live ? Math.min(v, 1.2) : -0.14, h, live ? 0 : 0.14)), live ? _one : _flat, live ? 1 + (life - 1) * 1.6 : 0.12); });
      if (s.near) WELLS.forEach((z, i) => {
        const life = L[DOOR0 + i + 1], live = life > 0.5, open = live ? s.open : 1;
        for (const side of [-1, 1]) {
          // (a leaf lies from its hinge at the shoulder to the middle, and swings up and outward)
          _p.set(side * WELL.w, WELL.top + 0.25, z); _q.setFromEuler(_e.set(0, side > 0 ? Math.PI : 0, 0)).multiply(_q2.setFromEuler(_e.set(live ? 0 : 0.12, 0, open * (live ? 1.95 : 2.3))));
          this._put(this.leaf, halves[1], _p, _q, _one, live ? 1 + (life - 1) * 1.6 : 0.12);
        }
        if (live && s.open > 0.05 && s.birds[i] >= 0) { const a = s.birds[i] * 0.95; _p.set(0, 7.2 + Math.sin(a) * 6, z + 0.6 + (1 - Math.cos(a)) * 5); this._put(this.bird, halves[1], _p, _q.setFromEuler(_e.set(a, 0, 0)), _one, 1); }
      });
    }
    for (const m of this.pieces) { m.visible = m.count > 0; if (m.count) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }
  }
  // the dark shape on the water: how plain (0 to 1). (Its strength is in its corners; fainter is done by making it narrower.)
  dark(x, z, heading, k) {
    const m = this.shade; m.visible = k > 0.03; m.count = m.visible ? 1 : 0; if (!m.visible) return;
    m.setMatrixAt(0, _m.compose(_p.set(x, 0.9, z), _q.setFromEuler(_e.set(0, heading, 0)), _v.set(0.35 + 0.75 * k, 1, 0.75 + 0.3 * k))); m.instanceMatrix.needsUpdate = true;
  }
  // its wake on the water, or, under it, the pale trail its bubbles leave
  foam(x, z, heading, speed, under) {
    const w = this.wake; if (!w) return;
    w.visible = speed > 1; if (!w.visible) return;
    const f = Math.min(1, speed / 12), back = under ? -SUB_LONG * 0.35 : SUB_LONG * 0.47;
    w.matrixWorld.compose(_p.set(x - Math.sin(heading) * back, 1.1, z - Math.cos(heading) * back), _q.setFromEuler(_e.set(0, heading, 0)), under ? _v.set(0.2, 1, 620) : _v.set(0.35 + 0.3 * f, 1, (SUB_LONG + 420) * (0.3 + 0.7 * f)));
  }
}
