// The wheels meeting the ground (src/aircraft/touch.js): the real approach (src/approach.js) flown to a stop with the real aircraft on
// it, and where every tyre is measured against the ground: never more than a hair under it, on it once down, and back as it stood at the end.
import * as THREE from 'three';
import { game, emit } from '../src/game.js';
import { buildAircraft, poseOf } from '../src/aircraft/index.js';
import { Approach } from '../src/approach.js';
import { stance } from '../src/takeoff.js';
import { Inputs } from '../src/jet-mount.js';
import { Touch, HANG, DEEPEST } from '../src/aircraft/touch.js';

let ok = 0, bad = 0; const check = (what, yes, why = '') => { if (yes) ok++; else { bad++; console.log('FAIL', what, why); } };
const flight = () => { const f = { pos: new THREE.Vector3(), quat: new THREE.Quaternion(), path: new THREE.Vector3(), forward: new THREE.Vector3(), shift: new THREE.Vector3(), heading: 0, pitch: 0, bank: 0, hook: 0, squat: 0 }; f._sync = () => f.quat.setFromEuler(new THREE.Euler(f.pitch, f.heading, f.bank, 'YXZ')); return f; };
const way = { x: 0, y: 0, z: 0, half: 700, dx: 0, dz: -1, rx: 1, rz: 0, heading: 0, aim: -350 };
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(1, 1, 1), P = new THREE.Vector3();
// the lowest corner of a tyre in the world
function lowest(model, name, pose, group) {
  const W = new THREE.Matrix4(), chain = []; for (let m = model.moverByName[name]; m; m = model.moverByName[m.parent]) chain.unshift(m);
  for (const m of chain) W.multiply(M.compose(m.origin, Q.setFromAxisAngle(m.axis, pose[m.name] ?? 0), S));
  W.premultiply(M.compose(group.position, group.quaternion, S));
  const A = model.moverByName[name].geo.attributes.position; let y = Infinity;
  for (let i = 0; i < A.count; i++) y = Math.min(y, P.fromBufferAttribute(A, i).applyMatrix4(W).y);
  return y;
}
for (const id of ['sf26', 'dl9', 'st44', 'cj3', 'tb12', 'aj8', 'vg31', 'fs17', 'bw52', 'vt70']) {
  const model = buildAircraft(id), gear = model.anchors.gear, f = flight(), I = new Inputs(), T = new Touch(), group = new THREE.Object3D(), pose = {};
  const run = new Approach({ way, stance: stance(gear), level: 'normal', stall: 90, heightAt: () => 0 }); run.begin(0, 1200);
  game.landing = { on: true, run };
  let under = 0, off = 0, hang = 0, dip = 0, most = 0, sunk = 0, turned = 0, last = 0, jump = 0, y0 = null, down = 0, rock = 0, heat = 0;
  for (let i = 0; i < 60 * 60 && run.phase !== 'done' && run.phase !== 'crash'; i++) {
    const news = run.step(1 / 60); run.pose(f); if (news === 'touch') { emit('landing:wheels', 1, false); down = run.t; } if (news === 'bounce') emit('landing:wheels', -1.2, false); if (news === 'nose') emit('landing:wheels', 0.7, true);
    const x = I.update(1 / 60, f); T.update(1 / 60, f, gear, x);
    group.position.copy(f.pos); group.quaternion.copy(f.quat); poseOf(model, x, pose); T.lean(group, gear, x.squat);
    if (run.phase === 'air' && run.h > 3) hang = Math.max(hang, -x.press);
    if (i > 5 && down) { jump = Math.max(jump, Math.abs(x.press - last)); }
    last = x.press; most = Math.max(most, x.press); if (down) { dip = Math.max(dip, x.dip); sunk = Math.max(sunk, f.pos.y - group.position.y); rock = Math.min(rock, x.dip); }
    if (run.h < 1 && (i % 2 === 0 || !down)) {
      const y = Math.min(lowest(model, 'mainTyreR', pose, group), lowest(model, 'mainTyreL', pose, group)), n = lowest(model, 'noseTyre', pose, group);
      under = Math.min(under, y, n); if (down && run.t > down + 0.1) off = Math.max(off, Math.abs(y)); if (down && run.t > down + 2.6) off = Math.max(off, Math.abs(n));
    }
    turned = Math.max(turned, T.w); heat = T.heat;
  }
  console.log(`${id}: hangs ${hang.toFixed(3)}, gives ${most.toFixed(3)} (nose ${dip.toFixed(3)}), body down ${sunk.toFixed(3)}, tyres at worst ${under.toFixed(3)} under and ${off.toFixed(3)} off the ground, heat ${heat.toFixed(2)}, wheels ${turned.toFixed(0)} rad/s`);
  check(`${id} landed`, run.phase === 'done', run.phase + ' ' + run.why);
  check(`${id} the legs hang longer in the air`, Math.abs(hang - HANG) < 0.005, hang);
  check(`${id} the main legs give at touch-down`, most > 0.06 && most <= DEEPEST, most); check(`${id} and the nose leg`, dip > 0.03 && dip <= DEEPEST, dip);
  check(`${id} no tyre goes into the ground`, under > -0.035, under); check(`${id} the tyres stay on it`, off < 0.035, off);
  check(`${id} no leg jumps`, jump < 0.05, jump); check(`${id} at the end it stands as it did`, Math.abs(I.now.press) < 0.01 && Math.abs(I.now.dip) < 0.06, [I.now.press, I.now.dip]);
  check(`${id} the wheels spun up, the brakes are hot`, turned > 100 && heat > 0.5, [turned, heat]);
  f.gear = 0; I.gearNow(0); game.landing.on = false; T.update(1 / 60, f, gear, I.update(1 / 60, f)); check(`${id} and in flight nothing is left of it`, !T.busy && T.heat === 0 && I.now.press === 0 && I.now.spin === 0);
}
console.log(`touch-down: ${ok} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
