// The stand-in pilots of missions 47 and 50 (tools/act5pilots.mjs says what they are given).
export function pilots(T) {
  const { near, go, dog, strafe, hills, jets, G, inp, c, f, P, M, clamp, toward, skill, s1, pick, fire } = T, by = {}, flat = p => Math.hypot(p.x - P.x, p.z - P.z);
  // somebody slow without an engine: from behind if it can be had, slow down near him, out and round again after a pass
  const slowly = e => {
    pick(e); const d = e.pos.distanceTo(P), on = ((e.pos.x - P.x) * f.forward.x + (e.pos.z - P.z) * f.forward.z) / Math.max(1, flat(e.pos)); if (s1.out) { if (d > 1250) s1.out = false; else { go({ x: P.x + f.forward.x * 3000, z: P.z + f.forward.z * 3000 }, Math.max(G(P.x, P.z) + 260, e.pos.y + 90)); inp.boost = 0; hills(90); return; } } else if (d < 480 && on < 0.5 || d < 110) s1.out = true;
    const t = Math.min(4, d / 1150), a = toward({ x: e.pos.x + e.vel.x * t, y: e.pos.y + e.vel.y * t + (d > 1100 ? 70 : 0), z: e.pos.z + e.vel.z * t }); inp.brake = d < 1500 && f.speed > 150 ? 1 : 0; inp.boost = d > 2600 && Math.abs(a.ex) < 0.4 ? 1 : 0; inp.gun = d < 1000 && Math.hypot(a.ex, a.ey) < 0.05; hills(45, Math.max(200, d - 200));
  };
  by['nine-bells'] = how => {
    const J = M().job, n = M().run.phase, k = M().marks; if (!J || n < 0) return T.mark(); const seen = near(J.gliders.filter(g => g.on && g.state === 'air' && !g.r.hid).map(g => g.r.e), P), bell = near(k.filter(q => q.name === 'Bell'), P), tug = near(J.tugs.filter(t => t.e.alive && !t.loose).map(t => t.e), P), jet = near(jets().filter(e => !e.tug), P, 2600);
    if (how !== 'deaf' && tug && flat(tug.pos) < 9000) { dog(tug); hills(); return; } if (seen) return slowly(seen); if (bell && how !== 'deaf') { const a = go(bell, bell.y + 40); inp.boost = a.d > 2500 && Math.abs(a.ex) < 0.4 ? 1 : 0; hills(120); return; } if (jet) { dog(jet); hills(); return; }
    if (n === 2) { const dark = J.posts.filter(p => !p.lit && p.x); if (dark.length) { let p = s1.post && !s1.post.lit && J.posts.includes(s1.post) ? s1.post : null; if (!p) { p = dark.map(q => ({ q, w: flat(q) * (1.8 - ((q.x - P.x) * f.forward.x + (q.z - P.z) * f.forward.z) / Math.max(1, flat(q))) })).sort((a, b) => a.w - b.w)[0].q; s1.post = p; s1.pt = 0; } const d = flat(p), on = ((p.x - P.x) * f.forward.x + (p.z - P.z) * f.forward.z) / Math.max(1, d); s1.pt += 1 / 60; if (d < 700 && on < 0.2 || s1.pt > 25) { s1.post = null; s1.away = 4; }
      if ((s1.away = (s1.away ?? 0) - 1 / 60) > 0) { go({ x: P.x + f.forward.x * 3000, z: P.z + f.forward.z * 3000 }, G(P.x, P.z) + 300); inp.boost = 0; hills(90); return; } toward({ x: p.x, y: Math.max(p.y + 95, G(P.x, P.z) + 80), z: p.z }); inp.brake = d < 1200 ? 1 : 0; hills(60); return; } }
    const L = J._L ? J.on(J.L.s - 700) : null; if (L) { const t = J.t * 0.11; go({ x: L.x + Math.cos(t) * 900, z: L.z + Math.sin(t) * 900 }, G(L.x, L.z) + 520); inp.boost = 0; inp.brake = 0; } hills(140);
  };
  return by;
}
