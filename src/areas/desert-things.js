// What stands about in the Cinnabar (desert.js, things): the oil field, the harbour, the pipeline and the railway, the town, the Charter's field on the salt, the station on the ridge, the arch.
// One mesh a place, all in the islands' own material for built things; what moves (the nodding pumps, the train) is one mesh more, moved by the chip. Metres from the country's middle.
import { shapes, dice, RUST, STEEL, WHITE, DUSTY, DARK, YELLOW, RED, CONCRETE, OIL, STEELY, PLAIN, PANEL, MUD } from './desert-kit.js';
import { WELLS, FIELD, JETTIES, ROADS, RAIL, ARCH, LINE, LONG, TILT, noise, meander, floorOf } from './desert-shape.js';
import { Dust } from './dust.js';
import { FLARES } from './desert.js';
import { buildArch } from './desert-arch.js';
const TAU = 6.28319, WARM = [1, 0.62, 0.28], COLD = [0.85, 0.92, 1], BLOOD = [1, 0.10, 0.05];
// where a mission may want to know that something stands: the flares' tips, the tanks, the masts (metres from the middle; y over the water is added when they are built)
export const DOME = { x: -1962, z: -9528 };

function* ninewells(kit, T) {
  const h = kit.heightAt, r = dice(901);
  WELLS.forEach(([x, z], i) => {
    const a = i * 0.698 + 0.3; T.put(x, z, a);
    // the derrick on its floor, the engine house, the pipes stood up in it and lying beside it, the pit
    T.box(0, 0, -1, 0.4, 26, 22, CONCRETE, 12, 0); T.lattice(0, 0, 0.4, 7.4, 15, 14, STEEL, 0.6, 1); T.box(0, 0, 7.4, 8.3, 15.5, 15.5, RUST, STEELY); T.lattice(0, 0, 8.3, 62, 11.6, 3.2, i % 3 ? [0.42, 0.40, 0.36] : YELLOW, 0.46, 4); for (const y of [21, 34, 47]) { const w = 11.6 - 8.4 * (y - 8.3) / 53.7 + 0.8; T.box(0, 0, y, y + 0.5, w, w, STEEL, STEELY); }
    T.box(0, 0, 62, 63.4, 4.4, 4.4, RUST, STEELY).box(-1.4, 0, 63.4, 66, 0.4, 2.6, STEEL).box(1.4, 0, 63.4, 66, 0.4, 2.6, STEEL).box(0, 5.9, 40, 42.4, 3.4, 2.4, STEEL, STEELY); T.box(5.4, -2.6, 8.3, 11.2, 3, 5, i & 1 ? [0.34, 0.31, 0.25] : [0.16, 0.22, 0.22], PANEL); T.bar([0, 9, 0], [0, 61, 0], 0.22, DARK); T.bar([3.6, 8.3, 2.2], [2.2, 41, 1.6], 0.9, [0.13, 0.10, 0.08]).box(0, 0, 24, 27.5, 1.6, 1.6, RED, STEELY);
    T.box(-13, 6, 0.4, 4.2, 12, 5, [0.30, 0.30, 0.26], PANEL, 0, [0.24, 0.23, 0.20], 1).box(-13, -3, 0.4, 3.2, 10, 3.4, RUST, STEELY); for (let k = 0; k < 3; k++) T.tube([[-18 + k * 3, 4.2, 6], [-18 + k * 3, 7.4, 6]], 0.3, DARK, 5); T.box(0, -14, 0.5, 1.3, 14, 5, [0.17, 0.10, 0.07], STEELY); T.bar([0, 1.3, -11], [0, 8, -6.8], 1.2, RUST);
    T.solid(0, -99, 0).face([[8, 0.1, 9], [20, 0.1, 9], [20, 0.1, 20], [8, 0.1, 20]], OIL, 0, [[0, 0], [12, 0], [12, 11], [0, 11]], 1, 14.2); for (const e of [[14, 8.5, 13, 1], [14, 20.5, 13, 1], [7.5, 14.5, 1, 12], [20.5, 14.5, 1, 12]]) T.box(e[0], e[1], -0.5, 0.9, e[2], e[3], [0.40, 0.25, 0.15], MUD);
    T.tank(-10, 16, 3.4, 5.5, i % 2 ? RUST : DUSTY, 12).tank(-18.5, 16, 3.4, 5.5, DUSTY, 12); T.shadow(x, z, a, 11, 11, 40);
    const c = Math.cos(a), s = Math.sin(a), y = h(x, z); kit.lamp(x, y + 67, z, BLOOD, { size: 1.6, blink: 1, phase: i * 0.37 }); for (const [u, v, up] of [[5, 5, 13], [-5, -5, 13], [0, 5, 43], [-12, 2, 6]]) kit.lamp(x + u * c - v * s, y + up, z + u * s + v * c, WARM, { size: 1.1 });
    kit.solid?.(x, z, 9, y + 62);
  }); yield;
  // the tank farm in the middle, behind banks of earth, and the camp beside it
  [[-3090, 12420, 19, 13], [-3030, 12425, 19, 13], [-3092, 12482, 19, 13], [-3030, 12486, 15, 11], [-2966, 12424, 13, 10], [-2964, 12470, 13, 10]].forEach(([x, z, R, H], i) => { T.put(x, z, 0).tank(0, 0, R, H, i === 3 ? [0.42, 0.30, 0.22] : WHITE, 28); T.shadow(x, z, 0.5, R * 1.6, R * 1.6, H); kit.lamp(x, h(x, z) + H + 2.5, z, WARM); });
  for (const [x, z, w, d] of [[-3030, 12392, 176, 4], [-3030, 12516, 176, 4], [-3118, 12454, 4, 124], [-2942, 12454, 4, 124]]) T.put(x, z).box(0, 0, -1, 1.7, w, d, [0.40, 0.255, 0.155], MUD);
  for (let k = 0; k < 9; k++) { const x = -2880 + (k % 3) * 22, z = 12400 + Math.floor(k / 3) * 17; T.put(x, z, 0).box(0, 0, 0.2, 3.1, 14, 6, [0.46, 0.42, 0.34], PANEL, 0, [0.55, 0.52, 0.45], 1); T.shadow(x, z, 0, 14, 6, 3); if (k % 2) kit.lamp(x + 7.4, h(x, z) + 3, z, WARM, { size: 0.7 }); }
  T.put(-2830, 12470).lattice(0, 0, 0, 16, 5, 3.6, STEEL, 0.2, 2).lathe(0, 0, [[16, 3.4], [21, 3.4], [22.6, 0.01]], 14, WHITE, STEELY);
  // the works: four long vessels lying on saddles, a column, pipes between
  for (let k = 0; k < 4; k++) { T.put(-3010 + k * 11, 12556).tube([[0, 4, -12], [0, 4, 12]], 2.1, WHITE, 14).box(0, -8, -1, 2.2, 3, 1, CONCRETE, MUD).box(0, 8, -1, 2.2, 3, 1, CONCRETE, MUD); } T.put(-2952, 12556).lathe(0, 0, [[0, 2], [26, 2], [28, 0.4]], 12, STEEL, STEELY).lathe(8, 0, [[0, 1.5], [19, 1.5], [20, 0.4]], 12, WHITE, STEELY).lattice(4, 0, 0, 24, 6, 6, STEEL, 0.15, 3); kit.lamp(-2952, h(-2952, 12556) + 28.6, 12556, BLOOD, { blink: 1 });
  yield;
  // the flares
  for (const f of FLARES) { T.put(f.x, f.z).tube([[0, 0, 0], [0, f.high, 0]], 0.75, RUST, 8).lathe(0, 0, [[f.high - 2, 1.0], [f.high, 1.3]], 8, DARK, STEELY); for (let k = 0; k < 3; k++) { const t = k / 3 * TAU + 0.4; T.wire([0, f.high * 0.8, 0], [Math.cos(t) * 38, 0, Math.sin(t) * 38]); T.wire([0, f.high * 0.45, 0], [Math.cos(t) * 38, 0, Math.sin(t) * 38]); } T.box(0, 0, -1, 1.2, 5, 5, CONCRETE, MUD); f.y = h(f.x, f.z) + f.high; }
  // pipes on low feet from every well to the farm, and the dirt roads that follow them
  const at = (x, z, up) => [x, h(x, z) + up, z], run = (p, q, r0, col, up = 1.2) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(l / 30)), pts = []; for (let i = 0; i <= n; i++) pts.push(at(p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n, up)); T.at(0, 0, 0).tube(pts, r0, col, 5); };
  WELLS.forEach(([x, z], i) => { const a = Math.atan2(z - 12454, x + 3030), q = [-3030 + Math.cos(a) * 100, 12454 + Math.sin(a) * 74]; run([x - Math.cos(a) * 16, z - Math.sin(a) * 16], q, 0.28, i % 2 ? RUST : [0.30, 0.28, 0.25]); const n = WELLS[(i + 1) % 9], w = (k, o) => [x + (n[0] - x) * k + o * 14, z + (n[1] - z) * k - o * 11]; T.road([[x * 0.985 - 45, z + (12500 - z) * 0.03], w(0.3, 1), w(0.6, -1), [n[0] * 0.985 - 45, n[1] + (12500 - n[1]) * 0.03]], 3.4); if (i % 3 === 0) T.road([[x * 0.985 - 45, z + (12500 - z) * 0.03], [(x - 3000) / 2 + 22, (z + 12500) / 2 - 18], [-3020, i ? 12530 : 12380]], 3.4); });
  T.done('Ninewells', 12000);
}
export const PUMPS = (() => { const r = dice(77), out = []; for (let k = 0; out.length < 34 && k < 900; k++) { const a = r() * TAU, q = 330 + 1750 * Math.sqrt(r()), x = -3000 + Math.cos(a) * q, z = 12500 + Math.sin(a) * q; if (WELLS.every(w => Math.hypot(w[0] - x, w[1] - z) > 150) && out.every(p => Math.hypot(p[0] - x, p[1] - z) > 190)) out.push([x, z, r() * TAU, r()]); } return out; })();

// What moves, moved in the shader: `aHouse.w` 20: a pump's beam (aHouse.x metres from its pivot, .z which pump's time); 21: a car of the train (which one: aHouse.z); 22 and 23: the river and its wet banks, drawn a little nearer than they lie, or the coarser squares of the far ground would hide them
export const CARS = 15, TRAIN = CARS * 17;
export function movingLook(mat) {
  mat.vertexShader = mat.vertexShader.replace('} else if (aHouse.w > 17.0 && aHouse.w < 18.0) wp.xyz', `} else if (aHouse.w > 20.0 && aHouse.w < 21.0) { wp.y += aHouse.x * 0.34 * sin(uTime * 1.05 + aHouse.z * 6.2832); vHouse.zw = vec2(0.0, 19.4);
  } else if (aHouse.w > 21.0 && aHouse.w < 22.0) { vec4 car = uTrain[int(aHouse.z + 0.5)]; vec3 own1 = position; vec2 way1 = vec2(cos(car.w), sin(car.w)); vec2 at1 = car.xz + vec2(own1.x * way1.x - own1.z * way1.y, own1.x * way1.y + own1.z * way1.x); wp.xz = at1 + floor((cameraPosition.xz - at1) / 65536.0 + 0.5) * 65536.0; wp.y = car.y + own1.y; vHouse.zw = vec2(0.0, 19.4);
  } else if (aHouse.w > 22.0 && aHouse.w < 24.0) { wp.xyz = mix(wp.xyz, cameraPosition, 0.010); vHouse.zw = aHouse.w < 23.0 ? vec2(1.0, 14.2) : vec2(0.0, 12.4);
  } else if (aHouse.w > 17.0 && aHouse.w < 18.0) wp.xyz`).replace('void main() {', `uniform vec4 uTrain[${CARS}];\nvoid main() {`);
  if (!mat.vertexShader.includes('uTrain[int')) console.warn('The desert\'s pumps stand still: the land\'s shader has changed.');
  return mat;
}
function* moving(kit, T) {
  const h = kit.heightAt;
  for (const [x, z, a, seed] of PUMPS) {
    T.put(x, z, a).box(1, 0, -0.6, 0.35, 11, 3.2, CONCRETE, MUD); for (const s of [-1, 1]) { T.bar([-1.4, 0.3, s * 1.2], [0, 5.4, s * 0.25], 0.17, STEEL).bar([1.6, 0.3, s * 1.2], [0, 5.4, s * 0.25], 0.17, STEEL); } T.box(4.4, 0, 0.35, 1.9, 2.4, 1.6, [0.10, 0.13, 0.15], STEELY).box(-5.2, 0, -0.4, 1.4, 0.5, 0.5, RUST);
    const col = seed < 0.4 ? [0.36, 0.09, 0.04] : seed < 0.7 ? YELLOW : [0.10, 0.16, 0.20], from = T.own.length; T.pad(); const o = T.own.length;
    T.box(-0.4, 0, 5.3, 5.95, 9.6, 0.5, col, STEELY); T.solid(-5, 5, 0); for (const s of [-0.28, 0.28]) T.solid(-5, 5, -s * 9).face([[-5.0, 6.7, s], [-5.9, 5.8, s], [-5.9, 4.6, s], [-5.0, 3.9, s]], col, 0, [[0, 0], [1, 0], [1, 1], [0, 1]], 0, STEELY); T.solid(-4, 5, 0).face([[-5.9, 5.8, -0.28], [-5.9, 5.8, 0.28], [-5.9, 4.6, 0.28], [-5.9, 4.6, -0.28]], col, 0, [[0, 0], [1, 0], [1, 1], [0, 1]], 0, STEELY); T.box(-5.95, 0, 1.4, 4.7, 0.1, 0.1, DARK).box(3.6, 0.7, 3.2, 5.5, 0.3, 0.25, STEEL).box(3.6, -0.7, 3.2, 5.5, 0.3, 0.25, STEEL).box(3.9, 0, 2.5, 4.4, 1.5, 0.9, col, STEELY);
    T.pad(); const c = Math.cos(a), s = Math.sin(a), P = T.B.pos; for (let v = o / 4; v < T.own.length / 4; v++) { const dx = P[v * 3] - kit.X(x), dz = P[v * 3 + 2] - kit.Z(z); T.own[v * 4] = dx * c + dz * s; T.own[v * 4 + 2] = seed; T.own[v * 4 + 3] = 20.4; }
  }
  yield;
  // the train: an engine and fourteen tank cars, each about its own middle (the shader sets it down)
  for (let k = 0; k < CARS; k++) {
    T.pad(); const o = T.own.length; T.at(0, 0, 0);
    if (!k) { T.box(0, 0, 1.0, 1.7, 17, 2.9, DARK, STEELY).box(-1.6, 0, 1.7, 4.1, 11.5, 2.3, [0.42, 0.20, 0.05], STEELY).box(5.7, 0, 1.7, 4.9, 3.2, 2.9, [0.42, 0.20, 0.05], STEELY).box(5.8, 0, 3.3, 4.3, 3.3, 3.0, [0.03, 0.04, 0.045], 14.3, 1, null).box(-3, 0, 4.1, 4.6, 3, 1.4, DARK); }
    else T.box(0, 0, 1.0, 1.35, 14.6, 2.5, DARK, STEELY).tube([[-6.7, 2.75, 0], [6.7, 2.75, 0]], 1.42, k % 5 === 2 ? [0.40, 0.36, 0.30] : [0.055, 0.052, 0.05], 12).lathe(0, 0, [[4.1, 0.6], [4.7, 0.6], [4.75, 0.01]], 8, DARK);
    for (const e of [-1, 1]) { T.box(e * 5, 0, 0.1, 0.95, 3.2, 2.2, [0.06, 0.055, 0.05]); if (k) T.solid(0, 2.75, 0).face(Array.from({ length: 4 }, (_, i) => [e * 6.7, 2.75 + Math.sin(i * TAU / 4 + 0.785) * 1.4, Math.cos(i * TAU / 4 + 0.785) * 1.4]), [0.06, 0.055, 0.05], 0, [[0, 0], [1, 0], [1, 1], [0, 1]], 0, STEELY); }
    T.pad(); for (let v = o / 4; v < T.own.length / 4; v++) { T.own[v * 4 + 2] = k; T.own[v * 4 + 3] = 21.4; }
  }
  const mat = kit.moving = movingLook(kit.use(new kit.THREE.ShaderMaterial(kit.lend.builtLook()))), cars = Array.from({ length: CARS }, () => new kit.THREE.Vector4()); mat.uniforms.uTrain = { value: cars };
  // (its bounding ball: the field, or the cars that lie about the country's corner would make it as wide as the country)
  const m = T.done('Ninewells, moving', 9000, mat); const q = kit.list.at(-1); q.x = -5600; q.z = 12000; q.r = 5200;
  // the train goes to the harbour and back, slowly, and waits at either end
  const way = [[0, 0, 0]]; let long = 0; for (let i = 0; i < RAIL.length; i++) { if (i) long += Math.hypot(RAIL[i][0] - RAIL[i - 1][0], RAIL[i][1] - RAIL[i - 1][1]); way[i] = [RAIL[i][0], RAIL[i][1], long]; }
  const spot = (s, out) => { let i = 1; while (i < way.length - 1 && way[i][2] < s) i++; const a = way[i - 1], c = way[i], t = (s - a[2]) / (c[2] - a[2]), x = a[0] + (c[0] - a[0]) * t, z = a[1] + (c[1] - a[1]) * t; out.set(kit.X(x), h(x, z) + 1.0, kit.Z(z), Math.atan2(c[1] - a[1], c[0] - a[0])); };
  const run = long - TRAIN - 60, ROUND = 2 * run / 13 + 180; kit.each((camera, time) => { if (!m.visible) return; let t = (time + 260) % ROUND, s = t * 13; if (s > run) s = Math.max(0, Math.min(run, run - (t - run / 13 - 90) * 13)); for (let k = 0; k < CARS; k++) spot(s + TRAIN - k * 17, cars[k]); });
}

// the pipeline on its feet and the railway beside it, from the oil field to the harbour
function* lines(kit, T) {
  const h = kit.heightAt, pts = []; for (let i = 1; i < ROADS[2].pts.length; i++) { const a = ROADS[2].pts[i - 1], b = ROADS[2].pts[i], n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 90); for (let k = i === 1 ? 0 : 1; k <= n; k++) pts.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
  const side = (i, o) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [pts[i][0] - (b[1] - a[1]) / l * o, pts[i][1] + (b[0] - a[0]) / l * o]; };
  for (const o of [9, 11.2]) { T.at(0, 0, 0).tube(pts.map((_, i) => { const [x, z] = side(i, o); return [x, h(x, z) + 1.9, z]; }), 0.8, o < 10 ? [0.56, 0.53, 0.46] : [0.38, 0.20, 0.12], 7); }
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 2; k++) { const [x0, z0] = side(i, 10.1), [x1, z1] = side(i + 1, 10.1), x = x0 + (x1 - x0) * k / 2, z = z0 + (z1 - z0) * k / 2; T.put(x, z, Math.atan2(z1 - z0, x1 - x0)).box(0, 0, -0.8, 1.25, 0.6, 3.4, [0.44, 0.38, 0.30], MUD); }
  yield; T.at(0, 0, 0).road(pts, 3.6); yield;
  // the bed of the railway: a low bank of stones, sleepers for whoever comes near, two rails
  const R = []; for (let i = 1; i < RAIL.length; i++) { const a = RAIL[i - 1], b = RAIL[i], n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 70); for (let k = i === 1 ? 0 : 1; k <= n; k++) R.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
  T.at(0, 0, 0); let was = null, long = 0; for (let i = 0; i < R.length; i++) { const a = R[Math.max(0, i - 1)], b = R[Math.min(R.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, [x, z] = R[i], y = h(x, z), p = (o, up) => [x + nx * o, y + up, z + nz * o], now = [p(-4.6, -0.6), p(-2.1, 0.85), p(2.1, 0.85), p(4.6, -0.6), p(-0.78, 1.05), p(-0.68, 1.05), p(0.68, 1.05), p(0.78, 1.05)]; if (i) long += Math.hypot(x - R[i - 1][0], z - R[i - 1][1]);
    if (was) { T.solid(x, -99, z); for (const [j, k, col, w] of [[0, 1, [0.27, 0.22, 0.18], MUD], [1, 2, [0.20, 0.165, 0.14], 9.4], [2, 3, [0.27, 0.22, 0.18], MUD], [4, 5, [0.30, 0.22, 0.17], PLAIN], [6, 7, [0.30, 0.22, 0.17], PLAIN]]) T.face([was[j], was[k], now[k], now[j]], col, 0, [[was.long, 0], [was.long, 2], [long, 2], [long, 0]], 0, w); } was = now; was.long = long; }
  for (let i = 0; i < R.length; i++) { const [x, z] = R[i]; T.put(x, z + 9).box(0, 0, -0.5, 7.5, 0.22, 0.22, [0.16, 0.11, 0.075]).box(0, 0, 6.6, 6.8, 0.16, 2.2, [0.16, 0.11, 0.075]); if (i) { const [x0, z0] = R[i - 1], y = h(x, z + 9), y0 = h(x0, z0 + 9); T.at(0, 0, 0); for (const o of [-0.9, 0.9]) T.wire([x0, y0 + 6.9, z0 + 9 + o], [x, y + 6.9, z + 9 + o]); } }      // (the telegraph)
  yield; T.done('pipeline and railway', 7000); yield;
  T = shapes(kit); for (const k of [0, 1, 3]) { const p = ROADS[k].pts, q = []; for (let i = 1; i < p.length; i++) { const n = Math.round(Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) / 60); for (let j = i === 1 ? 0 : 1; j <= n; j++) q.push([p[i - 1][0] + (p[i][0] - p[i - 1][0]) * j / n, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * j / n]); } T.road(q, 4.6, k === 1 ? [0.52, 0.29, 0.14] : [0.40, 0.25, 0.145]); } T.done('roads', 9000); kit.list.at(-1).r = 14000;
}

function* harbour(kit, T) {
  const h = kit.heightAt, G = 7;
  // two jetties on piles, the pipes along them, the arms that reach over a ship, a tanker at each head
  JETTIES.forEach(({ from, to }, j) => {
    const dx = to[0] - from[0], dz = to[1] - from[1], L = Math.hypot(dx, dz), a = Math.atan2(dz, dx), y = 6.2; T.put(from[0], from[1], a, 0, 0);
    T.box(L / 2 - 20, 0, y - 0.9, y, L + 40, 8, CONCRETE, MUD); for (let d = 0; d < L; d += 17) for (const e of [-3.2, 3.2]) T.tube([[d, y - 0.8, e], [d, Math.max(-24, h(from[0] + dx * d / L, from[1] + dz * d / L)) - 1, e]], 0.5, [0.16, 0.13, 0.11], 5);
    for (const o of [-2.6, -1.6, -0.6]) T.tube([[-40, y + 0.9, o], [L - 10, y + 0.9, o]], 0.42, o < -2 ? [0.42, 0.39, 0.33] : o < -1 ? RUST : STEEL, 5); T.box(L, 0, y - 1.4, y, 22, 74, CONCRETE, MUD); for (const e of [-34, 34]) for (const f of [-8, 0, 8]) T.tube([[L + f, y - 1, e], [L + f, -26, e]], 0.9, [0.16, 0.13, 0.11], 6);
    for (const e of [-9, -3, 3, 9]) { T.box(L + 7, e, y, y + 11, 0.7, 0.7, YELLOW, STEELY).bar([L + 7, y + 11, e], [L + 15, y + 17, e], 0.4, YELLOW).bar([L + 15, y + 17, e], [L + 21, y + 8, e], 0.35, YELLOW); } T.box(L - 6, 16, y, y + 7, 7, 9, WHITE, 2.4, 74090, [0.4, 0.38, 0.34], 1); T.lattice(L - 6, -20, y, y + 24, 3, 2, STEEL, 0.15, 2);
    const c = Math.cos(a), s = Math.sin(a), P = (u, v) => [from[0] + u * c - v * s, from[1] + u * s + v * c]; for (let d = 0; d < L + 10; d += 48) { T.box(d, 3.7, y, y + 6, 0.2, 0.2, STEEL); const p = P(d, 3.7); kit.lamp(p[0], y + 6.3, p[1], WARM, { size: 0.9 }); } { const p = P(L - 6, -20); for (const up of [24, 21]) kit.lamp(p[0], y + up, p[1], COLD, { size: 1.8 }); }
    const ship = P(L + 30, j ? -8 : 6); tanker(kit, T, ship[0], ship[1], a + Math.PI / 2 + (j ? Math.PI : 0), j ? [0.06, 0.075, 0.10] : [0.16, 0.05, 0.035], 0.3 + 0.3 * j);
  });
  yield;
  // the tanks in two rows behind their walls, and the works beside them
  const r = dice(31), tanks = []; for (let k = 0; k < 14; k++) { const u = -13560 + (k % 5) * 82 + (k > 9 ? 40 : 0), v = 13500 + Math.floor(k / 5) * 86, R = k % 4 === 1 ? 24 : 31, H = 15 + 3 * (k % 2); if (Math.hypot(u + 13150, v - 13420) < 70) continue; tanks.push([u, v, R, H]); T.put(u, v, r() * 6).tank(0, 0, R, H, k % 6 === 4 ? [0.46, 0.36, 0.26] : WHITE, 32); T.shadow(u, v, 0.4, R * 1.6, R * 1.6, H); kit.lamp(u + R, h(u, v) + H + 2, v, WARM, { size: 0.8 }); kit.solid?.(u, v, R, h(u, v) + H); }
  for (let k = 0; k < 4; k++) T.put(-13400, 13457 + k * 86).box(0, 0, -1, 1.9, 420, 3, [0.44, 0.30, 0.19], MUD);
  T.put(-13120, 13760, 0.1).hall({ w: 58, d: 24, eaves: 9, rise: 3, wall: [0.44, 0.42, 0.36], roof: 3, tone: [0.40, 0.37, 0.31], windows: 13, ends: 3, seed: 0.3, kind: 0 }); T.put(-13060, 13690, 0.1).hall({ w: 36, d: 14, eaves: 6.4, rise: 0.6, wall: [0.56, 0.52, 0.44], tone: [0.36, 0.33, 0.28], seed: 0.52, kind: 0 }); T.put(-13180, 13850, 0.4).hall({ w: 44, d: 20, eaves: 8, rise: 2.6, wall: [0.36, 0.30, 0.24], roof: 3, tone: [0.33, 0.15, 0.09], windows: 9, ends: 3, seed: 0.71 });
  for (const [x, z, a, w, d, H] of [[-13120, 13760, 0.1, 58, 24, 10], [-13060, 13690, 0.1, 36, 14, 6], [-13180, 13850, 0.4, 44, 20, 9]]) T.shadow(x, z, a, w, d, H); for (let k = 0; k < 14; k++) { const x = -13010 + (k % 5) * 14, z = 13780 + Math.floor(k / 5) * 9; T.put(x, z, 0.1).box(0, 0, 0, 2.6, 12.2, 2.4, [[0.30, 0.10, 0.06], [0.10, 0.17, 0.22], [0.42, 0.36, 0.26]][k % 3], PANEL); if (k % 3 === 1) T.box(0, 0, 2.6, 5.2, 12.2, 2.4, [0.20, 0.23, 0.17], PANEL); }
  T.put(-13240, 13960).lattice(0, 0, 0, 34, 5, 2.4, [0.52, 0.12, 0.07], 0.2, 3).box(0, 0, 34, 37, 4, 4, WHITE, 14.3, 1); { const y = h(-13240, 13960); kit.lamp(-13240, y + 39, 13960, BLOOD, { size: 1.8, blink: 1 }); for (const [x, z] of [[-13120, 13738], [-13160, 13838], [-13060, 13674], [-13300, 13900], [-13620, 13780], [-13400, 13740], [-13000, 13760]]) { T.put(x, z).box(0, 0, -0.4, 11, 0.24, 0.24, STEEL); kit.lamp(x, h(x, z) + 11.4, z, WARM, { size: 1.3 }); } }
  // sheer walls of a quay between the roots of the jetties
  { const a = JETTIES[0].from, b = JETTIES[1].from, l = Math.hypot(b[0] - a[0], b[1] - a[1]); T.put((a[0] + b[0]) / 2 - 12, (a[1] + b[1]) / 2 + 10, Math.atan2(b[1] - a[1], b[0] - a[0]), 0, 0).box(0, 0, -9, 5.4, l + 90, 30, CONCRETE, MUD); }
  T.done('Kettle Point', 14000);
}
// a tanker, 196 m long, moored: hull by five stations, red below, deck with its pipes, the house aft
function tanker(kit, T, x, z, a, col, seed) {
  T.put(x, z, a, 0, 0); const R = [[-98, 0.62], [-88, 0.86], [-60, 1], [62, 1], [82, 0.72], [98, 0.05]], W = 15.5, D = 7.6, RED1 = [0.26, 0.05, 0.035]; T.solid(0, 0, 0);
  for (let i = 1; i < R.length; i++) { const p = R[i - 1], q = R[i], f = i === R.length - 1 ? 2.2 : 0, g = i === R.length - 2 ? f * 0.5 : 0; for (const s of [-1, 1]) { T.solid(0, 2, 0).face([[p[0], -3, s * p[1] * W], [q[0], -3, s * q[1] * W], [q[0], 0.9, s * q[1] * W], [p[0], 0.9, s * p[1] * W]], RED1, 0, [[p[0], 0], [q[0], 0], [q[0], 3], [p[0], 3]], 0, STEELY).face([[p[0], 0.9, s * p[1] * W], [q[0], 0.9, s * q[1] * W], [q[0] + f * 1.4, D + f + g, s * (q[1] * W + 0.3)], [p[0], D + g, s * p[1] * W]], col, 0, [[p[0], 0], [q[0], 0], [q[0], 8], [p[0], 8]], 0, STEELY); }
    T.solid(0, -9, 0).face([[p[0], D + g, -p[1] * W], [q[0] + f * 1.4, D + f + g, -q[1] * W], [q[0] + f * 1.4, D + f + g, q[1] * W], [p[0], D + g, p[1] * W]], [0.23, 0.085, 0.055], 0, [[p[0], 0], [q[0], 0], [q[0], 30], [p[0], 30]], 0, STEELY); }
  T.solid(0, 2, 0).face([[-98, -3, -9.6], [-98, -3, 9.6], [-98, D, 9.6], [-98, D, -9.6]], col, 0, [[0, 0], [19, 0], [19, 10], [0, 10]], 0, STEELY);
  for (const o of [-2.4, -0.8, 0.8, 2.4]) T.tube([[-62, D + 1.4, o], [70, D + 1.4, o]], 0.34, o < 0 ? RUST : [0.44, 0.42, 0.36], 5); for (let k = -50; k < 70; k += 20) T.box(k, 0, D, D + 1.1, 0.7, 26, [0.30, 0.13, 0.08], STEELY); for (const s of [-1, 1]) T.box(4, s * 11, D, D + 9, 0.8, 0.8, YELLOW, STEELY).bar([4, D + 9, s * 11], [22, D + 14, s * 11], 0.4, YELLOW); T.box(6, 0, D, D + 2.4, 6, 27, [0.30, 0.13, 0.08], STEELY);
  T.box(-80, 0, D, D + 5, 26, 27, WHITE, 2.4, 50260).box(-79, 0, D + 5, D + 16, 15, 24, WHITE, 2 + seed, 110150).box(-76, 0, D + 16, D + 18.8, 9, 30, [0.6, 0.58, 0.54], PLAIN).box(-71.4, 0, D + 16.9, D + 18.1, 0.3, 30.2, [0.02, 0.026, 0.03], 14.4, 1, null).box(-90, 0, D + 5, D + 21, 7, 8, col, STEELY).box(-90, 0, D + 21, D + 21.8, 7.2, 8.2, DARK).box(-76, 0, D + 18.8, D + 27, 0.6, 0.6, WHITE).box(80, 0, D + 2, D + 13, 0.5, 0.5, WHITE);
  const c = Math.cos(a), s = Math.sin(a), L = (u, v, y, col1, o) => kit.lamp(x + u * c - v * s, y, z + u * s + v * c, col1, o); L(-76, 0, D + 28, COLD, { size: 1.4 }); L(80, 0, D + 14, COLD, { size: 1.2 }); for (const v of [-13, 13]) { L(-68, v, D + 14, WARM, { size: 1.1 }); L(10, v, D + 5, WARM, { size: 1 }); } kit.solid?.(x, z, 26, D + 8); kit.solid?.(x - 76 * c, z - 76 * s, 16, D + 20);
}

// Fort Tamar: the square fort with its towers, lanes of mud houses that grew without a plan, the market, the palms round the pool, and the strip with three old aircraft beside it
export const TAMAR = { x: -11500, z: -9500, fort: [-11620, -9640], pool: [-11330, -9330], strip: [[-12050, -8960], [-10950, -8960]], market: [-11490, -9470] };
function* tamar(kit, T) {
  const h = kit.heightAt, r = dice(515), [fx, fz] = TAMAR.fort, [px, pz] = TAMAR.pool, [mx, mz] = TAMAR.market, W1 = [0.64, 0.375, 0.21], turn = 0.16;
  const tone = () => { const k = 1.05 + 0.5 * r(), w = r(); return [0.55 * k, (0.31 + 0.03 * w) * k, (0.172 + 0.045 * w) * k]; };
  // the fort: walls 9 m high with their walk and teeth, four round towers, a gate, rooms along the inside, a keep
  { const S = 46, y = h(fx, fz), H = 9; T.put(fx, fz, turn); for (const [u, v, w, d] of [[0, -S, 2 * S, 2.4], [0, S, 2 * S, 2.4], [-S, 0, 2.4, 2 * S], [S, 0, 2.4, 2 * S]]) { T.box(u, v, -1.5, H, w, d, W1, 12.3, 0); const n = Math.round(Math.max(w, d) / 3.2); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n - 0.5; T.box(u + (w > d ? t * w : Math.sign(u) * 0.8), v + (d > w ? t * d : Math.sign(v) * 0.8), H, H + 1.3, w > d ? 1.7 : 0.7, d > w ? 1.7 : 0.7, W1, 12.3, 0); } }
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { T.lathe(i * S, j * S, [[-1.5, 8], [H + 3.6, 6.5]], 18, W1, MUD).lathe(i * S, j * S, [[H + 3.5, 0.01], [H + 3.6, 6.5]].reverse(), 18, [0.40, 0.26, 0.16], MUD); for (let k = 0; k < 9; k++) { const t = k / 9 * TAU; T.box(i * S + Math.cos(t) * 6, j * S + Math.sin(t) * 6, H + 3.6, H + 5, 1.5, 1.5, W1, MUD); } } T.box(0, -S - 1.4, -1, H + 4, 13, 5, W1, 12.4, 0).solid(0, 0, 9).face([[-2.4, -1, -S - 4], [2.4, -1, -S - 4], [2.4, 5, -S - 4], [-2.4, 5, -S - 4]], [0.06, 0.038, 0.025], 0, [[0, 0], [4.8, 0], [4.8, 6], [0, 6]], 0, 9.4);
    const c = Math.cos(turn), s = Math.sin(turn), at = (u, v) => [fx + u * c - v * s, fz + u * s + v * c]; for (const [u, v, w, d, H1] of [[-34, 0, 16, 62, 5], [34, 6, 16, 50, 5], [0, 36, 48, 12, 5.4], [4, 6, 19, 19, 15]]) { const p = at(u, v); T.mud(p[0], p[1], turn, w, d, H1, tone(), 0.61 + 0.2 * r()); } T.shadow(fx, fz, turn, 96, 96, 9); kit.lamp(fx, y + 17.5, fz, WARM, { size: 1.2 }); { const p = at(0, -S - 6); kit.lamp(p[0], y + 6, p[1], WARM, { size: 1.1 }); } kit.solid?.(fx + 4, fz + 6, 12, y + 15); T.put(fx + 6, fz + 8).box(0, 0, 15, 26, 0.16, 0.16, [0.3, 0.28, 0.25]).solid(0, 24, 9).face([[0, 25.8, 0], [4.2, 25.5, 0.6], [4.2, 23.1, 0.6], [0, 23.4, 0]], [0.60, 0.22, 0.05], 0, [[0, 0], [4, 0], [4, 2], [0, 2]], 0, 11.3); }
  yield;
  // the houses: lanes that wander out from the market, and the ground between them filled, close as teeth at the middle, looser toward the edge, one yard against the next
  const homes = [], lanes = [], clear = (x, z, q) => Math.hypot(x - mx, z - mz) > 30 + q && Math.hypot(x - px, z - pz) > 66 + q && Math.max(Math.abs(x - fx), Math.abs(z - fz)) > 60 + q;
  for (let k = 0; k < 8; k++) { let a = k / 8 * TAU + 0.3 * r(), x = mx + Math.cos(a) * 28, z = mz + Math.sin(a) * 28; const lane = [[x, z]]; for (let i = 0; i < 20; i++) { a += (r() - 0.5) * 0.6; x += Math.cos(a) * 12; z += Math.sin(a) * 12; if (Math.max(Math.abs(x - fx), Math.abs(z - fz)) < 58 || Math.hypot(x - px, z - pz) < 60) break; lane.push([x, z]); } lanes.push(lane); if (lane.length > 2) T.at(0, 0, 0).road(lane, 1.1, [0.50, 0.32, 0.19], 0.2 + k * 0.07); }
  const byLane = (x, z) => { let d = 1e9, w = 0; for (const l of lanes) for (let i = 1; i < l.length; i++) { const [a, b] = l[i - 1], [c, e] = l[i], t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2))), q = Math.hypot(x - a - (c - a) * t, z - b - (e - b) * t); if (q < d) { d = q; w = Math.atan2(e - b, c - a); } } return [d, w]; };
  for (let j = -19; j <= 19; j++) for (let i = -19; i <= 19; i++) { const x = mx + i * 11.6 + (j & 1) * 5.8 + (r() - 0.5) * 4.4, z = mz + j * 10.6 + (r() - 0.5) * 4.0, R = Math.hypot(x - mx, (z - mz) * 1.12); if (R > 214 || r() > 1.04 - Math.pow(R / 214, 1.7)) continue; const w = 8.2 + 4.2 * r(), d = 7 + 3 * r(); if (!clear(x, z, 5)) continue; const [q, way] = byLane(x, z); if (q < d / 2 + 1.7) continue; homes.push([x, z, 0, (q < 24 ? way : 0.2) + (r() < 0.5 ? 0 : Math.PI) + (r() - 0.5) * 0.16, w, d]); }
  yield; for (let i = 0; i < homes.length; i++) { const [x, z, , a, w, d] = homes[i]; if (i % 16 === 15) yield; const col = tone(), high = r() < 0.27 ? 6 : 3.1 + 0.5 * r(); T.mud(x, z, a, w, d, high, col, 0.02 + r() * 0.96); if (high < 5 && r() < 0.35) T.mud(x + Math.cos(a) * w * 0.2, z + Math.sin(a) * w * 0.2, a, w * 0.5, d * 0.62, 5.6, tone(), 0.02 + r() * 0.96, { shade: false }); if (r() < 0.5) { const c = Math.cos(a), s = Math.sin(a), u = w / 2 + 3 + 3 * r(), D = d / 2 + 3; for (const [p, q, e, f] of [[u, 0, 0.35, 2 * D], [0, D, 2 * u, 0.35]]) { T.put(x + p * c - q * s, z + p * s + q * c, a).box(0, 0, -1, 1.7, e, f, col, 12.4, 0); } } if (i % 6 === 0) kit.lamp(x - Math.sin(-a) * -(d / 2 + 0.6) , h(x, z) + 3, z - Math.cos(a) * (d / 2 + 0.6), WARM, { size: 0.7 }); }
  yield;
  // the market: awnings on poles in rows, and carts and lorries by it
  const CLOTH = [[0.50, 0.12, 0.06], [0.52, 0.36, 0.10], [0.10, 0.20, 0.27], [0.56, 0.50, 0.40], [0.30, 0.30, 0.14], [0.44, 0.22, 0.09]]; for (let k = 0; k < 26; k++) { const u = (k % 7 - 3) * 7.6 + r() * 1.5, v = (Math.floor(k / 7) - 1.5) * 9 + r() * 1.5, w = 4.4 + 1.6 * r(), d = 3.4 + r(), col = CLOTH[Math.floor(r() * 6)]; T.put(mx + u, mz + v, 0.2 + (r() - 0.5) * 0.2).solid(0, -9, 0).face([[-w / 2, 2.3, -d / 2], [w / 2, 2.3, -d / 2], [w / 2, 3.1, d / 2], [-w / 2, 3.1, d / 2]], col, 0, [[0, 0], [w, 0], [w, d], [0, d]], 0, 11.3); for (const [e, f, y] of [[-1, -1, 2.3], [1, -1, 2.3], [1, 1, 3.1], [-1, 1, 3.1]]) T.box(e * w * 0.48, f * d * 0.48, -0.3, y, 0.09, 0.09, [0.20, 0.13, 0.08]); T.box(0, -d * 0.2, 0, 0.9, w * 0.8, 1, [0.25, 0.16, 0.10], 9.3); if (k % 5 === 0) kit.lamp(mx + u, h(mx + u, mz + v) + 2.2, mz + v, WARM, { size: 0.7 }); }
  for (let k = 0; k < 7; k++) lorry(T, kit, mx - 60 + k * 13 + 4 * r(), mz + 48 + 6 * r(), 0.3 + r() * 0.5, k);
  // the pool in its hollow, reeds and palms round it, gardens behind mud walls
  T.put(px, pz).solid(0, -9, 0); { const n = 22, q = Array.from({ length: n }, (_, k) => { const t = k / n * TAU, e = 1 + 0.12 * Math.sin(t * 3 + 1) + 0.07 * Math.sin(t * 5); return [Math.cos(t) * 34 * e, Math.sin(t) * 22 * e]; }); for (let k = 0; k < n; k++) { const a = q[k], b = q[(k + 1) % n]; T.solid(0, -9, 0).face([[0, 0.25, 0], [a[0], 0.25, a[1]], [b[0], 0.25, b[1]]], [0.015, 0.050, 0.045], 0, [[0, 0], [1, 0], [1, 1]], 1, 14.2).face([[a[0], 0.27, a[1]], [b[0], 0.27, b[1]], [b[0] * 1.12, 0.12, b[1] * 1.16], [a[0] * 1.12, 0.12, a[1] * 1.16]], [0.16, 0.115, 0.065], 0, [[0, 0], [4, 0], [4, 3], [0, 3]], 0, MUD); } }
  for (let k = 0; k < 84; k++) { if (k % 28 === 27) yield; const t = r() * TAU, q = 1.25 + 1.15 * r() * r(), x = px + Math.cos(t) * 36 * q, z = pz + Math.sin(t) * 26 * q; T.palm(x, z, 7 + 7 * r(), r()); } for (const [x, z] of [[fx - 20, fz + 70], [fx + 40, fz + 78], [mx + 44, mz - 30], [mx - 40, mz + 26], [mx + 10, mz + 40]]) for (let k = 0; k < 3; k++) T.palm(x + r() * 12, z + r() * 12, 8 + 5 * r(), r());
  for (let k = 0; k < 9; k++) { const u = px + 62 + (k % 3) * 27, v = pz - 34 + Math.floor(k / 3) * 25; T.put(u, v).solid(0, -9, 0).face([[-11, 0.2, -10], [11, 0.2, -10], [11, 0.2, 10], [-11, 0.2, 10]], [[0.050, 0.070, 0.027], [0.082, 0.086, 0.034], [0.070, 0.062, 0.034]][k % 3], 0, [[0, 0], [22, 0], [22, 20], [0, 20]], 0, 11.2); T.box(0, -11.5, -0.5, 1.1, 25, 0.4, W1, MUD).box(-12.3, 0, -0.5, 1.1, 0.4, 23, W1, MUD); }
  yield; T.done('Fort Tamar', 9000); yield;
  // the strip: rolled earth, oil drums for its edge, a hut, a wind sock, three old aircraft under nets. (Its own mesh: SANDS' own three are drawn in its place while they are flown)
  T = shapes(kit); const [[ax, az], [bx]] = TAMAR.strip; for (let x = ax; x <= bx; x += 100) for (const s of [-19, 19]) { T.put(x, az + s).lathe(0, 0, [[0, 0.42], [1.1, 0.42], [1.15, 0.01]], 7, x % 200 ? [0.6, 0.58, 0.5] : RED); kit.lamp(x, h(x, az) + 1.4, az + s, WARM, { size: 0.55 }); }
  T.mud(-11700, -9045, 0, 12, 7, 3.6, tone(), 0.4).mud(-11660, -9047, 0, 24, 11, 5, tone(), 0.75); T.put(-11620, -9010).box(0, 0, -0.5, 8, 0.14, 0.14, WHITE).tube([[0, 7.8, 0], [2.6, 7.2, 0.9]], 0.36, [0.62, 0.20, 0.05], 6, 11.3); for (let k = 0; k < 3; k++) oldBird(T, -11730 + k * 34, -9000 + (k % 2) * 4, 1.9 + 0.12 * k, k); lorry(T, kit, -11690, -9022, 0.4, 0, true); T.done('the strip at Tamar', 7000);
}
// an old aircraft at rest: two propellers, a glass nose, sand-coloured paint gone thin, its tail in Tamarisk's orange; sitting on its tail wheel
function oldBird(T, x, z, a, k) {
  const P = [[0.40, 0.31, 0.20], [0.34, 0.29, 0.20], [0.44, 0.35, 0.24]][k % 3], D = P.map(v => v * 0.72), G = [0.03, 0.035, 0.04], up = u => 2.2 + 0.105 * u; T.put(x, z, a);
  const B = [[-8.4, 0.25], [-6.5, 0.6], [-2.5, 0.98], [2.5, 1.08], [5.2, 0.95], [6.8, 0.55], [7.3, 0.12]];
  for (let i = 1; i < B.length; i++) { const p = B[i - 1], q = B[i]; T.tube([[p[0], up(p[0]), 0], [q[0], up(q[0]), 0]], (p[1] + q[1]) / 2, i === B.length - 1 ? G : P, 10); }
  const slab = (pts, t, col) => { const lo = pts.map(p => [p[0], p[1] - t, p[2]]); T.solid(pts[0][0], pts[0][1] - 9, pts[0][2]).face(pts, col, 0, pts.map(p => [p[0], p[2]]), 0, STEELY); T.solid(pts[0][0], pts[0][1] + 9, pts[0][2]).face(lo, D, 0, pts.map(p => [p[0], p[2]]), 0, STEELY); T.solid((pts[0][0] + pts[3][0]) / 2, pts[0][1], (pts[0][2] + pts[1][2]) / 2).face([pts[0], pts[1], lo[1], lo[0]], P, 0, [[0, 0], [1, 0], [1, 1], [0, 1]], 0, STEELY).face([pts[3], pts[2], lo[2], lo[3]], D, 0, [[0, 0], [1, 0], [1, 1], [0, 1]], 0, STEELY); };
  for (const s of [-1, 1]) { slab([[2.6, up(1.4) - 0.5, 0], [1.5, up(1) + 0.15, s * 10.6], [-0.2, up(0) + 0.1, s * 10.6], [-1.3, up(0) - 0.55, 0]], 0.26, P); slab([[-6.4, up(-6.4) + 0.5, 0], [-7.0, up(-6.6) + 0.55, s * 3.9], [-8.1, up(-7.4) + 0.5, s * 3.9], [-8.4, up(-8) + 0.45, 0]], 0.12, P);
    T.tube([[4.3, up(4.2) - 0.35, s * 3.3], [-1.6, up(-1) - 0.25, s * 3.3]], 0.62, D, 9); T.box(4.36, s * 3.3, up(4.2) - 2.1, up(4.2) + 1.4, 0.05, 0.2, DARK).box(1.4, s * 3.3, 0.1, 1.15, 1.0, 0.3, [0.02, 0.02, 0.02]).box(1.5, s * 3.3, 0.7, up(1) - 0.6, 0.16, 0.16, STEEL); }
  T.solid(-7.6, 9, 9).face([[-6.0, up(-6) + 0.5, 0], [-7.4, up(-7) + 3.1, 0], [-8.6, up(-8) + 3.1, 0], [-8.7, up(-8.4) + 0.3, 0]], [0.55, 0.20, 0.05], 0, [[0, 0], [1, 2], [2, 2], [3, 0]], 0, STEELY); T.box(2.6, 0, up(2.6) + 0.7, up(2.6) + 1.5, 2.6, 1.0, G, 14.3, 1, P, PLAIN).box(-7.9, 0, 0, up(-7.9), 0.25, 0.25, DARK); T.shadow(x, z, a, 13, 1.7, 2.6); T.shadow(x, z, a + Math.PI / 2, 19, 1.8, 2.2);
}
function lorry(T, kit, x, z, a, k, tank = false) { T.put(x, z, a).box(0.4, 0, 0.7, 1.3, 7.6, 2.2, DARK, STEELY).box(3.4, 0, 1.0, 2.9, 1.9, 2.3, [[0.34, 0.28, 0.17], [0.16, 0.20, 0.13], [0.42, 0.16, 0.07]][k % 3], STEELY).box(3.7, 0, 2.0, 2.7, 1.5, 2.34, [0.03, 0.035, 0.04], 14.3, 1, null); if (tank) T.tube([[-3.2, 2.3, 0], [2.2, 2.3, 0]], 1.05, WHITE, 9); else T.box(-0.8, 0, 1.3, 3.0, 5.6, 2.3, [0.30, 0.26, 0.17], 11.3); for (const u of [-2.4, -1.2, 3.2]) for (const v of [-1.05, 1.05]) T.box(u, v, 0, 1.0, 1.0, 0.36, [0.02, 0.02, 0.02]); return T; }

// The Charter's field on the salt: the runway itself is drawn on the ground (desert.js, its own words); here its sheds, its tower, its fuel, its quarters, all straight and all alike
function* field(kit, T) {
  const y = 40, GREY = [0.40, 0.41, 0.40], G2 = [0.30, 0.32, 0.325];
  FIELD.hangars.forEach(([x, z], i) => { T.put(x, z, 0, 0, y); const P = [[-31, 0], [-31, 9], [-22, 14], [-9, 16.5], [9, 16.5], [22, 14], [31, 9], [31, 0]]; for (let k = 0; k < 7; k++) { const a = P[k], b = P[k + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); T.solid(0, 6, 0).face([[a[0], a[1], -23], [b[0], b[1], -23], [b[0], b[1], 23], [a[0], a[1], 23]], k === 0 || k === 6 ? GREY : G2, 0, [[0, 0], [0, l], [46, l], [46, 0]], 0, 15.2 + i * 0.1); } for (const s of [-1, 1]) for (let k = 1; k < 7; k++) T.solid(0, 6, 0).face([[-31, 0, s * 23], [P[k][0], P[k][1], s * 23], [P[k + 1][0], P[k + 1][1], s * 23]], s > 0 && k > 0 ? [0.035, 0.036, 0.04] : GREY, s > 0 ? 0.6 : 0, [[0, 0], [P[k][0] + 31, P[k][1]], [P[k + 1][0] + 31, P[k + 1][1]]], 0, s > 0 ? 1 : 15.3);
    T.box(-27, 24, 0, 12, 8, 1, GREY, PANEL).box(27, 24, 0, 12, 8, 1, GREY, PANEL).box(0, 23.4, 12.4, 14.6, 40, 0.6, i % 2 ? [0.42, 0.07, 0.04] : [0.42, 0.07, 0.04], STEELY); T.shadow(x, z, 0, 62, 46, 15); kit.lamp(x - 20, y + 13, z + 25, COLD, { size: 1.5 }); kit.lamp(x + 20, y + 13, z + 25, COLD, { size: 1.5 }); kit.solid?.(x, z, 30, y + 15); });
  yield;
  // the tower, the quarters in ranks, the fuel, the radar on its mast
  T.put(11000, 3270, 0, 0, y).box(0, -90, 0, 24, 9, 9, GREY, 2.3, 230090).box(0, -90, 24, 25, 15, 15, G2, PLAIN).box(0, -90, 25, 28.4, 13, 13, [0.02, 0.03, 0.034], 14.6, 1).box(0, -90, 28.4, 29.3, 15, 15, WHITE, PLAIN).box(0, -90, 29.3, 38, 0.3, 0.3, STEEL).box(-18, -86, 0, 7, 27, 15, GREY, 2.5, 70270); T.shadow(11000, 3180, 0, 9, 9, 28); kit.lamp(11000, y + 38.5, 3180, BLOOD, { size: 1.8, blink: 1 });
  for (let k = 0; k < 16; k++) { const x = 9560 + (k % 8) * 42, z = 3010 + Math.floor(k / 8) * 26; T.put(x, z, 0, 0, y).box(0, 0, 0, 3.4, 30, 9, [0.44, 0.42, 0.36], 2 + (k * 0.061) % 1, 30300, [0.52, 0.50, 0.44], 15.3); T.shadow(x, z, 0, 30, 9, 3.4); }
  for (let k = 0; k < 8; k++) { const x = 12180 + (k % 4) * 46, z = 3010 + Math.floor(k / 4) * 48; T.put(x, z, k, 0, y).tank(0, 0, 15, 11, WHITE, 24); T.shadow(x, z, 0.4, 24, 24, 11); if (k % 2) kit.lamp(x, y + 14, z + 15, WARM); } for (const [u, v, w, d] of [[12249, 2984, 200, 2], [12249, 3084, 200, 2], [12150, 3034, 2, 100], [12350, 3034, 2, 100]]) T.put(u, v, 0, 0, y).box(0, 0, -0.5, 1.6, w, d, CONCRETE, MUD);
  yield; T.put(11700, 3040, 0, 0, y).lattice(0, 0, 0, 22, 6, 4, [0.52, 0.12, 0.07], 0.2, 2).box(0, 0, 22, 23, 6, 6, GREY).box(0, 0, 24, 28, 13, 1, [0.36, 0.36, 0.34], STEELY).box(0, 0, 23, 24, 1, 1, STEEL); kit.lamp(11700, y + 29, 3040, BLOOD, { blink: 1 }); for (let k = 0; k < 10; k++) lorry(T, kit, 11180 + k * 9, 3215, 1.57, 1, k % 3 === 0);
  for (let k = 0; k < 12; k++) { const x = 9330 + k * 305, z = 3262; T.put(x, z, 0, 0, y).box(0, 0, 0, 15, 0.3, 0.3, STEEL).box(0, 0.4, 14.6, 15.2, 3, 0.7, WHITE); kit.lamp(x, y + 15, z + 1, COLD, { size: 1.4 }); }
  // the runway's lamps; a fence round it all
  for (let x = 9000; x <= 13000; x += 100) for (const s of [-33, 33]) kit.lamp(x, y + 0.7, 3700 + s, [1, 0.86, 0.6], { size: 0.7 }); for (const x of [8985, 13015]) for (let k = -30; k <= 30; k += 10) kit.lamp(x, y + 0.7, 3700 + k, x < 10000 ? [0.3, 1, 0.4] : BLOOD, { size: 0.8 });
  for (const [a, b, c, d] of [[9280, 2940, 12500, 2940], [9280, 2940, 9280, 3330], [12500, 2940, 12500, 3330]]) { const l = Math.hypot(c - a, d - b), n = Math.round(l / 60); for (let k = 0; k < n; k++) T.put(a + (c - a) * (k + 0.5) / n, b + (d - b) * (k + 0.5) / n, Math.atan2(d - b, c - a), 0, y).solid(0, 1, 9).face([[-30, 0, 0], [30, 0, 0], [30, 2.6, 0], [-30, 2.6, 0]], [0.20, 0.19, 0.17], 0, [[0, 0], [60, 0], [60, 2.6], [0, 2.6]], 26, STEELY); }
  T.done('the field on the salt', 12000);
}

function station(kit, T) {
  const h = kit.heightAt, { x, z } = DOME, y = h(-2000, -9500); T.put(x, z, 0.3, 0, y).box(0, 0, -6, 7, 22, 22, CONCRETE, 2.4, 70220);
  { const R = 13.5, c = 14; T.lathe(0, 0, [-0.55, -0.2, 0.15, 0.5, 0.85, 1.2, 1.5708].map(e => [c + R * Math.sin(e), Math.max(0.01, R * Math.cos(e))]), 20, [0.72, 0.71, 0.67], STEELY); } T.shadow(x, z, 0.3, 22, 22, 24);
  T.put(-2046, -9470, 0.3, 0, y).box(0, 0, -5, 4, 26, 9, [0.44, 0.40, 0.32], 2.6, 40260).box(-20, 6, -5, 3, 9, 6, RUST, PANEL); for (const [u, v, H] of [[-2030, -9524, 58], [-2060, -9500, 44], [-2010, -9462, 36]]) { T.put(u, v, 0.2, 0, Math.min(y, h(u, v))).lattice(0, 0, -3, H, 3, 1.4, [0.52, 0.12, 0.07], 0.14, 3); for (let k = 0; k < 3; k++) { const t = k / 3 * TAU; T.wire([0, H * 0.85, 0], [Math.cos(t) * H * 0.55, h(u + Math.cos(t) * H * 0.55, v + Math.sin(t) * H * 0.55) - y - 0.5, Math.sin(t) * H * 0.55]); } for (const [k, a] of [[0.9, 0.3], [0.78, 2.4], [0.7, 4.4]]) T.lathe(Math.cos(a) * 1.6, Math.sin(a) * 1.6, [[H * k, 0.2], [H * k + 0.4, 1.7], [H * k + 1.6, 1.9]], 9, WHITE, STEELY); kit.lamp(u, y + H + 1, v, BLOOD, { size: 1.6, blink: 1, phase: u % 1 }); }
  T.put(-1990, -9478, 0, 0, y).box(0, 0, -6, 0.1, 60, 40, [0.36, 0.30, 0.24], MUD); kit.lamp(-2046, y + 5, -9470, WARM); kit.solid?.(x, z, 14, y + 27);
  { const q = []; for (let k = 0; k <= 26; k++) { const t = k / 26, a = 1.3 + Math.sin(t * 11) * 0.42 * (1 - t * 0.3), R = 60 + t * 2700; q.push([-2000 + Math.cos(a) * R * -0.62, -9500 - Math.sin(a) * R]); } const s = []; for (let i = 1; i < q.length; i++) for (let j = 0; j < 4; j++) s.push([q[i - 1][0] + (q[i][0] - q[i - 1][0]) * j / 4, q[i - 1][1] + (q[i][1] - q[i - 1][1]) * j / 4]); T.at(0, 0, 0).road(s, 2.6, [0.40, 0.27, 0.17]); }
  T.done('Cairn Ridge', 14000);
}

// The river: a thread of green water in the canyon's floor, damp ground and growth on both its banks; it is lost in the gravel two kilometres below the mouth
function river(kit, T) {
  const on = (s, o = 0) => { let i = 1; while (i < LINE.length - 1 && LINE[i][3] < s) i++; const a = LINE[i - 1], b = LINE[i], t = (s - a[3]) / (b[3] - a[3]), l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = meander(Math.max(0, s)) + o; return [a[0] + (b[0] - a[0]) * t + (b[1] - a[1]) / l * m, a[1] + (b[1] - a[1]) * t - (b[0] - a[0]) / l * m]; };
  
  let was = null; T.at(0, 0, 0); for (let s = 40; s < LONG - 500; s += 26) { const wide = 9.5 + 4 * Math.sin(s / 230) + 3.5 * Math.sin(s / 71) + 1.5 * Math.sin(s / 31 + 2), y = floorOf(s) + 1.05, now = [-wide - Math.max(0.5, 3 + 7 * Math.sin(s / 47) + 5 * Math.sin(s / 113)), -wide, wide, wide + Math.max(0.5, 3 + 6 * Math.sin(s / 39 + 1) + 6 * Math.sin(s / 141 + 2))].map((o, k) => { const q = on(s, o); return [q[0], k % 3 ? y : y - 0.35, q[1]]; }); if (was) for (const [j, col, c, w] of [[0, [0.205, 0.108, 0.052], 0, 23.3], [1, [0.028, 0.050, 0.030], 1, 22.4], [2, [0.205, 0.108, 0.052], 0, 23.7]]) T.solid(now[1][0], -99, now[1][2]).face([was[j], was[j + 1], now[j + 1], now[j]], col, 0, [[s - 26, 1.5], [s - 26, 9], [s, 9], [s, 1.5]], c, w); was = now; }
  T.done('the river', 9000, kit.moving); const q = kit.list.at(-1); q.r = 12500;
}
// The flames on the oil field's flares: a sheet of fire a flare, turned to the eye, leaning with the wind; the ground's shader knows of their light (desert.js)
function flames(kit) {
  const THREE = kit.THREE, g = new THREE.InstancedBufferGeometry(), at = []; for (const f of FLARES) at.push(kit.X(f.x), kit.heightAt(f.x, f.z) + f.high - 1, kit.Z(f.z), f.high * 0.45);
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0]), 3)); g.setIndex([0, 1, 2, 2, 1, 3]); g.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(at), 4)); g.instanceCount = FLARES.length;
  const m = new THREE.Mesh(g, kit.use(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { uTime: kit.uniforms.uTime, uNoise: kit.uniforms.uNoise, uHazeB: kit.uniforms.uHazeB },
    vertexShader: `attribute vec4 aAt; uniform float uTime; varying vec3 vAt; varying float vFar;
void main() { vec2 c = aAt.xz + floor((cameraPosition.xz - aAt.xz) / 65536.0 + 0.5) * 65536.0; vec3 d = vec3(c.x - cameraPosition.x, 0.0, c.y - cameraPosition.z); vec3 r = normalize(vec3(-d.z, 0.0, d.x)); vFar = length(d); vAt = vec3(position.xy, aAt.w);
  float t = position.y; vec3 p = vec3(c.x, aAt.y, c.y) + r * position.x * aAt.w * 0.42 + vec3(0.927, 0.0, 0.375) * (t * t * aAt.w * (0.55 + 0.12 * sin(uTime * 1.7 + aAt.x))) + vec3(0.0, t * aAt.w, 0.0); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `precision highp float; uniform sampler2D uNoise; uniform float uTime, uHazeB; varying vec3 vAt; varying float vFar;
void main() { float y = vAt.y, k = vAt.z; vec2 q = vec2(vAt.x * 0.21 + k, y * 0.34 - uTime * 0.62); float n = textureLod(uNoise, q, 2.0).r * 0.62 + textureLod(uNoise, q * vec2(2.7, 2.2) + vec2(0.3, -uTime * 0.5), 2.0).g * 0.38;
  float wide = mix(0.16, 0.62, smoothstep(0.0, 0.45, y)) * (1.0 - smoothstep(0.45, 1.05, y) * 0.75), x = abs(vAt.x + (n - 0.5) * 1.3 * y) / wide, f = smoothstep(1.0, 0.15, x + (n - 0.42) * 2.6 * smoothstep(0.1, 1.0, y)) * smoothstep(1.0, 0.55, y + 0.5 * (n - 0.5)) * smoothstep(0.0, 0.05, y);
  vec3 c = mix(vec3(1.0, 0.20, 0.025), vec3(1.0, 0.66, 0.22), smoothstep(0.25, 0.95, f)); float left = exp(-uHazeB * vFar); gl_FragColor = vec4(c * f * 5.5 * left, f * 0.75); }` }))); m.name = 'flames'; m.frustumCulled = false; m.renderOrder = 40;
  kit.add(m, { see: 16000, x: -2970, z: 12550, r: 900 }); for (const f of FLARES) kit.lamp(f.x + 8, kit.heightAt(f.x, f.z) + f.high + 15, f.z + 4, [1, 0.42, 0.10], { size: 5 });
}

export const PARTS = { ninewells, moving, lines, harbour, tamar, field, station, arch: buildArch, river, flames };
export function* build(kit) {
  if (kit.land.u) kit.scenery = { ...kit.scenery, dust: new Dust(kit, kit.land.A.uniforms?.uBlown) };      // (game.scenery.dust while the country is up) yield;
  for (const f of Object.values(PARTS)) { const it = f(kit, f === buildArch || f === flames ? null : shapes(kit)); if (it?.next) yield* it; yield; }
}
