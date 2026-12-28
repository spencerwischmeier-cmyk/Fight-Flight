// A friend seen close up. The fight draws a friendly aircraft from its far-off shape, some six hundred triangles in one
// plain paint; inside MID metres of the camera this file's middle version stands in for it: made from the aircraft's own
// full shape, thinned to at most 2,500 triangles, in two tones with glass, bare pipes, seams, a wing badge and an amber
// fin tip, and with control surfaces that answer its flying. Still one instanced mesh an aircraft kind: the surfaces are
// turned in the vertex shader about hinges carried by their own corners, so nothing more is drawn for them.
//
// The thinning is done here, on the device, a millisecond and a half a frame (about a second for one aircraft; the far
// shape is drawn meanwhile), so it can never fall behind when an aircraft's shape is changed.
import * as THREE from 'three';
import { withFar } from './effects.js';
import { FAR_SOOT_PARS, FAR_SOOT, scarOf, sootOf } from './jet-hurt.js';
import { buildAircraft, carried, cruisePose } from './aircraft/index.js';
import { game } from './game.js';
import { friendCoat } from './paint-coats.js';
import { EYE_AT, PAINT_PARS, PAINT_COLOR, PAINT_NORMAL, paintUniforms, STRIP } from './foe-paint.js';
import { buildEnemyShape, enemyAnchors, GLASS } from './enemy-shapes.js';
import { COAT_PARS, COAT_LAY } from './foe-coats.js';
import { castersOfCraft, shadeUniforms, SHADE_VERT, SHADE_PARS, SHADE_LIT } from './foe-shade.js';

export const MID = 400, MID_MOST = 2500;
const ASK = 1200;                      // the middle version of a kind is begun once one of it is this near (m)

// ---------------------------------------------------------------- thinning a mesh
// Collapses the edges that matter least, by how far each would move the surface (the sum of squared distances to the
// planes that met there), pass after pass with a rising limit, until `target` triangles are left. pos: [x, y, z, ...] of
// corners already welded; tri: [a, b, c, ...]; mat: each triangle's material (an edge between two materials, or an open
// one, is held in place). A generator: it stops for breath every few hundred triangles. Gives { pos, tri, mat }.
export function* thin(pos, tri, mat, target) {
  const nv = pos.length / 3, p = Float64Array.from(pos), Q = new Float64Array(nv * 10);
  let T = Int32Array.from(tri), M = Int32Array.from(mat), nt = T.length / 3, live = nt, dead = new Uint8Array(nt), dirty = new Uint8Array(nt), err = new Float64Array(nt * 3), N = new Float64Array(nt * 3);
  let start = new Int32Array(nv + 1), refs = new Int32Array(nt * 3), extra = new Map();
  const plane = (v, a, b, c, d, w) => { const q = v * 10; Q[q] += w * a * a; Q[q + 1] += w * a * b; Q[q + 2] += w * a * c; Q[q + 3] += w * a * d; Q[q + 4] += w * b * b; Q[q + 5] += w * b * c; Q[q + 6] += w * b * d; Q[q + 7] += w * c * c; Q[q + 8] += w * c * d; Q[q + 9] += w * d * d; };
  const cost = (i, j, x, y, z) => { const a = i * 10, b = j * 10, q = k => Q[a + k] + Q[b + k]; return q(0) * x * x + 2 * q(1) * x * y + 2 * q(2) * x * z + 2 * q(3) * x + q(4) * y * y + 2 * q(5) * y * z + 2 * q(6) * y + q(7) * z * z + 2 * q(8) * z + q(9); };
  const best = [0, 0, 0];
  const edge = (i, j) => {          // the cheapest of the two ends and the middle
    let e = Infinity;
    for (const t of [0.5, 0, 1]) { const x = p[i * 3] + (p[j * 3] - p[i * 3]) * t, y = p[i * 3 + 1] + (p[j * 3 + 1] - p[i * 3 + 1]) * t, z = p[i * 3 + 2] + (p[j * 3 + 2] - p[i * 3 + 2]) * t, c = Math.abs(cost(i, j, x, y, z)); if (c < e) { e = c; best[0] = x; best[1] = y; best[2] = z; } }
    return e;
  };
  const normal = (a, b, c, out) => { const ux = p[b * 3] - p[a * 3], uy = p[b * 3 + 1] - p[a * 3 + 1], uz = p[b * 3 + 2] - p[a * 3 + 2], vx = p[c * 3] - p[a * 3], vy = p[c * 3 + 1] - p[a * 3 + 1], vz = p[c * 3 + 2] - p[a * 3 + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z) || 1e-12; out[0] = x / l; out[1] = y / l; out[2] = z / l; return l / 2; };
  const n = [0, 0, 0];
  const score = t => { const a = T[t * 3], b = T[t * 3 + 1], c = T[t * 3 + 2]; err[t * 3] = edge(a, b); err[t * 3 + 1] = edge(b, c); err[t * 3 + 2] = edge(c, a); };
  // planes of the faces, then upright planes along open edges and edges between materials
  const seen = new Map();
  for (let t = 0; t < nt; t++) {
    const w = normal(T[t * 3], T[t * 3 + 1], T[t * 3 + 2], n); N.set(n, t * 3);
    const d = -(n[0] * p[T[t * 3] * 3] + n[1] * p[T[t * 3] * 3 + 1] + n[2] * p[T[t * 3] * 3 + 2]);
    for (let k = 0; k < 3; k++) { plane(T[t * 3 + k], n[0], n[1], n[2], d, w + 0.002); const a = T[t * 3 + k], b = T[t * 3 + (k + 1) % 3], key = a < b ? a * nv + b : b * nv + a, was = seen.get(key); seen.set(key, was === undefined ? t : was < 0 || M[was] === M[t] ? -1 : was); }
    if (t % 900 === 899) yield;
  }
  yield;
  let edges = 0;
  for (const [key, t] of seen) {
    if (t < 0) continue;
    const a = Math.floor(key / nv), b = key % nv, ex = p[b * 3] - p[a * 3], ey = p[b * 3 + 1] - p[a * 3 + 1], ez = p[b * 3 + 2] - p[a * 3 + 2], nx = N[t * 3], ny = N[t * 3 + 1], nz = N[t * 3 + 2];
    const x = ey * nz - ez * ny, y = ez * nx - ex * nz, z = ex * ny - ey * nx, l = Math.hypot(x, y, z); if (l < 1e-9) continue;
    const d = -(x * p[a * 3] + y * p[a * 3 + 1] + z * p[a * 3 + 2]) / l, w = (ex * ex + ey * ey + ez * ez) * 6;
    plane(a, x / l, y / l, z / l, d, w); plane(b, x / l, y / l, z / l, d, w);
    if (++edges % 1500 === 0) yield;
  }
  for (let t = 0; t < nt; t++) { score(t); if (t % 700 === 699) yield; }
  const around = v => { const o = []; for (let k = start[v]; k < start[v + 1]; k++) if (!dead[refs[k]]) o.push(refs[k]); const x = extra.get(v); if (x) for (const t of x) if (!dead[t] && !o.includes(t)) o.push(t); return o; };
  const pack = () => {
    let k = 0;
    for (let t = 0; t < nt; t++) if (!dead[t]) { if (k !== t) { for (let j = 0; j < 3; j++) { T[k * 3 + j] = T[t * 3 + j]; err[k * 3 + j] = err[t * 3 + j]; N[k * 3 + j] = N[t * 3 + j]; } M[k] = M[t]; } k++; }
    nt = live = k; dead.fill(0); extra.clear(); start.fill(0);
    for (let i = 0; i < nt * 3; i++) start[T[i] + 1]++;
    for (let v = 0; v < nv; v++) start[v + 1] += start[v];
    const at = start.slice(); for (let i = 0; i < nt * 3; i++) refs[at[T[i]]++] = (i / 3) | 0;
  };
  // would moving v to `to` turn any face round it over (those that hold `other` go away)?
  const flips = (v, other, x, y, z, list) => {
    for (const t of list) {
      const s = T[t * 3] === v ? 0 : T[t * 3 + 1] === v ? 1 : 2, a = T[t * 3 + (s + 1) % 3], b = T[t * 3 + (s + 2) % 3];
      if (a === other || b === other) continue;
      let ax = p[a * 3] - x, ay = p[a * 3 + 1] - y, az = p[a * 3 + 2] - z, bx = p[b * 3] - x, by = p[b * 3 + 1] - y, bz = p[b * 3 + 2] - z;
      const la = Math.hypot(ax, ay, az) || 1e-9, lb = Math.hypot(bx, by, bz) || 1e-9; ax /= la; ay /= la; az /= la; bx /= lb; by /= lb; bz /= lb;
      if (Math.abs(ax * bx + ay * by + az * bz) > 0.999) return true;
      const cx = ay * bz - az * by, cy = az * bx - ax * bz, cz = ax * by - ay * bx, l = Math.hypot(cx, cy, cz) || 1e-9;
      if ((cx * N[t * 3] + cy * N[t * 3 + 1] + cz * N[t * 3 + 2]) / l < 0.25) return true;
    }
    return false;
  };
  for (let pass = 0, last = nt; pass < 120 && live > target; pass++) {
    if (pass % 4 === 0) { pack(); yield; if (pass > 60 && nt === last) break; last = nt; }
    dirty.fill(0);
    const limit = 1e-9 * Math.pow(pass + 3, 6);
    for (let t = 0; t < nt && live > target; t++) {
      if (t % 900 === 899) yield;
      if (dead[t] || dirty[t]) continue;
      for (let k = 0; k < 3; k++) {
        if (err[t * 3 + k] > limit) continue;
        const i = T[t * 3 + k], j = T[t * 3 + (k + 1) % 3];
        edge(i, j); const x = best[0], y = best[1], z = best[2], A = around(i), B = around(j);
        if (flips(i, j, x, y, z, A) || flips(j, i, x, y, z, B)) continue;
        p[i * 3] = x; p[i * 3 + 1] = y; p[i * 3 + 2] = z;
        for (let q = 0; q < 10; q++) Q[i * 10 + q] += Q[j * 10 + q];
        const keep = [];
        for (const list of [A, B]) for (const u of list) {
          if (dead[u]) continue;
          let hi = false, hj = false; for (let s = 0; s < 3; s++) { if (T[u * 3 + s] === i) hi = true; if (T[u * 3 + s] === j) { hj = true; } }
          if (hi && hj) { dead[u] = 1; live--; continue; }
          for (let s = 0; s < 3; s++) if (T[u * 3 + s] === j) T[u * 3 + s] = i;
          dirty[u] = 1; normal(T[u * 3], T[u * 3 + 1], T[u * 3 + 2], n); N.set(n, u * 3); score(u); if (!keep.includes(u)) keep.push(u);
        }
        extra.set(i, keep);
        break;
      }
    }
  }
  pack();
  return { pos: p, tri: T.subarray(0, nt * 3), mat: M.subarray(0, nt) };
}

// ---------------------------------------------------------------- one aircraft
// The friendly paint by material: [top, belly, how much it shines]
const PAINT = { skin: [[0.195, 0.228, 0.275], [0.33, 0.36, 0.39], 0], dark: [[0.09, 0.105, 0.13], [0.10, 0.115, 0.14], 0], canopy: [[0.05, 0.045, 0.03], [0.05, 0.045, 0.03], 1], frame: [[0.12, 0.15, 0.19], [0.12, 0.15, 0.19], 0.1], nozzles: [[0.15, 0.14, 0.13], [0.15, 0.14, 0.13], 0.5], bores: [[0.015, 0.015, 0.017], [0.015, 0.015, 0.017], 0], lights: [[0.6, 0.6, 0.6], [0.6, 0.6, 0.6], 0.6] };
const NAMES = Object.keys(PAINT), CREASE = Math.cos(38 * Math.PI / 180);
const WHEELS = new Set(['gear', 'squat', 'press', 'dip', 'spin', 'spinN']);
const onGear = (m, model) => { for (let k = m, hops = 0; k && !k.stays && hops < 6; k = k.parent ? model.moverByName[k.parent] : null, hops++) if (k.material === 'gear' || k.material === 'tyre' || (k.by.gear && Object.keys(k.by).every(n => WHEELS.has(n)))) return true; return false; };      // (not a foreplane that only leans a little with the wheels down)
const gain = g => (g == null ? 0 : typeof g === 'number' ? g : (g[0] + g[1]) / 2);

// Its middle version, as a generator that hands back the finished geometry.
export function* middle(model, most = MID_MOST) {
  const pos = [], tri = [], mat = [], own = [], seen = new Map(), groups = [null];
  const add = function* (geo, name, at, g) {
    const P = geo.attributes.position, I = geo.index, m = Math.max(0, NAMES.indexOf(name)) + g * 16, count = I ? I.count : P.count, ids = [];
    for (let k = 0; k < count; k++) {
      const v = I ? I.getX(k) : k, x = P.getX(v) + (at?.x ?? 0), y = P.getY(v) + (at?.y ?? 0), z = P.getZ(v) + (at?.z ?? 0), key = ((Math.round(x * 500) + 16384) * 32768 + Math.round(y * 500) + 16384) * 32768 * 32 + (Math.round(z * 500) + 16384) * 32 + g;
      let id = seen.get(key); if (id === undefined) { id = pos.length / 3; seen.set(key, id); pos.push(x, y, z); own.push(g); }
      ids.push(id);
      if (ids.length === 3) { if (ids[0] !== ids[1] && ids[1] !== ids[2] && ids[0] !== ids[2]) { tri.push(ids[0], ids[1], ids[2]); mat.push(m); } ids.length = 0; }
      if (k % 3000 === 2999) yield;
    }
  };
  // (the pilot and the seat are behind dark glass from here: left out, with the wheels and everything that folds)
  // (nor a ring that blades are smeared into; the blades themselves are dark like an aerial. A wing that swings as no swing-wing's does
  // is drawn where it is at a friend's usual speed, 260 metres a second)
  const kind = (name, m = model.materials?.[name]) => (PAINT[name] || !m ? name : m === 'blade' ? 'dark' : m), askew = cruisePose(model);
  for (const [name, geo] of Object.entries(model.parts)) if (name !== 'pilot' && name !== 'seat' && kind(name) !== 'blur') { yield* add(geo, kind(name), null, 0); yield; }
  for (const m of model.movers) {
    if (onGear(m, model)) continue;
    const drive = [gain(m.by.pitch), gain(m.by.roll), gain(m.by.yaw)];
    let g = 0; if (m.by.turn || drive.some(d => Math.abs(d) > 0.01)) { groups.push({ hinge: m.rest, axis: m.axis, drive, turn: gain(m.by.turn) }); g = groups.length - 1; }
    // (turned to where that puts it: its hinge and its corners, by its own hinge and those it rides)
    const { geo, at } = carried(model, m, askew);
    for (let k = g && m.parent ? model.moverByName[m.parent] : null; k; k = k.parent ? model.moverByName[k.parent] : null) if (Math.abs(askew[k.name]) > 1e-4) { const q = new THREE.Quaternion().setFromAxisAngle(k.axis, askew[k.name]), was = groups[g]; groups[g] = { ...was, hinge: was.hinge.clone().sub(k.rest).applyQuaternion(q).add(k.rest), axis: was.axis.clone().applyQuaternion(q) }; }
    yield* add(geo, m.material === 'blade' ? 'dark' : m.material, at, g);
  }
  yield;
  const S = yield* thin(pos, tri, mat, most), nt = S.mat.length, coat = friendCoat(model.id), own3 = [0, 0, 0];
  yield;
  // each corner's normal: the faces round it that lie within the crease angle of this one
  const N = new Float32Array(nt * 3), round = new Map(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let t = 0; t < nt; t++) {
    a.fromArray(S.pos, S.tri[t * 3] * 3); b.fromArray(S.pos, S.tri[t * 3 + 1] * 3).sub(a); c.fromArray(S.pos, S.tri[t * 3 + 2] * 3).sub(a); b.cross(c);
    b.toArray(N, t * 3);          // (as long as the face is big: big faces count for more)
    for (let k = 0; k < 3; k++) { const v = S.tri[t * 3 + k]; if (round.has(v)) round.get(v).push(t); else round.set(v, [t]); }
    if (t % 900 === 899) yield;
  }
  yield;
  const n = nt * 3, P = new Float32Array(n * 3), O = new Float32Array(n * 3), C = new Float32Array(n * 3), H = new Float32Array(n * 3), A = new Float32Array(n * 3), D = new Float32Array(n * 4);
  for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) {
    const i = t * 3 + k, v = S.tri[i], paint = PAINT[NAMES[S.mat[t] % 16]], g = groups[S.mat[t] >> 4];
    a.fromArray(N, t * 3); const la = a.length() || 1; b.set(0, 0, 0);
    for (const u of round.get(v)) { c.fromArray(N, u * 3); if ((S.mat[u] >> 4) === (S.mat[t] >> 4) && c.dot(a) >= CREASE * la * (c.length() || 1)) b.add(c); }
    b.normalize();
    for (let q = 0; q < 3; q++) P[i * 3 + q] = S.pos[v * 3 + q];
    b.toArray(O, i * 3);
    const f = Math.min(1, Math.max(0, (b.y + 0.3) / 0.55)); if (coat && paint === PAINT.skin) { coat.at(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], f, own3); for (let q = 0; q < 3; q++) C[i * 3 + q] = own3[q]; } else for (let q = 0; q < 3; q++) C[i * 3 + q] = paint[1][q] + (paint[0][q] - paint[1][q]) * f;          // (the coat of its kind: paint-coats.js)
    if (g) { g.hinge.toArray(H, i * 3); g.axis.toArray(A, i * 3); D[i * 4] = g.drive[0]; D[i * 4 + 1] = g.drive[1]; D[i * 4 + 2] = g.drive[2]; } else A[i * 3] = 1;
    D[i * 4 + 3] = g?.turn ? (g.turn > 0 ? 2 : 3) : paint[2];          // (a pusher's blades say which way they go in the place of their shine: they have none)
    if (i % 700 === 699) yield;          // (all its corners at once were a frame of 30 ms and more behind the briefing: SMOOTH)
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(O, 3)); geo.setAttribute('color', new THREE.BufferAttribute(C, 3));
  geo.setAttribute('aHinge', new THREE.BufferAttribute(H, 3)); geo.setAttribute('aAxis', new THREE.BufferAttribute(A, 3)); geo.setAttribute('aDrive', new THREE.BufferAttribute(D, 4));
  geo.computeBoundingSphere();
  return geo;
}

const ROUND = { value: 0 };          // how far round friends' blades are, radians: all of them alike
// The paint that goes on it. mark: the wing badge [x, z, half its size]; tip: above this height the fins are amber.
// head: where its pilot's head is (seen through the glass: src/foe-paint.js).
export function friendMaterial(far, mark, tip, scar = [0, 0, 1, 99], head = null, noise = null, casters = null, span = null) {
  const mat = withFar(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.54, metalness: 0.15 }), far), first = mat.onBeforeCompile;
  mat.onBeforeCompile = sh => {
    first(sh);
    Object.assign(sh.uniforms, paintUniforms('', noise), shadeUniforms(casters)); sh.uniforms.uSunTo = far?.uSunTo ?? { value: new THREE.Vector3(0, 1, 0) }; sh.uniforms.uCamoA.value.set(0.2, 0, 0, 1 / 8); sh.uniforms.uSeat.value.set(head?.two ?? 0, head?.y ?? 0, head?.z ?? 0, head ? head.y - 0.36 : -99);
    sh.uniforms.uStrips = far?.uStrips ?? { value: 0 }; sh.uniforms.uRound = ROUND; sh.uniforms.uSpan = { value: new THREE.Vector4(...(span ?? [6, -10, 8.5, 2.4])) }; sh.uniforms.uMark = { value: new THREE.Vector4(mark[0], mark[1], mark[2], tip) }; sh.uniforms.uScar = { value: new THREE.Vector4(...scar) };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec3 aHinge; attribute vec3 aAxis; attribute vec4 aDrive; attribute vec4 aStick; attribute vec4 aCoat; attribute vec3 aCoatNose; flat varying vec4 vCoat; flat varying vec3 vCoatNose; uniform float uRound; uniform vec4 uSpan; uniform vec3 uSunTo; varying vec3 vSunTo;
        varying vec4 vBody; varying vec3 vSide; varying vec3 vPaint; varying float vFoe; varying float vSooty; varying vec4 vSkin; varying vec2 vNook; varying vec3 vEye;
        vec3 aboutAxis(vec3 v, vec3 k, float a) { float c = cos(a), s = sin(a); return v * c + cross(k, v) * s + k * dot(k, v) * (1.0 - c); }`)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n float blade = step(1.5, aDrive.w), turned = dot(aDrive.xyz, aStick.xyz) + blade * (5.0 - 2.0 * aDrive.w) * uRound; vBody = vec4(position, aDrive.w * (1.0 - blade)); vFoe = step(2.0, aStick.w); vSooty = aStick.w - 4.0 * vFoe; vCoat = aCoat; vCoatNose = aCoatNose; vSide = objectNormal; vPaint = color.rgb; vSkin = vec4(0.0, 0.0, 1.0, 3.0); vNook = vec2(1.0, 0.0); \n' + EYE_AT + SHADE_VERT + '\n objectNormal = aboutAxis(objectNormal, aAxis, turned);')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed = aHinge + aboutAxis(transformed - aHinge, aAxis, turned);\n { float out1 = max(0.0, abs(transformed.x) / uSpan.x - 0.34) * 1.515; transformed.y += out1 * out1 * uSpan.x * 0.045 * clamp(aStick.x, -0.3, 1.0); }');      // (JETS, round 22: his wings bend with his pull, as the player's do: jet-flex.js)
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec4 vBody; varying vec3 vSide; varying vec3 vPaint; varying float vFoe; varying float vSooty; uniform vec4 uMark; float glassy = 0.0, bare = 0.0, sootAt = 0.0; const float vHeat = 0.0;' + PAINT_PARS + FAR_SOOT_PARS + SHADE_PARS + COAT_PARS + STRIP)
      .replace('#include <color_fragment>', `#include <color_fragment>
        glassy = step(0.75, vBody.w); bare = step(0.3, vBody.w) * (1.0 - glassy);
        {
          float px = max(length(dFdx(vBody.xyz)), length(dFdy(vBody.xyz)));
          if (px < 0.5 && dot(vSide, vSunTo) > 0.0) sunlit = 1.0 - shaded(vBody.xyz, vSunTo, px);
          vec3 coat0 = diffuseColor.rgb;
          ${PAINT_COLOR}
          ${COAT_LAY}
        }
        if (vBody.w < 0.05) {
          // a badge on each wing (an amber ring round a pale ember) and amber fin tips
          float px = max(length(dFdx(vBody.xyz)), length(dFdy(vBody.xyz)));
          vec2 m = (vec2(abs(vBody.x), vBody.z) - uMark.xy) / uMark.z; float r = length(m), e = abs(m.x) * 1.5 + abs(m.y + 0.06), s = px / uMark.z;
          float ring = smoothstep(0.76 - s, 0.76 + s, r) * (1.0 - smoothstep(1.0 - s, 1.0 + s, r)), heart = 1.0 - smoothstep(0.52 - s, 0.52 + s, e);
          float up = step(0.6, vSide.y) * (1.0 - vFoe); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.78, 0.34, 0.06), ring * up); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.75, 0.72, 0.62), heart * up);
          if (abs(vSide.x) > 0.4 && vFoe < 0.5) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.72, 0.29, 0.05), smoothstep(uMark.w - 0.02, uMark.w + 0.02, vBody.y));
          if (uStrips > 0.0 && abs(vSide.x) > 0.55) {      // (strip lamps after sunset: across the fins, and on the flanks behind the nose)
            float len1 = uSpan.z - uSpan.y, z1 = vBody.z - uSpan.y, on = stripLamp(uMark.w - vBody.y - 0.34, min(z1 - 0.84 * len1, 0.955 * len1 - z1), 0.11, px) * step(uMark.w, 50.0);
            on = max(on, stripLamp(vBody.y - 0.12, min(z1 - 0.20 * len1, 0.275 * len1 - z1), 0.12, px)); totalEmissiveRadiance += STRIP_LIT * uStrips * on * (1.0 - 0.8 * vSooty);
          }
          float sooty = vSooty; ${FAR_SOOT}
        }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(clamp(mix(mix(roughnessFactor + plateSheen, 0.4, bare), 0.05, glassy), 0.05, 1.0), 0.95, sootAt);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = mix(mix(metalnessFactor, 0.85, bare), clear > 0.0 ? 0.0 : 0.75, glassy) * (1.0 - sootAt);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + PAINT_NORMAL)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>' + SHADE_LIT);
  };
  mat.customProgramCacheKey = () => 'far-friend';
  return mat;
}
// where the paint goes on this aircraft: its own badge place, and the top fifth of its fins
export function marksOf(model) {
  const m = model.paint?.mark ?? { x: 4.5, z: 2.5 }; let top = 0;
  const P = model.parts.skin.attributes.position; for (let i = 0; i < P.count; i += 3) top = Math.max(top, P.getY(i));
  return { mark: [m.x, m.z, 0.62], tip: top > 1.8 ? top - (top - 0.8) * 0.24 : 99 };
}

// (for the aces' second colour: half its wing, where its nose and tail are, and where a fin's cap begins)
export function spanOf(model, geo) { const P = geo.attributes.position; let x = 0; for (let i = 0; i < P.count; i++) x = Math.max(x, P.getX(i)); return [x, model.paint?.NOSE_Z ?? -10, model.paint?.TAIL_Z ?? 8.5, Math.min(marksOf(model).tip, 6)]; }

// (a named ace's second colour, src/foe-coats.js: sent only when it is not there already)
export function coatOn(T, A, i) {
  const c = T?.coat, a = A.aCoat.array, w = c ? c[3] : 0; if (a[i * 4 + 3] === w && (!w || a[i * 4] === Math.fround(c[0]))) return;
  for (let k = 0; k < 4; k++) a[i * 4 + k] = c ? c[k] : 0; for (let k = 0; k < 3; k++) A.aCoatNose.array[i * 3 + k] = c ? T.nose[k] : 0; A.aCoat.needsUpdate = A.aCoatNose.needsUpdate = true;
}
const _q = new THREE.Quaternion();
export class FriendMids {
  constructor(combat, far, max) {
    this.C = combat; this.far = far; this.max = max; this.kinds = {}; this.job = null; this.stick = new Map();
    // (an empty one from the start, so its shader is built with the others on the title screen and not beside a wingman)
    const g = new THREE.BufferGeometry(); for (const [k, s] of [['position', 3], ['normal', 3], ['color', 3], ['aHinge', 3], ['aAxis', 3], ['aDrive', 4]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(3 * s), s));
    this.first = this._mesh(g, [4, 2, 0.6], 99);
  }
  _mesh(geo, mark, tip, head = null, casters = geo.userData.casters, span = null) {
    const n = this.max, args = [mark, tip, scarOf(geo, ...mark), head, this.C.world?.noise, casters, span], m = new THREE.InstancedMesh(geo, friendMaterial(this.far, ...args), n); m.args = args;          // (and its wreck's: src/ends.js)
    geo.setAttribute('aStick', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('aCoat', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('aCoatNose', new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); m.instanceColor.setUsage(THREE.DynamicDrawUsage); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.count = 0; m.frustumCulled = false; m.visible = false; this.C.jetMeshes.push(m); this.C.jet.scene.add(m);
    return m;
  }
  // The mesh to draw this friend in this frame, or null for its far-off one. Call it once a friend a frame.
  mesh(f, id, eye) {
    const d = f.pos.distanceTo(eye), K = this.kinds[id];
    if (!K) { if (d < ASK && K !== null && !this.job && id) this._begin(id); return null; }
    if (!K.mesh || d > (f.craft && f.tint?.coat ? 950 : MID) || !(f.alive || f.fall > 0)) return null;          // (a named ace shows his colours from further off: there are never more than two)
    this._answer(f, K.mesh.geometry.attributes.aStick, K.mesh.count); coatOn(f.craft ? f.tint : null, K.mesh.geometry.attributes, K.mesh.count); ROUND.value = (this.C.now * 17) % (2 * Math.PI);
    return K.mesh;
  }
  // The unarmed transport of a convoy (`spawnFriends(n, { aircraft: 'transport' })`): a shape made for it, so there is
  // nothing to thin. What combat.js wants of a kind of friend: its far-off mesh and where its lights and engines are.
  transport() {
    const mesh = this.C._many(buildEnemyShape('transport', true), this.max), A = enemyAnchors('transport');
    this.C.jetMeshes.push(mesh); this.C.jet.scene.add(mesh);
    return { id: 'transport', mesh, triangles: mesh.geometry.index.count / 3, anchors: { nozzles: A.nozzles, nozzleRadius: A.nozzleRadius, wingtips: A.wingtips, finTop: A.finTop, gun: null, length: 35 } };
  }
  _begin(id) {
    if (id === 'transport') {          // (close up: seams, glass and the friends' badge from the same paint shop)
      const g = buildEnemyShape('transport', false), n = g.attributes.position.count, c = g.attributes.color, D = new Float32Array(n * 4), X = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { X[i * 3] = 1; if (Math.abs(c.getX(i) - GLASS[0]) + Math.abs(c.getY(i) - GLASS[1]) + Math.abs(c.getZ(i) - GLASS[2]) < 1e-4) D[i * 4 + 3] = 1; }
      g.setAttribute('aHinge', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aAxis', new THREE.BufferAttribute(X, 3)); g.setAttribute('aDrive', new THREE.BufferAttribute(D, 4));
      this.kinds[id] = { mesh: this._mesh(g, [10.2, 0.5, 1.35], 7.3, { two: 0.6, y: 1.62, z: -13.0 }) }; return;
    }
    this.kinds[id] = { mesh: null };
    this.job = { id, run: null };
  }
  // A little of the thinning, a frame at a time.
  work(ms = 1.5) {
    const J = this.job; if (!J) return;
    try {
      if (J.shape) {      // (its shape is there: what throws shade on it, then its mesh, a frame each)
        if (!J.casters) { J.casters = castersOfCraft(J.model.paint, J.shape); J.span = spanOf(J.model, J.shape); return; }
        const { mark, tip } = marksOf(J.model); this.kinds[J.id].mesh = this._mesh(J.shape, mark, tip, J.model.anchors.head ?? J.model.anchors.eye, J.casters, J.span); this.job = null; return;
      }
      if (!J.run) { J.model = buildAircraft(J.id, { plain: true }); J.run = middle(J.model); return; }
      const until = performance.now() + ms;
      do { const r = J.run.next(); if (r.done) { J.shape = r.value; return; } } while (performance.now() < until);
    } catch (err) {
      this.kinds[J.id] = null; this.job = null;          // (it keeps its far-off shape)
    }
  }
  // What its surfaces are doing: read from how it is turning, as its pilot's stick would have made it turn
  _answer(f, A, i) {
    let s = this.stick.get(f); if (!s) this.stick.set(f, s = { q: f.quat.clone(), t: this.C.now, pitch: 0, roll: 0, yaw: 0 });
    const dt = this.C.now - s.t;
    if (dt > 0) {
      _q.copy(s.q).invert().multiply(f.quat); if (_q.w < 0) _q.set(-_q.x, -_q.y, -_q.z, -_q.w);
      const k = dt < 0.2 ? 2 / dt : 0, e = 1 - Math.exp(-dt * 9), lim = x => Math.min(1, Math.max(-1, x));          // (turning rates about its own axes, radians a second)
      s.pitch += (lim(_q.x * k * 1.5) - s.pitch) * e; s.roll += (lim(-_q.z * k * 0.55) - s.roll) * e; s.yaw += (lim(-_q.y * k * 2) - s.yaw) * e;
      s.q.copy(f.quat); s.t = this.C.now;
    }
    A.setXYZW(i, s.pitch, s.roll, s.yaw, (f.ace || f.craft ? 4 : 0) + sootOf(f, s)); A.needsUpdate = true;          // (the last: how burnt it is, src/jet-hurt.js, and four more: an enemy ace in this aircraft, src/duels.js, has no friends' badge)
  }
}

// For the model viewer: node .../modelshot.mjs <worktree> src/friend-shape.js:buildFriendMid shots/x.png '{"args":["vg31"]}'
export function buildFriendMid(id = 'sf26') { const g = middle(buildAircraft(id, { plain: true })); let r; do r = g.next(); while (!r.done); return r.value; }
