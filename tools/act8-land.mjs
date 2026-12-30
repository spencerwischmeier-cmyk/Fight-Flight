// The stand-in pilots of LAND's two missions: 71 Front Door, 73 Junk Mail (tools/act8pilots.mjs)
export function pilots(T) {
  const { c, f, P, inp, toward, fire, M, G, s1, wrap, clamp, MID } = T, job = () => M().job, at = (x, z, y) => ({ x: P.x + wrap(MID + x - P.x), y, z: P.z + wrap(MID + z - P.z) });
  // up and down: the way whoever has understood the law of the Fences flies (how 'level': one who hasn't)
  const wave = (p, how, mid = 520, amp = 260) => { s1.t = (s1.t ?? 0) + 1 / 60; const g = Math.max(G(P.x, P.z), G(P.x + f.forward.x * 900, P.z + f.forward.z * 900)), y = how === 'level' ? g + mid : g + mid + amp * Math.sin(s1.t * 0.9); const d = Math.hypot(p.x - P.x, p.z - P.z), k = Math.min(1, 900 / Math.max(d, 1)), a = toward({ x: P.x + (p.x - P.x) * k, y, z: P.z + (p.z - P.z) * k }); inp.boost = Math.abs(a.ex) < 0.3 ? 0.4 : 0; T.hills(90); return a; };
  const low = (p, over = 48) => { const h = Math.hypot(f.forward.x, f.forward.z) || 1; let top = 0; for (const t of [0, 0.6, 1.2, 1.9, 2.7]) top = Math.max(top, G(P.x + f.forward.x / h * f.speed * t, P.z + f.forward.z / h * f.speed * t)); const d = Math.hypot(p.x - P.x, p.z - P.z), k = Math.min(1, 420 / Math.max(d, 1)), a = toward({ x: P.x + (p.x - P.x) * k, y: top + over, z: P.z + (p.z - P.z) * k }); inp.boost = 0; inp.brake = Math.abs(a.ex) > 0.6 || f.speed > 260 ? 1 : 0; return a; };
  const front = how => {
    const j = job(), n = j?.phase ?? 0, k = M().marks[0]; if (!j) return; if (n <= 0) { wave(k ?? at(-12700, -5000), how, 380, 60); return; }
    if (n === 1) { wave(at(-12300, 1500), how); return; }
    if (n === 2) { const m = j.map(P, {}); if (j.stage === 0) wave(at(-12500, 1450), how, 260, 90); else low(at(Math.min(-9300, m.x + 700), 1500 - (Math.min(-9600, m.x + 700) + 12300) * 0.102, 0)); return; }
    if (n === 3) { const e = T.near(T.jets(), P, 2600), g = T.near(j.fence.finders(j.eyes).filter(q => !q.dead && q.e).map(q => q.e), P); if (e && P.distanceTo(e.pos) < 2200 && s1.jet !== false) { T.dog(e); T.hills(60); return; }
      if (g) { T.pick(g); const d = Math.hypot(g.pos.x - P.x, g.pos.z - P.z); if (s1.off) { if (d > 1500) s1.off = false; else { const a = Math.atan2(P.z - g.pos.z, P.x - g.pos.x); low({ x: g.pos.x + Math.cos(a) * 3000, z: g.pos.z + Math.sin(a) * 3000 }, 60); return; } } if (d < 330) s1.off = true; const a = low(g.pos, d < 900 ? Math.max(30, g.pos.y - G(P.x, P.z)) : 60); if (c.locked) fire(); const b = d < 900 ? toward(g.pos) : a; inp.gun = d < 900 && Math.hypot(b.ex, b.ey) < 0.05; } return; }
    wave(at(-7950, 1750), how, 300, 40);
  };
  void clamp; void wrap;
  return { 'front-door': front };
}
