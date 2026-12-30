// The stand-ins for SIGNET's two missions of the eighth act: 78 Wake-Up Call, 79 Everybody (tools/act8pilots.mjs asks for `pilots`).
export function pilots(T) {
  const { f, P, inp, clamp, wrap, toward, skill, game, s1 } = T, M = () => game.missions, J = () => M().job, stick = () => skill().stick, slow = () => stick() < 0.7;
  const flat = (x, z) => Math.hypot(wrap(x - P.x), wrap(z - P.z)), tops = (x, z) => game.scenery.tops?.(x, z) ?? T.G(x, z);
  const tale = globalThis.process?.env?.TALE; let told = 0; const tell = (...a) => { if (tale && ++told % (+tale * 60 | 0) === 0) console.log('   ', (M().run?.time ?? 0).toFixed(1), ...a.map(q => (typeof q === 'number' ? q.toFixed(Math.abs(q) > 9 ? 0 : 2) : q))); };
  // (never into a roof or a spire: the nose comes up before it)
  const safe = clear => { const v = f.speed; let need = -9; for (const t of slow() ? [0.6, 1.3, 2.2, 3.2] : [0.6, 1.2, 2.0]) for (const o of [-14, 14]) { const h = tops(P.x + f.forward.x * v * t + f.right.x * o, P.z + f.forward.z * v * t + f.right.z * o); need = Math.max(need, (h + clear - P.y) / (v * t)); } if (f.forward.y < need) { const l = Math.hypot(f.forward.x, f.forward.z) || 1; toward({ x: P.x + f.forward.x / l * 700, y: P.y + 700 * Math.min(2, need + 0.15), z: P.z + f.forward.z / l * 700 }); } };
  const by = {};
  // 78: at the marked tower, half its width beside it, the burner on the straight, the brake in the turn. 'high': never comes down; 'wrong': the nearest tower whatever the mark says; 'timid': two hundred metres off
  by['wake-up-call'] = how => {
    const j = J(); if (!j?.next && j?.next !== 0) return; const k = M().marks[0]; inp.gun = false; if (j.hide > 0) { const m = j.map(P, {}), r = Math.hypot(m.x - 9000, m.z + 2000), a = Math.atan2(m.z + 2000, m.x - 9000) + 0.35, q = j.world(9000 + Math.cos(a) * 3500, -2000 + Math.sin(a) * 3500, 0); void r; toward({ x: q.x, y: 66, z: q.z }); inp.y = clamp((68 - P.y) / 120 - f.forward.y * 4, -1, 1); inp.boost = 0; inp.brake = f.speed > 210 ? 0.6 : 0; safe(18); tell('hide', j.hide, 'y', P.y, 'lit', j.lit); return; } if (!k) { toward({ x: P.x + f.forward.x * 2000, y: 320, z: P.z + f.forward.z * 2000 }); inp.boost = inp.brake = 0; safe(60); return; }
    const d = flat(k.x, k.z), dx = wrap(k.x - P.x) / (d || 1), dz = wrap(k.z - P.z) / (d || 1), off = how === 'timid' ? 230 : 62, s = (s1.id === j.next + ':' + j.margaret ? s1.side : (s1.id = j.next + ':' + j.margaret, s1.out = false, s1.side = (f.forward.x * dz - f.forward.z * dx) > 0 ? 1 : -1));
    // (just past it, or too near to turn in: straight on first, then round)
    const c = f.forward.x * dx + f.forward.z * dz; if (d < 1500 && c < 0.6) s1.out = true; if (s1.out && (d > (slow() ? 2300 : 1700) || c > 0.93)) s1.out = false;
    const tx = k.x - dz * off * s, tz = k.z + dx * off * s, y = how === 'high' ? 420 : d > 1500 ? 128 : Math.min(118, k.y + 20); if (s1.out) toward({ x: P.x + f.forward.x * 1200, y: 135, z: P.z + f.forward.z * 1200 }); else { const l = Math.hypot(f.forward.x, f.forward.z) || 1, hx = f.forward.x / l, hz = f.forward.z / l, sd = hx * dz - hz * dx > 0 ? 1 : -1; const e = c < 0.35 ? toward({ x: P.x + hx * 500 - hz * sd * 900, y: 150, z: P.z + hz * 500 + hx * sd * 900 }) : toward({ x: tx, y, z: tz }); if (Math.abs(e.ex) > 0.45) inp.y = clamp((150 - P.y) / 260 - f.forward.y * 4, -1, 1);          // (in a turn he minds his height, not the mark's)
      inp.boost = Math.abs(e.ex) < (slow() ? 0.3 : 0.5) ? 1 : 0; inp.brake = Math.abs(e.ex) > 0.8 && f.speed > 215 ? 1 : 0; }
    if (s1.out) { inp.boost = 0; inp.brake = f.speed > 230 ? 0.6 : 0; } safe(26); tell(j.next, j.margaret, 'd', d, 'y', P.y, 'mach', f.mach, 'lit', j.lit, 'clock', j.clock, s1.out ? 'out' : '', 'dmg', T.c.player.damage);
  };
  return by;
}
