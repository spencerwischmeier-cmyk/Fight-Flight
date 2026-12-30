// The stand-in pilots of COUNT's two missions (tools/act8pilots.mjs asks for them): 76, five duels under a moon; 80, round its towers, under it at its knees, and in by its front door.
import * as THREE from 'three';
import { HALL, HALLMID, pinAt } from '../src/count-shape.js';
const V = THREE.Vector3, MID = 32768, wrapPi = a => Math.atan2(Math.sin(a), Math.cos(a));
export function pilots(T) {
  const { ctx, c, f, inp, G, s1, clamp } = T, { game, toward, fire } = ctx, stick = () => ctx.skill().stick, late = () => ctx.skill().wait * 0.35 + 0.4, own = (x, z, y) => ({ x: f.pos.x + T.wrap(MID + x - f.pos.x), y, z: f.pos.z + T.wrap(MID + z - f.pos.z) });
  const look = p => { const v = new V(p.x - f.pos.x, p.y - f.pos.y, p.z - f.pos.z), d = v.length(); return { d, ex: Math.atan2(v.dot(f.right), v.dot(f.forward)), ey: Math.asin(clamp(v.dot(f.up) / Math.max(d, 1), -1, 1)) }; }, aim = () => 0.03 + 0.03 * (1 - stick()), off = new V(), p9 = new V();
  const dodge = (K, b) => {          // (as the words across the picture say, so many seconds after they are there)
    if (!b || b.stage === 'gather' && b.t < late()) return false; if (b.B.id === 'salvo') { if (b.stage !== 'gather' && b.t > 0.6) return false; inp.boost = 1; const s = s1.flee ??= Math.random() < 0.5 ? -1 : 1; toward({ x: f.pos.x + f.forward.x * 500 + f.right.x * 480 * s, y: f.pos.y + 260, z: f.pos.z + f.forward.z * 500 + f.right.z * 480 * s }); return true; }
    if (b.past9 || K._covered() && f.forward.y > -0.1) return false; inp.boost = 1; toward({ x: f.pos.x + f.forward.x * 420, y: f.pos.y + 420, z: f.pos.z + f.forward.z * 420 }); return true;
  };
  const house = () => {
    const J = T.M().job, K = J?.K, n = T.M().run.phase; inp.boost = inp.brake = 0; inp.gun = false; const b = game.boss?.b; if (!b) s1.flee = null; if (n <= 0 || !K || !K.busy && n < 4) { const p = own(7000, -1900, 0); toward({ x: p.x, y: 800, z: p.z }); T.hills(); return; }
    if (n >= 4 || K.phase === 'falling' || game.boss?.film) { const a = Math.atan2(f.pos.z - K.pos.z, f.pos.x - K.pos.x) + 0.5; toward({ x: K.pos.x + Math.cos(a) * 2200, y: 700, z: K.pos.z + Math.sin(a) * 2200 }); T.hills(); return; }
    const S = s1, P = K.pos; if (n === 1 || n === 2) {
      const kind = n === 1 ? 'turret' : 'engine', L = K.slots.filter(e => e.alive && e.fort.kind === kind); if (!S.k?.alive || S.k.fort.kind !== kind || S.k.shut && !S.t9) { S.k = null; let d = 1e9; for (const e of L) { const q = look(e.pos), w = q.d + 900 * Math.abs(q.ex) + (e.shut ? 1200 : 0); if (w < d) { d = w; S.k = e; } } } const e = S.k; if (!e) { const a = Math.atan2(f.pos.z - P.z, f.pos.x - P.x) + 0.5; toward({ x: P.x + Math.cos(a) * 2300, y: G(P.x, P.z) + 620, z: P.z + Math.sin(a) * 2300 }); T.hills(); return; }
      if (c.target !== e) { c.target = e; c.lock = 0; c.locked = false; c.picked = true; } const q = look(e.pos), stop = n === 1 ? 480 : 420; if (!S.out && q.d < stop) { S.out = true; S.t = 0; off.copy(f.forward).setY(0).normalize(); } if (S.out) { S.t += 1 / 60; if (S.t > 4.5 && q.d > 1250 || S.t > 11) { S.out = false; S.k = null; } }
      if (S.out) { const y = n === 1 ? G(P.x, P.z) + 640 : clamp(f.pos.y, G(P.x, P.z) + 240, G(P.x, P.z) + 420); toward({ x: f.pos.x + off.x * 500, y, z: f.pos.z + off.z * 500 }); } else { toward(e.pos); inp.gun = q.d < 1150 && Math.hypot(q.ex, q.ey) < aim() + 40 / q.d; if (c.locked) fire(); }
      // (a leg, a wall before him: over it, or beside it)
      for (const t of [0.8, 1.6, 2.4]) { p9.copy(f.pos).addScaledVector(f.forward, f.speed * t).addScaledVector(K.vel, -t).applyMatrix4(K.inv); if (K.S.solid(p9.x, p9.y, p9.z, 45)) { const up = p9.y > -40; toward(up ? { x: f.pos.x + f.forward.x * 260, y: f.pos.y + 500, z: f.pos.z + f.forward.z * 260 } : { x: f.pos.x + f.forward.x * 200 + f.right.x * 330 * (S.way ??= Math.random() < 0.5 ? -1 : 1), y: f.pos.y - 20, z: f.pos.z + f.forward.z * 200 + f.right.z * 330 * S.way }); inp.gun = false; break; } }
      dodge(K, b); T.hills(120); return;
    }
    // in by the door: first onto its axis, then straight on under the beads; in the hall at the pin, past it, round, and at it again
    const e = K.slots.at(-1), W = (x, y, z) => new V(x, y, z).applyMatrix4(K.body), me = new V().copy(f.pos).applyMatrix4(K.inv); if (c.target !== e && e.alive) { c.target = e; c.lock = 0; c.locked = false; c.picked = true; }
    if (!K.inn) { S.r = 0; if (me.z > -900 && !(Math.abs(me.x) < 200 && me.z < -HALL.z1)) { toward(W(me.x > 0 ? 1500 : -1500, 420, Math.min(-1400, me.z - 900))); inp.boost = 0; T.hills(120); return; } if (me.z > -1500 && Math.abs(me.x) > 160 + 0.35 * (-742 - me.z) || S.back) { S.back = me.z > -2300; toward(W(me.x * 0.7, 300, -3000)); T.hills(100); return; } toward(W(0, clamp(110, 40, 180), Math.max(me.z + 420, -700))); inp.brake = me.z > -1200 ? 0.5 : 0; return; }
    inp.brake = 0.7; if (me.z < HALL.z1 - 20) { toward(W(0, 34, me.z + 260)); return; } const pin = pinAt(K.pin, K.beam, new V()), at = W(pin.x, pin.y, pin.z), q = look(at), fr = new V().copy(f.forward).applyQuaternion(new THREE.Quaternion().copy(K.quat).invert());
    if (S.r !== 1) { toward(at); inp.gun = q.d < 900 && Math.hypot(q.ex, q.ey) < aim() + 34 / q.d; if (c.locked) fire(); if (q.d < 135 || Math.abs(q.ex) > 1.5) { S.r = 1; S.t = 0; S.side = me.x * fr.z - (me.z - HALLMID[1]) * fr.x > 0 ? 1 : -1; } }
    else { S.t += 1 / 60; const a = Math.atan2(me.x, -(me.z - HALLMID[1])), r = Math.hypot(me.x, me.z - HALLMID[1]), w = a + S.side * 0.75, R = 300; toward(W(Math.sin(w) * R, 190, HALLMID[1] - Math.cos(w) * R)); if (S.t > 2 && r > 200 && Math.abs(q.ex) < 1.1) S.r = 0; if (S.t > 9) { S.side = -S.side; S.t = 0; } }
  };
  // 76: whoever is there; behind the one who runs; never down into the mist, but waiting over it; past the slow one and back; not up after the one who climbs
  const reunion = () => {
    const J = T.M().job, n = T.M().run.phase; inp.boost = inp.brake = 0; inp.gun = false; const L = Object.values(J?.q ?? {}).filter(q => q.e.alive && !q.cold); let S = null, d = 1e9; for (const q of L) { const x = q.e.pos.distanceTo(f.pos) + (q.st === 'climbs' || q.st === 'mist' ? 4000 : 0); if (x < d) { d = x; S = q; } }
    if (!S || n >= 4) { toward({ x: f.pos.x + f.forward.x * 900, y: 1700, z: f.pos.z + f.forward.z * 900 + 60 }); T.hills(); return; } const e = S.e; if (c.target !== e) { c.target = e; c.lock = 0; c.locked = false; c.picked = true; }
    if (S.st === 'mist' || S.st === 'climbs') { const a = Math.atan2(f.pos.z - e.pos.z, f.pos.x - e.pos.x) + 0.3; toward({ x: e.pos.x + Math.cos(a) * 1600, y: G(f.pos.x, f.pos.z) + 900, z: e.pos.z + Math.sin(a) * 1600 }); T.hills(); return; }
    if (S.st === 'runs') { const q = look(e.pos); toward(e.pos); inp.boost = q.d > 1500 ? 1 : 0; inp.gun = q.d < 900 && Math.hypot(q.ex, q.ey) < aim(); if (c.locked) fire(); T.hills(); return; } T.dog(e); T.hills();
  };
  return { 'the-countinghouse': house, 'class-reunion': reunion };
}
