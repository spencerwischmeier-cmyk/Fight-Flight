// Lamps from afar (the airfield's, the towns', the lighthouses': one set of points, drawn by LAMP_VERT and LAMP_FRAG in scenery.js).
//
// From fifteen kilometres four hundred lamps fall into sixty pixels, and drawn one and all they were a solid white bar at the island's
// foot. What an eye sees at that distance is a few single points: the brightest, the cleanest, those that happen to face it; the rest
// are only a faint glow in the air. So every lamp has a rank of its own, and the further off the fewer are drawn (never closer together
// than about four of their own widths); those that stay are of very different strength, yellower with every kilometre of haze, and they
// twinkle. Two more kinds of light share the draw: a lamp's gleam on the water, and the glow over a whole place.

import { QUAY, PIERS, spotOf } from './town.js';
import { lampsAt } from './town-plan.js';

const GLOW = 500;                               // (what is written in a lamp's third number, less than nothing, to say it is one of these)

// before the point is placed: the gleam lies on the water between the lamp and the eye, where a mirror would show it
export const LAMP_SOFT = /* glsl */`  float gleam = 0.0, footZ = 0.0;
  if (aLamp.z < -${GLOW - 1}.0) vSoft.x = 2.0;
  else if (aLamp.z < 0.0) {
    footZ = (viewMatrix * vec4(p.x, 0.2, p.z, 1.0)).z;
    vec2 toEye = cameraPosition.xz - p.xz; float high = -aLamp.z, flat1 = max(length(toEye), 1.0), tall = max(cameraPosition.y, 1.0);
    float lean = tall / flat1, nearest = high / (lean + 0.26), furthest = min(high / max(lean - 0.20, 0.035), min(high * 11.0, flat1 * 0.4));      // (waves tilt the water some ten degrees either way: from here to there it can throw the light at the eye)
    p.xz += toEye / flat1 * mix(nearest, furthest, 0.45); p.y = 0.2;
    gleam = (furthest - nearest) * lean / sqrt(1.0 + lean * lean); vSoft.x = 1.0;
  }
`;
// after its colour is known: which of them are seen at all, how strongly, and how large the other two kinds are
export const LAMP_FAR = /* glsl */`  if (vSoft.x < 0.5) {
    float rank = fract(n * 37.71 + 0.13), gap = 40.0 * scale / least, share = min(0.10 * pow(gap, 1.15), 1.0);      // (gap: how many lamps' widths apart two lamps forty metres apart are seen)
    if (aLamp.y > 0.0 && aLamp.z < 1.5) rank *= 0.15;        // (whatever flashes was put there to be seen)
    float field1 = step(9.5, aLamp.z); share = min(share * mix(1.0, 3.6, field1 * smoothstep(10000.0, 5000.0, dist)), 1.0);      // (and a runway's lamps are what somebody coming in to land steers by: nearly all of them from five kilometres in)
    float farK = 1.0 - smoothstep(0.35, 1.0, share), own = fract(n * 91.17);
    vCol *= clamp((share - rank) / (0.3 * share), 0.0, 1.0) * mix(1.0, mix(0.22 + 2.1 * own * own * own, 0.75 + 0.5 * own, field1), farK);
    // haze takes the blue out of it first, and air of many warmths makes it dance
    vCol *= mix(vec3(1.0), vec3(1.0, 0.84, 0.60), smoothstep(2500.0, 17000.0, dist));
    float shake = smoothstep(1800.0, 9000.0, dist) * (0.30 + 0.25 * own);
    vCol *= 1.0 + shake * (sin(uTime * (5.3 + 6.0 * n) + n * 60.0) + sin(uTime * (8.9 - 4.0 * own) + own * 40.0)) * 0.72;
    if (share < rank) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    // from two kilometres in, a street's lamps part company: some are strong and some nearly spent, and the damp sea air makes a glow round each, as wide as it is strong
    float air1 = smoothstep(2600.0, 1100.0, dist) * step(aLamp.z, 9.5) * step(-0.5, aLamp.y);
    if (air1 > 0.01) { float was = gl_PointSize; gl_PointSize = min(was * (1.0 + air1 * (1.5 + 3.5 * own * own)), uVeilRes.y / 8.0); float g = max(gl_PointSize / was, 1.0); vGlass.xy *= vec2(1.0 / g, g); vSoft.y = g; vCol *= mix(1.0, 0.40 + 1.5 * own * own, air1 * step(aLamp.y, 0.0) * step(aLamp.x, 3.1)); }
  } else if (vSoft.x < 1.5) {
    float tall1 = gleam * scale, size1 = clamp(tall1 * (0.75 + 0.6 * n), least * 1.6, uVeilRes.y / 6.0);
    footZ = min(footZ, mv.z); gl_Position.z = (projectionMatrix[2][2] * footZ + projectionMatrix[3][2]) / -footZ * gl_Position.w;      // (as far off as the lamp's own foot: whatever land, quay or boat lies before that hides it, or it stood on the concrete like a post)
    gl_PointSize = size1; vSoft.y = clamp((0.11 + 0.07 * n) * -aLamp.z * scale / size1, 1.5 / size1, 0.5);
    float share = min(0.16 * pow(40.0 * scale / least, 1.15), 1.0);
    vCol *= (aLamp.y > 0.0 ? 0.20 : 0.16 + 0.34 * n * n) * smoothstep(n - 0.1, n + 0.1, share) * smoothstep(14000.0, 7000.0, dist) * clamp(30.0 * float(vSoft.y) + 0.35, 0.0, 1.0) * (0.75 + 0.25 * sin(uTime * (3.0 + 4.0 * n) + n * 50.0));
    vClose = 0.0;
  } else {
    gl_PointSize = clamp(aLamp.x * scale, 1.0, uVeilRes.y / 7.0);
    vCol = aCol * uLamps * 0.017 * smoothstep(2500.0, 7000.0, dist) * exp(-uHazeB * dist * thick * 0.8) * (1.0 - smoothstep(27000.0, 31500.0, dist));
    vClose = 0.0;
  }
`;
export const LAMP_SOFT_FRAG = /* glsl */`  if (vSoft.x < 0.5 && vSoft.y > 0.5) {      // a lamp with the glow of damp air round it: the point itself as it was, in the middle of a larger, faint one
    float a2 = max(1.0 - d2 * vSoft.y * vSoft.y, 0.0), halo2 = a2 * a2 / (1.0 + 1.3 * r * r);
    gl_FragColor = vec4(vCol * (mix(a2 * a2, (1.5 * core + 0.16 * halo2) * mix(1.0, 0.42, smoothstep(0.5, 0.9, pure)), vClose) + 0.045 * a * (exp(-5.0 * d2) + 1.6 * exp(-26.0 * d2))) * mix(1.0, cl.a, above), 1.0); return;
  }
  if (vSoft.x > 1.5) { gl_FragColor = vec4(vCol * exp(-4.0 * d2) * a * mix(1.0, cl.a, above), 1.0); return; }      // (the glow of a whole place)
  if (vSoft.x > 0.5) {                                       // a gleam: a column on the water, broken across by the waves and wider toward the eye
    float w = vSoft.y * (0.62 + 0.16 * c.y + 0.22 * sin(c.y * 31.0 + vGlass.z * 20.0)), rows = sin(c.y * 21.0 + 3.0 * sin(c.y * 7.0 + vGlass.z * 9.0)), x = (c.x + 0.30 * w * sin(c.y * 13.0 + vGlass.w * 11.0) + 0.22 * w * sin(c.y * 29.0 + vGlass.z * 17.0)) / w;
    gl_FragColor = vec4(vCol * exp(-x * x) * (1.0 - smoothstep(-0.2, 1.0, c.y)) * smoothstep(-1.0, -0.75, c.y) * mix(1.0, 0.06 + 0.94 * smoothstep(-0.3, 0.7, rows + 0.5 * sin(c.y * 47.0 + vGlass.w * 30.0)), smoothstep(6.0, 18.0, vGlass.y)) * mix(1.0, cl.a, above), 1.0); return;
  }
`;

// The gleam of every lamp that stands near enough to water for one: the lamp's own numbers over again, with its height above the sea below nought (and the part after the point keeps a flashing one in step)
export function gleams(lamps, heightAt) {
  const out = [];
  for (const l of lamps) {
    const [x, y, z] = l;
    if (y > 70 || l[7] < 0 || l[8] >= 10 && Math.abs(Math.round(x * 7 + z * 3)) % 5) continue;      // (of a runway's crowded lamps one in five)
    let wet = false;
    for (let k = 0; k < 6 && !wet; k++) wet = heightAt(x + 55 * Math.cos(k * 1.0472), z + 55 * Math.sin(k * 1.0472)) <= 0;
    if (wet) out.push([x, y, z, l[3], l[4], l[5], l[6], l[7], -(Math.max(Math.round(y), 1) + (l[7] > 0 ? (1 - l[8] % 1) % 1 : 0))]);
  }
  return out;
}
// The glow in the air over a place with many lamps
export const townGlow = t => [t.x + (t.inland != null ? 130 * Math.cos(t.inland) : 0), t.height + 40, t.z + (t.inland != null ? 130 * Math.sin(t.inland) : 0), 1, 0.66, 0.34, t.wide ?? 560, 0, -GLOW];

// A town's lamps, in base.js's form: [x, y, z, r, g, b, size, seconds between flashes, where in the cycle]. The old ones are sodium, some have been
// changed for white ones, a few shops and yards have a cold tube; no two burn quite alike.
export function townLamps(t, ground) {
  const out = [], y = t.height, F = QUAY.front, RED = [1, 0.12, 0.08], GREEN = [0.2, 1, 0.45], WARM = [1, 0.80, 0.52];
  const put = (u, v, h, c, size, period = 0, phase = 0) => { const p = spotOf(t, u, v); out.push([p.x, h, p.z, c[0], c[1], c[2], size, period, phase]); };
  for (const [u, v, h, k] of lampsAt(t)) { const c = k < 0.66 ? [1, 0.48 + 0.12 * k, 0.13 + 0.1 * k] : k < 0.92 ? [1, 0.72, 0.42] : [0.80, 0.92, 1]; put(u, v, (v < 22 ? y + 0.4 : Math.max(ground(u, v), 3)) + h - 0.1, c.map(x => x * (0.55 + 0.75 * ((k * 7.3) % 1))), h > 7 ? 3 : 1.9); }
  for (const u of t.cranes) put(u, F + 10, y + 37.5, RED, 3, 2.2, u * 0.013);
  for (const p of PIERS) for (let v = p.end + 2; v < QUAY.inner - 20; v += 46) put(p.u + p.half - 0.8, v, y + 4.4, WARM, 2.2);
  put(QUAY.half - 60, F - 290, 14.5, GREEN, 4.5, 3, 0.2); put(-QUAY.half + 4, F, y + 7, RED, 4, 3, 0.7);      // the harbour mouth
  if (t.hamlet) { const [x0, z0, x1, z1] = t.hamlet.jetty, [a, b, c, d] = t.hamlet.road; for (const [x, z, h] of [[x1, z1, 6], [x0, z0, 9], [a + (c - a) * 0.2, b + (d - b) * 0.2 + 5, 6], [a + (c - a) * 0.52, b + (d - b) * 0.52 - 5, 6], [a + (c - a) * 0.86, b + (d - b) * 0.86 + 5, 6]]) out.push([x, Math.max(ground.world(x, z), 0) + h, z, 1, 0.66, 0.32, 1.9, 0, 0]); }
  // along the first of the road out, one every hundred metres or so, and some of them dead
  const road = t.roads[0]; let left = 70, n = 0;
  for (let i = 1; i < road.length && i < 6; i++) {
    const [x0, z0] = road[i - 1], [x1, z1] = road[i], L = Math.hypot(x1 - x0, z1 - z0);
    for (; left < L; left += 95 + 13 * (n % 4)) { const x = x0 + (x1 - x0) * left / L, z = z0 + (z1 - z0) * left / L; if (n++ % 5 !== 3) out.push([x, Math.max(ground.world(x, z), 0) + 6, z, 1, 0.62, 0.28, 1.8, 0, 0]); }
    left -= L;
  }
  return out;
}
