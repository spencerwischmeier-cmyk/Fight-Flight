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
  return by;
}
