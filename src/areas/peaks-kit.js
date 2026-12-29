// The Highstair's shapes: the desert's (desert-kit.js, which has the towns' own) for a cold country: houses of stone and dark wood under steep slate, with snow on them where it lies; firs; walls of cut stone; what hangs on rock.
import { shapes as plain, dice, RUST, STEEL, DARK, CONCRETE, STEELY, PLAIN, PANEL } from './desert-kit.js';
export { dice, RUST, STEEL, DARK, CONCRETE, STEELY, PLAIN, PANEL };
export const TAU = 6.283185, WARM = [1, 0.60, 0.26], COLD = [0.80, 0.90, 1], BLOOD = [1, 0.10, 0.05];
export const SNOW = [0.80, 0.84, 0.90], SLATE = [0.105, 0.112, 0.124], STONE = [0.33, 0.325, 0.31], PALE = [0.60, 0.585, 0.54], LARCH = [0.15, 0.092, 0.052], GREY_WOOD = [0.23, 0.205, 0.175], COPPER = [0.13, 0.27, 0.225], IRON = [0.115, 0.108, 0.105], COAL = [0.018, 0.018, 0.020];
const WALLS = [[0.52, 0.505, 0.46], [0.43, 0.40, 0.345], [0.30, 0.285, 0.26], [0.50, 0.42, 0.28], [0.37, 0.33, 0.28], [0.44, 0.32, 0.225], [0.46, 0.35, 0.31], [0.36, 0.385, 0.345]], SLATES = [SLATE, [0.115, 0.12, 0.125], [0.075, 0.085, 0.10], [0.135, 0.12, 0.11], [0.165, 0.092, 0.066]];
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
export function shapes(kit) {
  const T = plain(kit), h = kit.heightAt;
  // the shadow of something so wide, so deep, so high, that stands at (x, z)
  T.cast = (x, z, a, w, d, high) => { T.put(x, z, a); return T.shadow(x, z, a, w, d, high); };
  // one house: walls of stone or render, the upper floor of boards in every other one, a steep roof that stands out over them, a chimney, a balcony toward the valley.  snow 0..1: how much of its roof is white (over a half: all of it)
  T.home = (x, z, a, { w = 9, d = 8, high = 5.6, pitch = 0.95, seed = 0.5, snow = 0, y = h(x, z), wood = seed > 0.45, gable = false, stone = seed * 7 % 1 < 0.4, lit = 0, wall = WALLS[Math.floor(seed * 97) % 8], low = -3, balcony = seed * 13 % 1 < 0.4, shade = true, tone, chimney = true } = {}) => {
    const D = gable ? w : d, rise = D / 2 * pitch, white = snow > 0.5, roof = white ? 4 : 0, col = tone ?? (white ? SNOW : SLATES[Math.floor(seed * 41) % 5]), over = 0.85, k = 0.85 + 0.3 * (seed * 5 % 1), base = wood ? Math.min(3, high * 0.5) : 0;
    T.put(x, z, a, 0, y); if (wood) T.box(0, 0, low, base, w, d, mul(stone ? STONE : wall, k), 2 + seed * 0.98, Math.round((gable ? d : w) * 10) + 1000 * 27, null);
    T.put(x, z, a, base, y).hall({ w: w + (wood ? 0.5 : 0), d: d + (wood ? 0.5 : 0), eaves: high - base, rise, wall: wood ? mul(LARCH, 0.8 + 0.9 * (seed * 3 % 1)) : mul(wall, k), kind: wood ? 3 : (stone ? 1 : 0) + (lit ? 5 : 0), roof, tone: col, seed: 0.02 + seed * 0.95, gable, windows: 2, ends: 2, front: wood ? 0 : 20, over, verge: 0.7, low: wood ? 0 : low });
    if (chimney) { const s = seed * 11 % 1 > 0.5 ? 1 : -1, u = gable ? 0 : s * w * 0.28, v = gable ? s * d * 0.28 : 0.4, t = high + rise - base; T.box(u, v, t - 1.2, t + 1.0, 0.8, 0.8, mul(STONE, 0.8), 12.3, 1, white ? SNOW : [0.03, 0.03, 0.03], 1); }
    if (balcony && high > 5) { const v = -d / 2 - 0.75, y0 = wood ? 0.1 : 2.9; T.box(0, v, y0 - 0.15, y0, w * 0.86, 1.3, LARCH, 9.4).solid(0, 1, 0).face([[-w * 0.43, y0, v - 0.6], [w * 0.43, y0, v - 0.6], [w * 0.43, y0 + 0.95, v - 0.6], [-w * 0.43, y0 + 0.95, v - 0.6]], mul(LARCH, 1.25), 0, [[0, 0], [w, 0], [w, 1], [0, 1]], 0, 9.7); }
    if (shade) T.cast(x, z, a, w, d, high + rise * 0.6); return T;
  };
  // a drift of snow: a low smooth back, l long, w wide, high
  T.drift = (x, z, a, l, w, high, y = h(x, z)) => T.put(x, z, a, 0, y).blob(0, -0.25 * high, 0, l / 2, high * 1.25, w / 2, [0.80, 0.84, 0.90], 1, (x * 0.37 + z * 0.61) % 1 + 1);
  // a wall of cut stone from [x, z] to [x, z]: its top at `top` metres over the sea (or `up` over the ground at each end), `thick` metres; its foot goes down into the ground
  T.wall = (p, q, { top, up = 2, thick = 1.2, down = 3, col = STONE, cap = null } = {}) => {
    const dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz), a = Math.atan2(dz, dx), g0 = h(...p), g1 = h(...q), y0 = top ?? g0 + up, y1 = top ?? g1 + up, k = thick / 2; T.at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0, Math.cos(a), Math.sin(a)).solid(0, (g0 + g1) / 2, 0);
    for (const e of [-k, k]) T.face([[-l / 2, g0 - down, e], [l / 2, g1 - down, e], [l / 2, y1, e], [-l / 2, y0, e]], col, 0, [[0, g0 - down - y0], [l, g1 - down - y0], [l, y1 - y0], [0, 0]], 1, 12.4); T.solid(0, -9, 0).face([[-l / 2, y0, -k], [l / 2, y1, -k], [l / 2, y1, k], [-l / 2, y0, k]], cap ?? mul(col, 1.15), 0, [[0, 0], [l, 0], [l, thick], [0, thick]], cap ? 0 : 1, 12.4); return T;
  };
  // a fir: one of the islands' painted pictures, turned to the eye (it stands within a town, where the woods leave room)
  T.fir = (x, z, tall, seed, y = h(x, z), col = [0.030, 0.043, 0.020]) => { const own = (seed * 57.3) % 1, k = 0.8 + 0.5 * own; T.at(x, z, y - 0.3).pad(); const B = T.B, o = B.pos.length / 3; for (const [a, b] of [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]]) { B.point([0, 0, 0], [0, 1, 0]); B.tint.push(col[0] * k, col[1] * k, col[2] * k, (own > 0.8 ? 1 : 0) + 0.02 + own * 0.96); T.own.push(a, b, tall * 1.2, 5.5); } B.idx.push(o, o + 1, o + 2, o, o + 2, o + 3); return T; };
  // an orchard's tree
  T.tree = (x, z, tall, seed, y = h(x, z)) => { const own = (seed * 57.3) % 1, k = 0.8 + 0.5 * own, col = own < 0.6 ? [0.062, 0.070, 0.026] : [0.16, 0.10, 0.028]; T.at(x, z, y - 0.2).pad(); const B = T.B, o = B.pos.length / 3; for (const [a, b] of [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]]) { B.point([0, 0, 0], [0, 1, 0]); B.tint.push(col[0] * k, col[1] * k, col[2] * k, 2 + (own > 0.5 ? 2 : 0) + 0.02 + own * 0.96); T.own.push(a, b, tall * 1.15, 5.5); } B.idx.push(o, o + 1, o + 2, o, o + 2, o + 3); return T; };
  // a tower with four sides and a pointed roof (or a hood of copper): middle (u, v) of the frame that is set, from y0 to y1, w wide, its roof `rise` high; `open`: a belfry in its top, so many metres of it open on four sides
  T.tower = (u, v, y0, y1, w, rise, { col = PALE, hat = SLATE, roof = 0, open = 0, kind = 12.4, c = 1, over = 0.5, lit = 0 } = {}) => {
    const e = w / 2, top = y1 - open; if (lit) T.lit = 5; T.box(u, v, y0, top, w, w, col, kind, c, open ? DARK : null, 1); T.lit = 0; if (open) { const p = w * 0.17; for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) T.box(u + s * (e - p / 2), v + t * (e - p / 2), top, y1, p, p, col, kind, c, null); T.box(u, v, y1 - open * 0.16, y1, w, w, col, kind, c, null); }
    const f = e + over, s = Math.hypot(f, rise); T.solid(u, y0, v); for (const [a, b, c1, d1] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) T.face([[u + a * f, y1 - 0.2, v + b * f], [u + c1 * f, y1 - 0.2, v + d1 * f], [u, y1 + rise, v]], hat, 0, [[0, s], [2 * f, s], [f, 0]], roof, 4.4); return T;
  };
  // the church of a village: a nave, a tower with a needle of slate
  T.church = (x, z, a, { long = 24, wide = 10, high = 8, tower = 26, needle = 17, col = PALE, snow = 0, y = h(x, z), clock = true } = {}) => {
    const roof = snow > 0.5 ? 4 : 0, tone = snow > 0.5 ? SNOW : SLATE; T.put(x, z, a, 0, y).hall({ w: long, d: wide, eaves: high, rise: wide * 0.62, wall: col, kind: 5, roof, tone, seed: 0.37, windows: 13, ends: 3, over: 0.5, verge: 0.3 }).hall({ w: 5, d: wide * 0.62, eaves: high * 0.72, rise: wide * 0.36, wall: col, kind: 5, roof, tone, seed: 0.41, windows: 13, ends: 13, x: long / 2 + 2 });
    T.tower(-long / 2 - 2.4, 0, -3, tower, wide * 0.62, needle, { col, hat: tone === SNOW ? SLATE : tone, open: 4.4, kind: 13.4, c: 2, lit: 1 }); if (clock) for (const s of [-1, 1]) { const e = wide * 0.31 + 0.06, u = -long / 2 - 2.4, t = tower - 7.6; T.solid(u, t, 0).face([[u - 1.4, t - 1.4, s * e], [u + 1.4, t - 1.4, s * e], [u + 1.4, t + 1.4, s * e], [u - 1.4, t + 1.4, s * e]], [0.05, 0.05, 0.055], 0, [[-1, -1], [1, -1], [1, 1], [-1, 1]], 5, 14.5).solid(u + s * -9, t, 0); } T.cast(x, z, a, long, wide, high + 3); T.cast(x - Math.cos(a) * (long / 2 + 2.4), z - Math.sin(a) * (long / 2 + 2.4), a, wide * 0.6, wide * 0.6, tower + needle * 0.5); return T;
  };
  // a covered goods wagon, an open one with its load, a tank, a flat one with a tarpaulin: 13 m long, standing on rails at the frame's nought, along its u
  T.wagon = (u, v, sort, seed, snow = 0) => {
    const c = [[0.19, 0.085, 0.05], [0.13, 0.13, 0.125], [0.21, 0.17, 0.11], [0.10, 0.12, 0.10]][Math.floor(seed * 4) % 4], top = snow > 0.5 ? SNOW : [0.17, 0.17, 0.165]; T.box(u, v, 0.5, 1.15, 12.4, 2.5, IRON, STEELY); for (const e of [-3.9, 3.9]) T.box(u + e, v, 0, 0.85, 2.6, 2.2, [0.05, 0.047, 0.045], PLAIN, 0, null);
    if (sort === 0) { T.box(u, v, 1.15, 3.5, 12, 2.8, c, 9.4, 0, null).solid(u, 0, v); for (const s of [-1, 1]) T.face([[u - 6.2, 3.45, v + s * 1.55], [u + 6.2, 3.45, v + s * 1.55], [u + 6.2, 4.05, v], [u - 6.2, 4.05, v]], top, 0, [[0, 0], [12, 0], [12, 1.6], [0, 1.6]], snow > 0.5 ? 0 : 3, snow > 0.5 ? 12.4 : 4.4); }
    else if (sort === 1) T.box(u, v, 1.15, 2.6, 12, 2.8, c, STEELY, 0, null).solid(u, 0, v).face([[u - 5.9, 2.35, v - 1.35], [u + 5.9, 2.35, v - 1.35], [u + 4.8, 3.0, v], [u - 4.8, 3.0, v]], COAL, 0, [[0, 0], [12, 0], [12, 2], [0, 2]], 0, 12.4).face([[u - 5.9, 2.35, v + 1.35], [u + 5.9, 2.35, v + 1.35], [u + 4.8, 3.0, v], [u - 4.8, 3.0, v]], COAL, 0, [[0, 0], [12, 0], [12, 2], [0, 2]], 0, 12.4);
    else if (sort === 2) T.tube([[u - 5.9, 2.45, v], [u + 5.9, 2.45, v]], 1.3, seed > 0.5 ? [0.05, 0.05, 0.05] : [0.34, 0.33, 0.31], 8);
    else { const k = [0.12, 0.14, 0.10], e = 1.1 + seed; T.solid(u, 0, v).face([[u - 6, 1.15, v - 1.4], [u + 6, 1.15, v - 1.4], [u + 4.4, 1.15 + e, v - 0.5], [u - 4.4, 1.15 + e, v - 0.5]], k, 0, [[0, 0], [12, 0], [12, 2], [0, 2]], 0, 11.4).face([[u - 6, 1.15, v + 1.4], [u + 6, 1.15, v + 1.4], [u + 4.4, 1.15 + e, v + 0.5], [u - 4.4, 1.15 + e, v + 0.5]], k, 0, [[0, 0], [12, 0], [12, 2], [0, 2]], 0, 11.4).face([[u - 4.4, 1.15 + e, v - 0.5], [u + 4.4, 1.15 + e, v - 0.5], [u + 4.4, 1.15 + e, v + 0.5], [u - 4.4, 1.15 + e, v + 0.5]], mul(k, 1.2), 0, [[0, 0], [9, 0], [9, 1], [0, 1]], 0, 11.4); }
    return T;
  };
  // a pair of rails on its bed along a line of points [x, z] at level y (or the ground)
  T.rails = (pts, { y = null, bed = 2.1, col = [0.13, 0.115, 0.10] } = {}) => {
    T.at(0, 0, 0); let was = null, long = 0; for (let i = 0; i < pts.length; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, [x, z] = pts[i], g = y ?? h(x, z), P = (o, up) => [x + nx * o, g + up, z + nz * o], now = [P(-bed, 0.22), P(bed, 0.22), P(-0.80, 0.42), P(-0.66, 0.42), P(0.66, 0.42), P(0.80, 0.42)]; if (i) long += Math.hypot(x - pts[i - 1][0], z - pts[i - 1][1]);
      if (was) { T.solid(x, -99, z); for (const [j, k, c, w] of [[0, 1, col, 9.4], [2, 3, [0.34, 0.33, 0.32], PLAIN], [4, 5, [0.34, 0.33, 0.32], PLAIN]]) T.face([was[j], was[k], now[k], now[j]], c, 0, [[was.long, 0], [was.long, 2], [long, 2], [long, 0]], 0, w); } was = now; was.long = long; } return T;
  };
  return T;
}
export { mul };
// the towns' look for a mesh that can be taken down as a whole (a village under water, a rope that falls): `down.value` metres
export function sinking(kit) {
  const down = { value: 0 }, look = kit.lend.builtLook(), was = '  vTint = aTint;'; if (!look.vertexShader.includes(was)) console.warn('It cannot sink: the land\'s shader has changed.');
  look.vertexShader = look.vertexShader.replace(was, '  wp.y -= uDown;\n' + was).replace('void main() {', 'uniform float uDown;\nvoid main() {'); const mat = kit.use(new kit.THREE.ShaderMaterial(look)); mat.uniforms.uDown = down; return { mat, down };
}
// the frame of a place along the line: T.put at s0 + u metres along it, v metres to the right hand going up
export const alongLine = (line, s0) => (u, v, out = {}) => { line.at(s0 + u, out); const c = Math.cos(out.heading), s = Math.sin(out.heading); out.a = Math.atan2(-c, -s); out.x += c * v; out.z -= s * v; return out; };
