// What src/jet-worn.js does to a flat piece of skin, without a browser: clean, salted (twice), oily, rained on, frosted.
// usage: node tools/lookwornlab.mjs shots/worn.png ['#7d8478'] [metres across each (5)]     (a second or two)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { WORN_PARS, WORN_LEAN, WORN } from '../src/jet-worn.js';
import { makeNoise2D } from '../src/textures.js';
const root = path.resolve(import.meta.dirname, '..'), dir = path.join(root, 'shots/glsl'); fs.mkdirSync(dir, { recursive: true });
const [out = 'shots/worn.png', paint = '#7d8478', wide = '5'] = process.argv.slice(2), at = n => path.join(dir, n), M = +wide;
const exe = at('paint'), cc = spawnSync('gcc', ['-O1', '-w', '-o', exe, path.join(root, 'tools/glslpaint.c'), '-l:libEGL.so.1', '-l:libGLESv2.so.2'], { encoding: 'utf8' });
if (cc.status !== 0) { console.log('no compiler or no graphics library here: skipped', cc.stderr?.slice(0, 300)); process.exit(0); }
fs.writeFileSync(at('noise.raw'), makeNoise2D().image.data);
const W = 330, H = 560, lin = paint.match(/\w\w/g).map(h => (parseInt(h, 16) / 255) ** 2.2), fix = v => v.map(n => n.toFixed(4)).join();
// [salt, oil, frost, how wet]
const kinds = [[0, 0, 0, 0], [0.45, 0, 0, 0], [1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 0, 1], [0, 0, 1, 0]];
fs.writeFileSync(at('p.vert'), '#version 300 es\nout vec2 v; void main() { v = vec2(float(gl_VertexID & 1) * 2.0, float(gl_VertexID >> 1) * 2.0); gl_Position = vec4(v * 2.0 - 1.0, 0.0, 1.0); }');
const rows = kinds.map(([salt, oil, frost, wet]) => {
  fs.writeFileSync(at('p.frag'), `#version 300 es\nprecision highp float;\n#define texture2D texture\nin vec2 v; out vec4 o; uniform sampler2D uGrain;
    ${WORN_PARS.replace(/uniform.*/s, `const vec4 uWorn = vec4(${fix([0.3, salt, oil, frost])}); const vec3 uNose = vec3(0.0, 1.0, 0.0); const float uSoak = ${wet.toFixed(3)};`)}
    void main() { vec2 vNormalMapUv = vec2(0.6, 0.2), skinAt = (vec2(v.x, 1.0 - v.y) - 0.5) * vec2(${M.toFixed(2)}, ${(M * H / W).toFixed(2)}); vec3 vHurtAt = vec3(skinAt.x, 0.0, skinAt.y); skinAt += 9.3;
      bool skinFin = false; float skinPx = ${(M / W).toFixed(5)}, hurtSoot = 0.0, skinGrime = 0.0;
      vec4 skinSheen = texture2D(uGrain, skinAt * vec2(0.21, 0.05)); float skinGrain = texture2D(uGrain, skinAt * vec2(1.9, 1.2)).a - 0.5;
      // (a seam every metre and a bit, with what the painter would have put behind it; the front edge at the top curves away)
      float back = fract(skinAt.y / 1.3) * 1.3, edge = smoothstep(0.55, 0.0, (1.0 - v.y) * ${(M * H / W).toFixed(2)});
      vec4 texelRoughness = vec4(exp(-back * 1.6) * smoothstep(0.02, 0.05, back) * smoothstep(0.35, 0.7, texture2D(uGrain, vec2(skinAt.x * 0.9, floor(skinAt.y / 1.3) * 0.31)).r) * 1.3, 0.42, 0.5, 1.0);
      vec4 diffuseColor = vec4(${fix(lin)}, 1.0) * (1.0 + (skinSheen.r - 0.5) * 0.16 + skinGrain * 0.05); if (back < 0.02) diffuseColor.rgb *= 0.6; diffuseColor.rgb *= 1.0 - 0.34 * uSoak;
      float roughnessFactor = clamp(0.42 + (skinSheen.g - 0.5) * 0.42 + skinGrain * 0.12, 0.24, 1.0), metalnessFactor = 0.5; vec2 lean = vec2(0.0);
      roughnessFactor = mix(roughnessFactor, 0.13 + 0.22 * skinSheen.g, uSoak * (0.55 + 0.45 * smoothstep(0.35, 0.6, skinSheen.r)));
      vec3 nonPerturbedNormal = normalize(vec3(0.0, edge, 1.02 - edge));
      ${WORN_LEAN}\n${WORN}
      // (a plain sky: a bright band low down for the smooth to mirror)
      float glance = v.y - 0.5 + lean.x * 2.4, band = exp(-pow(glance / (0.08 + roughnessFactor * 0.6), 2.0)) * (1.0 - roughnessFactor * 0.8);
      vec3 c = diffuseColor.rgb * (1.0 - metalnessFactor * 0.4) + mix(vec3(0.05), diffuseColor.rgb, metalnessFactor) * vec3(0.8, 0.88, 1.0) * (0.25 + 2.2 * band);
      o = vec4(pow(c * 1.2, vec3(1.0 / 2.2)), 1.0); }`);
  const r = spawnSync(exe, [at('p.vert'), at('p.frag'), W, H, at('noise.raw'), at('out.raw')], { encoding: 'utf8' }); if (r.status !== 0) { console.log(r.stdout || r.stderr); process.exit(1); }
  return fs.readFileSync(at('out.raw')); });
const n = kinds.length, all = Buffer.alloc(W * n * H * 4);
rows.forEach((b, i) => { for (let y = 0; y < H; y++) b.copy(all, ((y * n + i) * W) * 4, (H - 1 - y) * W * 4, (H - y) * W * 4); });
fs.writeFileSync(at('all.raw'), all);
spawnSync('convert', ['-size', `${W * n}x${H}`, '-depth', '8', 'rgba:' + at('all.raw'), '-alpha', 'off', path.resolve(out)]);
console.log(`${out}: clean, some salt, much salt, oil, rain, frost; ${M} m across each`);
