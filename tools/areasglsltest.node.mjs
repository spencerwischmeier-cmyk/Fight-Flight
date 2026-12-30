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
import { SHADERS as FALLS } from '../src/areas/peaks-falls.js';
import { SHADERS as FIREWORKS } from '../src/fireworks-look.js'; import { SHADERS as FLASHLIGHTS } from '../src/people-lights-look.js';          // act 7 (LAMPS)
import { SHADERS as HOUSES } from '../src/areas/city-towers-look.js'; import { SHADERS as CLIMBERS } from '../src/tower-climbers.js'; import { SHADERS as FELLED } from '../src/tower-timber.js';          // act 7 (TOWERS)
import { SHADERS as FLAK } from '../src/fence-look.js'; import { SHADERS as CHARTER_AIR } from '../src/areas/charter-air.js'; import { SHADERS as FENCES8 } from '../src/areas/charter-fences.js'; import { SHADERS as TORNADO } from '../src/tornado-look.js';          // act 8 (SKIES)
import { SHADERS as SIGNET } from '../src/areas/charter-city-look.js'; import { SHADERS as SIGNET_BELLS } from '../src/areas/charter-walls.js'; import { SHADERS as WAKEUP78 } from '../src/wakeup-show.js'; import { SHADERS as EVERYBODY79 } from '../src/everybody-show.js';          // act 8 (SIGNET)
import { SHADERS as ERUPTS } from '../src/eruption-look.js';
import { SHADERS as ASHWALLS } from '../src/ash-walls.js'; import { SHADERS as MOLTEN } from '../src/fire-molten.js'; import { SHADERS as HEADLAMPS } from '../src/follow-lamps.js';
const root = path.resolve(import.meta.dirname, '..'), dir = path.join(root, 'shots/glsl'); fs.mkdirSync(dir, { recursive: true });
const exe = path.join(dir, 'check-areas'), cc = spawnSync('gcc', ['-O1', '-w', '-o', exe, path.join(root, 'tools/glslcheck.c'), '-l:libEGL.so.1', '-l:libGLESv2.so.2'], { encoding: 'utf8' }); if (cc.status !== 0) { console.log('no compiler or no graphics library here: skipped'); process.exit(0); }
const top = '#version 300 es\n', high = 'precision highp float; precision highp int; precision highp sampler3D; precision highp sampler2DShadow;\n', defs = l => l.map(d => `#define ${d}${/ /.test(d) ? '' : ' 1'}\n`).join(''), args = [];
const vtop = top + '#define attribute in\n#define varying out\n#define texture2D texture\n' + high + 'uniform mat4 modelMatrix, modelViewMatrix, projectionMatrix, viewMatrix; uniform vec3 cameraPosition; in vec3 position; in vec3 normal; in vec2 uv;\n', ftop = top + '#define varying in\n#define texture2D texture\n' + high + 'layout(location = 0) out vec4 pc_fragColor;\n#define gl_FragColor pc_fragColor\nuniform mat4 viewMatrix; uniform vec3 cameraPosition;\n';
const put = (name, vert, frag, d = []) => { const f = path.join(dir, name.replace(/\W+/g, '-')); fs.writeFileSync(f + '.vert', vtop + defs(d) + vert); fs.writeFileSync(f + '.frag', ftop + defs(d) + frag); args.push(name, f + '.vert', f + '.frag'); };
for (const A of AREAS.filter(a => a.land).map(a => a.land)) { const R = [...(A.water ? ['RIVERS'] : []), ...(A.glsl?.relief ? ['RELIEF'] : []), ...(A.bed ? ['BEDDED'] : []), ...(A.high ? ['HIGHRIM'] : [])]; put(`${A.id}: the land`, GREAT_VERT, greatFrag(A), R); put(`${A.id}: its shores`, GREAT_VERT, greatFrag(A), ['SHORE', ...R]); }
for (const [n, d] of [['stones', ['STONE']], ['palms', ['PALM']], ['heads of trees', ['CROWN 0']], ['trees set down on a ledge', ['CROWN 0', 'LISTED', 'MISTY 0.003']], ['heads of trees in mist', ['CROWN 0', 'MISTY 0.003']], ['giants', ['CROWN 2', 'MISTY 0.003']], ['trees at a bank', ['CROWN 3', 'MISTY 0.003']], ['firs', ['CROWN 4', 'MISTY 0.003']], ['bushes and trees', []]]) put(n, BODY_VERT, BODY_FRAG, d); put('their dark', DARK_VERT, DARK_FRAG); put('the dark of a palm', DARK_VERT, DARK_FRAG, ['FRONDS']); put('the dark of a fir', DARK_VERT, DARK_FRAG, ['CONIFER', 'MISTY 0.003']); put('the dust of a giant', DUST_VERT, DUST_FRAG); put('the spray of a fall', SPRAY_VERT, SPRAY_FRAG); for (const s of [...STEAM, ...PEAKS_AIR, ...FALLS]) put(...s);
for (const [n, v, f] of [...ERUPTS, ...ASHWALLS, ...MOLTEN, ...HEADLAMPS]) put(`fire: ${n}`, v, f);
for (const [n, v, f] of [...FIREWORKS, ...FLASHLIGHTS, ...HOUSES, ...CLIMBERS, ...FELLED]) put(`city: ${n}`, v, f);
for (const [n, v, f] of [...FLAK, ...CHARTER_AIR, ...FENCES8, ...TORNADO, ...SIGNET, ...SIGNET_BELLS, ...WAKEUP78, ...EVERYBODY79]) put(`charter: ${n}`, v, f);
const r = spawnSync(exe, args, { encoding: 'utf8', env: { ...process.env, LIBGL_ALWAYS_SOFTWARE: '1' } }); process.stdout.write(r.stdout + r.stderr.split('\n').filter(l => !/MESA|libEGL/.test(l)).join('\n')); process.exit(r.status === 2 ? 0 : r.status ?? 0);
