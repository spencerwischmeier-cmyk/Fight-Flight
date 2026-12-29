// What people have left lying about in the Cinnabar, where the missions fly low: farms round Fort Tamar, tents, pens of thorn, the poles along the ridge road, the old way through the Long Dunes with its posts and its wrecks,
// an inn that the sand has half taken, the salt works on the lake's west shore, a camp at the foot of the Organ. Nothing here is of use to a mission, nothing stands on a road, nothing is new, straight or clean.
// Metres from the country's middle; one mesh a place, seen from a few kilometres (desert-kit.js: what they are put together from).
import { dice, RUST, STEEL, DUSTY, DARK, CONCRETE, STEELY, PLAIN, PANEL, MUD } from './desert-kit.js';
import { ROADS, PILLARS, WORKS } from './desert-shape.js';
const TAU = Math.PI * 2, WARM = [1, 0.66, 0.30], WALL = [0.335, 0.198, 0.118], WOOD = [0.16, 0.115, 0.075], HAIR = [0.050, 0.038, 0.031], CANVAS = [0.40, 0.33, 0.235], SANDY = [0.42, 0.235, 0.125];

// a long low tent of goats' hair: three poles, the cloth hanging between them, one side propped open
function tent(T, x, z, a, long, wide, col, r) {
  const n = 4, H = 2.2 + 0.5 * r(), ridge = [], lee = [], open = []; T.put(x, z, a);
  for (let i = 0; i <= n; i++) { const u = (i / n - 0.5) * long, pole = i & 1, end = i === 0 || i === n; ridge.push([u, end ? H * 0.62 : pole ? H + 0.35 : H - 0.15, 0.1 * wide * (r() - 0.5)]); lee.push([u * (end ? 1.06 : 1), 0.12, -wide * (0.52 + 0.05 * r())]); open.push([u * (end ? 1.04 : 1), end ? 0.7 : 1.35 + 0.25 * r(), wide * (0.46 + 0.05 * r())]); }
  for (let i = 0; i < n; i++) { const l = long / n, k = i % 3 === 1 ? 1.9 : i & 1 ? 1.25 : 1, c = [col[0] * k, col[1] * k, col[2] * k]; for (const E of [lee, open]) T.solid(0, -9, 0).face([ridge[i], ridge[i + 1], E[i + 1], E[i]], c, 0, [[i * l, 0], [i * l + l, 0], [i * l + l, wide / 2], [i * l, wide / 2]], 0, 11.3); T.solid(0, 0.5, -9).face([[open[i][0], 0, wide * 0.30], [open[i + 1][0], 0, wide * 0.30], open[i + 1], open[i]], [0.018, 0.014, 0.012], 0, [[0, 0], [l, 0], [l, 1], [0, 1]], 0, PLAIN); }
  for (const e of [0, 2, 4]) { T.bar(lee[e], [lee[e][0] * 1.1, 0, -wide * 0.95], 0.05, WOOD); T.bar(open[e], [open[e][0] * 1.1, 0, wide * 1.0], 0.05, WOOD); }
  T.shadow(x, z, a, long, wide, H);
}
// a pen: thorn bushes dragged into a ring, thick and thin, with a gap to go in by
function pen(T, x, z, R, r) {
  const n = 15, gap = Math.floor(r() * n), q = r() * TAU, wide = 0.75 + 0.3 * r();
  for (let k = 0; k < n; k++) { if (k === gap) continue; const t = k / n * TAU, e = R * (0.92 + 0.18 * r()), u = Math.cos(t) * e, v = Math.sin(t) * e * wide, c = Math.cos(q), s = Math.sin(q), g = 0.7 + 0.5 * r(); T.put(x + u * c - v * s, z + u * s + v * c, q + t + Math.PI / 2 + 0.4 * (r() - 0.5)).box(0, 0, -0.4, 0.8 + 0.7 * r(), R * TAU / n * 1.12, 1.1 + 0.9 * r(), [0.115 * g, 0.080 * g, 0.050 * g], MUD); }
}
// a wall that nobody has mended: lengths of it, each as high as it still stands, and the gaps where it does not. `drift`: from which end the sand has come (0 none)
function wall(T, h, a, b, high, r, col = WALL, thick = 0.7, whole = 0.8) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 3.4)), w = Math.atan2(b[1] - a[1], b[0] - a[0]); let was = 0.5 + 0.5 * r();
  for (let k = 0; k < n; k++) { was = Math.max(0.05, Math.min(1, was + 0.7 * (r() - 0.5))); if (r() > whole) continue; const t = (k + 0.5) / n, g = 0.82 + 0.3 * r(); T.put(a[0] + (b[0] - a[0]) * t + 0.3 * (r() - 0.5), a[1] + (b[1] - a[1]) * t + 0.3 * (r() - 0.5), w + 0.05 * (r() - 0.5)).box(0, 0, -1, high * was, l / n + 0.25, thick, [col[0] * g, col[1] * g, col[2] * g], MUD); }
}
// a drift that lies against something: a low back of sand, steep on one side
function drift(T, x, z, a, long, wide, high) {
  T.put(x, z, a); const n = 8, top = [], out = [], back = []; for (let i = 0; i <= n; i++) { const t = i / n * 2 - 1, e = Math.sqrt(Math.max(0, 1 - t * t)); top.push([t * long / 2, high * e * (0.8 + 0.2 * Math.sin(i * 2.1)), wide * 0.10 * e]); out.push([t * long / 2, -0.25, -wide * 0.62 * e]); back.push([t * long / 2, -0.25, wide * 0.34 * e]); }
  for (let i = 0; i < n; i++) for (const E of [out, back]) T.solid(0, -20, 0).face([top[i], top[i + 1], E[i + 1], E[i]], SANDY, 0, [[i, 0], [i + 1, 0], [i + 1, 4], [i, 4]], 0, MUD);
}
// a lorry that did not get there: burnt or stripped, sunk to its axles, its doors gone
function wreck(T, x, z, a, r) {
  const k = 0.6 + 0.6 * r(), C = [0.150 * k, 0.074 * k, 0.044 * k], S = [0.050, 0.040, 0.034], up = -0.35 - 0.6 * r(); T.put(x, z, a, up); T.box(0.2, 0, 0.7, 1.15, 7.4, 2.0, S, STEELY).box(3.3, 0, 1.0, 2.7, 1.9, 2.2, C, STEELY).box(3.6, 0, 1.95, 2.62, 1.4, 2.24, S, PLAIN).box(4.7, 0, 0.8, 1.7, 1.1, 1.9, C, STEELY);
  for (const s of [-1, 1]) T.box(-1.2, s * 1.1, 1.1, 1.9 + 0.5 * r(), 4.6, 0.1, C, STEELY); for (let i = 0; i < 4; i++) T.bar([-3.2 + i * 1.4, 1.1, -1.1], [-3.2 + i * 1.4, 2.9 - 0.8 * r(), -1.0], 0.06, S); for (const [e, f] of [[3.4, 1.05], [-1.6, 1.05], [3.4, -1.05], [-2.8, -1.05]]) if (r() < 0.6) T.box(e, f, 0.1, 0.95, 0.95, 0.3, DARK, PLAIN);
  T.shadow(x, z, a, 8.4, 2.4, 2.2);
}
// a line of poles, each leaning its own way, with a wire that hangs from one to the next as long as there is a next
function poles(T, h, pts, step, r, high = 8.5) {
  let long = 0, next = 20, was = null; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l;
    while (next < long + l) { const t = next - long, x = a[0] + dx * t - dz * 11, z = a[1] + dz * t + dx * 11, y = h(x, z), u = high * 0.13 * (r() - 0.5), v = high * 0.13 * (r() - 0.5), fell = r() < 0.07; next += step * (0.94 + 0.12 * r()); T.at(0, 0, 0);
      if (fell) { T.bar([x, y + 0.2, z], [x + dx * 6 - dz * 4, h(x + dx * 6, z + dz * 6) + 0.3, z + dz * 6 + dx * 4], 0.15, WOOD); was = null; continue; } const top = [x + u, y + high, z + v]; T.bar([x, y - 0.6, z], top, 0.15, WOOD).bar([top[0] - dz * 1.1, top[1] - 0.5, top[2] + dx * 1.1], [top[0] + dz * 1.1, top[1] - 0.5, top[2] - dx * 1.1], 0.09, WOOD);
      if (was) for (const o of [-1, 1]) { const m = [(was[0] + top[0]) / 2, (was[1] + top[1]) / 2 - 1.5, (was[2] + top[2]) / 2]; T.wire([was[0] - dz * o, was[1] - 0.5, was[2] + dx * o], [m[0] - dz * o, m[1], m[2] + dx * o]).wire([m[0] - dz * o, m[1], m[2] + dx * o], [top[0] - dz * o, top[1] - 0.5, top[2] + dx * o]); } was = top; }
    long += l; }
}
// a farm: two or three rooms, a yard behind a wall, a pen, a stack of straw, one or two trees that somebody waters
function farm(T, kit, x, z, a, r, palms) {
  const h = kit.heightAt, c = Math.cos(a), s = Math.sin(a), at = (u, v) => [x + u * c - v * s, z + u * s + v * c], tone = () => { const k = 0.72 + 0.46 * r(); return [0.375 * k, 0.222 * k, 0.132 * k]; }, W = 13 + 7 * r(), D = 10 + 6 * r();
  for (const [u, v, w, d, H] of [[-W * 0.5, -D + 4, 9 + 5 * r(), 6.5, 3.4 + 2.2 * (r() < 0.3)], [W * 0.55, -D + 5, 6 + 2 * r(), 8, 3.2]].slice(0, r() < 0.75 ? 2 : 1)) { const p = at(u, v); T.mud(p[0], p[1], a + 0.06 * (r() - 0.5), w, d, H, tone(), 0.02 + 0.96 * r()); }
  const P = [[-W, -D], [W, -D], [W, D], [-W, D]].map(([u, v]) => at(u + 2 * (r() - 0.5), v + 2 * (r() - 0.5))); for (let k = 0; k < 4; k++) wall(T, h, P[k], P[(k + 1) % 4], 1.9, r, tone(), 0.5, k === 2 ? 0.7 : 0.95);
  { const p = at(W + 13 + 6 * r(), 4 * (r() - 0.5)); pen(T, p[0], p[1], 7 + 4 * r(), r); } { const p = at(-W - 7, 5); T.put(p[0], p[1], a).box(0, 0, 0, 2.1, 5, 3, [0.36, 0.265, 0.130], MUD).box(1, 0.4, 2, 3.0, 2.6, 2.2, [0.33, 0.24, 0.120], MUD); T.shadow(p[0], p[1], a, 5, 3, 2.6); }
  if (palms) for (let k = 0, n = 1 + Math.floor(4 * r()); k < n; k++) { const p = at((r() - 0.5) * 2.6 * W, (r() - 0.5) * 3 * D); palms.push([p[0], p[1], 6 + 6 * r(), r()]); } if (r() < 0.7) { const p = at(0, 0); kit.lamp(p[0], h(p[0], p[1]) + 2.8, p[1], WARM, { size: 0.6 }); }
}

// ---- round Fort Tamar: farms between the plots and beyond them, tents of those who come for the market, walls of houses that are no longer lived in, the poles of the ridge road
function* tamarsFarms(kit, T) {
  const h = kit.heightAt, r = dice(6021), X = -11460, Z = -9430, palms = kit.palms ??= [], all = [], lean = (x, z) => Math.hypot(h(x + 14, z) - h(x - 14, z), h(x, z + 14) - h(x, z - 14)) / 28;
  for (let k = 0; k < 400 && all.length < 13; k++) { const t = r() * TAU, q = 400 + 900 * r(), x = X + Math.cos(t) * q, z = Z + Math.sin(t) * q; if (Math.abs(z + 8960) < 120 && Math.abs(x + 11500) < 760 || lean(x, z) > 0.07 || all.some(p => Math.hypot(p[0] - x, p[1] - z) < 210)) continue; all.push([x, z]); }
  for (let k = 0; k < all.length; k++) { const [x, z] = all[k]; yield;
    if (k % 4 === 3) { const a = r() * TAU, n = 3 + Math.floor(3 * r()); for (let i = 0; i < n; i++) tent(T, x + (i - n / 2) * 15 + 5 * r(), z + 13 * (r() - 0.5) + (i & 1) * 9, a + 0.5 * (r() - 0.5), 9 + 5 * r(), 5 + 1.4 * r(), i % 4 === 2 ? CANVAS : HAIR, r); pen(T, x + 26, z + 24, 8 + 3 * r(), r); }
    else if (k % 4 === 2) { const a = r() * TAU, c = Math.cos(a), s = Math.sin(a), at = (u, v) => [x + u * c - v * s, z + u * s + v * c]; for (const [u, v, w, d] of [[0, 0, 11, 9], [12, 3, 9, 12], [-3, 13, 14, 8]]) { const P = [at(u - w / 2, v - d / 2), at(u + w / 2, v - d / 2), at(u + w / 2, v + d / 2), at(u - w / 2, v + d / 2)]; for (let i = 0; i < 4; i++) wall(T, h, P[i], P[(i + 1) % 4], 3.2, r, WALL, 0.6, 0.72); T.shadow(...at(u, v), a, w, d, 1.6); } drift(T, ...at(4, -9), a, 26, 11, 1.5); }
    else farm(T, kit, x, z, r() * TAU, r, palms);
    T.at(0, 0, 0).road([[x, z], [X + (x - X) * 0.75 + 34 * (r() - 0.5), Z + (z - Z) * 0.75 + 34 * (r() - 0.5)], [X + (x - X) * 0.5 + 30 * (r() - 0.5), Z + (z - Z) * 0.5 + 30 * (r() - 0.5)], [X + (x - X) * 230 / Math.hypot(x - X, z - Z), Z + (z - Z) * 230 / Math.hypot(x - X, z - Z)]], 1.1, [0.43, 0.275, 0.165], r()); }
  // (date palms by the plots, in twos and fives, where there is a well)
  yield; for (let k = 0; k < 17; k++) { const t = r() * TAU, q = 310 + 760 * r() * r(), x = X + Math.cos(t) * q, z = Z + Math.sin(t) * q, n = 2 + Math.floor(5 * r()); if (Math.abs(z + 8960) < 70 && Math.abs(x + 11500) < 700) continue; for (let i = 0; i < n; i++) palms.push([x + 26 * (r() - 0.5), z + 26 * (r() - 0.5), 6 + 8 * r(), r()]); }
  yield; poles(T, h, [[-11180, -9700], ...ROADS[0].pts.slice(1).reverse(), [-6600, -12500]], 78, r); { const [a, b] = [ROADS[0].pts[2], ROADS[0].pts[1]]; wreck(T, a[0] + 26, a[1] + 31, 0.6, r); wreck(T, (a[0] + b[0]) / 2 - 30, (a[1] + b[1]) / 2 + 18, 2.3, r); }
  yield; yield* T.doneSoft('farms round Tamar', 4200);
}
// ---- the way through the Long Dunes: posts that show it when the sand has gone over it, ruts beside ruts, drums, what has broken down, a camp, and the inn
function* dunesRoad(kit, T) {
  const h = kit.heightAt, r = dice(808), W = ROADS[1].pts, L = []; let long = 0; for (let i = 0; i < W.length; i++) { if (i) long += Math.hypot(W[i][0] - W[i - 1][0], W[i][1] - W[i - 1][1]); L.push(long); }
  const at = (s, side) => { let i = 1; while (i < W.length - 1 && L[i] < s) i++; const a = W[i - 1], b = W[i], l = L[i] - L[i - 1], t = (s - L[i - 1]) / l, dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l; return [a[0] + (b[0] - a[0]) * t - dz * side, a[1] + (b[1] - a[1]) * t + dx * side, Math.atan2(dz, dx)]; };
  // (nobody drives where the last one has dug himself in: there are four or five ways side by side, that part and meet)
  for (let k = 0; k < 4; k++) { const o1 = r() * 6, o2 = r() * 6, pts = []; for (let s = k * 330; s < long - 200 * k; s += 26) { const p = at(s, (k - 1.5) * 7 + 16 * Math.sin(s / 310 + o1) + 7 * Math.sin(s / 97 + o2)); pts.push([p[0], p[1]]); } yield; for (let i = 0; i < pts.length - 1; i += 24) { T.at(0, 0, 0).road(pts.slice(i, i + 25), k < 2 ? 1.25 : 1.0, k & 1 ? [0.30, 0.165, 0.088] : [0.345, 0.190, 0.100], 0.15 + 0.2 * k); if (i % 72 === 48) yield; } }
  for (let s = 90, k = 0; s < long; s += 210 + 70 * r(), k++) { const p = at(s, 24), a = r() * TAU; T.put(p[0], p[1], a); if (k % 3 === 2) T.lathe(0, 0, [[-0.4, 0.42], [0.9, 0.42], [0.95, 0.01]], 7, k & 1 ? RUST : [0.34, 0.31, 0.26]); T.bar([0.5, -0.6, 0], [0.5 + 0.5 * (r() - 0.5), 3.6 + r(), 0.5 * (r() - 0.5)], 0.11, WOOD); if (k % 2) T.solid(0, 0, -9).face([[0.5, 3.5, 0], [1.9, 3.2, 0.3], [1.8, 2.7, 0.3], [0.5, 2.9, 0]], [0.44, 0.16, 0.06], 0, [[0, 0], [1, 0], [1, 1], [0, 1]], 0, 11.3); if (k % 12 === 11) yield; }
  yield; for (const [s, side, a] of [[900, -21, 0.3], [2350, 27, 2.0], [3420, -30, 1.1], [5200, 23, 0.2], [5228, 31, 0.9], [7300, -24, 2.8], [8600, 26, 0.5]]) { const p = at(s, side); wreck(T, p[0], p[1], p[2] + a, r); drift(T, p[0] - 1.5, p[1] - 2, p[2] + a, 13, 7, 1.0); }
  // (the camp of those who live by it, and their well)
  yield; { const p = at(1560, 82), a = p[2] + 0.4; for (let i = 0; i < 5; i++) tent(T, p[0] + Math.cos(a) * (i - 2) * 17 + 6 * r(), p[1] + Math.sin(a) * (i - 2) * 17 + 14 * (i & 1), a + 0.4 * (r() - 0.5), 10 + 4 * r(), 5.6, i === 3 ? CANVAS : HAIR, r); pen(T, p[0] + 44, p[1] + 40, 10, r); pen(T, p[0] - 46, p[1] + 34, 8, r); T.put(p[0] + 4, p[1] + 34, 0.3).lathe(0, 0, [[-1, 1.9], [0.9, 1.7], [0.9, 1.3], [-0.2, 1.3]], 10, WALL, MUD).bar([-1.9, 0, 0], [0, 3.4, 0], 0.12, WOOD).bar([1.9, 0, 0], [0, 3.4, 0], 0.12, WOOD); for (let i = 0; i < 5; i++) T.palm(p[0] + 4 + 17 * (r() - 0.5), p[1] + 36 + 15 * (r() - 0.5), 7 + 5 * r(), r()); }
  // (the inn: four walls and four towers round a yard, as they were built a day's walk apart; the south wind has filled a third of it)
  yield; { const p = at(3000, -96), a = p[2] + 0.22, c = Math.cos(a), s = Math.sin(a), g = (u, v) => [p[0] + u * c - v * s, p[1] + u * s + v * c], S = 25, Q = [g(-S, -S), g(S, -S), g(S, S), g(-S, S)]; for (let k = 0; k < 4; k++) { wall(T, h, Q[k], Q[(k + 1) % 4], k === 1 ? 3.4 : 6.2, r, WALL, 1.5, k === 1 ? 0.7 : 0.93); T.put(...Q[k], a).lathe(0, 0, [[-1.5, 4.4], [3 + 4.4 * r(), 3.7]], 11, WALL, MUD); }
    for (let i = 0; i < 6; i++) wall(T, h, g(-S + 1 + i * 8, -S + 1), g(-S + 1 + i * 8, -S + 9), 4, r, WALL, 0.6, 0.85); wall(T, h, g(-S, -S + 9), g(S * 0.6, -S + 9), 4, r, WALL, 0.7, 0.7); T.shadow(...g(0, 0), a, 52, 52, 4.5); drift(T, ...g(-S - 4, 6), a + Math.PI / 2, 66, 26, 4.2); drift(T, ...g(8, S + 3), a, 48, 20, 3.0); drift(T, ...g(-13, 8), a + 1.2, 30, 18, 1.7); for (let i = 0; i < 4; i++) { const q = g(S + 14 + 12 * r(), 24 * (r() - 0.5)); T.palm(q[0], q[1], 8 + 5 * r(), r()); } }
  yield; yield* T.doneSoft("along the dunes' road", 3600);
}
// ---- the salt works: heaps along the bank, a belt that carries it up, sheds of rusted sheet, the huts of those who rake it, two wind pumps for the brine
function* saltWorks(kit, T) {
  const h = kit.heightAt, r = dice(4021), c = Math.cos(WORKS.turn), s = Math.sin(WORKS.turn), at = (u, v) => [WORKS.x + u * c - v * s, WORKS.z + u * s + v * c], GREY = [0.47, 0.43, 0.375];
  for (let k = 0; k < 15; k++) { const [x, z] = at(-352 + 24 * (r() - 0.5) + (k % 5 === 2 ? 16 : 0), -250 + k * 25 + 9 * r()), R = 6 + 5 * r(), H = R * (0.42 + 0.10 * r()), g = 0.84 + 0.2 * r(), col = [GREY[0] * g, GREY[1] * g, GREY[2] * g * 0.98]; T.put(x, z, r() * TAU).lathe(0, 0, [[-0.3, R], [H * 0.42, R * 0.62], [H * 0.9, R * 0.14], [H, 0.01]], 11, col, MUD); if (k % 2) T.lathe(R * 0.8, 1, [[-0.3, R * 0.8], [H * 0.7, R * 0.12], [H * 0.76, 0.01]], 9, col, MUD); T.shadow(x, z, 0, R * 1.5, R * 1.5, H); if (k % 6 === 5) yield; }
  // (raked up on the pans, small, in rows that are not quite rows, and not on all of them)
  yield; for (let k = 0; k < 64; k++) { const j = Math.floor(k / 16), i = k % 16, [x, z] = at([-150, 40, 90, -210][j] + (i % 8) * 11 + 3 * r(), [-160, 90, 330, 300][j] + (i >> 3) * 12 + 3 * r()), R = 1.7 + 0.9 * r(); T.put(x, z).lathe(0, 0, [[-0.2, R], [R * 0.75, 0.02]], 6, [0.45, 0.41, 0.355], MUD); if (k % 24 === 23) yield; }
  for (const [u, v, w, d, H, a, col] of [[-408, -120, 46, 17, 7.5, 1.6, [0.29, 0.155, 0.095]], [-416, 14, 30, 14, 6, 1.52, [0.36, 0.30, 0.235]], [-398, 96, 17, 10, 4.6, 1.75, [0.22, 0.13, 0.09]]]) { const [x, z] = at(u, v); T.put(x, z, a + WORKS.turn).hall({ w, d, eaves: H, rise: 2.4, wall: col, roof: 3, tone: [col[0] * 0.9, col[1] * 0.85, col[2] * 0.8], windows: 9, ends: 3, seed: r() }); T.shadow(x, z, a + WORKS.turn, w, d, H + 1); kit.lamp(x + 9, h(x, z) + 5, z + 9, WARM, { size: 0.9 }); }
  yield; { const [x, z] = at(-346, -66); T.put(x, z, WORKS.turn + 2.5).lattice(0, 0, 0, 9, 3, 2, STEEL, 0.15, 1).box(-9, 0, 4.4, 5.2, 1, 1.4, RUST, STEELY); T.bar([-20, 0.6, 0], [1.5, 10, 0], 0.65, [0.21, 0.12, 0.08]).bar([-10, 0, 0.8], [-10, 5, 0.8], 0.2, STEEL).bar([-10, 0, -0.8], [-10, 5, -0.8], 0.2, STEEL); }
  for (const [u, v] of [[-300, 182], [-306, -322], [318, 60]]) { const [x, z] = at(u, v), a = r() * TAU; T.put(x, z, a).lattice(0, 0, 0, 11, 3.2, 0.9, [0.27, 0.22, 0.17], 0.12, 2); for (let k = 0; k < 9; k++) { const t = k / 9 * TAU, e = 0.42; T.solid(-9, 12, 0).face([[0.7, 11.6 + 0.5 * Math.cos(t - e), 0.5 * Math.sin(t - e)], [0.7, 11.6 + 0.5 * Math.cos(t + e), 0.5 * Math.sin(t + e)], [0.9, 11.6 + 2.6 * Math.cos(t + 0.16), 2.6 * Math.sin(t + 0.16)], [0.9, 11.6 + 2.6 * Math.cos(t - 0.16), 2.6 * Math.sin(t - 0.16)]], [0.33, 0.27, 0.21], 0, [[0, 0], [1, 0], [1, 2], [0, 2]], 0, STEELY); } T.box(-1.9, 0, 11.2, 12.4, 2.2, 0.1, RUST, STEELY); }
  yield; for (let k = 0; k < 8; k++) { const [x, z] = at(-474 + 26 * (r() - 0.5) - (k % 3) * 20, 150 + k * 17 + 6 * r()), g = 0.75 + 0.4 * r(); T.mud(x, z, WORKS.turn + 0.5 * (r() - 0.5) + (k & 1) * 1.57, 6 + 4 * r(), 5 + r(), 2.8 + 0.6 * r(), [0.35 * g, 0.235 * g, 0.15 * g], 0.02 + 0.96 * r()); if (k % 3 === 1) kit.lamp(x + 4, h(x, z) + 2.6, z, WARM, { size: 0.6 }); }
  for (const [u, v, a] of [[-372, -30, 0.3], [-384, 58, 1.5], [-560, -40, 0.1]]) { const [x, z] = at(u, v); wreck(T, x, z, a, r); } for (let k = 0; k < 4; k++) { const [x, z] = at(-440 + 5 * k, -190 + 9 * r()); T.put(x, z, 0.3 * r()).box(0, 0, 0, 2.5, 6 + 6 * (k & 1), 2.4, [[0.17, 0.20, 0.20], [0.30, 0.13, 0.07], [0.34, 0.30, 0.23], [0.24, 0.12, 0.08]][k], PANEL); }
  { const p = (u, v) => at(u, v); T.at(0, 0, 0).road([p(-1500, -260), p(-1180, -190), p(-860, -150), p(-620, -60), p(-430, -30), p(-372, 40)], 3.0, [0.40, 0.27, 0.17], 0.4).road([p(-430, -30), p(-440, 90), p(-470, 210), p(-520, 420), p(-620, 700)], 1.2, [0.41, 0.28, 0.18], 0.7).road([p(-376, -250), p(-370, -120), p(-374, 20), p(-366, 150)], 3.4, [0.33, 0.235, 0.155], 0.2); poles(T, h, [p(-1500, -250), p(-860, -140), p(-440, -30)], 64, r, 8); }
  yield; yield* T.doneSoft('the salt works', 5200);
}
// ---- at the foot of the Organ: a camp where a pillar gives shade in the afternoon, walls that were built against the stone by somebody long ago, and what the courier's friends have left
function* organCamp(kit, T) {
  const h = kit.heightAt, r = dice(77031), near = PILLARS.map((p, i) => [Math.hypot(p[0] - 2500, p[1] + 14700), i]).sort((a, b) => a[0] - b[0]).slice(0, 4).map(q => PILLARS[q[1]]);
  for (let k = 0; k < near.length; k++) { const [x, z, foot] = near[k], a = [0.5, 1.2, 2.4, 0.2][k], at = (q, t) => [x + Math.cos(a + t) * (foot + q), z + Math.sin(a + t) * (foot + q)]; yield;
    if (k !== 1) for (let i = 0, n = 4 + (k & 2); i < n; i++) { const p = at(26 + 15 * (i & 1), (i - n / 2) * 0.13); tent(T, p[0], p[1], a + 1.57 + 0.5 * (r() - 0.5), 9 + 5 * r(), 5.4, i % 4 === 1 ? CANVAS : HAIR, r); } if (k !== 1) { const p = at(66, 0.1), q = at(58, -0.34); pen(T, p[0], p[1], 9, r); pen(T, q[0], q[1], 7, r); }
    for (let i = 0; i < 7; i++) { const t = (i - 3) * 0.12 + 2.2, p = at(-16, t), q = at(3, t + 0.02), o = at(3, t + 0.12); wall(T, h, p, q, 3.6, r, [0.40, 0.200, 0.108], 0.8, 0.75); wall(T, h, q, o, 3.2, r, [0.40, 0.200, 0.108], 0.8, 0.6); }
    { const p = at(44, 0.3), q = at(150, 0.9), o = at(420, 1.1); T.at(0, 0, 0).road([p, [(p[0] + q[0]) / 2 + 12, (p[1] + q[1]) / 2 - 9], q, [(q[0] + o[0]) / 2 - 20, (q[1] + o[1]) / 2 + 22], o], 1.1, [0.41, 0.225, 0.125], r()); } }
  yield; { const [x, z, foot] = near[1], p = [x + foot + 40, z + 20]; for (let i = 0; i < 9; i++) T.put(p[0] + (i % 3) * 1.4, p[1] + Math.floor(i / 3) * 1.3).lathe(0, 0, [[0, 0.42], [1.1, 0.42], [1.15, 0.01]], 7, i % 4 ? RUST : DUSTY); wreck(T, p[0] + 14, p[1] - 12, 0.7, r); wreck(T, p[0] + 23, p[1] + 9, 2.0, r); T.put(p[0] - 8, p[1] + 16, 0.4).box(0, 0, 0, 2.5, 12, 2.4, [0.30, 0.17, 0.10], PANEL).box(1, 5, -0.2, 0.4, 5, 3, CONCRETE, MUD); }
  yield; yield* T.doneSoft('camps at the Organ', 3600);
}
export const LEFT = { tamarsFarms, dunesRoad, saltWorks, organCamp };
