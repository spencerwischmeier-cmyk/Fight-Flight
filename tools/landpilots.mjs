// The stand-in pilots of 53 and 57 (tools/act6pilots.mjs has them called)
export function pilots(T) {
  const { near, jets, dog, go, hills, strafe, P, M, s1, inp, G } = T, by = {};
  // the gate that is marked, the lifters, the rock, the winches; 'wrong': he takes the left-hand bank at the second fork
  by['the-red-burn'] = how => {
    const J = M().job, n = M().run.phase, alive = r => r && !r.dead && r.e?.alive, at = r => { strafe(r.e); hills(60); };
    const guns = J.own.filter(r => r.kind === 'gun' && alive(r)), gun = near(guns, P); void gun;
    if (n <= 0) { const w = J.world(2450, 1300); go({ x: w.x, z: w.z }, 460); hills(); return; }
    if (n === 1 && alive(J.doors[2])) { at(J.doors[2]); return; }
    if (n === 2) { if (J.wild && alive(J.drops[1]?.r)) { at(J.drops[1].r); return; } if (how === 'wrong' && alive(J.left)) { at(J.left); return; } const l = near(J.lifters.filter(l => l.e.alive && !l.off).map(l => l.e), P); if (l) { dog(l); hills(70); return; } if (alive(J.doors[1])) { at(J.doors[1]); return; } }
    if (n === 3) { const r = [J.drops[0]?.r, J.drops[1]?.r].find(alive); if (r) { at(r); return; } }
    if (n === 4 && !J.burst) { const w = (J.winches ?? []).filter(alive); if (w.length) { at(w[0]); return; } }
    const e = near(jets(), P, 6000); if (e) { dog(e); hills(); return; }
    // (nothing to do but to look at it: a wide turn over the valley)
    const c = J.world(1400, -1400), a = Math.atan2(P.z - c.z, P.x - c.x) + 0.6; T.toward({ x: c.x + Math.cos(a) * 1500, y: Math.max(560, G(P.x, P.z) + 260), z: c.z + Math.sin(a) * 1500 }); inp.boost = 0; hills(); void s1;
  };
  // across the wall: to a gap that will still be open when he is there, at its own height; none: along the wall, a mile and a half off, until one comes
  const { clamp, c: C, f } = T;
  const cross = (J, to) => {
    const m = J.map(P), o = J.at ?? { s: 2800, d: 3000 }, d = Math.abs(o.d), v = f.speed; if (o.d * to > 0 && d > 60) return false; const good = J.gaps.filter(g => (g.state === 'warn' || g.state === 'open') && J.left(g) > J.near(g) / v + 0.8).sort((a, b) => J.near(a) - J.near(b))[0];
    if (good) { const q = J.seam(good.s + (good.v ?? 0) * J.near(good) / v), k = d > 700 ? -Math.min(500, d * 0.4) : 500, w = J.world(q.x + q.nx * to * k, q.z + q.nz * to * k), a = T.toward({ x: w.x, y: 235, z: w.z }); inp.boost = Math.abs(a.ex) < 0.15 && good.state === 'open' && J.left(good) < J.near(good) / v + 2 ? 1 : 0; inp.brake = Math.abs(a.ex) > 0.5 ? 1 : 0; hills(70); return true; }
    const q = J.seam(clamp(o.s, 900, J.long - 900)), out = d < 1500, k = out ? 2600 : 0, side = -to, w = J.world(q.x + q.nx * side * k + (out ? q.nz * 1500 * (s1.way ??= o.s > J.long / 2 ? -1 : 1) : 0), q.z + q.nz * side * k - (out ? q.nx * 1500 * s1.way : 0)); if (!out) s1.way = null; T.toward({ x: w.x, y: 300, z: w.z }); inp.boost = 0; inp.brake = 0; hills(90); void m; return true;
  };
  by['the-curtain'] = how => {
    const J = M().job, n = M().run.phase, alive = r => r && !r.dead && r.e?.alive; if (n <= 0 || !J.at) { const w = J.world(-8300, -2700); go({ x: w.x, z: w.z }, 420); hills(); return; } if (how === 'high') { const w = J.world(-7500, -3500); T.toward({ x: w.x, y: 1500, z: w.z }); hills(); return; }
    if (n === 1) { if (!cross(J, -1)) T.toward({ x: P.x + f.forward.x * 900, y: 420, z: P.z + f.forward.z * 900 }); return; }
    const G2 = { 2: ['A', -1], 3: ['B', 1], 4: ['D', -1] }[n]; if (G2) { if (cross(J, G2[1])) return; const r = near((J.groups[G2[0]] ?? []).filter(r => r.kind === 'missile' && alive(r)).map(r => r.e), P); if (r) { strafe(r); hills(60); } return; }
    const e = near(J.aces.filter(a => !a.gone && a.e.alive).map(a => a.e), P); if (!e) { T.mark(); return; } const o = J.at, eo = J.sideOf(e); if (eo * o.d < 0 && cross(J, Math.sign(eo))) return; dog(e); hills(90);
    // (he does not let himself be drawn into the fire)
    const ahead = J.sideOf({ pos: { x: P.x + f.forward.x * 420, y: P.y, z: P.z + f.forward.z * 420 } }); if (ahead * o.d < 0 && J.wallAt(J.at.s) > P.y - 20 && !J.gaps.some(g => g.half > 80 && J.near(g) < 700)) { inp.y = 1; inp.brake = 0; }
  }; void C;
  return by;
}
