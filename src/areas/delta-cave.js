// The hall behind the Long Veil (mission 38, VEIL): in through the falling water, up a nave as large as a cathedral, round a bend, and out of the cliff a mile and a half farther east. Plain numbers, metres from the country's middle; no
// page, no three.js. The mountain in the grid of heights stays whole: the hall is a hole in what is asked (`under`), and what is seen of it is a skin of rock of its own (delta-cave-rock.js). From inside, the land's own faces are turned
// away and are not drawn, so that he sees out through the water.
//
// Its line: s metres past the water, `side` metres to the right of the middle.  0 .. 758 due north; then a bend to the right; then south-south-east to the hole in the cliff.
export const IN = [-5200, -11182], R = 620, TURN = 160 * Math.PI / 180, NAVE = 758, BEND = R * TURN, FRONT = -190;          // (the hall is asked for from 190 m before the water on: there the foot of the wall begins to climb)
const CX = IN[0] + R, CZ = IN[1] - NAVE, HX = Math.sin(TURN), HZ = -Math.cos(TURN);          // the middle of the bend, and the way out of it
const EX = CX - R * Math.cos(TURN), EZ = CZ - R * Math.sin(TURN), S2 = NAVE + BEND;
export const LONG = 3360, OUT = LONG + 260;                      // the edge of the hole, and how far out before it he is still held
export const WATER = 100;                                 // the dock's water
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const halfAt = s => (s < 0 ? 158 : 150 + 30 * smooth(40, 260, s) - 92 * smooth(760, 1500, s) - 6 * smooth(2500, 3300, s));          // half as wide as it is
export const floorAt = s => WATER + 3 * smooth(800, 900, s) + 46 * smooth(1700, 3250, s);
export const highAt = s => 138 + 28 * smooth(60, 240, s) - 68 * smooth(850, 1600, s) + 6 * smooth(3000, 3360, s);                 // from the floor to the top of the vault
export const roofAt = (s, side) => { const h = highAt(s), u = Math.min(1, Math.abs(side) / halfAt(s)); return floorAt(s) + h * (0.52 + 0.48 * Math.sqrt(1 - u * u)); };
// a place in it
export function caveAt(s, side = 0, out = {}) {
  let x, z, dx, dz;
  if (s <= NAVE) { x = IN[0]; z = IN[1] - s; dx = 0; dz = -1; }
  else if (s < S2) { const a = (s - NAVE) / R; x = CX - R * Math.cos(a); z = CZ - R * Math.sin(a); dx = Math.sin(a); dz = -Math.cos(a); }
  else { const t = s - S2; x = EX + HX * t; z = EZ + HZ * t; dx = HX; dz = HZ; }
  out.x = x - dz * side; out.z = z + dx * side; out.y = out.floor = floorAt(s); out.dx = dx; out.dz = dz; out.half = halfAt(s); out.roof = roofAt(s, side); return out;
}
// ...and the other way round: { s, side } of a place, or null if it is nowhere near the hall's line
const Q = { s: 0, side: 0 };
export function alongCave(x, z, room = 0) {
  if (x < -5480 || x > -3350 || z > -10820 || z < -12820) return null;
  let s, side;
  if (z > CZ && x < CX - 60) { s = IN[1] - z; side = x - IN[0]; }
  else {
    const px = x - CX, pz = z - CZ; let a = Math.atan2(-pz, -px); if (a < -1.6) a += Math.PI * 2;
    if (a <= TURN) { if (a < 0) return null; s = NAVE + a * R; side = R - Math.hypot(px, pz); }
    else { const ex = x - EX, ez = z - EZ; s = S2 + ex * HX + ez * HZ; side = -ex * HZ + ez * HX; }
  }
  if (s < FRONT || s > OUT || Math.abs(side) > halfAt(s) + room) return null; Q.s = s; Q.side = side; return Q;
}
// `inside`: his own aircraft is in the hall just now. Whoever asks for the ground without saying how high he is asks for him, and gets the floor then and the mountain's back else.
export const cave = { open: true, inside: false, s: 0, side: 0, help: false };          // (help: somebody is to go in: whoever comes at the water nearly right is led into the middle of it, gently; src/mission-longveil.js)
const ROOM = 60;                                           // (so far into the rock beside the hall it is still the hall's wall that is asked, not the mountain's back)
// metres of floor at a place in the hall (y: how high; none said: see above), else null
export function under(x, z, y) {
  if (!cave.open || x < -5480 || x > -3350 || z > -10820 || z < -12820) return null;
  if (y === undefined) { if (!cave.inside) return null; const q = alongCave(x, z); return q ? floorAt(q.s) : null; }
  const q = alongCave(x, z); return q && y < roofAt(q.s, q.side) && y > floorAt(q.s) - 60 ? floorAt(q.s) : null;
}
// Is there rock at a place in the hall's line (for shots, and for what stands in it)?
export const clear = (x, y, z) => { const q = alongCave(x, z); return !!q && y > floorAt(q.s) && y < roofAt(q.s, q.side); };
// Hold his aircraft in it: off the walls sideways, the nose turned along them as a hand on a rail; under the vault. f: the flight ({ pos, forward, _turnWorld }); ox, oz: the world's metres of the country's middle, wrap: its short way round.
// Says whether he was touching, or null if he is not in the hall at all. (Asked in every step of the flight: src/river-run.js)
const UP = { x: 0, y: 1, z: 0 }, W = 17, TOP = 24, AT = {}, SIDE = { x: 1, y: 0, z: 0 };
function lead(f, x, y, z) {
  const F = f.forward, dz = z - (IN[1] - 60); if (dz < 30 || dz > 1500 || Math.abs(x - IN[0]) > 620 || y > 520 || F.z > -0.6 || !f._turnWorld) return; const dt = Math.min(0.05, f.dt || 1 / 60), k = smooth(1500, 800, dz), l = Math.hypot(F.x, F.z) || 1;
  const a = Math.atan2(IN[0] - x, dz) - Math.atan2(F.x, -F.z), up = Math.atan2(WATER + 62 - y, Math.hypot(IN[0] - x, dz)) - Math.asin(Math.max(-1, Math.min(1, F.y))), q = (v, most) => Math.max(-most, Math.min(most, v * 1.8)) * k * dt;
  f._turnWorld(UP, -q(a, 0.42)); SIDE.x = -F.z / l; SIDE.z = F.x / l; f._turnWorld(SIDE, q(up, y > 190 ? 0.6 : 0.4)); f._read?.();
}
// In the hall: whoever comes near a wall, the floor or the vault feels a hand before he feels the rock. It turns the nose along the hall and a little inward, the harder the nearer, and does nothing in the middle
function guide(f, y, s, side) {
  if (!f._turnWorld) return; const F = f.forward, c = caveAt(s, 0, AT), back = F.x * c.dx + F.z * c.dz < 0 ? -1 : 1, dx = c.dx * back, dz = c.dz * back, off = side * back / halfAt(s), dt = Math.min(0.05, f.dt || 1 / 60), l = Math.hypot(F.x, F.z) || 1, fl = floorAt(s) + 19, room = roofAt(s, side) - TOP - fl, h = (y + F.y * (f.speed ?? 220) * 0.7 - fl) / room;          // (h: how high between the floor and the vault he will be in a moment, 0 to 1)
  const k = smooth(0.30, 0.80, Math.abs(off)), have = Math.atan2(F.z * dx - F.x * dz, F.x * dx + F.z * dz), want = -off * 0.42, e = want - have;          // (have: how far to the right of the hall's line his nose points)
  if (k > 0 && e * off < 0) f._turnWorld(UP, -Math.max(-0.85, Math.min(0.85, e * 2.4)) * k * dt);
  const v = h < 0.34 ? 1 - smooth(0.04, 0.34, h) : h > 0.62 ? -smooth(0.62, 0.94, h) : 0, now = Math.asin(Math.max(-1, Math.min(1, F.y))), to = v * 0.14 - now;
  if (v && to * v > 0) { SIDE.x = -F.z / l; SIDE.z = F.x / l; f._turnWorld(SIDE, Math.max(-1.3, Math.min(1.3, to * 3.4)) * Math.abs(v) * dt); }
  if (k > 0 || v) f._read?.();
}
let rubT = 0;          // (a touch is told once, and again after a second: along these walls he slides, they do not grind him down)
export function hold(f, ox, oz, wrap) {
  const P = f.pos, x = wrap(P.x - ox), z = wrap(P.z - oz), was = cave.inside; if (cave.help && cave.open && !was) lead(f, x, P.y, z); if (!cave.open || x < -5700 || x > -3100 || z > -10700 || z < -13000) { cave.inside = false; return null; }
  const q = alongCave(x, z, ROOM), k = q && P.y < floorAt(q.s) + highAt(q.s) + (was ? 60 : -8) && P.y > floorAt(q.s) - 60 && (was || (Math.abs(q.side) < halfAt(q.s) && (q.s < 40 || q.s > LONG - 40)));          // (nobody gets in but by its two doors)
  cave.inside = !!k; if (!k) return null; const s = cave.s = q.s, side = cave.side = q.side; if (s < 25 || s > LONG - 10) { if (s < 25 && s > -170 && f.forward.z < -0.3) guide(f, P.y, Math.max(s, 0), side); return false; }
  let hit = false; const h = halfAt(s) - W, F = f.forward, dt = Math.min(0.05, f.dt || 1 / 60); guide(f, P.y, s, side);
  if (Math.abs(side) > h) {
    const to = Math.sign(side), c = caveAt(s, to * h, AT), nx = c.dz * to, nz = -c.dx * to; P.x += (c.x - x); P.z += (c.z - z); hit = true;          // (n: away from that wall)
    const into = -(F.x * nx + F.z * nz); if (into > -0.02 && f._turnWorld) { f._turnWorld(UP, Math.min(0.05, 0.004 + into * 0.12) * (F.z * nx - F.x * nz < 0 ? -1 : 1)); f._read?.(); }
  }
  const top = roofAt(s, Math.max(-h, Math.min(h, side))) - TOP; if (P.y > top) { P.y = top; if (F.y > 0.2) hit = true; if (F.y > -0.02 && f._turnBody) { f._turnBody(-0.02 - Math.min(0.05, F.y * 0.1), 0, 0); f._read?.(); } }
  const low = floorAt(s) + 19; if (P.y < low) { P.y = low; if (F.y < 0.03 && f._turnBody) { f._turnBody(0.02 + Math.min(0.05, -F.y * 0.1), 0, 0); f._read?.(); } }          // (over the floor he slides like that, and it costs nothing)
  rubT += dt; if (!hit) return false; if (rubT > 1.1) rubT = 0; return rubT < 0.12;
}
// Somebody on his way in through the water: what stands before him is no rock (x, z: metres of the country; f: where the nose points)
export const wayIn = (x, y, z, f) => cave.open && z < IN[1] + 2600 && z > IN[1] - 40 && f.z < -0.6 && (cave.help ? y < 330 : Math.abs(y + f.y / -f.z * (z - IN[1]) - 162) < 68) &&          /* (nobody leads him down when no mission does: then his way has to end in the opening) */ Math.abs(x - IN[0] + f.x / -f.z * (z - IN[1])) < 175;
// Round its door in the cliff nothing grows: what stands on the land's face there would hang in the air for whoever looks out (delta.js, scatter)
export const atDoor = (x, z) => x > -3850 && x < -3540 && z > -11480 && z < -11150;
