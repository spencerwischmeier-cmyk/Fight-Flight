// The Ironwake: an invented heavy cruiser, 300 m long, for the open sea. This file is its shape and nothing else
// (src/cruiser.js sails it and fights it). Bow along -Z, starboard +X, up +Y with the waterline at 0, metres, true size.
//
// What tells it from any real ship, and from a kilometre away: two funnels side by side with a bridge joining their
// tops, a tower of stepped decks leaning back over its middle, a bow like an axe, and a gun deck cut down at the stern.
// Corners carry `aTag` as the Nightwharf's do (src/fortress-shape.js), and it is built with the same kit.
import { Piece, block, drum, tag, merge, STEEL, RUST, CREAM, DARK, METAL, WARM, COLD, EMBER } from './fortress-shape.js';
import { hull, rowsOf } from './enemy-shapes.js';

export const CRUISER = 'Ironwake', LONG = 300;
const GREY = [0.205, 0.225, 0.24], PALE = [0.285, 0.305, 0.315], WOOD = [0.235, 0.165, 0.105], LEAD = [0.10, 0.108, 0.115];
// the hull: [z, half its breadth, up to the deck, down, middle, squareness]; then the deck's height along it
const HULL = [[-151, 0.7, 14.5, 9, 6, 2.4], [-143, 3.4, 13.7, 10, 6, 3.4], [-128, 8.2, 12.3, 11, 6, 6], [-104, 13.6, 10.6, 12, 6, 9], [-70, 17.4, 9.2, 12, 6, 12], [-20, 19.2, 8.6, 12, 6, 12], [50, 19.2, 8.4, 12, 6, 12], [84, 18, 8.3, 12, 6, 12]];
const STERN = [[84, 18, 3.4, 12, 6, 12], [118, 15, 3.3, 11, 6, 10], [140, 11, 3.4, 9, 6, 8], [149, 8.4, 3.6, 7, 6, 6]];
const at = (R, z, i) => { let k = 0; while (k < R.length - 2 && z > R[k + 1][0]) k++; const a = R[k], b = R[k + 1], t = Math.min(1, Math.max(0, (z - a[0]) / (b[0] - a[0]))); return a[i] + (b[i] - a[i]) * t; };
export const deckAt = z => { const R = z < 84 ? HULL : STERN; return at(R, z, 4) + at(R, z, 2); };
export const beamAt = z => at(z < 84 ? HULL : STERN, z, 1);

// The blocks that stand on it, from the deck up: [x, foot, z, width, height, length, paint, how much narrower the top is].
// The same list is what is drawn and what is solid.
const BLOCKS = [
  [0, 14, -22, 27, 5.5, 62, GREY, 0.94], [0, 19.5, -24, 18, 5, 33, PALE, 0.97], [0, 24.5, -20.5, 13, 8.5, 20, GREY, 0.95], [0, 33, -18, 10.4, 6, 14, PALE, 0.95], [0, 39, -16.5, 8.6, 5, 11, GREY, 0.96], [0, 44, -15.5, 13, 3.4, 9, PALE, 1.05],
  [0, 14, 34, 28, 6, 40, GREY, 0.94], [0, 20, 36, 23, 4.5, 22, PALE, 0.92],
  [0, 14, 70, 24, 6, 26, GREY, 0.93], [0, 20, 72, 13, 5.5, 14, PALE, 0.9],
];
const FUNNEL = { x: 6.6, z: 34, r: 4.6, y0: 24, y1: 47 };

export const PARTS = [
  { kind: 'turret', at: [0, deckAt(-101) + 2.2, -101] },
  { kind: 'turret', at: [0, deckAt(-70) + 7.2, -70] },
  { kind: 'turret', at: [0, deckAt(110) + 2.6, 110] },
  { kind: 'launcher', at: [0, 21.6, 58.5] },
  { kind: 'launcher', at: [0, 15.6, -53.5] },
  { kind: 'radar', at: [0, 60, -14] },
  { kind: 'engine', at: [0, 27, 34], nozzle: [0, 47, 34] },
  { kind: 'core', at: [0, 16.4, 9.5] },
].map((p, i) => ({ up: p.kind === 'engine' ? 0 : 1, ...p, tag: i + 1, half: 0, name: '' }));
export const CORE = PARTS.length - 1;
export const LAMPS = { left: [-14, 33, -20], right: [14, 33, -20], top: [0, 69, -14], tail: [0, 14, 148] };

// Its two searchlights, on platforms out from the tower: they burn after dark (src/searchlight.js)
export const SEARCH = [[-7.2, 35.6, -12.6], [7.2, 35.6, -12.6]];

// Is a point (the ship's own metres) inside it, or within `pad` of it?
export function solid(x, y, z, pad = 0) {
  const ax = Math.abs(x);
  if (ax > 20 + pad || y > 70 + pad || y < -6 - pad || z < -152 - pad || z > 150 + pad) return false;
  const zz = Math.min(149, Math.max(-151, z));
  if (y < deckAt(zz) + pad && ax < beamAt(zz) + pad) return true;
  for (const [bx, y0, bz, w, h, l] of BLOCKS) if (y > y0 - pad && y < y0 + h + pad && Math.abs(x - bx) < w / 2 * 0.96 + pad && Math.abs(z - bz) < l / 2 * 0.96 + pad) return true;
  if (y < FUNNEL.y1 + 1 + pad && Math.hypot(ax - FUNNEL.x, z - FUNNEL.z) < FUNNEL.r + pad) return true;
  if (y > 47 && ax < 1.4 + pad * 0.8 && Math.abs(z + 14) < 1.6 + pad * 0.8) return true;          // (the mast)
  if (z < -58 + pad && z > -83 - pad && ax < 8 + pad && y < 20 + pad) return true;                 // (the second turret's barbette)
  return z > 60 - pad && z < 82 + pad && ax < 1.2 + pad * 0.8 && y < 45 + pad;
}

function row(out, x, y, z, l, side, col, glow, gap = 2.6, h = 0.8) {          // lit windows along a wall that faces -x or +x (side), or ahead (0)
  const n = Math.max(1, Math.floor(l / gap));
  for (let k = 0; k < n; k++) {
    const m = -l / 2 + (k + 0.5) * l / n, w = gap * 0.32, P = new Piece(), r = (k * 7 + Math.round(y * 3 + z)) % 10, on = glow > 1.3 || r > 3;
    if (side > 0) P.quad([x, y + h, z + m - w], [x, y + h, z + m + w], [x, y, z + m + w], [x, y, z + m - w], on ? col : DARK);
    else if (side < 0) P.quad([x, y, z + m - w], [x, y, z + m + w], [x, y + h, z + m + w], [x, y + h, z + m - w], on ? col : DARK);
    else P.quad([x + m - w, y + h, z], [x + m + w, y + h, z], [x + m + w, y, z], [x + m - w, y, z], on ? col : DARK);
    out.push(tag(P, 0, on ? glow : 0));
  }
}
export function buildCruiserHull(far = false) { const it = cruiserSteps(far); let r = it.next(); while (!r.done) r = it.next(); return r.value; }
// The same in eight steps, for building it while somebody flies: no one frame carries it all. What it returns is the shape.
export function* cruiserSteps(far = false) {
  const out = [], put = (P, part = 0, glow = 0) => { for (const q of [P].flat()) out.push(tag(q, part, glow)); };
  put(hull(rowsOf(HULL, far, 3), far ? 10 : 24, GREY, far)); put(hull(rowsOf(STERN, far, 3), far ? 10 : 24, GREY, far));
  yield;
  { // the decks: planks, laid just over the hull's own top, in from its edge
    for (const [z0, z1] of [[-140, 83.6], [84.4, 147]]) {
      const P = new Piece(), n = far ? 4 : 14;
      for (let i = 0; i < n; i++) { const a = z0 + (z1 - z0) * i / n, b = z0 + (z1 - z0) * (i + 1) / n, y = z => deckAt(z) + 0.14, w = z => beamAt(z) * (z < -120 ? 0.72 : 0.9); P.quad([-w(a), y(a), a], [-w(b), y(b), b], [w(b), y(b), b], [w(a), y(a), a], WOOD); }
      put(P);
    }
  }
  for (const [x, y, z, w, h, l, c, t] of BLOCKS) put(block(x, y, z, w, h, l, c, t, LEAD, 1 - (1 - t) * w / l));
  // the tower's galleries: each floor stands out over the one below it
  if (!far) for (const [y, z, w, l] of [[24.4, -21.5, 17, 27], [32.9, -18.6, 14.6, 19], [38.9, -17, 11.8, 14.5], [47.3, -15.5, 14.8, 10.6]]) { put(block(0, y, z, w, 0.45, l, LEAD)); for (const s of [1, -1]) put(block(s * (w / 2 - 0.1), y + 0.4, z, 0.12, 0.9, l, PALE)); }
  yield;
  // the two funnels, raked casings with black caps, and the bridge that joins them: the ship's own mark
  for (const s of [1, -1]) { put(drum(s * FUNNEL.x, FUNNEL.y0, FUNNEL.z, FUNNEL.r, FUNNEL.r * 0.86, 18, PALE, far ? 6 : 18, DARK), 7); put(drum(s * FUNNEL.x, FUNNEL.y0 + 18, FUNNEL.z, FUNNEL.r * 0.94, FUNNEL.r * 0.9, 5, DARK, far ? 6 : 18, METAL, far ? 0 : FUNNEL.r * 0.7), 7); }
  put(block(0, 36, FUNNEL.z, 10, 3.6, 5.4, GREY, 0.9), 7);
  // the mast and its arms, the after mast, the barbette under the second turret
  put(block(0, 47.6, -14, 2.6, 12, 2.8, LEAD, 0.6)); put(block(0, 20, 74.5, 1.6, 25, 1.6, LEAD, 0.5)); put(drum(0, deckAt(-70), -70, 8, 7.8, 5.4, GREY, far ? 8 : 20));
  if (far) { for (const s of [1, -1]) for (const [y, z, l] of [[21.5, -24, 30], [16.6, -22, 56]]) { const P = new Piece(), x = s * (y > 20 ? 9.1 : 13.6); P.quad(...(s > 0 ? [[x, y + 0.7, z - l / 2], [x, y + 0.7, z + l / 2], [x, y, z + l / 2], [x, y, z - l / 2]] : [[x, y, z - l / 2], [x, y, z + l / 2], [x, y + 0.7, z + l / 2], [x, y + 0.7, z - l / 2]]), WARM); put(P, 0, 0.5); } }
  else {
    put(block(0, 60.5, -14, 0.5, 8, 0.5, DARK, 0.5)); for (const [y, w] of [[51, 15], [54.6, 10]]) { put(block(0, y, -13.4, w, 0.5, 0.6, LEAD)); for (const s of [1, -1]) put(block(s * w * 0.46, y + 0.5, -13.4, 0.3, 3.4, 0.3, DARK, 0.4)); }
    put(block(0, 35, 74.5, 9, 0.5, 0.6, LEAD)); put(block(0, 41, 73.4, 6, 3, 0.4, CREAM));
    yield;
    // the bridge: cold light across its front, wings out to each side, warm rows down the tower and along the decks
    row(out, 0, 45, -20.2, 11, 0, COLD, 1.5, 1.5, 1.2); for (const s of [1, -1]) { put(block(s * 10, 43, -16.5, 8, 1.1, 4, PALE, 0.96, LEAD)); row(out, s * 6.72, 45, -15.5, 7.4, s, COLD, 1.4, 1.5, 1.2);
      row(out, s * 13.35, 16.4, -22, 56, s, WARM, 1.2); row(out, s * 8.95, 21.6, -24, 30, s, WARM, 1.2); row(out, s * 6.5, 27.4, -20.5, 17, s, WARM, 1.1); row(out, s * 5.2, 35.2, -18, 12, s, WARM, 1.1); row(out, s * 13.8, 16.6, 34, 36, s, WARM, 1.1); row(out, s * 11.8, 16.6, 70, 22, s, WARM, 1.1);
      // ports along the hull, two rows; an anchor in its hawse; a rubbing strake
      for (const y of [7.4, 10.6]) for (let z = -96; z < 78; z += 5.2) { const x = s * (beamAt(z) + 0.06), P = new Piece(); if ((Math.round(z * 3 + y) % 7) < 3) continue; P.quad(...(s > 0 ? [[x, y + 0.7, z], [x, y + 0.7, z + 0.9], [x, y, z + 0.9], [x, y, z]] : [[x, y, z], [x, y, z + 0.9], [x, y + 0.7, z + 0.9], [x, y + 0.7, z]]), WARM); put(P, 0, 1); }
      put(block(s * (beamAt(-134) + 0.2), 12, -134, 1.2, 3.4, 2.6, DARK, 0.7)); put(block(s * 19.2, 12.7, 12, 0.7, 0.6, 128, LEAD));
      yield;
      // small gun tubs along each side, boats under their davits, vents, searchlight platforms on the tower
      for (const z of [-40, -14, 22, 46, 64]) { put(drum(s * 16.2, 14, z, 2.5, 2.5, 1.4, LEAD, 12, DARK, 2.1)); put(block(s * 16.2, 14.6, z, 1.6, 1.7, 1.9, PALE, 0.7)); for (const q of [-0.4, 0.4]) put(block(s * (17.8), 16, z + q, 3.4, 0.22, 0.22, DARK)); }
      for (const z of [-30, 34]) { put(hull([[z - 5, 0.4, 0.4, 0.5, 17.6], [z - 2.5, 1.4, 0.7, 1.2, 17.6], [z + 2.5, 1.4, 0.7, 1.2, 17.6], [z + 4.6, 0.9, 0.6, 0.9, 17.6]], 10, CREAM, false, { x: s * 15.8 })); for (const q of [-3, 3]) put(block(s * 15.8, 14, z + q, 0.35, 6.4, 0.35, LEAD)); }
      for (const [x, z] of [[9, 52], [6, -84], [10, 96], [6, 126]]) { const y = deckAt(z); put(drum(s * x, y, z, 0.7, 0.6, 1.6, PALE, 10)); put(drum(s * x, y + 1.6, z, 1.1, 0.9, 0.7, PALE, 10, LEAD)); }
      put(drum(s * 7.2, 33.2, -12, 1.9, 1.9, 0.5, LEAD, 12)); put(drum(s * 7.2, 33.7, -12, 1.1, 1.1, 1.6, PALE, 12, CREAM)); put(block(s * 5.2, 24.4, 49, 2.6, 2.6, 3, LEAD, 0.8));
      // fire-control domes, one each side of the tower
      put(hull([[-35, 1.4, 1.4, 1.2, 26.4], [-33, 2.4, 2.4, 1.6, 26.4], [-31, 1.6, 1.6, 1.3, 26.4]], 12, CREAM, false, { x: s * 6.6 })); }
    yield;
    // the forecastle: a wave-breaker, anchor chains, capstans, a flagstaff; the quarterdeck: a crane, hatches, a boat slide
    for (const s of [1, -1]) { const P = block(s * 5.4, deckAt(-119), -119 + 1.5, 10, 2.2, 0.6, GREY, 1); put(P); put(block(s * 2.2, deckAt(-134) - 0.3, -130, 0.5, 0.7, 14, DARK)); put(drum(s * 2.2, deckAt(-122) - 0.2, -122.5, 1, 0.8, 1.7, LEAD, 10)); }
    put(block(0, deckAt(-149), -149, 0.25, 8, 0.25, DARK, 0.5)); put(block(-7.5, deckAt(132), 132, 2, 9, 2, LEAD, 0.6)); put(block(-7.5, deckAt(132) + 8.4, 137.5, 0.8, 0.8, 14, RUST)); put(block(5, deckAt(134), 134, 5, 1, 7, LEAD, 0.9)); put(block(0, deckAt(147), 147.6, 0.25, 6.5, 0.25, DARK, 0.5));
    for (const [x, z, w, l] of [[-9, -88, 3, 4], [9, -88, 3, 4], [0, -121, 3, 3], [-8, 92, 3, 4], [8, 92, 3, 4]]) put(block(x, deckAt(z), z, w, 0.9, l, LEAD, 0.9));
    // rails round the edge: posts would be hairs, so a thin low strake of wire
    for (const s of [1, -1]) for (let z = -128; z < 80; z += 16) { const P = new Piece(), a = beamAt(z) * 0.93, b = beamAt(z + 16) * 0.93, y = deckAt(z) + 1.2, q = deckAt(z + 16) + 1.2; P.quad([s * a, y, z], [s * b, q, z + 16], [s * b, q + 0.12, z + 16], [s * a, y + 0.12, z], DARK); P.quad([s * a, y + 0.12, z], [s * b, q + 0.12, z + 16], [s * b, q, z + 16], [s * a, y, z], DARK); put(P); }
  }
  yield;
  // the launchers: a deck house of eight cells each
  for (const p of PARTS) if (p.kind === 'launcher') { const [x, y, z] = p.at; put(block(x, y - 1.8, z, 12, 2.8, 10, PALE, 0.95, LEAD), p.tag); if (!far) for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) put(block(x + (i - 1.5) * 2.7, y + 1, z + (j - 0.5) * 4, 2.1, 0.5, 3, (i + j) % 2 ? RUST : CREAM, 0.85), p.tag); }
  // the magazine: a trunk between tower and funnels, its glow at the bottom, shut under two leaves until the end
  { const c = PARTS[CORE].at; put(drum(0, 13.6, c[2], 6.6, 6.2, 2.4, STEEL, far ? 8 : 20, RUST, far ? 0 : 5), CORE + 1); if (!far) put(drum(0, 14.2, c[2], 3, 2.2, 1.4, EMBER, 12, [1, 0.75, 0.4]), CORE + 1, 3.2); }
  yield;
  return merge(out);
}
// What moves: a turret's house and its three barrels (along -Z, pivoted at the house's middle), the radar's dish, a leaf
export function buildCruiserPiece(what) {
  const o = [];
  if (what === 'house') { o.push(drum(0, -2.2, 0, 7, 7, 1.6, LEAD, 20), block(0, -0.8, 1.6, 12.6, 4.6, 16, GREY, 0.82, PALE, 0.86), block(0, 0.2, -6.4, 10.6, 2.8, 2.6, LEAD, 0.9)); for (const s of [1, -1]) o.push(block(s * 5.9, 1.4, 5.6, 2, 1.3, 2.4, PALE, 0.8), block(s * 3, 3.8, 3, 1.4, 0.8, 1.8, LEAD, 0.8)); o.push(block(0, 3.8, 6.4, 3.4, 0.7, 2.4, RUST, 0.9)); }
  else if (what === 'barrels') for (const x of [-3.3, 0, 3.3]) o.push(block(x, -0.9, -8, 1.7, 1.7, 4.4, LEAD, 0.85), tube(x, 0, -10, -18, 0.72, 0.6, PALE), tube(x, 0, -18, -27, 0.52, 0.42, LEAD), tube(x, 0, -27, -28, 0.56, 0.56, DARK));
  else if (what === 'dish') {
    for (let k = -3; k <= 3; k++) { const z = -0.1 * k * k; o.push(block(k * 1.9, -1.6 + Math.abs(k) * 0.3, z, 1.75, 4.2 - Math.abs(k) * 0.6, 0.3, k % 2 ? CREAM : PALE)); }
    o.push(block(0, 0.2, 0.9, 12, 0.5, 0.6, STEEL), block(0, -2, 0.7, 1.1, 2.4, 1.1, METAL), block(0, 0.2, -3, 0.4, 0.4, 4, DARK));
  } else o.push(block(3, 0, 0, 6, 0.8, 11, GREY, 0.95, RUST), block(3, 0.8, 0, 3, 0.5, 8, STEEL, 0.8));
  for (const P of o) tag(P); const g = merge(o); g.deleteAttribute('aTag');
  return g;
}
function tube(x, y, z0, z1, r0, r1, col) { return hull([[z1, r1, r1, r1, y], [z0, r0, r0, r0, y]], 8, col, true, { x }); }
