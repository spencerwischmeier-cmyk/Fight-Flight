// The Nightwharf: an invented warship of the air. This file is its shape and nothing else (src/fortress.js flies it and
// fights it). Nose along -Z, right wing +X, up +Y. It is drawn here 216 m from wingtip to wingtip and flown at SCALE
// times that (round 34: 3.4, 730 m). Whatever is as large as a man or an aircraft is divided by it (MAN).
//
// Layout: a long slab-sided hull with a control tower standing off to the RIGHT of its deck, one broad wing, six
// separate engines hung well below it with room for a jet to fly between any two, two tall fins joined at the top by
// a tailplane, and a lit hangar mouth in the stern. It is built in two halves (BREAK) because at the end its back breaks.
//
// Every corner carries `aTag`: which part of the ship it belongs to (0 is the ship itself; see PARTS), and how much of
// its own light it gives. One material reads it, so a part can flash, burn black and crumple with no mesh of its own.
import * as THREE from 'three';
import { Part, hull, rowsOf, panel, tone } from './enemy-shapes.js';

export const NAME = 'Nightwharf';
export const SCALE = 3.4;          // how many times these metres it is in the world
export const SPAN = 216, BREAK = 26;
export const TOP_TRIANGLES = 40000;

const TOP = [0.165, 0.182, 0.196], BOT = [0.275, 0.290, 0.300], DECK = [0.110, 0.115, 0.120], STEEL = [0.30, 0.31, 0.32];
const RUST = [0.40, 0.105, 0.035], CREAM = [0.62, 0.58, 0.46], DARK = [0.018, 0.018, 0.022], METAL = [0.13, 0.12, 0.11];
const WARM = [1, 0.62, 0.27], COLD = [0.55, 0.85, 1], EMBER = [1, 0.27, 0.05];

// ---------------------------------------------------------------- where everything is
// The hull's sections: [z, half-width, up, down, centre y, squareness]
const FORE = [[-82, 9.4, 1.5, 2.6, 2.4, 5], [-76, 11.4, 2.6, 5.2, 2.6, 5], [-62, 13.2, 4.6, 8, 2.4, 5], [-42, 14, 6.4, 9.4, 1.6, 5], [-10, 14, 7.6, 10, 0.8, 5], [BREAK, 14, 7.8, 9.8, 0.6, 5]];          // (a chisel of a bow, as wide as a ship's deck)
const AFT = [[BREAK, 14, 7.8, 9.8, 0.6, 5], [48, 13.2, 7.4, 8.8, 0.9, 5], [68, 12, 6.8, 6.6, 1.5, 5], [80, 11.4, 6.2, 5.2, 2.1, 5.4]];
// A second hull slung under the first, fore of the wing's middle to under the stern turret: [half-width, front, back, foot]
const KEEL = { w: 6.2, z0: -52, z1: 30, foot: -15.6 };
// the plates that stand across the wingtips: [out from the tip, leading edge, trailing edge, thickness], up and down
const PLATE_UP = [[0, 10, 30, 1.5], [12, 20, 32, 0.8]], PLATE_DOWN = [[0, 11, 30, 1.5], [8, 18, 30, 0.8]];
// The wing: [metres out from its root, leading edge z, trailing edge z, thickness]; the root is at (12, 2), drooping 2 degrees
const WING = [[0, -36, 25, 7.6], [28, -23, 24, 5.8], [60, -5, 22, 4.2], [96, 15, 27, 1.8]], ROOT = [12, 2], DROOP = -2 * Math.PI / 180;
const FIN = [[0, 46, 78, 2.6], [26, 62, 82, 1.4]], CANT = 78 * Math.PI / 180;
const ENGINE_X = [39, 70, 98], NAC_R = 4.7;

const at = (st, s, i) => { let k = 0; while (k < st.length - 2 && s > st[k + 1][0]) k++; const a = st[k], b = st[k + 1], t = Math.min(1, Math.max(0, (s - a[0]) / (b[0] - a[0]))); return a[i] + (b[i] - a[i]) * t; };
const wingAt = x => { const s = (Math.abs(x) - ROOT[0]) / Math.cos(DROOP); return { s, y: ROOT[1] + Math.sin(DROOP) * s, lead: at(WING, s, 1), trail: at(WING, s, 2), thick: at(WING, s, 3) }; };
const nacelle = x => { const w = wingAt(x), z0 = w.lead - 13, len = Math.abs(x) > 90 ? 32 : 38; return { x, y: w.y - w.thick / 2 - 8.4, z0, z1: z0 + len }; };
const NACELLES = [-ENGINE_X[2], -ENGINE_X[1], -ENGINE_X[0], ENGINE_X[0], ENGINE_X[1], ENGINE_X[2]].map(nacelle);
export const PIPE = NAC_R * 0.66;          // the inside of an engine's pipe (what the flame is measured by)
// the hull's section at a place along it, and how far out its side stands at a height
const secAt = z => { const R = z < BREAK ? FORE : AFT, o = []; for (let i = 0; i < 6; i++) o.push(at(R, z, i)); return o; };
const sideAt = (z, y) => { const r = secAt(z), d = y - r[4], h = d >= 0 ? r[2] : r[3], u = Math.min(1, Math.abs(d) / h); return r[1] * Math.pow(1 - Math.pow(u, r[5]), 1 / r[5]); };
const deckAt = z => { const r = secAt(z); return r[4] + r[2]; };
const keelAt = z => { const r = secAt(z); return r[4] - r[3]; };

// The parts that can be shot away. at: its middle; up: 1 stands on top, -1 hangs underneath (which half of the sky a
// turret can reach); half: which half of the ship carries it when the back breaks.
const wt = x => { const w = wingAt(x); return w.y + w.thick * 0.42; };
export const PARTS = [
  { kind: 'turret', at: [0, deckAt(-58) + 1.6, -58], up: 1 },
  { kind: 'turret', at: [0, deckAt(58) + 1.6, 58], up: 1 },
  { kind: 'turret', at: [-55, wt(55) + 1.7, 4], up: 1 },
  { kind: 'turret', at: [55, wt(55) + 1.7, 4], up: 1 },
  { kind: 'turret', at: [0, KEEL.foot - 1.4, -38], up: -1 },
  { kind: 'turret', at: [0, keelAt(48) - 1.4, 48], up: -1 },
  { kind: 'launcher', at: [-23, wt(23) + 1, -6], up: 1 },
  { kind: 'launcher', at: [23, wt(23) + 1, -6], up: 1 },
  { kind: 'launcher', at: [0, deckAt(40) + 1, 39], up: 1 },
  { kind: 'radar', at: [6.5, 33.5, -9], up: 1 },
  ...NACELLES.map(n => ({ kind: 'engine', at: [n.x, n.y, (n.z0 + n.z1) / 2], up: 0, nozzle: [n.x, n.y, n.z1 - 0.6] })),
  { kind: 'core', at: [0, deckAt(12) + 2.2, 12], up: 1 },
].map((p, i) => ({ ...p, tag: i + 1, half: p.at[2] < BREAK ? 0 : 1, name: '' }));
export const CORE = PARTS.length - 1;
export const HANGAR = [0, 1.5, 84];          // just outside the hangar's mouth
export const LAMPS = { left: [-107.5, wingAt(107).y, 21], right: [107.5, wingAt(107).y, 21], top: [6.5, 39, -9], tail: [0, 34, 79] };

// Is a point (the ship's own metres) inside the ship, or within `pad` of it? What stops a round, and what a jet flies
// into. The real outline, part by part: the gaps between the engines, under the wing and between the fins are open.
export function solid(x, y, z, pad = 0) {
  const ax = Math.abs(x);
  if (ax > 109 + pad || y > 40 + pad || y < -20 - pad || z < -83 - pad || z > 86 + pad) return false;
  if (z > -82 - pad && z < 80 + pad) {          // the hull
    const zz = Math.min(80, Math.max(-82, z)), r = secAt(zz), d = y - r[4], h = (d >= 0 ? r[2] : r[3]) + pad, w = r[1] + pad;
    if (Math.abs(d) < h && ax < w && Math.pow(ax / w, r[5]) + Math.pow(Math.abs(d) / h, r[5]) < 1) return true;
  }
  if (ax < KEEL.w + pad && y < -6 && y > KEEL.foot - pad && z > KEEL.z0 - pad && z < KEEL.z1 + pad) return true;
  if (Math.abs(ax - 108) < 1 + pad * 0.8 && y > -10.5 - pad && y < 11 + pad && z > 12 + Math.abs(y + 1.4) * 0.8 - pad && z < 31 + pad) return true;
  if (ax > 10) {          // the wing (a flat six-sided section: thickest a third of the way back) and the engines
    const w = wingAt(ax), c = (z - w.lead + pad) / (w.trail - w.lead + 2 * pad);
    if (ax < 108 + pad && c > 0 && c < 1 && Math.abs(y - w.y) < w.thick / 2 * Math.min(1, c / 0.18, (1 - c) / 0.5) + pad * 0.8) return true;
    for (let i = 3; i < 6; i++) {
      const n = NACELLES[i], dx = ax - n.x;
      if (Math.abs(dx) > NAC_R + pad || z < n.z0 - pad || z > n.z1 + pad) continue;
      const dy = y - n.y, r = NAC_R + pad;
      if (dx * dx + dy * dy < r * r) return true;
      if (dy > 0 && y < w.y && Math.abs(dx) < 0.9 + pad * 0.7 && z > n.z0 + 9 - pad && z < n.z1 - 6 + pad) return true;          // its pylon
    }
  }
  if (y > 6) {
    if (Math.abs(x - 6.5) < 4.6 + pad && z > -30 - pad && z < 2 + pad && y < 16 + pad) return true;          // the tower
    if (Math.abs(x - 6.5) < 4.8 + pad && z > -23 - pad && z < -2 + pad && y < 26.5 + pad) return true;
    const s = (y - 5) / Math.sin(CANT);          // the fins and the plane across their tops
    if (s < 26 + pad && Math.abs(ax - (9.5 + Math.cos(CANT) * s)) < 1.3 + pad * 0.8 && z > at(FIN, s, 1) - pad && z < at(FIN, s, 2) + pad) return true;
    if (Math.abs(y - 30.6) < 1 + pad * 0.8 && ax < 34 + pad && z > 63 + (ax > 15 ? (ax - 15) * 0.4 : 0) - pad && z < 82 + pad) return true;
  }
  return false;
}

// ---------------------------------------------------------------- building it
// (the kit below is also what the cruiser and the hideout are built with: src/cruiser-shape.js, src/hideout-shape.js)
class Piece { constructor() { this.p = []; this.c = []; this.i = []; }
  quad(a, b, c, d, col) { const n = this.p.length / 3; for (const v of [a, b, c, d]) { this.p.push(v[0], v[1], v[2]); this.c.push(col[0], col[1], col[2]); } this.i.push(n, n + 1, n + 2, n, n + 2, n + 3); return this; } }
// a block standing on (x, y, z), its top `t` as big as its foot (sloping sides make a hull's blocks look built, not stacked)
function block(x, y, z, w, h, l, col, t = 1, top = col, tz = t) {
  const P = new Piece(), a = w / 2, b = l / 2, c = a * t, d = b * tz, f = h >= 0;
  const L = [[x - a, y, z - b], [x + a, y, z - b], [x + a, y, z + b], [x - a, y, z + b]], U = [[x - c, y + h, z - d], [x + c, y + h, z - d], [x + c, y + h, z + d], [x - c, y + h, z + d]];
  const q = (p0, p1, p2, p3, k) => (f ? P.quad(p0, p1, p2, p3, k) : P.quad(p3, p2, p1, p0, k));
  q(U[3], U[2], U[1], U[0], top); q(L[0], L[1], L[2], L[3], col);
  for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; q(L[k], U[k], U[j], L[j], col); }
  return Part.prototype.seal.call(P);          // (whichever way it was asked for, its faces look outward)
}
// a drum: an upright ring of blocks' worth of sides; r0 at the foot, r1 at the top
function drum(x, y, z, r0, r1, h, col, n = 16, top = col, inner = 0, floor = DARK) {
  const P = new Piece(), f = h >= 0, q = (a, b, c, d, k) => (f ? P.quad(a, b, c, d, k) : P.quad(d, c, b, a, k));
  const on = (r, yy, k) => { const a = k / n * Math.PI * 2; return [x + Math.cos(a) * r, yy, z + Math.sin(a) * r]; };
  for (let k = 0; k < n; k++) {
    q(on(r0, y, k), on(r1, y + h, k), on(r1, y + h, k + 1), on(r0, y, k + 1), col);
    if (inner) {
      q(on(r1, y + h, k), on(inner, y + h, k), on(inner, y + h, k + 1), on(r1, y + h, k + 1), top);
      q(on(inner, y + h, k), on(inner, y + 0.2, k), on(inner, y + 0.2, k + 1), on(inner, y + h, k + 1), DARK);
      q(on(inner, y + 0.2, k), [x, y + 0.2, z], [x, y + 0.2, z], on(inner, y + 0.2, k + 1), floor);
    } else q(on(r1, y + h, k), [x, y + h, z], [x, y + h, z], on(r1, y + h, k + 1), top);
  }
  return Part.prototype.seal.call(P);
}
const tag = (P, part = 0, glow = 0) => { for (const q of Array.isArray(P) ? P : [P]) { q.part = part; q.glow = glow; } return P; };
// Pieces into one mesh: place, normal, paint and tag. (No uv: nothing on the ship is painted from a picture.)
function merge(list) {
  let nv = 0, ni = 0;
  for (const P of list) { nv += P.p.length / 3; ni += P.i.length; }
  const pos = new Float32Array(nv * 3), col = new Float32Array(nv * 3), tg = new Float32Array(nv * 2), idx = new (nv > 65535 ? Uint32Array : Uint16Array)(ni);
  let v = 0, o = 0;
  for (const P of list) {
    pos.set(P.p, v * 3); col.set(P.c, v * 3);
    for (let k = 0; k < P.p.length / 3; k++) { tg[(v + k) * 2] = P.part ?? 0; tg[(v + k) * 2 + 1] = P.glow ?? 0; }
    for (let k = 0; k < P.i.length; k++) idx[o + k] = P.i[k] + v;
    v += P.p.length / 3; o += P.i.length;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aTag', new THREE.BufferAttribute(tg, 2));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.setAttribute('normal', new THREE.BufferAttribute(normals(pos, idx), 3)); g.computeBoundingSphere();
  return g;
}
// What computeVertexNormals gives, straight from the numbers: a great ship is built while somebody flies, and this was half the wait
function normals(p, idx) {
  const n = new Float32Array(p.length);
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3, bx = p[b], by = p[b + 1], bz = p[b + 2];
    const ux = p[c] - bx, uy = p[c + 1] - by, uz = p[c + 2] - bz, wx = p[a] - bx, wy = p[a + 1] - by, wz = p[a + 2] - bz;
    const x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx;
    n[a] += x; n[a + 1] += y; n[a + 2] += z; n[b] += x; n[b + 1] += y; n[b + 2] += z; n[c] += x; n[c + 1] += y; n[c + 2] += z;
  }
  for (let i = 0; i < n.length; i += 3) { const l = Math.sqrt(n[i] * n[i] + n[i + 1] * n[i + 1] + n[i + 2] * n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; }
  return n;
}

// A row of windows along the hull's side, following its skin; a third of them dark
function windows(out, z0, z1, y, side, step = 2.4, h = 0.8) {
  for (let z = z0, k = 0; z < z1; z += step, k++) {
    const r = (k * 7 + Math.round(y * 3) + (side > 0 ? 3 : 0)) % 11, lit = r > 3;
    if (r === 0) continue;
    const e = 0.07, P = new Piece(), w = 1.3, a = side * (sideAt(z, y) + e), b = side * (sideAt(z + w, y) + e), c = side * (sideAt(z + w, y + h) + e), d = side * (sideAt(z, y + h) + e);
    const q = [[a, y, z], [b, y, z + w], [c, y + h, z + w], [d, y + h, z]];
    P.quad(...(side > 0 ? [q[3], q[2], q[1], q[0]] : q), lit ? WARM : DARK);
    out.push(tag(P, 0, lit ? 0.9 + (r % 3) * 0.5 : 0));
  }
}
// a lit strip on a block's side: (x, y, z) its middle, facing +x or -x (`side`) or, with side 0, ahead (-z)
function strip(out, x, y, z, l, h, side, col, glow, gaps = 0) {
  const n = gaps || 1, w = l / n;
  for (let k = 0; k < n; k++) {
    const m = -l / 2 + (k + 0.5) * w, a = m - w * (gaps ? 0.38 : 0.5), b = m + w * (gaps ? 0.38 : 0.5), P = new Piece();
    if (side > 0) P.quad([x, y + h / 2, z + a], [x, y + h / 2, z + b], [x, y - h / 2, z + b], [x, y - h / 2, z + a], col);
    else if (side < 0) P.quad([x, y - h / 2, z + a], [x, y - h / 2, z + b], [x, y + h / 2, z + b], [x, y + h / 2, z + a], col);
    else P.quad([x + a, y + h / 2, z], [x + b, y + h / 2, z], [x + b, y - h / 2, z], [x + a, y - h / 2, z], col);
    out.push(tag(P, 0, glow));
  }
}
// a flat mark painted on the deck
const mark = (x, z, w, l, col, lift = 0.09) => { const P = new Piece(), y0 = deckAt(z - l / 2) + lift, y1 = deckAt(z + l / 2) + lift; return P.quad([x - w / 2, y1, z + l / 2], [x + w / 2, y1, z + l / 2], [x + w / 2, y0, z - l / 2], [x - w / 2, y0, z - l / 2], col); };

// ---- what tells the eye how large it is (the ship is flown at SCALE times these metres, so a man's metre is a third of one): rails, ladders, doors a man goes through with a lamp over each, parked aircraft
const MAN = 1 / SCALE;
const bothSides = (P, a, b, c, d, col) => { P.quad(a, b, c, d, col); P.quad(d, c, b, a, col); };
// a handrail along a line of points: posts every two and a half metres, two bars between
function rail(out, pts, col = STEEL, h = 1.15 * MAN, every = 2.6 * MAN) {
  const P = new Piece(), t = 0.05; let left = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay, az] = pts[i - 1], [bx, by, bz] = pts[i], l = Math.hypot(bx - ax, by - ay, bz - az); if (l < 1e-3) continue; const dx = (bx - ax) / l * t * 0.7, dz = (bz - az) / l * t * 0.7;
    for (const y of [h, h * 0.55]) bothSides(P, [ax, ay + y - t * 0.5, az], [bx, by + y - t * 0.5, bz], [bx, by + y + t * 0.5, bz], [ax, ay + y + t * 0.5, az], col);
    for (let s = left; s < l; s += every) { const x = ax + (bx - ax) * s / l, y = ay + (by - ay) * s / l, z = az + (bz - az) * s / l; bothSides(P, [x - dx, y, z - dz], [x + dx, y, z + dz], [x + dx, y + h, z + dz], [x - dx, y + h, z - dz], col); left = s + every - l; }
  }
  out.push(tag(P));
}
// a ladder up a wall that faces `side` (+-1: right or left; 0: ahead), from y0 to y1
function ladder(out, x, y0, y1, z, side, man = MAN) {
  const P = new Piece(), w = 0.62 * man, on = (u, y) => (side ? [x, y, z + u] : [x + u, y, z]);
  for (const u of [-w, w]) bothSides(P, on(u - 0.05, y0), on(u + 0.05, y0), on(u + 0.05, y1), on(u - 0.05, y1), STEEL); for (let y = y0 + 0.2; y < y1; y += 0.95 * man) bothSides(P, on(-w, y), on(w, y), on(w, y + 0.08), on(-w, y + 0.08), STEEL);
  out.push(tag(P));
}
// a man's door in a wall, dark, and the small lamp over it
function door(out, x, y, z, side, MAN_ = MAN) {
  const P = new Piece(), L = new Piece(), a = 0.45 * MAN_, h = 2.05 * MAN_, on = (u, v) => (side ? [x + side * 0.05, y + v, z - side * u] : [x + u, y + v, z - 0.05]); P.quad(on(-a, 0), on(-a, h), on(a, h), on(a, 0), DARK); P.quad(on(a, 0), on(a, h), on(-a, h), on(-a, 0), DARK); bothSides(L, on(-0.35 * MAN_, h + 0.3 * MAN_), on(0.35 * MAN_, h + 0.3 * MAN_), on(0.35 * MAN_, h + 0.66 * MAN_), on(-0.35 * MAN_, h + 0.66 * MAN_), WARM);
  out.push(tag(P), tag(L, 0, 2.6));
}
// one of its fighters, chained down on the deck: fourteen metres long
function parked(out, x, y, z, turn = 0) {
  const c = Math.cos(turn), s = Math.sin(turn), at = (u, v, w) => [x + (u * c + w * s) * MAN, y + v * MAN, z + (-u * s + w * c) * MAN], P = new Piece(), G = [0.12, 0.125, 0.13], H = [0.17, 0.175, 0.18];
  const body = [[-7, 0.25, 1.7, 1.5], [-3, 0.8, 2.5, 1.2], [1, 1.1, 2.4, 1.1], [6.4, 0.95, 2.2, 1.2]];
  for (let i = 1; i < body.length; i++) { const [z0, w0, t0, b0] = body[i - 1], [z1, w1, t1, b1] = body[i]; P.quad(at(-w0 * 0.5, t0, z0), at(-w1 * 0.5, t1, z1), at(w1 * 0.5, t1, z1), at(w0 * 0.5, t0, z0), H); for (const k of [-1, 1]) bothSides(P, at(k * w0, b0, z0), at(k * w1, b1, z1), at(k * w1 * 0.5, t1, z1), at(k * w0 * 0.5, t0, z0), G); }
  for (const k of [-1, 1]) { bothSides(P, at(k * 0.9, 1.6, -2), at(k * 5, 1.55, 4), at(k * 5, 1.55, 5.4), at(k * 0.9, 1.6, 5), H); bothSides(P, at(k * 1.0, 2.0, 3.2), at(k * 1.7, 4.4, 5.8), at(k * 1.7, 4.4, 7), at(k * 1.0, 2.0, 6.4), G); }
  out.push(tag(P));
}
const deckY = (z, x) => { const q = secAt(z); return q[4] + q[2] * Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(x) / q[1]), q[5])), 1 / q[5]); };
function humanSize(out, half) {
  for (const s of [1, -1]) {
    const L = []; for (let z = half ? BREAK : -72; z <= (half ? 78 : BREAK); z += 7) { const x = s * Math.min(11.6, secAt(z)[1] - 2.2); L.push([x, deckY(z, x), z]); } rail(out, L);
    if (half) continue;
    // along the galleries on its flanks, and the walk down the back of each wing
    rail(out, [[s * 15.1, 0.8, -61], [s * 15.1, 0.8, -31]]);
    const W = []; for (let x = 16; x <= 100; x += 7) { const w = wingAt(x); W.push([s * x, w.y + w.thick * 0.42, w.lead + (w.trail - w.lead) * 0.42]); } rail(out, W); rail(out, W.map(p => [p[0], p[1] - 0.05, p[2] + 1.4]));
    for (let z = -56; z < 22; z += 13) { const y = -3.0; door(out, s * (sideAt(z, y + 0.5) + 0.02), y, z, s); } ladder(out, s * 14.15, -8, 3.4, -20, s); ladder(out, s * 14.15, -8, 3.4, 14, s);
  }
  if (half) { for (const s of [1, -1]) { ladder(out, s * 12.4, -4, 7, 60, s); door(out, s * (sideAt(66, -1) + 0.02), -1.4, 66, s); } return; }
  // round each step of the tower, its doors and ladders
  for (const [x0, x1, z0, z1, y] of [[2.1, 10.9, -29.4, 1.4, 16], [2.6, 10.4, -22.4, -2.6, 22], [2.0, 11.0, -19, -7.1, 25.7]]) rail(out, [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [x0, y, z0]]);
  for (const z of [-26, -18, -9, -1]) { door(out, 11.24, 8.6, z, 1); door(out, 1.76, 8.6, z, -1); } for (const z of [-20, -13, -6]) { door(out, 10.66, 16.1, z, 1); door(out, 2.34, 16.1, z, -1); } ladder(out, 1.7, 8, 16, -23, -1); ladder(out, 11.3, 8, 16, -4, 1); ladder(out, 2.2, 16, 22, -8, -1);
  // its own fighters down the left of the deck, and by the bow
  for (let i = 0; i < 7; i++) { const z = -58 + i * 6.4; if (Math.abs(z + 14) > 4) parked(out, -8.2, deckY(z, -8.2) + 0.02, z, -0.9); } for (const x of [3.2, 8.2]) parked(out, x, deckY(-60, x), -61.5 + x * 0.2, 0.7);
}

// A missile launcher: a raised deck house with eight cells, a red cover on each
function launcher(part, far) {
  const [x, y, z] = part.at, out = [];
  if (far) return [block(x, y - 2.2, z, 9, 4, 13, STEEL, 0.9)];
  out.push(block(x, y - 2.6, z, 10.4, 2.6, 15, TOP, 0.9, DECK), block(x, y, z, 8.8, 1.7, 13, STEEL, 0.95, DECK));
  for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) out.push(block(x + (i - 0.5) * 4, y + 1.7, z + (j - 1.5) * 3.05, 3, 0.5, 2.3, j % 2 ? RUST : CREAM, 0.85, RUST), block(x + (i - 0.5) * 4, y + 2.2, z + (j - 1.5) * 3.05, 1.6, 0.2, 1, DARK, 0.9));
  out.push(block(x, y, z + 7.2, 5, 2.6, 1.6, DECK, 0.7));
  return out;
}

// One half of the ship (0 the fore half with the wing, tower and engines; 1 the stern with the fins and the hangar).
export function buildFortressHull(half = 0, far = false) {
  const out = [], body = tone(TOP, BOT), n = far ? 8 : 28;
  const put = (P, part, glow) => { for (const q of Array.isArray(P) ? P : [P]) out.push(tag(q, part, glow)); };
  if (half === 0) {
    put(hull(rowsOf(FORE, far, 4), n, body, far, { bands: far ? null : [[-99, RUST], [-79, body]] }));
    put(block(0, -9.6, (KEEL.z0 + KEEL.z1) / 2, KEEL.w * 2.2, KEEL.foot + 9.6, KEEL.z1 - KEEL.z0, BOT, 0.86, DECK, 0.86));
    for (const mx of [1, -1]) {
      put(panel(ROOT, -2, WING, TOP, BOT, far, mx));
      const tip = [107.6, wingAt(108).y];
      put(panel(tip, 90, PLATE_UP, RUST, RUST, far, mx)); put(panel(tip, -90, PLATE_DOWN, TOP, TOP, far, mx));
      if (!far) {
        // the wing's red tips and cream stripe, the covers of its flap tracks, a walkway along its back, a line of lamps under it
        for (const x of [31, 47, 62, 84]) { const w = wingAt(x); put(block(mx * x, w.y - w.thick * 0.18, w.trail - 6, 1.5, -1.7, 15, BOT, 0.5)); }
        for (const x of [33, 41, 63, 71, 79, 87]) { const w = wingAt(x); put(block(mx * x, w.y + w.thick * 0.3, w.lead + (w.trail - w.lead) * 0.31, 4.5, w.thick * 0.2 + 0.45, (w.trail - w.lead) * 0.09, DECK, 0.9)); }
        for (const x of [27, 54.5, 84]) { const w = wingAt(x); put(block(mx * x, w.y - w.thick * 0.42, w.lead + 11, 0.7, -0.5, 0.7, WARM), 0, 2.4); }
              }
    }
    NACELLES.forEach((e, k) => {
      const p = PARTS.findIndex(q => q.kind === 'engine') + 1 + k, L = e.z1 - e.z0, w = wingAt(e.x);
      const R = [[0, 0.86], [0.05, 0.97], [0.18, 1], [0.45, 1], [0.7, 0.96], [0.88, 0.82], [1, 0.72]].map(([t, f]) => [e.z0 + L * t, NAC_R * f, NAC_R * f, NAC_R * f, e.y, 2.15]);
      put(hull(rowsOf(R, far, 2), far ? 6 : 22, tone(TOP, BOT), far, { x: e.x, mouth: 3.5, nozzle: 5, bands: [[-999, STEEL], [e.z0 + L * 0.05, RUST], [e.z0 + L * 0.18, tone(TOP, BOT)], [e.z0 + L * 0.88, METAL]] }), p);
      put(panel([e.x, e.y + NAC_R * 0.9], 90, [[0, e.z0 + 8, e.z1 - 5, 2], [w.y - e.y - NAC_R * 0.9, e.z0 + 11, e.z1 - 2, 1.7]], TOP, TOP, far), p);
      if (far) return;
      // a spinner in the mouth, two cowling doors, a vent and a heat-stained collar
      put(hull([[e.z0 + 1.4, 1.5, 1.5, 1.5, e.y], [e.z0 + 3.4, 2.1, 2.1, 2.1, e.y]], 12, STEEL, false, { x: e.x, nose: [e.x, e.y, e.z0 - 0.2] }), p);
      for (let b = 0; b < 8; b++) { const a = b * Math.PI / 4, P = new Piece(), c = Math.cos(a), s = Math.sin(a), z = e.z0 + 3.2, r = NAC_R * 0.82; P.quad([e.x + c * 1.6 - s * 0.7, e.y + s * 1.6 + c * 0.7, z], [e.x + c * r - s * 0.9, e.y + s * r + c * 0.9, z - 0.7], [e.x + c * r + s * 0.9, e.y + s * r - c * 0.9, z], [e.x + c * 1.6 + s * 0.7, e.y + s * 1.6 - c * 0.7, z + 0.4], METAL); put(P, p); }
      for (const s of [1, -1]) { put(block(e.x + s * (NAC_R - 0.15), e.y - 1.6, e.z0 + L * 0.42, 0.7, 3.2, L * 0.22, STEEL, 0.8), p); }
      put(block(e.x, e.y - NAC_R + 0.25, e.z0 + L * 0.5, 2.4, -0.9, L * 0.3, DECK, 0.7), p);
    });
    // the tower, three steps of it, and its bridge
    if (far) { put(block(6.5, 7, -14, 9.2, 9, 32, TOP, 0.9)); put(block(6.5, 16, -12.5, 8, 10.5, 20, BOT, 0.9)); put(block(6.5, 26, -9, 1.4, 7, 1.4, DARK)); }
    else {
      put(block(6.5, 7, -14, 9.4, 9, 32, TOP, 0.92, DECK, 0.95)); put(block(6.5, 16, -12.5, 8.2, 6, 21, BOT, 0.92, DECK, 0.92));
      put(block(6.5, 22, -13, 9.6, 3.7, 12.5, TOP, 0.94, DECK, 0.94)); put(block(6.5, 25.7, -10, 4.4, 1.7, 6, BOT, 0.8));
      put(block(6.5, 27.4, -9, 1.5, 5, 1.5, STEEL, 0.75)); put(block(6.5, 30, -4.8, 0.5, 9, 0.5, DARK, 0.4)); put(block(4.2, 25.7, -16, 0.35, 8, 0.35, DARK, 0.4)); put(block(8.9, 25.7, -15, 0.35, 6.5, 0.35, DARK, 0.4));
      strip(out, 6.5, 24.3, -19.35, 8.4, 1.3, 0, COLD, 1.6, 7); strip(out, 11.23, 24.3, -13, 10.6, 1.1, 1, COLD, 1.4, 8); strip(out, 1.77, 24.3, -13, 10.6, 1.1, -1, COLD, 1.4, 8);
      for (const y of [18.2, 20.4]) { const o = (y - 16) * 0.055; strip(out, 10.67 - o, y, -12.5, 17, 0.7, 1, WARM, 1.3, 11); strip(out, 2.33 + o, y, -12.5, 17, 0.7, -1, WARM, 1.3, 11); }
      for (const y of [10.6, 13.4]) { const o = (y - 7) * 0.042; strip(out, 11.27 - o, y, -14, 27, 0.7, 1, WARM, 1.1, 14); strip(out, 1.73 + o, y, -14, 27, 0.7, -1, WARM, 1.1, 14); }
      put(drum(6.5, 7.5, 5.5, 2.4, 2, 5.5, METAL, 12, DARK)); put(block(11.8, 7, -26, 2, 4, 3, DECK, 0.8));
      // the bow: a lit gallery under its brow, a rust-red chin, aerials
      for (const s of [1, -1]) { windows(out, -74, 24, 3.4, s, 2.7); windows(out, -58, -37, -3.4, s, 2.7); windows(out, -40, 22, -6.4, s, 3.1); put(block(s * 3, deckAt(-70), -70, 0.3, 6, 0.3, DARK, 0.4));
        // a gallery along each flank, ribs over it, and the wing's root fairing
        put(block(s * 14, -1.6, -46, 2.6, 2.4, 30, BOT, 0.75, DECK)); for (let z = -58; z < -32; z += 5) put(block(s * 14.7, -2, z, 1.6, 3.4, 0.8, STEEL, 0.8));
        put(block(s * 13.6, -7, 4, 3.4, 5, 30, TOP, 0.6, BOT)); }
      // the deck: a landing strip down the left, hatches, blowers
      put(mark(-6, -36, 0.5, 54, CREAM)); put(mark(-1.2, -36, 0.5, 30, CREAM)); for (let z = -60; z < -12; z += 8) put(mark(-3.6, z, 0.5, 4, CREAM));
      for (const [x, z, w, l, h] of [[-7.5, 1, 4, 6, 1.6], [-8, -14, 3, 5, 1.1], [-7.6, 20, 3.4, 5, 1.8], [7.6, 20, 3.4, 5, 1.8], [0, -44, 5, 6, 0.6], [5, -40, 3, 4, 1.4]]) put(block(x, deckAt(z) - 0.5, z, w, h + 0.5, l, DECK, 0.85, STEEL));
      // a keel under the belly, a landing lamp row on it, a chin gondola
      for (let z = -44; z <= 24; z += 6.8) for (const s of [1, -1]) put(block(s * 3.6, KEEL.foot, z, 0.7, -0.35, 0.7, WARM), 0, 2);
      for (const s of [1, -1]) { strip(out, s * 6.45, -12.6, -11, 74, 0.9, s, WARM, 1.2, 26); for (let z = -48; z < 28; z += 7.6) put(block(s * 6.5, -15.2, z, 1, 5.4, 0.7, STEEL, 0.8)); }
      strip(out, 0, -12.6, KEEL.z0 + 1.2, 9, 1.3, 0, COLD, 1.4, 6);
      strip(out, 0, 2.1, -82.12, 15, 0.9, 0, COLD, 1.5, 9);
    }
    // more of what a ship has: pipes along the deck's right edge on their saddles, boats in cradles on the left, blowers, a
    // deck house by the bow, domes on the tower and small aerials (from far off, only a long lit line on each side)
    if (far) for (const s of [1, -1]) { strip(out, s * 14.15, 3.8, -18, 82, 0.7, s, WARM, 0.55); strip(out, s * 14.05, -6, -8, 60, 0.6, s, WARM, 0.35); strip(out, 6.5 + s * 4.75, 19, -13, 22, 5, s, WARM, 0.3); }
    else {
      const ball = (x, y, z, q, col) => hull([[z - q * 0.8, q * 0.6, q * 0.6, q * 0.6, y], [z - q * 0.4, q * 0.92, q * 0.92, q * 0.92, y], [z, q, q, q, y], [z + q * 0.4, q * 0.92, q * 0.92, q * 0.92, y], [z + q * 0.8, q * 0.6, q * 0.6, q * 0.6, y]], 12, col, false, { x, nose: [x, y, z - q], tail: [x, y, z + q] });
      put(ball(6.5, 23.6, -3.6, 1.7, CREAM)); put(ball(9.4, 17.4, 0.4, 1.2, CREAM)); put(ball(3.4, 17.4, 0.4, 1.2, CREAM));
      for (const [x, w] of [[12.1, 0.5], [12.9, 0.34]]) for (let z = -52; z < 20; z += 12) { const y = Math.min(deckAt(z), deckAt(z + 12)) - 1.25; put(block(x, y, z + 6, w, w, 12.1, w > 0.4 ? RUST : STEEL, 0.6)); put(block(12.5, y - 0.5, z, 1.9, 1.3, 0.7, DECK, 0.8)); }
      for (let z = -52; z < 4; z += 9) { const y = deckAt(z) - 1.1; put(block(-12.2, y - 0.2, z, 1.9, 0.9, 4.6, STEEL, 1.15, DECK)); put(hull([[z - 2.6, 0.5, 0.35, 0.4, y + 1.3], [z - 1.4, 0.95, 0.7, 0.8, y + 1.3], [z + 1.4, 0.95, 0.7, 0.8, y + 1.3], [z + 2.6, 0.55, 0.4, 0.5, y + 1.3]], 8, tone(RUST, CREAM), false, { x: -12.2, nose: [-12.2, y + 1.3, z - 3.1], tail: [-12.2, y + 1.3, z + 3] })); }
      put(block(3, deckAt(-68) - 0.6, -68, 9, 2.6, 6, TOP, 0.85, DECK)); strip(out, 3, deckAt(-68) + 0.9, -71.05, 6, 0.6, 0, WARM, 1.2, 5);
      for (const [x, z] of [[-3, -22], [1.5, -34], [-9.5, 9], [9.6, 9], [-9, -50], [4, -52]]) { const y = deckAt(z) - 0.3; put(drum(x, y, z, 0.9, 0.75, 1.5, STEEL, 10, DARK)); put(drum(x, y + 1.5, z, 1.15, 1, 0.35, DECK, 10, METAL)); }
      for (const mx of [1, -1]) for (const x of [16, 27, 48, 60, 78, 90]) { const w = wingAt(x), z = w.trail - (w.trail - w.lead) * 0.26, y = w.y + w.thick * 0.27; put(block(mx * x, y - 0.3, z, 0.5, 0.9, 5, STEEL, 0.6)); put(block(mx * (x + 3), y - 0.3, z + 1, 2.6, 0.75, 2, DECK, 0.75)); }
      for (const s of [1, -1]) for (const z of [-66, -28, -4]) put(block(s * 14.05, 0.2, z, 0.9, 4.2, 5, TOP, 0.75, STEEL));          // boarding doors in their frames
    }
    // the pit over the core: a drum with the heart of the ship glowing at the bottom of it (two leaves lie over it until it opens)
    const c = PARTS[CORE].at;
    put(drum(0, deckAt(12) - 1.2, 12, 7.4, 6.8, 3.8, STEEL, far ? 8 : 24, RUST, far ? 0 : 5.6), CORE + 1);
    if (!far) { put(drum(0, c[1] - 2.4, 12, 3.4, 2.4, 1.8, EMBER, 12, [1, 0.75, 0.4]), CORE + 1, 3.2); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; put(block(Math.cos(a) * 4.4, c[1] - 2.6, 12 + Math.sin(a) * 4.4, 0.9, 1.9, 0.9, EMBER, 0.7), CORE + 1, 1.6); } }
  } else {
    if (far) for (const s of [1, -1]) strip(out, s * 13.1, 3.8, 48, 40, 0.7, s, WARM, 0.5);
    put(hull(rowsOf(AFT, far, 4), n, body, far, { nozzle: 26, bands: far ? null : [[-99, body], [76, RUST]] }));
    for (const mx of [1, -1]) {
      put(panel([9.5, 5], 78, FIN, TOP, TOP, far, mx));
      if (!far) { const s = 24, x = 9.5 + Math.cos(CANT) * s; put(block(mx * (x + 0.2), 5 + Math.sin(CANT) * s, 80.5, 1.6, 1.4, 5, RUST, 0.7)); }
    }
    // the plane across the tops of the fins
    for (const mx of [1, -1]) put(panel([0, 30.6], 0, [[0, 63, 81, 1.9], [15, 63, 81, 1.8], [34, 71, 82, 0.8]], TOP, BOT, far, mx));
    if (!far) {
      for (const s of [1, -1]) { windows(out, 30, 74, 3.6, s, 2.7); windows(out, 30, 60, -4.6, s, 3.1); put(block(s * 12.6, -2, 49, 2.4, 2.8, 30, BOT, 0.7, DECK)); for (let z = 36; z < 64; z += 5) put(block(s * 13.1, -2.5, z, 1.6, 3.8, 0.8, STEEL, 0.8)); }
      for (const [x, z, w, l, h] of [[-7, 31, 4, 5, 1.2], [7, 31, 4, 5, 1.2], [-6, 49, 3, 4, 1.5], [6, 49, 3, 4, 1.5]]) put(block(x, deckAt(z) - 0.5, z, w, h + 0.5, l, DECK, 0.85, STEEL));
      put(block(0, keelAt(40) + 1, 40, 5, -2.6, 24, BOT, 0.6, DECK, 0.85));
      // the stern's own: a lamp gantry over the hangar mouth, guide rails out of it, blowers, aerials on the high plane
      for (const s of [1, -1]) { put(block(s * 11.4, -2.4, 78, 1.2, 9, 1.4, STEEL, 0.8)); put(block(s * 4.4, -3.3, 82, 0.5, 0.5, 7, CREAM, 0.8)); put(block(s * 24, 31, 76, 0.3, 4.6, 0.3, DARK, 0.4)); put(drum(s * 9.4, deckAt(36) - 0.4, 36, 1, 0.8, 1.6, STEEL, 10, DARK)); put(block(s * 13.2, 0.2, 40, 0.9, 4, 5, TOP, 0.75, STEEL)); }
      put(block(0, 8.1, 78.5, 20, 0.9, 1.6, RUST, 0.96)); for (let x = -8; x <= 8; x += 4) put(block(x, 8.2, 80, 0.8, -0.5, 0.8, WARM), 0, 2.4);
      // inside the hangar: a floor with cream edges, lamps along its roof and walls, a red line round the mouth
      put(block(0, -1.9, 67, 13.5, 0.4, 25.5, STEEL)); for (const s of [1, -1]) { put(block(s * 6.2, -1.45, 67, 0.4, 0.08, 25, CREAM), 0, 0.35); strip(out, s * 7.5, 1.6, 67, 23, 0.5, -s, WARM, 2.6, 8); }
      for (let z = 57; z < 80; z += 4.5) put(block(0, 5.7, z, 7, -0.25, 0.9, WARM), 0, 2.8);
    }
  }
  if (!far) humanSize(out, half);
  for (const p of PARTS) if (p.kind === 'launcher' && p.half === half) put(launcher(p, far), p.tag);
  // (where the back breaks: red-hot when it is torn open, shut away inside the ship until then)
  const r = secAt(BREAK), P = new Piece(), s = half ? -1 : 1, z = BREAK + s * 0.02, k = 0.86;
  P.quad(...(s > 0 ? [[-r[1] * k, -r[3] * k, z], [r[1] * k, -r[3] * k, z], [r[1] * k, r[2] * k, z], [-r[1] * k, r[2] * k, z]] : [[-r[1] * k, r[2] * k, z], [r[1] * k, r[2] * k, z], [r[1] * k, -r[3] * k, z], [-r[1] * k, -r[3] * k, z]]), EMBER);
  if (!far) put(P, 0, 1.1);
  return merge(out);
}

// The pieces that move by themselves, each modelled about its own pivot: a turret's house, its pair of barrels (along
// -Z), the radar's dish and one leaf of the core's cover (hinged along its -X edge).
export function buildFortressPiece(what) {
  const o = [];
  if (what === 'house') { o.push(drum(0, -1.8, 0, 4.4, 4.2, 1.2, STEEL, 16), block(0, -0.6, 0.6, 6.2, 3, 7, TOP, 0.72, DECK, 0.8), block(0, 2.4, 1.6, 1.6, 0.9, 1.8, STEEL, 0.7), block(-2.4, 0.2, 3.4, 1, 1.6, 2, RUST, 0.8), block(2.4, 0.2, 3.4, 1, 1.6, 2, RUST, 0.8)); strip(o, 0, 1.5, -2.35, 1.6, 0.35, 0, COLD, 0, 1); }
  else if (what === 'barrels') for (const s of [1, -1]) { o.push(block(s * 1.25, -0.6, -2.6, 1.3, 1.2, 4, STEEL, 0.85), block(s * 1.25, -0.32, -7.6, 0.62, 0.64, 8, DARK, 0.9), block(s * 1.25, -0.45, -11.6, 0.9, 0.9, 1.3, METAL, 0.9)); }
  else if (what === 'dish') {
    // a wide lattice bow, backed by a frame, on a stub that turns
    for (let k = -4; k <= 4; k++) { const z = -0.09 * k * k; o.push(block(k * 1.6, -2.3 + Math.abs(k) * 0.25, z, 1.5, 4.6 - Math.abs(k) * 0.5, 0.35, k % 2 ? CREAM : BOT)); }
    o.push(block(0, -0.4, 1, 12, 0.7, 0.7, STEEL), block(0, -3, 0.9, 1.4, 3, 1.4, METAL), block(0, -0.3, -3.4, 0.6, 0.6, 4.6, DARK));
  } else o.push(block(3.1, 0, 0, 6.2, 0.9, 11.6, TOP, 0.94, RUST), block(3.1, 0.9, 0, 3.2, 0.5, 8.4, STEEL, 0.8), block(0.4, -0.3, -3.6, 0.9, 1.3, 1.6, METAL), block(0.4, -0.3, 3.6, 0.9, 1.3, 1.6, METAL));
  const g = merge(o); g.deleteAttribute('aTag');
  return g;
}
export { Piece, block, drum, tag, merge, rail, ladder, door, parked, strip, STEEL, RUST, CREAM, DARK, METAL, WARM, COLD, EMBER, DECK };
