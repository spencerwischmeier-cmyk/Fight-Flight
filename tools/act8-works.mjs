// The stand-in pilots of 72 and 75 (WORKS; tools/act8pilots.mjs calls them)
import { hall, LINE1, STATIONS } from '../src/areas/charter-line-solid.js';
import { HOPS } from '../src/areas/charter-plan.js';
import { LINE75 } from '../src/payroll.js';
import { LEVEL, GANTRIES } from '../src/areas/charter-works-plan.js';
export function pilots(T) {
  const { near, jets, dog, go, hills, strafe, toward, inp, P, M, f, s1, skill, clamp, wrap, MID, pick } = T, by = {}, k = () => skill().stick, G = T.G;
  // the locks, whoever is close; then straight for an end of the hall, through it by the green frame (a slow hand brakes), and round again
  by.overtime = how => {
    const J = M().job, n = M().run.phase; inp.boost = 0; inp.brake = 0; inp.gun = false;
    if (n === 0) { const e = near(jets(), P, 1500), r = near(J.locks.filter(r => !r.dead && r.e.alive).map(r => r.e), P); if (e && how !== 'calm') { dog(e); hills(130); } else if (r) { strafe(r, { close: 380 }); hills(100); } else { go({ x: M().goal.x, z: M().goal.z }, 700); hills(); } return; }
    if (n === 2) { const e = near(jets(), P); if (e) { dog(e); hills(130); } else { go({ x: M().goal.x, z: M().goal.z }, 700); hills(); } return; }
    if (n === 4) { const m = J.world(-7600, -7000, 0); go({ x: m.x, z: m.z }, 420); hills(); return; }
    const x = wrap(P.x - MID), z = wrap(P.z - MID), way = n === 1 ? 1 : -1, mouth = way > 0 ? LINE1.x0 : LINE1.x1, top = k() < 0.7 ? 150 : k() < 0.9 ? 185 : 215;
    if (hall.inside) {
      const S = hall.slot, w = hall.way, y0 = LEVEL; let a; if (S && how !== 'straight') a = toward({ x: MID + LINE1.x0 + S.s + w * 40, y: y0 + S.h, z: MID + LINE1.z + S.v }); else a = toward({ x: MID + (w > 0 ? LINE1.x1 : LINE1.x0) + w * 300, y: y0 + 44, z: MID + LINE1.z }); inp.brake = f.speed > top + 6 ? 1 : 0; inp.boost = f.speed < top - 30 ? 0.6 : 0; void a;
      const c = J.clocks[0]?.e; if (c?.alive && w === way) { const d = Math.hypot(c.pos.x - P.x, c.pos.z - P.z), ahead = STATIONS.some(q => (q.s - hall.s) * w > 0); if (!ahead) toward({ x: c.pos.x, y: c.pos.y, z: c.pos.z }); const F = f.forward, l = c.pos.distanceTo(P), dot = ((c.pos.x - P.x) * F.x + (c.pos.y - P.y) * F.y + (c.pos.z - P.z) * F.z) / l; inp.gun = d < 1100 && dot > 0.996; pick(c); if (T.c.locked && d < 1200) T.fire(); } return;
    }
    const left = (mouth - x) * way, side = z - LINE1.z; if (left > 700 && Math.abs(side) < 260 + left * 0.05 || left > 90 && Math.abs(side) < 40 + left * 0.12 && f.forward.x * way > 0.8) { toward({ x: MID + mouth + way * 40, y: LEVEL + (left > 1500 ? 60 + left * 0.06 : 38), z: MID + LINE1.z }); inp.brake = left < 1600 && f.speed > top ? 1 : 0; return; }
    // (round again: out to a place well before the end, then in)
    const out = { x: MID + mouth - way * 2400, z: MID + LINE1.z + (side > 0 ? 500 : -500) }; go({ x: P.x + wrap(out.x - P.x), z: P.z + wrap(out.z - P.z) }, 260); inp.boost = 0; hills(120); void s1; void clamp; void G;
  };
  // in behind it, and along with it: the nose on the coupling, up again before he's in the wheat; the brake when he's too close (a slow hand is slower on the stick and shoots worse)
  by['loose-change'] = how => {
    const a0 = q => { const F = f.forward, l = Math.hypot(q.x - P.x, q.y - P.y, q.z - P.z); return Math.acos(Math.min(1, ((q.x - P.x) * F.x + (q.y - P.y) * F.y + (q.z - P.z) * F.z) / l)); };
    const J = M().job, n = M().run.phase, t = J.T; inp.boost = 0; inp.brake = 0; inp.gun = false; if (!t) return; const c = J.c && !J.c.dead ? J.c.e.pos : null, at = (s, side, up) => { const p = LINE75.at(s, side, up, {}); return J.world(p.x, p.z, p.y); };
    if (n === 4) { const p = at(t.cars[1].s + 300, -200, 160); toward(p); return; } const ps = J.ps ?? 0, b = J.behind ?? 9999, up = J.up1 ?? 999;
    if (n === 0 || b > 1000 || Math.abs(J.pv ?? 0) > 420) { const p = at(Math.max(ps + 700, t.tail() - 500), -40, 60); toward(p); hills(26); inp.boost = b > 700 ? 1 : 0; return; }
    const over = GANTRIES.some(g => g.s > ps - 20 && g.s < ps + 330) || HOPS.some(g => g.kind === 'bridge' && g.s > ps - 20 && g.s < ps + 330); if (over) { toward(at(ps + 260, -22, 62)); if (c && a0(c) < 0.03) inp.gun = true; return; } if (b < 60) { toward(at(ps + 600, -60, 55)); inp.brake = 1; return; } if (up < 24) s1.up = true; if (up > 42) s1.up = false; if (s1.up || !c) { toward(at(ps + 420, -24, 48)); return; }
    const a = toward({ x: c.x + (c.x - P.x) * 0, y: c.y, z: c.z }); inp.gun = Math.hypot(a.ex, a.ey) < 0.035 / k() && a.d < 900; pick(J.c.e); inp.brake = b < 110 ? 1 : 0; inp.boost = b > 420 ? 1 : 0; void how;
  };
  for (const id of Object.keys(by)) { const real = by[id], late = []; by[id] = how => { real(how); if (how !== 'thumb') return; late.push([inp.x, inp.y]); const q = late.length > 14 ? late.shift() : [0, 0], t = M().job.t; inp.x = clamp(q[0] + 0.18 * Math.sin(t * 2.1) + 0.10 * Math.sin(t * 5.3), -1, 1); inp.y = clamp(q[1] + 0.12 * Math.sin(t * 1.7 + 1) + 0.08 * Math.sin(t * 4.1), -1, 1); }; }
  return by;
}
