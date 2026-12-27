// The air (src/air.js): one formula for everything far off. Plain numbers, no browser. usage: node tools/airtest.node.mjs
import fs from 'node:fs';
import { airLeft, AIR_GLSL, BLUE } from '../src/air.js';
import { GRADES } from '../src/grade.js';
let bad = 0; const check = (what, ok, more = '') => { console.log(`${ok ? 'PASS' : 'FAIL'} ${what}${more ? ': ' + more : ''}`); if (!ok) bad++; };
for (const [k, g] of Object.entries(GRADES)) if (k !== 'studio' && k !== 'hall') {          // (indoors there is no weather to be measured)
  const near = airLeft(g.air, 1000, 500, 0), far = airLeft(g.air, 12000, 900, 200), out = airLeft(g.air, 60000, 900, 0);
  check(`${k}: clear near by, veiled at twelve kilometres, melted at sixty, blue goes first`, near.every(v => v > 0.85) && far[0] > far[1] && far[1] > far[2] && far[1] > 0.25 && far[1] < 0.72 && out[1] < 0.12, far.map(v => v.toFixed(2)).join(' '));
  check(`${k}: the camera knows how bright its pictures are`, g.meter > 0.03 && g.meter < 1);
}
let flat = 0; for (let h = 0; h < 6000; h += 37) flat = Math.max(flat, Math.abs(airLeft(6e-5, 9000, h, h + 1.01)[1] - airLeft(6e-5, 9000, h, h + 0.99)[1]));
check('no step where the two heights are alike', flat < 2e-3, flat.toExponential(1));
check('higher up the air is clearer', airLeft(6e-5, 9000, 5000, 4000)[1] > airLeft(6e-5, 9000, 500, 200)[1]);
check('the shaders have the same numbers', AIR_GLSL.includes(BLUE.map(v => v.toExponential(3)).join(', ')) && AIR_GLSL.includes('1300.0'));
// whoever has a haze of its own again is out of step with the rest: only lamps and lightning, which are light and not things, may ask for the grey part alone
const own = fs.readdirSync(new URL('../src/', import.meta.url)).filter(f => f.endsWith('.js') && f !== 'air.js').flatMap(f => fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8').split('\n').map((l, i) => [f, i + 1, l])).filter(([f, , l]) => !l.includes('0.45 * toward') && /mix\([^;]*exp\(-(uHazeB|dist)\s*[*/]|haze = exp\(-|vHaze = exp\(-/i.test(l));
check('nobody has a haze of its own', own.length === 0, own.map(o => o[0] + ':' + o[1]).join(' '));
console.log(bad ? `${bad} FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
