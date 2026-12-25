// The Underquay in plain Node: its shapes, where it stands on the real island, and what happens there in the real fight.
//   node tools/hideouttest.node.mjs
import * as THREE from 'three';
import { Flight } from '../src/flight.js';
import { Combat } from '../src/combat.js';
import { buildIslands, heightAt, landBetween } from '../src/island-shape.js';
import { airMesh, publish } from '../src/gorge.js';
import * as S from '../src/hideout-shape.js';
import { GATES } from '../src/hideout.js';

const dt = 1 / 60; let fails = 0, passed = 0;
const check = (name, ok, extra = '') => { if (ok) passed++; else fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const islands = buildIslands(), isl = islands.find(i => i.kind === 'gorge'), ground = (x, z) => heightAt(islands, x, z), gorge = publish(isl, ground, airMesh((x, z) => ground(isl.x + x, isl.z + z)).falls);
const still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false }, tri = g => g.index.count / 3;

// ---- shapes
const L = S.layout(gorge, ground), shapes = { dock: [S.buildDock(), S.buildDock(true), 5200, 300], nest: [S.buildNest(), S.buildNest(true), 1100, 130], bridge: [S.buildBridge(L.bridge.half, L.bridge.deck), S.buildBridge(L.bridge.half, L.bridge.deck, true), 3000, 450], gate: [S.buildGate(), S.buildGate(), 750, 750] };
for (const [name, [near, far, most, mostFar]] of Object.entries(shapes)) {
  check(`${name}: triangles`, tri(near) <= most && tri(far) <= mostFar, `${tri(near)} near, ${tri(far)} far`);
  check(`${name}: no broken numbers`, [near, far].every(g => [...g.attributes.position.array, ...g.attributes.normal.array, ...g.attributes.color.array].every(Number.isFinite)));
}
// ---- where it stands
const kinds = L.posts.reduce((o, p) => (o[p.kind] = (o[p.kind] ?? 0) + 1, o), {});
check('six guns, three launchers and a radar find their places', kinds.gun === 6 && kinds.missile === 3 && kinds.radar === 1, JSON.stringify(kinds));
check('each shelf lies on its ledge: neither buried nor in the air', L.posts.every(p => { const h = ground(p.x, p.z); return p.y - h > -0.5 && p.y - h < 9; }), L.posts.map(p => (p.y - ground(p.x, p.z)).toFixed(1)).join(' '));
check('guns between 60 and 130 m up, the rim over 300', L.posts.every(p => (p.rim ? p.y > 300 : p.y > 60 && p.y < 130)));
check('no two closer than 150 m', L.posts.every((p, i) => L.posts.every((q, j) => j <= i || Math.hypot(p.x - q.x, p.z - q.z) > 150)));
const b = L.bridge, end = s => ground(b.x + Math.cos(b.heading) * s * b.half, b.z - Math.sin(b.heading) * s * b.half);
check('the bridge reaches from ledge to ledge', [1, -1].every(s => end(s) > b.deck - 30 && end(s) < b.deck + 8), `${(b.half * 2).toFixed(0)} m, ${end(1).toFixed(0)} and ${end(-1).toFixed(0)} m under its ends`);
let under = true; for (let x = -90; x <= 90; x += 10) for (let y = 40; y <= 86; y += 4) if (S.bridgeSolid(x, y, 0, b.half, b.deck, 3)) under = false;
check('room to fly under it, 180 m wide and up to 86 m', under && S.bridgeSolid(0, b.deck - 4, 0, b.half, b.deck));
const d = L.dock, at = (x, z) => ground(d.x + x * Math.cos(d.heading) + z * Math.sin(d.heading), d.z - x * Math.sin(d.heading) + z * Math.cos(d.heading));
check('the mouth stands over water and its back is in the cliff', at(0, 0) <= 0 && at(0, 40) < 3 && at(0, 150) > 90, [0, 40, 80, 120, 150].map(z => at(0, z).toFixed(0)).join(' '));
check('solid: shut gates, rock, piers; open: the hall once they swing', S.dockSolid(0, 20, 0, 0, 0) && !S.dockSolid(0, 20, 0, 0, 1) && !S.dockSolid(0, 25, 40, 0, 1) && S.dockSolid(33, 20, 3, 0, 1) && S.dockSolid(0, 60, 60, 0, 1) && S.dockSolid(24.5, 20, -12, 0, 0.8) === S.dockSolid(-24.5, 20, -12, 0, 0.8));

// ---- the fight
function fight() {
  const flight = new Flight({ pitch: 0 }), jet = { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() }, combat = new Combat({ jet, world: { noise: null, cloudAt: () => 0, cloudBetween: () => 0 }, flight }), news = [], g = { flight, combat, news, now: 0 };
  combat.onEvent = (name, a, x, y) => { if (/^hideout|^kill|^crash|launch/.test(name)) news.push({ name, a, x, y, t: g.now }); };
  combat.ground = ground; combat.landBetween = (p, q) => landBetween(islands, p, q); combat.setEnabled(false); combat.setLevel('normal'); combat.reset(); combat.player.invuln = 1e9;
  g.put = (x, y, z, heading) => { flight.pos.set(x, y, z); flight.quat.setFromAxisAngle(new THREE.Vector3(0, 1, 0), heading); flight._read?.(); combat.player.pos.copy(flight.pos); };
  g.step = (n = 1) => { for (let i = 0; i < n; i++) { combat.update(dt, still, g.now); g.now += dt; } }; g.count = n => news.filter(q => q.name === n).length;
  return g;
}
{
  const g = fight(), c = g.combat, H = c.hideout, arm = gorge.arms[0].line, view = arm[9];
  check('nowhere to put it: nothing happens', c.spawnHideout({ gorge: null }) === null && !H.on);
  g.put(view.x, 120, view.z, d.heading + Math.PI); c.player.pos.copy(g.flight.pos);
  const r = c.spawnHideout({ gorge, radio: false });
  check('spawnHideout gives eleven sites, the ship one of them', r.sites.length === 11 && c.sitesAlive === 11 && r.ship.kind === 'dock' && g.count('hideout') === 1, JSON.stringify(H.left));
  g.step(30); const ship = r.ship, hp = ship.hp;
  check('the sites stay on their shelves', H.posts.every(({ p, e }) => Math.abs(e.pos.y - p.y - e.k.aim) < 0.01));
  c._hitEnemy(ship, 9999); check('shut gates: the ship cannot be hurt', ship.alive && ship.hp === hp && ship.shut);
  g.step(1200); check('the gates stay shut while its guns stand', H.gate === 0 && g.count('hideout:gates') === 0);
  // a missile against shut gates bursts on them
  const shoot = () => { const from = H._world([0, 24, -900], new THREE.Vector3()), dir = H._world([0, 11, 36], new THREE.Vector3()).sub(from).normalize(); c._launch(from, dir, 300, ship, true); };
  shoot(); g.step(240); check('a missile bursts on shut gates', ship.hp === hp && !c.missiles.some(m => m.alive && m.mine), `${g.count('launch')} launched`);
  for (const { e } of H.posts.slice(0, GATES.after)) c._hitEnemy(e, 9999);
  check('each site lost is a kill like any other', g.count('kill') === GATES.after && H.gone === GATES.after);
  g.step(60); check('three gone and a jet coming up the gorge low: the gates open', g.count('hideout:gates') === 1 && H.going);
  g.step(180); check('and are open three seconds later', H.gate === 1 && !ship.shut);
  shoot(); g.step(240); check('a missile goes in through them and hits the ship', ship.hp < hp, `${hp} to ${ship.hp}`);
  g.step(60 * 9); check('then they shut again', H.gate < 1 && g.news.filter(n => n.name === 'hideout:gates').at(-1).a === false);
  H.open(); g.step(200); const score = c.player.score; c._hitEnemy(ship, 9999); g.step(400);
  check('the ship gone: hideout:down once, a kill, and its points', g.count('hideout:down') === 1 && !ship.alive && c.player.score >= score + 1200 && H.torn);
  // what is solid
  c.player.invuln = 0; c.player.damage = 0; c.player.dead = false; H.wasB.set(1e6, 0, 0);
  const across = (y, z) => c.player.pos.copy(H._from(L.bridge, [0, y, z], new THREE.Vector3()));
  for (let z = -30; z <= 30; z += 4) { across(60, z); H._near(); H._touch(); } check('under the bridge: nothing', g.count('crash') === 0);
  H.wasB.set(1e6, 0, 0); for (let z = -30; z <= 30; z += 4) { across(b.deck - 4, z); H._touch(); } check('into it: the end of the jet', g.count('crash') === 1 && c.player.dead);
  c.reset(); check('cleared away with everything else', !H.on && c.sitesAlive === 0);
}
{ // a straight run at 110 m, from the gorge's bend to the gates, never dodging: hard, not hopeless
  let all = 0, worst = 0; const arm = gorge.arms[0].line, near = gorge.findIndex(p => Math.hypot(p.x - arm[0].x, p.z - arm[0].z) < 90), way = [...gorge.slice(near - 22, near), ...arm.slice(1, -2)];
  for (let n = 0; n < 5; n++) {
    const g = fight(), c = g.combat, f = g.flight; let hit = 0; c._hurt = a => { hit += a; }; g.put(way[0].x, 110, way[0].z, 0); c.spawnHideout({ gorge, radio: false }); c.player.invuln = 0;
    for (let i = 0, at = 0; i < way.length - 1;) { const a = way[i], b = way[i + 1], l = Math.hypot(b.x - a.x, b.z - a.z); at += 250 * dt; if (at > l) { at -= l; i++; continue; } f.pos.set(a.x + (b.x - a.x) * at / l, 110, a.z + (b.z - a.z) * at / l); f.heading = Math.atan2(a.x - b.x, a.z - b.z); f.pitch = 0; f.speed = 250; f._sync(); c.player.pos.copy(f.pos); g.step(); }
    all += hit / 5; worst = Math.max(worst, hit);
  }
  check('a run up the gorge without dodging costs something, and does not kill on Normal', all > 10 && worst < 95, `${all.toFixed(0)}% of its armour, ${worst.toFixed(0)}% at worst`);
}
{ // its cost: script a frame, with everything standing and the jet in the gorge
  const g = fight(), c = g.combat, cam = new THREE.PerspectiveCamera(); g.put(gorge.arms[0].line[9].x, 120, gorge.arms[0].line[9].z, 0);
  const t = performance.now(); c.spawnHideout({ gorge, radio: false }); const made = performance.now() - t; cam.position.copy(g.flight.pos); g.step(200);
  const H = c.hideout; let each = 1e9; for (let b = 0; b < 20; b++) { const t0 = performance.now(); for (let i = 0; i < 200; i++) { H.update(dt); H.draw(cam); } each = Math.min(each, (performance.now() - t0) / 200); }          // (the best of twenty: the machine is shared)
  check('script a frame under 0.05 ms', each < 0.05, `${each.toFixed(3)} ms; built and placed in ${made.toFixed(0)} ms; ${H.meshes.filter(m => m.visible).length} draw calls`);
}
console.log(`hideout: ${passed} passed, ${fails} failed`); process.exit(fails ? 1 : 0);
