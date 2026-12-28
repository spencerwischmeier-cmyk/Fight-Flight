// The smoke trails' numbers (Ribbons in src/effects.js): trails with no head and well away are laid out every second or third frame.
// Two sets are fed the same missiles, one of them laid out in full every frame: what is seen must be the same to a small part of a
// point of the picture. usage: node tools/smoketest.node.mjs [folder of another version's src, to hold this one against]
import * as THREE from 'three';
import path from 'node:path';
import { Ribbons } from '../src/effects.js';
let fails = 0; const check = (n, ok, x = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', n, x); };
const other = process.argv[2] ? (await import(path.resolve(process.argv[2], 'effects.js'))).Ribbons : null;
const far = {}, A = new Ribbons(12, 96, far, null), B = new (other ?? Ribbons)(12, 96, far, null), cam = new THREE.Vector3(), p = new THREE.Vector3(), V = new THREE.Vector3(), wide = 1688, view = wide / 2 / Math.tan(0.75);
const shots = Array.from({ length: 14 }, (_, i) => ({ at: i * 1.3, k: [-1, -1], from: new THREE.Vector3(i % 3 * 300 - 300, 60, -i * 240), v: new THREE.Vector3(Math.sin(i) * 300, 40 * Math.cos(i * 2), -500 - 20 * i), life: 4 + i % 4 }));
let most = 0, alpha = 0, rested = 0, laid = 0, sun = 0;
for (let f = 0; f < 1500; f++) {
  const now = f / 60; cam.set(Math.sin(now * 0.3) * 200, 100, -now * 260);
  for (const s of shots) {
    if (s.k[0] < 0 && s.at <= now && !s.done) s.k = [A, B].map(R => R.open(10, 0.4, 4.2, 0.72, 1, 0.8));
    if (s.k[0] < 0) continue;
    const t = now - s.at; p.copy(s.from).addScaledVector(s.v, t); p.x += Math.sin(t * 2) * 40;
    if (t > s.life) { A.close(s.k[0]); B.close(s.k[1]); s.k = [-1, -1]; s.done = true; continue; }
    A.feed(s.k[0], p, now, 0.05, 2); B.feed(s.k[1], p, now, 0.05, 2);
  }
  if (!other) for (const r of B.items) r.rest = 0;
  for (let k = 0; k < 12; k++) if (A.items[k].used) { laid++; if (!A.items[k].open && A.items[k].rest > 0) rested++; }
  A.rebuild(cam, now); B.rebuild(cam, now);
  for (let k = 0; k < 12; k++) {
    const r = A.items[k]; if (!r.used) continue;
    for (let i = 0; i < Math.min(r.len, 96); i++) for (let e = 0; e < 2; e++) {
      const n = (k * 96 + i) * 2 + e, a = A.misc[n * 4 + 1], b = B.misc[n * 4 + 1];
      if (Math.max(a, b) < 0.01) continue;
      V.set(A.pos[n * 3], A.pos[n * 3 + 1], A.pos[n * 3 + 2]); const d = V.distanceTo(cam), off = V.distanceTo(p.set(B.pos[n * 3], B.pos[n * 3 + 1], B.pos[n * 3 + 2]));
      const px = off / d * view; if (px > most) most = px; alpha = Math.max(alpha, Math.abs(a - b)); sun = Math.max(sun, Math.abs(A.age[n * 4 + 1] - B.age[n * 4 + 1]) / 32767, Math.abs(A.age[n * 4 + 2] - B.age[n * 4 + 2]) / 32767);
    }
  }
}
check('nothing of the smoke is out of its place by half a point', most < 0.5, `${most.toFixed(3)} points at the most`);
check('nor thicker or thinner, nor lit otherwise', alpha < 0.01 && sun < 0.05, `${alpha.toFixed(4)} ${sun.toFixed(4)}`);
check('and a good share of it was left to rest', rested > laid * 0.2, `${(100 * rested / laid).toFixed(0)}% of ${laid}`);
console.log(fails ? `${fails} failed` : 'all passed'); process.exit(fails ? 1 : 0);
