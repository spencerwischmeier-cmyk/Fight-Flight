// What stands on the Morrow's deck and hangs along its edge, as seen by somebody who stands there: aircraft with their wings
// folded, chained down; tugs, a crane truck, starting carts, weapons on trolleys; walkways, nets, rafts, guns; doors, ladders,
// windows and flags on the island. One shape, one draw call, in the ship's own metres (src/carrier-shape.js), made in
// steps by a generator so that no one frame carries it. src/carrier-deck-look.js draws it; `aCol` is explained there.
import * as THREE from 'three';
import { DECK, PARKED, portAt, starAt, sideAt, runX } from './carrier-shape.js';
import { buildAhead, buildAircraft, wantShape, shapeHere } from './aircraft/index.js';
import { helicopter } from './carrier-heli.js';
import { tidying } from './in-sight.js';
import { whole } from './in-steps.js';

const Y = DECK.y, GLOSS = 1, GLASS = 2, LIT = 3, TYRE = 4, NET = 5, SHUTTLE = 6, BARE = 7, SKIN = 9, CLOTH = 100, THIN = 200;
const GREY = [0.215, 0.235, 0.25], PALE = [0.29, 0.31, 0.32], LEAD = [0.105, 0.112, 0.12], DARK = [0.035, 0.037, 0.04], WHITE = [0.55, 0.55, 0.52], YELLOW = [0.44, 0.285, 0.042], RED = [0.29, 0.030, 0.022], BLACK = [0.014, 0.014, 0.015], STEEL = [0.30, 0.30, 0.30], ORANGE = [0.6, 0.17, 0.02], OLIVE = [0.13, 0.15, 0.075], RUBBER = [0.018, 0.018, 0.019], WARM = [1, 0.62, 0.28], PANE = [0.02, 0.03, 0.034];

const short = a => { const o = new Int16Array(a.length); for (let i = 0; i < a.length; i++) o[i] = Math.round(a[i] * 2000); return o; };

export class Kit {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.idx = []; this.more = []; this.plan = []; this.on = null; this.at(); }
  // stand at a point of the ship, turned by `a` (as a heading: the thing's own front is toward -z)
  at(x = 0, z = 0, a = 0, y = 0) { this.x = x; this.y = y; this.z = z; this.c = Math.cos(a); this.s = Math.sin(a); return this; }
  corner(p, n, col, kind = 0) {
    const { c, s } = this, o = this.pos.length / 3;
    this.pos.push(p[0] * c + p[2] * s + this.x, p[1] + this.y, -p[0] * s + p[2] * c + this.z); this.nor.push(n[0] * c + n[2] * s, n[1], -n[0] * s + n[2] * c); this.col.push(col[0], col[1], col[2], kind); if (this.tag) this.more.push(...this.tag); else if (this.on) this.plan.push(this.on[0], this.on[1]); else this.plan.push(0, 0); return o;
  }
  // a flat face of three corners or more, wound so that it faces the way its corners run round (counter-clockwise from outside)
  face(P, col, kind = 0) {
    const [a, b, c] = P, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1, m = n.map(k => k / l);
    const o = P.map(p => this.corner(p, m, col, kind)); for (let i = 2; i < o.length; i++) this.idx.push(o[0], o[i - 1], o[i]); return this;
  }
  // a box from its middle at the foot; `t` how much narrower and `d` how far aft its top is; the top may have a colour of its own
  box(x, y, z, w, h, l, col, kind = 0, t = 1, cap = col, d = 0) {
    const a = w / 2, b = l / 2, e = a * t, g = b * t, y1 = y + h, B = [[x - a, y, z - b], [x + a, y, z - b], [x + a, y, z + b], [x - a, y, z + b]], T = [[x - e, y1, z - g + d], [x + e, y1, z - g + d], [x + e, y1, z + g + d], [x - e, y1, z + g + d]];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.face([B[j], B[i], T[i], T[j]], col, kind); }
    this.face([T[0], T[3], T[2], T[1]], cap, kind); if (y > 0.05 || this.y > Y + 0.05) this.face([B[0], B[1], B[2], B[3]], col, kind); return this;
  }
  // a round bar from a to b, thick r at a and r1 at b; `ends` closes it
  bar(a, b, r, col, kind = 0, n = 5, r1 = r, ends = false, endCol = col) {
    if (r <= 0.049 && !kind && !ends && !this.tag) kind = THIN + Math.max(1, Math.round(r * 1000));
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, k = d.map(x => x / l), p = Math.abs(k[1]) < 0.9 ? [k[2], 0, -k[0]] : [1, 0, 0], pl = Math.hypot(...p), P = p.map(x => x / pl), Q = [k[1] * P[2] - k[2] * P[1], k[2] * P[0] - k[0] * P[2], k[0] * P[1] - k[1] * P[0]];
    let last = null; const A = [], B = [];
    for (let i = 0; i <= n; i++) { const t = i / n * 6.2832, c = Math.cos(t), s = Math.sin(t), o = P.map((x, j) => x * c + Q[j] * s), u = a.map((x, j) => x + o[j] * r), v = b.map((x, j) => x + o[j] * r1), e = [this.corner(u, o, col, kind), this.corner(v, o, col, kind)]; if (last) this.idx.push(last[0], e[0], e[1], last[0], e[1], last[1]); last = e; if (i < n) { A.push(u); B.push(v); } }
    if (ends) { this.face(A.slice().reverse(), endCol, kind); this.face(B, endCol, kind); } return this;
  }
  // a round thing about an upright (axis 1) or lying (axis 2: along z) line, its outline as [radius, along] pairs, smooth all round
  turn(x, y, z, prof, col, kind = 0, n = 10, axis = 1) {
    for (let k = 0; k < prof.length - 1; k++) {
      const [r0, h0] = prof[k], [r1, h1] = prof[k + 1], l = Math.hypot(r1 - r0, h1 - h0) || 1, nr = (h1 - h0) / l, nh = (r0 - r1) / l; let last = null;
      const put = (r, h, c, s) => (axis === 1 ? this.corner([x + c * r, y + h, z - s * r], [c * nr, nh, -s * nr], col, kind) : this.corner([x + c * r, y + s * r, z + h], [c * nr, s * nr, nh], col, kind));
      for (let i = 0; i <= n; i++) { const t = i / n * 6.2832, c = Math.cos(t), s = Math.sin(t), e = [put(r0, h0, c, s), put(r1, h1, c, s)]; if (last && r0 > 0) this.idx.push(last[0], e[0], e[1]); if (last && r1 > 0) this.idx.push(last[0], e[1], last[1]); last = e; }
    }
    return this;
  }
  wheel(x, y, z, r, w, hub = [0.3, 0.3, 0.3]) { const few = r < 0.25 ? 2 : 0; this.bar([x - w / 2, y, z], [x + w / 2, y, z], r, RUBBER, TYRE, 9 - few, r, true, RUBBER); return this.bar([x - w / 2 - 0.012, y, z], [x + w / 2 + 0.012, y, z], r * 0.55, hub, 1, 7 - few, r * 0.55, true); }
  // posts and rails through a list of points
  rail(pts, h = 1.05, col = PALE, rails = [0.52, 1.05], r = 0.022) {
    for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[i + 1]; this.bar(p, [p[0], p[1] + h, p[2]], r, col, 0, 3); if (q) for (const y of rails) this.bar([p[0], p[1] + y, p[2]], [q[0], q[1] + y, q[2]], r * 0.8, col, 0, 3); }
    return this;
  }
  done() { const it = this.finish(); let q = it.next(); while (!q.done) q = it.next(); return q.value; }
  *finish() {
    const g = new THREE.BufferGeometry(), n = this.pos.length / 3, N = new Int8Array(n * 4), C = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) { if (i % 12000 === 11999) yield; for (let k = 0; k < 3; k++) { N[i * 4 + k] = Math.round(127 * this.nor[i * 3 + k]); C[i * 4 + k] = Math.round(255 * Math.sqrt(Math.min(1, this.col[i * 4 + k]))); } C[i * 4 + 3] = this.col[i * 4 + 3]; }
    yield; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.pos), 3)); yield; if (this.more.length) g.setAttribute('aLimb', new THREE.BufferAttribute(new Float32Array(this.more), 4)); else { const S = short(this.plan); yield; g.setAttribute('aPlan', new THREE.BufferAttribute(S, 2, true)); } yield; g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('aCol', new THREE.BufferAttribute(C, 4, true));
    // (aPlan: where on its aircraft a corner is: 16.4 m to the full scale)
    g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(this.idx) : new Uint16Array(this.idx), 1)); return g;
  }
}

// One triangle of no size, laid out as a finished kit is: worn until the kit is made, so that an iPhone's chip has the drawing of it ready behind the title (src/warm-bits.js), whoever hurries
export function kitSpeck(limbs = false) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(12), 4, true)); g.setAttribute('aCol', new THREE.BufferAttribute(new Uint8Array(12), 4, true));
  if (limbs) g.setAttribute('aLimb', new THREE.BufferAttribute(new Float32Array(12), 4)); else g.setAttribute('aPlan', new THREE.BufferAttribute(new Int16Array(6), 2, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(3), 1)); return g;
}

// ---------------------------------------------------------------- an aircraft, parked
// The friends' far-off shape, cut at the hinge of its wings and folded there; the rest (legs, wheels, stores, a canopy's bow, covers in
// the intakes, a boarding ladder, chains) is added by hand. Made once into a list and laid down as often as there are aircraft.
const PAINT = { skin: [0.150, 0.162, 0.172], dark: [0.07, 0.075, 0.08], canopy: PANE, nozzles: [0.085, 0.078, 0.07], bores: BLACK };
const PALER = [0.168, 0.176, 0.181], NOSE = [0.118, 0.124, 0.128], CAP = [1, 0, 0], BAND = [0, 1, 0];          // (CAP and BAND: the tops of the fins, in the colours of the squadron: SQUADRONS)
// colours of three squadrons: the tops of the fins, and the band under them. Only the first aircraft of each wears them bright
const SQUADRONS = [[[0.028, 0.032, 0.040], [0.30, 0.31, 0.31]], [[0.035, 0.075, 0.135], [0.125, 0.135, 0.145]], [[0.42, 0.15, 0.02], [0.40, 0.40, 0.38]]];
// How each kind stands: its middle over the deck, where its wings fold and how high the skin over the hinge is (turned about anything else the wing comes away from its stub), the nose wheel (z; one or two), the main wheels (x, z), a rail under the wing [x, how far down, z]
export const STAND = {
  sf26: { up: 2.05, fold: 3.0, hinge: 0.12, nose: -5.45, twin: 1, main: [1.95, 1.35], rail: [2.35, 0.45, 1.2], eye: -4.75, covers: [1.15, 0.94, -3.02], bow: 1 },
  vg31: { up: 2.25, fold: 0, nose: -5.7, twin: 1, main: [1.95, 1.84], eye: -5.0 },
  gw34: { up: 2.40, fold: 2.75, hinge: -0.43, nose: -5.0, twin: 1, main: [2.2, 1.39], rail: [2.5, 0.92, 0.9], eye: -3.9 },
  nf12: { up: 1.78, fold: 3.6, hinge: 0.0, nose: -4.45, main: [2.2, 0.06], eye: -3.6 },
  lb09: { up: 1.42, fold: 0, nose: -2.8, main: [0.97, 0.99], small: 1, eye: -1.8 },
};
// (open: the wings are left spread and marked, for FIT_VERT to turn them about their hinges)
export const outline = (...a) => whole(outlineSteps(...a));
function* outlineSteps(id, fold, hinge = 0.12, open = false) {
  const M = buildAircraft(id, { far: true }), T = [];          // T: [corner, corner, corner, colour, kind], a corner being [x, y, z, nx, ny, nz]
  const take = (g, name, at) => {
    const P = g.attributes.position, N = g.attributes.normal, I = g.index, n = I ? I.count : P.count, get = i => { const v = I ? I.getX(i) : i; return [P.getX(v) + (at?.x ?? 0), P.getY(v) + (at?.y ?? 0), P.getZ(v) + (at?.z ?? 0), N.getX(v), N.getY(v), N.getZ(v)]; };
    for (let i = 0; i < n; i += 3) T.push([[get(i), get(i + 1), get(i + 2)], PAINT[name] ?? PAINT.skin, name === 'canopy' ? GLASS : name === 'skin' ? SKIN : 0]);
  };
  const pipes = []; { const g = M.parts.nozzles, F = M.anchors.flames ?? []; if (g) { g.computeBoundingBox(); const b = g.boundingBox; for (const f of F) pipes.push([f.x, f.y, b.max.z, F.length > 1 && Math.abs(F[0].x) > 0.05 ? Math.min((b.max.y - b.min.y) / 2, b.max.x - Math.abs(f.x)) : (b.max.y - b.min.y) / 2]); } }
  for (const [name, g] of Object.entries(M.parts)) if (name !== 'nozzles' && name !== 'bores') take(g, name);          // (the pipes are eight-sided there: rounder ones are put on in aircraft()) for (const m of M.movers) take(m.geo, m.material, m.rest); yield;
  // paint laid on by cutting: a darker nose, a squadron's band at the tops of the fins, a paler belly
  const split = (of, col) => { for (let i = T.length - 1; i >= 0; i--) { const [P, c, kind] = T[i]; if (c !== PAINT.skin && c !== PALER) continue; const d = P.map(of); if (d.every(x => x <= 0)) continue; if (d.every(x => x >= 0)) { T[i] = [P, col, kind]; continue; }
    const keep = [], over = []; for (let k = 0; k < 3; k++) { const a = P[k], b = P[(k + 1) % 3], da = d[k], db = d[(k + 1) % 3]; (da > 0 ? over : keep).push(a); if (da * db < 0) { const t = da / (da - db), m = a.map((v, j) => v + (b[j] - v) * t); keep.push(m); over.push(m); } }
    T.splice(i, 1); for (let k = 2; k < keep.length; k++) T.push([[keep[0], keep[k - 1], keep[k]], c, kind]); for (let k = 2; k < over.length; k++) T.push([[over[0], over[k - 1], over[k]], col, kind]); } };
  for (const q of T) if (q[1] === PAINT.skin && q[0][0][4] + q[0][1][4] + q[0][2][4] < -1.2) q[1] = PALER;
  let nose = 0, top = 0; for (const [P] of T) for (const p of P) { nose = Math.min(nose, p[2]); top = Math.max(top, p[1]); } T.id = id; T.pipes = pipes; for (const q of pipes) { let end = -9; for (const [P, , k] of T) if (k === SKIN) for (const p of P) if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 1.1) end = Math.max(end, p[2]); q.push(Math.max(0.5, q[2] - end + 0.15)); }          // (how long each is: from inside the end of the body)
  const tip = top > 2.4 ? top - 0.52 : 99;
  yield; split(p => nose * 0.82 - p[2], NOSE); yield; split(p => p[1] - tip, CAP); yield; split(p => (p[1] > 1.4 && p[1] < tip + 0.05 ? Math.min(p[1] - tip + 0.16, 1) : -1), BAND); if (!fold) return T;
  // cut every face that crosses the hinge in two, then turn what lies past it up and inward
  yield; const out = []; out.id = id; out.pipes = pipes; const cut = (tri, side) => { const P = tri, keep = [], over = []; for (let i = 0; i < 3; i++) { const a = P[i], b = P[(i + 1) % 3], da = a[0] * side - fold, db = b[0] * side - fold; (da > 0 ? over : keep).push(a); if (da * db < 0) { const t = da / (da - db), m = a.map((v, k) => v + (b[k] - v) * t); keep.push(m); over.push(m); } } return [keep, over]; };
  const low = tri => tri[0][1] + tri[1][1] + tri[2][1] < 3.6 && tri.every(p => p[1] < 1.4);          // (the fins stand as they are)
  for (const [tri, col, kind] of T) {
    const side = Math.sign(tri[0][0] + tri[1][0] + tri[2][0]) || 1; if (!low(tri) || !tri.some(p => p[0] * side > fold) || tri.every(p => p[2] > 6.6)) { out.push([tri, col, kind]); continue; }
    const [keep, over] = cut(tri, side), y0 = hinge, A = 1.92, c = Math.cos(A), s = Math.sin(A);
    for (let i = 2; i < keep.length; i++) out.push([[keep[0], keep[i - 1], keep[i]], col, kind]);
    if (open) { for (let i = 2; i < over.length; i++) out.push([[over[0], over[i - 1], over[i]], col, kind, side]); continue; }
    const F = over.map(p => { const x = p[0] * side - fold, y = p[1] - y0; return [side * (fold + x * c - y * s), y0 + x * s + y * c, p[2], side * (p[3] * side * c - p[4] * s), p[3] * side * s + p[4] * c, p[5]]; }); for (let i = 2; i < F.length; i++) out.push([[F[0], F[i - 1], F[i]], col, kind]);
  }
  return out;
}
export function* aircraft(K, T, x, z, turn, dy, i, sq = 0, loose = false) {
  const D = STAND[T.id], U = D.up, small = !!D.small, [mx, mz] = D.main, nz = D.nose, S = SQUADRONS[sq];
  const stand = () => K.at(x, z, -turn * Math.PI / 180, Y + dy); stand(); const tone = 0.90 + 0.20 * (Math.sin(i * 5.1) * 0.5 + 0.5), warm = 1 + 0.03 * Math.sin(i * 3.3);
  let n = 0; for (const [tri, col, kind, wing] of T) {
    if (++n % 250 === 0) yield; if (wing) K.at(0, 0, 0, WINGS); else stand();
    const steep = Math.abs(tri[0][3] + tri[1][3] + tri[2][3]) > 1.9, c0 = col === CAP ? S[0] : col === BAND ? S[1] : col;          // (panels are ruled along and across it; on what stands upright, along and up it)
    const o = tri.map(p => { K.on = [steep ? p[1] + 7 : Math.abs(p[0]), p[2]]; return K.corner([p[0], p[1] + U, p[2]], [p[3], p[4], p[5]], kind === SKIN ? [c0[0] * tone * warm, c0[1] * tone, c0[2] * tone / warm] : c0, kind); }); K.idx.push(o[0], o[1], o[2]);
  }
  K.on = null; stand();
  yield; stand();
  // the pipes: burnt petals round each, and a red cover with its rim and a handle in it
  for (const [px, py, pz, r, long] of T.pipes) K.turn(px, U + py, pz, [[r * 1.02, -long], [r * 1.0, -long * 0.45], [r * 0.90, 0]], [0.062, 0.057, 0.052], BARE, 14, 2).turn(px, U + py, pz, [[r * 0.90, 0], [r * 0.82, -0.01], [r * 0.80, -0.07], [r * 0.5, 0.0], [0, 0.025]], [0.20, 0.018, 0.014], CLOTH + 1, 14, 2);
  const L = [0.46, 0.47, 0.46], G = small ? 0.62 : 1;          // the legs, white, with their doors, links and wheels
  K.bar([0, U - 0.7 * G, nz + 0.25], [0, 0.42 * G, nz], 0.085 * G, L, 1, 6); K.bar([0, 0.98 * G, nz + 0.1], [0, U - 0.75 * G, nz + 1.25 * G], 0.045 * G, L, 1, 4); if (D.twin) K.wheel(-0.16, 0.32, nz, 0.32, 0.17).wheel(0.16, 0.32, nz, 0.32, 0.17); else K.wheel(0, 0.30 * G, nz, 0.30 * G, 0.17 * G); K.box(0, 0.62 * G, nz - 0.07, 0.2 * G, 0.26 * G, 0.1, [0.6, 0.6, 0.55], LIT, 0.8); K.box(0.32 * G, 0.85 * G, nz + 0.45, 0.04, 0.7 * G, 1.1 * G, PALER, GLOSS);
  for (const s of [-1, 1]) { K.bar([s * (mx - 0.6 * G), U - 0.55 * G, mz - 0.35], [s * (mx - 0.17 * G), 0.5 * G, mz], 0.11 * G, L, 1, 6); K.bar([s * (mx - 0.75 * G), U - 0.6 * G, mz + 0.65 * G], [s * (mx - 0.23 * G), 0.7 * G, mz + 0.05], 0.05 * G, L, 1, 4); K.wheel(s * mx, 0.46 * G, mz, 0.46 * G, 0.3 * G); K.box(s * (mx + 0.2 * G), 0.95 * G, mz - 0.15, 0.05, 0.75 * G, 1.3 * G, PALER, GLOSS); if (!loose) for (const q of [-0.58 * G, 0.58 * G]) K.box(s * mx, 0, mz + q, 0.42 * G, 0.17 * G, 0.2 * G, YELLOW); }
  // red covers in the intakes, streamers
  if (D.covers) for (const s of [-1, 1]) K.box(s * D.covers[0], U - D.covers[1], D.covers[2], 0.8, 0.5, 0.06, [0.20, 0.018, 0.014]);
  for (const s of [-1, 1]) K.bar([s * (mx - 0.2), U - 0.9 * G, mz - 0.4], [s * (mx - 0.18), U - 1.42 * G, mz - 0.25], 0.03, RED, 0, 3);
  // rails and a store or two under the part of the wing that does not fold; the canopy's bow
  if (D.rail) for (const s of [-1, 1]) { const [rx, ry, rz] = D.rail; K.box(s * rx, U - ry, rz, 0.12, 0.38, 2.0, PALE, GLOSS); if ((i + (s > 0)) % 3) { K.bar([s * rx, U - ry - 0.13, rz - 1.8], [s * rx, U - ry - 0.13, rz + 1.7], 0.12, WHITE, GLOSS, 6, 0.12, true); K.bar([s * rx, U - ry - 0.13, rz - 2.25], [s * rx, U - ry - 0.13, rz - 1.8], 0.01, PALE, GLOSS, 6, 0.12); for (const q of [-1, 1.4]) { K.box(s * rx, U - ry - 0.43, rz + q, 0.03, 0.6, 0.34, PALE); K.box(s * rx, U - ry - 0.15, rz + q, 0.6, 0.03, 0.34, PALE); } } }
  if (D.bow) { K.bar([-0.42, U + 0.72, -4.9], [0, U + 1.16, -4.75], 0.035, DARK, 0, 4); K.bar([0, U + 1.16, -4.75], [0.42, U + 0.72, -4.9], 0.035, DARK, 0, 4); }
  if (i % 3 === 1) { const e = D.eye + 0.35; for (const q of [-0.2, 0.2]) K.bar([-1.35, 0, e + q], [-0.62, U + 0.65, e + q], 0.03, YELLOW, 0, 4); for (let y = 0.3; y < U + 0.5; y += 0.33) { const k = 0.73 * y / (U + 0.65); K.bar([-1.35 + k, y, e - 0.2], [-1.35 + k, y, e + 0.2], 0.02, YELLOW, 0, 3); } }
  // chained down: from the legs out to the cups
  if (!loose) for (const s of [-1, 1]) for (const [a, b] of [[[s * (mx - 0.25), 0.95 * G, mz], [s * (mx + 1.55 * G), 0.03, mz + 1.65 * G]], [[s * (mx - 0.25), 0.95 * G, mz], [s * (mx + 1.35 * G), 0.03, mz - 2.05 * G]], [[s * 0.05, 1.05 * G, nz + 0.1], [s * 1.6 * G, 0.03, nz - 1.15 * G]]]) K.bar(a, b, 0.022, [0.24, 0.22, 0.2], 0, 3);
  yield;
}
// The squadron where FOES has it, but the row aft behind the red and white line as it must be (theirs stands with its tails on the run), and two more squeezed in
// (which kind stands on each, and whose colours it wears: the order of HERE)
// What moves among it all without a draw call of its own: a corner this many metres up belongs to the aircraft under tow (and its tug), or to the wings that open and fold; the
// numbers are its own, and FIT_VERT puts it where uTow, uWingAt and uHinge say. OPENS: which of HERE has those wings
export const TOWED = 1000, WINGS = 2000, OPENS = 3;
export const wings = () => { const [x, z, turn, dy] = HERE[OPENS], D = STAND[KINDS[WHO[OPENS][0]]]; return { x, z, y: Y + dy, yaw: -turn * Math.PI / 180, fold: D.fold, hinge: D.up + D.hinge }; };
const KINDS = ['sf26', 'gw34', 'vg31', 'nf12', 'lb09'], WHO = [[0, 2], [1, 1], [0, 0], [1, 2], [0, 0], [1, 1], [3, 1], [2, 0], [0, 0], [1, 1], [0, 0], [2, 1], [4, 0]];
export const HERE = [...PARKED.filter(([x, z]) => !(x > 15 && z > 90)), [24, -53.5, 20, 0], [24.2, 90.2, 62, 0], [24.8, 99.4, 60, 0], [25.7, 115.5, 26, 0]];

// ---------------------------------------------------------------- the deck's own vehicles
function tug(K, x, z, a, i, up = 0) {
  const C = i % 4 === 3 ? WHITE : YELLOW; K.at(x, z, a, Y + up); K.box(0, 0.32, 0, 1.75, 0.5, 3.5, C, 1, 0.97).box(0, 0.82, 0.55, 1.6, 0.34, 2.3, C, 1, 0.94).box(0, 0.82, -1.2, 1.5, 0.12, 0.9, DARK).box(0, 0.94, -0.55, 0.62, 0.16, 0.5, BLACK).box(0, 1.1, -0.34, 0.6, 0.5, 0.12, BLACK, 0, 0.9);
  K.bar([0, 0.9, -1.35], [0, 1.28, -1.1], 0.025, DARK, 0, 4).turn(0, 1.28, -1.1, [[0.17, 0], [0.19, 0.03], [0.17, 0.05]], BLACK, 0, 8); for (const [u, v] of [[-0.78, -1.1], [0.78, -1.1], [-0.78, 1.1], [0.78, 1.1]]) K.wheel(u, 0.36, v, 0.36, 0.28, [0.4, 0.28, 0.03]);
  for (const s of [-1, 1]) { K.box(s * 0.80, 0.92, 0.55, 0.02, 0.17, 1.5, DARK).box(s * 0.885, 0.42, 0, 0.03, 0.05, 1.1, STEEL, BARE); for (const v of [-1.1, 1.1]) K.box(s * 0.80, 0.70, v, 0.28, 0.05, 0.95, BLACK, 0, 0.85); } K.box(0, 1.162, 0.75, 1.1, 0.015, 1.1, DARK); K.box(0, 0.4, -1.82, 1.5, 0.16, 0.16, BLACK).box(0, 0.42, 1.8, 0.3, 0.16, 0.24, STEEL, BARE).box(0.55, 1.16, 1.0, 0.26, 0.14, 0.26, ORANGE, LIT, 0.8); for (const s of [-0.55, 0.55]) K.box(s, 0.55, -1.76, 0.2, 0.14, 0.04, [0.8, 0.76, 0.6], LIT);
  for (let k = 0; k < 5; k++) K.box(-0.6 + k * 0.3, 0.6, 1.77, 0.14, 0.2, 0.02, k % 2 ? BLACK : C);
  if (i % 2) K.bar([0, 0.5, 1.9], [0, 0.42, 6.0], 0.05, RED, 0, 5).box(0, 0.3, 6.1, 0.7, 0.18, 0.2, RED).wheel(-0.3, 0.16, 5.4, 0.16, 0.1).wheel(0.3, 0.16, 5.4, 0.16, 0.1);          // (its bar for towing)
}
function crane(K, x, z, a) {
  K.at(x, z, a, Y); K.box(0, 0.9, 0, 2.9, 1.0, 8.6, YELLOW, 1, 0.98).box(0, 1.9, 2.6, 2.7, 1.25, 3.0, YELLOW, 1, 0.94, DARK).box(-0.75, 1.9, -3.1, 1.3, 1.7, 1.9, YELLOW, 1, 0.9).box(-0.75, 2.5, -4.08, 1.05, 0.8, 0.05, PANE, GLASS).box(-1.43, 2.5, -3.1, 0.05, 0.8, 1.3, PANE, GLASS);
  for (const v of [-2.8, 0.1, 2.9]) for (const s of [-1.35, 1.35]) K.wheel(s, 0.72, v, 0.72, 0.5, [0.4, 0.28, 0.03]); for (let k = 0; k < 7; k++) K.box(-1.2 + k * 0.4, 1.0, 4.32, 0.2, 0.5, 0.02, k % 2 ? BLACK : YELLOW);
  const P = (t, s, h) => [s * (0.55 - 0.3 * t), 3.0 + t * 3.4 + h * (0.8 - 0.4 * t), 2.6 - t * 10.4]; for (const s of [-1, 1]) for (const h of [0, 1]) K.bar(P(0, s, h), P(1, s, h), 0.055, YELLOW, 0, 4); for (let i = 0; i < 9; i++) { const t = i / 9, q = (i + 1) / 9; for (const s of [-1, 1]) K.bar(P(t, s, i % 2), P(q, s, 1 - i % 2), 0.03, YELLOW, 0, 3); K.bar(P(t, -1, 1), P(t, 1, 1), 0.03, YELLOW, 0, 3); }
  for (let k = 0; k < 7; k++) K.box(-1.2 + k * 0.4, 1.05, -4.32, 0.2, 0.42, 0.02, k % 2 ? BLACK : YELLOW); K.box(0, 0.78, -4.36, 2.9, 0.2, 0.14, BLACK).box(0, 0.62, 0, 2.3, 0.3, 8.2, BLACK); for (const s of [-1, 1]) { for (const v of [-1.5, -0.2, 1.3]) K.box(s * 1.443, 1.1, v, 0.02, 0.66, 0.035, BLACK).box(s * 1.443, 1.44, v + 0.5, 0.02, 0.05, 0.2, STEEL, BARE); for (const v of [2.0, 3.2]) K.box(s * 1.33, 2.15, v, 0.03, 0.7, 0.85, DARK); K.box(s * 1.1, 1.55, -4.33, 0.24, 0.18, 0.04, [0.8, 0.76, 0.6], LIT); for (const v of [-2.8, 0.1, 2.9]) K.box(s * 1.36, 1.5, v, 0.34, 0.06, 1.6, BLACK); } K.box(-0.75, 3.6, -3.1, 0.3, 0.16, 0.3, ORANGE, LIT, 0.8);
  K.box(0, 3.1, 2.4, 1.6, 1.3, 1.6, DARK, 0, 0.8); K.bar([0, 6.6, -7.8], [0, 3.0, -7.8], 0.02, DARK, 0, 3).box(0, 2.3, -7.8, 0.4, 0.7, 0.3, ORANGE); K.bar([0, 4.4, 2.6], [0, 7.0, -7.4], 0.02, DARK, 0, 3);
}
function cart(K, x, z, a) {          // one that starts engines: a yellow box, louvres, a hose lying on the deck
  K.at(x, z, a, Y); K.box(0, 0.35, 0, 1.4, 1.05, 2.3, YELLOW, 1, 0.97).box(0, 1.4, -0.5, 1.0, 0.16, 0.9, DARK).box(0, 0.3, -1.4, 0.1, 0.1, 0.7, DARK); for (let k = 0; k < 5; k++) for (const s of [-1, 1]) K.box(s * 0.7, 0.55 + k * 0.15, 0.2, 0.03, 0.06, 1.3, BLACK); for (const [u, v] of [[-0.6, -0.7], [0.6, -0.7], [-0.6, 0.7], [0.6, 0.7]]) K.wheel(u, 0.28, v, 0.28, 0.2);
  let p = [0.7, 0.5, 0.8]; for (let k = 1; k < 9; k++) { const q = [0.7 + k * 0.45, Math.max(0.09, 0.5 - k * 0.28), 0.8 + 0.6 * Math.sin(k * 0.9)]; K.bar(p, q, 0.085, k % 2 ? [0.42, 0.2, 0.02] : [0.36, 0.17, 0.02], 0, 5); p = q; }
}
function trolley(K, x, z, a, i) {          // two or three weapons on a low yellow frame
  K.at(x, z, a, Y); K.box(0, 0.26, 0, 0.9, 0.1, 2.6, YELLOW).box(0, 0.36, -0.8, 1.0, 0.12, 0.16, DARK).box(0, 0.36, 0.8, 1.0, 0.12, 0.16, DARK).bar([0, 0.32, -1.3], [0, 0.75, -2.1], 0.03, YELLOW, 0, 4).bar([-0.25, 0.75, -2.1], [0.25, 0.75, -2.1], 0.03, YELLOW, 0, 4); for (const [u, v] of [[-0.5, -0.9], [0.5, -0.9], [-0.5, 0.9], [0.5, 0.9]]) K.wheel(u, 0.2, v, 0.2, 0.12);
  const fat = i % 2, C = fat ? OLIVE : WHITE, r = fat ? 0.2 : 0.11, y = 0.48 + r; for (const s of fat ? [-0.26, 0.26] : [-0.32, 0, 0.32]) { K.turn(s, y, 0, fat ? [[0.02, -1.35], [0.12, -1.15], [r, -0.7], [r, 0.7], [0.1, 1.3]] : [[0.01, -1.75], [0.07, -1.55], [r, -1.3], [r, 1.6], [0.02, 1.62]], C, GLOSS, 7, 2); K.turn(s, y, 0, [[r + 0.004, -0.62], [r + 0.004, -0.54]], YELLOW, 0, 7, 2); for (const q of fat ? [1.15] : [-0.5, 1.4]) { K.box(s, y - 0.24, q, 0.02, 0.48, 0.3, C, GLOSS); K.box(s, y - 0.01, q, 0.48, 0.02, 0.3, C, GLOSS); } }
}

// ---------------------------------------------------------------- everything, in steps
// Gulls astern (FIT_VERT flies them): a body and two bent wings, eight faces each; 8 m of height apart from 3,000 up, so that the shader can tell them one from another
export const GULLS = 13;
function gulls(K) {
  const W = [0.62, 0.62, 0.6], G = [0.2, 0.215, 0.23], B = [0.03, 0.03, 0.035]; for (let i = 0; i < GULLS; i++) {
    K.at(0, 0, 0, 3000 + i * 8); K.face([[0, 0.09, 0], [-0.07, 0, -0.05], [0, 0.02, -0.42]], W).face([[0, 0.09, 0], [0, 0.02, -0.42], [0.07, 0, -0.05]], W).face([[0, 0.09, 0], [0.09, 0.02, 0.42], [-0.09, 0.02, 0.42]], W);
    for (const s of [-1, 1]) { const f = P => K.face(s > 0 ? P : P.slice().reverse(), i % 3 ? G : W); f([[0, 0.06, -0.17], [0, 0.06, 0.12], [s * 0.42, 0.06, 0.04], [s * 0.42, 0.06, -0.22]]); f([[s * 0.42, 0.06, -0.22], [s * 0.42, 0.06, 0.04], [s * 0.72, 0.06, 0.06], [s * 0.72, 0.06, -0.12]]); K.face(s > 0 ? [[s * 0.72, 0.06, -0.12], [s * 0.72, 0.06, 0.06], [s * 0.88, 0.06, 0.08]] : [[s * 0.88, 0.06, 0.08], [s * 0.72, 0.06, 0.06], [s * 0.72, 0.06, -0.12]], B); }
  }
}
export function* deckSteps(ids = KINDS) {
  for (const id of ids) wantShape(id);          // (their scripts, by the time the squadron's turn comes: src/aircraft/shapes.js)
  const K = new Kit();
  // ---- along the edge: a coaming, the walkway below it on brackets with its rail, nets, rafts, hose reels
  const near = (z, s) => Math.abs((s > 0 ? starAt(z + 1.2) : portAt(z + 1.2)) - (s > 0 ? starAt(z - 1.2) : portAt(z - 1.2))) < 1.2;
  for (const s of [-1, 1]) {
    // (the rails run on over as many posts as stand in one line, four at the most: a quarter of the faces)
    let n = 0, run = null; const lay = () => { if (run) { K.at(); for (const h of [0.5, 0.98]) K.bar([run[0], Y - 1.12 + h, run[1]], [run[2], Y - 1.12 + h, run[3]], 0.022, PALE, 0, 3); } run = null; };
    for (let z = -140; z < 147; z += 3.2) {
      const e = q => (s > 0 ? starAt(q) : portAt(q)), z1 = z + 3.2, a = e(z), b = e(z1); K.at(); if (!near(z + 1.6, s)) { n = 0; lay(); continue; }
      const ball = s < 0 && z > 12 && z < 28, lso = s < 0 && z > 88 && z < 100, y = Y - 1.12, w = 1.25; n++;
      const quad = (p, q, r, t, c, k) => K.face(s > 0 ? [p, q, r, t] : [t, r, q, p], c, k);
      quad([a, Y + 0.10, z], [a, Y - 0.12, z], [b, Y - 0.12, z1], [b, Y + 0.10, z1], LEAD, 0); quad([a - s * 0.16, Y + 0.10, z], [a, Y + 0.10, z], [b, Y + 0.10, z1], [b - s * 0.16, Y + 0.10, z1], [0.17, 0.18, 0.185], 0); quad([b - s * 0.16, Y + 0.10, z1], [b - s * 0.16, Y, z1], [a - s * 0.16, Y, z], [a - s * 0.16, Y + 0.10, z], LEAD, 0);
      if (ball || lso) { lay(); continue; }
      { const p = a + s * w, q = b + s * w; if (run && run[4] < 4 && Math.abs((run[2] - run[0]) / (run[3] - run[1]) - (q - p) / 3.2) < 0.004) { run[2] = q; run[3] = z1; run[4]++; } else { lay(); run = [p, z, q, z1, 1]; } }
      // the walkway: a grating, a kerb, posts and two rails
      quad([a, y + 0.02, z], [a + s * w, y + 0.02, z], [b + s * w, y + 0.02, z1], [b, y + 0.02, z1], [0.07, 0.073, 0.076], 0); quad([a + s * w, y + 0.14, z], [a + s * w, y - 0.1, z], [b + s * w, y - 0.1, z1], [b + s * w, y + 0.14, z1], GREY, 0); K.bar([a + s * w, y, z], [a + s * w, y + 0.98, z], 0.028, PALE, 0, 3);
      K.bar([a, y - 1.0, z], [a + s * w * 0.9, y - 0.08, z], 0.05, LEAD, 0, 3);
      if (n % 10 < 8) { const o = 1.55; quad([a + s * w, y - 0.12, z + 0.06], [a + s * (w + o), y + 0.26, z + 0.06], [b + s * (w + o), y + 0.26, z1 - 0.06], [b + s * w, y - 0.12, z1 - 0.06], [0.2, 0.2, 0.19], NET); for (const [q, x] of [[z + 0.06, a], [z1 - 0.06, b]]) K.bar([x + s * w, y - 0.12, q], [x + s * (w + o), y + 0.26, q], 0.028, PALE, 0, 3); K.bar([a + s * (w + o), y + 0.26, z + 0.06], [b + s * (w + o), y + 0.26, z1 - 0.06], 0.028, PALE, 0, 3); }
      else for (const q of [0.85, 2.35]) { const x = a + (b - a) * q / 3.2 + s * (w + 0.55); K.turn(x, y - 0.32, z + q, [[0.05, -0.56], [0.36, -0.53], [0.40, 0], [0.36, 0.53], [0.05, 0.56]], [0.5, 0.5, 0.47], GLOSS, 8, 2); K.bar([x - s * 0.5, y - 0.72, z + q - 0.3], [x + s * 0.35, y - 0.72, z + q - 0.3], 0.03, LEAD, 0, 3).bar([x - s * 0.5, y - 0.72, z + q + 0.3], [x + s * 0.35, y - 0.72, z + q + 0.3], 0.03, LEAD, 0, 3); }
      if (n % 9 === 4) { K.at(); K.turn(a + s * 0.32, y + 0.55, z + 1.2, [[0.05, -0.16], [0.42, -0.14], [0.26, -0.1], [0.26, 0.1], [0.42, 0.14], [0.05, 0.16]], RED, GLOSS, 9, 2); K.box(a + s * 0.3, y + 0.03, z + 2.0, 0.34, 0.9, 0.3, RED, GLOSS); }
      if (n % 5 === 2) { K.box(a - s * 0.45, Y, z + 0.4, 0.3, 0.11, 0.3, YELLOW).turn(a - s * 0.45, Y + 0.11, z + 0.4, [[0.1, 0], [0.08, 0.08], [0, 0.11]], [0.35, 0.55, 1.0], LIT, 6); }
      if (n % 8 === 7) yield;
    }
    lay(); yield;
  }
  // tall whips that fold down to lie out over the water while aircraft fly
  for (const [z, s] of [[-96, 1], [-60, 1], [-52, 1], [110, 1], [134, 1], [-90, -1], [-122, -1], [112, -1]]) { const x = s > 0 ? starAt(z) : portAt(z); K.at(); K.box(x + s * 1.7, Y - 1.4, z, 0.7, 0.7, 0.7, PALE); K.bar([x + s * 1.8, Y - 0.8, z], [x + s * 11.5, Y + 1.9, z], 0.07, WHITE, 0, 5, 0.018); }
  // the anchors, drawn up into their pipes either side of the stem: a bolster round the hole, the shank in it, the crown and two flukes against the plating
  for (const s of [-1, 1]) {
    const z = -131, y = 11.6, x = sideAt(z, y, s), e = 0.4, from = K.pos.length; K.at(); K.turn(0, 0, 0, [[0.98, -0.6], [0.98, 0.10], [0.86, 0.26], [0.62, 0.26], [0.5, 0.06], [0.46, -0.4]], GREY, 0, 14, 2); K.turn(0, 0, -0.05, [[0.5, 0], [0, 0.01]], BLACK, 0, 10, 2);
    const IRON = [0.075, 0.062, 0.055]; K.bar([0, 0.1, -0.1], [0, -2.3, 0.42], 0.17, IRON, 0, 6).box(0, -2.75, 0.36, 1.7, 0.5, 0.55, IRON, 0, 0.8); for (const q of [-1, 1]) K.box(q * 0.62, -2.4, 0.42, 0.5, 1.75, 0.26, IRON, 0, 0.32); K.bar([-0.3, -2.45, 0.66], [0.3, -2.45, 0.66], 0.1, IRON, 0, 5);
    // (laid against the flare there: out of the plates, and up along them)
    const unit = v => { const l = Math.hypot(...v); return v.map(k => k / l); }, turn = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const V0 = [s * (sideAt(z, y + e, s) - x), e, 0], L0 = [s * (sideAt(z + e, y, s) - x), 0, e], N = unit(turn(V0, L0).map(k => k * s)), V = unit(V0), A = turn(V, N);
    for (const P of [K.pos, K.nor]) for (let i = from; i < P.length; i += 3) { const [a, b, c] = [P[i], P[i + 1], P[i + 2]], at = P === K.pos ? [s * x, y, z] : [0, 0, 0]; for (let j = 0; j < 3; j++) P[i + j] = at[j] + A[j] * a + V[j] * b + N[j] * c; }
  }
  { // across the front of the bow, under the edge of the deck: a narrow walk with its rail and brackets, nets leaning out at both corners, lockers, and the end of the catapult's trough
    K.at(); const z = -150.05, y = Y - 1.62, x0 = -12.4, x1 = 13.9, n = 11; K.box((x0 + x1) / 2, y - 0.10, z - 0.55, x1 - x0, 0.10, 1.05, LEAD);
    K.rail(Array.from({ length: n + 1 }, (_, i) => [x0 + (x1 - x0) * i / n, y, z - 1.03]), 1.02); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; K.bar([x, y - 0.1, z - 0.95], [x, y - 1.0, z + 0.35], 0.055, LEAD, 0, 4); }
    for (const [x, w, h, c] of [[-9.6, 0.9, 0.7, PALE], [-3.4, 0.6, 1.0, LEAD], [1.6, 1.3, 0.55, PALE], [4.9, 0.5, 0.8, RED], [12.2, 0.8, 0.9, LEAD]]) K.box(x, y, z - 0.24, w, h, 0.42, c, 0, 0.96);
    K.box(DECK.cat.x, Y - 1.02, z - 0.06, 2.3, 0.86, 0.16, STEEL, BARE).box(DECK.cat.x, Y - 0.90, z - 0.16, 1.7, 0.62, 0.04, BLACK); for (const q of [-1, 1]) K.bar([DECK.cat.x + q * 0.98, Y - 0.98, z - 0.2], [DECK.cat.x + q * 0.98, Y - 0.2, z - 0.2], 0.05, YELLOW, 0, 4);
    for (const [a, b, o] of [[-13, -9.2, -1.5], [14.5, 10.6, 1.5]]) { const P = [[a, Y - 0.25, z - 0.1], [b, Y - 0.25, z - 0.1], [b, Y - 0.02, z - 1.7], [a + o * 0.5, Y - 0.02, z - 1.7]]; K.face(o < 0 ? P : P.slice().reverse(), DARK, NET); for (let i = 0; i < 4; i++) K.bar(P[i], P[(i + 1) % 4], 0.04, PALE, 0, 4); }
  }
  // the guns that guard it: a white dome over six barrels, on the platforms at the four corners
  for (const [z, s, d] of [[-88, 1, 1.6], [-92, -1, 1.6], [124, 1, 1.6], [126, -1, 1.8]]) {
    const x = (s > 0 ? starAt(z) : portAt(z)) + s * (d + 0.4); K.at(x, z, s > 0 ? -0.9 : 0.9, Y - 3.2); K.turn(0, 0, 0, [[1.7, 0], [1.7, 0.2], [1.1, 0.3], [1.0, 1.2]], PALE, 0, 14).box(0, 1.1, 0.1, 1.9, 1.4, 1.9, WHITE, GLOSS, 0.86).turn(0, 2.4, 0.1, [[0.72, 0], [0.74, 0.8], [0.66, 1.25], [0.4, 1.6], [0, 1.72]], WHITE, GLOSS, 14); for (let k = 0; k < 6; k++) { const t = k * 1.047; K.bar([Math.cos(t) * 0.11, 1.75 + Math.sin(t) * 0.11, -0.7], [Math.cos(t) * 0.11, 1.75 + Math.sin(t) * 0.11, -2.9], 0.035, DARK, BARE, 5); } K.turn(0, 1.75, -1.9, [[0.19, -0.06], [0.19, 0.06]], DARK, BARE, 8, 2).box(0, 1.45, -0.7, 0.7, 0.6, 0.7, LEAD);
    K.at(x, z, 0, Y - 3.18); K.rail([[-3.1, 0, -3.9], [3.1 * s * s, 0, -3.9], [3.1, 0, 0], [3.1, 0, 3.9], [-3.1, 0, 3.9]].map(p => [p[0] * s, p[1], p[2]]), 1.05);
  }
  yield;
  // ---- the wires: a sheave let into the deck at each end, bows of spring steel that hold them up off it; the shuttle
  const cos = Math.cos(DECK.angle), sin = Math.sin(DECK.angle);
  for (const z of DECK.wires) for (const s of [-1, 1]) {
    const h = DECK.half + 3; K.at(runX(z) + s * h * cos, z - s * h * sin, DECK.angle, Y); K.box(s * 0.75, 0, 0, 1.9, 0.13, 1.15, [0.12, 0.125, 0.13], GLOSS, 0.80, [0.085, 0.086, 0.088]).turn(s * 0.15, 0.13, 0, [[0.34, 0], [0.34, 0.03], [0.2, 0.05], [0, 0.05]], [0.13, 0.125, 0.12], BARE, 12); for (const q of [-0.40, 0.40]) K.box(s * 0.78, 0.13, q, 1.4, 0.012, 0.055, [0.30, 0.20, 0.035], GLOSS); K.box(-s * 0.17, 0.02, 0, 0.12, 0.10, 0.36, BLACK); for (const q of [-0.24, 0.24]) K.turn(-s * 0.27, 0.01, q, [[0.055, 0], [0.055, 0.14], [0, 0.15]], [0.2, 0.19, 0.18], BARE, 7);          // (its lid, greased and driven over; the hole the wire runs out of, between two rollers)
    for (const d of [2.6, 6.4, 10.4, 14.6]) { let p = null; for (let k = 0; k <= 5; k++) { const t = k / 5 * 2 - 1, q = [-s * d, 0.135 * (1 - t * t) + 0.004, t * 0.62]; if (p) K.face([[p[0] - 0.05, p[1], p[2]], [p[0] + 0.05, p[1], p[2]], [q[0] + 0.05, q[1], q[2]], [q[0] - 0.05, q[1], q[2]]].reverse(), [0.115, 0.108, 0.10], BARE); p = q; } }
  }
  K.at(DECK.cat.x, DECK.cat.z - 5.3, 0, Y); K.box(0, 0.02, 0, 0.30, 0.11, 0.9, [0.13, 0.125, 0.115], SHUTTLE, 0.8).box(0, 0.12, -0.2, 0.14, 0.1, 0.24, [0.16, 0.15, 0.14], SHUTTLE, 0.8);
  // the shooter's glass box and the panels of the catapult, the hoses that cool the shield
  K.at(); K.box(-0.2, Y, -70, 2.4, 0.06, 2.4, LEAD).box(-0.2, Y + 0.06, -70, 2.1, 0.55, 2.1, PALE, 0, 0.9).box(-0.2, Y + 0.6, -70, 1.9, 0.34, 1.9, PANE, GLASS, 0.86, LEAD);
  // where the landing officers stand: a platform off the port side by the wires, a screen against the wind, a console, a net under them
  { const x = portAt(94), y = Y - 0.35; K.box(x - 2.6, y - 0.2, 94, 5.4, 0.2, 8, LEAD, 0, 1, [0.055, 0.057, 0.06]); K.rail([[x - 0.2, y, 98], [x - 5.2, y, 98], [x - 5.2, y, 94], [x - 5.2, y, 90]], 1.05); for (let k = 0; k < 4; k++) { K.box(x - 0.9 - k * 1.25, y, 89.95, 1.16, 1.0, 0.05, GREY).box(x - 0.9 - k * 1.25, y + 1.0, 89.95, 1.16, 0.95, 0.05, [0.075, 0.10, 0.11], GLASS); K.bar([x - 0.3 - k * 1.25, y, 89.95], [x - 0.3 - k * 1.25, y + 2.0, 89.95], 0.04, PALE, 0, 4); } K.bar([x - 0.3, y + 1.97, 89.95], [x - 5.2, y + 1.97, 89.95], 0.035, PALE, 0, 4); K.box(x - 1.2, y, 90.6, 1.4, 1.05, 0.5, GREY, 0, 0.9).box(x - 1.2, y + 1.05, 90.6, 1.1, 0.3, 0.1, [0.1, 0.5, 0.3], LIT); K.face([[x - 5.3, y - 0.3, 90], [x - 7.6, y + 0.1, 90], [x - 7.6, y + 0.1, 98], [x - 5.3, y - 0.3, 98]].reverse(), [0.2, 0.2, 0.19], NET); }
  // the ball's box, closer: lenses in a column, arms with green lamps, two that wave him off
  { const B = DECK.ball; K.at(B.x, B.z, 0, Y); K.box(0, 0.3, 0, 0.9, 0.5, 0.9, LEAD).box(0, 0.8, 0, 1.0, 3.0, 0.8, GREY, 0, 0.96); for (let k = 0; k < 5; k++) K.box(0, 1.2 + k * 0.5, 0.41, 0.62, 0.4, 0.06, k ? [0.3, 0.2, 0.06] : [0.35, 0.04, 0.03], GLASS); for (const s of [-1, 1]) { K.box(s * 2.1, 2.2, 0, 3.2, 0.28, 0.3, LEAD); for (let k = 0; k < 5; k++) K.turn(s * (0.9 + k * 0.6), 2.34, 0.16, [[0.14, 0], [0.14, 0.1], [0, 0.12]], [0.05, 0.3, 0.14], GLOSS, 8, 2); for (let k = 0; k < 4; k++) K.turn(s * 0.72, 1.3 + k * 0.6, 0.3, [[0.13, 0], [0.13, 0.1], [0, 0.12]], [0.3, 0.03, 0.02], GLOSS, 8, 2); } K.at(); K.rail([[B.x - 3.8, Y, B.z - 2.4], [B.x + 3.6, Y, B.z - 2.4]], 1.05); }
  yield;
  // ---- the island, from close to: its inner side is at x = 21.7 and leans in a little as it rises
  { const X = y => 21.7 + (y - 19) * 0.023; K.at();
    const side = (y, z, h, l, d, col, kind = 0) => K.box(X(y) - d / 2 + 0.02, y, z, d, h, l, col, kind);
    for (const [z, open] of [[9, 0], [17.5, 1], [27, 0], [36.5, 0], [46.5, 0]]) { side(19.3, z, 2.05, 1.15, 0.1, LEAD); side(19.42, z, 1.8, 0.9, 0.16, open ? WARM.map(c => c * 0.5) : GREY, open ? LIT : 0); if (open) K.box(X(20) - 0.55, 19.42, z + 0.95, 0.95, 1.8, 0.1, GREY); else { side(20.25, z, 0.1, 0.5, 0.24, STEEL, BARE); } K.box(X(19) - 0.5, 21.7, z, 0.26, 0.2, 0.4, [1, 0.72, 0.4], LIT); }
    for (const [z, y0, y1] of [[13, 19.2, 30.5], [40.5, 19.2, 25.5]]) { for (const q of [-0.22, 0.22]) K.bar([X(y0) - 0.2, y0, z + q], [X(y1) - 0.2, y1, z + q], 0.03, PALE, 0, 4); for (let y = y0 + 0.2; y < y1; y += 0.34) K.bar([X(y) - 0.2, y, z - 0.22], [X(y) - 0.2, y, z + 0.22], 0.018, PALE, 0, 3); }
    // pipes and trunking run up and along it, boxes, vents, fire stations, hoses, life rings
    for (const [z, r] of [[6.2, 0.11], [6.6, 0.07], [22.6, 0.14], [23.1, 0.08], [31.6, 0.1], [44, 0.12]]) K.bar([X(19) - 0.12, 19.1, z], [X(25) - 0.12, 25.5, z], r, GREY, 0, 6); for (const y of [22.75, 22.98, 24.95]) K.bar([X(y) - 0.1, y, 5], [X(y) - 0.1, y, 49], 0.048, GREY, 0, 4); side(24.45, 27, 0.26, 43, 0.3, PALE);
    for (const z of [11, 20.5, 29.5, 34, 39, 48.5]) { side(20.2, z, 0.8, 0.6, 0.28, z % 2 ? RED : PALE); side(21.3, z + 0.9, 0.5, 0.8, 0.2, LEAD); } for (const z of [15.2, 33]) for (let k = 0; k < 5; k++) side(22.0 + k * 0.16, z, 0.07, 1.3, 0.16, LEAD); for (const z of [24.6, 42.5]) K.turn(X(21) - 0.12, 21, z, [[0.3, -0.05], [0.42, -0.05], [0.42, 0.05], [0.3, 0.05]], ORANGE, 0, 10, 2);
    { // a warning in letters nearly a metre high over the doors: read from the port side, so it runs aft
      // each letter as strokes on a field four wide and six high, from its top left corner
      const S = { J: [[3, 0, 3, 5, 2, 6, 1, 6, 0, 5]], E: [[4, 0, 0, 0, 0, 6, 4, 6], [0.6, 3, 3.2, 3]], T: [[0, 0, 4, 0], [2, 0.7, 2, 6]], B: [[0, 0, 0, 6, 3, 6, 4, 5, 4, 4, 3, 3, 0.6, 3], [0.6, 0, 3, 0, 4, 1, 4, 2, 3, 3]], L: [[0, 0, 0, 6, 4, 6]], A: [[0, 6, 0, 1.5, 1.5, 0, 2.5, 0, 4, 1.5, 4, 6], [0.6, 3.7, 3.4, 3.7]], S: [[4, 1, 3, 0, 1, 0, 0, 1, 0, 2, 1, 3, 3, 3, 4, 4, 4, 5, 3, 6, 1, 6, 0, 5]], K: [[0, 0, 0, 6], [4, 0, 0.7, 3, 4, 6]], P: [[0, 6, 0, 0, 3, 0, 4, 1, 4, 2.3, 3, 3.3, 0.6, 3.3]], C: [[4, 1, 3, 0, 1, 0, 0, 1, 0, 5, 1, 6, 3, 6, 4, 5]], R: [[0, 6, 0, 0, 3, 0, 4, 1, 4, 2.3, 3, 3.3, 0.6, 3.3], [2, 3.5, 4, 6]] }, W = 0.145, H = 0.135, half = 0.058;
      for (const [word, from] of [['JET', 14.0], ['BLAST', 17.2], ['KEEP', 23.6], ['CLEAR', 27.7]]) [...word].forEach((ch, n) => { for (const P of S[ch]) for (let i = 0; i + 3 < P.length; i += 2) { const z0 = from + n * 0.8 + P[i] * W, y0 = 24.05 - P[i + 1] * H, z1 = from + n * 0.8 + P[i + 2] * W, y1 = 24.05 - P[i + 3] * H, l = Math.hypot(z1 - z0, y1 - y0), u = (z1 - z0) / l * half, v = (y1 - y0) / l * half, at = (z, y) => [X(y) - 0.035, y, z]; K.face([at(z0 - u + v, y0 - v - u), at(z1 + u + v, y1 + v - u), at(z1 + u - v, y1 + v + u), at(z0 - u - v, y0 - v + u)], [0.46, 0.46, 0.43], 0); } }); }
    // floodlights on brackets, looking down on the deck; walkways and rails round every level
    for (const z of [6, 19, 32, 45]) { K.box(21.1, 25.6, z, 1.5, 0.1, 0.12, PALE).box(20.6, 25.2, z, 0.5, 0.4, 0.9, DARK, 0, 0.8); K.face([[20.32, 25.18, z + 0.4], [20.32, 25.18, z - 0.4], [20.86, 25.16, z - 0.4], [20.86, 25.16, z + 0.4]].reverse(), [1, 0.76, 0.42], LIT); }
    const ring = (x0, x1, z0, z1, y, step = 1.9) => { const p = []; for (let z = z1; z > z0; z -= step) p.push([x0, y, z]); p.push([x0, y, z0]); for (let x = x0 + step; x < x1; x += step) p.push([x, y, z0]); p.push([x1, y, z0]); K.rail(p); };
    ring(21.8, 31.5, 4.2, 6, 25.6); K.box(21.6, 30.5, 21.5, 1.3, 0.1, 31, LEAD); ring(21.0, 31.2, 6.0, 25, 30.6); K.box(21.3, 31.6, 15, 1.5, 0.1, 17.5, LEAD); ring(20.6, 31, 6.0, 23.6, 31.7); ring(23.2, 30.2, 11.6, 22.4, 35.8); ring(24.6, 28.8, 12.7, 18.6, 40.4);
    yield;
    // the bridge: panes in thick frames, leaning out at the top, a sill, a visor over them, wipers; dark by day, dim green at night
    const pane = (a, b, y0, y1) => { const [ax, az] = a, [bx, bz] = b, l = Math.hypot(bx - ax, bz - az), nx = (bz - az) / l, nz = -(bx - ax) / l, P = (t, h, d, o) => [ax + (bx - ax) * t + nx * d * o, h, az + (bz - az) * t + nz * d * o]; const lean_ = h => 0.08 + (h - y0) * 0.09; K.face([P(0.07, y0, lean_(y0), 1), P(0.93, y0, lean_(y0), 1), P(0.93, y1, lean_(y1), 1), P(0.07, y1, lean_(y1), 1)].reverse(), PANE, GLASS); K.bar(P(0, y0 - 0.1, 0.1, 1), P(0, y1 + 0.1, 0.24, 1), 0.07, GREY, 0, 4); K.bar(P(0.2, y0, 0.14, 1), P(0.55, y1 - 0.25, 0.24, 1), 0.012, BLACK, 0, 3); };
    const row = (x0, z0, x1, z1, n, y0, y1) => { for (let i = 0; i < n; i++) { const t = i / n, q = (i + 1) / n; pane([x0 + (x1 - x0) * t, z0 + (z1 - z0) * t], [x0 + (x1 - x0) * q, z0 + (z1 - z0) * q], y0, y1); } K.bar([x0 + (z1 > z0 ? -0.2 : 0), y1 + 0.16, z0], [x1 + (z1 > z0 ? -0.2 : 0), y1 + 0.16, z1], 0.13, PALE, 0, 4); };
    row(21.55, 22.6, 21.55, 7.0, 10, 33.2, 34.7); row(21.7, 6.75, 30.8, 6.75, 7, 33.2, 34.7); row(23.15, 21.6, 23.15, 12.0, 6, 37.8, 39.1); row(18.75, 33.2, 18.75, 25.8, 5, 31.9, 33.4); row(19.0, 25.35, 24.0, 25.35, 4, 31.9, 33.4);
    // flat radar faces, eight-sided; a satellite dome, small dishes, a lattice of yards on the mast with its halyards and signal flags
    for (const [x, y, z, a] of [[22.0, 28.2, 21.5, Math.PI / 2], [26.7, 28.4, 5.75, 0], [31.4, 28.2, 21.5, -Math.PI / 2]]) { K.at(x, z, a, y); const P = r => Array.from({ length: 8 }, (_, i) => [r * Math.cos(i * 0.785 + 0.393), r * Math.sin(i * 0.785 + 0.393), 0]); const o = P(1.9), c = P(1.65); for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; K.face([[...o[j].slice(0, 2), 0.1], [...o[i].slice(0, 2), 0.1], [...o[i].slice(0, 2), -0.12], [...o[j].slice(0, 2), -0.12]].reverse(), LEAD); } K.face(o.map(p => [p[0], p[1], -0.12]).reverse(), LEAD).face(c.map(p => [p[0], p[1], -0.15]).reverse(), [0.38, 0.39, 0.38], 0); }
    K.at(); for (const [y, w] of [[48, 4.2], [52.5, 5.4], [57, 3.2]]) { const z = 17.5 + (y - 43) * 0.18; K.bar([26.7 - w, y, z], [26.7 + w, y, z], 0.09, LEAD, 0, 5); for (const s of [-1, 1]) { K.bar([26.7, y - 1.6, z - 0.28], [26.7 + s * w * 0.8, y, z], 0.05, LEAD, 0, 4); for (const q of [0.45, 0.75, 1]) K.bar([26.7 + s * w * q, y, z], [26.7 + s * w * q, y + (q === 1 ? 2.2 : 1.1), z], 0.04, WHITE, 0, 4, 0.015); } K.box(26.7, y + 0.1, z - 1.0, 0.8, 0.5, 0.8, PALE); K.bar([25.9, y + 0.7, z - 1.0], [27.5, y + 0.7, z - 1.0], 0.12, WHITE, 0, 6, 0.12, true); }
    const signals = [[RED, WHITE], [[0.03, 0.08, 0.36], WHITE], [YELLOW, BLACK], [[0.03, 0.08, 0.36], YELLOW], [RED, YELLOW], [WHITE, RED]]; const zy = 17.5 + 9.5 * 0.18; K.bar([21.6, 52.4, zy], [21.6, 36, zy + 1.5], 0.012, DARK, 0, 3);
    signals.forEach(([a, b], i) => { const y = 50.4 - i * 1.75, z = zy + 0.15 * i, h = 1.35, w = 1.7; for (let k = 0; k < 5; k++) { const c = i % 2 ? (k < 2 ? a : b) : null; for (let j = 0; j < 2; j++) { const col = c ?? (j ? a : b), q0 = k / 5, q1 = (k + 1) / 5, y0 = y + j * h / 2, y1 = y0 + h / 2; const o = [[q0, y0], [q1, y0], [q1, y1], [q0, y1]].map(([q, v]) => K.corner([21.6, v, z + q * w], [-1, 0, 0], col, CLOTH + 90 * q)); K.idx.push(o[0], o[1], o[2], o[0], o[2], o[3]); const r = [[q0, y0], [q1, y0], [q1, y1], [q0, y1]].map(([q, v]) => K.corner([21.6, v, z + q * w], [1, 0, 0], col, CLOTH + 90 * q)); K.idx.push(r[0], r[2], r[1], r[0], r[3], r[2]); } } });
    { // her own flag, amber over dark blue with a white bar, on a gaff abaft the mast
      const x = 26.7, y = 53.4, z = 21.2, h = 3.2, w = 5.2; K.bar([x, 52, 19.4], [x, 57.6, 21.4], 0.05, WHITE, 0, 4); for (let k = 0; k < 8; k++) for (let j = 0; j < 3; j++) { const col = j === 2 ? [0.62, 0.30, 0.02] : j ? WHITE : [0.02, 0.045, 0.16], q0 = k / 8, q1 = (k + 1) / 8, H = [0, 0.44, 0.56, 1], y0 = y + H[j] * h, y1 = y + H[j + 1] * h; for (const s of [-1, 1]) { const o = [[q0, y0], [q1, y0], [q1, y1], [q0, y1]].map(([q, v]) => K.corner([x, v, z + q * w], [s, 0, 0], col, CLOTH + 100 * q)); if (s < 0) K.idx.push(o[0], o[1], o[2], o[0], o[2], o[3]); else K.idx.push(o[0], o[2], o[1], o[0], o[3], o[2]); } } }
  }
  yield;
  // ---- what is parked, and what goes about
  [[17.6, -26, 2.7], [18.9, 8, 0.1], [17.9, 62.5, 1.2], [-31.5, 47, 2.4], [24.6, 131, 0.5]].forEach(([x, z, a], i) => tug(K, x, z, a, i)); crane(K, 26.5, 55.6, Math.PI / 2 + 0.03); yield;
  for (const [x, z, a] of [[18.3, -42.5, 0.4], [18.9, 107.8, 2.6], [19.6, 2.4, 0.1]]) cart(K, x, z, a);
  [[19.6, 13, 0.02], [19.5, 17, 0.06], [19.7, 21, -0.05], [19.6, 25.4, 0], [19.8, 38, 0.1], [19.6, 42, 0], [17.9, -12, 1.2], [23.2, 126, 0.3], [-30.8, 41.5, 0.7]].forEach(([x, z, a], i) => trolley(K, x, z, a, i));
  for (const [k, u] of [[0, 0], [1, 0.03], [2, -0.02], [4, 0.05], [5, 0], [8, 0.1]]) { K.at(21.15 - Math.abs(u), 28.6 + k * 0.44 + u, u * 3, Y); K.turn(0, 0, 0, [[0.14, 0], [0.14, 1.0], [0.05, 1.18], [0.05, 1.3], [0, 1.3]], RED, GLOSS, 7); }          // fire bottles in a row at the island's foot
  { // the deck's fire engine
    K.at(18.6, 50.5, 0.12, Y); K.box(0, 0.4, 0, 1.9, 0.9, 4.4, WHITE, GLOSS, 0.98).box(0, 1.3, 0.8, 1.7, 0.6, 2.4, RED, GLOSS, 0.95).box(0, 1.3, -1.2, 1.4, 0.2, 1.1, DARK); for (const [u, v] of [[-0.9, -1.4], [0.9, -1.4], [-0.9, 1.4], [0.9, 1.4]]) K.wheel(u, 0.42, v, 0.42, 0.3); K.bar([0, 1.9, 0.2], [0, 2.3, -1.6], 0.07, STEEL, BARE, 6);
    K.box(0, 0.36, -2.27, 1.94, 0.2, 0.14, BLACK).box(0, 0.36, 2.27, 1.94, 0.2, 0.14, BLACK).box(0, 0.86, -2.215, 1.0, 0.26, 0.03, DARK).box(0, 0.98, 0, 1.915, 0.1, 4.36, RED, GLOSS).box(0, 1.5, -0.75, 1.2, 0.5, 0.14, BLACK, 0, 0.9).box(-0.3, 1.5, -1.62, 0.5, 0.26, 0.05, PANE, GLASS).box(0.55, 1.9, 1.7, 0.2, 0.13, 0.2, ORANGE, LIT, 0.8).turn(-0.35, 2.1, 1.0, [[0.05, -0.3], [0.3, -0.3], [0.2, -0.26], [0.2, 0.26], [0.3, 0.3], [0.05, 0.3]], DARK, 0, 9, 2); for (const q of [-0.7, 0.7]) K.box(q, 0.9, -2.21, 0.2, 0.17, 0.04, [0.8, 0.76, 0.6], LIT);
    for (const q of [-1, 1]) for (const v of [-0.1, 0.72, 1.55]) K.box(q * 0.838, 1.36, v, 0.02, 0.44, 0.7, [0.3, 0.028, 0.02], GLOSS).box(q * 0.85, 1.58, v + 0.24, 0.02, 0.05, 0.14, STEEL, BARE); for (const q of [-0.97, 0.97]) for (const v of [-1.4, 1.4]) K.box(q, 0.74, v, 0.1, 0.07, 1.05, BLACK, 0, 0.8); }
  // chocks and chains left in heaps, a bucket or two
  for (const [x, z] of [[20.3, -8.5], [18.8, 71], [20.2, 116]]) { K.at(x, z, x + z, Y); for (let k = 0; k < 5; k++) K.box((k % 3) * 0.3 - 0.3, k > 2 ? 0.17 : 0, (k % 2) * 0.26, 0.24, 0.17, 0.6, YELLOW); K.turn(0.9, 0, 0.2, [[0.2, 0], [0.24, 0.35]], LEAD, 0, 8); }
  yield;
  for (let n = 0; n < 400 && !ids.every(shapeHere); n++) yield;          // (their scripts are on the way; if one never comes the first jet's shape stands there)
  const folded = []; for (const id of ids) { while (shapeHere(id) && !buildAhead(id, false, true)) yield; yield; try { folded.push(shapeHere(id) ? yield* outlineSteps(id, STAND[id].fold, STAND[id].hinge) : null); } catch (e) { console.error(e); folded.push(null); } yield; }
  const first = K.idx.length, cuts = [first];          // (from here on: what is still seen when the rest of it is too small, src/carrier-deck.js, `parked`)
  for (let i = 0; i < HERE.length; i++) { const [x, z, turn, dy] = HERE[i], [k, sq] = WHO[i % WHO.length], T = i === OPENS && shapeHere(ids[k]) ? yield* outlineSteps(ids[k], STAND[ids[k]].fold, STAND[ids[k]].hinge, true) : folded[k] ?? folded[0]; if (T) { yield* aircraft(K, T, x, z, turn, dy, i, sq); cuts.push(K.idx.length); } }
  if (folded[0]) { yield* aircraft(K, folded[0], 0, 0, 0, TOWED, 0, 1, true); tug(K, 0, -11.75, 0, 1, TOWED); }
  helicopter(K); gulls(K);
  yield;
  // the list of faces put in order, place by place (in-sight.js), a few thousand at a time; what goes about stays one lot, always drawn. A rail or a wire is thickened by the shader until it is a fifth of a point thin
  const all = K.idx.length, going = c => K.pos[c * 3 + 1] > 500 || K.col[c * 4 + 3] === 6, sight = { nor: K.nor, tint: K.col, cell: 36, loose: going, glows: c => K.col[c * 4 + 3] === LIT, thin: c => K.col[c * 4 + 3] > 200 && K.col[c * 4 + 3] < 250, rough: [0.12], floor: Y - 0.03 }, fit = [], planes = [];
  for (let a = 0; a < first; a += 6000) { fit.push(...yield* tidying(K.pos, K.idx, a, Math.min(first, a + 6000), sight)); yield; }
  for (let i = 0; i < cuts.length; i++) { planes.push(...yield* tidying(K.pos, K.idx, cuts[i], cuts[i + 1] ?? all, { ...sight, whole: true })); yield; }
  const g = yield* K.finish(); g.userData.planes = first; g.userData.sight = { fit, planes }; g.userData.all = all; return g;
}

const Z = [-150, -146.5, -140, -104, -66, -59.5, -40, -8, 44, 61.99, 62.05, 84, 84.05, 116, 140, 150], EDGES = Z.map(z => [portAt(z), starAt(z)]);
// Whoever stands on the deck, or is low over it, sees nothing of what is under it: her sides, the walks and nets under the edge, half of all that is drawn of her. `eye` in the ship's own metres; gives a question to
// ask of a box that lies under the deck: does every line from the eye to it go through the sheet? (null: the eye is not over her, or so low that the lens itself cuts the deck.) The sheet is not convex: so the lot of
// them must lie in the straight piece that is narrowest where they pass
const EYE = { x: 0, y: 0, z: 0 };
const under = b => {
  let x0 = 1 / 0, x1 = -1 / 0, z0 = 1 / 0, z1 = -1 / 0; const h = EYE.y - Y - 0.02;
  for (let k = 0; k < 8; k++) { const t = h / (EYE.y - b[k & 1 ? 4 : 1]), x = EYE.x + (b[k & 2 ? 3 : 0] - EYE.x) * t, z = EYE.z + (b[k & 4 ? 5 : 2] - EYE.z) * t; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
  x0 -= 0.25; x1 += 0.25; z0 -= 0.25; z1 += 0.25; if (z0 < Z[0] || z1 > Z[Z.length - 1]) return false;
  for (let i = 0; i + 1 < Z.length; i++) if (Z[i + 1] >= z0 && Z[i] <= z1) if (x0 < Math.max(EDGES[i][0], EDGES[i + 1][0]) || x1 > Math.min(EDGES[i][1], EDGES[i + 1][1])) return false;
  return true;
};
export const underDeck = eye => { if (!(eye.y > Y + 2) || eye.y > Y + 400) return null; EYE.x = eye.x; EYE.y = eye.y; EYE.z = eye.z; return under; };
// the deck itself, as one sheet a finger's breadth over the ship's own: `aEdge` is how far a point is from the port and starboard edge
export function deckSheet() {
  const pos = [], edge = [], idx = [];
  Z.forEach((z, i) => { const p = portAt(z), s = starAt(z); pos.push(p, Y + 0.02, z, s, Y + 0.02, z); edge.push(0, s - p, s - p, 0); if (i) { const o = (i - 1) * 2; idx.push(o + 2, o + 3, o + 1, o + 2, o + 1, o); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('aEdge', new THREE.BufferAttribute(new Float32Array(edge), 2)); g.setIndex(idx); return g;
}
