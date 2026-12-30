// The Line (Overtime, act 8): a hall 1,800 m long, 150 wide and 85 high, open at both ends, that he flies through; its drop hammers, its cranes, and the beat they keep. Plain numbers, metres from the country's middle; no page, no three.js: it runs in Node.
// What is seen of it: charter-line.js. Who runs it: src/mission-overtime.js (72); with nobody in charge it runs by itself, slowly (`tick`).
// In the hall's own metres: s from its west end toward the east, v from its middle toward the south, h over its floor.
// Three lanes lie side by side in it (v -49, 0, 49), each 45 m clear between columns. At five stations hammers forty metres wide come down in them, or a furnace stands there and the lane is shut. A hammer is either up (he goes under it) or down (he goes over it): there is always a way.
//   beat(t)          where a hammer is at t seconds of its own time: { y: 1 up .. 0 down, on: 'up' | 'groan' | 'fall' | 'down' | 'lift' }: two seconds up, a groan, down, and slowly up again: 4.8 s in all
//   hall             his place in it: { inside, s, v, h, deep }, what it does (`run` 0 to 1.6: how fast; `t`), `help` 0 to 1 (how much he is led), `slot`: the way through the next station { n, s, lane, high, v, h, sure } or null, `struck`: a hammer he has met (whoever reads it takes it away)
import { LEVEL as LEVELS } from './charter-plan.js';
const { abs, min, max, sign, sin, hypot, atan2, asin } = Math, clamp = (x, a, b) => (x < a ? a : x > b ? b : x), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const LINE1 = { x0: -4500, x1: -2700, z: -7600, long: 1800, half: 75, high: 85, y: LEVELS.overtime };
export const LANES = [-49, 0, 49], WIDE = 40, THICK = 14, HEAD = 26, LOW = 8, HIGH = 46, TOP = 74;          // (a hammer: how wide, how thick along the hall, how high its head is; its underside down and up; the lowest beam under the roof)
export const MIDS = { low: 27, high: 54 };          // where he is in the middle of the way, under one that is up and over one that is down
// what stands in each lane of each station (from its north side to its south): a number: a hammer, and when in the beat it begins (0 to 1); 'shut': a furnace from the floor to the roof; null: nothing
export const STATIONS = [{ s: 360, lanes: [null, 0, null] }, { s: 630, lanes: [0.5, 'shut', 0] }, { s: 900, lanes: ['shut', 0.35, 'shut'] }, { s: 1170, lanes: [0.05, 0.55, 'shut'] }, { s: 1440, lanes: ['shut', 0.8, 0.3] }];
export const HAMMERS = STATIONS.flatMap((q, n) => q.lanes.map((p, i) => (typeof p === 'number' ? { n, s: q.s, lane: i, v: LANES[i], phase: p * 4.8, y: 1, on: 'up', held: 0 } : null))).filter(Boolean).map((h, i) => ({ ...h, i }));
export const FURNACES = STATIONS.flatMap((q, n) => q.lanes.map((p, i) => (p === 'shut' ? { n, s: q.s, lane: i, v: LANES[i] } : null))).filter(Boolean);
// cranes under the roof that carry a wing or a hull across: s, how low it hangs, how long one way takes, where it begins
export const CRANES1 = [{ s: 495, h: 47, secs: 15, at: 0.1, what: 'wing' }, { s: 765, h: 44, secs: 17, at: 0.6, what: 'hull' }, { s: 1035, h: 49, secs: 14, at: 0.35, what: 'wing' }, { s: 1305, h: 43, secs: 18, at: 0.8, what: 'hull' }].map(c => ({ ...c, v: 0 }));
export const CLOCKS = [{ s: 1748, h: 48 }, { s: 52, h: 48 }];          // the master clock before the east end, and its spare before the west one
export const BEAT = { up: 2.0, groan: 0.5, fall: 0.22, down: 1.28, lift: 0.8 }, ROUND = 4.8;
export function beat(t, out = {}) {
  t = ((t % ROUND) + ROUND) % ROUND; if (t < 2.0) { out.on = 'up'; out.y = 1; } else if (t < 2.5) { out.on = 'groan'; out.y = 1 - 0.035 * (t - 2.0) / 0.5; } else if (t < 2.72) { const k = (t - 2.5) / 0.22; out.on = 'fall'; out.y = 0.965 * (1 - k * k); } else if (t < 4.0) { out.on = 'down'; out.y = 0; } else { const k = (t - 4.0) / 0.8; out.on = 'lift'; out.y = k * k * (3 - 2 * k); }
  out.left = out.on === 'up' ? 2.5 - t : out.on === 'groan' ? 2.5 - t : out.on === 'down' ? 4.0 - t : 0; out.t = t; return out;
}
export const hall = { inside: false, s: 0, v: 0, h: 0, deep: 0, run: 0.7, t: 0, help: 0, slot: null, struck: null, touch: 0, still: false, way: 1 };
/** as it is with nobody in it */
export function rest() { hall.run = 0.7; hall.help = 0; hall.slot = null; hall.struck = null; hall.still = false; for (const h of HAMMERS) { h.own = 0; h.held = 0; } }
const B = {};
// the hall goes on by dt seconds. near: { s, v, way (1 east, -1 west), speed }: whoever is flying in it; a hammer keeps still for the last second before he is there, so that what he saw is what he meets
export function tick(dt, near = null) {
  hall.t += dt * hall.run;
  // (what a crane carries is drawn aside when he comes straight at it: seen, and never quite in the way)
  for (const c of CRANES1) { const k = ((hall.t / c.secs + c.at) % 2 + 2) % 2; let to = 52 * sin((k < 1 ? k : 2 - k) * Math.PI - Math.PI / 2); if (near) { const left = (c.s - near.s) * near.way; if (left > -30 && left < near.speed * 1.6) { const d = c.v - near.v; if (abs(d) < 30) to = c.v + sign(d || 1) * 26; else to = c.v; } } c.v = clamp(c.v + clamp(to - c.v, -34 * dt, 34 * dt), -58, 58); }
  const S = near ? hall.slot : null;
  for (const h of HAMMERS) {
    const own = h.own ??= 0; let go = dt * hall.run; const now = beat(h.phase + own, B), up = now.on === 'up' || now.on === 'groan';
    if (hall.still) { if (now.on === 'up') go = 0; else go = max(go, dt * 0.6); }          // (switched off: each goes up once more and stays there)
    else if (near) {
      const left = (h.s - near.s) * near.way, secs = left / max(60, near.speed), his = S?.sure && S.n === h.n && S.lane === h.lane; if (left > -26 && (secs < 1.15 || his)) {
        if (his && S.high) { if (up) go = max(go * 1.4, now.t < 2.0 && secs < 1.3 ? dt * 5 : 0); else if (now.on === 'down') go = min(go, max(0, 3.98 - now.t)); else if (now.on === 'lift') go *= 2.2; } else if (his) { if (up) go = min(go, max(0, 1.98 - now.t)); else go = max(go * 1.4, secs < 1.3 ? dt * 3 : 0); }
        else if (up) go = min(go, max(0, now.t < 2.45 ? 2.45 - now.t : 0)); else if (now.on === 'down') go = min(go, max(0, 3.98 - now.t));
      }
    }
    h.own = own + go; const b = beat(h.phase + h.own, B); if (b.on !== h.on) { h.was = h.on; h.on = b.on; h.news = b.on; } h.y = b.y; h.left = b.left / max(0.2, hall.run);
  }
}
export const under1 = h => LOW + (HIGH - LOW) * h.y;          // a hammer's underside over the floor
// ---- the way through the next station for somebody at s, v, h who flies `way` with `speed`: the nearest of the ways that will be open when he is there. Chosen anew until he is a second and a half off, then it stays
const C1 = [];
export function wayAt(s, v, h, way, speed, dv = 0, was = null) {
  let q = null, n = -1; for (let i = 0; i < STATIONS.length; i++) { const d = (STATIONS[i].s - s) * way; if (d > -8 && (!q || d < (q.s - s) * way)) { q = STATIONS[i]; n = i; } } if (!q) return null;
  const left = (q.s - s) * way, secs = max(0, left) / max(70, speed); if (was && was.n === n && (secs < 1.5 || was.sure)) { was.sure = true; was.secs = secs; return was; }
  C1.length = 0; for (let i = 0; i < 3; i++) { const p = q.lanes[i]; if (p === 'shut') continue; if (p === null) { C1.push({ lane: i, high: false, v: LANES[i], h: 34 }); continue; } const H = HAMMERS.find(e => e.n === n && e.lane === i), b = beat(H.phase + (H.own ?? 0) + max(0, secs - 0.9) * hall.run, B), up = b.on === 'up' || b.on === 'groan' || b.on === 'lift'; C1.push({ lane: i, high: !up, v: LANES[i], h: up ? MIDS.low : MIDS.high }); }
  let best = null, bd = 1e9; const at = v + dv * min(secs, 1.6) * 0.6; for (const c of C1) { const d = abs(c.v - at) * 1.0 + abs(c.h - h) * 0.7 + (was && was.n === n && was.lane === c.lane ? -10 : 0); if (d < bd) { bd = d; best = c; } }
  return { n, s: q.s, ...best, secs, sure: false };
}

// ---- where he may be: AREA.under and AREA.hold (LAND's charter.js; as in src/areas/delta-cave.js)
const BEFORE = 60, ROOM = 14, X = x => x - LINE1.x0, V = z => z - LINE1.z;
const within = (x, z, room = 0, before = BEFORE) => { const s = X(x); return s > -before && s < LINE1.long + before && abs(V(z)) < LINE1.half + room; };
/** metres of floor under a place in the hall, else null */
export function under(x, z, y) { if (y === undefined) return hall.inside && within(x, z, 30) ? LINE1.y : null; return within(x, z, 0, 0) && y > LINE1.y - 20 && y < LINE1.y + LINE1.high ? LINE1.y : null; }
const UP = { x: 0, y: 1, z: 0 }, SIDE = { x: 1, y: 0, z: 0 };
const yaw = (f, a) => f._turnWorld(UP, a), pitch = (f, a) => { const F = f.forward, l = hypot(F.x, F.z) || 1; SIDE.x = -F.z / l; SIDE.z = F.x / l; f._turnWorld(SIDE, a); };
const off = (F, dx, dz) => atan2(F.z * dx - F.x * dz, F.x * dx + F.z * dz);          // how far to the right of the way (dx, dz) his nose points
// Before an end: is he on his way in? (rock and walls before him are none then), and with help he is led to its middle
export function wayIn(x, y, z, F, far = 1500) { const s = X(x), v = V(z), way = s < LINE1.long / 2 ? 1 : -1, left = way > 0 ? -s : s - LINE1.long; if (left < -20 || left > far || F.x * way < 0.5) return 0; const go = left / (F.x * way), vi = v + F.z * go, hi = y - LINE1.y + F.y * go, wide = LINE1.half + 6 + hall.help * (40 + left * 0.12); return abs(vi) < wide && hi > -30 - left * 0.1 && hi < LINE1.high + 10 + hall.help * (30 + left * 0.12) ? way : 0; }
function lead(f, x, y, z) {
  const way = wayIn(x, y, z, f.forward); if (!way) return false; const s = X(x), left = way > 0 ? -s : s - LINE1.long, k = hall.help * smooth(1500, 700, left), dt = min(0.05, f.dt || 1 / 60); if (k <= 0 || !f._turnWorld || left < 10) return true;
  const F = f.forward, tx = way * (left + 60), tz = LINE1.z - z, l = hypot(tx, tz) || 1, e = off(F, tx / l, tz / l), up = atan2(LINE1.y + 36 - y, l) - asin(clamp(F.y, -1, 1)); yaw(f, clamp(e * 1.8, -0.45, 0.45) * k * dt); pitch(f, clamp(up * 1.8, -0.45, 0.45) * k * dt); f._read?.(); return true;
}
let rubT = 0;
/** his aircraft in the hall: held off its walls, floor, roof, columns and furnaces with a hand on the nose; what a hammer does to him goes into hall.struck. Says whether he touched, or null: he is not in it */
export function hold(f, ox, oz, wrap) {
  const P = f.pos, x = wrap(P.x - ox), z = wrap(P.z - oz), was = hall.inside, h = P.y - LINE1.y; let s = X(x), v = V(z);
  const k = within(x, z, was ? 30 : 0) && h > -40 && h < LINE1.high + (was ? 40 : -4) && (was || s < 80 || s > LINE1.long - 80); if (!k) { hall.inside = false; hall.deep = 0; hall.slot = null; return h > 1400 ? null : lead(f, x, P.y, z) ? false : null; }
  const F = f.forward, dt = min(0.05, f.dt || 1 / 60), speed = f.speed ?? 200, way = hall.way = F.x >= 0 ? 1 : -1, before = min(s, LINE1.long - s); hall.inside = true; hall.s = s; hall.v = v; hall.h = h; hall.deep = smooth(0, 110, before);
  let hit = false; const S = hall.slot = before > -60 ? wayAt(s, v, h, way, speed, F.z * speed, hall.slot) : null;
  // ---- a hand on the stick: toward the way that is open, the more the more he is helped; and away from the walls for everybody
  if (f._turnWorld) {
    let wantV = 0, wantH = 38, pull = 0; if (S) { wantV = S.v; wantH = S.h; pull = hall.help * smooth(330, 200, (S.s - s) * way); } const ahead = S ? max(50, (S.s - s) * way) : 200;
    if (pull > 0) { const e = off(F, way * ahead, wantV - v), u = atan2(wantH - h, ahead) - asin(clamp(F.y, -1, 1)); yaw(f, clamp(e * 2.4, -0.8, 0.8) * pull * dt); pitch(f, clamp(u * 2.6, -0.8, 0.8) * pull * dt); }
    const half = LINE1.half - ROOM, soon = v + F.z * speed * 0.45, over = max(abs(v) / half, abs(soon) / half); if (over > 0.72) { const to = sign(abs(v) > abs(soon) ? v : soon), e = off(F, way, -to * 0.32 * smooth(0.72, 1.05, over)); if (e * to * way > 0) yaw(f, clamp(e * 2.6, -1, 1) * dt); }
    const hs = h + F.y * speed * 0.6, lo = 12, hi = TOP - 8; if (hs < lo + 6 && F.y < 0.05) pitch(f, clamp((lo + 6 - hs) * 0.05, 0, 1.2) * dt); if (hs > hi - 6 && F.y > -0.05) pitch(f, -clamp((hs - hi + 6) * 0.05, 0, 1.2) * dt); f._read?.();
  }
  // ---- walls, roof, floor
  const half = LINE1.half - ROOM; if (abs(v) > half) { const to = sign(v); P.z -= to * (abs(v) - half); v = to * half; hit = true; if (F.z * to > -0.02 && f._turnWorld) { yaw(f, min(0.05, 0.004 + max(0, F.z * to) * 0.12) * (F.x * to > 0 ? 1 : -1)); f._read?.(); } }
  const top = LINE1.y + TOP - 8; if (P.y > top) { P.y = top; if (F.y > 0.2) hit = true; if (F.y > -0.02 && f._turnWorld) { pitch(f, -0.02 - min(0.05, max(0, F.y) * 0.1)); f._read?.(); } } const low = LINE1.y + 12; if (P.y < low) { P.y = low; if (F.y < 0.03 && f._turnWorld) { pitch(f, 0.02 + min(0.05, max(0, -F.y) * 0.1)); f._read?.(); } }
  // ---- what stands in it: at each station columns between the lanes, furnaces, hammers
  for (let i = 0; i < STATIONS.length; i++) { const q = STATIONS[i], d = (q.s - s) * way; if (d > 16 || d < -14) continue; let lane = v < -24.5 ? 0 : v > 24.5 ? 2 : 1; const p = q.lanes[lane];
    if (p === 'shut') { let to = null, bd = 1e9; for (let j = 0; j < 3; j++) if (q.lanes[j] !== 'shut' && abs(LANES[j] - v) < bd) { bd = abs(LANES[j] - v); to = j; } if (to !== null) { const edge = LANES[to] + sign(v - LANES[to]) * 21, deep1 = abs(v - edge); if (!hall.struck && hall.touch !== i + 1 + way * 20) { hall.struck = { what: 'furnace', n: i, deep: deep1 }; hall.touch = i + 1 + way * 20; } P.z += clamp(edge - v, -180 * dt, 180 * dt) + (abs(edge - v) < 6 ? edge - v : 0); hit = true; } continue; }
    const u = v - LANES[lane]; if (abs(u) > 15 && q.lanes.some(e => e !== null)) { P.z -= sign(u) * min(abs(u) - 15, 40 * dt); }          // (the columns: drawn in past them)
    if (typeof p === 'number') { const H = HAMMERS.find(e => e.n === i && e.lane === lane), foot = under1(H), head = foot + HEAD, hh = P.y - LINE1.y; if (hh > foot - 5 && hh < head + 5) { const up = H.y < 0.5, need = up ? head + 5 - hh : hh - foot + 5; P.y += clamp(up ? need : -need, -170 * dt, 170 * dt) + (need < 5 ? (up ? need : -need) : 0); hit = true; if (hall.touch !== i + 1 + way * 20) { hall.touch = i + 1 + way * 20; hall.struck = { what: 'hammer', n: i, deep: need, H }; } } }
  }
  // ---- what hangs from the cranes: it swings away, and it costs little
  for (const c of CRANES1) if (abs(s - c.s) < 9 && abs(v - c.v) < 15 && abs(P.y - LINE1.y - c.h) < 7 && hall.touch !== c) { hall.touch = c; hall.struck = { what: 'load', c, deep: 3 }; hit = true; }
  if (typeof hall.touch === 'number' && hall.touch && !STATIONS.some(q => abs(q.s - s) < 60) || typeof hall.touch === 'object' && hall.touch && abs(hall.touch.s - s) > 60) hall.touch = 0;
  rubT += dt; if (!hit) return false; if (rubT > 1.1) rubT = 0; return rubT < 0.12;
}
/** a place in it: metres from the country's middle */
export const place = (s, v = 0, h = 0, out = {}) => { out.x = LINE1.x0 + s; out.y = LINE1.y + h; out.z = LINE1.z + v; return out; };
// Whoever looks out of the hall sees the country through its end and no other way: four planes through the eye, over 0 inside (AREA.window, as in peaks-bore.js). Null: he isn't in it, or so near an end that it is no frame any more
const C4 = new Float64Array(12), NEXT4 = [[0, 1], [1, 2], [2, 3], [3, 0]];
export function window(x, z, y, fx, fz, out) {
  if (!within(x, z, 0, 0) || y < LINE1.y - 2 || y > LINE1.y + LINE1.high) return null; const e = fx > 0 ? LINE1.x1 : LINE1.x0; if (abs(e - x) < 70 || abs(fx) < 0.35) return null; const w = LINE1.half + 6, a = e - x, lo = LINE1.y - 12 - y, hi = LINE1.y + LINE1.high + 6 - y, z0 = LINE1.z - w - z, z1 = LINE1.z + w - z;
  C4.set([a, lo, z0, a, lo, z1, a, hi, z1, a, hi, z0]); const my = (lo + hi) / 2, mz = (z0 + z1) / 2; for (let k = 0; k < 4; k++) { const i = NEXT4[k][0] * 3, j = NEXT4[k][1] * 3; let nx = C4[i + 1] * C4[j + 2] - C4[i + 2] * C4[j + 1], ny = C4[i + 2] * C4[j] - C4[i] * C4[j + 2], nz = C4[i] * C4[j + 1] - C4[i + 1] * C4[j]; const l = (hypot(nx, ny, nz) || 1) * (nx * a + ny * my + nz * mz < 0 ? -1 : 1); out[k * 3] = nx / l; out[k * 3 + 1] = ny / l; out[k * 3 + 2] = nz / l; } return out;
}
