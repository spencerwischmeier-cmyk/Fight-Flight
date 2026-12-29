// What is built of the line of the Highstair (act 5, RAIL): its bed and four rails, Old Nine, the Harp, the portals, sheds, signals, points and poles, and all that lights them. Where everything is: peaks-line.js; what of it is hit:
// peaks-rail-solid.js; how it is painted: peaks-rail-look.js; the tunnels from inside: peaks-rail-bore.js; what runs on it: src/train.js, drawn by src/train-look.js. `build(kit)` (kit.js) is asked by peaks.js as the country is made.
// On `game.scenery`: line (= rail: src/train.js, `line`; and line.bore, see peaks-rail-bore.js), harp { n, at(i), break(i), whole(), broken }.
import { LINE, TUNNELS, NINE, HARP, SHEDS, SIGNALS, POINTS, STATIONS, BORE, at } from './peaks-line.js';
import { ARCH, NAVE, HALF, DECK, PARAPET, HORN, PIERS, PITCH, PIECES, TIES, tieLow, PORTAL, pierAt, pierGone, leg } from './peaks-rail-solid.js';
import { railLook, lampMesh, shadedHigh, BITS } from './peaks-rail-look.js';
import { shapes, STEEL, DARK } from './desert-kit.js';
import { line, trains } from '../train.js';
import { game } from '../game.js';
const MID = 32768, clamp = (v, a, b) => v < a ? a : v > b ? b : v, { sin, cos, PI, abs, hypot, floor, round } = Math;
export const STONE = [0.300, 0.284, 0.258], PALE = [0.355, 0.340, 0.312], SHADE = [0.175, 0.165, 0.150], IRON = [0.105, 0.115, 0.118], ROPE = [0.40, 0.41, 0.43], WOOD = [0.125, 0.098, 0.074], BRONZE = [0.30, 0.20, 0.085];
const CUT = 21, TRACK = 22, WIRE = 24, STEELY = 19;

// quads along the line: P(s, u, v) is a point of the country; `quad` one face with its metres; the way it looks is told by a point behind it
const F = {};
function tools(kit) {
  const T = shapes(kit); T.at(0, 0, 0, 1, 0);
  const P = (s, u, v) => { at(s, F); return [F.x + cos(F.heading) * u, F.y + v, F.z - sin(F.heading) * u]; };
  // four corners [s, u, v], what lies behind them [s, u, v], colour, metres [[a, b] x 4], kind
  const quad = (q, from, col, ab, w, c = 0) => { T.solid(...P(...from)); T.face(q.map(p => P(...p)), col, 0, ab, c, w); };
  // a box that follows the line: s0..s1, u0..u1, v0..v1
  const block = (s0, s1, u0, u1, v0, v1, col, w, { top = col, under = false, ends = true, topW = w } = {}) => {
    const m = [(s0 + s1) / 2, (u0 + u1) / 2, (v0 + v1) / 2], L = s1 - s0, U = u1 - u0;
    for (const u of [u0, u1]) quad([[s0, u, v0], [s1, u, v0], [s1, u, v1], [s0, u, v1]], m, col, [[s0, v0], [s1, v0], [s1, v1], [s0, v1]], w);
    if (ends) for (const s of [s0, s1]) quad([[s, u0, v0], [s, u1, v0], [s, u1, v1], [s, u0, v1]], m, col, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], w);
    if (top) quad([[s0, u0, v1], [s1, u0, v1], [s1, u1, v1], [s0, u1, v1]], m, top, [[0, 0], [L, 0], [L, U], [0, U]], topW); if (under) quad([[s0, u0, v0], [s1, u0, v0], [s1, u1, v0], [s0, u1, v0]], m, col, [[0, 0], [L, 0], [L, U], [0, U]], w);
  };
  const deck = (s0, s1, half = 29, bare = 0.7) => quad([[s0, -half, -0.35], [s1, -half, -0.35], [s1, half, -0.35], [s0, half, -0.35]], [(s0 + s1) / 2, 0, -9], STONE, [[s0 % 4000, -half], [s0 % 4000 + s1 - s0, -half], [s0 % 4000 + s1 - s0, half], [s0 % 4000, half]], TRACK + bare);
  return { T, P, quad, block, deck };
}
const inside = s => { for (const t of TUNNELS) if (s > t.from + 1 && s < t.to - 1) return true; return false; };

// ---- the bed, forty-nine kilometres of it, with its shoulders of broken stone; poles and wires beside it
function* bed(kit) {
  const { T, quad, deck } = tools(kit), h = kit.heightAt, over = (s, u) => { const p = LINE.place(s, u, 0, F); return h(p.x, p.z) - p.y; }; let n = 0;
  // Where the hill falls away beside it, a wall of great stones with buttresses holds the bed up; where it was cut into the hill, a lower one keeps the hill back. (Behind them the squares of the land come to its edge as they please.)
  function walls(s0, s1, e) {
    const m = (s0 + s1) / 2, f0 = LINE.flatAt(s0), f1 = LINE.flatAt(s1), d = Math.min(over(m, e * (LINE.flatAt(m) + 26)), over(s0, e * (f0 + 30))), up = Math.max(over(m, e * (LINE.flatAt(m) + 20)), over(s1, e * (f1 + 20)));
    if (d < -7) {
      const a0 = e * (f0 + 4), a1 = e * (f1 + 4), low = Math.max(-46, Math.min(over(s0, e * (f0 + 9)), over(s1, e * (f1 + 9)), over(m, e * (LINE.flatAt(m) + 9))) - 7), lean = 0.10 * -low, b = [m, 0, -8], T1 = 1.5;
      quad([[s0, a0 + e * lean, low], [s1, a1 + e * lean, low], [s1, a1, T1], [s0, a0, T1]], b, STONE, [[s0, low], [s1, low], [s1, T1], [s0, T1]], CUT + 0.4); quad([[s0, a0, T1], [s1, a1, T1], [s1, a1 - e * 1.8, T1], [s0, a0 - e * 1.8, T1]], b, STONE, [[s0, 0], [s1, 0], [s1, 1.8], [s0, 1.8]], CUT + 0.8);
      quad([[s0, a0 - e * 1.8, T1], [s1, a1 - e * 1.8, T1], [s1, a1 - e * 1.8, -1.2], [s0, a0 - e * 1.8, -1.2]], [m, e * 400, 0], STONE, [[s0, T1], [s1, T1], [s1, -1.2], [s0, -1.2]], CUT + 0.4); quad([[s0, a0 - e * 1.8, -1.2], [s1, a1 - e * 1.8, -1.2], [s1, a1 - e * 14, -0.9], [s0, a0 - e * 14, -0.9]], [m, 0, -30], STONE, [[s0 % 4000, 40], [s0 % 4000 + s1 - s0, 40], [s0 % 4000 + s1 - s0, 52], [s0 % 4000, 52]], TRACK + 0.3);
      if (low < -15) for (const s of [s0 + (s1 - s0) * 0.25, s0 + (s1 - s0) * 0.75]) { const A = e * ((f0 + f1) / 2 + 4), o = A + e * (3.4 + lean), i = A + e * 1.2; for (const q of [-1, 1]) quad([[s + q * 2, A - e, low], [s + q * 2, o, low], [s + q * 2, i, -1.4], [s + q * 2, A - e, -1.4]], [s, A, low / 2], STONE, [[0, low], [4 + lean, low], [2, -1.4], [0, -1.4]], CUT + 0.45); quad([[s - 2, o, low], [s + 2, o, low], [s + 2, i, -1.4], [s - 2, i, -1.4]], [s, 0, low / 2], PALE, [[0, low], [4, low], [4, -1.4], [0, -1.4]], CUT + 0.45); quad([[s - 2, i, -1.4], [s + 2, i, -1.4], [s + 2, A - e, 0], [s - 2, A - e, 0]], [s, A, -20], PALE, [[0, 0], [4, 0], [4, 2], [0, 2]], CUT + 0.8); }
    } else if (up > 9) {
      const a0 = e * (f0 - 1.5), a1 = e * (f1 - 1.5), T1 = 8.5, b = [m, e * 400, 3]; quad([[s0, a0, -2.4], [s1, a1, -2.4], [s1, a1 + e * 0.9, T1], [s0, a0 + e * 0.9, T1]], b, STONE, [[s0, -2.4], [s1, -2.4], [s1, T1], [s0, T1]], CUT + 0.55); quad([[s0, a0 + e * 0.9, T1], [s1, a1 + e * 0.9, T1], [s1, a1 + e * 10, T1 + 3.5], [s0, a0 + e * 10, T1 + 3.5]], [m, e * 45, -40], SHADE, [[s0, 0], [s1, 0], [s1, 9], [s0, 9]], CUT + 0.8);
    }
  }
  const cuts = [0, LINE.length]; for (const k of LINE.kinds) cuts.push(k.from, k.to); cuts.sort((a, b) => a - b);
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1], b = cuts[i], m = (a + b) / 2, k = LINE.kind(m); if (b - a < 1 || k.kind === 'viaduct' || k.kind === 'tunnel') continue; const N = Math.ceil((b - a) / 48);
    for (let j = 0; j < N; j++) {
      const s0 = a + (b - a) * j / N, s1 = a + (b - a) * (j + 1) / N; deck(s0, s1, 28, k.kind === 'station' || k.kind === 'shed' ? 0.7 : 0.3);
      if (k.kind === 'ground') for (const e of [-1, 1]) walls(s0, s1, e);
      for (const e of [-1, 1]) quad([[s0, e * 28, -0.35], [s1, e * 28, -0.35], [s1, e * 33, -3.4], [s0, e * 33, -3.4]], [(s0 + s1) / 2, 0, -9], STONE, [[s0 % 4000, 28], [s0 % 4000 + s1 - s0, 28], [s0 % 4000 + s1 - s0, 34], [s0 % 4000, 34]], TRACK + 0.3);
      if (++n % 12 === 0) yield;
    }
  }
  yield* T.doneSoft('the line', 8500, kit.railMat); kit.list.at(-1).still = true; kit.list.at(-1).own = false; yield;
}
// what stands beside it and is only seen from near: poles with their wires, a low wall on the valley's side, stones that count the kilometres
function* beside(kit, W) {
  const { T, P, quad } = W, h = kit.heightAt; let n = 0;
  for (let s = 60; s < LINE.length; s += 64) {
    if (inside(s) || s > HARP.from - 20 && s < HARP.to + 20 || SHEDS.some(q => s > q.from - 5 && s < q.to + 5) || s < 1600) continue;
    at(s, F); const c = cos(F.heading), q = sin(F.heading), l = h(F.x - c * 70, F.z + q * 70), r = h(F.x + c * 70, F.z - q * 70), up = l > r ? -1 : 1, u = up * 29.5, on = up;          // (poles on the mountain's side, the wall on the valley's)
    const foot = P(s, on * 29.5, -0.6), top = P(s, on * 29.5, 9.4); T.bar(foot, top, 0.17, WOOD, 1); for (const v of [8.1, 9.0]) T.bar(P(s, on * 29.5 - 1.3, v), P(s, on * 29.5 + 1.3, v), 0.09, WOOD, 1);
    const e = Math.min(s + 64, LINE.length); if (!inside(e) && !inside(s + 32)) for (const v of [8.2, 9.1]) for (const d of [-1.1, 1.1]) { const a = P(s, on * 29.5 + d, v), m = P(s + 32, on * 29.5 + d, v - 0.8), b = P(e, on * 29.5 + d, v); for (const [p, w] of [[a, m], [m, b]]) { T.solid(p[0], p[1] - 9, p[2]); T.face([[p[0], p[1] - 0.12, p[2]], [w[0], w[1] - 0.12, w[2]], [w[0], w[1] + 0.12, w[2]], [p[0], p[1] + 0.12, p[2]]], [0.05, 0.05, 0.05], 0, [[0, -0.12], [32, -0.12], [32, 0.12], [0, 0.12]], 1, WIRE); } }
    if (++n % 14 === 0) yield;
  }
  void quad; yield;
}

// ---- Old Nine: nine round arches of stone at the Door
function* oldNine(kit, W) {
  const { T, P, quad, block, deck } = W, h = kit.heightAt, { r, crown, spring } = ARCH, N = 12, ground = (s, u) => { const p = P(s, u, 0); return h(p[0], p[2]) - p[1]; };
  const arc = j => { const a = PI * j / N; return [-r * cos(a), spring + r * sin(a)]; };
  for (let k = 0; k < NINE.spans; k++) {
    const m = NINE.from + ARCH.pitch * (k + 0.5), X = ARCH.pitch / 2;
    for (const e of [-1, 1]) {
      for (let j = 0; j < N; j++) { const [x0, y0] = arc(j), [x1, y1] = arc(j + 1), back = [m, 0, spring]; quad([[m + x0, e * HALF, y0], [m + x1, e * HALF, y1], [m + x1, e * HALF, PARAPET], [m + x0, e * HALF, PARAPET]], back, STONE, [[m + x0, y0], [m + x1, y1], [m + x1, PARAPET], [m + x0, PARAPET]], CUT + 0.1);
        const o = (r + 2.6) / r, X0 = x0 * o, X1 = x1 * o, Y0 = spring + (y0 - spring) * o, Y1 = spring + (y1 - spring) * o, w = HALF + 0.5; quad([[m + x0, e * w, y0], [m + x1, e * w, y1], [m + X1, e * w, Y1], [m + X0, e * w, Y0]], back, PALE, [[j * 3.3, 0], [j * 3.3 + 3.3, 0], [j * 3.3 + 3.3, 1.9], [j * 3.3, 1.9]], CUT + 0.6);          // (the ring of the arch, half a metre proud)
        quad([[m + X0, e * w, Y0], [m + X1, e * w, Y1], [m + X1, e * HALF, Y1], [m + X0, e * HALF, Y0]], [m, e * w, spring], PALE, [[0, 0], [3, 0], [3, 0.5], [0, 0.5]], CUT + 0.6); }
      for (const q of [-1, 1]) quad([[m + q * r, e * HALF, spring], [m + q * X, e * HALF, spring], [m + q * X, e * HALF, PARAPET], [m + q * r, e * HALF, PARAPET]], [m, 0, spring], STONE, [[m + q * r, spring], [m + q * X, spring], [m + q * X, PARAPET], [m + q * r, PARAPET]], CUT + 0.1);
    }
    for (let j = 0; j < N; j++) { const [x0, y0] = arc(j), [x1, y1] = arc(j + 1); quad([[m + x0, -HALF, y0], [m + x1, -HALF, y1], [m + x1, HALF, y1], [m + x0, HALF, y0]], [m + x0 * 2, 0, spring + (y0 - spring) * 2 + 1], SHADE, [[-HALF, j * 6.2], [-HALF, j * 6.2 + 6.2], [HALF, j * 6.2 + 6.2], [HALF, j * 6.2]], CUT + 0.7); }
    for (let i = 0; i < 2; i++) deck(m - X + X * i, m + X * i, HALF - 1.3);
    for (const e of [-1, 1]) { block(m - X, m + X, Math.min(e * (HALF - 1.4), e * (HALF + 0.35)), Math.max(e * (HALF - 1.4), e * (HALF + 0.35)), -0.6, PARAPET, STONE, CUT + 0.2, { ends: false, top: PALE, under: false }); block(m - X, m + X, Math.min(e * HALF, e * (HALF + 1.1)), Math.max(e * HALF, e * (HALF + 1.1)), -3.4, -1.9, PALE, CUT + 0.8, { ends: false, under: true }); }
    yield;
  }
  for (let k = 0; k <= NINE.spans; k++) {
    const s = NINE.from + ARCH.pitch * k, t0 = ARCH.thick / 2, low = Math.min(ground(s, 0), ground(s, HALF), ground(s, -HALF), ground(s - 8, HALF), ground(s + 8, HALF), ground(s - 8, -HALF), ground(s + 8, -HALF)) - 3, broad = k % 3 === 0; if (low > spring - 1) { if (k === 0 || k === NINE.spans) { const q = k ? 1 : -1; block(s + (q < 0 ? -26 : 0), s + (q < 0 ? 0 : 26), -HALF, HALF, Math.max(low, -60), PARAPET - 0.01, STONE, CUT + 0.1, { top: null }); } continue; }
    // (two shafts to a pier, and air between them: from the side one sees through, though the deck is as wide as it is)
    const H = spring - low, t1 = t0 + 0.030 * H, ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]], rows = 3; for (const g of [-1, 1]) { const out = y => HALF + 0.045 * (spring - y), into = y => NAVE - 0.02 * (spring - y), c = [s, g * 22, low + H / 2];
    for (let i = 0; i < rows; i++) for (let e = 0; e < 4; e++) { const [a, b] = ring[e], [d, f] = ring[(e + 1) % 4], y0 = low + H * i / rows, y1 = low + H * (i + 1) / rows, T0 = t1 + (t0 - t1) * i / rows, T1 = t1 + (t0 - t1) * (i + 1) / rows, U = (q, y) => g * (q > 0 ? out(y) : into(y)), l1 = e % 2 ? HALF - NAVE : 2 * T0; quad([[s + a * T0, U(b, y0), y0], [s + d * T0, U(f, y0), y0], [s + d * T1, U(f, y1), y1], [s + a * T1, U(b, y1), y1]], c, STONE, [[0, y0], [l1, y0], [l1, y1], [0, y1]], CUT + 0.15 + 0.05 * (k % 5)); }
    // (a round arch from shaft to shaft, under the great ones)
    for (let j = 0; j < 8; j++) { const a0 = PI * j / 8, a1 = PI * (j + 1) / 8, p = a => [-NAVE * cos(a), spring - 2 - NAVE + NAVE * sin(a)], A = p(a0), B = p(a1); for (const e of [-1, 1]) quad([[s + e * t0, g > 0 ? A[0] : -A[0], A[1]], [s + e * t0, g > 0 ? B[0] : -B[0], B[1]], [s + e * t0, g > 0 ? B[0] : -B[0], spring - 1], [s + e * t0, g > 0 ? A[0] : -A[0], spring - 1]], [s, 0, spring], STONE, [A, B, [B[0], spring - 1], [A[0], spring - 1]], CUT + 0.15); if (g > 0) quad([[s - t0, A[0], A[1]], [s + t0, A[0], A[1]], [s + t0, B[0], B[1]], [s - t0, B[0], B[1]]], [s, 0, spring + 30], SHADE, [[0, j * 5], [9, j * 5], [9, j * 5 + 5], [0, j * 5 + 5]], CUT + 0.7); } }
    block(s - t0 - 1, s + t0 + 1, -HALF - 1, HALF + 1, spring - 2.2, spring, PALE, CUT + 0.8, { under: true });
    if (broad) for (const e of [-1, 1]) { const a = e * HALF, b = e * (HALF + 4.2); block(s - t0 * 0.8, s + t0 * 0.8, Math.min(a, b), Math.max(a, b), low, PARAPET + 3.4, STONE, CUT + 0.35, { top: PALE }); block(s - t0 * 0.8 - 0.6, s + t0 * 0.8 + 0.6, Math.min(a - e * 0.6, b + e * 0.6), Math.max(a - e * 0.6, b + e * 0.6), PARAPET + 1.6, PARAPET + 3.0, PALE, CUT + 0.8, { under: true }); }
    if (k % 3 === 2) yield;
  }
  for (const [s0, s1] of [[NINE.from - 26, NINE.from], [NINE.to, NINE.to + 26]]) block(s0, s1, -HALF, HALF, -34, -0.4, STONE, CUT + 0.1, { top: null });
  void T; yield;
}

// ---- the Harp
const pieceOf = s => clamp(floor((s - HARP.from) / (HARP.to - HARP.from) * PIECES), 0, PIECES - 1);
function* theHarp(kit) {
  const { T, P, quad, block, deck } = tools(kit), h = kit.heightAt, bit = []; let own = 255; const mark = b => { while (bit.length < T.B.pos.length / 3) bit.push(own); own = b; };
  const step = (HARP.to - HARP.from) / 60, L = {}, M = {};
  // the deck: a flat girder of steel, thin at its edges, on it the four rails
  for (let i = 0; i < 60; i++) {
    const s0 = HARP.from + step * i, s1 = s0 + step, m = (s0 + s1) / 2, b = [m, 0, -4]; mark(pieceOf(m)); deck(s0, s1, HALF - 1.2);
    for (const e of [-1, 1]) {
      const u = e * HALF, edge = [[u, PARAPET - 0.8, u, -4.2, STEEL], [u, -4.2, e * 13, -DECK, IRON]]; for (const [a0, v0, a1, v1, col] of edge) quad([[s0, a0, v0], [s1, a0, v0], [s1, a1, v1], [s0, a1, v1]], b, col, [[s0, 0], [s1, 0], [s1, hypot(a1 - a0, v1 - v0)], [s0, hypot(a1 - a0, v1 - v0)]], STEELY + 0.2);
      quad([[s0, u, PARAPET - 0.8], [s1, u, PARAPET - 0.8], [s1, u - e * 1.2, PARAPET - 0.8], [s0, u - e * 1.2, PARAPET - 0.8]], b, PALE, [[0, 0], [step, 0], [step, 1.2], [0, 1.2]], STEELY + 0.5); quad([[s0, u - e * 1.2, PARAPET - 0.8], [s1, u - e * 1.2, PARAPET - 0.8], [s1, u - e * 1.2, -0.4], [s0, u - e * 1.2, -0.4]], [m, u, 0], STEEL, [[s0, 0], [s1, 0], [s1, 2.2], [s0, 2.2]], STEELY + 0.2);
    }
    quad([[s0, -13, -DECK], [s1, -13, -DECK], [s1, 13, -DECK], [s0, 13, -DECK]], b, IRON, [[s0, 0], [s1, 0], [s1, 26], [s0, 26]], STEELY + 0.2);
    if (i % 5 === 4) yield;
  }
  // the lyres: two legs from the floor to the deck and on into two horns; a pair of horns at either end
  for (let k = -1; k <= PIERS; k++) {
    const s = pierAt(k), end = k < 0 || k >= PIERS; mark(end ? 255 : PIECES + k);
    for (const e of [-1, 1]) {
      const g = (() => { const p = P(s, e * 46, 0); return Math.min(h(p[0], p[2]), h(p[0] + 9, p[2]), h(p[0], p[2] + 9), h(p[0] - 9, p[2]), h(p[0], p[2] - 9)) - p[1] - 4; })(), V = [HORN, 160, 146, 130, 112, 94, 76, 58, 42, 28, 15, 0]; for (let v = -60; v > g + 20; v -= 60) V.push(v); V.push(Math.min(g, -8));
      const ring = v => { const l = leg(v, L), a = l.a, c = l.c, q = 0.32 * Math.min(a, c); return [[-a, -c + q], [-a + q, -c], [a - q, -c], [a, -c + q], [a, c - q], [a - q, c], [-a + q, c], [-a, c - q]].map(([x, y]) => [s + x, e * (l.u + y), v]); };
      for (let i = 0; i + 1 < V.length; i++) { const A = ring(V[i]), B = ring(V[i + 1]), c = [s, e * (leg(V[i], L).u + leg(V[i + 1], M).u) / 2, (V[i] + V[i + 1]) / 2]; let run = 0; for (let j = 0; j < 8; j++) { const n = (j + 1) % 8, w = hypot(B[j][0] - B[n][0], B[j][1] - B[n][1]); quad([B[j], B[n], A[n], A[j]], c, STONE, [[run, V[i + 1]], [run + w, V[i + 1]], [run + w, V[i]], [run, V[i]]], CUT + 0.2, 1); run += w; } }
      // (the tip: a cap of bronze)
      const l = leg(HORN, L), tip = [s, e * l.u, HORN + 9]; { const A = ring(HORN); for (let j = 0; j < 8; j++) { const n = (j + 1) % 8; quad([A[j], A[n], tip, tip], [s, e * l.u, HORN + 1], BRONZE, [[0, 0], [1, 0], [1, 6], [0, 6]], STEELY + 0.4); } }
      // (where the deck rests on it: a shoulder)
      const q = leg(-6, L).u; block(s - 8, s + 8, Math.min(e * 24, e * (q + 5.5)), Math.max(e * 24, e * (q + 5.5)), -DECK - 6, -DECK + 1.5, PALE, CUT + 0.8, { under: true });
    }
    if (!end) for (const t of TIES) { const w = leg(t, L).u, p = P(s, 0, t); if (h(p[0], p[2]) > p[1] - 24) continue; const a = 4.6 + (t > -20 ? 1.2 : 0), n = 10, low = u => tieLow(t, u, w); for (let j = 0; j < n; j++) { const u0 = -w + 2 * w * j / n, u1 = u0 + 2 * w / n, c = [s, (u0 + u1) / 2, t - 3]; for (const o of [-1, 1]) quad([[s + o * a, u0, low(u0)], [s + o * a, u1, low(u1)], [s + o * a, u1, t], [s + o * a, u0, t]], c, STONE, [[u0, low(u0)], [u1, low(u1)], [u1, t], [u0, t]], CUT + 0.45); quad([[s - a, u0, low(u0)], [s + a, u0, low(u0)], [s + a, u1, low(u1)], [s - a, u1, low(u1)]], c, SHADE, [[0, u0], [2 * a, u0], [2 * a, u1], [0, u1]], CUT + 0.45); quad([[s - a, u0, t], [s + a, u0, t], [s + a, u1, t], [s - a, u1, t]], c, PALE, [[0, u0], [2 * a, u0], [2 * a, u1], [0, u1]], CUT + 0.45); } }
    yield;
    // the strings, parallel as a harp's, from the horn to arms that stand out from the deck
    for (const d of [-1, 1]) { if (k < 0 && d < 0 || k >= PIERS && d > 0) continue; for (let j = 0; j < 10; j++) { const S = s + d * (13 + j * 13.4), v = 30 + j * 14.4, l = leg(v, L), piece = pieceOf(S); mark(piece); for (const e of [-1, 1]) {
      const a = P(s + d * l.a * 0.6, e * l.u, v), b = P(S, e * 42.5, -1), x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], q = hypot(x, y, z), fx = -z, fz = x, fl = hypot(fx, fz), W = 1.5; for (const [ux, uy, uz] of [[0, 1, 0], [fx / fl, 0, fz / fl]]) { T.solid(a[0] - uy * 9 - fx, a[1] - 9, a[2] - fz); T.face([[a[0] - ux * W, a[1] - uy * W, a[2] - uz * W], [b[0] - ux * W, b[1] - uy * W, b[2] - uz * W], [b[0] + ux * W, b[1] + uy * W, b[2] + uz * W], [a[0] + ux * W, a[1] + uy * W, a[2] + uz * W]], ROPE, 0, [[0, -W], [q, -W], [q, W], [0, W]], 8, WIRE); }
      const u0 = e * (HALF - 1), u1 = e * 44, c = [S, e * 36, -3]; for (const o of [-1, 1]) quad([[S + o * 0.9, u0, -4.4], [S + o * 0.9, u1, -1.9], [S + o * 0.9, u1, -0.3], [S + o * 0.9, u0, -0.3]], c, STEEL, [[0, 0], [13, 1.6], [13, 4], [0, 4]], STEELY + 0.2); quad([[S - 0.9, u0, -0.3], [S + 0.9, u0, -0.3], [S + 0.9, u1, -0.3], [S - 0.9, u1, -0.3]], c, STEEL, [[0, 0], [2, 0], [2, 13], [0, 13]], STEELY + 0.2); quad([[S - 0.9, u0, -4.4], [S + 0.9, u0, -4.4], [S + 0.9, u1, -1.9], [S - 0.9, u1, -1.9]], c, IRON, [[0, 0], [2, 0], [2, 13], [0, 13]], STEELY + 0.2);
    } } }
    yield;
  }
  mark(255); const bits = { how: { value: Array.from({ length: BITS }, () => new kit.THREE.Vector4()) }, at: { value: Array.from({ length: BITS }, () => new kit.THREE.Vector3()) } }; for (let i = 0; i < PIECES; i++) { const p = P(HARP.from + (HARP.to - HARP.from) * (i + 0.5) / PIECES, 0, 0); bits.at.value[i].set(p[0] + MID, p[1], p[2] + MID); } for (let k = 0; k < PIERS; k++) { const p = P(pierAt(k), 0, 0); bits.at.value[PIECES + k].set(p[0] + MID, h(p[0], p[2]), p[2] + MID); }
  const m = T.done('The Harp', 24000, kit.land.u ? railLook(kit, bits) : undefined), g = m?.geometry; if (g) g.setAttribute('aBit', new kit.THREE.BufferAttribute(new Uint8Array(bit.slice(0, g.attributes.position.count)), 1)); if (kit.land.u) shadedHigh(kit, m); yield; return bits;          // (its corners move: no sorting of its triangles, and none of its strings is left out from afar)
}

// ---- the mouths of the tunnels: a face of cut stone with the opening in it, two towers, a cornice, and a block behind it that goes into the hill
function* portals(kit, W) {
  const { quad, block } = W, N = 16;
  for (const t of TUNNELS) for (const e of [-1, 1]) {
    const s = e < 0 ? t.from : t.to, r = t.w / 2, foot = t.h - r, W = r + PORTAL.side, H = t.h + PORTAL.top, back = [s - e * 30, 0, 40], O = 1.2, curve = []; curve.push([r, -2]); for (let j = 0; j <= N; j++) { const a = PI * j / N; curve.push([r * cos(a), foot + r * sin(a)]); } curve.push([-r, -2]);
    const edge = ([u, v]) => { if (v <= foot + 0.01) return [Math.sign(u) * W, v]; const du = u, dv = v - foot + 14, k = Math.min(W / Math.max(1e-3, abs(du)), (H - foot + 14) / Math.max(1e-3, dv)); return [du * k, foot - 14 + dv * k]; };
    for (let j = 0; j + 1 < curve.length; j++) { const a = curve[j], b = curve[j + 1], A = edge(a), B = edge(b); quad([[s, a[0], a[1]], [s, b[0], b[1]], [s, B[0], B[1]], [s, A[0], A[1]]], back, STONE, [a, b, B, A], CUT + 0.3);
      // (the ring of great stones round the opening, and the opening's own thickness)
      const g = ([u, v]) => { const y = Math.max(0, v - foot), l = v > foot ? hypot(u, y) : abs(u), k = (l + 6) / l; return v > foot ? [u * k, foot + y * k] : [u * k, v]; }, A1 = g(a), B1 = g(b); quad([[s + e * O, a[0], a[1]], [s + e * O, b[0], b[1]], [s + e * O, B1[0], B1[1]], [s + e * O, A1[0], A1[1]]], back, PALE, [[j * 6, 0], [j * 6 + 6, 0], [j * 6 + 6, 5.7], [j * 6, 5.7]], CUT + 0.9);
      quad([[s + e * O, A1[0], A1[1]], [s + e * O, B1[0], B1[1]], [s, B1[0], B1[1]], [s, A1[0], A1[1]]], [s, 0, foot], PALE, [[0, 0], [6, 0], [6, 1.2], [0, 1.2]], CUT + 0.9); quad([[s + e * O, a[0], a[1]], [s + e * O, b[0], b[1]], [s - e * 4, b[0], b[1]], [s - e * 4, a[0], a[1]]], [s, a[0] * 3, foot + (a[1] - foot) * 3 + 1], SHADE, [[0, 0], [6, 0], [6, 5], [0, 5]], CUT + 0.9); }
    for (const q of [-1, 1]) { const a = q * (r + 12), b = q * (W + 4), s0 = Math.min(s - e * 6, s + e * 7), s1 = Math.max(s - e * 6, s + e * 7); block(s0, s1, Math.min(a, b), Math.max(a, b), -14, H + 9, STONE, CUT + 0.35, { top: PALE }); block(s0 - 1.2, s1 + 1.2, Math.min(a, b) - 1.2, Math.max(a, b) + 1.2, H + 3, H + 6.5, PALE, CUT + 0.8, { under: true });          // the towers
      const w0 = q * W, w1 = q * (W + 60), back2 = [s - e * 40, q * (W + 20), -20]; quad([[s, w0, -10], [s, w1, -10], [s, w1, 6], [s, w0, H - 40]], back2, STONE, [[0, -10], [60, -10], [60, 6], [0, H - 40]], CUT + 0.3); quad([[s, w0, H - 40], [s, w1, 6], [s - e * 34, w1, 6], [s - e * 34, w0, H - 40]], [s - e * 20, q * W, -60], PALE, [[0, 0], [90, 0], [90, 34], [0, 34]], CUT + 0.8);          // wings that hold the cutting back
      for (let j = 0; j < 3; j++) { const a = s - e * 40 * j, b = s - e * 40 * (j + 1), f0 = Math.min(a, b), f1 = Math.max(a, b); quad([[f0, w0, -12], [f1, w0, -12], [f1, w0, H], [f0, w0, H]], [(f0 + f1) / 2, 0, 40], STONE, [[f0, -12], [f1, -12], [f1, H], [f0, H]], CUT + 0.3); } }
    { for (let j = 0; j < 3; j++) { const a = s - e * 40 * j, b = s - e * 40 * (j + 1), f0 = Math.min(a, b), f1 = Math.max(a, b); quad([[f0, -W, H], [f1, -W, H], [f1, W, H], [f0, W, H]], [s, 0, 0], PALE, [[f0, 0], [f1, 0], [f1, 2 * W], [f0, 2 * W]], CUT + 0.8); } block(Math.min(s, s + e * 3), Math.max(s, s + e * 3), -r - 12, r + 12, H - 5, H + 1.6, PALE, CUT + 0.8, { under: true }); block(Math.min(s + e * 1, s + e * 4), Math.max(s + e * 1, s + e * 4), -5.5, 5.5, t.h + 0.8, H - 5, PALE, CUT + 0.95, { under: true }); }          // roof, cornice, keystone
    for (let k = -4; k <= 4; k++) { const p = LINE.place(s + e * 3.6, k * (r + 8) / 4.5, H - 6.5); kit.railLamps.push([p.x, p.y, p.z, t.great ? 3.4 : 2.6, [1.0, 0.66, 0.32], 1.5]); }
    yield;
  }
  yield;
}

// ---- snow sheds: great frames of timber and steel over the line, boarded on the mountain's side and above, open to the valley
function* sheds(kit, W) {
  const { T, P, quad, block } = W, h = kit.heightAt;
  for (const d of SHEDS) {
    const n = round((d.to - d.from) / 24), L = (d.to - d.from) / n, w = d.w / 2, m = d.side; for (let i = 0; i <= n; i++) {
      const s = d.from + L * i, a = P(s, -m * w, 0), low = Math.min(-3, h(a[0], a[2]) - a[1] - 2); block(s - 1.6, s + 1.6, -m * w - 1.6, -m * w + 1.6, low, d.h - 12, WOOD, 1, { top: null }); block(s - 1.6, s + 1.6, m * w - 1.6, m * w + 1.6, -3, d.h + 6, WOOD, 1, { top: null });
      for (const [u0, v0, u1, v1, r] of [[-m * (w + 8), d.h - 14, m * (w + 4), d.h + 4, 1.5], [-m * w, d.h - 44, -m * (w - 34), d.h - 9, 1.1], [m * w, d.h - 40, m * (w - 34), d.h - 1, 1.1]]) { const A = P(s, u0, v0), B = P(s, u1, v1); T.bar(A, B, r, WOOD, 1); }
      if (i < n) { const c = [s + L / 2, 0, 40]; quad([[s, -m * (w + 9), d.h - 12.5], [s + L, -m * (w + 9), d.h - 12.5], [s + L, m * (w + 9), d.h + 7], [s, m * (w + 9), d.h + 7]], [s + L / 2, 0, 0], [0.16, 0.135, 0.11], [[s, 0], [s + L, 0], [s + L, 118], [s, 118]], CUT + 0.5); quad([[s, -m * (w + 9), d.h - 13.5], [s + L, -m * (w + 9), d.h - 13.5], [s + L, m * (w + 9), d.h + 6], [s, m * (w + 9), d.h + 6]], [s + L / 2, 0, 400], [0.075, 0.062, 0.05], [[s, 0], [s + L, 0], [s + L, 118], [s, 118]], 1);
        quad([[s, m * (w + 1), -3], [s + L, m * (w + 1), -3], [s + L, m * (w + 1), d.h + 5], [s, m * (w + 1), d.h + 5]], [s + L / 2, m * (w + 40), 40], [0.09, 0.075, 0.06], [[s, 0], [s + L, 0], [s + L, 118], [s, 118]], 1); const g0 = P(s, 0, 0), g1 = P(s + L, 0, 0); void g0; void g1; void c; block(s, s + L, -m * w - 1, -m * w + 1, 34, 36.5, WOOD, 1, { ends: false }); }
      if (i % 5 === 4) yield;
    }
  }
  yield;
}

// ---- signals and points: masts of lattice with an arm and a lamp; their lamps are `lamps` below
const MAST = 11.5;
function* masts(kit, W) {
  const { T, P } = W;
  for (const q of SIGNALS) { if (inside(q.s)) continue; for (const e of [-1, 1]) { const a = P(q.s, e * q.off, -0.6), b = P(q.s, e * q.off, MAST + 1.5); T.bar(a, b, 0.42, IRON, STEELY + 0.1); T.bar(P(q.s, e * (q.off - 3.4), MAST), P(q.s, e * (q.off + 0.6), MAST), 0.42, [0.42, 0.055, 0.035], 1); const c = P(q.s, e * q.off, MAST); T.put(c[0], c[2], 0, 0, c[1]).box(0, 0, -1.5, 0.9, 1.3, 1.3, DARK, 1); T.at(0, 0, 0, 1, 0); } }
  // (the points themselves: two tracks that cross from one side to the other, each a strip with its own sleepers and rails)
  yield; for (const p of POINTS) for (const e of [-1, 1]) for (let i = 0; i < 12; i++) { const at1 = k => { const u = k / 12; return -14 * e + 28 * e * u * u * (3 - 2 * u); }, a = p.s + 160 * i / 12, b = p.s + 160 * (i + 1) / 12, c0 = at1(i), c1 = at1(i + 1), y = -0.14 - (e > 0 ? 0 : 0.05); W.quad([[a, c0 - 4, y], [b, c1 - 4, y], [b, c1 + 4, y], [a, c0 + 4, y]], [(a + b) / 2, 0, -9], STONE, [[a % 4000, 10], [a % 4000 + b - a, 10], [a % 4000 + b - a, 18], [a % 4000, 18]], TRACK + 0.3); }
  yield; for (const p of POINTS) { const a = P(p.s + 80, p.side * p.off, -0.6), b = P(p.s + 80, p.side * p.off, 4.4); T.bar(a, b, 0.3, IRON, STEELY + 0.1); T.put(b[0], b[2], 0, 0, b[1]).box(0, 0, -0.9, 0.9, 1.6, 1.6, DARK, 1); T.at(0, 0, 0, 1, 0); }
  yield;
}
const RED = [1.0, 0.10, 0.03], GREEN = [0.12, 1.0, 0.42], AMBER = [1.0, 0.62, 0.22], WHITE = [1.0, 0.90, 0.72];
function lamps(kit, bits) {
  const fixed = kit.railLamps, moving = SIGNALS.length * 2 + POINTS.length, L = kit.railGlow = lampMesh(kit, fixed.length + moving + 40, kit.railDim); let shown = -1, beat = 0;
  kit.add(L.m, { see: 30000, x: 0, z: 0, r: 26000 }); const put = (i, x, y, z, size, c, k) => { L.at.setXYZW(i, x + MID, y, z + MID, size); L.hue.setXYZW(i, c[0], c[1], c[2], k); };
  const lay = () => { let n = 0; for (const f of fixed) { if (f[6] !== undefined && bits && bits.how.value[f[6]].w > 0) continue; put(n++, f[0], f[1], f[2], f[3], f[4], f[5]); }
    for (const q of SIGNALS) { if (inside(q.s)) continue; const c = line.colour(q); if (c === 'out') continue; for (const e of [-1, 1]) { const p = LINE.place(q.s, e * (q.off - 3.4 * 0), MAST - 0.3); put(n++, p.x, p.y, p.z, 1.7, c === 'red' ? RED : GREEN, 4.2); } }
    for (const p of line.points) if (!p.dark) put(n++, p.lamp.x, p.lamp.y, p.lamp.z, 1.7, p.set ? RED : WHITE, 3.8);
    L.g.instanceCount = n; L.at.needsUpdate = L.hue.needsUpdate = true; };
  return (time, dt) => { if ((beat -= dt) > 0 && shown === line.changed) return; beat = 0.5; shown = line.changed; lay(); };
}

export function* build(kit) {
  kit.railLamps = []; kit.railDim = { value: 1 }; kit.railMat = kit.land.u ? railLook(kit) : undefined; const S = kit.scenery; S.line = S.rail = line; line.clear();
  const part = function* (name, it) { kit.part = name; return yield* it; };
  const keep = (m, high = false) => { const q = kit.list.at(-1); q.still = true; q.own = false; if (high && kit.land.u) shadedHigh(kit, m); }, great = tools(kit), small = tools(kit);          // (three draws for all of it, and the Harp: what is great and seen from afar, what is small and seen from near, the bed)
  yield* part('bed', bed(kit)); yield* part('nine', oldNine(kit, great)); yield* part('portals', portals(kit, great)); yield* part('sheds', sheds(kit, great)); keep(yield* part('great', great.T.doneSoft('Old Nine, mouths and sheds', 15000, kit.railMat)), true); yield;
  const bits = yield* part('harp', theHarp(kit)); yield* part('masts', masts(kit, small)); yield* part('beside', beside(kit, small)); keep(yield* part('small', small.T.doneSoft('beside the line', 3000, kit.railMat))); yield; kit.part = 'rest';
  // lamps: two at each tip of the Harp's horns, a row along its deck and along Old Nine
  for (let k = -1; k <= PIERS; k++) for (const e of [-1, 1]) for (const v of [HORN + 9.5, 60]) { const s = pierAt(k), p = LINE.place(s, e * (leg(Math.min(v, HORN)).u + (v < 100 ? 5 : 0)), v); kit.railLamps.push([p.x, p.y, p.z, v > 100 ? 4.5 : 2.6, v > 100 ? RED : AMBER, v > 100 ? 3 : 2, k < 0 || k >= PIERS ? undefined : PIECES + k]); }
  for (let s = HARP.from + 14; s < HARP.to; s += 28.3) for (const e of [-1, 1]) { const p = LINE.place(s, e * (HALF + 0.8), 2.2); kit.railLamps.push([p.x, p.y, p.z, 2.0, AMBER, 1.5, pieceOf(s)]); }
  for (let s = NINE.from + 28; s < NINE.to; s += 28) for (const e of [-1, 1]) { const p = LINE.place(s, e * (HALF + 0.6), 4.2); kit.railLamps.push([p.x, p.y, p.z, 1.8, AMBER, 1.4]); }
  for (const t of STATIONS) void t;
  const glow = kit.land.u ? lamps(kit, bits) : () => {}; yield;
  // the Harp that falls: a piece drops, turning a little, until the valley has it; a pier follows when the deck on both its sides is gone
  const fall = Array.from({ length: BITS }, () => ({ v: 0, t: -1 })), H = bits.how.value, h = kit.heightAt;
  S.harp = { n: PIECES, at(i) { const s = HARP.from + (HARP.to - HARP.from) * (i + 0.5) / PIECES, p = LINE.place(s); return { x: p.x + MID, y: p.y, z: p.z + MID, s }; }, break(i) { return line.breakHarp(i); }, whole() { line.harp.fill(-1); line.clear(); }, get broken() { let n = 0; for (const t of line.harp) if (t >= 0) n++; return n; } };
  const deep = i => { const s = i < PIECES ? HARP.from + (HARP.to - HARP.from) * (i + 0.5) / PIECES : pierAt(i - PIECES), p = LINE.place(s); return p.y - h(p.x, p.z); }, far = [];
  kit.each((camera, time, dt) => {
    line.scene = camera; kit.railDim.value = 0.35 + 0.30 * Math.min(6.6, kit.lamps?.value ?? 0); glow(time, dt);          // (0.35 by day, over 2 in the dark)
    for (let i = 0; i < BITS; i++) {
      const on = i < PIECES ? line.harp[i] >= 0 : !!pierGone(i - PIECES), f = fall[i], b = H[i]; if (!on) { if (b.w) { b.set(0, 0, 0, 0); f.t = -1; f.v = 0; line.changed++; } continue; } if (f.t < 0) { f.t = 0; f.v = 0; b.w = 1; f.a = (Math.random() - 0.5) * 0.10; f.b = (Math.random() - 0.5) * 0.16; f.wait = i < PIECES ? 0 : 0.8; line.changed++; crash(i, false); }
      if (f.t > 14) continue; f.t += dt; const D = far[i] ??= deep(i); if (f.t < f.wait) continue; if (i < PIECES) { if (b.x < D - 6) { f.v += 9.8 * dt; b.x = Math.min(D - 6, b.x + f.v * dt); b.y += f.a * dt * 2; b.z += f.b * dt * 2; if (b.x >= D - 6) crash(i, true); } } else { f.v += 5.0 * dt; const was = b.x; b.x = Math.min(500, b.x + f.v * dt); b.y += f.a * 0.6 * dt; b.z += f.b * 0.4 * dt; if (floor(was / 60) !== floor(b.x / 60) && b.x < 480) crash(i, true); }          // (a pier goes down into its own dust)
    }
  });
  // (its dust, by the fight's own)
  const crash = (i, down) => { const C = game.combat; if (!C) return; const s = i < PIECES ? HARP.from + (HARP.to - HARP.from) * (i + 0.5) / PIECES : pierAt(i - PIECES), p = LINE.place(s), P = C.player.pos, x = p.x + MID, z = p.z + MID, wx = x + 65536 * round((P.x - x) / 65536), wz = z + 65536 * round((P.z - z) / 65536), v = new kit.THREE.Vector3(); for (let j = 0; j < (down ? 9 : 5); j++) { v.set(wx + (Math.random() - 0.5) * 130, down ? h(p.x, p.z) + 8 : p.y - 5, wz + (Math.random() - 0.5) * 130); C._spawn?.('dust', v, (Math.random() - 0.5) * 30, down ? 16 + 20 * Math.random() : 3, (Math.random() - 0.5) * 30, 7 + 4 * Math.random(), 26, down ? 150 : 70); } if (down) { v.set(wx, h(p.x, p.z) + 10, wz); C.groundBlast?.(v, 2.4); C.emit?.('harp:down', i); } else C.emit?.('harp:break', i); };
  kit.later(() => { game.combat?.trains?.clear(); line.clear(); line.bore = line.scene = null; });
  if (game.combat) trains(game.combat); try { const m = await_(kit); if (m) yield m; } catch (e) { console.warn('The tunnels have no inside:', e.message); }
}
// (what comes after: the tunnels' insides and the trains' looks. Either may be missing and the line still stands)
const await_ = kit => Promise.all([import('./peaks-rail-bore.js').then(m => m.build?.(kit)).catch(e => console.warn('rail-bore', e.message)), import('../train-look.js').then(m => m.show?.(kit)).catch(e => console.warn('train-look', e.message)), import('./peaks-rail-rocks.js').then(m => m.build?.(kit)).catch(e => console.warn('rail-rocks', e.message))]);
void BORE; void PITCH;
