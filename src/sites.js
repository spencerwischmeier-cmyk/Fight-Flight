// Ground targets: a gun site, a missile site, a radar and fuel tanks, all invented, low-polygon and made in code.
// One instanced mesh for each kind. The fight (combat.js) says where they stand and whether they are still
// standing; this file only draws them. Each stands on a slab with a deep footing, so on a slope nothing hangs in
// the air.
import * as THREE from 'three';
import { withFar } from './effects.js';
import { part, finish } from './ships.js';
import { MAX_SITES } from './weapon-data.js';

export const SITE_SCALE = 1.5;          // drawn this much bigger than modelled, so they can be picked out from a jet

const PAD = [0.5, 0.48, 0.43], ROCK = [0.3, 0.28, 0.25], OLIVE = [0.27, 0.32, 0.2], SAND = [0.6, 0.52, 0.35], DARK = [0.09, 0.1, 0.11];
const STEEL = [0.5, 0.53, 0.56], WHITE = [0.82, 0.82, 0.78], RED = [0.62, 0.15, 0.1];

// An upright drum (a tank): r across, h tall, its middle at (x, y, z).
function drum(out, r, h, x, y, z, col, sides = 8) {
  const g = new THREE.CylinderGeometry(r, r, h, sides, 1).toNonIndexed(), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { out.pos.push(p.getX(i) + x, p.getY(i) + y, p.getZ(i) + z); out.col.push(col[0], col[1], col[2]); }
  g.dispose();
}
// Tip everything added since `from` back about a line across the site at height py, distance pz (to raise a barrel).
function tilt(o, from, a, py, pz) {
  const c = Math.cos(a), s = Math.sin(a);
  for (let i = from; i < o.pos.length; i += 3) { const y = o.pos[i + 1] - py, z = o.pos[i + 2] - pz; o.pos[i + 1] = py + y * c - z * s; o.pos[i + 2] = pz + y * s + z * c; }
}
function slab(o, w, l) { part(o, w, 1.2, l, 0, 0.6, 0, PAD); part(o, w * 0.86, 14, l * 0.86, 0, -7, 0, ROCK); }

const SHAPES = {
  // twin barrels in a ring of sandbags, with an ammunition hut
  gun() {
    const o = { pos: [], col: [] };
    slab(o, 20, 20);
    part(o, 10, 1.6, 10, 0, 2, 0, SAND); part(o, 4.6, 3, 5.4, 0, 3.8, 0, OLIVE);
    const from = o.pos.length;
    part(o, 0.8, 0.8, 9, -1.1, 5, -5, DARK); part(o, 0.8, 0.8, 9, 1.1, 5, -5, DARK);
    tilt(o, from, 0.55, 5, -1);
    part(o, 5, 3.4, 6, 6.5, 2.9, 6, OLIVE); part(o, 3, 2.2, 3, -6.5, 2.3, 6.5, SAND);
    return finish(o);
  },
  // two launch boxes raised on a carrier, a control cabin with an aerial
  missile() {
    const o = { pos: [], col: [] };
    slab(o, 22, 22);
    part(o, 6, 2.4, 9, 0, 2.4, 1, OLIVE);
    const from = o.pos.length;
    part(o, 2.3, 2.3, 13, -1.5, 5.3, -1, STEEL); part(o, 2.3, 2.3, 13, 1.5, 5.3, -1, STEEL);
    part(o, 2.4, 2.4, 0.7, -1.5, 5.3, -7.7, RED); part(o, 2.4, 2.4, 0.7, 1.5, 5.3, -7.7, RED);
    tilt(o, from, 0.5, 4.2, 3);
    part(o, 5, 3.6, 7, 7.5, 3, 6, SAND); part(o, 0.5, 7, 0.5, 7.5, 8.3, 6, DARK);
    return finish(o);
  },
  // a hut, a mast and a wide flat dish
  radar() {
    const o = { pos: [], col: [] };
    slab(o, 18, 18);
    part(o, 8, 5, 8, 0, 3.7, 0, SAND); part(o, 1.4, 7, 1.4, 0, 9.7, 0, DARK);
    const from = o.pos.length;
    part(o, 14, 8, 1, 0, 16, 0, WHITE); part(o, 12, 6, 0.6, 0, 16, 0.8, STEEL);
    tilt(o, from, 0.3, 16, 0);
    part(o, 4, 2.6, 5, -6, 2.5, 5.5, OLIVE);
    return finish(o);
  },
  // three tanks, their pipes and a pump house
  fuel() {
    const o = { pos: [], col: [] };
    slab(o, 30, 24);
    drum(o, 5.5, 9, -8.5, 5.7, -3, WHITE); drum(o, 5.5, 9, 3.5, 5.7, -3, WHITE); drum(o, 4, 7, -2.5, 4.7, 6.5, STEEL);
    drum(o, 5.7, 0.9, -8.5, 10.4, -3, RED); drum(o, 5.7, 0.9, 3.5, 10.4, -3, RED);
    part(o, 14, 0.8, 0.8, -2.5, 2, -3, DARK); part(o, 4, 3, 4, 11, 2.7, 7.5, SAND);
    return finish(o);
  },
};
// How many triangles each shape has (for the notes and the tests).
export function siteTriangles() { const out = {}; for (const k in SHAPES) { const g = SHAPES[k](); out[k] = g.attributes.position.count / 3; g.dispose(); } return out; }

const _e = new THREE.Euler(0, 0, 0, 'YXZ'), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _m = new THREE.Matrix4(), _s = new THREE.Vector3();

export class Outposts {
  constructor(far) {
    const mat = withFar(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.05 }), far);
    this.mesh = {};
    for (const kind in SHAPES) {
      const m = new THREE.InstancedMesh(SHAPES[kind](), mat, MAX_SITES);
      // one colour a site, there from the start so the shader is built for it: a wreck is burnt black
      m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX_SITES * 3).fill(1), 3);
      m.instanceColor.setUsage(THREE.DynamicDrawUsage); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.count = 0; m.frustumCulled = false; m.visible = false;
      this.mesh[kind] = m;
    }
  }
  get meshes() { return Object.values(this.mesh); }
  begin() { for (const k in this.mesh) this.mesh[k].count = 0; }
  // One site for this frame. e: { kind, pos, base (the ground it stands on), heading, alive }.
  add(e) {
    const m = this.mesh[e.kind];
    if (!m || m.count >= MAX_SITES) return;
    const i = m.count++, c = m.instanceColor.array, t = e.alive ? 1 : 0.12;
    c[i * 3] = t; c[i * 3 + 1] = t; c[i * 3 + 2] = t;
    _e.set(0, e.heading, 0);
    // (what is left of a wrecked site is knocked half flat)
    m.setMatrixAt(i, _m.compose(_p.set(e.pos.x, e.base, e.pos.z), _q.setFromEuler(_e), _s.set(SITE_SCALE, e.alive ? SITE_SCALE : SITE_SCALE * 0.45, SITE_SCALE)));
  }
  finish() {
    for (const k in this.mesh) { const m = this.mesh[k]; m.visible = m.count > 0; if (m.count) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }
  }
}
