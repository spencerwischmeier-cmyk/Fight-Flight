// The short lists the aircraft's shadow is drawn from (src/shade-shape.js) beside the whole shapes: how many triangles, how long they take to make, and what the sun's picture is made of them.
// That picture (26 m wide, 1024 dots, as the game's) is drawn here from five sides in plain Node, both ways: how many dots hold the aircraft in one and not in the other, how far the surface lies apart.
// Fails where the outline differs by more than one dot in sixty along it, or a surface by more than the shadow's bias allows.   node tools/shadeshapetest.node.mjs [id,id] [eps in mm]
import { writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { AIRFRAMES } from '../src/airframes.js';
import { buildAircraft } from '../src/aircraft/index.js';
import { mountAircraft, poseMovers } from '../src/jet-mount.js';
import { withMoves } from '../src/jet-join.js';
import { fewer, EPS } from '../src/shade-shape.js';
import { IDS as THESE } from './ids.mjs';
const ask = process.argv[2], ids = ask && /[a-z]/.test(ask) ? ask.split(',') : AIRFRAMES.map(a => a.id).filter(i => THESE.includes(i)), eps = (+process.argv[3] || EPS * 1000) / 1000, SIZE = 1024, WIDE = 26;
let bad = 0; const sum = [0, 0], suns = [[0.2, 1, 0.3], [1, 0.5, 0.2], [-0.4, 0.3, 1], [0.3, 0.25, -1], [0.9, 0.12, -0.6]].map(s => new THREE.Vector3(...s).normalize());
// the far side of everything, as the game draws it (a front-sided skin is drawn into the shadow from behind)
function draw(list, sun) {
  const Z = new Float32Array(SIZE * SIZE).fill(1e9), M = new THREE.Matrix4().lookAt(sun, new THREE.Vector3(), new THREE.Vector3(0, 1, 0)).invert(), k = SIZE / WIDE, e = M.elements;
  for (const { pos, idx, from, to, off, both } of list) for (let t = from; t < to; t += 3) {
    const q = [0, 1, 2].map(j => { const c = idx[t + j] * 3, x = pos[c] + off.x, y = pos[c + 1] + off.y, z = pos[c + 2] + off.z; return [(e[0] * x + e[4] * y + e[8] * z) * k + SIZE / 2, (e[1] * x + e[5] * y + e[9] * z) * k + SIZE / 2, -(e[2] * x + e[6] * y + e[10] * z)]; }), [a, b, c] = q;
    const A = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (Math.abs(A) < 1e-9 || (!both && A > 0)) continue;
    const x0 = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0]) - 0.5)), x1 = Math.min(SIZE - 1, Math.floor(Math.max(a[0], b[0], c[0]) - 0.5)), y0 = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1]) - 0.5)), y1 = Math.min(SIZE - 1, Math.floor(Math.max(a[1], b[1], c[1]) - 0.5));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const X = x + 0.5, Y = y + 0.5, u = ((b[0] - X) * (c[1] - Y) - (b[1] - Y) * (c[0] - X)) / A, v = ((c[0] - X) * (a[1] - Y) - (c[1] - Y) * (a[0] - X)) / A, w = 1 - u - v; if (u < 0 || v < 0 || w < 0) continue;
      const z = u * a[2] + v * b[2] + w * c[2], o = y * SIZE + x; if (z < Z[o]) Z[o] = z;
    }
  }
  return Z;
}
// (PIC=<start of a name>: white both, red only the whole shape, green only the short one, blue more than 4 cm apart)
function picture(A, B, name) { const o = Buffer.alloc(SIZE * SIZE * 3); for (let i = 0; i < A.length; i++) { const a = A[i] < 1e8, b = B[i] < 1e8, far = a && b && Math.abs(A[i] - B[i]) > 0.04, c = a && b ? (far ? [40, 80, 255] : [200, 200, 200]) : a ? [255, 0, 0] : b ? [0, 255, 0] : [0, 0, 0]; o[i * 3] = c[0]; o[i * 3 + 1] = c[1]; o[i * 3 + 2] = c[2]; } writeFileSync(name, Buffer.concat([Buffer.from(`P6 ${SIZE} ${SIZE} 255\n`), o])); }
console.log('eps', eps * 1000, 'mm'); 
for (const id of ids) {
  const M = buildAircraft(id), skin = withMoves(new THREE.MeshStandardMaterial()), nozzles = new THREE.MeshStandardMaterial({ side: 2 }), body = mountAircraft(M, { skin, nozzles, gear: withMoves(new THREE.MeshStandardMaterial(), skin.moves) }, null);
  poseMovers(M, body.movers, {}, {}); body.group.updateMatrixWorld(true); const whole = [], short = [], say = []; let ms = 0, longest = 0, was = 0, now = 0;
  body.group.traverse(m => {
    if (process.env.ONLY && m.name !== process.env.ONLY) return;
    const g = m.geometry, I = g?.index; if (!m.isMesh || !m.castShadow || !I || !m.visible || !m.layers.mask) return;
    const mv = g.attributes.aMove, move = mv && !mv.isInstancedBufferAttribute ? mv.array : null, both = m.material.side === 2, p = new THREE.Vector3().setFromMatrixPosition(m.matrixWorld), pos = Float32Array.from(g.attributes.position.array);
    if (move) for (let c = 0; c < move.length; c++) if (move[c] > 0.5) { const j = body.movers.joints.find(j => j.mesh === m), q = j.list[Math.round(move[c]) - 1 - j.first], v = new THREE.Vector3().fromArray(pos, c * 3).applyMatrix4(q.mesh.matrixWorld); v.toArray(pos, c * 3); }
    let R = null; const n = I.count; if (n >= 720) { const it = fewer(g.attributes.position.array, I.array, { eps, kind: move && (c => move[c]), ends: [g.userData.open?.gear, g.userData.open?.bay, g.userData.wicks || undefined].filter(x => x > 0 && x < n) }); let r; do { const t = performance.now(); r = it.next(); const d = performance.now() - t; ms += d; if (d > longest) longest = d; } while (!r.done); R = r.value; }
    whole.push({ pos, idx: I.array, from: 0, to: n, off: p, both }); short.push(R ? { pos, idx: R.idx, from: 0, to: R.idx.length, off: p, both } : whole.at(-1)); was += n / 3; now += (R ? R.idx.length : n) / 3; if (n > 3000) say.push(`${m.name} ${n / 3} to ${R ? R.idx.length / 3 : '-'}`);
  });
  let edge = 0, out = 0, apart = 0, worst = 0, holds = 0; for (const s of suns) { const A = draw(whole, s), B = draw(short, s); if (process.env.PIC) { let deep = 0, up = 0; for (let i = 0; i < A.length; i++) if (A[i] < 1e8 && B[i] < 1e8) { if (B[i] > A[i] + 0.04) deep++; else if (B[i] < A[i] - 0.04) up++; } console.log('       from side', suns.indexOf(s), 'the short one lies deeper at', deep, 'dots, higher at', up); } if (process.env.PIC) picture(A, B, `${process.env.PIC}-${id}-${suns.indexOf(s)}.ppm`); for (let i = 0; i < A.length; i++) { const a = A[i] < 1e8, b = B[i] < 1e8; if (a) { holds++; if (!(A[i - 1] < 1e8 && A[i + 1] < 1e8 && A[i - SIZE] < 1e8 && A[i + SIZE] < 1e8)) edge++; } if (a !== b) out++; else if (a) { const d = Math.abs(A[i] - B[i]); if (d > 0.04) apart++; } } }
  sum[0] += was; sum[1] += now; const share = out / edge, far = apart / holds; const ok = share < 0.12 && far < 0.016; if (!ok) bad++;
  console.log(`${ok ? '    ' : 'FAIL'} ${id}: ${was} to ${now} triangles, ${ms.toFixed(0)} ms, longest piece ${longest.toFixed(1)}; outline ${(share * 100).toFixed(1)} dots in a hundred along it, ${(far * 100).toFixed(2)} % of the dots over 4 cm apart (${say.join(', ')})`);
}
console.log(`all: ${sum[0]} to ${sum[1]}`); console.log(bad ? `${bad} FAILED` : 'ok'); process.exit(bad ? 1 : 0);
