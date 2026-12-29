// The stand-in pilots of the two sea missions among the extras (Heavy Weather, Long Arms), for tools/missionextratest.node.mjs and
// tools/missionranks.node.mjs. ctx: { game, combat, flight, inp, toward(p), fire(), flares(), skill() -> { stick } }.
import { wrap } from '../src/mission-logic.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export function seaPilots(ctx) {
  const { game, combat: c, flight: f, inp, toward, fire, flares, skill } = ctx;
  let out = false, aim = null, sink = false;
  const reset = () => { out = sink = false; aim = null; };
  const calm = () => { inp.x = inp.y = inp.boost = inp.brake = 0; inp.gun = false; };
  const pick = e => { aim = e; if (c.target !== e) { c.target = e; c.lock = 0; c.locked = false; c.picked = true; } };
  const jetNear = r => { let j = null; for (const e of c.enemies) if (e.alive && !e.site && !e.ship && !e.fort && e.kind !== 'winged' && (!j || e.pos.distanceTo(f.pos) < j.pos.distanceTo(f.pos))) j = e; return j && j.pos.distanceTo(f.pos) < r ? j : null; };
  // over the water nothing matters more than staying out of it
  const water = () => { if (f.pos.y + f.forward.y * f.speed * 2.6 < 200) { toward({ x: f.pos.x + f.forward.x * 900, y: f.pos.y + 700, z: f.pos.z + f.forward.z * 900 }); inp.boost = 0; } };
  // a run at something on the water: in on it, missiles on a lock, the gun close in, away flat and round again
  function run(at, big) {
    const d3 = at.pos.distanceTo(f.pos), a = toward({ x: at.pos.x, y: at.pos.y, z: at.pos.z }), s = skill().stick;
    // (too high, or in the cloud, there is nothing to lock: down under it first, going away if she is right below)
    if (f.pos.y > 1300) sink = true; else if (f.pos.y < 850) sink = false;
    if (sink) {
      const flat = Math.hypot(at.pos.x - f.pos.x, at.pos.z - f.pos.z), h = flat > 3000 ? Math.atan2(-(at.pos.x - f.pos.x), -(at.pos.z - f.pos.z)) : Math.atan2(-f.forward.x, -f.forward.z);
      toward({ x: f.pos.x - Math.sin(h) * 1500, y: f.pos.y - 900, z: f.pos.z - Math.cos(h) * 1500 }); out = false; if (c.locked) fire(); return;
    }
    if (d3 < 480 / s ** 2) out = true; else if (d3 > 2500 / s) out = false;
    inp.gun = !out && d3 < 1000 && Math.hypot(a.ex, a.ey) < 0.05;
    const go = Math.atan2(-(at.pos.x - f.pos.x), -(at.pos.z - f.pos.z)) + (out ? Math.PI : 0), hd = Math.atan2(-f.forward.x, -f.forward.z), turn = Math.atan2(Math.sin(go - hd), Math.cos(go - hd));
    if (out || Math.abs(turn) > 0.6) { const b = hd + clamp(turn, -0.8, 0.8); toward({ x: f.pos.x - Math.sin(b) * 1500, y: 620, z: f.pos.z - Math.cos(b) * 1500 }); }
    inp.boost = d3 > 2400 ? 1 : 0;
    if (c.locked && !out) fire();
    if (big && Math.hypot(big.pos.x - f.pos.x, big.pos.z - f.pos.z) < 230 / s && !out) { out = true; inp.y = 1; }
  }
  const dog = e => { const a = toward(e.pos); out = false; if (a.d < 900 && Math.abs(a.ex) > 0.6) inp.brake = 1; if (a.d > 2400 && Math.abs(a.ex) < 0.5) inp.boost = 1; inp.gun = a.d < 900 && Math.hypot(a.ex, a.ey) < 0.05; if (c.locked) fire(); };
  const home = (p, y) => { const a = toward({ x: f.pos.x + wrap(p.x - f.pos.x), y, z: f.pos.z + wrap(p.z - f.pos.z) }); inp.boost = Math.abs(a.ex) < 0.3 ? 1 : 0; };

  // Heavy Weather. first: the kinds of part he goes for, in order; high: the height he comes in at (over the cloud, or not)
  const raider = (first = ['radar', 'turret', 'launcher', 'engine'], high = 2300, haste = false) => () => {
    calm();
    const run0 = game.missions.run, ph = run0.mission.phases[Math.max(0, run0.phase)], F = c.cruiser, G = game.missions.goal, type = ph.objective.type;
    // (whoever goes for the radar first goes for it: only a fighter right on him turns him away while it stands)
    const jet = jetNear(type === 'close' ? 6000 : type === 'strip' && first[0] === 'radar' && F.count('radar') > 0 ? 1500 : 4500);
    if (jet && type !== 'reach' && !(haste && type === 'close')) { pick(jet); dog(jet); }
    else if (type === 'close' && F.up) { const a = toward({ x: F.pos.x, y: high, z: F.pos.z }); if (haste) inp.boost = Math.abs(a.ex) < 0.4 ? 1 : 0; else if (run0.st?.time < 34 && a.d < 11500) inp.brake = 1; }
    else if (F.up) {
      if (!aim?.alive || !aim.fort) { let b = null; for (const k of type === 'core' ? ['core'] : first) { b = F.parts.filter(e => e.fort.kind === k).sort((p, q) => p.pos.distanceTo(f.pos) - q.pos.distanceTo(f.pos))[0]; if (b) break; } pick(b ?? F.parts[0]); }
      else pick(aim);
      run(aim, F);
    } else { reset(); home(ph.to ? { x: G.x + ph.to.x, z: G.z + ph.to.z } : { x: f.pos.x + (f.pos.x - F.pos.x), z: f.pos.z + (f.pos.z - F.pos.z) }, 1300); }
    water(); flares();
  };
  // Long Arms: her missiles first (or what stands in for them), the one nearest the town before the rest; then the boat, while she is up
  const catcher = () => () => {
    calm();
    const M = game.missions, B = M.boat, ph = M.run.mission.phases[Math.max(0, M.run.phase)], G = M.goal;
    let w = null, wd = 1e9;
    for (const e of c.enemies) if (e.alive && B?.owns(e)) { const d = Math.hypot(wrap(e.pos.x - G.x), wrap(e.pos.z - G.z)); if (d < wd) { wd = d; w = e; } }
    const jet = jetNear(3500), parts = B?.targets?.() ?? [];
    if (w) { pick(w); dog(w); }
    else if (jet && !ph.to) { pick(jet); dog(jet); }
    else if (parts.length && !ph.to) { if (!parts.includes(aim) || !aim.alive) pick(parts.sort((p, q) => p.pos.distanceTo(f.pos) - q.pos.distanceTo(f.pos))[0]); else pick(aim); run(aim); }
    else { reset(); const to = ph.to ?? { x: wrap((B?.at.x ?? G.x) - G.x), z: wrap((B?.at.z ?? G.z) - G.z) }, d = Math.hypot(wrap(G.x + to.x - f.pos.x), wrap(G.z + to.z - f.pos.z)); home({ x: G.x + to.x, z: G.z + to.z }, 900); if (!ph.to && d < 3000) { inp.boost = 0; inp.x = 0.4; } }
    water(); flares();
  };
  // Hard Frost: along the marks low over the water, shooting what comes in front of him; the domes; the pair; and home high over the ice.
  const G = (x, z) => Math.max(0, c.ground?.(x, z) ?? 0);
  const hills = (room = 260, far = 9e9) => {          // (whatever else he wants, he does not fly into a mountain)
    let top = 0; const s = f.speed, h = Math.hypot(f.forward.x, f.forward.z) || 1; for (const t of [0.7, 1.5, 2.5, 3.6, 4.8]) if (s * t < far) top = Math.max(top, G(f.pos.x + f.forward.x / h * s * t, f.pos.z + f.forward.z / h * s * t));
    if (f.pos.y + f.forward.y * s * 2.4 < top + room) { toward({ x: f.pos.x + f.forward.x * 700, y: f.pos.y + 900, z: f.pos.z + f.forward.z * 700 }); inp.boost = f.speed < 230 ? 1 : 0; inp.brake = 0; }
  };
  const frost = (high = 95) => () => {
    calm();
    const M = game.missions, run0 = M.run, ph = run0.mission.phases[Math.max(0, run0.phase)], O = M.goal, type = ph.objective.type, mk = M.marks[0];
    if (run0.phase === 0) {
      const to = mk ? { x: f.pos.x + wrap(mk.x - f.pos.x), z: f.pos.z + wrap(mk.z - f.pos.z) } : { x: O.x + ph.to.x, z: O.z + ph.to.z };
      const e = jetNear(2600); let d = null;
      if (e) { pick(e); const q = e.pos.clone().sub(f.pos), ahead = q.dot(f.forward) / q.length(); if (ahead > 0.93) d = q.length(); }
      const a = toward({ x: to.x, y: high, z: to.z });
      if (d) { const b = toward(e.pos); inp.gun = d < 900 && Math.hypot(b.ex, b.ey) < 0.05; if (e.pos.y < 60 && d < 700) toward({ x: to.x, y: high, z: to.z }); if (c.locked) fire(); }
      else inp.boost = Math.abs(a.ex) < 0.25 && high < 150 ? 0.4 : 0;
      if (f.pos.y + f.forward.y * f.speed * 1.4 < 55) toward({ x: to.x, y: f.pos.y + 260, z: to.z });
    } else if (type === 'targets') {
      const dome = M.targets.filter(e => e.alive && (e.kind === 'dome' || e.kind === 'radar')).sort((p, q) => p.pos.distanceTo(f.pos) - q.pos.distanceTo(f.pos))[0];
      let far = 9e9;
      if (dome) {
        if (!aim?.alive || (aim.kind !== 'dome' && aim.kind !== 'radar')) pick(dome); else pick(aim);
        const d = Math.hypot(aim.pos.x - f.pos.x, aim.pos.z - f.pos.z), s = skill().stick;
        if (d < 620 / s) out = true; else if (d > 1800) out = false;
        // (away over the water he came by, up the Sound or down it, whichever is nearer his nose)
        if (out) { const go = [{ x: O.x - 1462, z: O.z + 2140 }, { x: O.x + 2103, z: O.z - 932 }].sort((p, q) => Math.abs(Math.atan2((p.x - f.pos.x) * f.right.x + (p.z - f.pos.z) * f.right.z, (p.x - f.pos.x) * f.forward.x + (p.z - f.pos.z) * f.forward.z)) - Math.abs(Math.atan2((q.x - f.pos.x) * f.right.x + (q.z - f.pos.z) * f.right.z, (q.x - f.pos.x) * f.forward.x + (q.z - f.pos.z) * f.forward.z)))[0]; toward({ x: go.x, y: 420, z: go.z }); }
        else { far = d - 200; const a = f.pos.y < Math.min(850, d * 0.38) ? toward({ x: aim.pos.x, y: Math.min(900, d * 0.5) + 200, z: aim.pos.z }) : toward(aim.pos);      // (down on them from above: there are hills on three sides)
          inp.gun = d < 1000 && Math.hypot(a.ex, a.ey) < 0.05; if (c.locked) fire(); }
      }
      hills(out ? 200 : 40, far);
    } else if (type === 'pair') {
      const e = M.pair.list.find(x => x.alive && x.pos.distanceTo(f.pos) < 2600) ?? M.pair.list.find(x => x.alive);
      if (e) { if (c.target !== e && c.now - (this0.t ?? -9) > 4) { this0.t = c.now; pick(e); } dog(c.target?.alive ? c.target : e); }
      else toward({ x: O.x + ph.to.x, y: 1500, z: O.z + ph.to.z });
      hills(350);
    } else { home(mk ?? { x: O.x + ph.to.x, z: O.z + ph.to.z }, 1700); hills(300); }
    flares();
  };
  const this0 = {};
  return { raider, catcher, frost, reset };
}

// The second act (tools/missionact2test.node.mjs, tools/missionranks.node.mjs). of(mission, how) gives the pilot for one:
//   Long Swell: null: straight for the tenders, taking on only what gets in his way; 'stay': whatever makes for the ship first, the tenders between flights
//   Following Sea: two kilometres behind, down on the water when he is told it is about to look; 'crowd': right behind it; 'proud': as he should, but he does not go down when it turns back; 'dawdle': too slow for it
//   Lights Out: the power house, the hulls, whoever is nearest Drover; no burner until the lamps are out ('bold': with it)
//   Small Light: by the beacon's own strength (he turns until it is loudest), then the helicopters, then whoever is nearest Drover; 'idle after': he finds the light and does nothing more
export function act2Pilots(ctx) {
  const { game, combat: c, flight: f, inp, toward, fire, flares, skill } = ctx;
  const calm = () => { inp.x = inp.y = inp.boost = inp.brake = 0; inp.gun = false; }, s0 = { out: false, best: 0, dir: 1, was: 0, wait: 0 };
  const pick = e => { if (e && c.target !== e) { c.target = e; c.lock = 0; c.locked = false; c.picked = true; } };
  const water = (floor = 200) => { if (f.pos.y + f.forward.y * f.speed * 2.6 < floor) { toward({ x: f.pos.x + f.forward.x * 900, y: f.pos.y + 700, z: f.pos.z + f.forward.z * 900 }); inp.boost = 0; } };
  const near = (list, at, r = 1e9) => { let b = null, bd = r; for (const e of list) if (e.alive) { const d = Math.hypot(e.pos.x - at.x, e.pos.z - at.z); if (d < bd) { bd = d; b = e; } } return b; };
  const dog = e => { pick(e); const a = toward(e.pos); if (a.d < 900 && Math.abs(a.ex) > 0.6) inp.brake = 1; if (a.d > 2400 && Math.abs(a.ex) < 0.5) inp.boost = 1; inp.gun = a.d < 900 && Math.hypot(a.ex, a.ey) < 0.05; if (c.locked) fire(); };
  const go = (p, y) => { const a = toward({ x: f.pos.x + wrap(p.x - f.pos.x), y, z: f.pos.z + wrap(p.z - f.pos.z) }); inp.boost = Math.abs(a.ex) < 0.3 ? 1 : 0; return a; };
  function ship(e, close = false) {          // a run at a ship: in on it, missiles, away flat, round again
    pick(e); const s = skill().stick, d = Math.hypot(e.pos.x - f.pos.x, e.pos.z - f.pos.z);
    if (d < (close ? 700 : 700 / s)) s0.out = true; else if (d > 3000 / s) s0.out = false;
    if (s0.out) go({ x: f.pos.x + f.forward.x * 3000, z: f.pos.z + f.forward.z * 3000 }, 1100); else { toward({ x: e.pos.x, y: Math.max(e.pos.y, Math.min(1100, d * 0.3)), z: e.pos.z }); inp.boost = d > 3500 ? 1 : 0; if (c.locked) fire(); }
  }
  const jets = () => c.enemies.filter(e => e.alive && !e.ship && !e.site && e.mood !== 'home');
  // (over whatever stands ahead of him: the mountains of Hoarfell)
  const hills = (over = 130) => {
    let top = 0; const h = Math.hypot(f.forward.x, f.forward.z) || 1; for (const t of [0, 0.8, 1.6, 2.6, 3.8]) top = Math.max(top, c.ground?.(f.pos.x + f.forward.x / h * f.speed * t, f.pos.z + f.forward.z / h * f.speed * t) ?? 0);
    if (top > 5 && f.pos.y + f.forward.y * f.speed * 2.4 < top + over) { toward({ x: f.pos.x + f.forward.x * 700, y: f.pos.y + 900, z: f.pos.z + f.forward.z * 700 }); inp.brake = 0; return true; } water(110); return false;
  };
  const dist = p => Math.hypot(p.x - f.pos.x, p.z - f.pos.z);
  // White Silence: from place to place, straight to any steam he can see from where he is; low over it, round, and at what stands there
  const silence = () => {
    calm(); const M = game.missions, run = M.run, J = M.job, ph = run.mission.phases[Math.max(0, run.phase)], up = jets().filter(e => !e.beatOf);
    if (ph.to) go(M.marks[0] ?? J.goal, 1500);
    else {
      const e = near(up, f.pos, run.phase === 1 ? 1e9 : 3500), q = J.posts?.find(x => x.e?.alive);
      if (e) dog(e); else if (run.phase === 1) go(J.goal, 1500); else if (q && !(skill().stick < 0.7 && f.pos.y > 1500)) ship(q.e, true);
      else {
        let best = null, bd = 1e9; for (const x of J.posts ?? []) if (!x.found) { const d = dist(x.at) - (x.real && dist(x.at) < 4000 ? 3000 : 0) - (x.shown ? 9000 : 0);          /* (and where Evensong says) */ if (d < bd) { bd = d; best = x; } }
        if (best) { const d = dist(best.at), a = toward({ x: best.at.x, y: best.at.y + (d < 1500 ? 170 : 420), z: best.at.z }); inp.boost = d > 4200 && Math.abs(a.ex) < 0.3 ? 1 : 0; if (d < 3000 && f.speed > 230) inp.brake = 1; if (s0.out ? d < 2200 / skill().stick : d < 1000 && Math.abs(a.ex) > 1) s0.out = true; else s0.out = false; if (s0.out) { toward({ x: f.pos.x + f.forward.x * 2000, y: best.at.y + 420, z: f.pos.z + f.forward.z * 2000 }); inp.brake = 0; } }
      }
    }
    hills(run.phase <= 0 ? 90 : 150); flares();
  };
  // Icebreaker: round to behind her, and in over the five ('front': straight at her)
  const breaker = how => () => {
    calm(); const M = game.missions, run = M.run, J = M.job, ph = run.mission.phases[Math.max(0, run.phase)], L = J.lead, e = near(jets(), f.pos, run.phase === 0 ? 2400 : 1e9);
    if (ph.to) go(M.marks[0] ?? J.goal, 900); else if (e) dog(e);
    else if (run.phase === 0 && L?.alive) { const s = (f.pos.x - L.pos.x) * L.fwd.x + (f.pos.z - L.pos.z) * L.fwd.z; if (how !== 'front' && s > -500 && !s0.out) { go({ x: L.pos.x - L.fwd.x * 3400 + L.fwd.z * 900, z: L.pos.z - L.fwd.z * 3400 - L.fwd.x * 900 }, 1000); } else ship(L); }
    else go({ x: J.goal.x - 4000, z: J.goal.z - 15800 }, 1400);
    water(); flares();
  };
  // Candle Bay: whoever is nearest to the boats, or to him; else round and round over the way they come
  const candle = () => {
    calm(); const M = game.missions, run = M.run, J = M.job, ph = run.mission.phases[Math.max(0, run.phase)], up = J.out ?? [], at = up.length ? up[up.length - 1].f.pos : J.goal;
    if (ph.to) go(M.marks[0] ?? J.goal, 1300); else { const e = near(J.hunters.list.map(h => h.e).filter(x => x.mood !== 'home'), at, 12000) ?? near(jets(), f.pos); if (e) dog(e); else { const a = go({ x: J.goal.x - 5200, z: J.goal.z + 3600 }, 800); if (a.d < 2500) { inp.boost = 0; inp.x = 0.5; } } }
    hills(110); flares();
  };
  // Under the Ice: along the marks, then at the slabs one by one, in along the water and away up over the glacier
  const ice = () => {
    calm(); const M = game.missions, run = M.run, J = M.job, ph = run.mission.phases[Math.max(0, run.phase)];
    if (run.phase <= 0) { const k = M.marks[0] ?? J.goal, a = toward({ x: k.x, y: 300, z: k.z }); inp.boost = Math.abs(a.ex) < 0.2 && f.speed < 300 ? 0.6 : 0; if (Math.abs(a.ex) > 0.5) inp.brake = 1; }
    else if (ph.to) go(M.marks[0] ?? J.goal, 1700);
    else if (run.phase === 1) {
      const s = J.slabs.find(x => !x.down && x.e), d = s ? dist(s.at) : 0; if (s) {
        pick(s.e); const south = f.pos.z - s.at.z; if (s0.out ? d < 2300 / skill().stick : (d < 620 / skill().stick || south < 250)) s0.out = true; else s0.out = false;
        if (s0.out) go(south < 900 ? { x: J.goal.x + 1100, z: J.goal.z - 3400 } : { x: J.goal.x - 500, z: J.goal.z + 1250 }, 900); else { toward({ x: s.at.x, y: 40 + Math.max(0, d - 900) * 0.28, z: s.at.z }); if (f.speed > 270) inp.brake = 1; if (c.locked) fire(); }
        if (s0.out && south < 250 && d > 1800) { go({ x: J.goal.x - 800, z: J.goal.z + 1500 }, 1100); }
      }
    } else { const e = near(jets(), f.pos); if (e) dog(e); else go(J.goal, 1700); }
    hills(s0.out || run.phase !== 1 ? 130 : 40 / skill().stick); flares();
  };
  // The Cornice: at the snow over the northernmost gun that still shoots, from the sea side; 'village': at the wrong one, with the gun
  const cornice = how => () => {
    calm(); const M = game.missions, run = M.run, J = M.job, ph = run.mission.phases[Math.max(0, run.phase)];
    if (ph.to) go(M.marks[0] ?? J.goal, 1300);
    else if (run.phase === 1) { const at = J.head?.f.pos ?? J.goal, e = near(J.hunters.list.map(h => h.e), at) ?? near(jets(), f.pos); if (e) dog(e); else { const a = go({ x: at.x - 1500, z: at.z }, 900); if (a.d < 2000) { inp.boost = 0; inp.x = 0.5; } } }
    else {
      const q = how === 'village' ? J.lips[3] : J.lips.find(x => !x.l.village && !x.down && x.e?.alive);
      if (q) { pick(q.e); const d = dist(q.top), west = q.top.x - f.pos.x; if (s0.out ? d < 3200 : d < 800) s0.out = true; else s0.out = false; if (s0.out) go(west > 0 && f.forward.x < 0 ? { x: q.top.x - 6000, z: q.top.z - 1500 } : { x: q.top.x - 4500, z: q.top.z - 4500 }, 1500); else { const a = toward({ x: q.top.x, y: q.top.y + 10 + Math.max(0, d - 1000) * 0.12, z: q.top.z }); inp.boost = d > 3500 ? 1 : 0; if (how === 'village') { if (d < 2500) c._hitEnemy(q.e, 1e4); }          /* (as somebody with rockets might) */ else if (c.locked) fire(); } }
      else { const e = near(jets(), f.pos); if (e) dog(e); else go({ x: J.goal.x - 5000, z: J.goal.z - 2000 }, 1300); }
    }
    hills(run.phase === 0 && !s0.out ? 70 : 140); flares();
  };
  const swell = how => () => {
    calm(); const M = game.missions, run = M.run, J = M.job, ph = run.mission.phases[Math.max(0, run.phase)];
    if (ph.to) { const D = J.deck.pos; go(D, 900); }
    else if (run.phase === 1) { const e = near(jets(), f.pos); if (e) dog(e); else go(J.deck.pos, 1300); }
    else {
      const T = J.tenders.filter(e => e.alive), J1 = jets(), close = how === 'stay' ? near(J1.filter(e => J.hunters.has(e)), J.deck.pos, 8500) ?? near(J1, f.pos, 2200) : near(J1, f.pos, T.length && run.time < 25 ? 4200 : 2200);
      if (close) dog(close); else if (T.length) ship(near(T, f.pos)); else go(J.deck.pos, 1300);
    }
    water(); flares();
  };
  const light = how => () => {
    calm(); const M = game.missions, run = M.run, J = M.job, ph = run.mission.phases[Math.max(0, run.phase)], P = c.player.pos;
    if (run.phase <= 0) {          // by ear: on while it grows, round when it falls (he does not know where the raft is, only how loud it is)
      const k = J.hear(), up = k > s0.was - 1e-5; s0.was = k; s0.best = Math.max(s0.best * 0.9995, k);
      if (!up && s0.wait <= 0) { s0.dir = -s0.dir; s0.wait = 1.2; } s0.wait -= 1 / 60;
      const bend = k > s0.best * 0.97 && up ? 0.12 : 0.55, h = Math.atan2(-f.forward.x, -f.forward.z) + s0.dir * bend;
      toward({ x: f.pos.x - Math.sin(h) * 1500, y: k > 0.72 ? 130 : 600, z: f.pos.z - Math.cos(h) * 1500 }); if (k > 0.7) inp.brake = f.speed > 260 ? 1 : 0;
      const e = near(jets(), f.pos, 2600); if (e) dog(e);
    } else if (how === 'idle after') { const a = J.t * 0.05; go({ x: J.raft.x + Math.cos(a) * 9000, z: J.raft.z + Math.sin(a) * 9000 }, 3500); c.player.invuln = 5; return; }
    else if (ph.to) go(M.marks[0] ?? { x: P.x, z: P.z }, 900);
    else {
      const D = J.drover?.alive ? J.drover.pos : J.raft, H = J.helis.filter(e => e.alive), all = jets(), hel = near(H, J.raft, 4500);
      const e = hel ?? near(all.filter(x => !H.includes(x)), D, 9000) ?? near(all, f.pos);
      if (e) dog(e); else { const a = go(D, 900); if (a.d < 2500) { inp.boost = 0; inp.x = 0.5; } }
    }
    water(run.phase === 0 ? 100 : 110); flares();
  };
  const follow = how => () => {
    calm(); const M = game.missions, run = M.run, J = M.job, ph = run.mission.phases[Math.max(0, run.phase)], k = J.courier;
    if (ph.to) go(M.marks[0] ?? J.goal, 1100);
    else if (run.phase === 4 || !k) { const e = near(jets(), f.pos); if (e) dog(e); else go(J.goal, 1300); }
    else {
      const r = J.range, wary = J.told || J.look > 0, want = how === 'crowd' ? 500 : how === 'dawdle' ? 9000 : skill().stick < 0.7 ? 2600 : 1900, h = Math.atan2(-(k.pos.x - f.pos.x), -(k.pos.z - f.pos.z));
      const y = J.back > 0 && J.back < 4 && how !== 'proud' ? 78 : wary && !how ? 115 : run.phase === 0 ? 700 : Math.max(330, Math.min(900, k.pos.y - 60));
      if (y === 78) toward({ x: f.pos.x - Math.sin(h) * 800, y: Math.max(y, f.pos.y - 330), z: f.pos.z - Math.cos(h) * 800 }); else toward({ x: f.pos.x - Math.sin(h) * 2500, y, z: f.pos.z - Math.cos(h) * 2500 });
      const v = r > want + 300 ? 1 : r < want - 300 ? -1 : 0; inp.boost = v > 0 ? 0.8 : 0; inp.brake = v < 0 || f.speed > 285 && r < want + 100 ? 1 : 0;
    }
    if (k && J.leg > 8 && run.phase <= 3) hills(140); else if (run.phase > 3) hills(130); else water(J.back > 0 && J.back < 4 ? 48 : J.told || J.look > 0 ? 70 : 110);
    flares();
  };
  const raid = how => () => {
    calm(); const M = game.missions, run = M.run, J = M.job, ph = run.mission.phases[Math.max(0, run.phase)], T = M.targets.filter(e => e.alive);
    if (ph.to) go(M.marks[0] ?? J.goal, 900);
    else if (run.phase <= 0) { const e = T.find(x => x.kind === 'fuel'); if (e) { ship(e, true); if (how !== 'bold') inp.boost = 0; if (how !== 'bold' && f.speed > 230 && e.pos.distanceTo(f.pos) < 3200) inp.brake = 1; } else { const k = M.marks[0] ?? J.goal; go(k, 700); inp.boost = 0; } }
    else if (run.phase === 1) { const e = near(jets(), f.pos, 3200) , h = near(J.hulls.filter(x => x.alive), f.pos); if (e) dog(e); else if (h) ship(h, true); }
    else { const D = J.drover?.alive ? J.drover.pos : J.mole, all = jets(), e = near(all, D, 9000) ?? near(all, f.pos); if (e) dog(e); else { const a = go(D, 900); if (a.d < 2500) { inp.boost = 0; inp.x = 0.5; } } }
    // (the cliffs: over whatever is ahead of him)
    let top = 0; const h = Math.hypot(f.forward.x, f.forward.z) || 1; for (const t of [0, 0.8, 1.6, 2.6, 3.8]) top = Math.max(top, c.ground?.(f.pos.x + f.forward.x / h * f.speed * t, f.pos.z + f.forward.z / h * f.speed * t) ?? 0);
    if (top > 5 && f.pos.y + f.forward.y * f.speed * 2.4 < top + 130) { toward({ x: f.pos.x + f.forward.x * 700, y: f.pos.y + 900, z: f.pos.z + f.forward.z * 700 }); inp.brake = 0; } else water(110);
    flares();
  };
  // Evensong: bombers, then whoever stays; who leaves is let go ('hard': he is not). Then the Long Night, part by part, as the Nightwharf is flown: in at it, past it, round again
  const last = how => () => {
    calm(); const M = game.missions, run = M.run, J = M.job, ph = run.mission.phases[Math.max(0, run.phase)], all = c.enemies.filter(e => e.alive && !e.ship && !e.site && (how === 'hard' || !J.leaving.has(e))), F = J.night?.state === 'up' ? J.night.F : null, kinds = ph.objective.kinds ?? ['core'];
    const part = F && F.slots.filter(e => e.alive && kinds.includes(e.fort.kind)).sort((a, b) => dist(a.pos) + 1500 * (a !== c.target) - dist(b.pos) - 1500 * (b !== c.target))[0], e = near(M.bombers, f.pos) ?? near(all, f.pos, part ? 2200 : 1e9);
    if (ph.to) go(M.marks[0] ?? M.goal, 1500); else if (e) dog(e);
    else if (part) { pick(part); const d = part.pos.distanceTo(f.pos), k = skill().stick; if (s0.out ? d < +(globalThis.process?.env.BACK ?? 1900) : d < 900 / k) s0.out = true; else s0.out = false; if (s0.out) { toward({ x: 2 * f.pos.x - part.pos.x + f.forward.x * 2500, y: part.pos.y - 300, z: 2 * f.pos.z - part.pos.z + f.forward.z * 2500 }); inp.boost = 1; } else { const a = toward(part.pos); inp.boost = d > 3000 ? 1 : 0; inp.gun = d < 1100 && Math.hypot(a.ex, a.ey) < 0.05; if (c.locked) fire(); } }
    else if (J.night?.state === 'falling') go({ x: 2 * f.pos.x - J.night.at.x, z: 2 * f.pos.z - J.night.at.z }, 2600);
    else go({ x: M.goal.x - 5000, z: M.goal.z + 4700 }, 2300);
    if (f.pos.y + f.forward.y * f.speed * 2.6 < (c.ground?.(f.pos.x + f.forward.x * 700, f.pos.z + f.forward.z * 700) ?? 0) + 300) { toward({ x: f.pos.x + f.forward.x * 900, y: f.pos.y + 800, z: f.pos.z + f.forward.z * 900 }); inp.boost = 0; }
    flares();
  };
  // a plain fight, for the first act's: whoever is after Drover, then whoever is nearest
  const plain = () => { calm(); const J = game.missions.job; if ((J?.state === 'come' || J?.state === 'beside') && J.e) { inp.x = Math.max(-0.3, Math.min(0.3, -f.bank * 0.01)); inp.y = Math.max(-1, Math.min(1, -f.forward.y * 3)); return; }          // (he holds his fire for a salute)
    if (J?.state === 'burns' && J.place) { go({ x: 2 * f.pos.x - J.place.x, z: 2 * f.pos.z - J.place.z }, f.pos.y + 600); return; }
    const M = game.missions, big = J?.state === 'up' && J.left < 50 && J.e?.alive ? J.e : null, low = big ?? near(M.cargo ?? [], f.pos) ?? M.targets?.find(x => x.alive && x.kind === 'radar') ?? near(M.targets ?? [], f.pos);          // (ships and what stands on the ground, once the sky near him is clear)
    const e = near(J?.state === 'in' ? J.hunters.list.map(h => h.e) : [], f.pos) ?? near(jets().filter(x => x !== J?.e), f.pos, low ? 4500 : 1e9), g = game.missions.goal; if (e) dog(e); else if (low) ship(low, true); else go(g ?? { x: 0, z: 0 }, 1500); water(300); flares(); };
  // White Water: at the nearest to the ship, from ahead if he can, low enough to lock it; past it and round again
  const white = () => {
    calm(); const M = game.missions, run = M.run, J = M.job, ph = run.mission.phases[Math.max(0, run.phase)], S = J._ship(), e = near(J.list.filter(s => !s.down && !s.out).map(s => s.e), S);
    if (ph.to) go(M.marks.at(-1) ?? S, 900); else if (!e) { const o = near(jets(), f.pos); if (o) dog(o); else go({ x: S.x - 0.63 * 5000, z: S.z + 0.777 * 5000 }, 500); }
    else {
      pick(e); const dx = e.pos.x - f.pos.x, dz = e.pos.z - f.pos.z, d = Math.hypot(dx, dz), t = Math.min(7, d / 700), astern = (dx * e.fwd.x + dz * e.fwd.z) > 0.7 * d;
      const a = toward({ x: e.pos.x + (d > 1500 ? e.vel.x * t : 0), y: Math.max(e.pos.y, Math.min(380, d * (astern ? 0.2 : 0.12))), z: e.pos.z + (d > 1500 ? e.vel.z * t : 0) });
      inp.boost = d > 2500 && Math.abs(a.ex) < 0.5 ? 1 : 0; if (d < 1200 && Math.abs(a.ex) > 0.7) inp.brake = 1; inp.gun = d < 1000 && Math.hypot(a.ex, a.ey) < 0.06; if (c.locked) fire();
    }
    water(60); flares();
  };
  return { reset() { Object.assign(s0, { out: false, best: 0, dir: 1, was: 0, wait: 0 }); }, of: (m, how = null) => (m.id === 'long-swell' ? swell(how) : m.id === 'following-sea' ? follow(how) : m.id === 'lights-out' ? raid(how) : m.id === 'evensong' ? last(how) : m.id === 'white-water' ? white : m.id === 'white-silence' ? silence : m.id === 'icebreaker' ? breaker(how) : m.id === 'candle-bay' ? candle : m.id === 'under-the-ice' ? ice : m.id === 'the-cornice' ? cornice(how) : m.act === 2 ? light(how) : plain) };
}
