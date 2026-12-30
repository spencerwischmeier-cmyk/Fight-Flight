// The stand-ins for TOWERS' two missions of the seventh act: 62 Window Cleaners, 67 Timber (tools/act7pilots.mjs asks for `pilots`).
export function pilots(T) {
  const { f, P, inp, clamp, wrap, toward, skill, game, s1 } = T, M = () => game.missions, J = () => M().job, stick = () => skill().stick;
  const flat = (x, z) => Math.hypot(wrap(x - P.x), wrap(z - P.z));
  // where to point to get from here to a place without a tower in the way: over the roofs if it is far, else straight
  const roofs = (x, z) => { let top = 0; const d = flat(x, z), n = Math.min(14, Math.ceil(Math.min(d, 1500) / 90)); for (let i = 1; i <= n; i++) { const t = i / n * Math.min(1, 1500 / Math.max(d, 1)); top = Math.max(top, game.scenery.tops?.(P.x + wrap(x - P.x) * t, P.z + wrap(z - P.z) * t) ?? 0); } return top; };
  const by = {};
  // A wall is a run: out over the roofs to a place far enough before it, turn, down, at it with the gun, and up along it (`how` 'face': only from the front; 'high': never down)
  const wall = (at, nx, nz, top, how, half = 30) => {
    const W = s1.w ??= { st: 'out' }, dx = wrap(P.x - at.x), dz = wrap(P.z - at.z), out = dx * nx + dz * nz, side = Math.abs(dz * nx - dx * nz); if (W.of !== at.id) { W.of = at.id; W.st = out > 300 && out < 1500 && side < out * 0.5 ? 'in' : 'out'; W.t = 0; } W.t += 1 / 60;
    const far = 820, gx = at.x + nx * far, gz = at.z + nz * far;
    if (W.st === 'out') { const h = roofs(gx, gz), a = toward({ x: gx, y: Math.max(h + 90, Math.min(at.y + 120, 460)), z: gz }); inp.boost = Math.abs(a.ex) < 0.4 && flat(gx, gz) > 900 ? 0.6 : 0; inp.brake = Math.abs(a.ex) > 0.7 && f.speed > 190 ? 0.7 : 0; if (flat(gx, gz) < 330 || (W.t > 16 && out > 380 && side < out * 0.6)) { W.st = 'in'; W.t = 0; } return; }
    if (W.st === 'in') {
      const low = how === 'face' ? at.y : Math.max(70, at.y - 150), near = clamp((out - 160) / 500, 0, 1), aimY = near > 0.35 ? at.y * 0.45 + low * 0.55 : at.y, a = toward({ x: at.x + nx * 4, y: near > 0.6 ? low : aimY, z: at.z + nz * 4 }), b = Math.atan2(at.y - P.y, Math.max(20, out));
      inp.brake = f.speed > 215 ? 0.8 : 0; inp.boost = 0; const e = toward(near < 0.6 ? { x: at.x + nx * 5, y: at.y, z: at.z + nz * 5 } : { x: at.x, y: low, z: at.z }); void a; inp.gun = Math.hypot(e.ex, e.ey) < 0.055 / Math.max(0.6, stick()) && e.d < 950; if (out < 150 + f.speed * 0.45 || out < 0) { W.st = 'up'; W.t = 0; } if (side > out + 120 || W.t > 14 || b > 1.3) { W.st = 'up'; W.t = 0; } return;
    }
    // up along it, the gun on whatever is above
    const e = toward({ x: at.x + nx * 26, y: P.y + 900, z: at.z + nz * 26 }); inp.boost = 1; inp.brake = 0; const t = toward({ x: at.x + nx * 5, y: at.y, z: at.z + nz * 5 }); if (at.y > P.y + 60 && Math.hypot(t.ex, t.ey) < 0.35) { inp.gun = Math.hypot(t.ex, t.ey) < 0.09; } else { void e; toward({ x: at.x + nx * 40 + wrap(P.x - at.x) * 0.2, y: P.y + 800, z: at.z + nz * 40 + wrap(P.z - at.z) * 0.2 }); } if (P.y > Math.min(top + 60, 620) || W.t > 7) { W.st = 'out'; W.t = 0; }
  };
  by['window-cleaners'] = how => {
    const j = J(), run = M().run, phase = run.phase; if (!j) return; const jets = T.near(T.jets(), P, 1600);
    if (phase < 3) {
      const l = j.climbers.filter(c => c.state === 'climb' || c.state === 'plant'); if (!l.length) { if (jets) { T.dog(jets); T.hills(); } else T.mark(); return; }
      let c = s1.c && l.includes(s1.c) && s1.c.state === 'climb' ? s1.c : null; if (!c) { c = l.sort((a, b) => (a.state === 'plant' ? 0 : flat(a.r.e.pos.x, a.r.e.pos.z)) - (b.state === 'plant' ? 0 : flat(b.r.e.pos.x, b.r.e.pos.z)))[0]; s1.c = c; }
      const p = c.r.e.pos; if (c.state === 'plant') { const a = toward({ x: p.x, y: p.y, z: p.z }); inp.gun = Math.hypot(a.ex, a.ey) < 0.06 && a.d < 1000; inp.boost = 0; inp.brake = f.speed > 230 ? 0.5 : 0; if (a.d < 160) toward({ x: P.x + f.forward.x * 900, y: P.y + 500, z: P.z + f.forward.z * 900 }); return; }
      wall({ x: p.x, y: p.y, z: p.z, id: c.i }, c.w.nx, c.w.nz, c.w.top, how); return;
    }
    if (!j.big || j.big.over) { T.go({ x: P.x + f.forward.x * 2000, z: P.z + f.forward.z * 2000 }, 700); return; }
    const l = j.joints.filter(r => !r.dead); if (!l.length) return; const r = s1.r && !s1.r.dead ? s1.r : (s1.r = l[0]), g = j.glass; if (g && how !== 'careless' && g.t < 5.5 && P.y < g.y && flat(r.e.pos.x, r.e.pos.z) < 420 && g.t > (1 - stick()) * 3) { toward({ x: P.x + wrap(P.x - r.e.pos.x) * 3, y: P.y + 60, z: P.z + 900 }); inp.boost = 1; s1.w = null; return; }
    wall({ x: r.e.pos.x, y: r.e.pos.y, z: r.e.pos.z, id: 'j' + r.i }, 0, 1, 560, how);
  };
  return by;
}
