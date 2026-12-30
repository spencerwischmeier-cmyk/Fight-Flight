// The stand-ins for TOWERS' two missions of the seventh act: 62 Window Cleaners, 67 Timber (tools/act7pilots.mjs asks for `pilots`).
export function pilots(T) {
  const { f, P, inp, clamp, wrap, toward, skill, game, s1 } = T, M = () => game.missions, J = () => M().job, stick = () => skill().stick;
  const flat = (x, z) => Math.hypot(wrap(x - P.x), wrap(z - P.z));
  // where to point to get from here to a place without a tower in the way: over the roofs if it is far, else straight
  const roofs = (x, z) => { let top = 0; const d = flat(x, z), n = Math.min(14, Math.ceil(Math.min(d, 1500) / 90)); for (let i = 1; i <= n; i++) { const t = i / n * Math.min(1, 1500 / Math.max(d, 1)); top = Math.max(top, game.scenery.tops?.(P.x + wrap(x - P.x) * t, P.z + wrap(z - P.z) * t) ?? 0); } return top; };
  const safe = clear => { const v = f.speed, top = game.scenery.tops ?? (() => 0); let need = -9; for (const t of [0.6, 1.2, 2.0]) { const h = top(P.x + f.forward.x * v * t, P.z + f.forward.z * v * t); need = Math.max(need, (h + clear - P.y) / (v * t)); } if (f.forward.y < need) { const l = Math.hypot(f.forward.x, f.forward.z) || 1; toward({ x: P.x + f.forward.x / l * 700, y: P.y + 700 * Math.min(2, need + 0.25), z: P.z + f.forward.z / l * 700 }); inp.gun = false; } };      // (never into the ground: whatever he's about to do, the nose comes up before it)
  let dead = false; const by = {}, tale = globalThis.process?.env?.TALE; let told = 0; const tell = (...a) => { if (tale && T.c.player.dead !== dead) { dead = T.c.player.dead; if (dead) console.log('   DOWN', (M().run?.time ?? 0).toFixed(1), JSON.stringify(a), 'land', (game.scenery.tops?.(P.x, P.z) ?? 0).toFixed(0), 'x', (P.x - 32768).toFixed(0), 'z', (P.z - 32768).toFixed(0), 'fwd', f.forward.toArray().map(v => v.toFixed(2)).join(' '), T.c.playerWreck ? '' : ''); } if (tale && ++told % (+tale * 60 | 0) === 0) console.log('   ', (M().run?.time ?? 0).toFixed(1), ...a.map(q => (typeof q === 'number' ? q.toFixed(q > 9 || q < -9 ? 0 : 2) : q))); };
  // A wall is a run: out over the roofs to a place far enough before it, turn, down, at it with the gun, and up along it (`how` 'face': only from the front; 'high': never down)
  const wall = (at, nx, nz, top, how, half = 30) => {
    const W = s1.w ??= { st: 'out' }, dx = wrap(P.x - at.x), dz = wrap(P.z - at.z), out = dx * nx + dz * nz, side = Math.abs(dz * nx - dx * nz); if (W.of !== at.id) { W.of = at.id; W.st = out > 300 && out < 1500 && side < out * 0.5 ? 'in' : 'out'; W.t = 0; } W.t += 1 / 60; tell(at.id, W.st, 'out', out, 'side', side, 'y', P.y, 'at', at.y, 'v', f.speed, 'fy', f.forward.y, 'gun', inp.gun ? 1 : 0, 'dmg', T.c.player.damage);
    const far = 1450, gx = at.x + nx * far, gz = at.z + nz * far, tops = game.scenery.tops ?? (() => 0);
    if (W.st === 'out') { const h = roofs(gx, gz), a = toward({ x: gx, y: Math.max(h + 90, Math.min(at.y + 330, 640)), z: gz }); inp.boost = Math.abs(a.ex) < 0.4 && flat(gx, gz) > 1500 ? 0.6 : 0; inp.brake = Math.abs(a.ex) > 0.7 && f.speed > 190 || flat(gx, gz) < 900 && f.speed > 215 ? 0.7 : 0; if (flat(gx, gz) < 420 || (out > 900 && side < out * 0.35 && f.forward.x * nx + f.forward.z * nz < -0.4)) { W.st = 'in'; W.t = 0; } safe(110); return; }
    if (W.st === 'in') {
      // (straight at it, but over whatever stands between)
      const dir = Math.hypot(at.x - P.x, at.z - P.z) || 1; let up = (at.y - P.y) / dir; for (let q = 80; q < dir - 90 && q < 1500; q += 70) { const h = tops(P.x + (at.x - P.x) * q / dir, P.z + (at.z - P.z) * q / dir); up = Math.max(up, (h + 45 - P.y) / q); }
      const e = toward({ x: at.x, y: P.y + up * dir, z: at.z }), t = Math.abs(P.y + up * dir - at.y) < 12; inp.brake = f.speed > 215 ? 0.8 : 0; inp.boost = 0; inp.gun = t && Math.hypot(e.ex, e.ey) < 0.05 && e.d < 950;
      if (out < 130 + f.speed * 0.55) { W.st = 'up'; W.t = 0; } if (W.t > 16 || side > out * 1.6 + 200 || (P.y - at.y > 0.75 * out + 60 && out < 1000)) { W.st = 'out'; W.t = 0; } const land = tops(P.x + f.forward.x * 260, P.z + f.forward.z * 260); void land; if (out > 420) safe(60); return;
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
