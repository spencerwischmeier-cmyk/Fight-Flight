// The stand-in pilots of CROWN's two missions (tools/act7pilots.mjs asks for them): 66 as a glider, 70 down the avenues and round inside the ring.
import * as THREE from 'three';
import { SITES } from '../src/crown.js';
const V = THREE.Vector3, MID = 32768;
// where each Needle is come at from: down which street, metres from the middle
const RUNS = [[-3420, -4500], [560, -3300], [980, -1250], [-1500, 450], [-4420, 560], [-4800, -3000]];
export function pilots(T) {
  const { ctx, c, f, inp, G, s1, clamp } = T, { game, toward, fire } = ctx, stick = () => ctx.skill().stick, late = () => ctx.skill().wait * 0.35 + 0.4, own = (x, z, y) => ({ x: f.pos.x + T.wrap(MID + x - f.pos.x), y, z: f.pos.z + T.wrap(MID + z - f.pos.z) });
  const look = p => { const v = new V(p.x - f.pos.x, p.y - f.pos.y, p.z - f.pos.z), d = v.length(); return { d, ex: Math.atan2(v.dot(f.right), v.dot(f.forward)), ey: Math.asin(clamp(v.dot(f.up) / Math.max(d, 1), -1, 1)) }; };
  const flat = p => Math.hypot(p.x - f.pos.x, p.z - f.pos.z), aim = () => 0.028 + 0.03 * (1 - stick());
  const dodge = (F, b) => {          // (as the words across the picture say, so many seconds after they are there)
    if (!b || b.stage === 'gather' && b.t < late()) return false; const id = b.B.id; if (id === 'hush') { if (F._covered()) return false; if (f.pos.y > 560) { inp.boost = 1; toward({ x: f.pos.x + f.forward.x * 400, y: f.pos.y + 360, z: f.pos.z + f.forward.z * 400 }); return true; } toward({ x: f.pos.x + f.forward.x * 500, y: Math.max(70, G(f.pos.x, f.pos.z) + 60), z: f.pos.z + f.forward.z * 500 }); return true; }
    if (id === 'beam') { if (b.stage === 'fire' && F._inBeam(f.pos, 420, 0.5) || Math.hypot(f.pos.x - F.pos.x, f.pos.z - F.pos.z) < 520 && f.pos.y < F.pos.y - 100) { inp.boost = 1; const x = f.pos.x - F.foot.x, z = f.pos.z - F.foot.z, l = Math.hypot(x, z) || 1; toward({ x: f.pos.x + x / l * 600 + f.forward.x * 500, y: Math.max(f.pos.y, 640), z: f.pos.z + z / l * 600 + f.forward.z * 500 }); return true; } return false; }
    if (id === 'fall') { for (const s of F.S9) if (s.i >= 0 && !s.stuck) { const x = F.base.x + s.x, z = F.base.z + s.z, hx = f.pos.x + f.forward.x * f.speed * 1.5, hz = f.pos.z + f.forward.z * f.speed * 1.5; if (Math.hypot(hx - x, hz - z) < 260 && f.pos.y < 800) { inp.boost = 1; toward({ x: f.pos.x + f.forward.x * 500 + (f.pos.x - x), y: f.pos.y + 330, z: f.pos.z + f.forward.z * 500 + (f.pos.z - z) }); return true; } } } return false;
  };
  const crown = () => {
    const J = T.M().job, K = J?.K, n = T.M().run.phase; inp.boost = inp.brake = 0; inp.gun = false; if (n <= 0 || !K?.busy || K.phase === 'falling' || n >= 4) { const p = own(n >= 4 ? -2500 : -1200, n >= 4 ? 1500 : -1500, 0), a = toward({ x: p.x, y: 900, z: p.z }); if (a.d < 900) toward({ x: f.pos.x + f.right.x * 600 + f.forward.x * 300, y: 900, z: f.pos.z + f.right.z * 600 + f.forward.z * 300 }); T.hills(); return; }
    const b = game.boss?.b, S = s1; if (n === 1) {
      const L = K.slots.filter(e => e.fortI < 6 && e.alive); if (!S.e?.alive || S.e.fortI > 5) { S.e = null; let d = 1e9; for (const e of L) { const q = flat(e.pos) + (e.shut ? 4000 : 0); if (q < d) { d = q; S.e = e; } } S.leg = 0; } const e = S.e; if (!e) { const p = own(-1500, -200, 0); toward({ x: p.x, y: 760, z: p.z }); T.hills(); return; }
      if (c.target !== e) { c.target = e; c.lock = 0; c.locked = false; c.picked = true; } const r = RUNS[e.fortI], from = own(r[0], r[1], 0); if (S.leg === 0) { toward({ x: from.x, y: 720, z: from.z }); if (flat(from) < 260) S.leg = 1; if (f.pos.y < 690) T.hills(90); } else if (S.leg === 1) {
        const p = { x: e.pos.x, y: e.pos.y + (flat(e.pos) > 900 ? 70 : 0), z: e.pos.z }, a = toward(p); inp.brake = Math.abs(a.ex) > 0.5 ? 0.7 : 0; const q = look(e.pos); inp.gun = q.d < 1080 && Math.hypot(q.ex, q.ey) < aim() + 24 / q.d; if (c.locked && !e.shut) fire(); if (q.d < 330 || q.d < 900 && Math.abs(q.ex) > 1.2) { S.leg = 2; S.t = 0; S.side = f.right.x * (from.x - f.pos.x) + f.right.z * (from.z - f.pos.z) > 0 ? 1 : -1; }
      } else { S.t += 1 / 60; toward({ x: f.pos.x + f.forward.x * 260, y: f.pos.y + 520, z: f.pos.z + f.forward.z * 260 }); inp.boost = 1; if (f.pos.y > 660 || S.t > 7) S.leg = 0; }
      dodge(K, b); return;
    }
    // inside its hand: what shines, or the lids; over the band before he is at it, and in again
    const kind = n === 2 ? 'engine' : 'core', L = K.slots.filter(e => e.alive && e.fort.kind === kind); let e = S.k?.alive && S.k.fort.kind === kind && !S.k.shut ? S.k : null; if (!e) { let d = 1e9; for (const x of L) { const v = new V().subVectors(x.pos, f.pos), q = Math.abs(v.length() - 700) + (x.shut ? 1500 : 0) - 700 * v.normalize().dot(f.forward); if (q < d) { d = q; e = x; } } S.k = e; S.out = false; }
    if (K.lit9) S.lit = (S.lit ?? 0) + 1 / 60; else S.lit = Math.max(0, (S.lit ?? 0) - 1 / 60); const jink = S.lit > late() + 0.6;
    const P = K.pos; if (!e) { toward({ x: P.x, y: P.y + 300, z: P.z }); T.hills(); return; } if (c.target !== e) { c.target = e; c.lock = 0; c.locked = false; c.picked = true; } const a = look(e.pos), stop = n === 2 ? 330 : 360; if (!S.out && a.d < stop) { S.out = true; S.t = 0; } if (S.out) { S.t = (S.t ?? 0) + 1 / 60; if (S.t > (n === 2 ? 4 : 5.5) && (a.d > 850 || S.t > 11)) { S.out = false; S.k = null; } }
    if (S.out) toward({ x: f.pos.x + f.forward.x * 330 + (n === 3 ? f.right.x * 60 : 0), y: S.t < 2.4 ? P.y + 420 : P.y + 260, z: f.pos.z + f.forward.z * 330 + (n === 3 ? f.right.z * 60 : 0) }); else { toward(e.pos); inp.gun = a.d < 1080 && Math.hypot(a.ex, a.ey) < aim() + (n === 3 ? 70 : 26) / a.d; if (c.locked && !e.shut) fire(); }
    if (jink) { toward({ x: f.pos.x + f.forward.x * 260 + f.right.x * 300, y: clamp(f.pos.y - 60, P.y - 130, P.y + 260), z: f.pos.z + f.forward.z * 260 + f.right.z * 300 }); inp.gun = false; }
    for (const q of [0.7, 1.3]) { const x = K.own?.(new V().copy(f.pos).addScaledVector(f.forward, f.speed * q)); if (x && K.S.solid(x.x, x.y, x.z, 34)) { toward({ x: f.pos.x + f.forward.x * 200, y: f.pos.y + (f.pos.y > P.y - 40 ? 500 : -300), z: f.pos.z + f.forward.z * 200 }); inp.gun = false; break; } } dodge(K, b); if (f.pos.y < 700) T.hills(80);
  };
  const wake = () => {
    const J = T.M().job, n = T.M().run.phase, k = T.M().marks[0]; inp.boost = inp.brake = 0; inp.gun = false; if (!J) return; if (n < 2) {
      if (!k) { const p = J.at0(330, 90, -330, new V()); toward(p); if (flat(p) < 300) toward({ x: f.pos.x + f.right.x * 400 + f.forward.x * 250, y: f.pos.y, z: f.pos.z + f.right.z * 400 + f.forward.z * 250 }); } else {
        // (round the ring, not through it: a point on the circle he is on, ahead of him, until he sees the place)
        const o = J.at0(0, 0, 0, new V()), a0 = Math.atan2(f.pos.x - o.x, -(f.pos.z - o.z)), a1 = Math.atan2(k.x - o.x, -(k.z - o.z)), r0 = Math.hypot(f.pos.x - o.x, f.pos.z - o.z), r1 = Math.hypot(k.x - o.x, k.z - o.z); let d = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)); if (J.i > 0 && J.i < 4 && d > 0.9) d -= 2 * Math.PI; const far = Math.abs(d) * Math.max(r0, r1); if (r0 < 1500 && Math.abs(d) > 0.55 && r1 > 400) { const s = a0 + Math.sign(d) * 0.42, r = r0 + clamp((J.i === 3 ? r1 : Math.max(r1, 900)) - r0, -120, 120), y = f.pos.y + clamp((k.y - f.pos.y) * 420 / Math.max(420, far), -150, 120); toward({ x: o.x + Math.sin(s) * r, y, z: o.z - Math.cos(s) * r }); } else toward(k); }
      for (const q of [0.8, 1.5, 2.3]) { const x = new V().copy(f.pos).addScaledVector(f.forward, f.speed * q); if (J.hit(x, 26)) { const o = J.at0(0, 0, 0, new V()); toward({ x: f.pos.x + f.forward.x * 200, y: f.pos.y + (f.pos.y > o.y - 20 ? 320 : -260), z: f.pos.z + f.forward.z * 200 }); break; } }
      if ((f.speed < 118 || S0(f, J)) && J.noise < 0.45) inp.boost = 1; return;
    }
    if (n === 3 && k) { inp.boost = 0; const d9 = Math.hypot(k.x - f.pos.x, k.z - f.pos.z) || 1, u9 = Math.min(1, 700 / d9), on = Math.abs(f.pos.x - k.x) < 190, y9 = on ? Math.max(190, f.pos.y - 260) : Math.max(620, f.pos.y - 200), a = toward({ x: f.pos.x + (k.x - f.pos.x) * u9, y: y9, z: f.pos.z + (k.z - f.pos.z) * u9 }); if (Math.abs(a.ex) > 0.6 || f.speed > 210) inp.brake = 0.8; if (!on) T.hills(60); return; }
    inp.boost = 1; if (k) { toward(k); for (const q of [0.5, 1.0]) { const x = new V().copy(f.pos).addScaledVector(f.forward, f.speed * q); if (J.hit(x, 20)) { toward({ x: f.pos.x + f.forward.x * 200 + f.right.x * 160, y: f.pos.y - 300, z: f.pos.z + f.forward.z * 200 + f.right.z * 160 }); break; } } } else { const e = T.near(T.jets(), T.P, 9000); if (e) T.dog(e); else { const p = own(-600, 3800, 0); toward({ x: p.x, y: 1300, z: p.z }); } } T.hills(120);
  };
  const S0 = (f, J) => f.pos.y < J.hy - 420;
  return { 'the-crown': crown, 'dont-wake-it': wake };
}
void SITES;
