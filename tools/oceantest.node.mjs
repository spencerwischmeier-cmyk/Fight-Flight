// The sea's square of waves (src/ocean-waves.js) against the numbers its shader is written with (ocean() in src/shaders.js). No browser.
import { makeWaves, N } from '../src/ocean-waves.js';
import { BACKGROUND_FRAG as S } from '../src/shaders.js';
let bad = 0; const ok = (what, yes, more = '') => { console.log(yes ? 'PASS' : 'FAIL', what, more); if (!yes) bad++; };
const t0 = performance.now(), tex = makeWaves(), ms = performance.now() - t0; let d = Float32Array.from(tex.image.data, v => v / 255), n = N;
const mean = k => { let s = 0; for (let i = k; i < d.length; i += 4) s += d[i]; return s / (d.length / 4); };
const slope = () => { let s = 0; for (let i = 0; i < d.length; i += 4) s += (d[i] * 2 - 1) ** 2 + (d[i + 1] * 2 - 1) ** 2; return Math.sqrt(s / (d.length / 2)); };
ok('level on the whole: slopes and height even out', Math.abs(mean(0) - 0.5) < 0.006 && Math.abs(mean(1) - 0.5) < 0.006 && Math.abs(mean(2) - 0.5) < 0.01);
const whole = slope(); ok('its slopes are a quarter, as `steep * steep * 0.0605` takes them to be', Math.abs(whole - 0.246) < 0.006, whole.toFixed(4));
ok('TALL is the height that goes with those slopes', Math.abs(+S.match(/const float TALL = ([\d.]+)/)[1] - tex.tall) < 0.0008, tex.tall.toFixed(4));
// the seam: across the edge the height steps no more than it does inside
let edge = 0, inside = 0; for (let y = 0; y < N; y++) { edge = Math.max(edge, Math.abs(d[(y * N + N - 1) * 4 + 2] - d[y * N * 4 + 2])); inside = Math.max(inside, Math.abs(d[(y * N + 200) * 4 + 2] - d[(y * N + 201) * 4 + 2])); }
ok('the square joins its neighbours', edge < inside * 1.6 + 0.01, `${edge.toFixed(3)} at the edge, ${inside.toFixed(3)} inside`);
const wet = t => { let k = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > t) k++; return k / (d.length / 4); };
ok('few crests break in a breeze, many in a gale', wet(0.66) < 0.012 && wet(0.66) > 0.001 && wet(0.33) > 0.05 && wet(0.33) < 0.2, `${(wet(0.66) * 100).toFixed(2)}% and ${(wet(0.33) * 100).toFixed(1)}%`);
// what is left of the slopes in the smaller copies, against `kept` in the shader
const [, a, b] = S.match(/kept = \(1\.0 - smoothstep\(([\d.]+), ([\d.]+), lod\)\)/), kept = l => { const t = Math.min(1, Math.max(0, (l - a) / (b - a))); return 1 - t * t * (3 - 2 * t); }; let off = 0; const seen = [];
for (let l = 0; l < 8; l++) {
  const left = slope() / 0.25; seen.push(left.toFixed(2)); off = Math.max(off, Math.abs(left - kept(l)));
  const m = n >> 1, e = new Float32Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) for (let c = 0; c < 4; c++) e[(y * m + x) * 4 + c] = (d[(2 * y * n + 2 * x) * 4 + c] + d[(2 * y * n + 2 * x + 1) * 4 + c] + d[((2 * y + 1) * n + 2 * x) * 4 + c] + d[((2 * y + 1) * n + 2 * x + 1) * 4 + c]) / 4; d = e; n = m;
}
ok('`kept` follows the texture down its smaller copies', off < 0.11, seen.join(' '));
for (const k of ['KF', 'KB', 'KC']) { const [, x, y] = S.match(new RegExp(`${k} = vec2\\(([-\\d.]+), ([-\\d.]+)\\)`)), i = 'KF KB KC'.split(' ').indexOf(k), tile = +S.match(/TILE = vec3\(([^)]*)\)/)[1].split(',')[i]; ok(`${k}: whole squares round the world, ${tile} m each`, Number.isInteger(+x) && Number.isInteger(+y) && Math.abs(65536 / Math.hypot(x, y) - tile) / tile < 0.01); }
console.log(`     made in ${ms.toFixed(0)} ms`);
console.log(bad ? `oceantest: ${bad} failed` : 'oceantest: all passed'); process.exit(bad ? 1 : 0);
