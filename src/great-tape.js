// The great ones in the replay (round 19; round 35: Old Patience and the Ferryman as well): the flying fortress, the great cruiser, the submarine, the airship. One of them at a time is on the tape (src/tape.js: `F`, twelve looks a second, and `FW`, which
// of them it is); here is how each is written down, and how it is put back (src/replay.js, each frame): where it was, what of it still stood, what burned, how far it had gone down. Nothing
// of their own fighting runs in a replay: what they fired and what blew up is on the tape with everybody else's.
import { Quaternion, Vector3 } from 'three';
import { FF } from './tape.js';
const _low = new Vector3();
// (0 the Nightwharf, 1 the cruiser, 2 the submarine; and those who stand in the place of one of these while they are there: 3 the airship, 4 the land-ship, 5 the Ferryman, 6 the Stairkeeper, 7 the Bellows, 8 the Crown, 9 the Countinghouse)
const real = (F, a, b, c, d, e, g) => { for (let i = 0; i < 7 && F && (F === a || F === b || F === c || F === d || F === e || F === g); i++) F = F.lent; return F; }, _all = [null, null, null, null, null, null, null, null, null, null];
const all = C => { _all[0] = real(C.fortress, C.longnight, C.ferryman, C.keeper, C.bellows, C.crown, C.countinghouse); _all[1] = real(C.cruiser, C.landship); _all[2] = C.submarine; _all[3] = C.longnight; _all[4] = C.landship; _all[5] = C.ferryman; _all[6] = C.keeper; _all[7] = C.bellows; _all[8] = C.crown; _all[9] = C.countinghouse; return _all; };
export const greatOf = (C, k) => all(C)[k] ?? null;
const back = (C, but) => { for (const k of ['longnight', 'landship', 'ferryman', 'keeper', 'bellows', 'crown', 'countinghouse']) { const F = C[k]; if (F && F !== but && F.lent && (C.fortress === F || C.cruiser === F)) F.off(); } };
const  PHASES = ['none', 'armoured', 'open', 'falling'], STATES = ['deep', 'rise', 'top', 'dive'], TWO = 2 * Math.PI, wrap = a => a - TWO * Math.round(a / TWO);

export function greatNow(C, FW, i) { const L = all(C); for (let k = L.length - 1; k >= 0; k--) if (L[k]?.phase && L[k].phase !== 'none') { FW[i] = k; return L[k]; } FW[i] = 0; return C.fortress; }
// a part that has not been shot away (once its back is broken nothing on it is `alive`, though most of it is still there)
export const stands = (F, e) => { const L = F.look?.life?.value; return L && e.fort?.tag != null ? L[e.fort.tag] > 0 : e.alive; };
// (the submarine: what it is doing, for how long, how wet, and its missiles in their wells: gone, or how far up)
export function subNow(F, G, o) { G[o] = Math.max(0, STATES.indexOf(F.st)); G[o + 1] = F.stT; G[o + 2] = F.wet; let b = 0; for (let k = 0; k < F.birds.length; k++) b += Math.round(Math.max(-1, Math.min(1, F.birds[k])) * 50 + 50) * 128 ** k; G[o + 3] = b; }

export function noGreat(C, but = null) {
  back(C, but);
  for (const F of all(C)) { if (!F?.burning || F === but) continue; F.phase = 'none'; F.burning.length = 0; if (F.pops) F.pops.length = 0; F.wasOn = -1; for (const e of F.slots) { e.alive = false; e.on = false; } }
}
// Its turrets follow the player's jet as they did in the fight (`update` in src/fortress.js: the same sums and the same pace, without the firing). It need not be on the tape: where they point
// comes of where he is. now: at once, for a film that begins in the middle of it.
const _d = new Vector3(), _q = new Quaternion(), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export function turretsFollow(F, C, dt, now = false) {
  if (!F.aim) return; const P = C.player; let i = -1; _q.copy(F.quat).invert();
  for (let s = 0; s < F.slots.length; s++) {
    const e = F.slots[s]; if (e.fort?.kind !== 'turret') continue; const a = F.aim[++i]; if (!a || !e.alive) continue;
    const d = _d.copy(P.pos).sub(e.pos).length(), k = e.k; let h = 0, v = 0.3;
    if (d < (k?.flakRange || 5000)) { if (P.vel) _d.addScaledVector(P.vel, d / (k?.gunSpeed || 900)); _d.normalize().applyQuaternion(_q); if (e.fort.up < 0) { _d.x = -_d.x; _d.y = -_d.y; } h = Math.atan2(-_d.x, -_d.z); v = clamp(Math.asin(clamp(_d.y, -1, 1)), -0.05, 1.35); }
    if (now) { a[0] = h; a[1] = v; } else { a[0] = wrap(a[0] + clamp(wrap(h - a[0]), -1.5 * dt, 1.5 * dt)); a[1] += clamp(v - a[1], -1.1 * dt, 1.1 * dt); }
  }
}
// Old Patience: which way her great gun looks, how far her doors stand open; and as she fires, how long it has burned
export function herNow(F, G, o) { G[o] = F.gunNow[0]; G[o + 1] = F.gunNow[1]; G[o + 2] = F.doors; G[o + 3] = F.burnT > 0 ? F.burnT : 0; }
function herThen(F, G, a, b, v, dt, on) {
  const mix = k => G[a + k] + (G[b + k] - G[a + k]) * v; F.gunNow[0] = G[a + 10] + wrap(G[b + 10] - G[a + 10]) * v; F.gunNow[1] = mix(11); F.gunNow[2] = Math.max(0, (F.gunNow[2] || 0) - dt * 3); F.doors = mix(12); if (G[a + 13] > 0 && !(F.burnT > 0)) F.gunNow[2] = 9; F.burnT = G[a + 13]; F.blowing = null; if (F.burnT > 0) F._muzzle(F._blow);
  let p = 0, c = 0; for (let s = 0; s < F.slots.length; s++) { const k = F.slots[s].fort.kind, up = Math.floor(on / 2 ** s) & 1; if (k === 'plate') F.plateT[p] = up ? 0 : Math.min(1, F.plateT[p] + dt / 3), p++; else if (k === 'crane') { const q = F.craneNow[c++]; q[1] = up ? 0 : Math.min(1, q[1] + dt * (0.12 + q[1] * 1.3)); q[0] = Math.sin(F.age * 0.05 + c * 2.4) * 1.1; } }
}
// i, j: the looks before and after now; u: how far between them; base: which copy of the wrapped world; lens: where it is seen from
export function greatThen(C, T, i, j, u, dt, base, lens) {
  const G = T.F, a = i * FF, b = j * FF, phase = G[a + 6], who = T.FW[i], F = phase ? all(C)[who] : null; if (F && who > 2) { if (F.phase === 'none') F.look.build(); F.take(); }          // (the airship stands in the fortress' place while she is on the film)
  for (const X of all(C)) if (X?.burning && X !== F && X.phase !== 'none') { noGreat(C, F); break; }
  if (!F?.burning) return;
  const v = G[b + 6] && T.FW[j] === who ? u : 0, at = k => G[a + k] + (G[b + k] - G[a + k]) * v, on = Math.floor(G[a + 8] + 0.5), sub = who === 2, turn = wrap(G[b + 4] - G[a + 4]) * v;
  const fresh = F.phase === 'none'; if (fresh) F.wasOn = -1;
  F.phase = PHASES[phase]; F.pos.set(at(0), at(1), at(2)).add(base); F.pitch = at(3); F.heading = G[a + 4] + turn; F.bank = at(5); F.fallT = G[b + 6] === phase ? at(7) : G[a + 7]; F.open = at(9);
  if (v > 0) { const s = Math.max(1e-3, T.T[j] - T.T[i]); F.vel.set((G[b] - G[a]) / s, (G[b + 1] - G[a + 1]) / s, (G[b + 2] - G[a + 2]) / s); F.speed = Math.hypot(F.vel.x, F.vel.z); }
  F.age += dt; F.dish += dt * 1.3; F.dist = F.pos.distanceTo(lens ?? C.player.pos); F.mark = null; F.route.length = 0; if (F.pops) F.pops.length = 0; if (F.lamps) F.lamps.burning = false;
  if (sub) { F.st = STATES[G[a + 10]] ?? 'top'; F.stT = G[b + 10] === G[a + 10] ? at(11) : G[a + 11]; F.wet = G[a + 12]; for (let k = 0, n = G[a + 13]; k < F.birds.length; k++) { F.birds[k] = (Math.floor(n / 128 ** k) % 128) / 50 - 1; } }
  if (who === 4) herThen(F, G, a, b, v, dt, on); F.then?.(G, a + 10, b + 10, v, dt);
  F._place();
  const L = F.look?.life?.value, core = F.S.core;
  for (let s = 0; s < F.slots.length; s++) {
    const e = F.slots[s], up = !!(Math.floor(on / 2 ** s) & 1); if (F.left && Array.isArray(F.left)) F.left[e.fortI] = up; if (L && e.fort.tag != null) L[e.fort.tag] = up ? 1 : 0;
    e.alive = up && F.up && (sub ? e.fort.kind !== 'door' || F.open > 0.45 : e.fortI !== core || phase === 2 || who === 4); e.hp = e.maxHp = 1; F._ride(e);
  }
  // what was shot away burns on (that which was lost before the film begins has burned for a while)
  if (F.wasOn !== on) { const was = F.wasOn; F.wasOn = on; F.burning.length = 0; for (let s = 0; s < F.slots.length; s++) { const p = F.slots[s].fort; if (!(Math.floor(on / 2 ** s) & 1)) F.burning.push({ at: p.kind === 'engine' ? p.nozzle ?? p.at : p.at, half: p.half, since: was >= 0 && Math.floor(was / 2 ** s) & 1 ? F.age : F.age - 99 }); } }
  if (F.up) turretsFollow(F, C, dt, fresh);
  F.shows?.(dt);
  if (!(dt > 0)) return;
  if (phase === 3) {
    if (F.look.lights) F.look.lights.value = Math.max(0, 1 - F.fallT / 7);
    if (who === 3) F.fires(dt); else if (who > 3) void 0; else if (who) { F._boil(dt, Math.min(1, F.fallT / 26)); for (let k = F.burning.length - 1; k >= 0; k--) if (F.world(F.burning[k].at, _low, F.burning[k].half).y < 1) F.burning.splice(k, 1); }          // (what is under water is out)
  } else if (sub) { if (F.st === 'deep') F._bubbles(dt); else F._white(dt); }
  if (!sub || F.pos.y > -8) F._burn(dt);
}
