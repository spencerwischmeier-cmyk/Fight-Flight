// The canopies of all ten aircraft, measured: is each one smooth, taut surface that a reflection slides over
// without a wobble, does it leave the nose at a rake, stand highest just behind the pilot's head, and does the body
// take over behind it without a step? Five have a windscreen of flat panes (src/aircraft/panes.js): there the front pane must
// be flat, the quarter panes straight along every line from their corner, and the hood behind the bow as smooth as ever. Plain Node:  node tools/canopytest.node.mjs
import * as THREE from 'three';
import { buildAircraft } from '../src/aircraft/index.js';
const DEG = Math.PI / 180, IDS = ['sf26', 'vg31', 'bw52', 'tb12', 'dl9', 'st44', 'fs17', 'aj8', 'cj3', 'vt70'];
let good = 0, bad = 0;
const ok = (c, what, more = '') => { if (c) good++; else { bad++; console.log('FAIL', what, more); } };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = a => Math.hypot(...a), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const between = (a, b) => 2 * Math.asin(Math.min(1, len(sub(a, b)) / 2)) / DEG;
// A windscreen of panes: what each pane is, and that what is drawn is that.
function panes(H, m, t) {
  const S = H.screen, P = m.parts.canopy.attributes.position, Q = m.parts.canopy.attributes.normal; let flat = 0, tilt = 0, seen = 0, lean = 0;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), n = [Q.getX(i), Q.getY(i), Q.getZ(i)]; if (z > S.bowZ - 1e-6) continue;
    if (Math.abs(x) < S.strut(z) - 1e-4) { seen++; flat = Math.max(flat, Math.abs(P.getY(i) - S.mid(x, z))); tilt = Math.max(tilt, between(n, S.facing((Math.sign(x) || 1) * 1e-6, z, false)) * (S.split && Math.abs(x) < 1e-6 ? 0 : 1)); }
    else if (z > S.zF + 0.05 && Math.abs(x) > S.strut(z) + 1e-4) lean = Math.max(lean, Math.abs(P.getY(i) - H.over(x, z))); }
  ok(seen > 5 && flat < 1e-4 && tilt < 0.05, `${t} the front pane is flat`, `${flat} m, ${tilt.toFixed(2)} degrees`);
  ok(lean < 2e-4, `${t} the quarter panes are drawn where they are`, lean);
  let off = 0, back = 0, last = null; const B = H.smooth.at(S.bowZ).w;
  for (let i = 1; i < 30; i++) { const X = S.high + (B * 0.98 - S.high) * i / 30, at = k => S.facing(S.low + (X - S.low) * k, S.zF + (S.bowZ - S.zF) * k, true), n = at(0.95); off = Math.max(off, between(n, at(0.3)), between(n, at(0.6))); const g = Math.atan2(n[1], n[0]); if (last !== null && g > last + 1e-6) back++; last = g; }
  ok(off < 0.05, `${t} along every line from its corner a quarter pane faces one way`, off.toFixed(3)); ok(back === 0, `${t} and round it the panes turn one way`, back);
}
for (const id of IDS) {
  const m = buildAircraft(id), H = m.parts.canopy.userData.hood, t = id + ':';
  if (!H) { ok(false, `${t} its canopy is the kit's hood`); continue; }
  const SC = H.screen, { z0, z1, zE } = H, N = 160, zA = SC ? SC.bowZ : z0 + 0.03, zs = Array.from({ length: N + 1 }, (_, i) => zA + (zE - zA) * i / N);
  if (SC) panes(H, m, t);
  // ---- the crown's line: bends one way from the nose to the end of the glass, and evenly
  const bends = [], tops = zs.map(z => H.at(z).top);
  for (let i = 1; i < N; i++) bends.push(-(tops[i + 1] - 2 * tops[i] + tops[i - 1]) / ((zs[1] - zs[0]) ** 2));
  const lo = Math.min(...bends), hi = Math.max(...bends);
  ok(lo > 0.02, `${t} the crown bends one way only, with no flat spot`, lo.toFixed(3));
  ok(hi / lo < 9, `${t} the crown bends evenly`, `${lo.toFixed(3)} to ${hi.toFixed(3)} a metre`);
  ok(bends.every((b, i) => !i || Math.abs(b - bends[i - 1]) < 0.06 * hi), `${t} the crown has no kink`);
  // ---- the sill seen from above: bends one way too
  { let worst = 9; const w = zs.map(z => H.at(z).w); for (let i = 1; i < N; i++) worst = Math.min(worst, 2 * w[i] - w[i + 1] - w[i - 1]); ok(worst > 0, `${t} the sill bends one way only`, worst); }
  // ---- normals along lines fore and aft, and across sections: they turn one way, and no step jumps out
  let back = 0, jump = 0, where = '';
  for (const a of [25, 45, 65, 90, 115, 135, 155]) {
    const n = zs.map(z => H.normal(z, a * DEG)), turn = [];
    for (let i = 1; i <= N; i++) { turn.push(between(n[i], n[i - 1])); }
    // (one way: every small turn is about much the same axis as the whole of them together; the lines low on the sides
    // also follow the sill, which dips and rises with the body, so for them only the evenness is asked)
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], ax = n.slice(1).map((v, i) => cross(n[i], v)), sum = ax.reduce((p, q) => [p[0] + q[0], p[1] + q[1], p[2] + q[2]], [0, 0, 0]);
    if (a > 40 && a < 140) ax.forEach((v, i) => { if (dot(v, sum) <= 0) { back += turn[i]; where ||= `line ${a}, z ${zs[i].toFixed(2)}`; } });
    for (let i = 9; i < N - 1; i++) { const near = (turn[i - 1] + turn[i + 1]) / 2; if (turn[i] > near * 1.35 + 0.02) { jump++; where ||= `line ${a}, z ${zs[i].toFixed(2)}: ${turn[i].toFixed(3)} beside ${near.toFixed(3)}`; } }
  }
  ok(back < 0.6, `${t} along every line fore and aft the normals turn one way`, `${back.toFixed(2)} degrees of turning back; ${where}`);
  ok(jump === 0, `${t} and no step of the turn jumps out`, where);
  { let wrong = 0, most = 0; for (const z of zs.filter((_, i) => i % 8 === 0)) { let last = null, sum = 0, big = 0; for (let k = 0; k <= 40; k++) { const n = H.normal(z, Math.PI * k / 40), g = Math.atan2(n[1], -n[0]); if (last !== null) { if (g < last - 1e-5) wrong++; sum += g - last; big = Math.max(big, g - last); } last = g; } most = Math.max(most, big / (sum / 40)); }
    ok(wrong === 0 && most < 2.6, `${t} round every section the normals turn one way and evenly`, `${wrong} turn back, the sharpest place ${most.toFixed(1)} times the mean`); }
  // ---- what is drawn is that surface: true normals, and flat triangles never far from it
  const P = m.parts.canopy.attributes.position, Q = m.parts.canopy.attributes.normal, I = m.parts.canopy.index;
  { let off = 0, at = 0; for (let i = 0; i < I.count; i += 3) { let x = 0, y = 0, z = 0; for (let k = 0; k < 3; k++) { const v = I.getX(i + k); x += P.getX(v) / 3; y += P.getY(v) / 3; z += P.getZ(v) / 3; } const q = I.getX(i), e = Math.abs(H.over(x, z) - y) * Q.getY(q); if (e > off) { off = e; at = z; } }
    ok(off < 0.009, `${t} the triangles stay on the curve`, `${(off * 1000).toFixed(1)} mm at ${at.toFixed(2)}`); }
  { let worst = 0, at = 0; const f = [0, 0, 0], u = new THREE.Vector3(), v = new THREE.Vector3(), w = new THREE.Vector3(); for (let i = 0; i < I.count; i += 3) { for (let k = 0; k < 3; k++) f[k] = I.getX(i + k); u.fromBufferAttribute(P, f[0]); v.fromBufferAttribute(P, f[1]).sub(u); w.fromBufferAttribute(P, f[2]).sub(u); v.cross(w); if (v.length() < 1e-4 || u.z < z0 + (SC ? 0.2 : 0.12)) continue; v.normalize(); for (const k of f) { const d = between([v.x, v.y, v.z], [Q.getX(k), Q.getY(k), Q.getZ(k)]); if (d > worst) { worst = d; at = P.getZ(k); } } }
    ok(worst < 24, `${t} the normals agree with the triangles they light`, `${worst.toFixed(0)} degrees at ${at.toFixed(2)}`); }
  // ---- its place on the aircraft
  const rake = Math.atan(H.rake) / DEG, head = m.anchors.head, two = id === 'st44';
  ok(rake >= 20 && rake <= 48, `${t} the windscreen leaves the nose at a rake`, `${rake.toFixed(0)} degrees`);
  ok(H.zPeak >= head.z - 0.2 && H.zPeak <= head.z + (two ? 1.4 : 0.45), `${t} it stands highest by the pilot's head`, `${H.zPeak} against ${head.z}`);
  { let low = 1, lowAt = '', step = 0, last = null; for (let i = 0; i <= 200; i++) { const z0t = SC ? SC.zF + 0.17 : z0, z = z0t + 0.05 + (z1 - z0t - 0.05) * i / 200, c = H.at(z); for (const k of z < z0 + 0.3 ? [0, 0.3, 0.6] : [0, 0.3, 0.6, 0.8]) { const e = H.over(c.w * k, z) - H.topY(z, c.w * k); if (e < low) { low = e; lowAt = `${z.toFixed(2)}, ${k} of the way out`; } } if (last !== null && z > zE - 0.1) step = Math.max(step, Math.abs((c.top - last[0]) - last[1])); last = [c.top, last ? c.top - last[0] : 0]; }
    ok(low > 0.002, `${t} the body never comes up through the glass or the fairing`, `${low.toFixed(3)} at ${lowAt}`);
    ok(step < 0.004, `${t} the spine takes the line over without a kink`, step.toFixed(4)); const c = H.at(z1); ok(Math.abs(c.top - H.topY(z1, 0)) < 0.012 && Math.abs(c.foot - H.topY(z1, c.w)) < 0.012, `${t} and ends in the body's own skin`); }
  { let room = 9; const G = m.parts.pilot.attributes.position; for (let i = 0; i < G.count; i++) { const x = G.getX(i), y = G.getY(i), z = G.getZ(i); if (Math.abs(x) < H.at(z).w && y > H.at(z).foot) room = Math.min(room, H.over(x, z) - y); } ok(room > 0.06, `${t} the helmet has room under the glass`, `${(room * 100).toFixed(0)} cm`);
    ok(H.over(0, m.anchors.eye.z) - m.anchors.eye.y > 0.12, `${t} and so has the eye`); }
  { let off = 0; const G = m.parts.frame.attributes.position; for (let i = 0; i < G.count; i++) { const x = G.getX(i), y = G.getY(i), z = G.getZ(i); if (z < z0 + 0.05 || (SC && z > SC.bowZ - 0.1 && z < SC.bowZ + 1e-6)) continue; const c = H.at(z); if (Math.abs(x) > c.w * 0.9) continue; off = Math.max(off, Math.abs(y - H.over(x, z)) * H.normal(z, Math.PI / 2)[1]); } ok(off < 0.045, `${t} the frame lies on the glass`, `${(off * 1000).toFixed(0)} mm`); }
  const bow = m.parts.frame, E = m.anchors.eye; let bz = 0; { const G = bow.attributes.position; let best = -9; for (let i = 0; i < G.count; i++) if (G.getZ(i) < E.z - 0.1 && Math.abs(G.getX(i)) < 0.03 && G.getY(i) > best) { best = G.getY(i); bz = G.getZ(i); } }
  console.log(`${id.padEnd(5)} rake ${rake.toFixed(0)}, crown ${H.at(H.zPeak).top.toFixed(2)} at ${H.zPeak}, bends ${lo.toFixed(2)}..${hi.toFixed(2)}, bow ${(Math.atan2(H.at(bz).top - E.y, E.z - bz) / DEG).toFixed(0)} degrees above the eye, glass ${I.count / 3} fr ${bow.index.count / 3}, whole ${m.triangles}`);
}
console.log(`canopies: ${good} passed, ${bad} failed`);
process.exit(bad ? 1 : 0);
