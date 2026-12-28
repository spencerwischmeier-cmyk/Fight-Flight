// The stand-in pilots of the third act (tools/sandstest.node.mjs, tools/missionranks.node.mjs). of(mission, how) gives the pilot for one; ctx as in tools/missionpilots.mjs.
import { wrap } from '../src/mission-logic.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export function sandPilots(ctx) {
  const { game, combat: c, flight: f, inp, toward, fire, flares, skill } = ctx, s0 = { out: false, side: 1, t: 0 };
  const calm = () => { inp.x = inp.y = inp.boost = inp.brake = 0; inp.gun = false; };
  const pick = e => { if (e && c.target !== e) { c.target = e; c.lock = 0; c.locked = false; c.picked = true; } };
  const near = (list, at, r = 1e9) => { let b = null, bd = r; for (const e of list) if (e && e.alive !== false) { const p = e.pos ?? e, d = Math.hypot(p.x - at.x, p.z - at.z); if (d < bd) { bd = d; b = e; } } return b; };
  const G = (x, z) => Math.max(0, c.ground?.(x, z) ?? 0);
  // whatever else he wants, he does not fly into the ground (room: metres over it)
  const hills = (room = 160, far = 9e9) => { let top = 0; const h = Math.hypot(f.forward.x, f.forward.z) || 1; for (const t of [0, 0.8, 1.6, 2.6, 3.8]) if (f.speed * t < far) top = Math.max(top, G(f.pos.x + f.forward.x / h * f.speed * t, f.pos.z + f.forward.z / h * f.speed * t)); if (f.pos.y + f.forward.y * f.speed * 2.2 < top + room) { toward({ x: f.pos.x + f.forward.x * 700, y: f.pos.y + 900, z: f.pos.z + f.forward.z * 700 }); inp.brake = 0; inp.boost = f.speed < 230 ? 1 : 0; inp.gun = false; } };
  const dog = (e, hold = false) => { pick(e); const a = toward(e.pos); if (a.d < 900 && Math.abs(a.ex) > 0.6) inp.brake = 1; if (a.d > 2400 && Math.abs(a.ex) < 0.5) inp.boost = 1; inp.gun = a.d < 900 && Math.hypot(a.ex, a.ey) < 0.05; if (c.locked && !hold) fire(); return a; };
  const go = (p, y) => { const a = toward({ x: f.pos.x + wrap(p.x - f.pos.x), y: Math.max(y, G(p.x, p.z) + 200), z: f.pos.z + wrap(p.z - f.pos.z) }); inp.boost = Math.abs(a.ex) < 0.3 ? 1 : 0; return a; };
  // a run at something on the ground: in on it from above, a missile on a lock (or the gun alone), away over it and round again
  function strafe(e, { gunOnly = false, close = 520 } = {}) {
    pick(e); const s = skill().stick, d = Math.hypot(e.pos.x - f.pos.x, e.pos.z - f.pos.z); if (d < close / s) s0.out = true; else if (d > 2600 / s) s0.out = false;
    if (s0.out) { go({ x: f.pos.x + f.forward.x * 3000, z: f.pos.z + f.forward.z * 3000 }, e.pos.y + 700); hills(); return; }
    const a = toward({ x: e.pos.x + (e.vel?.x ?? 0) * 0.5, y: d > 1500 ? e.pos.y + Math.min(900, d * 0.28) : e.pos.y + 4, z: e.pos.z + (e.vel?.z ?? 0) * 0.5 }); inp.boost = d > 3500 && Math.abs(a.ex) < 0.4 ? 1 : 0; if (d < 1600 && Math.abs(a.ex) < 0.2) inp.brake = f.speed > 230 ? 1 : 0;
    inp.gun = d < 1050 && Math.hypot(a.ex, a.ey) < 0.05; if (c.locked && !gunOnly) fire(); hills(40, d - 150);
  }
  const jets = () => c.enemies.filter(e => e.alive && !e.ship && !e.site && e.mood !== 'home' && !e.ghost);
  const M = () => game.missions, P = f.pos;
  const home = ph => { const k = M().marks[0]; go(k ?? { x: M().goal.x + ph.to.x, z: M().goal.z + ph.to.z }, 900); hills(); };
  // first whoever is near, then what stands on the ground, then the rest
  const plain = (first = 3200) => { const T = M().targets.filter(e => e.alive), e = near(jets(), P, T.length ? first : 1e9), r = T.find(x => x.kind === 'radar') ?? near(T, P); if (e) { dog(e); hills(); } else if (r) strafe(r); else { go(M().goal, 1500); hills(); } };
  const by = {
    landfall: () => plain(),
    ninewells: how => {
      const J = M().job, run = M().run;
      if (run.phase === 1) { const r = near(J.crews.filter(r => !r.dead && !r.done).map(r => r.e), P); if (r) { const w = J.wells.some(w => !w.burns && Math.hypot(w.pos.x - r.pos.x, w.pos.z - r.pos.z) < 130); strafe(r, { gunOnly: w && how !== 'careless', close: 300 }); } else { go({ x: M().goal.x, z: M().goal.z }, 700); hills(); } }
      else plain(run.phase === 2 ? 1e9 : 2600);
    },
  };
  return { near, reset() { Object.assign(s0, { out: false, side: 1, t: 0 }); }, of: (m, how = null) => () => { calm(); const run = M().run, ph = run.mission.phases[Math.max(0, run.phase)]; if (ph.to && ph.objective.type === 'reach' && !run.mission.low) home(ph); else (by[m.id] ?? by.landfall)(how); flares(); }, tools: { calm, pick, near, G, hills, dog, go, strafe, jets, home, plain, s0, clamp }, by };
}
