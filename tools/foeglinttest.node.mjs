// What finds an enemy by eye (round 23): the sun's glint on it far off, and what a gun's hit and flak throw. Plain Node, two seconds.
//   node tools/foeglinttest.node.mjs
import * as THREE from 'three';
import { READY, putBurst, putHeat, wantBurst } from '../src/burst-picture.js';
import { setup, step, seed } from './pilotwatch.node.mjs';
let bad = 0; const check = (name, ok, more = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', name, more); }, V = THREE.Vector3, up = new V(0, 1, 0);
wantBurst(); putBurst(new Uint8Array(1024 * 1024 * 4)); putHeat(new Uint8Array(512 * 512 * 4));
seed(5); const F = setup('normal', [0, 1500, 4000]), C = F.combat, cam = new THREE.PerspectiveCamera(50, 2, 1, 60000), S = C.sprites, sun = C.world.shared.uSunDir.value, far = C.jet.far, [e] = C.spawn(1, { kind: 'fighter', hold: 99 });
far.uSmokeSun ??= { value: new V() }; const light = (x, y, z) => far.uSmokeSun.value.set(x, y, z);
// lays the enemy down `d` metres ahead with its wing `off` degrees from throwing the sun straight at the eye; gives the brightest thing drawn between it and the eye
const look = (d, off, tries = 40) => { e.alive = true; e.pos.set(0, 1500, -d); cam.position.set(0, 1500, 0); cam.lookAt(e.pos); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); const H = new V(0, 0, 1).add(sun).normalize();
  e.quat.setFromUnitVectors(up, H.applyAxisAngle(new V(1, 0, 0), off * Math.PI / 180)); e.fwd.set(0, 0, -1).applyQuaternion(e.quat); e.burn = 0; let most = 0; for (let i = 0; i < tries; i++) { C.now += 1 / 60; C.prepare(cam); }
  for (let k = 0; k < S.count; k++) if (S.aMisc[k * 4 + 1] === 0 && Math.abs(S.aPos[k * 4 + 2] + d - 13) < 1) most = Math.max(most, S.aCol[k * 4]); return most; };
sun.set(0.2, 0.8, 0.56).normalize(); light(1.5, 1.4, 1.2);
const flash = look(700, 0), near = look(150, 0), aside = look(700, 25), glass = look(700, 10); check('square to the sun it flashes, half a mile off, and no brighter than half a flare', flash > 8 && flash < 15, flash.toFixed(1)); check('turned away it is a dim spark, or none', aside < flash * 0.2, `${aside.toFixed(1)}; ten degrees off ${glass.toFixed(1)}`); check('close by the paint does it by itself', near === 0);
light(0.02, 0.03, 0.05); check('by night there is no sun to throw', look(700, 0) === 0); light(1.5, 0.5, 0.1); { const o = look(700, 0); check('at dusk it is orange', o > 8); }
const real = C.world.cloudBetween; C.world.cloudBetween = () => 3; check('a cloud before the sun puts it out', look(700, 0, 90) < 0.6); let asked = 0; C.world.cloudBetween = () => { asked++; return 0; }; look(700, 0, 120); check('and the clouds are asked four times a second at the most', asked > 3 && asked < 10, `${asked} times in two seconds`); C.world.cloudBetween = real;
e.alive = false;
// a gun's hit: sparks of every length, most of them short, and none thicker than a hand
{ seed(7); const at = new V(0, 1500, -60), v = new V(0, 0, -230); let long = [], thick = 0; for (let n = 0; n < 30; n++) { C._strike(at, 1.3, v, null); }
  for (let i = 0; i < 3; i++) step(F); cam.position.set(0, 1500, 0); cam.lookAt(at); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); C.prepare(cam);
  for (let k = 0; k < S.count; k++) if (Math.abs(S.aMisc[k * 4 + 2] - 1.3) < 1e-4) { long.push(2 * Math.hypot(S.aDir[k * 3], S.aDir[k * 3 + 1], S.aDir[k * 3 + 2])); thick = Math.max(thick, S.aPos[k * 4 + 3]); }
  long.sort((a, b) => a - b); check('sparks of every length, half of them under a metre, none over four', long.length > 40 && long[long.length >> 1] < 1 && long[long.length - 1] < 4 && long[long.length - 1] > 3 * long[long.length >> 2], `${long.length}: ${[0.1, 0.5, 0.9, 0.999].map(q => long[Math.floor(q * long.length)].toFixed(2)).join(', ')} m`); check('and thin', thick < 0.13, `${thick.toFixed(3)} m`); }
// a hit's flash is as wide as the eye is far, not as he is: near it (a film of the kill) a wink, from his seat at 420 m wide enough to be seen
{ const at = new V(0, 1500, -420), flashes = d => { seed(11); let most = 0, bright = 0; for (let n = 0; n < 24; n++) { for (const p of C.parts) p.alive = false; C.player.pos.set(0, 1500, 0); C._strike(at, 1.3, new V(0, 0, 0), null); cam.position.set(0, 1500, -420 + d); cam.lookAt(at); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); for (const p of C.parts) if (p.alive && p.kind === 'flash') p.age = p.life * 0.4; C.prepare(cam);
    for (let k = 0; k < S.count; k++) if (Math.abs(S.aMisc[k * 4 + 2] - 1.4) < 1e-4) { most = Math.max(most, S.aPos[k * 4 + 3]); bright = Math.max(bright, S.aCol[k * 4]); } } return [most, bright]; };
  const [w0, b0] = flashes(20), [w1, b1] = flashes(420); check('a hit seen from 20 m is a wink, from 420 m twice as wide and brighter', w0 > 0.3 && w0 < 1.5 && w1 > 1.9 * w0 && b1 > 1.8 * b0, `${w0.toFixed(2)} m, ${b0.toFixed(1)}; ${w1.toFixed(2)} m, ${b1.toFixed(1)}`); }
// flak: no two alike
{ seed(9); for (const p of C.parts) p.alive = false; for (let i = 0; i < 24; i++) C._burst({ pos: new V(i * 60, 1500, -900), near: 0, hit: 0, t: 0 }); const B = C.parts.filter(p => p.alive && p.kind === 'burst'), s = B.map(p => p.s0).sort((a, b) => a - b), l = B.map(p => p.life).sort((a, b) => a - b);
  check('a sky of flak has large ones and small ones, some gone soon and some that hang', READY.burst && B.length === 24 && s[23] > 1.9 * s[0] && l[23] > 2 * l[0] && l[23] < 12, `${s[0].toFixed(2)} to ${s[23].toFixed(2)}, ${l[0].toFixed(1)} to ${l[23].toFixed(1)} s`); }
// (a flash is drawn out only if whoever made it says so: what had the place before left its own stretch behind, and a blast lit a white needle 35 m long)
{ for (const p of C.parts) { p.alive = false; p.rx = p.ry = p.rz = 20; } const p = C._spawn('flash', new V(0, 1500, 0), 0, 0, 0, 1, 1, 1); check('a place taken again has nothing left of the last one', p.rx === 0 && p.ry === 0 && p.rz === 0); }
console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
