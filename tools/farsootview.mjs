// Soot on enemies and friends (FAR_SOOT in src/jet-hurt.js) on their real close shapes, WITHOUT a browser: the shader pieces as
// the game has them, in a plain light.  node tools/farsootview.mjs shots/x.png '[["fighter", 0.6], ["friend sf26", -1, "0,9,16;0,0,1;45"]]' [columns] [width] [height]
//   how hurt 0..1 (its sign: the side); from; at; fov
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import * as THREE from 'three';
import { buildEnemyShape } from '../src/enemy-shapes.js';
import { middle, marksOf } from '../src/friend-shape.js';
import { buildAircraft } from '../src/aircraft/index.js';
import { badgeOf } from '../src/foe-look.js';
import { FAR_SKIN_PARS } from '../src/far-skin.js';
import { FAR_SOOT_PARS, FAR_SOOT, scarOf } from '../src/jet-hurt.js';
import { makeNoise2D } from '../src/textures.js';
const root = path.resolve(import.meta.dirname, '..'), dir = path.join(root, 'shots/glsl' + (process.env.LANE ?? '')); fs.mkdirSync(dir, { recursive: true });
const [, , out = 'shots/farsoot.png', list = '[["fighter",0.6]]', COLS = '4', WW = '480', HH = '300'] = process.argv, W = +WW * 2, H = +HH * 2, at = n => path.join(dir, n);
const exe = at('far'), cc = spawnSync('gcc', ['-O1', '-w', '-o', exe, path.join(root, 'tools/glslpaint.c'), '-l:libEGL.so.1', '-l:libGLESv2.so.2'], { encoding: 'utf8' });
if (cc.status !== 0) { console.log('no compiler or no graphics library here: skipped'); process.exit(0); }
fs.writeFileSync(at('noise.raw'), makeNoise2D().image.data);
const num = v => v.map(n => (+n).toFixed(5)).join(), files = [];
for (const [k, [id, hurt = 0.6, cam = '']] of JSON.parse(list).entries()) {
  let g, scar;
  if (id.startsWith('friend ')) { const m = buildAircraft(id.slice(7), { plain: true }), it = middle(m); let r; do r = it.next(); while (!r.done); g = r.value; scar = scarOf(g, ...marksOf(m).mark); }
  else { g = buildEnemyShape(id, false); scar = scarOf(g, ...badgeOf(g)); }
  const P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, ix = g.index, V = [], n = ix ? ix.count : P.count;
  // (nine numbers a corner: place, normal, and its paint in the last three)
  for (let i = 0; i < n; i++) { const j = ix ? ix.getX(i) : i; V.push(P.getX(j), P.getY(j), P.getZ(j), N.getX(j), N.getY(j), N.getZ(j), C.getX(j), C.getY(j), C.getZ(j)); }
  fs.writeFileSync(at('mesh.raw'), Buffer.from(new Float32Array(V).buffer)); g.computeBoundingSphere(); const R = g.boundingSphere.radius;
  const [a, b, f] = cam ? cam.split(';').map(s => s.split(',').map(Number)) : [[-R * 0.75, R * 1.15, R * 1.7], [0, 0, 0.5], [45]], E = new THREE.PerspectiveCamera(f?.[0] ?? 45, W / H, 0.1, 2000); E.position.set(...a); E.lookAt(...b); E.updateMatrixWorld();
  const VP = E.projectionMatrix.clone().multiply(E.matrixWorldInverse);
  fs.writeFileSync(at('f.vert'), `#version 300 es\nlayout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec2 u; layout(location=3) in float k; out vec4 vBody; out vec3 vN; out vec3 vC;
    void main() { vBody = vec4(p, ${(+hurt).toFixed(3)}); vN = n; vC = vec3(u, k); gl_Position = mat4(${num(VP.elements)}) * vec4(p, 1.0); }`);
  fs.writeFileSync(at('f.frag'), `#version 300 es\nprecision highp float;\nin vec4 vBody; in vec3 vN; in vec3 vC; out vec4 o; ${FAR_SOOT_PARS.replace('uniform vec4 uScar;', `const vec4 uScar = vec4(${num(scar)});`)}\n${FAR_SKIN_PARS.replace('uniform float uPipeZ;', `const float uPipeZ = ${/friend|fighter|ace|winged/.test(id) ? num([scar[3]]) : '1e4'};`)}
    void main() { vec4 diffuseColor = vec4(vC * ${(1 - 0.3 * Math.abs(hurt)).toFixed(3)}, 1.0); vec3 totalEmissiveRadiance = vec3(0.0); float sootAt = 0.0, sooty = vBody.w, px = length(fwidth(vBody.xyz)); vec3 sd = normalize(vN); vec2 on = abs(sd.y) > 0.5 ? vBody.xz : vBody.zy; on.x = abs(on.x); px = max(fwidth(on.x), fwidth(on.y)); if (max(vC.r, max(vC.g, vC.b)) > 0.045 && distance(vC, vec3(0.07, 0.055, 0.03)) > 0.01) farSkin(diffuseColor.rgb, vBody.xyz, sd, on, px); ${FAR_SOOT}
      vec3 N = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0); float gl = pow(max(dot(N, normalize(vec3(0.3, 1.0, 0.6))), 0.0), 14.0) * (0.22 - farSheen * 0.9); vec3 c = gl * vec3(1.0) + diffuseColor.rgb * (max(dot(N, normalize(vec3(0.5, 0.8, 0.25))), 0.0) * vec3(2.6, 2.4, 2.1) + mix(vec3(0.25), vec3(0.6, 0.7, 0.85), 0.5 + 0.5 * N.y));
      c = c * 0.42 + totalEmissiveRadiance; o = vec4(pow(c / (c + 0.75) * 1.35, vec3(1.0 / 2.2)), 1.0); }`);
  const r = spawnSync(exe, [at('f.vert'), at('f.frag'), W, H, at('noise.raw'), at('f.raw'), at('mesh.raw')], { encoding: 'utf8' }); if (r.status !== 0) { console.log(r.stdout || r.stderr || r.signal); process.exit(1); }
  const png = at(`f${k}.png`); spawnSync('convert', ['-size', `${W}x${H}`, '-depth', '8', 'rgba:' + at('f.raw'), '-alpha', 'off', '-flip', '-resize', '50%', '-pointsize', '13', '-fill', 'white', '-annotate', '+6+15', `${id} ${hurt}`, png]); files.push(png);
}
spawnSync('montage', [...files, '-tile', COLS + 'x', '-geometry', '+0+0', path.resolve(out)]); for (const f of files) fs.unlinkSync(f);
console.log(out, files.length);
