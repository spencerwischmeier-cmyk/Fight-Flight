// Cleftmoor: a tableland cut from sea to sea by a winding gorge, with a side arm that ends under a waterfall, another that
// runs out to the south coast, two natural arches to fly under, ledges with trees and mist on the water.
//
// The ground is part of the island's grid of heights like any other (island-shape.js asks gorgeHeight below), so heightAt,
// the shadows and the mesh all agree. A grid of heights cannot hold a roof, so the arches are pieces of their own, drawn with
// the land's shader and kept solid by keepOut(). Plain numbers, no graphics: tools/scenerygorgetest.node.mjs runs it in Node.

import { AIR_GLSL } from './air.js';
import { reach } from './reach.js';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export const SITE = { name: 'Cleftmoor', x: 51500, z: 46000 };

// ---- the lines down the middle, in the island's own metres: [x, z, half the width of the water]
const mainZ = x => 480 * Math.sin(x / 760 + 0.6) + 420 * Math.sin(x / 1500 + 2.1);
const mainW = x => 140 + 32 * Math.sin(x / 900 + 1);
export function through(pts, widths, step = 90) {                  // a smooth line through a few points
  const out = [], n = pts.length;
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n - 1, i + 2)];
    const k = Math.max(1, Math.round(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (let j = 0; j < k; j++) {
      const t = j / k, c = m => 0.5 * (2 * p1[m] + (p2[m] - p0[m]) * t + (2 * p0[m] - 5 * p1[m] + 4 * p2[m] - p3[m]) * t * t + (3 * p1[m] - p0[m] - 3 * p2[m] + p3[m]) * t * t * t);
      out.push([c(0), c(1), widths[i] + (widths[i + 1] - widths[i]) * t]);
    }
  }
  out.push([...pts[n - 1], widths[n - 1]]);
  return out;
}
const MAIN = []; for (let x = -4300; x <= 4300; x += 86) MAIN.push([x, mainZ(x), mainW(x)]);
const FALLS_ARM = through([[-820, mainZ(-820)], [-650, mainZ(-820) - 620], [-770, mainZ(-820) - 1250], [-640, mainZ(-820) - 1850]], [118, 108, 100, 104]);
const SOUTH_ARM = through([[1180, mainZ(1180)], [1390, mainZ(1180) + 700], [1290, mainZ(1180) + 1500], [1470, mainZ(1180) + 2350], [1440, mainZ(1180) + 3300]], [120, 108, 100, 112, 130]);
export const LINES = [MAIN, FALLS_ARM, SOUTH_ARM];

// How far (x, z) is outside the water's edge of the nearest line (below 0: over the water); 1e9 anywhere further than REACH.
// Each 300 m square keeps a list of the lengths of line that can matter to it, so most points ask three or four, or none.
const REACH = 440, SQ = 300, squares = new Map();
for (const L of LINES) for (let i = 1; i < L.length; i++) {
  const a = L[i - 1], b = L[i], far = REACH + Math.max(a[2], b[2]);
  const seg = [a[0], a[1], b[0] - a[0], b[1] - a[1], a[2], b[2] - a[2], 1 / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2)];
  for (let j = Math.floor((Math.min(a[1], b[1]) - far) / SQ); j <= (Math.max(a[1], b[1]) + far) / SQ; j++)
    for (let k = Math.floor((Math.min(a[0], b[0]) - far) / SQ); k <= (Math.max(a[0], b[0]) + far) / SQ; k++) {
      const key = j * 1000 + k; if (!squares.has(key)) squares.set(key, []); squares.get(key).push(seg);
    }
}
function outside(x, z) {
  const list = squares.get(Math.floor(z / SQ) * 1000 + Math.floor(x / SQ));
  let best = 1e9;
  if (list) for (let i = 0; i < list.length; i++) {
    const s = list[i], ax = x - s[0], az = z - s[1], t = clamp((ax * s[2] + az * s[3]) * s[6], 0, 1), ex = ax - s[2] * t, ez = az - s[3] * t;
    const d = Math.sqrt(ex * ex + ez * ez) - s[4] - s[5] * t;
    if (d < best) best = d;
  }
  return best;
}

// The height of the ground. `fbm` is island-shape.js's own noise (bumps on bumps, about -0.5 to 0.5).
export function gorgeHeight(x, z, s, fbm) {
  if (Math.hypot(x / 3700, z / 3150) > 1.3) return -40;     // (open sea, well clear of the coast)
  const wx = x + 380 * fbm(x / 1300, z / 1300, s + 1, 3), wz = z + 380 * fbm(x / 1300, z / 1300, s + 2, 3);
  const coast = 1 - Math.hypot(wx / 3700, wz / 3150) + 0.12 * fbm(x / 900, z / 900, s + 3, 4);
  let h = coast * 240;
  if (coast > 0) {
    const lee = smooth(0.1, 0.9, wz / 3150) * smooth(900, 2200, Math.abs(wx - 1500));     // the south shore, east and west of the arm's mouth, comes down to beaches
    const top = 330 + 110 * fbm(x / 1500, z / 1500, s + 5, 4) + 95 * smooth(0.02, 0.09, fbm(x / 1100, z / 1100, s + 7, 3));      // tableland, with a second step of cliffs on it
    h = top * smooth(0, 0.045 + 0.5 * lee, coast) + 6 * Math.min(1, coast * 40);
  }
  // the gorge: deep water, a foot of fallen rock, a sheer wall, a ledge (wide here, gone there), and a second wall to the rim
  let d = h > -9 ? outside(x, z) : 1e9;
  if (d < REACH) {
    d += 34 * fbm(x / 210, z / 210, s + 11, 3);
    const ledge = 12 + 100 * smooth(-0.08, 0.22, fbm(x / 420, z / 420, s + 13, 2)), low = 88 + 60 * fbm(x / 700, z / 700, s + 15, 2);
    let wall;
    if (d < 0) wall = Math.max(-9, -2.5 + d * 0.12);
    else if (d < 30) wall = -2.5 + 16 * (d / 30);
    else if (d < 78) wall = 13.5 + (low - 13.5) * (d - 30) / 48;
    else if (d < 78 + ledge) wall = low + 0.10 * (d - 78);
    else wall = low + 0.10 * ledge + (d - 78 - ledge) * 5.6;
    h = Math.min(h, wall);
  }
  return h;
}

// ---- the arches: a bar of rock from wall to wall. `k` is which point of which line it crosses at
const ARCHES = [{ line: 0, k: 23, top: 238, thick: 50, wide: 42, seed: 3 }, { line: 2, k: 14, top: 206, thick: 44, wide: 34, seed: 8 }];
const wrap = (d, W = 65536) => d - W * Math.round(d / W);
export function across(L, k) {                                     // the way over the gorge at a point of its line
  const a = L[Math.max(0, k - 1)], b = L[Math.min(L.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
}
export const arches = ARCHES.map(a => {
  const p = LINES[a.line][a.k], [nx, nz] = across(LINES[a.line], a.k), half = p[2] + 235;
  return { ...a, x: p[0], z: p[1], nx, nz, half, reach: half + 130, gap: p[2] };      // (its ends run on level, deep into the walls)
});
// top and bottom of the bar s metres along it from the middle, and half its breadth
function bar(a, s) {
  const t = Math.min(1, Math.abs(s) / a.half), y1 = a.top + 26 * t * t + 5 * Math.sin(s / 31 + a.seed), y0 = a.top - a.thick - 190 * Math.pow(t, 2.3) - 5 * Math.sin(s / 23 + a.seed * 2);
  return { y1, y0, w: a.wide * (0.8 + 0.9 * t * t) * (1 + 0.12 * Math.sin(s / 27 + a.seed)) };
}
// Is (x, y, z), in the island's own metres, inside an arch or within `room` metres of one? Returns the way out: { y } the nearest
// clear height straight up or down, or { x, z } a step along the gorge; null when clear.
const out3 = { x: 0, y: 0, z: 0, slip: 0 };
export function archAt(x, y, z, room = 0) {
  for (const a of arches) {
    const dx = x - a.x, dz = z - a.z, s = dx * a.nx + dz * a.nz, u = dx * a.nz - dz * a.nx;
    if (Math.abs(s) > a.reach || Math.abs(u) > 90 + room) continue;
    const b = bar(a, s), up = b.y1 + room - y, down = y - (b.y0 - room), side = b.w + room - Math.abs(u);
    if (up <= 0 || down <= 0 || side <= 0) continue;
    out3.x = out3.y = out3.z = out3.slip = 0;
    // under the haunch, where the bar comes down to the wall: out toward the middle of the gorge, as off the wall itself
    let inward = 1e9;
    if (Math.abs(s) > 40) for (let d = 2; d < 160; d += 3) if (bar(a, s - Math.sign(s) * d).y0 - room > y) { inward = d; break; }
    if (inward < side && inward < up && (inward < down || Math.abs(s) > a.gap)) { const k = -Math.sign(s) * inward; out3.x = a.nx * k; out3.z = a.nz * k; }
    else if (side < up && side < down) { const k = u < 0 ? -side : side; out3.x = a.nz * k; out3.z = -a.nx * k; out3.slip = up < down ? 3 : -3; }      // (met head on: held off its face, and slipped over or under it)
    else out3.y = up < down ? up : -down;
    return out3;
  }
  return null;
}
// For the fight, all in the island's own metres: the top of the arch a point is inside of (0: none); whether an arch stands in the way
// from one point to another; and, for whoever flies by looking at the ground ahead, how high an arch within 700 m stands (0: none near),
// so that a jet with nobody at the stick has climbed over it by the time it gets there.
export function archTop(x, y, z) {
  if (y > 300) return 0;
  for (const a of arches) {
    const dx = x - a.x, dz = z - a.z, s = dx * a.nx + dz * a.nz, u = dx * a.nz - dz * a.nx;
    if (Math.abs(s) > a.reach || Math.abs(u) > 90) continue;
    const b = bar(a, s);
    if (y < b.y1 && y > b.y0 && Math.abs(u) < b.w) return b.y1;
  }
  return 0;
}
export function archBetween(x, y, z, dx, dy, dz) {
  if (Math.min(y, y + dy) > 300) return false;
  const l2 = dx * dx + dy * dy + dz * dz;
  if (l2 < 1) return false;
  for (const a of arches) {
    const t = ((a.x - x) * dx + (a.z - z) * dz) / Math.max(dx * dx + dz * dz, 1), l = Math.sqrt(l2), r = (a.reach + 100) / l;
    const t0 = Math.max(0, t - r), t1 = Math.min(1, t + r);
    for (let k = t0; k <= t1; k += 22 / l) if (archTop(x + dx * k, y + dy * k, z + dz * k)) return true;
  }
  return false;
}
export function archNear(x, z) { for (const a of arches) if (Math.hypot(x - a.x, z - a.z) < 700) return a.top + 30; return 0; }
// The bars as a mesh: rings of twelve corners, roughened, run into the walls at both ends. { pos, nor, idx }
export function archMesh() {
  const pos = [], idx = [], N = 32, R = 12;
  for (const a of arches) {
    const o = pos.length / 3;
    for (let i = 0; i <= N; i++) {
      const s = (i / N * 2 - 1) * a.reach, b = bar(a, s), mid = (b.y0 + b.y1) / 2, tall = (b.y1 - b.y0) / 2;
      for (let k = 0; k < R; k++) {
        const t = k / R * 6.2832, c = Math.cos(t), q = Math.sin(t), rough = 1 + 0.10 * Math.sin(k * 2.7 + i * 1.9 + a.seed) + 0.07 * Math.sin(k * 5.1 - i * 2.3);
        const u = Math.sign(c) * Math.pow(Math.abs(c), 0.7) * b.w * rough, v = Math.sign(q) * Math.pow(Math.abs(q), 0.7) * tall * (1 + 0.4 * (rough - 1));
        pos.push(a.x + a.nx * s + a.nz * u, mid + v, a.z + a.nz * s - a.nx * u);
      }
    }
    for (let i = 0; i < N; i++) for (let k = 0; k < R; k++) {
      const p = o + i * R + k, q = o + i * R + (k + 1) % R;
      idx.push(p, q, p + R, q, q + R, p + R);
    }
  }
  const nor = new Float32Array(pos.length);
  for (let i = 0; i < idx.length; i += 3) {
    const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3];
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    for (const v of [a, b, c]) { nor[v] += n[0]; nor[v + 1] += n[1]; nor[v + 2] += n[2]; }
  }
  let turn = 1;                                             // (outward: the first corner's normal must point away from the bar's middle)
  { const a = arches[0], u = (pos[0] - a.x - a.nx * -a.reach) * nor[0] + (pos[2] - a.z - a.nz * -a.reach) * nor[2]; if (u < 0) turn = -1; }
  for (let i = 0; i < nor.length; i += 3) { const l = turn / (Math.hypot(nor[i], nor[i + 1], nor[i + 2]) || 1); nor[i] *= l; nor[i + 1] *= l; nor[i + 2] *= l; }
  return { pos, nor, idx };
}

// ---- water in the air: two waterfalls down the walls and mist over the river, one mesh. Each corner: where it is, and
// `air`: x across (-1 to 1), y along in metres, z how strong, w 1 for a fall and 0 for mist
const FALLS = [{ line: 1, k: FALLS_ARM.length - 1, end: true, wide: 30 }, { line: 0, k: 58, side: -1, wide: 17 }];
export function airMesh(heightAt) {
  const pos = [], air = [], idx = [], falls = [];
  const strip = (rows, n) => { const o = pos.length / 3 - rows * n; for (let i = 0; i < rows - 1; i++) for (let k = 0; k < n - 1; k++) { const p = o + i * n + k; idx.push(p, p + 1, p + n, p + 1, p + n + 1, p + n); } };
  for (const f of FALLS) {
    const L = LINES[f.line], p = L[f.k], a = across(L, f.k), b = L[f.k - 1];
    let dx, dz;
    if (f.end) { const l = Math.hypot(p[0] - b[0], p[1] - b[1]); dx = (p[0] - b[0]) / l; dz = (p[1] - b[1]) / l; } else { dx = a[0] * f.side; dz = a[1] * f.side; }
    // up the wall from the water to the rim, always a little clear of the rock
    const rows = [];
    let was = 0;
    for (let s = p[2] - 30; s < p[2] + 420; s += 9) {
      let h = 0; for (const w of [-0.8, 0, 0.8]) h = Math.max(h, heightAt(p[0] + dx * s - dz * w * f.wide, p[1] + dz * s + dx * w * f.wide));
      if (h < 1 && rows.length) rows.length = 0;
      rows.push([s, Math.max(h, 0)]);
      if (h > 190 && h - was < 5) break;
      was = h;
    }
    const top = rows[rows.length - 1][1];
    let run = 0, last = null;
    for (const [s, h] of rows) {
      const lift = 5 * (1 - 0.7 * smooth(top - 20, top, h)), x = p[0] + dx * (s - lift), z = p[1] + dz * (s - lift), y = h + lift * 0.6, spread = 1.25 - 0.45 * h / top;
      if (last) run += Math.hypot(s - last[0], h - last[1]);
      last = [s, h];
      for (let k = -2; k <= 2; k++) { const w = k / 2 * f.wide * spread; pos.push(x - dz * w, y, z + dx * w); air.push(k / 2, run, 1, 1); }
    }
    strip(rows.length, 5);
    falls.push({ x: p[0] + dx * (rows[0][0] + 20), z: p[1] + dz * (rows[0][0] + 20), y: top, wide: f.wide * 2, sx: p[0] + dx * (rows[0][0] - 12), sz: p[1] + dz * (rows[0][0] - 12) });      // (sx, sz: where its spray stands, clear of the rock)
  }
  const near = (x, z) => { let m = 1e9; for (const f of falls) m = Math.min(m, Math.hypot(x - f.x, z - f.z)); return m; };
  for (const y of [11, 34]) for (const L of LINES) {
    let run = 0, rows = 0;
    for (let i = 0; i < L.length; i++) {
      const p = L[i], [nx, nz] = across(L, i);
      if (i) run += Math.hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]);
      const ends = L === MAIN ? smooth(3700, 3000, Math.abs(p[0])) : L === SOUTH_ARM ? smooth(L.length - 1, L.length - 9, i) * smooth(0, 4, i) : smooth(0, 4, i);
      const k = ends * (0.55 + 0.9 * smooth(520, 60, near(p[0], p[1]))) * (y > 20 ? 0.6 : 1);
      for (let j = -2; j <= 2; j++) { const w = j / 2 * (p[2] + (y > 20 ? 40 : 12)); pos.push(p[0] + nx * w, y, p[1] + nz * w); air.push(j / 2, run + y * 40, k, 0); }
      rows++;
    }
    strip(rows, 5);
  }
  // spray where each fall meets the water: a soft upright sheet across its foot
  for (const f of falls) {
    const a = f.wide * 1.25;
    for (const [ux, uz] of [[1, 0], [0, 1]]) {
      for (let j = 0; j < 4; j++) for (let k = -2; k <= 2; k++) { pos.push(f.sx + ux * k / 2 * a, j * 27 - 2, f.sz + uz * k / 2 * a); air.push(k / 2, j * 27 + ux * 900, 2.3 * [1, 0.85, 0.4, 0][j], 0); }
      strip(4, 5);
    }
  }
  return { pos, air, idx, falls };
}
export const AIR_VERT = /* glsl */`
attribute vec4 air;
varying vec4 vAir;
varying vec3 vWorld;
void main() { vAir = air; vec4 wp = modelMatrix * vec4(position, 1.0); vWorld = wp.xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
export const AIR_FRAG = /* glsl */`
uniform sampler2D uSkyLut, uNoise, uCloudTex;
uniform vec2 uSunAz, uVeilRes;
uniform vec3 uSunDir, uSunLow, uAmbSky;
uniform float uTime, uFade, uFill, uAmbK, uSunK, uCloudLow, uHazeB;
${AIR_GLSL}varying vec4 vAir;
varying vec3 vWorld;
void main() {
  vec3 to = vWorld - cameraPosition;
  float dist = length(to), side = 1.0 - vAir.x * vAir.x, a, white = 1.0;
  if (vAir.w > 0.5) {                                       // falling water: long streaks, two speeds, frayed at the sides
    // in ropes that thicken and tear as they drop, white where they are thick and grey-blue where the rock shows through
    float n = texture2D(uNoise, vec2(vAir.x * 0.13, vAir.y / 420.0 + uTime * 0.105)).r, m = texture2D(uNoise, vec2(vAir.x * 0.50 + 0.3, vAir.y / 230.0 + uTime * 0.20)).g, q = texture2D(uNoise, vec2(vAir.x * 0.07 + 0.6, vAir.y / 95.0 + uTime * 0.44)).r;
    float rope = n * 0.40 + m * 0.42 + q * 0.18;
    a = smoothstep(0.34, 0.60, rope + 0.30 * side - 0.17) * smoothstep(0.0, 0.25 + 0.5 * m, side) * 0.96;
    white = mix(0.50, 1.22, smoothstep(0.38, 0.60, rope));
  } else {
    float n = texture2D(uNoise, vWorld.xz / 620.0 + vec2(uTime * 0.006, uTime * 0.003) + vAir.y * 0.0003).r, m = texture2D(uNoise, vWorld.xz / 170.0 - uTime * 0.008 + vWorld.y / 90.0).g;
    a = vAir.z * smoothstep(0.26, 0.76, n * 0.75 + m * 0.25) * side * side * 0.55;
    // (a sheet seen edge on, or flown through, melts away instead of showing as a line)
    a *= smoothstep(6.0, 70.0, dist) * smoothstep(0.0, 16.0, abs(cameraPosition.y - vWorld.y) + (vAir.z > 0.0 ? 0.03 * dist : 0.0));
  }
  float sun = 0.35 + 0.65 * smoothstep(0.0, 260.0, vWorld.y);
  vec3 col = white * (uAmbSky * 1.7 + vec3(0.8, 0.95, 1.15) * uFill * 0.55) * uAmbK + white * uSunLow * uSunK * 0.13 * sun * (0.3 + max(uSunDir.y, 0.0));
  vec2 az = normalize(to.xz + 1e-4);
  float u = acos(clamp(dot(az, uSunAz), -1.0, 1.0)) * 0.31830989;
  col = mix(airColor(texture2D(uSkyLut, vec2(u * (127.0 / 128.0) + 0.5 / 128.0, 0.045)).rgb, uAmbSky, dist, uSunDir.y), col, airLeft(uHazeB * dist * airShare(cameraPosition.y, vWorld.y), dist));
  float above = smoothstep(uCloudLow, uCloudLow + 40.0, cameraPosition.y);
  if (above > 0.0) { vec4 cl = texture2D(uCloudTex, gl_FragCoord.xy / uVeilRes); a *= mix(1.0, cl.a, above); }
  gl_FragColor = vec4(col, a * uFade);
}`;

// ---- what other parts are given: the line down the middle in world metres, a point every 86 to 90 m, with the width of the
// water, the height of the floor and the way the line runs (radians, 0 along +X); the arms, arches and falls hang on it
export function publish(isl, heightAt, falls) {
  const at = (p, i, L) => {
    const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], x = isl.x + p[0], z = isl.z + p[1];
    return { x, z, width: Math.round(p[2] * 2), floor: heightAt(x, z), heading: Math.atan2(b[1] - a[1], b[0] - a[0]) };
  };
  const line = MAIN.filter(p => Math.abs(p[0]) <= 3900).map((p, i, L) => at(p, i, L));
  line.name = 'The Cleft'; line.island = isl.name;
  line.arms = [{ name: 'Fallwater', open: false, line: FALLS_ARM.map(at) }, { name: 'South Arm', open: true, line: SOUTH_ARM.map(at) }];
  // `under` is the clear height below the middle of the arch, `gap` the width of the water there, `heading` the way through
  line.arches = arches.map(a => ({ x: isl.x + a.x, z: isl.z + a.z, top: Math.round(bar(a, 0).y1), under: Math.round(bar(a, 0).y0), gap: Math.round(a.gap * 2), heading: Math.atan2(-a.nx, a.nz) }));
  line.falls = falls.map(f => ({ x: isl.x + f.x, z: isl.z + f.z, top: Math.round(f.y) }));
  return line;
}

// ---- solid: keeps the jet out of the walls and the arches. A slope lifts a jet over itself (flight.js), but a sheer wall did it too, by
// hundreds of metres in one frame. Here it is held off sideways instead and its nose is turned along the rock, as a hand on a rail.
// `ground(x, z)`: world metres. Called by flight.js each step before it looks at the ground; gives back whether the jet was touching.
const WALL = 9;                                             // a rise under the jet of more than this many metres past its floor is a wall. (The jet's own size: reach(), src/flight.js; it was 14 m to every side)
const UP = { x: 0, y: 1, z: 0 }, clear = { x: 0, z: 0 };
export function keepOut(flight, isl, ground, floor = flight.floor ?? 12, vaults = true, top = 700) {      // (vaults: the arches stand on this island)
  const P = flight.pos, x = wrap(P.x - isl.x), z = wrap(P.z - isl.z);
  if (P.y > top || Math.abs(x) > isl.radius || Math.abs(z) > isl.radius) return false;
  let hit = false;
  const wall = (x, z) => ground(x, z) + floor - P.y;
  if (wall(P.x, P.z) > WALL) {
    let nx = ground(P.x - 24, P.z) - ground(P.x + 24, P.z), nz = ground(P.x, P.z - 24) - ground(P.x, P.z + 24);
    const l = Math.hypot(nx, nz), bx = wrap(clear.x - P.x), bz = wrap(clear.z - P.z), back = Math.hypot(bx, bz);
    if (l > 34 || back < 30) {                              // (gentler than about 35 degrees, or put down here by a mission: a hillside, and flight.js deals with it)
      let s = 0;
      nx /= l || 1; nz /= l || 1;
      while (s < 90 && wall(P.x + nx * s, P.z + nz * s) > WALL * 0.5) s += 3;
      if (s >= 90 && back > 0 && back < 30) { nx = bx / back; nz = bz / back; s = back; }       // (a corner with no way down out of it: back to where it was last clear)
      if (s < 90) {
        P.x += nx * s; P.z += nz * s; hit = true;
        clear.x = P.x; clear.z = P.z;                       // (sliding along a wall into a corner of it: back to here, not up over the top)
        const f = flight.forward, into = -(f.x * nx + f.z * nz);
        if (into > 0 && flight._turnWorld) { flight._turnWorld(UP, Math.min(0.045, into * 0.10) * (f.z * nx - f.x * nz < 0 ? -1 : 1)); flight._read?.(); }
      }
    }
  }
  const o = vaults ? archAt(wrap(P.x - isl.x), P.y, wrap(P.z - isl.z), flight.right ? reach(flight) : 6) : null;
  if (o) { P.x += o.x; P.y += o.y || o.slip; P.z += o.z; hit = true; }
  if (!hit) { clear.x = P.x; clear.z = P.z; }
  return hit;
}
