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
  const hills = (room = 160, far = 9e9) => { let top = 0; const h = Math.hypot(f.forward.x, f.forward.z) || 1; for (const t of [0, 0.7, 1.4, 2.2, 3.1, 4.2, 5.4]) if (f.speed * t < far) top = Math.max(top, G(f.pos.x + f.forward.x / h * f.speed * t, f.pos.z + f.forward.z / h * f.speed * t)); if (f.pos.y + f.forward.y * f.speed * 2.2 < top + room) { toward({ x: f.pos.x + f.forward.x * 700, y: f.pos.y + 900, z: f.pos.z + f.forward.z * 700 }); inp.brake = 0; inp.boost = f.speed < 230 ? 1 : 0; inp.gun = false; } };
  const dog = (e, hold = false) => { pick(e); const a = toward(e.pos); if (a.d < 900 && Math.abs(a.ex) > 0.6) inp.brake = 1; if (a.d > 2400 && Math.abs(a.ex) < 0.5) inp.boost = 1; inp.gun = a.d < 900 && Math.hypot(a.ex, a.ey) < 0.05; if (c.locked && !hold) fire(); return a; };
  const go = (p, y) => { const a = toward({ x: f.pos.x + wrap(p.x - f.pos.x), y: Math.max(y, G(p.x, p.z) + 200), z: f.pos.z + wrap(p.z - f.pos.z) }); inp.boost = Math.abs(a.ex) < 0.3 ? 1 : 0; return a; };
  // a run at something on the ground: in on it from above, a missile on a lock (or the gun alone), away over it and round again
  function strafe(e, { gunOnly = false, close = 520, back = 2600 } = {}) {          // (back: turned round again so far off; a boss is locked from 2,600 m at most, so from her he does not go so far)
    pick(e); const s = skill().stick, d = Math.hypot(e.pos.x - f.pos.x, e.pos.z - f.pos.z); if (d < close / s) s0.out = true; else if (d > back / s) s0.out = false;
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
  // Dust Devil: to where they were last heard, low; out over the top when the engine is choking; at whatever has lamps
  by['dust-devil'] = how => {
    const J = M().job, run = M().run; if (run.phase === 3) { plain(1e9); return; } if (J.grit > (how === 'greedy' ? 2 : 0.75)) s0.air = true; else if (J.grit < 0.15) s0.air = false;
    const r = near(J.cars.filter(r => r.seen && !r.dead && r.kind !== 'guncar').map(r => r.e), P) ?? near(J.cars.filter(r => r.seen && !r.dead).map(r => r.e), P), a = J.has0 ? J.heardAt : J.mid;
    if (s0.air) { go({ x: P.x + f.forward.x * 3000, z: P.z + f.forward.z * 3000 }, G(P.x, P.z) + 1900); hills(); } else if (r) { strafe(r, { close: 260 }); s0.out = s0.out && r.pos.distanceTo(P) < 900; }
    else { const d = Math.hypot(a.x - P.x, a.z - P.z); if (d < 500) s0.t = 5; if ((s0.t -= 1 / 60) > 0) go({ x: P.x + f.forward.x * 2500, z: P.z + f.forward.z * 2500 }, G(P.x, P.z) + 280); else go(a, G(P.x, P.z) + 280); inp.boost = 0; hills(130); }
  };
  // The Red Stair: along the marks between the walls; the ridge; and away
  by['red-stair'] = how => {
    const run = M().run, J = M().job, k = M().marks[0];
    if (run.phase === 0) {
      const s = J.mine0 ?? 0, q = J._at(s + 330 + 0.5 * f.speed, [0, 0]), p = J.here(q[0], q[1]); let top = 0; for (const u of [0, 200, 420, 640]) { const z = J._at(s + u, [0, 0]), h = J.here(z[0], z[1]); top = Math.max(top, G(h.x, h.z)); }
      const a = toward({ x: p.x, y: how === 'high' ? 900 : top + 120, z: p.z }); if (s < 1) { const m0 = J._at(0, [0, 0]), h = J.here(m0[0], m0[1]); if (Math.hypot(h.x - P.x, h.z - P.z) > 900) toward({ x: h.x, y: G(P.x, P.z) + 160, z: h.z }); } inp.brake = Math.abs(a.ex) > 0.25 || f.speed > 262 ? 1 : 0; const e = near(jets(), P, 2000); if (e) { pick(e); if (c.locked) fire(); inp.gun = true; }
    } else if (run.phase === 1) { const e = near(M().targets.filter(x => x.alive && x.kind === 'radar'), k ?? P, 1500); if (e) strafe(e); else { go(k ?? P, 900); hills(); } }
    else if (k) { go(k, 700); hills(); }
  };
  // Salt and Glass: whichever of them pulls dust; 'fool': the nearest box, whatever it is
  by['salt-and-glass'] = how => { const J = M().job, e = how === 'fool' ? near(c.enemies.filter(e => e.alive && !e.site && !e.ship), P) : near(J.real, P); if (e) dog(e); else go(M().goal, 1200); hills(120); };
  // Caravan: whatever is nearest the lorries: dust first, then wheels and rotors, then wings
  by.caravan = how => {
    const J = M().job, L = J.left[0]?.e.pos; if (!L) return; const cars = J.cars.filter(r => !r.dead).map(r => r.e), H = J.helis.map(h => h.e).filter(e => e.alive), all = jets(), hunt = near([...cars, ...H], L, 3500), w = how === 'blind' ? null : J.signs[0];
    if (hunt) { if (H.includes(hunt)) { dog(hunt); hills(60); } else strafe(hunt, { close: 280 }); } else if (w) { const p = J.here(w.gx, w.gz); const a = go(p, G(p.x, p.z) + 420); if (a.d < 1500) inp.boost = 0; hills(); } else { const e = near(all, L, 9000) ?? near(all, P); if (e) { dog(e); hills(); } else { const t = J.t * 0.12; go({ x: L.x + Math.cos(t) * 1500, z: L.z + Math.sin(t) * 1500 }, G(L.x, L.z) + 600); hills(); } }
  };
  // The Organ: across the ring at where the courier will be; then whoever is nearest Tamarisk
  by['the-organ'] = how => {
    const J = M().job, run = M().run, e = J.e; if (run.phase === 0 && e?.alive && !J.leaves) { pick(e); const d = e.pos.distanceTo(P), t = Math.min(4, d / 420), a = toward({ x: e.pos.x + (d > 900 ? e.vel.x * t : 0), y: Math.max(e.pos.y + 25, G(e.pos.x, e.pos.z) + 90), z: e.pos.z + (d > 900 ? e.vel.z * t : 0) }); inp.boost = d > 2000 && Math.abs(a.ex) < 0.4 ? 1 : 0; if (d < 1100 && (Math.abs(a.ex) > 0.5 || f.speed > e.speed + 30)) inp.brake = 1; inp.gun = d < 950 && Math.hypot(a.ex, a.ey) < 0.06; if (c.locked) fire(); hills(70, d - 200); return; }
    if (run.phase === 1) { const L = J.friends.list[0]; const x = L && (near(J.came.filter(e => e.alive), L.pos, 9000) ?? near(jets(), P)); if (x && how !== 'lazy') { dog(x); hills(); } else { go(L?.pos ?? M().goal, 900); if (L && P.distanceTo(L.pos) < 2500) { inp.boost = 0; inp.x = 0.5; } hills(); } return; }
    const x = near(jets(), P); if (x) { dog(x); hills(); } else { go(M().goal, 1200); hills(); }
  };
  // Tamar by Night: whatever hangs in the light and is nearest the town; or else whoever is nearest the town
  by['tamar-by-night'] = () => { const J = M().job, T = J.here(0, 0), all = jets(), lit = all.filter(e => J.lit(e.pos)), heavy = all.filter(e => e.kind === 'heavy'), e = near(lit.filter(e => e.kind === 'heavy'), T) ?? near(heavy, T, 9000) ?? near(lit, T, 9000) ?? near(all.filter(e => e.kind === 'heli'), T, 7000) ?? near(all, P); if (e) { dog(e); hills(e.kind === 'heli' ? 60 : 140); } else { go(T, 1100); if (Math.hypot(T.x - P.x, T.z - P.z) < 2500) { inp.boost = 0; inp.x = 0.5; } hills(); } };
  // Old Patience: the cranes, then two plates of one house and the engine in it, then the other, then the furnace; 'plates': the plates first, cranes or no
  by['old-patience'] = how => {
    const J = M().job, L = J.L, S = L?.slots, up = k => S.filter(e => e.alive && e.fort.kind === k), jet = near(jets(), P, 2200); if (!L?.up) { go({ x: P.x + f.forward.x * 3000, z: P.z + f.forward.z * 3000 }, 1500); hills(); return; }
    // (her great gun: across its line and away from it, as soon as he sees which way it looks; the slower he is the later he thinks of it)
    const b = L.blowing ?? (L.burnT > 0 ? L._blow : null); if (b && how !== 'proud' && (L.burnT > 0 || b.t > (1 - skill().stick) * 4 + 0.6)) { const x = -Math.sin(b.h), z = -Math.cos(b.h), dx = P.x - b.from.x, dz = P.z - b.from.z, side = dx * z - dz * x, s = side > 0 ? 1 : -1; if (Math.abs(side) < 420 && dx * x + dz * z > -200) { toward({ x: P.x + z * s * 900 + f.forward.x * 200, y: P.y + 60, z: P.z - x * s * 900 + f.forward.z * 200 }); inp.boost = 1; hills(120); return; } }
    if (jet) { dog(jet); hills(); return; } const house = L.lostE.has(12) ? 1 : 0, plate = up('plate').filter(e => e.fort.house === house), side = e => (P.x - L.pos.x) * Math.cos(L.heading) - (P.z - L.pos.z) * Math.sin(L.heading) > 0 === e.fort.side > 0;
    const e = (L.phase === 'open' ? (S[14].alive ? S[14] : { pos: S[14].pos, vel: L.vel, wait: true }) : null) ?? (how !== 'plates' ? near(up('crane'), P) : null) ?? (L.step === 0 ? near(up('turret'), P) : null) ?? near(up('engine'), P) ?? near(plate.filter(side), P) ?? near(plate, P) ?? near(up('turret'), P);
    if (e?.wait) { s0.out = false; const a = Math.atan2(P.z - L.pos.z, P.x - L.pos.x) + 0.3; go({ x: L.pos.x + Math.cos(a) * 2600, z: L.pos.z + Math.sin(a) * 2600 }, L.pos.y + 620); inp.boost = 0; hills(); } else if (e) strafe(e, { close: 620, back: 1900 }); else { go(L.pos, 900); hills(); }
  };
  // The Quartermaster: the guns; whoever is not on his way home; the guards nearest him, and no gun while his aircraft is near the line
  by['the-quartermaster'] = how => {
    const J = M().job, run = M().run; if (run.phase <= 0) { plain(2500); return; } const B = J.book, all = jets().filter(e => e !== B), e = run.phase === 2 && how !== 'books' ? near(J.guards.filter(e => e.alive), P) : how === 'books' && B?.alive ? B : near(all, P);
    if (e) { dog(e); if (B?.alive && e !== B) { const d = B.pos.distanceTo(P), dx = B.pos.x - P.x, dy = B.pos.y - P.y, dz = B.pos.z - P.z; if ((dx * f.forward.x + dy * f.forward.y + dz * f.forward.z) / d > 0.985) inp.gun = false; } hills(); } else { go(B?.alive ? B.pos : { x: M().goal.x, z: M().goal.z - 3800 }, 1000); hills(); }
  };
  return { near, reset() { Object.assign(s0, { out: false, side: 1, t: 0, air: false }); }, of: (m, how = null) => () => { calm(); const run = M().run, ph = run.mission.phases[Math.max(0, run.phase)]; if (ph.to && ph.objective.type === 'reach' && !run.mission.low) home(ph); else (by[m.id] ?? by.landfall)(how); flares(); }, tools: { calm, pick, near, G, hills, dog, go, strafe, jets, home, plain, s0, clamp }, by };
}
