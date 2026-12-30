// The stand-in pilots of 74 and 77 (tools/act8pilots.mjs has them called)
import { pilots74 } from './act8-tornado.mjs';
export function pilots(T) {
  const { near, jets, dog, go, hills, toward, inp, P, M, G, wrap, f, clamp, s1 } = T, by = { ...pilots74(T) };
  // 77: up the line and hands off; then at the bombers' height over the guns; then up and down in front of the guard.     how: 'trigger' shoots at who hangs before his nose; 'fast' burns; 'thumb' wanders
  by['hold-your-fire'] = how => {
    const J = M().job, n = M().run.phase; if (n < 0) return; inp.gun = false;
    if (n === 0) { const q = J.map(P, {}), z = q.z - 900, w = J.world(1300 + (how === 'thumb' ? 260 * Math.sin(J.t * 0.5) : 0), z, 0); toward({ x: w.x, y: G(w.x, w.z) + 200, z: w.z }); inp.x *= 0.7; inp.y *= 0.7; inp.boost = how === 'fast' ? 1 : 0; s1.keepFlares = true; const e = near(J.men.filter(r => !r.dead).map(r => r.e), P, 600); if (how === 'trigger' && e) { dog(e); inp.gun = true; } return; } s1.keepFlares = false;
    const c = J.world(1500, -2000, 0), wide = 1500, a = Math.atan2(P.z - c.z, P.x - c.x) + 0.55, gone = Math.hypot(wrap(P.x - c.x), wrap(P.z - c.z));
    if (n === 1) { const r = J.men.filter(x => !x.dead && x.e.alive).sort((p, q) => p.e.pos.x - q.e.pos.x)[0], y = r ? r.e.pos.y : 900; toward({ x: c.x + Math.cos(a) * wide, y, z: c.z + Math.sin(a) * wide }); if (r && r.e.dist < 1600 && how !== 'peace') dog(r.e); hills(100); return; }
    const y = 900 + 330 * Math.sin(J.t * 0.62); toward({ x: c.x + Math.cos(a) * (gone > 2400 ? 400 : wide), y, z: c.z + Math.sin(a) * (gone > 2400 ? 400 : wide) }); const e = near(jets(), P, 1500); if (e && how !== 'peace' && Math.random() < 0.5) dog(e); hills(110); void clamp; void f; void go;
  };
  return by;
}
