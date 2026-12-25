// The Morrow's island close to, and her stern: what tells the eye how big she is. Rails and stanchions round every gallery, stairs from
// deck to deck, wings to her bridge, the flat faces of her radar, a mast with three legs and a string of flags, vents, rafts, floodlights,
// pipes up the funnel; at the stern her name, an open mooring deck and the platform under it. Metres of the ship's own; built once,
// in steps, into the near hull (src/carrier-shape.js calls it), so it costs triangles and not one draw call.
// Two lots: what is always there, and (`plain`) what DECK's close-up (src/carrier-deck-shape.js, within 1300 m) has a finer one of,
// left out while that is drawn: the landing side's rails and stairs, the bridge's front, the flags. That lot comes last in the shape.
import { Piece, block, drum, STEEL, CREAM, DARK, METAL, WARM, COLD } from './fortress-shape.js';

const GREY = [0.215, 0.235, 0.25], PALE = [0.29, 0.31, 0.32], LEAD = [0.105, 0.112, 0.12], WHITE = [0.62, 0.62, 0.58], RAIL = [0.36, 0.38, 0.39], RED = [0.42, 0.035, 0.03], AMBER = [0.62, 0.36, 0.03], BLUE = [0.04, 0.09, 0.3];

// a square bar from a to b
export function bar(a, b, r, col, r1 = r) {
  const P = new Piece(), d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = Math.hypot(...d) || 1, up = Math.abs(d[1] / n) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  const cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], unit = p => { const k = Math.hypot(...p) || 1; return p.map(v => v / k); };
  const s = unit(cross(d, up)), t = unit(cross(s, d)), at = (o, k, i) => { const x = [1, -1, -1, 1][i] * k, y = [1, 1, -1, -1][i] * k; return [0, 1, 2].map(j => o[j] + s[j] * x + t[j] * y); };
  for (let i = 0; i < 4; i++) P.quad(at(a, r, i), at(a, r, (i + 1) % 4), at(b, r1, (i + 1) % 4), at(b, r1, i), col);
  return P;
}
// rails round a rectangle: [x0, x1, z0, z1] at height y. open: sides left out ('x0', 'x1', 'z0', 'z1')
function rails(put, x0, x1, z0, z1, y, open = '') {
  const side = (a, b) => {
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.4)), at = (k, h) => [a[0] + (b[0] - a[0]) * k / n, y + h, a[1] + (b[1] - a[1]) * k / n];
    for (const h of [0.55, 1.08]) put(bar(at(0, h), at(n, h), 0.035, RAIL)); for (let k = 0; k <= n; k++) put(bar(at(k, 0), at(k, 1.1), 0.045, RAIL));
  };
  if (!open.includes('x0')) side([x0, z0], [x0, z1]); if (!open.includes('x1')) side([x1, z0], [x1, z1]); if (!open.includes('z0')) side([x0, z0], [x1, z0]); if (!open.includes('z1')) side([x0, z1], [x1, z1]);
}
// a stair from a to b (going along z, against a wall), its strings and treads
function stair(put, x, a, b, w = 0.8) {
  const n = Math.max(3, Math.round(Math.abs(b[0] - a[0]) / 0.5)); for (const s of [-w / 2, w / 2]) { put(bar([x + s, a[0], a[1]], [x + s, b[0], b[1]], 0.09, LEAD)); put(bar([x + s, a[0] + 1, a[1]], [x + s, b[0] + 1, b[1]], 0.035, RAIL)); }
  for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; put(block(x, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, w, 0.07, 0.3, PALE)); }
}
// an eight-sided flat face of the radar on a wall: axis 'x' or 'z', way +1 or -1
function plate(put, c, r, axis, way, col, rim) {
  const P = new Piece(), F = new Piece(), on = (k, q, out) => { const a = (k + 0.5) / 8 * Math.PI * 2, u = Math.cos(a) * q, v = Math.sin(a) * q; return axis === 'x' ? [c[0] + way * out, c[1] + v, c[2] - way * u] : [c[0] + way * u, c[1] + v, c[2] + way * out]; };
  const mid = axis === 'x' ? [c[0] + way * 0.16, c[1], c[2]] : [c[0], c[1], c[2] + way * 0.16];
  for (let k = 0; k < 8; k++) { P.quad(mid, on(k, r, 0.16), on(k + 1, r, 0.16), mid, col); F.quad(on(k, r, 0.16), on(k, r * 1.12, 0), on(k + 1, r * 1.12, 0), on(k + 1, r, 0.16), rim); }
  put(P); put(F);
}
const FONT = { M: ['1   1', '11 11', '1 1 1', '1   1', '1   1'], O: [' 111 ', '1   1', '1   1', '1   1', ' 111 '], R: ['1111 ', '1   1', '1111 ', '1  1 ', '1   1'], W: ['1   1', '1   1', '1 1 1', '11 11', '1   1'] };

// k: mast { z, y0, y1 }, funnel { x, y, z, w, l, h, dx, dz }, round { x, y, z, r }
export function* islandSteps(out, tag, k, plain) {
  const put = (P, glow = 0) => { for (const q of [P].flat()) out.push(tag(q, 0, glow)); }, also = (P, glow = 0) => { for (const q of [P].flat()) plain.push(tag(q, 0, glow)); }, mine = s => (s > 0 ? put : also), X = 26.7,
    rim = (x0, x1, z0, z1, y, open = '') => { rails(put, x0, x1, z0, z1, y, open + 'x0z0'); rails(also, x0, x1, z0, z1, y, open + 'x1z1'); }, { mast, funnel: F } = k;
  // galleries, their rails, and what stands on them
  rim(X - 5.6, X + 5.6, 3.4, 50.2, 25.74); rim(X - 5.2, X + 5.2, 5.2, 37.6, 30.74, 'z1');
  also(block(26.2, 31.5, 14, 16.6, 0.24, 4.4, LEAD)); rails(also, 18, 34.4, 11.9, 16.1, 31.74, 'z1'); for (const s of [1, -1]) { also(drum(26.2 + s * 7.4, 31.74, 13.2, 0.16, 0.16, 1.1, LEAD, 6)); also(drum(26.2 + s * 7.4, 32.84, 13.2, 0.42, 0.42, 0.7, METAL, 9)); also(bar([26.2 + s * 4.6, 27.6, 14], [26.2 + s * 8, 31.5, 14], 0.16, LEAD)); }          // the bridge's wings, a searchlight on each
  also(block(26.2, 35.05, 15, 11, 0.28, 17.6, LEAD, 0.97)); { const P = new Piece(), x0 = 21.6, x1 = 30.8, z = 6.98; P.quad([x0, 35, z - 0.1], [x1, 35, z - 0.1], [x1, 33.1, z + 0.05], [x0, 33.1, z + 0.05], DARK); also(P); }          // a brow over the bridge windows, dark glass behind the panes
  for (const s of [1, -1]) { const P = new Piece(), x = 26.2 + s * 4.93; s > 0 ? P.quad([x, 34.95, 7.4], [x, 34.95, 21.6], [x, 33.1, 21.6], [x, 33.1, 7.4], DARK) : P.quad([x, 33.1, 7.4], [x, 33.1, 21.6], [x, 34.95, 21.6], [x, 34.95, 7.4], DARK); also(P); }
  yield;
  // the radar's flat faces, to four sides; boxes that listen, white domes, whip aerials
  for (const s of [1, -1]) { plate(mine(s), [X + s * 3.42, 38.2, 17], 1.85, 'x', s, CREAM, STEEL); plate(put, [X, 38.2, s > 0 ? 22.42 : 11.58], 1.6, 'z', s, CREAM, STEEL); }
  for (const s of [1, -1]) {
    mine(s)(block(X + s * 5.3, 27.2, 9, 1.3, 1.9, 2.2, PALE, 0.9)); mine(s)(block(X + s * 5.3, 28, 33, 1.2, 1.4, 1.8, PALE, 0.9)); mine(s)(bar([X + s * 4.4, 26.6, 9], [X + s * 5.6, 27.3, 9], 0.14, LEAD));
    mine(s)(drum(X + s * 3.9, 35.35, 21, 0.5, 0.4, 0.8, LEAD, 8)); mine(s)(drum(X + s * 3.9, 36.15, 21, 0.95, 0.95, 0.8, CREAM, 10)); mine(s)(drum(X + s * 3.9, 36.95, 21, 0.95, 0.35, 0.75, CREAM, 10));
    for (const [z, h] of [[8.4, 5.5], [11, 4]]) mine(s)(bar([X + s * 4.6, 35.3, z], [X + s * 5.4, 35.3 + h, z - 0.4], 0.07, WHITE, 0.025));
    // life rafts in their cradles, lockers, a hose reel, and lamps that flood the deck
    for (let j = 0; j < 5; j++) { const z = 40.2 + j * 1.7, x = X + s * 4.9; mine(s)(bar([x, 26.5, z - 0.62], [x, 26.5, z + 0.62], 0.42, CREAM)); mine(s)(block(x, 25.74, z, 0.5, 0.42, 0.3, LEAD)); }
    for (let j = 0; j < 4; j++) mine(s)(block(X + s * 4.96, 30.74, 26 + j * 1.5, 0.6, 0.95 + (j % 2) * 0.4, 1, j === 2 ? RED : GREY));
  }
  for (const z of [6, 12, 18, 36, 42, 48]) { also(bar([X - 5.7, 25.5, z], [X - 6.5, 25.1, z], 0.06, LEAD)); also(block(X - 6.6, 24.75, z, 0.5, 0.4, 1.3, LEAD, 0.8)); { const P = new Piece(); P.quad([X - 6.88, 24.72, z + 0.5], [X - 6.88, 24.72, z - 0.5], [X - 6.38, 24.72, z - 0.5], [X - 6.38, 24.72, z + 0.5], WARM); also(P, 3); } }
  yield;
  // stairs up her inboard side and her after end, awnings over the doors at the foot, a crane arm, ducts on the roofs
  stair(also, X - 5.55, [19, 47], [25.5, 40.4]); stair(also, X - 5, [25.7, 35.6], [30.6, 30.6]); stair(put, 32.2, [25.7, 12], [31.6, 17.6]); stair(put, X + 2.9, [31, 27.4], [35.3, 23]);
  for (const z of [9, 16.5, 24, 31.5]) { also(block(X - 5.5, 21.45, z, 1, 0.12, 1.7, LEAD)); also(block(X - 5.2, 19, z + 1.35, 0.35, 1, 0.5, RED)); }
  for (const [x, z, w, h, l] of [[24.6, 42.5, 1.6, 1.3, 2.2], [29.2, 47.6, 2, 1, 1.5], [24.4, 48, 1.3, 1.6, 1.3], [29.4, 38.8, 1.8, 1.2, 1.4]]) { put(block(x, 25.74, z, w, h, l, PALE, 0.96)); put(block(x, 25.74 + h, z, w * 0.7, 0.18, l * 0.7, DARK)); }
  for (const [x, y, z] of [[23.4, 35.35, 18.5], [28.6, 40.45, 19.8], [24.6, 40.45, 19.8], [29.8, 31, 24.4]]) { put(drum(x, y, z, 0.24, 0.24, 0.9, GREY, 7)); put(drum(x, y + 0.9, z, 0.55, 0.3, 0.35, LEAD, 8)); }
  rim(X - 3.3, X + 3.3, 11.8, 22.2, 40.42); rim(X - 4.4, X + 4.4, 7, 11.4, 35.33, 'z1');
  // the funnel: bands, louvred boxes at its foot, pipes up its after side, a ladder, a walk round its top
  for (const t of [0.2, 0.42, 0.64]) put(block(F.x + F.dx * t, F.y + F.h * t, F.z + F.dz * t, F.w * (1 - 0.1 * t) + 0.24, 0.22, F.l * (1 - 0.1 * t) + 0.24, GREY));
  for (const s of [1, -1]) { put(block(F.x + s * (F.w / 2 + 0.5) + 0.35, F.y, F.z + 1, 1.2, 3.4, 6, GREY, 0.95)); for (let j = 0; j < 6; j++) put(block(F.x + s * (F.w / 2 + 1.12) + 0.35, F.y + 0.5 + j * 0.45, F.z + 1, 0.1, 0.12, 5.2, DARK)); }
  for (const [d, r, c] of [[-1.8, 0.24, METAL], [-1.1, 0.16, PALE], [1.6, 0.2, METAL]]) put(bar([F.x + d, F.y, F.z + F.l / 2 + 0.3], [F.x + d + F.dx, F.y + F.h + 1, F.z + F.l * 0.45 + F.dz + 0.3], r, c));
  { const t = 0.8, x = F.x + F.dx * t, y = F.y + F.h * t, z = F.z + F.dz * t, w = F.w * 0.46 + 1.1, l = F.l * 0.46 + 1.1; for (const [cx, cz, a, b] of [[x - w + 0.45, z, 0.95, l * 2], [x + w - 0.45, z, 0.95, l * 2], [x, z - l + 0.45, w * 2, 0.95], [x, z + l - 0.45, w * 2, 0.95]]) put(block(cx, y, cz, a, 0.12, b, LEAD)); rails(put, x - w, x + w, z - l, z + l, y + 0.12); }
  yield;
  // the mast: two legs more, platforms with rails, cross-arms' aerials, a bar radar, lamps, signal flags and her colours
  const mz = y => mast.z + (y - mast.y0) * 0.18; for (const s of [1, -1]) put(bar([X + s * 2.6, 40.5, 20.8], [X + s * 0.4, 53.4, mz(53.4) + 0.4], 0.24, LEAD, 0.16));
  for (let y = 43.5; y < 52; y += 2.1) for (const s of [1, -1]) { const w = v => 2.6 - (v - 40.5) / 12.9 * 2.2; put(bar([X + s * w(y), y, 20.8 - (y - 40.5) * 0.03], [X, y + 1.3, mz(y + 1.3) + 0.5], 0.07, LEAD)); }
  for (const [y, w, l] of [[46.6, 5.4, 4], [51.4, 4, 3]]) { const z = mz(y) - 0.6; put(block(X, y, z, w, 0.16, l, LEAD)); rails(put, X - w / 2, X + w / 2, z - l / 2, z + l / 2, y + 0.16); }
  put(drum(X, 51.56, mz(51.4) - 1.4, 0.4, 0.4, 0.7, LEAD, 8)); put(block(X, 52.3, mz(51.4) - 1.4, 3.8, 0.36, 0.3, CREAM)); for (const s of [1, -1]) { put(drum(X + s * 1.9, 46.76, mz(46.6) - 1.4, 0.6, 0.6, 0.55, CREAM, 9)); put(drum(X + s * 1.9, 47.31, mz(46.6) - 1.4, 0.6, 0.2, 0.5, CREAM, 9)); }
  for (const [y, w] of [[49, 11], [53.5, 7.5], [57.5, 4.5]]) for (const f of [0.18, 0.32]) for (const s of [1, -1]) { const z = mz(y); put(block(X + s * w * f, y + 0.4, z, 0.5, 0.5, 0.5, f > 0.2 ? CREAM : LEAD, 0.7)); put(bar([X + s * w * f, y, z], [X + s * w * f, y - 1.3, z], 0.05, DARK)); }
  for (const s of [1, -1]) { also(bar([X + s * 5, 49.2, mz(49)], [X + s * 3.4, 35.4, 21.6], 0.025, DARK)); also(bar([X + s * 3.4, 53.7, mz(53.5)], [X + s * 3.2, 40.6, 22], 0.02, DARK)); }          // halyards
  { const flag = (x, y, z, w, h, cols) => { const n = cols.length, P = new Piece(); for (let j = 0; j < n; j++) { const a = j / n, b = (j + 1) / n, wv = t => Math.sin(t * 5 + x) * 0.16 * t, q = [[x + wv(a), y + h, z + w * a], [x + wv(b), y + h - 0.05, z + w * b], [x + wv(b), y - 0.05, z + w * b], [x + wv(a), y, z + w * a]]; P.quad(...q, cols[j]); P.quad(q[3], q[2], q[1], q[0], cols[j]); } also(P); };
    [[RED, WHITE, RED], [BLUE, AMBER], [WHITE, BLUE, WHITE], [AMBER, RED], [BLUE, WHITE]].forEach((c, j) => { const t = 0.16 + j * 0.11; flag(X - 5 + 1.6 * t, 49.2 - 13.8 * t - 0.6, mz(49) + (21.6 - mz(49)) * t, 1.5, 1.05, c); });
    also(bar([X, 56, mz(56)], [X, 58.6, mz(56) + 3.4], 0.07, LEAD)); flag(X, 55.9, mz(56) + 3.2, 3.6, 2.2, [BLUE, BLUE, WHITE, AMBER, WHITE, BLUE]); }          // (our own colours: blue, a white and amber band)
  yield;
  // the stern: her name, the mooring deck open under it with its rail and bollards, the platform the boats come to
  { const N = new Piece(), px = 0.3, wide = 6 * px, all = 'MORROW', x0 = all.length * wide / 2 - px / 2; [...all].forEach((ch, i) => FONT[ch].forEach((row, r) => { for (let c = 0; c < 5; c++) if (row[c] === '1') { let e = c; while (row[e + 1] === '1') e++; const a = i * wide + c * px - x0, b = i * wide + (e + 1) * px - x0, y = 9.7 - r * px; N.quad([b, y, 150.3], [a, y, 150.3], [a, y - px, 150.3], [b, y - px, 150.3], WHITE); c = e; } })); put(N); }
  { const P = new Piece(); for (const s of [1, -1]) P.quad([s > 0 ? 13.4 : -7, 7.4, 150.2], [s > 0 ? 7 : -13.4, 7.4, 150.2], [s > 0 ? 7 : -13.4, 4.9, 150.2], [s > 0 ? 13.4 : -7, 4.9, 150.2], DARK); put(P); const G = new Piece(); for (const x of [-11.6, -8.8, 8.8, 11.6]) G.quad([x + 0.35, 7.2, 150.24], [x - 0.35, 7.2, 150.24], [x - 0.35, 7, 150.24], [x + 0.35, 7, 150.24], WARM); put(G, 1.6); }
  put(block(0, 4, 151.6, 27, 0.35, 3.2, LEAD)); rails(put, -13.4, 13.4, 150.3, 153, 4.35, 'z0'); for (const x of [-10.5, -9.6, 9.6, 10.5]) put(drum(x, 4.35, 151.4, 0.24, 0.24, 0.7, DARK, 7));
  for (const s of [1, -1]) { put(bar([s * 12.6, 1.2, 150], [s * 12.6, 4, 152.6], 0.16, LEAD)); put(block(s * 16.4, 10.4, 150.4, 1.2, 1.4, 1, LEAD)); put(block(s * 16.4, 11.8, 150.4, 0.9, 0.5, 0.9, COLD, 0.8)); }
  for (const x of [-14.4, 14.4]) for (let j = 0; j < 12; j++) put(block(x, 5 + j * 0.8, 150.25, 0.6, 0.07, 0.16, RAIL));
}
