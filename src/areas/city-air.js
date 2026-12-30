// The air of Halcyon (LAMPS, round 44): what the city's lamps do to its sky, quarter by quarter (the haze low down, the clouds' bellies), and the clock of the lights. The country calls build(kit) as it builds its things.
import { CityLight } from '../city-light.js';
import { game, on } from '../game.js';
import { SKY } from './city-sky.js';
import { Fireworks } from '../fireworks.js';

const MID = 32768, near = d => d - 65536 * Math.round(d / 65536), smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function* build(kit) {
  // (LAND hangs the lights up with the country; whoever comes first makes them)
  const city = kit.scenery.city ??= {}, L = city.lights ??= new CityLight(); let glow = 1;
  const off = [on('end', () => L.reset())];          // (not at a mission's start: its class has put out what it wants out by then)
  kit.later(() => { for (const f of off) f?.(); L.reset(); });
  // the fireworks (src/fireworks.js): there for whoever calls for them, game.scenery.fireworks; their picture is fetched with the first shell
  const F = kit.scenery.fireworks = new Fireworks(), P = game.combat; let look = null, asked = false; if (P) P.fireworks = F; kit.later(() => { F.clear(); look?.end(); if (P?.fireworks === F) P.fireworks = null; }); kit.later(on('end', () => F.clear()) ?? (() => {}));
  const eye = { x: 0, y: 0, z: 0 }, away = s => Math.hypot(near(s.x - eye.x), s.y - eye.y, near(s.z - eye.z)); let upT = -9, bigT = -9;
  const booms = [];
  kit.later(F.on((what, s) => {
    if (!asked && kit.land.u) { asked = true; import('../fireworks-look.js').then(m => { look = new m.FireworksLook({ T: kit.THREE, group: kit.group, own: t => kit.use(t), noise: kit.land.u.uNoise, F }); }).catch(e => console.warn('The fireworks did not come:', e)); }
    if (what === 'clear') { booms.length = 0; return; } const d = away(s), S = game.sound; if (what === 'up') { if (d < 2500 && F.t - upT > 1.2) { upT = F.t; S?.play?.('rocketUp', { gain: 0.6 * smooth(2500, 300, d), pos: s }); } }
    else if (d < 9000 && F.t - bigT > (s.great ? 0 : 0.35)) { bigT = F.t; const g = (s.great ? 1 : 0.6) * (0.15 + 0.85 * smooth(7000, 500, d)), at = F.t + Math.min(2.2, d / 1100); booms.push({ at, g, x: s.x, y: s.y, z: s.z }); }
  }));
  // the people's lights (src/people-lights.js): game.scenery.people(P) shows them, people(null) takes them away. Mission 68 makes them
  let crowd = null, asks = 0; kit.scenery.people = P2 => { const n = ++asks; crowd?.mesh && (crowd.mesh.visible = false); if (!P2) { crowd = null; return; } import('../people-lights-look.js').then(m => { if (n !== asks || !kit.group) return; crowd = new m.PeopleLook({ T: kit.THREE, group: kit.group, own: t => kit.use(t), P: P2 }); }).catch(e => console.warn('The people\'s lights did not come:', e)); }; kit.later(() => { asks++; crowd = null; });
  // the fog of 69 can be torn (metres from the country's middle): game.scenery.fog.tear(x, z, r, k = 1): a hole that opens within half a second as long as somebody asks for it, and closes by itself in four; six at a time.
  // fog.at(x, z, y): how thick it is there, 0 to 1 (0 under every other sky)
  const holes = Array.from({ length: 6 }, () => ({ x: 0, z: 0, r: 100, k: 0, want: 0, asked: 9 })), W9 = game.world, tears = W9?.field?.uTears; kit.later(() => { if (tears) tears.value = 0; });
  kit.scenery.fog = {
    tear(x, z, r = 120, k = 1) { let h = null, bd = 1e9; for (const q of holes) if (q.k > 0.01 || q.asked < 0.5) { const d = Math.hypot(q.x - x, q.z - z); if (d < 0.8 * Math.max(r, q.r) && d < bd) { bd = d; h = q; } } h ??= holes.reduce((a, b) => (b.k - b.asked < a.k - a.asked ? b : a)); if (h.k < 0.03) { h.x = x; h.z = z; h.r = r; } h.x += (x - h.x) * 0.25; h.z += (z - h.z) * 0.25; h.r += (r - h.r) * 0.1; h.want = k; h.asked = 0; return h; },
    at(x, z, y = 30) { return kit.lend.sky?.() === 'seafog' && W9?.cloudAt ? Math.min(1, 2.2 * W9.cloudAt(x + MID, Math.max(8, y), z + MID)) : 0; },
  };
  const tearing = dt => { let any = 0; for (let i = 0; i < 6; i++) { const h = holes[i]; h.asked += dt; if (h.asked > 0.25) h.want = 0; h.k += Math.max(-dt / 4, Math.min(dt / 0.6, h.want - h.k)); if (h.k > 0.004) any = 1; if (tears) W9.field.uTear.value[i].set(h.x + MID, h.z + MID, h.r, Math.max(0, h.k)); } if (tears) tears.value = any; };
  const share = [['stacks', 0.42], ['glasshouse', 0.22], ['oldwater', 0.12], ['ironside', 0.08], ['terraces', 0.06], ['suburbs', 0.10]];          // (who lights the cloud over the middle of it)
  let ticked = 0; kit.later(on('tick', dt => { ticked = 0; L.update(dt); F.update(dt); }) ?? (() => {}));
  kit.each((camera, time, dt) => {
    if (++ticked > 3 && !game.paused) { L.update(dt); F.update(dt); } L.night = Math.max(L.least ?? 0, Math.min(1, kit.lamps.value / 7) * (0.16 + 0.84 * smooth(4, 9, kit.land.u?.uAmbK?.value ?? 9)));          // (the game tells its lamps up to 7; and while there's day in the sky a lamp is only a sixth of what it is by night. The clock is the fight's own, so that a pause holds the dark where it is; in a film or on the title by the picture's)
    let k = 0; for (const [q, w] of share) k += w * L.of(q); k *= L.all; glow += (k - glow) * Math.min(1, 3 * dt);
    const sky = SKY[kit.lend.sky?.()], v = game.world?.cloudPass?.u?.uTownA?.value, g = sky?.cloud?.thin ? sky.cloud.glow : 0; if (v && g && !game.world.meet) v.w = 0.32 * g * glow;
    city.glow = glow; const c = camera.position; eye.x = c.x; eye.y = c.y; eye.z = c.z;
    for (let i = booms.length - 1; i >= 0; i--) if (F.t >= booms[i].at) { const b = booms[i]; booms.splice(i, 1); game.sound?.play?.('fireworkBig', { gain: b.g, pos: b }); }
    tearing(dt); look?.see(camera, game.renderer?.domElement?.height ?? 780);
    crowd?.see(camera, game.renderer?.domElement?.height ?? 780);
    // (what lights roofs and walls: the two strongest)
    { let a = null, b = null; for (const l of F.lights) if (l.k > 0.02) { if (!a || l.k > a.k) { b = a; a = l; } else if (!b || l.k > b.k) b = l; } const f = L.flash, q = L.flashC; for (let i = 0; i < 2; i++) { const l = i ? b : a, o = i * 4, h = i * 3; f[o + 3] = l ? 0.5 * l.k : 0; if (l) { f[o] = near(l.x - MID); f[o + 1] = l.y; f[o + 2] = near(l.z - MID); q[h] = l.c[0]; q[h + 1] = l.c[1]; q[h + 2] = l.c[2]; } } }
  });
  yield;
}
