// The NF-12 Lantern's own parts: its radar nose, the nacelles that stand on the wing, the lapped seams of a skin made
// by hand, the round plates on the tailplane, the wingtip aerials and the bars of its greenhouse. Used by nf12.js only.
import * as THREE from 'three';
import * as K from '../airframe-kit.js';
import { ductUV } from './duct-look.js';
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

// The radar's nose, a blunt egg turned on its own curve (the body's sections, laid straight from one to the next, end in a
// point there): `r`, `y1` its radius and middle at the joint, `y0` its middle at the tip. Its rear edge lies under the skin's lap.
export const BLUNT = 1.3;          // (how the nose rounds off: 1 an egg, 2 a cone; both the radome and the body's own sections go by it)
export function radome({ z0, z1, r, y0, y1, up = 1.07, down = 1.03 }) {
  const L = z1 - z0, R = K.GRADE.plain ? 5 : 10, n = K.GRADE.plain ? 10 : 24, wide = q => { const t = 1 - Math.cos(q); return r * Math.pow(Math.sin(q), BLUNT) * (1 - 0.09 * (1 - t) * t); }, made = [];
  for (const h of [1, -1]) {
    const grid = [], nor = [], k = h > 0 ? up : down;
    for (let i = 0; i <= R; i++) {
      const q = Math.max(0.012, Math.PI / 2 * i / R), t = 1 - Math.cos(q), w = wide(q), e = 1e-3, qa = Math.max(0.004, q - e), qb = Math.min(Math.PI / 2, q + e), g = (wide(qb) - wide(qa)) / (L * (Math.cos(qa) - Math.cos(qb))), y = K.lerp(y0, y1, t), row = [];
      for (let c = 0; c <= n; c++) { const a = h * Math.PI * c / n, m = [Math.cos(a), Math.sin(a) / k, -g], l = Math.hypot(...m); row.push([w * Math.cos(a), y + w * k * Math.sin(a), z0 + L * t]); nor.push(m.map(v => v / l)); }
      grid.push(row);
    }
    // (its paint is taken a little inside its outline: a flank so steep would draw one dot of the sheet's edge out into a streak, and the painter's shade along the outline made a dark blot of the tip)
    const in_ = z => z1 - (z1 - z) * 0.74, s = K.surface(grid, h > 0 ? (x, y, z) => F.uvTop(x * 0.74, in_(z)) : (x, y, z) => F.uvBottom(x * 0.74, in_(z)), [0, h, 0]), N = s.attributes.normal; nor.forEach((m, i) => N.setXYZ(i, m[0], m[1], m[2])); made.push(s);
  }
  return made;
}
// the dark crack at its joint
export const joint = (body, z) => K.inked([F.uvTop, F.uvBottom].map(uv => ({ uv: [1, 0, -1].map(k => uv((body.cx ?? 0) + k * body.fus(z).w, z - 0.007)), w: 0.022, kind: 'joint' })));

// A lapped seam: the edge of one sheet lies over the next, 7 mm proud, and its end is a line of shadow (in the skin's paint it caught the sun and glittered from afar).
// `way` 1: the sheet ahead lies on top (its edge looks aft), -1: the one behind does (its edge looks forward).
export function lap(body, z, way = 1, n = 22, uv = {}) {
  // (given to the painter as a soft line, `K.inked`: an edge of triangles this thin broke up into dashes from the chase camera; only the slope is a shape)
  if (K.inked) { const { w, yc } = body.fus(z), x = body.cx ?? 0; return K.merge([...sleeve(body, [[z - 0.14 * way, 0.0005], [z, 0.005]].sort((a, b) => a[0] - b[0]), { n, ...uv }), K.inked([uv.uvUp ?? F.up, uv.uvDown ?? F.down].map(f => ({ uv: [1, -1].map(k => f(x + k * w, yc, z + 0.004 * way)), w: 0.014, kind: 'joint' })))]); }
  const back = [0, 0, way], slope = [[z - 0.14 * way, 0.0005], [z, 0.007]], edge = [[z, 0.007, back], [z + 0.002 * way, -0.002, back]], along = l => l.sort((a, b) => a[0] - b[0]);
  return K.merge([...sleeve(body, along(slope), { n, ...uv }), ...sleeve(body, along(edge), { n, uvUp: K.DARK_UV, uvDown: K.DARK_UV })]);
}

// The end of the body: a small round cap with the tail lamp's glass in it.
export function tailCone(body, z) {
  const f = body.fus(z), up = (f.yt - f.yb) / 2, y = (f.yt + f.yb) / 2, g = new THREE.SphereGeometry(1, K.GRADE.plain ? 6 : 14, K.GRADE.plain ? 2 : 5, 0, 2 * Math.PI, 0, Math.PI / 2);
  g.rotateX(Math.PI / 2); g.scale(f.w * 1.03, up * 1.03, 0.265); g.translate(0, y, z - 0.018);          // (it laps over the end of the skin: no crack between the two)
  if (K.GRADE.plain) return F.painted(g, F.up);
  // (its lamp: a steel ring let into the end, and the glass standing out of it)
  const turned = (rows, uv) => F.painted(K.surface(rows.map(([r, d]) => Array.from({ length: 13 }, (_, i) => { const a = Math.PI * i / 6; return [Math.cos(a) * r, y + Math.sin(a) * r, z + d]; })), uv, [0, 0, 1]), uv);
  return K.merge([F.painted(g, F.up), turned([[0.085, 0.215], [0.078, 0.248], [0.062, 0.25]], STEEL), turned([[0.062, 0.24], [0.056, 0.275], [0.036, 0.298], [0.002, 0.306]], () => [0.915, 0.975])]);
}

// ---- a nacelle's paint (round 16): it stands over the wing, and seen from above it took the wing's own ribs, edge stripe and burnt patch.
// Each half of it, the upper and the lower, is now unrolled onto the empty sheet ahead of the outer wing: `at(deg, z)` is the place on the
// painter's sheet of a point `deg` degrees outboard of its top (or bottom) at the aircraft's own z.
export const NAC_SHEET = { x: 5.2, z: -5.6, r: 0.55, at: (deg, z) => [5.2 + deg * DEG * 0.55, z - 5.6] };
const nacUV = (cx, cy) => { const s = Math.sign(cx), t = (x, y) => s * (NAC_SHEET.x + NAC_SHEET.r * Math.atan2((x - cx) * s, Math.abs(y - cy) + 1e-6)); return { uvUp: (x, y, z) => F.uvTop(t(x, y), z + NAC_SHEET.z), uvDown: (x, y, z) => F.uvBottom(t(x, y), z + NAC_SHEET.z) }; };

// ---- a nacelle: `line` is [z, radius] from just behind the lip to the end. Gives { skin, dark, body } (`body`: for fillets).
export function nacelle({ x, y, lip, tail, line, far, fine }) {
  const body = K.podBody({ x, y, rx: 1, ry: 1, stations: line }), z0 = line[0][0];
  // (a pod has no `sec`; its widest line is its middle, so a section is two halves of a circle)
  if (far) { const N = 6, ring = (z, r) => Array.from({ length: N + 1 }, (_, i) => { const a = 2 * Math.PI * i / N; return [x + Math.cos(a) * r, y + Math.sin(a) * r, z]; });
    return { body, dark: [K.surface([ring(lip + 0.05, 0.38), ring(lip + 0.06, 0.01)], K.DARK_UV, [0, 0, -1])], skin: [K.surface([ring(lip, 0.4), ring(-1.7, 0.535), ring(tail, 0.4)], F.up, null, [x, y, -1])] }; }
  const n = fine ? 16 : 10, zs = fine ? [z0, -3.18, -3.0, -2.7, -2.3, -1.75, -1.1, -0.4, 0.3, 0.9, 1.4, tail - 0.012, tail] : [z0, -3.05, -2.4, -1.4, -0.2, 0.9, tail];
  const uv = nacUV(x, y), skin = sleeve(body, zs.map((z, i) => [z, i === zs.length - 1 ? -0.006 : 0]), { n, ...uv }), dark = [];
  const ring = (z, r, m) => Array.from({ length: m + 1 }, (_, i) => { const a = 2 * Math.PI * i / m; return [x + Math.cos(a) * r, y + Math.sin(a) * r, z]; }), m = 2 * n, R0 = line[0][1];
  // the lip, a ring of bare metal beaten over a former: round, and rolled well inside
  const L = [[z0 + 0.004, R0 + 0.004], [z0 - 0.03, R0 - 0.014], [lip, R0 - 0.048], [z0 - 0.036, R0 - 0.08], [z0 + 0.12, R0 - 0.1]];
  const g = K.surface(L.map(([z, r]) => ring(z, r, m)), fine ? STEEL : F.up, null, [x, y, z0 + 0.1], false, 3);
  skin.push(g);
  dark.push(K.surface([ring(tail - 0.003, line.at(-1)[1] - 0.004, m), ring(tail - 0.003, line.at(-1)[1] - 0.09, m)], K.DARK_UV, [0, 0, 1]));      // (the shadow gap the steel pipe comes out of)
  // inside: the duct, and in it the starter's bullet on four struts before the dark
  dark.push(K.surface([ring(z0 + 0.115, R0 - 0.1, m), ring(z0 + 0.5, R0 - 0.09, m), ring(z0 + 1.0, R0 - 0.15, m), ring(z0 + 1.02, 0.01, m)], ductUV([0.115, 0.5, 1.0, 1.02]), null, [x, y, z0 + 0.4], true));
  const bz = z0 + 0.34, b = new THREE.SphereGeometry(1, fine ? 12 : 8, fine ? 5 : 3, 0, 2 * Math.PI, 0, Math.PI / 2); b.rotateX(-Math.PI / 2); b.scale(0.135, 0.135, 0.27); b.translate(x, y, bz + 0.1);
  skin.push(F.painted(b, STEEL));
  if (fine) for (let i = 0; i < 4; i++) { const a = (45 + 90 * i) * DEG, c = Math.cos(a), s = Math.sin(a), v = new THREE.BoxGeometry(0.24, 0.02, 0.16); v.rotateZ(a); v.translate(x + c * 0.225, y + s * 0.225, bz + 0.14); skin.push(F.painted(v, STEEL)); }
  if (fine) skin.push(...[-2.15, 0.62].map(z => lap(body, z, 1, n, uv)));
  return { skin, dark, body };
}
// The keel under it: a long narrow fairing that fills the wedge between the round nacelle and the wing's two edges.
export function keel({ x, y, rx, ry, z0, z1 }) {
  const at = [0, 0.03, 0.09, 0.2, 0.36, 0.55, 0.74, 0.88, 0.97, 1], thick = [0.01, 0.3, 0.55, 0.84, 0.99, 1, 0.9, 0.66, 0.3, 0.01], body = K.podBody({ x, y, rx, ry, stations: at.map((t, i) => [lerp(z0, z1, t), thick[i]]) });
  return K.merge(sleeve(body, at.map(t => [lerp(z0, z1, t)]), { n: K.GRADE.plain ? 5 : 8 }));
}

// ---- the plate on the end of the tailplane: a lens of sheet metal, a small fin of its own, higher than long and swept back (round 17: a round disc looked like a toy's).
export function endPlate({ x, y, z, sign, far = false, a = 0.4, b = 0.5, sweep = 0.36 }) {
  const N = far ? 6 : K.GRADE.plain ? 8 : 24, R = far || K.GRADE.plain ? [0.01, 1] : [0.01, 0.55, 0.86, 0.97, 1], uv = (px, py, pz) => F.uvTop(sign * (2.36 + (b + (py - y)) * 0.7), pz);      // (it takes its paint from the free sheet outside the tailplane)
  return K.merge([1, -1].map(q => K.surface(R.map(r => Array.from({ length: N + 1 }, (_, i) => { const t = 2 * Math.PI * i / N, e = 0.03 * Math.sqrt(Math.max(0, 1 - r ** 3)); return [x + q * (e + 0.0015), y + Math.sin(t) * r * b, z + Math.cos(t) * r * a * (1 + 0.1 * Math.cos(t)) * (1 - 0.24 * Math.sin(t) * r) + sweep * Math.sin(t) * r * b]; })), uv, [q, 0, 0])));
}

// ---- one cannon: a small blister on the nose, beaten out of sheet, and the barrel's end standing out of it in a steel sleeve.
export function cannon(body, x, z) {
  const y = body.bottomY(z, x), g = K.fairing({ x, z0: z - 0.02, z1: z + 0.95, rx: 0.062, ry: 0.06, skinY: body.bottomY, up: -1, uv: F.uvBottom, n: K.GRADE.plain ? 4 : 6, rows: K.GRADE.plain ? 3 : 6 });
  return { skin: K.GRADE.plain ? [g] : [g, F.painted(F.barrel(x, y - 0.016, z - 0.1, z + 0.14, 0.036, 9), STEEL)], dark: [F.barrel(x, y - 0.016, z - 0.26, z - 0.06, 0.021, 7)] };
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

// ---- the slits at the two ends of a control surface: a dark strip in each, so that no sky is seen through it (`at`, `cut` as for the surface)
export const slits = (at, { a, b, frac }, normal = [0, 1, 0]) => K.GRADE.plain ? [] : [[a - 0.006, a + 0.03], [b - 0.03, b + 0.006]].flatMap(pair => {
  const rows = pair.map(s => { const st = at(s), f = frac(st); return [f, 0.985].map(c => K.mix3(st.le, st.te, c)); });
  return [K.surface(rows, K.DARK_UV, normal), K.surface(rows, K.DARK_UV, normal.map(v => -v))];
});

// ---- three short aerials on a wingtip's leading edge: a rod forward and a cross piece on its end, each.
export function rake(at, sign, xs) {
  if (K.GRADE.plain) return [];
  return xs.flatMap((x, i) => { const st = at(x), y = st.le[1], z = st.le[2] + 0.02, l = 0.34 + 0.05 * i, X = sign * x;
    return [K.flat(K.rod([X, y, z], [X, y + 1e-3, z - l], 0.011, 5)), K.flat(K.rod([X, y - 0.1, z - l + 0.02], [X, y + 0.1, z - l + 0.021], 0.008, 4))]; });
}

// ---- the bars of the greenhouse, in the body's own paint, as its age had them: hoops over the glass at `hoops` ([z, half the width,
// how high]) and four long ones from the pilot's shoulders back. They are skins that look outward only, so from the seat nothing of them is seen.
export function greenhouse(hood, hoops, z0, z1) {
  // (their paint comes from the bare coat beside the nose, where the sheet has neither the cockpit's dark nor a seam or a rivet
  // that would run along a bar this thin as a row of dashes)
  const uv = (x, y, z) => F.uvTop((x < 0 ? -1 : 1) * (1.24 + 0.1 * Math.abs(x)), -3.6 + (z + 3.6) * 0.5);
  // (ahead of the bow the glass falls away into the windscreen; the bar over the bow keeps to the bow's own arch, or the dark casting came up through it in slashes: round 19)
  const bz = hood.screen.bowZ, H = hood.smooth;
  const on = (z, a, l) => { const y = Math.max(z, bz), p = H.point(y, a), n = H.normal(y, a, p), m = Math.hypot(n[0], n[1]) || 1; return { p: [p[0] + n[0] / m * l, p[1] + n[1] / m * l, z], n }; };
  const sheet = grid => { const g = K.surface(grid.map(r => r.map(q => q.p)), uv, [0, 1, 0]), N = g.attributes.normal; grid.flat().forEach(({ n }, i) => N.setXYZ(i, n[0], n[1], n[2])); return g; };
  if (K.GRADE.plain) hoops = [hoops[0], hoops[1], hoops[3]].map(([z, w, l]) => [z, Math.max(w, 0.05), l + 0.008]);      // (thin ones would be thinned to shreds)
  const C = K.GRADE.plain ? 16 : 18, made = hoops.map(([z, half, l]) => sheet((K.GRADE.plain ? [[-half, l], [half, l]] : [[-half - 0.006, -0.002], [-half, l], [half, l], [half + 0.006, -0.002]]).map(([d, h]) => Array.from({ length: C + 1 }, (_, c) => { const a = Math.PI * c / C; return on(z + d, a, h); }))));      // (their edges are turned down onto the glass)
  if (K.GRADE.plain) return made;
  // (and over the two struts of the windscreen, from the flat pane's lower corners to the bow)
  const { strut, facing, zF, bowZ } = hood.screen;
  for (const s of [1, -1]) made.push(sheet([0.05, 0.3, bowZ - zF - 0.07].map(d => [-0.04, 0.04].map(k => { const z = zF + d, x = s * strut(z) + k, n = facing(x, z, Math.abs(x) > strut(z)); return { p: [x + n[0] * 0.024, hood.over(x, z) + n[1] * 0.024, z], n }; }))));
  for (const deg of [44, 90, 136]) { const a = deg * DEG, R = 10; made.push(sheet(Array.from({ length: R + 1 }, (_, i) => { const z = lerp(z0, z1, i / R), w = 0.036 / Math.max(0.3, hood.at(z).w); return [-1.1, -0.8, 0.8, 1.1].map((k, j) => on(z, a + k * w, j % 3 ? 0.021 : -0.002)); }))); }
  return made;
}
// ---- what stands before the second seat: the radar set, and the rubber hood its operator puts their face to.
export function scopes([hx, hy, hz]) {
  if (K.GRADE.plain) return [];
  const hood = new THREE.CylinderGeometry(0.1, 0.075, 0.2, 10, 1, true); hood.rotateX(Math.PI / 2); hood.translate(hx, hy - 0.17, hz - 0.44);
  return [F.box(0.5, 0.3, 0.26, hx, hy - 0.26, hz - 0.67), K.flat(hood)];
}
// ---- a hinge in a small fairing: a fish of sheet metal through the surface, a little proud of it on both sides, over the hinge line. `across`: the way the surface is thick.
export function bracket(st, { frac }, across) {
  const f = frac(st), p = K.mix3(st.le, st.te, f), t = K.halfThick(st, f - 0.06) + 0.016, w = 0.017, flat_ = across[0] ? [t, w] : [w, t];
  return K.pod({ x: p[0], y: p[1], rx: flat_[0], ry: flat_[1], n: 5, stations: [[p[2] - 0.2, 0.05], [p[2] - 0.1, 0.8], [p[2] - 0.01, 1], [p[2] + 0.1, 0.7], [p[2] + 0.2, 0.05]], uvTop: PALE, uvBottom: PALE });
}
// ---- the landing lamp in the wing's leading edge: a window bent round it, polished behind the glass, in a dark frame
export function lamp(at, a, b) {
  const row = (x, lift, c1) => { const st = at(x), out = []; for (const [side, c] of [[1, c1], [1, c1 * 0.4], [1, c1 * 0.08], [-1, c1 * 0.08], [-1, c1 * 0.4], [-1, c1]]) { const p = K.mix3(st.le, st.te, c); out.push([p[0], p[1] + side * (K.halfThick(st, c) + lift), p[2] - lift]); } return out; };
  const st = at((a + b) / 2), front = [st.le[0], st.le[1], st.le[2] + 0.6];
  return [K.surface([row(a - 0.018, 0.002, 0.082), row(b + 0.018, 0.002, 0.082)], K.DARK_UV, null, front), K.surface([row(a, 0.004, 0.072), row((a + b) / 2, 0.004, 0.072), row(b, 0.004, 0.072)], () => [0.605, 0.975], null, front)];
}
