// What stands on an aircraft besides its colour: the number, the badge and the touches of its squadron (round 16). Before, all twenty wore
// the same "07" and the same ring at the same size. `DRESS` gives each its own hand: how the number is cut and how large, what goes on which
// wing, one touch on the fin or the wingtips, and the number once more on the flank of the nose, where a real one has it. All invented.
// A pilot's own design (paint shop) and the schemes with a pattern or coloured edges keep their sizes and hands but get no touches: theirs count.
//
// Lettering on a round flank: the sheet is the aircraft seen from straight above, so what is painted near its outline is drawn out down the
// flank. `sidePlan(model)` measures the skin there once (how far along the skin each step across the sheet goes) and `drawFlank` paints the
// letters in narrow slices, each squeezed by as much as the skin will stretch it: read from the side they stand as if on a flat wall.
import * as THREE from 'three';

// num: the number's size (1 is what all had); cut: solid, slant, stencil, shade (a dark one under it), thin; badge: the badge's size; wings: what the
// top of the wings wears, left and right ('badge', 'num', null; the underside the other way round); fin / tip: a touch and its colour; nose: height in metres; ring false: no badge on the fin (a formation strip lies there)
const BRICK = '118,52,44', SLATE = '46,58,74', NAVY = '40,54,88', OCHRE = '156,122,62', MOSS = '66,76,56', INK = '32,35,40', PALE = '206,210,212', RUST = '134,78,48', TEAL = '48,86,92';
export const DRESS = {
  SF: { num: 1, cut: 'solid', badge: 1, wings: ['badge', 'num'], fin: ['band', SLATE], ring: false, nose: 0.30 },
  VG: { num: 1.12, cut: 'slant', badge: 1.25, wings: ['badge', 'badge'], fin: ['sash', INK], nose: 0.32 },
  BW: { num: 1.5, cut: 'thin', badge: 1.2, wings: ['num', 'badge'], tip: ['bars', INK], nose: 0.26 },
  ST: { num: 0.95, cut: 'stencil', badge: 0.95, wings: ['badge', 'num'], fin: ['tip', NAVY], nose: 0.36 },
  CJ: { num: 1.25, cut: 'shade', badge: 1.1, wings: ['num', 'badge'], fin: ['checks', BRICK], nose: 0.46 },
  AJ: { num: 0.9, cut: 'stencil', badge: 0.85, wings: ['badge', 'num'], fin: ['bars', MOSS], nose: 0.40 },
  FS: { num: 0.72, cut: 'solid', badge: 0.8, wings: ['badge', null], fin: ['chevrons', SLATE], nose: 0.24 },
  DL: { num: 1.05, cut: 'slant', badge: 1.0, wings: ['num', 'badge'], fin: ['tip', OCHRE], nose: 0.28 },
  TB: { num: 1.1, cut: 'shade', badge: 1.0, wings: ['badge', 'num'], fin: ['bars', RUST], nose: 0.32 },
  VT: { num: 1.2, cut: 'thin', badge: 1.35, wings: ['badge', null], tip: ['band', SLATE], nose: 0.26 },
  LB: { num: 0.9, cut: 'solid', badge: 0.8, wings: ['badge', 'num'], fin: ['band', BRICK], nose: 0.34 },
  NF: { num: 1.3, cut: 'shade', badge: 1.3, wings: ['badge', 'badge'], fin: ['checks', INK], tip: ['band', BRICK], nose: 0.50 },
  CD: { num: 0.8, cut: 'slant', badge: 0.85, wings: ['num', 'badge'], fin: ['sash', TEAL], ring: false, nose: 0.24 },
  GW: { num: 1.15, cut: 'stencil', badge: 1.1, wings: ['badge', 'num'], fin: ['chevrons', RUST], nose: 0.42 },
  BX: { num: 0.8, cut: 'thin', badge: 0.7, wings: ['badge', 'num'], fin: ['tip', INK], nose: 0.24 },
  PA: { num: 1.0, cut: 'stencil', badge: 1.0, wings: ['num', 'badge'], fin: ['bars', OCHRE], nose: 0.44 },
  SJ: { num: 1.3, cut: 'shade', badge: 0.7, wings: ['badge', 'num'], fin: ['sash', NAVY], nose: 0.28 },
  SV: { num: 0.7, cut: 'thin', badge: 0.7, wings: ['badge', null], nose: 0.24 },
  QM: { num: 1.0, cut: 'solid', badge: 1.2, wings: ['num', 'badge'], fin: ['band', INK], nose: 0.40 },
  HD: { num: 0.8, cut: 'stencil', badge: 0.8, wings: ['badge', 'num'], nose: 0.30 },
  // the third lot (round 42). `at` [x, z] and `onFin` set right what stands on a light strip, a seam that glows or another mark (in metres on the sheet, over the shape's own `mark` and `finMark`; tools/marksit.node.mjs measures it). `ink`: what the wings wear in the factory coat, where they are of another color than the body
  TS: { num: 0.8, cut: 'solid', badge: 0.75, wings: ['badge', 'num'], nose: 0.26, at: [4.0, 3.45], onFin: { rx: 7.2, ry: 1.2 } },          // (dark on its dark tiles, and cut by their edge: now on the pale skin behind them)
  CL: { num: 0.9, cut: 'slant', badge: 0.9, wings: ['badge', 'num'], nose: 0.26 },
  TD: { num: 1.1, cut: 'stencil', badge: 1.1, wings: ['badge', 'num'], nose: 0.30 },
  HL: { num: 0.8, cut: 'solid', badge: 0.8, wings: ['num', 'badge'], nose: 0.22 },
  OR: { num: 1.2, cut: 'solid', badge: 1.0, wings: ['badge', 'num'], nose: 0.30, at: [4.65, 2.1] },
  LV: { num: 1.1, cut: 'slant', badge: 1.1, wings: ['num', 'badge'], nose: 0, at: [2.4, 4.2] },
  WR: { num: 0.8, cut: 'stencil', badge: 0.75, wings: ['badge', 'num'], nose: 0.34, onFin: { y: 0.85 } },
  FT: { num: 1.0, cut: 'shade', badge: 0.9, wings: ['num', 'badge'], nose: 0.28, onFin: { rx: 7.3 } },
  BR: { num: 1.1, cut: 'stencil', badge: 1.0, wings: ['num', 'badge'], nose: 0.26 },
  EB: { num: 0.9, cut: 'solid', badge: 0.9, wings: ['badge', 'num'], nose: 0.30, onFin: { rx: 6.4 } },
  SK: { num: 1.2, cut: 'slant', badge: 1.15, wings: ['badge', 'num'], nose: 0.34, onFin: { sx: 6.5, sy: 0.57 } },
  TH: { num: 1.3, cut: 'thin', badge: 1.3, wings: ['badge', 'num'], nose: 0.28 },
  MW: { num: 0.9, cut: 'slant', badge: 1.0, wings: ['num', 'badge'], nose: 0.26 },
  AG: { num: 1.0, cut: 'stencil', badge: 0.8, wings: ['badge', 'num'], nose: 0.32, at: [3.5, 2.4], onFin: { x: 6.95, sx: 6.85, rx: 7.15 } },
  PR: { num: 0.95, cut: 'solid', badge: 0.9, wings: ['badge', 'num'], nose: 0.30, onFin: { rx: 7.4 } },
  LF: { num: 0.85, cut: 'solid', badge: 0.8, wings: ['num', 'badge'], nose: 0.32, onFin: { rx: 6.42 } },
  JK: { num: 1.0, cut: 'thin', badge: 1.0, wings: ['badge', 'num'], nose: 0.26, ink: '206,214,224' },
  EL: { num: 0.9, cut: 'thin', badge: 1.1, wings: ['badge', 'num'], nose: 0.24, onFin: { rx: 6.57 } },
  BK: { num: 0.8, cut: 'slant', badge: 0.8, wings: ['badge', 'num'], nose: 0.24, ink: '58,34,32' },
  CG: { num: 1.0, cut: 'solid', badge: 1.0, wings: ['badge', 'num'], nose: 0.28, onFin: { rx: 7.33 } },
  SQ: { num: 0.9, cut: 'shade', badge: 0.8, wings: ['badge', 'num'], nose: 0.40, flank: -3.55 },          // (`flank`: where along its body, for the kill marks stand before it)
  HR: { num: 0.9, cut: 'thin', badge: 0.9, wings: ['num', 'badge'], nose: 0.24 },
  MS: { num: 1.15, cut: 'shade', badge: 1.1, wings: ['badge', 'num'], nose: 0.30, onFin: { y: 0.87, sy: 0.42 } },
  QT: { num: 0.85, cut: 'solid', badge: 0.8, wings: ['badge', 'num'], nose: 0.28, at: [2.75, -0.42], onFin: { y: 0.75, rx: 7.72, ry: 1.36 } },          // (beside the seam its light runs in, not across it)
};
const PLAIN = { num: 1, cut: 'solid', badge: 1, wings: ['badge', 'num'], nose: 0 };
export const dressOf = P => DRESS[String(P?.serial ?? '').slice(0, 2)] ?? PLAIN;
// Where the wings' and the fin's marks stand: the shape's own places, with the dress's word over them.
export const markOf = (P, d = dressOf(P)) => (P.mark && d.at ? { x: d.at[0], z: d.at[1], tx: d.at[0], tz: d.at[1] } : P.mark), finMarkOf = (P, d = dressOf(P)) => (P.finMark && d.onFin ? { ...P.finMark, ...d.onFin } : P.finMark);
// (touches are for the plain coats only, see above)
// (a factory coat, paint-coats.js, says itself in what colour, or that it wants none)
export const touchy = s => (s.coat ? s.touch !== false : !(s.code || s.pattern || s.edge || s.number || (s.badge && s.badge !== 'ring') || s.shapes?.length || s.layers));

const FONT = '700 100px "Arial Narrow", "Helvetica Neue", Arial, sans-serif', THIN = '400 100px "Arial Narrow", "Helvetica Neue", Arial, sans-serif';
// The number itself, 100 high, round the middle of where the canvas stands.
function glyphs(g, str, cut, col) {
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = cut === 'thin' ? THIN : FONT;
  if (cut === 'slant') g.transform(1, 0, -0.22, 1, 0, 0);
  if (cut === 'shade') { g.fillStyle = 'rgba(22,25,30,0.5)'; g.fillText(str, 6, 6); }
  g.fillStyle = col;
  if (cut !== 'stencil') { g.fillText(str, 0, 0); return; }
  // (cut from a plate: a bridge through the middle of each figure)
  const n = str.length, w = 52, h = 3.2, at = Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * w), xs = [-60 * n, ...at.flatMap(x => [x - h, x + h]), 60 * n];
  g.beginPath(); for (let i = 0; i < xs.length; i += 2) g.rect(xs[i], -80, xs[i + 1] - xs[i], 160); g.clip(); g.fillText(str, 0, 0);
}
export function drawNumber(g, str, x, z, size, cut, col, flipX = false, flipY = false) {
  if (!str) return;
  g.save(); g.translate(x, z); g.scale((flipX ? -1 : 1) * size / 100, (flipY ? -1 : 1) * size / 100); glyphs(g, String(str), cut, col); g.restore();
}

const inPoly = (P, x, y) => { let hit = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])) hit = !hit; } return hit; };
// The largest size up to the one wanted at which something `wide` by `tall` (shares of the size) stands clear of an outline's edge.
export function fits(poly, x, y, size, wide, tall, least = 0.6) {
  if (!inPoly(poly, x, y)) return size;      // (it stands on something else)
  let s = size; for (let i = 0; i < 12 && s > size * least; i++, s *= 0.94) { let ok = true; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 1.1], [0, -1.1]]) if (!inPoly(poly, x + a * s * wide / 2, y + b * s * tall / 2)) { ok = false; break; } if (ok) return s; }
  return Math.max(s, size * least);
}

const poly = (g, pts) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); };
// A touch on the fin, inside its outline: T is [foot front, tip front, tip back, foot back], as [z, height]. The fin's skin shows through a little (a thin coat).
export function finTouch(g, [kind, rgb], T, full, faint) {
  const h0 = Math.min(...T.map(p => p[1])), h1 = Math.max(...T.map(p => p[1])), H = h1 - h0, z0 = Math.min(...T.map(p => p[0])) - 0.5, z1 = Math.max(...T.map(p => p[0])) + 0.5, at = f => h0 + H * f, col = a => `rgba(${rgb},${a * (faint ? 0.75 : 1)})`;
  // (the leading edge's lean, so that slanted things lean with it)
  const lean = (T[1][0] - T[0][0]) / ((T[1][1] - T[0][1]) || 1), front = y => T[0][0] + (y - T[0][1]) * lean, back = y => T[3][0] + (T[2][0] - T[3][0]) * (y - T[3][1]) / ((T[2][1] - T[3][1]) || 1);
  g.save(); poly(g, full); g.clip();
  if (kind === 'tip') { g.fillStyle = col(0.78); g.fillRect(z0, at(0.91), z1 - z0, H); g.fillStyle = `rgba(${PALE},0.5)`; g.fillRect(z0, at(0.895), z1 - z0, 0.03); }
  else if (kind === 'band') { g.fillStyle = col(0.72); g.fillRect(z0, at(0.885), z1 - z0, H * 0.07); g.fillStyle = `rgba(${PALE},0.42)`; g.fillRect(z0, at(0.868), z1 - z0, 0.022); g.fillRect(z0, at(0.963), z1 - z0, 0.022); }
  else if (kind === 'checks') { const q = H * 0.052, y = at(0.86); g.fillStyle = `rgba(${PALE},0.55)`; g.fillRect(z0, y, z1 - z0, q * 2); g.fillStyle = col(0.82); for (let i = 0; z0 + i * q < z1; i++) g.fillRect(z0 + i * q, y + (i % 2) * q, q, q); }
  else if (kind === 'sash') { const w = Math.max(0.16, (back(at(0.5)) - front(at(0.5))) * 0.13), y0 = at(-0.1), y1 = at(1.1), m = back(at(0)) - (back(at(0)) - front(at(0))) * 0.12, k = -lean * 0.55 - 0.35; for (const [d, e, c] of [[0, w, col(0.66)], [w * 1.35, w * 0.28, col(0.66)]]) { g.fillStyle = c; poly(g, [[m + d, y0], [m + d + e, y0], [m + d + e + (y1 - y0) * k, y1], [m + d + (y1 - y0) * k, y1]]); g.fill(); } }
  else if (kind === 'bars') for (let i = 0; i < 3; i++) { const y = at(0.045 + i * 0.05); g.fillStyle = i === 1 ? `rgba(${PALE},0.4)` : col(0.7); g.fillRect(z0, y, z1 - z0, H * 0.032); }
  else if (kind === 'chevrons') for (let i = 0; i < 2; i++) { const y = at(0.90), d = front(y) + 0.14 + i * 0.26, q = H * 0.075; g.strokeStyle = i ? `rgba(${PALE},0.45)` : col(0.8); g.lineWidth = 0.075; g.lineJoin = 'miter'; g.beginPath(); g.moveTo(d + q * 1.1, y - q); g.lineTo(d, y); g.lineTo(d + q * 1.1, y + q); g.stroke(); }
  g.restore();
}
// Where the badge stands on the fin when a touch is painted across its top: under it, or nowhere (null) if the number leaves no room. `size`: the number's.
export function badgeOnFin(T, FM, r, size, kind) {
  if (!T || !['tip', 'band', 'checks', 'chevrons'].includes(kind)) return { x: FM.rx, y: FM.ry };
  const h0 = Math.min(...T.map(p => p[1])), H = Math.max(...T.map(p => p[1])) - h0, top = h0 + H * (kind === 'tip' ? 0.89 : kind === 'chevrons' ? 0.81 : 0.85) - 0.04;
  if (FM.ry + r <= top) return { x: FM.rx, y: FM.ry };
  const y = top - r, lean = (T[1][0] - T[0][0]) / ((T[1][1] - T[0][1]) || 1);
  return y - r < FM.y + size * 0.4 ? null : { x: FM.rx - (FM.ry - y) * lean * 0.8, y };
}
// A touch near the wingtips (W: the wing's outline, [root front, tip front, tip back, ...]), square across the span.
export function tipTouch(g, [kind, rgb], W, full) {
  const t = Math.abs(W[1][0]), r = Math.abs(W[0][0]), q = (t - r) * 0.045, z0 = Math.min(...W.map(p => p[1])) - 1, z1 = Math.max(...W.map(p => p[1])) + 1;
  for (const s of [1, -1]) {
    g.save(); poly(g, s > 0 === W[1][0] > 0 ? full : full.map(p => [-p[0], p[1]])); g.clip();
    const strip = (a, b, c) => { g.fillStyle = c; g.fillRect(Math.min(s * a, s * b), z0, Math.abs(b - a), z1 - z0); };
    if (kind === 'band') { strip(t - q * 3, t - q * 1.4, `rgba(${rgb},0.7)`); strip(t - q * 3.4, t - q * 3.15, `rgba(${PALE},0.4)`); }
    else for (let i = 0; i < 3; i++) strip(t - q * (1.6 + i * 1.1), t - q * (1 + i * 1.1), `rgba(${i === 1 ? PALE : rgb},${i === 1 ? 0.4 : 0.6})`);
    g.restore();
  }
}

// ---- the flank
const sides = new WeakMap(), STEPS = 26;
// The skin's outline across the sheet at one station: [[x on the sheet, metres along the skin from the outline inward]], the steep part only.
function profile(P, U, I, z, k) {
  const segs = [], n = I ? I.count : P.count, at = i => (I ? I.getX(i) : i);
  let out = 0;
  for (let i = 0; i + 2 < n; i += 3) {
    const v = [at(i), at(i + 1), at(i + 2)], za = P.getZ(v[0]), zb = P.getZ(v[1]), zc = P.getZ(v[2]);
    if ((za < z && zb < z && zc < z) || (za > z && zb > z && zc > z)) continue;
    if (U.getX(v[0]) >= 0.5 || U.getY(v[0]) >= 0.75 || U.getX(v[1]) >= 0.5 || U.getX(v[2]) >= 0.5) continue;
    const c = []; for (let e = 0; e < 3; e++) { const a = v[e], b = v[(e + 1) % 3], p = P.getZ(a), q = P.getZ(b); if ((p - z) * (q - z) > 0 || p === q) continue; const t = (z - p) / (q - p); c.push([P.getX(a) + (P.getX(b) - P.getX(a)) * t, P.getY(a) + (P.getY(b) - P.getY(a)) * t]); }
    if (c.length < 2 || c[0][0] < -0.001 || c[1][0] < -0.001) continue;
    segs.push(c); out = Math.max(out, c[0][0], c[1][0]);
  }
  if (!(out > 0.1)) return null;
  const pts = [];
  for (let i = 0; i <= STEPS; i++) { const x = out * Math.sin((1 - i / STEPS) * Math.PI / 2) * 0.9995; let y = -Infinity; for (const [a, b] of segs) { const l = Math.min(a[0], b[0]), r = Math.max(a[0], b[0]); if (x < l || x > r) continue; const t = r - l < 1e-6 ? 0.5 : (x - a[0]) / (b[0] - a[0]); y = Math.max(y, a[1] + (b[1] - a[1]) * t); } if (y > -Infinity) pts.push([x, y]); }
  // from the outline inward as long as the skin is steeper than half way over
  const line = []; let s = 0;
  for (let i = 0; i < pts.length; i++) { if (i) { const dx = pts[i - 1][0] - pts[i][0], dy = pts[i][1] - pts[i - 1][1]; if (dy < dx * 0.62) { if (s > 0.12) break; line.length = 0; s = 0; } else s += Math.hypot(dx, dy); if (s > 1.4) break; } line.push([pts[i][0] * k, s * k]); }
  return line.length > 3 && s > 0.14 ? line : null;
}
// The formation strips on the body's left, each as [from z, to z].
function stripsOf(geo) {
  const P = geo?.attributes?.position, out = []; if (!P) return out;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); if (x > 0 || x < -2) continue; const q = out.find(o => z > o[0] - 0.4 && z < o[1] + 0.4); if (q) { q[0] = Math.min(q[0], z); q[1] = Math.max(q[1], z); } else out.push([z, z]); }
  return out;
}
// Where a number can stand on the nose's flank: ahead of the cockpit's glass, behind the nose cone's joint, or else behind the glass. { z, d, a, b }: two stations
// (z - d, z + d) and the skin's outline at each, in the sheet's metres. Null where there is no such flank.
export function sidePlan(model) {
  if (sides.has(model)) return sides.get(model);
  let out = null;
  try {
    const g = model?.parts?.skin, A = g?.attributes, M = model.paint ?? {}, own = DRESS[String(M.serial ?? '').slice(0, 2)], want = own?.nose, k = M.k ?? 1, eye = model.anchors?.eye;
    if (want && A?.uv && eye) {
      // (the kill marks run along the left under the glass, src/jet-tally.js: the number keeps clear of them, ahead of the glass or, on a nose too short or too slim, behind it)
      const c = model.parts.canopy, box = c && (c.boundingBox ?? (c.computeBoundingBox(), c.boundingBox)), z0 = box ? box.min.z : eye.z - 1.2, z1 = box ? box.max.z : eye.z + 1.6, joint = Number.isFinite(M.radome) ? M.radome : M.NOSE_Z + 1.3, d = want * 0.55, lit = stripsOf(model.parts.lights);
      // (round 18: seven had room in neither place. Then beside the glass, right at its front, else right at its back; the kill marks begin behind it or end before it, `makeStrip`)
      const beside = []; for (let i = 0; i < 7; i++) beside.push(z0 + d + 0.02 + i * 0.11); for (let i = 0; i < 6; i++) beside.push(z1 - d + 0.12 - i * 0.11);
      for (const [i, z] of (own?.flank ? [own.flank] : [z0 - d - 0.06, z0 - d - 0.3, z0 - d - 0.6, z0 - d - 0.9, z1 + d + 0.25, z1 + d + 0.6, z1 + d + 1.0, z1 + d + 1.4, ...beside]).entries()) {
        if (i === 8 && out && Math.min(want * k, out.room * 0.86) >= Math.max(0.15, want * k * 0.55)) break;      // (a smaller one ahead or behind will do)
        if (z - d < joint + 0.05 || lit.some(q => q[0] < z + d + 0.05 && q[1] > z - d - 0.05)) continue;      // (nor under a formation strip)
        const a = profile(A.position, A.uv, g.index, z - d, k), b = profile(A.position, A.uv, g.index, z + d, k), slim = l => (l[0][0] - l[l.length - 1][0]) / l[l.length - 1][1]; if (!a || !b || slim(a) < 0.3 || slim(b) < 0.3) continue;      // (a wall that stands upright has next to no room on the sheet: letters there are a smear)
        const room = Math.min(a[a.length - 1][1], b[b.length - 1][1]); if (room < want * k * 0.9) { if (!out || room > out.room * 1.15) out = { z: z * k, d: d * k, a, b, room }; continue; }
        out = { z: z * k, d: d * k, a, b, room }; break;
      }
      if (out) { out.size = Math.min(want * k, out.room * 0.86); if (out.size < Math.max(0.15, want * k * 0.55)) out = null; }
    }
  } catch { out = null; }
  sides.set(model, out); return out;
}
const along = (line, s) => { for (let i = 1; i < line.length; i++) if (line[i][1] >= s) { const a = line[i - 1], b = line[i]; return a[0] + (b[0] - a[0]) * (s - a[1]) / ((b[1] - a[1]) || 1); } return line[line.length - 1][0]; };
// The number on both flanks, as it is read from either side.
export function drawFlank(g, side, str, cut, col) {
  if (!side || !str) return;
  const { z, d, a, b, room, size } = side, foot = Math.min(room - size, room * 0.12 + 0.02), N = 7, H = size * 0.86, em = size / 100;
  for (const s of [-1, 1]) for (let i = 0; i < N; i++) {
    // (a slice of the letters: from `t0` to `t1` up the skin; the sheet's x at each end of it, at both stations)
    const t0 = foot + H * i / N, t1 = foot + H * (i + 1) / N, x0a = along(a, t0), x1a = along(a, t1), x0b = along(b, t0), x1b = along(b, t1), x0 = (x0a + x0b) / 2, x1 = (x1a + x1b) / 2, k = (x0 - x1) / (t1 - t0), slope = ((x0b - x0a) + (x1b - x1a)) / (4 * d);
    if (!(k > 0.01)) continue;
    g.save(); g.beginPath(); const q = 0.004, w = size * 1.2, e = v => slope * v; g.moveTo(s * (x0 + q + e(-w)), z - w); g.lineTo(s * (x0 + q + e(w)), z + w); g.lineTo(s * (x1 - q + e(w)), z + w); g.lineTo(s * (x1 - q + e(-w)), z - w); g.closePath(); g.clip();
    // across the letters is along the body (nose to tail on the left, tail to nose on the right); down the letters is outward on the sheet.
    // A letter's own height v (up from the foot) lies at x0 - (v - (t0 - foot)) * k
    const mid = x0 - (H / 2 - (t0 - foot)) * k, r = -s;
    g.transform(s * slope * r * em, r * em, s * k * em, 0, s * mid, z);
    glyphs(g, String(str), cut, col); g.restore();
  }
}
