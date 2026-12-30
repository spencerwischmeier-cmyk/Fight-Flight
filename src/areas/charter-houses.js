// Every house of the Charterlands as plain numbers (act 8, SIGNET): the capital's blocks, churches, spires, walls, bells, bridges, its suburbs; the villages and Tuppence. One long list, eight numbers a piece. No page, no three.js: runs in Node (what is hit:
// charter-solid.js) and on the page (what is seen: charter-city.js). The same dice every time. Metres from the country's middle, x to the east, z to the south.   docs/CHARTER-CITY.md
//   housesIn(ground, extra)   a generator that stops for breath -> { P: Float32Array (N numbers a piece), n, chunks }      ground(x, z): metres over the water; extra: { villages: [{ x, z, radius, houses, kind }], ... }
//   solids(ground)            what a jet can meet: the same places, for charter-solid.js (`stands`)
// The way it's done is city-houses.js': a block of the town is four rows of houses round a court; near by its houses stand there one by one (cls 2), then each row is one or two roofs (3), then the block is one ring of roofs (4), then a lump (5), and from the horizon every third lump (6).
import { MIDDLE, OUTER, INNER, SUBURB, BELLS, SPOKES, AVENUE, STATION, GATE, RAILS, RIVERS, SQUARES, free, bank, crossings, nibs, toLine } from './charter-city-plan.js';
export const N = 8, CHUNK = 320;
// a piece: x, z, foot, height (to the ridge) | half its width and depth (whole steps of 5 cm: width + 4096 * depth), which way it lies (radians), look (front + 16 * roof + 128 * kind + 4096 * seed (0 to 255) + 2^20 * pitch), colour of its walls (three bytes, 128: as the picture has it)
export const BOX = 0, ROUND = 1, GABLE = 2, HOUSE = 3, STEP = 4, RING = 5, LUMP = 6, SPIRE = 7, DOME = 8;      // shapes (HOUSE: a gable with dormers and a chimney; STEP: its stepped gable to the street; RING: a whole block with its court; LUMP: the same from afar)
export const WALL = 0, MASON = 1, PLAIN = 2, CREST = 3, ARCHED = 4, GLASS = 5, CLOCK = 6;      // kinds (WALL: windows; MASON: great stones; PLAIN: its own colour; CREST: great stones with battlements; ARCHED: stones with arches one can see through, so many metres each: colour red; GLASS: an iron hall)
export const FRONT = { grey: 0, plaster: 1, grand: 2, factory: 3, brick: 4, timber: 5 };
export const SLATE = 0, GREYSLATE = 1, TILE = 2, COPPER = 3, STONE = 4, THATCH = 5, GOLD = 6;      // roofs
let seed = 1; const R = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const start = (x, z) => { seed = Math.round(x * 7.3) ^ Math.round(z * 3.1) << 8 ^ 0x5bd1; R(); }, among = (a, b) => a + (b - a) * R(), pick = l => l[Math.floor(R() * l.length)], clamp = (x, a, b) => (x < a ? a : x > b ? b : x), chance = p => R() < p;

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
      let l = among(8, 14.5); if (L - t - l < 7) l = L - t; const h = clamp(high + among(-3.8, 3.8) + (h9 = -h9 * 0.3), 12, 46), m = t + l / 2 - L / 2, front = chance(tone) ? FRONT.plaster : chance(0.05) ? FRONT.grand : FRONT.grey, k = among(0.84, 1.14), tint = (front === FRONT.plaster ? WHITE : pick(STONES)).map(v => v * k), roof = chance(0.72) ? roof0 : chance(0.12) ? COPPER : chance(0.16) ? TILE : SLATE;
      if (l < 12 && chance(0.30)) put(STEP, 2, mx + m * ca, mz + m * sa, ang, y, h + l / 2 * RISE(6), l, DEEP, front, roof, tint, WALL, 6); else put(HOUSE, 2, mx + m * ca, mz + m * sa, ang, y, h + DEEP / 2 * RISE(5), l + 0.1, DEEP, front, roof, tint, WALL, 5); t += l;
    }
  }
  // a turret with a needle on a corner: that is what makes the town's edge ragged
  if (chance(0.34)) { const u = (chance(0.5) ? 1 : -1) * (w / 2 - 1.5), v = (chance(0.5) ? 1 : -1) * (d / 2 - 1.5), r = among(2.4, 3.6), h = high + among(5, 12), k = among(9, 19); put(ROUND, 1, px(u, v), pz(u, v), a, y + high * 0.45, h - high * 0.45, 2 * r, 2 * r, FRONT.grey, SLATE, T, MASON); put(SPIRE, 7, px(u, v), pz(u, v), a, y + h, k, 2.3 * r, 2.3 * r, 0, chance(0.35) ? COPPER : SLATE, WHITE, PLAIN); }
  return y;
}
// ---- a church: a nave, a tower, a spire
function church(x, z, a, k, copper) {
  start(x, z); at0(x, z); const y = land(x, z) - 1.5, c = Math.cos(a), s = Math.sin(a), T = pick(STONES).map(v => v * 0.92), L = 46 * k, W = 17 * k, H = 19 * k, t = 11 * k, th = among(40, 58) * k, sp = among(30, 56) * k, tx = x - c * (L / 2 + t * 0.4), tz = z - s * (L / 2 + t * 0.4), rf = copper ? COPPER : SLATE;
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

// ---- the capital: rings of blocks between the avenues, each sector with a rhythm of its own
export function places() {
  const out = [], T = 2 * Math.PI, S = [...SPOKES].map(a => (a % T + T) % T).sort((a, b) => a - b);
  for (let i = 0; i < S.length; i++) {
    const a0 = S[i], a1 = i + 1 < S.length ? S[i + 1] : S[0] + T; seed = 900 + i * 71; R();
    for (const [r0, r1, D0, W0, high0, zone] of [[880, INNER.r - 26, 82, 96, 27, 0], [INNER.r + 34, OUTER.r - 30, 96, 122, 20, 1]]) {
      const rows = Math.max(1, Math.round((r1 - r0) / (D0 * among(0.94, 1.08)))), step = (r1 - r0) / rows;
      for (let j = 0; j < rows; j++) {
        const r = r0 + (j + 0.5) * step, d = step - (j % 4 === 3 ? 24 : 15), lost = (AVENUE / 2 + 1) / (r - d / 2), arc = a1 - a0 - 2 * lost; if (arc * r < 40) continue; const k = Math.max(1, Math.round(arc * r / (W0 * among(0.82, 1.2)))); let u = 0; const cuts = Array.from({ length: k }, () => among(0.75, 1.25)), sum = cuts.reduce((p, q) => p + q, 0);
        for (let m = 0; m < k; m++) { const wa = arc * cuts[m] / sum, a = a0 + lost + u + wa / 2; u += wa; const w = 2 * (r - d * 0.12) * Math.tan(Math.min(wa, 0.6) / 2) - 14; if (w < 30 || w > 250) continue; const x = MIDDLE.x + Math.cos(a) * r, z = MIDDLE.z + Math.sin(a) * r; out.push({ x, z, a: a + Math.PI / 2, w, d, zone, high: high0 + 5 * Math.sin(i * 2.4 + j * 0.7) + among(-3, 4), dice: R(), i: out.length }); }
      }
    }
  }
  return out;
}
let count = 0;
function* capital() {
  let last = 0; for (const b of places()) {
    const r = Math.hypot(b.w, b.d) / 2; if (!free(b.x, b.z, r)) { if (!(b.w > 60 && free(b.x, b.z, r * 0.62))) continue; b.w *= 0.52; b.d *= 0.72; } count++;
    if (b.dice < 0.040) church(b.x, b.z, (b.i % 4) * Math.PI / 2 + b.a, b.zone ? among(0.95, 1.25) : among(1.1, 1.5), b.dice < 0.012); else if (b.dice < 0.052 && b.w > 70) hall(b.x, b.z, b.a, clamp(Math.min(b.w / 80, b.d / 60), 0.8, 1.25)); else block(b.x, b.z, b.a, b.w, b.d, b.high, b.i % 3 === 0, b.zone ? 0.20 : 0.07);
    if (++last % 50 === 0) yield;
  }
  // the walls
  for (const [W, name] of [[INNER, 'inner'], [OUTER, 'outer']]) yield* wall(W, name);
  gate(); for (const b of BELLS) { bell(b); yield; } station(); for (const b of nibs()) nib(b); yield;
}
// is it at a gate of an avenue? (then the wall has an arch there)
const spokeNear = a => SPOKES.reduce((m, s) => { let d = Math.abs(a - s) % (2 * Math.PI); if (d > Math.PI) d = 2 * Math.PI - d; return Math.min(m, d); }, 9);
function* wall(W, name) {
  const T = 2 * Math.PI, wet = crossings(W.r), seg = 108 / W.r, inWet = (a, m = 0) => wet.some(([c, h]) => { let d = Math.abs(a - c) % T; if (d > Math.PI) d = T - d; return d < h + m; }), k = Math.round(T / seg);
  for (let i = 0; i < k; i++) {
    const a = (i + 0.5) / k * T, x = MIDDLE.x + Math.cos(a) * W.r, z = MIDDLE.z + Math.sin(a) * W.r, len = 2 * W.r * Math.tan(T / k / 2) + 6, dir = a + Math.PI / 2; at0(x, z);
    if (Math.hypot(x - GATE.x, z - GATE.z) < GATE.wide / 2 + 44 + len * 0.4) continue; if (inWet(a)) continue;      // (over the river: arches, below)
    const y = Math.min(land(x, z), land(x + Math.cos(dir) * 50, z + Math.sin(dir) * 50), land(x - Math.cos(dir) * 50, z - Math.sin(dir) * 50)) - 4, open = spokeNear(a) < (AVENUE / 2 + 12) / W.r || RAILS.some(q => toLine(q.line, x, z) < 40);
    if (open) { put(BOX, 0, x, z, dir, y + 34, W.high - 30, len, W.thick, 0, STONE, WALLSTONE, CREST); hit(x, z, y + 34, W.high - 30, len, W.thick, dir); for (const s of [-1, 1]) { const px = x + Math.cos(dir) * s * (len / 2 + 3), pz = z + Math.sin(dir) * s * (len / 2 + 3); put(BOX, 0, px, pz, dir, y, W.high + 26, 24, 26, 0, STONE, WALLSTONE, CREST); hit(px, pz, y, W.high + 24, 24, 26, dir); put(SPIRE, 0, px, pz, dir, y + W.high + 24, 26, 20, 20, 0, SLATE, WHITE, PLAIN); } continue; }
    put(BOX, 0, x, z, dir, y, W.high + 4, len, W.thick, 0, STONE, WALLSTONE, CREST); hit(x, z, y, W.high + 4, len, W.thick, dir);
    if (i % 3 === 0 && spokeNear(a) > 0.05) { const h = W.high + 22, rr = i % 2 ? 13 : 15; put(i % 2 ? ROUND : BOX, 0, x, z, dir, y, h, 2 * rr, 2 * rr, 0, STONE, WALLSTONE, CREST); hitR(x, z, y, h, rr + 1); if (i % 6 === 0) { put(SPIRE, 0, x, z, dir, y + h - 2, 27, 2 * rr - 4, 2 * rr - 4, 0, SLATE, WHITE, PLAIN); hitR(x, z, y + h, 14, rr * 0.6); } }
    if (i % 40 === 39) yield;
  }
  // the water gates: a row of arches between two towers
  for (const [a, h] of wet) {
    const x = MIDDLE.x + Math.cos(a) * W.r, z = MIDDLE.z + Math.sin(a) * W.r, dir = a + Math.PI / 2, half = h * W.r + 8, y = 2; at0(x, z); const west = Math.hypot(x - GATE.x, z - GATE.z) < 420; put(BOX, 0, x, z, dir, y, W.high + 8, 2 * half, W.thick, 0, STONE, [0.36, WALLSTONE[1], WALLSTONE[2]], ARCHED); hit(x, z, y + 24, W.high - 16, 2 * half, W.thick, dir);
    for (const s of [-1, 1]) { if (west && s * Math.cos(dir) * (GATE.x - x) + s * Math.sin(dir) * (GATE.z - z) > 0) continue; const px = x + Math.cos(dir) * s * (half + 6), pz = z + Math.sin(dir) * s * (half + 6); put(BOX, 0, px, pz, dir, y - 2, W.high + 40, 32, 32, 0, STONE, WALLSTONE, CREST); put(SPIRE, 0, px, pz, dir, y + W.high + 36, 34, 25, 25, 0, SLATE, WHITE, PLAIN); hit(px, pz, y, W.high + 38, 32, 32, dir); }
  }
}
// the Great Gate's two towers and what goes over it (its leaves: charter-city.js, `gate`)
function gate() {
  const G = GATE, c = Math.cos(G.a), s = Math.sin(G.a); at0(G.x, G.z); const y = land(G.x, G.z) - 3;
  for (const k of [-1, 1]) { const x = G.x + c * k * (G.wide / 2 + 21), z = G.z + s * k * (G.wide / 2 + 21); put(BOX, 0, x, z, G.a, y, 124, 42, 46, 0, STONE, WALLSTONE, CREST); put(BOX, 0, x, z, G.a, y + 122, 16, 28, 30, 0, STONE, WALLSTONE, CREST); put(SPIRE, 0, x, z, G.a, y + 136, 48, 27, 29, 0, COPPER, WHITE, PLAIN); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { put(ROUND, 0, x + (u * c * 21 - v * s * 23), z + (u * s * 21 + v * c * 23), G.a, y, 132, 9, 9, 0, STONE, WALLSTONE, CREST); put(SPIRE, 0, x + (u * c * 21 - v * s * 23), z + (u * s * 21 + v * c * 23), G.a, y + 131, 17, 9, 9, 0, SLATE, WHITE, PLAIN); } hit(x, z, y, 138, 44, 48, G.a); }
  put(BOX, 0, G.x, G.z, G.a, y + 3 + G.high, 26, G.wide + 4, 34, 0, STONE, WALLSTONE, CREST); hit(G.x, G.z, y + 3 + G.high, 26, G.wide + 4, 34, G.a);
  // (a row of small spires over it, the tall one in the middle)
  for (let i = -3; i <= 3; i++) put(SPIRE, 0, G.x + c * i * 16, G.z + s * i * 16, G.a, y + 116 + G.high * 0, i ? 13 : 30, i ? 5 : 11, i ? 5 : 11, 0, i ? STONE : GOLD, WALLSTONE, PLAIN);
}
// ---- the seven bells' towers, each another; open at the top: four piers, a roof on them, and the bell hangs between (it is drawn by charter-spires.js)
function bell(b) {
  start(b.x, b.z); at0(b.x, b.z); const y = land(b.x, b.z) - 2, T = [[1.15, 1.08, 0.95], [1.0, 1.0, 1.02], [1.25, 1.10, 0.88], [0.92, 0.95, 1.0], [1.1, 1.0, 0.92], [1.2, 1.15, 1.05], [1.05, 1.0, 0.94]][b.form], a = Math.atan2(b.z - MIDDLE.z, b.x - MIDDLE.x), c = Math.cos(a), s = Math.sin(a), big = b.form === 6, w = big ? 40 : [22, 24, 20, 26, 17, 22][b.form], lo = b.bell - (big ? 20 : 13), hi = b.bell + (big ? 14 : 9), P1 = (u, v) => [b.x + u * c - v * s, b.z + u * s + v * c];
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
function station() { const S = STATION, c = Math.cos(S.a), s = Math.sin(S.a); at0(S.x, S.z); const y = land(S.x, S.z) - 1; for (const k of [-1, 0, 1]) put(GABLE, 0, S.x - s * k * 30, S.z + c * k * 30, S.a, y, k ? 27 : S.high, S.long, k ? 30 : 34, 0, GREYSLATE, [0.7, 0.8, 0.82], GLASS, 3); const x = S.x + c * (S.long / 2 + 9), z = S.z + s * (S.long / 2 + 9); put(BOX, 0, x, z, S.a, y, 34, 20, 112, FRONT.grand, COPPER, WHITE, WALL); put(BOX, 0, x, z, S.a, y + 34, 18, 13, 13, FRONT.grand, COPPER, WHITE, CLOCK); put(SPIRE, 0, x, z, S.a, y + 52, 17, 13, 13, 0, COPPER, WHITE, PLAIN); hit(S.x, S.z, y, 30, S.long, 92, S.a); hit(x, z, y, 36, 20, 112, S.a); hit(x, z, y, 60, 12, 12, S.a); }
function nib(b) { at0(b.x, b.z); const y = 1, top = 13; put(BOX, 0, b.x, b.z, b.a, y, top, b.long, b.wide, 0, STONE, [0.30, 1.06, 1.0], ARCHED); hit(b.x, b.z, y + top - 4, 4, b.long, b.wide, b.a); const c = Math.cos(b.a), s = Math.sin(b.a); if (!b.rail) for (const k of [-1, 1]) for (const v of [-1, 1]) { const x = b.x + c * k * (b.long / 2 - 4) - s * v * (b.wide / 2 + 1), z = b.z + s * k * (b.long / 2 - 4) + c * v * (b.wide / 2 + 1); put(BOX, 0, x, z, b.a, y, top + 13, 8, 7, 0, STONE, WALLSTONE, MASON); put(SPIRE, 0, x, z, b.a, y + top + 13, 9, 8, 7, 0, COPPER, WHITE, PLAIN); } }

// ---- the suburbs: rows of brick houses with gardens behind them, thick along the avenues, thinner between them
function row(x, z, a, len, d, eave, front, roof, tint, far = true) {      // (house by house near by, one roof from afar)
  start(x, z); at0(x, z); const y = land(x, z) - 1.2, c = Math.cos(a), s = Math.sin(a), rise = d / 2 * RISE(3); put(GABLE, 3, x, z, a, y, eave + rise, len, d, front, roof, tint, WALL, 3); put(GABLE, 4, x, z, a, y, eave + rise, len, d, front, roof, tint, WALL, 3); if (far) put(GABLE, 7, x, z, a, y, eave + rise, len, d, front, roof, tint, WALL, 3);
  for (let t = 0; t < len - 3;) { let l = among(6.5, 10); if (len - t - l < 5) l = len - t; const m = t + l / 2 - len / 2, k = among(0.86, 1.12); put(HOUSE, 2, x + m * c, z + m * s, a, y, eave + rise + among(-0.5, 0.6), l + 0.05, d, front, roof, tint.map(v => v * k), WALL, 3); t += l; }
}
function* suburbs() {
  const T = 2 * Math.PI; let i9 = 0; for (let r = OUTER.r + 130; r < SUBURB; r += 118) {
    const k = Math.round(T * r / 150); for (let i = 0; i < k; i++) {
      const a = (i + 0.5 * (Math.round(r / 118) % 2)) / k * T, x = MIDDLE.x + Math.cos(a) * r, z = MIDDLE.z + Math.sin(a) * r; start(x, z); const out = (r - OUTER.r) / (SUBURB - OUTER.r), near = spokeNear(a) * r, p = clamp(1.05 - out * 0.95 - (near > 260 ? 0.25 : 0) + (near < 160 ? 0.35 : 0), 0, 0.96); if (near < 78 || !chance(p) || !free(x, z, 74)) continue; if (toLine(RAILS[0].line, x, z) < 100) continue;
      const roof = chance(0.7) ? TILE : SLATE, len = among(70, 118), front = chance(0.75) ? FRONT.brick : FRONT.plaster, dir = a + Math.PI / 2, k9 = among(0.8, 1.1), tint = [k9, k9 * among(0.92, 1), k9 * among(0.88, 1)]; for (const v of [-1, 1]) row(x + Math.cos(a) * v * 24, z + Math.sin(a) * v * 24, v > 0 ? dir : dir + Math.PI, len, 9, among(6, 8), front, roof, tint); if (chance(0.035)) church(x + Math.cos(dir) * 95, z + Math.sin(dir) * 95, a, 0.85, false); if (++i9 % 60 === 0) yield;
    }
  }
}
// ---- a village: { x, z, radius, houses, big } houses along three or four ways that meet at the church, barns behind, a pub at the corner, washing on a line, hay
function* village(v) {
  start(v.x, v.z); const m = v.houses ?? 60, ways1 = v.ways ?? [0, 1, 2, 3].slice(0, v.big ? 4 : 3).map(i => (v.a ?? among(0, 6)) + i * (v.big ? Math.PI / 2 : 2.1) + among(-0.2, 0.2)), done = [], room1 = (x, z, r) => done.every(q => Math.hypot(q[0] - x, q[1] - z) > r + q[2]) && !(v.keep?.(x, z)); let left = m, sq = v.big ? 70 : 34; church(v.x + (v.big ? 0 : 8), v.z, among(0, 3), v.big ? 1.05 : 0.72, chance(0.3)); done.push([v.x, v.z, v.big ? 40 : 28]); yield;
  const one = (x, z, a, big) => {
    const w = big ? among(13, 17) : among(8.5, 13), d = among(7.5, 9.5), e = big ? 6.5 : among(3.6, 5.6), kind = R(), front = kind < 0.42 ? FRONT.brick : kind < 0.80 ? FRONT.timber : FRONT.plaster, roof = chance(0.62) ? TILE : chance(0.4) ? THATCH : chance(0.5) ? SLATE : GREYSLATE, k = among(0.86, 1.1), tint = [k, k * among(0.95, 1.02), k * among(0.9, 1.02)]; if (!room1(x, z, w * 0.62)) return false; done.push([x, z, w * 0.62]); start(x, z); at0(x, z); const y = land(x, z) - 0.8, h = e + d / 2 * RISE(4);
    put(HOUSE, 2, x, z, a, y, h, w, d, front, roof, tint, WALL, 4); for (const c9 of [3, 4]) put(GABLE, c9, x, z, a, y, h, w, d, front, roof, tint, WALL, 4); if (chance(0.5)) put(GABLE, 7, x, z, a, y, h, w, d, front, roof, tint, WALL, 4);
    const c = Math.cos(a), s = Math.sin(a), bx = x + s * 17, bz = z - c * 17; if (chance(0.30) && room1(bx, bz, 6)) { done.push([bx, bz, 7]); for (const c9 of [2, 3]) put(GABLE, c9, bx, bz, a + Math.PI / 2 * (chance(0.5) ? 1 : 0), y, 7.5, 11, 7, FRONT.timber, chance(0.5) ? TILE : THATCH, [0.42, 0.33, 0.27], PLAIN, 4); } else if (chance(0.35)) for (let i = 0; i < 4; i++) put(BOX, 1, x + s * 11 + c * (i * 1.7 - 2.5), z - c * 11 + s * (i * 1.7 - 2.5), a, y + 1.6, 1.4, 1.2, 0.1, 0, STONE, pick([[2, 2, 1.95], [1.9, 1.9, 1.98], [1.1, 1.3, 1.8], [1.8, 0.7, 0.5]]), PLAIN); else if (chance(0.25)) { put(ROUND, 1, x + s * 15, z - c * 15, a, y, 3.4, 5, 5, 0, THATCH, [1.05, 0.78, 0.36], PLAIN); put(SPIRE, 1, x + s * 15, z - c * 15, a, y + 3.4, 2.6, 5.4, 5.4, 0, THATCH, WHITE, PLAIN); } return true;
  };
  if (v.big) for (let i = 0; i < 26 && left > 0; i++) { const side = i % 4, t = (Math.floor(i / 4) - 2.75) * 17, u = [t, sq, t, -sq][side], w = [-sq, t, sq, t][side]; if (one(v.x + u, v.z + w, [Math.PI, -Math.PI / 2, 0, Math.PI / 2][side] + Math.PI, true)) left--; }
  for (let ring = 0; ring < 60 && left > 0; ring++) for (const a of ways1) for (const side of [-1, 1]) { const t = (v.big ? 95 : 42) + ring * 16 + among(-2, 2), bend = a + 0.10 * Math.sin(ring * 0.4 + a), x = v.x + Math.cos(bend) * t - Math.sin(bend) * side * 13, z = v.z + Math.sin(bend) * t + Math.cos(bend) * side * 13; if (left > 0 && t < v.radius && one(x, z, bend + (side > 0 ? Math.PI : 0), ring === 0 && side > 0)) left--; }
  yield; for (let i = 0; i < 900 && left > 0; i++) { const a = among(0, 6.283), t = Math.sqrt(among(0.03, 1)) * v.radius * 0.95; if (one(v.x + Math.cos(a) * t, v.z + Math.sin(a) * t, Math.round(a / (Math.PI / 2)) * Math.PI / 2 + ways1[0] + among(-0.1, 0.1), false)) left--; if (i % 60 === 59) yield; }
}
export const VILLAGES = [
  { name: 'Little Debt', x: -6800, z: 3200, radius: 330, houses: 58 }, { name: 'Upper Debt', x: -3200, z: 6600, radius: 360, houses: 72 }, { name: 'Lower Debt', x: -600, z: 9800, radius: 330, houses: 52 },
  { name: 'Halfpenny', x: -9400, z: 6600, radius: 290, houses: 40 }, { name: 'Tuppence', x: 4200, z: 10800, radius: 640, houses: 300, big: true },
];
// (in steps: a second of a phone's time otherwise)
function* fill(more) { count = 0; yield* capital(); yield* suburbs(); for (const v of more?.villages ?? VILLAGES) yield* village(v); for (const r of more?.rows ?? []) row(r.x, r.z, r.a, r.long, r.deep ?? 9, r.eave ?? 6.5, r.front ?? FRONT.brick, r.roof ?? SLATE, r.tint ?? [0.8, 0.76, 0.74]); }
export function* housesIn(ground, more) {
  land = ground; P = new Float32Array(110000 * N); tag = new Uint32Array(110000); n = 0; hits = null; yield* fill(more); const P0 = P, tag0 = tag, m = n; P = tag = null; yield;
  const order = new Float64Array(m); for (let i = 0; i < m; i++) order[i] = tag0[i] * 1048576 + i; order.sort(); yield; const out = new Float32Array(m * N), chunks = []; let c = null, k0 = -1, t0 = -1;
  for (let i = 0; i < m; i++) {
    const t = Math.floor(order[i] / 1048576), j = order[i] - t * 1048576, key1 = t >> 7, o = i * N, q = j * N; for (let e = 0; e < N; e++) out[o + e] = P0[q + e];
    if (key1 !== k0) { k0 = key1; t0 = -1; c = { key: key1, x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9, y0: 1e9, y1: 0, runs: [] }; chunks.push(c); } if (t !== t0) { t0 = t; c.runs.push({ shape: t >> 3 & 15, cls: t & 7, from: i, to: i }); } c.runs[c.runs.length - 1].to = i + 1;
    const wd = out[o + 4], r = Math.hypot(wd % 4096, Math.floor(wd / 4096)) * 0.05, x = out[o], z = out[o + 1]; if (x - r < c.x0) c.x0 = x - r; if (x + r > c.x1) c.x1 = x + r; if (z - r < c.z0) c.z0 = z - r; if (z + r > c.z1) c.z1 = z + r; if (out[o + 2] < c.y0) c.y0 = out[o + 2]; if (out[o + 2] + out[o + 3] > c.y1) c.y1 = out[o + 2] + out[o + 3];
    if (i % 6000 === 5999) yield;
  }
  for (const q of chunks) { q.x = (q.x0 + q.x1) / 2; q.z = (q.z0 + q.z1) / 2; q.y = (q.y0 + q.y1) / 2; q.r = Math.hypot(q.x1 - q.x0, q.z1 - q.z0, q.y1 - q.y0) / 2; q.flat = Math.hypot(q.x1 - q.x0, q.z1 - q.z0) / 2; } return { P: out, n: m, chunks, blocks: count };
}
const whole = it => { let r; do r = it.next(); while (!r.done); return r.value; };
export const houses = (ground, more) => whole(housesIn(ground, more));
export function solids(ground, more) { land = ground; P = null; hits = []; whole(fill(more)); const h = hits; hits = null; return h; }
