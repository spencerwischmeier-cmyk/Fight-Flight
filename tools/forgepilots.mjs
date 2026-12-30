// The stand-in pilots of 59 and 60 (tools/act6pilots.mjs has them called)
import * as THREE from 'three';
import { FLOOR } from '../src/bellows-shape.js';
const V = THREE.Vector3;
export function pilots(T) {
  const { near, jets, dog, go, hills, strafe, toward, inp, P, M, G, c, f, s1, fire, skill, clamp, game } = T, by = {}; void near; void jets; void dog; void strafe; void go;
  const slack = () => skill?.()?.wait ?? 0, off = p => { const v = new V(p.x - f.pos.x, p.y - f.pos.y, p.z - f.pos.z), d = v.length() || 1; return { d, ex: Math.atan2(v.dot(f.right), v.dot(f.forward)), ey: Math.asin(clamp(v.dot(f.up) / d, -1, 1)) }; };
  const aimAt = e => { if (c.target !== e) { c.target = e; c.lock = 0; c.locked = false; c.picked = true; } };
  // round the Bellows: in at what the step is about, out again before its cranes; and what the words across the picture say, after as long as he takes to read them
  by['the-bellows'] = how => {
    const J = M().job, n = M().run.phase, K = J.K; inp.boost = 0; inp.brake = 0; inp.gun = false; inp.level = false;
    if (n <= 0 || n >= 4 || !K?.up) { const k = M().marks[0]; if (n <= 0 && k) toward({ x: k.x, y: Math.max(k.y, G(k.x, k.z) + 260), z: k.z }); else toward({ x: P.x + f.forward.x * 900 + f.right.x * 300, y: 1000, z: P.z + f.forward.z * 900 + f.right.z * 300 }); hills(80); return; }
    const foot = K.pos, B = game.boss, b = B?.b, L = K.slots.filter(e => e.alive && B.about(e)); let aim = s1.aim; if (!aim?.alive || !L.includes(aim) || aim.shut && L.some(e => !e.shut)) { aim = null; let best = 1e9; for (const e of L) { const v = new V().subVectors(e.pos, f.pos).normalize(), q = Math.abs(e.dist - 900) + (e.shut ? 2000 : 0) - 900 * v.dot(f.forward); if (q < best) { best = q; aim = e; } } s1.aim = aim; } if (aim) aimAt(aim);
    const dx = f.pos.x - foot.x, dz = f.pos.z - foot.z, r = Math.hypot(dx, dz) || 1, a0 = Math.atan2(dx, dz), t = J.t; let a = aim ? off(aim.pos) : { d: 9e9, ex: 9, ey: 9 }; toward(aim ? aim.pos : { x: foot.x, y: foot.y + 400, z: foot.z });
    if (!s1.out && (r < 700 || a.d < 470)) { s1.side = f.right.x * dx + f.right.z * dz > 0 ? 1 : -1; s1.out = true; s1.outT = t; } else if (s1.out && (r > +(globalThis.process?.env?.OUT ?? 1180) || t - s1.outT > 6 || t < s1.outT)) { s1.out = false; s1.aim = null; }
    if (s1.out) { const w = a0 + (s1.side ?? 1) * +(globalThis.process?.env?.LEAN ?? 0.30); toward({ x: foot.x + Math.sin(w) * 1500, y: foot.y + 860, z: foot.z + Math.cos(w) * 1500 }); }
    for (const q of [330, 170]) if (K.S.solid(f.pos.x + f.forward.x * q - foot.x, f.pos.y + f.forward.y * q - foot.y, f.pos.z + f.forward.z * q - foot.z, 50)) { const s = s1.side ?? 1; toward({ x: f.pos.x + f.right.x * s * 700 + f.forward.x * 150, y: f.pos.y + 160, z: f.pos.z + f.right.z * s * 700 + f.forward.z * 150 }); break; }
    const late = 0.6 + 1.2 * slack() + (how === 'careless' ? 9 : 0); if (b && (b.t > late || b.stage === 'fire') && how !== 'careless') { const id = b.B.id;
      if (id === 'heat' && f.pos.y < foot.y + 440) toward({ x: f.pos.x + f.forward.x * 500, y: f.pos.y + 420, z: f.pos.z + f.forward.z * 500 });
      if (id === 'throw' && (b.fixed || b.stage === 'fire')) { const q = b.stage === 'fire' && b.dir.lengthSq() ? b.dir : new V().subVectors(K.aimAt, K.mouthAt).normalize(), x = new V(-q.z, 0.25, q.x).normalize(); b.side9 ??= f.forward.dot(x) >= 0 ? 1 : -1; toward({ x: f.pos.x + x.x * 700 * b.side9, y: f.pos.y + 150, z: f.pos.z + x.z * 700 * b.side9 }); }
      if (id === 'rain' && b.stage === 'fire') { let q9 = null, d = 1e9; for (const r2 of K.rings) if (r2.on) { const q = Math.hypot(f.pos.x + f.forward.x * f.speed * 0.8 - r2.x, f.pos.z + f.forward.z * f.speed * 0.8 - r2.z); if (q < d) { d = q; q9 = r2; } } if (q9 && d < 260) toward({ x: f.pos.x + (f.pos.x + f.forward.x * 300 - q9.x) * 3, y: Math.max(f.pos.y, 500), z: f.pos.z + (f.pos.z + f.forward.z * 300 - q9.z) * 3 }); }
      if (id === 'tongue' && b.fixed) { inp.boost = 1; toward({ x: f.pos.x + f.forward.x * 420, y: f.pos.y + (f.pos.y > K.mouthAt.y - 100 ? 520 : -300), z: f.pos.z + f.forward.z * 420 }); } }
    let g = -1e9; for (const q of [0.5, 1.4, 2.6]) g = Math.max(g, G(f.pos.x + f.forward.x * f.speed * q, f.pos.z + f.forward.z * f.speed * q)); if (f.pos.y + f.forward.y * f.speed * 1.4 < g + 70) toward({ x: f.pos.x + f.forward.x * 400 - dx * 0.3, y: f.pos.y + 480, z: f.pos.z + f.forward.z * 400 - dz * 0.3 });
    if (aim) { a = off(aim.pos); inp.gun = a.d < 1150 && Math.hypot(a.ex, a.ey) < (aim.k.radius > 60 ? 0.09 : 0.05); if (c.locked && !aim.shut) fire(); } void FLOOR;
  };
  // the rock that lands first: to where it will be, along its way, and shoots; over the rim and back; round the hill, at whichever crack looks at him
  by['falling-weather'] = how => {
    const J = M().job, n = M().run.phase; inp.boost = 0; inp.brake = 0; inp.gun = false; inp.level = false; const k = M().marks[0];
    if (n === 1 || n >= 5) { if (k) toward({ x: k.x, y: Math.max(k.y, 1000), z: k.z }); else toward({ x: P.x + f.forward.x * 900 + f.right.x * 260, y: 1000, z: P.z + f.forward.z * 900 + f.right.z * 260 }); if (n === 1) inp.boost = 1; hills(120); return; }
    if (n === 4) { const B = J.big; if (!B || B.done) { toward({ x: P.x + f.forward.x * 900, y: 1000, z: P.z + f.forward.z * 900 }); return; } const q = B.q.pos, L = B.cracks.filter(K => !K.dead && K.r.e.alive), d0 = Math.hypot(q.x - P.x, q.y - P.y, q.z - P.z); let e = null, bd = 1e9; for (const K of L) { const a = off(K.pos), w = a.d + 600 * Math.hypot(a.ex, a.ey); if (w < bd) { bd = w; e = K.r.e; } }
      if (!s1.out4 && d0 < 700) { s1.out4 = true; } else if (s1.out4 && d0 > 1700) s1.out4 = false; if (s1.out4) { const dx = P.x - q.x, dz = P.z - q.z, l = Math.hypot(dx, dz) || 1; toward({ x: P.x + dx / l * 900 + f.forward.x * 300, y: Math.max(500, q.y + 250), z: P.z + dz / l * 900 + f.forward.z * 300 }); hills(100); return; }
      if (e) { aimAt(e); const t = Math.min(4, off(e.pos).d / 900); toward({ x: e.pos.x + e.vel.x * t, y: e.pos.y + e.vel.y * t, z: e.pos.z + e.vel.z * t }); const a = off(e.pos); inp.gun = a.d < 1200 && Math.hypot(a.ex, a.ey) < 0.07; if (c.locked) fire(); } else toward(q); hills(100); return; }
    const L = [...J.rocks].sort((a, b) => (a.q.secs - a.q.age) - (b.q.secs - b.q.age)), R = L[0]; if (!R) { const s = game.carrier?.pos; toward({ x: (s?.x ?? P.x) + 500, y: 1100, z: (s?.z ?? P.z) - 3600 }); hills(120); return; }
    const e = R.r.e, q = R.q, a0 = off(q.pos), rel = new V().subVectors(q.pos, f.pos), vx = f.speed, t = Math.max(0.3, Math.min(q.secs - q.age, a0.d / Math.max(120, vx - q.vel.dot(rel) / a0.d))); const close = a0.d < 900, lead = close ? Math.min(1.2, a0.d / 900) : t * 0.92; toward({ x: q.pos.x + q.vel.x * lead, y: q.pos.y + q.vel.y * lead, z: q.pos.z + q.vel.z * lead }); if (a0.d > 1300 && (n === 2 || a0.d > 4000)) inp.boost = 1;
    if (a0.d < q.size * 1.6 + 130) toward({ x: P.x + f.forward.x * 300 + f.right.x * 500, y: P.y + 200, z: P.z + f.forward.z * 300 + f.right.z * 500 }); if (e.alive) { aimAt(e); const a = off({ x: q.pos.x + q.vel.x * a0.d / 1000, y: q.pos.y + q.vel.y * a0.d / 1000, z: q.pos.z + q.vel.z * a0.d / 1000 }); inp.gun = a.d < 1250 && Math.hypot(a.ex, a.ey) < 0.07; if (c.locked) fire(); } hills(90); void how;
  };
  return by;
}
