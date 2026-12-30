// The boats of the Thousand Mouths: `game.scenery.boats`. One draw for each kind that is in the picture, one for all wakes; what a boat does is written by whoever put it there (a mission), a few numbers a frame:
//   const b = boats.put('fisher', { x, z, h, v, deep, lamp, nets, load, paint, crew })      metres from the country's middle; h: the game's heading, radians (it goes toward (-sin h, -cos h)); v: metres a second (its wake)
//     b.x b.z b.h b.v   where it is: yours to move (b.y, the water it lies on, is told back)      b.deep 0 (empty, high) to 1 (water at the gunwale)      b.lamp 0 to 1
//     b.nets 1 (whatever it carries is covered) to 0 (thrown back), b.wave 0 to 1 (its people wave): both move by themselves toward what is written, in half a second
//     b.load what lies under the nets: 'catch', 'crates', 'guns', 'people'      b.burn 0 to 1, b.down 0 to 1 (gone under)      b.show false: not there
//   boats.drop(b), boats.clear()      boats.seafire(k): how brightly stirred water glows at night (1 as it is by itself, 0 dark)      boats.own(on): the country's own fishermen, who go about where no mission is
// Sizes: BOATS in src/areas/delta-things-plan.js.
import { shapes, dice, DARK, STEEL, RUST } from './areas/delta-kit.js';
import { BOATS } from './areas/delta-things-plan.js';
import { LIT, lightFor, many, sent, over, lens, wrap, clamp01, MID } from './delta-air.js';
export { BOATS };
const hyp = (x, y) => Math.sqrt(x * x + y * y);          // (Math.hypot makes garbage)
const TAU = 6.28319, WOOD = [0.135, 0.092, 0.058], PALE = [0.27, 0.215, 0.15], TAR = [0.045, 0.037, 0.030], GREY = [0.235, 0.255, 0.26], NET = [0.115, 0.125, 0.070], CLOTH = [[0.12, 0.25, 0.36], [0.42, 0.19, 0.105], [0.17, 0.27, 0.18], [0.50, 0.43, 0.31], [0.38, 0.30, 0.10], [0.33, 0.12, 0.11]], SHIRT = [[0.62, 0.58, 0.50], [0.10, 0.17, 0.30], [0.48, 0.14, 0.09], [0.13, 0.13, 0.13], [0.52, 0.40, 0.12], [0.16, 0.29, 0.20]];
const SKIN = [0.20, 0.115, 0.070], HAT = [0.52, 0.43, 0.26], LOADS = { catch: 0, crates: 1, guns: 2, people: 3 }, MOST = { dugout: 40, fisher: 64, longboat: 40, ferry: 16, tug: 12, barge: 24, gunboat: 16 }, SEE = { dugout: 1700, fisher: 3200, longboat: 3600, ferry: 5200, tug: 5200, barge: 9000, gunboat: 7000 };

// ---- their shapes, each about its own middle, the bow along +x, the water at nought when it is empty
// (which part a corner belongs to: 0 what is always there; 1 the net, which draws back; 4 to 7 a load, 4 + which; 9 and up somebody, 9 + when he waves; the arm he waves with: 20 and up)
function* shapeOf(kit, kind) {
  const T = shapes({ ...kit, X: x => x, Z: z => z, heightAt: () => 0, builder: kit.builder }), part = [], r = dice(kind.length * 77 + 5); let now = 0; T.at(0, 0, 0);
  const is = p => { T.pad(); while (part.length < T.own.length / 4) part.push(now); now = p; return T; }, B = BOATS[kind], L = B.long / 2, W = B.wide / 2;
  // the hull from its stations [x, half width at the rim, half width at the water, rim's height]: planks or plates outside, the inside dark, a floor
  const hull = (S, col, { w = 9.4, c = 0, floor = null, deck = null, keel = -0.9, rim = PALE } = {}) => {
    let l = 0; for (let i = 1; i < S.length; i++) { const p = S[i - 1], q = S[i], d = q[0] - p[0], m = l + d; for (const s of [-1, 1]) { T.solid((p[0] + q[0]) / 2, 0, 0).face([[p[0], keel, s * p[2] * 0.8], [q[0], keel, s * q[2] * 0.8], [q[0], q[3], s * q[1]], [p[0], p[3], s * p[1]]], col, 0, [[l, -0.4], [m, -0.4], [m, q[3]], [l, p[3]]], c, w);
      if (floor !== null) T.solid((p[0] + q[0]) / 2, 0.4, s * 99).face([[p[0], floor, s * p[2] * 0.9], [q[0], floor, s * q[2] * 0.9], [q[0], q[3], s * (q[1] - 0.05)], [p[0], p[3], s * (p[1] - 0.05)]], [col[0] * 0.5, col[1] * 0.5, col[2] * 0.5], 0, [[l, 0], [m, 0], [m, 1], [l, 1]], 0, 9.4).solid(0, -9, 0).face([[p[0], p[3] + 0.02, s * p[1]], [q[0], q[3] + 0.02, s * q[1]], [q[0], q[3] + 0.02, s * (q[1] - 0.12)], [p[0], p[3] + 0.02, s * (p[1] - 0.12)]], rim, 0, [[l, 0], [m, 0], [m, 0.1], [l, 0.1]], 0, 1); }
      const y = i => floor ?? S[i][3] - 0.06, f = floor !== null ? 0.9 : 1, k = floor !== null ? 2 : 1; T.solid(0, -9, 0).face([[p[0], y(i - 1), -p[k] * f], [q[0], y(i), -q[k] * f], [q[0], y(i), q[k] * f], [p[0], y(i - 1), p[k] * f]], deck ?? [col[0] * 0.62, col[1] * 0.62, col[2] * 0.62], 0, [[l, 0], [m, 0], [m, 2], [l, 2]], 0, 9.4); l = m; }
    const a = S[0]; T.solid(a[0] + 1, 0, 0).face([[a[0], keel, -a[2] * 0.8], [a[0], keel, a[2] * 0.8], [a[0], a[3], a[1]], [a[0], a[3], -a[1]]], col, 0, [[0, -0.4], [a[2] * 2, -0.4], [a[2] * 2, a[3]], [0, a[3]]], c, w); };
  // an awning on six thin posts, sagging a little between its hoops: old cloth
  const awning = (x0, x1, y, w, col, rise = 0.55, foot = 0.6) => { const n = Math.max(1, Math.round((x1 - x0) / 2.6)); for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n, P = [[-w, y - 0.35], [-w * 0.62, y + rise * 0.7], [0, y + rise], [w * 0.62, y + rise * 0.7], [w, y - 0.35]], k = 0.88 + 0.24 * r(); for (let j = 0; j < 4; j++) T.solid((a + b) / 2, -3, 0).face([[a, P[j][1], P[j][0]], [b, P[j][1], P[j][0]], [b, P[j + 1][1], P[j + 1][0]], [a, P[j + 1][1], P[j + 1][0]]], [col[0] * k, col[1] * k, col[2] * k], 0, [[a, j], [b, j], [b, j + 1], [a, j + 1]], 0, 11.3); }
    for (let i = 0; i <= n; i += Math.max(1, Math.floor(n / 2))) for (const s of [-1, 1]) T.bar([x0 + (x1 - x0) * i / n, foot, s * w * 0.95], [x0 + (x1 - x0) * i / n, y - 0.2, s * w * 0.95], 0.05, WOOD); };
  // somebody: two crossed cards for a body, a head under a hat of straw, an arm that waves
  const man = (x, y, z, stands = true, waves = true) => { const c = SHIRT[Math.floor(r() * 6)], h = stands ? 1.42 : 0.86, k = 9 + 0.9 * r(), t = r() * 3; is(k); const e = Math.cos(t) * 0.24, f = Math.sin(t) * 0.24, card = (a, b, y0, y1, C) => T.solid(x + b * 9, y, z - a * 9).face([[x - a, y0, z - b], [x + a, y0, z + b], [x + a, y1, z + b], [x - a, y1, z - b]], C, 0, [[0, 0], [1, 0], [1, 1], [0, 1]], 0, 1);
    if (stands) { card(e * 0.7, f * 0.7, y, y + 0.78, [0.05, 0.05, 0.06]); card(-f * 0.7, e * 0.7, y, y + 0.78, [0.05, 0.05, 0.06]); } card(e, f, y + (stands ? 0.74 : 0), y + h, c); card(-f, e, y + (stands ? 0.74 : 0), y + h, c); if (r() < 0.6) T.lathe(x, z, [[y + h + 0.10, 0.30], [y + h + 0.30, 0.02]], 5, HAT); else card(0.11, 0.05, y + h, y + h + 0.26, [0.03, 0.025, 0.02]); card(0.09, 0.04, y + h, y + h + 0.2, SKIN);
    if (waves) { is(k + 11); T.solid(x, y, z + 9).face([[x - 0.06, y + h - 0.1, z], [x + 0.06, y + h - 0.1, z], [x + 0.05, y + h + 0.62, z], [x - 0.05, y + h + 0.62, z]], SKIN, 0, [[0, 0], [1, 0], [1, 1], [0, 1]], 0, 1); } is(0); };
  // what lies under the nets, in a hold of so many metres; and the net over it: a skin of 1 + n x 4 pieces over humps
  const loads = (x0, x1, y, w, tall) => {
    const l = x1 - x0; is(4); for (let k = 0; k < Math.min(9, l / 1.3); k++) { const x = x0 + 0.6 + (l - 1.2) * r(), z = (r() - 0.5) * w * 1.3; if (r() < 0.5) T.lathe(x, z, [[y, 0.34], [y + 0.42, 0.44], [y + 0.44, 0.02]], 7, [0.30, 0.22, 0.12]); else T.box(x, z, y, y + 0.4, 0.9, 0.6, [[0.42, 0.40, 0.36], [0.10, 0.25, 0.32], [0.34, 0.22, 0.10]][k % 3], 9.4); }
    is(5); const cx = l > 20 ? 3.5 : 1.3, cz = l > 20 ? 2.9 : 0.85, ch = l > 20 ? 1.15 : 0.55; for (let x = x0 + cx / 2 + 0.2; x < x1 - cx / 2; x += cx + 0.16) for (let z = -w + cz / 2 + 0.1; z < w - cz / 2; z += cz + 0.12) { const n = 1 + Math.floor(r() * Math.max(1, (tall - 0.4) / ch)); T.box(x, z, y, y + n * ch, cx, cz, [0.10, 0.12, 0.062], 9.4); if (r() < 0.4) T.box(x, z, y + n * ch - 0.3 * ch, y + n * ch - 0.12 * ch, cx + 0.03, cz + 0.03, [0.42, 0.33, 0.05], 1, 0, null); }
    is(6); const guns = l > 20 ? 3 : 1; for (let k = 0; k < guns; k++) { const x = x0 + l * (k + 0.5) / guns, s = l > 20 ? 1.5 : 0.85; T.lathe(x, 0, [[y, 0.9 * s], [y + 0.35 * s, 0.8 * s], [y + 0.36 * s, 0.02]], 9, GREY, 19.3).box(x, 0, y + 0.35 * s, y + 1.1 * s, 0.9 * s, 0.9 * s, GREY, 19.3).box(x + 0.2 * s, 0, y + 0.8 * s, y + 1.9 * s, 0.12, 1.9 * s, [0.19, 0.21, 0.20], 19.3); for (const z of [-0.28, 0.28]) T.bar([x - 0.3 * s, y + 1.25 * s, z * s], [x + 2.5 * s, y + 2.1 * s, z * s], 0.09 * s, DARK); }
    is(7); for (let k = 0, n = Math.min(26, Math.round(l * w * 0.5)); k < n; k++) { const x = x0 + 0.7 + (l - 1.4) * r(), z = (r() - 0.5) * w * 1.6; man(x, y, z, r() < 0.4, false); while (part.length < T.own.length / 4) part.push(7); for (let v = part.length - 1; v >= 0 && part[v] >= 9; v--) part[v] = 7; now = 7; }
    is(1); const n = Math.max(4, Math.round(l / (l > 20 ? 4 : 1.6))), H = [], top = (i, j) => { const e = Math.abs(j / 3 - 1); return j === 0 || j === 6 || i === 0 || i === n ? y + 0.25 : y + tall * (1 - 0.35 * e * e) * (0.72 + 0.34 * (H[i * 7 + j] ??= r())); }; for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) { const P = (a, b) => [x0 + l * a / n, top(a, b), (b / 3 - 1) * (w + 0.12)]; const k = 0.75 + 0.5 * r(); T.solid(x0 + l * (i + 0.5) / n, -20, 0).face([P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], [NET[0] * k, NET[1] * k, NET[2] * k], 0, [[i * 2, j], [i * 2 + 2, j], [i * 2 + 2, j + 1], [i * 2, j + 1]], 3, 12.4); } is(0); };
  if (kind === 'dugout') { hull([[-L, 0.16, 0.10, 0.42], [-L * 0.6, 0.40, 0.30, 0.30], [L * 0.5, 0.42, 0.32, 0.30], [L, 0.10, 0.05, 0.56]], WOOD, { floor: 0.05, keel: -0.3 }); man(-2.2, 0.12, 0, true); man(1.6, 0.12, 0, false); T.bar([-2.4, 0.2, 0.35], [-3.4, 1.9, 0.9], 0.04, PALE); is(4); T.lathe(0.2, 0, [[0.1, 0.24], [0.45, 0.32], [0.46, 0.02]], 6, [0.30, 0.22, 0.12]); is(0); }
  else if (kind === 'fisher') { hull([[-L, 0.75, 0.55, 0.85], [-L * 0.75, 1.25, 0.95, 0.72], [0, W, 1.12, 0.66], [L * 0.6, 1.15, 0.72, 0.92], [L * 0.9, 0.45, 0.18, 1.35], [L, 0.06, 0.03, 1.62]], [0.110, 0.140, 0.135], { floor: 0.16, rim: [0.44, 0.20, 0.10] }); awning(-3.6, 1.4, 2.25, 1.28, CLOTH[0], 0.5); loads(-3.0, 1.6, 0.18, 0.95, 0.95); man(3.0, 0.5, 0.1, true); man(-4.5, 0.3, 0.2, false); yield;
    T.bar([2.0, 0.6, 0], [2.6, 3.9, 0], 0.05, WOOD).bar([2.6, 3.9, 0], [4.9, 2.2, 1.9], 0.04, PALE).bar([2.6, 3.9, 0], [4.9, 2.2, -1.9], 0.04, PALE); for (const s of [-1, 1]) T.solid(3.4, 9, s).face([[2.9, 3.4, s * 0.3], [4.8, 2.1, s * 1.8], [4.3, 0.95, s * 1.2], [2.8, 1.1, s * 0.6]], [0.10, 0.16, 0.15], 0, [[0, 0], [2, 0], [2, 2], [0, 2]], 0, 7.4); T.box(-5.2, 0, 0.7, 1.35, 0.5, 0.35, DARK).bar([-5.4, 1.0, 0], [-7.0, -0.1, 0], 0.05, DARK); }
  else if (kind === 'longboat') { hull([[-L, 0.55, 0.40, 0.70], [-L * 0.7, 1.05, 0.80, 0.52], [L * 0.2, W, 1.0, 0.50], [L * 0.7, 0.95, 0.55, 0.78], [L * 0.93, 0.35, 0.12, 1.45], [L, 0.05, 0.03, 2.1]], [0.150, 0.070, 0.045], { floor: 0.10, rim: [0.50, 0.36, 0.09] }); awning(-5.4, 0.8, 1.95, 1.12, CLOTH[3], 0.38, 0.45); loads(-5.0, 4.6, 0.12, 0.92, 0.85); man(-7.6, 0.35, 0, true); man(6.2, 0.4, 0, false); T.box(-8.3, 0, 0.75, 1.55, 1.1, 0.6, STEEL, 19.3).bar([-8.7, 1.2, 0], [-12.6, -0.2, 0], 0.07, DARK); for (const [y, c] of [[1.55, [0.5, 0.05, 0.03]], [1.25, [0.5, 0.40, 0.05]]]) T.box(8.9, 0, y, y + 0.22, 0.34, 0.30, c); }
  else if (kind === 'ferry') { hull([[-L, 2.0, 1.7, 1.15], [-L * 0.8, 2.6, 2.3, 1.0], [L * 0.4, W, 2.4, 1.0], [L * 0.8, 1.7, 1.1, 1.3], [L, 0.2, 0.1, 1.9]], [0.40, 0.38, 0.32], { deck: [0.17, 0.12, 0.08], c: 8, w: 10.3 }); yield; for (const y of [3.2, 5.35]) { T.box(-1.6, 0, y - 0.12, y, 19, 5.3, y < 4 ? [0.24, 0.17, 0.11] : [0.29, 0.33, 0.31], y < 4 ? 9.4 : 4.6, y < 4 ? 0 : 3); for (let k = 0; k < 8; k++) for (const s of [-1, 1]) T.bar([-10.8 + k * 2.65, y - 2.2, s * 2.55], [-10.8 + k * 2.65, y - 0.1, s * 2.55], 0.06, [0.36, 0.34, 0.28]); } for (const s of [-1, 1]) { T.box(-1.6, s * 2.6, 3.7, 3.78, 19, 0.06, [0.36, 0.34, 0.28]).box(-1.6, s * 2.58, 1.05, 1.75, 19, 0.06, [0.10, 0.24, 0.24], 9.4); } T.box(6.6, 0, 3.2, 5.2, 2.6, 2.6, [0.45, 0.42, 0.34], 2.4, 20026).box(-8.6, 0, 5.3, 6.6, 0.7, 0.7, DARK);
    for (let k = 0; k < 26; k++) man(-10 + 15 * r(), k & 1 ? 1.0 : 3.2, (r() < 0.5 ? -1 : 1) * (1.1 + 1.2 * r()), r() < 0.8, k % 3 === 0); }
  else if (kind === 'tug') { hull([[-L, 2.5, 2.2, 1.15], [-L * 0.6, 3.1, 2.8, 1.05], [L * 0.3, W, 2.8, 1.35], [L * 0.75, 2.2, 1.4, 1.9], [L, 0.3, 0.15, 2.6]], [0.050, 0.050, 0.052], { deck: [0.20, 0.085, 0.055], c: 14, w: 10.3 }); T.box(1.6, 0, 1.2, 3.5, 7.4, 3.7, [0.40, 0.36, 0.27], 2.4, 23074, [0.24, 0.10, 0.07]).box(2.7, 0, 3.5, 5.8, 3.3, 3.1, [0.42, 0.38, 0.29], 2.6, 23033, [0.24, 0.10, 0.07]).lathe(-1.3, 0, [[3.4, 0.62], [7.4, 0.55], [7.6, 0.68], [8.2, 0.68]], 9, [0.12, 0.09, 0.08], 19.4).lathe(-1.3, 0, [[5.9, 0.64], [6.7, 0.64]], 9, [0.46, 0.12, 0.06], 19.4).box(-6, 0, 1.1, 1.9, 1.2, 1.4, RUST, 19.4).bar([2.4, 5.8, 0], [2.4, 8.4, 0], 0.07, STEEL); for (let k = 0; k < 9; k++) for (const s of [-1, 1]) T.box(-9 + k * 2.1, s * (k > 7 ? 2.1 : 3.1), 0.45, 1.05, 0.95, 0.34, [0.02, 0.02, 0.02]); man(-4.4, 1.15, 1.2, true); man(7, 1.9, 0, true); }
  else if (kind === 'barge') { hull([[-L, 5.0, 4.4, 2.0], [-L * 0.92, W, 5.5, 1.85], [L * 0.86, W, 5.5, 1.85], [L, 4.2, 2.2, 2.5]], [0.17, 0.085, 0.055], { deck: [0.115, 0.075, 0.055], c: 19, w: 10.6, keel: -1.6 }); yield; for (const s of [-1, 1]) T.box(0.5, s * 5.0, 1.8, 2.5, 46, 0.25, [0.19, 0.10, 0.07], 19.6); for (const x of [-22.5, 23.5]) T.box(x, 0, 1.8, 2.5, 0.25, 10, [0.19, 0.10, 0.07], 19.6); yield; loads(-21.5, 22.5, 1.85, 4.7, 3.4); yield;
    T.box(-25.6, 0, 1.9, 4.4, 4.4, 5.2, [0.30, 0.28, 0.23], 2.3, 25052, [0.22, 0.12, 0.08], 1).box(-27.4, 2.0, 4.4, 5.6, 0.5, 0.5, DARK); for (const s of [-1, 1]) for (const x of [-20, 0, 20, 26]) T.box(x, s * 5.35, 1.85, 2.3, 0.5, 0.4, DARK); man(26.4, 2.3, 1.1, true); man(-23.0, 1.9, 3.4, true); man(-25, 4.45, 0.4, false); }
  else { hull([[-L, 2.6, 2.3, 1.6], [-L * 0.7, 3.3, 2.9, 1.5], [L * 0.2, W, 2.8, 1.7], [L * 0.7, 2.1, 1.2, 2.4], [L, 0.15, 0.08, 3.1]], GREY, { deck: [0.13, 0.14, 0.14], c: 16, w: 10.2 }); yield; T.box(1.2, 0, 1.6, 4.2, 9, 4.3, GREY, 2.2, 26090, [0.18, 0.20, 0.20], 1).box(2.6, 0, 4.2, 6.4, 4.4, 3.6, [0.25, 0.27, 0.275], 2.8, 22044, [0.18, 0.20, 0.20], 1).box(-0.6, 0, 6.4, 6.9, 2.6, 3.8, GREY).lattice(-1.2, 0, 4.2, 9.2, 1.4, 0.7, GREY, 0.06, 2).box(-1.2, 0, 8.6, 8.9, 0.4, 2.8, GREY).box(-4.8, 0, 1.6, 3.4, 2.6, 2.4, [0.17, 0.18, 0.18], 19.4);
    for (const [x, y, s] of [[9.4, 2.1, 1], [-11.2, 1.5, -1]]) { T.lathe(x, 0, [[y, 1.7], [y + 0.5, 1.6], [y + 0.52, 0.02]], 10, GREY, 19.2).box(x, 0, y + 0.5, y + 1.9, 2.4, 2.1, [0.21, 0.23, 0.235], 19.2); for (const z of [-0.35, 0.35]) T.bar([x + s, y + 1.35, z], [x + s * 4.3, y + 1.85, z], 0.13, DARK); } for (const s of [-1, 1]) for (let k = 0; k < 9; k++) T.bar([-15 + k * 2.9, 1.55, s * 2.95], [-15 + k * 2.9, 2.6, s * 2.95], 0.035, GREY); man(5.6, 1.7, 1.9, true); man(-7.5, 1.5, -1.6, true); man(-5.6, 3.4, 0.4, true); }
  is(0); return { T, part };
}

const HOW = /* glsl */`
attribute vec4 iAt, iHow, iLook; attribute float aPart;      // iAt: where (the world's metres), which way; iHow: heel, how far the bow is up, the nets, how much she waves; iLook: which load, her own throw, how dark she is burnt, 0: nobody on her
vec3 onBoat(inout vec3 n, inout vec4 tint) {
  vec3 q = position; float own = iLook.y, w = 1.0;
  if (aPart > 19.5) { float a = (sin(uTime * 7.0 + aPart * 40.0 + own * 20.0) * 0.5 + 0.1) * iHow.w; w = step(0.05, iHow.w) * iLook.w; q.x += a * 0.6 * step(0.0, 1.0); }
  else if (aPart > 8.5) w = iLook.w; else if (aPart > 3.5) w = step(abs(aPart - 4.0 - iLook.x), 0.3);
  else if (aPart > 0.5) { float k = iHow.z; q.x = mix(-0.42 * uLong, q.x, k); q.y = mix(min(q.y, 0.9 + 0.35 * fract(position.x * 7.3)), q.y, k); q.z *= mix(0.55, 1.0, k); }
  if (w < 0.5) return vec3(0.0, -400.0, 0.0);
  tint.rgb *= mix(vec3(1.0), vec3(0.75 + 0.5 * fract(own * 7.7), 0.75 + 0.5 * fract(own * 3.1), 0.75 + 0.5 * fract(own * 5.3)), aPart < 0.5 ? 1.0 : 0.3) * (1.0 - 0.85 * iLook.z);
  float c = cos(iHow.x), s = sin(iHow.x); q.yz = vec2(q.y * c - q.z * s, q.y * s + q.z * c); n.yz = vec2(n.y * c - n.z * s, n.y * s + n.z * c);
  c = cos(iHow.y); s = sin(iHow.y); q.xy = vec2(q.x * c - q.y * s, q.x * s + q.y * c); n.xy = vec2(n.x * c - n.y * s, n.x * s + n.y * c);
  vec2 way = vec2(-sin(iAt.w), -cos(iAt.w)); n = vec3(way.x * n.x - way.y * n.z, n.y, way.y * n.x + way.x * n.z); return vec3(iAt.x + way.x * q.x - way.y * q.z, iAt.y + q.y, iAt.z + way.y * q.x + way.x * q.z);
}
`;
function boatLook(kit, kind) {
  const look = (kit.look ?? kit.lend.builtLook)(), v = look.vertexShader, was = '  vTint = aTint;'; if (!v.includes(was)) console.warn('The boats lie at the edge of the world: the land\'s shader has changed.');
  look.uniforms = { ...look.uniforms, uLong: { value: BOATS[kind].long } };
  look.vertexShader = v.replace('void main() {', `uniform float uLong;\n${HOW}\nvoid main() {`).replace(was, `${was}\n  { vec3 nb = normal; vec4 tb = aTint; wp.xyz = onBoat(nb, tb); facing = nb; vTint = tb; wp.xz = cameraPosition.xz + mod(wp.xz - cameraPosition.xz + 32768.0, 65536.0) - 32768.0; }`);
  return kit.use(new kit.THREE.ShaderMaterial(look));
}

// ---- wakes: a ribbon behind each boat along the way it came, laid on the water. Across it: the two arms of the V, and what her screw has stirred; at night the stirred water glows, the deeper she lies the brighter and longer
const SEG = 20, WAKES = 56, WAKE_VERT = /* glsl */`
precision highp float; attribute vec4 aOn, aLike; varying vec4 vOn, vLike; varying vec3 vLit, vAir1, vLeft; varying float vDist;      // aOn: across (-1 to 1), metres behind her stern, half its width there, its own throw; aLike: how strong, how deep she lies, how much is left (it thins out to its end), her beam
${LIT}
void main() { vec3 p = position; p.xz = nearest(p.xz); vec3 from = p - cameraPosition; from *= 0.994; vDist = length(from); vOn = aOn; vLike = aLike; vLit = lightOf(from, 0.42); vAir1 = airColor(skyLow(from.xz, 0.004), uAmbSky, vDist, uSunDir.y); vLeft = airLeft(uHazeB * airShare(cameraPosition.y, max(p.y, 0.0)) * vDist, vDist); gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * from, 1.0); }`;
const WAKE_FRAG = /* glsl */`
precision highp float; uniform sampler2D uNoise; uniform float uTime, uGlow; varying vec4 vOn, vLike; varying vec3 vLit, vAir1, vLeft; varying float vDist;
void main() {
  float x = abs(vOn.x) * vOn.z, d = vOn.y, wide = vOn.z, beam = vLike.w, rest = vLike.z, lod = log2(max(vDist * 0.0012, 0.05) * 8.0);
  vec2 q = vec2(vOn.x * wide, d); float n = textureLod(uNoise, q / 19.0 + vOn.w * 7.0, lod).r, m = textureLod(uNoise, q / 6.3 + vOn.w * 3.0 + uTime * 0.02, lod + 1.5).g; m = clamp(0.5 + 1.3 * (0.55 * m + 0.45 * textureLod(uNoise, vec2(q.x * 0.81 - q.y * 0.59, q.x * 0.59 + q.y * 0.81) / 11.7 + vOn.w * 5.0 - uTime * 0.013, lod + 0.7).r - 0.5), 0.0, 1.0);          // (two that lie across each other, or one sees the tiles from near)
  float arm = smoothstep(0.70 * wide, 0.90 * wide, x + 0.10 * wide * (m - 0.5)) * smoothstep(wide, 0.90 * wide, x + 0.16 * wide * (n - 0.5)), churn = smoothstep(beam * (0.62 + 0.006 * d) + 0.5, 0.0, x + 0.5 * beam * (n - 0.5));
  float ribs = 0.5 + 0.5 * sin((x * 0.72 + d * 0.55) * 1.25 + 5.0 * n), foam = (arm * (0.16 + 0.55 * ribs) * exp(-d / 70.0) * 0.6 + churn * exp(-d / 55.0) * 0.75) * smoothstep(0.36, 0.70, m + 0.22 * exp(-d / 14.0)) * vLike.x;
  float a = clamp(foam, 0.0, 0.72) * rest; vec3 col = mix(vAir1, vec3(0.34, 0.285, 0.205) * vLit * 0.72, vLeft) * a;
  // (sea-fire: a cold green light in whatever has been stirred, breaking up into sparks as it dies)
  if (uGlow > 0.003) { float deep = vLike.y, long1 = mix(46.0, 260.0, deep), spark = smoothstep(0.42, 0.85, m + 0.5 * exp(-d / long1)), g = (churn * 1.5 + arm * 0.55 * exp(-d / 70.0)) * exp(-d / long1) * mix(0.30, 1.0, spark) * mix(0.32, 1.35, deep) * clamp(vLike.x * 1.4, 0.0, 1.2) * rest; float left = vLeft.g, off = smoothstep(700.0, 2600.0, vDist); g = g * (1.0 + 1.3 * off) + 1.6 * off * deep * exp(-d / long1) * smoothstep(wide, 0.6 * wide, x) * clamp(vLike.x * 1.4, 0.0, 1.2) * rest;          // (from afar the whole ribbon glows, or it would be thinner than a point of the picture: "Sea Fire" is flown by it)
    col += mix(vec3(0.03, 0.34, 0.42), vec3(0.16, 0.95, 0.80), clamp(g, 0.0, 1.0)) * g * uGlow * left; }
  if (a < 0.004 && uGlow < 0.003) discard; gl_FragColor = vec4(col, a);
}`;

export class Boats {
  constructor(kit) { this.kit = kit; this.list = []; this.kinds = {}; this.glow = 1; this.homely = true; this.T = kit.THREE; this.nth = 0; this.sizes = BOATS; this.far = SEE; }
  // (made in steps with the country)
  *build() {
    const T = this.T, kit = this.kit;
    for (const kind of Object.keys(BOATS)) {
      const { T: S, part } = yield* shapeOf(kit, kind); yield; { const t = S.B.tint; for (let i = 0; i < t.length; i += 4) { t[i] *= 0.70; t[i + 1] *= 0.70; t[i + 2] *= 0.68; } } const b = S.B, n = b.pos.length / 3, g = new T.InstancedBufferGeometry(), most = MOST[kind]; while (part.length < n) part.push(0);
      g.setAttribute('position', new T.BufferAttribute(new Float32Array(b.pos), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(b.nor), 3)); g.setAttribute('aTint', new T.BufferAttribute(new Float32Array(b.tint), 4)); g.setAttribute('aHouse', new T.BufferAttribute(new Float32Array(S.own), 4)); g.setAttribute('aPart', new T.BufferAttribute(new Float32Array(part.slice(0, n)), 1)); g.setIndex(new T.BufferAttribute(new Uint16Array(b.idx), 1));
      const m = new T.Mesh(g, boatLook(kit, kind)); m.name = `boats: ${kind}`; m.frustumCulled = false; m.visible = false; kit.group.add(m); g.instanceCount = 0;
      this.kinds[kind] = { m, g, n: 0, most, at: many(T, g, 'iAt', 4, most), how: many(T, g, 'iHow', 4, most), look: many(T, g, 'iLook', 4, most), shade: many(T, g, 'aShade', 2, most, Uint8Array, true), triangles: b.idx.length / 3 }; yield;
    }
    this._wakes();
  }
  _wakes() {
    const T = this.T, kit = this.kit;
    const g = new T.BufferGeometry(), V = WAKES * (SEG + 1) * 2, idx = []; for (let w = 0; w < WAKES; w++) for (let i = 0; i < SEG; i++) { const o = (w * (SEG + 1) + i) * 2; idx.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); } const at = (n, s) => { const a = new T.BufferAttribute(new Float32Array(V * s), s); a.setUsage(T.DynamicDrawUsage); g.setAttribute(n, a); return a; };
    this.w = { p: at('position', 3), on: at('aOn', 4), like: at('aLike', 4), g, u: { ...lightFor(kit), uGlow: { value: 0 } } }; g.setIndex(new T.BufferAttribute(new Uint16Array(idx), 1)); g.setDrawRange(0, 0);
    const m = this.w.m = new T.Mesh(g, kit.use(new T.ShaderMaterial({ name: 'wakes', vertexShader: WAKE_VERT, fragmentShader: WAKE_FRAG, uniforms: this.w.u, ...over(T) }))); m.name = 'wakes'; m.frustumCulled = false; m.renderOrder = 20; m.visible = false; kit.group.add(m);
  }
  put(kind, o = {}) {
    const K = this.sizes[kind]; if (!K) { console.warn(`No boat is called ${kind}`); kind = Object.keys(this.sizes)[1]; }
    const own = (this.nth++ * 0.618034) % 1, b = { kind, x: 0, z: 0, y: 0, h: 0, v: 0, deep: 0.35, lamp: 0, nets: 1, wave: 0, load: 'catch', crew: 1, burn: 0, down: 0, show: true, ours: false, ...o, own: o.paint ?? own, _n: o.nets ?? 1, _w: 0, _t: 9, _l: 255, _o: 255, _trail: null, _fire: null, _seen: -1 }; this.list.push(b); return b;
  }
  drop(b) { const i = this.list.indexOf(b); if (i >= 0) this.list.splice(i, 1); if (b?._fire) { this.kit.scenery.fires?.drop(b._fire); b._fire = null; } }
  clear() { for (const b of this.list.slice()) if (!b.ours) this.drop(b); this.glow = 1; this.homely = true; }
  seafire(k = 1) { this.glow = k; }
  own(on = true) { this.homely = on; }
  update(camera, time, dt) {
    const kit = this.kit, h = kit.heightAt, L = kit.land, see = lens(camera), dark = clamp01(((kit.lamps?.value ?? 0) - 3.4) / 2.6) * (kit.night?.() ?? 1), G = this.w.u.uGlow.value = this.glow * dark * 1.25; let nw = 0; for (const k in this.kinds) this.kinds[k].n = 0;
    for (const b of this.list) {
      if (!b.show || b.ours && !this.homely || b.down >= 1) { b._trail = null; continue; } const K = this.sizes[b.kind], S = this.kinds[b.kind], far = this.far[b.kind];
      const d = see(b.x, b.y + 2, b.z, K.long * 0.6, far); b._seen = d; b.y = b.lift ?? Math.max(0, h(b.x, b.z)); b._n += (b.nets - b._n) * Math.min(1, dt * 6); b._w += (b.wave - b._w) * Math.min(1, dt * 6);
      if (d >= 0 && S.n < S.most) {
        const n = S.n++, o = n * 4, t = time + b.own * 60, small = 9 / K.long; if ((b._t += dt) > 1.5) { b._t = 0; b._l = (L.litAt?.(b.x, b.z) ?? 1) * 255; b._o = (L.openAt?.(b.x, b.z) ?? 1) * 255; }
        const A = S.at.array, H = S.how.array, W = S.look.array; A[o] = b.x + MID; A[o + 1] = b.y + K.draught * (1 - b.deep) * 0.75 - K.draught * 0.45 - b.down * (K.high + 1.5) + 0.05 * Math.sin(t * 1.3); A[o + 2] = b.z + MID; A[o + 3] = b.h;
        H[o] = (0.035 * Math.sin(t * 1.1) + 0.02 * Math.sin(t * 2.3)) * small + b.down * 0.5 * (b.own < 0.5 ? 1 : -1) + (b.heel ?? 0); H[o + 1] = 0.012 * Math.sin(t * 0.9 + 1) * small + (b.kind === 'longboat' || b.kind === 'gunboat' || b.kind === 'fisher' ? Math.min(b.v, 20) * 0.0032 : 0) + b.down * 0.35 + (b.tip ?? 0); H[o + 2] = b._n; H[o + 3] = b._w;
        W[o] = LOADS[b.load] ?? 0; W[o + 1] = b.own; W[o + 2] = clamp01(b.burn * 1.4); W[o + 3] = b.crew && b.burn < 0.4 && b.down < 0.05 ? 1 : 0; S.shade.array[n * 2] = b._l; S.shade.array[n * 2 + 1] = b._o;
      }
      if (b.burn > 0.02 && b.down < 0.9 || b._fire) { const F = kit.scenery.fires; if (F) { if (b.burn > 0.02 && b.down < 0.9) { const f = b._fire ??= F.put({ x: b.x, z: b.z, y: b.y + 1, wide: K.wide * 0.8 + 1.2, high: 5 + K.long * 0.22, smoke: 0.4 + K.long / 60 }); f.x = b.x; f.z = b.z; f.y = b.y + 1 - b.down * K.high; f.k = b.burn * (1 - b.down); } else { F.drop(b._fire); b._fire = null; } } }
      // (its wake: the way it came, a point every so many metres)
      const wx = -Math.sin(b.h), wz = -Math.cos(b.h), sx = b.x - wx * K.long * 0.46, sz = b.z - wz * K.long * 0.46, step = Math.max(6, Math.min(24, b.v * 2.6 + K.long * 0.1)); let P = b._trail;
      if (b.v < 0.4 && !P) continue; if (P && hyp(P[0] - sx, P[1] - sz) > 90) P = null; if (!P) { P = b._trail = new Float32Array(SEG * 2 + 2); for (let i = 0; i <= SEG; i++) { P[i * 2] = sx - wx * step * i; P[i * 2 + 1] = sz - wz * step * i; } b._s = step; b._k = 0; }
      if (hyp(P[2] - sx, P[3] - sz) > b._s + step * 0.02) { P.copyWithin(2, 0, SEG * 2); b._s = step; } P[0] = sx; P[1] = sz; b._k += (Math.min(1.2, b.v / (4 + K.long * 0.09)) - b._k) * Math.min(1, dt * 0.8 + (b._k === 0 ? 1 : 0)); if (b._k < 0.02 && b.v < 0.4) { b._trail = null; continue; }
      if (nw >= WAKES || see(b.x - wx * 160, b.y, b.z - wz * 160, 260, G > 0.02 ? 12000 : 5000) < 0) continue;
      const Q = this.w.p.array, O = this.w.on.array, E = this.w.like.array; let long = 0, o = nw * (SEG + 1) * 2; nw++;
      for (let i = 0; i <= SEG; i++) {
        const x = P[i * 2], z = P[i * 2 + 1], a = Math.max(0, i - 1), c = Math.min(SEG, i + 1); let dx = P[a * 2] - P[c * 2], dz = P[a * 2 + 1] - P[c * 2 + 1]; const l = hyp(dx, dz) || 1; dx /= l; dz /= l; if (i) long += hyp(P[i * 2 - 2] - x, P[i * 2 - 1] - z);
        const wide = Math.min(K.wide * 0.55 + 0.6 + 0.17 * long, 13 + K.wide * 1.9), y = (i === 0 ? b.y : Math.max(0, h(x, z))) + 0.25, left = 1 - (i / SEG) ** 3;
        for (let s = -1; s < 2; s += 2) { Q[o * 3] = x - dz * s * wide + MID; Q[o * 3 + 1] = y; Q[o * 3 + 2] = z + dx * s * wide + MID; O[o * 4] = s; O[o * 4 + 1] = long; O[o * 4 + 2] = wide; O[o * 4 + 3] = b.own; E[o * 4] = b._k * (1 - b.down); E[o * 4 + 1] = clamp01(b.deep) * Math.min(1, 0.35 + K.long / 70); E[o * 4 + 2] = left; E[o * 4 + 3] = K.wide * 0.55; o++; }
      }
    }
    for (const k in this.kinds) { const S = this.kinds[k]; S.g.instanceCount = S.n; S.m.visible = S.n > 0; if (S.n) { sent(S.at, S.n); sent(S.how, S.n); sent(S.look, S.n); sent(S.shade, S.n); } }
    const W = this.w; W.m.visible = nw > 0; W.g.setDrawRange(0, nw * SEG * 6); if (nw) { const n = nw * (SEG + 1) * 2; sent(W.p, n); sent(W.on, n); sent(W.like, n); }
  }
}
export const SHADERS = [['wakes', WAKE_VERT, WAKE_FRAG]];
