// Ground targets: a gun site, a missile site, a radar and fuel tanks, all invented, low-polygon and made in code.
// One instanced mesh for each kind, and one more for the part of it that moves: the gun's barrels and the missile
// site's launch boxes point at what they shoot, the radar's dish goes round. The fight (combat.js) says where
// they stand, how the ground slopes there, where they point and whether they are still standing; this file only
// draws them. Each stands on a slab tipped to the slope, with a deep footing, so nothing hangs in the air.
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
    part(o, 10, 1.6, 10, 0, 2, 0, SAND); part(o, 4.6, 1.8, 5.4, 0, 3.2, 0, OLIVE);          // (the mount; the barrels are in TOPS)
    part(o, 5, 3.4, 6, 6.5, 2.9, 6, OLIVE); part(o, 3, 2.2, 3, -6.5, 2.3, 6.5, SAND);
    return finish(o);
  },
  // two launch boxes raised on a carrier, a control cabin with an aerial
  missile() {
    const o = { pos: [], col: [] };
    slab(o, 22, 22);
    part(o, 6, 2.4, 9, 0, 2.4, 1, OLIVE);          // (the carrier; the launch boxes are in TOPS)
    part(o, 5, 3.6, 7, 7.5, 3, 6, SAND); part(o, 0.5, 7, 0.5, 7.5, 8.3, 6, DARK);
    return finish(o);
  },
  // a hut, a mast and a wide flat dish
  radar() {
    const o = { pos: [], col: [] };
    slab(o, 18, 18);
    part(o, 8, 5, 8, 0, 3.7, 0, SAND); part(o, 1.4, 7, 1.4, 0, 9.7, 0, DARK);          // (the hut and the mast; the dish is in TOPS)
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
// The part of a site that moves, modelled about its own pivot, pointing along -Z and level: the fight turns it
// (e.aimH, the way it points, like a heading) and raises it (e.aimV, radians up). PIVOT is where that pivot sits
// on the site, in the site's own metres.
export const PIVOT = { gun: [0, 5, 0], missile: [0, 4.4, 2], radar: [0, 16, 0] };
const TOPS = {
  // a gun house and its twin barrels
  gun() {
    const o = { pos: [], col: [] };
    part(o, 3.6, 2.2, 4.2, 0, 0, 0.6, OLIVE);
    part(o, 0.8, 0.8, 9, -1.1, 0.2, -5.5, DARK); part(o, 0.8, 0.8, 9, 1.1, 0.2, -5.5, DARK);
    return finish(o);
  },
  // two launch boxes with red covers on their mouths
  missile() {
    const o = { pos: [], col: [] };
    part(o, 2.3, 2.3, 13, -1.5, 1, -3.5, STEEL); part(o, 2.3, 2.3, 13, 1.5, 1, -3.5, STEEL);
    part(o, 2.4, 2.4, 0.7, -1.5, 1, -10.2, RED); part(o, 2.4, 2.4, 0.7, 1.5, 1, -10.2, RED);
    return finish(o);
  },
  // a wide flat dish
  radar() {
    const o = { pos: [], col: [] };
    part(o, 14, 8, 1, 0, 0, 0, WHITE); part(o, 12, 6, 0.6, 0, 0, 0.8, STEEL);
    return finish(o);
  },
};
// One site with its moving part in place, for a look at it outside the game (the lead's modelshot tool draws
// whatever this gives): buildSitePreview('gun', 0.7, 0.5) is a gun site with its barrels turned and raised.
export function buildSitePreview(kind = 'gun', aimH = 0.7, aimV = 0.5) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.05 }), group = new THREE.Group();
  const base = new THREE.Mesh((SHAPES[kind] ?? SHAPES.gun)(), mat);
  base.name = 'base'; group.add(base);
  if (TOPS[kind]) {
    const top = new THREE.Mesh(TOPS[kind](), mat);
    top.name = 'moving'; top.position.fromArray(PIVOT[kind]); top.rotation.set(aimV, aimH, 0, 'YXZ');
    group.add(top);
  }
  return group;
}
// How many triangles each shape has, its moving part counted in (for the notes and the tests).
export function siteTriangles() {
  const out = {};
  for (const k in SHAPES) { const g = SHAPES[k](), t = TOPS[k]?.(); out[k] = (g.attributes.position.count + (t ? t.attributes.position.count : 0)) / 3; g.dispose(); t?.dispose(); }
  return out;
}

const _e = new THREE.Euler(0, 0, 0, 'YXZ'), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _m = new THREE.Matrix4(), _s = new THREE.Vector3();
const _q2 = new THREE.Quaternion(), _n = new THREE.Vector3(), _v = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const _tip = new THREE.Quaternion(), _d = new THREE.Vector3();

export class Outposts {
  constructor(far) {
    const mat = withFar(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.05 }), far);
    this.mesh = {}; this.top = {};
    const many = shape => {
      const m = new THREE.InstancedMesh(shape, mat, MAX_SITES);
      // one colour a site, there from the start so the shader is built for it: a wreck is burnt black
      m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX_SITES * 3).fill(1), 3);
      m.instanceColor.setUsage(THREE.DynamicDrawUsage); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.count = 0; m.frustumCulled = false; m.visible = false;
      return m;
    };
    for (const kind in SHAPES) this.mesh[kind] = many(SHAPES[kind]());
    for (const kind in TOPS) this.top[kind] = many(TOPS[kind]());
    this.all = [...Object.values(this.mesh), ...Object.values(this.top)];
  }
  get meshes() { return this.all; }
  begin() { for (const m of this.all) m.count = 0; }
  // One site for this frame. e: { kind, pos, base (the ground it stands on), heading, alive }, and if the fight
  // gives them: tiltX, tiltZ (the x and z of the ground's upward normal there: the slab is tipped to match), aimH
  // and aimV (where its moving part points: a heading, and radians up).
  add(e) {
    const m = this.mesh[e.kind];
    if (!m || m.count >= MAX_SITES) return;
    const i = m.count++, c = m.instanceColor.array, t = e.alive ? 1 : 0.12, nx = e.tiltX || 0, nz = e.tiltZ || 0;
    c[i * 3] = t; c[i * 3 + 1] = t; c[i * 3 + 2] = t; if (e.tint && e.alive) c.set(e.tint, i * 3);          // (FOES: tint, a coat over its paint, [r, g, b]: white in the snow)
    const tipped = !!(nx || nz);
    _q.setFromEuler(_e.set(0, e.heading, 0));
    if (tipped) _q.premultiply(_tip.setFromUnitVectors(UP, _n.set(nx, Math.sqrt(Math.max(0.01, 1 - nx * nx - nz * nz)), nz).normalize()));
    // (what is left of a wrecked site is knocked half flat, and its gun, launcher or dish is gone)
    m.setMatrixAt(i, _m.compose(_p.set(e.pos.x, e.base, e.pos.z), _q, _s.set(SITE_SCALE, e.alive ? SITE_SCALE : SITE_SCALE * 0.45, SITE_SCALE)));
    const top = this.top[e.kind];
    if (!top || !e.alive || top.count >= MAX_SITES) return;
    const P = PIVOT[e.kind];
    _v.set(P[0], P[1], P[2]).multiplyScalar(SITE_SCALE).applyQuaternion(_q).add(_p);
    // Its moving part turns on the slab and is tipped with it: the mount goes round the slab's own upright, not the
    // world's. Where the fight says the barrels point (in the world) is worked back into the slab's frame, so on a
    // slope they still point at the jet, and never down into the slab. A radar's dish just goes round on its mast.
    let h = e.aimH ?? e.heading, v = e.aimV || 0;
    if (tipped && e.kind !== 'radar') {
      const c = Math.cos(v);
      _d.set(-Math.sin(h) * c, Math.sin(v), -Math.cos(h) * c).applyQuaternion(_q2.copy(_tip).invert());
      h = Math.atan2(-_d.x, -_d.z); v = Math.max(0.04, Math.asin(Math.min(1, Math.max(-1, _d.y))));
    }
    _q2.setFromEuler(_e.set(v, h, 0));
    if (tipped) _q2.premultiply(_tip);
    top.setMatrixAt(top.count++, _m.compose(_v, _q2, _s.setScalar(SITE_SCALE)));
  }
  finish() {
    // (in the picture, empty, for the first few frames: the shader is built on the title screen, not at the first site)
    const warm = (this.laid = (this.laid ?? 0) + 1) < 6;
    for (const m of this.all) { m.visible = warm || m.count > 0; if (m.count) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }
  }
}
