// Halcyon's shapes: Smokeholm's (fire-kit.js: hulls, pylons, booms of true beams) and what a city needs more: beams between any two points, roads that run along a line with their edges and undersides, numbers painted on steel; and `hang`, which puts a place up in the city's own paint (city-works-look.js).
import { shapes as sooty, dice, mul, TAU, STEELY, PLAIN, PANEL } from './fire-kit.js';
import { cityMaterial } from './city-works-look.js';
import { InSight, tidying } from '../in-sight.js';
export { dice, mul, TAU, STEELY, PLAIN, PANEL };
export const ROAD = 31, STONE = 33, BOXES = 34, STEEL = 35, ROOMS = 36, SHINES = 37;
export const LIMESTONE = [0.40, 0.375, 0.325], GRANITE = [0.235, 0.232, 0.228], PALE = [0.46, 0.455, 0.435], CONCRETE = [0.30, 0.295, 0.28], ASPHALT = [0.07, 0.07, 0.075], IRON = [0.050, 0.052, 0.056], VERDIGRIS = [0.16, 0.30, 0.25], SLATE = [0.10, 0.105, 0.115], GILT = [0.55, 0.36, 0.07], WHITE = [0.62, 0.615, 0.59], GLASS = [0.030, 0.036, 0.042], BRICK = [0.21, 0.090, 0.058];
export const SODIUM = [1, 0.60, 0.25], WARM = [1, 0.72, 0.42], COLD = [0.80, 0.90, 1], RED = [1, 0.09, 0.05], GREEN = [0.12, 1, 0.42];
export function shapes(kit) {
  const T = sooty(kit);
  // a beam from p to q ([u, y, v]), w wide and h high at p (w1, h1 at q): four sides, shut at its ends with `ends`
  T.beam = (p, q, w, h, col, { w1 = w, h1 = h, kind = STEEL, c = 60, glow = 0, up0 = 0, ends = false, bare = false } = {}) => {          // (bare: nobody sees its top)
    const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], l = Math.hypot(dx, dy, dz) || 1; let ax = -dz, az = dx; const m = Math.hypot(ax, az); if (m < l * 0.02) { ax = 0; az = 1; } else { ax /= m; az /= m; } let bx = (dy * az) / l, by = (dz * ax - dx * az) / l, bz = -(dy * ax) / l; if (by < 0 || Math.abs(by) < 1e-6 && bx < 0) { bx = -bx; by = -by; bz = -bz; }
    const at = (e, s, t) => { const o = e ? q : p, W = (e ? w1 : w) / 2 * s, H = (e ? h1 : h) / 2 * t; return [o[0] + ax * W + bx * H, o[1] + by * H, o[2] + az * W + bz * H]; }, mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2]; T.solid(...mid);
    const steep = Math.abs(dy) > 0.6 * l, uv = b => steep ? [[0, up0 + p[1]], [0, up0 + q[1]], [b, up0 + q[1]], [b, up0 + p[1]]] : [[0, 0], [l, 0], [l, b], [0, b]];
    for (const s of [-1, 1]) T.face([at(0, s, -1), at(1, s, -1), at(1, s, 1), at(0, s, 1)], col, glow, uv(h), c, kind); for (const s of bare ? [-1] : [-1, 1]) T.face([at(0, -1, s), at(1, -1, s), at(1, 1, s), at(0, 1, s)], col, glow, uv(w), c, kind);
    if (ends) for (const e of [0, 1]) T.face([at(e, -1, -1), at(e, 1, -1), at(e, 1, 1), at(e, -1, 1)], col, 0, [[0, 0], [w, 0], [w, h], [0, h]], c, kind); return T;
  };
  // a road along points [x, y, z, metres along] of the frame that is set: its surface (type: city-works-look.js, 31), its edges `edge` deep with a wall `wall` high, its underside; way: the frame's own turn; lit: how brightly its lamps shine on it
  T.way = (L, half, type, { edge = 1.6, wall = 1.0, col = CONCRETE, under = mul(CONCRETE, 0.55), kind = 12.4, c = 1, a = 0, lit = 1, from = 0, upto = L.length - 1 } = {}) => {
    const C = Math.cos(a), S = Math.sin(a), n = i => { const p = L[Math.max(0, i - 1)], q = L[Math.min(L.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1; return [(q[0] - p[0]) / l, (q[2] - p[2]) / l]; }; let was = null;
    const put = (i, off) => { const p = L[i], [dx, dz] = n(i), P = (t, y) => [p[0] - dz * t, p[1] + y + off, p[2] + dx * t]; return { l: P(-half, 0), r: P(half, 0), lt: P(-half, wall), rt: P(half, wall), lb: P(-half * 0.98, -edge), rb: P(half * 0.98, -edge), s: p[3], d: [dx * C - dz * S, dx * S + dz * C] }; };
    // (in pieces of eight, each a hair higher or lower than the last, so that only those in the picture are drawn: whatever shares a corner is one thing to in-sight.js)
    for (let i = from; i <= upto; i++) { const p = L[i], k = i - from, off = (Math.floor(Math.max(0, k - 1) / 8) & 1) * 0.03, now = put(i, off); if (k > 1 && (k - 1) % 8 === 0) was = put(i - 1, off);
      if (was) { const w = was, d = now.d, m = [(p[0] + L[i - 1][0]) / 2, (p[1] + L[i - 1][1]) / 2, (p[2] + L[i - 1][2]) / 2], num = Math.round(half * 10) + 1000 * type;
        T.solid(m[0], m[1] - 99, m[2]).face([w.l, now.l, now.r, w.r], [d[0], d[1], lit], 0, [[w.s, -half], [now.s, -half], [now.s, half], [w.s, half]], num, ROAD + 0.4); T.solid(...m).face([w.lb, now.lb, now.lt, w.lt], col, 0, [[w.s, -edge], [now.s, -edge], [now.s, wall], [w.s, wall]], c, kind).face([w.rb, now.rb, now.rt, w.rt], col, 0, [[w.s, -edge], [now.s, -edge], [now.s, wall], [w.s, wall]], c, kind);
        if (under) T.solid(m[0], m[1] + 99, m[2]).face([w.lb, now.lb, now.rb, w.rb], under, 0, [[w.s, 0], [now.s, 0], [now.s, half * 2], [w.s, half * 2]], c, kind); }
      was = now; } return T;
  };
  // numbers in bars, as they are painted beside a bridge's arch: at [u, y, v], `size` high, on a side that looks along v (e: 1 or -1)
  const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abfgcd' };
  T.number = (u, y, v, size, text, e = 1, col = WHITE) => { const w = size * 0.52, t = size * 0.13; [...String(text)].forEach((ch, i, all) => { const x = u + e * (i - (all.length - 1) / 2) * size * 0.82, H = (cy, a, b) => T.box(x, v, cy, cy + t, w, 0.12, col, PLAIN, 0, null), V = (s, y0) => T.box(x + e * s * (w / 2), v, y0, y0 + size / 2, t, 0.12, col, PLAIN, 0, null); for (const k of SEG[ch] ?? '') { if (k === 'a') H(y + size - t); if (k === 'g') H(y + size / 2 - t / 2); if (k === 'd') H(y); if (k === 'b') V(1, y + size / 2); if (k === 'c') V(1, y); if (k === 'f') V(-1, y + size / 2); if (k === 'e') V(-1, y); } }); return T; };
  // words on a roof or a wall, in strokes: letters `size` high, lit (what: city-works-look.js, 37)
  const LETTERS = { A: '0020 2064 6440 1343', B: '0006 0646 4643 4303 4340 4000', C: '4606 0600 0040', D: '0006 0636 3644 4442 4230 3000', E: '4606 0600 0040 0333', F: '4606 0600 0333', G: '4606 0600 0040 4043 4323', H: '0006 4046 0343', I: '2026', J: '4640 4000 0002', K: '0006 4603 0340', L: '0600 0040', M: '0006 0623 2346 4640', N: '0006 0640 4046', O: '0006 0646 4640 4000', P: '0006 0646 4643 4303', R: '0006 0646 4643 4303 2340', S: '4606 0603 0343 4340 4000', T: '0646 2620', U: '0600 0040 4046', V: '0620 2046', W: '0610 1023 2330 3046', X: '0046 0640', Y: '0623 4623 2320', Z: '0646 4600 0040' };
  LETTERS.A = '0026 2640 1232';
  T.word = (u, y, v, size, text, col, e = 1, what = 0, thick = 0.13) => { const k = size / 6, n = text.length; [...text].forEach((ch, i) => { const x0 = u + e * ((i - n / 2) * 5.6 + 0.8) * k; for (const s of (LETTERS[ch] ?? '').split(' ')) if (s) { const [a, b, c, d] = [...s].map(Number), dx = c - a, dy = d - b, l = Math.hypot(dx, dy), nx = -dy / l * thick * 3, ny = dx / l * thick * 3, P = (p, q) => [x0 + e * p * k, y + q * k, v]; T.solid(u, y, v - e * 9).face([P(a - nx, b - ny), P(c - nx, d - ny), P(c + nx, d + ny), P(a + nx, b + ny)], col, 0, [[0, 0], [l * k, 0], [l * k, 1], [0, 1]], what, SHINES + 0.3); } }); return T; };
  // whatever `f` builds is lit by lamps at its foot, so brightly (for round things: a lathe says nothing of light)
  T.flood = (k, f) => { T.pad(); const t = T.B.tint, n = t.length; f(T); for (let i = n + 3; i < t.length; i += 4) t[i] = k; return T; };
  // a round pane standing upright across u (or v with `side`): n petals in these colours
  T.rose = (u, y, v, r, n, cols, what = 0, r0 = 0) => { for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 0.92) / n * TAU, P = (q, R) => [u, y + Math.sin(q) * R, v + Math.cos(q) * R]; T.solid(u + 9, y, v).face([P(a, r0), P(b, r0), P(b, r), P(a, r)], cols[i % cols.length], 0, [[0, 0], [0.3, 0], [2, r], [0, r]], what, SHINES + 0.2); } return T; };
  // hung up: in the city's paint (or `mat`), sorted place by place, plainer from afar
  T.hang = function* (name, see = 14000, { mat = null, far = [0.7, 1.5, 3, 6], still = true, drop = 0.75, soot = 0.66 } = {}) {
    T.pad(); const b = T.B; b.own = T.own; { const t = b.tint, w = b.own; for (let i = 0; i < t.length; i += 4) { const k = w[i + 3]; if (k >= 31 && k < 32 || k >= 37 && k < 38) continue; t[i] *= soot; t[i + 1] *= soot; t[i + 2] *= soot; if (i % 40000 === 39996) yield; } }          // (a wall is not as clean as its color; white ones were paper at noon)
    for (const k of ['pos', 'nor', 'tint', 'own']) { b[k] = new Float32Array(b[k]); yield; } T.own = b.own; mat ??= kit.land.u ? cityMaterial(kit) : undefined; const m = T.done(name, see, mat), q = kit.list.at(-1); if (!q || !m) return m; q.still = still; yield;
    if (still && q.raw && far) { const { pos, nor, tint, idx } = q.raw; q.raw = null; const list = Array.from(idx), places = yield* tidying(pos, list, 0, list.length, { cell: Math.max(140, Math.min(600, q.r / 8)), nor, tint, rough: far, drop, clear: () => false, glows: c => { const a = tint[c * 4 + 3]; return a > 0.02 && a <= 1; } }); yield; const g = q.shade; g.setIndex(new kit.THREE.BufferAttribute(g.attributes.position.count > 65535 ? new Uint32Array(list) : new Uint16Array(list), 1)); yield; q.sight = new InSight(q.o, places); } return m;
  };
  return T;
}
