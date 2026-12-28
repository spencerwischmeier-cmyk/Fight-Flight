// The hall's furniture drawn in runs (src/hall-runs.js): is every triangle that can be in the picture in it, in the order it was made, and how much is left out? Plain Node, a second.
import * as THREE from 'three';
import { furnish } from '../src/hangar-room-shape.js';
import { Runs, runsOf } from '../src/hall-runs.js';
let fails = 0; const check = (name, ok, more = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, more); };
const F = furnish(), t0 = performance.now(), runs = runsOf(F.pos, F.idx, F.low), ms = performance.now() - t0, P = F.pos, I = F.idx;
check('the runs are the whole list, one after the other, none over what hangs under the roof', runs[0].from === 0 && runs.at(-1).to === I.length && runs.every((r, i) => !i || r.from === runs[i - 1].to) && runs.some(r => r.from === F.low), `${runs.length} runs of ${I.length / 3} triangles, ${ms.toFixed(0)} ms`);
check('every corner lies in the ball of its run', runs.every(r => { for (let i = r.from; i < r.to; i++) { const k = I[i] * 3; if (Math.hypot(P[k] - r.x, P[k + 1] - r.y, P[k + 2] - r.z) > r.r) return false; } return true; }));
const g = new THREE.BufferGeometry(), mesh = new THREE.Mesh(g); mesh.position.set(300, 20, -70); mesh.rotation.set(0.05, 1.1, 0); mesh.updateMatrixWorld(); const R = new Runs(mesh, runs), v = new THREE.Vector3(), a = new THREE.Vector4(), m = new THREE.Matrix4();
let lost = 0, wrong = 0, drawn = 0, most = 0, stretches = 0, n = 0, all = 0;
for (const [w, h] of [[844, 390], [390, 844]]) for (let o = 0; o < 6.28; o += 0.35) for (const [tilt, d] of [[0.12, 24], [0.4, 18], [1.1, 26], [0.05, 7]]) {
  const c = new THREE.PerspectiveCamera(48, w / h, 0.5, 45000); c.position.copy(v.set(Math.sin(o) * Math.cos(tilt) * d, 1.5 + d * Math.sin(tilt), Math.cos(o) * Math.cos(tilt) * d).applyMatrix4(mesh.matrixWorld)); c.lookAt(v.set(0, 2, 0).applyMatrix4(mesh.matrixWorld)); c.updateMatrixWorld();
  const upto = tilt > 1 ? F.low : Infinity; R.see(c, upto); const S = R.sight, on = new Uint8Array(I.length / 3); let sum = 0; for (let i = 0; i < S.n; i++) { if (i && S.at[i] < S.at[i - 1] + S.many[i - 1]) wrong++; sum += S.many[i] / 3; on.fill(1, S.at[i] / 3, (S.at[i] + S.many[i]) / 3); }
  if (g.drawRange.start !== (S.n ? S.at[0] : 0) || g.drawRange.count !== (S.n ? S.many[0] : 0)) wrong++;
  m.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse).multiply(mesh.matrixWorld); for (let i = 0; i < Math.min(I.length, upto); i += 3) { if (on[i / 3]) continue; for (let k = 0; k < 3; k++) { const q = I[i + k] * 3; a.set(P[q], P[q + 1], P[q + 2], 1).applyMatrix4(m); if (a.w > 0 && Math.abs(a.x) < a.w && Math.abs(a.y) < a.w && a.z > -a.w) { lost++; break; } } }
  drawn += sum; all += Math.min(I.length, upto) / 3; most = Math.max(most, S.n); stretches += S.n; n++;
}
check('nothing in the picture is left out', lost === 0, `${n} views, ${lost} triangles lost`); check('its stretches lie in the order of the list, the first is the draw itself', wrong === 0);
check('less than half of it is drawn on the mean', drawn < 0.55 * all, `${Math.round(drawn / n)} of ${Math.round(all / n)} triangles, ${(stretches / n).toFixed(0)} stretches, at most ${most}`);
console.log(fails ? `${fails} FAILED` : 'all passed'); process.exit(fails ? 1 : 0);
