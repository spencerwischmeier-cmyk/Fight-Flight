// The stand-in pilots of 41, 42 and 43 (tools/act5pilots.mjs has them called)
export function pilots(T) {
  const { near, jets, dog, go, hills, strafe, toward, inp, P, M, G, c, f, s1, pick, fire, skill, clamp } = T, by = {};
  // over the cloud: at the height they come up to, toward whoever is out, or where it swells
  by['above-the-weather'] = () => {
    const J = M().job, run = M().run, n = run.phase; if (n <= 0) {
      const e = near(J.fish.filter(x => !x.dead && x.e.alive).map(x => x.e), P, 5000), s = J.fish.find(x => x.state === 'swell'); if (e) { dog(e); if (P.y < 1720 && f.forward.y < 0.05) toward({ x: P.x + f.forward.x * 800, y: P.y + 260, z: P.z + f.forward.z * 800 }); inp.boost = 0; }
      else { const p = s ? { x: s.x, z: s.z } : { x: P.x + f.forward.x * 3000, z: P.z + f.forward.z * 3000 }, d = Math.hypot(p.x - P.x, p.z - P.z); const m = J.map(P); if (!s && (Math.abs(m.x) > 12000 || Math.abs(m.z) > 15000)) { const h = J.world(0, 9000); go(h, 2100); } else toward({ x: p.x, y: P.y + clamp((s ? 1900 : 1950) - P.y, -d * 0.3, d * 0.3), z: p.z }); inp.boost = 0; } hills(120); return; }
    if (n === 1) { const h = J.world(1400, 8000), d = Math.hypot(h.x - P.x, h.z - P.z), e = near(jets(), P, 2600); if (e && P.y > 1500) { dog(e); hills(); return; } if (P.y > 1500 && d < 1300 || s1.dive) { s1.dive = true; const q = J.world(900, 4200); toward({ x: q.x, y: Math.max(900, P.y - 700), z: q.z }); inp.brake = f.speed > 210 ? 1 : 0; inp.boost = 0; hills(150); if (d > 3200) s1.dive = false; } else { toward({ x: h.x, y: d > 2600 ? 2000 : 1350, z: h.z }); inp.boost = 0; } return; }
    const e = near(jets(), P, 2400); if (e) { dog(e); hills(); return; } const m = J.map(P), L = [[1400, 8000], [500, 9400], [-300, 11000], [-800, 12600], [-1500, 14200]], r = near((J.posts ?? []).filter(r => !r.dead).map(r => r.e), P);
    const next = L.find(q => q[1] > m.z + 500); if (next && m.z < 12600) { const q = J.world(...next); toward({ x: q.x, y: G(P.x, P.z) + 230, z: q.z }); inp.boost = 0; hills(110); } else if (r) strafe(r, { back: 2300 }); else { go(J.world(-1900, 15500), 900); hills(); }
  };
  // to the next place on the timetable, over it a little before the time; and the ammunition, or the gun wagon if there is nothing else. At the end: the rock, when the last coach is in ('early': at once)
  by['the-timetable'] = how => {
    const J = M().job, run = M().run; if (run.phase < 0) return; const cars = J.runs.filter(r => !r.done && r.state === 'out').flatMap(r => r.T.cars).filter(q => q.real?.alive), am = near(cars.filter(q => q.kind === 'ammo').map(q => q.real), P, 5200) ?? near(cars.map(q => q.real), P, 5200), jet = near(jets(), P, 1800);
    if (jet && run.phase === 1) { dog(jet); hills(); return; }
    if (run.phase === 2 && J.doors) {
      const d = J.doors[J.door]; if (J.early) { const x = J.last.cars.find(q => q.real?.alive && q.kind === 'ammo')?.real; if (x) strafe(x); else { go(J.last.cars[0].pos, 1500); hills(); } return; } if (J.shut || !d?.e?.alive) { go(J.last.cars[0].pos, 1500); hills(); return; }
      const free = how === 'early' || J.state3 === 'now', e = d.e, dist = e.pos.distanceTo(P); pick(e); if (free || dist > 3300) { if (dist < 800 && !free) s1.away = 6; const a = toward({ x: e.pos.x, y: e.pos.y + (dist > 1500 ? 250 : 5), z: e.pos.z }); inp.boost = dist > 3500 ? 1 : 0; if (free && c.locked) fire(); inp.gun = free && dist < 1000 && Math.hypot(a.ex, a.ey) < 0.05; if (dist < 420) toward({ x: P.x + f.forward.x * 500, y: P.y + 500, z: P.z + f.forward.z * 500 }); hills(60, dist - 200); return; }
      const w = J.world(-900, 12800), dw = Math.hypot(w.x - P.x, w.z - P.z); if (dw > 700) s1.back = true; else s1.back = false; toward(s1.back ? { x: w.x, y: 1500, z: w.z } : { x: e.pos.x, y: 1300, z: e.pos.z }); inp.boost = 0; hills(); return;
    }
    if (am) { strafe(am, { back: 2200, close: 420 }); return; } const r = J.table.find(x => x.s && !x.off); if (r) { const p = J.world(...(() => { const q = J.at(r.s); return [q.x, q.z]; })()), d = Math.hypot(p.x - P.x, p.z - P.z); toward({ x: p.x, y: Math.max(1150, G(P.x, P.z) + 350), z: p.z }); inp.boost = d > 3000 && r.in < 20 ? 1 : 0; inp.brake = d < 1500 && f.speed > 200 ? 1 : 0; } else go(M().goal, 1500); hills();
  };
  // over the pass: in under whoever falls; down after whoever is spent; else to where the wind goes up
  by['thin-air'] = how => {
    const J = M().job, L = J.rime.filter(r => r.on && !r.dead), fall = L.find(r => r.state === 'fall' && r.e.dist < 2800), low = L.filter(r => (r.state === 'spent' || r.state === 'hang') && r.e.alive).sort((a, b) => a.e.dist - b.e.dist)[0];
    if (fall && how !== 'proud') { const e = fall.e; toward({ x: e.pos.x, y: Math.min(e.pos.y - 500, P.y - 150), z: e.pos.z }); if (e.dist < 1500) toward({ x: P.x + f.right.x * 900 + f.forward.x * 300, y: P.y - 200, z: P.z + f.right.z * 900 + f.forward.z * 300 }); hills(); return; }
    if (low) { dog(low.e); hills(); return; } const k = M().marks[0]; if (k) { toward({ x: k.x, y: Math.min(P.y + 250, 4700), z: k.z }); inp.boost = Math.hypot(k.x - P.x, k.z - P.z) > 1200 ? 1 : 0; } else { const q = J.world(3000, -12200), d = Math.hypot(q.x - P.x, q.z - P.z); if (d > 2500) toward({ x: q.x, y: 4300, z: q.z }); else { inp.x = 0.35; inp.y = clamp((4300 - P.y) / 900, -0.3, 0.3); } inp.boost = 0; } hills();
  };
  // 'thumb': the same way, a third of a second late, never steady, and he does not know of the brake
  for (const id of Object.keys(by)) { const real = by[id], late = []; by[id] = how => { real(how); if (how !== 'thumb') return; late.push([inp.x, inp.y]); const q = late.length > 20 ? late.shift() : [0, 0], t = M().job.t; inp.x = clamp(q[0] + 0.22 * Math.sin(t * 2.1) + 0.12 * Math.sin(t * 5.3), -1, 1); inp.y = clamp(q[1] + 0.18 * Math.sin(t * 1.7 + 1) + 0.1 * Math.sin(t * 4.1), -1, 1); inp.brake = 0; }; }
  return by;
}
