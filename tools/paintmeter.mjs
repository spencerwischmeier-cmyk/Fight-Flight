// How bright the aircraft's paint comes out beside the concrete, the grass and the cloud, in numbers and without a browser: the same sums as jet.js, scenery.js
// and the last pass, for a patch of plain grey paint facing up, toward the sun, away from it, and down. (LIGHT, round 17: noon's back was brighter than the concrete it stood on.)
//   node tools/paintmeter.mjs [noon,dusk,...] [air|run]
//   PAINT=59,64,67,1.65,0.22 node tools/paintmeter.mjs noon air      a coat instead of the plain grey: its colour (0 to 255), its `rough` and its `metal` (paint-coats.js); SHEEN=0 without the grazing light of matt paint (round 26)
// Every number is what the screen shows, 0 to 255. "seen" is from which height the patch is looked at.
import * as THREE from 'three';
import { Atmosphere } from '../src/atmosphere.js';
import { SKIES as OTHERS, duskFrom } from '../src/sky.js';
import { GRADES, overGround } from '../src/grade.js';
const SKIES = { dusk: duskFrom(new Atmosphere()), ...OTHERS };
const lin = v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4, own = (process.env.PAINT ?? '').split(',').map(Number), coated = own.length > 2, smooth = (x, a, b) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const names = (process.argv[2] || Object.keys(SKIES).join(',')).split(','), where = (process.argv[3] ?? 'air,run').split(',');
const M = THREE.MathUtils, V = (x, y, z) => new THREE.Vector3(x, y, z), dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
const mul = (m, c) => [0, 1, 2].map(r => m[r] * c[0] + m[3 + r] * c[1] + m[6 + r] * c[2]);
export function shown(c, g, iris = 1) {
  c = c.map(v => v * g.exposure * iris); const l0 = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; if (l0 > 3) { const k = (3 + (l0 - 3) / (1 + (l0 - 3) / 11)) / l0; c = c.map(v => v * k); }
  c = mul([0.544812, 0.140419, 0.088817, 0.373797, 0.754108, 0.178860, 0.081381, 0.105397, 0.732315], c).map(v => { const x = M.clamp((Math.log2(Math.max(v, 1e-10)) + 12.47393) / 16.5, 0, 1), x2 = x * x, x4 = x2 * x2;
    let y = 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + 0.4298 * x2 + 0.1191 * x - 0.00232; y -= g.black; y = Math.min(((0.5 * (y + Math.sqrt(y * y + 0.0005))) / (1 - g.black)) ** g.power, 1);
    return y + (g.s[0] + (g.s[1] - g.s[0]) * y) * y * (1 - y) * (2 * y - 1); });
  const l = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2], t = M.smoothstep(l, 0, 0.75);
  const sat = g.sat * (1 - (g.dull ?? 0) * (1 - M.smoothstep(l, 0.02, 0.5))); c = c.map((v, i) => Math.hypot(Math.max((l + sat * (v - l)) * (g.shade[i] + (g.light[i] - g.shade[i]) * t), 0), g.foot ?? 0));
  c = mul([1.1271005818, -0.1413297635, -0.1413297635, -0.1106066431, 1.1578237022, -0.1106066431, -0.0164939387, -0.0164939387, 1.2519364066], c).map(v => Math.max(v, 0) ** 2.2);
  c = mul([1.6605, -0.1246, -0.0182, -0.5876, 1.1329, -0.1006, -0.0728, -0.0083, 1.1187], c).map(v => M.clamp(v, 0, 1));
  return c.map(v => Math.round(255 * (v < 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)));
}
const SHEEN = { from: 0.42, to: 0.78, flat: +(process.env.FLAT ?? 0.10), graze: +(process.env.GRAZE ?? 0.20) }, LIFT = +(process.env.LIFT ?? 0.8);
const lum0 = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const N = 1500, ball = []; for (let i = 0; i < N; i++) { const y = 1 - 2 * (i + 0.5) / N, r = Math.sqrt(1 - y * y), p = i * 2.399963; ball.push(V(Math.cos(p) * r, y, Math.sin(p) * r)); }
for (const name of names) {
  const p = SKIES[name], at = new Atmosphere({ sunElevationDeg: p.el, sunAzimuthDeg: p.az }); at.use(name, p);
  const a = at.ambSky, e = at.sunIrradiance(1), lo = at.sunIrradiance(0.03), S = at.sunDir, hz = at.ambHorizon;
  for (const w of where) {
    const run = w === 'run', g = run ? overGround(GRADES[name], 1) : GRADES[name], day = (run ? g.dayLow : null) ?? g.day, up = Math.max(S.y, 0), low = 1 - M.smoothstep(up, 0.02, 0.3), cl = g.cloudy ?? 0;
    // the surroundings the paint sees (makeEnvironment, near enough: the heaps are spread evenly)
    const water = p.water, W = [water[0] * (1 + 0.75 * low), water[1] * (1 - 0.26 * low), water[2] * (1 + 0.02 * low)], sea = W.map((v, i) => v * (a[i] * (2.6 + 1.8 * low) + e[i] * (0.10 - 0.09 * low + 0.45 * up)) * (1 + 1.9 * cl * (1 - low)) + 0.009 * e[i] * up);
    const kc = 0.2546 * (0.15 + 0.35 * M.smoothstep(up, 0.05, 0.5)), sky = (d, y) => at.sample(d.x, y, d.z, [0, 0, 0]);
    const seen = d => { let c; if (d.y >= 0) { c = sky(d, d.y).slice(); const there = M.smoothstep(d.y, 0.03, 0.16) * M.clamp((cl - 0.05) * 1.7, 0, 0.6), front = 0.5 - 0.5 * dot(d, S); c = c.map((v, i) => v + (e[i] * kc * (0.3 + 0.7 * front) * (1 - 0.55 * M.smoothstep(d.y, 0.25, 0.9)) + 2 * a[i] - v) * 0.9 * there); }
      else { const h = sky(d, 0.004), u = sky(d, 0.05 - d.y).slice(), z = (1 + d.y) ** 6; c = sea.map((v, i) => { const b = v + u[i] * (0.03 + 0.5 * z); return b + (sky(d, 0.004)[i] - b) * z * 0.85; }); }
      const l = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2], t = 0.55 * M.smoothstep((c[2] - c[0]) / Math.max(c[2], 1e-5), 0.1, 0.7); return c.map(v => v + (l - v) * t); };
    const E = ball.map(seen), below = i => e[i] * Math.max(0.06, up) + a[i] * 3, G = [0, 1, 2].map(i => run ? below(i) * (0.3 - 0.02 * i) * 0.6 : below(i) * [0.88, 0.98, 1.04][i] * 0.85 * (g.under ?? 0));
    const paint = (alb, rough, metal, n, v, sunK = 1) => {
      const dif = alb.map(c => c * (1 - metal)), f0 = alb.map(c => 0.04 + (c - 0.04) * metal), nv = Math.max(dot(n, v), 0.02), r = v.clone().multiplyScalar(-1).reflect(n);
      let W1 = 0, W2 = 0; const I1 = [0, 0, 0], I2 = [0, 0, 0], pw = 2 / rough ** 4 / 4;
      ball.forEach((d, i) => { const c = dot(d, n); if (c > 0) { W1 += c; for (let k = 0; k < 3; k++) I1[k] += c * E[i][k]; } const s = dot(d, r); if (s > 0) { const q = s ** Math.max(1, pw * 1.6); W2 += q; for (let k = 0; k < 3; k++) I2[k] += q * E[i][k]; } });
      const c0 = [-1, -0.0275, -0.572, 0.022], c1 = [1, 0.0425, 1.04, -0.04], q = c0.map((v, i) => v * rough + c1[i]), a4 = Math.min(q[0] * q[0], 2 ** (-9.28 * nv)) * q[0] + q[1], fx = -1.04 * a4 + q[2], fy = 1.04 * a4 + q[3];
      const nl = Math.max(dot(n, S), 0), h = v.clone().add(S).normalize(), nh = dot(n, h), al = rough * rough, D = al * al / Math.PI / (nh * nh * (al * al - 1) + 1) ** 2, vis = 0.5 / (nl * Math.sqrt(al * al + (1 - al * al) * nv * nv) + nv * Math.sqrt(al * al + (1 - al * al) * nl * nl) + 1e-6), fr = 2 ** ((-5.55473 * dot(v, h) - 6.98316) * dot(v, h));
      const dn = (0.5 - 0.5 * n.y) ** 2, sr = M.smoothstep(-r.y, -0.05, 0.6), parts = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]];
      for (let k = 0; k < 3; k++) {
        parts[0][k] = nl * e[k] * day[0] * sunK * dif[k] / Math.PI; parts[1][k] = nl * e[k] * day[0] * sunK * D * vis * (f0[k] + (1 - f0[k]) * fr);
        parts[2][k] = I1[k] / W1 * p.env * (dif[k] + 0.12 * metal * alb[k] * Math.PI) * day[1] + G[k] * day[0] * dn * alb[k] * (1 - 0.6 * metal) / Math.PI; parts[3][k] = I2[k] / W2 * p.env * (f0[k] * fx + fy) * (0.5 + 0.5 * day[1]) + G[k] * day[0] * sr * 0.3183 * (0.05 + (alb[k] - 0.05) * metal);
      }
      if (process.env.SHEEN !== '0') { const inShade = lum0(parts[2]) / (lum0(parts[2]) + lum0(parts[0]) + 1e-4), matt = inShade * smooth(rough, SHEEN.from, SHEEN.to) * (1 - smooth(metal, 0.5, 0.8)), g = (1 - nv) ** 4; for (let k = 0; k < 3; k++) parts[3][k] += I2[k] / W2 * p.env * (0.5 + 0.5 * day[1]) * matt * (SHEEN.flat * Math.max(0.2, 1 - 3.2 * (0.2126 * alb[0] + 0.7152 * alb[1] + 0.0722 * alb[2])) + SHEEN.graze * g); }      // (MATT_SHEEN)
      const shone = 0.2126 * parts[1][0] + 0.7152 * parts[1][1] + 0.0722 * parts[1][2]; if (metal < 0.58) parts[1] = parts[1].map(v => v * 0.5 / (1 + 0.6 * shone));      // (SUN_SHINE)
      return parts;
    };
    const ground = (alb, n = V(0, 1, 0)) => [0, 1, 2].map(i => alb[i] * (lo[i] * p.landSun * Math.max(dot(n, S), 0) / Math.PI + (a[i] * 2.6) * p.landAmb));
    const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2], flat = V(S.x, 0, S.z).normalize(), grey = coated ? own.slice(0, 3).map(lin) : [0.245, 0.265, 0.285], f = c => String(shown(c, g)).padEnd(13);
    const faces = { back: V(0, 1, 0), 'round 45 sun': flat.clone().add(V(0, 1, 0)).normalize(), 'side to sun': flat.clone(), 'side away': flat.clone().negate(), 'round 45 away': flat.clone().negate().add(V(0, 1, 0)).normalize(), belly: V(0, -1, 0) };
    console.log(`\n${name} ${w}  day ${day}  exposure ${g.exposure.toFixed(2)}   concrete ${f(ground([0.36, 0.345, 0.32]))} grass ${f(ground([0.06, 0.09, 0.03]))} sky ahead ${f(sky(V(1, 0, 0), 0.15))} in shade concrete ${f([0.36, 0.345, 0.32].map((v, i) => v * a[i] * 2.6))}`);
    const RO = coated ? Math.min(1, 0.455 * (own[3] ?? 1)) : 0.455, ME = coated ? 0.5 * (own[4] ?? 1) : 0.5; if (coated) { const l = lum(grey), up = 1 + LIFT * smooth(l, 0.006, 0.02) * (1 - smooth(l, 0.04, 0.14)); for (let i = 0; i < 3; i++) grey[i] *= up; }      // (PALE_INDOORS)
    for (const k in faces) { const n = faces[k], side = Math.abs(n.y) > 0.9; const v = (side ? V(0.6 * -flat.z, n.y * 0.25, 0.6 * flat.x) : n.clone().add(V(0.5 * -flat.z, 0.1, 0.5 * flat.x))).normalize(); const P = paint(grey, RO, ME, n, v), sum = [0, 1, 2].map(i => P[0][i] + P[1][i] + P[2][i] + P[3][i]);
      console.log('  ' + k.padEnd(14), f(sum), ' in shade', f([0, 1, 2].map(i => P[2][i] + P[3][i])), '  sun flat/shine, sky flat/shine:', P.map(q => lum(q).toFixed(3)).join(' ')); }
  }
}
