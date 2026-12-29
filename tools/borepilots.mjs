import { bore } from '../src/areas/peaks-bore.js';
import { LINE, BORE } from '../src/areas/peaks-line.js';
// The stand-ins of missions 44, 48 and 49 (tools/act5pilots.mjs says what they are given). HOW=careless: does what he is told not to; HOW=thumb: a third of a second late and never steady.
export function pilots(T) {
  const { near, go, dog, strafe, hills, jets, G, inp, c, f, P, M, clamp, toward, skill, s1, fire, pick } = T, by = {};
  const flat = p => Math.hypot(p.x - P.x, p.z - P.z), on = p => ((p.x - P.x) * f.forward.x + (p.z - P.z) * f.forward.z) / Math.max(1, flat(p));
  // out, round, and in again on something that hangs in the air; a missile and the gun only when `ready`
  const hung = (e, ready) => {
    pick(e); const d = flat(e.pos), s = skill().stick; if (d < 420 / s) s1.away = true; else if (d > 2300 / s) s1.away = false; if (s1.away) { go({ x: P.x + f.forward.x * 3000, z: P.z + f.forward.z * 3000 }, e.pos.y + 350); inp.boost = 0; hills(90); return; }
    const a = toward({ x: e.pos.x + (e.vel?.x ?? 0), y: e.pos.y + (d > 1300 ? 160 : 0), z: e.pos.z }); inp.boost = 0; inp.brake = d < 1700 && f.speed > 190 && Math.abs(a.ex) < 0.5 ? 1 : 0; inp.gun = false; if (ready) { inp.gun = d < 1000 && Math.hypot(a.ex, a.ey) < 0.04; if (c.locked) fire(); } hills(60, d - 60);
  };
  by['the-ropeway'] = how => {
    const J = M().job, n = M().run.phase, jet = near(jets(), P, n === 2 ? 1500 : 2200); if (n < 0 || !J.grips) return T.mark();
    if (n < 2) { const g = J.grips.filter(g => g.b).sort((a, b) => flat(a.e.pos) - flat(b.e.pos) - (a.now ? 900 : 0) + (b.now ? 900 : 0))[0]; if (jet && (!g || !g.now || flat(g.e.pos) > 2500)) { dog(jet); hills(90); return; } if (g) hung(g.e, g.now || how === 'careless'); else T.mark(); return; }
    if (n === 2) { const L = J.long; if (!L || L.fall) { const e = near(jets(), P, 6000); if (e) { dog(e); hills(90); } else T.mark(); return; } if (jet && !L.now && (L.front ? L.t > 9 && L.t < 16 : true)) { dog(jet); hills(90); return; } hung((L.front ? J.gripF : J.gripB).e, L.front || L.now || how === 'careless'); return; }
    go({ x: P.x + f.forward.x * 3000, z: P.z + f.forward.z * 3000 }, G(P.x, P.z) + 900); hills();
  };
  // The last train: whatever stands in its way next, then whoever is after it, then the lights; at the end past its windows
  by['last-train-down'] = how => {
    const J = M().job, n = M().run.phase, t = J.T; if (n < 0 || !t) return T.mark(); const e = near(jets(), t.pos, 3000), lamp = J.lampS.filter(l => l.red && l.r).sort((a, b) => b.s - a.s)[0], wagon = n === 1 ? near([...(J.wagons?.cars ?? []), ...(J.push?.cars ?? [])].filter(q => q.kind === 'tank' && q.alive && q.real).map(q => q.e), P) : null, light = n === 3 ? near(J.lights.filter(r => !r.dead).map(r => r.e), P) : null, soon = lamp && t.s - lamp.s < 2600;
    if (how === 'lazy') { const e = near(jets(), P); if (e) { dog(e); hills(90); } else T.mark(); return; }
    if (wagon) { strafe(wagon, { close: 380 }); return; } if (lamp && (soon || !e)) { strafe(lamp.r.e, { close: 330 }); return; } if (e) { dog(e); hills(90); return; } if (light) { strafe(light, { close: 380 }); return; } if (lamp) { strafe(lamp.r.e, { close: 330 }); return; }
    if (n >= 4) { const p = t.pos, d = flat(p); if (d > 1500 || on(p) < 0.4) { go(p, p.y + 260); inp.boost = d > 2500 ? 1 : 0; hills(80); } else { const v = t.aims[1]; toward({ x: v.pos.x + v.vel.x * d / 200, y: v.pos.y + 120, z: v.pos.z + v.vel.z * d / 200 }); inp.brake = 1; hills(60); } return; } T.mark();
  };
  // The Bore: along the line behind the train; into whichever mouth is wanted, slowly; through it along its middle, a missile at what hangs in the vault
  by['the-bore'] = how => {
    const J = M().job, n = M().run.phase, L = BORE.from, U = BORE.to, slowly = skill().stick < 0.7; if (n < 0) return T.mark();
    if (bore.inside) {
      const p = LINE.at(bore.s, {}), k = f.forward.x * -Math.sin(p.heading) + f.forward.z * -Math.cos(p.heading) > 0 ? 1 : -1, s = bore.s + k * (110 + f.speed * 0.8), q = LINE.place(s, 0, n === 6 && Math.abs(bore.s - (k > 0 ? U : L)) < 900 ? 24 : 56), w = J.world(q.x, q.z, q.y), a = toward({ x: w.x, y: w.y, z: w.z }); inp.brake = n !== 6 && (f.speed > 195 || Math.abs(a.ex) > 0.3) ? 1 : 0; inp.boost = n === 6 && Math.abs(a.ex) < 0.3 ? 1 : 0;
      const e = near(J.cranes.filter(r => r.r && (r.s - bore.s) * k > 60).map(r => r.r.e), P); if (e) { pick(e); if (c.locked) fire(); } return;
    }
    if (n === 0) { const q = J.map(P), b = LINE.beside(q.x, q.z, P.y), s = Math.min((b?.s ?? L - 3000) + 520, L - 40), w0 = LINE.place(s, how === 'high' ? 0 : 30, how === 'high' ? 420 : 150), w = J.world(w0.x, w0.z, w0.y); const a = toward({ x: w.x, y: w.y, z: w.z }), d = J.goods ? P.distanceTo(J.goods.cars.at(-1).pos) : 9999; inp.brake = d < 900 || Math.abs(a.ex) > 0.4 ? 1 : 0; inp.boost = 0; if (b && b.s > L - 260) go({ x: P.x + f.forward.x * 2000, z: P.z + f.forward.z * 2000 }, P.y + 300); return; }
    if (n === 3) { const e = near(jets(), P); if (e) { dog(e); hills(120); } else T.mark(); return; }
    if (n >= 6) { go({ x: P.x + f.forward.x * 3000, z: P.z + f.forward.z * 3000 }, 3000); hills(); return; }
    // to a place two kilometres before the mouth, on its own line, then in
    const m = n < 4 || n === 5 && !J.tries || J._south() ? { s: L, k: -1 } : { s: U, k: 1 }, p = LINE.at(m.s, {}), dx = -Math.sin(p.heading) * m.k, dz = -Math.cos(p.heading) * m.k, x0 = J.world(p.x, p.z, p.y), ox = P.x - x0.x, oz = P.z - x0.z, out = ox * dx + oz * dz, side = ox * -dz + oz * dx, run = f.forward.x * -dx + f.forward.z * -dz, back = m.k > 0 ? 1500 : 2300;
    if (!s1.line2 && (out < 700 || Math.abs(side) > 0.35 * out || run < 0.6)) { const w = J.world(p.x + dx * back, p.z + dz * back, p.y + (m.k > 0 ? 330 : 160)); if (Math.hypot(w.x - P.x, w.z - P.z) < 420 && run > 0.5) s1.line2 = true; const a = go(w, w.y); inp.boost = a.d > 3500 ? 1 : 0; inp.brake = a.d < 1500 && f.speed > 210 ? 1 : 0; hills(110); return; }
    if (out < 0 || run < 0.2) { s1.line2 = false; } else s1.line2 = true; const u = Math.max(0, out - 520), w = J.world(p.x + dx * u, p.z + dz * u, p.y + 58 + u * (m.k > 0 ? 0.13 : 0.03)), a = toward({ x: w.x, y: w.y, z: w.z }); inp.brake = f.speed > (slowly ? 175 : 200) || Math.abs(a.ex) > 0.35 ? 1 : 0; inp.boost = 0; if (out > 900) hills(45, out - 300);
  };
  // HOW=thumb: any of them with a thumb on glass: what he wants comes a third of a second late, a little too much of it and never still, and he forgets the brake
  for (const id in by) { const fly = by[id]; by[id] = how => { fly(how === 'thumb' ? null : how); if (how !== 'thumb') return; const q = s1.thumb ??= []; q.push([inp.x, inp.y]); const [x, y] = q.length > 20 ? q.shift() : [0, 0]; s1.shake = (s1.shake ?? 0) * 0.94 + (Math.random() - 0.5) * 0.12; inp.x = clamp(x * 1.25 + s1.shake, -1, 1); inp.y = clamp(y * 1.15 + s1.shake * 0.7, -1, 1); inp.brake = inp.brake && Math.random() < 0.5 ? 1 : 0; }; }
  return by;
}
