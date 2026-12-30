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
  // down into the hole and out again: out to a place he can begin from; then in along a line, down a slope, over the rim, low through the middle; and up
  by['house-call'] = how => {
    const J = M().job, n = Math.max(0, M().run.phase), i = [0, 1, 2, 3, -1, 4, -1][n]; inp.boost = 0;
    if (i < 0) { s1.in = null; if (n === 4) { const e = near(J.aces.filter(a => !a.gone && a.e.alive).map(a => a.e), P); if (e) dog(e); else go(J.world(-3000, -2000), 2300); hills(220); return; } go(J.world(-3600, 1500), 2300); inp.boost = 1; hills(200); return; }
    const h = J.H[i]; if (h.in || h.rim == null || J.pt < 1.6) { s1.in = null; s1.t = 0; toward({ x: P.x + f.forward.x * 600, y: P.y + (h.in ? 420 : 120), z: P.z + f.forward.z * 600 }); inp.boost = h.in ? 1 : 0; return; }
    const w = J.world(h.x, h.z), dx = w.x - P.x, dz = w.z - P.z, d = Math.hypot(dx, dz), axis = i === 1 ? [0.835, 0.55] : i === 3 ? [f.forward.x > 0 ? 1 : -1, 0] : null, a = s1.in ?? axis ?? [dx / d, dz / d], s = dx * a[0] + dz * a[1], off = Math.abs(dx * a[1] - dz * a[0]), face = f.forward.x * a[0] + f.forward.z * a[1], from = (i === 1 ? 2500 : 1700) / (0.6 + 0.4 * skill().stick);
    const y = q => (i === 3 ? 58 + Math.min(200, Math.max(0, q - 450) * 0.15) : i === 1 ? (q > 1150 ? h.rim + 60 + (q - 1150) * 0.16 : h.go - 20) : i === 2 ? h.go - 12 + Math.max(0, q - 330) * 0.2 : q > h.mouth * 1.1 ? h.rim + 66 + (q - h.mouth * 1.1) * 0.2 : Math.max(h.floor + 62, h.go - 40));
    if (s1.in && s < -60) s1.in = null; if (!s1.in && s > (i === 1 ? 1500 : 1000) && face > 0.86 && off < 0.22 * s && P.y < y(s) + 0.3 * s) s1.in = a;
    if (!s1.in) { const b = J.world(h.x - a[0] * from, h.z - a[1] * from), e = Math.hypot(b.x - P.x, b.z - P.z); if (e < 420 || s1.t > 0) { s1.t = (s1.t > 0 ? s1.t : 5) - 1 / 60; toward({ x: w.x, y: Math.max(y(from), G(P.x, P.z) + 200), z: w.z }); inp.brake = 1; } else { toward({ x: b.x, y: Math.max(y(from), P.y - e * 0.36), z: b.z }); } hills(130); return; }
    s1.t = 0; const q = Math.max(-300, s - 260), t = J.world(h.x - a[0] * q, h.z - a[1] * q); toward({ x: t.x, y: y(i === 0 || i === 4 ? (s > h.mouth * 1.12 ? Math.max(q, h.mouth * 1.12) : 0) : Math.max(0, q)), z: t.z }); inp.brake = f.speed > 185 ? 1 : 0;
    if (i === 2 && s > 150) { const u = (J.t + s / f.speed) % 8.4; if (u < 3.6) { inp.brake = u >= 1.6 ? 0 : 1; inp.boost = u >= 1.6 ? 0 : 0; if (u < 1.6) inp.brake = 0, inp.boost = 1; else inp.brake = 1; } } void how;
  };
  // 'thumb': the same way, a third of a second late, never steady, and he does not know of the brake
  for (const id of Object.keys(by)) { const real = by[id], late = []; by[id] = how => { real(how); if (how !== 'thumb') return; late.push([inp.x, inp.y]); const q = late.length > 20 ? late.shift() : [0, 0], t = M().job.t; inp.x = clamp(q[0] + 0.22 * Math.sin(t * 2.1) + 0.12 * Math.sin(t * 5.3), -1, 1); inp.y = clamp(q[1] + 0.18 * Math.sin(t * 1.7 + 1) + 0.1 * Math.sin(t * 4.1), -1, 1); inp.brake = 0; }; }
  return by;
}
