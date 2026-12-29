// The stand-in pilots of 41, 42 and 43 (tools/act5pilots.mjs has them called)
export function pilots(T) {
  const { near, jets, dog, go, hills, strafe, toward, inp, P, M, G, c, f, s1, pick, fire, skill, clamp } = T, by = {};
  // over the cloud: at the height they come up to, toward whoever is out, or where it swells
  by['above-the-weather'] = () => {
    const J = M().job, run = M().run, n = run.phase; if (n <= 0) {
      const e = near(J.fish.filter(x => !x.dead && x.e.alive).map(x => x.e), P, 5000), s = J.fish.find(x => x.state === 'swell'); if (e) { dog(e); if (P.y < 1780 && f.forward.y < 0.05) toward({ x: P.x + f.forward.x * 800, y: P.y + 260, z: P.z + f.forward.z * 800 }); inp.boost = 0; }
      else { const p = s ? { x: s.x, z: s.z } : { x: P.x + f.forward.x * 3000, z: P.z + f.forward.z * 3000 }, d = Math.hypot(p.x - P.x, p.z - P.z); const m = J.map(P); if (!s && (Math.abs(m.x) > 12000 || Math.abs(m.z) > 15000)) { const h = J.world(0, 9000); go(h, 2100); } else toward({ x: p.x, y: P.y + clamp((s ? 2000 : 2080) - P.y, -d * 0.3, d * 0.3), z: p.z }); inp.boost = 0; } hills(120); return; }
    if (n === 1) { const h = J.world(1400, 8000), d = Math.hypot(h.x - P.x, h.z - P.z), e = near(jets(), P, 2600); if (e && P.y > 1500) { dog(e); hills(); return; } if (P.y > 1500 && d < 1300 || s1.dive) { s1.dive = true; const q = J.world(900, 4200); toward({ x: q.x, y: Math.max(900, P.y - 700), z: q.z }); inp.brake = f.speed > 210 ? 1 : 0; inp.boost = 0; hills(150); if (d > 3200) s1.dive = false; } else { toward({ x: h.x, y: d > 2600 ? 2000 : 1350, z: h.z }); inp.boost = 0; } return; }
    const e = near(jets(), P, 2400); if (e) { dog(e); hills(); return; } const m = J.map(P), L = [[1400, 8000], [500, 9400], [-300, 11000], [-800, 12600], [-1500, 14200]], r = near((J.posts ?? []).filter(r => !r.dead).map(r => r.e), P);
    const next = L.find(q => q[1] > m.z + 500); if (next && m.z < 12600) { const q = J.world(...next); toward({ x: q.x, y: G(P.x, P.z) + 230, z: q.z }); inp.boost = 0; hills(110); } else if (r) strafe(r, { back: 2300 }); else { go(J.world(-1900, 15500), 900); hills(); }
  };
  return by;
}
