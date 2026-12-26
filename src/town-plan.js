// Where everything in a harbour town stands: its streets, houses, yards, trees, cars and lamps, worked out once from the town's own number.
// Plain sums (tools/scenerytowntest.node.mjs runs it in Node); town-near.js builds the shapes, the land's shader paints the streets from the map.
//
// A town is laid out in metres from the middle of its waterfront, u along the shore and v inland. The streets come first: seven that follow
// the hill, none of them straight, and lanes that climb across them. Houses are then set along both sides of each, a terrace here, two
// together there, one by itself; a house that would stand on a street, on another house or on a steep place is left out. What is taken is
// kept in a grid of the same squares as the map the ground's shader reads.
import { QUAY, STACK, roadSegments, frameOf, frontAt } from './town.js';

export const MAP = { u: -330, v: -110, w: 528, h: 368, cell: 1.25 };       // (660 by 460 metres)
export function random(a) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// the streets: { pts: [[u, v], ...] about 9 m apart, half (its width halved), rank (0 the front, 1 to 6 up the hill, 9 a lane, 20 the road out) }
export function streetsOf(t) {
  if (t.streets) return t.streets;
  const rnd = random(t.seed * 5113), out = [];
  for (let r = 0; r < 7; r++) {
    const v0 = 45 + r * 40, A = r ? 3 + 5 * rnd() : 2.5, L = 48 + 50 * rnd(), p = rnd() * 6.28, sag = r ? (rnd() - 0.4) * 0.00022 : 0;
    const a = -268 + r * 10 + rnd() * 26 + Math.max(0, r - 4) * 30, b = 262 - r * 11 - rnd() * 30 - Math.max(0, r - 4) * 40, pts = [];
    for (let u = a; u < b + 1; u += 9) pts.push([u, v0 + A * Math.sin(u / L + p) + 0.4 * A * Math.sin(u / 23 + p * 3) + sag * u * u]);
    out.push({ pts, half: r === 0 ? 4.2 : r < 3 ? 3.1 : 2.6, rank: r });
  }
  for (let k = 0; k < 7; k++) {
    const u0 = -226 + k * 74 + (rnd() - 0.5) * 24, lean = (rnd() - 0.5) * 0.36, p = rnd() * 6.28, top = [225, 262, 286, 262, 286, 262, 205][k] + 10 * rnd(), pts = [];
    for (let v = 40; v < top; v += 9) pts.push([u0 + lean * (v - 40) + 4 * Math.sin(v / 31 + p), v]);
    out.push({ pts, half: k % 3 === 1 ? 2.6 : 2.0, rank: 9 });
  }
  const f = frameOf(t), uv = (x, z) => [(x - t.x) * f.ax + (z - t.z) * f.az, (z - t.z) * f.ax - (x - t.x) * f.az];
  for (const [x0, z0, x1, z1] of roadSegments(t)) {        // the road out of the town, as far as the map goes
    const a = uv(x0, z0), b = uv(x1, z1), n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 9));
    if (Math.hypot(...a) < 700) out.push({ pts: Array.from({ length: n + 1 }, (_, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]), half: 3.4, rank: 20 });
  }
  // the road out begins at the nearest street, not in somebody's garden
  const first = out.find(s => s.rank === 20), p = first?.pts[0];
  if (p) { let best = null; for (const s of out) if (s.rank < 9) for (const q of s.pts) { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (!best || d < best.d) best = { d, q }; } if (best.d > 3) { const n = Math.ceil(best.d / 9); first.pts.unshift(...Array.from({ length: n }, (_, i) => [best.q[0] + (p[0] - best.q[0]) * i / n, best.q[1] + (p[1] - best.q[1]) * i / n])); } }
  return (t.streets = out);
}
// the street along the front as a road for life.js's cars: a corner every fifty metres, in the world's own metres
export function frontOf(t) { const s = streetsOf(t)[0], n = 10; return Array.from({ length: n + 1 }, (_, i) => { const p = along(s, lengthOf(s) * i / n), f = frameOf(t); return [t.x + f.ax * p.u - f.az * p.v, t.z + f.az * p.u + f.ax * p.v]; }); }
// a place on a street: { u, v, tu, tv (the way it runs) } at so many metres along it
const lengthOf = s => (s.long ??= s.pts.slice(1).reduce((l, p, i) => l + Math.hypot(p[0] - s.pts[i][0], p[1] - s.pts[i][1]), 0));
function along(s, d) {
  for (let i = 1; i < s.pts.length; i++) {
    const [a, b] = s.pts[i - 1], [c, e] = s.pts[i], L = Math.hypot(c - a, e - b);
    if (d <= L || i === s.pts.length - 1) { const k = d / L; return { u: a + (c - a) * k, v: b + (e - b) * k, tu: (c - a) / L, tv: (e - b) / L }; }
    d -= L;
  }
}
// the street lamps: [u, v, height, kind], one about every 34 m, first on this side and then on that (kind: 0 to 1, how warm)
export function lampsAt(t) {
  if (t.lampsAt) return t.lampsAt;
  const rnd = random(t.seed * 977 + 3), out = [];
  for (const s of streetsOf(t)) {
    if (s.rank > 9) continue;
    let side = 1;
    for (let d = 6 + rnd() * 18; d < lengthOf(s); d += 27 + rnd() * 16, side = -side) { const p = along(s, d); out.push([p.u - p.tv * side * (s.half + 0.7), p.v + p.tu * side * (s.half + 0.7), s.rank === 0 ? 7.5 : 5.6, rnd()]); }
  }
  for (let u = -268; u <= 268; u += 44 + rnd() * 20) out.push([u, frontAt(u) + 5 + rnd() * 3, 9, rnd() * 0.8]);
  return (t.lampsAt = out);
}

const WALLS = [[0.66, 0.65, 0.61], [0.66, 0.65, 0.61], [0.70, 0.69, 0.66], [0.62, 0.57, 0.46], [0.60, 0.47, 0.27], [0.36, 0.44, 0.48], [0.58, 0.40, 0.34], [0.42, 0.46, 0.36], [0.55, 0.53, 0.49], [0.40, 0.15, 0.10]];
const STONE = [[0.30, 0.285, 0.26], [0.26, 0.25, 0.24], [0.36, 0.32, 0.26]], BRICK = [[0.33, 0.14, 0.09], [0.28, 0.13, 0.09]];
const ROOFS = [[[0.125, 0.126, 0.130], [0.150, 0.145, 0.142], [0.105, 0.106, 0.110], [0.165, 0.150, 0.138]], [[0.33, 0.135, 0.075], [0.28, 0.115, 0.07], [0.37, 0.17, 0.10], [0.25, 0.13, 0.09]], [[0.20, 0.18, 0.15], [0.17, 0.165, 0.15]], [[0.25, 0.09, 0.06], [0.24, 0.27, 0.27], [0.13, 0.20, 0.17]]];      // slate, tiles, stone slabs, tin

// Everything that stands in a town. `ground(u, v)` is the height of the ground.
export function planTown(t, ground) { for (const _ of planSteps(t, ground)); return t.plan; }
// (the same a piece at a time: a street, then a rest)
export function* planSteps(t, ground) {
  if (t.plan) return;
  const rnd = random(t.seed * 7907), pick = l => l[Math.floor(rnd() * l.length)], M = MAP, taken = new Uint8Array(M.w * M.h);
  const streets = streetsOf(t), P = { streets, houses: [], sheds: [], walls: [], cars: [], trees: [], lines: [], taken };
  const cell = (u, v) => { const i = Math.floor((u - M.u) / M.cell), j = Math.floor((v - M.v) / M.cell); return i < 0 || j < 0 || i >= M.w || j >= M.h ? -1 : j * M.w + i; };
  const over = (u, v, w, d, c, s, f) => { for (let x = -w / 2 + 0.3; x <= w / 2; x += Math.min(1.2, w - 0.6)) for (let z = -d / 2 + 0.3; z <= d / 2; z += Math.min(1.2, d - 0.6)) if (f(cell(u + x * c - z * s, v + x * s + z * c))) return true; return false; };
  const free = (u, v, w, d, c, s) => !over(u, v, w, d, c, s, o => o < 0 || taken[o]), take = (u, v, w, d, c, s, k = 1) => over(u, v, w, d, c, s, o => { if (o >= 0) taken[o] = Math.max(taken[o], k); return false; });
  // the streets themselves, the quay, the square and the church's own ground are taken before anybody builds
  for (const s of streets) for (let d = 0, L = lengthOf(s); d <= L; d += 1.2) { const p = along(s, d), r = s.half + 0.9; for (let k = -r; k <= r; k += 1.1) { const o = cell(p.u - p.tv * k, p.v + p.tu * k); if (o >= 0) taken[o] = 2; } }
  P.square = { u: -14, v: 66, w: 46, d: 24 }; P.church = { u: -12, v: 107, w: 44, d: 25 };
  take(P.square.u, P.square.v, P.square.w, P.square.d, 1, 0, 2); take(P.church.u, P.church.v, P.church.w, P.church.d, 1, 0, 2);
  for (let u = M.u; u < M.u + M.w * M.cell; u += 1.2) for (let v = M.v; v < 38; v += 1.2) { const o = cell(u, v); if (o >= 0) taken[o] = 2; }
  const TANKS = []; for (let k = 0; k < t.tanks; k++) TANKS.push([QUAY.half + 4 - (k % 2) * 30, QUAY.back + 32 + Math.floor(k / 2) * 32]);
  for (const [u, v] of TANKS) take(u, v, 27, 27, 1, 0, 2);
  P.tanks = TANKS;
  const steep = (u, v, r) => { const a = ground(u - r, v), b = ground(u + r, v), c = ground(u, v - r), d = ground(u, v + r); return Math.max(a, b, c, d) - Math.min(a, b, c, d); };

  for (const s of streets) {
    yield;
    if (s.rank === 20 && s !== streets.find(q => q.rank === 20)) continue;
    const L = lengthOf(s);
    for (const side of [1, -1]) {
      if (s.rank === 0 && side < 0) continue;              // (the front has the quay before it)
      let left = 0, style = null;
      for (let d = 1 + rnd() * 5; d < L - 4;) {
        if (left <= 0) {                                   // a new terrace, or a pair, or one alone
          d += rnd() < 0.3 ? 0.8 : 2 + rnd() * (s.rank > 4 ? 14 : 6);
          const grand = s.rank === 0, slate = rnd() < 0.62;
          left = s.rank > 4 ? 1 + Math.floor(rnd() * 2.6) : rnd() < 0.2 ? 1 : 2 + Math.floor(rnd() * 6);
          style = { deep: grand ? 9 + rnd() * 3 : 7 + rnd() * 2.6, back: grand ? 1.6 : left > 2 ? 0.9 + rnd() * 1.2 : 1 + rnd() * 3.5, floors: grand ? 2 + Math.floor(rnd() * 2) : rnd() < 0.45 ? 1 : 2, pitch: 0.62 + rnd() * 0.45, roof: slate ? 0 : rnd() < 0.8 ? 1 : 2, tone: pick(ROOFS[slate ? 0 : 1]), alike: rnd(), stone: rnd() < 0.24, wide: 5.6 + rnd() * 3.4, wall: pick(WALLS) };
        }
        const w = style.wide * (0.88 + rnd() * 0.3) + (s.rank === 0 ? 1.5 : 0), p = along(s, d + w / 2), deep = style.deep + (style.alike > 0.6 ? 0 : (rnd() - 0.5) * 1.4);
        // (its own frame: x along its front, z from the street to its back)
        const c = p.tu * side, sn = p.tv * side, z = s.half + 1.1 + style.back + deep / 2, u = p.u - sn * z, v = p.v + c * z;
        const g = v < 262 && u > -300 && u < 300 && ground(u, v) > 3 ? ground(u, v) : 0;
        left--; d += w;
        if (!g || rnd() < 0.03 + 0.06 * Math.max(0, s.rank < 9 ? s.rank - 3 : 0) + (Math.abs(u) > 215 ? 0.18 : 0) || !free(u, v, w, deep, c, sn) || steep(u, v, 6) > 3.4) { left = Math.min(left, 0); d -= w * 0.6; continue; }
        take(u, v, w, deep, c, sn);
        const floors = style.floors + (style.alike < 0.35 && rnd() < 0.3 ? (rnd() < 0.5 && style.floors > 1 ? -1 : 1) : 0), half1 = floors === 1, gable = left === 0 && s.rank < 4 && rnd() < 0.16;      // (now and then the gable stands to the street)
        const stone = style.stone || rnd() < 0.08, brick = !stone && rnd() < 0.10, roof = style.alike > 0.4 ? style.roof : rnd() < 0.6 ? 0 : 1, tone = style.alike > 0.4 ? style.tone : pick(ROOFS[roof]), wall = stone ? pick(STONE) : brick ? pick(BRICK) : style.alike > 0.75 ? style.wall : pick(WALLS), dim = 0.88 + rnd() * 0.2;
        const H = { u, v, c, s: sn, g: Math.min(g, ground(u + 4, v), ground(u - 4, v), ground(u, v + 4), ground(u, v - 4)) + 0.15, w, d: deep, eaves: (half1 ? 3.3 : floors * 2.75 + 0.5) + rnd() * 0.5, pitch: style.pitch * (0.94 + rnd() * 0.12), wall: wall.map(x => x * dim), kind: stone ? 1 : brick ? 2 : 0, roof, tone: tone.map(x => x * (0.86 + rnd() * 0.3)), seed: 0.02 + rnd() * 0.96, floors, gable,
          shop: s.rank === 0 ? rnd() < 0.7 : s.rank < 3 && rnd() < 0.08, dormers: half1 ? 1 + Math.floor(rnd() * 2.2) : rnd() < 0.3 ? 1 : 0, chimneys: rnd() < 0.12 ? 0 : rnd() < 0.6 ? 1 : 2, rank: s.rank, alone: style.alike < 0.35 };
        P.houses.push(H);
        // what is behind it: a wing, a yard with its walls, a shed, washing, a tree
        const at = (x, z1) => [u + x * c - z1 * sn, v + x * sn + z1 * c], yard = 5.5 + rnd() * 4, [yu, yv] = at(0, deep / 2 + yard / 2 + 0.3);
        if (rnd() < 0.42) { const ww = w * (0.35 + rnd() * 0.25), wd = 2.6 + rnd() * 1.8, x = (rnd() < 0.5 ? -1 : 1) * (w - ww) / 2, [a, b] = at(x, deep / 2 + wd / 2 + 0.6); if (free(a, b, ww, wd - 1, c, sn)) { H.wing = { x, w: ww, d: wd, h: half1 ? 2.3 : 2.4 + rnd() * 2.2 }; take(a, b, ww, wd, c, sn); } }
        if (free(yu, yv, w - 0.8, yard - 1, c, sn) || (H.wing && rnd() < 0.7)) {
          const h = 1.1 + rnd() * 0.8, z0 = deep / 2, z1 = deep / 2 + yard, k = stone || rnd() < 0.6 ? 1 : rnd() < 0.5 ? 0 : 3;
          P.walls.push({ a: at(-w / 2, z0), b: at(-w / 2, z1), h, kind: k, seed: H.seed }, { a: at(-w / 2, z1), b: at(w / 2, z1), h, kind: k, seed: H.seed }); if (left <= 0) P.walls.push({ a: at(w / 2, z0), b: at(w / 2, z1), h, kind: k, seed: H.seed });
          const [su, sv] = at((rnd() < 0.5 ? -1 : 1) * (w / 2 - 1.5), z1 - 1.3);
          if (rnd() < 0.42 && free(su, sv, 2.4, 1.9, c, sn)) { P.sheds.push({ u: su, v: sv, c, s: sn, w: 2 + rnd() * 1.2, d: 1.8 + rnd() * 0.6, h: 1.9 + rnd() * 0.4, tone: pick(ROOFS[3]).map(x => x * (0.7 + rnd() * 0.5)), seed: H.seed }); take(su, sv, 2.4, 1.9, c, sn); }
          else if (rnd() < 0.30) P.lines.push({ a: at(-w / 2 + 0.6, z1 - 1), b: at(w / 2 - 0.6, z1 - 2 - rnd() * 2), seed: H.seed });
          if (rnd() < 0.20) { const [a, b] = at((rnd() - 0.5) * (w - 3), z1 - 1.8); P.trees.push([a, b, 3.2 + rnd() * 3.4, rnd()]); }
          take(yu, yv, w, yard, c, sn);
        } else if (style.back > 2.4 && rnd() < 0.5) { const [a, b] = at((rnd() < 0.5 ? -1 : 1) * w * 0.42, -deep / 2 - 1.2); P.trees.push([a, b, 2.2 + rnd() * 1.6, rnd()]); }
      }
    }
    // cars left along one kerb and then the other
    if (s.rank !== 9) for (let d = 5 + rnd() * 20, side = 1; d < L - 6; d += rnd() < 0.5 ? 5.4 + rnd() : 9 + rnd() * 34) {
      if (rnd() < 0.2) side = -side;
      const p = along(s, d), k = side * (s.half - 1.05), u = p.u - p.tv * k, v = p.v + p.tu * k;
      if (s.rank === 20 && Math.hypot(u, v) > 300 || streets.some(q => q !== s && q.pts.some(m => Math.hypot(m[0] - u, m[1] - v) < q.half + 5.5))) continue;
      const turn = rnd() < 0.5 ? 1 : -1, wry = (rnd() - 0.5) * 0.07; P.cars.push({ u, v, c: (p.tu - p.tv * wry) * turn, s: (p.tv + p.tu * wry) * turn, kind: rnd() < 0.14 ? 1 : 0, seed: 0.02 + rnd() * 0.96, tint: rnd() });
    }
  }
  for (let k = 0; k < 11; k++) { const u = P.square.u - 19 + (k % 6) * 2.9 + (k > 5 ? 20 : 0), v = P.square.v + (k > 5 ? 7 : -5); if (rnd() < 0.75) P.cars.push({ u, v, c: (rnd() - 0.5) * 0.08, s: k % 2 ? 1 : -1, kind: rnd() < 0.1 ? 1 : 0, seed: 0.02 + rnd() * 0.96, tint: rnd() }); }      // (the square, where they stand side by side)
  for (const [x, z] of [[-19, -9], [-19, 8], [-6, 10.5], [8, 10], [19, -9], [20, 7], [13, 10.5]]) P.trees.push([P.church.u + x, P.church.v + z, 5.5 + rnd() * 3, rnd()]);
  for (let u = -262; u < 226; u += 11 + rnd() * 9) if (Math.abs(u - P.square.u) > 27 && rnd() < 0.8) P.trees.push([u, 33 + rnd() * 3.5, 4.2 + rnd() * 3.4, rnd()]);      // (a row along the front, between the town and the quay)
  yield;
  // trees between the houses wherever there is room behind them, thicker toward the hill
  for (let k = 0; k < 640 && P.trees.length < 230; k++) { const u = -300 + rnd() * 600, v = 50 + Math.sqrt(rnd()) * 262, g = ground(u, v); if (g > 4 && free(u, v, 4, 4, 1, 0) && steep(u, v, 5) < 5) { P.trees.push([u, v, 3.5 + rnd() * 4.5, rnd()]); take(u, v, 3.4, 3.4, 1, 0); } }
  // farms out in the fields: a house, a barn, a wall round the yard, a tree against the wind
  P.farms = []; P.hamlet = [];
  if (t.hamlet) {                                          // a dozen houses along the road out, and their jetty
    const f = frameOf(t), [x0, z0, x1, z1] = t.hamlet.road, L = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / L, dz = (z1 - z0) / L, uv = (x, z) => [(x - t.x) * f.ax + (z - t.z) * f.az, (z - t.z) * f.ax - (x - t.x) * f.az];
    for (const side of [1, -1]) for (let d = 4 + rnd() * 14; d < L - 8;) {
      const w = 8.5 + rnd() * 4, deep = 6.6 + rnd() * 1.6, back = 9.5 + rnd() * 7, a = Math.atan2(dz, dx) + (rnd() - 0.5) * 0.5 + (side < 0 ? Math.PI : 0), x = x0 + dx * (d + w / 2) - dz * side * back, z = z0 + dz * (d + w / 2) + dx * side * back, [u, v] = uv(x, z), ca = Math.cos(a), sa = Math.sin(a), c = ca * f.ax + sa * f.az, s = sa * f.ax - ca * f.az;
      d += w + (rnd() < 0.3 ? 0.4 : 7 + rnd() * 26); const g = [[-5, -4], [5, -4], [5, 4], [-5, 4], [0, 0]].map(([p, q]) => ground(u + p, v + q));
      if (Math.min(...g) < 3 || Math.max(...g) - Math.min(...g) > 4 || side > 0 && Math.abs(x - t.hamlet.jetty[0] + 12) < 15) continue;
      const stone = rnd() < 0.4; P.hamlet.push({ u, v, c, s, g: Math.min(...g) + 0.4, w, d: deep, eaves: rnd() < 0.6 ? 3.4 : 5.6, pitch: 0.75 + rnd() * 0.3, wall: stone ? pick(STONE) : pick(WALLS.slice(0, 6)), kind: stone ? 1 : 0, roof: rnd() < 0.7 ? 0 : 1, tone: rnd() < 0.7 ? pick(ROOFS[0]) : pick(ROOFS[1]), seed: 0.02 + rnd() * 0.96, floors: 1, gable: false, shop: false, dormers: rnd() < 0.5 ? 2 : 0, chimneys: 1 + Math.floor(rnd() * 1.6), alone: true });
      const yard = rnd() * 6.28; P.trees.push([u + 9 * Math.cos(yard), v + 9 * Math.sin(yard), 4 + rnd() * 4, rnd()]);
    }
  }
  for (let k = 0; k < 13; k++) { const a = -1.25 + 2.5 * k / 12, R = 470 + rnd() * 640, u = Math.sin(a) * R, v = 150 + Math.cos(a) * R * 0.8, g = ground(u, v), th = rnd() * 6.28; if (g < 7 || g > 190) continue; P.farms.push({ u, v, g, c: Math.cos(th), s: Math.sin(th), seed: 0.02 + rnd() * 0.96, wall: pick(WALLS), stone: rnd() < 0.4 }); }
  t.plan = P;
}

// ---- the map the shaders read, four bytes a square: how much sun and how much sky reach the ground there past the houses, how far it is from
// the nearest street (metres: -6 to 10 over the byte), how much light a street lamp throws on it
export function mapJobs(t, out) {                          // the last two, which never change
  const M = MAP, near = new Float32Array(M.w * M.h).fill(10), jobs = [];
  jobs.push(() => { for (let o = 0; o < M.w * M.h; o++) { out[o * 4] = out[o * 4 + 1] = out[o * 4 + 2] = 255; out[o * 4 + 3] = 0; } });
  const stamp = (u, v, r, f) => {
    const i0 = Math.max(0, Math.floor((u - r - M.u) / M.cell)), i1 = Math.min(M.w - 1, Math.ceil((u + r - M.u) / M.cell)), j0 = Math.max(0, Math.floor((v - r - M.v) / M.cell)), j1 = Math.min(M.h - 1, Math.ceil((v + r - M.v) / M.cell));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) f(j * M.w + i, M.u + (i + 0.5) * M.cell, M.v + (j + 0.5) * M.cell);
  };
  for (const s of streetsOf(t)) jobs.push(() => {
    for (let k = 1; k < s.pts.length; k++) {
      const [a, b] = s.pts[k - 1], [c, d] = s.pts[k], du = c - a, dv = d - b, ll = du * du + dv * dv;
      stamp((a + c) / 2, (b + d) / 2, Math.sqrt(ll) / 2 + s.half + 10, (o, u, v) => { const q = Math.min(1, Math.max(0, ((u - a) * du + (v - b) * dv) / ll)), e = Math.hypot(u - a - du * q, v - b - dv * q) - s.half; if (e < near[o]) near[o] = e; });
    }
  });
  jobs.push(() => { const q = t.plan?.square; if (q) stamp(q.u, q.v, 34, (o, u, v) => { near[o] = Math.min(near[o], Math.max(Math.abs(u - q.u) - q.w / 2 + 1, Math.abs(v - q.v) - q.d / 2 + 1)); }); });
  jobs.push(() => { for (let o = 0; o < near.length; o++) out[o * 4 + 2] = Math.round(Math.min(1, Math.max(0, (near[o] + 6) / 16)) * 255); });
  jobs.push(() => { for (const [u, v, h, k] of lampsAt(t)) stamp(u, v, h * 2.6, (o, x, y) => { const e = ((x - u) ** 2 + (y - v) ** 2) / (h * h); out[o * 4 + 3] = Math.min(255, out[o * 4 + 3] + (120 + 90 * k) * Math.max(0, 1 / ((1 + e) * (1 + e)) - 0.016)); }); });
  return jobs;
}
// the first two, for one place of the sun: `sun` is the way to it along u and v and the tangent of its height. casts: [u, v, half length, half
// width, top, underside, cos, sin], all in metres above the ground they stand on
export function shadowJobs(out, casts, sun) {
  const M = MAP, C = M.cell, low = sun.tan < 0.06, jobs = [() => { for (let o = 0; o < M.w * M.h; o++) out[o * 4] = out[o * 4 + 1] = 255; }];
  const clip = (x, n) => Math.min(n, Math.max(0, Math.round(x)));
  const one = ([cx, cz, hu, hv, h, base, c, s, thin = 0]) => {
    const soft = 0.7 + h * 0.30, r = Math.abs(hu * c) + Math.abs(hv * s), q = Math.abs(hu * s) + Math.abs(hv * c), far = low ? 0 : Math.min(150, h / sun.tan + 1), ra = sun.u * c + sun.v * s, rb = sun.v * c - sun.u * s, m = thin ? 0 : soft * 2.0;
    const j0 = clip((Math.min(cz - q - m, cz - q - sun.v * far) - M.v) / C, M.h), j1 = clip((Math.max(cz + q + m, cz + q - sun.v * far) - M.v) / C + 1, M.h), i0 = clip((Math.min(cx - r - m, cx - r - sun.u * far) - M.u) / C, M.w), i1 = clip((Math.max(cx + r + m, cx + r - sun.u * far) - M.u) / C + 1, M.w);
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) {
      const dx = M.u + (i + 0.5) * C - cx, dz = M.v + (j + 0.5) * C - cz, a = dx * c + dz * s, b = dz * c - dx * s, ea = Math.max(Math.abs(a) - hu, 0), eb = Math.max(Math.abs(b) - hv, 0), d = ea + eb, o = (j * M.w + i) * 4;
      if (d < m) out[o + 1] = Math.max(60, out[o + 1] * (1 - 0.46 * Math.exp(-d / soft)));
      if (low || out[o] < 3) continue;
      let t0 = 0, t1 = 1e4;
      if (Math.abs(ra) < 1e-4) { if (ea > 0) continue; } else { const p = (-hu - a) / ra, k = (hu - a) / ra; t0 = Math.max(t0, Math.min(p, k)); t1 = Math.min(t1, Math.max(p, k)); }
      if (Math.abs(rb) < 1e-4) { if (eb > 0) continue; } else { const p = (-hv - b) / rb, k = (hv - b) / rb; t0 = Math.max(t0, Math.min(p, k)); t1 = Math.min(t1, Math.max(p, k)); }
      if (t1 <= t0) continue;
      const above = Math.min(1, Math.max(0, (h - t0 * sun.tan) / (0.5 + 0.06 * t0) + 0.5)), under = Math.min(1, Math.max(0, (t1 * sun.tan - base) / 0.6 + 0.5));
      out[o] = Math.min(out[o], 255 * (1 - above * under * Math.min(1, (t1 - t0) / 0.9)));
    }
  };
  for (let k = 0; k < casts.length; k += 24) jobs.push(() => { for (let q = k; q < Math.min(k + 24, casts.length); q++) one(casts[q]); });
  return jobs;
}
