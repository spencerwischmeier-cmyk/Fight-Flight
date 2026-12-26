// The Palisade's nacelles: two tall square-cornered trunks, each round two engines one above the other (round 15).
//   NAC      a nacelle's section at z, and the same as a body the kit can stand a fin on
//   nacelle  the whole trunk: from the scorched apron round the pipes forward to the raked mouth, its lip and its duct
//   ramp     the wedge that stands off the nose ahead of the mouth, with the slot behind it
//   wallJoin the soft join of a wing with an upright wall (the kit's fillet() goes by a round body's angles)
// All for the right side; `sign` -1 mirrors it.
import * as THREE from 'three';
import * as K from '../airframe-kit.js';

const { lerp, clamp, uvTop, uvBottom, DARK_UV } = K;
export const APRON_Z = 9.0, END_Z = 9.72, LIP_Z = -3.55, PIPE_X = 1.62, PIPE_Y = [0.47, -0.53];
// z, middle x, middle y, half-width, half-height, corner radius (round 17: broad round shoulders, and drawn in more toward the pipes: it was a crate)
const KEYS = [
  [-3.6, 1.84, -0.12, 0.57, 0.98, 0.2],          // (round 19: rounder corners and a lip a hand thick: it was a box of thin sheet)
  [-2.6, 1.84, -0.11, 0.62, 1.03, 0.24],
  [-1.0, 1.79, -0.07, 0.69, 1.09, 0.3],
  [1.4, 1.73, -0.05, 0.725, 1.125, 0.33],
  [3.4, 1.695, -0.03, 0.765, 1.175, 0.37],
  [5.6, 1.665, -0.03, 0.805, 1.245, 0.4],          // (fuller where the engines are, and drawn in again to the apron)
  [7.4, 1.64, -0.03, 0.76, 1.2, 0.4],
  [9.0, 1.62, -0.03, 0.68, 1.12, 0.36],
  [9.72, 1.62, -0.03, 0.6, 1.045, 0.32],
];
const smooth = (p0, p1, p2, p3, t) => 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t);
let lastZ = NaN, last = null;
export function sec(z) {
  if (z === lastZ) return last;
  let i = 0; while (i < KEYS.length - 2 && z > KEYS[i + 1][0]) i++;
  const a = KEYS[Math.max(0, i - 1)], b = KEYS[i], c = KEYS[i + 1], d = KEYS[Math.min(KEYS.length - 1, i + 2)], t = clamp((z - b[0]) / (c[0] - b[0]), 0, 1), v = j => smooth(a[j], b[j], c[j], d[j], t);
  lastZ = z; return last = { cx: v(1), cy: v(2), hw: v(3), hh: v(4), rc: v(5) };
}
const high = (z, x) => { const s = sec(z), e = Math.abs(x - s.cx) - (s.hw - s.rc); return s.hh - s.rc + Math.sqrt(Math.max(0, s.rc * s.rc - Math.max(0, e) ** 2)); };
export const topOf = (z, x) => sec(z).cy + high(z, x), botOf = (z, x) => sec(z).cy - high(z, x), outer = z => sec(z).cx + sec(z).hw, inner = z => sec(z).cx - sec(z).hw;
// (its top and bottom, as the kit asks for a body; `cx` is one number there, which is near enough for a fin's foot)
export const asBody = sign => ({ cx: sign * 1.65, fus: z => ({ w: sec(z).hw - 0.004, yc: sec(z).cy }), topY: (z, x) => topOf(z, Math.abs(x)), bottomY: (z, x) => botOf(z, Math.abs(x)), noseZ: LIP_Z, tailZ: APRON_Z });

// The paint seen from above would run down an upright wall in streaks. So a wall is folded flat into the sheet: its upper
// half takes the paint of the top of the OTHER side's nacelle, from the edge inward, and its lower half that of its belly.
// (The other side's: on its own side's the words would read backwards.)
export const wallUv = up => (x, y, z) => {
  const s = sec(z), side = Math.abs(x) > s.cx ? 1 : -1, down = Math.max(0, s.hh - s.rc * 0.6 - Math.abs(y - s.cy));
  return (up ? uvTop : uvBottom)(-(Math.sign(x) || 1) * (s.cx + side * (s.hw - s.rc * 0.6 - down * 1.02)), z);
};
// Some columns of a surface (`C` to a row) as a piece of its own with paint of its own: the same points and the same light.
function columns(g, C, a, b, uv) {
  const P = g.attributes.position, G = g.attributes.normal, I = g.index.array, n = b - a + 1, R = P.count / C, pos = new Float32Array(R * n * 3), nor = new Float32Array(R * n * 3), tex = new Float32Array(R * n * 2), idx = [];
  for (let r = 0; r < R; r++) for (let c = a; c <= b; c++) { const i = r * C + c, j = r * n + c - a, t = uv(P.getX(i), P.getY(i), P.getZ(i)); pos.set([P.getX(i), P.getY(i), P.getZ(i)], j * 3); nor.set([G.getX(i), G.getY(i), G.getZ(i)], j * 3); tex.set(t, j * 2); }
  for (let i = 0; i < I.length; i += 3) { const t = [I[i], I[i + 1], I[i + 2]]; if (t.every(k => k % C >= a && k % C <= b)) idx.push(...t.map(k => Math.floor(k / C) * n + k % C - a)); }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); o.setAttribute('uv', new THREE.BufferAttribute(tex, 2)); o.setIndex(idx); return o;
}

// One ring of the trunk: `inset` metres inside the skin, `slant` how much of the mouth's rake it has (the mouth slants back
// from the ramp outward, and its lower lip stands ahead of the upper one).
const rake = (x, y, s) => (x - (s.cx - s.hw)) * 0.72 + (y - (s.cy - s.hh)) * 0.2;
// (`half` 1 is the upper half of it, from the outer wall over the top to the inner wall; -1 the lower; 0 all the way round)
function ring(sign, z, inset, slant, m, flats, half = 0) {
  const s = sec(z), hw = s.hw - inset, hh = s.hh - inset, r = Math.max(0.03, s.rc - inset), row = [], X = (x, y) => row.push([sign * x, y, z + slant * rake(x, y, s)]);
  const corner = (qx, qy, a0) => { for (let i = 0; i <= m; i++) { const a = a0 + Math.PI / 2 * i / m; X(s.cx + qx * (hw - r) + Math.cos(a) * r, s.cy + qy * (hh - r) + Math.sin(a) * r); } };
  if (half >= 0) { X(s.cx + hw, s.cy); corner(1, 1, 0); for (let i = 1; i < flats; i++) X(lerp(s.cx + hw - r, s.cx - hw + r, i / flats), s.cy + hh); corner(-1, 1, Math.PI / 2); X(s.cx - hw, s.cy); }
  if (half <= 0) { if (half) X(s.cx - hw, s.cy); corner(-1, -1, Math.PI); for (let i = 1; i < flats; i++) X(lerp(s.cx - hw + r, s.cx + hw - r, i / flats), s.cy - hh); corner(1, -1, Math.PI * 1.5); X(s.cx + hw, s.cy); }
  return row;
}
export function nacelle({ sign, far }) {
  const m = far || K.GRADE.plain ? 1 : 3, f = far ? 1 : 2, R = (z, inset = 0, slant = 0) => [z, inset, slant], all = l => l.map(a => ring(sign, ...a, m, f)), mid = z => [sign * sec(z).cx, sec(z).cy, z];
  const body = far ? [R(APRON_Z), R(4.4), R(-1), R(LIP_Z, 0, 1)] : [...[9.0, 8.3, 7.2, 5.6, 1.6, -1.1].map(z => R(z)), R(-2.1, 0, 0.25), R(-2.75, 0, 0.62), R(-3.2, 0, 0.92), R(-3.42, 0.006, 1), R(-3.515, 0.022, 1), R(-3.55, 0.05, 1), R(-3.505, 0.08, 1), R(-3.36, 0.098, 1), R(-3.0, 0.104, 0.9)];
  // (each half of it takes its own half of the sheet, so nothing is stretched across the seam halfway up the walls)
  const halves = (l, uv, c, probe = 0, expect = null) => [1, -1].map(h => K.surface(l.map(a => ring(sign, ...a, m, f, h)), uv(h > 0), expect, expect ? null : [c[0], c[1], c[2]], false, probe));
  // (the top with its two round corners takes the paint from above; the walls beside it their own)
  const trunk = halves(body, h => (h ? (x, y, z) => uvTop(x, z) : (x, y, z) => uvBottom(x, z)), mid(2.5), far ? 0 : 8).flatMap((g, i) => { const C = g.attributes.position.count / body.length, flat = (x, y, z) => (i ? uvBottom : uvTop)(x, z), w = wallUv(!i); return [columns(g, C, 0, 1, w), columns(g, C, 1, C - 2, flat), columns(g, C, C - 2, C - 1, w)]; });
  const skin = trunk, dark = [], out = { skin, dark };
  // (what closes the slot a ring leaves in the middle, for it is taller than wide)
  const lid = (z, inset, uv, n) => { const s = sec(z), w = s.hw - inset + 0.03, h = s.hh - inset + 0.03; return K.surface([-1, 1].map(b => [-1, 1].map(a => [sign * (s.cx + a * w), s.cy + b * h, z])), uv, n); };
  // the duct behind the lip, narrowing into the dark (no ring facing forward at its end: the sun from ahead made its rounded corners shine white)
  dark.push(K.surface(all(far ? [R(LIP_Z + 0.03, 0.05, 1), R(LIP_Z + 0.06, 0.5, 1)] : [R(-3.0, 0.104, 0.9), R(-2.2, 0.12, 0.5), R(0.1, 0.3, 0)]), far ? DARK_UV : (x, y, z, v, u) => [2 + 0.98 * u, [0, 0.26, 0.99][Math.round(v * 2)]], null, mid(-1), true), lid(far ? LIP_Z + 0.5 : 0.09, far ? 0.08 : 0.29, DARK_UV, [0, 0, -1]));
  if (far) { dark.push(lid(APRON_Z, 0.03, DARK_UV, [0, 0, 1])); return out; }
  // (the two engines' faces, one over the other, a hair ahead of that lid)
  if (!K.GRADE.plain) { const s = sec(0.05), r = Math.min(s.hw - 0.27, (s.hh - 0.27) / 2 + 0.02); for (const q of [1, -1]) { const face = (k, z) => Array.from({ length: 13 }, (_, i) => [sign * s.cx + Math.cos(i * Math.PI / 6) * r * k, s.cy + q * (s.hh - 0.27) / 2 + Math.sin(i * Math.PI / 6) * r * k, z]); dark.push(K.surface([face(1, 0.06), face(0.02, 0.065)], (x, y, z, v, u) => [2 + 0.98 * u, 1.001 + 0.999 * v], [0, 0, -1])); } }
  // the apron: bare metal round the pipes, burnt by them. It takes the painter's hot patch (paint.soot) on all four sides.
  const hot = up => (x, y, z) => { const s = sec(APRON_Z), a = Math.abs(x) - s.cx, side = Math.abs(a) > s.hw * 0.86, k = side ? clamp((y - s.cy) / s.hh, -1, 1) * 0.55 : clamp(a / s.hw, -1, 1) * 0.55; return (up ? uvTop : uvBottom)(sign * (PIPE_X + k), clamp(z, 8.98, 9.66)); };
  // (a finger's step down from the painted skin, then three laps of it, each a hair lower than the one before)
  // (round 17: the laps are lines for the painter: their edges, each thinner than a dot, were three dashed rings. Round 19: one line; with the painter's own there were six, a ribbed cuff)
  skin.push(...halves([R(APRON_Z - 0.01, 0.003), R(9.3, 0.01), R(9.62, 0.016), R(9.7, 0.024), R(END_Z, 0.04)], hot, mid(9.3)));
  dark.push(K.inked([9.24].flatMap(z => [uvTop, uvBottom].map(uv => ({ uv: [-0.55, 0.55].map(k => uv(sign * (PIPE_X + k), z + 0.006)), w: 0.016, kind: 'joint' })))));
  // its back wall: hot metal, a lip's depth inside, dark toward the pipes that come through it
  skin.push(...halves([R(END_Z, 0.034), R(END_Z - 0.03, 0.05), R(END_Z - 0.05, 0.12)], hot, null, 0, [0, 0, 1]));
  // (it runs up to the two pipes and no further: one square a pipe, cut to the pipe's round, so that looking up a pipe nothing stands in it)
  const e = sec(END_Z), w = e.hw - 0.1, h = e.hh - 0.1, M = 20, z = END_Z - 0.05;
  // (how far from a pipe's middle to the wall's edge, which has the trunk's own round corners: a square one stood out through them, a ragged hat over each pipe: round 19)
  const q = e.rc - 0.1, round = (c, s, y) => { let a = 0.3, b = 1.4; for (let i = 0; i < 14; i++) { const r = (a + b) / 2, dx = Math.max(0, Math.abs(c * r) - w + q), dy = Math.max(0, Math.abs(y + s * r - e.cy) - h + q); if (Math.hypot(dx, dy) < q) a = r; else b = r; } return a; };
  for (const [i, y] of PIPE_Y.entries()) {
    const y0 = i ? e.cy - h : (PIPE_Y[0] + PIPE_Y[1]) / 2, y1 = i ? (PIPE_Y[0] + PIPE_Y[1]) / 2 : e.cy + h, edge = [], hole = [], gap = [];
    const turns = [...Array.from({ length: M + 1 }, (_, k) => 2 * Math.PI * k / M), ...[y0, y1].flatMap(q => [1, -1].map(k => (Math.atan2(q - y, k * w) + 2 * Math.PI) % (2 * Math.PI)))].sort((p, q) => p - q);      // (its four corners among them)
    for (const a of turns) {
      const c = Math.cos(a), s = Math.sin(a), r = Math.max(0.47, Math.min(round(c, s, y), (s > 0 ? y1 - y : y - y0) / Math.max(1e-6, Math.abs(s))));
      edge.push([sign * (PIPE_X + c * r), y + s * r, z]); hole.push([sign * (PIPE_X + c * 0.418), y + s * 0.418, z - 0.01]); gap.push([sign * (PIPE_X + c * 0.535), y + s * 0.535, z + 0.012]);
    }
    skin.push(K.surface([edge, hole], hot(!i), [0, 0, 1])); dark.push(K.surface([gap, hole.map(p => [p[0], p[1], z + 0.012])], DARK_UV, [0, 0, 1]));
  }
  return out;
}

// The ramp: a wedge ahead of the mouth's inner wall, its front edge raked, its outer face turning the air in three
// plates; a dark slot between it and the nose.
export function ramp({ sign, bodyW }) {
  const s = sec(-3.3), x0 = s.cx - s.hw, y0 = s.cy - s.hh, y1 = s.cy + s.hh, skin = [], dark = [];
  // (round 19: a plate with a rounded front edge and round corners, its lower one drawn well up, thick as a hand and closed on all four sides: it was a card with a corner like a dagger's)
  const front = h => -5.1 + h * 0.5 + 0.42 * Math.max(0, 1 - h / 0.2) ** 2.2 + 0.2 * Math.max(0, (h - 0.88) / 0.12) ** 2, zs = [0, 0.012, 0.045, 0.3, 0.62, 1], X = t => x0 + 0.03 + 0.25 * t ** 1.15;
  const tall = (t, h) => { const k = Math.max(0, 1 - t / 0.62) ** 1.6; return lerp(y0 + 0.02 + 0.34 * k, y1 - 0.02 - 0.05 * k, h); }, at = (t, h, x) => [sign * x, tall(t, h), lerp(front(h), -2.7, t)];
  // (its upper half wears the colours of the back and its lower half those of the belly, like the walls behind it)
  for (const [hs, up] of [[[0, 0.012, 0.06, 0.2, 0.5], false], [[0.5, 0.88, 0.95, 0.988, 1], true]]) {
    const uv = (x, y, z) => (up ? uvTop : uvBottom)(-sign * (2.3 - (up ? y1 - y : y - y0)), z), e = up ? hs.length - 1 : 0, out = h => { const q = Math.min(h, 1 - h); return q === 0 ? 0.045 : q < 0.02 ? 0.014 : 0; }, off = t => (t === 0 ? 0.032 : t === 0.012 ? 0.012 : 0);
    const face = zs.map(t => hs.map(h => at(t, h, X(t) - Math.max(out(h) * (t > 0.7 ? 0.4 : 1), off(t))))), back = [0, 1].map(t => hs.map(h => at(t, h, x0 - 0.012)));
    skin.push(K.surface(face, uv, [sign, 0, 0]), K.surface(back, DARK_UV, [-sign, 0, 0]), K.surface([face[0], back[0]], uv, [0, 0, -1]), K.surface([face.map(r => r[e]), zs.map(t => at(t, hs[e], x0 - 0.012))], uv, [0, up ? 1 : -1, 0]));
  }
  // (round 17: its joints and its rows of bleed holes are the painter's: strips of dark a finger wide were rows of white and black dashes from ahead)
  const flat = (t, h) => { const [x, y, z] = at(t, h, X(t)), up = h >= 0.5; return (up ? uvTop : uvBottom)(-sign * (2.3 - (up ? y1 - y : y - y0)), z); }, lines = (t, w, kind) => [[0.52, 0.95], [0.05, 0.48]].map(([a, b]) => ({ uv: [flat(t, a), flat(t, b)], w, kind }));
  if (!K.GRADE.plain) dark.push(K.inked([...[0.305, 0.625].flatMap(t => lines(t, 0.02, 'joint')), ...[0.38, 0.44, 0.5, 0.56].flatMap(t => lines(t, 0.026, 'slat'))]));
  // struts across the slot, seen from above, and the slot's dark floor on the nose's side
  dark.push(K.surface([-4.45, -3.9, -3.3, -2.6].map(z => [0.14, 0.5, 0.88].map(h => [sign * (bodyW(z) + 0.012), tall((z + 5.0) / 2.4, h), z])), DARK_UV, [sign, 0, 0]));
  return { skin, dark };
}

// The soft join of a wing (its stations `at`) with the nacelle's outer wall: a quarter round from the wing's skin up the
// wall, nothing at the leading edge, full a little way back, nothing again behind.
export function wallJoin({ sign, at, r = 0.3, out = 0.4, faces = [1, -1], N = 12, M = 3, uvs = { up: uvTop, down: uvBottom } }) {
  const made = [];
  for (const f of faces) {
    const rows = [];
    for (let i = 0; i <= N; i++) {
      const c = 0.004 + 0.99 * (i / N) ** 1.25, k = Math.max(0.03, Math.sin(Math.PI * Math.min(1, c * 1.02) ** 0.62) ** 0.75), foot = (x) => { const st = at(x), p = K.mix3(st.le, st.te, c); return [p[2], p[1] + f * K.halfThick(st, c)]; };
      let x = 2.45; for (let j = 0; j < 4; j++) x = outer(clamp(foot(x)[0], LIP_Z, APRON_Z));
      const X = x + out * k, [z, y] = foot(X), wall = foot(x), row = [];
      for (let j = 0; j <= M; j++) { const a = Math.PI / 2 * j / M, zz = lerp(z, wall[0], j / M); row.push([sign * (outer(zz) + out * k * (1 - Math.sin(a)) + (j === M ? -0.004 : 0)), lerp(y, wall[1], j / M) + f * r * k * (1 - Math.cos(a)) + (j ? 0 : -f * 0.002), zz]); }
      rows.push(row);
    }
    made.push(K.surface(rows, (x, y, z) => (f > 0 ? uvs.up : uvs.down)(x, z), [sign * 0.7, f, 0]));
  }
  return made;
}

// ---- small things that lie on it
// A door on an upright wall (`wall` 1 the outer, -1 the one in the tunnel): a plate a finger's width proud, its edges
// bevelled, from z0 to z1 and from y0 to y1.
export function wallDoor({ sign, z0, z1, y0, y1, wall = 1, proud = 0.012, bevel = 0.02 }) {
  const zs = [z0, z0 + bevel, z1 - bevel, z1], ys = [y0, y0 + bevel, y1 - bevel, y1], mid = (y0 + y1) / 2 > sec((z0 + z1) / 2).cy;
  return K.surface(zs.map((z, i) => ys.map((y, j) => [sign * ((wall > 0 ? outer(z) : inner(z)) + wall * (i % 3 && j % 3 ? proud : -0.004)), y, z])), wallUv(mid), [sign * wall, 0, 0]);
}
// The same on its top (`up` 1) or its belly (-1), from x0 to x1.
export function flatDoor({ sign, z0, z1, x0, x1, up = 1, proud = 0.012, bevel = 0.02 }) {
  const zs = [z0, z0 + bevel, z1 - bevel, z1], xs = [x0, x0 + bevel, x1 - bevel, x1], at = up > 0 ? topOf : botOf;
  return K.surface(zs.map((z, i) => xs.map((x, j) => [sign * x, at(z, x) + up * (i % 3 && j % 3 ? proud : -0.004), z])), (x, y, z) => (up > 0 ? uvTop : uvBottom)(x, z), [0, up, 0]);
}
// The three doors behind the lip that spill what the engines do not want: each hinged at its front and standing open at
// the back, so that from behind one sees the dark under it.
export function spill({ sign, zs = [-2.35, -1.7, -1.05], long = 0.5, lift = 0.085 }) {
  const skin = [], dark = [], uv = (x, y, z) => uvTop(x, z);
  for (const z of zs) {
    const s = sec(z), x0 = s.cx - 0.4, x1 = s.cx + 0.4, at = (x, dz, h) => [sign * x, topOf(z + dz, x) + h, z + dz], front = [x0, x1].map(x => at(x, 0, 0.006)), back = [x0, x1].map(x => at(x, long, lift)), foot = [x0, x1].map(x => at(x, long, -0.004)), low = [x0, x1].map(x => at(x, 0, -0.004));
    skin.push(K.surface([front, back], uv, [0, 1, 0]), K.surface([back, back.map(p => [p[0], p[1] - 0.018, p[2]])], uv, [0, 0, 1]));
    for (const i of [0, 1]) skin.push(K.surface([[front[i], back[i]], [low[i], foot[i]]], uv, [i ? sign : -sign, 0, 0]));
    dark.push(K.surface([back.map(p => [p[0], p[1] - 0.017, p[2] - 0.004]), foot.map(p => [p[0], p[1], p[2] - 0.004])], DARK_UV, [0, 0, 1]));
    if (!K.GRADE.plain) dark.push(K.inked([{ uv: [x0 + 0.03, x1 - 0.03].map(x => uvTop(sign * x, z + long + 0.05)), w: 0.07, kind: 'slat' }]));          // (the shadow behind it is paint: a black plate a hand wide was dashes)
  }
  return { skin, dark };
}
