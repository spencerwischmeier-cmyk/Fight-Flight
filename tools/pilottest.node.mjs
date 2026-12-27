// The pilot seen through the glass: the head turns the right way, stays under the canopy when it does, and the
// material finds every line it means to change in three's own shader. Plain Node, no page.
import { IDS as THESE } from './ids.mjs';
import * as THREE from 'three';
import { buildAircraft } from '../src/aircraft/index.js';
import { makeSuit, lookWhere, turnHead, REACH, KINDS } from '../src/pilot-suit.js';

let failed = 0, passed = 0;
const ok = (cond, what) => { if (cond) passed++; else { failed++; console.log('FAIL ' + what); } };
const out = new THREE.Vector2(), at = (x, y, z) => ({ alive: true, pos: new THREE.Vector3(x, y, z) });
const plane = (o = {}) => ({ pos: new THREE.Vector3(100, 2000, -50), quat: new THREE.Quaternion(), stickX: 0, stickY: 0, yawIn: 0, ...o });

lookWhere(plane({ stickX: 1 }), null, out); ok(out.x > 0.2 && out.x < 0.55, `stick right: looks right (${out.x.toFixed(2)})`);
lookWhere(plane({ stickX: -1 }), null, out); ok(out.x < -0.2, 'stick left: looks left');
lookWhere(plane({ stickY: 1 }), null, out); ok(out.y > 0.1, 'stick back: looks up, into the turn');
lookWhere(plane({ stickX: -1 }), at(1700, 2000, -650), out); ok(out.x === REACH.side, 'an enemy out to the right wins over the stick, as far as the neck goes');
lookWhere(plane(), at(100, 2300, -1050), out); ok(Math.abs(out.x) < 1e-6 && out.y > 0.2, 'an enemy above and ahead: up');
lookWhere(plane({ stickX: 1 }), at(100, 2000, 3000), out); ok(out.x > 0.2 && out.x < 0.55, 'an enemy behind: the neck gives up, and the turn is looked into');
{ // on its side, an enemy at the same height off the right of the nose is up through the glass, or down through the floor
  const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -Math.PI / 2);      // right wing down
  lookWhere(plane({ quat: q }), at(1100, 2000, -1050), out); ok(out.y > 0.3 && Math.abs(out.x) < 1e-6, 'banked hard right, an enemy to the right is seen through the top of the canopy');
}
const m = makeSuit(x => x), turn = m.userData.turn.value;
for (let i = 0; i < 20; i++) turnHead(m, 1 / 60, plane({ stickX: 1 }), null);
ok(turn.x > 0.25 && turn.x < 0.4, `a third of a second later the head is most of the way round (${turn.x.toFixed(2)})`);
turnHead(m, 0, plane(), null); ok(turn.x > 0.25, 'nothing moves while the clock stands still');
for (let i = 0; i < 120; i++) turnHead(m, 1 / 60, null, null); ok(Math.abs(turn.x) < 0.01, 'nobody flying: the pilot looks ahead');

const std = THREE.ShaderLib.standard, sh = { uniforms: {}, vertexShader: std.vertexShader, fragmentShader: std.fragmentShader };
m.onBeforeCompile(sh);
for (const bit of ['objectNormal = headTurn(', 'transformed = neck + headTurn(', 'attribute vec3 neck']) ok(sh.vertexShader.includes(bit), `the shader has: ${bit}`);
for (const bit of ['diffuseColor.rgb = vMade', 'roughnessFactor = mRough', 'metalnessFactor = mMetal', 'mRough = vMade']) ok(sh.fragmentShader.includes(bit), `the shader has: ${bit}`);
ok(sh.vertexShader.indexOf('objectNormal = headTurn(') > sh.vertexShader.indexOf('#include <beginnormal_vertex>'), 'and in the right order');

// the same turn as the shader makes, on the real shapes: does the helmet go through the glass?
const headTurn = (p, up, side) => { const ca = Math.cos(up), sa = Math.sin(up), cb = Math.cos(side), sb = Math.sin(side), y = p.y * ca - p.z * sa, z = p.y * sa + p.z * ca; return new THREE.Vector3(p.x * cb - z * sb, y, p.x * sb + z * cb); };
{ const f = headTurn(new THREE.Vector3(0, 0, -1), 0.3, 0.4); ok(f.x > 0.3 && f.y > 0.2 && f.z < 0, 'the shader turns the nose of the helmet right and up for (+, +)'); }
for (const id of THESE) {
  const M = buildAircraft(id), g = M.parts.pilot, P = g.attributes.position, N = g.attributes.neck, U = g.attributes.uv, H = M.parts.canopy.userData.hood;
  ok(N && N.count === P.count, `${id}: every corner knows its neck`);
  const made = new Set(); for (let i = 0; i < U.count; i++) made.add(Math.round(U.getX(i) * 10) / 10);
  ok(['helmet', 'visor', 'rubber', 'suit', 'strap'].every(k => made.has(KINDS[k])), `${id}: helmet, visor, rubber, suit and straps are all there`);
  let room = 9;
  for (const side of [-REACH.side, 0, REACH.side]) for (const up of [-REACH.down, 0, REACH.up]) for (let i = 0; i < P.count; i++) {
    const n = new THREE.Vector3().fromBufferAttribute(N, i), p = headTurn(new THREE.Vector3().fromBufferAttribute(P, i).sub(n), up * U.getY(i), side * U.getY(i)).add(n);
    if (Math.abs(p.x) < H.at(p.z).w && p.y > H.at(p.z).foot) room = Math.min(room, H.over(p.x, p.z) - p.y);
  }
  ok(room > 0.03, `${id}: the turned helmet stays under the glass (${(room * 100).toFixed(0)} cm)`);
  const heads = new Set(); for (let i = 0; i < N.count; i++) heads.add(N.getZ(i).toFixed(2)); ok(heads.size === (id === 'st44' || id === 'nf12' ? 2 : 1), `${id}: ${heads.size} on board`);
}
console.log(`pilot: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
