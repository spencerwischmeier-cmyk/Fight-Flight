// Do the desert's own shaders compile: the river, the arch, the storm, smoke, birds, palms? (The land's: areasglsltest.node.mjs, which this is made after.)   node tools/desertglsl.node.mjs
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { SHADERS as A } from '../src/areas/desert-river.js'; import { SHADERS as B } from '../src/areas/dust.js'; import { SHADERS as C } from '../src/areas/desert-arch.js'; import { SHADERS as D } from '../src/areas/desert-life.js';
const root = path.resolve(import.meta.dirname, '..'), dir = path.join(root, 'shots/glsl'); fs.mkdirSync(dir, { recursive: true });
const exe = path.join(dir, 'check-desert'), cc = spawnSync('gcc', ['-O1', '-w', '-o', exe, path.join(root, 'tools/glslcheck.c'), '-l:libEGL.so.1', '-l:libGLESv2.so.2'], { encoding: 'utf8' }); if (cc.status !== 0) { console.log('no compiler or no graphics library here: skipped'); process.exit(0); }
const top = '#version 300 es\n', high = 'precision highp float; precision highp int; precision highp sampler3D; precision highp sampler2DShadow;\n', defs = l => l.map(d => `#define ${d} 1\n`).join(''), args = [];
const vtop = top + '#define attribute in\n#define varying out\n#define texture2D texture\n' + high + 'uniform mat4 modelMatrix, modelViewMatrix, projectionMatrix, viewMatrix; uniform vec3 cameraPosition; in vec3 position; in vec3 normal; in vec2 uv;\n', ftop = top + '#define varying in\n#define texture2D texture\n' + high + 'layout(location = 0) out vec4 pc_fragColor;\n#define gl_FragColor pc_fragColor\nuniform mat4 viewMatrix; uniform vec3 cameraPosition;\n';
const put = (name, vert, frag, d = []) => { const f = path.join(dir, name.replace(/\W+/g, '-')); fs.writeFileSync(f + '.vert', vtop + defs(d) + vert); fs.writeFileSync(f + '.frag', ftop + defs(d) + frag); args.push(name, f + '.vert', f + '.frag'); };
for (const [n, v, f, d] of [...A, ...B, ...C, ...D]) put(n, v, f, d);
const r = spawnSync(exe, args, { encoding: 'utf8', env: { ...process.env, LIBGL_ALWAYS_SOFTWARE: '1' } }); process.stdout.write(r.stdout + r.stderr.split('\n').filter(l => !/MESA|libEGL/.test(l)).join('\n')); process.exit(r.status === 2 ? 0 : r.status ?? 0);
