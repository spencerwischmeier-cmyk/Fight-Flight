// Every house of the Charterlands as plain numbers (act 8, SIGNET): the capital's blocks, churches, spires, walls, bells, bridges, its suburbs; the villages and Tuppence. One long list, eight numbers a piece. No page, no three.js: runs in Node (what is hit:
// charter-solid.js) and on the page (what is seen: charter-city.js). The same dice every time. Metres from the country's middle, x to the east, z to the south.   docs/CHARTER-CITY.md
//   housesIn(ground)          a generator that stops for breath -> { P: Float32Array (N numbers a piece), n, chunks }      ground(x, z): metres over the water. The lots are LAND's (charter-plan.js)
//   solids(ground)            what a jet can meet: the same places, for charter-solid.js (`stands`)
// The way it's done is city-houses.js': a block of the town is four rows of houses round a court; near by its houses stand there one by one (cls 2), then each row is one or two roofs (3), then the block is one ring of roofs (4), then a lump (5), and from the horizon every third lump (6).
import { COURSES, SPOKES, SQUARES, outOf, river, BLOCKS, prepare, BELLS, WALLS, NIBS, GATE, STATION, LEVEL, VILLAGES } from './charter-plan.js';
import { stands, first } from './charter-solid.js';
export const N = 8, CHUNK = 256;
// a piece: x, z, foot, height (to the ridge) | half its width and depth (whole steps of 5 cm: width + 4096 * depth), which way it lies (radians), look (front + 16 * roof + 128 * kind + 4096 * seed (0 to 255) + 2^20 * pitch), colour of its walls (three bytes, 128: as the picture has it)
export const BOX = 0, ROUND = 1, GABLE = 2, HOUSE = 3, STEP = 4, RING = 5, LUMP = 6, SPIRE = 7, DOME = 8, TENT = 9;      // shapes (TENT: a gable without its ends, for far away; HOUSE: a gable with dormers and a chimney; STEP: its stepped gable to the street; RING: a whole block with its court; LUMP: the same from afar)
export const WALL = 0, MASON = 1, PLAIN = 2, CREST = 3, ARCHED = 4, GLASS = 5, CLOCK = 6;      // kinds (WALL: windows; MASON: great stones; PLAIN: its own colour; CREST: great stones with battlements; ARCHED: stones with arches one can see through, the colour says how: red so many hundred metres from one to the next, green how high they are open; GLASS: an iron hall)
export const FRONT = { grey: 0, plaster: 1, grand: 2, factory: 3, brick: 4, timber: 5 };
export const SLATE = 0, GREYSLATE = 1, TILE = 2, COPPER = 3, STONE = 4, THATCH = 5, GOLD = 6;      // roofs
let seed = 1; const R = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const start = (x, z) => { seed = Math.round(x * 7.3) ^ Math.round(z * 3.1) << 8 ^ 0x5bd1; R(); }, among = (a, b) => a + (b - a) * R(), pick = l => l[Math.floor(R() * l.length)], clamp = (x, a, b) => (x < a ? a : x > b ? b : x), chance = p => R() < p, mix = (a, b, t) => a + (b - a) * t;

// ---- the list, written straight into numbers
let P = null, tag = null, n = 0, key = 0, land = () => 12, hits = null;
const room = () => { if (n < tag.length) return; const p = new Float32Array(P.length * 1.5), t = new Uint32Array(tag.length * 1.5); p.set(P); t.set(tag); P = p; tag = t; };
const at0 = (x, z) => { key = Math.floor((x + 20480 + 640) / CHUNK) * 256 + Math.floor((z + 20480 + 640) / CHUNK); }, by1 = v => Math.max(0, Math.min(255, Math.round(v * 128)));
function put(shape, cls, x, z, a, y, h, w, d, front, roof, tint, kind = WALL, pitch = 4, s = R()) {
  if (!P) return; room(); const o = n * N; P[o] = x; P[o + 1] = z; P[o + 2] = y; P[o + 3] = h; P[o + 4] = Math.min(4095, Math.round(w * 10)) + 4096 * Math.min(4095, Math.round(d * 10)); P[o + 5] = a; P[o + 6] = front + 16 * roof + 128 * kind + 4096 * Math.floor(s * 255.99) + 1048576 * pitch; P[o + 7] = by1(tint[0]) + 256 * by1(tint[1]) + 65536 * by1(tint[2]);
  tag[n++] = key * 128 + shape * 8 + cls;
}
const hit = (x, z, y, h, w, d, a, more) => { if (hits) hits.push({ x, z, y, h, w, d, a, ...more }); }, hitR = (x, z, y, h, r, more) => { if (hits) hits.push({ x, z, y, h, r, ...more }); };
const STONES = [[1, 1, 1], [1.12, 1.06, 0.96], [0.84, 0.86, 0.90], [1.22, 1.14, 0.98], [0.95, 0.90, 0.84], [1.05, 1.06, 1.08]], WHITE = [1, 1, 1], WALLSTONE = [1.10, 1.06, 1.00];
export const RISE = q => 0.55 + 0.15 * q;      // (how steep: metres up for each metre in)

// ---- a block of the capital: houses round a court
const DEEP = 13;      // metres a row is deep
function block(x, z, a, w, d, high, far, tone) {
  start(x, z); at0(x, z); const y = Math.min(land(x, z), land(x + w * 0.4, z), land(x - w * 0.4, z)) - 1.5, c = Math.cos(a), s = Math.sin(a), T = pick(STONES), px = (u, v) => x + u * c - v * s, pz = (u, v) => z + u * s + v * c, roof0 = chance(0.10) ? TILE : chance(0.3) ? GREYSLATE : SLATE;
  const front0 = chance(tone) ? FRONT.plaster : chance(0.10) ? FRONT.grand : FRONT.grey, rise = DEEP / 2 * RISE(5), q = Math.PI / 2; hit(x, z, y, high + rise * 0.6, w, d, a); if (!P) return y;
  put(RING, 4, x, z, a, y, high + rise, w, d, front0, roof0, T, WALL, 5); put(LUMP, 5, x, z, a, y, high + rise, w, d, front0, roof0, T, WALL, 5); if (far) put(LUMP, 6, x, z, a, y, high + rise + 7, w * 1.5, d * 1.35, front0, roof0, T, WALL, 5);
  for (let r = 0; r < 4; r++) {
    const long = r < 2, L = long ? w : d - 2 * DEEP + 1, off = (long ? d : w) / 2 - DEEP / 2, side = r % 2 ? -1 : 1; if (L < 8) continue;
    // (which way it looks: its street side is +z in its own body)
    const ang = a + (long ? (side > 0 ? 0 : Math.PI) : (side > 0 ? -q : q)), mu = long ? 0 : side * off, mv = long ? side * off : 0, ca = Math.cos(ang), sa = Math.sin(ang), mx = px(mu, mv), mz = pz(mu, mv), half = long ? 2 : 1; let h9 = 0;
    for (let i = 0; i < half; i++) { const l = L / half, t = (i + 0.5) * l - L / 2; put(GABLE, 3, mx + t * ca, mz + t * sa, ang, y, high + rise + (i ? -1 : 1) * among(0.3, 2.6), l, DEEP, front0, roof0, T, WALL, 5); }
    for (let t = 0; t < L - 3;) {
      let l = among(9, 16.5); if (L - t - l < 8) l = L - t; const h = clamp(high + among(-3.8, 3.8) + (h9 = -h9 * 0.3), 12, 46), m = t + l / 2 - L / 2, front = chance(tone) ? FRONT.plaster : chance(0.05) ? FRONT.grand : FRONT.grey, k = among(0.84, 1.14), tint = (front === FRONT.plaster ? WHITE : pick(STONES)).map(v => v * k), roof = chance(0.72) ? roof0 : chance(0.06) ? COPPER : chance(0.22) ? TILE : chance(0.5) ? GREYSLATE : SLATE;
      if (l < 12.5 && chance(0.42)) put(STEP, 2, mx + m * ca, mz + m * sa, ang, y, h + l / 2 * RISE(6), l, DEEP, front, roof, tint, WALL, 6); else put(HOUSE, 2, mx + m * ca, mz + m * sa, ang, y, h + DEEP / 2 * RISE(5), l + 0.1, DEEP, front, roof, tint, WALL, 5); t += l;
    }
  }
  // a turret with a needle on a corner: that is what makes the town's edge ragged
  if (chance(0.34)) { const u = (chance(0.5) ? 1 : -1) * (w / 2 - 1.5), v = (chance(0.5) ? 1 : -1) * (d / 2 - 1.5), r = among(2.4, 3.6), h = high + among(5, 12), k = among(12, 26); put(ROUND, 1, px(u, v), pz(u, v), a, y + high * 0.45, h - high * 0.45, 2 * r, 2 * r, FRONT.grey, SLATE, T, MASON); put(SPIRE, 7, px(u, v), pz(u, v), a, y + h, k, 2.3 * r, 2.3 * r, 0, chance(0.35) ? COPPER : SLATE, WHITE, PLAIN); }
  return y;
}
// ---- a church: a nave, a tower, a spire
function church(x, z, a, k, copper) {
  start(x, z); at0(x, z); const y = land(x, z) - 1.5, c = Math.cos(a), s = Math.sin(a), T = pick(STONES).map(v => v * 0.92), L = 46 * k, W = 17 * k, H = 19 * k, t = 11 * k, th = among(46, 66) * k, sp = among(38, 72) * k, tx = x - c * (L / 2 + t * 0.4), tz = z - s * (L / 2 + t * 0.4), rf = copper ? COPPER : SLATE;
  put(GABLE, 0, x, z, a, y, H + W / 2 * RISE(6), L, W, FRONT.grand, rf, T, WALL, 6); put(BOX, 1, x, z, a, y, H * 0.55, L * 0.96, W * 1.75, FRONT.grand, rf, T, WALL); put(BOX, 0, tx, tz, a, y, th, t, t, FRONT.grand, SLATE, T, MASON); put(SPIRE, 0, tx, tz, a, y + th, sp, t * 1.02, t * 1.02, 0, rf, WHITE, PLAIN);
  for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) put(SPIRE, 1, tx + (u * c - v * s) * t * 0.46, tz + (u * s + v * c) * t * 0.46, a, y + th - 1, sp * 0.27, 1.9 * k, 1.9 * k, 0, STONE, T, PLAIN);
  put(BOX, 1, tx, tz, a, y + th - 9 * k, 6 * k, t * 0.44, t * 1.03, 0, SLATE, [0.05, 0.05, 0.055], PLAIN); put(BOX, 1, tx, tz, a, y + th - 9 * k, 6 * k, t * 1.03, t * 0.44, 0, SLATE, [0.05, 0.05, 0.055], PLAIN);
  put(SPIRE, 1, x + c * L * 0.25, z + s * L * 0.25, a, y + H + W / 2 * RISE(6) - 1, 13 * k, 2.4 * k, 2.4 * k, 0, rf, WHITE, PLAIN); hit(x, z, y, H + W * 0.4, L, W * 1.3, a); hit(tx, tz, y, th + sp * 0.35, t, t, a); hit(tx, tz, y + th, sp * 0.75, t * 0.4, t * 0.4, a);
}
// ---- a great house of the Charter's: grand fronts, a drum and a green dome
function hall(x, z, a, k) {
  start(x, z); at0(x, z); const y = land(x, z) - 1.5, T = pick(STONES), w = 74 * k, d = 58 * k, h = 30 * k, r = 13 * k; put(BOX, 0, x, z, a, y, h, w, d, FRONT.grand, COPPER, T, WALL); put(BOX, 1, x, z, a, y + h, 3, w * 0.7, d * 0.7, FRONT.grand, COPPER, T, PLAIN); put(ROUND, 0, x, z, a, y + h, 15 * k, 2 * r, 2 * r, FRONT.grand, COPPER, T, WALL); put(DOME, 0, x, z, a, y + h + 15 * k, r * 1.05, 2.1 * r, 2.1 * r, 0, COPPER, WHITE, PLAIN); put(ROUND, 1, x, z, a, y + h + 15 * k + r, 5 * k, 4.4 * k, 4.4 * k, 0, COPPER, T, MASON); put(SPIRE, 0, x, z, a, y + h + 20 * k + r, 12 * k, 4.6 * k, 4.6 * k, 0, GOLD, WHITE, PLAIN);
  hit(x, z, y, h, w, d, a); hitR(x, z, y + h, 16 * k + r * 0.8, r);
}

// ---- the capital, on LAND's lots
let count = 0;
const CITY = ['island', 'inkside', 'clerks', 'copper', 'slates', 'bells', 'seal', 'harvest', 'margaret', 'candle'];
function* capital() {
  for (const q of CITY) { const L = BLOCKS[q]; yield; for (let i = 0; i < L.length; i++) { const b = L[i], w = 2 * b.w, d = 2 * b.d, k = b.seed * 977 % 1; count++;
    if (k < 0.040 && w > 38) church(b.x, b.z, b.a + (w > d ? 0 : Math.PI / 2), clamp(Math.max(w, d) / 62, 0.7, 1.35), k < 0.010); else if (k > 0.986 && w > 46 && d > 44) hall(b.x, b.z, b.a, clamp(Math.min(w / 74, d / 58), 0.75, 1.2)); else block(b.x, b.z, b.a, w, d, b.high, i % 3 === 0, q === 'island' || q === 'inkside' ? 0.05 : q === 'candle' || q === 'margaret' ? 0.30 : 0.13);
    if (i % 40 === 39) yield; } }
  for (const W of WALLS) yield* wall(W); gate(); for (const b of BELLS) { bell(b); yield; } station(); for (const b of NIBS) nib(b); yield; quays(); yield; streets(); yield;
}
// what stands about in the avenues and squares: tram lines, lamp posts, a tram here and there, kiosks, stalls, a column with something gold on it
function streets() {
  const y = LEVEL.city, POST = [0.10, 0.12, 0.11], bit = (shape, x, z, a, y0, h, w, d, roof, tint, kind = PLAIN) => { at0(x, z); put(shape, 1, x, z, a, y0, h, w, d, 0, roof, tint, kind); };
  for (const s of SPOKES) { const c = Math.cos(s.a), q = Math.sin(s.a), n = Math.hypot(s.x1 - s.x0, s.z1 - s.z0); start(s.x0, s.z1); for (let t = 20; t < n; t += 40) { const X = s.x0 + c * t, Z = s.z0 + q * t; if (river(X, Z) > -14 || outOf(X, Z) > 4660) continue; if (s.id !== 'gate') for (const v of [-2.1, 2.1]) for (const r of [-0.75, 0.75]) bit(BOX, X - q * (v + r), Z + c * (v + r), s.a, y - 0.1, 0.22, 40.5, 0.16, STONE, [0.30, 0.31, 0.33]); if (t % 80 < 40) for (const v of [-1, 1]) bit(BOX, X - q * v * (s.wide / 2 - 3), Z + c * v * (s.wide / 2 - 3), s.a, y - 0.3, 6.2, 0.26, 0.26, STONE, POST); if (chance(0.045) && s.id !== 'gate') { const v = chance(0.5) ? 2.1 : -2.1, col = pick([[0.62, 0.16, 0.10], [0.16, 0.34, 0.24], [0.70, 0.55, 0.22]]); bit(BOX, X - q * v, Z + c * v, s.a, y + 0.6, 1.3, 15, 2.5, STONE, col); bit(BOX, X - q * v, Z + c * v, s.a, y + 1.9, 1.1, 14.8, 2.4, STONE, [0.12, 0.14, 0.16]); bit(BOX, X - q * v, Z + c * v, s.a, y + 3.0, 0.5, 15.1, 2.6, STONE, [1.1, 1.02, 0.85]); } if (chance(0.10)) { const v = (chance(0.5) ? 1 : -1) * (s.wide / 2 - 5.5); bit(ROUND, X - q * v, Z + c * v, 0, y - 0.2, 3.1, 2.6, 2.6, COPPER, [0.30, 0.42, 0.34]); bit(DOME, X - q * v, Z + c * v, 0, y + 2.9, 1.2, 3.2, 3.2, COPPER, WHITE); } } }
  for (const s of SQUARES) { if (s.name === 'Station Square') continue; start(s.x, s.z); at0(s.x, s.z); put(ROUND, 1, s.x, s.z, 0, y - 0.3, 1.1, 17, 17, 0, STONE, [1.0, 0.98, 0.92], MASON); put(ROUND, 0, s.x, s.z, 0, y, 27, 3.4, 3.4, 0, STONE, [1.15, 1.10, 1.0], MASON); put(BOX, 1, s.x, s.z, 0, y + 26.5, 1.6, 5, 5, 0, STONE, [1.1, 1.05, 0.95], MASON); put(SPIRE, 0, s.x, s.z, 0, y + 28, 7, 2.6, 2.6, 0, GOLD, WHITE, PLAIN);
    for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, r = s.r * (0.44 + 0.22 * (i % 3) / 2), x = s.x + Math.cos(a) * r, z = s.z + Math.sin(a) * r; if (SPOKES.some(p => Math.abs((x - p.x0) * Math.sin(p.a) - (z - p.z0) * Math.cos(p.a)) < p.wide / 2 + 1)) continue; const col = pick([[0.95, 0.20, 0.14], [1.0, 0.86, 0.62], [0.24, 0.40, 0.55], [0.80, 0.56, 0.16], [0.30, 0.46, 0.26]]); bit(BOX, x, z, a, y - 0.2, 1.3, 2.2, 3.4, STONE, [0.55, 0.42, 0.30]); at0(x, z); put(GABLE, 1, x, z, a + Math.PI / 2, y + 2.1, 1.3, 4.4, 3.2, 0, TILE, col, PLAIN, 2); } for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; bit(BOX, s.x + Math.cos(a) * s.r * 0.84, s.z + Math.sin(a) * s.r * 0.84, a, y - 0.3, 6.2, 0.26, 0.26, STONE, POST); } }
}
// the river's quays: walls of stone with a paved way on them
function quays() { for (const L of COURSES) for (let i = 1; i < L.length; i++) { const p = L[i - 1], q = L[i], x = (p[0] + q[0]) / 2, z = (p[1] + q[1]) / 2, len = Math.hypot(q[0] - p[0], q[1] - p[1]); if (outOf(x, z) > 5960) continue; const a = Math.atan2(q[1] - p[1], q[0] - p[0]), half = (p[2] + q[2]) / 4 + 6; for (const s of [-1, 1]) { const X = x - Math.sin(a) * s * half, Z = z + Math.cos(a) * s * half; if (river(X, Z) > 3) continue; at0(X, Z); put(BOX, 7, X, Z, a, 2, LEVEL.city - 1.6 + 0.1 * s, len + 7, 17, 0, STONE, WALLSTONE, MASON); } } }
function* wall(W) {
  const T = 2 * Math.PI, C = { x: 9000, z: -2000 }, on = (a, t = 0) => [C.x + Math.cos(a) * W.r - Math.sin(a) * t, C.z + Math.sin(a) * W.r + Math.cos(a) * t], G = [...W.gaps].sort((p, q) => p.a - q.a), foot = LEVEL.city - 3, H = W.high + 3;
  const piece = (a, len) => { const [x, z] = on(a), y = Math.min(foot, land(x, z) - 3), dir = a + Math.PI / 2; at0(x, z); put(BOX, 0, x, z, dir, y, foot + H - y, len, W.thick * 0.72, 0, STONE, WALLSTONE, CREST); put(BOX, 1, x, z, dir, y, W.high * 0.42, len, W.thick, 0, STONE, WALLSTONE, MASON); hit(x, z, y, foot + H - y, len, W.thick * 0.8, dir); };
  for (let i = 0; i < G.length; i++) {      // from the end of one gap to the beginning of the next
    const a0 = G[i].a + G[i].half / W.r, a1 = (i + 1 < G.length ? G[i + 1].a : G[0].a + T) - G[(i + 1) % G.length].half / W.r, n = Math.max(1, Math.round((a1 - a0) * W.r / 104)); if (a1 <= a0) continue; for (let k = 0; k < n; k++) piece(mix(a0, a1, (k + 0.5) / n), (a1 - a0) * W.r / n + 3); yield;
  }
  for (const g of G) {
    if (g.kind === 'great') continue; const [x, z] = on(g.a), dir = g.a + Math.PI / 2, len = 2 * g.half + 4; at0(x, z);
    if (g.kind === 'water') { put(BOX, 0, x, z, dir, 6, foot + H - 6, len, W.thick * 0.8, 0, STONE, [Math.min(0.42, len / Math.round(len / 34) / 100), 0.17, 1], ARCHED); hit(x, z, 23, foot + H - 23, len, W.thick * 0.8, dir); }
    else { const many = Math.max(1, Math.round(len / 38)), open = g.half > 40 ? 0.40 : 0.27; put(BOX, 0, x, z, dir, foot, H + 5, len, W.thick * 0.9, 0, STONE, [len / many / 100, open, 1], ARCHED); hit(x, z, foot + open * 100, H + 5 - open * 100, len, W.thick * 0.9, dir); }
    if (g.kind === 'rail' || W.id === 'outer' && g.kind === 'water' && Math.abs(g.a) > 2) continue;      // (two towers beside it, with hats)
    for (const s of [-1, 1]) { const [px, pz] = on(g.a, s * (g.half + 12)); at0(px, pz); put(BOX, 0, px, pz, dir, foot, W.tower.high + 10, 25, W.thick + 8, 0, STONE, WALLSTONE, CREST); put(SPIRE, 0, px, pz, dir, foot + W.tower.high + 8, 27, 21, 21, 0, g.half > 20 ? COPPER : SLATE, WHITE, PLAIN); hit(px, pz, foot, W.tower.high + 10, 25, W.thick + 8, dir); hit(px, pz, foot + W.tower.high + 10, 14, 10, 10, dir); }
  }
  W.towers.forEach((t, i) => { at0(t.x, t.z); const r = W.tower.half * 0.72, y = Math.min(foot, land(t.x, t.z) - 3), h = foot + W.tower.high + 4 * Math.sin(i * 2.3) - y; put(i % 3 === 1 ? BOX : ROUND, 0, t.x, t.z, t.a, y, h, 2 * r, 2 * r, 0, STONE, WALLSTONE, CREST); hitR(t.x, t.z, y, h, r + 1); if (i % 2 === 0) { put(SPIRE, 0, t.x, t.z, t.a, y + h - 2, 25 + 6 * (i % 3), 2 * r - 5, 2 * r - 5, 0, i % 8 === 0 ? COPPER : SLATE, WHITE, PLAIN); hitR(t.x, t.z, y + h, 13, r * 0.5); } });
}
// the Great Gate's two towers and what goes over it. One goes through it along x (its leaves: charter-walls.js, `gate`)
function gate() {
  const G = GATE; at0(G.x, G.z); const y = LEVEL.city - 3, T = WALLSTONE;
  for (const k of [-1, 1]) { const x = G.x, z = G.z + k * (G.wide / 2 + 20); put(BOX, 0, x, z, 0, y, 126, 46, 40, 0, STONE, T, CREST); put(BOX, 0, x, z, 0, y + 124, 16, 30, 27, 0, STONE, T, CREST); put(SPIRE, 0, x, z, 0, y + 138, 50, 29, 26, 0, COPPER, WHITE, PLAIN); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { put(ROUND, 0, x + u * 23, z + v * 20, 0, y, 134, 9, 9, 0, STONE, T, CREST); put(SPIRE, 0, x + u * 23, z + v * 20, 0, y + 133, 18, 9, 9, 0, SLATE, WHITE, PLAIN); } hit(x, z, y, 138, 47, 41, 0); hit(x, z, y + 138, 32, 13, 13, 0); }
  put(BOX, 0, G.x, G.z, 0, LEVEL.city + G.high, 24, 34, G.wide + 4, 0, STONE, T, CREST); hit(G.x, G.z, LEVEL.city + G.high, 24, 34, G.wide + 4, 0); for (let i = -3; i <= 3; i++) put(SPIRE, 0, G.x, G.z + i * 16, 0, LEVEL.city + G.high + 22, i ? 14 : 32, i ? 5 : 11, i ? 5 : 11, 0, i ? STONE : GOLD, T, PLAIN);
}
// ---- the seven bells' towers, each another; open at the top: four piers, a roof on them, and the bell hangs between (it is drawn by charter-spires.js)
const BELL_AT = [84, 94, 90, 98, 90, 104, 124];
/** where a bell hangs: metres from the country's middle, metres over the water; wide: across its lip; a: the way its tower lies */
export const bellOf = b => ({ x: b.x, z: b.z, y: b.level - 2 + BELL_AT[b.n - 1], wide: b.n === 7 ? 15 : 9, a: Math.atan2(b.z + 2000, b.x - 9000) });
function bell(b0) {
  const b = { x: b0.x, z: b0.z, h: b0.high, form: b0.n - 1, bell: BELL_AT[b0.n - 1], half: b0.half }; start(b.x, b.z); at0(b.x, b.z); const y = LEVEL.city - 2, T = [[1.15, 1.08, 0.95], [1.0, 1.0, 1.02], [1.25, 1.10, 0.88], [0.92, 0.95, 1.0], [1.1, 1.0, 0.92], [1.2, 1.15, 1.05], [1.05, 1.0, 0.94]][b.form], a = Math.atan2(b.z + 2000, b.x - 9000), c = Math.cos(a), s = Math.sin(a), big = b.form === 6, w = 2 * b.half * (b.form === 4 ? 0.65 : big ? 0.92 : 0.86), lo = b.bell - (big ? 20 : 13), hi = b.bell + (big ? 14 : 9), P1 = (u, v) => [b.x + u * c - v * s, b.z + u * s + v * c];
  const box = (u, v, h0, h, w1, d1, kind = MASON, front = FRONT.grand, roof = STONE) => { const [x, z] = P1(u, v); put(BOX, 0, x, z, a, y + h0, h, w1, d1, front, roof, T, kind); }, cone = (u, v, h0, h, w1, roof, tint = WHITE) => { const [x, z] = P1(u, v); put(SPIRE, 0, x, z, a, y + h0, h, w1, w1, 0, roof, tint, PLAIN); };
  const piers = (w1, p, h0, h) => { for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) box(u * (w1 - p) / 2, v * (w1 - p) / 2, h0, h, p, p); };
  if (b.form === 4) {      // two shafts, and the bell between them under a bridge
    for (const k of [-1, 1]) { box(0, k * 15, 0, b.h - 26, 15, 13); cone(0, k * 15, b.h - 26, 26, 14, COPPER); } box(0, 0, 0, lo - 6, 13, 20); box(0, 0, hi + 2, 8, 13, 20); cone(0, 0, hi + 10, 12, 6, GOLD); hit(b.x, b.z, y, b.h - 10, 15, 43, a); return;
  }
  if (b.form === 1 || b.form === 5) {      // round ones: green dome; a hat of red tiles
    put(ROUND, 0, b.x, b.z, a, y, lo, w, w, FRONT.grand, STONE, T, MASON); put(ROUND, 0, b.x, b.z, a, y + lo - 3, 3.2, w + 4, w + 4, 0, STONE, T, CREST); for (let i = 0; i < 6; i++) { const q = i / 6 * 2 * Math.PI, [x, z] = P1(Math.cos(q) * (w / 2 - 1.6), Math.sin(q) * (w / 2 - 1.6)); put(BOX, 0, x, z, a + q, y + lo, hi - lo, 3, 3, 0, STONE, T, MASON); }
    put(ROUND, 0, b.x, b.z, a, y + hi, 4, w + 3, w + 3, 0, STONE, T, MASON); if (b.form === 1) { put(DOME, 0, b.x, b.z, a, y + hi + 4, w * 0.56, w + 1, w + 1, 0, COPPER, WHITE, PLAIN); cone(0, 0, hi + 3 + w * 0.56, b.h - hi - 3 - w * 0.56, 4, GOLD); } else cone(0, 0, hi + 4, b.h - hi - 4, w + 5, TILE); hitR(b.x, b.z, y, b.h - 8, w / 2 + 1); return;
  }
  if (b.form === 3) { box(0, 0, 0, 40, w + 12, w + 12, WALL); box(0, 0, 40, 28, w + 5, w + 5, WALL); piers(w + 14, 5, 0, 48); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) cone(u * (w + 9) / 2, v * (w + 9) / 2, 48, 16, 5, SLATE); box(0, 0, 68, lo - 68, w, w); }
  else box(0, 0, 0, lo, w, w); box(0, 0, lo - 2.5, 2.6, w + 3, w + 3, CREST); const p = big ? 9 : 5; piers(w, p, lo, hi - lo); box(0, 0, hi, big ? 9 : 5, w + 3, w + 3, MASON);
  if (big) {      // Big Margaret: clocks on four sides, turrets on the corners, a spire as high as a church
    box(0, 0, 0, 34, w + 22, w + 22, WALL); piers(w + 8, 11, 0, lo - 10); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { cone(u * (w - 3) / 2, v * (w - 3) / 2, hi + 9, 34, 11, COPPER); cone(u * (w + 12) / 2, v * (w + 12) / 2, 34, 18, 7, SLATE); } box(0, 0, hi + 9, 20, w - 7, w - 7, CLOCK, 2); cone(0, 0, hi + 29, b.h - hi - 29, w - 9, COPPER);
    hit(b.x, b.z, y, 34, w + 22, w + 22, a); hit(b.x, b.z, y, hi + 28, w + 3, w + 3, a); hit(b.x, b.z, y + hi + 28, (b.h - hi - 28) * 0.7, 14, 14, a); return;
  }
  if (b.form === 0) cone(0, 0, hi + 5, b.h - hi - 5, w + 3, SLATE); else if (b.form === 2) { for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) cone(u * (w - 2) / 2, v * (w - 2) / 2, hi + 5, 17, 4.6, STONE, T); box(0, 0, hi + 4, 5, w - 3, w - 3, CREST); cone(0, 0, hi + 8, b.h - hi - 8, 9, COPPER); } else cone(0, 0, hi + 5, b.h - hi - 5, w * 0.72, SLATE);
  hit(b.x, b.z, y, hi + 12, w + 2, w + 2, a);
}
function station() { const S = STATION, c = Math.cos(S.a), s = Math.sin(S.a), L = 2 * S.w; at0(S.x, S.z); const y = LEVEL.city - 1; for (const k of [-1, 0, 1]) put(GABLE, 0, S.x - s * k * 39, S.z + c * k * 39, S.a, y, k ? 32 : S.high, L, k ? 38 : 42, 0, GREYSLATE, [0.7, 0.8, 0.82], GLASS, 3); const x = S.x - c * (L / 2 + 9), z = S.z - s * (L / 2 + 9); put(BOX, 0, x, z, S.a, y, 34, 20, 126, FRONT.grand, COPPER, WHITE, WALL); put(BOX, 0, x, z, S.a, y + 34, 20, 14, 14, FRONT.grand, COPPER, WHITE, CLOCK); put(SPIRE, 0, x, z, S.a, y + 54, 18, 14, 14, 0, COPPER, WHITE, PLAIN); hit(S.x, S.z, y, 34, L, 2 * S.d, S.a); hit(x, z, y, 36, 20, 126, S.a); hit(x, z, y, 62, 13, 13, S.a); }
function nib(b) { at0(b.x, b.z); const y = 7, top = b.deck - y; put(BOX, 0, b.x, b.z, b.a, y, top, b.long, b.wide, 0, STONE, [b.long / Math.round(b.long / 37) / 100, (LEVEL.water + b.clear - y) / 100, 1], ARCHED); hit(b.x, b.z, LEVEL.water + b.clear, b.deck - LEVEL.water - b.clear, b.long, b.wide, b.a); const c = Math.cos(b.a), s = Math.sin(b.a); for (const k of [-1, 1]) for (const v of [-1, 1]) { const x = b.x + c * k * (b.long / 2 - 3) - s * v * (b.wide / 2 + 3), z = b.z + s * k * (b.long / 2 - 3) + c * v * (b.wide / 2 + 3); put(BOX, 0, x, z, b.a, y, top + 14, 8, 7, 0, STONE, WALLSTONE, MASON); put(SPIRE, 0, x, z, b.a, y + top + 14, 10, 8, 7, 0, COPPER, WHITE, PLAIN); } for (const v of [-1, 1]) put(BOX, 1, b.x - s * v * (b.wide / 2 - 0.5), b.z + c * v * (b.wide / 2 - 0.5), b.a, b.deck, 1.2, b.long, 0.8, 0, STONE, WALLSTONE, MASON); }

// ---- the suburbs and the night shift's streets: rows of brick houses (house by house near by, one roof from afar)
function row(b, i, works) {
  start(b.x, b.z); at0(b.x, b.z); const y = land(b.x, b.z) - 1.2, len = 2 * b.w, d = 2 * b.d - 1, a = b.a + (b.seed > 0.5 ? Math.PI : 0), eave = b.high * (works ? 0.62 : 0.60), rise = d / 2 * RISE(3), c = Math.cos(a), s = Math.sin(a), roof = works ? SLATE : b.seed * 13 % 1 < 0.72 ? TILE : SLATE, front = works || chance(0.72) ? FRONT.brick : chance(0.4) ? FRONT.plaster : FRONT.grey, k9 = works ? among(0.55, 0.72) : among(0.74, 1.05), tint = [k9, k9 * among(0.92, 1.02), k9 * among(0.88, 1.02)];
  put(GABLE, 3, b.x, b.z, a, y, eave + rise, len, d, front, roof, tint, WALL, 3); put(TENT, 4, b.x, b.z, a, y, eave + rise, len, d, front, roof, tint, WALL, 3); if (i % 3 === 0) put(TENT, 5, b.x, b.z, a, y, eave + rise + 1, len * 1.7, d * 1.5, front, roof, tint, WALL, 3);
  for (let t = 0; t < len - 3;) { let l = among(9, 14.5); if (len - t - l < 7) l = len - t; const m = t + l / 2 - len / 2, k = among(0.86, 1.12); put(HOUSE, 2, b.x + m * c, b.z + m * s, a, y, eave + rise + among(-0.5, 0.6), l + 0.05, d, front, roof, tint.map(v => v * k), WALL, 3); t += l; }
}
function* rows() { for (const q of ['suburbs', 'workers']) { const L = BLOCKS[q]; yield; for (let i = 0; i < L.length; i++) { const b = L[i]; if (q === 'suburbs' && b.seed * 331 % 1 < 0.007 && b.w > 14) church(b.x, b.z, b.a, 0.75, false); else row(b, i, q === 'workers'); if (i % 110 === 109) yield; } } }
// ---- the villages: brick and half-timber, roofs in many colours, a church, barns, a pub, washing on a line, hay
function* villages() {
  for (const v of VILLAGES) { const L = BLOCKS[v.id]; yield; for (const b of L) {
    if (b.kind === 'mill') continue; start(b.x, b.z); at0(b.x, b.z); const w = 2 * b.w, d = 2 * b.d, y = land(b.x, b.z) - 0.9; if (b.kind === 'church') { church(b.x, b.z, b.a, v.town ? 1.0 : 0.62, b.seed < 0.4); continue; }
    if (b.kind === 'barn') { const h = 5 + d / 2 * RISE(4), T = chance(0.5) ? [0.62, 0.30, 0.20] : [0.46, 0.38, 0.31], rf = chance(0.5) ? TILE : THATCH; for (const c9 of [2, 3, 4]) put(GABLE, c9, b.x, b.z, b.a, y, h, w, d, FRONT.timber, rf, T, PLAIN, 4); continue; }
    const pub = b.kind === 'pub', flip = b.seed > 0.5 ? Math.PI : 0, a = b.a + flip, e = pub ? 6.4 : clamp(b.high * 0.58, 3.4, 6.2), kind = R(), front = pub ? FRONT.timber : kind < 0.42 ? FRONT.brick : kind < 0.78 ? FRONT.timber : FRONT.plaster, roof = pub || chance(0.60) ? TILE : chance(0.45) ? THATCH : chance(0.5) ? SLATE : GREYSLATE, k = among(0.86, 1.1), tint = [k, k * among(0.95, 1.02), k * among(0.9, 1.02)], h = e + d / 2 * RISE(4), c = Math.cos(a), s = Math.sin(a);
    put(HOUSE, 2, b.x, b.z, a, y, h, w, d, front, roof, tint, WALL, 4); for (const c9 of [3, 4]) put(GABLE, c9, b.x, b.z, a, y, h, w, d, front, roof, tint, WALL, 4); if (b.n % 2) put(TENT, 5, b.x, b.z, a, y, h, w * 1.3, d * 1.2, front, roof, tint, WALL, 4);
    const back = d / 2 + among(6, 9); if (chance(0.34)) for (let i = 0; i < 5; i++) put(BOX, 1, b.x + s * back + c * (i * 1.6 - 3), b.z - c * back + s * (i * 1.6 - 3), a, y + 1.9, 1.5, 1.15, 0.12, 0, STONE, pick([[1.99, 1.99, 1.95], [1.9, 1.9, 1.98], [0.9, 1.0, 1.2], [1.1, 0.5, 0.4]]), PLAIN); else if (chance(0.30)) { put(ROUND, 1, b.x + s * back, b.z - c * back, a, y, 3.6, 5, 5, 0, THATCH, [1.05, 0.78, 0.36], PLAIN); put(SPIRE, 1, b.x + s * back, b.z - c * back, a, y + 3.6, 2.7, 5.4, 5.4, 0, THATCH, WHITE, PLAIN); }
  } }
}
// (in steps: a second of a phone's time otherwise)
function* fill() { count = 0; yield* prepare(); yield* capital(); yield* rows(); yield* villages(); }
export function* housesIn(ground) {
  land = ground; P = new Float32Array(228000 * N); tag = new Uint32Array(228000); n = 0; hits = null; yield* fill(); const P0 = P, tag0 = tag, m = n; P = tag = null; yield;
  // (into order, place by place and shape by shape: counted, not sorted, so that it can stop for breath)
  const keys = new Set(); for (let i = 0; i < m; i++) { keys.add(tag0[i] >>> 7); if (i % 30000 === 29999) yield; } yield; const list9 = [...keys].sort((p, q) => p - q), id9 = new Map(list9.map((k, i) => [k, i])), many9 = new Uint32Array(list9.length * 128 + 1); yield; const own9 = new Uint32Array(m); yield;
  for (let i = 0; i < m; i++) { const v = id9.get(tag0[i] >>> 7) * 128 + (tag0[i] & 127); own9[i] = v; many9[v + 1]++; if (i % 20000 === 19999) yield; } yield; for (let i = 1; i < many9.length; i++) { many9[i] += many9[i - 1]; if (i % 90000 === 89999) yield; } yield; const order = new Uint32Array(m); for (let i = 0; i < m; i++) { order[many9[own9[i]]++] = i; if (i % 30000 === 29999) yield; } yield;
  const out = new Float32Array(m * N); yield; const chunks = []; let c = null, k0 = -1, t0 = -1;
  for (let i = 0; i < m; i++) {
    const j = order[i], t = tag0[j], key1 = t >>> 7, o = i * N, q = j * N; for (let e = 0; e < N; e++) out[o + e] = P0[q + e];
    if (key1 !== k0) { k0 = key1; t0 = -1; c = { key: key1, x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9, y0: 1e9, y1: 0, runs: [] }; chunks.push(c); } if (t !== t0) { t0 = t; c.runs.push({ shape: t >> 3 & 15, cls: t & 7, from: i, to: i }); } c.runs[c.runs.length - 1].to = i + 1;
    const wd = out[o + 4], r = Math.hypot(wd % 4096, Math.floor(wd / 4096)) * 0.05, x = out[o], z = out[o + 1]; if (x - r < c.x0) c.x0 = x - r; if (x + r > c.x1) c.x1 = x + r; if (z - r < c.z0) c.z0 = z - r; if (z + r > c.z1) c.z1 = z + r; if (out[o + 2] < c.y0) c.y0 = out[o + 2]; if (out[o + 2] + out[o + 3] > c.y1) c.y1 = out[o + 2] + out[o + 3];
    if (i % 3500 === 3499) yield;
  }
  for (const q of chunks) { q.x = (q.x0 + q.x1) / 2; q.z = (q.z0 + q.z1) / 2; q.y = (q.y0 + q.y1) / 2; q.r = Math.hypot(q.x1 - q.x0, q.z1 - q.z0, q.y1 - q.y0) / 2; q.flat = Math.hypot(q.x1 - q.x0, q.z1 - q.z0) / 2; } return { P: out, n: m, chunks, blocks: count };
}
const whole = it => { let r; do r = it.next(); while (!r.done); return r.value; };
export const houses = ground => whole(housesIn(ground));
export function solids(ground) { land = ground; P = null; hits = []; whole(fill()); const h = hits; hits = null; return h; }
/** what of the houses, walls and towers is hit: charter.js calls it once, with the country's height(x, z); nothing is worked out before somebody asks */
export const lay = ground => first(() => stands('signet', solids(ground)));
/** the lamps of the town after dark: along the quays, the avenues and the bridges, on the walls' towers: f(x, y, z, size) */
export function lampsOf(f) {
  for (const L of COURSES) for (let i = 1; i < L.length; i++) { const p = L[i - 1], q = L[i], a = Math.atan2(q[1] - p[1], q[0] - p[0]); if (outOf(p[0], p[1]) > 4300) continue; for (const t of [0.25, 0.75]) for (const s of [-1, 1]) { const x = p[0] + (q[0] - p[0]) * t, z = p[1] + (q[1] - p[1]) * t, h = (p[2] + (q[2] - p[2]) * t) / 2 + 2, X = x - Math.sin(a) * s * h, Z = z + Math.cos(a) * s * h; if (river(X, Z) < 1) f(X, LEVEL.city + 3.4, Z, 0.9); } }
  for (const s of SPOKES) { const c = Math.cos(s.a), q = Math.sin(s.a), n = Math.hypot(s.x1 - s.x0, s.z1 - s.z0); for (let t = 20; t < n; t += 80) for (const v of [-1, 1]) { const x = s.x0 + c * t - q * v * (s.wide / 2 - 3), z = s.z0 + q * t + c * v * (s.wide / 2 - 3); if (river(x, z) < -8 && outOf(x, z) < 4700) f(x, LEVEL.city + 6, z, 0.9); } }
  for (const s of SQUARES) for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; f(s.x + Math.cos(a) * s.r * 0.84, LEVEL.city + 6, s.z + Math.sin(a) * s.r * 0.84, 0.9); }
  for (const b of NIBS) for (let t = -b.long / 2; t <= b.long / 2; t += 24) for (const v of [-1, 1]) f(b.x + Math.cos(b.a) * t - Math.sin(b.a) * v * b.wide / 2, b.deck + 4.5, b.z + Math.sin(b.a) * t + Math.cos(b.a) * v * b.wide / 2, 0.8);
  for (const W of WALLS) for (const t of W.towers) { const d = W.tower.half * 0.72 + 1.5, x = t.x - 9000, z = t.z + 2000, r = Math.hypot(x, z); f(t.x + x / r * d, LEVEL.city + W.high * 0.72, t.z + z / r * d, 1.3); f(t.x - x / r * d, LEVEL.city + W.high * 0.72, t.z - z / r * d, 1.3); }
}
