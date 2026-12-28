// The hall's furniture, 52,000 triangles in one list, and from any place in it two thirds of them stand behind the eye or beside the picture. The list stays as it was made, in its order (so what lies a finger before
// something else is still drawn after it); it is only known in runs, each with the ball it fits in, and a frame says which stretches of it are drawn. The same picture to the last bit: tools/hallsame.chrome.mjs, tools/hallrunstest.node.mjs.
import * as THREE from 'three';
import { InSight } from './in-sight.js';

const WIDE = 5, MOST = 600, GAP = 72;      // a run is no wider than so many metres from its middle, nor longer than so many triangles; two stretches nearer than so many triangles are one
// (`stop`: a place in the list that no run goes over)
export function runsOf(pos, idx, stop = -1) {
  const out = [], n = idx.length, far = WIDE * WIDE * 4; let from = 0, x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
  const close = to => { if (to > from) out.push({ from, to, x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, r: Math.sqrt((x1 - x0) ** 2 + (y1 - y0) ** 2 + (z1 - z0) ** 2) / 2 + 0.01 }); from = to; x0 = y0 = z0 = 1e9; x1 = y1 = z1 = -1e9; };
  for (let i = 0; i < n; i += 3) {
    let a0 = 1e9, b0 = 1e9, c0 = 1e9, a1 = -1e9, b1 = -1e9, c1 = -1e9;
    for (let k = i; k < i + 3; k++) { const o = idx[k] * 3, x = pos[o], y = pos[o + 1], z = pos[o + 2]; if (x < a0) a0 = x; if (x > a1) a1 = x; if (y < b0) b0 = y; if (y > b1) b1 = y; if (z < c0) c0 = z; if (z > c1) c1 = z; }
    const dx = Math.max(x1, a1) - Math.min(x0, a0), dy = Math.max(y1, b1) - Math.min(y0, b0), dz = Math.max(z1, c1) - Math.min(z0, c0);
    if (i > from && (i === stop || i - from >= MOST * 3 || dx * dx + dy * dy + dz * dz > far)) close(i);
    if (a0 < x0) x0 = a0; if (a1 > x1) x1 = a1; if (b0 < y0) y0 = b0; if (b1 > y1) y1 = b1; if (c0 < z0) z0 = c0; if (c1 > z1) z1 = c1;
  }
  close(n); return out;
}
const F = new THREE.Frustum(), M = new THREE.Matrix4();
export class Runs {
  constructor(mesh, runs) { this.mesh = mesh; this.runs = runs; this.sight = new InSight(mesh); this.off = false; }
  // just before the mesh is drawn for this camera; `upto`: no more of the list than that
  see(camera, upto = Infinity) {
    const g = this.mesh.geometry, S = this.sight; S.start(); if (this.off) { g.setDrawRange(0, upto); return; }
    const P = F.setFromProjectionMatrix(M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(this.mesh.matrixWorld), camera.coordinateSystem).planes; let from = -1, to = -1;
    for (const q of this.runs) {
      if (q.from >= upto) break; let out = false; for (let i = 0; i < 6 && !out; i++) { const n = P[i].normal; out = n.x * q.x + n.y * q.y + n.z * q.z + P[i].constant < -q.r; } if (out) continue;
      if (from >= 0 && q.from - to <= GAP * 3) to = q.to; else { if (from >= 0) S.add(from, to); from = q.from; to = q.to; }
    }
    if (from >= 0) S.add(from, to); g.setDrawRange(S.n ? S.at[0] : 0, S.n ? S.many[0] : 0);
  }
}
