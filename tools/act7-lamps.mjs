// The stand-in pilots of 63 and 68 (tools/act7pilots.mjs has them called)
export function pilots(T) {
  const { near, jets, dog, go, hills, toward, inp, P, M, skill } = T, by = {};
  // whoever dives for a barge first; then whoever he can see; else round the middle of the show, not too low. `idler`: he never goes for the one that dives
  by['founders-night'] = how => {
    const J = M().job, n = M().run.phase, men = (J.men ?? []).filter(r => !r.dead && r.e.alive), dive = how === 'idler' ? null : men.find(r => r.state === 'dive'), seen = near(men.filter(r => !r.e.unseen && (!dive || r === dive)).map(r => r.e), P, 5200), big = men.find(r => r.big && !r.e.unseen); void skill;
    const mid = J.world(-500, 1900); if (n < 0) { go(mid, 600); hills(); return; }
    if (big && big.e.dist < 6000) { dog(big.e); hills(90); return; } if (seen) { J.last9 = { x: seen.pos.x, y: seen.pos.y, z: seen.pos.z, vx: seen.vel.x, vz: seen.vel.z, t: J.t }; dog(seen); hills(90); return; }
    const g = J.last9; if (g && J.t - g.t < 5) { toward({ x: g.x + g.vx * (J.t - g.t), y: g.y, z: g.z + g.vz * (J.t - g.t) }); inp.boost = 0; hills(90); return; }
    const a = Math.atan2(P.z - mid.z, P.x - mid.x) + 0.7; toward({ x: mid.x + Math.cos(a) * 1700, y: 480, z: mid.z + Math.sin(a) * 1300 + (n === 2 ? 1200 : 0) }); hills(90);
  };
  // round the Spire; at whoever he can see, best of all one with light on him; when there's nobody, toward whoever is shooting at her (tracers are to be seen)
  by.candlepower = how => {
    const J = M().job, n = M().run.phase, men = (J.men ?? []).filter(r => !r.dead && !r.home && r.e.alive), S = J.world(-1500, -3000); void how; if (n < 0) { go(S, 820); hills(); return; }
    const seen = men.filter(r => !r.e.unseen).sort((a, b) => (a.e.dist - 1500 * (a.e.shone ?? 0)) - (b.e.dist - 1500 * (b.e.shone ?? 0)))[0], shot = men.find(r => r.shot && r.state === 'in' && r.e.pos.distanceTo(S) < 1700); const e = seen?.e ?? shot?.e;
    if (e) { dog(e); hills(110); return; } const a = Math.atan2(P.z - S.z, P.x - S.x) + 0.8; toward({ x: S.x + Math.cos(a) * 1000, y: 820, z: S.z + Math.sin(a) * 1000 }); hills(110);
  };
  return by;
}
