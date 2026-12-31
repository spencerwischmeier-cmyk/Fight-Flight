// What stands in the Charterlands and is hit (act 8, SIGNET): ONE list for everybody, plain numbers, asked by place. No page, no three.js: runs in Node.   docs/CHARTER-CITY.md
//   stands(name, list)   puts things there: { x, z, y (its foot, metres over the water; for a bridge's deck or an arch: its underside), h (how high), w, d (all of its width and depth), a (radians, 0: w lies along x), taper (metres each side is drawn in at the top) } or { x, z, y, h, r } for a round one.
//                        the same name again: the new list in place of the old one. Answers with a handle: { show(bool) } (a gate that opens, a chimney that has fallen)
//   falls(name)          all of it is gone                on(name, bool)      there or not, quickly (nothing is laid out anew)
//   topAt(x, z)          the highest top there, 0 where nothing stands        over(x, z, y)     the top of the thing that the point is inside of, else 0 (AREA.over: rounds, missiles, wrecks and locks ask this)
//   solid(x, y, z)       is it inside something?          between(a, b)       does something stand between two points { x, y, z }?          among(x, y, z)      is he down between houses?
//   hold(f)              what a wall does to his jet: pushed off, the nose turned along it (src/scrape.js says what it costs)              fly(it, flight, S)       puts all of that round his jet while the country is up (AREA.towers; bring.js calls it)
//   first(f)             f() is called before the first question: for whoever lays his things only when they are asked for
// x, z: metres from the country's middle. The way it is done is city-solid.js'.
import { reach } from '../reach.js';
import { game } from '../game.js';
const X0 = -20600, CELL = 200, NX = 206, H = 11, MARGIN = 26, MID = 32768, wrap = d => d - 65536 * Math.round(d / 65536);
const names = new Map(), waiting = [];
let S = null, on1 = null, from = null, who = null, high = null, old = true;
export const first = f => { waiting.push(f); old = true; };
export function stands(name, list) {
  const a = new Float32Array(list.length * H); list.forEach((q, i) => { const o = i * H, r = q.r ?? 0; a[o] = q.x; a[o + 1] = q.z; a[o + 2] = q.y ?? 0; a[o + 3] = (q.y ?? 0) + q.h; a[o + 4] = r || q.w / 2; a[o + 5] = r || q.d / 2; a[o + 6] = Math.cos(q.a ?? 0); a[o + 7] = Math.sin(q.a ?? 0); a[o + 8] = r; a[o + 9] = q.taper ?? 0; a[o + 10] = q.lies ?? 0; });
  names.set(name, { a, on: true, at: 0 }); old = true; return { show: v => on(name, v) };
}
export const falls = name => { if (names.delete(name)) old = true; };
export function on(name, v) { const q = names.get(name); if (!q || q.on === !!v) return; q.on = !!v; if (!old) on1.fill(v ? 1 : 0, q.at, q.at + q.a.length / H); }
function lay() {
  while (waiting.length) waiting.shift()(); old = false;
  let n = 0; for (const q of names.values()) { q.at = n; n += q.a.length / H; } S = new Float32Array(n * H); on1 = new Uint8Array(n); for (const q of names.values()) { S.set(q.a, q.at * H); on1.fill(q.on ? 1 : 0, q.at, q.at + q.a.length / H); }
  high = new Float32Array(NX * NX); from = new Uint32Array(NX * NX + 1); let k = 0;
  for (let turn = 0; turn < 2; turn++) {
    for (let i = 0; i < n; i++) { const o = i * H, c = Math.abs(S[o + 6]), s = Math.abs(S[o + 7]), rx = (S[o + 8] || S[o + 4] * c + S[o + 5] * s) + MARGIN, rz = (S[o + 8] || S[o + 4] * s + S[o + 5] * c) + MARGIN, a0 = Math.max(0, Math.floor((S[o] - rx - X0) / CELL)), a1 = Math.min(NX - 1, Math.floor((S[o] + rx - X0) / CELL)), b0 = Math.max(0, Math.floor((S[o + 1] - rz - X0) / CELL)), b1 = Math.min(NX - 1, Math.floor((S[o + 1] + rz - X0) / CELL));
      for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) { const c9 = b * NX + a; if (turn) who[--from[c9]] = i; else { from[c9]++; k++; if (S[o + 3] > high[c9]) high[c9] = S[o + 3]; } } }
    if (!turn) { who = new Uint32Array(k); let sum = 0; for (let c = 0; c < NX * NX; c++) { sum += from[c]; from[c] = sum; } from[NX * NX] = sum; }
  }
}
/** all that stands, one after the other (one object, used again): for whoever throws shadows */
export function* boxes() { if (old) lay(); const q = {}; for (let i = 0, n = on1.length; i < n; i++) { const o = i * H; q.x = S[o]; q.z = S[o + 1]; q.foot = S[o + 2]; q.top = S[o + 3]; q.hu = S[o + 4]; q.hv = S[o + 5]; q.c = S[o + 6]; q.s = S[o + 7]; q.on = !!on1[i]; yield q; } }
const cellAt = (x, z) => { const a = Math.floor((x - X0) / CELL), b = Math.floor((z - X0) / CELL); return a < 0 || b < 0 || a >= NX || b >= NX ? -1 : b * NX + a; };
export function over(x, z, y, m = 0) {
  const c = cellAt(x, z); if (c < 0) return 0; if (old) lay(); if (y >= high[c]) return 0; let top = 0;
  for (let k = from[c], e = from[c + 1]; k < e; k++) {
    const i = who[k], o = i * H, t = S[o + 3]; if (t <= top || y >= t || !on1[i] || y > -1 && y < S[o + 2]) continue; const dx = x - S[o], dz = z - S[o + 1], in1 = S[o + 9] ? S[o + 9] * Math.max(0, y - S[o + 2]) / (t - S[o + 2]) : 0;
    if (S[o + 8]) { const r = S[o + 8] - in1 + m; if (dx * dx + dz * dz < r * r) top = t; continue; }
    const u = dx * S[o + 6] + dz * S[o + 7], v = dz * S[o + 6] - dx * S[o + 7], hu = S[o + 4] - in1 + m, hv = S[o + 5] - in1 + m; if (u < hu && u > -hu && v < hv && v > -hv) top = t;
  }
  return top;
}
export const topAt = (x, z) => over(x, z, -1);
export const solid = (x, y, z) => over(x, z, y) > 0;
export function between(a, b) { const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, n = Math.min(400, Math.ceil(Math.hypot(dx, dz) / 22) + 1); for (let i = 1; i < n; i++) { const t = i / n; if (over(a.x + dx * t, a.z + dz * t, a.y + dy * t) > 0) return true; } return false; }
export function among(x, y, z) { const a = Math.floor((x - X0) / CELL), b = Math.floor((z - X0) / CELL); if (a < 0 || b < 0 || a >= NX || b >= NX) return false; if (old) lay(); for (let j = Math.max(0, b - 1); j <= Math.min(NX - 1, b + 1); j++) for (let i = Math.max(0, a - 1); i <= Math.min(NX - 1, a + 1); i++) if (high[j * NX + i] > y + 6) return true; return false; }

// ---- his jet at a wall. ROOM: metres he is held off it (as far as his wings reach just now: reach(), src/flight.js; it was 10); EDGE: so near under a roof's edge he goes over it
let ROOM = 6; const EDGE = 5, UP = { x: 0, y: 1, z: 0 }, AX = { x: 0, y: 1, z: 0 }, was = { x: 0, y: 0, z: 0, ok: false };
export const WALLS = { near: 1e9, nx: 0, nz: 0, up: 0 };      // (the wall beside him: metres to it, which way is out of it)
export function hold(f) {
  ROOM = f.right ? reach(f) + 0.4 : 6; const P = f.pos; let x = wrap(P.x - MID), z = wrap(P.z - MID), hit = false, hit2 = false; const y = P.y, c = cellAt(x, z); WALLS.near = 1e9;
  if (c < 0 || y > 700) { was.ok = false; return false; } if (old) lay(); if (y > high[c] + 2) { was.x = x; was.y = y; was.z = z; was.ok = true; return false; }
  if (was.ok && Math.hypot(x - was.x, z - was.z) > 60) was.ok = false;
  for (let turn = 0; turn < 3; turn++) {
    let again = false; const c1 = cellAt(x, z); if (c1 < 0) break;
    for (let k = from[c1]; k < from[c1 + 1]; k++) {
      const i = who[k], o = i * H, t = S[o + 3]; if (!on1[i] || y > t - EDGE || y < S[o + 2] - 4) continue; const in1 = S[o + 9] ? S[o + 9] * Math.max(0, y - S[o + 2]) / (t - S[o + 2]) : 0, dx = x - S[o], dz = z - S[o + 1];
      if (S[o + 8]) { const r = S[o + 8] - in1, l = Math.hypot(dx, dz) || 1e-3, d = l - r; if (d > ROOM) { if (d < WALLS.near) { WALLS.near = d; WALLS.nx = dx / l; WALLS.nz = dz / l; } continue; } const nx = dx / l, nz = dz / l; x += nx * (ROOM + 0.05 - d); z += nz * (ROOM + 0.05 - d); hit = again = true; WALLS.near = 0; WALLS.nx = nx; WALLS.nz = nz; _turn(f, nx, nz); continue; }
      const C = S[o + 6], s = S[o + 7], hu = S[o + 4] - in1, hv = S[o + 5] - in1, u = dx * C + dz * s, v = dz * C - dx * s, a = Math.abs(u) - hu, b = Math.abs(v) - hv;
      if (a > ROOM || b > ROOM) { const d = Math.hypot(Math.max(a, 0), Math.max(b, 0)); if (d < WALLS.near) { WALLS.near = d; const su = a > b ? Math.sign(u) : 0, sv = a > b ? 0 : Math.sign(v); WALLS.nx = su * C - sv * s; WALLS.nz = su * s + sv * C; } continue; }
      // (out by the side he came from; if that cannot be told, by the nearest)
      let side = a > b; if (was.ok) { const ex = was.x - S[o], ez = was.z - S[o + 1], a1 = Math.abs(ex * C + ez * s) - hu, b1 = Math.abs(ez * C - ex * s) - hv; if (Math.max(a1, b1) > ROOM - 0.5) side = a1 > b1; }
      let nu = 0, nv = 0, d; if (side) { nu = u < 0 ? -1 : 1; if (was.ok) { const e = (was.x - S[o]) * C + (was.z - S[o + 1]) * s; if (Math.abs(e) > hu) nu = e < 0 ? -1 : 1; } d = hu + ROOM + 0.05 - u * nu; } else { nv = v < 0 ? -1 : 1; if (was.ok) { const e = (was.z - S[o + 1]) * C - (was.x - S[o]) * s; if (Math.abs(e) > hv) nv = e < 0 ? -1 : 1; } d = hv + ROOM + 0.05 - v * nv; }
      const nx = nu * C - nv * s, nz = nu * s + nv * C; x += nx * d; z += nz * d; hit = again = true; WALLS.near = 0; WALLS.nx = nx; WALLS.nz = nz; _turn(f, nx, nz);
    }
    if (!again) break;
    if (turn === 2 && was.ok) { x = was.x; z = was.z; }      // (a gap too narrow for him: back to where there was room, and the nose goes on turning)
  }
  // (a corner he would clip by a few metres: seen half a second ahead, he's drawn aside past it)
  { const F = f.forward, L = f.speed * 0.45, ax = x + F.x * L, az = z + F.z * L, ay = y + F.y * L, c2 = cellAt(ax, az); if (c2 >= 0 && ay < high[c2]) for (let k = from[c2]; k < from[c2 + 1]; k++) {
    const i = who[k], o = i * H, t = S[o + 3]; if (!on1[i] || S[o + 8] || ay > t - EDGE || y > t - EDGE || y < S[o + 2]) continue; const C = S[o + 6], s = S[o + 7], hu = S[o + 4] + ROOM + 1, hv = S[o + 5] + ROOM + 1, ex = ax - S[o], ez = az - S[o + 1], u = ex * C + ez * s, v = ez * C - ex * s, dx = x - S[o], dz = z - S[o + 1], fu = F.x * C + F.z * s, fv = F.z * C - F.x * s;
    let pu = u, pv = v; if (Math.abs(u) > hu || Math.abs(v) > hv) { const q = Math.max(0, Math.min(1, -((dx * C + dz * s) * fu + (dz * C - dx * s) * fv) / ((fu * fu + fv * fv) * L || 1))); pu = dx * C + dz * s + fu * L * q; pv = dz * C - dx * s + fv * L * q; if (Math.abs(pu) > hu || Math.abs(pv) > hv) continue; }
    const acrossU = Math.abs(fu) < Math.abs(fv), at = acrossU ? pu : pv, half = acrossU ? hu : hv, clip = half - Math.abs(at); if (clip > 30 || clip <= 0) continue; const w = at < 0 ? -1 : 1, nx = acrossU ? w * C : -w * s, nz = acrossU ? w * s : w * C, by = Math.min(clip, 1.25); if (over(x + nx * (by + ROOM * 0.6), z + nz * (by + ROOM * 0.6), y) > 0) continue; x += nx * by; z += nz * by; hit2 = true; _turn2(f, nx, nz); break;
  } }
  if (hit || hit2) { P.x = x + MID; P.z = z + MID; } was.x = x; was.y = y; was.z = z; was.ok = true; return hit;
}
// the nose is turned out along the wall, as a hand on a rail; up a wall as well as along it
function _turn(f, nx, nz) {
  const F = f.forward, into = -(F.x * nx + F.z * nz); if (into <= 0 || !f._turnWorld) return; const ax = F.y * nz, ay = F.z * nx - F.x * nz, az = -F.y * nx, l = Math.hypot(ax, ay, az); if (l < 0.02) { f._turnWorld(UP, 0.04); f._read?.(); return; }
  AX.x = ax / l; AX.y = ay / l; AX.z = az / l; f._turnWorld(AX, Math.min(0.055, into * 0.12)); f._read?.();
}
const _turn2 = (f, nx, nz) => { if (!f._turnWorld) return; const F = f.forward; f._turnWorld(UP, 0.012 * (F.z * nx - F.x * nz < 0 ? -1 : 1)); f._read?.(); };
// the camera stays out of the houses: on the way from the jet to where it wants to be, it stops before the wall
export function eye(c, p) {
  const x = wrap(p.x - MID), z = wrap(p.z - MID), cx = wrap(c.x - MID), cz = wrap(c.z - MID); if (cellAt(cx, cz) < 0 || !over(cx, cz, c.y, 2.5)) return; let lo = 0, hi = 1;
  for (let i = 0; i < 7; i++) { const m = (lo + hi) / 2; if (over(x + (cx - x) * m, z + (cz - z) * m, p.y + (c.y - p.y) * m, 2.5)) hi = m; else lo = m; }
  if (lo < 0.02) return; c.x += (cx - x) * (lo - 1); c.y += (c.y - p.y) * (lo - 1); c.z += (cz - z) * (lo - 1);
}
// (a roof under him is the ground: he is lifted over its edge no faster than a metre a step. What hangs over him is not)
const under = (x, z, y) => { const t = over(x, z, y); if (t) return t; const c = cellAt(x, z); if (c < 0 || y > high[c] + 60) return 0; let top = 0; for (let k = from[c]; k < from[c + 1]; k++) { const i = who[k], o = i * H, t1 = S[o + 3]; if (!on1[i] || t1 <= top || t1 > y + EDGE) continue; const dx = x - S[o], dz = z - S[o + 1], in1 = S[o + 9]; if (S[o + 8] ? dx * dx + dz * dz < (S[o + 8] - in1) ** 2 : Math.abs(dx * S[o + 6] + dz * S[o + 7]) < S[o + 4] - in1 && Math.abs(dz * S[o + 6] - dx * S[o + 7]) < S[o + 5] - in1) top = t1; } return top; };
export function fly(it, flight, S9) {
  const low = flight.ground, walls = flight.walls, walled = S9.walled;
  flight.ground = (x, z) => { const g = low(x, z), y = flight.pos.y, t = under(wrap(x - MID), wrap(z - MID), y); return t > g && y > t - EDGE ? Math.max(g, Math.min(t, y - (flight.floor ?? 12) + 0.9)) : g; };
  flight.walls = f => { const h = hold(f); if (f.rub) f.rub.easy = h; return h || (walls ? walls(f) : false); };
  S9.walled = p => among(wrap(p.x - MID), p.y, wrap(p.z - MID)) || !!walled?.(p);
  S9.tops = (x, z) => Math.max(it.heightAt(x, z), topAt(wrap(x - MID), wrap(z - MID)));      // (the ground with the roofs on it, for whoever flies there and must not fly into a house: combat.js; src/scrape.js asks it as well)
  flight.eye = eye; if (game.combat) game.combat.city = true;
}
