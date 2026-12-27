// Fires, smoke, sparks and spray of staged scenes drawn without a browser: this runs the real fight in plain Node and writes the puffs
// it would draw to shots/dump.json; weaponfirelook.py draws them as the sprite shader does (its own noise, plain sky and sea; no ribbons, no aircraft).
//   node tools/weaponfirelook.mjs [crashes] && python3 -I tools/weaponfirelook.py      (the sheet: shots/firelook.png)
import fs from 'node:fs'; import * as THREE from 'three'; import { Combat } from '../src/combat.js';
import { makeNoise2D } from '../src/textures.js'; import { Flight } from '../src/flight.js';
let n = 9; Math.random = () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false }, dt = 1 / 60, out = [];
function scene(name, secs, ground, set, eye, look) {
  const flight = new Flight({ pitch: 0 }), world = { noise: null, cloudAt: () => 0, cloudBetween: () => 0, shared: { uSunDir: { value: new THREE.Vector3(0.3, 0.8, 0.5).normalize() } } };
  const c = new Combat({ jet: { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() }, world, flight }); c.setEnabled(false); c.convoys = false; c.ground = ground; flight.pos.set(20000, 400, 20600);
  const at = new THREE.Vector3(20000, Math.max(0, ground?.(20000, 20000) ?? 0), 20000); let now = 0; const T = set(c, at); let thing = null;
  for (let i = 0; i < secs * 60; i++) { flight.pos.set(20000, 400, 20600); c.update(dt, still, now); now += dt; T?.each?.(i); }
  const cam = new THREE.PerspectiveCamera(50, 700 / 330, 1, 60000), p = T?.of?.pos ?? at; cam.position.copy(p).add(new THREE.Vector3(...eye)); cam.lookAt(p.x + look[0], p.y + look[1], p.z + look[2]); cam.updateMatrixWorld(); for (let i = 0; i < 7; i++) c.prepare(cam);
  const S = c.sprites, L = [], v = new THREE.Vector3(), d = new THREE.Vector3();
  for (let i = 0; i < S.count; i++) { v.fromArray(S.aPos, i * 4).applyMatrix4(cam.matrixWorldInverse); d.fromArray(S.aDir, i * 3).transformDirection(cam.matrixWorldInverse).multiplyScalar(Math.hypot(...S.aDir.slice(i * 3, i * 3 + 3))); if (v.z < -1) L.push([v.x, v.y, v.z, S.aPos[i * 4 + 3], ...S.aCol.slice(i * 4, i * 4 + 4), ...S.aMisc.slice(i * 4, i * 4 + 3), d.x || 0, d.y || 0]); }
  const h = new THREE.Vector3(0, 0, -1).transformDirection(cam.matrixWorld), sun = world.shared.uSunDir.value.clone().transformDirection(cam.matrixWorldInverse); out.push({ name, L, pitch: Math.asin(h.y), sun: sun.toArray(), land: !!ground, sprites: S.count });
}
const land = () => 120, V = (a, x, y, z) => new THREE.Vector3(a.x + x, a.y + y, a.z + z);
scene('sea mark 11 s', 11, null, (c, a) => { c.now = 0; c.groundBlast(V(a, 0, 5, 0), 1.1, true); c.scars.add(a, 0, 34, 1); }, [0, 70, 260], [0, 45, 0]);
scene('land mark 11 s', 11, land, (c, a) => { c.now = 0; c.groundBlast(V(a, 0, 5, 0), 1.1); c.scars.add(a, 120, 17, 1); }, [0, 70, 260], [0, 45, 0]);
scene('cargo hurt', 3.2, null, (c, a) => { const s = c.spawnShips([{ kind: 'cargo', x: a.x, z: a.z, heading: 70, calm: true }])[0]; s.hp *= 0.4; return { of: s, each: i => { if (i === 185) { c.ends.struck.copy(s.pos); c.ends.struckAt = c.now; c._hitEnemy(s, 5, 'missile'); } } }; }, [0, 90, 420], [0, 40, 0]);
scene('escort dying 7 s', 7.3, null, (c, a) => { const s = c.spawnShips([{ kind: 'escort', x: a.x, z: a.z, heading: 70, calm: true }])[0]; return { of: s, each: i => { if (i === 15) c._hitEnemy(s, 9999, 'missile'); } }; }, [0, 90, 420], [0, 40, 0]);
scene('depot 2.4 s', 2.6, land, (c, a) => { const s = c.spawnSites([{ kind: 'fuel', x: a.x, z: a.z }])[0]; return { of: s, each: i => { if (i === 10) c._hitEnemy(s, 9999, 'missile'); } }; }, [0, 60, 330], [0, 45, 0]);
scene('missile into the sea', 1.1, null, (c, a) => ({ each: i => { if (i === 5) { const m = c._launch(V(a, 0, 10, 0), new THREE.Vector3(0, -0.8, -0.6), 500, null, true, true); } if (i > 30 && i % 3 === 0) { const t = c.tracers.fire(V(a, -90 + i, 5, 40), new THREE.Vector3(0, -900, 0), 1); } } }), [0, 50, 220], [0, 20, 0]);
scene('dive 5 s', 5, null, (c, a) => { const e = c.spawn(1, { hold: 99 })[0]; e.pos.copy(a).setY(1200); e.fwd.set(0.9, 0, -0.4).normalize(); e.vel.copy(e.fwd).multiplyScalar(230); c.ends.force = 'dive'; c.update(dt, still, 0); e.hp = 1; c._hitEnemy(e, 99); return { of: e }; }, [-30, 25, 110], [-25, 5, 0]);
scene('broken up 2.5 s', 3, null, (c, a) => { const e = c.spawn(1, { hold: 99 })[0]; e.pos.copy(a).setY(1200); e.fwd.set(0.9, 0, -0.4).normalize(); e.vel.copy(e.fwd).multiplyScalar(230); c.ends.force = 'parts'; c.update(dt, still, 0); e.hp = 1; c._hitEnemy(e, 99); const h = {}; return { get of() { return c.ends.hulks[0].pieces[3]; } }; }, [-20, 20, 130], [-15, 5, 0]);
const crash = (kind, land) => (c, a) => ({ each: i => { if (i === 4) { const e = c.spawn(1, { kind, hold: 99 })[0]; e.pos.copy(a).setY((land ? 120 : 0) + 3); e.vel.set(60, -90, -120); e.hp = 0; e.alive = false; e.fall = 5; e.end = 'dive'; c.ends.crash(e, land ? 120 : 0); } } });
if (process.argv[2] === 'crashes') { out.length = 0;          // (what goes up when something big comes down)
  for (const s of [0.5, 1.2, 2.2]) scene(`fighter into the sea ${s} s`, s, null, crash('fighter'), [0, 60, 300], [0, 35, 0]);
  scene('bomber into the sea 1.2 s', 1.2, null, crash('heavy'), [0, 60, 300], [0, 35, 0]); scene('bomber into the sea 2.6 s', 2.6, null, crash('heavy'), [0, 60, 300], [0, 35, 0]);
  for (const s of [0.5, 1.4, 3]) scene(`fighter into a field ${s} s`, s, land, crash('fighter', true), [0, 60, 300], [0, 35, 0]); }
if (process.argv[2] === 'depot') { out.length = 0;          // (a fuel depot from the blow to the long burning)
  for (const s of [0.6, 1.6, 3, 5, 9, 16]) scene(`depot ${s} s`, s + 0.17, land, (c, a) => { const q = c.spawnSites([{ kind: 'fuel', x: a.x, z: a.z }])[0]; return { of: q, each: i => { if (i === 10) c._hitEnemy(q, 9999, 'missile'); } }; }, [0, 60, 330], [0, 45, 0]); }
if (process.argv[2] === 'ride') { out.length = 0;          // (a missile's motor from where the view rides with it: just caught, burning, and further back as it runs in; and by night)
  for (const [t, eye] of [[0.75, [2.9, 1.5, 9.5]], [1.6, [2.9, 1.5, 9.5]], [2.4, [2.9, 3, 25]], [2.4, [2.9, 6, 90]]]) scene(`ride ${t} s, ${eye[2]} m`, t, null, (c, a) => { const e = c.spawn(1, { hold: 99 })[0]; e.pos.copy(a).add(new THREE.Vector3(0, 900, -4500)); e.vel.set(0, 0, -250); e.k = { ...e.k, brain: 'bomber', evade: false, flareAt: 0 }; const T = { of: null, each: i => { if (i === 3) T.of = c._offRail(c._launch(V(a, 0, 900, 0), new THREE.Vector3(0, 0, -1), 300, e, true, true), 0.3); if (i === 0) c.setSpecial?.('x'); } }; return T; }, eye, [0, 0, -60]); }
fs.writeFileSync('shots/noise.bin', makeNoise2D().image.data); fs.writeFileSync('shots/dump.json', JSON.stringify(out)); console.log(out.map(o => `${o.name}: ${o.L.length}`).join(' | '));
