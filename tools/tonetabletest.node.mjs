// The tone table (src/tone-table.js) against the sums it stands for: 330,000 colours, from black to eleven times white, grey to pure, under every sky's grade,
// (Pure colours the screen cannot show come out up to twenty off in the one of the three that is nearly black there: nobody sees that.)
// through the shader's own words both ways, in the machine's software OpenGL (skipped where there is none). usage: node tools/tonetabletest.node.mjs
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { FINAL_FRAG } from '../src/shaders.js';
import { cutTable } from '../src/tone-table.js';
import { gradeFor } from '../src/grade.js';
let fails = 0; const check = (n, ok, more = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', n, more); }, here = import.meta.dirname, dir = path.join(here, '../shots/tone/'); fs.mkdirSync(dir, { recursive: true });
const T = cutTable(FINAL_FRAG);
check('the words are where the table looks for them', !!T); if (!T) process.exit(1);
check('it knows what the grade hangs on', ['uCurve', 'uShade', 'uLight', 'uSat'].every(k => T.reads.includes(k)), T.reads.join(' '));
check('and no tone curve is left in the final pass', !/tonemap|toDisplay/.test(T.frag) && /tabled\(/.test(T.frag));
// the two ways side by side, on a picture of colours
const head = FINAL_FRAG.slice(0, FINAL_FRAG.indexOf('float hash12(')).replace(/^\s*in\s+[^;]*;/gm, ''), tabled = T.frag.slice(T.frag.indexOf('uniform sampler2D uTable'), T.frag.indexOf('float hash12('));
const both = `${head}${tabled}uniform sampler2D uColours;\nvoid main() { vec3 c = texelFetch(uColours, ivec2(gl_FragCoord.xy), 0).rgb; fragColor = vec4(WAY, 1.0); }`;
const vert = 'in vec3 position; void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', skies = ['dusk', 'dawn', 'noon', 'overcast', 'night', 'mist', 'rainbow', 'storm', 'studio'];
const grades = skies.map(s => { const g = gradeFor(s); return { sky: s, u: { uCurve: [g.black, g.power, g.s[0], g.s[1]], uShade: [...g.shade], uLight: [...g.light], uSat: [g.sat], uDull: [g.dull, g.foot] } }; });
fs.writeFileSync(dir + 'scene.json', JSON.stringify({ w: 844, h: 390, cols: 1, out: '', final: '', finalVert: '', frames: [], tone: { vert, bake: T.bake, sums: both.replace('WAY', 'toDisplay(tonemap(c))'), table: both.replace('WAY', 'tabled(c).rgb'), grades } }));
const r = spawnSync('python3', [path.join(here, 'tonetable.py'), dir, path.join(here, 'sceneryview.py')], { encoding: 'utf8' });
if (r.status === 3) { console.log('no graphics library here: skipped'); process.exit(fails ? 1 : 0); }
if (r.status) { console.log((r.stdout + r.stderr).slice(-1500)); check('it runs', false); }
for (const l of r.stdout.split('\n').filter(l => l.startsWith('{'))) { const g = JSON.parse(l); check(`${g.sky}: the same colours`, g.mean < 0.4 && g.world < 2.5 && g.most99 < 2 && g.most999 < 6 && g.most < 32, `off by ${g.mean.toFixed(2)} of 255 as a rule, 99 in 100 within ${g.most99.toFixed(2)}, 999 in 1,000 within ${g.most999.toFixed(2)}, the worst ${g.most.toFixed(1)} (${g.at.map(x => x.toFixed(4)).join(' ')}); in the colours of the world ${g.world.toFixed(2)}`); }
console.log(fails ? `${fails} checks FAILED` : 'all checks passed'); process.exit(fails ? 1 : 0);
