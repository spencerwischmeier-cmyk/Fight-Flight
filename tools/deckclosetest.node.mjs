// The carrier's deck from close by, in plain Node: what it costs, that nobody and nothing stands where aircraft go, that it gives way to
// the plain deck, that the shadows are laid, and that its shaders compile (where this machine has a driver).   node tools/deckclosetest.node.mjs
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
import * as THREE from 'three';
import { game } from '../src/game.js';
import { DeckClose } from '../src/carrier-deck.js';
import { HERE } from '../src/carrier-deck-shape.js';
import { PEOPLE } from '../src/carrier-crew.js';
import { DECK, deckAt, runX, portAt, starAt, buildCarrierHull } from '../src/carrier-shape.js';
import * as LOOK from '../src/carrier-deck-look.js';

let fails = 0; const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const tri = g => g.index.count / 3 * (g.isInstancedBufferGeometry ? g.instanceCount : 1), ship = { on: true, pos: new THREE.Vector3(), heading: 0.4, speed: 9, body: new THREE.Matrix4().makeRotationY(0.4), inv: new THREE.Matrix4().makeRotationY(-0.4), squad: { visible: true }, lights: { value: 1 }, age: 5, C: { player: { pos: new THREE.Vector3(0, 21, 0), dead: false } }, hull: { geometry: buildCarrierHull() }, toWorld: (p, o) => o.set(...p).applyMatrix4(ship.body), toShip: (p, o) => o.copy(p).applyMatrix4(ship.inv) };
game.world = { qualityName: 'best', shared: { uSunDir: { value: new THREE.Vector3(0.5, 0.4, -0.7).normalize() }, uSunAz: { value: new THREE.Vector2(1, 0) }, uSkyLut: { value: null } }, noise: null };
const K = new DeckClose(ship, {}), whole = ship.hull.geometry; for (const _ of K.steps()) void _;
const tris = K.meshes.reduce((s, m) => s + tri(m.geometry), 0); check('its budget: 95,000 triangles, four draw calls, and the plain squadron\'s one less', tris < 95000 && K.meshes.length === 4, String(Math.round(tris)));
check('no broken numbers', [K.fit, K.crew.mesh].every(m => Object.values(m.geometry.attributes).every(a => a.array.every(Number.isFinite))));
const P = K.fit.geometry.attributes.position, C = K.fit.geometry.attributes.aCol.array; let inWay = 0, onCat = 0;
for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (C[i * 4 + 3] === 6) continue; const u = 146 - z; if (y > DECK.y + 0.42 && y < DECK.y + 9 && u > -4 && u < 205 && Math.abs(x - runX(z)) * Math.cos(DECK.angle) < 12.6) inWay++; if (y > DECK.y + 0.42 && y < DECK.y + 9 && z < DECK.shieldZ - 8 && Math.abs(x - DECK.cat.x) < 6.8) onCat++; }
check('the landing run and the catapult are clear of things', !inWay && !onCat, `${inWay}, ${onCat}`);
check('every aircraft stands on the deck or on the lift', HERE.every(([x, z, , dy]) => dy < 0 || deckAt(x, z) !== null));
const feet = (t, stage) => { K.crew.update(t, { shot: -99, stand: false, jet: null, trap: -1, free: -1, coming: Infinity, ...stage }); return PEOPLE.map(([, , , , what], i) => [K.crew.at.getX(i), K.crew.at.getZ(i), what]); };
const off = feet(3, {}).filter(([x, z]) => deckAt(x, z) === null && !(x > portAt(94) - 5.3 && z > 90 && z < 98)); check('everybody stands on something', !off.length, JSON.stringify(off));
const near = l => l.filter(([x, z]) => 146 - z > -4 && 146 - z < 208 && Math.abs(x - runX(z)) < 13.4 && z > -30); check('nobody on the landing run while somebody comes in', !near(feet(5, { coming: 300 })).length, JSON.stringify(near(feet(5, { coming: 300 }))));
{ let hit = []; for (let t = 0; t < 2.2; t += 0.05) for (const [x, z, w] of feet(t, { shot: t })) if (Math.abs(x - DECK.cat.x) < 6.9 && z < DECK.cat.z + 9 && z > DECK.cat.end.z) hit.push([w, +x.toFixed(1), +z.toFixed(1), +t.toFixed(2)]); check('nobody within a wing\'s breadth as it fires', !hit.length, JSON.stringify(hit.slice(0, 3))); }
const cam = new THREE.PerspectiveCamera(); cam.position.set(0, 40, 100); cam.updateMatrixWorld(); K.draw(cam, 1, 100); check('drawn close by, over a hull without the plain things', K.on && ship.hull.geometry === K.bare && !ship.squad.visible && K.bare.index.count < whole.index.count - 600, `${(whole.index.count - K.bare.index.count) / 3} plain triangles left out`);
{ let long = 0, n = 0; while (K.job && n++ < 5000) { const t = performance.now(); K.draw(cam, 1 + n / 60, 100); long = Math.max(long, performance.now() - t); } const M = K.u.uMask.value?.image.data; let dark = 0; for (let i = 0; i < M.length; i += 2) dark += M[i] > 128; check('the shadows are laid, a little at a time', M && dark > 20000 && dark < 700000 && n > 5, `${n} frames, longest ${long.toFixed(0)} ms, ${(dark / M.length * 200).toFixed(0)} % dark`); }
{ const t = process.cpuUsage(); for (let i = 0; i < 2000; i++) K.draw(cam, 60 + i / 60, 100); const c = process.cpuUsage(t), ms = (c.user + c.system) / 2e6;          // (this program's own time: the machine is shared)
  check('script a frame', ms < 0.35, `${ms.toFixed(3)} ms`); }
K.draw(cam, 100, 3000); check('and gives way to the plain ship far off', !K.on && ship.hull.geometry === whole && K.meshes.every(m => !m.visible)); game.world.qualityName = 'smooth'; K.draw(cam, 101, 100); check('"Smoothest" has none of it', !K.on);
// the shaders
const root = path.resolve(import.meta.dirname, '..'), dir = path.join(root, 'shots/deckglsl'); fs.mkdirSync(dir, { recursive: true }); const exe = path.join(dir, 'check'), cc = spawnSync('gcc', ['-O1', '-w', '-o', exe, path.join(root, 'tools/glslcheck.c'), '-l:libEGL.so.1', '-l:libGLESv2.so.2'], { encoding: 'utf8' });
if (cc.status !== 0) console.log('no compiler or driver here: shaders not looked at');
else {
  const v0 = '#version 300 es\n#define attribute in\n#define varying out\n#define texture2D texture\nprecision highp float; precision highp int;\nuniform mat4 modelMatrix, modelViewMatrix, projectionMatrix, viewMatrix; uniform mat3 normalMatrix; uniform vec3 cameraPosition;\nin vec3 position, normal; in vec2 uv;\n', f0 = '#version 300 es\n#define varying in\n#define texture2D texture\nprecision highp float; precision highp int;\nlayout(location = 0) out highp vec4 pc_fragColor;\n#define gl_FragColor pc_fragColor\nuniform mat4 viewMatrix; uniform vec3 cameraPosition;\n', args = [];
  for (const [n, v, f, d] of [['the deck skin', LOOK.SKIN_VERT, LOOK.SKIN_FRAG, ''], ['the fittings', LOOK.FIT_VERT, LOOK.FIT_FRAG, ''], ['the crew', LOOK.FIT_VERT, LOOK.FIT_FRAG, '#define CREW 1\n'], ['their shadows', LOOK.SHADE_VERT, LOOK.SHADE_FRAG, '']]) { const p = path.join(dir, n.replace(/\W+/g, '-')); fs.writeFileSync(p + '.vert', v0 + d + v); fs.writeFileSync(p + '.frag', f0 + d + f); args.push(n, p + '.vert', p + '.frag'); }
  const r = spawnSync(exe, args, { encoding: 'utf8', env: { ...process.env, LIBGL_ALWAYS_SOFTWARE: '1' } }), said = (r.stdout + r.stderr).split('\n').filter(l => l && !/MESA|libEGL/.test(l)).join('\n'); check('the shaders compile', r.status === 0, said.slice(0, 700));
}
console.log(fails ? `${fails} failed` : 'all passed'); process.exit(fails ? 1 : 0);
