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
  // The Stairkeeper: whatever can be hit now, in and away over it; out of its great blows as he is told (the slower he is the later); 'proud': he stays; 'close': he turns back to it sooner. (After the pilot of tools/keepertest.node.mjs)
  by['the-stairkeeper'] = how => {
    const J = M().job, n = M().run.phase, F = J?.K, B = T.game.boss, b = B?.b, G1 = Math.max(...[0, 0.5, 1.5, 3].map(q => G(P.x + f.forward.x * f.speed * q, P.z + f.forward.z * f.speed * q)));
    if (!F || n <= 0) { const k = M().marks[0]; if (k) go(k, k.y + 420); inp.boost = 0; hills(160); return; } if (n >= 4 || F.phase === 'falling' || !F.busy) { const a = J.t * 0.1, q = J.world(-900, -3000, 0); go({ x: q.x + Math.cos(a) * 2100, z: q.z + Math.sin(a) * 2100 }, 2300); inp.boost = 0; hills(); return; }
    const L = F.slots.filter(e => e.alive && (B.about?.(e) ?? true)); let e = s1.fe; if (!e?.alive || !L.includes(e)) e = s1.fe = L.sort((x, y) => x.pos.distanceTo(P) - y.pos.distanceTo(P))[0] ?? null; const jet = near(jets().filter(x => !x.fort), P, 1800);
    const id = b?.B.id ?? b?.B.kind, late = 0.6 + (1 - skill().stick) * 3.4; if (P.y + f.forward.y * f.speed * 1.5 < G1 + 90) { toward({ x: P.x + f.forward.x * 500, y: P.y + 500, z: P.z + f.forward.z * 500 }); if (P.y < G1 + 40) inp.boost = 1; return; }
    if (b && how !== 'proud' && b.t > late) { const on = (y, q = 700) => toward({ x: P.x + f.forward.x * q, y, z: P.z + f.forward.z * q }); if (id === 'mountain') { inp.boost = 1; if (b.slide?.over(P.x + f.forward.x * 500, P.z + f.forward.z * 500) || b.slide?.over(P.x, P.z)) { on(P.y + 420, 600); return; } } if (id === 'side') { on(P.y + (P.y < F.pos.y ? -300 : 420)); return; } if (id === 'plough') { inp.x = 1; return; } if (id === 'sky') { on(Math.max(G1 + 120, F.water + 100), 900); return; } }
    if (!e) { if (jet) { dog(jet); hills(); return; } const q = F.leadAt ?? F.pos; const a = J.t * 0.12; go({ x: q.x + Math.sin(a) * 1300, z: q.z + Math.cos(a) * 1300 }, q.y + 420); inp.boost = 0; hills(); return; }
    pick(e); const d = e.pos.distanceTo(P), s = skill().stick; if (d < 650 / s) { if (!s1.away) s1.side = Math.random() < 0.5 ? -1 : 1; s1.away = true; } else if (d > (how === 'close' ? 1250 : 1900)) s1.away = false;          // ('close': one who turns back to it at once and keeps it before him)
    if (s1.away) { const dx = P.x - F.pos.x, dz = P.z - F.pos.z, l = Math.hypot(dx, dz) || 1, h = F.heading ?? 0; toward({ x: P.x + dx / l * 900 + Math.cos(h) * s1.side * 400, y: Math.max(F.water + 420, G1 + 150), z: P.z + dz / l * 900 - Math.sin(h) * s1.side * 400 }); return; }
    const a = toward(e.pos); inp.brake = d < 1500 && f.speed > 235 ? 1 : 0; inp.gun = d < 1050 && Math.hypot(a.ex, a.ey) < 0.05; if (c.locked) fire();
  };
  return by;
}
