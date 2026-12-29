// The undercarriage of every flyable aircraft: legs, wheels and doors that come down on the input `gear`
// (docs/AIRCRAFT.md, "Undercarriage"). The JETS bot's. The makers are in the kit (gearLeg, wheel, gearDoor, stow);
// this file is nine sets of measurements and the code that stands each aircraft on them:
//   - the belly is measured from the aircraft's own skin, so every leg starts at the skin wherever it is put;
//   - the ground is one height for all three legs (the aircraft stands level), never nearer than 0.3 m to anything
//     that hangs under the aircraft: fins, pipes, the belly, a missile under each rail;
//   - legs and tyres are built standing down and stowed 88 degrees about their hinge, so `gear: 1` brings them down;
//   - each bay has two doors cut to the skin that swing open beside the leg.
import * as THREE from 'three';
import { addFits, FITS } from './fits.js';
import * as K from '../airframe-kit.js';
import { tagWall } from '../gear-look.js';
import { PRIMER } from './well-look.js';
import { HOOKS, SQUAT, tailHook, launchBar } from './hook.js';

const DEG = K.DEG, CLEAR = 0.3;
const STORE = 0.55;          // a missile hangs 0.35 m under its rail and its fins reach 0.2 m lower still

// sit:  how far the aircraft's own zero line stands above the ground (raised if anything would come within CLEAR)
// nose: the leg on the middle line at z (or, with `x`, one in each of two hulls: the or66; it folds straight fore or aft, and both move as one). main: the right leg (the left mirrors it): its wheels at x, hinged at
//       `from` (left out: straight above the leg). r, w: the tyre. wheels: 1, 2, or 4 (two pairs on a beam, `base` metres between
//       their axles). fork: one wheel in a fork.
// fold: 'fwd' or 'aft' (about a hinge across the aircraft), 'in' (toward the middle line).
// seg:  how many sides its wheels have (30; fewer on the ST-44, which has six, and the SF-26, which pays for its hook so).
// fold: what the search in `solve` found for this aircraft, kept so that building it does not search again:
//       [h, phi, psi, deg] for the nose leg and the right main leg: the hinge h metres inside the skin, pointing
//       phi degrees round from the right wing toward the tail and psi degrees up, and the leg turning deg about it.
//       Left out (a new aircraft, a moved leg), the search finds it; tools/geartest.node.mjs prints the numbers
//       to write here and fails while the ones here are not what the search finds.
const SETS = {
  // the first jet: twin nose wheels under the cockpit, mains on the body's shoulders under the wing roots
  sf26: { sit: 1.9, seg: 26, nose: { z: -5.6, r: 0.27, w: 0.17, wheels: 2 }, main: { x: 1.95, from: 1.55, z: 1.9, r: 0.39, w: 0.25 },
    fold: { nose: [0.4, 0, 0, 88], main: [0.54, 0, 0, 88] } },
  // the tailless delta: a light fork at the nose, mains in the wing roots inside the inner pylons
  dl9: { sit: 1.52, nose: { z: -4.8, r: 0.24, w: 0.16, fork: true }, main: { x: 1.36, z: 2.3, r: 0.33, w: 0.2 },
    fold: { nose: [0.4, 0, 0, 88], main: [0.12, 210, -24, 108] } },
  // the heavy two-seater: two wheels a leg all round, the mains under the low wing beside the weapons pack
  st44: { sit: 1.9, seg: 24, nose: { z: -5.6, r: 0.28, w: 0.18, wheels: 2, tube: 0.08 }, main: { x: 1.75, z: 1.7, r: 0.36, w: 0.24, wheels: 2, tube: 0.085 },
    fold: { nose: [0.4, 0, 0, 88], main: [0.26, 270, 0, 88] } },
  // the early jet: its wing is too high to carry a leg, so the mains splay out from the body, close together
  cj3: { sit: 1.62, nose: { z: -4.6, r: 0.24, w: 0.16, fork: true }, main: { x: 1.08, from: 0.62, z: 1.3, r: 0.31, w: 0.19 },
    fold: { nose: [0.4, 0, 0, 88], main: [0.4, 330, 0, 88] } },
  // the twin-boom: a fork under each boom, folding back into it (a small wheel: the boom is slim), and a small
  // nose wheel under the pod
  tb12: { sit: 1.35, nose: { z: -3.7, r: 0.21, w: 0.14, fork: true, tube: 0.06 }, main: { x: 2.0, z: 1.0, r: 0.26, w: 0.17, fork: true, fold: 'aft', tube: 0.06, edge: 0.04 },
    fold: { nose: [0.4, 180, 0, 88], main: [0.12, 180, 0, 98] } },
  // the attack jet: short thick legs from the body's lower corners, fat tyres set wide
  aj8: { sit: 1.62, nose: { z: -4.7, r: 0.27, w: 0.2, fork: true, tube: 0.085 }, main: { x: 1.45, from: 0.8, z: 1.6, r: 0.37, w: 0.27, tube: 0.09 },
    fold: { nose: [0.4, 0, 0, 88], main: [0.54, 210, 0, 108] } },
  // the swing-wing: mains from the body under the fixed gloves (nothing hangs on a wing that moves), splayed out
  vg31: { sit: 2.1, nose: { z: -5.6, r: 0.27, w: 0.17, wheels: 2 }, main: { x: 1.95, from: 1.4, z: 1.8, r: 0.4, w: 0.27, tube: 0.085 },
    fold: { nose: [0.4, 0, 0, 88], main: [0.54, 345, 0, 98] } },
  // the forward-swept jet: nose leg under the cockpit, mains from the body's shoulders
  fs17: { sit: 1.85, nose: { z: -4.8, r: 0.25, w: 0.16, wheels: 2 }, main: { x: 1.8, from: 1.3, z: 2.2, r: 0.37, w: 0.24 },
    fold: { nose: [0.4, 0, 0, 88], main: [0.54, 345, 0, 88] } },
  // the flying wing: low on short legs. Its mains stand between the inner and outer rails, where the wing is deep
  // enough to take a wheel (further out it is 0.33 m thick: no wheel goes in there)
  bw52: { seg: 28, sit: 1.58, nose: { z: -3.6, r: 0.24, w: 0.16, wheels: 2 }, main: { x: 2.15, z: 1.0, r: 0.34, w: 0.23 },
    fold: { nose: [0.4, 0, 0, 88], main: [0.54, 195, 0, 88] } },
  // the prototype: twin nose wheels behind the cockpit's front, mains from the body outside its two ducts
  vt70: { sit: 1.95, nose: { z: -5.4, r: 0.25, w: 0.16, wheels: 2 }, main: { x: 1.85, z: 2.6, r: 0.36, w: 0.23 },
    fold: { nose: [0.4, 0, 0, 88], main: [0.4, 0, 0, 88] } },
};
addFits(SETS, 'gear');
// The two ends of a shut door drawn in to one tooth each, `deep` metres from its tip to its sides (the door's mesh is changed in place; `at`: where its hinge is).
// Gives the corners of skin that fill what the door no longer covers.
function toothed(g, at, { x0, x1, z0, z1, deep, skinY }) {
  const xm = (x0 + x1) / 2, half = (x1 - x0) / 2, back = x => deep * Math.min(1, Math.abs(x - xm) / half), P = g.attributes.position, U = g.attributes.uv;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i) + at.x, z = P.getZ(i) + at.z, way = z < z0 + 0.03 ? 1 : z > z1 - 0.03 ? -1 : 0; if (!way) continue;
    const to = z + way * back(x); P.setZ(i, to - at.z); P.setY(i, P.getY(i) + skinY(x, to) - skinY(x, z)); if (U.getX(i) < 0.93 || U.getY(i) < 0.95) U.setY(i, U.getY(i) + (to - z) * 0.74 / 21);
  }
  return [[z0, 1], [z1, -1]].flatMap(([z, way]) => [-1, 1].map(s => K.surface([0, 0.5, 1].map(t => [0, 0.25, 0.5, 0.75, 1].map(k => { const x = xm + s * half * k, q = z + way * back(x) * t; return [x, skinY(x, q), q]; })), (x, y, q) => K.uvBottom(x, q), [0, -1, 0])));
}

export const GEAR_SETS = SETS;
const GREEN = new Set(['cj3', 'aj8', 'nf12', 'pa60']);          // (the older ones: green primer in their wells, where the others are white)

// the lowest the skin comes at (x, z): straight down through its triangles (null where there is no skin). The
// triangles are sorted once into slices across the aircraft, SLICE metres deep, so a point looks at its own slice.
const SLICE = 0.4;
function bellyOf(skin) {
  const P = skin.attributes.position.array, I = skin.index.array, slices = new Map();
  for (let i = 0; i < I.length; i += 3) {
    const a = P[I[i] * 3 + 2], b = P[I[i + 1] * 3 + 2], c = P[I[i + 2] * 3 + 2], k1 = Math.floor(Math.max(a, b, c) / SLICE);
    for (let k = Math.floor(Math.min(a, b, c) / SLICE); k <= k1; k++) { const l = slices.get(k); if (l) l.push(i); else slices.set(k, [i]); }
  }
  return (x, z, or = null) => {
    let lo = null;
    for (const i of slices.get(Math.floor(z / SLICE)) ?? []) {
      const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3;
      const ax = P[a], az = P[a + 2], bx = P[b], bz = P[b + 2], cx = P[c], cz = P[c + 2];
      if ((x < ax && x < bx && x < cx) || (x > ax && x > bx && x > cx) || (z < az && z < bz && z < cz) || (z > az && z > bz && z > cz)) continue;
      const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
      if (Math.abs(d) < 1e-10) continue;
      const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d, w = 1 - u - v;
      if (u < -1e-6 || v < -1e-6 || w < -1e-6) continue;
      const y = u * P[a + 1] + v * P[b + 1] + w * P[c + 1];
      if (lo === null || y < lo) lo = y;
    }
    return lo ?? or;
  };
}
const yOf = p => (Array.isArray(p) ? p[1] : p?.isVector3 ? p.y : Array.isArray(p?.at) ? p.at[1] : null);
const xyz = p => (Array.isArray(p) ? p : p?.isVector3 ? [p.x, p.y, p.z] : Array.isArray(p?.at) ? p.at : null);

// The skin's lowest and highest surface over a grid of points seen from above (5 cm): what "inside the aircraft"
// is measured against, cheaply, thousands of times. inside(x, y, z) is how far inside the outline a point is
// (negative: outside it by that much, above or below; -9 where there is no aircraft above or below it at all).
// `only` = { x, z0, z1 } looks no further out or along than that (where the legs can reach), which is quicker.
export function skinGrid(skin, cell = 0.05, only = null) {
  skin.computeBoundingBox();
  const full = skin.boundingBox, side = only?.x ?? Infinity;
  // (a smaller window keeps to the same 5 cm places as the whole aircraft's grid: the folds were found on those)
  const snap = (v, from) => from + Math.floor((v - from) / cell) * cell, fx = full.min.x - cell, fz = full.min.z - cell;
  const bb = { min: { x: Math.max(full.min.x, snap(-side, fx) + cell), z: Math.max(full.min.z, snap(only?.z0 ?? -Infinity, fz) + cell) }, max: { x: Math.min(full.max.x, side), z: Math.min(full.max.z, only?.z1 ?? Infinity) } };
  const x0 = bb.min.x - cell, z0 = bb.min.z - cell, nx = Math.ceil((bb.max.x - x0) / cell) + 2, nz = Math.ceil((bb.max.z - z0) / cell) + 2;
  const lo = new Float32Array(nx * nz).fill(Infinity), hi = new Float32Array(nx * nz).fill(-Infinity);
  const P = skin.attributes.position.array, I = skin.index.array, fl = Math.floor, ce = Math.ceil;
  for (let i = 0; i < I.length; i += 3) {
    const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3;
    const ax = P[a], ay = P[a + 1], az = P[a + 2], bx = P[b], by = P[b + 1], bz = P[b + 2], cx = P[c], cy = P[c + 1], cz = P[c + 2];
    if ((ax < x0 && bx < x0 && cx < x0) || (az < z0 && bz < z0 && cz < z0) || (ax > bb.max.x && bx > bb.max.x && cx > bb.max.x) || (az > bb.max.z && bz > bb.max.z && cz > bb.max.z)) continue;
    const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
    if (Math.abs(d) < 1e-12) continue;
    const j0 = Math.max(0, fl((Math.min(ax, bx, cx) - x0) / cell)), j1 = Math.min(nx - 1, ce((Math.max(ax, bx, cx) - x0) / cell));
    const k0 = Math.max(0, fl((Math.min(az, bz, cz) - z0) / cell)), k1 = Math.min(nz - 1, ce((Math.max(az, bz, cz) - z0) / cell));
    for (let k = k0; k <= k1; k++) {
      const z = z0 + k * cell, un = (cx - bx) * (z - cz), vn = (ax - cx) * (z - cz);
      for (let j = j0; j <= j1; j++) {
        const x = x0 + j * cell, u = ((bz - cz) * (x - cx) + un) / d, v = ((cz - az) * (x - cx) + vn) / d, w = 1 - u - v;
        if (u < -1e-4 || v < -1e-4 || w < -1e-4) continue;
        const y = u * ay + v * by + w * cy, n = k * nx + j;
        if (y < lo[n]) lo[n] = y;
        if (y > hi[n]) hi[n] = y;
      }
    }
  }
  const at = (x, z) => { const j = Math.round((x - x0) / cell), k = Math.round((z - z0) / cell); return j < 0 || k < 0 || j >= nx || k >= nz ? -1 : k * nx + j; };
  const has = (x, z) => { const n = at(x, z); return n >= 0 && lo[n] !== Infinity; };
  const inside = (x, y, z) => { const n = at(x, z); return n < 0 || lo[n] === Infinity ? -9 : Math.min(y - lo[n], hi[n] - y); };
  const high = (x, z) => { const n = at(x, z); return n < 0 || hi[n] === -Infinity ? null : hi[n]; };
  return { inside, has, cell, high, low: (x, z) => { const n = at(x, z); return n < 0 || lo[n] === Infinity ? null : lo[n]; } };
}

// how low the aircraft hangs with the gear up: its pieces (a mover measured at its hinge) and a missile a rail
export function lowestOf(shape) {
  let low = Infinity;
  const hinges = shape.hinges ?? {}, drives = shape.drives ?? {};
  for (const [name, g] of Object.entries(shape)) {
    if (!g?.isBufferGeometry) continue;
    g.computeBoundingBox();
    let y = g.boundingBox.min.y, n = name, hops = 0;
    // (a belly fin that folds as the wheels come down is as low as it is then)
    if (hinges[n] && drives[n]?.gear) {
      const fold = drives[n], most = fold.max ?? 0.6, q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(...xyz(hinges[n].axis)).normalize(), Math.max(-most, Math.min(most, fold.gear))), P = g.attributes.position, v = new THREE.Vector3();
      y = Infinity; for (let i = 0; i < P.count; i++) y = Math.min(y, v.fromBufferAttribute(P, i).applyQuaternion(q).y);
    }
    while (hinges[n] && hops++ < 5) { y += yOf(hinges[n].origin) ?? 0; n = drives[n]?.parent; }
    low = Math.min(low, y);
  }
  for (const r of shape.anchors?.rails ?? []) { if (r?.bay) continue; const y = yOf(r); if (y !== null) low = Math.min(low, y - STORE); }
  return low;
}

// A point turned about the unit axis `a` through `T` (right-hand rule), into `o`
function turnInto(o, p, T, a, cos, sin) {
  const vx = p[0] - T[0], vy = p[1] - T[1], vz = p[2] - T[2], k = (a[0] * vx + a[1] * vy + a[2] * vz) * (1 - cos);
  o[0] = T[0] + vx * cos + (a[1] * vz - a[2] * vy) * sin + a[0] * k;
  o[1] = T[1] + vy * cos + (a[2] * vx - a[0] * vz) * sin + a[1] * k;
  o[2] = T[2] + vz * cos + (a[0] * vy - a[1] * vx) * sin + a[2] * k;
  return o;
}
const off3 = (p, a, k) => [p[0] + a[0] * k, p[1] + a[1] * k, p[2] + a[2] * k];

// The outermost points of a leg standing down, each with the room round it: [x, y, z, radius]. It follows the
// kit's gearLeg measure for measure (keep the two in step): the fold is chosen on these few points, then the real
// leg is built once and tools/geartest.node.mjs measures every corner of it.
function legPoints({ top, foot, r, w, wheels, side, tube, lamp, base }) {
  const C = [foot[0], foot[1] + r, foot[2]], fork = wheels === 1 && side === 0, hx = w / 2 + tube * 0.75 + 0.025, twin = wheels > 1, axles = wheels === 4 ? [-base / 2, base / 2] : [0];
  const end = fork ? [C[0], C[1] + r + 0.07, C[2]] : twin ? C : [C[0] - side * hx, C[1], C[2]];
  const L = Math.hypot(end[0] - top[0], end[1] - top[1], end[2] - top[2]), d = [(end[0] - top[0]) / L, (end[1] - top[1]) / L, (end[2] - top[2]) / L];
  const along = k => off3(top, d, k), split = L * (fork ? 0.64 : 0.57), pts = [];
  pts.push([...top, tube * 1.35]);
  for (const k of [0.25, 0.5, 0.75, 1]) pts.push([...along(L * k), tube * 1.2]);
  if (lamp) { const p = along(split * 0.45); pts.push([p[0], p[1], p[2] - tube * 0.8 - 0.07, 0.07]); }
  const centres = twin ? axles.flatMap(z => [[C[0] - hx, C[1], C[2] + z], [C[0] + hx, C[1], C[2] + z]]) : [C];
  if (fork) { const fx = w / 2 + 0.06; for (const s of [-1, 1]) pts.push([C[0] + s * fx, end[1], C[2], tube * 0.8], [C[0] + s * fx, C[1], C[2], 0.04]); }
  else {
    const x0 = twin ? centres[0][0] - w * 0.5 : Math.min(end[0], C[0] + side * w * 0.5), x1 = twin ? centres[1][0] + w * 0.5 : Math.max(end[0], C[0] + side * w * 0.5);
    for (const z of axles) pts.push([x0 - 0.02, C[1], C[2] + z, tube * 0.5], [x1 + 0.02, C[1], C[2] + z, tube * 0.5]);
    if (wheels === 4) for (const s of [-1, 1]) pts.push([C[0], C[1], C[2] + s * (base / 2 + 0.05), tube]);
  }
  for (const c of centres) for (const s of [-1, 1]) for (let k = 0; k < 8; k++) {
    const cs = Math.cos(k * Math.PI / 4), sn = Math.sin(k * Math.PI / 4);
    pts.push([c[0] + s * w * 0.225, c[1] + r * cs, c[2] + r * sn, 0], [c[0] + s * w * 0.5, c[1] + r * 0.8 * cs, c[2] + r * 0.8 * sn, 0]);
  }
  // the scissor link's knee, pointing forward (-1) or back (+1)
  const a = along(split - 0.03), b = along(L - (fork ? 0.03 : 0.08)), reach = Math.max(0.15, 0.42 * (L - split)) + tube * 0.7;
  const knee = link => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 + link * reach, tube * 0.6];
  return { pts, knee, end, cross: h => [...along(h / Math.max(0.2, -d[1])), tube + 0.04] };
}

// Five dark openings on each face of a wheel's hub, of one piece with the black tyre: so the wheel is seen to turn, and a
// fifth of a turn looks the same again (src/aircraft/touch.js goes round in fifths). `feet`: [x, y, z] under each wheel. 20 triangles a wheel.
export const FIFTH = Math.PI * 2 / 5, OPENING = [[0.31, 0.055], [0.31, -0.055], [0.485, -0.12], [0.485, 0.12]];      // (the four corners of one: how far from the axle, and to either side, in wheel radii)
function wheelHoles(feet, r, w) {
  const pos = [], nor = [], uv = [], idx = [], h = w / 2;
  for (const c of feet) for (const s of [-1, 1]) for (let k = 0; k < 5; k++) {
    const n = pos.length / 3;
    for (const [at, half] of OPENING) { const a = k * FIFTH + half / at; pos.push(c[0] + s * (h * (0.5 + 0.1 * (at - 0.27) / 0.256) + 0.004), c[1] + r + r * at * Math.cos(a), c[2] + r * at * Math.sin(a)); nor.push(s, 0, 0); uv.push(8.45, 0.48086); }
    idx.push(...(s > 0 ? [n, n + 1, n + 2, n, n + 2, n + 3] : [n, n + 2, n + 1, n, n + 3, n + 2]));
  }
  // (painted as the black of a groove in the tyre: gear-look.js, PIECE.tyre)
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}
export const wheelOf = id => SETS[id]?.main ?? null;          // ({ r, w }: the main wheels, for the brakes' glow)

// how each leg of each aircraft folds (for the tests and the notes): { nose, main: { h, axis, turn, margin,
// bay: { x0, x1, z0, z1 }, found: [h, phi, psi, deg], searched } }, the right main leg's (the left is its mirror).
// `found` is what SETS keeps as `fold`; `searched` says the search ran for this leg (it should not, in the game).
export const GEAR_FOLDS = {};
export const GEAR_SEARCH = { always: false };          // (tools/geartest.node.mjs sets it, to prove the kept folds are the search's)
const NEED = 0.03, HS = [0.12, 0.26, 0.4, 0.54], TURNS = [88, 78, 98, 108, 68];

// (a piece at a time, as the shapes are: gearSteps stops for breath between the legs)
export const gearFor = (id, shape) => { const run = gearSteps(id, shape); let r; do r = run.next(); while (!r.done); return r.value; };
export function* gearSteps(id, shape) {
  const S = SETS[id], primer = GREEN.has(id) ? PRIMER : 0;
  if (!S || !shape?.skin?.isBufferGeometry || !shape.skin.index) return null;
  const skinY = bellyOf(shape.skin), ground = Math.min(-S.sit, lowestOf(shape) - CLEAR), REACH = 2.4,
    G = skinGrid(shape.skin, 0.05, { x: S.main.x + REACH, z0: S.nose.z - REACH, z1: S.main.z + REACH });
  const rails = (shape.anchors?.rails ?? []).filter(r => !r?.bay).map(xyz).filter(Boolean);          // (a missile inside the body hangs in nobody's way)
  // the room a hanging missile takes under a rail, and the strip of belly over it that no door may hang from
  const inStore = (x, y, z) => rails.some(r => Math.abs(x - r[0]) < 0.32 && y < r[1] - 0.04 && y > r[1] - 0.9 && z > r[2] - 1.3 && z < r[2] + 3.0);
  // The doors of a bay hang open from its long edges: two, each half as wide as the bay, or (beside a store) one
  // as wide as the bay hinged on the edge away from the store. Gives 'both', 'low' (hinged on the x0 or z0 edge),
  // 'high', or null when any of them would reach into a missile's room.
  const doorsFor = (b, skin) => {
    const alongZ = b.z1 - b.z0 >= b.x1 - b.x0, full = alongZ ? b.x1 - b.x0 : b.z1 - b.z0;
    const hangs = (x, z, r, wide) => { const y = G.low(x, z) ?? skin; return y - wide < r[1] - 0.05 && y > r[1] - 0.63; };
    const hit = (edge, wide) => rails.some(r => {
      const z0 = r[2] - 1.27, z1 = r[2] + 2.97, x0 = r[0] - 0.33, x1 = r[0] + 0.33;
      if (b.z1 < z0 || b.z0 > z1 || b.x1 < x0 || b.x0 > x1) return false;
      return alongZ ? edge > x0 && edge < x1 && hangs(edge, K.clamp(r[2], b.z0, b.z1), r, wide) : edge > z0 && edge < z1 && hangs(K.clamp(r[0], b.x0, b.x1), edge, r, wide);
    });
    const e0 = alongZ ? b.x0 : b.z0, e1 = alongZ ? b.x1 : b.z1;
    if (!hit(e0, full / 2) && !hit(e1, full / 2)) return 'both';
    if (full > 0.95) return null;                                             // (one door that wide would be a barn door)
    return !hit(e1, full) ? 'high' : !hit(e0, full) ? 'low' : null;
  };
  const out = { hinges: {}, drives: {}, materials: {}, anchors: { gear: [] } };
  GEAR_FOLDS[id] = {};

  // where a leg stands: `sign` is +1 for the right main, -1 for the left, 0 for the nose leg; h is how far inside
  // the skin its hinge is
  const stand = (P, sign, h) => {
    const side = P.fork ? 0 : (P.wheels ?? 1) > 1 ? 0 : (sign || 1), tube = P.tube ?? 0.07;
    const hx = P.w / 2 + tube * 0.75 + 0.025;                                  // (the kit's gap between a leg and a wheel beside it)
    const wx = (sign || 1) * (P.x ?? 0), tx = P.from !== undefined ? sign * P.from : wx - (side ? side * hx : 0);
    const skin = skinY(tx, P.z);
    if (skin === null) throw new Error(`${id}: no skin over a leg`);
    return { skin, side, tube, top: [tx, skin + h, P.z], foot: [wx, ground, P.z + (sign ? 0.04 : -0.1)], r: P.r, w: P.w, wheels: P.wheels ?? 1, base: P.base ?? 0.95, lamp: !sign };      // (a nose leg rakes forward a little)
  };

  // How a leg folds: its hinge `h` inside the skin, the hinge's direction and the angle that carry every part of
  // it inside the aircraft's outline, clear of the stores on the way, with a bay no door of which hangs over a
  // store. The plainest way that fits wins: straight forward or back, then sideways toward the middle line, then
  // about a hinge skewed in plan or tilted (which twists the wheel flat as it goes, as many real legs do).
  const solve = (P, sign, kept) => {
    const want = { fwd: 0, aft: 180, in: 270 }[P.fold] ?? -1, q = [0, 0, 0];
    let best = null, searched = false;
    // one way of folding weighed (hinge h inside the skin, pointing phi round and psi up, turning deg), and kept
    // in `best` if it is the best so far
    const weigh = (st, lp, h, phi, psi, deg, least) => {
      const T = st.top, cp = Math.cos(psi * DEG), a = [cp * Math.cos(phi * DEG), Math.sin(psi * DEG), cp * Math.sin(phi * DEG)], th = deg * DEG, cos = Math.cos(th), sin = Math.sin(th);
      const off = Math.min(phi % 90, 90 - phi % 90), pen = (psi ? 1 + Math.abs(psi) / 24 : 0) + off / 15 * 0.5 + (off === 0 && phi === 90 ? 2 : 0) + Math.abs(deg - 88) / 10 * 0.3 + h * 1.5 - (phi === want ? 0.6 : 0);
      if (best && best.margin >= NEED && pen >= best.pen) return;
      const floor = best && best.margin >= NEED ? NEED : Math.max(least, best ? best.margin : -Infinity);
      turnInto(q, lp.end, T, a, cos, sin);
      const link = q[2] - T[2] < -0.2 ? -1 : q[2] - T[2] > 0.2 ? 1 : -1, all = [...lp.pts, lp.knee(link)];
      const bay = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity };
      let margin = Infinity;
      for (const p of all) {
        turnInto(q, p, T, a, cos, sin);
        margin = Math.min(margin, G.inside(q[0], q[1], q[2]) - p[3], sign ? q[0] - p[3] - 0.04 : Infinity);
        if (margin < floor) break;
        bay.x0 = Math.min(bay.x0, q[0] - p[3]); bay.x1 = Math.max(bay.x1, q[0] + p[3]); bay.z0 = Math.min(bay.z0, q[2] - p[3]); bay.z1 = Math.max(bay.z1, q[2] + p[3]);
      }
      if (margin < floor || (best && margin < NEED && margin <= best.margin)) return;
      // on the way: nothing through a missile under a rail
      for (const f of [0.15, 0.3, 0.45, 0.6, 0.75, 0.9]) {
        const c = Math.cos(th * f), s = Math.sin(th * f);
        for (const p of all) {
          turnInto(q, p, T, a, c, s);
          if (inStore(q[0], q[1], q[2])) return;
          // (where it crosses the skin on the way is part of the bay too)
          const low = G.low(q[0], q[2]);
          if (low !== null && Math.abs(q[1] - low) < 0.1 + p[3]) { bay.x0 = Math.min(bay.x0, q[0] - p[3]); bay.x1 = Math.max(bay.x1, q[0] + p[3]); bay.z0 = Math.min(bay.z0, q[2] - p[3]); bay.z1 = Math.max(bay.z1, q[2] + p[3]); }
        }
      }
      for (const p of [off3(T, a, 0.15 + st.tube), off3(T, a, -0.15 - st.tube), lp.cross(h)]) { const m = p[3] ?? 0.02; bay.x0 = Math.min(bay.x0, p[0] - m); bay.x1 = Math.max(bay.x1, p[0] + m); bay.z0 = Math.min(bay.z0, p[2] - m); bay.z1 = Math.max(bay.z1, p[2] + m); }
      bay.x0 -= 0.03; bay.x1 += 0.03; bay.z0 -= 0.03; bay.z1 += 0.03;
      if (shape.bays?.some(w => bay.x1 > w.x0 - 0.05 && bay.x0 < w.x1 + 0.05 && bay.z1 > w.z0 && bay.z0 < w.z1)) return;          // (nor into the weapon bay)
      const doors = doorsFor(bay, st.skin);
      if (!doors) return;
      best = { h, axis: a, turn: th, link, margin, pen, bay, st, doors, found: [h, phi, psi, deg], searched };
    };
    // The fold found before, kept in SETS as four numbers, is weighed alone: its bay, doors and link come out as
    // the search made them, and building an aircraft does not search. (Only if it no longer fits, because a skin
    // or a rail has moved, does the search below run again.)
    if (kept && !GEAR_SEARCH.always) {
      const [h, phi, psi, deg] = kept, st = stand(P, sign, h), T = st.top;
      if (G.inside(T[0], T[1], T[2]) >= st.tube) weigh(st, legPoints(st), h, phi, psi, deg, -Infinity);
      if (best) return best;
    }
    // (three passes, so the plain case is quick: only folds that fit; then the best of those nearly in; then any)
    searched = true;
    for (const least of [NEED, -0.15, -Infinity]) {
      if (best) break;
      for (const h of HS) {
        const st = stand(P, sign, h), T = st.top, lp = legPoints(st);
        if (G.inside(T[0], T[1], T[2]) < st.tube) continue;                       // (the hinge itself must be inside)
        for (let phi = 0; phi < 360; phi += sign ? 15 : 180) for (const psi of sign ? [0, 12, -12, 24, -24] : [0]) for (const deg of TURNS) weigh(st, lp, h, phi, psi, deg, least);
      }
    }
    if (!best) throw new Error(`${id}: a leg has nowhere to fold`);
    return best;
  };

  // The open bays (round 11): the skin over each is cut out (K.openings: shut again, and nothing extra drawn, while the
  // gear is up), and a real well stands in it: dark walls and roof, pale frames and pipes. Two pieces for all three
  // wells, which hardly turn (a mover on `gear` alone is not drawn while the gear is up).
  const wells = [], ribs = [], holes = [];
  // (a hole's floor and roof are read off the grid, not the triangles: they are asked for thousands of times)
  const hole = (b, deep, base, late = false) => { const low = (x, z) => G.low(x, z) ?? base; holes.push({ x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1, late, top: base + deep + 0.25, floor: low, roof: (x, z) => Math.max(low(x, z) + 0.06, Math.min(base + deep, (G.high(x, z) ?? base + 0.1) - 0.05)) }); };
  // (a nose leg in each of two hulls: the left one is the right one again, moved across along the hinge line they share, and of one piece with it)
  let across = 0; const twice = g => { const c = g.clone(); c.translate(-2 * across, 0, 0); return K.merge([g, c]); };
  const mover = (name, geo, hinge, drive, material) => { out[name] = across ? twice(geo) : geo; out.hinges[name] = hinge; out.drives[name] = drive; if (material) out.materials[name] = material; };
  // one leg built: `F` is how it folds (the right leg's, mirrored here for the left one)
  const leg = (name, tag, P, sign, F) => {
    across = sign ? 0 : P.x ?? 0;
    const st = sign < 0 ? stand(P, sign, F.h) : F.st, T = st.top, a = sign < 0 ? [F.axis[0], -F.axis[1], -F.axis[2]] : F.axis;
    const g = K.gearLeg({ top: T, foot: st.foot, r: P.r, w: P.w, wheels: st.wheels, side: st.side, tube: st.tube, link: F.link, lamp: st.lamp, seg: S.seg ?? 30, foot2: !!HOOKS[id], base: st.base, rings: !!sign && !FITS[id],          // (tie-down eyes: the second ten are short of triangles, or have their own)
      brace: off3(T, a, 0.12), jack: off3(T, a, -0.12) });                    // (its two stays end ON the hinge line, so they turn with it and go nowhere)
    // The leg rides a bush that rides the hinge pin. Pin and bush each turn three quarters of the fold, and the
    // leg turns back on them until a third of the travel is done. The three together: the leg does not move until
    // the doors are open (gear 0 to 1/3), then swings all the way down (1/3 to 1), and no piece turns more than a
    // quarter turn on its own hinge. Pin and bush are plain tubes along the hinge: their own turning is not seen.
    const k = 0.75 * F.turn, pinName = `${name}Pin${tag}`, bushName = `${name}Bush${tag}`, zero = () => new THREE.Vector3(0, 0, 0);
    const pin = K.swing([K.rod(off3(T, a, -0.15), off3(T, a, 0.15), st.tube * 0.9, 6)], T, a), bush = K.swing([K.rod(off3(T, a, -0.06), off3(T, a, 0.06), st.tube * 1.45, 6)], T, a);
    mover(pinName, pin.moving, pin.hinge, { gear: -k, max: k + 0.01 }, 'gear');
    mover(bushName, bush.moving, { origin: zero(), axis: bush.hinge.axis }, { gear: -k, max: k + 0.01, parent: pinName }, 'gear');
    const holed = K.merge([g.tyre, wheelHoles(g.contacts, P.r, P.w)]);
    for (const [n, geo, material] of [[`${name}Leg${tag}`, g.leg, 'gear'], g.foot ? null : [`${name}Tyre${tag}`, holed, 'tyre']].filter(Boolean)) {
      const s = K.stow([geo], T, a, F.turn);
      mover(n, s.moving, { origin: zero(), axis: s.hinge.axis }, { gear: 2 * k, max: k * 2 / 3, parent: bushName }, material);
    }
    // Each leg's foot (piston, scissor link, axle, wheels) slides along its leg: the main ones on `press`, the nose one on `dip` (metres,
    // up the leg positive: src/aircraft/touch.js) and on the catapult's `squat`. A mover can only turn, so it turns by a hair about a
    // hinge FAR metres away, square to the leg: over 15 cm that is a straight line. The tyre turns on the foot's axle (`spin`, `spinN`),
    // and the launch bar hangs on the nose foot, let down by an input of its own (`bar`).
    if (g.foot) {
      const FAR = 40, A = new THREE.Vector3(...a), at = p => new THREE.Vector3(p[0] - T[0], p[1] - T[1], p[2] - T[2]).applyAxisAngle(A, F.turn), dir = new THREE.Vector3(...g.along).applyAxisAngle(A, F.turn), square = A.clone().addScaledVector(dir, -A.dot(dir)).normalize(), axle = at(g.axle), O = axle.clone().addScaledVector(dir.cross(square), -FAR), foot = `${name}Foot${tag}`;
      const s = K.stow([g.foot], T, a, F.turn).moving; s.translate(-O.x, -O.y, -O.z);
      mover(foot, s, { origin: O.clone(), axis: square }, { ...(sign ? { press: -1 / FAR } : { squat: -SQUAT / FAR, dip: -1 / FAR }), max: 0.3 / FAR, parent: `${name}Leg${tag}` }, 'gear');
      // (a beam with two pairs: each pair turns on its own axle, `mainTyreR` the front one and `mainTyreAftR` the other)
      for (const [i, W] of (g.pairs ?? [{ at: g.axle, tyre: holed }]).entries()) {
        const c = at(W.at), t = K.stow([W.contacts ? K.merge([W.tyre, wheelHoles(W.contacts, P.r, P.w)]) : W.tyre], T, a, F.turn).moving; t.translate(-c.x, -c.y, -c.z);
        mover(`${name}Tyre${i ? 'Aft' : ''}${tag}`, t, { origin: c.sub(O), axis: new THREE.Vector3(1, 0, 0).applyAxisAngle(A, F.turn) }, { [sign ? 'spin' : 'spinN']: -1, max: 1.3, parent: foot }, 'tyre');
      }
      if (sign) { /* (only the nose leg has the bar) */ } else {
      const B = launchBar({ C: g.axle, r: P.r, w: P.w, fork: g.fork }), bar = K.stow(B.pieces, B.pivot, [1, 0, 0], B.up).moving;
      mover('launchBar', K.preTurn(bar, A, F.turn), { origin: at(B.pivot).sub(O), axis: new THREE.Vector3(1, 0, 0) }, { bar: -1.45 * B.up, max: B.up, parent: 'noseFoot' }, 'gear');          // (down when the leg has given two thirds: the ship then takes up the slack)
      }
    }
    out.anchors.gear.push(...g.contacts, ...(across ? g.contacts.map(c => [c[0] - 2 * across, c[1], c[2]]) : []));
    const pair = across > 0; across = 0;
    // Two doors over the bay, cut to the skin, each hinged on its outer long edge. They are fully open after the
    // first third of the travel down, and close over the stowed leg in the last third of the travel up.
    const b = sign < 0 ? { x0: -F.bay.x1, x1: -F.bay.x0, z0: F.bay.z0, z1: F.bay.z1 } : { ...F.bay };
    // (a door stays on the skin, and off the body's steep sides: an edge is pulled in until the skin there is no
    // more than 0.25 m above the skin in the middle of the bay)
    const zm0 = (b.z0 + b.z1) / 2, floor = (G.low((b.x0 + b.x1) / 2, zm0) ?? st.skin) + 0.25, edge = P.edge ?? 0, onSkin = (x, z) => { const y = G.low(x, z), q = edge ? G.low(x + Math.sign(x - (b.x0 + b.x1) / 2) * edge, z) : y; return y !== null && q !== null && y < floor; };
    for (let i = 0; i < 20 && b.x1 - b.x0 > 0.3 && !(onSkin(b.x0, b.z0) && onSkin(b.x0, b.z1) && onSkin(b.x0, zm0)); i++) b.x0 += 0.02;
    for (let i = 0; i < 20 && b.x1 - b.x0 > 0.3 && !(onSkin(b.x1, b.z0) && onSkin(b.x1, b.z1) && onSkin(b.x1, zm0)); i++) b.x1 -= 0.02;
    const known = new Map(), sk = (x, z) => { const k = x.toFixed(4) + ',' + z.toFixed(4); let y = known.get(k); if (y === undefined) known.set(k, y = skinY(x, z, st.skin)); return y; };
    // the well: as deep as the hinge needs, and never through the skin above it
    const deep = Math.max(0.4, F.h + 0.1), roof = (x, z) => { const lo = sk(x, z), hi = G.high(x, z) ?? lo; return Math.max(lo + 0.04, Math.min(floor - 0.25 + deep, hi - 0.05)); };
    const dig = b => { const w = K.well({ ...b, skinY: sk, roof, pipes: sign ? 4 : 3, every: S.every }); wells.push(...w.dark.map((g, i) => tagWall(g, sk, i < 4 ? 0 : b.z1 - b.z0 >= b.x1 - b.x0 ? 0.33 : 0.67, primer))); ribs.push(...w.metal.map(g => (primer ? K.flat(g, 0.5, 0.5 + primer) : g))); hole(b, deep, floor - 0.25); };
    dig(b); if (pair) dig({ ...b, x0: -b.x1, x1: -b.x0 });
    // A door rides a thin hinge rod that turns the same way a little further; the door turns back on it for the
    // first 3.5% of the travel. Together: shut until 0.035, wide open at a third, and open from there down.
    const door = (n, box, edge) => {
      const d = K.gearDoor({ ...box, edge, skinY: sk, lift: 0.02, open: 79 * DEG, lined: true }), o = d.hinge.origin, ax = d.hinge.axis, len = 0.08;      // (a short knuckle just inside the skin: a long straight rod would leave a curved belly)
      const A = d.open / (1 / 3 - 0.035), wait = Math.abs(A) * 0.035, at = k => [o.x + ax.x * k, o.y + 0.03, o.z + ax.z * k];
      const rod = K.swing([K.rod(at(-len), at(len), 0.011, 3)], [o.x, o.y, o.z], [ax.x, ax.y, ax.z]);
      // (its lining rides the rod, which wears the legs' paint: turned back by the wait, so that the two are one from the moment it opens)
      if (primer) for (let i = 0, U = d.lining.attributes.uv; i < U.count; i++) U.setY(i, U.getY(i) + primer);
      rod.moving = K.merge([rod.moving, K.preTurn(d.lining, ax, -Math.sign(A) * wait)]);
      mover(`${n}Hinge`, rod.moving, rod.hinge, { gear: A, max: Math.abs(d.open) + wait }, 'gear');
      mover(n, d.moving, { origin: new THREE.Vector3(0, 0, 0), axis: ax }, { gear: -A, max: wait, parent: `${n}Hinge` }, null);
    };
    // (`F.doors`: both, or only the one on the low or the high edge; the left leg's are the right leg's mirrored)
    const alongZ = b.z1 - b.z0 >= b.x1 - b.x0, flip = alongZ && sign < 0, one = F.doors === 'both' ? null : (F.doors === 'low') !== flip ? 'low' : 'high';
    if (alongZ) {
      const xm = one === 'low' ? b.x1 : one === 'high' ? b.x0 : (b.x0 + b.x1) / 2, low = sign ? (sign > 0 ? 'In' : 'Out') + tag : 'L', high = sign ? (sign > 0 ? 'Out' : 'In') + tag : 'R';
      if (one !== 'high') door(`${name}Door${low}`, { x0: b.x0, x1: xm, z0: b.z0, z1: b.z1, nx: one ? 4 : 2, nz: 5 }, 'x0');
      if (one !== 'low') door(`${name}Door${high}`, { x0: xm, x1: b.x1, z0: b.z0, z1: b.z1, nx: one ? 4 : 2, nz: 5 }, 'x1');
      if (pair && one !== 'high') door(`${name}Door${low}2`, { x0: -xm, x1: -b.x0, z0: b.z0, z1: b.z1, nx: one ? 4 : 2, nz: 5 }, 'x1');
      if (pair && one !== 'low') door(`${name}Door${high}2`, { x0: -b.x1, x1: -xm, z0: b.z0, z1: b.z1, nx: one ? 4 : 2, nz: 5 }, 'x0');
    } else {
      const zm = one === 'low' ? b.z1 : one === 'high' ? b.z0 : (b.z0 + b.z1) / 2;
      if (one !== 'high') door(`${name}DoorFront${tag}`, { x0: b.x0, x1: b.x1, z0: b.z0, z1: zm, nx: 5, nz: one ? 4 : 2 }, 'z0');
      if (one !== 'low') door(`${name}DoorBack${tag}`, { x0: b.x0, x1: b.x1, z0: zm, z1: b.z1, nx: 5, nz: one ? 4 : 2 }, 'z1');
    }
  };
  const nose = solve(S.nose, 0, S.fold?.nose), main = solve(S.main, 1, S.fold?.main);
  const note = F => ({ h: F.h, axis: F.axis, turn: F.turn, margin: F.margin, bay: F.bay, doors: F.doors, found: F.found, searched: F.searched });
  GEAR_FOLDS[id] = { nose: note(nose), main: note(main) };
  yield; leg('nose', '', S.nose, 0, nose);
  yield; leg('main', 'R', S.main, 1, main);
  yield; leg('main', 'L', S.main, -1, main);
  yield;
  const still = () => ({ origin: new THREE.Vector3(0, 0, 0), axis: new THREE.Vector3(1, 0, 0) });
  mover('darkWells', K.merge(wells), still(), { gear: 1e-5, max: 1e-4 }, 'gear');        // (painted by gear-look.js: pale at the edge, dark at the roof)
  mover('wellFrames', K.merge(ribs), still(), { gear: 1e-5, max: 1e-4 }, 'gear');
  yield;
  // Weapon bays (round 11), for a shape that gives `bays`: [{ x0, x1, z0, z1, deep }], seen from above (and, for one short of triangles, `every`: metres
  // from frame to frame, `pipes`, `nz`: how often a door is bent along its length; `every` in a gear row does the same for the wheel wells). The same cut and the
  // same well as over the wheels, under two long doors hinged on its outer edges and driven by `bay` (0 shut, 1 open:
  // Inputs in src/jet-mount.js opens it for a shot). Not drawn, and the skin whole, while it is shut and the wheels are up.
  // (`saw`, round 17: both ends of the doors and of the opening are saw teeth so many metres deep, one tooth to a door, as on an aircraft that hides from radar)
  const inBay = [], bayRibs = [], teeth = [];
  for (const [i, b] of (shape.bays ?? []).entries()) {
    if (i) yield;
    const sk = (x, z) => skinY(x, z, -b.deep), base = sk((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2), roof = (x, z) => Math.max(sk(x, z) + 0.04, Math.min(base + b.deep, (G.high(x, z) ?? 9) - 0.06));
    const w = K.well({ pipes: 4, every: 0.5, ...b, skinY: sk, roof }); inBay.push(...w.dark.map((g, k) => tagWall(g, sk, k < 4 ? 0 : 0.33, primer))); bayRibs.push(...w.metal); hole(b, b.deep, base, true);
    const xm = (b.x0 + b.x1) / 2;
    for (const [side, x0, x1, edge] of [['L', b.x0, xm, 'x0'], ['R', xm, b.x1, 'x1']]) {
      // (shut, it reaches a finger's width in under the skin round it: edge to edge, the well showed through the seam as a row of black beads)
      const lap = 0.008, ends = b.saw ? 0 : lap, d = K.gearDoor({ x0: side === 'L' ? x0 - lap : x0, x1: side === 'L' ? x1 : x1 + lap, z0: b.z0 - ends, z1: b.z1 + ends, nx: b.saw ? 4 : 3, nz: b.nz ?? 8, edge, skinY: sk, lift: 0, sunk: 0.003, open: 84 * DEG }), notch = b.saw ?? 0;
      if (notch) teeth.push(...toothed(d.moving, d.hinge.origin, { x0, x1, z0: b.z0, z1: b.z1, deep: notch, skinY: sk }));
      const ribbed = K.merge([d.moving, ...K.doorFrame({ x0, x1, z0: b.z0 + notch, z1: b.z1 - notch, skinY: sk, edge, hinge: d.hinge.origin })]);
      if (side === 'L') ribbed.userData.gaps = K.sawn({ ...b, uv: K.uvBottom, ...(b.saw ? { teeth: 2, deep: b.saw } : { teeth: b.x1 - b.x0 > 0.8 ? 6 : 4 }), mid: true });      // (where the shut doors meet the skin, for the painter: saw teeth before and behind)
      mover(`bayDoor${i || ''}${side}`, ribbed, d.hinge, { bay: d.open, max: Math.abs(d.open) + 0.01 }, null);
    }
  }
  if (inBay.length) { mover('bayWell', K.merge([...inBay, ...bayRibs]), still(), { bay: 1e-5, max: 1e-4 }, 'gear'); if (teeth.length) mover('bayTeeth', K.merge(teeth), still(), { bay: 1e-5, max: 1e-4 }, null); }
  yield;
  out.skin = K.openings(shape.skin, holes);
  yield;
  // the hook under the tail, for a ship's deck (src/aircraft/hook.js), and the slot it lies in
  if (HOOKS[id]) {
    const h = tailHook({ ...HOOKS[id], skinY: (x, z) => skinY(x, z, -0.8), ground });
    mover('hook', h.moving, h.hinge, { hook: h.turn, max: h.turn }, null); out.anchors.hook = h.bite;
    out.dark = K.merge([shape.dark, h.slot]);
  }
  return out;
}
