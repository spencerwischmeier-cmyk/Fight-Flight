// The light a flight begins under, worked out on the table's side of it: the sky, the horizon and the sea of a mission's own sky, seen the way the first picture of the flight sees them, in a small soft
// picture (src/briefing-dive.js lays it over the end of the fall); and that same light for the ground on the table, which turns from light to land under it (uSun, uDay, uAir in briefing-ground.js).
// The colours are the game's own: the sky's table that atmosphere.js keeps for each sky, the haze of air.js, and the last pass' curve and grade (shaders.js: tonemap, toDisplay) in plain numbers.
import { gradeFor } from './grade.js';
import { SKIES } from './sky.js';
import { airLeft } from './air.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

// The last pass in plain numbers: radiance as the world is drawn in, to what stands on the screen (0 to 255). Writes into `out` from `at` on.
const X = [0, 0, 0];
export function shown(r, g, b, G, out, at = 0) {
  const e = G.exposure; r *= e; g *= e; b *= e; const glow = 0.2126 * r + 0.7152 * g + 0.0722 * b; if (glow > 3) { const k = (3 + (glow - 3) / (1 + (glow - 3) / 11)) / glow; r *= k; g *= k; b *= k; }
  X[0] = 0.544812 * r + 0.373797 * g + 0.081381 * b; X[1] = 0.140419 * r + 0.754108 * g + 0.105397 * b; X[2] = 0.088817 * r + 0.178860 * g + 0.732315 * b;
  for (let i = 0; i < 3; i++) {
    const x = clamp((Math.log2(Math.max(X[i], 1e-10)) + 12.47393) / 16.5, 0, 1), x2 = x * x, x4 = x2 * x2; let c = 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + 0.4298 * x2 + 0.1191 * x - 0.00232 - G.black;
    c = Math.min(Math.pow(0.5 * (c + Math.sqrt(c * c + 0.0005)) / (1 - G.black), G.power), 1); X[i] = c + (G.s[0] + (G.s[1] - G.s[0]) * c) * c * (1 - c) * (2 * c - 1);
  }
  const l = lum(X), t = smooth(0, 0.75, l), sat = G.sat * (1 - G.dull * (1 - smooth(0.02, 0.5, l)));
  for (let i = 0; i < 3; i++) { const c = Math.max((l + sat * (X[i] - l)) * (G.shade[i] + (G.light[i] - G.shade[i]) * t), 0); X[i] = Math.sqrt(c * c + G.foot * G.foot); }
  const p = v => Math.pow(Math.max(v, 0), 2.2), R = p(1.1271006 * X[0] - 0.1106066 * X[1] - 0.0164939 * X[2]), V = p(-0.1413298 * X[0] + 1.1578237 * X[1] - 0.0164939 * X[2]), B = p(-0.1413298 * X[0] - 0.1106066 * X[1] + 1.2519364 * X[2]);
  const d = v => { v = clamp(v, 0, 1); return 255 * (v < 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055); };
  out[at] = d(1.6605 * R - 0.5876 * V - 0.0728 * B); out[at + 1] = d(-0.1246 * R + 1.1329 * V - 0.0083 * B); out[at + 2] = d(-0.0182 * R - 0.1006 * V + 1.1187 * B);
}

// A sky as the atmosphere has kept it, to be asked without changing to it. Null while it has not been worked out (then the light is a plain colour, as it was).
export function skyOf(atmo, name = 'dusk', now = null) {
  const k = atmo?.kept?.get(name) ?? (name === now && atmo?.lutData ? { lut: atmo.lutData, sunAz: atmo.sunAz, sunDir: atmo.sunDir, el: atmo.sunElevation, ambSky: atmo.ambSky, ambHorizon: atmo.ambHorizon } : null); if (!k || !atmo.sample) return null; const it = Object.create(atmo); Object.assign(it, { lutData: k.lut, sunAz: k.sunAz, sunDir: k.sunDir, sunElevation: k.el, sunTint: SKIES[name]?.sunTint ?? [1, 1, 1], E0: SKIES[name]?.E0 ?? atmo.E0 });
  const look = SKIES[name] ?? { water: [0.010, 0.060, 0.085], landSun: 1, landAmb: 1.25, veilK: 0 }, day = SKIES[name] ? it.sunIrradiance(0.05) : atmo.sunIrradiance(0.05);
  return { name, it, look, sun: k.sunDir, day, amb: k.ambSky, rim: k.ambHorizon, grade: gradeFor(name) };
}

// The picture: w by h points seen by an eye that looks along (forward, right, up: each [x, y, z]), th: half the height of the picture at one metre, wide: its width by its height, y: metres up.
let S2 = null; const S1 = [0, 0, 0], S3 = [0, 0, 0], AIR = [0, 0, 0];
// Only its rows `from` to `to`, where it is made a few of them a frame. `plain`: the same light before the grade, for the room round the table, which is graded as the table is (`over`): each row so much brighter or bluer that it stands on the screen in the same colour.
export function paintSky(S, eye, w, h, out, from = 0, to = h, plain = null, over = null) {
  const { it, look, amb, day, grade } = S, up = Math.max(S.sun.y, 0), dusk = 1 - smooth(0.02, 0.3, S.sun.y), haze = grade.air, [f, r, u] = [eye.forward, eye.right, eye.up], pale = lum(amb);
  const cloud = i => (amb[i] * 0.45 + pale * 0.35 + day[i] * 0.05) * (0.6 + 0.4 * (look.cloudAmb ?? 1)), body = i => { const q = look.water[i]; return amb[i] * q * (2.6 + 3.4 * dusk) + day[i] * q * (0.12 - 0.105 * dusk + 0.36 * up) + lum(day) * 0.007 * up; }, floor = S.name === 'mist' && eye.y > 150;
  const rims = eye.rims ??= []; for (let i = rims.length; i < w; i++) { const a = ((i + 0.5) / w * 2 - 1) * eye.th * eye.wide; rims.push(it.sample(f[0] + r[0] * a, 0.004, f[2] + r[2] * a, [0, 0, 0])); }
  for (let j = from; j < to; j++) { for (let i = 0; i < w; i++) {
    const a = ((i + 0.5) / w * 2 - 1) * eye.th * eye.wide, b = (1 - (j + 0.5) / h * 2) * eye.th; let x = f[0] + r[0] * a + u[0] * b, y = f[1] + r[1] * a + u[1] * b, z = f[2] + r[2] * a + u[2] * b; const l = Math.hypot(x, y, z); x /= l; y /= l; z /= l;
    S2 = rims[i];
    if (y >= 0) {      // (some cloud lies in every sky, more of it the lower one looks: by how much its preset is covered)
      it.sample(x, y, z, S1); const k = Math.min(0.5, 0.02 + (look.veilK ?? 0.3) * 0.5) * smooth(0.0, 0.10, y) * (1 - 0.5 * smooth(0.2, 0.7, y)); for (let c = 0; c < 3; c++) S1[c] += (cloud(c) - S1[c]) * k;
    } else {      // (the sea: the sky above it in its waves, a little higher up than a mirror has it, and its own colour; and the air before it)
      it.sample(x, Math.min(1, -y + 0.16), z, S3); if (dusk > 0) for (let c = 0; c < 3; c++) S3[c] = (S3[c] + (amb[c] - S3[c]) * 0.55 * dusk) * (1 - 0.5 * dusk); const F = 0.02 + 0.98 * Math.pow(1 - Math.min(1, -y), 5) * 0.34, d = Math.min(60000, Math.max(eye.y, 30) / Math.max(-y, 1e-4)); airLeft(haze, d, Math.max(eye.y, 30), 0, AIR);
      for (let c = 0; c < 3; c++) S1[c] = (floor ? amb[c] * 1.5 + day[c] * 0.075 : body(c) * (1 - F) + S3[c] * F) * AIR[c] + S2[c] * (1 - AIR[c]);
    }
    const o = (j * w + i) * 4; shown(S1[0], S1[1], S1[2], grade, out, o); out[o + 3] = 255; if (plain) { const e = grade.exposure * 0.9; plain[o] = S1[0] * e; plain[o + 1] = S1[1] * e; plain[o + 2] = S1[2] * e; plain[o + 3] = 1; }
  } if (plain && over) alike(plain, out, j * w * 4, w, over); }
  return out;
}

// The same light for the ground on the table (its uniforms uSun, uDay, uAir, uWet, uRim), as the first picture will have it: `turn`: how far (radians) the table's eye looks past the flight's own heading, so
// that the sun stands on the same side of both pictures. The table's own grade takes a little more of it than the game's does.
export function lightGround(S, turn, u) {
  const e = S.grade.exposure * 0.9, c = Math.cos(turn), s = Math.sin(turn), q = S.sun, dusk = 1 - smooth(0.02, 0.3, q.y), up = Math.max(q.y, 0), w = S.look.water, y = Math.max(q.y, 0.16), n = 1 / Math.hypot(q.x, q.z, y);      // (a sun on the horizon is lifted a little: no light at all would lie on the slopes)
  u.uSun.value.set((q.x * c + q.z * s) * n, y * n, (-q.x * s + q.z * c) * n); u.uDay.value.fromArray(S.day).multiplyScalar(e * 0.32 * (S.look.landSun ?? 1)); u.uAir.value.fromArray(S.amb).multiplyScalar(e * (S.look.landAmb ?? 1) * (S.name === 'night' ? 1.8 : 1)); u.uRim.value.fromArray(S.rim).multiplyScalar(e);
  const wet = [0, 1, 2].map(i => e * (S.amb[i] * w[i] * (2.6 + 3.4 * dusk) + S.day[i] * w[i] * (0.12 - 0.105 * dusk + 0.36 * up) + 0.05 * (1 + 1.6 * dusk) * lum(S.amb) + 0.004 * lum(S.day) * up)), g = lum(wet); u.uWet.value.set(...wet.map(v => v + (g - v) * 0.5 * dusk));      // (by a low sun there is little blue in the sea)
}

const ROW = [0, 0, 0], WANT = [0, 0, 0], GOT = [0, 0, 0], K3 = [1, 1, 1];
function alike(plain, out, o, w, G) {
  for (let c = 0; c < 3; c++) { ROW[c] = WANT[c] = 0; K3[c] = 1; for (let i = 0; i < w; i++) { ROW[c] += plain[o + i * 4 + c] / w; WANT[c] += out[o + i * 4 + c] / w; } }
  for (let n = 0; n < 4; n++) { shown(ROW[0] * K3[0], ROW[1] * K3[1], ROW[2] * K3[2], G, GOT); for (let c = 0; c < 3; c++) K3[c] = clamp(K3[c] * Math.pow((WANT[c] + 2) / (GOT[c] + 2), 1.5), 0.3, 4); }
  for (let i = 0; i < w; i++) for (let c = 0; c < 3; c++) plain[o + i * 4 + c] *= K3[c];
}

// Which way a mission's flight looks as it begins: the heading as the game has it (forward is -sin, -cos). It is what `place` in missions.js does with `start`.
export function headingOf(m, sun = null) {
  const s = m?.start, a = s?.at; if (m?.convoy) { const f = m.convoy.from, t = m.convoy.to; return Math.atan2(-(t.x - f.x), -(t.z - f.z)); }
  if (a?.toward) return m.rival?.sun && sun ? Math.atan2(-sun.x, -sun.z) : Math.atan2(-(a.toward.x - a.x), -(a.toward.z - a.z)); if (Number.isFinite(s?.heading)) return s.heading; return Math.atan2(-0.727, 0.686);
}
