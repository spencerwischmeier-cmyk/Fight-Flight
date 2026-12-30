// The stand-in pilots of 51 and 52 (tools/act6pilots.mjs has them called)
import { TONGUES } from '../src/mission-holm.js';
export function pilots(T) {
  const { near, jets, dog, go, hills, strafe, toward, inp, P, M, G, c, f, s1, pick, fire, skill, clamp } = T, by = {};
  // low along the lava: up one tongue from the surf to its head, over to the next, down that one; when it gets too hot, a little out over the sand
  const lava = (J, low = 85) => {
    const m = J.map(P), H = J.heat; if (H.k > 0.86) s1.hot = true; else if (H.k < 0.25) s1.hot = false; s1.k ??= 0; s1.i ??= 0; s1.up ??= 1; s1.over ??= 1;
    let q = TONGUES[s1.k][s1.i]; if (Math.hypot(q[0] - m.x, q[1] - m.z) < 330) { s1.i += s1.up; if (!TONGUES[s1.k][s1.i]) { if (!TONGUES[s1.k + s1.over]) s1.over *= -1; s1.k += s1.over; s1.up *= -1; s1.i = s1.up > 0 ? 0 : 3; } q = TONGUES[s1.k][s1.i]; }
    const w = J.world(q[0] + (s1.hot ? 330 : 0), q[1]), d = Math.hypot(w.x - P.x, w.z - P.z), a = toward({ x: w.x, y: G(P.x, P.z) + (d > 2500 ? 160 : low), z: w.z }); inp.boost = 0; inp.brake = Math.abs(a.ex) > 0.4 ? 1 : 0; hills(55); return a;
  };
  by['black-sand'] = how => {
    const J = M().job, n = M().run.phase; if (n <= 0) { const w = J.world(-4540, 2280); toward({ x: w.x, y: 420, z: w.z }); hills(); return; }
    if (n === 1) { lava(J); return; }
    if (n === 2) {
      const e = near(jets(), P, 1700), r = near(J.posts.filter(r => !r.dead && r.kind === 'missile').map(r => r.e), P);
      if (how !== 'proud' && r) { const d = r.pos.distanceTo(P), to = Math.atan2((r.pos.x - P.x) * f.right.x + (r.pos.z - P.z) * f.right.z, (r.pos.x - P.x) * f.forward.x + (r.pos.z - P.z) * f.forward.z); if (d > 450 && d < 2300 && Math.abs(to) < 1 && P.y < 700) { pick(r); toward({ x: r.pos.x, y: r.pos.y + 6 + d * 0.04, z: r.pos.z }); inp.boost = 0; inp.gun = d < 950 && Math.abs(to) < 0.06; if (c.locked) fire(); hills(35, d - 120); return; } if (e) { dog(e); hills(); return; } lava(J); return; }
      if (r) strafe(r); else if (e) { dog(e); hills(); } else lava(J); return;
    }
    const e = near((J.jets2 ?? []).filter(r => r.e.alive && (r.state !== 'lava' || r.e.dist < 900)).map(r => r.e), P, 5000), r = near((J.ends ?? []).filter(r => !r.dead && !r.sleeps && r.kind === 'missile').map(r => r.e), P); if (r && (!e || r.dist < 3500)) strafe(r); else if (e) { dog(e); hills(60); } else { const w = J.world(-6800, 2600), d = Math.hypot(w.x - P.x, w.z - P.z); if (d > 1800) go(w, 480); else { toward({ x: P.x + f.forward.x * 900 + f.right.x * 500, y: 480, z: P.z + f.forward.z * 900 + f.right.z * 500 }); } inp.boost = 0; hills(); }
  };
  // down into the hole and out again: from far off at a height over the rim; then nose down into the middle; and up as soon as it's gone
  by['house-call'] = how => {
    const J = M().job, n = Math.max(0, M().run.phase), i = [0, 1, 2, 3, -1, 4, -1][n];
    if (i < 0) { if (n === 4) { const e = near(J.aces.filter(a => !a.gone && a.e.alive).map(a => a.e), P); if (e) dog(e); else go(J.world(-3000, -2000), 2300); hills(220); return; } go(J.world(-3600, 1500), 2300); inp.boost = 1; hills(200); return; }
    if (i !== 0 && J.pt < 2.2) { toward({ x: P.x + f.forward.x * 700, y: P.y + 160, z: P.z + f.forward.z * 700 }); hills(140); return; }
    const h = J.H[i], w = J.world(h.x, h.z), d = Math.hypot(w.x - P.x, w.z - P.z), up = (h.rim ?? 300); if (h.in) { s1.dive = false; toward({ x: P.x + f.forward.x * 500, y: P.y + 700, z: P.z + f.forward.z * 500 }); inp.boost = 1; return; }
    if (i === 1) { const L = h.line, m = J.map(P), a = J.world(L[0][0] - 1900, L[0][1] - 1240), b = J.world(...L[1]), da = Math.hypot(a.x - P.x, a.z - P.z); const dx = L[1][0] - L[0][0], dz = L[1][1] - L[0][1], u = ((m.x - L[0][0]) * dx + (m.z - L[0][1]) * dz) / (dx * dx + dz * dz), off = Math.abs((m.x - L[0][0]) * dz - (m.z - L[0][1]) * dx) / Math.hypot(dx, dz), aim = f.forward.x * dx + f.forward.z * dz; if (u > 0.9 || (off > 190 && u > -0.7) || aim < 0 && u > -0.8) s1.run = false; if (da < 800) s1.run = true; if (!s1.run) { toward({ x: a.x, y: Math.max(up + 200, P.y - da * 0.3), z: a.z }); inp.boost = 0; hills(140); return; }
      const v = Math.min(1.05, u + 0.35), q = J.world(L[0][0] + dx * v, L[0][1] + dz * v); toward({ x: q.x, y: u < -0.25 ? Math.max(up + 60, P.y - 500) : h.go - 18, z: q.z }); inp.brake = f.speed > 190 ? 1 : 0; void b; return; }
    if (i === 3) { const k = M().marks[0]; if (k?.name === 'Line') { toward({ x: k.x, y: Math.max(130, P.y - Math.hypot(k.x - P.x, k.z - P.z) * 0.36), z: k.z }); inp.boost = 0; inp.brake = 1; hills(90); return; } const b = f.forward.x > 0 ? 600 : -600; toward({ x: w.x + b, y: 56 + Math.min(Math.max(0, d - 300) * 0.16, 130), z: w.z }); inp.brake = f.speed > 210 ? 1 : 0; return; }
    const far = i === 2 ? 1500 : 1700, at2 = (J.t + d / Math.max(150, f.speed - 20)) % 8.4, wait = i === 2 && d < 1300 && d > 850 && (at2 < 3.3 || at2 > 7.9); if (d < 50 || (d < h.mouth * 0.8 && (w.x - P.x) * f.forward.x + (w.z - P.z) * f.forward.z < 0)) s1.out = true; if (d > far / skill().stick) s1.out = false;
    if (s1.out || wait) { s1.out = true; go({ x: P.x + f.forward.x * 3000, z: P.z + f.forward.z * 3000 }, up + 420); inp.boost = 0; hills(160); return; }
    const in0 = h.mouth * 1.15, high = up + 45 + Math.max(0, d - in0) * 0.3; toward({ x: w.x, y: d > in0 ? Math.max(up + 45, Math.min(high, P.y + 200)) : h.over ? h.go - 14 : Math.max(h.floor + 60, h.go - 45), z: w.z }); inp.brake = d < 1300 && f.speed > 170 ? 1 : 0; void how;
  };
  // 'thumb': the same way, a third of a second late, never steady, and he does not know of the brake
  for (const id of Object.keys(by)) { const real = by[id], late = []; by[id] = how => { real(how); if (how !== 'thumb') return; late.push([inp.x, inp.y]); const q = late.length > 20 ? late.shift() : [0, 0], t = M().job.t; inp.x = clamp(q[0] + 0.22 * Math.sin(t * 2.1) + 0.12 * Math.sin(t * 5.3), -1, 1); inp.y = clamp(q[1] + 0.18 * Math.sin(t * 1.7 + 1) + 0.1 * Math.sin(t * 4.1), -1, 1); inp.brake = 0; }; }
  return by;
}
