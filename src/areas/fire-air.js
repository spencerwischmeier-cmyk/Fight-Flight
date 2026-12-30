// The air of Smokeholm (SMOKE, round 43): the mountain that can blow (src/eruption.js, src/eruption-look.js), steam where the lava meets the sea, ash one can fly into (src/ash.js), and what of it he hears and feels.
// The country calls build(kit) as it builds its things.
import { VOLCANO, MID, SOUND, near } from '../eruption.js';
import { Ashes } from '../ash.js';
import { game, on } from '../game.js';
import { flashAt } from '../storm.js';

// Steam and smoke that always stand there: [x, z, metres over the ground, what differs from a middling one]. The two Sisters
const VENTS = [[2660, 1935, 390, 17, 62], [2540, 2085, 240, 12, 44], [2400, 2010, 330, 15, 55], [2215, 2125, 210, 11, 40], [2060, 2035, 360, 16, 60], [2830, 1835, 190, 10, 38]];          // (all along the edge where the two mouths of the lava meet the water: x, z, how high, how wide at the foot, seconds until it's gone)
export const STAND = [
  ...VENTS.map(([x, z, high, r0, life], i) => [x, z, 0, { high, slow: 13 + 3 * (i % 3), wind: 8 + 1.5 * (i % 3), hold: 11 + 2 * (i % 4), r0, grow: 0.17, spread: 0.19, pale: 0.86, life: 1.5 * life, k: 0.82, soft: 1 }]),
  [3000, -17200, 0, { high: 420, slow: 26, r0: 55, pale: 0.55, life: 160, k: 1, soft: 1 }], [6200, -17900, 0, { high: 340, slow: 26, r0: 45, pale: 0.50, life: 140, k: 1, soft: 1 }],
];
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function* build(kit) {
  const V = VOLCANO; V.heightAt = (x, z) => Math.max(0, kit.heightAt(x - MID, z - MID)); V.steams.length = 0; V.reset(); for (const [x, z, y, o] of STAND) V.steam({ x: x + MID, z: z + MID, y: Math.max(0, kit.heightAt(x, z)) + y, stays: true, ...o });
  const A = V.ashes ??= new Ashes(V); kit.scenery.volcano = V; kit.scenery.ashes = A; kit.scenery.ash = (x, y, z) => A.at(x, y, z);
  const u = kit.land.u; if (!u) return; const far = game.combat?.jet?.far ?? game.jet?.far; if (!far) return;
  let look = null; yield import('../eruption-look.js').then(m => { look = new m.EruptionLook({ T: kit.THREE, far, group: kit.group, own: t => kit.use(t), volcano: V, sunDir: u.uSunDir }); }); yield;
  const again = () => { V.reset(); A.reset(game.flight, game.combat); waves.length = 0; }; const waves = [];          // (waves: sound and shock on their way to him)
  kit.later(on('begin', again) ?? (() => {})); kit.later(on('end', () => A.reset(game.flight, game.combat)) ?? (() => {})); kit.later(() => { A.reset(game.flight, game.combat); if (game.combat) game.combat.torches = null; const S = game.scenery?.storm; if (S) { S.ash = 0; S.lent = 0; } if (lens !== 1 && game.post) game.post.dim = 1; });
  const play = (name, o) => game.sound?.play?.(name, o), eye = { x: 0, y: 0, z: 0 }, away = p => Math.hypot(near(p.x - eye.x), (p.y ?? 0) - eye.y, near(p.z - eye.z)), knock = k => { if (k > 0.001) game.rig?.knock?.(k); };
  kit.later(V.on((what, b) => {
    if (what === 'rumble') play('rumbleUp', { gain: smooth(16000, 3000, away(b)) * 0.8 + 0.2 });
    else if (what === 'blow') waves.push({ x: b.x, y: b.y, z: b.z, t: V.t + Math.min(4.5, away(b) / SOUND / 2.4), k: b.k });          // (twice as fast as sound is, and more: he has to know that this was it)
    else if (what === 'jet') { play('seaJet', { gain: smooth(9000, 800, away(b)) }); knock(0.02 * smooth(2500, 400, away(b))); }
    else if (what === 'near') play('bombFall', { gain: 0.9 });
    else if (what === 'land') { const d = Math.hypot(near(b.x1 - eye.x), b.y1 - eye.y, near(b.z1 - eye.z)); if (d < 7000) play('bombHit', { gain: 0.15 + 0.85 * smooth(6000, 500, d) }); knock(0.03 * smooth(1800, 250, d)); }
    else if (what === 'bolt') { const d = away(b.a); if (d < 5000) play('dryBolt', { gain: 0.15 + 0.85 * smooth(5000, 700, d) }); }
  }));
  // (the mountain goes by the fight's own clock, so that it stands still with it; where there is no fight, in a film or on the title, by the picture's)
  let ticked = 0, lens = 1; kit.later(on('tick', dt => { ticked = 0; V.update(dt); }) ?? (() => {}));
  const torches = [], burns = Array.from({ length: 5 }, () => ({ x: 0, y: 0, z: 0, r: 0, soft: 1 })); let shaken = 0, lit1 = false, wallD = 1e9;
  kit.each((camera, time, dt) => {
    const c = camera.position, t = V.t; eye.x = c.x; eye.y = c.y; eye.z = c.z; if (++ticked > 3 && !game.paused) V.update(dt); const S = game.scenery?.storm;
    for (let i = waves.length - 1; i >= 0; i--) if (V.t >= waves[i].t) { const w = waves[i], d = away(w); waves.splice(i, 1); play(d < 8500 ? 'eruption' : 'eruptionFar', { gain: d < 8500 ? 0.55 + 0.45 * smooth(8500, 2500, d) : 0.8 }); if (d < 9000) { shaken = Math.max(shaken, w.k * smooth(9500, 1800, d)); game.rig?.hit?.(0.05 * w.k * smooth(9000, 1500, d)); } V.tell('shock', w); }
    // the ground shakes before it, and goes on after it
    let k = 0; for (const b of V.blows) { const q = V.t - b.t0; if (q > -b.wait && q < 0) k = Math.max(k, 0.4 * (1 + q / b.wait) * smooth(9000, 1500, away(b))); } shaken *= Math.exp(-dt / 2.2); if (dt > 0 && Math.max(k, shaken) > 0.02) knock(0.006 * Math.max(k, shaken));
    if (game.started && game.flight) { const q = A.fly(dt, game.flight, game.combat, what => { if (what === 'cough') { game.toast?.('Ash in the engine. Get out of it', 'bad'); play('engineCough'); } else game.toast?.('Engine\'s clean again', 'good'); }); void q; }
    { const H = game.scenery?.heard; if (H) { H.ash = A.thick; H.mount = Math.max(smooth(7000, 1200, away(V.vent)) * 0.7, Math.min(1, V.hot * 1.2) * smooth(14000, 2500, away(V.vent))); const w = V.curtains[0]; H.curtain = w && w.k > 0.05 ? w.k * smooth(2600, 300, wallD) : 0; } }
    if (S) { S.ash = Math.max(A.thick * 0.85, 0.8 * look.within); S.lent = look.flash > 0.01 ? look.flash : 0; }
    // a stroke near by after dark: everything there is, for an instant, as bright as day (the iris: src/post.js; gentler for whoever has turned the shaking down). In thick ash it is dim
    { const b = V.bolts.at(-1), g = V.glim, gl = g ? g.k * flashAt((V.t - g.t0) / 1.5) : 0, d = b ? Math.hypot(near((b.a.x + b.b.x) / 2 - c.x), near((b.a.z + b.b.z) / 2 - c.z)) : 1e9, dark = game.scenery?.lamps ?? (kit.lamps?.value ?? 0), want = (1 - 0.38 * Math.max(A.thick, look.within)) * (1 + (1.9 * look.flash * smooth(12000, 3200, d) + 0.7 * gl) * Math.min(1, dark) * (0.45 + 0.55 * (game.rig?.feel ?? 1))); if (game.post && !game.boss?.filming && (Math.abs(want - 1) > 0.004 || lens !== 1)) { lens = Math.abs(want - 1) > 0.004 ? want : 1; game.post.dim = lens; const l = game.post.grade?.light, v = game.post.final?.u?.uLight?.value, q = Math.min(1, Math.max(0, lens - 1)); if (l && v) v.set(l[0] * (1 - 0.05 * q), l[1], l[2] * (1 + 0.07 * q)); }          /* (and blue, as lightning is) */ if (S?.world && (look.flash > 0.01 || gl > 0.01 || lit1)) { const q = look.flash > gl ? b : null; lit1 = look.flash > 0.01 || gl > 0.01; if (q) S.world.setFlash?.(c.x + near(q.a.x - c.x), q.a.y + 350, c.z + near(q.a.z - c.z), look.flash * 2.4, 1); else S.world.setFlash?.(g ? c.x + near(g.x - c.x) : 0, g?.y ?? 0, g ? c.z + near(g.z - c.z) : 0, gl * 2.0, 0.6); } }
    // what lights the smoke, his wings, the sea and the land after dark
    let n = 0; const give = (x, y, z, r, soft) => { if (n < burns.length) { const b = burns[n++]; b.x = c.x + near(x - c.x); b.y = y; b.z = c.z + near(z - c.z); b.r = r; b.soft = soft; } };
    if (V.hot > 0.01) give(V.vent.x, V.vent.y + 420, V.vent.z, 5.5e6 * V.hot * (0.85 + 0.15 * Math.sin(time * 9) * Math.sin(time * 5.3)), 4e5); for (const f of V.fountains) if (V.t < f.t1) give(f.x, f.y + f.high * 0.4, f.z, 900 * f.high * f.k * (0.85 + 0.15 * Math.sin(time * 11 + f.seed * 40)), f.high * f.high * 0.3);
    { const w = V.curtains[0]; if (w && w.k > 0.05) { let bd = 1e18, bx = 0, bz = 0, by = 0; const P = w.points; for (let i = 1; i < P.length; i++) { const ax = near(P[i - 1][0] - c.x), az = near(P[i - 1][1] - c.z), ex = near(P[i][0] - c.x) - ax, ez = near(P[i][1] - c.z) - az, q = Math.min(1, Math.max(0, -(ax * ex + az * ez) / (ex * ex + ez * ez || 1))), x = ax + ex * q, z = az + ez * q, d = x * x + z * z; if (d < bd) { bd = d; bx = x; bz = z; by = P[i][2] ?? 0; } } wallD = Math.sqrt(bd); give(c.x + bx, by + w.high * 0.35, c.z + bz, 4.2e5 * w.k * (0.88 + 0.12 * Math.sin(time * 13)), 9000); } }          // (the wall of fire: the piece of it next to him)
    torches.length = 0; for (let i = 0; i < n; i++) torches.push(burns[i]); if (game.combat) game.combat.torches = torches; look.see(camera, time); void t;
  });
}
