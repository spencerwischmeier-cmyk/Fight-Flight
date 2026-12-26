// The Morrow in plain Node: its shape and budget, its measures against what is drawn, and how it behaves in the real fight.
//   node tools/carriertest.node.mjs
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import * as THREE from 'three';
import { game } from '../src/game.js';
import { Flight } from '../src/flight.js';
import { Combat } from '../src/combat.js';
import * as S from '../src/carrier-shape.js';
import { ESCORTS } from '../src/carrier.js';
import { FLIGHT_DECK, SHIP_SIDE } from '../src/fortress-look.js';
import { WAKE_VERT, WAKE_FRAG, buildWake } from '../src/carrier-wake.js';

const dt = 1 / 60, still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false }, D = S.DECK; let fails = 0, passed = 0;
const tri = g => (g.index ? g.index.count : g.attributes.position.count) / 3, check = (name, ok, extra = '') => { if (ok) passed++; else fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const near = S.buildCarrierHull(), far = S.buildCarrierHull(true);
{
  const P = ['dish', 'shield', 'wire'].map(S.buildCarrierPiece);
  check('no broken numbers', [near, far, ...P].every(g => [...g.attributes.position.array, ...g.attributes.normal.array].every(Number.isFinite)));
  near.computeBoundingBox(); const b = near.boundingBox;
  check('300 m long, its deck 76 m across', Math.abs(b.max.z - b.min.z - 300) < 4 && b.max.x - b.min.x < 92 && Math.abs(Math.max(...S.PARKED.map(p => S.starAt(p[1]))) - Math.min(...[-20, 0, 20].map(S.portAt)) - 76) < 3, `${(b.max.z - b.min.z).toFixed(1)} long, ${(b.max.x - b.min.x).toFixed(0)} m over all, ${b.max.y.toFixed(0)} m high`);
  // the deck of the drawn shape is where deckAt says it is: rays straight down on both shapes
  const mesh = [near, far].map(g => new THREE.Mesh(g, new THREE.MeshBasicMaterial())), ray = new THREE.Raycaster(); let wrong = 0, n = 0;
  for (const m of mesh) for (let x = -44; x <= 40; x += 6) for (let z = -152; z <= 152; z += 8) {
    ray.set(new THREE.Vector3(x + 0.37, 100, z + 0.31), new THREE.Vector3(0, -1, 0)); const h = ray.intersectObject(m)[0]?.point.y ?? -99, k = S.deckAt(x + 0.37, z + 0.31); n++;
    if (k !== null ? h < 18.99 : h > 18.9 && h < 19.05) wrong++;
  }
  check('deckAt agrees with the drawn deck, near and far', wrong < 3, `${wrong} of ${n} wrong`);
  // the landing run and the catapult are clear, with 9 m either side of the aircraft, from the stern to the edge
  let hit = 0, off = 0;
  for (let z = 146; z >= -58; z -= 2) for (const s of [-1, 0, 1]) { const x = S.runX(z) + s * 9; if (S.deckAt(x, z) === null) off++; for (const y of [19.6, 22, 26]) if (S.solid(x, y, z, 0.3)) hit++; }
  for (let z = -40; z >= -146; z -= 2) for (const s of [-1, 0, 1]) { const x = D.cat.x + s * 7.5; if (S.deckAt(x, z) === null) off++; if (S.solid(x, 21, z, 0.3)) hit++; }
  for (const [x, z] of S.PARKED) { for (let q = 146; q >= -58; q -= 2) if (Math.hypot(x - S.runX(q), z - q) < 17 && z < 60 && z > -60) hit++; if (z < -40 && Math.abs(x - D.cat.x) < 15.5) hit++; }
  check('the run and the catapult are clear of everything', !hit && !off, `${hit} in the way, ${off} past the edge`);
  // its people and tractors do not stand on the run either
  let on = 0, c = 0; { const p = near.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (y > 19.2 && z < 140 && z > -58 && Math.abs(x - S.runX(z)) < 11) on++; if (y > 19.2 && z < -40 && Math.abs(x - D.cat.x) < 5.8) c++; } }
  check('nothing drawn stands on them', on === 0 && c === 0, `${on} on the run, ${c} on the catapult`);
  let sure = 0, all = 0; { const p = near.attributes.position; for (let i = 0; i < p.count; i += 5) if (p.getY(i) > 0) { all++; if (S.solid(p.getX(i), p.getY(i), p.getZ(i), 2.2)) sure++; } }
  check('the solid outline follows the shape', sure / all > 0.8, `${(100 * sure / all).toFixed(0)}%`);
  const file = '/home/claude/run/carrier-deck.json'; if (fs.existsSync(file)) { const J = JSON.parse(fs.readFileSync(file)); check('the measures handed round are these', J.y === D.y && J.length === D.length && ['x0', 'z0', 'x1', 'z1'].every(k => Math.abs(J.run[k] - D.run[k]) < 0.06) && J.cat.x === D.cat.x && J.cat.z === D.cat.z && J.cat.end.z === D.cat.end.z && J.wires.join() === D.wires.join() && Math.abs(J.angle - D.angle) < 1e-3); }
}
{ // does what is painted on the deck compile? (as tools/glsltest.node.mjs asks it: the machine's own graphics library, where it has one)
  const root = path.resolve(import.meta.dirname, '..'), dir = path.join(root, 'shots/glsl'), exe = path.join(dir, 'check-deck'); fs.mkdirSync(dir, { recursive: true });
  if (spawnSync('gcc', ['-O1', '-w', '-o', exe, path.join(root, 'tools/glslcheck.c'), '-l:libEGL.so.1', '-l:libGLESv2.so.2']).status !== 0) console.log('no compiler or graphics library here: the deck\'s shader is not looked at');
  else {
    fs.writeFileSync(path.join(dir, 'deck.vert'), '#version 300 es\nprecision highp float; in vec3 position; out vec3 vShip, vFace; void main() { vShip = position; vFace = position; gl_Position = vec4(position, 1.0); }');
    fs.writeFileSync(path.join(dir, 'deck.frag'), `#version 300 es\nprecision highp float; in vec3 vShip, vFace; uniform float uLights; out vec4 o; void main() { vec4 diffuseColor = vec4(0.1); vec3 deckGlow = vec3(0.0); {${FLIGHT_DECK}\n} o = diffuseColor + vec4(deckGlow, 0.0); }`);
    const r = spawnSync(exe, ['the flight deck', path.join(dir, 'deck.vert'), path.join(dir, 'deck.frag')], { encoding: 'utf8', env: { ...process.env, LIBGL_ALWAYS_SOFTWARE: '1' } }); check('the flight deck\'s paint compiles', r.status === 0 && /PASS/.test(r.stdout), r.status ? r.stdout.slice(0, 600) : '');
    fs.writeFileSync(path.join(dir, 'side.frag'), `#version 300 es\nprecision highp float; in vec3 vShip, vFace; uniform float uLights; out vec4 o; void main() { vec4 diffuseColor = vec4(0.25); vec3 vColor = vec3(0.25); vec2 vTag = vec2(1.0, 0.0), on = vShip.zy; float side = 1.0, flat_ = 0.0, pxs = fwidth(vShip.y); {${SHIP_SIDE}\n} o = diffuseColor; }`);
    const top = '#version 300 es\nprecision highp float;\n#define texture2D texture\nuniform vec3 cameraPosition; uniform mat4 modelMatrix, modelViewMatrix, projectionMatrix;\n';
    fs.writeFileSync(path.join(dir, 'wake.vert'), top + '#define attribute in\n#define varying out\nin vec3 position;\n' + WAKE_VERT); fs.writeFileSync(path.join(dir, 'wake.frag'), top + '#define varying in\nout vec4 colour;\n#define gl_FragColor colour\n' + WAKE_FRAG);
    for (const [n, v, f] of [['her sides\' and island\'s detail', 'deck.vert', 'side.frag'], ['the wake', 'wake.vert', 'wake.frag']]) { const q = spawnSync(exe, [n, path.join(dir, v), path.join(dir, f)], { encoding: 'utf8', env: { ...process.env, LIBGL_ALWAYS_SOFTWARE: '1' } }); check(`${n} compiles`, q.status === 0 && /PASS/.test(q.stdout), q.status ? q.stdout.slice(0, 600) : ''); }
  }
  // the wake: whole numbers, a few hundred triangles, wide enough for the arms of her swell, and no gap at the stern
  const w = buildWake([[0, -141, 19.2, 291, 1750]]); w.computeBoundingBox(); const b = w.boundingBox;
  check('the wake\'s shape', [...w.attributes.position.array, ...w.attributes.aSea.array].every(Number.isFinite) && w.index.count / 3 < 215 && b.max.x > 400 && Math.abs(b.max.x + b.min.x) < 1 && b.max.z > 1850, `${w.index.count / 3} triangles, ${b.max.x.toFixed(0)} m to either side, ${b.max.z.toFixed(0)} m astern`);
  check('what DECK draws finer comes last in the hull', near.userData.plain % 3 === 0 && near.userData.plain > near.index.count * 0.7 && near.userData.plain < near.index.count, `${near.userData.plain / 3} of ${tri(near)} triangles`);
}
function fight() {
  const flight = new Flight({ pitch: 0 }), jet = { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() }, combat = new Combat({ jet, world: { noise: null, cloudAt: () => 0, cloudBetween: () => 0 }, flight }), news = [], g = { flight, combat, news, now: 0 };
  combat.onEvent = (name, a, b) => news.push({ name, a, b }); combat.setEnabled(false); combat.setLevel('normal'); combat.reset();
  g.step = (n = 1) => { for (let i = 0; i < n; i++) { flight.update(dt, still); if (flight.shift.lengthSq() > 0) combat.shift(flight.shift); combat.update(dt, still, g.now); g.now += dt; } }; g.count = n => news.filter(q => q.name === n).length;
  return g;
}
{
  const g = fight(), c = g.combat, B = game.carrier, cam = new THREE.PerspectiveCamera(), v = new THREE.Vector3(), P = c.player;
  check('it is there to be asked, and is not there', B === c.carrier && !B.on && B.deckAt(0, 0) === null && !B.built);
  B.place({ x: 3000, z: -8000, heading: 0.7, speed: 12 }); c.reset(); check('put there just before a sortie begins, it stays', B.on);
  const q = B.pos.clone(); g.step(300); check('it sails the way it points', Math.abs(B.pos.distanceTo(q) - 60) < 1 && Math.abs(Math.atan2(-(B.pos.x - q.x), -(B.pos.z - q.z)) - 0.7) < 0.01, `${B.pos.distanceTo(q).toFixed(1)} m in five seconds`);
  let bad = 0; for (const [x, z] of [[9, -44], [6, 146], [-26, -60], [26, 100], [-41, 0], [-41, -90], [40, 0], [0, 151]]) { B.toWorld([x, 0, z], v); if (B.deckAt(v.x, v.z) !== S.deckAt(x, z)) bad++; }
  check('deckAt holds wherever it lies', bad === 0); B.wire(2, v); check('a wire is on the deck, on the run', Math.abs(B.deckAt(v.x, v.z) - 19) < 0.01 && Math.abs(B.toShip(v, new THREE.Vector3()).z - D.wires[2]) < 0.01);
  const rel = B.pos.clone().sub(g.flight.pos), w = new THREE.Vector3(65536, 0, 0); g.flight.pos.add(w); c.shift(w); check('the world wrapped round: it comes along', B.pos.clone().sub(g.flight.pos).distanceTo(rel) < 0.02);
  // what is drawn
  const lamps = { n: 0, add() { this.n++; } }, calls = d => { cam.position.copy(B.pos).add(v.set(0, d * 0.1, d)); B.draw(cam, g.now); return B.meshes.filter(m => m.visible).length; }, T = () => B.meshes.reduce((n, m) => n + (m.visible ? tri(m.geometry) * (m.isInstancedMesh ? m.count : 1) : 0), 0);
  const a = calls(400), ta = T(), b = calls(6000), tb = T(), z = calls(40000); check('draw calls: close by, far off, out of sight', a <= 8 && b <= 4 && z === 0, `${a}, ${b}, ${z}`);
  { // DECK's close-up thins out from 1,090 m on and is put away at 1,460: the plain squadron is there again before it is gone (no empty deck between)
    const K = B.close, was = K.draw, on = K.on; let seen = []; const bare = {}; K.draw = () => { K.on = true; B.squad.visible = false; }; for (const d of [300, 1150, 1250, 1400]) { calls(d); seen.push(B.squad.visible); } K.draw = was; K.on = on; calls(400);
    check('the deck is never empty as the close-up gives way', seen.join() === 'false,false,true,true', seen.join()); }
  { const G = B.guard.geometry; G.computeBoundingBox(); check('her escorts have nothing under the water (it is painted, and would not hide it)', G.boundingBox.min.y >= 0); }
  check('triangles', ta <= 24600 && tri(near) <= 15000 && tri(far) <= 1000, `${ta} close by with the squadron and escorts (hull ${tri(near)}), ${tb} far off (hull ${tri(far)})`);
  calls(400); B.glow(lamps, cam.position, g.now); check('its lamps are few', lamps.n > 10 && lamps.n < 48, `${lamps.n}`);
  // the shield
  const stand = s => { B.toWorld(s, P.pos); }; stand([9, 21, -44]); for (let i = 0; i < 200; i++) { g.now += dt; calls(300); } check('the blast shield comes up behind a jet on the catapult', B.up > 0.95); stand([9, 21, -120]); calls(300); check('steam where it ran', g.now - B.steam < 0.1); stand([9, 60, -900]); for (let i = 0; i < 300; i++) { g.now += dt; calls(300); } check('and goes down again', B.up < 0.05);
  // solid, and nothing hurts it
  const at = (s, e, n) => { P.dead = false; P.damage = 0; P.invuln = 0; B.easy = 0; B.last.set(0, 1e6, 0); const news0 = g.count('crash'); for (let i = 0; i <= n; i++) { const t = i / n; B.toWorld([s[0] + (e[0] - s[0]) * t, s[1] + (e[1] - s[1]) * t, s[2] + (e[2] - s[2]) * t], P.pos); B.update(0); } return g.count('crash') - news0; };
  check('into the island, into the side: the end of the jet', at([26, 40, 200], [26, 40, -100], 90) > 0 && P.dead && at([-200, 14, 20], [0, 14, 20], 60) > 0);
  check('over the deck, and past its mast: nothing', at([6, 24, 250], [-60, 24, -160], 100) === 0 && at([12, 50, 200], [12, 50, -200], 100) === 0);
  game.landing = { on: true }; check('while a landing flies the jet, it may touch the deck', at([6, 24, 200], [-20, 20, -20], 60) === 0); game.landing = null;
  const [ex, ez] = ESCORTS[0]; check('an escort is solid too', at([ex, 8, ez + 200], [ex, 8, ez - 200], 80) > 0);
  check('it never fights and is counted as nothing', c.shipsAlive === 0 && c.alive === 0);
  g.step(1); c.reset(); check('a new sortie clears it away', !B.on && B.meshes.every(m => !m.visible));
  const steps = []; for (let q = 0; q < 3; q++) { const job = new (B.constructor)(c, {}, c._many).ahead(); for (let k = 0; ; k++) { const t = process.cpuUsage().user, r = job.next(), ms = (process.cpuUsage().user - t) / 1000; steps[k] = Math.min(steps[k] ?? 1e9, ms); if (r.done) break; } } check('built in steps', Math.max(...steps) < 40, `${steps.map(v => v.toFixed(0)).join(' ')} ms here`);
  game.carrier = B; B.place({ x: 0, z: 0, speed: 12 }); cam.position.set(0, 60, 500); const t = performance.now(); for (let i = 0; i < 5000; i++) { B.update(dt); B.draw(cam, i * dt); } check('script a frame', (performance.now() - t) / 5000 < 0.12, `${((performance.now() - t) / 5000).toFixed(4)} ms`);
}
console.log(fails ? `${fails} failed` : `all ${passed} passed`); process.exit(fails ? 1 : 0);
