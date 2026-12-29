// Do the shaders of the countries compile (src/areas/)? Asked of the machine's own graphics library, as glsltest.node.mjs does: no browser, no queue. On the page a shader that does not is silent: its thing is simply not there (few-words.js).
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { AREAS } from '../src/areas/areas.js';
import { GREAT_VERT, greatFrag } from '../src/areas/land-shader.js';
import { BODY_VERT, BODY_FRAG, DARK_VERT, DARK_FRAG } from '../src/areas/scatter.js';
import { SHADERS as STEAM } from '../src/areas/delta-air.js';
import { DUST_VERT, DUST_FRAG, SPRAY_VERT, SPRAY_FRAG } from '../src/areas/giant.js';
import { SHADERS as PEAKS_AIR } from '../src/areas/peaks-air.js';
import { veiledText } from '../src/areas/cloud-sea.js';
const root = path.resolve(import.meta.dirname, '..'), dir = path.join(root, 'shots/glsl'); fs.mkdirSync(dir, { recursive: true });
const exe = path.join(dir, 'check-areas'), cc = spawnSync('gcc', ['-O1', '-w', '-o', exe, path.join(root, 'tools/glslcheck.c'), '-l:libEGL.so.1', '-l:libGLESv2.so.2'], { encoding: 'utf8' }); if (cc.status !== 0) { console.log('no compiler or no graphics library here: skipped'); process.exit(0); }
const top = '#version 300 es\n', high = 'precision highp float; precision highp int; precision highp sampler3D; precision highp sampler2DShadow;\n', defs = l => l.map(d => `#define ${d}${/ /.test(d) ? '' : ' 1'}\n`).join(''), args = [];
const vtop = top + '#define attribute in\n#define varying out\n#define texture2D texture\n' + high + 'uniform mat4 modelMatrix, modelViewMatrix, projectionMatrix, viewMatrix; uniform vec3 cameraPosition; in vec3 position; in vec3 normal; in vec2 uv;\n', ftop = top + '#define varying in\n#define texture2D texture\n' + high + 'layout(location = 0) out vec4 pc_fragColor;\n#define gl_FragColor pc_fragColor\nuniform mat4 viewMatrix; uniform vec3 cameraPosition;\n';
const put = (name, vert, frag, d = []) => { const f = path.join(dir, name.replace(/\W+/g, '-')); fs.writeFileSync(f + '.vert', vtop + defs(d) + vert); fs.writeFileSync(f + '.frag', ftop + defs(d) + frag); args.push(name, f + '.vert', f + '.frag'); };
for (const A of AREAS.filter(a => a.land).map(a => a.land)) { const R = [...(A.water ? ['RIVERS'] : []), ...(A.bed ? ['BEDDED'] : []), ...(A.high ? ['HIGHRIM'] : [])]; put(`${A.id}: the land`, GREAT_VERT, greatFrag(A), R); put(`${A.id}: its shores`, GREAT_VERT, greatFrag(A), ['SHORE', ...R]); }
<<<<<<< HEAD
for (const [n, d] of [['stones', ['STONE']], ['palms', ['PALM']], ['heads of trees', ['CROWN 0']], ['heads of trees in mist', ['CROWN 0', 'MISTY 0.003']], ['giants', ['CROWN 2', 'MISTY 0.003']], ['trees at a bank', ['CROWN 3', 'MISTY 0.003']], ['firs', ['CROWN 4', 'MISTY 0.003']], ['bushes and trees', []]]) put(n, BODY_VERT, BODY_FRAG, d); put('their dark', DARK_VERT, DARK_FRAG); put('the dark of a fir', DARK_VERT, DARK_FRAG, ['CONIFER']); put('the dust of a giant', DUST_VERT, DUST_FRAG); put('the spray of a fall', SPRAY_VERT, SPRAY_FRAG); for (const s of [...STEAM, ...PEAKS_AIR]) put(...s);
// (everything with a material of its own as it is under a sea of cloud, src/areas/cloud-sea.js: a few lines are put behind its own)
for (const f of ['delta-people', 'delta-birds', 'peaks-birds', 'peaks-lights', 'delta-gleam', 'delta-fires', 'peaks-veil', 'areas/peaks-air', 'areas/peaks-rail-look', 'areas/peaks-rail-bore', 'train-look']) { let m = null; try { m = await import(`../src/${f}.js`); } catch { continue; } for (const [n, v, g] of m.SHADERS ?? []) if (!/uCloudTex/.test(g)) for (const how of ['solid', 'glass', 'light']) put(`${n} in a sea of cloud, ${how}`, ...veiledText(v, g, how)); }
=======
for (const [n, d] of [['stones', ['STONE']], ['palms', ['PALM']], ['heads of trees', ['CROWN 0']], ['heads of trees in mist', ['CROWN 0', 'MISTY 0.003']], ['giants', ['CROWN 2', 'MISTY 0.003']], ['trees at a bank', ['CROWN 3', 'MISTY 0.003']], ['firs', ['CROWN 4', 'MISTY 0.003']], ['bushes and trees', []]]) put(n, BODY_VERT, BODY_FRAG, d); put('their dark', DARK_VERT, DARK_FRAG); put('the dark of a fir', DARK_VERT, DARK_FRAG, ['CONIFER', 'MISTY 0.003']); put('the dust of a giant', DUST_VERT, DUST_FRAG); put('the spray of a fall', SPRAY_VERT, SPRAY_FRAG); for (const s of [...STEAM, ...PEAKS_AIR]) put(...s);
>>>>>>> r36-towns
const r = spawnSync(exe, args, { encoding: 'utf8', env: { ...process.env, LIBGL_ALWAYS_SOFTWARE: '1' } }); process.stdout.write(r.stdout + r.stderr.split('\n').filter(l => !/MESA|libEGL/.test(l)).join('\n')); process.exit(r.status === 2 ? 0 : r.status ?? 0);
