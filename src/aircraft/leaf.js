// Wing and body in one skin (round 42, for the Turnstone and the Hemlock): an aircraft that is one long leaf has no root where a wing is put on. Its whole
// surface is ONE pair of heights over the plan: a thin foil from tip to tip, and on it the swelling of the body, which dies away to nothing, with no slope left, where the
// body's sheet ends (`joint`). There the outer wing goes on as the kit's own foil, line for line on the same places: no fillet, no blade, no seam.
//   line(points, soft)   a smooth line through [t, value] pairs that never passes its points; `soft`: its bends evened out over so many metres
//   leaf({...})          { le, te, wide, fus, at, foil, body: { fus, topY, bottomY, noseZ, tailZ } }: the plan and the two heights (see below)
//   sheets(L, {...})     the body's skin, top and bottom, lit by the curve itself; relit(geo, L): the same light for pieces of the outer wing
import * as K from '../airframe-kit.js';
import { wallUV } from './duct-look.js';

const { lerp, clamp } = K;
export const ramp = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const smax = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k / 4; }, smin = (a, b, k) => -smax(-a, -b, k);
// (kept as a table: a body asks for the same lines some hundred thousand times)
export function line(p, soft = 0, n = 1200) {
  const m = p.length, d = p.slice(1).map((b, i) => (b[1] - p[i][1]) / (b[0] - p[i][0])), k = p.map((_, i) => (i === 0 ? d[0] : i === m - 1 ? d[m - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]))), a = p[0][0], b = p[m - 1][0], T = new Float64Array(n + 1);
  const raw = z => { if (z <= a) return p[0][1]; if (z >= b) return p[m - 1][1]; let i = 0; while (z > p[i + 1][0]) i++; const h = p[i + 1][0] - p[i][0], t = (z - p[i][0]) / h, u = t * t, w = u * t; return (2 * w - 3 * u + 1) * p[i][1] + (w - 2 * u + t) * h * k[i] + (3 * u - 2 * w) * p[i + 1][1] + (w - u) * h * k[i + 1]; };
  for (let i = 0; i <= n; i++) { const z = lerp(a, b, i / n), s = soft * clamp(Math.min(z - a, b - z) / (soft * 1.5 || 1), 0, 1); T[i] = s ? (raw(z - 1.5 * s) + 2 * raw(z - 0.75 * s) + 3 * raw(z) + 2 * raw(z + 0.75 * s) + raw(z + 1.5 * s)) / 9 : raw(z); }
  const f = z => { const q = clamp((z - a) / (b - a), 0, 1) * n, i = Math.min(n - 1, Math.floor(q)); return T[i] + (T[i + 1] - T[i]) * (q - i); };
  // (the other way round, for a line that only climbs or only falls between u0 and u1)
  f.inverse = (u0, u1) => { const up = f(u1) > f(u0); return v => { let lo = u0, hi = u1; for (let i = 0; i < 26; i++) { const c = (lo + hi) / 2; if ((f(c) < v) === up) lo = c; else hi = c; } return (lo + hi) / 2; }; };
  return f;
}
// `edge`: [z, half-width] from the nose along the front edge to the wing's end; `rear`: [x, z] from the pipes' side out to the wing's end; `joint`: how far out the body's sheet goes; `thick`: [x, metres]; `lie`: [x, height of
// the edge]; `droop(z)`: how far the nose hangs. top(z, x, u, L) and bottom(z, x, u, L): the body's swelling over and under the foil, metres (u: 0 in the middle, 1 at the sheet's edge, where it must be nothing).
export function leaf({ edge, rear, joint, thick, lie, droop = null, tail, soft = 0.5, top, bottom, trim = null }) {
  const E = line(edge, soft), nose = edge[0][0], last = edge[edge.length - 1], R = line(rear, 0), inner = rear[0][0], T = line(thick), Y = line(lie, 0.3), out = E.inverse(nose, last[0]), back = R.inverse(inner, joint);
  const LEs = line(Array.from({ length: 160 }, (_, i) => { const x = last[1] * (i / 159) ** 1.5; return [x, i ? out(x) : nose]; }), 0, 4000), le = x => LEs(Math.abs(x)), te = x => (Math.abs(x) <= inner ? rear[0][1] + (inner - Math.abs(x)) * 0.0 : R(Math.abs(x)));
  const zj = le(joint), zk = te(joint), W = line([[zk, joint], ...Array.from({ length: 80 }, (_, i) => { const z = lerp(zk, rear[0][1], (i + 1) / 80); return [z, back(z)]; })], 0, 3000);
  const wide = z => (z < zj ? E(z) : z <= zk ? joint : W(z)), bend = droop ? line(droop) : () => 0;
  let at = x => { const a = Math.abs(x), zl = le(a), zt = te(a), y = Y(a); return { le: [x, y, zl], te: [x, y, zt], t: T(a), s: a }; };
  if (trim) at = trim(at);
  const foil = (z, x) => { const a = Math.abs(x), zl = le(a), c = (z - zl) / (te(a) - zl); return c <= 0 || c >= 1 ? 0 : T(a) * 0.5 * c ** 0.6 * (1 - c) / PEAK; };
  const mid = (z, x) => Y(Math.abs(x)) + bend(z), topY = (z, x) => { const u = Math.min(1, Math.abs(x) / wide(z)); return mid(z, x) + foil(z, x) + top(z, Math.abs(x), u, foil(z, x)); }, bottomY = (z, x) => { const u = Math.min(1, Math.abs(x) / wide(z)); return mid(z, x) - foil(z, x) - bottom(z, Math.abs(x), u, foil(z, x)); };
  const fus = z => ({ w: Math.max(0.015, wide(z)), yc: Y(wide(z)) + bend(z) });
  return { le, te, wide, fus, at, foil, mid, joint, zj, zk, nose, tail, body: { fus, sec: fus, topY, bottomY, noseZ: nose, tailZ: tail } };
}
const PEAK = Math.pow(0.375, 0.6) * 0.625;          // (the kit's own foil: halfThick)
const slope = (Y, z, x, w, z0, z1) => { const e = 3e-3, a = Math.max(-w + 1e-3, x - e), b = Math.min(w - 1e-3, x + e), p = Math.max(z0 + 1e-3, z - e), q = Math.min(z1 - 1e-3, z + e); return b > a && q > p ? [-(Y(z, b) - Y(z, a)) / (b - a), -(Y(q, x) - Y(p, x)) / (q - p)] : [0, 0]; };
export function light(L, z, x, side) {
  const w = L.wide(z), px = clamp(x, -w + 0.006, w - 0.006), [a, b] = slope(side > 0 ? L.body.topY : L.body.bottomY, z, w > 0.012 ? px : 0, w, L.nose, L.tail), l = Math.hypot(a, 1, b); return [a / l * side, side / l, b / l * side];
}
// (`sides`: [1] the top alone, [-1] the bottom: a step of its own for each while the game runs)
// The rows of the body's sheet: `fore` of them from the nose to where the wing begins, then one at each of the outer wing's own lines along the chord (K), then `aft` to the tail.
export function sheets(L, { fore = 26, aft = 12, K: k = 28, cols = 37, uvTop, uvBottom, bias = 1.35, more = [], sides = [1, -1] }) {
  const zs = [...Array.from({ length: fore }, (_, i) => lerp(L.nose, L.zj, (i / fore) ** bias)), ...Array.from({ length: k + 1 }, (_, i) => lerp(L.zj, L.zk, 0.5 - 0.5 * Math.cos(Math.PI * i / k))), ...Array.from({ length: aft }, (_, i) => lerp(L.zk, L.tail, (i + 1) / aft)), ...more].sort((a, b) => a - b);
  return sides.map(side => {
    const Y = side > 0 ? L.body.topY : L.body.bottomY, rows = zs.map(z => Array.from({ length: cols }, (_, c) => { const x = L.fus(z).w * Math.cos(Math.PI * (1 - c / (cols - 1))); return [x, Y(z, x), z]; }));
    const g = K.surface(rows, (x, y, z) => (side > 0 ? uvTop : uvBottom)(x, z), [0, side, 0]), N = g.attributes.normal; let i = 0;
    for (const r of rows) for (const [x, , z] of r) N.setXYZ(i++, ...light(L, z, x, side)); return g;
  });
}
// the outer wing's pieces take the same light where they lie on the same skin (`off`: where a moving piece's hinge is)
export function relit(g, L, off = [0, 0, 0]) {
  const P = g.attributes.position, N = g.attributes.normal;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i) + off[0], y = P.getY(i) + off[1], z = P.getZ(i) + off[2], n = N.getY(i); if (Math.abs(n) < 0.35 || Math.abs(x) < L.joint - 0.01) continue; const s = Math.sign(n), f = L.foil(z, x); if (Math.abs(y - L.mid(z, x) - s * f) > 0.004) continue;
    const e = 3e-3, h = (q, r) => L.mid(q, r) + s * L.foil(q, r), a = -(h(z, x + e) - h(z, x - e)) / (2 * e), b = -(h(z + e, x) - h(z - e, x)) / (2 * e), l = Math.hypot(a, 1, b); if (Math.abs(b) < 3) N.setXYZ(i, a / l * s, s / l, b / l * s); }
  return g;
}
// The end wall round the pipes: `holes` [{ x, y, rx, ry }]
export function endWall(L, holes, n = 81, uv = () => [0.665, 0.975]) {
  const z = L.tail, w = L.fus(z).w, lo = [[], []], hi = [[], []];
  for (let c = 0; c < n; c++) { const x = -w * Math.cos(Math.PI * c / (n - 1)), yt = L.body.topY(z, x), yb = L.body.bottomY(z, x); let d = 0, cy = holes[0]?.y ?? 0; for (const h of holes) if (Math.abs(x - h.x) < h.rx) { d = h.ry * Math.sqrt(1 - ((x - h.x) / h.rx) ** 2); cy = h.y; }
    lo[0].push([x, yb, z]); lo[1].push([x, clamp(cy - d, yb, yt), z]); hi[0].push([x, clamp(cy + d, yb, yt), z]); hi[1].push([x, yt, z]); }
  return [K.surface(lo, uv, [0, 0, 1]), K.surface(hi, uv, [0, 0, 1])];
}
// The roof of a mouth under the body: a plate that hangs a hand's breadth under the belly, reaches out ahead of the lip along its rake, lets the slow air go by over it and runs on into the dark as
// the duct's own white wall (boxmouth.js does the same for a mouth on a body's side). `mouth`, `lip`: what `intake` was given
export function shelf(L, { sign = 1, mouth, lip, uv, gap = 0.05, ahead = 0.32, deep = 1.5, thick = 0.016, plain = false, holes = 9 }) {
  const { centre: [cx, cy], half: [hx], rakeFrom, rake } = mouth, us = [-1, -0.93, -0.6, -0.2, 0.2, 0.6, 0.93, 1], round = [0.1, 0.02, 0, 0, 0, 0, 0.02, 0.1];
  const spot = (u, d, off, r = 0) => { const x = cx + u * hx * 0.955; let z = lip + d, y = cy; for (let i = 0; i < 6; i++) { y = L.body.bottomY(clamp(z, L.nose, L.tail), x) - gap + off; z = lip + (x - rakeFrom[0]) * rake[0] + (rakeFrom[1] - y) * rake[1] + d + r; } return [sign * x, y, z]; };
  const row = (d, off = 0, r = 0) => us.map((u, i) => spot(u, d, off, round[i] * r)), face = K.surface([row(-ahead, 0, 1), row(-ahead * 0.5), row(0), row(0.3)], (x, y, z) => uv(x, z), [0, -1, 0]), skin = [face], dark = [];
  skin.push(K.litAs(K.surface([row(-ahead, thick, 1), row(-ahead, 0, 1)], (x, y, z) => uv(x, z), [0, 0, -1]), face));
  dark.push(K.surface([row(-ahead, thick, 1), row(0, thick), row(0.3, thick)], K.COAT_UV(0.4), [0, 1, 0]), K.surface([0, 0.35, 0.7, 1].map(f => row(lerp(0.3, deep, f))), plain ? K.DARK_UV : wallUV(0.16, 0.95), [0, -1, 0]));
  dark.push(K.surface([row(0.12, thick), us.map(u => { const p = spot(u, 0.12, 0); return [p[0], L.body.bottomY(p[2], Math.abs(p[0])) + 0.01, p[2]]; })], K.COAT_UV(0.28), [0, 0, -1]));      // (the slot's end, in the shade)
  if (!plain) for (let i = 0; i < holes; i++) for (const [d, o] of [[0.05, 0], [0.12, 0.05]]) { const u = -0.82 + (i + 0.5) * 1.64 / holes + o, w = 0.05; dark.push(K.surface([d, d + 0.018].map(q => [u - w, u + w].map(v => spot(v, q, -0.004))), K.DARK_UV, [0, -1, 0])); }
  return { skin, dark };
}
// The same for an aircraft that is nothing but a V (the Hemlock): no tail behind the middle, the body is only where the two arms meet. `edge` as in leaf(), all the way to the arm's end; `rear`: [x, z] of the arms' inner
// edge from the notch (x 0) outward; top(z, x) and bottom(z, x): the swelling, which must be nothing on every edge (`fade` sees to that) and at the joint.
// (`front`: the leading edge as [x, z] from the nose out, for a wing that comes forward again: the Haar; `edge` is then only the body's part of it)
export function vee({ edge, front = null, rear, joint, thick, lie, droop = null, soft = 0.5, top, bottom, fade = [0.2, 0.16] }) {
  const E = line(edge, soft), nose = edge[0][0], last = edge[edge.length - 1], out = E.inverse(nose, last[0]), T = line(thick), Y = line(lie, 0.3), R = line(rear, 0.25), LEs = line(Array.from({ length: 160 }, (_, i) => { const x = last[1] * (i / 159) ** 1.5; return [x, i ? out(x) : nose]; }), 0, 4000);
  const ahead = front && line(front, 0.12, 6000), le = x => (ahead ? ahead(Math.abs(x)) : LEs(Math.abs(x))), te = x => R(Math.abs(x)), tail = rear[0][1], wide = z => Math.min(joint, E(z)), bend = droop ? line(droop) : () => 0, share = (z, a) => { const l = le(a); return (z - l) / (te(a) - l); };
  const at = x => { const a = Math.abs(x), y = Y(a); return { le: [x, y, le(a)], te: [x, y, te(a)], t: T(a), s: a }; }, foil = (z, x) => { const a = Math.abs(x), c = share(z, a); return c <= 0 || c >= 1 ? 0 : T(a) * 0.5 * c ** 0.6 * (1 - c) / PEAK; };
  const mid = (z, x) => Y(Math.abs(x)) + bend(z), rim = (z, a) => { const c = share(z, a); return c <= 0 || c >= 1 ? 0 : ramp(0, fade[0], c) ** 0.6 * ramp(0, fade[1], 1 - c); };
  const topY = (z, x) => { const a = Math.abs(x); return mid(z, a) + foil(z, a) + top(z, a) * rim(z, a); }, bottomY = (z, x) => { const a = Math.abs(x); return mid(z, a) - foil(z, a) - bottom(z, a) * rim(z, a); }, fus = z => ({ w: Math.max(0.015, wide(z)), yc: Y(wide(z)) + bend(z) });
  return { le, te, wide, fus, at, foil, mid, joint, share, nose, tail, body: { fus, sec: fus, topY, bottomY, noseZ: nose, tailZ: tail } };
}
// Its skin between the two joints, laid across: a row of points along the chord at each of `xs` (metres out, from 0), closest together at both edges. `cs`: more places along the chord
export function across(L, { xs, K: k = 28, uvTop, uvBottom, sides = [1, -1] }) {
  const all = [...xs.filter(x => x > 0).reverse().map(x => -x), ...xs], cs = Array.from({ length: k + 1 }, (_, i) => 0.5 - 0.5 * Math.cos(Math.PI * i / k));
  return sides.map(side => {
    const H = side > 0 ? L.body.topY : L.body.bottomY, rows = all.map(x => cs.map(c => { const z = lerp(L.le(x), L.te(x), c); return [x, H(z, x), z]; })), g = K.surface(rows, (x, y, z) => (side > 0 ? uvTop : uvBottom)(x, z), [0, side, 0]), N = g.attributes.normal; let i = 0;
    for (const r of rows) for (const [x, , z] of r) N.setXYZ(i++, ...lightAcross(L, z, x, side)); return g;
  });
}
export function lightAcross(L, z, x, side, H = side > 0 ? L.body.topY : L.body.bottomY) {
  const a = Math.abs(x), l = L.le(a), t = L.te(a), q = clamp(z, l + 0.012, t - 0.004), e = 3e-3, gz = -(H(q + e, x) - H(q - e, x)) / (2 * e), hi = L.le(a + e) < q - 1e-3 && L.te(a + e) > q + 1e-3 ? e : 0, lo = (a > e ? L.le(a - e) : l) < q && L.te(Math.abs(a - e)) > q + 1e-3 ? e : 0, s = x < 0 ? -1 : 1, gx = hi + lo ? -(H(q, a + hi) - H(q, a - lo)) / (hi + lo) * s : 0, n = Math.hypot(gx, 1, gz);
  return [gx / n * side, side / n, gz / n * side];
}

// A lid over an engine in a wing or a flat back (the Hemlock, the Haar): a low lens of skin that swells out of the back and sinks into it again, open in front along the line `lipF(x)` and behind along `lipB(x)`: the air
// goes in and the fire comes out on TOP, where nobody below sees either. `x`: the middle, `half`: its half-width; `rise`: a line from 0 (front) to 1 (back), how high it stands over the skin. Gives { height(z, x), make(s, plain, far) }:
// skin, metal (the rear lip, the pipes' material), dark, bore, disc
export function lidOver(L, { x: X, half, lipF, lipB, rise, deep = 1.35, face = 1.2, us = [-1, -0.95, -0.87, -0.76, -0.62, -0.42, -0.2, 0, 0.2, 0.42, 0.62, 0.76, 0.87, 0.95, 1], rows = 18, power = [2.4, 1.7], metal = 0.087, uvUp }) {
  const { topY } = L.body, lens = u => (u = Math.abs(u), u >= 1 ? 0 : (1 - u ** power[0]) ** power[1]), at = (x, t) => lerp(lipF(x), lipB(x), t), out = u => X + u * half, n = us.length;
  const height = (z, x) => { const a = Math.abs(x), t = clamp((z - lipF(a)) / (lipB(a) - lipF(a)), 0, 1); return topY(z, x) + rise(t) * lens((a - X) / half); };
  // (an inside: the lens again, `d` metres thinner than the lid, over the skin itself for a floor. Walked round: over the roof, back along the floor)
  const ring = (s, q, d, k = 0.93, up = 0.004) => [...us.map(u => { const x = out(u * k), v = q(x); return [s * x, Math.max(topY(v, x) + up, height(v, x) - d), v]; }), ...us.slice().reverse().map(u => { const x = out(u * k), v = q(x); return [s * x, topY(v, x) + up, v]; })];
  const burnt = (x, y, q) => [0.06 + 0.38 * Math.abs((x * 0.9) % 1), clamp(0.5 + 0.4 * (q - lipB(Math.abs(x)) + 0.5), 0.02, 0.9)], glow = (x, y, q, v, u) => [u, v];
  const make = (s, plain = false, far = false) => {
    if (far) { const e = ring(s, x => lipB(x) - 0.05, 0.03); return { skin: [K.surface([0, 0.5, 1].map(t => us.filter((_, i) => i % 2 === 0).map(u => { const x = out(u), q = at(x, t); return [s * x, height(q, x), q]; })), uvUp, [0, 1, 0])], metal: [K.surface([e.slice(0, n), e.slice(n).reverse()], () => [0.2, 0.9], [0, 0, 1])], dark: [], bore: K.surface([ring(s, x => lipB(x) - 0.06, 0.03), ring(s, x => lipB(x) - 0.5, 0.05)], () => [0.5, 0.5], null, [s * X, topY(lipB(X), X) + 0.1, lipB(X) - 0.3], true), disc: K.surface([e.slice(0, n), e.slice(n).reverse()], glow, [0, 0, 1]) }; }
    const N = plain ? 8 : rows, sheet = (ts, off, uv) => { const g0 = ts.map(t => us.map(u => { const x = out(u), q = at(x, t); return [s * x, height(q, x) + (Math.abs(u) === 1 ? -0.006 : off), q]; })), g = K.surface(g0, uv, [0, 1, 0]), M = g.attributes.normal; g0.flat().forEach(([x, , q], i) => { const a = Math.abs(x); M.setXYZ(i, ...lightAcross(L, clamp(q, at(a, 0) + 0.01, at(a, 1) - 0.01), x, 1, height)); }); return g; };
    const skin = [sheet(Array.from({ length: N + 1 }, (_, i) => (1 - metal + 0.002) * i / N), 0, uvUp)], shiny = [sheet([1 - metal, 1 - metal * 0.45, 1], 0.003, burnt)], front = d => x => lipF(x) + d, back = d => x => lipB(x) - d, roof = (q, d) => ring(s, q, d, 1).slice(0, n);
    // (dark from the lip on: one sees only the first hand's breadth of so low a mouth, and white enamel there made a pale lens of it)
    // the front lip: rolled over like the edge of a sheet; then the coat goes on for a hand and the dark begins
    if (!plain) skin.push(K.surface([roof(front(0), 0), roof(front(-0.016), 0.01), roof(front(-0.018), 0.024), roof(front(0.004), 0.036), roof(front(0.14), 0.042)], uvUp, [0, -1, -1.2]));
    const deepAt = [0.06, 0.16, 0.3, 0.46, 0.64, 0.82, 1], dark = [K.surface(deepAt.map(q => ring(s, front(q * face), 0.04 + 0.04 * q, 0.93, 0.013 + 0.012 * Math.min(1, q * 5))), wallUV(0.76, 0.99), null, [s * X, topY(lipF(X), X) + 0.12, lipF(X) + face * 0.5], true)];
    { const r = ring(s, front(face - 0.01), 0.08); dark.push(K.surface([r.slice(0, n), r.slice(n).reverse()], () => [2.4, 0.97], [0, 0, -1])); }
    // the rear lip's edge, the pipe behind it, and its glowing end
    shiny.push(K.surface([roof(back(0), -0.003), roof(back(0), 0.024)], () => [0.2, 0.9], [0, 0, 1]), K.surface([roof(back(0), 0.024), roof(back(0.16), 0.03)], () => [0.2, 0.95], [0, -1, 0]));
    const bore = K.surface([0.09, 0.33, 0.67, 1].map((d, i) => ring(s, back(d * deep), 0.03 + 0.008 * i)), (x, y, q, v, u) => [u * 7, v], null, [s * X, topY(lipB(X), X) + 0.1, lipB(X) - deep / 2], true), e = ring(s, back(deep - 0.01), 0.055);
    return { skin, metal: shiny, dark, bore, disc: K.surface([e.slice(0, n), e.slice(n).reverse()], glow, [0, 0, 1]) };
  };
  return { height, make, out };
}
// Wear along an edge, for a coat's own marks (`strokes`): `pts` [[x, z], ...] in metres seen from above; flecks in nests, each drawn out a little aft, bare metal in the middle of the larger ones
export function chips(g, R, pts, { n = 26, deep = 0.07, size = 1, tint = '74,70,64', bare = '176,176,170' } = {}) {
  const at = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])), all = at.reduce((a, b) => a + b, 0), under = [], over = [];
  const fleck = (list, m, r, cx, cz) => { const l = []; for (let a = 0; a < 6; a++) { const w = a * 1.047 + R() * 0.6, f = r * m * (0.6 + 0.6 * R()); l.push(cx + Math.cos(w) * f, cz + Math.sin(w) * f * 1.8 + r); } list.push(l); };
  for (let i = 0; i < n; i++) {
    let d = R() * all, k = 0; while (k < at.length - 1 && d > at[k]) d -= at[k++];
    const t = d / (at[k] || 1), x = pts[k][0] + (pts[k + 1][0] - pts[k][0]) * t, q = pts[k][1] + (pts[k + 1][1] - pts[k][1]) * t;
    for (let j = 0; j < 7; j++) {
      const r = (0.005 + 0.016 * R() * R()) * size, cx = x + (R() - 0.5) * 0.3, cz = q + (cx - x) * (pts[k + 1][1] - pts[k][1]) / ((pts[k + 1][0] - pts[k][0]) || 1e6) + deep * R() * R();
      fleck(under, 1.35, r, cx, cz); if (r > 0.009) fleck(over, 0.8, r, cx, cz);
    }
  }
  // (all of one color in one stroke of the pen: five hundred fillings, one by one, were a step of their own)
  for (const [list, col] of [[under, `rgba(${tint},0.5)`], [over, `rgba(${bare},0.75)`]]) { g.fillStyle = col; g.beginPath(); for (const l of list) { g.moveTo(l[0], l[1]); for (let k = 2; k < 12; k += 2) g.lineTo(l[k], l[k + 1]); g.closePath(); } g.fill(); }
}
