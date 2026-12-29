// The stand-ins of missions 44, 48 and 49 (tools/act5pilots.mjs says what they are given). HOW=careless: does what he is told not to; HOW=thumb: a third of a second late and never steady.
export function pilots(T) {
  const { near, go, dog, strafe, hills, jets, G, inp, c, f, P, M, clamp, toward, skill, s1, fire, pick } = T, by = {};
  const flat = p => Math.hypot(p.x - P.x, p.z - P.z), on = p => ((p.x - P.x) * f.forward.x + (p.z - P.z) * f.forward.z) / Math.max(1, flat(p));
  // out, round, and in again on something that hangs in the air; a missile and the gun only when `ready`
  const hung = (e, ready) => {
    pick(e); const d = flat(e.pos), s = skill().stick; if (d < 420 / s) s1.away = true; else if (d > 2300 / s) s1.away = false; if (s1.away) { go({ x: P.x + f.forward.x * 3000, z: P.z + f.forward.z * 3000 }, e.pos.y + 350); inp.boost = 0; hills(90); return; }
    const a = toward({ x: e.pos.x + (e.vel?.x ?? 0), y: e.pos.y + (d > 1300 ? 160 : 0), z: e.pos.z }); inp.boost = 0; inp.brake = d < 1700 && f.speed > 190 && Math.abs(a.ex) < 0.5 ? 1 : 0; inp.gun = false; if (ready) { inp.gun = d < 1000 && Math.hypot(a.ex, a.ey) < 0.04; if (c.locked) fire(); } hills(60, d - 60);
  };
  by['the-ropeway'] = how => {
    const J = M().job, n = M().run.phase, jet = near(jets(), P, n === 2 ? 1500 : 2200); if (n < 0 || !J.grips) return T.mark();
    if (n < 2) { const g = J.grips.filter(g => g.b).sort((a, b) => flat(a.e.pos) - flat(b.e.pos) - (a.now ? 900 : 0) + (b.now ? 900 : 0))[0]; if (jet && (!g || !g.now || flat(g.e.pos) > 2500)) { dog(jet); hills(90); return; } if (g) hung(g.e, g.now || how === 'careless'); else T.mark(); return; }
    if (n === 2) { const L = J.long; if (!L || L.fall) { const e = near(jets(), P, 6000); if (e) { dog(e); hills(90); } else T.mark(); return; } if (jet && !L.now && (L.front ? L.t > 9 && L.t < 16 : true)) { dog(jet); hills(90); return; } hung((L.front ? J.gripF : J.gripB).e, L.front || L.now || how === 'careless'); return; }
    go({ x: P.x + f.forward.x * 3000, z: P.z + f.forward.z * 3000 }, G(P.x, P.z) + 900); hills();
  };
  // The last train: whatever stands in its way next, then whoever is after it, then the lights; at the end past its windows
  by['last-train-down'] = how => {
    const J = M().job, n = M().run.phase, t = J.T; if (n < 0 || !J.stock) return T.mark(); const e = near(jets(), t.pos, 3000), lamp = J.stock.filter(r => r.l).sort((a, b) => b.l.s - a.l.s)[0], wagon = n === 1 ? near([...(J.wagons?.cars ?? []), ...(J.push?.cars ?? [])].filter(q => q.kind === 'tank' && q.alive && q.real).map(q => q.e), P) : null, light = n === 3 ? near(J.lights.filter(r => !r.dead).map(r => r.e), P) : null, soon = lamp && t.s - lamp.l.s < 2600;
    if (how === 'lazy') { const e = near(jets(), P); if (e) { dog(e); hills(90); } else T.mark(); return; }
    if (wagon) { strafe(wagon, { close: 380 }); return; } if (lamp && (soon || !e)) { strafe(lamp.r?.e ?? lamp.e, { close: 330 }); return; } if (e) { dog(e); hills(90); return; } if (light) { strafe(light, { close: 380 }); return; } if (lamp) { strafe(lamp.e, { close: 330 }); return; }
    if (n >= 4) { const p = t.pos, d = flat(p); if (d > 1500 || on(p) < 0.4) { go(p, p.y + 260); inp.boost = d > 2500 ? 1 : 0; hills(80); } else { const v = t.aims[1]; toward({ x: v.pos.x + v.vel.x * d / 200, y: v.pos.y + 120, z: v.pos.z + v.vel.z * d / 200 }); inp.brake = 1; hills(60); } return; } T.mark();
  };
  return by;
}
