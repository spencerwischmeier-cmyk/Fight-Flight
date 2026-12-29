// The line of the Highstair, as plain numbers (act 5, RAIL). No three.js, no page: runs in Node. Everybody of act 5 builds on it.
// x, z: metres from the country's middle (x east, z south); y: the top of the rails, metres over the sea; s: metres along the line from Stairfoot's buffers, up the Stair, over High Halt and
// down the Charter's side to the edge of the map. heading as everywhere in combat.js: radians, 0 is north, round by the west (ahead is (-sin, -cos), the right hand (cos, -sin), a model's rotation.y);
// pitch: radians, over 0 is uphill for whoever goes the way of s. A train that comes DOWN has heading + PI and -pitch.
// It is made of straights and arcs (none under 700 m) and of grades (none over 1 in 14) with rounded breaks, so at(s) is exact and smooth.

const { PI, sin, cos, tan, atan2, abs, min, max, hypot, sign, sqrt, floor, round } = Math;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, wrapPi = a => a - 2 * PI * round(a / (2 * PI));

// two tracks, a pair of rails each; the great one runs on all four rails at once. Metres to the side of the middle; GAUGE between the rails of a pair; BED: how wide the bed and every deck is.
export const TRACKS = [-14, 14], GAUGE = 4.8, BED = 60;

// the corners of the line in plan: x, z, and the radius it goes round them with
const CORNERS = [
  [-2203, 16316], [-1478, 14503, 1000], [-560, 13680, 1000], [40, 11900, 1500], [640, 10450, 1400], [1935, 8250, 900], [1760, 4500, 1500], [-330, 600, 1400], [60, -2200, 760],          // out of the yard at Stairfoot and up the east wall
  [-1870, -3795, 760], [-3700, -3900, 705], [-3800, -5330, 705], [-720, -5330, 800], [660, -7110, 800], [2400, -7330, 705],          // off the Harp into the hanging glen, round it, and out along the west wall
  [2400, -9733.2, 3002], [335, -10925.5, 752], [585, -12020, 752], [4250, -12290, 900], [5150, -15600, 1500], [6480, -20430],          // the Great Bore, the Elder's foot, High Halt, and down
];
// its heights: s, y. Between them one grade; ROUND metres to either side of a break it is a parabola
const HEIGHTS = [[0, 343.6], [1700, 343.6], [9141, 690], [20226, 1360], [22346, 1360], [32457, 1897.7], [36001, 2150.5], [39326, 2350], [40346, 2350], [99999, 2350 - 59653 / 14.2]], ROUND = 200;

const legs = []; let whole = 0;
{
  let px = CORNERS[0][0], pz = CORNERS[0][1]; const add = (x, z, b, k, L) => { legs.push({ from: whole, x, z, b, k, L }); whole += L; };          // (b: the bearing here, clockwise; k: how it turns, a metre)
  for (let i = 1; i < CORNERS.length; i++) {
    const [cx, cz, R] = CORNERS[i], a = atan2(cx - CORNERS[i - 1][0], CORNERS[i - 1][1] - cz), n = CORNERS[i + 1];
    if (!n) { add(px, pz, a, 0, hypot(cx - px, cz - pz)); break; }
    const b = atan2(n[0] - cx, cz - n[1]), d = wrapPi(b - a), t = R * tan(abs(d) / 2);
    add(px, pz, a, 0, hypot(cx - px, cz - pz) - t); add(cx - sin(a) * t, cz + cos(a) * t, a, sign(d) / R, abs(d) * R); px = cx + sin(b) * t; pz = cz - cos(b) * t;
  }
}
const legAt = s => { let a = 0, b = legs.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (legs[m].from <= s) a = m; else b = m - 1; } return legs[a]; };
const grades = HEIGHTS.slice(1).map((p, i) => (p[1] - HEIGHTS[i][1]) / (p[0] - HEIGHTS[i][0]));
function rails(s, out) {
  let i = 0; while (i < grades.length - 1 && s > HEIGHTS[i + 1][0]) i++;
  let y = HEIGHTS[i][1] + grades[i] * (s - HEIGHTS[i][0]), g = grades[i];
  for (const j of [i, i + 1]) if (j > 0 && j < HEIGHTS.length - 1) { const u = s - HEIGHTS[j][0]; if (abs(u) < ROUND) { const d = (grades[j] - grades[j - 1]) / (4 * ROUND), q = ROUND - abs(u); y += d * q * q; g = grades[j - 1] + (grades[j] - grades[j - 1]) * (u + ROUND) / (2 * ROUND); } }
  out.y = y; out.pitch = Math.atan(g); return out;
}

// where the line is at s: { x, y, z, heading, pitch }; into `out`, if one is given (so nothing is thrown away each frame). Beyond its ends it goes straight on.
export function at(s, out = {}) {
  const g = legAt(s), t = s - g.from, b = g.b + g.k * t;
  if (g.k) { out.x = g.x + (cos(g.b) - cos(b)) / g.k; out.z = g.z + (sin(g.b) - sin(b)) / g.k; } else { out.x = g.x + sin(b) * t; out.z = g.z - cos(b) * t; }
  out.heading = wrapPi(-b); return rails(s, out);
}

// (the line cut into spots, and which of them are near a square of the map: filled when first asked)
const STEP = 40, spots = [], CELL = 640, HALF = 32, squares = new Map(); let filled = false;
function fill() { filled = true; for (let s = 0; s <= whole; s += STEP) { const p = at(s, { s }); spots.push(p); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const k = (floor(p.x / CELL) + i + HALF) * 256 + floor(p.z / CELL) + j + HALF; let l = squares.get(k); if (!l) squares.set(k, l = []); l.push(p); } } }
const _p = {};

// ---- What it is made of ----
// tunnels: w wide and h high inside (over the rails), an upright wall and half a circle on it. The great one goes through all of them. The Bore has a hall at its side half way (see `tube`)
export const TUNNELS = [
  { id: 'one', name: 'First tunnel', from: 2900, to: 3200, w: 96, h: 118 },
  { id: 'two', name: 'Second tunnel', from: 4050, to: 4450, w: 96, h: 118 },
  { id: 'three', name: 'Third tunnel', from: 5350, to: 5570, w: 96, h: 118 },
  { id: 'four', name: 'Fourth tunnel', from: 6420, to: 7000, w: 96, h: 118 },
  { id: 'five', name: 'Fifth tunnel', from: 7850, to: 8250, w: 96, h: 118 },
  { id: 'bore', name: 'The Great Bore', from: 0, to: 0, w: 150, h: 130, great: true },          // (from and to: where the arc of it begins and ends, set below)
  { id: 'north', name: 'The north tunnel', from: 43300, to: 44500, w: 150, h: 130 },          // (on the Charter's side: out of its near mouth the great one comes first, 3.6 km before High Halt)
];
// viaducts: under: how far the ground lies below the rails in the middle; spans: how many openings, one like the other
export const VIADUCTS = [
  { id: 'nine', name: 'Old Nine', from: 0, to: 0, spans: 9, span: 56, under: 112 },
  { id: 'harp', name: 'The Harp', from: 0, to: 0, spans: 6, span: 1700 / 6, under: 300 },
];
export const BORE = TUNNELS.find(t => t.id === 'bore'), NINE = VIADUCTS[0], HARP = VIADUCTS[1];
const legNear = (x, z) => legs.reduce((a, g) => hypot(g.x - x, g.z - z) < hypot(a.x - x, a.z - z) ? g : a);
{ const g = legNear(2400, -8000); BORE.from = round(g.from); BORE.to = round(g.from + g.L); BORE.radius = 1 / abs(g.k); }
{ const g = legNear(-250, -2460), m = round(near(-900, -3000)); HARP.from = m - 850; HARP.to = m + 850; HARP.straight = g.from; }
{ const g = legs[9], m = round(near(1790, 8230)); NINE.from = m - 252; NINE.to = m + 252; NINE.radius = g.k ? 1 / abs(g.k) : 0; }
BORE.hall = { from: round((BORE.from + BORE.to) / 2) - 200, to: round((BORE.from + BORE.to) / 2) + 200, side: 1, deep: 170, h: 124 };          // side 1: on the right hand going up; deep: metres from the tunnel's own wall to the hall's far wall

// stations: from, to: level track; stop: where a train's nose stands; wide: how far to each side the ground is level
export const STATIONS = [{ id: 'stairfoot', name: 'Stairfoot', from: 0, to: 1560, stop: 800, wide: 150 }, { id: 'halt', name: 'High Halt', from: 39500, to: 40100, stop: round(near(3000, -12200)), wide: 90 }];
// snow sheds: a roof against the snow, open on the valley's side (side: where the mountain is, 1 the right hand going up)
export const SHEDS = [{ id: 'low', name: 'Lower shed', from: 36900, to: 37400, side: -1, w: 96, h: 118 }, { id: 'high', name: 'Upper shed', from: 38200, to: 38750, side: -1, w: 96, h: 118 }, { id: 'far', name: 'Far shed', from: 41800, to: 42300, side: 1, w: 96, h: 118 }];

// kinds: what the line runs on, end to end and without a gap: { from, to, kind: 'ground' | 'viaduct' | 'tunnel' | 'shed' | 'station', id }
export const LINE = { length: floor(whole), at, near, kinds: [], TRACKS, GAUGE, BED };
{
  const own = [...TUNNELS.map(o => [o, 'tunnel']), ...VIADUCTS.map(o => [o, 'viaduct']), ...SHEDS.map(o => [o, 'shed']), ...STATIONS.map(o => [o, 'station'])].sort((a, b) => a[0].from - b[0].from); let s = 0;
  for (const [o, kind] of own) { if (o.from > s) LINE.kinds.push({ from: s, to: o.from, kind: 'ground', id: null }); LINE.kinds.push({ from: o.from, to: o.to, kind, id: o.id }); s = o.to; }
  LINE.kinds.push({ from: s, to: LINE.length, kind: 'ground', id: null });
}
LINE.kind = s => { for (const k of LINE.kinds) if (s < k.to) return k; return LINE.kinds[LINE.kinds.length - 1]; };

// the nine signal boxes (Box Nine is the one at High Halt); side: which hand, going up
export const BOXES = [[1, 1600, 1], [2, 2700, -1], [3, 5150, -1], [4, 7600, -1], [5, NINE.from - 60, -1], [6, HARP.from - 70, -1], [7, HARP.to + 70, 1], [8, BORE.from - 160, 1], [9, 39800, -1]].map(([no, s, side]) => ({ no, s, side, off: 46 }));
// signals: a lamp on a mast for each way: up 1 is for trains that climb. Before every tunnel, viaduct and station, and one each two kilometres where there is nothing
export const SIGNALS = [];
{
  const set = new Set(); for (const o of [...TUNNELS, ...VIADUCTS, STATIONS[1]]) { set.add(o.from - 110); set.add(o.to + 110); } set.add(1720);
  const all = [...set].sort((a, b) => a - b); for (let i = 0; i + 1 < all.length; i++) if (all[i + 1] - all[i] > 3000) { const n = round((all[i + 1] - all[i]) / 2000), d = (all[i + 1] - all[i]) / n, a = all[i]; for (let j = 1; j < n; j++) all.splice(++i, 0, round(a + d * j)); }
  for (const s of all) if (s > 0 && s < LINE.length) SIGNALS.push({ no: SIGNALS.length + 1, s, off: 24 });
}
// points: crossings from one track to the other, 160 m long from s on (either way); each has a lamp on a post beside it, off metres to the side
export const POINTS = [[1760, 1], [9700, 1], [15200, 1], [19900, -1], [23000, 1], [26500, -1], [31000, 1], [32300, 1], [37800, -1], [39250, -1], [40500, 1]].map(([s, side], i) => ({ no: i + 1, s, to: s + 160, side, off: 27 }));

// ---- Which part of the line is near ----
// s of the place on the line nearest to (x, z). Quick within 640 m of the line (`close`: null further off, as fast as a look into a table), a walk along all of it elsewhere
export function near(x, z, close = false) {
  if (!filled) fill(); const l = squares.get((floor(x / CELL) + HALF) * 256 + floor(z / CELL) + HALF); if (!l && close) return null;
  let best = null, d = 1e18; for (const p of l ?? spots) { const q = (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z); if (q < d) { d = q; best = p; } }
  if (l && d > CELL * CELL && !close) for (const p of spots) { const q = (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z); if (q < d) { d = q; best = p; } }
  let s = best.s; for (let i = 0; i < 2; i++) { at(s, _p); const c = cos(_p.heading), e = sin(_p.heading), u = x - _p.x, v = z - _p.z; s += clamp(-(u * e + v * c) / max(0.3, 1 - legAt(s).k * (u * c - v * e)), -60, 60); } return clamp(s, 0, whole);
}
// where a point is, as the line sees it: { s, side (metres to the right hand going up), up (metres over the rails), y (the rails there) }, or null further off than 640 m
export function beside(x, z, y = 0, out = {}) {
  const s = near(x, z, true); if (s === null) return null; at(s, _p); out.s = s; out.side = (x - _p.x) * cos(_p.heading) - (z - _p.z) * sin(_p.heading); out.y = _p.y; out.up = y - _p.y; out.heading = _p.heading; return out;
}
// the way back: s, metres to the right, metres over the rails
export function place(s, side = 0, up = 0, out = {}) { at(s, out); out.x += cos(out.heading) * side; out.z -= sin(out.heading) * side; out.y += up; return out; }

// ---- The tunnels from inside ----
export const tunnelAt = s => { for (const t of TUNNELS) if (s >= t.from && s <= t.to) return t; return null; };
// how far the walls are at s in tunnel t: out.left, out.right (metres from the middle, both over 0), out.high (the crown over the rails), out.hall: 0 to 1, how far the hall has opened
export function tube(t, s, out = {}) {
  const H = t.hall; out.left = out.right = t.w / 2; out.high = t.h; out.hall = 0;
  if (H && s > H.from && s < H.to) { out.hall = 1; out[H.side > 0 ? 'right' : 'left'] += H.deep; }
  return out;
}
// how much room there is round a point in a tunnel: metres to the nearest wall or roof (under 0: in the rock), or null if it is beside no tunnel. `end` metres more are allowed before the mouths
const _b = {}, _t = {};
export function room(x, y, z, end = 0) {
  const b = beside(x, z, y, _b); if (!b) return null; let t = null; for (const o of TUNNELS) if (b.s >= o.from - end && b.s <= o.to + end) t = o; if (!t) return null;
  const q = tube(t, b.s, _t), r = t.w / 2, foot = t.h - r;
  if (q.hall && (t.hall.side > 0 ? b.side > 0 : b.side < 0)) { const a = t.hall.side * b.side; return min(b.up, t.hall.h - b.up, r + t.hall.deep - a); }          // (in the hall's half)
  return min(b.up, b.up > foot ? r - hypot(b.side, b.up - foot) : r - abs(b.side));
}

// ---- The ground it asks for (LAND): give it the height the land would have, it answers with the height that the line leaves ----
// Bed, cuttings and banks where it runs on the ground; nothing in the way under the viaducts; rock enough over the tunnels; a wall for every portal.
const FLAT = 40, CUT = 1.75, BANK = 0.8, LOW = 1.6, DOOR = 26, RISE = 2.1;          // half the level strip (two squares of the grid); metres up a cutting, down a bank for each metre out; how far the ground lies under the rails
// how far to each side the ground is level at s
export function flatAt(s, k = LINE.kind(s)) {
  let flat = k.kind === 'station' ? max(FLAT, min(STATIONS[k.id === 'halt' ? 1 : 0].wide, FLAT + min(s - k.from + (k.from ? 0 : 999), k.to - s) * 0.5)) : k.kind === 'shed' ? 60 : FLAT;
  // (before a mouth the cutting is as wide as the tunnel, for him who flies in; and the rock begins only DOOR metres inside it, behind the portal's face: its slope would stand in the opening)
  for (const t of TUNNELS) { const e = max(t.from + DOOR - s, s - t.to + DOOR); if (e > 0 && e < 330) flat = max(flat, FLAT + (t.w / 2 + 10 - FLAT) * clamp((330 - e) / 130, 0, 1)); }
  return flat;
}
export function ground(x, z, h) {
  const b = beside(x, z, 0, _b); if (!b) return h; const d = abs(b.side), s = b.s; if (d > 620) return h; const k = LINE.kind(s), bed = b.y - LOW;
  const flat = flatAt(s, k);
  if (k.kind === 'tunnel') {
    const t = tunnelAt(s); if (!t) return h; const deep = min(s - t.from, t.to - s), wide = t.w / 2 + 34 + (t.hall && s > t.hall.from - 30 && s < t.hall.to + 30 ? t.hall.deep : 0);
    // (over the first hundred metres the hill climbs in one even slope behind the portal's roof: in steps of the grid its edges would be seen from inside, across the opening)
    if (deep >= DOOR) { const most = t.h + 30 + min(deep, 160) * 0.35, rise = (deep - DOOR) * RISE - 4; return min(max(h, b.y + min(rise, most) - max(0, d - wide) * 1.5), b.y + rise + max(0, d - wide) * CUT); }          // (a spur, if there is none)
  }
  if (k.kind === 'viaduct') {
    const v = k.id === 'nine' ? NINE : HARP, e = min(s - v.from, v.to - s), most = v === NINE ? v.under : 60, low = b.y - LOW - min(most, 6 + max(0, e - 8) * (v === NINE ? 1.5 : 2.5));
    if (v === HARP) return d < 90 ? min(h, low) : min(h, low + (d - 90) * 1.2);
    return min(h, low + max(0, b.side - 60) * 0.75);          // (Old Nine: a ravine that comes down out of the east wall)
  }
  return clamp(h, bed - max(0, d - flat) * BANK, bed + max(0, d - flat) * CUT);
}
// Where nothing grows and nothing lies about (0 to 1): on the bed and its shoulders, in the wide cuttings before the mouths, on the portals' blocks and under the viaducts
export function bare(x, z) {
  const b = beside(x, z, 0, _b); if (!b) return 0; const d = abs(b.side), s = b.s, k = LINE.kind(s).kind; let r = k === 'tunnel' ? 0 : k === 'viaduct' ? 52 : k === 'station' ? 60 : k === 'shed' ? 74 : 72;
  if (s > NINE.from - 90 && s < NINE.to + 90) r = max(r, b.side < 0 ? 190 : 84);          // (Old Nine stands in the open: nine arches are to be seen, and not the tops of firs)
  for (const t of TUNNELS) { const e = max(t.from - s, s - t.to); if (e > -125 && e < 260) r = max(r, t.w / 2 + 40 - max(0, e - 120) * 0.3); }
  return r ? clamp((r + 26 - d) / 26, 0, 1) : 0;
}
Object.assign(LINE, { beside, place, tube, room, ground, tunnelAt, bare, flatAt });
