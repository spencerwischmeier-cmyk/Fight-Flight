// Where WORKS' things stand in Halcyon (act 7): the Six, the Long One, the Loop, the railway, landmarks, docks. Plain numbers, no three.js, no page: missions, tests and the land may read it. Metres from the country's middle, x east, z south, heights over the sea.
// `a` is a builder's turn: its own u lies along (cos a, sin a), its v along (-sin a, cos a). `h` is the game's heading: toward (-sin h, -cos h).
import { riverX, RIVER, BRIDGES, LOOP as LOOP1, LONG_ONE, LEVEL, landmark, inRiver } from './city-plan.js';          // (LAND's plan: the same numbers for everybody)
export { riverX };
export const STREET = LEVEL.stacks, DOCK = LEVEL.ironside, WIDE = RIVER.wide;          // metres over the water: the level of the Stacks and the Glasshouse; of Ironside; how wide the river is
export const spotAt = (o, u, v) => { const c = Math.cos(o.a ?? 0), s = Math.sin(o.a ?? 0); return [o.x + u * c - v * s, o.z + u * s + v * c]; };
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v, ease = t => { t = clamp01(t); return t * t * (3 - 2 * t); };

// ---- a line of points made round at its corners, as a list of [x, y, z, metres along]; its heights are written after
export function roundLine(pts, r, step = 40, closed = false) {
  const P = [], n = pts.length, at = i => pts[(i + n) % n]; const push = (x, z) => { const l = P.at(-1); if (!l || Math.hypot(l[0] - x, l[2] - z) > 1) P.push([x, 0, z, 0]); };
  for (let i = 0; i < n; i++) {
    const b = at(i); if (!closed && (i === 0 || i === n - 1)) { push(b[0], b[1]); continue; } const a = at(i - 1), c = at(i + 1), la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]), k = Math.min(b[2] ?? r, la * 0.48, lc * 0.48);
    const p = [b[0] + (a[0] - b[0]) / la * k, b[1] + (a[1] - b[1]) / la * k], q = [b[0] + (c[0] - b[0]) / lc * k, b[1] + (c[1] - b[1]) / lc * k], m = Math.max(2, Math.ceil(k * 1.6 / 60)); for (let j = 0; j <= m; j++) { const t = j / m, u = 1 - t; push(p[0] * u * u + 2 * b[0] * u * t + q[0] * t * t, p[1] * u * u + 2 * b[1] * u * t + q[1] * t * t); }
  }
  if (closed) P.push([P[0][0], 0, P[0][2], 0]); const out = []; let s = 0; for (let i = 0; i < P.length; i++) { const p = P[i]; if (i) { const q = P[i - 1], l = Math.hypot(p[0] - q[0], p[2] - q[2]), m = Math.max(1, Math.round(l / step)); for (let j = 1; j <= m; j++) out.push([q[0] + (p[0] - q[0]) * j / m, 0, q[2] + (p[2] - q[2]) * j / m, s + l * j / m]); s += l; } else out.push([p[0], 0, p[2], 0]); } return out;
}
// a place on such a line: out = { x, y, z, a (a builder's turn along it) }
export function onLine(L, s, out = {}) { let lo = 0, hi = L.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (L[m][3] <= s) lo = m; else hi = m; } const p = L[lo], q = L[hi], t = clamp01((s - p[3]) / (q[3] - p[3] || 1)); out.x = p[0] + (q[0] - p[0]) * t; out.y = p[1] + (q[1] - p[1]) * t; out.z = p[2] + (q[2] - p[2]) * t; out.a = Math.atan2(q[2] - p[2], q[0] - p[0]); return out; }

// ---- the Six. half: from the middle to the bank; top(u): the road over the water, u metres east of the middle; under: how far its lowest iron hangs below that; wide: the deck
const six = (n, kind, under, top, end) => { const b = BRIDGES[n - 1]; return { n, name: b.name, kind, x: b.x, z: b.z, a: b.a, half: Math.hypot(b.to[0] - b.x, b.to[1] - b.z) - 40, wide: b.wide, under, top, end }; };
const ramp = (u, from, to, y0, y1) => y0 + (y1 - y0) * clamp01((Math.abs(u) - from) / (to - from));
export const SIX = [
  six(1, 'draw', 4, u => ramp(u, 96, 300, 18.5, STREET + 0.6), 300),
  six(2, 'arch', 6, u => Math.abs(u) < 250 ? 68 : ramp(u, 250, 740, 68, STREET + 0.6), 740),
  six(3, 'stone', 6, u => Math.abs(u) < 262 ? 58 - 18 * (u / 262) ** 2 : ramp(u, 262, 560, 40, STREET + 0.6), 560),
  six(4, 'pylon', 4, u => Math.abs(u) < 240 ? 56 - 10 * (u / 240) ** 2 : ramp(u, 240, 640, 46, STREET + 0.6), 640),
  six(5, 'rail', 4, () => 54, 290),
  six(6, 'girder', 7, u => Math.abs(u) < 260 ? 77 : ramp(u, 260, 700, 77, 34), 700),
];
export const bridge = n => SIX[n - 1];
// the drawbridge: two leaves, each `leaf` metres long, turn about `hinge` metres from the middle; between the towers a ship of 100 m goes through
export const DRAW = { hinge: 66, leaf: 65, up: 1.28, tower: 78, high: 58 };
// two pins hold the leaves shut (mission 69): one on each pier's river side, just under the deck
export const PINS = [-1, 1].map(s => ({ x: bridge(1).x + s * 62, y: 15, z: bridge(1).z + 17 }));
// the Third's arches: [middle, half its width, its crown over the water]
export const ARCHES = [[0, 60, 48], [-111, 40, 40], [111, 40, 40], [-200, 34, 30], [200, 34, 30]];
export const FOURTH = { foot: [-232, 30], high: 240, lean: 62 };          // the pylon stands on the west bank and leans back, away from the river

// ---- the Long One
export const LONG = { deck: 84, under: 7, wide: 40, high: 340, towers: LONG_ONE.towers, bell: LONG_ONE.points[3], foot: 47, head: 17, leg: 13 };
export const LONG_LINE = (() => { const L = roundLine([[-7900, 2872], ...LONG_ONE.points.map(p => [p[0], p[1], 200]), [6500, 3078]], 60, 50); for (const p of L) p[1] = LONG.deck; return L; })();
// the ropes' height along it: [metres along the line, height] at anchors, towers and between them
export const LONG_SPANS = (() => { const s = (x, z) => { let b = 0, d = 1e9; for (const p of LONG_LINE) { const e = Math.hypot(p[0] - x, p[2] - z); if (e < d) { d = e; b = p[3]; } } return b; }, T = LONG.towers.map(([x, z]) => s(x, z)), e0 = s(-7050, 3027), e1 = s(5650, 3224), b = s(...LONG.bell); return { T, bell: b, ends: [e0, e1], spans: [[e0, T[0], 86, 334, 30], [T[0], T[1], 334, 334, 0], [T[1], b - 150, 334, 86, 30], [b + 150, T[2], 86, 334, 30], [T[2], T[3], 334, 334, 0], [T[3], e1, 334, 86, 30]] }; })();
export function ropeY(span, s) { const [a, b, ya, yb, sag] = span, t = clamp01((s - a) / (b - a)); if (ya === yb) { const low = LONG.deck + 7; return low + (ya - low) * (2 * t - 1) ** 2; } return ya + (yb - ya) * t - 4 * sag * t * (1 - t); }

// ---- the Loop: an elevated freeway; [x, z], and how high its road lies
export const LOOP = (() => { const P = LOOP1.points, n = P.length, L = roundLine(P, 240, 80, true); for (const p of L) { let d = 1e9; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], ex = b[0] - a[0], ez = b[1] - a[1], t = clamp01(((p[0] - a[0]) * ex + (p[2] - a[1]) * ez) / (ex * ex + ez * ez)), q = Math.hypot(p[0] - a[0] - ex * t, p[2] - a[1] - ez * t); if (q < d) { d = q; const y = a[2] + (b[2] - a[2]) * t; p[1] = y + (p[2] > -1000 ? 0.5 * Math.max(0, y - 40) : 0); } } } return L; })(), LOOP_WIDE = LOOP1.wide;          // (at the river's mouth higher than the plan: the Morrow's mast must get as far as the Second)

// ---- the elevated railway: down the middle of Third Avenue, under the Loop, up to the Fifth Bridge, east to the Terraces
export const RAIL = (() => { const f = bridge(5), L = roundLine([[0, -650], [0, -5560], [f.x - 290, -6300, 420], [f.x + 420, -6300, 700], [4400, -6700]], 420, 36); const i0 = L.findIndex(p => p[2] < -5960), i1 = L.findIndex(p => p[0] > f.x - 300), s0 = L[i0][3], s1 = L[i1][3]; for (const p of L) p[1] = 25 + 29 * clamp01((p[3] - s0) / (s1 - s0)) + 14 * clamp01((p[0] - 2600) / 1500); return L; })();
export const STATIONS = [-1100, -2250, -3750, -5000].map(z => ({ x: 0, z, y: 25 }));

// ---- landmarks
export const HALL = { x: -1500, z: -5650, a: 0, y: STREET, half: [105, 62], drum: 26, high: 112 };
export const TOWER = { x: -900, z: -5450, y: STREET, high: 190, room: 176, r: 11 };                          // Dispatch's: a round room on a tall stalk
export const LADY = { x: -6200, z: -2300, a: 0, y: LEVEL.oldwater, long: 130, wide: 44, high: 150 };                          // the Old Lady: her two towers look west
export const MERCY = { x: -6300, z: -7800, a: 0.12, y: 240, rows: 9, half: [120, 26] };
export const PIER = { x: -4400, z0: 60, z1: 930, wide: 46, y: 7, head: 74 };
export const WHEEL = { x: -4400, z: 860, r: 74, y: 87, wide: 16 };                                          // 160 m high; it stands across the pier: its axis lies east and west
export const STACKS4 = { x: 7400, z: -3500, y: DOCK, at: [-150, -50, 50, 150], high: 260, r: 11 };          // the Candlesticks
export const GASHOLDERS = [[8750, -2050, 34, 46], [8860, -2130, 30, 38], [8770, -2190, 26, 52]];
export const CRANES = [...[110, 300, 490, 990, 1180, 1370, 1560, 1750].map(z => ({ x: 5622, z, a: Math.PI })), ...[6060, 6480, 6900].map(x => ({ x, z: 42, a: -Math.PI / 2 })), ...[6060, 6480, 6900].map(x => ({ x, z: 598, a: Math.PI / 2 }))];      // where their arms reach: out over the water
export const POWER_BARGE = { x: 6480, z: -118, a: 0 };          // the barge of mission 64 lies in Ironside's northern basin
export const BELL = { x: -600, z: 4260, y: 30, half: [170, 105], tower: 44 };
export const LIGHT = { x: -9000, z: 2300, high: 46 };
export const STADIUM = { x: -700, z: -7900, y: STREET, a: 0.2, half: [128, 104], high: 44 };
export const FIELD = { x: -11800, z: 6200, long: 3000 };
export const LANDING = { x: 700, z: -3000 };                                          // Founders' Landing, where the Morrow ties up
// Mercy General: blocks of [u, v, half along, half across, how high]
export const MERCY_BLOCKS = [[0, 0, 120, 15, 36], [-78, 38, 15, 40, 29], [78, 38, 15, 40, 29], [0, 34, 20, 24, 22], [0, -4, 17, 17, 56]];

// is a place over the river (or the bay's mouth of it), so that no pillar can stand there?
const slope = z => (riverX(z + 60) - riverX(z - 60)) / 120;
export const overRiver = (x, z, more = 14) => z < -500 && Math.abs(x - riverX(z)) < WIDE / 2 / Math.cos(Math.atan(slope(z))) + more || z >= -505 && Math.abs(x - 1000) < 262;

// ---- all of it that is hit and is there from the start. T: { solid(x, z, r, foot, top), box({ x, z, a }, hu, hv, foot, top) }
export const HITS = {};          // (what may open or fall: HITS.leaves, by side)
export function lay({ solid, box }) {
  const along = (L, hv, under, topOver = 1.2, from = 0, to = 1e9) => { for (let i = 1; i < L.length; i++) { const p = L[i - 1], q = L[i]; if (q[3] < from || p[3] > to) continue; box({ x: (p[0] + q[0]) / 2, z: (p[2] + q[2]) / 2, a: Math.atan2(q[2] - p[2], q[0] - p[0]) }, (q[3] - p[3]) / 2 + 1, hv, Math.min(p[1], q[1]) - under, Math.max(p[1], q[1]) + topOver); } };
  for (const b of SIX) { const st = 20; for (let u = -b.end; u < b.end - 1; u += st) { if (b.n === 1 && Math.abs(u + st / 2) < 66) continue; const y0 = b.top(u), y1 = b.top(u + st), [x, z] = spotAt(b, u + st / 2, 0); box({ x, z, a: b.a }, st / 2 + 0.5, b.wide / 2, Math.min(y0, y1) - b.under, Math.max(y0, y1) + 1.2); } }
  { const b = bridge(1); HITS.leaves = [-1, 1].map(s => box({ x: b.x + s * 33, z: b.z }, 33.5, b.wide / 2, 14.5, 19.7)); HITS.up = [-1, 1].map(s => { const q = box({ x: b.x + s * 74, z: b.z }, 13, b.wide / 2, 0, 0); q.full = 84; return q; }); for (const s of [-1, 1]) for (const v of [-25, 25]) box({ x: b.x + s * 78, z: b.z + v }, 7, 6, -20, DRAW.high); for (const s of [-1, 1]) box({ x: b.x + s * 82, z: b.z }, 17, 34, -20, 14); }
  { const b = bridge(2); for (let u = -232; u < 232; u += 16) { const y = 20 + 96 * (1 - ((u + 8) / 236) ** 2); for (const v of [-16.5, 16.5]) box({ x: b.x + u + 8, z: b.z + v }, 8.5, 1.6, y - 5, y + 4); } for (let u = 270; u < 720; u += 40) for (const s of [-1, 1]) box({ x: b.x + s * u, z: b.z }, 1.6, 9, 0, b.top(u)); }
  { const b = bridge(3); for (const u of [-155.5, 155.5, -66, 66, -238, 238]) box({ x: b.x + u, z: b.z }, u * u < 9000 ? 6.5 : 5.5, 18, -20, 38); for (const [m, w, top] of ARCHES) for (let k = 0; k < 10; k++) { const u = m - w + (k + 0.5) * w / 5, e = (u - m) / w, y = top - (top - (top > 45 ? 10 : 8)) * (1 - Math.sqrt(1 - e * e)); box({ x: b.x + u, z: b.z }, w / 10, 16, y, b.top(u)); } for (const s of [-1, 1]) for (let u = 262; u < 550; u += 20) box({ x: b.x + s * (u + 10), z: b.z }, 10, 16, 0, b.top(u + 10)); }
  { const b = bridge(4), F = FOURTH; for (let k = 0; k < 12; k++) { const y = F.high * (k + 0.5) / 12, u = -238 - F.lean * (k + 0.5) / 12; box({ x: b.x + u, z: b.z }, 7 - k * 0.25, k < 3 ? 26 - k * 4 : 9 - k * 0.3, y - F.high / 24 - 1, y + F.high / 24 + 1); } for (let u = 270; u < 620; u += 44) for (const s of [-1, 1]) box({ x: b.x + s * u, z: b.z }, 1.6, 8, 0, b.top(u)); }
  { const b = bridge(5); for (const u of [-98, 98]) box({ x: b.x + u, z: b.z }, 5, 12, -20, 50); for (let u = -292; u < 290; u += 24) for (const v of [-9, 9]) box({ x: b.x + u + 12, z: b.z + v }, 12.5, 0.8, 50, 68); box({ x: b.x, z: b.z }, 290, 9.5, 67, 69); }
  { const b = bridge(6), P = (u, v) => { const [x, z] = spotAt(b, u, v); return { x, z, a: b.a }; }; for (const u of [-130, 130]) box(P(u, 0), 6, 14, -20, 71); for (let u = 290; u < 690; u += 60) for (const s of [-1, 1]) box(P(s * u, 0), 2, 12, 0, b.top(u) - 6); }
  const o = {}; along(LONG_LINE, LONG.wide / 2 + 1, LONG.under); for (const s of LONG_SPANS.T) { onLine(LONG_LINE, s, o); for (let k = 0; k < 12; k++) { const y = LONG.high * (k + 0.5) / 12, w = LONG.foot + (LONG.head - LONG.foot) * (k + 0.5) / 12; for (const e of [-1, 1]) { const [x, z] = spotAt(o, 0, e * w); box({ x, z, a: o.a }, LONG.leg / 2 * (1.15 - 0.4 * k / 12), 5, y - LONG.high / 24 - 0.5, y + LONG.high / 24 + 0.5); } } for (const y of [66, 150, 232, 326]) box(o, 3.4, LONG.foot + (LONG.head - LONG.foot) * y / LONG.high, y - 5, y + 5); }
  along(LOOP, LOOP_WIDE / 2 + 0.5, 3.6); for (let s = 30; s < LOOP.at(-1)[3]; s += 60) { onLine(LOOP, s, o); if (overRiver(o.x, o.z)) continue; box(o, 1.8, 3.4, 0, o.y - 3); }
  along(RAIL, 5.8, 2.6, 1.6); for (let s = 20; s < RAIL.at(-1)[3]; s += 40) { onLine(RAIL, s, o); if (overRiver(o.x, o.z)) continue; box(o, 1.1, 1.1, 0, o.y - 2); } for (const q of STATIONS) box({ x: q.x, z: q.z, a: Math.PI / 2 }, 45, 10, 24, 33.5);
  // landmarks
  { const H = HALL; box(H, H.half[0], H.half[1] * 0.62, 0, 45); box(H, 40, H.half[1], 0, 50); solid(H.x, H.z, H.drum + 2, 0, 78); solid(H.x, H.z, H.drum * 0.72, 78, 98); solid(H.x, H.z, 6, 98, H.high + 12); }
  { const T = TOWER; solid(T.x, T.z, 5.2, 0, T.room - 4); solid(T.x, T.z, T.r + 1.5, T.room - 8, T.high + 1); solid(T.x, T.z, 1.2, T.high, T.high + 22); }
  { const L = LADY; box(L, L.long / 2, 12, 0, 52); box(L, L.long / 2, L.wide / 2, 0, 26); box({ x: L.x + 22, z: L.z }, 11, 36, 0, 50); for (const s of [-1, 1]) { box({ x: L.x - L.long / 2 - 6, z: L.z + s * 15 }, 9, 9, 0, 104); solid(L.x - L.long / 2 - 6, L.z + s * 15, 4.5, 104, L.high); } }
  { const M = MERCY; for (const [u, v, hu, hv, up] of MERCY_BLOCKS) { const [x, z] = spotAt(M, u, v); box({ x, z, a: M.a }, hu, hv, M.y - 30, M.y + up); } }
  { const P = PIER; box({ x: P.x, z: (P.z0 + P.z1) / 2 }, P.wide / 2, (P.z1 - P.z0) / 2, -10, P.y + 0.6); for (const s of [-1, 1]) for (const e of [-1, 1]) for (let k = 0; k < 5; k++) { const t = (k + 0.5) / 5; box({ x: WHEEL.x + s * (15 - 4 * t), z: WHEEL.z + e * 34 * (1 - t) }, 2, 4.5, P.y + (WHEEL.y - P.y) * k / 5, P.y + (WHEEL.y - P.y) * (k + 1) / 5 + 3); } box({ x: P.x, z: 860 }, P.head / 2, 70, -10, P.y + 0.6); box({ x: P.x, z: 250 }, 17, 60, 0, 24); box({ x: P.x, z: 640 }, 14, 28, 0, 22); }
  // (the Wheel's rim is hit, its spokes are thin: through it he can go, between rim and axle)
  { const W = WHEEL, n = 40; for (let k = 0; k < n; k++) { const q = (k + 0.5) / n * Math.PI * 2, y = W.y + Math.sin(q) * W.r, dz = Math.cos(q) * W.r, hz = Math.max(2, Math.abs(Math.sin(q)) * W.r * Math.PI / n + 1.5), hy = Math.max(2, Math.abs(Math.cos(q)) * W.r * Math.PI / n + 1.5); box({ x: W.x, z: W.z + dz }, 4.2, hz, y - hy, y + hy); } box({ x: W.x, z: W.z }, 14, 5, W.y - 5, W.y + 5); }
  { const S = STACKS4; for (const u of S.at) solid(S.x + u, S.z, S.r, 0, S.high); box({ x: S.x, z: S.z + 78 }, 210, 42, 0, 66); box({ x: S.x, z: S.z + 150 }, 190, 28, 0, 34); }
  for (const [x, z, r, high] of GASHOLDERS) solid(x, z, r, 0, DOCK + high);
  for (const c of CRANES) { const P = (u, v) => { const [x, z] = spotAt(c, u, v); return { x, z, a: c.a }; }; box(c, 17, 14, DOCK + 30, DOCK + 46); for (const [u, v] of [[-15, -12], [-15, 12], [15, -12], [15, 12]]) box(P(u, v), 2, 2, 0, DOCK + 32); box(P(-5, 0), 4, 6, DOCK + 46, DOCK + 112); box(P(27, 0), 56, 4, DOCK + 46, DOCK + 54); }
  { const B = BELL; box(B, B.half[0] * 0.62, B.half[1] * 0.62, 0, B.y + 13); box({ x: B.x + 130, z: B.z - 20 }, 6, 6, 0, B.y + B.tower); box({ x: LONG.bell[0], z: LONG.bell[1] }, 34, 26, 0, LONG.deck - 6); }
  HITS.light = solid(LIGHT.x, LIGHT.z, 5, 0, 80);          // (its top is written when the land is known)
  { const S = STADIUM; for (let k = 0; k < 24; k++) { const q = (k + 0.5) / 24 * Math.PI * 2, x = Math.cos(q) * S.half[0] * 0.86, z = Math.sin(q) * S.half[1] * 0.86, [X, Z] = spotAt(S, x, z); box({ x: X, z: Z, a: S.a + Math.atan2(Math.cos(q) * S.half[1], -Math.sin(q) * S.half[0]) }, 17, 17, 0, STREET + S.high * 0.85); } }
}
