// The station in the snow in plain Node: its shapes, its parts in the real fight, how the domes come in, and what a pass costs.
//   node tools/stationtest.node.mjs
import * as THREE from 'three';
import { game } from '../src/game.js';
import { Flight } from '../src/flight.js';
import { Combat } from '../src/combat.js';
import * as S from '../src/hideout-station-shape.js';
import { CRANKED } from '../src/hideout-station.js';

const dt = 1 / 60, still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false }; let fails = 0, passed = 0;
const tri = g => g.index.count / 3, check = (name, ok, extra = '') => { if (ok) passed++; else fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const AT = { x: 61336.9, y: 64, z: 10333.5, heading: 0.633 }, stood = [], far = Math.hypot;          // (as WORLD gives it, with the same plan)
{ const c = Math.cos(AT.heading), s = Math.sin(AT.heading); AT.pads = S.PLAN.map(([what, x, z]) => ({ what, x: AT.x + x * c + z * s, z: AT.z - x * s + z * c, y: 64 })); }
const ground = (x, z) => (far(x - AT.x, z - AT.z) < 420 ? 64 : 0);
game.scenery = { north: { station: AT, standIns: v => stood.push(v) } };
{
  const p = S.PLAN.map(([what, x, z]) => ({ what, x, z, y: 0 })), near = S.buildStation(p), simple = S.buildStation(p, true), shell = S.buildShells(p.filter(q => q.what === 'dome')), mast = S.buildMast(), all = [near, simple, shell, mast];
  check('triangles', tri(near) < 7500 && tri(simple) < 750 && tri(shell) < 700 && tri(mast) < 400, `${tri(near)} near, ${tri(simple)} far, the two shells ${tri(shell)}, the mast ${tri(mast)}`);
  check('no broken numbers', all.every(g => [...g.attributes.position.array, ...g.attributes.normal.array].every(Number.isFinite)));
}
function fight(level = 'normal') {
  const flight = new Flight({ pitch: 0 }), jet = { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() }, combat = new Combat({ jet, world: { noise: null, cloudAt: () => 0, cloudBetween: () => 0 }, flight }), news = [], g = { flight, combat, news, now: 0 };
  combat.ground = ground; combat.onEvent = (name, a, b) => news.push({ name, a, b }); combat.setEnabled(false); combat.setLevel(level); combat.reset(); combat.player.invuln = 1e9;
  g.step = (n = 1) => { for (let i = 0; i < n; i++) { flight.pos.copy(g.at ?? flight.pos); combat.player.pos.copy(flight.pos); combat.update(dt, still, g.now); g.now += dt; } }; g.count = n => news.filter(q => q.name === n).length; g.stand = (x, y, z) => { g.at = flight.pos.clone().set(x, y, z); }; g.stand(AT.x, 900, AT.z - 3000);
  return g;
}
{
  const g = fight(), c = g.combat, H = c.station, cam = new THREE.PerspectiveCamera(), r = c.spawnStation({ radio: false, after: 2 });
  check('ten sites, two of them domes', r.sites.length === 10 && r.domes.length === 2 && r.posts.length === 6 && r.power?.kind === 'power' && r.mast?.kind === 'mast' && c.sitesAlive === 10 && g.count('station') === 1, JSON.stringify(H.left));
  check('the land takes its own domes away', stood.at(-1) === false); g.step(30);
  check('every one stands where the land says, on level ground', r.domes.every((e, i) => { const p = AT.pads.filter(q => q.what === 'dome')[i]; return far(e.pos.x - p.x, e.pos.z - p.z) < 0.05 && Math.abs(e.pos.y - 64 - S.DOME.y) < 0.01; }));
  c._hitEnemy(r.domes[0], 9999); check('after: 2, the domes cannot be hurt yet', r.domes[0].alive && r.domes[0].shut); c._hitEnemy(r.posts[0], 9999); c._hitEnemy(r.posts[1], 9999); g.step(2); check('two posts gone: now they can', !r.domes[0].shut);
  const P = () => H.shell.geometry.attributes.position.array, rest = P().slice(); c._hitEnemy(r.domes[0], r.domes[0].hp * 0.45); g.step(240); let moved = 0; for (const p of H.panels) if (p.down) moved++; check('hurt, it loses panels', moved > 4 && moved < 20 && r.domes[0].alive, `${moved} on the ground`);
  c._hitEnemy(r.domes[0], 9999); g.step(2); check('a dome lost is told once, with one left', g.count('station:dome') === 1 && g.news.find(n => n.name === 'station:dome').b === 1 && g.count('station:down') === 0);
  g.step(420); let high = 0, own = 0, wide = 0; for (const p of H.panels) { const y = P()[p.at * 3 + 1]; if (p.dome === 0) { own++; if (y > 6) high++; if (Math.hypot(p.mid.x + p.off.x, p.mid.z + p.off.z) > 40) wide++; } else if (Math.abs(y - rest[p.at * 3 + 1]) > 0.01) high++; }
  { let two = 0; for (const p of H.panels) for (const [a, b] of [[0, 3], [1, 5], [2, 4]]) for (let k = 0; k < 3; k++) if (Math.abs(P()[(p.at + a) * 3 + k] - P()[(p.at + b) * 3 + k]) > 1e-3) two++; check('a panel keeps both its sides together', two === 0); }
  check('it has fallen in, and the other stands', high === 0 && wide === 0 && H.busy <= 0, `${own} panels down`);
  c._hitEnemy(r.power, 9999); g.step(150); check('no power: dark, and the guns left shoot wider', g.count('station:dark') === 1 && H.lights.value === 0 && r.posts.filter(e => e.alive && e.kind === 'gun').every(e => e.k === CRANKED));
  c._hitEnemy(r.mast, 9999); g.step(900); check('the mast goes over', H.fallen && Math.abs(H.tilt - 1.55) < 0.01);
  c._hitEnemy(r.domes[1], 9999); g.step(3); check('both gone: station:down, once', g.count('station:down') === 1 && g.count('station:dome') === 2);
  cam.position.copy(H.pos).y += 300; H.draw(cam); const a = H.meshes.filter(m => m.visible).length; cam.position.y += 6000; H.draw(cam); const b = H.meshes.filter(m => m.visible).length; check('draw calls', a <= 5 && b <= 3, `${a} near, ${b} far (and the sites' own)`);
  c.reset(); check('cleared away, and the land has its own back', !H.on && c.sitesAlive === 0 && stood.at(-1) === true && H.meshes.every(m => !m.visible));
  const again = c.spawnStation({ radio: false, guns: 2, launchers: 0 }); check('sent again it is whole; so many guns, no launchers', again.posts.length === 2 && P().every((v, i) => Math.abs(v - rest[i]) < 1e-4));
  // solid
  const D = H.domes[0].p, pass = (y, off) => { const n0 = g.count('crash'); c.player.dead = false; c.player.invuln = 0; H.was.set(1e6, 0, 0); for (let z = -60; z <= 60; z += 4) { H.world([D.x + off, y, D.z + z], c.player.pos); H._touch(); } c.player.invuln = 1e9; return g.count('crash') - n0; };
  check('a jet into a dome is the end of it, one over it is not', pass(12, 0) > 0 && pass(34, 0) === 0 && pass(12, 24) === 0);
  let each = 1e9; for (let q = 0; q < 10; q++) { const t = performance.now(); for (let i = 0; i < 200; i++) { H.update(dt); H.draw(cam); } each = Math.min(each, (performance.now() - t) / 200); } check('script a frame', each < 0.05, `${each.toFixed(3)} ms`);
  { let most = 1e9; for (let q = 0; q < 4; q++) { H._restore(); H.domes[1].lost = false; H._fall(H.domes[1]); const t = process.cpuUsage().user; for (let i = 0; i < 200; i++) H.update(dt); most = Math.min(most, (process.cpuUsage().user - t) / 200000); } check('while a dome comes in', most < 0.4, `${most.toFixed(3)} ms a frame`); }
  check('nowhere to put it: nothing happens', (() => { const k = game.scenery; game.scenery = null; const v = c.spawnStation(); game.scenery = k; return v === null; })());
}
for (const level of ['easy', 'normal', 'hard']) { // straight over it at 120 m above the ground, 250 m/s, from 5 km out to 3 km past, no dodging: every hit counted
  let all = 0, worst = 0; const N = 8, by = {};
  for (let n = 0; n < N; n++) {
    const g = fight(level), c = g.combat; let hit = 0; c._hurt = (a, why) => { hit += a; by[why] = (by[why] ?? 0) + a / N; }; const r = c.spawnStation({ radio: false }), a = n * 0.5 - 1.5; c.player.invuln = 0; g.flight.heading = AT.heading + a;
    const fx = -Math.sin(AT.heading + Math.PI + a), fz = -Math.cos(AT.heading + Math.PI + a); g.flight._sync?.();
    for (let i = 0; i < 32 / dt; i++) { const s = -5000 + i * dt * 250; g.stand(AT.x + fx * s, 184, AT.z + fz * s); c.player.vel.set(fx * 250, 0, fz * 250); g.step(); }
    all += hit / N; worst = Math.max(worst, hit); void r;
  }
  check(`a pass straight over it, never dodging, on ${level}`, level === 'hard' || worst < 100, `${all.toFixed(0)}% of its armour, ${worst.toFixed(0)}% at worst (${Object.entries(by).map(([k, v]) => `${k} ${v.toFixed(0)}`).join(', ')})`);
}
console.log(`station: ${passed} passed, ${fails} failed`); process.exit(fails ? 1 : 0);
