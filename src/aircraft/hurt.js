// The player's own aircraft when it has been hit: holes with ribs behind them, plates that have come up, a bite out of a
// trailing edge, a bent pipe petal, the tip gone from a fin, a door that hangs (round 12, DETAIL).
//
// The places are a table (HURT_SPOTS in hurt-spots.js), the same every time. The work is done on the pieces the jet
// already draws: in the quiet first seconds of a flight the skin is cut in memory, one place a call, which gives one
// triangle list for each stage of damage; the new corners go to the end of the piece's own corners. From then on a stage
// is only another list handed to the same mesh: no mesh, no draw call, no material and no texture is added, and a whole
// aircraft is drawn exactly as before.
//   prepareHurt(jet)      a millisecond or so of that work a call; true when all is ready
//   wearHurt(jet, stage)  0 whole, 1 to 3 (hurtStage(damage) says which)
//   showHurt(...)         both of them, called by the jet every frame (src/jet.js), so a replay and the photo mode show it too
import * as THREE from 'three';
import { HURT_SPOTS } from './hurt-spots.js';
import { apart } from '../jet-join.js';

export { HURT_SPOTS };
export const hurtStage = damage => (damage >= 74 ? 3 : damage >= 48 ? 2 : damage >= 20 ? 1 : 0);

// the flat patches in the corner of the paint sheet (jet-paint.js): black, and burnt metal
const BLACK = [0.985, 0.985], METAL = [0.855, 0.975];
const mix = (a, b, t) => a + (b - a) * t;
// Torn edges, ribs and the backs of plates lie on the sheet's burnt-metal patch, which nothing else of the player's skin uses.
// Burnt metal is black against a black hole, and soot lies over all of it: here, after the soot, that patch is made
// bare metal, dusty with primer. One comparison a pixel. Called where the skin's material is made (jet.js, makeMaterials).
export function withRibs(m) {
  const was = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    was?.call(m, sh, r);
    sh.fragmentShader = sh.fragmentShader.replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
if (vNormalMapUv.y > 0.952 && vNormalMapUv.x > 0.832 && vNormalMapUv.x < 0.878) diffuseColor.rgb = vec3(0.31, 0.30, 0.25);`);
  };
  return m;
}
// (numbers that look thrown but are the same every time)
const dice = seed => { let s = seed * 9301 + 49297; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; };

// ---- one piece being cut: its corners as plain numbers, 3 position, 3 normal, 2 paint
class Piece {
  constructor(geo, offset) {
    this.geo = geo; this.n0 = geo.attributes.position.count; this.more = []; this.o = offset;
    this.P = geo.attributes.position.array; this.N = geo.attributes.normal.array; this.U = geo.attributes.uv.array;
  }
  get count() { return this.n0 + this.more.length / 8; }
  // number k (0 to 7) of corner i
  at(i, k) { return i >= this.n0 ? this.more[(i - this.n0) * 8 + k] : k < 3 ? this.P[i * 3 + k] : k < 6 ? this.N[i * 3 + k - 3] : this.U[i * 2 + k - 6]; }
  add(p, n, uv) { this.more.push(p[0], p[1], p[2], n[0], n[1], n[2], uv[0], uv[1]); return this.count - 1; }
  between(a, b, t) {
    const v = []; for (let k = 0; k < 8; k++) v.push(mix(this.at(a, k), this.at(b, k), t));
    const l = Math.hypot(v[3], v[4], v[5]) || 1; v[3] /= l; v[4] /= l; v[5] /= l;
    this.more.push(...v); return this.count - 1;
  }
}

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// The outline of a hole on the skin's own plane: `u` runs back along the aircraft, `v` across it.
function outline(s, rnd, up) {
  const r = s.r, pts = [];
  if (s.kind === 'panel' || s.kind === 'door') return [[-r, -r * 0.62], [r, -r * 0.62], [r, r * 0.62], [-r, r * 0.62]];
  if (s.kind === 'tip') {          // (all of the fin above a ragged line, lower in front: behind, the rudder's own top is the limit)
    const L = s.long, m = 11, low = Array.from({ length: m }, (_, i) => { const t = i / (m - 1); return [mix(-L, L, t), -up * r * (mix(1.75, 0.92, Math.min(1, t * 1.5)) - (i % 2 ? 0.3 : 0) * rnd() * (t < 0.7 ? 1 : 0.4))]; });
    const all = [...low, [L, up * 0.5], [-L, up * 0.5]]; return up > 0 ? all : all.reverse();
  }
  const n = r > 0.4 ? 15 : 11, long = s.kind === 'through' ? 1.35 : 1.12;
  for (let i = 0; i < n; i++) {
    const a = 2 * Math.PI * (i + 0.3 * rnd()) / n, k = (i % 2 ? 0.76 : 1.0) * mix(0.88, 1.1, rnd());
    pts.push([Math.cos(a) * r * k * long, Math.sin(a) * r * k]);
  }
  return pts;
}

// The triangles of a list that come near a box round a spot, and all the others. (Most of the aircraft is passed over here
// with a few comparisons a triangle: this is what keeps a step short.)
function near(W, list, O, r) {
  const P = W.P, n0 = W.n0, far = new Uint32Array(list.length), close = []; let n = 0;
  const [x0, x1, y0, y1, z0, z1] = [O[0] - r, O[0] + r, O[1] - r, O[1] + r, O[2] - r, O[2] + r];
  for (let t = 0; t < list.length; t += 3) {
    const a = list[t], b = list[t + 1], c = list[t + 2];
    if (a < n0 && b < n0 && c < n0) {
      const A = a * 3, B = b * 3, C = c * 3;
      if ((P[A + 2] < z0 && P[B + 2] < z0 && P[C + 2] < z0) || (P[A + 2] > z1 && P[B + 2] > z1 && P[C + 2] > z1) || (P[A] < x0 && P[B] < x0 && P[C] < x0) || (P[A] > x1 && P[B] > x1 && P[C] > x1) ||
          (P[A + 1] < y0 && P[B + 1] < y0 && P[C + 1] < y0) || (P[A + 1] > y1 && P[B + 1] > y1 && P[C + 1] > y1)) { far[n++] = a; far[n++] = b; far[n++] = c; continue; }
    }
    close.push(a, b, c);
  }
  return [far.subarray(0, n), close];
}
const join = (a, b) => { const o = new Uint32Array(a.length + b.length); o.set(a); o.set(b, a.length); return o; };

// Cut one place out of a triangle list, a little at a time (every `yield` is a chance to go on in the next picture). Gives the new list (what is left, and the torn metal round and inside the hole).
function* tear(W, whole, s, seed) {
  const rnd = dice(seed), out = [], O = [0, 1, 2].map(k => s.at[k] - W.o[k]), N = unit(s.n);
  const U = unit([-N[0] * N[2], -N[1] * N[2], 1 - N[2] * N[2]]), V = cross(N, U), pts = outline(s, rnd, Math.sign(V[1])), n = pts.length;
  const through = s.kind === 'through' || s.kind === 'bite' || s.kind === 'tip', deep = through ? 0.6 : 0.16, flap = s.kind === 'panel' || s.kind === 'door';
  let R = 0; for (const p of pts) R = Math.max(R, Math.hypot(p[0], p[1]));
  const [far, list] = near(W, whole, O, Math.hypot(R, 0.45)); if (!list.length) return whole;
  const memo = new Map();                       // a corner on the hole's own plane: [u, v, height, which way it faces]
  const flat = i => { let q = memo.get(i); if (!q) { const p = [0, 1, 2].map(k => W.at(i, k) - O[k]); memo.set(i, q = [dot(p, U), dot(p, V), dot(p, N), dot([W.at(i, 3), W.at(i, 4), W.at(i, 5)], N)]); } return q; };
  const from = i => { const x = W.at(i, 0) - O[0], y = W.at(i, 1) - O[1], z = W.at(i, 2) - O[2]; return [x, y, z]; };
  // the part of a polygon where f(corner) >= 0; `line` gathers the corners that end up on the cut
  const clip = (poly, f, line = null) => {
    const yes = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length], da = f(flat(a)), db = f(flat(b));
      if (da >= 0) { yes.push(a); if (line && da < 1e-6) line.push(a); }
      if (da * db < 0) { const c = W.between(a, b, da / (da - db)); yes.push(c); line?.push(c); }
    }
    return yes;
  };
  const fan = (poly, to) => { for (let i = 1; i + 1 < poly.length; i++) to.push(poly[0], poly[i], poly[i + 1]); };
  let work = 0;
  yield;
  // What is left of one triangle comes as a slice from each wedge. The slices are sewn together again along the wedges'
  // sides, and the corners those sides made on the triangle's own edges are taken out: its neighbour knows nothing of
  // them, and a corner on one side of an edge only is a pinhole the sky sparkles through. Then it is cut into triangles anew.
  const mend = (parts, [A, B, C], up) => {
    const key = f => Math.round(f[0] * 2e4) + ',' + Math.round(f[1] * 2e4), name = new Map(), edges = new Map(), plain = () => { for (const p of parts) fan(p, out); };
    const area = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]);
    if (Math.abs(up) < 0.15 || Math.abs(area) < 1e-6) return plain();
    for (const p of parts) {
      const ks = p.map(i => { const k = key(flat(i)); if (!name.has(k)) name.set(k, i); return k; }).filter((k, i, l) => k !== l[(i + 1) % l.length]);
      for (let i = 0; i < ks.length; i++) { const a = ks[i], b = ks[(i + 1) % ks.length], back = b + '|' + a; if (edges.has(back)) edges.delete(back); else edges.set(a + '|' + b, [a, b]); }
    }
    const next = new Map(); for (const [a, b] of edges.values()) { if (next.has(a)) return plain(); next.set(a, b); }          // (two loops that touch in a corner: rare, and left as it is)
    const loops = [], side = [[A, B], [B, C], [C, A]], onSide = f => side.map(([p, q]) => Math.abs((q[0] - p[0]) * (f[1] - p[1]) - (q[1] - p[1]) * (f[0] - p[0])) / (Math.hypot(q[0] - p[0], q[1] - p[1]) || 1) < 1.5e-4);
    while (next.size) {
      const loop = [], start = next.keys().next().value; let k = start;
      do { const n1 = next.get(k); if (n1 === undefined) return plain(); loop.push(name.get(k)); next.delete(k); k = n1; } while (k !== start);
      const at = loop.map(i => onSide(flat(i)));
      const kept = loop.filter((_, i) => { const a = at[(i + loop.length - 1) % loop.length], b = at[i], c = at[(i + 1) % loop.length]; return !(b.filter(Boolean).length === 1 && [0, 1, 2].some(q => a[q] && b[q] && c[q])); });
      if (kept.length > 2) loops.push(kept.map(i => Object.assign(new THREE.Vector2(flat(i)[0], flat(i)[1]), { i })));
    }
    const size = l => l.reduce((s1, p, i) => { const q = l[(i + 1) % l.length]; return s1 + p.x * q.y - q.x * p.y; }, 0) / 2, sign = Math.sign(area);
    const outer = loops.filter(l => size(l) * sign > 0), inner = loops.filter(l => size(l) * sign < 0); let want = 0, got = 0; const made = [];
    for (const l of outer) {
      const holes = outer.length === 1 ? inner : [], all = [l, ...holes].flat(); want += Math.abs(size(l)) - holes.reduce((s1, h) => s1 + Math.abs(size(h)), 0);
      for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(l, holes)) { const a = all[i], b = all[j], c = all[k], q = (b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y); if (Math.abs(q) < 1e-9) continue; got += Math.abs(q) / 2; made.push(a.i, ...(q * sign > 0 ? [b.i, c.i] : [c.i, b.i])); }
    }
    // (nothing lost and nothing doubled, or the slices are used as they came)
    if (Math.abs(want - got) > 1e-5 + want * 1e-3) return plain();
    out.push(...made);
  };
  const cuts = [], lost = [], seen = [];         // the hole's edge on the skin; what was cut out; the skin round it as it was
  for (let t = 0; t < list.length; t += 3) {
    const a = list[t], b = list[t + 1], c = list[t + 2];
    const A = from(a), B = from(b), C = from(c);
    let clear = false;
    for (const D of [U, V, N]) { const x = dot(A, D), y = dot(B, D), z = dot(C, D), lim = D === N ? (through ? 0.6 : 0.3) : R; if ((x > lim && y > lim && z > lim) || (x < -lim && y < -lim && z < -lim)) { clear = true; break; } }
    if (clear) { out.push(a, b, c); continue; }
    const fa = flat(a), fb = flat(b), fc = flat(c), face = cross([B[0] - A[0], B[1] - A[1], B[2] - A[2]], [C[0] - A[0], C[1] - A[1], C[2] - A[2]]), up = dot(unit(face), N);
    if (!through && up < 0.25) { out.push(a, b, c); continue; }
    seen.push([fa, fb, fc, up]);
    // Each wedge of the hole (its middle, one corner and the next) takes its share of the triangle and cuts it along its edge.
    const parts = [], gone = [], had = W.more.length, here = [];
    for (let i = 0; i < n; i++) {
      const p = pts[i], q = pts[(i + 1) % n];
      // (most wedges have nothing of this triangle)
      if (p[0] * fa[1] < p[1] * fa[0] && p[0] * fb[1] < p[1] * fb[0] && p[0] * fc[1] < p[1] * fc[0]) continue;
      if (fa[0] * q[1] < fa[1] * q[0] && fb[0] * q[1] < fb[1] * q[0] && fc[0] * q[1] < fc[1] * q[0]) continue;
      let poly = clip([a, b, c], f => p[0] * f[1] - p[1] * f[0]); if (poly.length < 3) continue;
      poly = clip(poly, f => f[0] * q[1] - f[1] * q[0]); if (poly.length < 3) continue;
      const ex = q[0] - p[0], ey = q[1] - p[1], line = [], inside = f => ex * (f[1] - p[1]) - ey * (f[0] - p[0]);
      const inn = clip(poly, inside, line), rest = clip(poly, f => -inside(f));
      if (rest.length > 2) parts.push(rest);
      if (inn.length > 2) { let h = 0; for (const j of inn) h += flat(j)[2] / inn.length; if (h < -deep || h > 0.5) parts.push(inn); else { fan(inn, gone); if (line.length >= 2) here.push([line[0], line[line.length - 1], i, up > 0]); } }
    }
    if (!gone.length) { for (let k = W.n0 + had / 8; k < W.count; k++) memo.delete(k); W.more.length = had; out.push(a, b, c); continue; }
    mend(parts, [fa, fb, fc], up); lost.push(...gone); cuts.push(...here);
    if (++work % 24 === 0) yield;
  }
  if (!lost.length) return whole;
  yield;

  // ---- the metal
  const place = (u, v, h) => [0, 1, 2].map(k => O[k] + U[k] * u + V[k] * v + N[k] * h), turn = (u, v, h) => [0, 1, 2].map(k => U[k] * u + V[k] * v + N[k] * h);
  // a flat piece facing `d` (given on the hole's own axes)
  const face = (ps, d, uv) => {
    const w = unit(turn(...d)), id = ps.map((p, i) => W.add(place(...p), w, Array.isArray(uv[0]) ? uv[i] : uv));
    const e = cross([0, 1, 2].map(k => W.at(id[1], k) - W.at(id[0], k)), [0, 1, 2].map(k => W.at(id[2], k) - W.at(id[0], k)));
    if (dot(e, w) < 0) id.reverse(); fan(id, out);
  };
  // how high the skin was at a spot (`top`: the side that faces out of the hole), or null
  const skinAt = (u, v, top) => {
    let best = null;
    for (const [A, B, C, up] of seen) {
      if ((up > 0) !== top || Math.abs(up) < 0.05) continue;
      const d = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]); if (Math.abs(d) < 1e-9) continue;
      const s1 = ((u - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (v - A[1])) / d, s2 = ((B[0] - A[0]) * (v - A[1]) - (u - A[0]) * (B[1] - A[1])) / d;
      if (s1 < -0.02 || s2 < -0.02 || s1 + s2 > 1.02) continue;
      const h = A[2] + s1 * (B[2] - A[2]) + s2 * (C[2] - A[2]); if (h < -0.6 || h > 0.3) continue;
      if (best === null || (top ? h > best : h > best)) best = h;
    }
    return best;
  };
  // the paint of the lost skin, so that what is bent up still wears it: how it runs along u and v
  const paint = (() => {
    let big = 0, g = null;
    for (let t = 0; t < lost.length; t += 3) {
      const [i, j, k] = [lost[t], lost[t + 1], lost[t + 2]], A = flat(i), B = flat(j), C = flat(k), d = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]);
      if (A[3] < 0 || W.at(i, 6) > 0.8 && W.at(i, 7) > 0.94 || Math.abs(d) <= big) continue; big = Math.abs(d);
      g = (u, v) => { const s1 = ((u - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (v - A[1])) / d, s2 = ((B[0] - A[0]) * (v - A[1]) - (u - A[0]) * (B[1] - A[1])) / d; return [6, 7].map(q => W.at(i, q) + s1 * (W.at(j, q) - W.at(i, q)) + s2 * (W.at(k, q) - W.at(i, q))); };
    }
    return g ?? (() => METAL);
  })();

  const floor = Math.min(0.3, s.r * 0.8);
  // the wall down from the edge: through a wing the two skins' walls meet half way; in a body it goes down to a dark floor
  for (const [i, j, , top] of cuts) {
    if (++work % 24 === 0) yield;
    const A = flat(i), B = flat(j); if (Math.hypot(A[0] - B[0], A[1] - B[1]) < 0.004) continue;
    const other = f => { if (!through) return f[2] - floor; const h = skinAt(f[0], f[1], !top); return h === null ? f[2] : mix(f[2], h, 0.5); };
    const mid = [-(A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, 0];
    // (across the edge of the hole, not toward its middle: the hole is no circle)
    let d = [B[1] - A[1], A[0] - B[0], 0]; if (d[0] * mid[0] + d[1] * mid[1] < 0) d = [-d[0], -d[1], 0];
    face([[A[0], A[1], A[2]], [B[0], B[1], B[2]], [B[0], B[1], other(B)], [A[0], A[1], other(A)]], d, through ? METAL : BLACK);
  }
  yield;
  const height = (u, v) => skinAt(u, v, true);
  if (!through) {
    const low = pts.map(([u, v]) => [u, v, (height(u, v) ?? 0) - floor * 0.98]);
    for (let i = 0; i < n; i++) face([[0, 0, (height(0, 0) ?? 0) - floor], low[i], low[(i + 1) % n]], [0, 0, 1], BLACK);
  }
  // what is behind the skin: frames across and stringers along, each a strip of metal with a flange, broken off here and there
  const inHole = (u, v) => { for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; if (p[0] * v - p[1] * u >= 0 && u * q[1] - v * q[0] >= 0) return (q[0] - p[0]) * (v - p[1]) - (q[1] - p[1]) * (u - p[0]) >= 0; } return false; };
  const strip = (u0, v0, u1, v1, wide, drop, tall) => {
    const L = Math.hypot(u1 - u0, v1 - v0), du = (u1 - u0) / L, dv = (v1 - v0) / L, m = 8, run = [];
    // (only what is under the hole is built, and a hand's breadth to each side of it)
    for (let i = 0; i <= m; i++) { const t = i / m, u = mix(u0, u1, t), v = mix(v0, v1, t); if (inHole(u, v) || inHole(u + du * 0.06, v + dv * 0.06) || inHole(u - du * 0.06, v - dv * 0.06)) run.push([u, v]); else if (run.length) break; }
    if (run.length < 2) return;
    const [a, b] = [run[0], run[run.length - 1]], ends = [a, b].map(([u, v]) => { const top = height(u, v), under = through ? skinAt(u, v, false) : null; if (top === null || (through && under === null)) return null; const hi = top - drop, lo = through ? Math.min(hi - 0.02, under + drop) : hi - tall; return { u, v, hi, lo }; });
    const [p, q] = ends; if (!p || !q) return;
    const w = wide / 2, off = (e, k, h) => [e.u - dv * k, e.v + du * k, h];
    face([off(p, w, p.hi), off(q, w, q.hi), off(q, -w, q.hi), off(p, -w, p.hi)], [0, 0, 1], METAL);
    if (through) face([off(p, w, p.lo), off(q, w, q.lo), off(q, -w, q.lo), off(p, -w, p.lo)], [0, 0, -1], METAL);
    for (const side of [0.006, -0.006]) face([off(p, side, p.hi), off(q, side, q.hi), off(q, side, q.lo), off(p, side, p.lo)], [-dv * Math.sign(side), du * Math.sign(side), 0], METAL);
  };
  if (s.kind !== 'tip') {
    const r = s.r, K = s.kind === 'bite' ? 1 : r > 0.45 ? 4 : r > 0.33 ? 3 : 2;
    for (let i = 0; i < K; i++) { const u = mix(-0.62, 0.62, K > 1 ? i / (K - 1) : 0.25) * r * (K > 2 ? 1.1 : 0.7); strip(u, i % 2 ? -r * 1.2 : r * 1.2, u + r * 0.12, i % 2 ? r * (i === 1 && K > 2 ? 0.1 : 1.2) : -r * 1.2, 0.026, 0.012, 0.1); }
    strip(-r * 1.5, r * 0.22, r * (through ? 0.35 : 1.5), r * 0.14, 0.034, 0.02, 0.07);
    if (r > 0.4 && s.kind === 'through') strip(r * 1.5, -r * 0.36, -r * 0.5, -r * 0.44, 0.03, 0.02, 0.07);
  } else for (const u of [-0.55, -0.2, 0.15, 0.5]) {      // (a fin's ribs stand up out of the break)
    const L = s.long * 0.8, base = [...cuts].filter(c => c[3]).map(c => flat(c[0])).sort((a, b) => Math.abs(a[0] - u * L) - Math.abs(b[0] - u * L))[0]; if (!base) continue;
    const up = Math.sign(base[1]) * -1, h = base[2] - 0.015, tall = 0.1 + 0.12 * rnd(), w = 0.02;
    for (const d of [1, -1]) face([[base[0] - w, base[1], h - (d < 0 ? 0.02 : 0)], [base[0] + w, base[1], h - (d < 0 ? 0.02 : 0)], [base[0] + w * 0.6 + 0.03, base[1] + up * tall, h - (d < 0 ? 0.02 : 0.01)]], [0, 0, d], METAL);
  }

  yield;
  if (flap) {
    // The cut-out plate itself, turned on one of its long edges: up like a hatch on the back, hanging from the belly. Painted
    // outside, bare metal inside, two stiffeners across it, and bent a little more toward its loose edge.
    const edge = (s.at[0] < 0) === (V[0] > 0) ? 1 : -1, hinge = edge * s.r * 0.62, A = s.kind === 'door' ? 1.75 : 1.15, H = (u) => height(u, hinge) ?? 0;
    const swing = ([u, v, h]) => { const across = (hinge - v) * edge, k = A * (0.86 + 0.14 * across / (1.24 * s.r)) + 0.1 * u / s.r, lift = h - H(u); return [u, hinge - edge * (Math.cos(k) * across - Math.sin(k) * lift), H(u) + Math.sin(k) * across + Math.cos(k) * lift, k]; };
    for (let t = 0; t < lost.length; t += 3) {
      if (++work % 40 === 0) yield;
      const f = [0, 1, 2].map(k => flat(lost[t + k])), q = f.map(swing), k = q[0][3], w = [0, edge * Math.sin(k), Math.cos(k)];
      face(q.map(p => p.slice(0, 3)), w, [0, 1, 2].map(k2 => [W.at(lost[t + k2], 6), W.at(lost[t + k2], 7)]));
      face(q.map(p => [p[0], p[1] - w[1] * 0.012, p[2] - w[2] * 0.012]), [0, -w[1], -w[2]], METAL);
    }
    for (const u of [-0.5, 0.5]) {
      const c = [0.08, 0.92].map(e => swing([u * s.r, hinge - edge * e * 1.24 * s.r, H(u * s.r)])), k = c[0][3], w = [0, edge * Math.sin(k), Math.cos(k)];
      for (const d of [-0.02, 0.02]) face([[c[0][0] + d, c[0][1] - w[1] * 0.012, c[0][2] - w[2] * 0.012], [c[1][0] + d, c[1][1] - w[1] * 0.012, c[1][2] - w[2] * 0.012], [c[1][0], c[1][1] - w[1] * 0.05, c[1][2] - w[2] * 0.05], [c[0][0], c[0][1] - w[1] * 0.05, c[0][2] - w[2] * 0.05]], [Math.sign(d), -w[1] * 0.4, -w[2] * 0.4], METAL);
    }
    return join(far, out);
  }
  // tongues of torn skin round the edge, bent out (or in): painted outside, bare inside
  for (let i = 0; i < n; i++) {
    if (rnd() < 0.28) continue;
    const p = pts[i], q = pts[(i + 1) % n], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], hp = height(p[0], p[1]), hq = height(q[0], q[1]); if (hp === null || hq === null) continue;
    let c = [q[1] - p[1], p[0] - q[0]]; const l = Math.hypot(c[0], c[1]); c = c[0] * m[0] + c[1] * m[1] > 0 ? [-c[0] / l, -c[1] / l] : [c[0] / l, c[1] / l];      // toward the middle, along the skin
    const long = mix(0.3, 0.62, rnd()) * Math.min(s.r, 0.42), bend = mix(0.7, 2.1, rnd()), co = Math.cos(bend) * long, si = Math.sin(bend) * long, slew = (rnd() - 0.5) * 0.5;
    const e = mix(0.35, 0.65, rnd()), tip = [mix(p[0], q[0], e) + c[0] * co + (q[0] - p[0]) * slew, mix(p[1], q[1], e) + c[1] * co + (q[1] - p[1]) * slew, mix(hp, hq, e) + si];
    const w = [-c[0] * Math.sin(bend), -c[1] * Math.sin(bend), Math.cos(bend)], uv = [paint(p[0], p[1]), paint(q[0], q[1]), paint(m[0] + c[0] * long, m[1] + c[1] * long)];
    face([[p[0], p[1], hp], [q[0], q[1], hq], tip], w, uv);
    face([[p[0], p[1], hp - 0.004], [q[0], q[1], hq - 0.004], [tip[0] - w[0] * 0.006, tip[1] - w[1] * 0.006, tip[2] - w[2] * 0.006]], [-w[0], -w[1], -w[2]], METAL);
  }
  return join(far, out);
}

// A petal of a jet pipe knocked outward: every triangle of the pipe that lies wholly in its share of the ring behind the
// middle of the petals is turned about a line across it. The petal beside it goes half as far.
function bend(W, whole, s) {
  const c = s.pipe.map((v, k) => v - W.o[k]), a0 = Math.atan2(s.at[1] - s.pipe[1], s.at[0] - s.pipe[0]), z0 = c[2] - 0.72, moved = new Map(), out = [], [far, list] = near(W, whole, [s.at[0] - W.o[0], s.at[1] - W.o[1], c[2] - 0.3], 0.75);
  const share = i => { const x = W.at(i, 0) - c[0], y = W.at(i, 1) - c[1], z = W.at(i, 2); if (z < z0 || Math.hypot(x, y) > 1) return 0; let a = Math.atan2(y, x) - a0; a = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); return a < 0.3 ? 1 : a < 0.8 ? 0.42 : 0; };
  for (let t = 0; t < list.length; t += 3) {
    const tri = [list[t], list[t + 1], list[t + 2]], k = Math.min(...tri.map(share));
    if (!k) { out.push(...tri); continue; }
    for (const i of tri) {
      const key = i + (k === 1 ? 0 : 0.5);
      if (!moved.has(key)) {
        const x = W.at(i, 0) - c[0], y = W.at(i, 1) - c[1], r = Math.hypot(x, y) || 1, dx = Math.cos(a0), dy = Math.sin(a0), z = W.at(i, 2) - z0, A = 0.72 * k * Math.min(1, z / 0.2), n = [3, 4, 5].map(q => W.at(i, q));
        const out1 = Math.sin(A) * z, back = Math.cos(A) * z, rn = n[0] * dx + n[1] * dy, zn = n[2], rn2 = Math.cos(A) * rn + Math.sin(A) * zn, zn2 = Math.cos(A) * zn - Math.sin(A) * rn;
        moved.set(key, W.add([c[0] + x + dx * out1, c[1] + y + dy * out1, z0 + back], unit([n[0] + dx * (rn2 - rn), n[1] + dy * (rn2 - rn), zn2]), [W.at(i, 6), W.at(i, 7)]));
      }
      out.push(moved.get(key));
    }
  }
  return join(far, out);
}

// Small things of other pieces that sat on what is gone (light strips, wicks, aerials) go with it.
function drop(W, whole, s, seed) {
  const N = unit(s.n), U = unit([-N[0] * N[2], -N[1] * N[2], 1 - N[2] * N[2]]), V = cross(N, U), pts = outline(s, dice(seed), Math.sign(V[1])), n = pts.length, O = s.at;
  const [far, list] = near(W, whole, O, 2.2), out = [];
  const gone = i => { const p = [W.at(i, 0) - O[0], W.at(i, 1) - O[1], W.at(i, 2) - O[2]], u = dot(p, U), v = dot(p, V); if (Math.abs(dot(p, N)) > 0.35) return false; for (let k = 0; k < n; k++) { const a = pts[k], b = pts[(k + 1) % n]; if (a[0] * v - a[1] * u >= 0 && u * b[1] - v * b[0] >= 0) return (b[0] - a[0]) * (v - a[1]) - (b[1] - a[1]) * (u - a[0]) >= 0; } return false; };
  for (let t = 0; t < list.length; t += 3) if (!(gone(list[t]) || gone(list[t + 1]) || gone(list[t + 2]))) out.push(list[t], list[t + 1], list[t + 2]);
  return out.length === list.length ? whole : join(far, out);
}

// ---- the three stages of every piece, twice: as the table has them (its first hole is in the right wing: the hit came from
// the right), and the other way round. Both are cut ahead of need, so that a first hit from the left costs nothing in the fight.
const swap = n => n?.replace(/[RL]$/, c => (c === 'R' ? 'L' : 'R'));
export const mirrored = s => ({ ...s, at: [-s.at[0], s.at[1], s.at[2]], n: [-s.n[0], s.n[1], s.n[2]], ...(s.on ? { on: swap(s.on) } : {}), ...(s.pipe ? { pipe: [-s.pipe[0], s.pipe[1], s.pipe[2]] } : {}) });
const place = (stage, side) => (stage && side < 0 ? stage + 3 : stage);          // (where a stage's list is among a piece's seven)
// Gives a list of { geo, lists: [whole, 1, 2, 3, and 1, 2, 3 mirrored], opens: the same for the wells }, a place a step.
export function* hurtSteps(model, meshes, spots = HURT_SPOTS[model.id] ?? []) {
  const made = [], by = new Map();
  for (const side of [1, -1]) spots.map(s => (side < 0 ? mirrored(s) : s)).forEach((s, i) => { s = { ...s, side }; const name = s.on ?? 'skin'; if (meshes[name]?.geometry?.index) { if (!by.has(name)) by.set(name, []); by.get(name).push([s, i]); }
    if (s.kind === 'tip') for (const k of ['lights', 'dark']) if (meshes[k]?.geometry?.index) { if (!by.has(k)) by.set(k, []); by.get(k).push([s, i]); } });
  for (const [name, list] of by) {
    const geo = meshes[name].geometry, rest = model.moverByName?.[name]?.rest, W = new Piece(geo, rest ? [rest.x, rest.y, rest.z] : [0, 0, 0]), I = geo.index.array;
    // (the skin over a wheel well or a weapon bay is at the end of the list and is left as it is: K.openings)
    const open = geo.userData.open, end = open ? open.gear : geo.index.count, tail = I.slice(end), lists = [I.slice()], opens = [open ? { ...open } : null];
    let now, changed = false;
    for (const side of [1, -1]) for (let stage = 1; stage <= 3; stage++) {
      const mine = list.filter(([s]) => s.stage === stage && s.side === side), last = place(stage - 1, side);
      if (stage === 1) now = I.slice(0, end);
      for (const [s, i] of mine) { const next = name === 'lights' || name === 'dark' ? drop(W, now, s, i + 3) : s.kind === 'petal' ? bend(W, now, s) : yield* tear(W, now, s, i + 3); changed ||= next !== now; now = next; yield; }
      if (!mine.length) { lists.push(lists[last]); opens.push(opens[last]); continue; }
      lists.push(join(now, tail)); opens.push(open ? { gear: now.length, bay: now.length + open.bay - open.gear } : null);
    }
    if (changed) made.push({ geo, W, lists, opens });
  }
  // the new corners join the piece, and its list gets room for the longest of the four (what a stage does not use is
  // filled with triangles of no size, so nobody else has to know how long a list is)
  for (const m of made) {
    yield;
    const { geo, W, lists } = m;
    // (cutting makes many corners that nothing uses in the end: only the used ones are kept)
    const use = new Int32Array(W.more.length / 8).fill(-1), more = [], fresh = i => { let j = use[i - W.n0]; if (j < 0) { use[i - W.n0] = j = W.n0 + more.length / 8; const o = (i - W.n0) * 8; for (let q = 0; q < 8; q++) more.push(W.more[o + q]); } return j; };
    for (const l of new Set(lists)) { for (let i = 0; i < l.length; i++) if (l[i] >= W.n0) l[i] = fresh(l[i]); yield; }
    const k = more.length / 8;
    geo.dispose();                                   // (what the graphics card holds of it is sent again, once, with the new corners)
    for (const [name, from, size] of [['position', 0, 3], ['normal', 3, 3], ['uv', 6, 2]]) {
      const old = geo.attributes[name], a = new Float32Array((W.n0 + k) * size); a.set(old.array.subarray(0, W.n0 * size));
      for (let i = 0; i < k; i++) for (let q = 0; q < size; q++) a[(W.n0 + i) * size + q] = more[i * 8 + from + q];
      geo.setAttribute(name, new THREE.BufferAttribute(a, size));
    }
    const room = new Uint32Array(Math.max(...lists.map(l => l.length))); room.set(lists[0]);
    geo.setIndex(new THREE.BufferAttribute(room, 1)); m.W = null; m.stage = 0;
  }
  return made;
}

// ---- on the jet
const known = new WeakMap();           // by the shape of its skin: { run, made }
const entry = jet => { const g = jet?.mesh?.skin?.geometry; if (!g) return null; let e = known.get(g); if (!e) { const meshes = { ...jet.mesh }; for (const m of jet.movers ?? []) meshes[m.name] = m.mesh; known.set(g, e = { run: hurtSteps(jet.model, meshes), made: null, stage: 0 }); } return e; };
export function prepareHurt(jet, ms = 1.2) {
  const e = entry(jet); if (!e || e.made) return true;
  // (as many small steps as fit in the time given)
  const t = performance.now(); let r; do r = e.run.next(); while (!r.done && performance.now() - t < ms);
  if (r.done) { e.made = r.value; e.run = null; }
  return !!e.made;
}
export function wearHurt(jet, wanted, side = jet?.hurtSide ?? 1) {
  if (!wanted && !known.has(jet?.mesh?.skin?.geometry)) return;
  const e = entry(jet), stage = place(wanted, side); if (!e || e.stage === stage) return;          // (from here on `stage` counts to 6)
  while (!e.made) prepareHurt(jet, 1000);
  for (const m of e.made) {
    if (m.lists[stage] === m.lists[m.stage]) { m.stage = stage; continue; }
    const I = m.geo.index, l = m.lists[stage]; I.array.set(l); I.array.fill(0, l.length); I.needsUpdate = true; m.geo.userData.torn = l !== m.lists[0];      // (its shadow then comes from this list too: src/shade-shape.js)
    if (m.opens[stage]) Object.assign(m.geo.userData.open, m.opens[stage]);
    m.stage = stage;
    apart(jet.movers, m.geo, stage > 0 && l !== m.lists[0]);      // (a torn flap is drawn by itself: src/jet-join.js)
  }
  e.stage = stage;
}
// Which side the hit came from that opens the first hole: 1 the right, as the table has it, or -1. A missile says so
// (`hitFrom` in combat.js); a gun or a flak burst does not: then it is the side the nearest enemy is on.
const _x = new THREE.Vector3(), _d = new THREE.Vector3(), _from = new THREE.Vector3();
export function sideHit(jet, C) {
  const h = C?.hitFrom; let d = 0;
  _x.set(1, 0, 0).applyQuaternion(jet.group.quaternion);
  if (h && !h.equals(_from)) { _from.copy(h); d = h.dot(_x); }
  if (Math.abs(d) < 0.02) { let best = 5000 * 5000; for (const e of C?.enemies ?? []) { if (!e.alive) continue; const l = _d.subVectors(e.pos, jet.group.position).lengthSq(); if (l < best) { best = l; d = _d.dot(_x); } } }
  return d < 0 ? -1 : 1;
}
// The plates of the holes just opened fly off: a few of the fight's own loose pieces (combat.bits: no draw call of ours, and
// where all are in the air already, none). They leave along the skin's own way and fall behind.
const _q = new THREE.Quaternion(), TINT = [[0.36, 0.38, 0.4], [0.2, 0.2, 0.21], [0.5, 0.52, 0.5]];
export function shed(jet, C, stage, side) {
  const g = jet.group, V = C?.player?.vel; if (!C?.bits || !V) return 0;
  let n = 0;
  for (const s of HURT_SPOTS[jet.model.id] ?? []) if (s.stage === stage) for (let k = 0; k < (s.kind === 'tip' ? 1 : 2); k++) {
    const b = C.bits.find(x => !x.alive); if (!b) return n;
    const R = () => Math.random() - 0.5, big = s.kind === 'tip' ? s.r * 2.4 : s.r * (1.1 + R() * 0.7), c = TINT[(n + stage) % 3], up = 9 + Math.random() * 9;
    b.alive = true; b.age = 0; b.life = 1.6 + Math.random() * 1.2; b.seed = Math.random() * 7; b.drag = 0.9; b.fire = false; b.r = c[0]; b.g = c[1]; b.b = c[2];
    b.scale.set(big, 0.35, big * (0.6 + Math.random() * 0.5));
    b.pos.set(s.at[0] * side + s.n[0] * side * 0.25, s.at[1] + s.n[1] * 0.25, s.at[2] + s.n[2] * 0.25).applyQuaternion(g.quaternion).add(g.position);
    b.vel.set(s.n[0] * side * up + R() * 8, s.n[1] * up + R() * 4, s.n[2] * up + 14).applyQuaternion(g.quaternion).addScaledVector(V, 0.96);
    b.axis.set(R(), R(), R() + 0.01).normalize(); b.rate = 9 + Math.random() * 14; b.quat.copy(g.quaternion).multiply(_q.setFromAxisAngle(b.axis, Math.random() * 6));
    b.ribbon = k === 0 && stage > 1 ? C.trails?.open?.(1.1, 0.12, 1.6, 0.45, 0.2) ?? -1 : -1;
    n++;
  }
  return n;
}
// Every frame, from the jet's own update: `show` in the showroom (always whole there). The cutting waits until a flight has
// run for a second and a half; if a hit comes sooner it is hurried, and the holes are there a moment later. In a still
// picture (no time passing) it is done at once. `game`: for the side a hit came from and for the pieces that fly off
// (a replay shows the side that was, and throws nothing). Sets jet.hurtSide, which LOOK's soot follows (src/jet-hurt.js).
export function showHurt(jet, damage, show, dt, game = null) {
  const e = entry(jet), stage = show ? 0 : hurtStage(damage), was = e?.shows ?? 0, live = !!game && !game.replay?.on; if (!e) return;
  if (stage && !was && live) jet.hurtSide = sideHit(jet, game.combat);
  e.shows = stage;
  if (stage > was && live && dt > 0) for (let s = was + 1; s <= stage; s++) shed(jet, game.combat, s, jet.hurtSide);
  if (!e.made) {
    if (show) return;
    if (!(dt > 0) || dt > 0.25) { if (!stage) return; wearHurt(jet, stage); return; }
    e.flown = (e.flown ?? 0) + dt; e.turn = !e.turn;
    if (stage ? !prepareHurt(jet, 3) : e.flown < 1.5 || e.turn || !prepareHurt(jet, 1)) return;
  }
  if (place(stage, jet.hurtSide ?? 1) !== e.stage) wearHurt(jet, stage);
}
