// The stand-in pilots of 54 and 55 (tools/act6pilots.mjs has them called)
export function pilots(T) {
  const { near, jets, dog, go, hills, strafe, toward, inp, P, M, G, c, f, s1, pick, fire, skill, clamp } = T, by = {};
  // a lamp: from mark to mark, slowly while they are far behind; off after whoever comes, and back before they are blind
  by['follow-my-lights'] = how => {
    const J = M().job, n = M().run.phase, k = M().marks[0], b = J.lead; inp.boost = 0; inp.brake = 0; if (!b) { toward({ x: P.x + f.forward.x * 900, y: 300, z: P.z + f.forward.z * 900 }); return; }
    const L = b.f, d = Math.hypot(L.pos.x - P.x, L.pos.z - P.z), to = (x, y, z, v) => { toward({ x, y, z }); inp.brake = f.speed > v ? 1 : 0; hills(90); };
    if (n <= 0) { to(L.pos.x + L.fwd.x * 900, 330, L.pos.z + L.fwd.z * 900, d < 1500 ? 215 : 400); return; }
    const e = near(J.foes.filter(e => e.alive && e.mood !== 'home'), P, how === 'careless' ? 9000 : J.held > 0 ? (J.held > 3 ? 4200 : 1500) : 3600); if (e && !J.blind && (n !== 3 || e.dist < 1500)) { dog(e); hills(100); return; }
    if (n === 3 && !J.found) { const s = J.strayB; if (s?.state === 'stray') { const q = J.flare; if (q) { const dx = q.x - P.x, dz = q.z - P.z, l = Math.hypot(dx, dz); s1.over = l < 500 ? 3 : (s1.over ?? 0) - 1 / 60; if (s1.over > 0) to(P.x + f.forward.x * 900 + f.right.x * 700, 380, P.z + f.forward.z * 900 + f.right.z * 700, 200); else to(q.x, 380, q.z, l < 2500 ? 230 : 400); } return; } if (k) { const l = s ? Math.hypot(s.f.pos.x - P.x, s.f.pos.z - P.z) : 0; to(k.x, 330, k.z, l > 900 ? 170 : 225); } return; }
    if (J.blind) { const w = { x: L.pos.x + L.fwd.x * 700, z: L.pos.z + L.fwd.z * 700 }; to(w.x, 300, w.z, Math.hypot(w.x - P.x, w.z - P.z) < 1500 ? 215 : 400); return; }
    if (k) to(k.x, 290, k.z, how === 'hurry' ? 900 : d > 1000 ? 165 : d > 650 ? 220 : 262);
  };
  // at the ships from the side and out again; round whatever goes white; the guns, then the chains
  by['born-at-noon'] = how => {
    const J = M().job, n = M().run.phase; inp.boost = 0; inp.brake = 0; const j = J.jetsUp.find(j => j.t < 4.4 && j.t > -9 && Math.hypot(j.x - P.x, j.z - P.z) < 900 && P.y < 800); if (j && how !== 'careless') { const dx = P.x - j.x, dz = P.z - j.z, l = Math.hypot(dx, dz) || 1, a = (dx * f.forward.x + dz * f.forward.z) / l; if (a < 0.5) { toward({ x: P.x + dx / l * 900 + f.forward.x * 300, y: Math.max(P.y, 420), z: P.z + dz / l * 900 + f.forward.z * 300 }); return; } }
    const e = near(jets(), P, 2600); if (e && n >= 3) { dog(e); hills(); return; }
    if (n <= 0) { const q = near(J.ships.filter(s => s.state === 'sail' && s.e.alive).map(s => s.e), P); if (q) strafe(q, { close: 700, back: 3000 }); else go(J.on(0, 0, 0), 900); return; }
    if (n === 1 || n === 3) { const L = (n === 3 ? J.chains : J.guns).filter(r => !r.dead && !r.hid && r.e.alive).map(r => r.e), q = near(L, P); if (q) strafe(q, { close: 480, back: 2700 }); else go(J.on(0, 0, 0), 900); hills(120); return; }
    const m = J.on(0, 0, 0); toward({ x: P.x + f.forward.x * 900 + f.right.x * 260, y: 600, z: P.z + f.forward.z * 900 + f.right.z * 260 }); void m;
  };
  for (const id of Object.keys(by)) { const real = by[id], late = []; by[id] = how => { real(how); if (how !== 'thumb') return; late.push([inp.x, inp.y]); const q = late.length > 20 ? late.shift() : [0, 0], t = M().job.t; inp.x = clamp(q[0] + 0.22 * Math.sin(t * 2.1) + 0.12 * Math.sin(t * 5.3), -1, 1); inp.y = clamp(q[1] + 0.18 * Math.sin(t * 1.7 + 1) + 0.1 * Math.sin(t * 4.1), -1, 1); }; }
  void go; void strafe; void G; void c; void pick; void fire; void skill; void jets; return by;
}
