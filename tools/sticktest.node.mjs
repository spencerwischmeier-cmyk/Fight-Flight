// The controller's stick at small movements: a person's thumb that shakes by 5% of the stick's travel, through the dead zone and the curve of src/controls.js, on the
// real flight model. A target two kilometres off: how soon is the nose on it from 25 degrees away, and how much of the time does it stay there?
// usage: node tools/sticktest.node.mjs [table]      (table: other curves beside today's)
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { Flight } from '../src/flight.js';
let fails = 0; const check = (name, ok, more = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, more); };
const src = readFileSync(new URL('../src/controls.js', import.meta.url), 'utf8'), body = src.slice(src.indexOf('const out = { x: 0, y: 0 };'), src.indexOf('export class Controls')), { stick, ahead, lead, AHEAD } = new Function(`${body.replace(/export /g, '')}; return { stick, ahead, lead, AHEAD };`)(), EARLY = process.env.EARLY != null ? +process.env.EARLY : AHEAD.pad;      // (EARLY=0: without what round 23 adds)
const [, dead, power, aid] = src.match(/stick\(lead\.x, lead\.y, (0\.08), ([\d.]+), ([\d.]+)\)/).map(Number), V = new THREE.Vector3(), DEG = Math.PI / 180;
const raw = u => { const a = Math.min(1, Math.abs(u)); return a < 0.004 ? 0 : Math.sign(u) * (dead0 + (1 - dead0) * Math.pow(a, 1 / power0)); }; let dead0 = dead, power0 = power;
function fly(d0, p0, a0, { shake = 0.05, off = 25, crossing = 0, dice = 0, assist = true } = {}) {
  dead0 = d0; power0 = p0; const f = new Flight({ pitch: 0 }); f.assist = assist; f.pos.set(30000, 3000, 30000); f.heading = 0; f.pitch = f.bank = 0; f.speed = 260; f._sync(); f.path.copy(f.forward);
  const at = f.pos.clone().addScaledVector(f.forward, 2000 * Math.cos(off * DEG)).addScaledVector(f.right, 2000 * Math.sin(off * DEG)); at.y += 250; const fwd0 = f.forward.clone(), right0 = f.right.clone(), seen = [], R = { on: 0, n: 0, first: 99, sum: 0, most: 0 }; let vx = 0, vy = 0, past = 0; const M = { x: 0, y: 0, vx: 0, vy: 0 };
  for (let i = 0; i < 9 * 60; i++) {
    const t = i / 60; at.addScaledVector(fwd0, 255 / 60).addScaledVector(right0, crossing / 60);
    V.copy(at).sub(f.pos); const d = V.length(), x = Math.atan2(V.dot(f.right), V.dot(f.forward)), y = Math.asin(V.dot(f.up) / d), e = Math.hypot(x, y) / DEG;
    seen.push([t, x, y]); while (seen.length > 2 && seen[1][0] <= t - 0.2) seen.shift(); const [t0, x0, y0] = seen[0], [t1, x1, y1] = seen[1] ?? seen[0], h = Math.max(1e-3, t1 - t0); vx += ((x1 - x0) / h - vx) * 0.12; vy += ((y1 - y0) / h - vy) * 0.12;
    const c = k => Math.max(-1, Math.min(1, k)), q = t + dice, o = (ahead(M, c(raw(c(x0 * 3.2 + vx * 0.75)) + shake * (Math.sin(q * 5.1) + 0.6 * Math.sin(q * 8.3 + 1)) / 1.6 * 1.4), c(raw(c(y0 * 3.2 + vy * 0.75)) + shake * (Math.sin(q * 4.3 + 2) + 0.6 * Math.sin(q * 9.1)) / 1.6 * 1.4), EARLY, 1 / 60), stick(lead.x, lead.y, d0, p0, a0));
    f.update(1 / 60, { x: o.x, y: o.y, yaw: 0, boost: 0, brake: 0, level: false, highG: false });
    if (e < 1 && R.first > 90) R.first = t; if (R.first < 90 && t > R.first + 0.5) { R.n++; if (e < 1) R.on++; R.sum += e * e; R.most = Math.max(R.most, e); }
  }
  return R;
}
const all = (d, p, a, o) => { const S = { on: 0, first: 0, rms: 0, most: 0 }, N = 12; for (let k = 0; k < N; k++) { const r = fly(d, p, a, { ...o, dice: k * 1.7, off: k % 2 ? 25 : -25 }); S.on += r.on / Math.max(1, r.n) / N; S.first += r.first / N; S.rms += Math.sqrt(r.sum / Math.max(1, r.n)) / N; S.most = Math.max(S.most, r.most); } return S; };
const say = S => `on it ${(S.on * 100).toFixed(0)}% of the time, first after ${S.first.toFixed(2)} s, ${S.rms.toFixed(2)} degrees off as a rule, ${S.most.toFixed(1)} at most`;
if (process.argv[2] === 'table') for (const [d, p, a] of [[dead, power, aid], [0.1, 1.3, 0.14], [0.08, 1.4, 0.2], [0.08, 1.6, 0.2], [0.06, 1.4, 0.2], [0.06, 1.6, 0.14], [0.05, 1.3, 0.14]]) console.log(`dead ${d} power ${p} aid ${a}:`, say(all(d, p, a, {})), '| crossing', say(all(d, p, a, { crossing: 120 })));
else { const A = all(dead, power, aid, {}), B = all(dead, power, aid, { crossing: 120 }); check('a thumb that shakes by a twentieth keeps the nose within a degree of a jet two kilometres off', A.on > 0.62, say(A)); check('and of one that crosses at 120 m/s', B.on > 0.45, say(B)); console.log(fails ? `${fails} FAILED` : 'all passed'); }
process.exit(fails ? 1 : 0);
