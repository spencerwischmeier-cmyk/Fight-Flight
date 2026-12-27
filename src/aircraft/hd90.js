// The HD-90 Stormglass: a dart that rides its own shock wave: the fastest of all. An invented design (round 15).
// Everything about it comes from heat and speed. Seen from above one long arrowhead; from ahead a flat V: the belly is two
// planes that meet in a shallow keel, the edges are knife sharp in front and a hand thick behind. The last metre of each
// side hangs on a long hinge and turns down 60 degrees as it gets fast. A ramp intake as wide as the body lies under the
// belly, its trunk runs back to one wide mouth with a row of four lined cells in it (two an engine: hd90-tail.js), and the lower lip of that mouth is a
// flap that helps to pitch. Two short fins lean outward on the back. The pilot sits under two flat three-cornered panes let
// into the back, with a visor that rises ahead of them when it is fast. Nose and edges are laps of black carbon with a gap to grow in.
// docs/AIRCRAFT.md says what build() must return; the kit in src/airframe-kit.js makes the pieces.
import * as THREE from 'three';
import * as K from '../airframe-kit.js';
import { flatScreen, pane } from './panes.js';
import { aerial, vents } from './vents.js';
import { door } from './ashwing.js';
import { hotEnd } from './hd90-tail.js';

const { DEG, lerp, clamp, uvTop, uvBottom, DARK_UV } = K;
const gauss = x => Math.exp(-x * x);
const ramp = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// (down the mouth: how far round and how deep, for src/aircraft/duct-look.js)
const INSIDE = (x, y, z) => [2.5 + 0.2 * x, clamp((z + 1.15) / 2.07, 0.03, 0.99)];
const top = (x, y, z) => uvTop(x, z), bottom = (x, y, z) => uvBottom(x, z);
// a line through points that never swings past them
function curve(p) {
  const n = p.length - 1, d = p.slice(1).map((b, i) => (b[1] - p[i][1]) / (b[0] - p[i][0]));
  const m = p.map((_, i) => (i === 0 ? d[0] : i === n ? d[n - 1] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i])));
  return z => {
    if (z <= p[0][0]) return p[0][1] + d[0] * (z - p[0][0]); if (z >= p[n][0]) return p[n][1];
    let i = 0; while (i < n - 1 && z > p[i + 1][0]) i++;
    const h = p[i + 1][0] - p[i][0], t = (z - p[i][0]) / h, u = 1 - t;
    return p[i][1] * u * u * (1 + 2 * t) + m[i] * h * t * u * u + p[i + 1][1] * t * t * (3 - 2 * t) - m[i + 1] * h * t * t * u;
  };
}

// ---- the body, as heights over the ground plan
const NOSE_Z = -9.9, TAIL_Z = 8.3, END = 9.1, LIP = 9.22;            // the nose, where the pipes begin, where the skin ends, where the frame ends
const HX = 3.2, HZ0 = 2.6, HZ1 = 8.7, OUT = 4.2;                      // the tips' hinge line, and how far out they reach
const CX = 2.1, EZ = 7.2;                                             // outboard of CX the body stops at EZ and the elevons begin
const wide = z => (z < HZ0 ? HX * Math.pow(Math.max(0.003, (z - NOSE_Z + 0.04) / (HZ0 - NOSE_Z + 0.04)), 0.77) : HX);
const edgeY = curve([[-9.9, -0.66], [-7.5, -0.45], [-5, -0.31], [-2, -0.22], [2.6, -0.14], [9.1, -0.1]]);        // the plane of the edges
const edgeT = curve([[-9.9, 0.012], [-4, 0.016], [0, 0.026], [2.6, 0.05], [5.5, 0.1], [9.1, 0.15]]);             // half as thick as the edge is
const backY = curve([[-9.9, -0.64], [-8.8, -0.42], [-7.5, -0.18], [-6, 0.045], [-4.2, 0.33], [-2, 0.56], [0.5, 0.7], [3, 0.74], [5.5, 0.68], [7.5, 0.52], [9.1, 0.26]]);
const keelY = curve([[-9.9, -0.68], [-8.5, -0.73], [-6.5, -0.79], [-4, -0.88], [-1.5, -0.93], [2, -0.95], [9.1, -0.8]]);
const deckY = curve([[6.6, 0.44], [7.6, 0.34], [9.1, 0.16]]);                                                      // the flat roof of the pipes' frame
// (round 17: a spine behind the hood and a shoulder over each engine: from the side and in a low sun its back was one flat iron)
const topY = (z, x) => {
  const w = wide(z), xh = Math.min(1, Math.abs(x) / w), e = edgeY(z) + edgeT(z), p = Math.pow(1 - xh * xh, 1.5);
  const y = e + (backY(z) - e) * p + (0.19 * ramp(-1.2, 3.8, z) * gauss((Math.abs(x) - 1.02) / 0.46) + 0.21 * ramp(-3.4, -0.6, z) * (1 - ramp(2.5, 7.6, z)) * gauss(x / 0.36)) * p;
  const k = ramp(7.2, 8.8, z);
  return k ? lerp(y, deckY(z) - 0.09 * clamp((Math.abs(x) - 1.9) / 0.2, 0, 1) ** 2, k) : y;
};
const bottomY = (z, x) => { const w = wide(z), xh = Math.min(1, Math.abs(x) / w), e = edgeY(z) - edgeT(z), k = 0.05; return e + (keelY(z) - e) * (1 - (Math.sqrt(xh * xh + k * k) - k) / (Math.sqrt(1 + k * k) - k)); };
const fus = z => ({ w: wide(z), yc: edgeY(z), yt: backY(z), yb: keelY(z) });
const BODY = { fus, sec: fus, topY, bottomY, noseZ: NOSE_Z, tailZ: END };
// a sheet of the skin, lit by its own curve and not by the triangles laid on it
function sheet(rows, up, uv) {
  const g = K.surface(rows, uv, [0, up, 0]), P = g.attributes.position, N = g.attributes.normal, f = up > 0 ? topY : bottomY, h = 3e-3;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), z = P.getZ(i), a = Math.abs(x), s = x < 0 ? -1 : 1, y = f(z, x), dx = a > h ? (y - f(z, x - s * h)) / (s * h) : 0, dz = (f(z + h, x) - y) / h, l = Math.hypot(dx, 1, dz);
    N.setXYZ(i, -up * dx / l, up / l, -up * dz / l);
  }
  return g;
}
// (round 20: what lies on the skin a centimetre proud, a strap, a lap of carbon, a bead: its edges are narrower than a dot, and with a light of their own each was a dotted line, black on one
// side and white on the other. `lie` turns the light of all of it by `k` of the way to that of the skin under it)
const lie = (g, up, k = 1) => {
  const P = g.attributes.position, N = g.attributes.normal, f = up > 0 ? topY : bottomY, h = 3e-3;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), a = Math.abs(x), s = x < 0 ? -1 : 1, y = f(z, x), dx = a > h ? (y - f(z, x - s * h)) / (s * h) : 0, dz = (f(z + h, x) - y) / h, l = Math.hypot(dx, 1, dz), n = [N.getX(i), N.getY(i), N.getZ(i)].map((q, j) => lerp(q, up * [-dx, 1, -dz][j] / l, k)), m = Math.hypot(...n) || 1; N.setXYZ(i, n[0] / m, n[1] / m, n[2] / m); }
  return g;
};
// (`soft`: a thin plate's rear edge, a centimetre high, wears the light of its upper side: with its own it was a dashed line)
const soft = (g, on) => { if (on) { const N = g.attributes.normal; for (let i = 0; i < N.count; i++) N.setXYZ(i, 0, 1, 0); } return g; };
// a closed block between an upper and a lower grid of the same size (rows run aft, columns run outward)
function block(up, lo, uvUp, uvDown, wall = {}) {
  const R = up.length - 1, C = up[0].length - 1, col = (g, c) => g.map(r => r[c]), s = Math.sign(up[0][C][0] - up[0][0][0]) || 1;
  return [K.surface(up, uvUp, [0, 1, 0]), K.surface(lo, uvDown, [0, -1, 0]), soft(K.surface([up[R], lo[R]], wall.aft ?? uvUp, [0, 0, 1]), wall.soft), ...(wall.fore === null ? [] : [K.surface([up[0], lo[0]], wall.fore ?? uvUp, [0, 0, -1])]),
    K.surface([col(up, 0), col(lo, 0)], wall.in ?? DARK_UV, [-s, 0, 0]), K.surface([col(up, C), col(lo, C)], wall.out ?? uvUp, [s, 0, 0])];
}
const plan = (z0, z1, n, x0, x1, m, y) => Array.from({ length: n + 1 }, (_, i) => { const z = lerp(z0, z1, i / n); return Array.from({ length: m + 1 }, (_, j) => { const x = lerp(x0, x1, j / m); return [x, y(z, x), z]; }); });

// ---- the trunk under the belly: from the mouth, as wide as the body there, to the pipes' frame
const floorY = curve([[-1.3, -1.2], [0.5, -1.31], [2.5, -1.34], [5.5, -1.33], [7.4, -1.18], [9.1, -0.92]]);
const sideX = curve([[-1.3, 1.86], [1, 2.0], [4, 2.04], [7, 2.08], [9.1, 2.08]]);
const MOUTH = -1.3, SWEPT = 1.35;              // the lower lip, and how far ahead of it the side walls start
const trunkY = (z, x) => { const X = sideX(z), a = Math.abs(x); return a > X ? bottomY(z, x) : floorY(z) + 0.13 * Math.max(0, (a - X + 0.13) / 0.13) ** 2.2; };

// ---- pipes: two engines, each blowing through two broad cells side by side
const PIPE_X = 1.03, PIPE_Y = -0.35, FIRE_X = [0.54, 1.52];

// ---- the tips, that hang on the side of the body
const tipLE = d => lerp(HZ0, 6.35, d), tipTE = d => lerp(HZ1, 8.45, d);
const FIN = { x: 1.62, z0: 5.05, z1: 8.45, tz0: 7.32, tz1: 8.86, high: 1.72, lean: 25 * DEG };

// ---- the cockpit
const HEAD_Z = -4.25;
const CAN = flatScreen(K.hood({ topY, z0: -6.15, z1: -0.9, crown: [-4.15, 0.81], wide: [-4.45, 0.45], end: [-3.1, 0.675, 0.37], lean: 34, bend: 0.95, blunt: 0.8, tail: 0.4 }), { bowZ: -4.92, zF: -5.8, low: 0.09, high: 0.36, split: true });
const HEAD = [0, topY(HEAD_Z, 0) + 0.19, HEAD_Z];

const RINGS = [-9.9, -9.84, -9.7, -9.45, -9.1, -8.7, -8.2, -7.7, -7.2, -6.7, -6.2, -5.7, -5.2, -4.7, -4.2, -3.6, -3, -2.4, -1.8, -1.2, -0.6, 0, 0.65, 1.3, 1.95, 2.6, 3.3, 4, 4.7, 5.4, 6, 6.6, 7.2];

export function* steps({ far = false } = {}) {
  const plain = K.GRADE.plain, rings = far ? [-9.9, -9, -7, -4.5, -1.3, 2.6, 7.2] : plain ? RINGS.filter((_, i) => i % 2 === 0) : RINGS;
  const skin = [], dark = [], noz = [], bores = [], discs = [], flames = [], lights = [], hinges = {}, drives = {}, materials = {}, out = {};
  const mover = (name, pieces, origin, axis, drive) => { const m = K.swing(pieces, origin, axis); out[name] = m.moving; hinges[name] = m.hinge; drives[name] = drive; };

  // ---- the skin: top and belly to the elevons' hinge, then the middle on to the pipes' frame
  const M = far ? 6 : plain ? 14 : 32, across = z => Array.from({ length: M + 1 }, (_, c) => { const t = 2 * c / M - 1; return wide(z) * Math.sign(t) * (0.45 * Math.abs(t) + 0.55 * Math.sin(Math.abs(t) * Math.PI / 2)); });
  skin.push(sheet(rings.map(z => across(z).map(x => [x, topY(z, x), z])), 1, top));
  yield;
  // (the belly: whole as far as the mouth, and behind it only what is seen outside the trunk, or it would stand in the pipes)
  const cut = far ? -1.3 : plain ? 1.3 : 1.3, mouthOn = rings.filter(z => z >= cut - 1e-6);
  skin.push(sheet(rings.filter(z => z <= cut + 1e-6).map(z => across(z).map(x => [x, bottomY(z, x), z])), -1, bottom));
  for (const s of [1, -1]) skin.push(sheet(mouthOn.map(z => Array.from({ length: M / 4 + 1 | 0 }, (_, c) => { const x = s * lerp(wide(z), sideX(z) - 0.12, c / (M / 4 | 0)); return [x, bottomY(z, x), z]; })), -1, bottom));
  yield;
  // (the very point: a small round lip between the two sheets)
  if (!far) { const z = NOSE_Z, f = [0.98, 0.5, 0, -0.5, -0.98].map(t => t * wide(z)); skin.push(K.surface([f.map(x => [x, topY(z, x), z]), f.map(x => [x * 0.9, edgeY(z), z - 0.022]), f.map(x => [x, bottomY(z, x), z])], top, [0, 0, -1])); }
  const aft = far ? 2 : 8, wideAft = far ? 4 : plain ? 10 : 22;
  skin.push(sheet(plan(EZ, END, aft, -CX, CX, wideAft, topY), 1, top));
  yield;
  for (const s of [1, -1]) {
    // the edge itself: a rounded bead from the nose to the tip's hinge, never a ruled line
    const edge = rings.filter(z => z <= HZ0 + 1e-6);
    if (!far) skin.push(K.surface(edge.map(z => { const w = wide(z), y = edgeY(z), t = edgeT(z); return [1, 0.6, 0, -0.6, -1].map(k => [s * (w + t * 0.9 * Math.sqrt(1 - k * k)), y + k * t, z]); }), (x, y, z) => uvTop(s * (wide(z) - 0.03), z), [s, 0, 0]));
    // the side of the middle part, behind the elevon's hinge, and the step down to the elevon
    skin.push(K.surface(Array.from({ length: aft + 1 }, (_, i) => { const z = lerp(EZ, END, i / aft); return [1, 0.5, 0].map(k => [s * CX, lerp(bottomY(z, CX) - 0.04, topY(z, CX), k), z]); }), (x, y, z) => uvTop(x + s * 0.02, z), [s, 0, 0]));
  }
  // under the frame: the trunk's floor goes on to the end (the trunk below joins it)
  yield;

  // ---- the trunk
  { const zs = far ? [-1.3, 2, 7, END] : [-1.3, -1.285, -1.2, -0.9, -0.4, 0.4, 1.4, 2.6, 4, 5.4, 6.6, 7.4, 8.2, 8.7, END], ks = far ? [1, 0.98, 0, -0.98, -1] : [1.045, 1.012, 1, 1, 1, 0.985, 0.955, 0.9, 0.62, 0.31, 0, -0.31, -0.62, -0.9, -0.955, -0.985, -1, -1, -1, -1.012, -1.045];
    const n = ks.length, rows = zs.map((z, r) => ks.map((k, c) => {
      const X = sideX(z), x = clamp(k, -1, 1) * X, j = Math.min(c, n - 1 - c), roof = bottomY(z, X) + 0.02;
      // up the wall: flared into the belly, plain wall, the turn into the floor
      let y = far ? (j === 0 ? roof : floorY(z)) : j === 0 ? roof - 0.02 : j === 1 ? roof - 0.045 : j < 5 ? lerp(roof - 0.09, floorY(z) + 0.13, (j - 2) / 2) : trunkY(z, x);
      const px = !far && j < 2 ? Math.sign(k) * X * lerp(Math.abs(k), 1, ramp(4.5, 7, z)) : x, back = 1 - ramp(-1.2, 0.9, z);
      const up = clamp((y - floorY(z)) / (roof - floorY(z)), 0, 1);
      if (r === 0) y += 0.012 * (1 - up);
      return [px, j < 2 && !far ? (j ? Math.min(y, bottomY(z - SWEPT * up * back, px) - 0.03) : bottomY(z - SWEPT * up * back, px) + 0.05) : y, z - SWEPT * up * back];
    }));
    skin.push(K.surface(rows, bottom, [0, -1, 0]));
    if (!far) {
      // inside the mouth: the same walls a finger further in, dark after the first hand's breadth; a dark roof and an end
      const inn = [0, 0.16, 0.9, 2.2].map((d, i) => rows[0].slice(2, n - 2).map(p => [p[0] * (1 - 0.03 / 1.86) , p[1] + (Math.abs(p[0]) < 1.8 ? 0.035 : 0.01) + d * 0.02, i === 3 ? 0.9 : p[2] + d]));
      skin.push(K.surface([rows[0].slice(2, n - 2), inn[0], inn[1]], bottom, [0, 1, 0]));
      dark.push(K.surface(inn.slice(1), INSIDE, [0, 1, 0]));
      dark.push(K.surface(plan(-1.15, 0.92, 3, -1.86, 1.86, 8, (z, x) => bottomY(z, x) - 0.035), INSIDE, [0, -1, 0]));
      dark.push(K.surface([[-1.9, 1.9].map(x => [x, -0.2, 0.9]), [-1.9, 1.9].map(x => [x, -1.3, 0.9])], INSIDE, [0, 0, -1]));
      // the plates that part it: a thick one on the keel and one in the middle of each side, their front edges raked like the walls
      for (const [x, t] of [[0, 0.075], [0.93, 0.03], [-0.93, 0.03]]) {
        const f = (d, k) => { const z = MOUTH + d - SWEPT * 0.82 * k, y = lerp(floorY(MOUTH) + 0.02, bottomY(z, x) + 0.02, k); return [y, z]; };
        const face = q => [0, 0.1, 0.9, 2.1].map((d, i) => [0, 0.5, 1].map(k => { const [y, z] = f(d, k); return [x + q * (i ? t : 0.004), y, z]; }));
        for (const q of [1, -1]) { const g = face(q); skin.push(K.surface(g.slice(0, 3), bottom, [q, 0, 0])); dark.push(K.surface(g.slice(2), INSIDE, [q, 0, 0])); }
      }
    } }
  yield;

  // ---- the frame round the pipes: worn metal, sharp corners, a post between the engines and two vanes in each
  if (far) noz.push(...block(plan(END, LIP, 1, -CX, CX, 1, () => 0.13), plan(END, LIP, 1, -CX, CX, 1, () => -0.9), top, bottom));
  else {
    // (round 16: a rim a hand thick, a row of four lined cells behind it: src/aircraft/hd90-tail.js)
    const T = deckY(END) - 0.004, B = floorY(END) + 0.004, hot = hotEnd({ T, B, CX, END, LIP, plain });
    skin.push(...hot.skin); noz.push(...hot.noz); dark.push(...hot.dark); bores.push(...hot.bores); discs.push(...hot.discs); flames.push(...hot.flames);
    yield;
    // the frame's lower lip: one flap as wide as both pipes, for pitch; in full burner it opens a little
    const fy = B - 0.002, F0 = LIP + 0.08, FC = plain ? 6 : 16, fl = t => fy + 0.014 - 0.02 * t, end = x => 9.84 + 0.07 * Math.sin(Math.PI * Math.min(1, Math.abs(x) / CX));
    const plate = up => (plain ? [0, 1] : [0, 0.12, 0.5, 0.93, 1]).map(t => Array.from({ length: FC + 1 }, (_, c) => { const x = lerp(-2.0, 2.0, c / FC), r = t > 0.95 ? 0.4 : 1; return [x, fl(t) - lerp(0.044, 0.016, t) * (1 - up * r) , lerp(F0, end(x), t)]; }));
    mover('bodyFlap', block(plate(1), plate(-1), (x, y, z) => uvTop(x, z - 0.62), bottom, { in: top, soft: true }), [0, fy - 0.02, F0], [1, 0, 0], { pitch: -14 * DEG, thrust: 5 * DEG, max: 20 * DEG });
  }
  yield;

  for (const s of [1, -1]) {
    const side = s > 0 ? 'R' : 'L';
    // ---- the tip: a blade a metre deep on a long hinge, thick where the body is thick
    const D = far ? [0, 1] : [0, 0.15, 0.45, 0.75, 0.95, 1], C = far ? 2 : 12, hy = z => edgeY(z), round = d => (d > 0.94 ? 0.16 * ((d - 0.94) / 0.06) : 0);
    const tip = up => Array.from({ length: C + 1 }, (_, c) => D.map(d => { const t = c / C, a = tipLE(d) + round(d), b = tipTE(d) - round(d) * 0.6, z = lerp(a, b, t), body = edgeT(z), nose = Math.min(1, 0.12 + (z - a) * 1.6), e = d === 1 ? 0.45 : 1; return [s * lerp(HX + (far ? 0 : 0.012), OUT, d), hy(z) + up * body * lerp(1, 0.34, d) * nose * e, z]; }));
    const tips = block(tip(1), tip(-1), top, bottom, { in: DARK_UV });
    if (far) skin.push(...tips);
    else {
      const a = [HX, hy(HZ0), HZ0], b = [HX, hy(HZ1), HZ1];
      for (let i = 0; i < 3; i++) { const z = 7.0 + i * 0.5, x = lerp(HX, OUT, 0.35 + 0.28 * i), te = lerp(tipTE(0), tipTE(1), 0.35 + 0.28 * i); tips.push(K.flat(K.rod([s * x, hy(z), te - 0.02], [s * x, hy(z) - 0.01, te + 0.22], 0.008, 3))); }
      mover('tip' + side, tips, [s * a[0], a[1], a[2]], [0, b[1] - a[1], b[2] - a[2]], { sweep: -s * 60 * DEG, max: 62 * DEG });
      // its hinge: a barrel in links along the body's side, that the blade turns round
      const N = plain ? 1 : 9, pin = z => Array.from({ length: 7 }, (_, j) => { const q = Math.PI * j / 3, r = edgeT(z) * 0.8; return [s * HX + Math.cos(q) * r, hy(z) + Math.sin(q) * r, z]; });
      dark.push(K.surface([HZ0 - 0.12, 5, HZ1].map(pin), DARK_UV, null, [s * HX, hy(5), 5]));      // (the pin through it: no sky between the links)
      for (let i = 0; i < N; i++) { const z0 = lerp(HZ0 + 0.02, HZ1, i / N) + 0.012, z1 = lerp(HZ0 + 0.02, HZ1, (i + 1) / N) - 0.012, ring = (z, k) => Array.from({ length: 9 }, (_, j) => { const q = Math.PI * 2 * j / 8, r = (edgeT(z) + 0.007) * k; return [s * HX + Math.cos(q) * r, hy(z) + Math.sin(q) * r, z]; });
        skin.push(K.surface([...(i ? [] : [ring(z0 - 0.06, 0.3)]), ring(z0, 0.86), ring(z0 + 0.012, 1), ring(z1 - 0.012, 1), ring(z1, 0.86), ...(i === N - 1 ? [ring(z1 + 0.004, 0.02)] : [])], (x, y, z) => uvTop(s * (HX - 0.03), z), null, [s * HX, hy((z0 + z1) / 2), (z0 + z1) / 2])); }
    }
    yield;

    // ---- the elevon: as thick as the body where it hinges, its front rolled round the hinge, a blunt edge behind
    const xa = s * (CX + 0.004), xb = s * (HX - 0.17), J = far ? 1 : 5, back = far ? HZ1 : 8.78, hz = EZ + 0.03;
    const mid = x => (topY(EZ, x) + bottomY(EZ, x)) / 2, half = x => (topY(EZ, x) - bottomY(EZ, x)) / 2, teY = edgeY(back) - 0.03;
    const face = (up, x) => { const m = mid(x), h = half(x), row = [];
      if (!far) for (const q of [0, 22, 45, 68]) row.push([x, m + up * Math.sin(q * DEG) * h * 0.985, hz - Math.cos(q * DEG) * 0.215]);
      for (const t of far ? [0, 1] : [0, 0.25, 0.6, 1]) row.push([x, lerp(m + up * h * 0.985, teY + up * 0.045, t ** 1.15), lerp(far ? EZ : hz, back, t)]);
      return row; };
    const xs = Array.from({ length: J + 1 }, (_, j) => lerp(xa, xb, j / J)), turn = f => f[0].map((_, i) => f.map(r => r[i]));
    const ele = block(turn(xs.map(x => face(1, x))), turn(xs.map(x => face(-1, x))), top, bottom, { in: top, fore: far ? undefined : null });
    if (far) skin.push(...ele);
    else {
      mover('elevon' + side, ele, [xa, mid(xa), hz], [xb - xa, mid(xb) - mid(xa), 0].map(v => v * s), { pitch: -17 * DEG, roll: -14 * DEG * s, flap: 7 * DEG, max: 30 * DEG });
      // the body's end behind which it turns: hollow and dark, with a lip of skin over it
      const wallAt = (z, q) => xs.map(x => [x, mid(x) + q * half(x) * 0.995, z]);
      dark.push(K.surface([wallAt(EZ - 0.004, 1), wallAt(EZ - 0.26, 0.9), wallAt(EZ - 0.26, -0.9), wallAt(EZ - 0.004, -1)], DARK_UV, [0, 0, 1]));
      // the beam that carries the tip's hinge on past the elevon (two millimetres into the elevon's end: with a finger's gap between them there was a black dashed line down either side of its back)
      const beam = up => [EZ - 0.02, 7.7, 8.3, HZ1].map(z => [xb - s * 0.002, s * HX].map(x => { const q = (z - EZ) / (HZ1 - EZ); return [x, lerp(up > 0 ? topY(EZ, x) : bottomY(EZ, x), edgeY(z) + up * edgeT(z), clamp(q, 0, 1)), z]; }));
      skin.push(...block(beam(1), beam(-1), top, bottom, { in: top, fore: null }));
      for (const x of [2.4, 2.75]) { const f = (z, y) => bottomY(Math.min(z, EZ), s * x); skin.push(K.fairing({ x: s * x, z0: 5.9, z1: 7.35, rx: 0.045, ry: 0.07, skinY: f, up: -1, uv: uvBottom, n: 5, rows: 6 })); }
    }
    yield;

    // ---- the fin: short, thick and leaning out, with a rudder
    const fy = topY(FIN.z1 - 1.2, FIN.x) - 0.1, sn = Math.sin(FIN.lean), cs = Math.cos(FIN.lean), at = v => { const f = v / FIN.high, r = Math.max(0, (f - 0.9) / 0.1) ** 2 * 0.3, le = lerp(FIN.z0, FIN.tz0, f) + r, te = lerp(FIN.z1, FIN.tz1, f), x = s * (FIN.x + sn * v), y = fy + cs * v; return { le: [x, y, le], te: [x, y, te], t: (te - le) * 0.052, s: v }; };
    const fin = K.flyingSurface({ at, spans: far ? [0, FIN.high] : [-0.26, 0.4, 1.1, FIN.high - 0.13, FIN.high - 0.06, FIN.high - 0.02, FIN.high], cut: { a: 0.3, b: 1.44, frac: st => 1 - 0.62 / K.chordOf(st) }, normal: [s * cs, -sn, 0], far, K: far ? 2 : 12, uvUp: (x, y, z) => K.uvTail(z, (y - fy) / cs, s > 0, false), uvDown: (x, y, z) => K.uvTail(z, (y - fy) / cs, s < 0, true) });
    skin.push(...fin.fixed);
    if (fin.moving) { out['rudder' + side] = fin.moving; hinges['rudder' + side] = fin.hinge; dark.push(...fin.dark); const a = fin.hinge.axis; if (a.y < 0) a.negate(); drives['rudder' + side] = { yaw: 24 * DEG, max: 26 * DEG }; }
    yield;
    if (far) continue;
    skin.push(...K.fillet({ body: BODY, at, normal: [s * cs, -sn, 0], from: -0.24, r: 0.16, out: 0.18, to: 0.27, K: plain ? 6 : 12, M: 3, uvUp: top, uvDown: top }));

    // ---- the air brake: a petal on the back either side of the spine
    { const [x0, x1] = s > 0 ? [0.42, 1.2] : [-1.2, -0.42], b = K.airbrake({ x0, x1, z0: 2.7, z1: 4.35, skinY: topY, up: 1, uv: uvTop }); out['brake' + side] = b.moving; hinges['brake' + side] = b.hinge; dark.push(b.well); drives['brake' + side] = { brake: 52 * DEG, max: 55 * DEG }; }
    // ---- the ramp's doors ahead of the mouth: they come down as it gets fast and stand the shock on the lip
    { const [x0, x1] = s > 0 ? [0.1, 1.72] : [-1.72, -0.1], b = K.airbrake({ x0, x1, z0: -4.0, z1: -1.75, skinY: bottomY, up: -1, thick: 0.03, uv: uvBottom, nx: 4, nz: 6 }); out['ramp' + side] = b.moving; hinges['ramp' + side] = b.hinge; dark.push(b.well); drives['ramp' + side] = { sweep: 4.5 * DEG, max: 5 * DEG }; }
    yield;

    // ---- black carbon along the edges, in laps with a gap between them to grow in
    const laps = plain ? 3 : 10, zz = i => lerp(-8.75, HZ0 - 0.02, (i / laps) ** 0.9);
    for (let i = 0; i < laps; i++) {
      const a = zz(i) + 0.008, b = zz(i + 1) - 0.008, n = plain ? 3 : 4, band = z => 0.1 + 0.1 * ramp(-9, -3, z);
      for (const up of [1, -1]) skin.push(lie(K.surface(Array.from({ length: n + 1 }, (_, r) => { const z = r % n === 0 ? lerp(a, b, r / n) : lerp(a + 0.02, b - 0.02, (r - 1) / (n - 2)), w = wide(z), f = up > 0 ? topY : bottomY; return [0, 0.07, 0.5, 1].map(k => { const x = w - band(z) * k; return [s * x, f(z, x) + up * (k === 1 || !k || r % n === 0 ? -0.001 : 0.008), z]; }); }), up > 0 ? top : bottom, [0, up, 0]), up));
    }
    // lamps: a strip on the body's side ahead of the wing, and one on the tip that turns down with it
    lights.push(K.strip([[2.05, -0.6], [2.17, 0]].map(([x, z]) => [s * x, topY(z, x), z]), [[2.12, -0.6], [2.24, 0]].map(([x, z]) => [s * x, topY(z, x), z]), [0, 1, 0]));
    yield;
  }

  // ---- the hot end's roof: long beads pressed into the plates over the pipes, so that they can swell without buckling
  if (!far && !plain) for (const s of [1, -1]) {
    for (let i = 0; i < 7; i++) {
      const x = s * (0.16 + i * 0.205), z0 = 6.35 + 0.05 * Math.abs(i - 3), z1 = 8.72, zs = [z0, z0 + 0.09, 6.9, 7.4, 7.9, 8.3, z1 - 0.09, z1], E = zs.length - 1;
      skin.push(lie(K.surface(zs.map((z, r) => [-0.05, -0.022, 0.022, 0.05].map((d, c) => [x + d, topY(z, x + d) + (r % E && c % 3 ? 0.016 : -0.002), z])), top, [0, 1, 0]), 1, 0.55));
    }
    yield;
    // doors over the engines in the trunk's floor, slots that suck the slow air off the ramp, and slits in the hot end's sides
    skin.push(...[door({ sign: s, x0: 0.34, x1: 1.72, z0: 7.0, z1: 8.0, body: { bottomY: trunkY }, uv: bottom })].flat());
    dark.push(...vents({ x0: s > 0 ? 0.14 : -1.7, x1: s > 0 ? 1.7 : -0.14, z: -1.72, n: 2, gap: 0.09, deep: 0.03, skinY: bottomY, up: -1 }));
    for (let i = 0; i < 6; i++) { const z = 7.75 + i * 0.13, y = -0.16 - i * 0.012; dark.push(K.surface([[s * (CX + 0.004), y, z], [s * (CX + 0.004), y - 0.2, z + 0.09]].map(([x, h, q]) => [[x, h, q], [x, h, q + 0.05]]), DARK_UV, [s, 0, 0])); }
    // slats that let the air of the pipes' jacket out, and straps over the joints across the back
    dark.push(...vents({ x0: s > 0 ? 1.42 : -1.95, x1: s > 0 ? 1.95 : -1.42, z: 3.2, n: 7, gap: 0.13, deep: 0.05, rake: -s * 0.16, skinY: topY }));
    for (const [z, a, b] of [[6.12, 0.1, 1.5], [1.75, 0.55, 2.4], [-1.55, 0.5, 1.75]]) skin.push(lie(K.surface([-0.045, -0.035, 0.035, 0.045].map((d, r) => Array.from({ length: 7 }, (_, c) => { const x = s * lerp(a, b, c / 6), q = z + d + 0.12 * c / 6; return [x, topY(q, x) + (r % 3 && c % 6 ? 0.01 : -0.002), q]; })), top, [0, 1, 0]), 1));
    yield;
  }

  // ---- the nose: a cap of the same carbon, its edge cut like a saw's
  if (!far) {
    const cap = [-9.9, -9.8, -9.6, -9.3, -9.0, -8.95], N = 16;
    for (const up of [1, -1]) skin.push(K.surface(cap.map((z, r) => Array.from({ length: N + 1 }, (_, c) => { const t = 2 * c / N - 1, zz = z + (r >= cap.length - 2 ? 0.1 * (c % 2) : 0), x = t * wide(zz); return [x, (up > 0 ? topY : bottomY)(zz, x) + up * (r === cap.length - 1 || c % N === 0 ? 0.001 : 0.008), zz]; })), up > 0 ? top : bottom, [0, up, 0]));
  }
  yield;
  const can = pane({ hood: CAN, thrift: true, bow: 0.04, slant: 0.3, uvSkin: uvTop, far });
  yield;
  const c = K.crew({ head: HEAD, hood: CAN });
  if (can.fairing) skin.push(can.fairing);
  // behind the two panes the hood is a lid of the body's own skin: glass that size would not last a minute at this speed
  if (!far) {
    const A = plain ? 8 : 16, zs = plain ? [-4.84, -4.4, -3.9, -3.5, -3.13] : [-4.84, -4.6, -4.3, -4, -3.7, -3.4, -3.13], zEnd = (z, a) => z - 0.27 * Math.sin(a) * ramp(-4, -3.13, z);
    const lidRow = (z, l) => Array.from({ length: A + 1 }, (_, c) => { const a = Math.PI * c / A, q = zEnd(z, a), p = CAN.point(q, a), n = CAN.normal(q, a, p), m = Math.hypot(n[0], n[1]) || 1, e = c === 0 || c === A ? -0.004 : l; return [p[0] + n[0] / m * e, p[1] + n[1] / m * e, q]; });
    skin.push(K.surface([lidRow(-4.848, -0.002), ...zs.map(z => lidRow(z, plain ? 0.04 : 0.021)), lidRow(-3.122, -0.002)], (x, y, z) => { const w = CAN.at(z).w; return uvTop((x < 0 ? -1 : 1) * (w + 0.14 + 0.12 * (1 - Math.min(1, Math.abs(x) / w))), z); }, [0, 1, 0]));
    for (const s of [1, -1]) dark.push(K.surface([-4.7, -4.3, -3.9, -3.55].map(z => [0.62, 0.6].map(k => { const p = CAN.point(z, Math.PI / 2 + s * k), n = CAN.normal(z, Math.PI / 2 + s * k, p); return [p[0] + n[0] * 0.026, p[1] + n[1] * 0.026, z]; })), DARK_UV, [0, 1, 0]));      // (the two seams it opens along)
  }
  if (!far) {
    // the visor: a plate ahead of the panes that lies in the back when it is slow and lifts its rear edge when it is fast
    const v = K.airbrake({ x0: -0.36, x1: 0.36, z0: -7.0, z1: -6.12, skinY: topY, up: 1, thick: 0.02, uv: uvTop, nx: 4, nz: 5 });
    out.visor = v.moving; hinges.visor = v.hinge; dark.push(v.well); drives.visor = { sweep: 5 * DEG, max: 6 * DEG };
    dark.push(aerial('puck', 0.9, topY));
    dark.push(...K.probes(BODY, [-7.6, -7.2], 0.7));
  }
  yield;

  Object.assign(out, { skin: K.merge(skin), dark: K.merge(dark.length ? dark : [K.flat(K.rod([0, 0, 0], [0, 0, 0.1], 0.01, 3))]), canopy: can.glass, nozzles: K.merge(noz), discs, hinges, drives, materials });
  if (far) { const w = [[-1.9, 0.02], [1.9, 0.02]].map(([x, y]) => [x, y, LIP + 0.004]), u = w.map(p => [p[0], -0.78, p[2]]); bores.push(K.surface([w, u], () => [0.5, 0.6], [0, 0, 1])); for (const s of [1, -1]) { for (const x of FIRE_X) { const d = new THREE.PlaneGeometry(0.86, 0.6); d.translate(s * x, PIPE_Y, LIP + 0.01); discs.push(d); flames.push([s * x, PIPE_Y, LIP - 0.1]); } } }
  out.bores = K.merge(bores);
  if (!far) Object.assign(out, { frame: can.frame, pilot: c.pilot, seat: K.merge([c.seat, ...can.struts]), lights: K.merge(lights) });

  const tipAt = (s, d, z) => (far ? [s * lerp(HX, OUT, d), edgeY(z), z] : { on: s > 0 ? 'tipR' : 'tipL', at: [s * lerp(HX, OUT, d), edgeY(z), z] });
  out.anchors = {
    eye: new THREE.Vector3(0, HEAD[1] - 0.02, HEAD_Z - 0.33), head: new THREE.Vector3(...HEAD),
    flames, flameWide: 0.92, flameFlat: 0.57,          // (a fire for each cell: side by side they are one broad flat one)
    wingtipR: tipAt(1, 1, 8.3), wingtipL: tipAt(-1, 1, 8.3),
    lights: { right: tipAt(1, 0.98, 6.6), left: tipAt(-1, 0.98, 6.6), tail: [0, deckY(END) - 0.02, END], beacon: [0, topY(1.6, 0) + 0.05, 1.6] },
    gun: [0.55, bottomY(-6.4, 0.55) + 0.05, -6.6],
    // (all inside: one long bay in the trunk's floor, the long pair ahead, the short pair behind)
    rails: [[0.36, 5.1], [-0.36, 5.1], [0.33, 1.7], [-0.33, 1.7]].map(([x, z]) => ({ at: [x, -0.86, z], bay: true, leave: [x, -1.95, z - 0.4] })),
  };
  if (!far && !plain) out.bays = [{ x0: -0.72, x1: 0.72, z0: -0.35, z1: 6.75, deep: 0.8 }];
  const WING = [[2.3, -1.2], [OUT, tipLE(1)], [OUT, tipTE(1)], [HX, HZ1], [CX, 8.78]];
  const u = FIN.high;
  out.sweepAt = [350, 600];                                        // metres a second: when the tips start down, and when they are all the way down
  const rim = (z0, z1, n) => Array.from({ length: n + 1 }, (_, i) => lerp(z0, z1, i / n)), bandAt = z => 0.1 + 0.1 * ramp(-9, -3, z);
  out.paint = {
    finish: 'hot', radome: false,
    zones: [
      { kind: 'carbon', on: 'both', pts: [...rim(-8.75, HZ0, 8).map(z => [wide(z) + 0.12, z]), ...rim(HZ0, -8.75, 8).map(z => [wide(z) - bandAt(z), z])] },
      { kind: 'carbon', on: 'both', mirror: true, pts: [[0, -10.1], [wide(-8.9) + 0.1, -10.1], [wide(-8.9) + 0.1, -8.93], [0, -8.93]] },
      { kind: 'carbon', on: 'both', pts: [[HX + 0.03, HZ0 - 0.1], [OUT + 0.05, tipLE(1) - 0.1], [OUT + 0.05, tipLE(1) + 0.4], [OUT - 0.17, tipLE(1) + 0.16], [HX + 0.03, HZ0 + 0.5]] },
      { kind: 'titanium', on: 'top', from: [PIPE_X, END], pts: [[0, 7.15], [0.4, 6.2], [1.0, 6.05], [1.6, 6.2], [CX, 7.3], [CX, END + 0.1], [0, END + 0.1]] },
      { kind: 'titanium', on: 'bottom', from: [PIPE_X, END], pts: [[0, 7.5], [CX, 7.5], [CX, 9.7], [0, 9.7]] },
      { kind: 'steel', on: 'bottom', pts: [[0, MOUTH + 0.16], [1.9, MOUTH + 0.16], [1.9, MOUTH - 0.05], [0, MOUTH - 0.05]] },
    ],
    vents: [[1.68, 4.05, 'top', 0.5], [0.95, -7.2, 'bottom', 0.12], [1.1, 7.0, 'bottom', 0.3]],
    // Where the coat has burnt to ash: pale flecks, each with a tail the air drew behind it. Thick about the nose and along the edges, few on the back.
    strokes: (g, isTop, R) => {
      const mark = (x, z, w, l, a) => { const lean = -0.05 * Math.sign(x) * l, gr = g.createLinearGradient(x, z, x, z + l); gr.addColorStop(0, `rgba(208,204,194,${a.toFixed(3)})`); gr.addColorStop(0.18, `rgba(190,186,176,${(a * 0.6).toFixed(3)})`); gr.addColorStop(1, 'rgba(150,146,138,0)');
        g.fillStyle = gr; g.beginPath(); g.moveTo(x - w, z + w * 0.6); g.lineTo(x, z - w * 0.7); g.lineTo(x + w, z + w * 0.4); g.lineTo(x + lean + w * 0.3, z + l); g.lineTo(x + lean - w * 0.3, z + l); g.closePath(); g.fill(); };
      for (let i = 0; i < (isTop ? 420 : 520); i++) {
        const s = R() < 0.5 ? -1 : 1, near = R() < 0.72, z = near ? lerp(-9.75, HZ0 + 0.4, R() ** 1.5) : lerp(-9.6, 4, R()), W = wide(z), x = s * (near ? W - 0.02 - 0.55 * R() ** 2.2 * Math.min(1, W) : W * R());
        mark(x, z, 0.006 + 0.02 * R() ** 3, 0.04 + 0.5 * R() ** 2, near ? 0.25 + 0.55 * R() : 0.1 + 0.3 * R());
      }
    },
    fus, NOSE_Z, TAIL_Z, WING, wingFull: [[1.2, -5.7], ...WING, [1.2, 8.78]], STAB: null,
    TAIL: [[FIN.z0, 0], [FIN.tz0, u], [FIN.tz1, u], [FIN.z1, 0]], tailFull: [[FIN.z0 - 0.3, -0.1], [FIN.tz0, u], [FIN.tz1, u], [FIN.z1, -0.1]],
    finMark: { x: 7.25, y: 0.5, sx: 6.35, sy: 0.22, rx: 7.95, ry: 1.3 },
    soot: [[PIPE_X, END], [-PIPE_X, END]], mark: { x: 2.66, z: 4.7, tx: 2.66, tz: 6.1 },
    well: CAN.well(HEAD_Z - 0.33 - 0.88, -3.35, 0.03, 8),
    tally: { from: -4.75, to: -2.05, at: z => { const x = -lerp(0.5, 0.62, (z + 4.75) / 2.7); return [x, topY(z, x)]; } },          // (kill marks: along the lid behind the panes, src/jet-tally.js)
    more: [
      { pts: [[HX, HZ0], [HX, HZ1]], mirror: true }, { pts: [[CX, EZ], [HX, EZ]], mirror: true }, { pts: [[CX, EZ], [CX, END]], mirror: true },
      ...[-7.9, -6.9, -2.6, -1.1, 0.6, 2.2, 4.9, 6.3].map((z, i) => ({ pts: [[0.42 + 0.1 * (i % 2), z], [wide(z) - 0.24, z + 0.18]], mirror: true })),      // the joints that let the skin grow
      { pts: [[0.42, 2.7], [1.2, 2.7], [1.2, 4.35], [0.42, 4.35]], closed: true, mirror: true },
      { pts: [[1.32, -3.4], [1.32, 7.0]], mirror: true },
    ],
  };
  return out;
}
export const build = K.whole(steps);
