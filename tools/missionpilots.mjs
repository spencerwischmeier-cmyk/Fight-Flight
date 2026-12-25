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
