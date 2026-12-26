// The NF-12 Lantern's own parts: its radar nose, the nacelles that stand on the wing, the lapped seams of a skin made
// by hand, the round plates on the tailplane, the wingtip aerials and the bars of its greenhouse. Used by nf12.js only.
import * as THREE from 'three';
import * as K from '../airframe-kit.js';
import * as F from './foes-kit.js';

const { lerp, DEG } = K;
const PALE = () => [0.795, 0.975], STEEL = () => [0.855, 0.975];          // (flat patches of the paint sheet: pale matt grey, burnt steel)

// ---- a skin round a body, from its own curve: rows of [z, proud] and the way it looks worked out, not guessed from triangles.
// The upper and the lower half are two sheets, each with its own side of the paint. `proud`: metres off the body's curve.
function sleeve(body, rows, { n = 24, uvUp = F.up, uvDown = F.down } = {}) {
  const cx = body.cx ?? 0, made = [];
  for (const h of [1, -1]) {
    const grid = [], nor = [];
    for (const [z, d = 0, tip = null] of rows) {
      const w = body.fus(z).w, line = [];
      for (let i = 0; i <= n; i++) {
        const a = h * Math.PI * i / n, x = cx + w * Math.cos(a), m = tip ?? K.bodyNormal(body, z, a, h > 0), y = h > 0 ? body.topY(z, x) : body.bottomY(z, x);
        const o = tip ? K.bodyNormal(body, z, a, h > 0) : m; line.push([x + o[0] * d, y + o[1] * d, z]); nor.push(m);
      }
      grid.push(line);
    }
    const g = K.surface(grid, h > 0 ? uvUp : uvDown, [0, h, 0]), N = g.attributes.normal;
    nor.forEach((m, i) => N.setXYZ(i, m[0], m[1], m[2])); made.push(g);
  }
  return made;
}

// The radar's nose: rows close together at the tip, where it is blunt; its rear edge goes in under the skin's lap.
export function radome(body, z0, z1) {
  const R = K.GRADE.plain ? 6 : 11, L = z1 - z0;
  return sleeve(body, Array.from({ length: R + 1 }, (_, i) => [z0 + L * Math.pow(i / R, 1.7) + (i ? 0 : 1e-4)]), { n: K.GRADE.plain ? 10 : 24 });
}
// the dark crack at its joint
export const joint = (body, z) => K.merge(sleeve(body, [[z - 0.018, 0.003], [z + 0.004, 0.003]], { n: K.GRADE.plain ? 10 : 24, uvUp: K.DARK_UV, uvDown: K.DARK_UV }));

// A lapped seam: the edge of one sheet lies over the next, 6 mm proud, and its end throws a line of light or shadow.
// `way` 1: the sheet ahead lies on top (its edge looks aft), -1: the one behind does (its edge looks forward).
export function lap(body, z, way = 1, n = 22) {
  const back = [0, 0, way], slope = [[z - 0.14 * way, 0.0005], [z, 0.007]], edge = [[z, 0.007, back], [z + 0.002 * way, -0.002, back]], along = l => l.sort((a, b) => a[0] - b[0]);
  return K.merge([...sleeve(body, along(slope), { n }), ...sleeve(body, along(edge), { n })]);
}

// The end of the body: a small round cap with the tail lamp's glass in it.
export function tailCone(body, z) {
  const f = body.fus(z), up = (f.yt - f.yb) / 2, y = (f.yt + f.yb) / 2, g = new THREE.SphereGeometry(1, 14, 5, 0, 2 * Math.PI, 0, Math.PI / 2);
  g.rotateX(Math.PI / 2); g.scale(f.w, up, 0.17); g.translate(0, y, z - 0.004);
  return F.painted(g, F.up);
}

// ---- a nacelle: `line` is [z, radius] from just behind the lip to the end. Gives { skin, dark, body } (`body`: for fillets).
export function nacelle({ x, y, lip, tail, line, far, fine }) {
  const body = K.podBody({ x, y, rx: 1, ry: 1, stations: line }), z0 = line[0][0];
  // (a pod has no `sec`; its widest line is its middle, so a section is two halves of a circle)
  if (far) { const N = 6, ring = (z, r) => Array.from({ length: N + 1 }, (_, i) => { const a = 2 * Math.PI * i / N; return [x + Math.cos(a) * r, y + Math.sin(a) * r, z]; });
    return { body, dark: [K.surface([ring(lip + 0.05, 0.38), ring(lip + 0.06, 0.01)], K.DARK_UV, [0, 0, -1])], skin: [K.surface([ring(lip, 0.4), ring(-1.7, 0.535), ring(tail, 0.4)], F.up, null, [x, y, -1])] }; }
  const n = fine ? 17 : 10, zs = fine ? [z0, -3.18, -3.0, -2.7, -2.3, -1.75, -1.1, -0.4, 0.3, 0.9, 1.4, tail - 0.012, tail] : [z0, -3.05, -2.4, -1.4, -0.2, 0.9, tail];
  const skin = sleeve(body, zs.map((z, i) => [z, i === zs.length - 1 ? -0.012 : 0]), { n }), dark = [];
  const ring = (z, r, m) => Array.from({ length: m + 1 }, (_, i) => { const a = 2 * Math.PI * i / m; return [x + Math.cos(a) * r, y + Math.sin(a) * r, z]; }), m = 2 * n, R0 = line[0][1];
  // the lip, a ring of bare metal beaten over a former: round, and rolled well inside
  const L = [[z0 + 0.004, R0 + 0.004], [z0 - 0.03, R0 - 0.014], [lip, R0 - 0.048], [z0 - 0.036, R0 - 0.08], [z0 + 0.12, R0 - 0.1]];
  const g = K.surface(L.map(([z, r]) => ring(z, r, m)), fine ? STEEL : F.up, null, [x, y, z0 + 0.1], false, 3);
  skin.push(g);
  // inside: the duct, and in it the starter's bullet on four struts before the dark
  dark.push(K.surface([ring(z0 + 0.115, R0 - 0.1, m), ring(z0 + 0.5, R0 - 0.09, m), ring(z0 + 1.0, R0 - 0.15, m), ring(z0 + 1.02, 0.01, m)], K.DARK_UV, null, [x, y, z0 + 0.4], true));
  const bz = z0 + 0.34, b = new THREE.SphereGeometry(1, fine ? 12 : 8, fine ? 5 : 3, 0, 2 * Math.PI, 0, Math.PI / 2); b.rotateX(-Math.PI / 2); b.scale(0.135, 0.135, 0.27); b.translate(x, y, bz + 0.1);
  skin.push(F.painted(b, STEEL));
  if (fine) for (let i = 0; i < 4; i++) { const a = (45 + 90 * i) * DEG, c = Math.cos(a), s = Math.sin(a), v = new THREE.BoxGeometry(0.24, 0.02, 0.16); v.rotateZ(a); v.translate(x + c * 0.225, y + s * 0.225, bz + 0.14); skin.push(F.painted(v, STEEL)); }
  if (fine) skin.push(...[-2.15, 0.62].map(z => lap(body, z, 1, n)));
  return { skin, dark, body };
}
// The keel under it: a long narrow fairing that fills the wedge between the round nacelle and the wing's two edges.
export function keel({ x, y, rx, ry, z0, z1 }) {
  const at = [0, 0.03, 0.09, 0.2, 0.36, 0.55, 0.74, 0.88, 0.97, 1], thick = [0.05, 0.3, 0.55, 0.84, 0.99, 1, 0.9, 0.66, 0.3, 0.05], body = K.podBody({ x, y, rx, ry, stations: at.map((t, i) => [lerp(z0, z1, t), thick[i]]) });
  return K.merge(sleeve(body, at.map(t => [lerp(z0, z1, t)]), { n: K.GRADE.plain ? 5 : 9 }));
}

// ---- the round plate on the end of the tailplane: a lens of sheet metal, a little longer than high.
export function endPlate({ x, y, z, sign, far = false, a = 0.5, b = 0.4 }) {
  const N = far ? 6 : K.GRADE.plain ? 10 : 24, R = far ? [0.01, 1] : [0.01, 0.55, 0.86, 0.97, 1], uv = (px, py, pz) => F.uvTop(sign * (2.36 + b + (py - y)), pz);      // (it takes its paint from the free sheet outside the tailplane)
  return K.merge([1, -1].map(q => K.surface(R.map(r => Array.from({ length: N + 1 }, (_, i) => { const t = 2 * Math.PI * i / N, e = 0.03 * Math.sqrt(Math.max(0, 1 - r ** 3)); return [x + q * (e + 0.0015), y + Math.sin(t) * r * b, z + Math.cos(t) * r * a * (1 + 0.1 * Math.cos(t))]; })), uv, [q, 0, 0])));
}

// ---- an air-brake door on the body's flank, `arc` radians above and below its widest line, and the dark well under it.
export function flankDoor({ body, sign, z0, z1, arc }) {
  const rows = [];
  for (let i = 0; i <= 5; i++) { const z = lerp(z0, z1, i / 5), w = body.fus(z).w, row = []; for (let c = 0; c <= 6; c++) { const a = lerp(arc, -arc, c / 6), x = sign * w * Math.cos(a); row.push([x, a >= 0 ? body.topY(z, x) : body.bottomY(z, x), z]); } rows.push(row); }
  const f = body.fus(z0), origin = [sign * f.w, f.yc, z0];
  return { ...F.door(rows, [sign, 0, 0], sign > 0 ? F.up : F.down, origin, { lift: 0.006, thick: 0.02 }), origin };
}

// ---- a pylon and its rail, with fewer sides than the kit's
export function rail(x, y, z0, z1, drop = 0.24) {
  const L = z1 - z0;
  return [...K.pylon({ x, y: y + 0.05, z0: z0 + L * 0.2, z1: z0 + L * 0.9, drop: drop + 0.05, thick: 0.075, rail: 0, uv: F.uvBottom }), ...K.launcher({ x, y: y - drop, w: 0.056, h: 0.066, z0, z1, uv: F.uvBottom, n: 8 })];
}

// ---- three short aerials on a wingtip's leading edge: a rod forward and a cross piece on its end, each.
export function rake(at, sign, xs) {
  if (K.GRADE.plain) return [];
  return xs.flatMap((x, i) => { const st = at(x), y = st.le[1], z = st.le[2] + 0.02, l = 0.34 + 0.05 * i, X = sign * x;
    return [K.flat(K.rod([X, y, z], [X, y + 1e-3, z - l], 0.011, 5)), K.flat(K.rod([X, y - 0.1, z - l + 0.02], [X, y + 0.1, z - l + 0.021], 0.008, 4))]; });
}

// ---- the long bars of the greenhouse: they lie on the hood from the bow to the end of the glass, two high and two low.
export function greenhouse(hood, z0, z1) {
  if (K.GRADE.plain) return [];
  return [38, 74, 106, 142].map(deg => { const a = deg * DEG, half = 0.017, R = 14;
    return K.surface(Array.from({ length: R + 1 }, (_, i) => { const z = lerp(z0, z1, i / R), w = half / Math.max(0.3, hood.at(z).w);
      return [[-1.15, -0.002], [-0.8, 0.013], [0.8, 0.013], [1.15, -0.002]].map(([k, l]) => { const p = hood.point(z, a + k * w), n = hood.normal(z, a + k * w); return [p[0] + n[0] * l, p[1] + n[1] * l, p[2]]; }); }), K.DARK_UV, [0, 1, 0]); });
}
// ---- what stands before the second seat: the radar set, and the rubber hood its operator puts their face to.
export function scopes([hx, hy, hz]) {
  if (K.GRADE.plain) return [];
  const hood = new THREE.CylinderGeometry(0.1, 0.075, 0.2, 10, 1, true); hood.rotateX(Math.PI / 2); hood.translate(hx, hy - 0.17, hz - 0.44);
  return [F.box(0.5, 0.3, 0.26, hx, hy - 0.26, hz - 0.67), K.flat(hood)];
}
