// The battle damage of src/jet-hurt.js on a flat piece of skin, without a browser: four amounts of damage side by side.
// usage: node tools/lookhurtlab.mjs shots/hurt.png ['#7d8478'] [metres across each (6)]     (a second or two)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { HURT_PARS, HURT, HURT_ROUGH, HURT_METAL, STAGE_AT, Hurt } from '../src/jet-hurt.js';
import { makeNoise2D } from '../src/textures.js';
const root = path.resolve(import.meta.dirname, '..'), dir = path.join(root, 'shots/glsl'); fs.mkdirSync(dir, { recursive: true });
const [out = 'shots/hurt.png', paint = '#7d8478', wide = '6'] = process.argv.slice(2), at = n => path.join(dir, n), M = +wide;
const exe = at('paint'), cc = spawnSync('gcc', ['-O1', '-w', '-o', exe, path.join(root, 'tools/glslpaint.c'), '-l:libEGL.so.1', '-l:libGLESv2.so.2'], { encoding: 'utf8' });
if (cc.status !== 0) { console.log('no compiler or no graphics library here: skipped', cc.stderr?.slice(0, 300)); process.exit(0); }
fs.writeFileSync(at('noise.raw'), makeNoise2D().image.data);
const spots = [{ at: [-1.1, 0, -2.4], r: 0.27, stage: 1 }, { at: [1.3, 0, -1.6], r: 0.36, stage: 2, oil: true }, { at: [0.2, 0, 0.6], r: 0.5, stage: 3 }].map(s => ({ ...s, at: s.at.map(v => v * M / 6) }));
const amounts = [0.25, 0.5, 0.8, 1], W = 440, H = 590, lin = paint.match(/\w\w/g).map(h => (parseInt(h, 16) / 255) ** 2.2);
fs.writeFileSync(at('p.vert'), '#version 300 es\nout vec2 v; void main() { v = vec2(float(gl_VertexID & 1) * 2.0, float(gl_VertexID >> 1) * 2.0); gl_Position = vec4(v * 2.0 - 1.0, 0.0, 1.0); }');
const rows = amounts.map(a => { const U = new Hurt(); U.fit(spots); U.show(a, 9);
  const body = HURT_PARS.replace(/uniform float uHurt;.*\n.*$/m, `const float uHurt = ${a.toFixed(3)}; const vec4 uWound[8] = vec4[8](${U.wounds.value.map(w => `vec4(${[w.x, w.y, w.z, w.w].map(n => n.toFixed(4)).join()})`).join()}); vec3 vHurtAt;`);
  fs.writeFileSync(at('p.frag'), `#version 300 es\nprecision highp float;\n#define texture2D texture\nin vec2 v; out vec4 o; uniform sampler2D uGrain;${body}
    void main() { vec2 skinAt = (vec2(v.x, 1.0 - v.y) - 0.5) * vec2(${M.toFixed(2)}, ${(M * H / W).toFixed(2)}); vHurtAt = vec3(skinAt.x, 0.0, skinAt.y); skinAt += 9.3;
      vec4 diffuseColor = vec4(${lin.map(n => n.toFixed(4)).join()}, 1.0); float roughnessFactor = 0.42, metalnessFactor = 0.5;
      ${HURT}\n${HURT_ROUGH}\n${HURT_METAL}
      // (a plain sky's light: the metal shows it, the smooth shines a little)
      vec3 c = diffuseColor.rgb * (1.0 - metalnessFactor * 0.4) + mix(vec3(0.04), diffuseColor.rgb, metalnessFactor) * (1.0 - roughnessFactor) * vec3(0.75, 0.85, 1.0) * (0.8 + 0.4 * v.y);
      o = vec4(pow(c * 1.25, vec3(1.0 / 2.2)), 1.0); }`);
  const r = spawnSync(exe, [at('p.vert'), at('p.frag'), W, H, at('noise.raw'), at('out.raw')], { encoding: 'utf8' }); if (r.status !== 0) { console.log(r.stdout || r.stderr); process.exit(1); }
  return fs.readFileSync(at('out.raw')); });
const all = Buffer.alloc(W * 4 * H * 4);
rows.forEach((b, i) => { for (let y = 0; y < H; y++) b.copy(all, ((y * 4 + i) * W) * 4, (H - 1 - y) * W * 4, (H - y) * W * 4); });
fs.writeFileSync(at('all.raw'), all);
spawnSync('convert', ['-size', `${W * 4}x${H}`, '-depth', '8', 'rgba:' + at('all.raw'), '-alpha', 'off', path.resolve(out)]);
console.log(`${out}: damage ${amounts.join(', ')} (stages come at ${STAGE_AT.slice(1).join(', ')}), ${M} m across each`);
