// The tunnels of the Highstair from inside (LAND, round 36): seven holes in the mountains (TUNNELS of peaks-line.js), the longest 3,100 m, which he can fly through. Plain numbers, metres from the country's middle; no page, no three.js.
// The mountains in the grid of heights stay whole: a tunnel is a hole in what is asked (AREA.under), as the hall behind the Long Veil is (delta-cave.js). What is seen of it is RAIL's: peaks-rail-bore.js; its dark is peaks-bore-light.js.
// Nobody outside sees or hits him in there: `landBetween` finds the mountain in the way.
import { LINE, TUNNELS } from './peaks-line.js';
const { sin, cos, abs, min, max, sqrt, sign, hypot, atan2, asin } = Math, clamp = (x, a, b) => (x < a ? a : x > b ? b : x), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// `inside`: his own aircraft is in a tunnel just now, or on the last metres before its mouth. t: which (TUNNELS), s: metres of the line, in: metres from the mouth he is nearer to (under 0: still before it), side: metres to the right going up, up: over the rails,
// deep: 0 in daylight, 1 where none of it comes (80 m in). help: he is led into a mouth he comes at nearly right (missions switch it on). shut: { bore: true }: that tunnel is closed, for whoever would go in (rock before its mouth)
export const bore = { inside: false, t: null, id: null, s: 0, in: 0, side: 0, up: 0, deep: 0, help: false, shut: {}, hitAt: -9 };
const BEFORE = 70, ROOM = 60, FLOOR = -1.6, W = 17, TOP = 22;          // (so far before a mouth he is already in it; so far into the rock it is still the tunnel's wall that is asked; the bed under the rails; half the jet, and what it needs over it)
const B = {}, T = {};
// how wide it is at s to the right and to the left (metres from the middle). The hall of the great one opens and closes in a funnel for whoever flies: he is led round its corners
const right = (t, s) => { const h = t.hall; return t.w / 2 + (h && h.side > 0 ? h.deep * smooth(h.from, h.from + 90, s) * smooth(h.to, h.to - 90, s) : 0); };
const left = (t, s) => { const h = t.hall; return t.w / 2 + (h && h.side < 0 ? h.deep * smooth(h.from, h.from + 90, s) * smooth(h.to, h.to - 90, s) : 0); };
// metres from the rails to the roof there
export const roof = (t, s, side) => { const r = t.w / 2, foot = t.h - r, a = abs(side); if (a < r) { const arch = foot + sqrt(r * r - a * a); return t.hall && s > t.hall.from && s < t.hall.to && side * t.hall.side > 0 ? max(arch, t.hall.h) : arch; } return t.hall && s > t.hall.from && s < t.hall.to ? t.hall.h : foot; };
// the tunnel a place lies in (or `room` metres beside, `before` its mouths): B filled with s, side, y; null if none
function within(x, z, room = 0, before = BEFORE) {
  const b = LINE.beside(x, z, 0, B); if (!b) return null;
  for (let i = 0; i < TUNNELS.length; i++) { const t = TUNNELS[i]; if (b.s < t.from - before || b.s > t.to + before) continue; return b.side < right(t, b.s) + room && b.side > -left(t, b.s) - room ? t : null; }
  return null;
}
// metres of floor at a place in a tunnel (y: how high; none said: whoever asks for him, and only while he is in one), else null: AREA.under
export function under(x, z, y) {
  if (y === undefined) { if (!bore.inside) return null; const t = within(x, z, ROOM); return t ? B.y + FLOOR : null; }
  const t = within(x, z, 0, 0); return t && !bore.shut[t.id] && y > B.y - 30 && y < B.y + roof(t, B.s, B.side) + 2 ? B.y + FLOOR : null;
}
// is there air at a place in a tunnel (for shots, and for what flies in it)?
export const clear = (x, y, z) => { const t = within(x, z, 0, 0); return !!t && y > B.y + FLOOR && y < B.y + roof(t, B.s, B.side); };

// ---- his aircraft in it: held off the walls sideways, the nose turned along them as a hand on a rail; under the roof. f: the flight ({ pos, forward, _turnWorld, _turnBody, _read }); ox, oz: the world's metres of the country's middle, wrap: its short way round.
// Says whether he touched, or null if he is in no tunnel (src/river-run.js asks in every step)
const UP = { x: 0, y: 1, z: 0 }, SIDE = { x: 1, y: 0, z: 0 }, A = {};
const yaw = (f, a) => { f._turnWorld(UP, a); }, pitch = (f, a) => { const F = f.forward, l = hypot(F.x, F.z) || 1; SIDE.x = -F.z / l; SIDE.z = F.x / l; f._turnWorld(SIDE, a); };
// how far to the right of the way (dx, dz) his nose points
const off = (F, dx, dz) => atan2(F.z * dx - F.x * dz, F.x * dx + F.z * dz);
// Before a mouth: the way in. How far he is from being in its opening, and led into it if a mission says so. True: he is on his way in, and the rock before him is no rock
const ways = TUNNELS.map(t => [t.from, t.to].map((s, i) => { const p = LINE.at(s, {}), k = i ? -1 : 1; return { t, x: p.x, y: p.y, z: p.z, dx: -sin(p.heading) * k, dz: -cos(p.heading) * k, slope: Math.tan(p.pitch) * k }; })).flat();
export function wayIn(x, y, z, F, far = 1500) {
  for (let i = 0; i < ways.length; i++) {
    const m = ways[i], ex = m.x - x, ez = m.z - z, ahead = ex * m.dx + ez * m.dz; if (ahead < -60 || ahead > far || bore.shut[m.t.id]) continue; const run = F.x * m.dx + F.z * m.dz; if (run < 0.55) continue;
    const side = -ex * -m.dz - ez * m.dx, go = max(0, ahead) / run, sideIn = (x + F.x * go - m.x) * -m.dz + (z + F.z * go - m.z) * m.dx, upIn = y + F.y * go - m.y, wide = m.t.w / 2 + (bore.help ? 60 + ahead * 0.12 : 12); void side;
    if (abs(sideIn) < wide && upIn > -20 - (bore.help ? ahead * 0.10 : 0) && upIn < m.t.h + (bore.help ? 30 + ahead * 0.12 : 4)) { A.m = m; A.ahead = ahead; return true; }
  }
  return false;
}
function lead(f, x, y, z) {
  if (!wayIn(x, y, z, f.forward)) return false; const m = A.m, d = A.ahead; if (d < 20) return true; const k = (bore.help ? 1 : 0.35) * smooth(1500, 700, d) * (bore.help || d < 500 ? 1 : 0), dt = min(0.05, f.dt || 1 / 60); if (k <= 0 || !f._turnWorld) return true;
  const F = f.forward, tx = m.x + m.dx * 60 - x, tz = m.z + m.dz * 60 - z, l = hypot(tx, tz) || 1, e = off(F, tx / l, tz / l), up = atan2(m.y + m.t.h * 0.45 - y, l) - asin(clamp(F.y, -1, 1)); yaw(f, clamp(e * 1.8, -0.42, 0.42) * k * dt); pitch(f, clamp(up * 1.8, -0.42, 0.42) * k * dt); f._read?.(); return true;
}
// In it: whoever comes near a wall, the floor or the roof feels a hand before he feels the rock. It turns the nose along the tunnel (which bends and climbs) and a little inward, the harder the nearer, and does nothing in the middle
function guide(f, t, y, s, side, dx, dz, slope, back) {
  if (!f._turnWorld) return; const F = f.forward, dt = min(0.05, f.dt || 1 / 60), v = f.speed ?? 220, r = right(t, s), l = left(t, s), mid = (r - l) / 2, half = (r + l) / 2 - W, soon = (side + (F.x * -LINE_.dz + F.z * LINE_.dx) * v * 0.45 - mid) / half, o = (side - mid) / half * back;
  const k = max(smooth(0.35, 0.85, abs(o)), smooth(0.55, 1.05, abs(soon))), have = off(F, dx, dz), want = -clamp(o, -1, 1) * 0.40, e = want - have; if (k > 0 && (e * o < 0 || abs(have) > 0.5)) yaw(f, -clamp(e * 2.6, -1.0, 1.0) * k * dt);
  const lo = 19, hi = roof(t, s, side) - TOP, h = (y + (F.y - slope) * v * 0.6 - lo) / max(20, hi - lo), q = h < 0.32 ? 1 - smooth(0.02, 0.32, h) : h > 0.64 ? -smooth(0.64, 0.95, h) : 0, to = Math.atan(slope) + q * 0.14 - asin(clamp(F.y, -1, 1));
  if (q && to * q > 0) pitch(f, clamp(to * 3.4, -1.3, 1.3) * abs(q) * dt); if (k > 0 || q) f._read?.();
}
const LINE_ = { dx: 0, dz: 0 }, P0 = {}; let rubT = 0;
export function hold(f, ox, oz, wrap) {
  const P = f.pos, x = wrap(P.x - ox), z = wrap(P.z - oz), was = bore.inside; if (P.y > 2600) { bore.inside = false; bore.t = bore.id = null; bore.deep = 0; return null; }
  const t = within(x, z, ROOM), y = t ? P.y - B.y : 0, s = B.s, side = B.side, before = t ? min(s - t.from, t.to - s) : 0;
  // (nobody gets in but by its mouths, and nobody by one that is shut)
  const k = t && !bore.shut[t.id] && y > -40 && y < t.h + (was && bore.t === t ? 60 : 0) && (was && bore.t === t || (before < 60 && side < right(t, s) && side > -left(t, s) && (before < 0 || y < roof(t, s, side) + 10)));
  if (!k) { bore.inside = false; bore.t = bore.id = null; bore.deep = 0; return lead(f, x, P.y, z) ? false : null; }
  bore.inside = true; bore.t = t; bore.id = t.id; bore.s = s; bore.in = before; bore.side = side; bore.up = y; bore.deep = smooth(0, 80, before); LINE.at(s, P0); const F = f.forward, hx = -sin(P0.heading), hz = -cos(P0.heading), back = F.x * hx + F.z * hz < 0 ? -1 : 1, dx = hx * back, dz = hz * back, slope = Math.tan(P0.pitch) * back; LINE_.dx = hx; LINE_.dz = hz;
  guide(f, t, y, s, side, dx, dz, slope, back); if (before < 0) return false;
  let hit = false; const r = right(t, s) - W, l = left(t, s) - W, dt = min(0.05, f.dt || 1 / 60);
  if (side > r || side < -l) {
    const to = sign(side), over = side > r ? side - r : side + l; P.x -= -hz * over; P.z -= hx * over; hit = true; const nx = hz * to, nz = -hx * to, into = -(F.x * nx + F.z * nz);          // (n: away from that wall; the right hand is (-hz, hx))
    if (into > -0.02 && f._turnWorld) { yaw(f, min(0.05, 0.004 + into * 0.12) * (F.z * nx - F.x * nz < 0 ? -1 : 1)); f._read?.(); }
  }
  const top = B.y + roof(t, s, clamp(side, -l, r)) - TOP; if (P.y > top) { P.y = top; if (F.y - slope > 0.2) hit = true; if (F.y - slope > -0.02 && f._turnWorld) { pitch(f, -0.02 - min(0.05, max(0, F.y - slope) * 0.1)); f._read?.(); } }
  const low = B.y + 17; if (P.y < low) { P.y = low; if (F.y - slope < 0.03 && f._turnWorld) { pitch(f, 0.02 + min(0.05, max(0, slope - F.y) * 0.1)); f._read?.(); } }          // (over the rails he slides like that, and it costs nothing)
  rubT += dt; if (!hit) return false; if (rubT > 1.1) rubT = 0; return rubT < 0.12;
}
// Whoever looks out of a tunnel sees the country through its mouth and no other way: the four sides of that opening from where the eye is (AREA.window: land.js lays only what lies between them). fx, fz: which way he looks. `out`: four planes through the eye, three
// numbers each, over 0 inside. Null: in no tunnel, or so near a mouth that it is no frame any more
const E = {}, C4 = new Float64Array(12), wrap4 = [[0, 1], [1, 2], [2, 3], [3, 0]];
export function window(x, z, y, fx, fz, out) {
  const t = within(x, z, 3, 0); if (!t || y < B.y - 8 || y > B.y + t.h + 3) return null; const s = B.s; LINE.at(s, E); const up = -(fx * sin(E.heading) + fz * cos(E.heading)) > 0, m = up ? t.to : t.from; if (abs(m - s) < 60) return null;
  LINE.at(m, E); const h = t.w / 2 + 8, rx = cos(E.heading) * h, rz = -sin(E.heading) * h, a = E.x - x, b = E.z - z, lo = E.y - 14 - y, hi = E.y + t.h + 8 - y;
  C4[0] = a - rx; C4[1] = lo; C4[2] = b - rz; C4[3] = a + rx; C4[4] = lo; C4[5] = b + rz; C4[6] = a + rx; C4[7] = hi; C4[8] = b + rz; C4[9] = a - rx; C4[10] = hi; C4[11] = b - rz; const my = (lo + hi) / 2;
  for (let k = 0; k < 4; k++) { const i = wrap4[k][0] * 3, j = wrap4[k][1] * 3; let nx = C4[i + 1] * C4[j + 2] - C4[i + 2] * C4[j + 1], ny = C4[i + 2] * C4[j] - C4[i] * C4[j + 2], nz = C4[i] * C4[j + 1] - C4[i + 1] * C4[j]; const l = (hypot(nx, ny, nz) || 1) * (nx * a + ny * my + nz * b < 0 ? -1 : 1); out[k * 3] = nx / l; out[k * 3 + 1] = ny / l; out[k * 3 + 2] = nz / l; }
  return out;
}
// a place in a tunnel, as he sees it: { x, y, z } of s metres of the line, `side` to the right going up, `up` over the rails (metres from the country's middle)
export const place = (s, side = 0, up = 0, out = {}) => LINE.place(s, side, up, out);
