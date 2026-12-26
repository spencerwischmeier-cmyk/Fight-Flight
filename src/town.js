// The two harbour towns (Harrow and Stonewake), the country round them, and the trees: where everything stands and
// its shapes as plain lists of numbers. Nothing here touches the graphics chip (tools/scenerytowntest.node.mjs runs it
// in plain Node); scenery.js turns the lists into meshes, using the builder and the land shader the airfield uses.
//
// A town is laid out from the middle of its waterfront: u metres along the shore, v metres inland (the sea is at -v).
// What is built is geometry; the fields, streets, roads and the dark of the woods are painted by the land's own shader
// (COUNTRY_GLSL), so they cannot flicker against the ground and fade properly with distance. The trees are one set of
// instances that follows the camera: the graphics chip works out where each stands, from the island's heights and the
// same woods the ground is painted with, so nothing is built or sent while flying.

// Where each town is (the shore's middle), which way is inland (radians, 0 along +X), the level it stands on, and the
// roads out of it: found once by a search over the islands' heights and written down here (the islands never change).
export const TOWNS = [
  { island: 'Harrow', name: 'Harrow Quay', x: 34149, z: 30523, inland: 5.306, height: 6, seed: 5, cranes: [-205, -95, 120], tanks: 5,
    roads: [[[34260, 30400], [34400, 30380], [34700, 30680], [34940, 31160], [35120, 31340], [35360, 31460], [35720, 31460], [36080, 31640], [37220, 31640], [37640, 31460]]] },
  { island: 'Stonewake', name: 'Stonewake Harbour', x: 23411, z: 12886, inland: 5.69, height: 6, seed: 9, cranes: [-120, 90], tanks: 3,
    roads: [[[23560, 12790], [23625, 12713], [24080, 13010]], [[23560, 12790], [23775, 13013], [23963, 13125], [24225, 13388], [24413, 13500]]] },
];
export const PAD = { along: 310, across: 135, mid: 130, skirt: 170 };      // the ground levelled for a town: half sizes, and how far inland its middle is
export const QUAY = { half: 280, front: -98, back: 22 };                    // the concrete along the water: from u -280 to 280, v -98 to 22
export const STACK = { u: 214, v: 6, high: 34 };                              // the power house on the quay: where its middle is, and how high its chimney
export const SEGS = 14;                                                     // the most lengths of road one island can have

export const frameOf = t => ({ ax: Math.sin(t.inland), az: -Math.cos(t.inland) });   // +u along the shore, +v inland
export const spotOf = (t, u, v) => { const f = frameOf(t); return { x: t.x + f.ax * u - f.az * v, z: t.z + f.az * u + f.ax * v }; };
export function roadSegments(t) {                                            // [x0, z0, x1, z1] in world metres
  const out = [];
  for (const r of t.roads) for (let i = 1; i < r.length; i++) out.push([...r[i - 1], ...r[i]]);
  return out;
}

function mulberry(a) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const PLASTER = [[0.56, 0.52, 0.44], [0.62, 0.60, 0.55], [0.50, 0.42, 0.31], [0.55, 0.45, 0.38], [0.42, 0.44, 0.45], [0.60, 0.55, 0.42]];
const TILES = [[0.30, 0.12, 0.07], [0.26, 0.13, 0.09], [0.34, 0.16, 0.09], [0.13, 0.14, 0.16], [0.22, 0.15, 0.12]];
const CARGO = [[0.35, 0.07, 0.05], [0.06, 0.16, 0.30], [0.08, 0.24, 0.16], [0.42, 0.24, 0.05], [0.40, 0.40, 0.38]];
const CONCRETE = [0.36, 0.355, 0.34], STEEL = [0.16, 0.17, 0.18], CRANE = [0.50, 0.22, 0.05], SHED = [0.30, 0.34, 0.36], SHEDTOP = [0.24, 0.26, 0.27];
const QUAYSIDE = [0.235, 0.226, 0.208];      // (concrete that has stood forty years by the sea)
const TANK = [0.58, 0.59, 0.57], WHITE = [0.62, 0.62, 0.6], RED = [0.5, 0.07, 0.05], ROCK = [0.16, 0.15, 0.14], HULL = [[0.05, 0.09, 0.16], [0.30, 0.06, 0.05], [0.10, 0.12, 0.13]];
const PANES = 2.4;                 // a face with this glow has windows drawn on it, some of them lit after dark (scenery.js)

// A house (or a shed, or a whole row of houses): walls and a ridged roof, the ridge along its longer side.
// `rough` leaves out the ends of the roof's shape and the windows, for the far version.
export function house(B, u, v, y, w, d, h, roof, wall, tile, glow) {
  const a = u - w / 2, b = u + w / 2, c = v - d / 2, e = v + d / 2, t = y + h, r = t + roof;
  B.solid(u, y + h / 2, v);
  B.face([[a, y - 4, c], [b, y - 4, c], [b, t, c], [a, t, c]], wall, glow); B.face([[a, y - 4, e], [b, y - 4, e], [b, t, e], [a, t, e]], wall, glow);
  if (w >= d) {
    B.face([[a, y - 4, c], [a, y - 4, e], [a, t, e], [a, t, c]], wall, glow); B.face([[b, y - 4, c], [b, y - 4, e], [b, t, e], [b, t, c]], wall, glow);
    B.face([[a, t, c], [b, t, c], [b, r, v], [a, r, v]], tile); B.face([[a, t, e], [b, t, e], [b, r, v], [a, r, v]], tile);
    B.face([[a, t, c], [a, t, e], [a, r, v]], wall); B.face([[b, t, c], [b, t, e], [b, r, v]], wall);
  } else {
    B.face([[a, y - 4, c], [a, y - 4, e], [a, t, e], [a, t, c]], wall, glow); B.face([[b, y - 4, c], [b, y - 4, e], [b, t, e], [b, t, c]], wall, glow);
    B.face([[a, t, c], [a, t, e], [u, r, e], [u, r, c]], tile); B.face([[b, t, c], [b, t, e], [u, r, e], [u, r, c]], tile);
    B.face([[a, t, c], [b, t, c], [u, r, c]], wall); B.face([[a, t, e], [b, t, e], [u, r, e]], wall);
  }
}

// A dockside crane: four legs on the quay, a portal, a tall frame and a long arm out over the water. 38 m at the top.
function crane(B, u, v, y, far) {
  if (far) { B.box(u, v, y, y + 26, 3, 16, CRANE).box(u, v - 22, y + 26, y + 29, 3, 74, CRANE).box(u, v + 4, y + 29, y + 36, 2, 2, CRANE); return; }
  for (const du of [-7, 7]) for (const dv of [-8, 8]) B.box(u + du, v + dv, y, y + 24, 1.3, 1.3, CRANE, 0, false);
  for (const dv of [-8, 8]) B.box(u, v + dv, y + 12, y + 13.4, 15, 1.2, CRANE);
  for (const du of [-7, 7]) B.box(u + du, v, y + 23, y + 24.6, 1.4, 17, CRANE);
  for (const du of [-3, 3]) B.box(u + du, v - 22, y + 25, y + 26.8, 0.9, 74, CRANE);         // the arm: 59 m out from the legs' middle
  B.box(u, v - 59, y + 25, y + 26.6, 7, 1, CRANE).box(u, v + 10, y + 24.6, y + 29.5, 9, 8, SHED, 0);
  B.box(u, v - 6, y + 26.8, y + 36, 1.2, 1.2, CRANE).box(u, v - 3, y + 34.6, y + 36, 1, 7, CRANE);
  B.box(u, v - 26, y + 21.6, y + 25, 3.2, 3.4, WHITE, 0.5);                                   // the driver's cab
  B.solid(u, y + 30, v - 6); B.face([[u - 0.3, y + 36, v - 6], [u + 0.3, y + 36, v - 6], [u + 0.3, y + 26.8, v - 52], [u - 0.3, y + 26.8, v - 52]], STEEL);      // the stay
}

// Everything built in a town, into a builder set to its frame. `far` gives the version for beyond FAR metres: the
// same outlines in about a sixth of the triangles. `ground(u, v)` is the height of the ground above the sea.
export const FAR = 3200;
export function buildTown(B, t, ground, far = false) {
  const rnd = mulberry(t.seed * 7907), y = t.height, q = QUAY, pick = l => l[Math.floor(rnd() * l.length)];
  // the quay, two piers and a breakwater of rough stone
  // (their tops are slabs with tar between them, rails, a painted edge: TOWN_WEAR; it needs to know which way the shore runs)
  const paved = -(10 + ((t.inland % 6.2832) + 6.2832) % 6.2832), top = (a, b, c, d, h) => B.face([[a, h, c], [b, h, c], [b, h, d], [a, h, d]], QUAYSIDE, paved);
  B.box(0, (q.front + q.back) / 2, -9, y + 0.4, q.half * 2, q.back - q.front, QUAYSIDE, 0, false); top(-q.half, q.half, q.front, q.back, y + 0.4);
  for (const u of [-150, 40]) { B.box(u, q.front - 72, -9, y - 1, 16, 146, QUAYSIDE, 0, false); top(u - 8, u + 8, q.front - 145, q.front + 1, y - 1); }
  for (const [u0, v0, u1, v1] of [[q.half - 8, q.front + 20, q.half + 40, q.front - 170], [q.half + 40, q.front - 170, q.half - 60, q.front - 290]]) {
    const L = Math.hypot(u1 - u0, v1 - v0), nx = -(v1 - v0) / L, nz = (u1 - u0) / L, w = 11, top = 5;
    B.solid((u0 + u1) / 2, -4, (v0 + v1) / 2);
    const at = (s, k, h) => [s ? u1 + nx * k : u0 + nx * k, h, s ? v1 + nz * k : v0 + nz * k];
    B.face([at(0, -w, -9), at(1, -w, -9), at(1, -4, top), at(0, -4, top)], ROCK); B.face([at(0, w, -9), at(1, w, -9), at(1, 4, top), at(0, 4, top)], ROCK);
    B.face([at(0, -4, top), at(1, -4, top), at(1, 4, top), at(0, 4, top)], CONCRETE); B.face([at(1, -w, -9), at(1, w, -9), at(1, 4, top), at(1, -4, top)], ROCK);
  }
  B.drum(q.half - 60, q.front - 290, 4, 13, 2.2, 1.6, far ? 4 : 8, RED);
  for (const u of t.cranes) crane(B, u, q.front + 16, y + 0.4, far);
  // boxes of cargo stacked on the quay, and the sheds behind them
  for (let k = 0; k < (far ? 9 : 34); k++) {
    const u = -q.half + 30 + rnd() * (q.half * 2 - 60), v = q.front + 34 + Math.floor(rnd() * 3) * 9;
    B.box(u, v, y, y + 0.4 + 2.6 * (1 + Math.floor(rnd() * (far ? 2 : 3))), far ? 26 : 12.2, far ? 9 : 2.5, pick(CARGO));
  }
  for (let k = 0; k < 6; k++) { const u = -232 + k * 78; if (far) B.box(u, q.back - 16, y, y + 11, 62, 24, SHEDTOP); else house(B, u, q.back - 16, y, 62, 24, 8.5, 4, SHED, SHEDTOP, k % 2 ? 0.12 : 0); }
  // the power house and its chimney: life.js has the smoke
  B.box(STACK.u, STACK.v, y, y + 10, 30, 22, [0.24, 0.14, 0.10], far ? 0 : PANES).drum(STACK.u + 6, STACK.v, y + 8, y + STACK.high, 2.4, 1.6, far ? 4 : 8, [0.30, 0.17, 0.12]);
  // fuel tanks at one end
  for (let k = 0; k < t.tanks; k++) {
    const u = q.half + 4 - (k % 2) * 30, v = q.back + 32 + Math.floor(k / 2) * 32;
    if (far) B.drum(u, v, y - 3, y + 12, 12, 12, 6, TANK); else B.drum(u, v, y - 3, y + 11, 12, 12, 12, TANK).drum(u, v, y + 11, y + 13, 12, 0, 12, WHITE);
  }
  // the streets: rows of houses facing the sea, higher ones near the water, thinning out up the hill
  const rows = 9;
  for (let r = 0; r < rows; r++) {
    const v = 58 + r * 31, half = 262 - r * 9 - Math.max(0, r - 6) * 30;
    for (let u = -half; u < half - (r < 3 ? 60 : 0);) {
      const w = far ? 40 + rnd() * 16 : 9 + rnd() * 8, d = 9 + rnd() * 3, skip = Math.abs(((u + w / 2 + 1000) % 88) - 44) > 38 || rnd() < 0.05 + 0.055 * Math.max(0, r - 4);
      if (!skip) {
        const floors = r < 3 ? 2 + Math.floor(rnd() * 3) : 1 + Math.floor(rnd() * 2), g = Math.max(ground(u + w / 2, v), 3);
        if (far) B.box(u + w / 2, v, g - 4, g + 3 * floors + 2.4, w, d + 2, pick(TILES)); else house(B, u + w / 2, v + (rnd() - 0.5) * 5, g, w, d, 3 * floors + 0.6, 2.6 + rnd() * 1.6, pick(PLASTER), pick(TILES), PANES);
      }
      u += w + (far ? 9 : rnd() < 0.55 ? 0.6 : 3 + rnd() * 6);
    }
  }
  // a clock tower over the square
  { const u = -8, v = 44, g = y; B.box(u, v, g - 2, g + 21, 6.5, 6.5, PLASTER[1], far ? 0 : 0.1).drum(u, v, g + 21, g + 30, 5.2, 0, 4, TILES[0]); }
  // boats at the piers
  for (let k = 0; k < (far ? 4 : 11); k++) {
    const pier = k % 2 ? -150 : 40, sideU = k % 4 < 2 ? 15 : -15, v = q.front - 16 - (k >> 1) * 21, h = pick(HULL), L = 15;
    B.box(pier + sideU, v, -0.6, 1.7, 4.6, L, h); if (!far) B.box(pier + sideU, v + 2.5, 1.7, 4.2, 3, 4.5, WHITE, 0.3).box(pier + sideU, v - 1, 1.7, 8, 0.3, 0.3, STEEL, 0, false);
  }
  // farms out in the fields
  for (let k = 0; k < 13; k++) {
    const a = -1.25 + 2.5 * k / 12, R = 470 + rnd() * 640, u = Math.sin(a) * R, v = 150 + Math.cos(a) * R * 0.8, g = ground(u, v);
    if (g < 7 || g > 190) continue;
    house(B, u, v, g, 15, 8, 5, 3, pick(PLASTER), pick(TILES), far ? 0 : PANES);
    if (!far) house(B, u + 19, v + 7, g, 9, 20, 6, 3.4, [0.22, 0.14, 0.09], TILES[3], 0);
  }
  return B;
}

// The town's lamps, in base.js's form: [x, y, z, r, g, b, size, seconds between flashes, where in the cycle].
export function townLamps(t, ground) {
  const out = [], y = t.height, rnd = mulberry(t.seed * 31 + 7), AMBER = [1, 0.62, 0.28], WARM = [1, 0.80, 0.52], RED1 = [1, 0.12, 0.08], GREEN = [0.2, 1, 0.45];
  const put = (u, v, h, c, size, period = 0, phase = 0) => { const p = spotOf(t, u, v); out.push([p.x, h, p.z, c[0], c[1], c[2], size, period, phase]); };
  for (let u = -260; u <= 260; u += 65) put(u, QUAY.front + 6, y + 9, AMBER, 4);
  for (let r = 0; r < 8; r++) for (let u = -240 + r * 14 + rnd() * 20; u < 240 - r * 14; u += 62) { const v = 73 + r * 31; put(u, v, Math.max(ground(u, v), 3) + 6, rnd() < 0.7 ? AMBER : WARM, 2.3); }
  for (const u of t.cranes) put(u, QUAY.front + 10, y + 37.5, RED1, 3, 2.2, u * 0.013);
  for (const u of [-150, 40]) put(u, QUAY.front - 143, y + 3, WARM, 2.6);
  put(QUAY.half - 60, QUAY.front - 290, 14.5, GREEN, 4.5, 3, 0.2); put(-QUAY.half + 4, QUAY.front, y + 7, RED1, 4, 3, 0.7);      // the harbour mouth
  // a string of lamps along the first of the road out, one every 110 m
  const road = t.roads[0]; let left = 60;
  for (let i = 1; i < road.length && i < 6; i++) {
    const [x0, z0] = road[i - 1], [x1, z1] = road[i], L = Math.hypot(x1 - x0, z1 - z0);
    for (; left < L; left += 110) { const x = x0 + (x1 - x0) * left / L, z = z0 + (z1 - z0) * left / L; out.push([x, Math.max(ground.world(x, z), 0) + 6, z, ...AMBER, 2, 0, 0]); }
    left -= L;
  }
  return out;
}

// ---- the country, for the land's shader and the trees' (both must agree, or trees would stand in the plough).
// f is metres along the shore and inland from the town (u, v), warped a little so no field is quite square.
// What time has done to all of it, for the land's shader where it draws what is built (alb, p, mid, fine, big and glow are its own)
export const TOWN_WEAR = `
  float seenT = fwidth(vWorld.x) + fwidth(vWorld.z) + fwidth(vWorld.y);      // (about how many metres a pixel covers)
  if (glow < -9.0) {                                         // a quay or a pier
    float a = -glow - 10.0; vec2 on = vec2(dot(p, vec2(sin(a), -cos(a))), dot(p, vec2(cos(a), sin(a))));
    vec2 slab = on / vec2(9.0, 7.0), id = floor(slab), e = (0.5 - abs(fract(slab) - 0.5)) * vec2(9.0, 7.0);
    float own = fract(sin(dot(mod(id, 997.0), vec2(12.99, 78.23))) * 437.5453), stain = textureLod(uNoise, on / vec2(61.0, 47.0), log2(max(seenT, 0.05) * 5.0)).r, spill = textureLod(uNoise, on / 19.0 + 0.4, log2(max(seenT, 0.05) * 13.0)).g;
    alb *= (0.74 + 0.40 * own) * (0.55 + 0.90 * stain) * (0.72 + 0.56 * spill);
    alb = mix(alb, vec3(0.055, 0.053, 0.050), 0.75 * smoothstep(0.57, 0.70, stain + 0.4 * (spill - 0.5)));      // (oil, and tar laid over the worst of it)
    alb *= 1.0 - 0.6 * clamp((0.10 + 0.5 * seenT - min(e.x, e.y)) / max(seenT, 0.05), 0.0, 1.0) * min(1.0, 0.20 / max(seenT, 0.05));
    alb = mix(alb, vec3(0.10, 0.075, 0.055), 0.6 * clamp((0.35 + 0.5 * seenT - abs(abs(mod(on.y + 6.0, 34.0) - 17.0) - 8.0)) / max(seenT, 0.05), 0.0, 1.0) * min(1.0, 0.7 / max(seenT, 0.05)));
    glow = 0.0;
  } else if (Ng.y < 0.3) {                                   // a wall: rain has run down it, damp has climbed it, weed grows where the tide reaches
    vec2 w1 = normalize(vec2(-Ng.z, Ng.x) + 1e-4); float along1 = dot(p, w1), run = textureLod(uNoise, vec2(along1 / 13.0, vWorld.y / 90.0), log2(max(seenT, 0.05) * 20.0)).r;
    alb *= 0.62 + 0.72 * run;
    alb = mix(alb, vec3(0.030, 0.036, 0.022), 0.85 * smoothstep(3.4, 0.6, vWorld.y + 1.4 * (run - 0.5)));
  } else {                                                   // roofs: every one weathered its own way, courses of tiles from near by
    float moss = textureLod(uNoise, p / 23.0, log2(max(seenT, 0.05) * 11.0)).r, rows1 = sin(vWorld.y * 14.0) * (1.0 - smoothstep(0.10, 0.35, seenT));
    alb *= (0.62 + 0.70 * moss) * (1.0 + 0.16 * rows1 * step(Ng.y, 0.96)); alb = mix(alb, vec3(dot(alb, vec3(0.33))) * vec3(0.95, 1.0, 0.86), 0.35 * smoothstep(0.45, 0.65, moss));
  }
`;
export const COUNTRY_GLSL = `
uniform vec4 uTown;          // the middle of the waterfront in the island's own metres, and the way the shore runs (cos, sin)
vec2 townUV(vec2 p) { vec2 d = p - uTown.xy; return vec2(dot(d, uTown.zw), dot(d, vec2(-uTown.w, uTown.z))); }
// how far this spot belongs to the farms round the town (0 to 1)
float farmland(vec2 f, float h, float steep) {
  return (1.0 - smoothstep(950.0, 1500.0, length((f - vec2(0.0, 380.0)) * vec2(0.8, 1.0)))) * (1.0 - smoothstep(0.045, 0.10, steep)) * smoothstep(7.0, 11.0, h) * (1.0 - smoothstep(150.0, 210.0, h));
}
float inTown(vec2 f) { vec2 d = abs(f - vec2(0.0, 152.0)) - vec2(272.0, 162.0); return 1.0 - smoothstep(-6.0, 26.0, max(d.x, d.y)); }
// and to the woods: n is the tiling noise read at WOOD_AT(p) in world metres
#define WOOD_AT(p) ((p) / 1500.0 + 0.27)
float woodland(float n, float h, float steep, float farm, float town) {
  return smoothstep(0.505, 0.545, n) * smoothstep(9.0, 16.0, h) * (1.0 - smoothstep(420.0, 620.0, h)) * (1.0 - smoothstep(0.16, 0.27, steep)) * (1.0 - farm) * (1.0 - town);
}
`;
