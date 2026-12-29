// What people have built on Hoarfell (north.js): Candle Bay, a harbour of red and yellow houses under the mountains near the
// mouth of the Sound, and Farwatch, a station of domes, masts and huts on legs on a shelf that looks across at the glacier.
// Plain lists of numbers for the towns' own material (scenery.js), 1 draw call for all of it. Nothing here can be hit.
import { frameOf } from './town.js';
import { NORTH, TOWN, STATION, STATION_PADS, THOLE, ROAD, townBend } from './north.js';
import { townShapes, oneHouse, boat, cabin, track, wander, wire, shadowOf, HULLS } from './town-near.js';

const RED = [0.38, 0.055, 0.04], YELLOW = [0.55, 0.36, 0.08], WHITE = [0.62, 0.63, 0.64], SNOW = [0.70, 0.75, 0.82], WOOD = [0.20, 0.15, 0.11], STEEL = [0.17, 0.18, 0.19], BLUE = [0.10, 0.20, 0.30], TARRED = [0.10, 0.075, 0.055], ORANGE = [0.52, 0.17, 0.03], AGED = [0.235, 0.215, 0.185], OCHRE = [0.46, 0.31, 0.11], GREY = [0.36, 0.37, 0.38], DARK = [0.05, 0.055, 0.06];
function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// Where the houses of Candle Bay stand (u along the shore, v inland), of every size, some with a barn at right angles, some with their firewood outside: thick about the church and the first street, thin at the ends, a few up the slope behind. Lots left empty, and all
// of them keep off the streets (north-ground.js: every 38 m from 52 m inland on), the lamps, and the level places of a fight's targets (TOWN_PADS in north.js). north-air.js asks it which stoves smoke
export const BAY_HOUSES = (() => {
  const rnd = mulberry(4127), out = [], tint = (c, k) => { const m = 0.72 + 0.42 * rnd(), grey = 0.16 * rnd(); return c.map(q => (q * (1 - grey) + 0.3 * grey) * m * k); };
  const put = (u, v, size, turn) => {
    const k = rnd(), own = rnd(), wall = tint(k < 0.40 ? RED : k < 0.58 ? OCHRE : k < 0.74 ? WHITE : k < 0.86 ? AGED : k < 0.93 ? BLUE : TARRED, 1), big = size > 0.86, mid = size > 0.45, w = big ? 15 + 6 * own : mid ? 9.5 + 3 * own : 6.5 + 2 * own, d = big ? 8.8 : mid ? 7 + 1.4 * own : 5.4 + own, high = big || rnd() < 0.35 && mid, gable = !big && rnd() < 0.34;
    const h = { u, v, w: gable ? d : w, d: gable ? w : d, eaves: high ? 5.6 + 0.6 * own : mid ? 3.4 : 2.6, wall, more: { turn: turn + (rnd() - 0.5) * 0.34, gable, pitch: 0.70 + 0.35 * rnd(), dormers: gable || high || !mid || own < 0.4 ? 0 : 1, chimneys: big ? 2 : 1, wing: mid && own > 0.55 && !gable ? { x: (own < 0.8 ? -1 : 1) * w * 0.22, w: w * 0.4, d: 2.8, h: 2.3 } : undefined } };
    if (mid && !big && rnd() < 0.42) { const s = rnd() < 0.5 ? -1 : 1; h.barn = { u: u + s * (w / 2 + 5.5), v: v + 4 + 3 * rnd(), w: 5 + 2 * rnd(), d: 8 + 3 * rnd(), eaves: 2.8, turn: turn + (rnd() - 0.5) * 0.3, gable: true, wall: tint(rnd() < 0.5 ? TARRED : rnd() < 0.5 ? AGED : RED, 0.9) }; }
    else if (rnd() < 0.4) h.stack = [u + (rnd() < 0.5 ? -1 : 1) * (w / 2 + 3.2), v + 3, 1.2 + rnd()]; out.push(h);
  };
  for (let r = 0; r < 4; r++) for (let u = -196 + r * 24 + 14 * rnd(), end = 194 - r * 30; u < end;) {
    const size = rnd(), step = 14 + (size > 0.86 ? 9 : 0) + 26 * Math.pow(rnd(), 2.2) * (0.6 + Math.abs(u) / 160), v = 34 + r * 38 + 9 * (rnd() - 0.5) + townBend(u), lot = rnd() < 0.13, slope = (townBend(u + 6) - townBend(u - 6)) / 12;
    if (!lot && !(Math.abs(u + 4) < 25 && r === 1) && !(r === 0 && u > 108 && u < 152) && !(r === 0 && (Math.abs(u + 22) < 22 || Math.abs(u - 90) < 18)) && !(r === 0 && Math.abs(u + 58) < 26) && !(r === 0 && Math.abs(u - 38) < 20)) put(u, v, r === 3 ? size * 0.8 : size, slope); u += step + (size > 0.86 ? 6 : 0);
  }
  for (const [u, v, k, a] of [[-118, 196, 0.6, 0.2], [-84, 206, 0.3, -0.1], [-46, 192, 0.7, 0.1], [-14, 214, 0.5, 0.0], [31, 198, 0.65, -0.2], [66, 188, 0.35, 0.15], [-160, 168, 0.55, 0.3], [128, 158, 0.5, -0.3]]) put(u, v, k, a);
  return out;
})();
const placeOf = t => ({ x: NORTH.x + t.x, z: NORTH.z + t.z, inland: t.inland });
export function buildNorth(B, ground) { const job = northSteps(B, ground); while (!job.next().done); return B; }
// (in five goes, a frame each: Candle Bay in three, Thole, Farwatch. scenery.js asks for each of them)
export function* northSteps(B, ground) {
  // ---- Candle Bay: u along the shore, v inland (the water at -v)
  {
    const t = placeOf(TOWN), f = frameOf(t), y = TOWN.height, rnd = mulberry(311), on = (u, v) => Math.max(3, ground(t.x + f.ax * u - f.az * v, t.z + f.az * u + f.ax * v));
    const T = townShapes(B, t), back = () => { T.pad(); return B.at(t.x, t.z, 0, f.ax, f.az); }, pick = l => l[Math.floor(rnd() * l.length)]; B.own = T.own; B.pad = T.pad;
    // a house of boards under snow, painted by town-paint.js like those of the harbour towns (roof 4 is snow)
    const boards = (u, v, g, w, d, eaves, wall, more) => oneHouse(T, { u, v, c: Math.cos(more?.turn ?? 0), s: Math.sin(more?.turn ?? 0), g, w, d, eaves, pitch: 0.85, wall, kind: 3, roof: 4, tone: SNOW, seed: 0.02 + 0.96 * ((u * 0.0371 + v * 0.0173 + 9) % 1), gable: false, dormers: 0, chimneys: 1, alone: true, ...more }, false);
    const dark = (u, v, g, w, d, high, a = 0) => shadowOf(T, { u, v, g, c: Math.cos(a), s: Math.sin(a) }, w, d, high, on, 0, 0, 8.75);
    B.at(t.x, t.z, 0, f.ax, f.az);
    // the waterfront: timber, built a length at a time as there was money for it, so no two lengths have one front, one height or one age: a deck on piles over dark water, and in the gap between the old part and the new a slip
    const wharf = (u0, u1, front, back1, h, col) => {
      const w = u1 - u0, m = (u0 + u1) / 2, d = back1 - front; T.at(m, (front + back1) / 2, 0).box(0, 0, h - 1.25, h, w, d, col, 9.4, 4, SNOW, 4.7).box(0, 1.6, -1.2, h - 1.2, w - 1.5, d - 2, DARK, 1, 0, null);
      for (let x = -w / 2 + 0.6; x < w / 2; x += 5.4 + 1.6 * rnd()) { const k = rnd(); T.solid(x, 0, -d / 2 + 4).face([[x - 0.24, -1.2, -d / 2 - 0.12], [x + 0.24, -1.2, -d / 2 - 0.12], [x + 0.24, h + (k < 0.3 ? 0.9 : -0.1), -d / 2 - 0.12], [x - 0.24, h + (k < 0.3 ? 0.9 : -0.1), -d / 2 - 0.12]], TARRED, 0, [[0, 0], [0.5, 0], [0.5, 6], [0, 6]], 0, 1); }
    };
    wharf(-126, -84, -23, -1, y + 0.1, WOOD); wharf(-84, -36, -28, -1, y + 0.45, [0.24, 0.20, 0.155]); wharf(-14, 38, -20, -1, y + 0.2, [0.27, 0.235, 0.19]); wharf(38, 104, -27, -1, y + 0.4, WOOD); wharf(104, 128, -17, -1, y - 0.25, [0.165, 0.135, 0.11]);
    T.at(-25, -18, 0).solid(0, -20, 0).face([[-9.5, -1.4, -20], [9.5, -1.4, -20], [9.5, y - 0.1, 14], [-9.5, y - 0.1, 14]], [0.30, 0.29, 0.28], 0, [[0, 0], [19, 0], [19, 40], [0, 40]], 0, 9.6);
    for (const [u, e, h, w] of [[-70, -91, y - 0.5, 8.4], [45, -76, y - 0.9, 6.4]]) { const n = Math.abs(e) - 26, m = -26 - n / 2; T.at(u, m, 0, 0, 1).box(0, 0, h - 0.9, h, n, w, WOOD, 9.6, 4, SNOW, 4.2); for (let d = -n / 2 + 1; d < n / 2 + 1; d += 7.5) for (const s of [-1, 1]) { const z = s * (w / 2 + 0.12), q = h + (rnd() < 0.4 ? 1.0 : 0.25); T.solid(d, 0, 0).face([[d - 0.24, -1.2, z], [d + 0.24, -1.2, z], [d + 0.24, q, z], [d - 0.24, q, z]], TARRED, 0, [[0, 0], [0.5, 0], [0.5, 6], [0, 6]], 0, 1); } } back();
    // sheds at the water's edge, each with the slip that its boat is drawn up on: big and small, one leaning in its age, not in one line
    for (const [u, v, w, d, e, c, a] of [[-206, -7, 11, 15, 4.2, RED, 0.10], [-190, -4, 8, 12, 3.2, AGED, 0.02], [-178, -9, 13, 18, 5.4, TARRED, -0.06], [-156, -3, 9, 13, 3.6, RED, 0.12], [-141, -6, 12, 16, 4.8, AGED, 0.03], [139, -5, 9, 13, 3.4, TARRED, -0.05], [153, -9, 13, 18, 5.2, RED, 0.04], [172, -4, 8, 12, 3.1, AGED, 0.13], [186, -7, 11, 16, 4.4, RED, -0.03], [207, -2, 8, 11, 3.2, YELLOW, 0.09]]) {
      boards(u, v, y - 0.4, w, d, e, c.map(q => q * (0.8 + 0.3 * rnd())), { gable: true, chimneys: 0, pitch: 0.62 + 0.2 * rnd(), turn: a }); dark(u, v, y - 0.4, w, d, e + 1.6, a);
      T.at(u, v, y - 0.4, Math.cos(a), Math.sin(a)).box(0, -d / 2 - 0.06, 0, Math.min(e, 3.6), w * 0.42, 0.1, DARK, 9.4, 0, null); for (const s of [-1, 1]) T.solid(s * 1.1, -30, -d).face([[s * 1.1 - 0.2, -5.6, -d / 2 - 21], [s * 1.1 + 0.2, -5.6, -d / 2 - 21], [s * 1.1 + 0.2, 0.25, -d / 2], [s * 1.1 - 0.2, 0.25, -d / 2]], WOOD, 0, [[0, 0], [0.4, 0], [0.4, 21], [0, 21]], 0, 9.4);
    } back();
    yield;
    for (const h of BAY_HOUSES) { const g = h.v > 180 ? on(h.u, h.v) + 0.6 : on(h.u, h.v); boards(h.u, h.v, g, h.w, h.d, h.eaves, h.wall, h.more); dark(h.u, h.v, g, h.w, h.d, h.eaves + 1.8, h.more.turn);
      if (h.barn) { const b = h.barn; boards(b.u, b.v, on(b.u, b.v), b.w, b.d, b.eaves, b.wall, { turn: b.turn, chimneys: 0, gable: b.gable, pitch: 0.7 }); dark(b.u, b.v, on(b.u, b.v), b.w, b.d, b.eaves + 1.2, b.turn); }
      if (h.stack) { const [u, v, a] = h.stack; T.at(u, v, on(u, v), Math.cos(a), Math.sin(a)).box(0, 0, -0.5, 1.5, 6.5, 1.3, [0.33, 0.235, 0.14], 9.4, 4, SNOW, 4.7); } }      // (firewood)
    back();
    yield;
    { const v = 74, g = on(0, v); T.at(0, v, g).hall({ w: 11, d: 24, eaves: 7, rise: 6.6, wall: WHITE, kind: 3, tone: SNOW, roof: 4, seed: 0.37, windows: 13, ends: 13, gable: true, over: 0.4, verge: 0.3 }); back().box(0, v - 15, g - 2, g + 17, 6, 6, WHITE, 0.1).drum(0, v - 15, g + 17, g + 34, 4.6, 0, 4, [0.27, 0.060, 0.045]); }
    for (const [u, v, c] of [[-58, -52, RED], [-83, -70, YELLOW], [57, -44, WHITE], [58, -72, RED]]) { const seed = (u * 0.317 + 40) % 1; T.at(u, v, 0, 0, 1); boat(T, 15, 4.6, 1.8, 1.4, HULLS[(u + 90) % 6], seed); cabin(T, 2.6, 1.3, 3.2, 2.9, 2.9, seed); T.box(-4, 0, 1.3, 7.6, 0.2, 0.2, STEEL).box(-4, 0, 4.2, 4.5, 0.2, 3.6, STEEL); }
    for (let k = 0; k < 15; k++) { const u = -110 + k * 15.5 + rnd() * 5, v = -19 + rnd() * 8; if (u > -37 && u < -13) continue; T.at(u, v, y + 0.35, 0.9, 0.43); if (k % 3) for (let i = 0; i < 3; i++) T.box(i * 1.3, 0, 0, 0.4 * (1 + Math.floor(rnd() * 4)), 1.1, 0.8, pick([[0.05, 0.16, 0.34], [0.42, 0.33, 0.05], [0.13, 0.10, 0.07]]), 15.4); else T.blob(0, 0.3, 0, 1.6, 0.6, 1.1, [0.30, 0.12, 0.03], 7.4, rnd()); }
    back();
    // what makes it a place where people work (round 37): the fish hall and the net loft behind the quay, a crane at the head of the west pier, posts and their wires along the first street, the boards trodden bare, boats hauled out for the winter
    boards(-58, 13 + townBend(-58), y, 34, 13, 5.6, TARRED, { chimneys: 0, pitch: 0.55 }); boards(38, 15 + townBend(38), y, 24, 11, 6.2, RED.map(x => x * 0.8), { chimneys: 1, pitch: 0.7 });
    { const trail = [0.150, 0.155, 0.166], plank = () => y + 0.35, pier = () => y - 0.5; for (const s of [-1, 1]) track(T, [[-124, -11 + 4 * s], [-84, -12 + 4 * s], [-38, -13 + 5 * s]], 2.6, () => y + 0.32, trail, 0.3 + 0.2 * s), track(T, [[-13, -10 + 4 * s], [38, -11 + 4 * s], [76, -14 + 4 * s]], 2.6, () => y + 0.28, trail, 0.35 + 0.2 * s); track(T, [[-70, -27], [-69.4, -58], [-70.4, -88]], 2.4, pier, trail, 0.7); track(T, [[45, -27], [45.5, -50], [44.7, -74]], 1.8, () => y - 0.9, trail, 0.6); }
    T.at(-70, -80, y - 0.5).box(0, 0, 0, 1.2, 3.4, 3.4, STEEL, 1).box(0, 0, 1.2, 9.5, 0.9, 0.9, ORANGE, 6.4).box(4.6, 0, 9.0, 9.8, 11, 0.6, ORANGE, 6.4).box(-2.4, 0, 8.4, 10.2, 2.2, 1.6, DARK, 1);
    for (let k = 0; k < 8; k++) { const u = -168 + k * 46, v = 44 + townBend(u), w = 44 + townBend(u - 46); T.at(u, v, y).box(0, 0, -1, 8.4, 0.24, 0.24, WOOD, 1, 0, null); if (k) for (const h of [8.2, 7.4]) wire(T.at(0, 0, y), [u, h, v], [u - 46, h, w]); }
    for (const [u, v, a] of [[-150, 14, 0.2], [-141, 17, 0.35], [146, 12, -0.2], [168, 40, 1.2]]) { T.at(u, v + townBend(u), y - 0.3, Math.cos(a), Math.sin(a)); boat(T, 9, 3.0, 1.5, 0.9, HULLS[Math.abs(u) % 6], 0.4); }
    // racks where the winter's fish hangs to dry: long frames like roofs without a roof, brown with what hangs in them; sawn timber in stacks with snow on them; two lorries and a digger on their way
    const rack = (u, v, a, L) => { const g = on(u, v), c = Math.cos(a), s = Math.sin(a), H = 4.6, D = 3.1; T.at(u, v, g, c, s);
      for (let x = -L / 2; x <= L / 2 + 0.1; x += L / 4) for (const e of [-1, 1]) T.solid(x - 9, 1, 0).face([[x, -0.5, e * D], [x + 0.24, -0.5, e * D], [x + 0.24, H + 0.5, -e * 0.3], [x, H + 0.5, -e * 0.3]], TARRED, 0, [[0, 0], [0.3, 0], [0.3, 6], [0, 6]], 0, 1);
      for (const e of [-1, 1]) for (const [y0, y1] of [[1.5, 2.5], [2.9, 3.8], [4.1, 4.6]]) { const z = q => e * D * (1 - q / H); T.solid(0, y0, -e * 9).face([[-L / 2, y0, z(y1)], [L / 2, y0, z(y1)], [L / 2, y1, z(y1)], [-L / 2, y1, z(y1)]], [0.29, 0.245, 0.18], 0, [[0, 0], [L, 0], [L, 1], [0, 1]], 0, 9.3 + 0.1 * e); } };
    rack(196, 44, 0.1, 34); rack(200, 56, 0.06, 30); rack(190, 69, 0.14, 26); rack(-206, 52, -0.08, 28); rack(-200, 64, -0.05, 32);
    for (const [u, v, a, h] of [[-108, 12, 0.1, 2.2], [-98, 13, 0.1, 1.4], [-103, 18, 0.12, 2.8], [66, 12, -0.05, 1.8], [74, 14, 0.0, 2.6]]) T.at(u, v + townBend(u) * 0.5, y, Math.cos(a), Math.sin(a)).box(0, 0, -0.3, h, 7.5, 2.4, [0.40, 0.30, 0.18], 9.4, 4, SNOW, 4.7);
    for (const [u, v, a, c] of [[-94, 53, 0.1, [0.10, 0.17, 0.26]], [64, 90, 3.0, [0.36, 0.30, 0.10]], [24, -9, 0.05, [0.30, 0.055, 0.04]], [118, 52, 0.2, GREY]]) { const p = v + (v > 30 ? townBend(u) : 0); T.at(u, p, y + (v < 0 ? 0.2 : 0), Math.cos(a), Math.sin(a)).box(1.9, 0, 0.45, 2.5, 1.8, 2.2, c, 6.4).box(-1.2, 0, 0.7, 1.2, 4.2, 2.2, DARK, 1, 0, SNOW, 4.7).box(2.82, 0, 1.5, 2.3, 0.06, 1.9, [0.02, 0.026, 0.03], 14.5, 0, null); }
    back();
    for (const [u, v] of [[118, 26], [138, 30]]) B.drum(u, v, y - 3, y + 10, 8, 8, 20, GREY).drum(u, v, y + 10, y + 11.6, 8.1, 0, 20, SNOW);
  }
  B.marks = [0, B.idx.length];      // (where each of the three places ends in the list of triangles: scenery.js draws those that he can see)
  yield;
  // ---- Thole: eleven houses along the road under the west wall, a church with its bell, stacks of wood, and the road itself, trodden grey through the snow
  {
    const t = placeOf(THOLE), f = frameOf(t), rnd = mulberry(1907), on = (u, v) => Math.max(3, ground(t.x + f.ax * u - f.az * v, t.z + f.az * u + f.ax * v)), T = townShapes(B, t, B.own); B.at(t.x, t.z, 0, f.ax, f.az);
    const boards = (u, v, w, d, eaves, wall, turn, more) => oneHouse(T, { u, v, c: Math.cos(turn), s: Math.sin(turn), g: on(u, v), w, d, eaves, pitch: 0.95, wall, kind: 3, roof: 4, tone: SNOW, seed: 0.02 + 0.96 * ((u * 0.0371 + v * 0.0173 + 9) % 1), gable: false, dormers: 0, chimneys: 1, alone: true, ...more }, false);
    const dark = (u, v, g, w, d, high, a) => shadowOf(T, { u, v, g, c: Math.cos(a), s: Math.sin(a) }, w, d, high, on, 0, 0, 8.75), way = (pts, half, seed) => { const out = []; pts.forEach((p, i) => out.push(...(i ? wander(pts[i - 1], p, 13, 0.10, rnd).slice(1) : [p]))); track(T, out, half, (u, v) => ground(t.x + f.ax * u - f.az * v, t.z + f.az * u + f.ax * v) + 0.1, [0.225, 0.235, 0.255], seed); };
    // (farms, each a house and what belongs to it, no two of one size: [where, how long, how deep, its eaves, colour, how it stands, gable to the lane?, its barn: beside it, how long, or none])
    for (const [u, v, w, d, e, c, a, gable, barn] of [[-92, -74, 12.5, 7.8, 5.6, RED, 0.24, false, [14, 9, 17]], [-58, -98, 9, 6.6, 3.0, WHITE, -0.18, false, null], [-30, -62, 8, 11, 3.4, OCHRE, 0.12, true, [-13, 5, 10]], [4, -92, 14.5, 8.4, 5.8, WHITE, 0.05, false, [17, -6, 15]], [36, -68, 7.6, 6, 2.7, AGED, -0.30, false, null], [66, -90, 11, 7.4, 3.5, RED, 0.16, false, [-14, -8, 13]], [98, -62, 9.5, 7, 5.2, OCHRE, -0.22, false, null], [-70, -30, 10.5, 7.2, 3.4, TARRED, 0.30, false, [13, 7, 9]], [58, -28, 7, 9.5, 3.2, RED, -0.10, true, null], [106, -20, 13, 8, 3.6, WHITE, 0.20, false, [-4, 14, 14]], [-114, -26, 8, 6.2, 2.8, AGED, -0.35, false, null]]) {
      const g = on(u, v), tint = q => { const m = 0.76 + 0.34 * rnd(); return q.map(x => x * m); }; boards(u, v, w, d, e, tint(c), a, { gable, dormers: !gable && e < 4 && w > 9 ? 1 : 0, pitch: 0.80 + 0.25 * rnd(), chimneys: w > 12 ? 2 : 1 }); dark(u, v, g, w, d, e + 2, a);
      if (barn) { const [x, z, L] = barn, p = u + x, q = v + z, A = a + 1.45 + 0.2 * rnd(); boards(p, q, L, 7.4, 4.0, tint(rnd() < 0.5 ? RED : TARRED), A, { chimneys: 0, pitch: 0.72 }); dark(p, q, on(p, q), L, 7.4, 5.4, A); }
      way([[u, v + (v < -48 ? 1 : -1) * ((gable ? w : d) / 2 + 3.5)], [u + (rnd() - 0.5) * 6, -48 + (rnd() - 0.5) * 4]], 0.55, 0.2 + 0.6 * rnd());
    }
    { const g = on(8, -14); T.at(8, -14, g).hall({ w: 9, d: 20, eaves: 6, rise: 6, wall: WHITE, kind: 3, tone: SNOW, roof: 4, seed: 0.41, windows: 13, ends: 13, gable: true, over: 0.4, verge: 0.3 }); B.at(t.x, t.z, 0, f.ax, f.az).box(8, -27, g - 3, g + 14, 5, 5, WHITE, 0.1).drum(8, -27, g + 14, g + 26, 3.8, 0, 4, TARRED); dark(8, -14, g, 9, 20, 8.5, 0); dark(8, -27, g, 5, 5, 19, 0); }
    // the lane: up from the road, along before the houses and to the church, as wide as a sledge; and beside each door the ways feet have found
    way([[-34, -141], [-24, -108], [-13, -76], [0, -48], [5, -36]], 1.35, 0.41); way([[0, -48], [-42, -45], [-82, -51], [-112, -33]], 1.1, 0.63); way([[0, -48], [36, -46], [70, -53], [102, -40], [108, -27]], 1.1, 0.27);
    // (the road, by the island's own metres)
    T.pad(); const R = townShapes(B, { x: NORTH.x, z: NORTH.z, inland: Math.PI / 2 }, B.own), out = []; ROAD.forEach((p, i) => out.push(...(i ? wander(ROAD[i - 1], p, 26, 0.03, rnd).slice(1) : [p]))); track(R, out, 3.4, (u, v) => ground(NORTH.x + u, NORTH.z + v) + 0.5, [0.285, 0.298, 0.325]); R.pad?.();
  }
  B.marks.push(B.idx.length);
  yield;
  // ---- Farwatch: huts of insulated steel on legs, so that the snow blows through under them, and long drifts in the lee of whatever stands on the ground
  {
    const t = placeOf(STATION), y = STATION.height, rnd = mulberry(77), T = townShapes(B, t, B.own), CRAWLER = [0.42, 0.13, 0.025], PANEL = [0.50, 0.51, 0.50], TRODDEN = [0.17, 0.19, 0.225], flat = () => y + 0.15;
    const legs = (w, d, h) => { for (let x = -w / 2 + 2; x <= w / 2 - 1.5; x += Math.max(6, (w - 4) / Math.round((w - 4) / 9))) for (const z of [-d / 2 + 1.2, d / 2 - 1.2]) T.box(x, z, -2, h, 0.42, 0.42, STEEL, 1, 0, null); };
    const hut = (u, v, w, d, col, high, turn, more) => {     // one of them: walls in long panels, few and small windows, snow on its low roof, a stair at the end, vents
      T.at(u, v, y, Math.cos(turn), Math.sin(turn)).hall({ low: 2.5, w, d, eaves: 2.5 + high, rise: 0.55, wall: col, kind: 3, tone: SNOW, roof: 4, seed: 0.05 + 0.9 * rnd(), over: 0.25, verge: 0.25, ...more });
      T.solid(0, 9, 0).face([[-w / 2, 2.5, -d / 2], [w / 2, 2.5, -d / 2], [w / 2, 2.5, d / 2], [-w / 2, 2.5, d / 2]], DARK, 0, [[0, 0], [w, 0], [w, d], [0, d]], 0, 1); legs(w, d, 2.5);
      shadowOf(T, { u, v, g: y, c: Math.cos(turn), s: Math.sin(turn) }, w, d, 2.5 + high, () => y);
      T.solid(w / 2, 0, 9).face([[w / 2 + 0.1, 2.5, -1], [w / 2 + 1.3, 2.5, -1], [w / 2 + 1.3, 0, -5], [w / 2 + 0.1, 0, -5]], STEEL, 0, [[0, 0], [1, 0], [1, 5], [0, 5]], 0, 1).box(w / 2 + 0.7, -0.4, 2.3, 2.5, 1.4, 1.6, STEEL, 1);
      for (let k = 0; k < 2; k++) T.box((rnd() - 0.5) * w * 0.8, (rnd() - 0.5) * 3, high + 2.6, high + 3.6 + rnd(), 0.7, 0.7, GREY, 1);
    };
    const drift = (u, v, L, high, wide, turn = 0.45) => T.at(u, v, y - 0.15, Math.cos(turn), Math.sin(turn)).blob(0, 0, 0, L, high * 0.62, wide, SNOW.map(x => x * 0.98), 1, (u * 0.13 + 9) % 1);
    // the station's middle: three long huts end to end, a little out of line, joined by covered ways, two of an older kind behind
    hut(-66, 42, 40, 9.5, CRAWLER, 4.4, 0.03); hut(-10, 40, 52, 11, CRAWLER, 5.9, 0); hut(52, 44, 40, 9.5, [0.10, 0.17, 0.24], 4.4, -0.05); hut(-32, 76, 26, 8, PANEL, 3.4, 0.10); hut(22, 80, 30, 8, [0.12, 0.22, 0.17], 3.4, -0.06);
    for (const [u, v, w, d] of [[-41, 41, 11, 3], [23.5, 42, 15, 3], [-20, 59, 3, 26], [14, 61, 3, 29]]) T.at(u, v, y).box(0, 0, 3, 5.6, w, d, GREY, 15.3, 0, SNOW, 4.7);
    T.at(-10, 40, y + 8.7).box(9, 0, 0, 3.2, 6.5, 6.5, PANEL, 2.41, 65 + 1000 * 32, SNOW, 4.7);      // (the room on the roof from which they watch)
    // the tractors' shed, one door up, and what stands before it
    T.at(118, 62, y).hall({ w: 24, d: 36, eaves: 6.5, rise: 4.6, wall: [0.27, 0.30, 0.31], kind: 0, tone: SNOW, roof: 4, seed: 0.62, gable: true, windows: 15, ends: 15, over: 0.3 }).box(-5, -18.06, 0, 4.8, 6, 0.1, DARK, 1, 0, null).box(5, -18.06, 0, 4.8, 6, 0.1, [0.40, 0.13, 0.03], 15.4, 0, null); shadowOf(T, { u: 118, v: 62, g: y, c: 1, s: 0 }, 24, 36, 9, () => y); drift(134, 74, 16, 2.6, 7);
    const crawler = (u, v, a, c) => { T.at(u, v, y, Math.cos(a), Math.sin(a)); for (const z of [-1.25, 1.25]) T.box(0, z, 0, 0.95, 5.2, 0.75, DARK, 1); T.box(-0.7, 0, 0.8, 1.7, 3.6, 2.3, c, 6.4).box(1.2, 0, 0.8, 2.7, 1.8, 2.2, c, 6.5).box(1.25, 0, 1.75, 2.45, 1.85, 2.24, [0.02, 0.026, 0.03], 14.5, 0, null); };
    crawler(112, 36, 1.4, CRAWLER); crawler(121, 33, 1.7, CRAWLER); crawler(30, 18, 0.4, [0.38, 0.27, 0.04]); crawler(-64, 24, 2.9, CRAWLER);
    for (let k = 0; k < 9; k++) if (k !== 4) { const q = { u: -93 + (k % 5) * 7.4 + rnd(), v: 17 + (k > 4 ? 9.5 : 0) + rnd(), g: y, c: 0.15, s: 0.99 }; T.at(q.u, q.v, y, q.c, q.s); shadowOf(T, q, 6.1, 2.44, 2.6, () => y); T.box(0, 0, 0, 2.6, 6.1, 2.44, [CRAWLER, [0.05, 0.13, 0.25], PANEL, [0.30, 0.055, 0.04]][k % 4], 15.05 + 0.1 * k, 0, SNOW, 4.7); }      // (stores, in the order they came ashore)
    for (let k = 0; k < 4; k++) { T.at(22 - k * 6.4, 14.5 - k * 0.6, y, 0.98, 0.17).box(0, 0, 0.2, 0.7, 5, 2.2, WOOD, 9.4); if (k !== 2) T.box(0.2, 0, 0.7, 1.6 + 0.3 * k, 4, 1.9, k ? [0.12, 0.16, 0.13] : WOOD, 11.4); }      // sledges behind the yellow one
    // fuel: three round tanks in the lee, a hand's breadth of snow on each
    for (let k = 0; k < 3; k++) { T.at(-128 + k * 14.5, 56 + k * 1.5, y).lathe(0, 0, [[-2, 5.2], [7.6, 5.2]], 16, k === 1 ? CRAWLER : PANEL).lathe(0, 0, [[7.55, 5.35], [8.0, 4.9], [8.7, 0]], 16, SNOW); shadowOf(T, { u: -128 + k * 14.5, v: 56 + k * 1.5, g: y, c: 1, s: 0 }, 9, 9, 8, () => y); T.box(5.3, 0, 0, 7.8, 0.4, 0.6, STEEL, 1, 0, null); drift(-120 + k * 14.5, 63 + k, 9, 1.7, 4); }
    // where a helicopter lands: a deck of boards on piles, its ring and letter half scoured away
    T.at(-20, 0, y).lathe(0, 0, [[-3, 14.5], [1.1, 15.5]], 18, STEEL).lathe(0, 0, [[1.1, 15.5], [1.12, 0]], 18, [0.17, 0.175, 0.18], 9.4);
    for (let k = 0; k < 18; k++) { const a = k / 18 * 6.28319, b = (k + 0.86) / 18 * 6.28319, P = (q, r1) => [r1 * Math.cos(q), 1.24, r1 * Math.sin(q)]; if (k % 7 !== 3) T.solid(0, -9, 0).face([P(a, 12.6), P(b, 12.6), P(b, 13.6), P(a, 13.6)], [0.40, 0.22, 0.05], 0, [[0, 0], [4, 0], [4, 1], [0, 1]], 0, 9.3); }
    for (const [x, z, w, d] of [[-2.2, 0, 0.9, 6.4], [2.2, 0, 0.9, 6.4], [0, 0, 3.5, 0.9]]) T.solid(0, -9, 0).face([[x - w / 2, 1.24, z - d / 2], [x + w / 2, 1.24, z - d / 2], [x + w / 2, 1.24, z + d / 2], [x - w / 2, 1.24, z + d / 2]], [0.46, 0.46, 0.44], 0, [[0, 0], [w, 0], [w, d], [0, d]], 0, 9.6);
    // a small ball for the link to the ships, two weather masts, the field of wires behind, and flags on canes to find the way in a storm
    T.at(70, 106, y).lathe(0, 0, [[-1, 2.6], [2.4, 2.6]], 12, GREY).lathe(0, 0, [[2.4, 3.0], [4.2, 4.1], [6.4, 3.9], [8.2, 2.4], [9.0, 0]], 14, WHITE); drift(76, 111, 8, 1.4, 3.6);
    const pole = (u, v, high, thick, stays, bands) => { T.at(u, v, y); const n = bands ? 6 : 2; for (let k = 0; k < n; k++) T.lathe(0, 0, [[high * k / n - (k ? 0 : 1), thick], [high * (k + 1) / n, thick * (k === n - 1 ? 0.7 : 1)]], 5, bands && k % 2 ? WHITE : bands ? ORANGE : STEEL); T.box(0, 0, high * 0.86, high * 0.86 + 0.25, 3.2, 0.2, STEEL, 1).box(0, 0, high * 0.7, high * 0.7 + 0.25, 0.2, 2.6, STEEL, 1); for (let k = 0; k < stays; k++) { const a = k * 2.094 + 0.3, R = high * 0.55; for (const at of high > 40 ? [0.95, 0.6] : [0.9]) wire(T, [0, high * at, 0], [R * Math.cos(a), 0.1, R * Math.sin(a)]); } };
    pole(62, 142, 30, 0.35, 3); pole(-72, 148, 24, 0.35, 3);
    for (let k = 0; k < 5; k++) { const u = -26 + k * 17, v = 108 + (k % 2) * 12; T.at(u, v, y).box(0, 0, -1, 9, 0.22, 0.22, WOOD, 1, 0, null); if (k) wire(T.at(0, 0, y), [u, 8.8, v], [u - 17, 8.8, 108 + ((k - 1) % 2) * 12]); }
    for (let k = 0; k < 18; k++) { const u = -96 + k * 9.6, v = 27.5 + 2.5 * Math.sin(k * 0.6); T.at(u, v, y).solid(0, 0, 9).face([[-0.05, -0.5, 0], [0.05, -0.5, 0], [0.05, 2.1, 0], [-0.05, 2.1, 0]], WOOD, 0, [[0, 0], [1, 0], [1, 1], [0, 1]], 0, 1); if (k % 2) T.solid(0, 0, 9).face([[0.05, 1.6, 0], [0.6, 1.65, 0.2], [0.6, 2.0, 0.2], [0.05, 2.1, 0]], ORANGE, 0, [[0, 0], [1, 0], [1, 1], [0, 1]], 0, 11.4); }
    // drifts in the lee of the huts and the stores, and where people and tractors go
    for (const [u, v, L, h, w] of [[-52, 53, 17, 1.7, 5], [6, 53, 22, 2.0, 5.5], [66, 55, 16, 1.6, 4.6], [-22, 86, 12, 1.4, 4], [34, 90, 13, 1.4, 4], [-94, 34, 13, 1.8, 4.6], [30, 20, 6, 0.9, 2.6]]) drift(u, v, L, h, w);
    for (const [pts, half] of [[[[-92, 13], [-40, 22], [22, 25], [76, 30], [92, 43], [112, 41]], 1.1], [[[92, 43], [88, 70], [94, 98]], 1.1], [[[-20, 16], [-12, 32]], 0.8], [[[-60, 32], [-86, 44], [-84, 82]], 0.9], [[[-4, 30], [2, 66], [6, 118]], 0.6]]) { const out = []; pts.forEach((p, i) => out.push(...(i ? wander(pts[i - 1], p, 6, 0.08, rnd).slice(1) : [p]))); track(T, out, half, flat, TRODDEN); }
    // last of all what stands on the level places of a fight's targets (STATION_PADS) while nobody fights here: two domes and the great
    // mast. scenery.js leaves everything from here on out of the picture when they are the enemy's (north.standIns(false)).
    B.pad(); B.standFrom = B.idx.length;
    for (const [what, u, v] of STATION_PADS) {
      if (what === 'dome') { T.at(u, v, y).lathe(0, 0, [[-4, 12.2], [5, 11.6]], 20, GREY, 15.4).lathe(0, 0, [[4.8, 11.9], [8.5, 14.3], [13, 15.4], [18, 14.8], [22.6, 12.2], [26, 8.0], [28.4, 0]], 22, [0.60, 0.61, 0.61], 1); shadowOf(T, { u, v, g: y, c: 1, s: 0 }, 21, 21, 25, () => y); drift(u + 12, v + 6, 14, 2.4, 7); }
      else if (what === 'mast') pole(u, v, 62, 0.75, 3, true);
    }
  }
  B.pad();
  return B;
}

// Their lamps, in base.js's form: [x, y, z, r, g, b, size, seconds between flashes, where in the cycle]
export function northLamps(ground) {
  const out = [], AMBER = [1, 0.62, 0.28], WARM = [1, 0.80, 0.52], RED1 = [1, 0.12, 0.08], GREEN = [0.2, 1, 0.45], COOL = [0.75, 0.9, 1];
  const put = (t, u, v, h, c, size, period = 0, phase = 0) => { const p = placeOf(t), f = frameOf(p); out.push([p.x + f.ax * u - f.az * v, h, p.z + f.az * u + f.ax * v, ...c, size, period, phase]); };
  const y = TOWN.height, s = STATION.height;
  for (let u = -110; u <= 110; u += 44) put(TOWN, u, -24, y + 7, AMBER, 3);
  for (let r = 0; r < 4; r++) for (let u = -150 + r * 26; u < 160 - r * 26; u += 58) put(TOWN, u, 50 + r * 38 + townBend(u), y + 7 + r * 1.5, r % 2 ? WARM : AMBER, 2.2);
  for (const [u, v, h, size] of [[-12, -90, 11, 9], [12, -26, 13, 8], [-118, -26, 10, 7], [118, -26, 10, 7], [0, 59, 44, 7]]) put(TOWN, u, v, y + h, AMBER, size);          // (the great lamps the boats steer by: on the pier, along the quay, in the church's tower)
  put(TOWN, -70, -90, y + 3, GREEN, 4.5, 3, 0.1); put(TOWN, 45, -90, y + 3, RED1, 4.5, 3, 0.6);
  put(STATION, 10, 150, s + 63, RED1, 4, 2, 0); out[out.length - 1].standIn = true; put(STATION, 62, 142, s + 31, RED1, 3, 2, 0.3); put(STATION, -72, 148, s + 25, RED1, 3, 2, 0.6);
  for (const [u, v] of [[-70, 34], [-8, 30], [58, 36], [-34, 64], [26, 68], [100, 40]]) put(STATION, u, v, s + 9, COOL, 2.6);
  for (let k = 0; k < 6; k++) { const a = k / 6 * 6.2832; put(STATION, -20 + Math.cos(a) * 16, 4 + Math.sin(a) * 16, s + 1.8, GREEN, 1.6); }
  return out;
}
