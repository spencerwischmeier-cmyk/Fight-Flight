// The burst of a missile (docs/FIRE.md, "The burst"): its pictures, their order in time, and what the fight makes of them once they have come.
// usage: node tools/bursttest.node.mjs
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { BOX, HEAT, LAST, LONG, MID, READY, SHOTS, at as sizeAt, frameAt, putBurst, putHeat, wantBurst } from '../src/burst-picture.js';
import { Moment } from '../src/moment.js';
import { setup, step, seed } from './pilotwatch.node.mjs';
let bad = 0; const check = (name, ok, more = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', name, more); }, root = path.resolve(import.meta.dirname, '..');
const kb = f => fs.statSync(path.join(root, 'art', f)).size / 1024;
check('both files are there and light', kb('burst.webp') > 40 && kb('burst.webp') < 230 && kb('burst-heat.webp') > 5 && kb('burst-heat.webp') < 70, `${kb('burst.webp').toFixed(0)} and ${kb('burst-heat.webp').toFixed(0)} KB`);
for (const [n, A] of [['height', BOX], ['length', LONG]]) check(`one ${n} a picture, and it only grows, never by a jump`, A.length === SHOTS && A.every((b, i) => b > 1 && (!i || (b >= A[i - 1] && b < A[i - 1] * 1.3))), `${A[0]} to ${A[SHOTS - 1]} m`);
check('longer than high, and its middle never jumps', LONG.every((l, i) => l > BOX[i]) && MID.length === SHOTS && MID.every((m, i) => !i || Math.abs(m - MID[i - 1]) < 1.5));
{ let was = -1, ok = true, most = 0; for (let t = 0; t < 9; t += 1 / 60) { const f = frameAt(t); ok &&= f >= was && f < SHOTS - 1 && Number.isFinite(sizeAt(f).box + sizeAt(f).long + sizeAt(f).mid); if (t > 0.2) most = Math.max(most, f - was); was = f; } check('time runs through them in order and stops at the last but one, less than one a frame after the first fifth of a second', ok && most < 1 && frameAt(LAST) > SHOTS - 2, most.toFixed(2)); }
wantBurst(); check('nothing of it until the pictures have come', !READY.burst && HEAT.value.image.width === 2);
const kinds = C => { const n = {}; for (const p of C.parts) if (p.alive) n[p.kind] = (n[p.kind] ?? 0) + 1; return n; }, at = new THREE.Vector3(0, 1500, -400);
{ seed(3); const { combat: C } = setup('normal', [0, 1500, 0]); C.explode(at, 1); const n = kinds(C); check('until then a blast is built of lumps, as before', n.boil > 3 && !n.burst, JSON.stringify(n)); }
putBurst(new Uint8Array(1024 * 1024 * 4)); { const q = new Uint8Array(512 * 512 * 4); q[0] = 1; q[1] = 2; q[2] = 3; q[3] = 4; putHeat(q); const d = HEAT.value.image.data; check('the heat is laid together out of its four quarters', d[0] === 1 && d[512] === 2 && d[512 * 1024] === 3 && d[512 * 1024 + 512] === 4 && d.length === 1024 * 1024); }
check('and with both here it is used', READY.burst);
{ seed(3); const F = setup('normal', [0, 1500, 4000]), C = F.combat, [e] = C.spawn(1, { kind: 'fighter', hold: 99 }); e.pos.copy(at); e.fwd.set(1, 0, 0); e.speed = 230;
  C.explode(at, 1); let n = kinds(C); check('one body where there were lumps, and fewer puffs in all', n.burst === 1 && !n.boil && !n.finger && Object.values(n).reduce((a, b) => a + b, 0) < 28, JSON.stringify(n));
  const b = C.parts.find(p => p.alive && p.kind === 'burst'); check('drawn out along the way the aircraft was going', b.rx > 0.85 && Math.abs(Math.hypot(b.rx, b.ry, b.rz) - 1) < 1e-6, b.rx.toFixed(2));
  C.explode(at, 1.7); n = kinds(C); check('a great one goes up twice', n.burst === 3); C.groundBlast(new THREE.Vector3(300, 4, -500), 1.1, false); const g = C.parts.filter(p => p.alive && p.kind === 'burst').pop(); check('on the ground it goes up', C.parts.some(p => p.alive && p.kind === 'burst' && p.ry > 0.85), g.ry.toFixed(2));
  { const n0 = C.parts.filter(p => p.alive && p.wet).length; C.groundBlast(new THREE.Vector3(0, 4, -700), 1, true); const W = C.parts.filter(p => p.alive && p.wet); check('on the sea two columns of water go up with it, higher than wide', n0 === 0 && W.length === 2 && W.every(p => p.s0 > p.s1), W.map(p => `${p.s0.toFixed(0)} x ${p.s1.toFixed(0)} m`).join(', ')); C._spawn('burst', at, 0, 0, 0, 1, 1, 1); check('and a puff used again is not wet any more', C.parts.filter(p => p.alive && p.kind === 'burst').some(p => !p.wet)); }
  { const m = new Moment(); m.gather(C, at); check('and its light falls on what is round it', m.blasts.filter(b => b.k > 0.9).length >= 2, m.blasts.map(b => b.k.toFixed(1)).join(' ')); }
  // what is laid out for drawing, over its whole life, from near and far: sound numbers (the picture's, and over it how far the ball leans), never wider than it should be, gone at the end
  const cam = new THREE.PerspectiveCamera(50, 2, 1, 60000), S = C.sprites; let ok = true, seen = 0, wide = 0, last = 0;
  for (let i = 0; i < 60 * 9; i++) { C.player.invuln = 9; step(F); cam.position.set(at.x, at.y + 20, at.z + (i % 3 ? 300 : 4000)); cam.lookAt(at); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); C.prepare(cam);
    for (let k = 0; k < S.count; k++) { const o = k * 4; for (let q = 0; q < 4; q++) ok &&= Number.isFinite(S.aPos[o + q]) && Number.isFinite(S.aCol[o + q]) && Number.isFinite(S.aMisc[o + q]); if (S.aMisc[o + 1] === 6) { seen++; last = i; wide = Math.max(wide, S.aPos[o + 3]); ok &&= S.aCol[o + 1] >= 0 && S.aCol[o + 1] % 64 < SHOTS - 1 && S.aCol[o + 1] < 64 * 256 && S.aCol[o + 3] <= 1; } } }
  check('sound numbers to its end, and then it is gone', ok && seen > 300 && wide < 210 && last < 60 * 8.6, `${seen} laid out, ${wide.toFixed(0)} m at the most, the last after ${(last / 60).toFixed(1)} s`);
}
console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
