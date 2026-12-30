// The stand-in pilot of 74: to the tornado, round it against the clock, a few hundred metres off; then the burners.     how: 'wrong' goes round it the wrong way; 'close' too near; 'fight' never goes there
export const pilots74 = T => ({
  'tornado-watch': how => {
    const { near, jets, dog, go, hills, strafe, toward, inp, P, M, G, wrap } = T, J = M().job, n = M().run.phase, N = J.N; if (n < 0) return; if (!N && n > 0) { go({ x: J.goal.x, z: J.goal.z }, 700); return; }          // (just taken up again)
    if (how === 'fight' && n < 2) { const e = near(jets(), P, 9000); if (e) { dog(e); hills(); return; } }
    if (n === 0) { const c = J.world(N?.x ?? -1800, N?.z ?? 15400, 0), d = Math.hypot(wrap(P.x - c.x), wrap(P.z - c.z)); toward({ x: c.x - 0.0 * d, y: G(c.x, c.z) + 480, z: c.z + Math.min(620, d * 0.5) }); inp.boost = 1; hills(120); return; }
    if (n === 1 || !J.stove) { const c = J.world(N.x, N.z, 0), a = Math.atan2(P.z - c.z, P.x - c.x), d = Math.hypot(P.x - c.x, P.z - c.z), want = how === 'close' ? 240 : 640, lead = (how === 'wrong' ? 1 : -1) * (d > 1000 ? 0.45 : 0.7), h0 = P.y - G(c.x, c.z); toward({ x: c.x + Math.cos(a + lead) * want, y: G(c.x, c.z) + (h0 > 700 ? 150 : 430), z: c.z + Math.sin(a + lead) * want }); inp.boost = 0.4; hills(120); return; }
    const t = J.stove.filter(r => !r.dead).sort((p, q) => p.e.dist - q.e.dist)[0]; if (t) { strafe ? strafe(t.e) : go(t.e.pos, 300); const M2 = J.M; if (M2 && M2.off(P) < 260) { const c = J.world(M2.x, M2.z, 0); toward({ x: P.x + (P.x - c.x) * 5, y: 500, z: P.z + (P.z - c.z) * 5 }); } hills(70); return; } go(M().goal, 900); hills();
  },
});
