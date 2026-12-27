// The low sun through the hangar's gate (round 21): a long light laid down the hall from the evening behind the tail, the aircraft's shadow in it reaching toward whoever stands ahead of the nose, and the
// air of the hall aglow where it passes. Nothing of it is kept beforehand: every ray of the sun is known by two numbers (`slant`: where it would cross the plane through the middle of the hall), so a point is
// lit if its ray comes through the gate, and the aircraft's shadow is one small picture of it as the sun sees it (`silhouette`, 256 x 128 dots), right for every point of the floor.
// Costs a point of the picture some 30 sums (floor 60 and two looks), no pass, no draw call; the picture some 30 ms of script an aircraft, in slices of 3, 43 KB on the card.
import { HALL } from './hangar-room-shape.js';

const f1 = v => v.toFixed(2);
export const SIL = { w: 256, h: 128, wide: 34, tall: 9.6, low: -2.6 };      // (metres across; metres up, and where it begins: rays that meet the floor behind the tail lie under nought)
export const SUN_GLSL = /* glsl */`
uniform vec3 uSunIn; uniform vec2 uSunAt; uniform sampler2D uSil;      // the sun's light as it lies on the floor; how far a ray goes aside and up for a metre toward the gate
vec2 slant(vec3 p) { return p.xy - uSunAt * p.z; }
float gateLit(vec2 s, float z) { vec2 g = s + uSunAt * ${f1(HALL.z)}; float w = 0.02 + 0.0065 * (${f1(HALL.z)} - z); vec3 k = clamp(vec3(g.x - ${f1(HALL.gate[0])}, ${f1(HALL.gate[1])} - g.x, ${f1(HALL.gate[2])} - g.y) * (0.5 / w) + 0.5, 0.0, 1.0); return k.x * k.y * k.z * step(z, ${f1(HALL.z)}); }
`;
export const SUN_ON = /* glsl */`
// how much of the sun reaches a point of the hall (its edge softer the further the shadow has come)
float sunAt(vec3 p) { if (uSunIn.r <= 0.0) return 0.0; vec2 s = slant(p); float lit = gateLit(s, p.z); if (lit <= 0.0) return 0.0;
  float lod = clamp(1.7 + 0.055 * (4.0 - p.z), 0.6, 2.6); vec2 u = vec2(s.x / ${f1(SIL.wide)} + 0.5, (s.y - ${f1(SIL.low)}) / ${f1(SIL.tall)}); return lit * (1.0 - textureLod(uSil, u, lod).r); }
// what the air on the way shows of it: how far the look runs inside the light, most of it toward the sun
vec3 shaft(vec3 e, vec3 v, float far) { if (uSunIn.r <= 0.0) return vec3(0.0);
  vec2 a = slant(e) + uSunAt * ${f1(HALL.z)}, d = v.xy - uSunAt * v.z; d += (step(0.0, d) * 2.0 - 1.0) * 1e-4; vec2 p = (vec2(${f1(HALL.gate[0])}, 0.0) - a) / d, q = (vec2(${f1(HALL.gate[1])}, ${f1(HALL.gate[2])}) - a) / d, n = min(p, q), x = max(p, q);
  float t0 = max(max(n.x, n.y), 0.0), t1 = min(min(x.x, x.y), far); if (v.z > 0.0) t1 = min(t1, (${f1(HALL.z)} - e.z) / v.z);
  float l = max(t1 - t0, 0.0), mu = max(dot(v, uSunAt.xyx * vec3(1.0, 1.0, 0.0) + vec3(0.0, 0.0, 1.0)) * ${(1 / Math.hypot(1, 0.24, 0.13)).toFixed(3)}, 0.0), m2 = mu * mu, m8 = m2 * m2 * m2 * m2;
  return uSunIn * (l * (0.00036 + 0.0006 * m2 + 0.0013 * m8 * m8)); }
`;

export const SUN = 3.6;      // how strong it lies on the floor: a third brighter than the lamps' pools and no more, for the aircraft is to be the brightest thing in the hall
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), luma = c => 0.25 * c[0] + 0.65 * c[1] + 0.1 * c[2];
// The sun of the hour as the hall has it: its colour and strength on the floor, and its way (`aside`, `up` for a metre). The gate looks a little to one side of it, so that the light falls round the aircraft; it never
// stands lower than ten degrees here (its shadow would be longer than the hall), and a high one reaches in as far as the tail and no further. By night one of the apron's floodlights stands in its place. Nought under a closed sky.
export function sunOf(sun, horizon, y, sky, night = 0) {
  const s = Math.max(...sun, 1e-6), ratio = luma(sun) / Math.max(luma(horizon), 1e-3), t = clamp((ratio - 2) / 4, 0, 1), k = (sky === 'mist' ? 0.35 : sky === 'storm' ? 0 : 1) * t * t * (3 - 2 * t) * (1 - night);
  const up = night > 0.5 ? 0.2 : clamp(y / Math.sqrt(Math.max(1 - y * y, 0.05)), 0.18, 0.5), hue = i => Math.pow(Math.max(sun[i], 1e-4) / s, 0.45), high = clamp((up - 0.25) / 0.2, 0, 1);
  return { aside: -0.24, up, light: [0, 1, 2].map(i => k * SUN * (1 + 0.6 * high) * [1, 0.94 + 0.06 * high, 0.80 + 0.30 * high][i] * hue(i) + night * 1.1 * [1.0, 0.72, 0.42][i]) };
}

// The aircraft as the sun sees it: every triangle laid down along the light. `pieces`: [{ pos, index, at }] (attributes of three.js and a place); `to(v)`: from the aircraft's own metres to the hall's; `wheels`: where its tyres touch, [x, z]
// (`silhouetteSteps`: the same in pieces of a few thousandths of a second)
export function silhouette(...a) { const g = silhouetteSteps(...a); let s; while (!(s = g.next()).done); return s.value; }
export function* silhouetteSteps(pieces, to, wheels, aside, up) {
  const { w: W, h: H, wide, tall, low } = SIL, out = new Uint8Array(W * H), kx = W / wide, ky = H / tall, v = { x: 0, y: 0, z: 0 };
  const put = (x, y, z) => [(x - aside * z + wide / 2) * kx, (y - up * z - low) * ky];
  const fill = (x0, y0, x1, y1, x2, y2) => {      // (every dot whose middle lies in it; a sliver at least darkens the dot under its middle)
    const area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0), a = Math.max(0, Math.ceil(Math.min(y0, y1, y2) - 0.5)), b = Math.min(H - 1, Math.floor(Math.max(y0, y1, y2) - 0.5));
    for (let j = a; j <= b; j++) { const y = j + 0.5; let l = 1e9, r = -1e9; const cut = (ax, ay, bx, by) => { if ((ay <= y) !== (by <= y)) { const x = ax + (bx - ax) * (y - ay) / (by - ay); if (x < l) l = x; if (x > r) r = x; } }; cut(x0, y0, x1, y1); cut(x1, y1, x2, y2); cut(x2, y2, x0, y0); for (let i = Math.max(0, Math.ceil(l - 0.5)), e = Math.min(W - 1, Math.floor(r - 0.5)); i <= e; i++) out[j * W + i] = 255; }
    if (Math.abs(area) < 1) { const i = Math.floor((x0 + x1 + x2) / 3), j = Math.floor((y0 + y1 + y2) / 3); if (i >= 0 && j >= 0 && i < W && j < H) out[j * W + i] = Math.max(out[j * W + i], 150); } };
  for (const { pos: p, index: I, at } of pieces) {
    const n = p.count, X = new Float32Array(n), Y = new Float32Array(n), ax = at?.x ?? 0, ay = at?.y ?? 0, az = at?.z ?? 0;
    for (let i = 0; i < n; i++) { v.x = p.getX(i) + ax; v.y = p.getY(i) + ay; v.z = p.getZ(i) + az; to?.(v); X[i] = (v.x - aside * v.z + wide / 2) * kx; Y[i] = (v.y - up * v.z - low) * ky; }
    if (n > 1500) yield;
    for (let k = 0, m = I ? I.count : n; k + 2 < m; k += 3) { if (k % 3600 === 3597) yield; const a = I ? I.getX(k) : k, b = I ? I.getX(k + 1) : k + 1, c = I ? I.getX(k + 2) : k + 2; fill(X[a], Y[a], X[b], Y[b], X[c], Y[c]); }
  }
  for (const [x, z] of wheels ?? []) for (const [r, y0, y1] of [[0.15, 0, 0.75], [0.07, 0.6, 1.9]]) { const a = put(x - r, y0, z), b = put(x + r, y1, z); fill(a[0], a[1], b[0], a[1], b[0], b[1]); fill(a[0], a[1], b[0], b[1], a[0], b[1]); }
  for (let i = 0; i < W; i++) out[i] = out[(H - 1) * W + i] = 0; for (let j = 0; j < H; j++) out[j * W] = out[j * W + W - 1] = 0;      // (its rim is empty: what lies outside is lit)
  return out;
}
const SKIP = new Set(['canopy', 'glass', 'lights', 'blur']);
export function piecesOf(model) {
  const out = [], take = (g, kind, at) => { if (g?.isBufferGeometry && g.attributes.position && !SKIP.has(kind)) out.push({ pos: g.attributes.position, index: g.index, at }); };
  for (const [name, geo] of Object.entries(model.parts ?? {})) take(geo, model.materials?.[name] ?? name);
  for (const m of model.movers ?? []) if (m?.geo && m.name !== 'hook' && m.name !== 'launchBar') take(m.geo, m.material ?? 'skin', m.rest ?? m.origin);
  return out;
}
