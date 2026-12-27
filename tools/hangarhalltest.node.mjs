// The hangar's hall as numbers and as shaders, no browser: its light fits its shape, every face looks the right way, nothing stands in the camera's
// way, the shadow under an aircraft, and (where the machine has Mesa) every shader of it compiles. node tools/hangarhalltest.node.mjs
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { shell, furnish, chocks, HALL, LAMPS } from '../src/hangar-room-shape.js';
import { COUNT, SUM, LIGHT } from '../src/hangar-room-light.js';
import { HangarRoom, shadeOf, SHADE, SHADE_WIDE } from '../src/hangar-room.js';
import { crew, FOLK } from '../src/hangar-room-folk.js';
import { buildAircraft } from '../src/aircraft/index.js';
import { AIRFRAMES } from '../src/airframes.js';
let fails = 0; const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : extra); };
const F = furnish(), S = shell(), n = F.pos.length / 3; let sum = 0; for (const p of F.pos) sum = (sum * 31 + Math.round(p * 100)) | 0;
check('the light kept for the mesh is of this mesh (else: node tools/hangarbake.mjs)', COUNT === n && SUM === sum && Buffer.from(LIGHT, 'base64').length === n * 3, `${COUNT} ${n}`);
const wrong = G => { let bad = 0; for (let i = 0; i < G.idx.length; i += 3) { const P = j => G.pos.slice(G.idx[i + j] * 3, G.idx[i + j] * 3 + 3), [a, b, c] = [P(0), P(1), P(2)], u = b.map((v, q) => v - a[q]), w = c.map((v, q) => v - a[q]), m = G.nor.slice(G.idx[i] * 3, G.idx[i] * 3 + 3); if ((u[1] * w[2] - u[2] * w[1]) * m[0] + (u[2] * w[0] - u[0] * w[2]) * m[1] + (u[0] * w[1] - u[1] * w[0]) * m[2] < 0) bad++; } return bad; };
check('no face of it looks the wrong way', wrong(F) === 0, wrong(F)); check('60,000 triangles at most', F.idx.length / 3 < 60000, F.idx.length / 3);
const M = crew(), men = M.pos.length / 3; check('the people: as many lights as corners, faces the right way, light enough', M.lit.length === men * 3 && wrong(M) < 40 && M.idx.length / 3 < 7000 && FOLK.length === 6, `${wrong(M)} ${M.idx.length / 3}`);
let tall = 0, at = null; for (let i = 0; i < n + men; i++) { const [x, y, z] = i < n ? F.pos.slice(i * 3, i * 3 + 3) : M.pos.slice((i - n) * 3, (i - n) * 3 + 3); if (y < 4.4 && Math.hypot(x, z) < 28.5 && y > 1.35) { tall++; at = [x, y, z]; } }
check('nothing taller than the power cart stands between the camera and the aircraft', tall === 0, `${tall} ${at}`);
check('the flat pieces have their own places in the light\'s picture', S.pieces.every((p, i) => S.pieces.every((q, j) => i === j || p.at[0] + p.w < q.at[0] || q.at[0] + q.w < p.at[0] || p.at[1] + p.h < q.at[1] || q.at[1] + q.h < p.at[1])));
{ const bad = []; for (const a of AIRFRAMES) { const G = buildAircraft(a.id).anchors.gear ?? []; if (G.length < 3) continue; const c = chocks(G.map(p => [p.x, p.z])); if (wrong(c) || c.idx.length / 3 < 200 || c.idx.length / 3 > 900) bad.push(`${a.id} ${wrong(c)} ${c.idx.length / 3}`); } check('chocks at the main wheels of every aircraft', !bad.length, bad.join('; ')); }
{ const m = new Float32Array(SHADE * SHADE), k = SHADE / SHADE_WIDE; for (let j = 0; j < SHADE; j++) for (let i = 0; i < SHADE; i++) if (Math.abs((i + 0.5) / k - 15) < 4 && Math.abs((j + 0.5) / k - 15) < 8) m[j * SHADE + i] = 1; const s = shadeOf(m), v = (x, z, c) => s[(Math.floor((z + 15) * k) * SHADE + Math.floor((x + 15) * k)) * 4 + c];
  check('its shadow: dark under the middle, soft at the edge, none ten metres off', v(0, 0, 0) > 200 && v(4.3, 0, 0) > 30 && v(4.3, 0, 0) < 200 && v(13, 0, 0) < 12 && v(0, 0, 2) > 200, [v(0, 0, 0), v(4.3, 0, 0), v(13, 0, 0)].join()); }
{ const r = new HangarRoom({ atmo: null }), hours = {}; for (const [k, h, s, d] of [['noon', [0.28, 0.56, 1.03], [0.16, 0.24, 0.44], 0.64], ['night', [0.06, 0.11, 0.21], [0.015, 0.03, 0.09], 0.3]]) { r.jet = { atmo: { ambHorizon: h, ambSky: s, sunDir: { x: 0, y: d, z: 1 } } }; r.day(); hours[k] = r.U.uDay.value.y; hours[k + 'Gate'] = r.U.uWarm.value.toArray(); }
  check('noon is bright at the door and night a dim blue', hours.noon > 5 * hours.night && hours.night > 0, JSON.stringify(hours));
  check('by night the floodlights are warm', hours.nightGate[0] > hours.nightGate[2] * 0.95 && hours.nightGate[0] > 0.3, JSON.stringify(hours));
  // (round 21: with the game's own skies. The camera is set for the lamps, so noon is cool beside them and a closed sky grey; only a low sun is gold)
  const { Atmosphere } = await import('../src/atmosphere.js'), { SKIES } = await import('../src/sky.js'), A = new Atmosphere(), of = {}, q = new HangarRoom({ atmo: A }); for (const k of ['dawn', 'rainbow', 'noon', 'storm', 'overcast']) { A.use(k, SKIES[k]); q.day(); const g = q.U.uWarm.value; of[k] = [g.x / g.z, g.y]; }
  check('through the gate: gold with a low sun, cool at noon, grey under a closed sky, never dark', of.dawn[0] > 1.5 && of.rainbow[0] > 1.5 && of.noon[0] < 1 && of.storm[0] < 1.1 && of.overcast[0] < 1.1 && Object.values(of).every(v => v[1] > 0.3), JSON.stringify(of));
  r.lampsAt(0, 0.2); check('and it can be all but shut out for an aircraft still to be won', r.U.uWarm.value.x < 0.25 * hours.nightGate[0]);
  r.light(true); for (const t of [0.1, 0.4, 0.4]) { r.when += t; } check('the lamps are told to go out, and to strike', r.dark === true && (r.light(false, true), r.slow === true && r.inner === 0)); }
{ const root = path.resolve(import.meta.dirname, '..'), dir = path.join(root, 'shots/glsl'); fs.mkdirSync(dir, { recursive: true }); const exe = path.join(dir, 'check-hall'), cc = spawnSync('gcc', ['-O1', '-w', '-o', exe, path.join(root, 'tools/glslcheck.c'), '-l:libEGL.so.1', '-l:libGLESv2.so.2'], { encoding: 'utf8' });
  if (cc.status !== 0) console.log('no compiler or no graphics library here: the shaders are not compiled');
  else { const r = new HangarRoom({}); r.has = { lit: new Uint8Array(n * 3) }; r._build(); const args = [], done = new Set(); const top = '#version 300 es\n#define texture2D texture\nprecision highp float; precision highp int; precision highp samplerCube;\n';
    for (const m of r.group.children) { if (done.has(m.material)) continue; done.add(m.material); const f = path.join(dir, m.name); fs.writeFileSync(f + '.vert', top + '#define attribute in\n#define varying out\nuniform mat4 modelMatrix, modelViewMatrix, projectionMatrix, viewMatrix; uniform mat3 normalMatrix; uniform vec3 cameraPosition; in vec3 position; in vec3 normal; in vec2 uv;\n' + m.material.vertexShader); fs.writeFileSync(f + '.frag', top + '#define varying in\n#define gl_FragColor pc_fragColor\nlayout(location = 0) out vec4 pc_fragColor; uniform vec3 cameraPosition; uniform mat4 viewMatrix;\n' + m.material.fragmentShader); args.push(m.name, f + '.vert', f + '.frag'); }
    const o = spawnSync(exe, args, { encoding: 'utf8' }); check(`${done.size} shaders compile and link`, o.status === 0, (o.stdout + o.stderr).slice(0, 1500)); } }
console.log(fails ? `${fails} FAILED` : 'all passed'); process.exit(fails ? 1 : 0);
