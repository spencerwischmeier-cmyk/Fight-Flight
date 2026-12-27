// The Stormglass's hot end: one wide mouth, rounded at its corners, and a hand inside it a row of four broad cells, each a pipe of its own
// that narrows and opens again (round 16; before, six square holes in a flat plate). Four, for the pipes' shader and the fire know of four at most. What says "deep" is made, not painted: the rim is a
// hand thick and rounded, the posts between the cells stand back from it, the floor before them is burnt plates that overlap, and the
// cells are lined with bands that lap over each other, so that each band's edge catches the light and the next one a little less.
//   hotEnd({ T, B, CX, END, LIP, Y0, plain })   ->  { skin, noz, dark, bores, discs, flames }     T, B: roof and floor of the body's end; CX: half its width
import * as THREE from 'three';
import * as K from '../airframe-kit.js';

const { lerp, uvTop, uvBottom } = K;
// a closed ring round a box with rounded corners, `m` pieces to its long sides and `n` to a corner; at(x, y) gives z
function ring(x0, x1, y0, y1, r, at, m = 1, n = 2) {
  const out = [], corner = (cx, cy, a) => { for (let i = 0; i <= n; i++) { const q = a + Math.PI / 2 * i / n; out.push([cx + Math.cos(q) * r, cy + Math.sin(q) * r]); } };
  const side = (xa, xb, y) => { for (let i = 1; i < m; i++) out.push([lerp(xa, xb, i / m), y]); };
  corner(x1 - r, y1 - r, 0); side(x1 - r, x0 + r, y1); corner(x0 + r, y1 - r, Math.PI / 2); corner(x0 + r, y0 + r, Math.PI); side(x0 + r, x1 - r, y0); corner(x1 - r, y0 + r, Math.PI * 1.5); out.push(out[0]);
  return out.map(([x, y]) => [x, y, at(x, y)]);
}
const CELLS = 2, POST = 0.05;
export function hotEnd({ T, B, CX, END, LIP, plain }) {
  const skin = [], noz = [], dark = [], bores = [], discs = [], flames = [], H = T - B;
  // the end is cut at a slant, floor behind roof, and each engine's half of the edge is bowed: no ruled line four metres long
  const slant = (x, y) => 0.27 * (T - y) / H + 0.075 * Math.sin(Math.PI * Math.min(1, Math.abs(x) / CX)) - 0.03;
  const M = plain ? 2 : 8, rim = (inset, z, k = 1) => ring(-CX + inset, CX - inset, B + inset, T - inset, Math.max(0.02, 0.1 - inset * 0.4), (x, y) => z + k * slant(x, y), M);
  const mid = [0, (T + B) / 2, END];
  // (plates of a hand and a half round the rim, with a gap between them: the pipes' picture has eight to its width)
  const plates = (v0, v1) => (x, y, z, v, u) => [u * 3.5, lerp(v0, v1, v)], smooth = v => (x, y) => [0.06 + 0.02 * Math.sin(x * 5 + y * 3), v];
  // (round 17: it laps a finger over the end of the skin; there was a slot of shadow between them, a black dashed line along the back)
  noz.push(K.surface([rim(0.002, END - 0.03, 0), rim(-0.012, END - 0.012, 0), rim(-0.012, LIP - 0.05), rim(0, LIP - 0.012)], plates(0.44, 0.78), null, mid));
  noz.push(K.surface([rim(0, LIP - 0.012), rim(0.014, LIP), rim(0.034, LIP + 0.004), rim(0.054, LIP - 0.008), rim(0.064, LIP - 0.04)], smooth(0.985), [0, 0, 1]));
  // inside the rim: roof and cheeks run in to the row of cells, the roof coming down a little
  const F0 = B + 0.17, F1 = T - 0.12, SX = CX - 0.09, CELL_Z = 8.8, face = (x, y) => CELL_Z + 0.75 * slant(x, y);
  const inner = [rim(0.064, LIP - 0.04), ring(-CX + 0.074, CX - 0.074, B + 0.085, T - 0.085, 0.07, (x, y) => lerp(LIP - 0.04 + slant(x, y), face(x, y), 0.45), M), ring(-SX, SX, F0, F1, 0.05, (x, y) => face(x, y) + 0.05, M)];
  noz.push(K.surface(inner, plates(0.86, 0.45), null, mid, true));
  // ...and over the floor four laps of heat plate, burnt straw and blue at the edge
  const laps = plain ? 1 : 3, floorAt = (x, t) => { const y = lerp(B + 0.066, F0 + 0.012, t); return [x, y, lerp(LIP - 0.045 + slant(x, B), face(x, F0) + 0.06, t)]; };
  // (round 17: all of it lit as the one slope it is: each lap's edge had a light of its own, and from the chase camera the floor was rows of dots)
  const slope = (() => { const a = floorAt(0, 0), b = floorAt(0, 1), y = a[2] - b[2], z = b[1] - a[1], l = Math.hypot(y, z); return [0, y / l, z / l]; })(), oneLight = (g, n) => { const N = g.attributes.normal; for (let i = 0; i < N.count; i++) N.setXYZ(i, ...n); return g; };
  for (let i = 0; i < laps; i++) {
    const a = i / laps, b = (i + 1) / laps, row = (t, up) => Array.from({ length: 9 }, (_, c) => { const p = floorAt(lerp(-CX + 0.1, CX - 0.1, c / 8), t); return [p[0], p[1] + up, p[2]]; });
    skin.push(oneLight(K.surface([row(a, 0.002), row(a, 0.014), row(b, 0.004)], (x, y, z) => uvBottom(x, z + 0.1 - 0.12 * i), [0, 1, 0]), slope));
  }
  // the cells
  const P = (SX - POST) / CELLS, hx = P / 2 - 0.042, y = (F0 + F1) / 2, hy = (F1 - F0) / 2, n = plain ? 1 : 2;
  noz.push(K.surface([F0, F1].map(q => [-POST, 0, POST].map(x => [x, q, face(x, q) + 0.052 + (x ? 0 : 0.012)])), smooth(0.8), [0, 0, 1]));
  for (const s of [1, -1]) for (let k = 0; k < CELLS; k++) {
    const x = s * (POST + P * (k + 0.5)), C = [x, y, CELL_Z - 0.5], at = (kx, ky, r, d, hot = 0) => ring(x - hx * kx, x + hx * kx, y - (hy - 0.05) * ky, y + (hy - 0.05) * ky, r, (a, b) => face(a, b) * (1 - Math.min(1, d / 0.7)) + (CELL_Z + 0.08) * Math.min(1, d / 0.7) - d + hot, 1, n);
    // the posts: round in front, from the middle of one over into the cell
    const square = (h, e) => ring(x - h * P / 2 - (1 - h) * hx, x + h * P / 2 + (1 - h) * hx, y - lerp(hy - 0.05, hy, h), y + lerp(hy - 0.05, hy, h), 0.004 + 0.06 * (1 - h), (a, b) => face(a, b) + e, 1, n);
    noz.push(K.surface([square(1, 0.052), square(0.55, 0.045), square(0.18, 0.024), at(1, 1, 0.07, 0), at(0.985, 0.985, 0.07, 0.06)], (a, b, z, v) => [0.06 + 0.01 * k, lerp(0.9, 0.6, v)], [0, 0, 1], null, false, 3));
    // the lining: bands that lap, down to the throat and a little past it
    const wall = plain ? [[0.06, 0.985, 0.985], [0.68, 0.8, 0.64]] : [[0.06, 0.985, 0.985], [0.27, 0.935, 0.9], [0.52, 0.85, 0.72], [0.84, 0.81, 0.65]], lap = 0.05;
    for (let i = 0; i < wall.length - 1; i++) { const [d0, a0, b0] = wall[i], [d1, a1, b1] = wall[i + 1];
      const g = K.surface([at(a0, b0, 0.075, d0), at(a0 - lap * 0.5, b0 - lap * 0.6, 0.075, d0 + 0.003), at(a1 - 0.012, b1 - 0.012, 0.075, d1 + 0.004)], (a, b, z, v, u) => [u * 0.5 + 0.13 * i, [0.9, 0.82, 0.5][Math.round(v * 2)]], null, C, true), N = g.attributes.normal, w = N.count / 3;
      for (let c = 0; c < 2 * w; c++) N.setXYZ(c, N.getX(2 * w + c % w), N.getY(2 * w + c % w), N.getZ(2 * w + c % w)); noz.push(g); }          // (a band's edge wears the band's light)
    const [de, ax, ay] = wall[wall.length - 1];
    bores.push(K.surface([at(ax, ay, 0.075, de), at(0.9, 0.8, 0.08, 1.2), at(0.9, 0.8, 0.08, 1.74)], (a, b, z, v, u) => [u * 4, v], null, C, true));
    // what holds the fire: an upright bar and two across, and behind them the wall that glows
    const bx = hx * 0.9, by = (hy - 0.05) * 0.8, zb = CELL_Z + 0.08 - 1.5, bar = (x0, x1, y0, y1) => bores.push(K.surface([[y0, x0], [y1, x1]].map(([q]) => [x0, x1].map(p => [p, q, zb])), () => [0.5, 0.95], [0, 0, 1]));      // (of the pipe's own sooty metal: in the dark pieces' paint the hangar's lamps made white pins of them, a metre and a half inside)
    if (!plain) { for (const q of [-0.36, 0.36]) bar(x + q * bx - 0.016, x + q * bx + 0.016, y - by, y + by); for (const q of [-0.42, 0.42]) bar(x - bx, x + bx, y + q * by - 0.014, y + q * by + 0.014); }
    const disc = new THREE.PlaneGeometry(2 * bx, 2 * by); disc.translate(x, y, CELL_Z + 0.08 - 1.7); discs.push(disc); flames.push([x, y, LIP - 0.1]);
  }
  return { skin, noz, dark, bores, discs, flames };
}
