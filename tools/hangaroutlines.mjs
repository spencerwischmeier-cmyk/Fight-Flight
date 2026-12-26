// The outline of every aircraft from above, for the hangar's strip of pictures: traced from the real shapes, no browser.
// Writes src/hangar-outlines.js: plain data, one CSS path an aircraft, in the pixels of the little picture (W by H, nose to the
// right), all to nearly one scale so that a small one looks small. RUN IT AGAIN AFTER A SHAPE HAS CHANGED OR A NEW ONE HAS COME.
// usage: node tools/hangaroutlines.mjs          (says which would change)
//        node tools/hangaroutlines.mjs write    (writes them)
//        node tools/hangaroutlines.mjs check    (fails if any is out of date)
import fs from 'node:fs';
import { AIRFRAMES } from '../src/airframes.js';
import { buildAircraft, poseOf } from '../src/aircraft/index.js';
import * as THREE from 'three';

export const W = 50, H = 38;                   // the picture's size, CSS pixels (index.html, .hg-strip i)
const FULL = 21, STEP = 0.07;                  // metres that fill it; metres a square of the grid it is traced on

// every triangle of the aircraft with its wheels up, laid flat on a grid: inside or outside
function grid(id) {
  const m = buildAircraft(id), pose = poseOf(m, { gear: 0 }), geos = Object.entries(m.parts).filter(([, g]) => g?.attributes?.position).map(([, g]) => [g, null]), made = {};
  for (const v of m.movers ?? []) {
    const by = Object.keys(v.by ?? {});
    const M = new THREE.Matrix4().compose(v.origin, new THREE.Quaternion().setFromAxisAngle(v.axis, pose[v.name] ?? 0), new THREE.Vector3(1, 1, 1));
    if (v.parent && made[v.parent]) M.premultiply(made[v.parent]);
    made[v.name] = M;
    if (by.length && by.every(k => /^(gear|squat|press|dip|spin|spinN|bay|hook|bar)$/.test(k)) || /^(hook|launchBar)$/.test(v.name) || v.material === 'blur') continue;
    geos.push([v.geo, M]);
  }
  const p = new THREE.Vector3(), tris = []; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (const [g, M] of geos) {
    const P = g.attributes.position, ix = g.index?.array, n = ix ? ix.length : P.count, xs = new Float32Array(P.count), zs = new Float32Array(P.count);
    for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i); if (M) p.applyMatrix4(M); xs[i] = p.x; zs[i] = p.z; }
    for (let i = 0; i + 2 < n; i += 3) {
      const a = ix ? ix[i] : i, b = ix ? ix[i + 1] : i + 1, c = ix ? ix[i + 2] : i + 2;
      tris.push(xs[a], zs[a], xs[b], zs[b], xs[c], zs[c]);
      for (const k of [a, b, c]) { x0 = Math.min(x0, xs[k]); x1 = Math.max(x1, xs[k]); z0 = Math.min(z0, zs[k]); z1 = Math.max(z1, zs[k]); }
    }
  }
  const w = Math.ceil((z1 - z0) / STEP) + 4, h = Math.ceil((x1 - x0) / STEP) + 4, on = new Uint8Array(w * h);      // (across the picture is along the aircraft)
  for (let i = 0; i < tris.length; i += 6) {
    const u = k => (z1 - tris[i + k * 2 + 1]) / STEP + 2, v = k => (tris[i + k * 2] - x0) / STEP + 2, ax = u(0), ay = v(0), bx = u(1), by = v(1), cx = u(2), cy = v(2), area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
    for (let y = Math.max(0, Math.floor(Math.min(ay, by, cy))); y <= Math.min(h - 1, Math.ceil(Math.max(ay, by, cy))); y++) for (let x = Math.max(0, Math.floor(Math.min(ax, bx, cx))); x <= Math.min(w - 1, Math.ceil(Math.max(ax, bx, cx))); x++) {
      if (on[y * w + x]) continue;
      const s = Math.sign(area) || 1, e = 0.35 * Math.abs(s);      // (a hair of slack, so that thin things and seams are not lost)
      const len = (qx, qy, rx, ry) => Math.hypot(rx - qx, ry - qy) || 1, d = (qx, qy, rx, ry) => s * ((rx - qx) * (y - qy) - (x - qx) * (ry - qy)) / len(qx, qy, rx, ry);
      if (d(ax, ay, bx, by) >= -e && d(bx, by, cx, cy) >= -e && d(cx, cy, ax, ay) >= -e && x >= Math.min(ax, bx, cx) - e && x <= Math.max(ax, bx, cx) + e && y >= Math.min(ay, by, cy) - e && y <= Math.max(ay, by, cy) + e) on[y * w + x] = 1;
    }
  }
  return { on, w, h, long: z1 - z0, span: x1 - x0 };
}
// the edges between inside and outside, joined into loops, then thinned to the points that matter
function loops({ on, w, h }) {
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : on[y * w + x]), next = new Map(), key = (x, y) => y * (w + 1) + x;
  const edge = (a, b, c, d) => { const k = key(a, b); (next.get(k) ?? next.set(k, []).get(k)).push([c, d]); };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (at(x, y)) { if (!at(x, y - 1)) edge(x, y, x + 1, y); if (!at(x + 1, y)) edge(x + 1, y, x + 1, y + 1); if (!at(x, y + 1)) edge(x + 1, y + 1, x, y + 1); if (!at(x - 1, y)) edge(x, y + 1, x, y); }
  const out = [];
  for (const [k0, list] of next) while (list.length) {
    const start = [k0 % (w + 1), Math.floor(k0 / (w + 1))], loop = [start]; let p = list.pop();
    while (p && (p[0] !== start[0] || p[1] !== start[1])) { loop.push(p); p = next.get(key(...p))?.pop(); }
    out.push(loop);
  }
  return out;
}
const size = l => Math.abs(l.reduce((s, p, i) => { const q = l[(i + 1) % l.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
function thin(l, tol) {
  const far = (a, b) => { let best = 0, at = -1; const dx = l[b][0] - l[a][0], dy = l[b][1] - l[a][1], n = Math.hypot(dx, dy) || 1; for (let i = a + 1; i < b; i++) { const d = Math.hypot(dx, dy) ? Math.abs((l[i][0] - l[a][0]) * dy - (l[i][1] - l[a][1]) * dx) / n : Math.hypot(l[i][0] - l[a][0], l[i][1] - l[a][1]); if (d > best) { best = d; at = i; } } return [best, at]; };
  const keep = new Set([0, l.length - 1]), todo = [[0, l.length - 1]];
  while (todo.length) { const [a, b] = todo.pop(), [d, i] = far(a, b); if (d > tol && i > 0) { keep.add(i); todo.push([a, i], [i, b]); } }
  return [...keep].sort((a, b) => a - b).map(i => l[i]);
}
export function outline(id) {
  const g = grid(id), k = Math.sqrt((W / FULL) * Math.min((W - 1) / g.long, (H - 1) / g.span)), s = Math.min(k, (W - 1) / g.long, (H - 1) / g.span) * STEP;      // (half way between one scale for all and each as large as it will go)
  const f = v => (Math.round(v * 10) / 10).toString().replace(/^(-?)0\./, '$1.');
  return loops(g).filter(l => size(l) * s * s > 0.9).map(l => { const i = l.reduce((b, p, j) => (p[0] > l[b][0] ? j : b), 0), r = [...l.slice(i), ...l.slice(0, i)]; return 'M' + thin(r, 0.28 / s).map(p => `${f((p[0] - g.w / 2) * s + W / 2)} ${f((p[1] - g.h / 2) * s + H / 2)}`).join('L') + 'Z'; }).join('');
}
if (process.argv[1]?.endsWith('hangaroutlines.mjs')) {
  const file = new URL('../src/hangar-outlines.js', import.meta.url), was = fs.existsSync(file) ? (await import(file)).OUTLINES : {}, now = {};
  for (const a of AIRFRAMES) { now[a.id] = outline(a.id); console.log(a.id, now[a.id].length, 'characters', now[a.id] === was[a.id] ? '' : was[a.id] ? 'CHANGED' : 'NEW'); }
  if (process.argv[2] === 'write') fs.writeFileSync(file, `// Every aircraft's outline from above, nose to the right, as a CSS path ${W} by ${H} pixels. Made by tools/hangaroutlines.mjs from the\n// real shapes: do not edit it, run that again (\`node tools/hangaroutlines.mjs write\`) when a shape changes.\nexport const OUTLINES = {\n${AIRFRAMES.map(a => `  ${a.id}: '${now[a.id]}',`).join('\n')}\n};\n`);
  const old = AIRFRAMES.filter(a => now[a.id] !== was[a.id]).map(a => a.id);
  if (process.argv[2] === 'check') { console.log(old.length ? `FAIL out of date: ${old.join()}: run node tools/hangaroutlines.mjs write` : 'all passed'); process.exit(old.length ? 1 : 0); }
}
