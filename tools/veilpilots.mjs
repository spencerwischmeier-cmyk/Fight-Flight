// The stand-ins of missions 36 to 40 (tools/mouthstest.node.mjs asks for them through tools/mouthspilots.mjs, whose tools these are).
import { cave, caveAt, floorAt, roofAt, LONG } from '../src/areas/delta-cave.js';
export function veilPilots(T) {
  const { s1, toward, inp, c, f, M, P, near, jets, dog, go, hills, strafe, pick, fire, skill, MID, G, along, clamp } = T, by = {};
  const W = (x, z, y) => ({ x: x + MID, y, z: z + MID });
  // along the hall's own line, so far ahead as he is quick
  const hall = (up = 0.52, side = 0) => { const s = cave.s + 120 + f.speed * 0.85, p = caveAt(Math.min(s, LONG + 400), side), y = floorAt(s) + up * (roofAt(Math.min(s, LONG), 0) - floorAt(Math.min(s, LONG))), a = toward(W(p.x, p.z, y)); inp.brake = f.speed > 215 || Math.abs(a.ex) > 0.3 ? 1 : 0; return a; };
  by['the-long-veil'] = how => {
    const J = M().job, run = M().run, n = run.phase, slowly = skill().stick < 0.7;
    if (cave.inside && cave.s > -60) {
      const e = n === 3 ? near(J.stores.filter(r => !r.dead && r.e.pos.z < P.z - 60).map(r => r.e), P) : n === 4 && !J.furnace.shut && J.furnace.e.pos.z < P.z - 80 ? J.furnace.e : null; if (e) { pick(e); if (c.locked) fire(); } const a = hall(); if (e) { const d = e.pos.distanceTo(P); if (d < 900 && d > 220) { const b = toward(e.pos); inp.gun = Math.hypot(b.ex, b.ey) < 0.07; if (Math.abs(b.ex) > 0.25) hall(); } } if (n === 5) { inp.boost = Math.abs(a.ex) < 0.35 && how !== 'proud' ? 1 : 0; inp.brake = 0; } return;
    }
    if (n <= 0) { along(J.constructor.UP); return; }
    if (n === 1) { const e = near(J.pool.filter(r => !r.dead).map(r => r.e), P); if (e) strafe(e); else { const h = near(jets(), P); if (h) { dog(h); hills(60); } else { go(M().goal, 900); hills(); } } return; }
    if (n >= 5) { go(M().marks[0] ?? { x: P.x + 3000, z: P.z + 6000 }, 600); hills(); return; }
    const j = near(jets(), P, 1800); if (j && J.leg === 'round') { dog(j); hills(); return; }
    // round to the river, and in: on the line of the hall, 150 m up, slowly
    const at0 = W(-5200, -11182, 162), d = Math.hypot(at0.x - P.x, at0.z - P.z); if (J.leg === 'round') { const a = go(W(-4150, -8950, 230), 330); if (a.d < 2500) inp.boost = 0; hills(120); return; }
    const u = Math.max(0, d - 700), aim = W(-5200 + u * 0.24, -11182 + Math.max(0, d - 700) * 0.97, 162 + u * 0.05), a = toward(d > 1000 ? aim : at0); inp.boost = 0; inp.brake = f.speed > (slowly ? 190 : 230) || Math.abs(a.ex) > 0.35 ? 1 : 0; void how;
  };
  // Lantern Island: under the trees; the pits with missiles; the towers with the gun, in along the fence from whichever end is nearer ('across': straight at them, over the huts); boats, helicopters, the last gun
  by['lantern-island'] = how => {
    const J = M().job, run = M().run, n = run.phase; if (n <= 0) { along(J.constructor.UP); return; }
    if (n === 1) { const e = near(J.pits.filter(r => !r.dead).map(r => r.e), P); if (e) strafe(e); return; }
    if (n === 2) {
      const r = J.towers.filter(r => !r.dead).sort((a, b) => a.e.pos.distanceTo(P) - b.e.pos.distanceTo(P))[0]; if (!r) return; if (s1.tw !== r) { s1.tw = r; s1.run = 0; } pick(r.e); const E = r.e.pos, ca = Math.cos(2.6), sa = Math.sin(2.6), u = (P.x - E.x) * ca + (P.z - E.z) * sa, v = (P.z - E.z) * ca - (P.x - E.x) * sa, d = Math.hypot(u, v);
      if (how === 'across') { strafe(r.e, { gunOnly: true, close: 200 }); return; }
      if (!s1.run) { const k = u > 0 ? 1 : -1, x = E.x + ca * k * 1700, z = E.z + sa * k * 1700, q = Math.hypot(P.x - x, P.z - z); go({ x, z }, E.y + 640); if (q < 1500) inp.boost = 0; hills(90); if (Math.abs(v) < 160 && d > 900 && d < 2600 && ((E.x - P.x) * f.forward.x + (E.z - P.z) * f.forward.z) / d > 0.8 || q < 420) s1.run = 1; return; }
      const back = u > 0 ? 1 : -1, w = Math.max(0, d - 520) , a = toward({ x: E.x + ca * back * w * 0.6, y: E.y + 2 + w * 0.36 * 0.6, z: E.z + sa * back * w * 0.6 }); inp.brake = f.speed > 200 ? 1 : 0; if (d < 950) { const b = toward(E); inp.gun = Math.hypot(b.ex, b.ey) < 0.035; } if (d < 210 || (d < 700 && Math.abs(a.ex) > 0.9)) s1.run = 0; hills(8, d - 260); return;
    }
    if (n === 3) { const g = J.lastGun && !J.lastGun.dead ? J.lastGun.e : null, b = near(J.fleet.list.filter(b => !b.dead && b.e).map(b => b.e), J.drove?.f?.pos ?? P), h = near(J.helis.filter(e => e.alive), P, 5000); if (g && (!b || J.wT > 12)) strafe(g); else if (b) strafe(b); else if (h) { dog(h); hills(60); } else { const s = J.spot(0, -262), t = J.t * 0.1; go({ x: s.x + Math.cos(t) * 1400, z: s.z + Math.sin(t) * 1400 }, s.y + 420); inp.boost = 0; hills(); } return; }
    const e = near(jets(), P); if (e) { dog(e); hills(); } else { go(M().goal, 1200); hills(); }
  };
  // Stiltmarket: out to the carrier nearest the roofs, missiles while it is not over them; over them, close past it, and then; 'greedy': at whatever is nearest, wherever it is
  by.stiltmarket = how => {
    const J = M().job, run = M().run, T0 = { x: J.wx, z: J.wz }, all = J.carriers.filter(q => !q.down && !q.home), q = all.sort((a, b) => Math.hypot(a.e.pos.x - T0.x, a.e.pos.z - T0.z) - Math.hypot(b.e.pos.x - T0.x, b.e.pos.z - T0.z))[0], g = run.phase === 1 ? near(J.boats.list.filter(b => b.guard && !b.dead && b.e).map(b => b.e), P) : null, h = near((J.guards ?? []).filter(e => e.alive), P, 1700);
    const need = g && J.boats.list.some(b => !b.guard && !b.dead && !b.out && b.pos.distanceTo(g.pos) < 1000);
    if (q && !need && (!g || q.over || J.far(q.e.pos, T0) < 1500)) { const e = q.e, roof = how !== 'greedy' && J.roofs({ x: q.x, z: q.z }); const a = dog(e, roof); if (roof) { inp.gun = false; inp.boost = a.d > 1200 ? 1 : 0; } hills(roof ? 26 : 45, a.d - 60); return; }
    if (h) { dog(h); hills(50); return; } if (g) { strafe(g); return; } const e = near(jets(), P); if (e) { dog(e, J.roofs(e.pos)); hills(60); } else { const t = J.t * 0.1; go({ x: T0.x + Math.cos(t) * 1500, z: T0.z + Math.sin(t) * 1500 }, 420); inp.boost = 0; hills(); }
  };
  // Firebreak: along the line over whatever is next to be marked, a hundred and fifty metres up; between two marks at whoever is after the boats; 'idle hands': never marks
  by.firebreak = how => {
    const J = M().job, run = M().run; if (run.phase > 1) { const e = near(jets(), P); if (e) { dog(e); hills(); } else { go(M().goal, 1200); hills(); } return; }
    if (run.phase < 1) { const k = M().marks[0]; go(k ?? M().goal, 520); inp.boost = 0; hills(); return; }
    const time = s => (s.fx - s.x) / Math.max(s.v, 0.1), open = J.segs.filter(s => s.wet < 1 && !s.at && !s.mark && !s.out), D = J.boats.filter(b => b.f.alive), hunter = near(jets().filter(e => e.prey || e.kind === 'heavy'), P, 9000), e = near(jets(), P, 2600), marks = J.segs.filter(s => s.mark).length;
    if ((hunter || e) && marks >= 2 || !open.length || how === 'blind') { const t = hunter ?? near(jets(), P); if (t) { dog(t); hills(90); return; } if (!open.length || how === 'blind') { const q = J.spot(J.segs[3], 0), a = J.t * 0.12; go({ x: q.x + Math.cos(a) * 1300, z: q.z + Math.sin(a) * 1300 }, q.y + 420); inp.boost = 0; hills(); return; } }
    const s = open.sort((a, b) => (time(a) + J.spot(a).distanceTo(P) / 30) - (time(b) + J.spot(b).distanceTo(P) / 30))[0], q = J.spot(s, 0), d = Math.hypot(q.x - P.x, q.z - P.z); const a = toward({ x: q.x, y: q.y + 150 + Math.max(0, d - 500) * 0.12, z: q.z }); inp.brake = d < 1500 && (f.speed > 215 || Math.abs(a.ex) > 0.4) ? 1 : 0; inp.boost = d > 3500 && Math.abs(a.ex) < 0.3 ? 1 : 0; hills(110); void D;
  };
  return by;
}
