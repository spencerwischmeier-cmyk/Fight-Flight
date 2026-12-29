// The stand-in pilots for missions 31 to 35 (tools/mouthspilots.mjs says what they are given).
export function own(T) {
  const { near, go, dog, strafe, hills, jets, G, inp, c, f, P, M, clamp, toward, skill, along, s1, fire, pick } = T, by = {};
  const flat = p => Math.hypot(p.x - P.x, p.z - P.z);
  // low over somebody: high over the forest as far as the river, then down on to the water and past him
  const past = (p, y, over = 46) => { const d = flat(p), on = ((p.x - P.x) * f.forward.x + (p.z - P.z) * f.forward.z) / Math.max(1, d); if (s1.away) { if (d > 1700) s1.away = false; else { go({ x: P.x + f.forward.x * 3000, z: P.z + f.forward.z * 3000 }, G(P.x, P.z) + 240); inp.boost = 0; hills(60); return; } } else if (d < 1000 && on < 0.3) s1.away = true; if (d > 2300) { s1.away = false; go(p, G(P.x, P.z) + 260); inp.boost = d > 5000 ? 1 : 0; hills(60); return; } const t = toward({ x: p.x, y: Math.max(y + over + Math.max(0, d - 700) * 0.09, P.y - 0.22 * d), z: p.z }); inp.boost = 0; inp.brake = Math.abs(t.ex) > 0.5 ? 1 : 0; if (d > 600 || f.forward.y < -0.2) hills(24, d); };
  // one thing at a time: what he has begun he ends, or gives up after a while
  const keep = (b, ok, secs = 30) => { if (s1.on && ok(s1.on) && (s1.left -= 1 / 60) > 0) return s1.on; s1.on = b; s1.left = secs; T.s0.out = false; return b; };
  by['brown-water'] = how => {
    const J = M().job, L = J.list ?? [], armed = L.filter(b => b.e?.alive).map(b => b.e), dark = L.filter(b => !b.known && !b.dead && !b.out), n = M().run.phase, jet = near(jets(), P, 2600);
    if (n === 2 && J.barge) { const wait = J.loose >= 0 && !J.barge.e && !J.barge.dead, e = J.tug.e?.alive ? J.tug.e : J.barge.e?.alive ? J.barge.e : null; if (jet && !(e && flat(e.pos) < 2500)) { dog(jet); hills(); } else if (e) strafe(e, { close: e === J.barge.e ? 900 : 420 }); else if (how === 'careless' && J.barge) past(J.barge.pos, J.barge.y); else { const g = near(armed, P); if (g && !wait) strafe(g, { close: 380 }); else { const p = J.barge?.pos ?? M().goal, a = Math.atan2(P.z - p.z, P.x - p.x) + 0.35; go({ x: p.x + Math.cos(a) * 1900, z: p.z + Math.sin(a) * 1900 }, 420); inp.boost = 0; hills(); } } return; }
    if (jet) { dog(jet); hills(60); return; } const ahead = b => ((b.pos.x - P.x) * f.forward.x + (b.pos.z - P.z) * f.forward.z) / Math.max(1, flat(b.pos)), cost = b => flat(b.pos) * (1.6 - 0.6 * ahead(b)), all = [...dark, ...L.filter(b => b.e?.alive)].sort((a, b) => cost(a) - cost(b));
    const b = keep(all[0], x => (dark.includes(x) || x.e?.alive) && all.includes(x)); if (!b) T.mark(); else if (b.e?.alive) strafe(b.e, { close: 330 }); else past(b.pos, b.y);
  };
  return by;
}
