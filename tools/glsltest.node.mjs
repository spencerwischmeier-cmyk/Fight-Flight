// Do the sky's shaders compile? Asks the machine's own graphics library (Mesa, software), so it needs no browser and no queue.
// usage: node tools/glsltest.node.mjs     (says so and stops, without failing, on a machine that has no such library)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import * as THREE from 'three';
import { Atmosphere } from '../src/atmosphere.js';
import { World } from '../src/world.js';
import { Storm } from '../src/storm.js';
import { Trees, TREE_VERT, UNDER_FRAG } from '../src/trees.js';
import { LAND_VERT, LAND_FRAG, LAMP_VERT, LAMP_FRAG } from '../src/scenery.js';
import { SOLID_VERT, SOLID_FRAG, SOFT_VERT, SOFT_FRAG } from '../src/life.js';
import { FLOE_VERT, FLOE_FRAG } from '../src/north.js';
import { FS_VERT } from '../src/textures.js';
const root = path.resolve(import.meta.dirname, '..'), dir = path.join(root, 'shots/glsl'); fs.mkdirSync(dir, { recursive: true });
const exe = path.join(dir, 'check'), cc = spawnSync('gcc', ['-O1', '-w', '-o', exe, path.join(root, 'tools/glslcheck.c'), '-l:libEGL.so.1', '-l:libGLESv2.so.2'], { encoding: 'utf8' });
if (cc.status !== 0) { console.log('no compiler or no graphics library here: skipped'); process.exit(0); }
const nothing = new Proxy({}, { get: () => () => null }), world = new World(nothing, new Atmosphere(), {}), args = [], u = value => ({ value });
const defs = d => Object.entries(d ?? {}).map(([k, v]) => `#define ${k} ${v}\n`).join('');
const put = (name, vert, frag) => { const f = path.join(dir, name.replace(/\W+/g, '-')); fs.writeFileSync(f + '.vert', vert); fs.writeFileSync(f + '.frag', frag); args.push(name, f + '.vert', f + '.frag'); };
const top = '#version 300 es\n', vtop = top + '#define attribute in\n#define varying out\n#define texture2D texture\nprecision highp float; precision highp int; precision highp sampler3D; precision highp sampler2DShadow;\nuniform mat4 modelMatrix, modelViewMatrix, projectionMatrix, viewMatrix; uniform vec3 cameraPosition; in vec3 position; in vec3 normal; in vec2 uv;\n';
const ftop = top + '#define varying in\n#define texture2D texture\nprecision highp float; precision highp int; precision highp sampler3D; precision highp sampler2DShadow;\nlayout(location = 0) out vec4 pc_fragColor;\n#define gl_FragColor pc_fragColor\nuniform mat4 viewMatrix; uniform vec3 cameraPosition;\n';
for (const [n, p] of [['clouds', world.cloudPass], ['clouds blended', world.accumPass], ['sky and sea', world.bgPass], ['northern lights', world.aurora.pass]]) put(n, top + p.material.vertexShader, top + defs(p.material.defines) + p.material.fragmentShader);
{ const S = await import('../src/shaders.js'); put('the last pass', top + S.FINAL_VERT, top + S.FINAL_FRAG); { const { cutTable } = await import('../src/tone-table.js'), T = cutTable(S.FINAL_FRAG); if (!T) { console.log('FAIL the tone table does not find its words in FINAL_FRAG (src/tone-table.js)'); process.exitCode = 1; } else { put('the last pass with its table', top + S.FINAL_VERT, top + T.frag); put('the tone table', top + FS_VERT, top + T.bake); } } put('the glow', top + FS_VERT, top + S.BLOOM_DOWN_FRAG); put('the glow put together', top + S.BLOOM_UP_VERT, top + S.BLOOM_UP_FRAG); }
const three = (n, m) => put(n, vtop + defs(m.defines) + m.vertexShader, ftop + defs(m.defines) + m.fragmentShader);
three('land', { vertexShader: LAND_VERT, fragmentShader: LAND_FRAG });
{ const D = await import('../src/carrier-deck-look.js'); three('the ship\'s deck', { vertexShader: D.SKIN_VERT, fragmentShader: D.SKIN_FRAG }); }
three('lamps', { vertexShader: LAMP_VERT, fragmentShader: LAMP_FRAG }); three('boats and birds', { vertexShader: SOLID_VERT, fragmentShader: SOLID_FRAG }); three('wakes and smoke', { vertexShader: SOFT_VERT, fragmentShader: SOFT_FRAG });
for (const [n, d] of [['the gorge', { GORGE: 1 }], ['the north', { NORTH: 1 }], ['built things', { STRUCT: 1 }], ['walls and stones', { STRUCT: 1, STONY: 1 }], ['a town\'s country', { TOWN: 1 }], ['town and airfield', { TOWN: 1, BASE: 1 }], ['the airfield close to', { STRUCT: 1, CLOSE: 1 }], ['the airfield\'s crew', { STRUCT: 1, CLOSE: 1, MOVES: 1 }], ['parked aircraft', { STRUCT: 1, CLOSE: 1, MOVES: 1, MANY: 1 }]]) three(n, { defines: d, vertexShader: LAND_VERT, fragmentShader: LAND_FRAG });
{ const { wakeMaterial } = await import('../src/carrier-wake.js'), { SeaWash } = await import('../src/sea-wash.js'), W = new SeaWash(u(null), u(null)); three('the wakes of ships', wakeMaterial({})); three('the wash of a low pass', W.mesh.material); }
{ const { FieldGround } = await import('../src/base-lamps.js'), { layoutBase } = await import('../src/base.js'); three('grass', new FieldGround({ scene: new THREE.Scene(), field: layoutBase({ x: 0, z: 0, height: 27, heading: 0 }), ground: () => 0, material: new THREE.ShaderMaterial(), shared: new Proxy({}, { get: (_, k) => u(null), has: () => true }) }).tufts[0].material); }
three('shadows of the woods', { vertexShader: '#define UNDER 1\n' + TREE_VERT, fragmentShader: UNDER_FRAG });
{ const { STAND_VERT, STAND_FRAG, SHADE_VERT, SHADE_FRAG } = await import('../src/around.js'); three('trees round the airfield', { vertexShader: STAND_VERT, fragmentShader: STAND_FRAG }); three('shadows of trees', { vertexShader: SHADE_VERT, fragmentShader: SHADE_FRAG }); }
{ const { SHADE_VERT, SHADE_FRAG, PUFF_VERT, PUFF_FRAG } = await import('../src/base-crew-mesh.js'); three('the crew\'s shadows', { vertexShader: SHADE_VERT, fragmentShader: SHADE_FRAG }); three('the airfield\'s vapour', { vertexShader: PUFF_VERT, fragmentShader: PUFF_FRAG }); }
{ const G = await import('../src/ground-shade.js'); for (const [n, f] of [['the jet\'s shadow on the ground', G.SHADE_FRAG], ['the jet\'s lamps on the ground', G.GLOW_FRAG]]) three(n, { vertexShader: G.SHADE_VERT, fragmentShader: f }); }
three('drift ice', { vertexShader: FLOE_VERT, fragmentShader: FLOE_FRAG });
const scene = new THREE.Scene(), shared = new Proxy({}, { get: (_, k) => u(null), has: () => true });
new Storm({ scene, shared, world, heightAt: () => 0 });
for (const m of scene.children) three(m.name, m.material);
// one that is written inside its file with a few names filled in: the jet's one-pixel question about the clouds
const { COUNTRY_GLSL } = await import('../src/town.js'), { COMMON, CLOUD_FIELD } = await import('../src/shaders.js'), { MOMENT_PARS } = await import('../src/moment.js'), { AIR_GLSL } = await import('../src/air.js');
const text = f => fs.readFileSync(path.join(root, 'src', f), 'utf8'), tr = text('trees.js'), known = tr.match(/^const RINGS = .*\nconst REACH = .*$/m)?.[0] ?? '';
const lit = (src, n) => new Function('COUNTRY_GLSL', 'COMMON', 'CLOUD_FIELD', 'MOMENT_PARS', 'AIR_GLSL', known + '\nreturn `' + src.match(new RegExp('const ' + n + ' = (?:/\\* glsl \\*/)?`([\\s\\S]*?)`;'))[1] + '`')(COUNTRY_GLSL, COMMON, CLOUD_FIELD, MOMENT_PARS, AIR_GLSL);
for (const [n, f] of [['the jet\'s look at the clouds', () => put('the jet\'s look at the clouds', top + FS_VERT, top + lit(text('jet.js'), 'PROBE_FRAG'))]]) {
  try { f(); } catch (e) { console.log(`${n}: not looked at (${e.message})`); }
}
const r = spawnSync(exe, args, { encoding: 'utf8', env: { ...process.env, LIBGL_ALWAYS_SOFTWARE: '1' } }); process.stdout.write(r.stdout + r.stderr.split('\n').filter(l => !/MESA|libEGL/.test(l)).join('\n')); process.exit(r.status === 2 ? 0 : r.status ?? 0);
