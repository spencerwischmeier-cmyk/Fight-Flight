// The stone and steel of the line as numbers (act 5, RAIL): how the piers of the Harp stand, where the arches of Old Nine are open, and `lineOver`, what is hit there. No three.js: runs in Node, in the threads that make the land, and
// under the drawing (peaks-rail.js), so that what is seen is what is hit. Metres from the country's middle; v: metres over the rails, u: metres to the side.
import { LINE, NINE, HARP, TUNNELS, SHEDS, BED } from './peaks-line.js';
const { abs, sin, min, max, PI, floor, sqrt, hypot } = Math;
export const HALF = BED / 2 + 1, DECK = 9, PARAPET = 2.6;          // half a deck's width with its parapet; how deep the Harp's deck is; the parapet over the rails
// ---- Old Nine: nine round arches
export const ARCH = { pitch: NINE.span, thick: 9, crown: 7 };          // (thick: a pier at its head; crown: stone over an arch, under the rails)
ARCH.r = (ARCH.pitch - ARCH.thick) / 2; ARCH.spring = -(ARCH.crown + ARCH.r);          // where the arches begin, metres under the rails
export const NAVE = 13;          // (each pier is two shafts, open between them: half of that opening)
// ---- the Harp: five piers of two legs each, that go on over the deck as two horns, bent like a lyre's; strings from the horns to the deck
export const HORN = 172, PIERS = 5, PITCH = (HARP.to - HARP.from) / (PIERS + 1), pierAt = k => HARP.from + PITCH * (k + 1);
// a leg at v: out.u its middle to the side, out.a half its thickness along the line, out.c across it
export function leg(v, out = {}) {
  if (v >= 0) { const t = v / HORN; out.u = 43.5 + 11 * sin(PI * t ** 0.85) - 4 * t * t; out.a = 6.4 - 3.6 * t; out.c = 5.4 - 2.8 * t; }
  else { const w = -v / 300; out.u = 43.5 + 14 * w; out.a = 6.4 + 6.0 * w; out.c = 5.4 + 5.0 * w; }
  return out;
}
export const TIES = [-15, -112, -212], tieLow = (t, u, w) => t - 6 - 17 * (u / w) * (u / w);          // arches of stone from leg to leg: the first of them carries the deck
export const PIECES = 12, gone = new Uint8Array(PIECES), heaps = {};          // the Harp's pieces that have fallen (train.js: line.harp); and the rock before shut mouths, 0 to 1 ('four:up')
const pieceAt = s => max(0, min(PIECES - 1, floor((s - HARP.from) / (HARP.to - HARP.from) * PIECES)));
export const pierGone = k => gone[2 * k + 1] && gone[2 * k + 2];          // (a pier goes when the deck on both sides of it has gone)

const _b = {}, _l = {}, FACE = 24;
export const PORTAL = { face: FACE, side: 26, top: 26, long: 120 };          // a portal: stone round the opening, metres to each side and over it
// 0, or the height of the top of the stone for whoever is inside it
export function lineOver(x, z, y) {
  const b = LINE.beside(x, z, y, _b); if (!b) return 0; const s = b.s, a = abs(b.side), v = b.up; if (a > 130 || v > 200) return 0;
  if (s > HARP.from - 6 && s < HARP.to + 6) {
    if (a < HALF && v < PARAPET && v > -DECK && !gone[pieceAt(s)]) return b.y + PARAPET;
    if (v > HORN + 2) return 0; const k = Math.round((s - HARP.from) / PITCH) - 1; if (k < -1 || k > PIERS || pierGone(k)) return 0; const o = abs(s - pierAt(k)); if (o > 14) return 0;
    const l = leg(v, _l); if (o < l.a + 2 && abs(a - l.u) < l.c + 2) return b.y + HORN; if (o < l.a && a < l.u) for (const t of TIES) if (v < t && v > tieLow(t, a, l.u)) return b.y + t; return 0;
  }
  if (s > NINE.from - 4 && s < NINE.to + 4) {
    if (a > HALF + 1 || v > PARAPET) return 0; if (v > -ARCH.crown) return b.y + PARAPET; const q = (s - NINE.from) / ARCH.pitch, k = abs(q - floor(q) - 0.5) * ARCH.pitch, r = ARCH.r, up = v - ARCH.spring; if (up < -3 && a < NAVE && hypot(a, max(0, up + 2 + NAVE)) < NAVE) return 0;          // (k: metres from the middle of the bay)
    return k > r - max(0, -up) * 0.03 || up > 0 && hypot(k, up) > r ? b.y + PARAPET : 0;
  }
  for (const t of TUNNELS) { const e = max(t.from - s, s - t.to), rock = heaps[s < (t.from + t.to) / 2 ? `${t.id}:down` : `${t.id}:up`]; if (rock > 0.2 && e > -30 && e < 70) { const top = 40 * rock * (1 - abs(e - 14) / 62) - max(0, a - t.w / 2 + 4) * 0.6; if (v < top) return b.y + top; }
    if (e > -118 && e < 2) { const r = t.w / 2, f = t.h - r, wide = r + PORTAL.side; if (a > wide || v > t.h + PORTAL.top) return 0; const open = v < f ? a < r : hypot(a, v - f) < r; return open ? 0 : b.y + t.h + PORTAL.top; } }
  for (const t of SHEDS) if (s > t.from && s < t.to) { if (v > t.h - 3 && v < t.h + 6 && a < t.w / 2 + 6) return b.y + t.h + 6; if (b.side * t.side > t.w / 2 && a < t.w / 2 + 8 && v < t.h) return b.y + t.h; }
  return 0;
}
void sqrt;
