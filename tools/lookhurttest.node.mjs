// The battle damage in the paint (src/jet-hurt.js) and the kill marks (src/jet-tally.js), in plain Node: the sums, the places
// on every aircraft, and the skin's whole shader (three.js's own, with all that jet.js puts in) compiled by the machine's own
// graphics library, no browser. usage: node tools/lookhurttest.node.mjs
import { sootOf, scarOf } from '../src/jet-hurt.js';
import { foeMaterial, badgeOf } from '../src/foe-look.js';
import { friendMaterial } from '../src/friend-shape.js';
import { buildEnemyShape, ENEMY_KINDS } from '../src/enemy-shapes.js';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import * as THREE from 'three';
const root = path.resolve(import.meta.dirname, '..');
let passes = 0, fails = 0;
const check = (name, ok, extra = '') => { if (ok) passes++; else { fails++; console.log('FAIL', name, extra); } };
// a stand-in page: a canvas that writes down what is asked of it
const calls = [];
const soft = (base = {}) => new Proxy(base, { get(t, k) { if (k in t) return t[k]; if (k === 'createRadialGradient' || k === 'createLinearGradient') return () => ({ addColorStop() {} });
  if (k === 'getImageData' || k === 'createImageData') return (...a) => { const w = a.length > 2 ? a[2] : a[0], h = a.length > 2 ? a[3] : a[1]; return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; };
  return (...a) => { calls.push([k, ...a]); }; }, set(t, k, v) { t[k] = v; return true; } });
globalThis.document = { createElement: () => { const g = soft(); return { width: 0, height: 0, style: {}, getContext: () => g }; } };

const { Hurt, WOUNDS, STAGE_AT, hurtSpots, guessSpots } = await import('../src/jet-hurt.js');
const { Tally, tallyOf, tallyKey, stripFor, inkFor, rowsOf, MOST, HIGH, ROWS, GAP } = await import('../src/jet-tally.js');
const { AIRFRAMES } = await import('../src/airframes.js');
const { buildAircraft } = await import('../src/aircraft/index.js');
const { mountAircraft } = await import('../src/jet-mount.js');
const { PAINTS } = await import('../src/paint.js');

// ---- the wounds
const U = new Hurt();
U.fit([{ at: [1, 0, 0], r: 0.3, stage: 3 }, { at: [2, 0, 0], r: 0.2, stage: 1 }, { at: [3, 0, 0], r: 0.4, stage: 2, oil: true }, { at: [NaN, 0, 0], r: 1 }, null, { at: [1, 1, 1], r: 0 }]);
const sizes = d => { U.show(0, 1); U.show(d, 9); return U.wounds.value.slice(0, 3).map(w => w.w); };
check('a whole aircraft has no wounds, and nonsense in the table is left out', U.spots.length === 3 && sizes(0).every(w => w === 0) && U.value === 0);
const [a, b, c] = [sizes(STAGE_AT[1] + 0.1), sizes(STAGE_AT[2] + 0.1), sizes(1)];
check('the places come one stage at a time', a[0] > 0.1 && a[1] === 0 && a[2] === 0 && b[1] < -0.1 && b[2] === 0 && c.every(w => Math.abs(w) > 0.1), JSON.stringify([a, b, c]));
check('none is much larger than its hole', c.every((w, i) => Math.abs(w) <= U.spots[i].r * 1.21));
U.show(0, 1); U.show(1, 1 / 60); const early = U.value; for (let i = 0; i < 90; i++) U.show(1, 1 / 60);
check('it comes on over a moment and goes at once', early < 0.05 && U.value === 1 && (U.show(0, 1 / 60), U.value === 0 && U.wounds.value.every(w => w.w === 0)));
U.fit(Array.from({ length: 20 }, (_, i) => ({ at: [i, 0, 0], r: 0.2, stage: 1 + i % 3 })));
check('no more than the shader looks at, the first stages first', U.spots.length === WOUNDS && U.spots[0].stage === 1);

// ---- every aircraft: its places lie on its skin; the kill marks have room and lie on the skin too
const M = new THREE.MeshBasicMaterial(), near = (tris, p) => { let d = 1e9; const v = new THREE.Vector3(), q = new THREE.Vector3(...p); for (const t of tris) { t.closestPointToPoint(q, v); d = Math.min(d, v.distanceToSquared(q)); } return Math.sqrt(d); };
for (const { id } of AIRFRAMES) {
  const model = buildAircraft(id), spots = hurtSpots(model), body = mountAircraft(model, { skin: M, dark: new THREE.MeshBasicMaterial() }), tris = [];
  body.group.updateMatrixWorld(true);
  let homes = 0;
  body.group.traverse(m => { if (m.material !== M) return; const p = m.geometry.attributes.position, h = m.geometry.attributes.aHome, ix = m.geometry.index, n = ix ? ix.count : p.count;
    const at = new THREE.Vector3().setFromMatrixPosition(m.matrixWorld); if (h?.isInstancedBufferAttribute && h.count === 1 && at.distanceTo(new THREE.Vector3(h.getX(0), h.getY(0), h.getZ(0))) < 1e-4) homes++; else homes = -999;
    for (let i = 0; i + 2 < n; i += 3) tris.push(new THREE.Triangle(...[0, 1, 2].map(k => { const v = ix ? ix.getX(i + k) : i + k; return new THREE.Vector3(p.getX(v), p.getY(v), p.getZ(v)).add(at); }))); });
  check(id + ': each piece of skin says where it is on the aircraft', homes > 0);
  const far = spots.map(s => near(tris, s.at)).filter((d, i) => d > spots[i].r + 0.25);
  check(id + ': its wounds are on its skin, some for every stage', spots.length >= 5 && [1, 2, 3].every(n => spots.some(s => s.stage === n)) && !far.length, far.join());
  check(id + ': places can be found for it without a table', guessSpots(model).length >= 4 && guessSpots(model).every(s => near(tris, s.at) < 0.06));
  const strip = stripFor(model), G = model.parts.canopy.boundingBox;
  check(id + ': room for the kill marks beside the cockpit', !!strip && strip.long > 1.25 && strip.net.every(r => r.every(p => p[0] < 0 && p[1] < G.max.y)));
  if (strip) { let worst = 0; const p = strip.geo.attributes.position, nm = strip.geo.attributes.normal; for (let i = 0; i < p.count; i += 5) worst = Math.max(worst, near(tris, [p.getX(i), p.getY(i), p.getZ(i)]));
    check(id + ': the strip lies on the skin and faces out and up', worst < 0.012 && Array.from({ length: p.count }, (_, i) => nm.getX(i) < 0.02 && nm.getY(i) > -0.5).every(Boolean), worst);
    const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), ix = strip.geo.index; let turned = 0; for (let i = 0; i < ix.count; i += 3) { [A, B, C].forEach((v, k) => v.fromBufferAttribute(p, ix.getX(i + k))); B.sub(A).cross(C.sub(A)); if (B.x * nm.getX(ix.getX(i)) + B.y * nm.getY(ix.getX(i)) <= 0) turned++; }
    check(id + ': none of it is inside out', !turned, turned); }
}

// ---- what the row says
const rec = (kills, missions = {}, gunships = 0) => ({ stats: { missileKills: kills, gunKills: 0, gunships }, missions: Object.fromEntries(Object.keys(missions).map(k => [k, { cleared: missions[k] }])) });
check('a new pilot has no marks', tallyOf(rec(9)).length === 0 && tallyOf(null).length === 0 && tallyOf({}).length === 0);
check('a dart for ten, an ember for a hundred', tallyOf(rec(134)).join() === 'ember,dart,dart,dart');
const won = tallyOf(rec(10, { 'rival-wren': 1, 'rival-magpie': 2, 'rival-daybreak': 0, 'rival-oldseven': 1, nightwharf: 1 }, 2));
check('rivals first, by their signs, then ships, then aircraft', won.join() === 'badge:kestrel,badge:peaks,badge:07,ship,big,big,dart', won.join());
check('never more than there is room for', tallyOf(rec(99990)).length === MOST);
const keys = [rec(9), rec(10), rec(19), rec(20), rec(10, { 'rival-wren': 1 }), rec(10, { nightwharf: 1 }), rec(10, {}, 1), rec(10, { nightwharf: 1, ironwake: 1 }), rec(10, { 'long-arms': 1 })].map(tallyKey);
check('the key changes when the row does, and only then', keys[1] === keys[2] && new Set(keys).size === 8, keys.join());
check('the big ships by their own signs', tallyOf(rec(0, { ironwake: 1, 'long-arms': 2 })).join() === 'ship,boat');
const T = new Tally(new THREE.MeshStandardMaterial()), m1 = buildAircraft('cj3'), m2 = buildAircraft('sf26'), r1 = rec(50);
check('made once, and again only for a change', T.refresh(r1, m1, PAINTS[0]) === true && T.refresh(r1, m1, PAINTS[0]) === false && T.refresh(r1, m2, PAINTS[0]) === true && T.refresh(rec(60), m2, PAINTS[0]) === true && T.refresh(rec(60), m2, PAINTS[1]) === true && T.shown === 6);
T.near(40, false); const chase = T.mesh.visible; T.near(200, false); const room = T.mesh.visible; T.near(200, true);
check('drawn close up, not from the chase view or the seat', !chase && room && !T.mesh.visible);
T.refresh(rec(3), m2, PAINTS[1]); T.near(200, false); check('and not at all with nothing to show', !T.mesh.visible);
check('light marks on dark paint, dark on light', inkFor({ base: '#1d2127' }) !== inkFor({ base: '#dfded6' }));
check('one row while they fit, then ships over aircraft', rowsOf(['ship', 'dart'], 5).length === 1 && JSON.stringify(rowsOf(['ship', 'big', 'ember', 'dart', 'dart'], 4)) === '[["ship","big"],["ember","dart","dart"]]' && rowsOf(Array(30).fill('dart'), 11).every(l => l.length === 11));
check('two rows fit the strip', GAP + HIGH * ROWS < 0.45);

// ---- the others' soot: which side, how much, and where on a shape
{ const keep = {}, e = { alive: true, hp: 100, maxHp: 100, side: 1 }; check('a whole enemy has no soot', sootOf(e, keep) === 0 && !keep.scar);
  e.hp = 40; const a = sootOf(e, keep); e.side = -1; e.hp = 30; const b = sootOf(e, keep); check('hurt, it burns on one side, and stays burnt there when it turns', Math.abs(a + 0.6) < 1e-6 && Math.abs(b + 0.7) < 1e-6, `${a} ${b}`);
  e.alive = false; check('a wreck is black', sootOf(e, keep) === -1); check('the next in its place is clean', sootOf({ alive: true, hp: 5, maxHp: 5, side: -1 }, keep) === 0 && keep.scar === 0);
  let on = true; for (const k of ENEMY_KINDS) { const g = buildEnemyShape(k, false), s = scarOf(g, ...badgeOf(g)); g.computeBoundingBox(); const B = g.boundingBox; if (!(s.every(Number.isFinite) && s[0] > 0 && s[0] < B.max.x && s[1] > B.min.z && s[1] < B.max.z && s[3] <= B.max.z && s[3] > 0)) { on = false; console.log(k, s); } }
  check('every enemy has a place on its wing and a tail to blacken', on); }
// ---- the shaders, as three.js would put them together
const renderer = soft({ capabilities: { getMaxAnisotropy: () => 4, isWebGL2: true }, shadowMap: {}, xr: {}, info: {}, coordinateSystem: THREE.WebGLCoordinateSystem });
const atmo = { ambSky: [0.2, 0.3, 0.5], ambHorizon: [0.4, 0.4, 0.5], sunIrradiance: () => [3, 2.5, 2], texture: null, sunAz: new THREE.Vector2(1, 0), sunDir: new THREE.Vector3(0.3, 0.5, 0.8).normalize() };
const world = { shared: { uSunDir: { value: atmo.sunDir }, uCamPos: { value: new THREE.Vector3() } }, field: {}, sunAtCamera: [3, 2.5, 2], cloudTexture: null, width: 844, height: 390, cloudRT: { texture: null, width: 100, height: 50 } };
const dir = path.join(root, 'shots/glsl'); fs.mkdirSync(dir, { recursive: true });
const exe = path.join(dir, 'check-hurt'), cc = spawnSync('gcc', ['-O1', '-w', '-o', exe, path.join(root, 'tools/glslcheck.c'), '-l:libEGL.so.1', '-l:libGLESv2.so.2'], { encoding: 'utf8' });
if (cc.status !== 0) console.log('(no compiler or no graphics library here: the shaders were not looked at)');
else {
  const { Jet } = await import('../src/jet.js');
  const warn = console.warn; console.warn = () => {}; const jet = new Jet(renderer, world, atmo); console.warn = warn;
  const top = '#version 300 es\n#define STANDARD\n#define texture2D texture\nprecision highp float; precision highp int; precision highp sampler2DShadow; precision highp samplerCube; precision highp sampler3D;\n#define USE_UV\n';
  const all = t => { while (/^[ \t]*#include +<([\w\d./]+)>/m.test(t)) t = t.replace(/^[ \t]*#include +<([\w\d./]+)>/gm, (_, n) => THREE.ShaderChunk[n] ?? '');
    t = t.replace(/\b(NUM_[A-Z_]+|UNION_CLIPPING_PLANES)\b/g, n => (n === 'NUM_DIR_LIGHTS' ? '1' : '0'));
    return t.replace(/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g, (_, a, b, s) => Array.from({ length: Math.max(0, b - a) }, (_, i) => s.replace(/\[\s*i\s*\]/g, `[ ${+a + i} ]`).replace(/UNROLLED_LOOP_INDEX/g, +a + i)).join('')); };
  const args = [];
  const foe = foeMaterial({}, [3, 1, 1]), friend = friendMaterial({}, [3, 1, 1], 2);
  for (const [name, defs, others] of [['foe', [], foe], ['friend', [], friend], ['skin', ['MAP', 'NORMALMAP', 'ROUGHNESSMAP', 'METALNESSMAP']], ['tally', ['MAP']], ['dark', []], ['gear', []]]) {
    const m = others ?? jet.mats[name], sh = { uniforms: {}, vertexShader: THREE.ShaderLib.physical.vertexShader, fragmentShader: THREE.ShaderLib.physical.fragmentShader };
    m.onBeforeCompile(sh, renderer);
    if (name === 'skin') check('the skin asks for the damage and the places', sh.uniforms.uHurt === jet.hurt && sh.uniforms.uWound === jet.hurt.wounds && /uWound\[8\]/.test(sh.fragmentShader) && /aHome/.test(sh.vertexShader));
    const D = defs.map(d => `#define USE_${d}\n#define ${d}_UV uv\n`).join('') + (defs.includes('NORMALMAP') ? '#define USE_NORMALMAP_TANGENTSPACE\n' : '') + (others ? '#define USE_COLOR\n#define USE_INSTANCING\n#define USE_INSTANCING_COLOR\n' : '#define USE_ALPHATEST\n'), f = path.join(dir, 'jet-' + name);
    fs.writeFileSync(f + '.vert', top + D + '#define attribute in\n#define varying out\nuniform mat4 modelMatrix, modelViewMatrix, projectionMatrix, viewMatrix; uniform mat3 normalMatrix; uniform vec3 cameraPosition; uniform bool isOrthographic; in vec3 position; in vec3 normal; in vec2 uv;\n' + (others ? 'in vec3 color; in mat4 instanceMatrix; in vec3 instanceColor;\n' : '') + all(sh.vertexShader));
    fs.writeFileSync(f + '.frag', top + D + '#define varying in\nlayout(location = 0) out vec4 pc_fragColor;\n#define gl_FragColor pc_fragColor\n#define textureCube texture\nuniform mat4 viewMatrix; uniform vec3 cameraPosition; uniform bool isOrthographic;\n' + THREE.ShaderChunk.tonemapping_pars_fragment + THREE.ShaderChunk.colorspace_pars_fragment + 'vec4 linearToOutputTexel(vec4 v) { return v; } float luminance(const in vec3 rgb) { return dot(vec3(0.2126, 0.7152, 0.0722), rgb); }\n' + (/uniform vec2 uDay/.test(sh.fragmentShader) ? '' : 'uniform vec2 uDay;\n') /* (the game's veil brings it, and a bare one here does not) */ + all(sh.fragmentShader));
    args.push(name, f + '.vert', f + '.frag');
  }
  const r = spawnSync(exe, args, { encoding: 'utf8', env: { ...process.env, LIBGL_ALWAYS_SOFTWARE: '1' } }), out = r.stdout.split('\n');
  for (let i = 0; i < args.length; i += 3) check(`the ${args[i]} compiles`, out.includes(`PASS ${args[i]} compiles`), r.stdout.slice(0, 500));
}
console.log(`look hurt: ${passes} passed, ${fails} failed${fails ? '' : ' (all passed)'}`);
process.exit(fails ? 1 : 0);
