// The three dams of the Ladder, their lakes and the way the flood takes: plain numbers, for whoever flies among them (missions, tests, the land, the table) and for what builds them (peaks-dams.js, src/flood.js). No page, no three.js.
// Metres from the country's middle, x to the east, z to the south, y over the sea. A dam's own frame: u along its crest (0 its middle, minus the west bank), v downstream (0: the lake's side at both ends), d metres down from its crest.
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// half: half its length; sag: how far its middle stands out into the lake; top: how thick its crest is; lean: how much thicker it grows for each metre down; gates: where its sluice towers stand on the crest (u)
export const DAMS = [
  { n: 3, name: 'The Third Step', x: 9200, z: -1800, way: [-600, 3700], half: 310, high: 224, crest: 1530, foot: 1306, level: 1520, sag: 78, top: 14, lean: 0.30, gates: [] },
  { n: 2, name: 'The Second Step', x: 9600, z: 4600, way: [300, 3000], half: 270, high: 162, crest: 1248, foot: 1086, level: 1240, sag: 66, top: 13, lean: 0.32, gates: [-130, 0, 130] },
  { n: 1, name: 'The First Step', x: 8400, z: 10200, way: [-1200, 2700], half: 260, high: 126, crest: 1038, foot: 912, level: 1030, sag: 62, top: 12, lean: 0.34, gates: [-124, 0, 124] },
];
// (way: how the river runs through it. The wall stands square to that: a is its turn, as builders turn; c, s its cosine and sine)
for (const D of DAMS) { const l = Math.hypot(...D.way), ux = D.way[0] / l, uz = D.way[1] / l; D.ux = ux; D.uz = uz; D.a = Math.atan2(-ux, uz); D.c = uz; D.s = -ux; }
export const damOf = n => DAMS.find(d => d.n === n);
// where the lake's side of the crest runs, and how thick the wall is so many metres down
export const arcOf = (D, u) => -D.sag * (1 - (u / D.half) ** 2);
export const thickAt = (D, d) => D.top + D.lean * Math.max(0, d - 6) + 14 * smooth(D.high * 0.82, D.high * 1.02, d);
// a place in its own frame, w metres downstream of the straight line between its ends: [x, z] in the country; and back: [u, w]
export const outOf = (D, u, w) => [D.x + u * D.c - w * D.s, D.z + u * D.s + w * D.c];
export const into = (D, x, z) => [(x - D.x) * D.c + (z - D.z) * D.s, (z - D.z) * D.c - (x - D.x) * D.s];
// the same from the lake's side of its curve: [x, y, z]
export const onDam = (D, u, v = 0, d = 0) => { const [x, z] = outOf(D, u, arcOf(D, u) + v); return [x, D.crest - d, z]; };
// ---- the towers of the sluices: a frame of iron over the crest, and in it, on a chain over the valley's side, the counterweight that holds the gate down. `at`: the middle of the weight
export const TOWER = { high: 46, wide: 20, out: 30, weight: [15, 13, 11], hang: 25 };
export const weightAt = (D, i) => { const [x, y, z] = onDam(D, D.gates[i], D.top + 16, 0); return { x, y: y + TOWER.hang, z, dam: D.n, i }; };
// ---- the charges on the crests (45): six places on each wall, on trestles over the parapet; which of them, by how many there are. `at`: the middle of the box
const SPOTS = [-0.72, -0.34, -0.13, 0.13, 0.34, 0.72], SOME = { 3: [0, 2, 4], 4: [0, 2, 3, 5], 5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5] };
export const chargeAt = (D, k) => { const [x, y, z] = onDam(D, SPOTS[k] * D.half, D.top / 2); return { x, y: y + 6.2, z, u: SPOTS[k] * D.half, dam: D.n, k }; };
export const chargesOf = (D, n) => (SOME[n] ?? SOME[4]).map(k => chargeAt(D, k));
// ---- the gap the Third Step breaks to: from u0 to u1, down to `to` metres under its crest; `k` 0 (whole) to 1
export const GAP = { dam: 3, u0: -128, u1: 104, to: 168, k: 0 };
export const gapAt = (D, u) => { if (D.n !== GAP.dam || GAP.k <= 0) return 0; const m = (GAP.u0 + GAP.u1) / 2, w = (GAP.u1 - GAP.u0) / 2, q = Math.abs(u - m) / w; return q >= 1 ? 0 : GAP.to * GAP.k * Math.min(1, (1 - q) * 2.6); };
// How high the wall stands there: metres over the sea of its stone, 0 beside it (AREA.over: whoever asks with a height). With y: only if that point is in it
export function damTop(x, z) {
  for (const D of DAMS) {
    if (Math.abs(x - D.x) > 360 || Math.abs(z - D.z) > 260) continue; const [u, w] = into(D, x, z); if (u < -D.half - 24 || u > D.half + 24 || w < -D.sag - 4 || w > 110) continue; const v = w - arcOf(D, clamp(u, -D.half, D.half)); if (v < 0) return 0; if (v <= D.top) return D.crest + 1 - gapAt(D, u);
    let lo = 0, hi = D.high; if (v >= thickAt(D, hi)) return 0; for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; if (thickAt(D, m) < v) lo = m; else hi = m; } return Math.min(D.crest - hi, D.crest - gapAt(D, u));
  }
  return 0;
}
export const damOver = (x, z, y) => { const t = damTop(x, z); return t && t > y ? t : 0; };

// ---- the lakes. mid: the middle of the water from the dam to its head [x, z, half its width at its full level]; level: how high it lies when it is full; y: how high it lies now (what sinks)
const LAKE = [
  { n: 3, mid: [[9212, -1877, 330], [9260, -2500, 380], [9420, -3400, 420], [9680, -4600, 400], [9860, -5500, 330], [9900, -6100, 200], [9890, -6450, 90]] },
  { n: 2, mid: [[9593, 4534, 290], [9560, 4000, 330], [9400, 3200, 360], [9180, 2300, 330], [9040, 1600, 250], [9000, 1200, 160], [8980, 950, 80]] },
  { n: 1, mid: [[8425, 10143, 280], [8480, 9500, 300], [8800, 8500, 350], [9300, 7500, 330], [9640, 6700, 260], [9800, 6100, 170], [9790, 5800, 80]] },
];
const WIDER = 190;          // (the surface that is drawn goes so much farther, into the rock: where the ground stands higher it is hidden, and the shore is where they meet)
export const LAKES = LAKE.map(L => {
  const D = damOf(L.n), n = L.mid.length, side = s => L.mid.map(([x, z, w], i) => { const a = L.mid[Math.max(0, i - 1)], b = L.mid[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, m = i ? w + WIDER * Math.min(1, i * 0.7) : D.half + 14; return i ? [x - (b[1] - a[1]) / l * m * s, z + (b[0] - a[0]) / l * m * s] : outOf(D, m * s, 0); });
  // (its edge: up the one side, down the other, and along the dam's own face)
  const west = side(-1), east = side(1), far = L.mid[n - 1], b = L.mid[n - 2], l = Math.hypot(far[0] - b[0], far[1] - b[1]), tip = [far[0] + (far[0] - b[0]) / l * WIDER, far[1] + (far[1] - b[1]) / l * WIDER], face = []; for (let k = 1; k < 12; k++) { const u = D.half * (1 - k / 6); face.push(outOf(D, u, arcOf(D, u) + 1.5)); }
  const W = west, E = east, ring = [...W, tip, ...[...E].reverse(), ...face]; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const [x, z] of ring) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  const inside = (x, z) => { if (x < x0 || x > x1 || z < z0 || z > z1) return false; let on = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xa, za] = ring[i], [xb, zb] = ring[j]; if ((za > z) !== (zb > z) && x < (xb - xa) * (z - za) / (zb - za) + xa) on = !on; } return on; };
  return { n: L.n, name: D.name, level: D.level, y: D.level, mid: L.mid, ring, box: [x0, z0, x1, z1], west: W, east: E, tip, inside };
});
export const lakeOf = n => LAKES.find(l => l.n === n);
export const full = () => { for (const L of LAKES) L.y = L.level; GAP.k = 0; };
// how high the water of a lake lies there, 0 beside them
export const lakeAt = (x, z) => { for (const L of LAKES) if (L.inside(x, z)) return L.y; return 0; };

// ---- the power houses: at the foot of each wall, and Dynamo Hall. a: the way its long side lies (0: along x)
export const HOUSES = [[3, 96, 118, 110, 26, 20], [2, 74, 98, 96, 24, 19], [1, -72, 88, 84, 22, 18]].map(([n, u, w, wide, d, high]) => { const D = damOf(n), [x, z] = outOf(D, u, w); return { dam: n, u, v: w, x, z, w: wide, d, high, a: D.a }; });
export const HALL = { x: 8200, z: 10900, y: 905, w: 172, d: 46, eaves: 21, rise: 19, a: 0.18 };
// ---- the great wires, pylon to pylon: from Dynamo Hall over the ridge to Stairfoot, and up the Ladder and over the pass to the Charter's side
export const LINES = [
  { from: [8090, 10960], to: [-1500, 15150], via: [[6500, 11800], [4200, 12700], [1700, 13900]], every: 390 },
  { from: [8310, 10800], to: [5200, -18500], via: [[9000, 9400], [8850, 7000], [8650, 3500], [8000, 200], [7900, -3500], [8100, -7200], [5600, -12500], [4700, -15500]], every: 430 },
];

// ---- the way of the flood: from the Third Step down the Ladder and out into the Stair, as the valley is meant to lie; `floodLine` finds the lowest ground beside it
export const FLOOD_WAY = [[9200, -1840], [9170, -1500], [8960, -700], [8900, -200], [8940, 500], [9000, 1200], [9180, 2300], [9400, 3200], [9560, 4000], [9600, 4570], [9620, 4900], [9720, 5400], [9800, 6000], [9640, 6700], [9300, 7500], [8800, 8500], [8480, 9500], [8400, 10170], [8360, 10500], [8260, 11000], [7700, 12000], [6800, 13300], [6000, 14500], [4600, 15500], [2900, 16300], [1200, 16800], [-200, 18000], [-1000, 19300]];
export const FLOOD_STEP = 40;
let line = null, lineOf = null;
// { n, step, x, z, y (the ground, or the crest of a wall it has to go over), left, right (metres to where the ground stands `room` over it), dam: { 3: metres along, 2:, 1: }, long }
export function floodLine(heightAt) {
  if (line && lineOf === heightAt) return line; const it = floodSteps(heightAt); let r; do r = it.next(); while (!r.done); return r.value;
}
export function* floodSteps(heightAt) {
  if (line && lineOf === heightAt) return line;
  const P = []; let long = 0; for (let i = 1; i < FLOOD_WAY.length; i++) { const [ax, az] = FLOOD_WAY[i - 1], [bx, bz] = FLOOD_WAY[i], l = Math.hypot(bx - ax, bz - az), m = Math.max(1, Math.round(l / FLOOD_STEP)); for (let k = i === 1 ? 0 : 1; k <= m; k++) P.push([ax + (bx - ax) * k / m, az + (bz - az) * k / m]); long += l; }
  void long; let n = P.length; const dam = (x, z) => DAMS.find(D => { const [u, w] = into(D, x, z); return Math.abs(u) < 60 && Math.abs(w + D.sag) < 130; }), lake = (x, z) => LAKES.find(L => L.inside(x, z)), across = i => { const a = P[Math.max(0, i - 3)], b = P[Math.min(n - 1, i + 3)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
  // (to the middle of the lowest ground on either side; in a lake and at a wall it keeps to the middle it was given)
  const off = new Float32Array(n); for (let i = 0; i < n; i++) { const [x, z] = P[i]; if (dam(x, z) || lake(x, z)) continue; const [nx, nz] = across(i); let lo = 1e9; const H = []; for (let o = -360; o <= 360; o += 40) { const h = heightAt(x + nx * o, z + nz * o); H.push([o, h]); lo = Math.min(lo, h + Math.abs(o) * 0.01); } let s = 0, k = 0; for (const [o, h] of H) if (h < lo + 14) { s += o; k++; } off[i] = k ? s / k : 0; if (i % 40 === 39) yield; }
  for (let r = 0; r < 14; r++) for (let i = 1; i < n - 1; i++) off[i] = (off[i - 1] + 2 * off[i] + off[i + 1]) / 4;
  for (let i = 0; i < n; i++) { const [nx, nz] = across(i); P[i] = [P[i][0] + nx * off[i], P[i][1] + nz * off[i]]; }
  for (let r = 0; r < 4; r++) for (let i = 1; i < n - 1; i++) { P[i] = [(P[i - 1][0] + 2 * P[i][0] + P[i + 1][0]) / 4, (P[i - 1][1] + 2 * P[i][1] + P[i + 1][1]) / 4]; } yield;
  // (every point `FLOOD_STEP` metres on from the last, along the line as it has come out)
  { const Q = [P[0]]; let k = 1, [px, pz] = P[0]; while (k < n && Q.length < n) { const [bx, bz] = P[k], l = Math.hypot(bx - px, bz - pz); let left = FLOOD_STEP, x = px, z = pz, m = l; while (m < left && k < n - 1) { left -= m; [x, z] = P[k]; k++; m = Math.hypot(P[k][0] - x, P[k][1] - z); } if (m < left) break; const t = left / m; px = x + (P[k][0] - x) * t; pz = z + (P[k][1] - z) * t; Q.push([px, pz]); } n = Q.length; P.length = n; for (let i = 0; i < n; i++) P[i] = Q[i]; }
  const L = { n, step: FLOOD_STEP, x: new Float32Array(n), z: new Float32Array(n), y: new Float32Array(n), left: new Float32Array(n), right: new Float32Array(n), s: new Float32Array(n), lake: new Uint8Array(n), dam: {}, long: 0 };
  for (let i = 0; i < n; i++) { const [x, z] = P[i]; L.x[i] = x; L.z[i] = z; if (i) L.s[i] = i * FLOOD_STEP; const w = lake(x, z); L.lake[i] = w ? w.n : 0; let h = 1e9; const [nx, nz] = across(i); for (let o = -60; o <= 60; o += 30) h = Math.min(h, heightAt(x + nx * o, z + nz * o)); L.y[i] = h; }
  L.long = L.s[n - 1]; yield;
  // (never uphill: a flood fills what lies before it. Behind a wall it stands as high as the lake)
  let low = 1e9; for (let i = 0; i < n; i++) { low = Math.min(low, L.y[i]); L.y[i] = low; } for (let r = 0; r < 3; r++) for (let i = 1; i < n - 1; i++) L.y[i] = (L.y[i - 1] + 2 * L.y[i] + L.y[i + 1]) / 4;
  for (const D of DAMS) { let b = 0, bd = 1e9; for (let i = 0; i < n; i++) { const m = outOf(D, 0, D.top / 2 - D.sag), d = Math.hypot(L.x[i] - m[0], L.z[i] - m[1]); if (d < bd) { bd = d; b = i; } } L.dam[D.n] = L.s[b]; }
  for (let i = 0; i < n; i++) { const [nx, nz] = across(i), base = L.lake[i] ? lakeOf(L.lake[i]).level : L.y[i], room = 26 + 34 * (1 - L.s[i] / L.long); for (const s of [-1, 1]) { let o = 60; for (; o < 760; o += 24) if (heightAt(L.x[i] + nx * o * s, L.z[i] + nz * o * s) > base + room) break; (s < 0 ? L.left : L.right)[i] = Math.min(o, 700) + 26; } if (i % 30 === 29) yield; }
  for (const a of [L.left, L.right]) for (let r = 0; r < 2; r++) for (let i = 1; i < n - 1; i++) a[i] = Math.max(a[i], (a[i - 1] + 2 * a[i] + a[i + 1]) / 4);
  line = L; lineOf = heightAt; return L;
}

// ---- what the flood has been over: a picture of the Ladder's floor and the feet of its walls, a point every 24 m, that says when the front comes there (0 to 250: how far along the line; 255: never). The land's shader turns to wet mud where it has passed,
// and no tree stands there any more. `drown(AREA)` puts the words into the country (peaks.js); peaks-dams.js bakes the picture; `uDrownK`: how far the front is, as the picture counts (0: there is no flood)
export const DROWN = { x: -1400, z: -2200, w: 12000, d: 22000, nx: 512, nz: 928, peak: s => 66 - 26 * Math.min(1, s / 22000) };
const PARS = `uniform sampler2D uDrown; uniform vec4 uDrownAt; uniform float uDrownK;
float drowned(vec2 at) { vec2 q = (at - uDrownAt.xy) * uDrownAt.zw; if (uDrownK <= 0.0 || q.x <= 0.0 || q.y <= 0.0 || q.x >= 1.0 || q.y >= 1.0) return 0.0; return smoothstep(uDrownK, uDrownK - 0.006, textureLod(uDrown, q, 0.0).r); }
`;
const MUD = `
  { float wet9 = drowned(land); if (wet9 > 0.0) { float silt9 = smoothstep(0.42, 0.66, 0.6 * fine + 0.4 * mid), run9 = smoothstep(0.52, 0.66, textureLod(uNoise, vec2(p.x + p.y, vWorld.y * 2.0) / 61.0, max(0.0, log2(metres * 2.1))).g);
    vec3 mud9 = mix(vec3(0.034, 0.025, 0.017), vec3(0.092, 0.070, 0.048), silt9) * (0.75 + 0.5 * fine); mud9 = mix(mud9, vec3(0.17, 0.155, 0.135) * (0.6 + 0.8 * fine), 0.45 * run9 * smoothstep(0.15, 0.4, steep)); alb = mix(alb, mud9, wet9 * (0.93 - 0.35 * smoothstep(0.35, 0.7, steep))); gloss = mix(gloss, 0.75, wet9); } }
`;
export function drown(AREA) {
  AREA.uniforms = { ...(AREA.uniforms ?? {}), uDrown: { value: null }, uDrownAt: { value: { x: DROWN.x, y: DROWN.z, z: 1 / DROWN.w, w: 1 / DROWN.d } }, uDrownK: { value: 0 } };
  AREA.glsl = { ...(AREA.glsl ?? {}), pars: PARS + (AREA.glsl?.pars ?? ''), ground: (AREA.glsl?.ground ?? '') + MUD };
  // (and what the thousand small things ask before they stand anywhere: scatter.js)
  AREA.drown = v => v.replace('bool stands(', PARS + 'bool stands(').replace('  wide = mix(uSize.x, uSize.y', '  if (uDrownK > 0.0 && own.y > 0.05 && drowned(at) > 0.5) return false;\n  wide = mix(uSize.x, uSize.y');
}
export function* drownSteps(heightAt, L) {
  const { x, z, w, d, nx, nz, peak } = DROWN, out = new Uint8Array(nx * nz).fill(255), torn = []; let n = 0, dice = 7; const r = () => (dice = (dice * 16807) % 2147483647) / 2147483647;
  for (let i = 2; i < L.n - 3; i++) for (const half of [0, 0.5]) {
    const q = i + half, s = q * FLOOD_STEP, X = L.x[i] + (L.x[i + 1] - L.x[i]) * half, Z = L.z[i] + (L.z[i + 1] - L.z[i]) * half, dx = L.x[i + 3] - L.x[i - 2], dz = L.z[i + 3] - L.z[i - 2], l = Math.hypot(dx, dz) || 1, nX = -dz / l, nZ = dx / l, lake = L.lake[i] ? lakeOf(L.lake[i]).level : 0, base = Math.max(L.y[i], lake), top = base + peak(s) * Math.max(0.82, Math.min(1.3, Math.sqrt(660 / (L.left[i] + L.right[i])))), v = Math.round(250 * s / L.long);
    for (const side of [-1, 1]) { const room = side < 0 ? L.left[i] : L.right[i], tree = r() < 0.14 ? top - (0.12 + 0.5 * r()) * (top - base) : 0; let laid = !tree; for (let o = side < 0 ? 12 : 0; o < room + 40; o += 12) { const px = X + nX * o * side, pz = Z + nZ * o * side, h = heightAt(px, pz), wave = 5 * Math.sin(s / 47 + o * 0.03) + 4 * Math.sin(s / 19); if (h > top + wave) { if (o > 60) break; continue; } if (!laid && h > tree) { laid = true; torn.push(px, h, pz, s); } const a = Math.round((px - x) / w * nx - 0.5), b = Math.round((pz - z) / d * nz - 0.5); if (a < 0 || b < 0 || a >= nx || b >= nz) continue; if (out[b * nx + a] > v) out[b * nx + a] = v; } }
    if (++n % 24 === 0) yield;
  }
  return { out, torn: new Float32Array(torn) };
}
