// How the lorries of the third act are drawn (src/rides.js says where they are): one instanced shape a kind, a few hundred triangles, made the first time one is on its way.
// In Node nothing is drawn: there is no scene. What else is small and stands on that ground (src/sand-life.js) is drawn here as well.
import * as THREE from 'three';
import { SandBuild } from './sand-build.js';
import { bigAt } from './moment.js';
import { game } from './game.js';

const STEEL = [0.2, 0.2, 0.19], OLIVE = [0.2, 0.2, 0.125], CANVAS = [0.33, 0.29, 0.2], TYRE = [0.03, 0.03, 0.03], GLASS = [0.03, 0.045, 0.055], WHITE = [0.5, 0.48, 0.43], LAMP = [0.9, 0.82, 0.6], RUST = [0.2, 0.11, 0.07], WOOD = [0.24, 0.17, 0.1];
export function buildRide(kind) {
  const B = new SandBuild(); B.dirt = 0.5;
  // what they all have: a frame, six wheels, a bonnet, a cab with its glass, a bumper and lamps
  B.box(0, 0.75, 0.4, 1.5, 0.35, 7.6, STEEL); for (const s of [-1, 1]) for (const z of [-2.7, 1.6, 3.0]) B.tube([s * 0.85, 0.62, z], [s * 1.28, 0.62, z], 0.62, 0.62, TYRE, 9, 2, STEEL);
  B.box(0, 1.1, -3.3, 1.7, 0.95, 1.6, OLIVE, [0.14, 0.12, 0]); B.box(0, 1.05, -4.15, 1.9, 0.3, 0.2, STEEL); for (const s of [-1, 1]) { B.box(s * 0.98, 1.05, -2.8, 0.5, 0.35, 1.7, OLIVE, [0.05, 0.4, 0.4]); B.box(s * 0.62, 1.45, -4.13, 0.3, 0.3, 0.1, LAMP); }
  B.box(0, 1.1, -1.75, 2.2, 1.15, 1.5, OLIVE); B.box(0, 2.25, -1.75, 2.15, 0.65, 1.45, GLASS, [0.16, 0.25, 0.05], OLIVE); B.box(0, 2.9, -1.7, 1.95, 0.08, 1.3, OLIVE);
  if (kind === 'tanker') { B.at(0, 2.05, 1.9); B.body([[-2.7, 0.7, 0.62, 0], [-2.55, 1.08, 0.95, 0], [2.5, 1.08, 0.95, 0], [2.65, 0.7, 0.62, 0]], 12, (k, i) => (i === 1 && k > 0.55 && k < 0.95 ? RUST : WHITE)); B.at(); B.box(0, 2.95, 1.9, 0.6, 0.18, 3.6, STEEL); for (const z of [0.4, 3.2]) B.tube([0, 3, z], [0, 3.3, z], 0.3, 0.3, STEEL, 7, 1); }
  else if (kind === 'guncar') {
    B.box(0, 1.1, 1.8, 2.4, 0.18, 4.6, WOOD); for (const s of [-1, 1]) B.box(s * 1.15, 1.28, 1.8, 0.1, 0.55, 4.6, OLIVE); B.box(0, 1.28, 4.05, 2.3, 0.55, 0.1, OLIVE);
    B.tube([0, 1.28, 2], [0, 1.95, 2], 0.42, 0.3, STEEL, 7, 1); B.box(0, 1.9, 2.05, 0.9, 0.5, 0.9, STEEL, 0.08); for (const s of [-1, 1]) { B.tube([s * 0.28, 2.3, 1.6], [s * 0.28, 3.5, -0.5], 0.075, 0.055, [0.07, 0.07, 0.075], 5, 1); B.box(s * 0.62, 1.95, 1.7, 0.5, 0.9, 0.08, OLIVE, [0.05, 0, 0], null, true); }
  } else {
    B.box(0, 1.1, 1.8, 2.45, 0.18, 4.7, WOOD); for (const s of [-1, 1]) B.box(s * 1.18, 1.28, 1.8, 0.08, 0.7, 4.7, OLIVE);
    // the canvas on its hoops, sagging a little between them
    for (let i = 0; i < 4; i++) { const z0 = -0.5 + i * 1.16, P = (z, d) => [[1.2, 1.95, z], [1.17, 2.9 - d, z], [0.75, 3.35 - d, z], [0, 3.48 - d, z], [-0.75, 3.35 - d, z], [-1.17, 2.9 - d, z], [-1.2, 1.95, z]]; for (const [a, da, b, db] of [[z0, 0, z0 + 0.58, 0.09], [z0 + 0.58, 0.09, z0 + 1.16, 0]]) { const p = P(a, da), q = P(b, db); for (let k = 0; k < 6; k++) B.face([p[k], p[k + 1], q[k + 1], q[k]], CANVAS, i % 2 ? 0.94 : 1.04); } }
    B.face([[-1.2, 1.95, -0.5], [-1.17, 2.9, -0.5], [-0.75, 3.35, -0.5], [0, 3.48, -0.5], [0.75, 3.35, -0.5], [1.17, 2.9, -0.5], [1.2, 1.95, -0.5]], CANVAS, 0.7); B.face([[1.2, 1.3, 4.14], [1.17, 2.9, 4.14], [0.75, 3.35, 4.14], [0, 3.48, 4.14], [-0.75, 3.35, 4.14], [-1.17, 2.9, 4.14], [-1.2, 1.3, 4.14]].reverse(), CANVAS, 0.4);
  }
  return B.geometry();
}
const KIND = ['lorry', 'tanker', 'guncar'], BIG = 1.6, MOST = 16;          // (BIG: drawn this much larger than life, as the ground's other targets are, so that a pilot can find them)
const PAINT = [[1, 1, 1], [1.35, 0.98, 0.72], [0.12, 0.11, 0.1]];          // theirs, ours (a red-brown wash), and burnt out
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _r = new THREE.Quaternion(), _s = new THREE.Vector3(BIG, BIG, BIG), _p = new THREE.Vector3(), _n = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const drawn = C => !!C.world?.shared;          // (a real picture to draw in: the stand-ins in Node have none)
export function readyRides(C) { if (C.rideMesh || !drawn(C)) return; C.rideMesh = {}; for (const k of KIND) { const m = C.rideMesh[k] = C._many(buildRide(k), MOST); C.jet.scene.add(m); } readyLife(C); }
// ---- men, sheds, and the shadows of all of them on the ground (src/sand-life.js). A shadow is a flat dark shape laid on the sand, as sharp as the sun of a desert makes it, that lets a third of the light through. (Until round 39 it was a shape of the lorries' own stuff turned face down: whoever looked toward a low sun saw it shine, a pale grey slab under each)
export function buildMan() {
  const B = new SandBuild(), COAT = [0.24, 0.2, 0.14], LEGS = [0.1, 0.09, 0.075], SKIN = [0.22, 0.13, 0.08];
  for (const s of [-1, 1]) B.box(s * 0.13, 0, s * 0.16, 0.19, 0.86, 0.22, LEGS); B.box(0, 0.8, 0, 0.5, 0.68, 0.3, COAT, 0.04); for (const s of [-1, 1]) B.box(s * 0.33, 0.86, s * -0.12, 0.14, 0.58, 0.16, COAT); B.box(0, 1.5, 0, 0.24, 0.3, 0.26, SKIN, 0.03, LEGS); return B.geometry();
}
// A field hangar of tin on ribs, 42 m wide and 64 long: an arch, two ends with their doors, a lamp over each
export function buildShed() {
  const B = new SandBuild(), TIN = [0.29, 0.27, 0.245], OLD = [0.25, 0.2, 0.16], DARK = [0.05, 0.05, 0.05], n = 14, N = k => { const a = Math.PI * k / n; return [Math.cos(a) * 17, Math.sin(a) * 21, 0].map(v => v / Math.hypot(Math.cos(a) * 17, Math.sin(a) * 21)); }, P = k => { const a = Math.PI * k / n; return [Math.cos(a) * 21, Math.sin(a) * 17]; }, L = [-32, -16, 0, 16, 32]; B.dirt = 0.5;
  for (let j = 0; j < 4; j++) for (let k = 0; k < n; k++) { const [x0, y0] = P(k), [x1, y1] = P(k + 1); B.face([[x0, y0, L[j + 1]], [x0, y0, L[j]], [x1, y1, L[j]], [x1, y1, L[j + 1]]], (j * 5 + k * 3) % 17 === 0 ? OLD : TIN, 0.94 + 0.03 * ((j * 2 + k) % 3), [N(k), N(k), N(k + 1), N(k + 1)]); }
  for (const s of [-1, 1]) { const E = Array.from({ length: n + 1 }, (_, k) => { const [x, y] = P(k); return [x, y, s * 31.8]; }); B.face(s > 0 ? E : E.reverse(), TIN, 0.75); B.box(0, 0, s * 31.9, 22, 10.5, 0.6, DARK); B.box(0, 11.2, s * 32.2, 1.6, 0.7, 0.5, LAMP); } return B.geometry();
}
const SHADE = 72, DUSK = [0.5, 0.5, 0.52];          // (what lies in shadow is the ground itself with no sun on it)
function buildShade() { const B = new SandBuild(); B.face([[-0.5, 0, 0], [-0.45, 0, 0.8], [-0.3, 0, 1], [0.34, 0, 1], [0.45, 0, 0.74], [0.5, 0, 0]], DUSK, 1, [0, -1, 0]); return B.geometry(); }          // (its foot at 0, a metre wide, a metre long, away from the sun along +Z)
export function readyLife(C) { if (C.lifeMesh || !drawn(C)) return; C.lifeMesh = { man: C._many(buildMan(), 40), shed: C._many(buildShed(), 18), shade: C._many(buildShade(), SHADE) }; C.lifeMesh.shade.material = new THREE.MeshBasicMaterial({ name: 'shadows on sand', color: 0, transparent: true, opacity: 0.62, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }); C.lifeMesh.shade.renderOrder = -6; for (const k in C.lifeMesh) C.jet.scene.add(C.lifeMesh[k]); }
const _d = new THREE.Vector3(), _x = new THREE.Vector3(), _k = new THREE.Vector3(), _w = new THREE.Matrix4();
// a shadow on ground that leans as (nx, ny, nz) does: of something `high` metres high and `wide` across, whose foot is at (x, y, z). i: which of them
function shade(m, i, sun, x, y, z, nx, ny, nz, wide, high, most, eye, tone) {
  const flat = Math.hypot(sun.x, sun.z) || 1, long = Math.min(most, high * flat / Math.max(sun.y, 0.04)); _n.set(nx, ny, nz); _d.set(-sun.x / flat, 0, -sun.z / flat); _d.addScaledVector(_n, -_d.dot(_n)).normalize(); _x.crossVectors(_n, _d); const up = 0.16 + Math.hypot(x - eye.x, y - eye.y, z - eye.z) * 0.0007;
  _w.makeBasis(_x, _n, _d).scale(_k.set(wide, 1, long)).setPosition(x + nx * up, y + ny * up, z + nz * up); m.setMatrixAt(i, _w); const a = m.instanceColor.array; a[i * 3] = tone[0]; a[i * 3 + 1] = tone[1]; a[i * 3 + 2] = tone[2];
}
const DULL = /overcast|cloudburst|storm|rain|mist|snow|white/;
const SALT = /salt|patience|quartermaster/, WHITE1 = [1, 1, 1], RED1 = [0.56, 0.36, 0.26], toneOf = J => (J._tone ??= SALT.test(J.m?.id ?? '') ? WHITE1 : RED1);
const sunOf = C => C.jet.atmo?.sunDir ?? C.world?.atmo?.sunDir, done = m => { m.visible = m.count > 0; if (m.count) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } };
// does the sun get to a place, or does a dune or a hill stand before it? Asked of the ground a dozen steps toward the sun, twice a second for each lorry: what drives in the shade of a dune throws none of its own
function sunlit(C, r, sun) {
  if (!C.ground || (r._sunT ?? 0) > C.now && r._sunT < C.now + 1) return r._sun ?? true; r._sunT = C.now + 0.4 + 0.2 * Math.random(); const e = r.e, l = Math.hypot(sun.x, sun.z) || 1, up = sun.y / l, x = sun.x / l, z = sun.z / l; let free = true;
  for (let d = 30; d < 2600 && free; d *= 1.5) if (C.ground(e.pos.x + x * d, e.pos.z + z * d) > e.base + 2 + d * up) free = false; return r._sun = free;
}
// (the lorries' shadows are laid first, from 0 on; the men's and the sheds' after them)
function shadeRides(R) { const C = R.C, M = C.lifeMesh, sun = sunOf(C); if (!M || !sun) return; let n = 0; const P = C.player.pos; M.shade.material.opacity = DULL.test(game.scenery?.sky ?? '') ? 0.16 : 0.62;      // (under a closed sky there is hardly a shadow)
  if (sun.y > 0.02) for (const r of R.list) { const e = r.e; if (n >= 44 || r.out || !r.ours && !r.seen && !r.dead) continue; if (e.pos.distanceToSquared(P) > 3.6e7 || !sunlit(C, r, sun)) continue; const a = Math.abs(Math.sin(Math.atan2(-sun.x, -sun.z) - r.h)), w = (2.4 + 6.2 * a) * BIG * (R.big ?? 1); shade(M.shade, n++, sun, e.pos.x, e.base, e.pos.z, e.tiltX, Math.sqrt(Math.max(0.05, 1 - e.tiltX ** 2 - e.tiltZ ** 2)), e.tiltZ, w, (r.dead ? 2 : 3.3) * BIG * (R.big ?? 1), 34, P, toneOf(R.J)); } M.rides = n; M.shade.count = n; done(M.shade); }
export function layLife(L) {
  const C = L.C; _s.set(BIG, BIG, BIG); readyLife(C); const M = C.lifeMesh; if (!M) return; const sun = sunOf(C), P = C.player.pos, day = sun && sun.y > 0.02; let n = M.rides ?? 0; M.man.count = M.shed.count = 0;
  if (L.live) for (const m of L.men) {
    if (!m.on || (m.x - P.x) ** 2 + (m.z - P.z) ** 2 > 4.4e6) continue; const i = M.man.count++, a = M.man.instanceColor.array, bob = m.down > 0 ? 0 : Math.abs(Math.sin(m.t0 * 1.9)) * 0.14; a[i * 3] = a[i * 3 + 1] = a[i * 3 + 2] = m.tone;
    _q.setFromAxisAngle(UP, m.h); if (m.down > 0) _q.multiply(_r.setFromAxisAngle(_x.set(1, 0, 0), -1.5)); else if (m.v > 1) _q.multiply(_r.setFromAxisAngle(_x.set(1, 0, 0), -0.2 + Math.sin(m.t0 * 1.9) * 0.09)); M.man.setMatrixAt(i, _m.compose(_p.set(m.x, m.y + bob + (m.down > 0 ? 0.3 : 0), m.z), _q, _s)); if (day && n < SHADE) shade(M.shade, n++, sun, m.x, m.y, m.z, 0, 1, 0, 0.55 * BIG, (m.down > 0 ? 0.4 : 1.8) * BIG, 14, P, toneOf(L.J));
  }
  for (const s of L.sheds) { if (M.shed.count >= 18) break; const lit = !day || bigAt(s.x, s.y + 8, s.z, sun) > 0.5; const i = M.shed.count++, a = M.shed.instanceColor.array, f = 1 - s.flat; a[i * 3] = a[i * 3 + 1] = a[i * 3 + 2] = s.tone * (0.55 + 0.45 * f); _q.setFromAxisAngle(UP, s.h); if (s.flat) _q.multiply(_r.setFromAxisAngle(_x.set(1, 0, 0), 0.05 * s.flat)); M.shed.setMatrixAt(i, _m.compose(_p.set(s.x, s.y - 0.2, s.z), _q, _k.set(s.k * (1 + 0.14 * s.flat), s.k * (0.09 + 0.91 * f * f), s.k))); if (day && lit && n < SHADE && f > 0.1) shade(M.shade, n++, sun, s.x, s.y, s.z, 0, 1, 0, (64 * Math.abs(Math.sin(Math.atan2(-sun.x, -sun.z) - s.h)) + 42 * Math.abs(Math.cos(Math.atan2(-sun.x, -sun.z) - s.h))) * s.k * 0.94, 16 * f * s.k, 80, P, toneOf(L.J)); }
  M.shade.count = n; done(M.man); done(M.shed); done(M.shade);
}
export function layRides(R) {
  const C = R.C, K = BIG * (R.big ?? 1); _s.set(K, K, K); readyRides(C); const M = C.rideMesh; if (!M) return; for (const k of KIND) M[k].count = 0;
  for (const r of R.list) { const m = M[r.kind] ?? M.lorry, e = r.e, i = m.count; if (i >= MOST) continue; m.count++; const c = PAINT[r.dead ? 2 : r.paint], a = m.instanceColor.array, hit = C.now < e.hitT ? 2 : 1; a[i * 3] = c[0] * hit; a[i * 3 + 1] = c[1] * hit; a[i * 3 + 2] = c[2] * hit;
    _q.setFromAxisAngle(UP, r.h); _n.set(e.tiltX, Math.sqrt(Math.max(0.05, 1 - e.tiltX ** 2 - e.tiltZ ** 2)), e.tiltZ); _q.premultiply(_r.setFromUnitVectors(UP, _n)); m.setMatrixAt(i, _m.compose(_p.set(e.pos.x, e.base - (r.dead ? 0.8 : 0.1), e.pos.z), _q, _s)); }
  shadeRides(R); for (const k of KIND) { const m = M[k]; m.visible = m.count > 0; if (m.count) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }
}
export function hideRides(R) { const M = R.C.rideMesh, L = R.C.lifeMesh; if (M) for (const k of KIND) { M[k].count = 0; M[k].visible = false; } if (L) { L.rides = 0; L.shade.count = 0; L.shade.visible = false; } }
