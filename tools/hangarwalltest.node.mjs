// The burner's light on the showroom's wall (src/hangar-works.js, lightWall): the wall is painted in src/jet.js, so this
// takes it as it stands there, puts the light in, and has this machine's own driver compile it (tools/glslcheck.c; no
// browser). It also says so when the wall is painted some other way and the light has nowhere to go.
// usage: node tools/hangarwalltest.node.mjs
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import * as THREE from 'three';
import { lightWall } from '../src/hangar-works.js';
let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : extra); };
const root = path.resolve(import.meta.dirname, '..'), dir = path.join(root, 'shots/wallglsl'); fs.mkdirSync(dir, { recursive: true });
const jet = fs.readFileSync(path.join(root, 'src/jet.js'), 'utf8'), from = jet.indexOf('function makeStage()'), at = jet.indexOf('fragmentShader: /* glsl */`', from) + 27, frag = jet.slice(at, jet.indexOf('`', at));
const vert = 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const m = new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag }), was = m.version, stage = { wall: { material: m } }, u = lightWall(stage);
check('the wall takes the light', !!u && m.fragmentShader.includes('uFire.rgb') && m.version > was);
check('...once only, and dark until a burner is lit', lightWall(stage) === u && m.fragmentShader.split('uniform vec4 uFire').length === 2 && u.x + u.y + u.z === 0);
check('a wall painted some other way is left alone', lightWall({ wall: { material: new THREE.ShaderMaterial({ fragmentShader: 'void main() {}' }) } }) === null && lightWall(null) === null);
const exe = path.join(dir, 'check'), cc = spawnSync('gcc', ['-O1', '-w', '-o', exe, path.join(root, 'tools/glslcheck.c'), '-l:libEGL.so.1', '-l:libGLESv2.so.2'], { encoding: 'utf8' });
if (cc.status !== 0) console.log('no compiler or driver here: not compiled');
else {
  const head = '#version 300 es\nprecision highp float;\n', V = path.join(dir, 'wall.vert'), F = path.join(dir, 'wall.frag');
  fs.writeFileSync(V, head + '#define varying out\nuniform mat4 projectionMatrix, modelViewMatrix; in vec3 position;\n' + vert);
  fs.writeFileSync(F, head + '#define varying in\nout highp vec4 pc;\n#define gl_FragColor pc\n' + m.fragmentShader);
  const r = spawnSync(exe, ['wall', V, F], { encoding: 'utf8', env: { ...process.env, LIBGL_ALWAYS_SOFTWARE: '1' } }), said = (r.stdout + r.stderr).split('\n').filter(l => l && !/MESA|libEGL/.test(l)).join('\n');
  check('it compiles', r.status === 0 && !/FAIL|error/i.test(said), said);
  console.log(said);
}
console.log(fails ? `${fails} checks FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
