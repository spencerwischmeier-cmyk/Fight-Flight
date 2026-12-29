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

// The streets: { pts: [[u, v], ...] about 7 m apart, half (its width halved), rank (0 the front, 1 to 6 up the hill, 9 a lane, 20 the road out), sort
// (what kind of houses stand along it: SORTS below) }. A town that grew: a crooked old middle round the church, a high street that climbs out of it, rows
// all alike built for the harbour's people, later a loop of houses in gardens, and roads that run out among the fields. Corners for a smooth line each;
// the other town is the same story told the other way round (`mirror`), with bends of its own.
const LAID = [
  ['f', 0, 4.2, [-258, 51], [-180, 46], [-60, 44], [60, 45], [170, 47], [236, 53]],
  ['m', 1, 3.1, [24, 46], [20, 82], [31, 120], [27, 152], [47, 190], [41, 232], [60, 285], [92, 340]],
  ['o', 2, 2.2, [-65, 45], [-59, 82], [-48, 118], [-33, 133], [-6, 138], [27, 152]],
  ['m', 1, 2.7, [21, 83], [58, 76], [92, 86], [128, 79], [166, 91], [206, 80], [224, 52]],
  ['o', 2, 2.3, [-59, 82], [-92, 91], [-126, 81], [-154, 84]],
  ['o', 3, 1.8, [58, 46], [63, 77], [54, 104], [70, 127], [62, 151], [46, 178]],
  ['o', 3, 1.8, [97, 46], [92, 86], [107, 112], [99, 141], [62, 151]],
  ['o', 9, 1.7, [-99, 45], [-92, 91], [-106, 117], [-86, 141], [-61, 153]],
  ['e', 3, 2.4, [-48, 118], [-63, 152], [-60, 185], [-76, 222], [-68, 268], [-90, 326]],
  ['r', 4, 2.4, [-250, 77], [-200, 82], [-154, 84]], ['r', 4, 2.4, [-252, 114], [-200, 119], [-138, 122]], ['r', 5, 2.4, [-256, 151], [-200, 156], [-134, 159], [-102, 167], [-62, 160]],
  ['v', 9, 2.2, [-250, 50], [-250, 77], [-253, 130], [-258, 182], [-248, 232], [-226, 260]], ['o', 9, 2.0, [-142, 45], [-153, 84], [-138, 122], [-133, 159], [-128, 196], [-106, 212], [-76, 222]],
  ['v', 5, 2.5, [128, 79], [143, 112], [176, 131], [214, 130], [238, 150], [242, 182]],
  ['v', 5, 2.5, [99, 141], [124, 158], [162, 168], [206, 163], [242, 182], [252, 216], [224, 247], [178, 252], [132, 240], [92, 222], [42, 216]],
  ['v', 6, 2.4, [-68, 268], [-20, 277], [28, 272], [57, 280]],
  ['e', 6, 2.8, [-68, 268], [-128, 259], [-176, 272], [-226, 260], [-312, 272]],
  ['e', 6, 2.3, [59, 284], [110, 284], [160, 296], [214, 284], [286, 304]], ['e', 6, 2.2, [242, 182], [286, 175], [326, 192]],
];
export const FIELD = { u: -12, v: 234, w: 84, d: 50 };      // the school's playing field (town-paint.js mows it)
function curve(P, step = 7) {                              // a smooth line through its corners
  const out = [], at = i => P[Math.min(P.length - 1, Math.max(0, i))];
  for (let i = 0; i < P.length - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], n = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
    for (let k = 0; k < n; k++) { const t = k / n, f = q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t); out.push([f(0), f(1)]); }
  }
  out.push(P[P.length - 1].slice(0, 2)); return out;
}
const mirror = (t, u) => (t.mirror ? -24 - u : u);
export function streetsOf(t) {
  if (t.streets) return t.streets;
  const p1 = random(t.seed * 5113)() * 6.28, bend = (u, v) => { const k = Math.min(1, Math.max(0, (Math.hypot(u + 12, (v - 90) * 1.3) - 60) / 60)) * Math.min(1, Math.max(0, (v - 50) / 40)); return [u + 5 * k * Math.sin(v / 37 + p1), v + 6 * k * Math.sin(u / 47 + p1 * 2)]; };      // (one bending of the whole plan, so what meets still meets; none by the square and the front)
  const out = LAID.map(([sort, rank, half, ...P]) => ({ pts: curve(P.map(([u, v]) => bend(mirror(t, u), v))), half, rank, sort }));
  const f = frameOf(t), uv = (x, z) => [(x - t.x) * f.ax + (z - t.z) * f.az, (z - t.z) * f.ax - (x - t.x) * f.az], made = out.length;
  for (const [x0, z0, x1, z1] of roadSegments(t)) {        // the road out of the town, as far as the map goes
    const a = uv(x0, z0), b = uv(x1, z1), n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 9));
    if (Math.hypot(...a) < 700) out.push({ pts: Array.from({ length: n + 1 }, (_, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]), half: 3.4, rank: 20, sort: 'e' });
  }
  for (const r of t.roads) {                               // (each begins at the nearest street, not in somebody's garden)
    const p = uv(...r[0]), first = out.slice(made).find(s => Math.hypot(s.pts[0][0] - p[0], s.pts[0][1] - p[1]) < 1); if (!first) continue;
    let best = null; for (const s of out.slice(0, made)) for (const q of s.pts) { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (!best || d < best.d) best = { d, q }; }
    if (best.d > 3 && best.d < 160) { const n = Math.ceil(best.d / 9); first.pts.unshift(...Array.from({ length: n }, (_, i) => [best.q[0] + (p[0] - best.q[0]) * i / n, best.q[1] + (p[1] - best.q[1]) * i / n])); }
  }
  return (t.streets = out);
}
// the street along the front as a road for life.js's cars: a corner every fifty metres, in the world's own metres
export function frontOf(t) { const s = streetsOf(t)[0], n = 10; return Array.from({ length: n + 1 }, (_, i) => { const p = along(s, lengthOf(s) * i / n), f = frameOf(t); return [t.x + f.ax * p.u - f.az * p.v, t.z + f.az * p.u + f.ax * p.v]; }); }
// ... and up through the town: the high street to the fields, and the one that winds off to the right
export const drivesOf = t => [frontOf(t), ...[[1, 6], [3, 4]].map(([k, n]) => { const s = streetsOf(t)[k], f = frameOf(t); return Array.from({ length: n + 1 }, (_, i) => { const p = along(s, lengthOf(s) * i / n); return [t.x + f.ax * p.u - f.az * p.v, t.z + f.az * p.u + f.ax * p.v]; }); })];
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
// Whoever is about: [u, v, which way they look, sort (0 the town, 1 at work on the quay, in a jacket one can see)]. In twos and threes, on the pavement of the
// high street and along the front, before the stalls, at the ships.
export function peopleOf(t) {
  if (t.people) return t.people;
  const rnd = random(t.seed * 1291), out = [], some = (u, v, n, sort, wide = 1.1) => { for (let k = 0; k < n; k++) out.push([u + (rnd() - 0.5) * wide * n, v + (rnd() - 0.5) * wide * 0.8, rnd() * 6.283, sort]); };
  for (const [k, count, to] of [[1, 17, 190], [0, 6, 1e4]]) { const s = streetsOf(t)[k], L = Math.min(lengthOf(s), to); for (let i = 0; i < count; i++) { const p = along(s, L * rnd()), z = (rnd() < 0.5 ? 1 : -1) * (s.half + 0.9); some(p.u - p.tv * z, p.v + p.tu * z, 1 + Math.floor(rnd() * 2.3), 0); } }
  for (const q of t.plan.stalls) { out.push([q.u + (q.seed - 0.5), q.v - q.s * 0.7, 0, 0]); some(q.u + (rnd() - 0.5) * 2, q.v + q.s * (2.1 + rnd() * 0.6), Math.floor(rnd() * 2.7), 0, 1.0); }
  for (const [u, v, n] of [[-110, -42, 2], [-84, -43, 1], [-62, -44, 2], [-112, -4, 2], [6, -18, 1], [40, -43, 2], [186, -70, 2], [206, -62, 1], [-222, -64, 2], [-150, -120, 1], [40, -150, 2], [60, 0, 1]]) some(u, v, n, 1, 1.6);
  return (t.people = out);
}
export function lampsAt(t) {
  if (t.lampsAt) return t.lampsAt;
  const rnd = random(t.seed * 977 + 3), out = [];
  for (const s of streetsOf(t)) {
    if (s.rank > 9) continue;
    let side = 1;
    for (let d = 6 + rnd() * 18; d < lengthOf(s); d += 27 + rnd() * 16, side = -side) { const p = along(s, d); out.push([p.u - p.tv * side * (s.half + 0.7), p.v + p.tu * side * (s.half + 0.7), s.rank === 0 ? 7.5 : 5.6, rnd()]); }
  }
  for (let u = -268; u <= 268; u += 44 + rnd() * 20) out.push([u, frontAt(u) + 5 + rnd() * 3, 9, rnd() * 0.8]);
  for (let u = -254, k = 0; u <= 262; u += 43, k++) { if (k % 6 !== 4) out.push([u + 6 * Math.sin(k * 2.4), -8.8, 8.5, (k * 0.618 + 0.1) % 0.9]); if (k % 2) out.push([u + 9 * Math.sin(k * 1.7), 24, 8.5, (k * 0.37 + 0.3) % 1]); }      // (along the harbour road and behind the warehouses, one here and there dead: by night all that ground was a black hole between the quay and the town, round 39)
  for (const [u, k] of [[-256, 0.7], [-190, 0.2], [108, 0.75], [176, 0.3], [262, 0.7]]) out.push([u, -43.5, 17, k]);      // (masts in the crane yards: work goes on at night)
  return (t.lampsAt = out);
}

const WALLS = [[0.66, 0.65, 0.61], [0.66, 0.65, 0.61], [0.70, 0.69, 0.66], [0.62, 0.57, 0.46], [0.60, 0.47, 0.27], [0.36, 0.44, 0.48], [0.58, 0.40, 0.34], [0.42, 0.46, 0.36], [0.55, 0.53, 0.49], [0.40, 0.15, 0.10]];
const STONE = [[0.30, 0.285, 0.26], [0.26, 0.25, 0.24], [0.36, 0.32, 0.26]], BRICK = [[0.33, 0.14, 0.09], [0.28, 0.13, 0.09], [0.24, 0.12, 0.09]];
const ROOFS = [[[0.125, 0.126, 0.130], [0.150, 0.145, 0.142], [0.105, 0.106, 0.110], [0.165, 0.150, 0.138]], [[0.33, 0.135, 0.075], [0.28, 0.115, 0.07], [0.37, 0.17, 0.10], [0.25, 0.13, 0.09], [0.19, 0.105, 0.08], [0.21, 0.13, 0.10]], [[0.20, 0.18, 0.15], [0.17, 0.165, 0.15]], [[0.25, 0.09, 0.06], [0.24, 0.27, 0.27], [0.13, 0.20, 0.17]]];      // slate, tiles (new, and dark with age), stone slabs, tin
// The kinds of building there are: f along the front, m the high street, o the old middle, r the rows, v houses in gardens, e the last ones among the fields. Each
// [least, and how much more]: gap before a run, how many in a run, width, depth, set back; then the shares of one, two, three and four floors; how steep the roof, and
// the shares of: gable to the street, hipped roof, slate, stone wall, brick wall, shop below; last how far each is turned and set out of line, and how alike a run is.
const SORTS = {
  f: { gap: [0.4, 1.6], run: [2, 5], wide: [7.4, 5.6], deep: [9, 3.5], back: [1.4, 0.3], floors: [0, 0.22, 0.50, 0.28], pitch: [0.72, 0.42], gable: 0.36, hip: 0.20, slate: 0.55, stone: 0.30, brick: 0.12, shop: 0.72, askew: 0.02, jog: 0.3, alike: 0.10 },
  m: { gap: [0.4, 3], run: [2, 6], wide: [5.8, 4], deep: [7.6, 2.6], back: [0.5, 1.2], floors: [0.04, 0.58, 0.36, 0.02], pitch: [0.72, 0.4], gable: 0.20, hip: 0.10, slate: 0.55, stone: 0.28, brick: 0.12, shop: 0.36, askew: 0.04, jog: 0.7, alike: 0.18 },
  o: { gap: [0.4, 2.6], run: [2, 7], wide: [4.7, 3.4], deep: [6.6, 2.6], back: [0.1, 0.9], floors: [0.24, 0.56, 0.20, 0], pitch: [0.86, 0.42], gable: 0.27, hip: 0.03, slate: 0.60, stone: 0.42, brick: 0.05, shop: 0.07, askew: 0.10, jog: 1.0, alike: 0.05 },
  r: { gap: [2.6, 3], run: [7, 6], wide: [5.5, 0.5], deep: [7.4, 0.5], back: [1.0, 0.4], floors: [0, 1, 0, 0], pitch: [0.70, 0.12], gable: 0, hip: 0, slate: 0.55, stone: 0.10, brick: 0.60, shop: 0, askew: 0, jog: 0, alike: 1 },
  v: { gap: [5, 9], run: [1, 1.3], wide: [8, 4.6], deep: [7.6, 2.6], back: [4, 4.5], floors: [0.45, 0.55, 0, 0], pitch: [0.52, 0.36], gable: 0.16, hip: 0.42, slate: 0.42, stone: 0.10, brick: 0.22, shop: 0, askew: 0.10, jog: 2.4, alike: 0.45 },
  e: { gap: [11, 34], run: [1, 1.2], wide: [8, 5], deep: [6.8, 2.4], back: [3, 9], floors: [0.60, 0.40, 0, 0], pitch: [0.70, 0.36], gable: 0.22, hip: 0.12, slate: 0.55, stone: 0.34, brick: 0.08, shop: 0, askew: 0.40, jog: 5, alike: 0.3 },
};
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
  yield;
  for (const [k, s] of streets.entries()) for (let d = 0, L = lengthOf(s), _ = k % 7 === 6 ? yield : 0; d <= L; d += 1.2) { const p = along(s, d), r = s.half + 0.9; for (let k = -r; k <= r; k += 1.1) { const o = cell(p.u - p.tv * k, p.v + p.tu * k); if (o >= 0) taken[o] = 2; } }
  yield;
  P.square = { u: -14, v: 66, w: 46, d: 24 }; P.church = { u: -12, v: 107, w: 44, d: 25 };
  take(P.square.u, P.square.v, P.square.w, P.square.d, 1, 0, 2); take(P.church.u, P.church.v, P.church.w, P.church.d, 1, 0, 2);
  for (let u = M.u; u < M.u + M.w * M.cell; u += 1.2) for (let v = M.v; v < 38; v += 1.2) { const o = cell(u, v); if (o >= 0) taken[o] = 2; }
  const TANKS = []; for (let k = 0; k < t.tanks; k++) TANKS.push([QUAY.half + 4 - (k % 2) * 30, QUAY.back + 32 + Math.floor(k / 2) * 32]);
  for (const [u, v] of TANKS) take(u, v, 27, 27, 1, 0, 2);
  P.tanks = TANKS;
  const steep = (u, v, r) => { const a = ground(u - r, v), b = ground(u + r, v), c = ground(u, v - r), d = ground(u, v + r); return Math.max(a, b, c, d) - Math.min(a, b, c, d); };

  // what is larger than a house: { what, u, v, w, d, c, s, g } (town-near.js builds them), each with the ground it needs round it
  P.big = [];
  const large = (what, u, v, w, d, turn = 0, room = 3) => { u = mirror(t, u); if (t.mirror) turn = -turn; const c = Math.cos(turn), s1 = Math.sin(turn), g = [[0, 0], [-w / 2, 0], [w / 2, 0], [0, d / 2], [0, -d / 2]].map(([x, z]) => ground(u + x * c - z * s1, v + x * s1 + z * c)), lo = Math.min(...g); if (lo < 3 || Math.max(...g) - lo > 3.5 || !free(u, v, w, d, c, s1)) return; take(u, v, w + room, d + room, c, s1, 2); P.big.push({ what, u, v, w, d, c, s: s1, g: lo + 0.3, seed: 0.05 + 0.9 * rnd() }); };
  large('hall', -49, 66, 15, 12, Math.PI / 2, 1); large('school', -10, 185, 50, 12, 0, 5);
  take(FIELD.u, FIELD.v, FIELD.w + 4, FIELD.d + 4, 1, 0, 2);
  large('flats', 156, 206, 30, 11, 0.12, 9); large('flats', 196, 211, 30, 11, -0.10, 9); large('flats', -166, 224, 34, 11, 0.2, 9); large('works', -213, 215, 36, 20, 0.12, 5); large('chapel', 118, 122, 9, 17, 0.3, 4);

  yield;
  const roll = (S, k) => S[k][0] + rnd() * S[k][1];
  // (round 27: a quarter was built in the same years with roofs from the same quarry or the same kiln: slate prevails here, red tile there, and each has its few tones. Every house with dice of its own, a town from 400 m was
  // confetti. Dice apart from the plan's, so that not a house moves)
  const dice2 = random(t.seed * 431 + 7), unit = x => Math.max(0, Math.min(1, x)), roofOf = (S, u, v) => { const a = dice2(), b = dice2(), roof = a < unit(S.slate + 0.62 * Math.sin(u / 58 + t.seed * 1.7) * Math.cos(v / 49 + t.seed) + 0.20 * Math.sin((u - v) / 31 + 2)) ? (dice2() < 0.88 ? 0 : 2) : 1, list = ROOFS[roof], k = 0.80 + 0.34 * dice2();
    return [roof, list[Math.floor(unit(0.5 + 0.42 * Math.sin(u / 83 + v / 67 + t.seed) + (b - 0.5) * 0.45) * (list.length - 0.01))].map(x => x * k)]; };
  for (const s of streets) {
    yield;
    if (s.rank === 20 && s !== streets.find(q => q.rank === 20)) continue;
    const L = lengthOf(s), S = SORTS[s.sort];
    for (const side of [1, -1]) {
      if (s.rank === 0 && side < 0) continue;              // (the front has the quay before it)
      let left = 0, style = null, run = [];
      const ended = () => { if (run.length > 1) { const a = run[0], b = run[run.length - 1]; a.far = { u: (a.u + b.u) / 2, v: (a.v + b.v) / 2, w: run.length * a.w, g: Math.min(a.g, b.g) }; for (const q of run.slice(1)) q.far = 0; } run = []; };      // (a row all alike is one long house from afar)
      for (let d = 1 + rnd() * 5; d < L - 4;) {
        if (left <= 0) {                                   // a new terrace, or a pair, or one alone
          ended(); d += roll(S, 'gap');
          const slate = rnd() < S.slate; left = Math.floor(roll(S, 'run'));
          style = { deep: roll(S, 'deep'), back: roll(S, 'back'), pitch: roll(S, 'pitch'), roof: slate ? (rnd() < 0.86 ? 0 : 2) : 1, tone: null, alike: rnd() < S.alike, wide: roll(S, 'wide'), wall: pick(WALLS), stone: rnd() < S.stone, brick: rnd() < S.brick, floors: 0, dim: 0.85 + 0.25 * rnd(), old: 0.72 + 0.5 * rnd(), stack: 0.02 + rnd() * 0.96 }; style.tone = pick(ROOFS[style.roof]);
        }
        const same = style.alike, row = s.sort === 'r', w = same ? style.wide : roll(S, 'wide'), p = along(s, d + w / 2), deep = style.deep + (same ? 0 : (rnd() - 0.5) * 1.2);
        // (its own frame: x along its front, z from the street to its back)
        const turn = (rnd() - 0.5) * S.askew, ca = Math.cos(turn), sa = Math.sin(turn), c0 = p.tu * side, s0 = p.tv * side, c = c0 * ca - s0 * sa, sn = s0 * ca + c0 * sa, z = s.half + 1.1 + style.back + (rnd() < 0.5 ? rnd() * S.jog : 0) + deep / 2, u = p.u - s0 * z, v = p.v + c0 * z;
        const g = v < 338 && u > -322 && u < 322 && ground(u, v) > 3 ? ground(u, v) : 0;
        left--; d += w;
        if (!g || !row && rnd() < 0.03 || !free(u, v, w, deep, c, sn) || steep(u, v, 6) > 3.4) { left = Math.min(left, 0); d -= w * 0.6; continue; }
        take(u, v, w, deep, c, sn);
        const r1 = rnd(), F = S.floors, floors = same && style.floors ? style.floors : (style.floors = r1 < F[0] ? 1 : r1 < F[0] + F[1] ? 2 : r1 < F[0] + F[1] + F[2] ? 3 : 4), half1 = floors === 1;
        const gable = !same && rnd() < S.gable, stone = same ? style.stone : rnd() < S.stone, brick = !stone && (same ? style.brick : rnd() < S.brick), roof = same || rnd() < 0.45 ? style.roof : rnd() < S.slate ? 0 : 1, tone = same ? style.tone : pick(ROOFS[roof]), wall = same && style.kept ? style.kept : (style.kept = stone ? pick(STONE) : brick ? pick(BRICK) : same ? style.wall : pick(WALLS)), dim = same ? style.dim : 0.80 + rnd() * 0.3, old = same ? style.old * (0.95 + 0.1 * rnd()) : 0.70 + rnd() * 0.55;
        const hip = !gable && !row && rnd() < S.hip && w > deep * 0.8;
        const H = { u, v, c, s: sn, g: Math.min(g, ground(u + 4, v), ground(u - 4, v), ground(u, v + 4), ground(u, v - 4)) + 0.15, w, d: deep, eaves: (half1 ? 3.0 : floors * 2.75 + 0.4) + (same ? 0.3 : rnd() * 0.7), pitch: style.pitch * (same ? 1 : 0.90 + rnd() * 0.2), wall: wall.map(x => x * dim), kind: stone ? 1 : brick ? 2 : 0, roof, tone: tone.map(x => x * old), seed: 0.02 + rnd() * 0.96, floors, gable, hip,
          shop: rnd() < S.shop * (s.rank === 1 && Math.hypot(u + 12, v - 90) > 130 ? 0.15 : 1), dormers: row || hip ? 0 : half1 ? (rnd() < 0.7 ? 1 + Math.floor(rnd() * 2.2) : 0) : rnd() < 0.24 ? 1 + Math.floor(rnd() * w / 6) : 0, chimneys: row ? 1 : rnd() < 0.12 ? 0 : rnd() < 0.66 ? 1 : 2, rank: s.rank, alone: s.sort === 'v' || s.sort === 'e' };
        { const r2 = same || !style.over || dice2() < 0.55 ? style.over ??= roofOf(S, u, v) : roofOf(S, u, v); H.roof = r2[0]; H.tone = r2[1]; }
        if (row) { H.seed = Math.floor(style.stack * 100) / 100 + 0.0039 * (run.length + 1); const q = run[run.length - 1]; if (q) { q.shut = (q.shut ?? 0) | (side > 0 ? 2 : 1); H.shut = side > 0 ? 1 : 2; } run.push(H); }      // (shut: which of its ends stands against a neighbour's)
        P.houses.push(H);
        // what is behind it: a wing, a yard with its walls, a shed, washing, a tree
        const garden = H.alone, at = (x, z1) => [u + x * c - z1 * sn, v + x * sn + z1 * c], yard = garden ? 8 + rnd() * 7 : 4.6 + rnd() * 4, [yu, yv] = at(0, deep / 2 + yard / 2 + 0.3);
        if (rnd() < (row ? 0.25 : 0.42)) { const ww = w * (0.35 + rnd() * 0.25), wd = 2.6 + rnd() * 1.8, x = (rnd() < 0.5 ? -1 : 1) * (w - ww) / 2, [a, b] = at(x, deep / 2 + wd / 2 + 0.6); if (free(a, b, ww, wd - 1, c, sn)) { H.wing = { x, w: ww, d: wd, h: half1 ? 2.3 : 2.4 + rnd() * 2.2 }; take(a, b, ww, wd, c, sn); } }
        if (free(yu, yv, w - 0.8, yard - 1, c, sn) || (H.wing && rnd() < 0.7)) {
          const h = garden ? 1.3 + rnd() * 0.7 : 1.1 + rnd() * 0.8, z0 = deep / 2, z1 = deep / 2 + yard, k = garden ? (rnd() < 0.72 ? 4 : 3) : stone || rnd() < 0.6 ? 1 : rnd() < 0.5 ? 0 : 3, wide = garden ? w / 2 + 1.5 + rnd() * 2 : w / 2;
          if (garden && rnd() < 0.7) P.walls.push({ a: at(-wide, z0 - 3), b: at(-wide, z1), h, kind: k, seed: H.seed }); else if (!garden && (!row || run.length % 3 === 1)) P.walls.push({ a: at(-w / 2, z0), b: at(-w / 2, z1), h, kind: k, seed: H.seed });
          if (rnd() < 0.8) P.walls.push({ a: at(-wide, z1), b: at(wide, z1), h, kind: k, seed: H.seed }); if (left <= 0 && !garden) P.walls.push({ a: at(w / 2, z0), b: at(w / 2, z1), h, kind: k, seed: H.seed });
          const [su, sv] = at((rnd() < 0.5 ? -1 : 1) * (w / 2 - 1.5), z1 - 1.3);
          if (rnd() < 0.36 && free(su, sv, 2.4, 1.9, c, sn)) { P.sheds.push({ u: su, v: sv, c, s: sn, w: 2 + rnd() * 1.2, d: 1.8 + rnd() * 0.6, h: 1.9 + rnd() * 0.4, tone: pick(ROOFS[3]).map(x => x * (0.7 + rnd() * 0.5)), seed: H.seed }); take(su, sv, 2.4, 1.9, c, sn); }
          else if (rnd() < 0.22) P.lines.push({ a: at(-w / 2 + 0.6, z1 - 1), b: at(w / 2 - 0.6, z1 - 2 - rnd() * 2), seed: H.seed });
          if (rnd() < (garden ? 0.75 : 0.20)) { const [a, b] = at((rnd() - 0.5) * (w - 3), z1 - 1.8); P.trees.push([a, b, 3.2 + rnd() * (garden ? 5 : 3.4), rnd()]); }
          take(yu, yv, w, yard, c, sn);
        }
        if (garden || style.back > 2.4 && rnd() < 0.5) for (const e of [-1, 1]) if (rnd() < 0.5) { const [a, b] = at(e * (w / 2 + 1 + rnd()), -deep / 2 - 1 - rnd()); if (free(a, b, 1.2, 1.2, 1, 0)) P.trees.push([a, b, garden ? 2.2 + rnd() * 4.6 : 2.2 + rnd() * 1.6, rnd()]); }
      }
      ended();
    }
    // cars left along one kerb and then the other
    if (s.rank !== 9 && s.half > 2) for (let d = 5 + rnd() * 20, side = 1; d < L - 6; d += rnd() < 0.5 ? 5.4 + rnd() : 9 + rnd() * 34) {
      if (rnd() < 0.2) side = -side;
      const p = along(s, d), k = side * (s.half - 1.05), u = p.u - p.tv * k, v = p.v + p.tu * k;
      if (s.rank === 20 && Math.hypot(u, v) > 300 || streets.some(q => q !== s && q.pts.some(m => Math.hypot(m[0] - u, m[1] - v) < q.half + 5.5))) continue;
      const turn = rnd() < 0.5 ? 1 : -1, wry = (rnd() - 0.5) * 0.07; P.cars.push({ u, v, c: (p.tu - p.tv * wry) * turn, s: (p.tv + p.tu * wry) * turn, kind: rnd() < 0.14 ? 1 : 0, seed: 0.02 + rnd() * 0.96, tint: rnd() });
    }
  }
  for (let k = 0; k < 11; k++) { const u = P.square.u - 19 + (k % 6) * 2.9 + (k > 5 ? 20 : 0), v = P.square.v + (k > 5 ? 7 : -5); if (rnd() < 0.75) { const q = { u, v, c: (rnd() - 0.5) * 0.08, s: k % 2 ? 1 : -1, kind: rnd() < 0.1 ? 1 : 0, seed: 0.02 + rnd() * 0.96, tint: rnd() }; if (k > 5) P.cars.push(q); } }      // (the square, where they stand side by side: on one side of it, the other is the market's)
  { const own = random(t.seed * 733); P.stalls = []; for (let k = 0; k < 18; k++) if (own() < 0.84) P.stalls.push({ u: P.square.u - 19.5 + (k % 9) * 4.5 + own() * 0.5, v: P.square.v + (k > 8 ? -1.2 : -7.4) + own() * 0.4, s: k > 8 ? -1 : 1, seed: own() }); }
  for (const [x, z] of [[-19, -9], [-19, 8], [-6, 10.5], [8, 10], [19, -9], [20, 7], [13, 10.5]]) P.trees.push([P.church.u + x, P.church.v + z, 5.5 + rnd() * 3, rnd()]);
  for (let u = -254; u < 226; u += 8 + rnd() * 9) if (Math.abs(u - P.square.u) > 27 && rnd() < 0.86) P.trees.push([u, 33 + rnd() * 3.5, 4.2 + rnd() * 3.8, rnd()]);      // (a row along the front, between the town and the quay)
  for (const k of [1, 17]) { const s = streets[k]; for (let d = k === 1 ? 150 : 8, side = 1; d < lengthOf(s) - 4; d += 7 + rnd() * 6, side = -side) { const p = along(s, d), z = side * (s.half + 1.9), u = p.u - p.tv * z, v = p.v + p.tu * z; if (free(u, v, 1.2, 1.2, 1, 0) && rnd() < 0.85) { P.trees.push([u, v, 5.5 + rnd() * 3, 0.1 + 0.55 * rnd()]); take(u, v, 2, 2, 1, 0); } } }      // (planted along the high street where it leaves the middle, and along the road to the fields)
  for (let k = 0; k < 26; k++) { const side = k % 4, q = rnd() - 0.5, u = FIELD.u + (side < 2 ? q * FIELD.w : (side === 2 ? 1 : -1) * (FIELD.w / 2 + 3)), v = FIELD.v + (side < 2 ? (side ? 1 : -1) * (FIELD.d / 2 + 3) : q * FIELD.d); const o = cell(u, v); if (o >= 0 && !taken[o] || side === 1) P.trees.push([u, v, 5 + rnd() * 4.5, rnd()]); }      // (round the playing field)
  yield;
  // trees between the houses wherever there is room behind them, thicker toward the hill, in clumps
  for (let k = 0; k < 1500 && P.trees.length < 440; k++) { if (k % 400 === 399) yield; const u = -315 + rnd() * 630, v = 50 + Math.sqrt(rnd()) * 288; if (Math.sin(u / 23 + 1) + Math.sin(v / 19) + Math.sin((u + v) / 41) < 1.6 * rnd() - 0.5) continue; const g = ground(u, v); if (g > 4 && free(u, v, 4, 4, 1, 0) && steep(u, v, 5) < 5) { P.trees.push([u, v, 3.2 + rnd() * 5.6, rnd()]); take(u, v, 3.0, 3.0, 1, 0); } }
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
      // (stamp(), written out: nearly all of a town's map is this)
      const u0 = (a + c) / 2, v0 = (b + d) / 2, r = Math.sqrt(ll) / 2 + s.half + 10, i0 = Math.max(0, Math.floor((u0 - r - M.u) / M.cell)), i1 = Math.min(M.w - 1, Math.ceil((u0 + r - M.u) / M.cell)), j0 = Math.max(0, Math.floor((v0 - r - M.v) / M.cell)), j1 = Math.min(M.h - 1, Math.ceil((v0 + r - M.v) / M.cell));
      for (let j = j0; j <= j1; j++) for (let i = i0, o = j * M.w + i0, v = M.v + (j + 0.5) * M.cell; i <= i1; i++, o++) { const u = M.u + (i + 0.5) * M.cell, q = Math.min(1, Math.max(0, ((u - a) * du + (v - b) * dv) / ll)), x = u - a - du * q, y = v - b - dv * q, e = Math.sqrt(x * x + y * y) - s.half; if (e < near[o]) near[o] = e; }
    }
  });
  jobs.push(() => { const q = t.plan?.square; if (q) stamp(q.u, q.v, 34, (o, u, v) => { near[o] = Math.min(near[o], Math.max(Math.abs(u - q.u) - q.w / 2 + 1, Math.abs(v - q.v) - q.d / 2 + 1)); }); });
  jobs.push(() => { for (let o = 0; o < near.length; o++) out[o * 4 + 2] = Math.round(Math.min(1, Math.max(0, (near[o] + 6) / 16)) * 255); });
  jobs.push(() => { for (const [u, v, h, k] of lampsAt(t)) stamp(u, v, h * 2.6, (o, x, y) => { const e = ((x - u) ** 2 + (y - v) ** 2) / (h * h); out[o * 4 + 3] = Math.min(255, out[o * 4 + 3] + (120 + 90 * k) * Math.max(0, 1 / ((1 + e) * (1 + e)) - 0.016)); }); });
  jobs.push(() => { for (const h of t.plan?.houses ?? []) if (h.shop) stamp(h.u + h.s * (h.d / 2 + 1.8), h.v - h.c * (h.d / 2 + 1.8), 9, (o, x, y) => { const e = ((x - h.u - h.s * (h.d / 2 + 1.8)) ** 2 + (y - h.v + h.c * (h.d / 2 + 1.8)) ** 2) / 14; out[o * 4 + 3] = Math.min(255, out[o * 4 + 3] + 75 * Math.max(0, 1 / ((1 + e) * (1 + e)) - 0.02)); }); });      // (and what falls out of the shop windows on the pavement)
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
  for (let k = 0; k < casts.length; k += 2) jobs.push(() => { for (let q = k; q < Math.min(k + 2, casts.length); q++) one(casts[q]); });      // (24 at a time were 12 ms and more of one frame, eight still so with a low sun)
  return jobs;
}
