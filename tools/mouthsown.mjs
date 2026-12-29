// The stand-in pilots for missions 31 to 35 (tools/mouthspilots.mjs says what they are given).
export function own(T) {
  const { near, go, dog, strafe, hills, jets, G, inp, c, f, P, M, clamp, toward, skill, along, s1, fire, pick } = T, by = {};
  const flat = p => Math.hypot(p.x - P.x, p.z - P.z);
  // low over somebody: high over the forest as far as the river, then down on to the water and past him
  const past = (p, y, over = 46) => { const d = flat(p), on = ((p.x - P.x) * f.forward.x + (p.z - P.z) * f.forward.z) / Math.max(1, d); if (s1.away) { if (d > 1700) s1.away = false; else { go({ x: P.x + f.forward.x * 3000, z: P.z + f.forward.z * 3000 }, G(P.x, P.z) + 240); inp.boost = 0; hills(60); return; } } else if (d < 1000 && on < 0.3) s1.away = true; if (d > 2300) { s1.away = false; go(p, G(P.x, P.z) + 260); inp.boost = d > 5000 ? 1 : 0; hills(60); return; } const t = toward({ x: p.x, y: Math.max(y + over + Math.max(0, d - 700) * 0.09, P.y - 0.22 * d), z: p.z }); inp.boost = 0; inp.brake = Math.abs(t.ex) > 0.5 ? 1 : 0; if (d > 600 || f.forward.y < -0.2) hills(24, d); };
  // somebody slow (a helicopter): not round and round him, but out and in again
  const slowly = e => { const d = flat(e.pos), on = ((e.pos.x - P.x) * f.forward.x + (e.pos.z - P.z) * f.forward.z) / Math.max(1, d); if (s1.out2) { if (d > 2400) s1.out2 = false; else { go({ x: P.x + f.forward.x * 3000, z: P.z + f.forward.z * 3000 }, G(P.x, P.z) + 350); hills(60); return; } } else if (d < 750 && on < 0.5) s1.out2 = true; dog(e); hills(50); };
  // past boats as somebody would who has seen the river: along an arm between the trees from one end of them to the other, and back again for whoever was missed
  const along2 = b => {
    const J = M().job, r = b.road, dark = (J.list ?? []).filter(x => x.road === r && !x.known && !x.dead && !x.out); if (!dark.length) return; const q = J.here(0, 0), x = P.x - q.x, z = P.z - q.z; let s = 0, bd = 1e18; r.pts.forEach((p, i) => { const d = (p[0] - x) ** 2 + (p[1] - z) ** 2; if (d < bd) { bd = d; s = r.len[i]; } });
    if (s1.arm !== r) { s1.arm = r; const lo = Math.min(...dark.map(x => x.s)), hi = Math.max(...dark.map(x => x.s)); s1.dir = Math.abs(s - lo) < Math.abs(s - hi) ? 1 : -1; } const left = dark.filter(x => (x.s - s) * s1.dir > -60); if (!left.length) { s1.dir = -s1.dir; s1.turn = 5; } s1.turn = Math.max(0, (s1.turn ?? 0) - 1 / 60);
    if (s1.turn > 0) { go({ x: P.x + f.forward.x * 3000, z: P.z + f.forward.z * 3000 }, G(P.x, P.z) + 170); inp.boost = 0; hills(60); return; }          // (on past the last of them, and only then round)
    const n = left.sort((a, c) => (a.s - c.s) * s1.dir)[0], to = clamp(s + s1.dir * (420 + 200 * (1 - skill().stick)), 0, r.length), v = r.at(to, {}), w = n && Math.abs(n.s - to) < 700 ? n.side * 0.8 : 0, p = J.here(v.x + Math.cos(v.h) * w, v.z - Math.sin(v.h) * w), d = flat(p), on = ((p.x - P.x) * f.forward.x + (p.z - P.z) * f.forward.z) / Math.max(1, d);
    if (d > 1300 || on < 0.35) { go(p, G(P.x, P.z) + 190); inp.boost = d > 3500 ? 1 : 0; hills(60); return; } const l = Math.max(0, c.ground(P.x, P.z)); toward({ x: p.x, y: P.y + clamp(Math.max(l, G(p.x, p.z) - 20) + 44 - P.y, (P.y > l + 160 ? -0.45 : -0.16) * d, 0.16 * d), z: p.z }); inp.brake = f.speed > 230 ? 1 : 0; inp.boost = 0;
  };
  // one thing at a time: what he has begun he ends, or gives up after a while
  const keep = (b, ok, secs = 30) => { if (s1.on && ok(s1.on) && (s1.left -= 1 / 60) > 0) return s1.on; s1.on = b; s1.left = secs; T.s0.out = false; return b; };
  by['brown-water'] = how => {
    const J = M().job, L = J.list ?? [], armed = L.filter(b => b.e?.alive).map(b => b.e), dark = L.filter(b => !b.known && !b.dead && !b.out), n = M().run.phase, jet = near(jets(), P, 2600);
    if (n === 2 && J.barge) { const wait = J.loose >= 0 && !J.barge.e && !J.barge.dead, e = J.tug.e?.alive ? J.tug.e : J.barge.e?.alive ? J.barge.e : null; if (jet && !(e && flat(e.pos) < 2500)) { dog(jet); hills(); } else if (e) strafe(e, { close: e === J.barge.e ? 900 : 420 }); else if (how === 'careless' && J.barge) past(J.barge.pos, J.barge.y); else { const g = near(armed, P); if (g && !wait) strafe(g, { close: 380 }); else { const p = J.barge?.pos ?? M().goal, a = Math.atan2(P.z - p.z, P.x - p.x) + 0.35; go({ x: p.x + Math.cos(a) * 1900, z: p.z + Math.sin(a) * 1900 }, 420); inp.boost = 0; hills(); } } return; }
    if (jet) { if (jet.kind === 'heli') slowly(jet); else { dog(jet); hills(60); } return; } const ahead = b => ((b.pos.x - P.x) * f.forward.x + (b.pos.z - P.z) * f.forward.z) / Math.max(1, flat(b.pos)), cost = b => flat(b.pos) * (1.6 - 0.6 * ahead(b)), all = [...dark, ...L.filter(b => b.e?.alive)].sort((a, b) => cost(a) - cost(b));
    const b = keep(all[0], x => (dark.includes(x) || x.e?.alive) && all.includes(x)); if (!b) T.mark(); else if (b.e?.alive) strafe(b.e, { close: 330 }); else along2(b);
  };
  by['under-the-edge'] = how => {
    const J = M().job, n = M().run.phase, F = J.frame; if (n < 0 || !J.road) return T.mark();
    if (n === 1) {
      const sp = J.spots.filter(s => !s.done && s.pos).sort((a, b) => flat(a.pos) - flat(b.pos)), s = (s1.spot && !s1.spot.done && s1.spot) || (s1.spot = sp[0]); if (!s) { T.go(M().goal, 200); return; } const d = flat(s.pos), on = ((s.pos.x - P.x) * f.forward.x + (s.pos.z - P.z) * f.forward.z) / Math.max(1, d);
      if (s1.off) { if (d > 2500) s1.off = false; else { const w = Math.max(0, c.ground(P.x, P.z)); toward({ x: P.x + f.forward.x * 900, y: Math.max(w + 60, P.y - 120), z: P.z + f.forward.z * 900 }); inp.boost = 1; hills(45); return; } } if (d < 420 || (d < 1500 && on < 0.3)) { s1.off = true; return; }
      if (d > 1650) { const t = toward({ x: s.pos.x, y: Math.max(G(P.x, P.z) + 90, s.pos.y + d * 0.09), z: s.pos.z }); inp.boost = d > 3000 ? 1 : 0; inp.brake = Math.abs(t.ex) > 0.6 ? 1 : 0; hills(55); return; }
      if (P.y - s.pos.y < d * 0.075) { const t = toward({ x: s.pos.x, y: s.pos.y + d * 0.22, z: s.pos.z }); void t; } else toward(s.pos); inp.brake = 1; return;
    }
    const e = near(jets(), P, 2600); if (e && (e.kind === 'heli' || J.found) && how !== 'meek') { pick(e); if (c.locked) fire(); }
    const line = J.road.pts, r = J.ropes.find(r => !r.done && r.s > J.s && r.s < J.s + 900), bird = J.eyes.herons.find(h => !h.up && h.s > J.s - 100 && h.s < J.s + 1100); s1.line1 ??= new Map(); let L = line; if (bird) { const k = 'b' + bird.s + n; if (!s1.line1.has(k)) s1.line1.set(k, line.map((p, i) => { const h = J.road.at(J.road.len[i], {}).h, near1 = Math.abs(J.road.len[i] - bird.s) < 1400 ? -bird.side * 95 : 0; return [p[0] + Math.cos(h) * near1, p[1] - Math.sin(h) * near1]; })); L = s1.line1.get(k); s1.line = s1.line === L ? L : null; }
    const high = how === 'high' ? 120 : r ? (skill().stick > 0.9 ? 15 : r.high + 16) : 32; along(L, { high, look: 330 + 200 * (1 - skill().stick) });
  };
  by.cutgrass = how => {
    const J = M().job, n = M().run.phase, e = J.guide; if (n <= 0) {
      if (!e?.alive) return T.mark(); const back = how === 'near' ? 300 : 1500 + 300 * (1 - skill().stick), x = e.pos.x - e.fwd.x * back, z = e.pos.z - e.fwd.z * back, d = flat({ x, z }), duck = J.look > 0 && J.look < J.K.look - (1 - skill().stick) * 2.5 && how !== 'proud', on = (x - P.x) * f.forward.x + (z - P.z) * f.forward.z;
      const px = e.pos.x + (on < 300 ? e.fwd.x * 400 : -e.fwd.x * back), pz = e.pos.z + (on < 300 ? e.fwd.z * 400 : -e.fwd.z * back); toward({ x: px, y: duck ? Math.max(G(P.x, P.z) + 90, P.y - 160) : Math.max(G(P.x, P.z) + 160, Math.min(e.pos.y - 40, P.y + 90)), z: pz }); if (duck && P.y > G(P.x, P.z) + 130) toward({ x: P.x + f.forward.x * 500, y: P.y - 150, z: P.z + f.forward.z * 500 }); inp.boost = on > 1200 ? 1 : 0; inp.brake = on < 100 ? 1 : 0; if (P.y < G(P.x + f.forward.x * 400, P.z + f.forward.z * 400) + 50) hills(55); void d; return;
    }
    const up = near((J.sites ?? []).filter(s => !s.dead && !s.out).map(s => s.e), P), jet = near(jets().filter(x => x !== e), P); if (up && (!jet || flat(up.pos) < 6000)) strafe(keep(up, x => x.alive, 25) ?? up, { close: 420 }); else if (jet) { dog(jet); hills(); } else { const q = J.here(0, 0), a = Math.atan2(P.z - q.z, P.x - q.x) + 0.4; go({ x: q.x + Math.cos(a) * 2600, z: q.z + Math.sin(a) * 2600 }, 600); inp.boost = 0; hills(); }
  };
  return by;
}
