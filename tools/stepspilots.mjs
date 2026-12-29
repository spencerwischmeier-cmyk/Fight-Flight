// The stand-in pilots of the forty-fifth and forty-sixth (tools/act5pilots.mjs brings them): STEPS'
import { damOf, outOf } from '../src/areas/peaks-dams-plan.js';
export function pilots(T) {
  const { M, P, f, inp, toward, hills, near, jets, dog, pick, skill, G, MID, s1 } = T, by = {};
  // a place of a dam's own frame in the world
  const spot = (n, u, w, y) => { const D = damOf(n), [x, z] = outOf(D, u, w); return { x: x + MID, y, z: z + MID }; };
  // to and fro along a valley over something small, with the gun: to the one end, round, in on it level, past it to the other end
  function pass(key, e, ends, { high = 300, fall = 0.05, gun = 980, near: close = 190, aim = 0.03, level = 0 } = {}) {
    pick(e); if (s1.key !== key) { s1.key = key; s1.mode = 'out'; s1.end = Math.hypot(ends[0].x - P.x, ends[0].z - P.z) < Math.hypot(ends[1].x - P.x, ends[1].z - P.z) ? 0 : 1; }
    const q = e.pos, d = Math.hypot(q.x - P.x, q.z - P.z), t = d / 900;
    if (s1.mode === 'out') { const w = ends[s1.end], dw = Math.hypot(w.x - P.x, w.z - P.z), a = toward({ x: w.x, y: w.y + high, z: w.z }); inp.brake = dw < 1100 ? 1 : 0; inp.boost = dw > 2600 && Math.abs(a.ex) < 0.4 ? 1 : 0; if (dw < 480) s1.mode = 'in'; hills(120); return; }
    const a = toward({ x: q.x + (e.vel?.x ?? 0) * t, y: q.y + 1.2 + (d > 950 ? (d - 950) * fall : 0) + level, z: q.z + (e.vel?.z ?? 0) * t }); inp.brake = f.speed > 165 && Math.abs(a.ex) < 0.6 ? 1 : 0; inp.gun = d < gun && Math.hypot(a.ex, a.ey) < aim; const ahead = (q.x - P.x) * f.forward.x + (q.z - P.z) * f.forward.z;
    if (d < close || d < 900 && ahead < 0) { s1.mode = 'out'; s1.end ^= 1; } hills(24, Math.max(0, d - 200));
  }
  by.stepsPass = pass; const lake = (n, y) => { const D = damOf(n); return [spot(n, 0, -(skill().stick < 0.7 ? 2200 : 1900), D.crest + y), spot(n, 0, 1900, D.crest + y)]; };
  // Three Steps
  by['three-steps'] = how => {
    const J = M().job; if (!J) return; const n = J.phase; if (n < 0) { hills(); return; }
    if (n > 2) { const e = near(J.big.filter(e => e.alive && !J.leaving.has(e)), P) ?? near(jets(), P); if (e) { dog(e); hills(120); } else hills(); return; }
    const D = damOf(J.n ?? 1), W = J.wasp, B = J.boat;
    if (n === 2 && W && !W.dead && how !== 'boxes') { pass('wasp', W.e, [spot(3, -420, 760, D.crest + 60), spot(3, 420, 760, D.crest + 60)], { high: 40, fall: 0.03, aim: 0.04, close: 170 }); return; }
    if (n === 1 && B && !B.r.dead && B.seen && how !== 'boxes') { pass('boat', B.r.e, [spot(2, 0, 700, 1240 + 90), { x: 9060 + MID, y: 1330, z: 1500 + MID }], { high: 220, fall: 0.24, aim: 0.04 }); return; }
    const X = J.next; if (!X) { hills(); return; } pass(`box${J.n}`, X.r.e, lake(J.n, 20), {}); void G; void near;
  };
  // The Flood: low over the three quarters with the burner lit; at the weights from below the walls, with missiles; ahead of the lorries down the gorge
  by['the-flood'] = how => {
    const J = M().job; if (!J) return; const n = J.phase, W = (x, z, y) => ({ x: x + MID, y, z: z + MID }); if (n < 0) { hills(60); return; }
    if (n === 0) {      // (up the valley from the south, low over the houses, up over the wall, round above the lake and back)
      const H = [[8790, -300], [9010, -120], [8850, 60]], i = J.awake.findIndex(a => !a), z = P.z - MID; if (i < 0 || J.gone) { toward(W(8960, 1900, 1640)); inp.boost = 1; hills(110); return; } if (s1.mode !== 'low' && z > 1500) s1.mode = 'low'; else if (z < -520) s1.mode = 'back';
      if (s1.mode === 'low') { const h = H[i], d = Math.hypot(h[0] + MID - P.x, h[1] - z), a = toward({ x: h[0] + MID, y: 1290 + 100 + Math.max(0, d - 500) * 0.12, z: h[1] + MID }); inp.boost = Math.abs(a.ex) < 0.25 ? 1 : 0; if (d < 1800 && a.d > 100 && f.forward.z > 0) s1.mode = 'back'; return; }
      const a = toward(W(9020, 2100, 1760)); inp.boost = 0; inp.brake = a.d < 900 ? 1 : 0; hills(120); return;
    }
    if (n === 1 || n === 2) {
      const dam = n === 1 ? 2 : 1, D = damOf(dam), L = J.weights.filter(r => !r.dead).map(r => r.e), low = spot(dam, 0, 1750, D.crest + 190), beyond = (P.z - MID - D.z) * D.c - (P.x - MID - D.x) * D.s; if (s1.dam !== n) { s1.dam = n; s1.mode = 'down'; }
      if (s1.mode === 'down') { const a = toward(low); inp.boost = a.d > 2000 && Math.abs(a.ex) < 0.4 ? 1 : 0; if (beyond > 1150) s1.mode = 'at'; hills(110); return; }
      const e = near(L, P); if (!e) { const q = J.water?.at(Math.min(J.water.L.long, J.water.s + 2600), {}), a = q ? toward(W(q.x, q.z, q.y + 420)) : null; void a; hills(140); return; } if (beyond < 260) { s1.mode = 'down'; hills(110); return; }
      T.pick(e); const a = toward({ x: e.pos.x, y: e.pos.y, z: e.pos.z }), d = a.d; inp.gun = how !== 'missiles' && d < 950 && Math.hypot(a.ex, a.ey) < 0.035; T.ctx.combat.locked && T.fire(); inp.brake = d < 1500 ? 1 : 0; hills(60, Math.max(0, d - 200)); return;
    }
    const b = J.bars.find(b => !b.open); if (b) { const c = b.cars.find(c => !c.dead && c.e.alive); if (c) { T.strafe(c.e, { close: 300, back: 1700 }); return; } } const w = near(J.helis.filter(e => e.alive), P); if (w) { T.pick(w); const a = toward({ x: w.pos.x, y: w.pos.y + 30, z: w.pos.z }), d = a.d; inp.gun = d < 900 && Math.hypot(a.ex, a.ey) < 0.035; T.ctx.combat.locked && T.fire(); inp.brake = d < 1400 ? 1 : 0; hills(80, Math.max(0, d - 200)); return; } const l = J.lorries.find(r => !r.dead && !r.safe) ?? J.lorries[0]; if (l) toward({ x: l.e.pos.x, y: l.e.pos.y + 500, z: l.e.pos.z }); hills(200);
  };
  // a thumb on glass: a third of a second late, never quite steady, and it lets go of the trigger late as well
  for (const id of ['three-steps', 'the-flood']) { const fly = by[id]; by[id] = how => { fly(how === 'thumb' ? null : how); if (how !== 'thumb') return; const h = s1.hand ??= { x: 0, y: 0, q: [], t: 0, wx: 0, wy: 0 }; h.t++; if (h.t % 24 === 0) { h.wx = (Math.random() - 0.5) * 0.34; h.wy = (Math.random() - 0.5) * 0.26; } h.q.push([inp.x + h.wx, inp.y + h.wy, inp.gun]); const [x, y, g] = h.q.length > 18 ? h.q.shift() : h.q[0]; h.x += (x - h.x) * 0.2; h.y += (y - h.y) * 0.2; inp.x = Math.max(-1, Math.min(1, h.x)); inp.y = Math.max(-1, Math.min(1, h.y)); inp.gun = g; }; }
  return by;
}
