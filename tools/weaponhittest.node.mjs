// Checks round eleven's hits in plain Node, no browser: how a hurt jet shows it, stage by stage; the crews that get out and
// that nothing can aim at them; smoke that lasts ten seconds and never runs out of trails; the readouts' flicker; and that no
// missile, ours or theirs, goes through the real islands, the walls of the gorge or its arches.
// usage: node tools/weaponhittest.node.mjs
import * as THREE from 'three';
import { Flight } from '../src/flight.js';
import { Combat, PLAYER_TARGET } from '../src/combat.js';
import { stageOf } from '../src/hits.js';
import { badness, cutOut } from '../src/hurt-show.js';
import { chuteShape, crewShape } from '../src/chutes.js';
import { buildIslands, heightAt, landBetween } from '../src/island-shape.js';
import { archAt, publish, airMesh, arches } from '../src/gorge.js';
const dt = 1 / 60;
let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
let n = 3; const seed = k => { n = k * 7919; };
Math.random = () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false };
function fight(ground = null) {
  const flight = new Flight({ pitch: 0 });
  const world = { noise: null, cloudAt: () => 0, cloudBetween: () => 0, shared: { uSunDir: { value: new THREE.Vector3(0.3, 0.8, 0.5).normalize() } } };
  const c = new Combat({ jet: { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() }, world, flight });
  const news = []; c.onEvent = (name, a, b) => news.push([name, a, b]);
  c.setEnabled(false); c.ground = ground; c.convoys = false;
  const F = { flight, c, news, now: 0, input: { ...still } }, camera = new THREE.PerspectiveCamera(60, 2, 1, 60000);
  F.step = (secs, each) => { for (let i = 0; i < Math.round(secs * 60); i++) { flight.update(dt, F.input); if (flight.shift.lengthSq() > 0) c.shift(flight.shift); c.update(dt, F.input, F.now); F.now += dt; each?.(); } };
  F.draw = () => { camera.position.copy(flight.pos).addScaledVector(flight.forward, -20); camera.lookAt(flight.pos); camera.updateMatrixWorld(); c.prepare(camera); };
  F.at = (x, y, z) => new THREE.Vector3(x, y, -z).applyQuaternion(flight.quat).add(flight.pos);
  return F;
}
// ---- stages
{
  seed(5);
  const F = fight(), c = F.c; F.flight.pos.y = 3000;
  const [e] = c.spawn(1, { hold: 999 }), hold = () => { e.pos.copy(F.at(350, 0, 400)); };
  const seen = [];
  for (const h of [1, 0.7, 0.45, 0.2]) { e.hp = e.maxHp * h; F.step(2, () => { hold(); F.draw(); }); const T = c.trails.items[e.trail]; seen.push([stageOf(e), e.trail >= 0 ? T.shade : null, e.trail >= 0 ? T.w1 : 0, Math.abs(e.droop ?? 0)]); }
  check('a jet unhurt trails nothing; then white, then black, then thicker and blacker', seen[0][1] === null && seen[1][1] >= 1 && seen[2][1] < 0.2 && seen[3][1] < seen[2][1] && seen[1][2] < seen[2][2] && seen[2][2] < seen[3][2], JSON.stringify(seen.map(s => [s[0], s[1]])));
  check('only at the last does a wing drop', seen[2][3] < 0.01 && seen[3][3] > 0.12, `${Math.round(seen[3][3] * 57)} degrees`);
  check('and scraps come off it', c.bits.some(b => b.alive));
  e.hp = 1; F.step(0.2, hold);
  // the gun, all the way: what it costs in puffs and scraps, and does the pool hold
  let most = 0, bits = 0; const [g] = c.spawn(1, { kind: 'heavy', hold: 999 }); F.input.gun = true;
  F.step(4, () => { if (g.alive) g.pos.copy(F.at(0, 0, 420)); most = Math.max(most, c.parts.filter(p => p.alive).length); bits = Math.max(bits, c.bits.filter(b => b.alive).length); F.draw(); });
  check('a long burst into a heavy fits in the pools', most > 10 && most < 260 && bits < 60, `${most} puffs, ${bits} pieces at most`);
}
// ---- crews
{
  seed(11);
  const F = fight(), c = F.c; F.flight.pos.y = 2500; let out = 0, shot = 0, open = 0, low = 1e9;
  for (let r = 0; r < 12; r++) { const [e] = c.spawn(1, { hold: 999 }); e.pos.copy(F.at(0, 100, 900)); e.hp = 1; c._hitEnemy(e, 60, 'missile'); shot++; F.step(3.2); }
  out = F.news.filter(x => x[0] === 'eject').length;
  check('some of the crews get out, not all', out >= 2 && out <= 10, `${out} of ${shot}`);
  c.chutes.clear(); const [f] = c.spawnFriends(1); f.hp = 1; c._hitFriend(f, 99); F.step(0.9);
  const k = c.chutes.items.find(x => x.alive);
  check('a friend always does', !!k);
  let fell = 0; F.step(8, () => { if (k.alive && k.age > 5) { open++; low = Math.min(low, -k.vel.y); fell = Math.max(fell, -k.vel.y); } });
  check('the parachute opens and lets them down slowly', open > 100 && low > 4 && fell < 9, `${low.toFixed(1)} to ${fell.toFixed(1)} m/s`);
  F.draw(); check('it is drawn, and it is nobody\'s target', c.chutes.cloth.count >= 1 && c.chutes.crew.count >= 1 && !c.enemies.some(e => e.alive) && !c._sorted().length);
  c.chutes.clear(); F.draw(); F.draw(); F.draw(); F.draw(); F.draw(); F.draw();
  check('nothing is drawn for them when there are none', !c.chutes.cloth.visible && !c.chutes.crew.visible);
  const tris = g => g.attributes.position.count / 3; console.log(`   a parachute ${tris(chuteShape())} triangles, its crew ${tris(crewShape())}`);
}
// ---- smoke
{
  const F = fight(), c = F.c; F.flight.pos.y = 3000; F.step(0.5);
  const at = F.flight.pos.clone(), m = c._offRail(c._launch(at, new THREE.Vector3(0, 0, -1), 300, null, true)); m.life = 2; F.step(2.6, F.draw);
  const own = c.ribbons.items.find(r => r.used && r.life >= 9);
  let secs = 0; while (own.used && secs < 20) { F.step(0.25, F.draw); secs += 0.25; }
  check('a missile\'s smoke hangs about ten seconds', secs > 6.5 && secs < 11, `${secs.toFixed(1)} s after it had gone`);
  for (let i = 0; i < 40; i++) { const k = c.ribbons.open(10, 0.4, 4, 0.7); c.ribbons.feed(k, at, F.now); c.ribbons.close(k); }
  F.draw(); check('with every trail in use the oldest is given up for the new one', c.ribbons.open(10, 0.4, 4, 0.7) >= 0);
}
// ---- the player's readouts
{
  const share = d => { let k = 0; const N = 60 * 120; for (let i = 0; i < N; i++) if (cutOut(i / 60, badness(d), 99)) k++; return k / N; };
  check('the display flickers over half damage, more when it is worse, and can always be read', share(40) === 0 && share(60) > 0.005 && share(90) > share(60) && share(90) < 0.09, `${(share(60) * 100).toFixed(1)}% and ${(share(90) * 100).toFixed(1)}% of the time`);
}
// ---- rock
{
  const islands = buildIslands(), isl = islands.find(i => i.kind === 'gorge'); let asked = 0;
  const ground = (x, z) => { asked++; return heightAt(islands, x, z); }, line = publish(isl, ground, airMesh((x, z) => ground(isl.x + x, isl.z + z)).falls);
  const wrap = d => d - 65536 * Math.round(d / 65536), arch = (x, y, z) => !!archAt(wrap(x - isl.x), y, wrap(z - isl.z), 1);
  let top = 0; for (const s of islands) for (const h of s.h) top = Math.max(top, h);
  check('no land stands higher than missiles start to look for it', top < 1500, `${Math.round(top)} m`);
  const F = fight(ground), c = F.c; c.arch = arch; c.landBetween = (a, b) => landBetween(islands, a, b);
  let through = 0, struck = 0, off = 0, shots = 0, dust = 0;
  const fly = (pos, dir, target, mine, speed, fps) => {
    const m = c._launch(pos, dir, speed, target, mine); if (!m) return;
    shots++; m.life = 6; let inside = 0; const h = 1 / fps;
    for (let i = 0; i < 6 * fps && m.alive; i++) {
      c.now += h; c._missile(m, h);
      if (m.alive && (ground(m.pos.x, m.pos.z) > m.pos.y + 3 || arch(m.pos.x, m.pos.y, m.pos.z))) inside++;
    }
    if (inside) through++;
    const g = ground(m.pos.x, m.pos.z); if (F.news.some(x => x[0] === 'rock')) { struck++; const wall = [[20, 0], [-20, 0], [0, 20], [0, -20], [14, 14], [-14, 14], [14, -14], [-14, -14], [0, 0]].some(([x, z]) => ground(m.pos.x + x, m.pos.z + z) > m.pos.y - 6) || archAt(wrap(m.pos.x - isl.x), m.pos.y, wrap(m.pos.z - isl.z), 26); if (!wall) off++; if (c.parts.some(p => p.alive && p.kind === 'dust')) dust++; }
    F.news.length = 0; for (const p of c.parts) p.alive = false;
  };
  const prey = { alive: true, pos: new THREE.Vector3(), vel: new THREE.Vector3(), k: { spoof: 0 }, flared: 0, hp: 1e9, maxHp: 1e9, ship: true, site: true, size: 1, kind: 'gun' };
  for (const p of line) for (const s of [-1, 1]) for (const fps of [30, 60]) {
    const a = p.heading + s * (0.5 + 1.1 * Math.random()), dir = new THREE.Vector3(Math.cos(a), (Math.random() - 0.4) * 0.3, Math.sin(a)).normalize(), from = new THREE.Vector3(p.x, 60 + Math.random() * 120, p.z);
    prey.pos.copy(from).addScaledVector(dir, 2500);
    fly(from, dir, prey, true, 1500, fps);                                              // ours, after something behind the wall
    F.flight.pos.copy(prey.pos); F.flight._sync?.(); c.player.dead = false; c.player.damage = 0;
    fly(from, dir, PLAYER_TARGET, false, 700, fps);                                      // theirs, after the player behind it
  }
  check('none goes through the walls of the gorge, ours or theirs, at 30 and 60 frames a second', through === 0 && shots > 300 && struck > shots * 0.6, `${shots} fired, ${struck} into the rock, ${through} through`);
  check('and the burst is on the rock, with dust', off < struck * 0.01 && dust === struck, `${off} away from it`);
  let bar = 0; for (const a of arches) { struck = 0; const y = 0.5 * (line.arches[arches.indexOf(a)].top + line.arches[arches.indexOf(a)].under); fly(new THREE.Vector3(isl.x + a.x + a.nz * 600, y, isl.z + a.z - a.nx * 600), new THREE.Vector3(-a.nz, 0, a.nx), null, true, 900, 60); bar += struck; }
  check('an arch stops one flown at its bar', bar === arches.length);
  // hills: straight across every island at half its height
  through = 0; shots = 0; struck = 0;
  for (const s of islands) for (let i = 0; i < 6; i++) { let h = 0; for (const v of s.h) h = Math.max(h, v); const a = i * 1.05, d = s.radius; if (h < 60) continue; fly(new THREE.Vector3(s.x - Math.cos(a) * d, Math.max(30, h * 0.3), s.z - Math.sin(a) * d), new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), null, true, 1000, 30); }
  check('nor through any hill on any island', through === 0 && struck > shots * 0.4, `${shots} fired, ${struck} struck`);
  // what looking costs: thirty missiles low over the land for a second
  const t0 = performance.now(); asked = 0; let steps = 0; for (let j = 0; j < 60; j++) for (let i = 0; i < 30; i++) { const m = c.missiles[i]; if (!m.alive) { const p = line[i]; c._launch(new THREE.Vector3(p.x, 60, p.z), new THREE.Vector3(1, 0, 0), 900, null, true, true); continue; } m.life = 5; c._missile(m, dt); steps++; }
  console.log(`   ${steps} missile steps in the gorge: ${(asked / Math.max(steps, 1)).toFixed(1)} looks at the ground each, ${((performance.now() - t0) / Math.max(steps, 1) * 1000).toFixed(1)} microseconds each`);
}
console.log(fails ? `${fails} failed` : 'all passed'); process.exit(fails ? 1 : 0);
