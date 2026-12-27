// The holes and the soot together on the real shapes, and what a flight leaves on the paint, WITHOUT a browser or its queue: the
// shapes as the game cuts them (wearHurt), the shader pieces of src/jet-hurt.js and src/jet-worn.js as the game has them, on
// plain paint in a plain light. A second an aircraft.
// (LANE=b before the command: a scratch folder of its own, so two can run at once.)
// usage: node tools/skinview.mjs shots/x.png '[["sf26", {"hurt":100}, "spot 0"], ["dl9", {"salt":1}, "top"]]' [columns] [width] [height]
//   what: stores 1 (missiles on its rails), tank 1 (its drop tanks), bay 1 (with gear 1: the weapon bay open), room 1 (the showroom's own surroundings), gear 1 (wheels down, src/gear-look.js), rough, metal, shine (a finish: FINISHES in src/paint-own.js), hurt 0..100, side -1 or 1, salt, oil, frost, rain 0..1, paint "#8a9095"; where: "top", "belly", "front", "spot n" (a place of
//   sheet 1 (the real paint sheets, painted without a browser by tools/paintsvg.mjs, under a sun and a sky; scheme "grey": a paint's id; sun [x, y, z]; dusk 1, night 1: the aircraft's own lamps),
//   HURT_SPOTS close up, "spot n 5": from 5 m), or "x,y,z;x,y,z;fov" (from; at)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import * as THREE from 'three';
import { buildAircraft } from '../src/aircraft/index.js';
import { wearHurt, hurtStage, HURT_SPOTS } from '../src/aircraft/hurt.js';
import { mountAircraft, poseMovers } from '../src/jet-mount.js';
import { GEAR_PARS, GEAR } from '../src/gear-look.js';
import { DUCT } from '../src/aircraft/duct-look.js';
import { STORE } from '../src/aircraft/store-look.js';
import { buildStore } from '../src/aircraft/stores.js';
import { buildTank, tankPlace } from '../src/aircraft/tanks.js';
import { HURT_PARS, HURT, HURT_ROUGH, HURT_METAL, Hurt, hurtSpots } from '../src/jet-hurt.js';
import { GLOW_PARS, GLOW, SkinGlow } from '../src/skin-glow.js';
import { WORN_PARS, WORN_LEAN, WORN } from '../src/jet-worn.js';
import { gradeFor } from '../src/grade.js';
import { PALE_INDOORS, coatOf } from '../src/jet-paint.js';
import { makeNoise2D } from '../src/textures.js';
import { sheetsOf } from './paintsvg.mjs';
import { paintFor } from '../src/paint-own.js';
const root = path.resolve(import.meta.dirname, '..'), dir = path.join(root, 'shots/glsl' + (process.env.LANE ?? '')); fs.mkdirSync(dir, { recursive: true });
const [, , out = 'shots/skin.png', list = '[["sf26",{"hurt":100},"top"]]', COLS = '4', WW = '480', HH = '320'] = process.argv, S = 2, W = +WW * S, H = +HH * S, at = n => path.join(dir, n);
const exe = at('skin'), cc = spawnSync('gcc', ['-O1', '-w', '-o', exe, path.join(root, 'tools/glslpaint.c'), '-l:libEGL.so.1', '-l:libGLESv2.so.2'], { encoding: 'utf8' });
if (cc.status !== 0) { console.log('no compiler or no graphics library here: skipped', cc.stderr?.slice(0, 300)); process.exit(0); }
fs.writeFileSync(at('noise.raw'), makeNoise2D().image.data);
// (the showroom's surroundings, taken out of jet.js as they stand there)
const ROOM = fs.readFileSync(path.join(root, 'src/jet.js'), 'utf8').match(/function makeStudioEnvironment[\s\S]*?fragmentShader[\s\S]*?void main\(\) \{([\s\S]*?)\n {6}\}`/)[1].replace('normalize(vDir)', 'normalize(way)').replace(/gl_FragColor = vec4\((.*), 1\.0\);/, 'return $1;');
// (the game's own tone curve, with the showroom's grade)
const SH = fs.readFileSync(path.join(root, 'src/shaders.js'), 'utf8'), g = gradeFor('studio'), v3 = a => `vec3(${a.map(x => x.toFixed(4)).join()})`, bit = name => SH.slice(SH.indexOf(`vec3 ${name}(`), SH.indexOf('\n}', SH.indexOf(`vec3 ${name}(`)) + 2);
const TONE = `const vec4 uCurve = vec4(${[g.black, g.power, ...g.s].map(x => x.toFixed(4)).join()}); const float uSat = ${g.sat.toFixed(3)}; const vec2 uDull = vec2(${g.dull.toFixed(3)}, ${g.foot.toFixed(3)}); const vec3 uShade = ${v3(g.shade)}, uLight = ${v3(g.light)};\n${bit('agxContrast')}\n${bit('tonemap')}`;
// (the skin's own shader pieces, as they stand in jet.js)
const JET = fs.readFileSync(path.join(root, 'src/jet.js'), 'utf8'), piece = n => JET.match(new RegExp('const ' + n + ' = /\\* glsl \\*/`([\\s\\S]*?)`;'))[1], after = n => JET.match(new RegExp("#include <" + n + ">\\\\n([\\s\\S]*?)' \\+ HURT_"))[1].replaceAll('\\n', '\n'), painted = {};
const OUTSIDE = `vec3 d = normalize(way); float h = d.y; vec3 sky = mix(uHorizon, uZenith, pow(clamp(h, 0.0, 1.0), 0.42)), sea = mix(uSeaC, uHorizon * 0.8, pow(1.0 - clamp(-h, 0.0, 1.0), 7.0)); return mix(sea, sky, smoothstep(-0.02, 0.02, h));`;
const num = v => v.map(n => (+n).toFixed(5)).join(), files = [];
for (const [k, [id, what = {}, where = 'top']] of JSON.parse(list).entries()) {
  if (what.sheet) { const s = paintFor(what.scheme ?? 'grey', id); what.rough ??= s.rough ?? 1; what.metal ??= s.metal ?? 1; what.shine ??= s.shine ?? 1; what.coat = s; for (const k of ['salt', 'oil']) if (s.dirt?.[k]) what[k] ??= s.dirt[k]; }      // (a paint's own finish)
  const model = buildAircraft(id), M = n => { const m = new THREE.MeshBasicMaterial(); m.name = n; return m; }, mats = Object.fromEntries(['skin', 'dark', 'canopy', 'canopyFramed', 'nozzles', 'bores', 'frame', 'seat', 'pilot', 'lights', 'gear', 'tyre'].map(n => [n, M(n)]));
  const body = mountAircraft(model, mats), side = what.side === -1 ? -1 : 1, hurt = (what.hurt ?? 0) / 100;
  wearHurt({ model, mesh: body.mesh, movers: body.movers, hurtSide: side }, hurtStage(what.hurt ?? 0));
  const U = new Hurt(); U.fit(hurtSpots(model)); U.show(hurt, 9, side);
  poseMovers(model, body.movers, { gear: what.gear ? 1 : 0, bay: what.bay ?? 0, brake: 0, flap: what.gear ? 0.6 : 0, fold: what.fold ?? 0 }, {}); body.group.traverse(m => { m.layers.mask = 1; if (m.name === 'surfaces' || m.name === 'wheels') m.visible = false; });
  body.group.updateMatrixWorld(true); const V = [], p = new THREE.Vector3(), n = new THREE.Vector3(), pipes = model.anchors.flames ?? [];
  body.group.traverse(m => { if (!m.isMesh || !m.visible || (!what.gear && (m.material === mats.gear || m.material === mats.tyre))) return; const g = m.geometry, P = g.attributes.position, N = g.attributes.normal, T = g.attributes.uv, ix = g.index, all = ix ? Math.min(ix.count, g.drawRange.count) : P.count, kind = m.material === mats.gear || m.material === mats.tyre ? 5 : m.material === mats.skin ? 0 : /canopy/.test(m.material.name) ? 2 : m.material === mats.nozzles ? 3 : 1;
    for (let i = 0; i < all; i++) { const j = ix ? ix.getX(i) : i; p.fromBufferAttribute(P, j).applyMatrix4(m.matrixWorld); n.fromBufferAttribute(N, j).transformDirection(m.matrixWorld); let kd = kind; if (kind === 3) { let b = 1e9; for (const f of pipes) { const d = Math.hypot(p.x - f.x, p.y - f.y); if (d < b) { b = d; kd = -(n.x * (p.x - f.x) + n.y * (p.y - f.y)) > 0 ? 4 : 3; } } }      // (4: the inside of a pipe)
      V.push(p.x, p.y, p.z, n.x, n.y, n.z, T ? T.getX(j) : 0, T ? T.getY(j) : 0, kd); } });
  // (what hangs under it: its colours packed into the kind, 5 bits each)
  const hung = [], put = (g, x, y, z, k) => { hung.push([x, y, z, k]); const P = g.attributes.position, N = g.attributes.normal, T = g.attributes.uv, K5 = g.attributes.color; for (let i = 0; i < g.index.count; i++) { const j = g.index.getX(i), q = c => Math.round(Math.min(1, c) * 31); V.push(P.getX(j) + x, P.getY(j) + y, P.getZ(j) * k + z, N.getX(j), N.getY(j), N.getZ(j), T.getX(j), T.getY(j), 64 + q(K5.getX(j)) * 1024 + q(K5.getY(j)) * 32 + q(K5.getZ(j))); } };
  if (what.stores) { const R = model.anchors.rails ?? [], far = R.reduce((a, r) => Math.max(a, Math.abs(r.x)), 0); R.forEach((r, i) => put(buildStore(model.anchors.stores?.[i] ?? (Math.abs(r.x) > far - 0.05 ? 'short' : 'long')).geo, r.x, r.y, r.z, 1)); }
  if (what.tank) { const T = tankPlace(model); if (T) for (const s of [1, -1]) put(buildTank(), s * T.x, T.y, T.z, T.k); }
  fs.writeFileSync(at('mesh.raw'), Buffer.from(new Float32Array(V).buffer));
  const L = model.size.box.max.z - model.size.box.min.z, mid = (model.size.box.max.z + model.size.box.min.z) / 2; let cam = { top: [[2.5, L * 0.72, mid + L * 0.38], [0, 0, mid], 48], belly: [[-L * 0.3, -L * 0.5, mid + L * 0.4], [0, 0, mid], 46], front: [[-L * 0.35, L * 0.2, mid - L * 0.75], [0, 0, mid], 44] }[where];
  if (!cam && where.startsWith('spot')) { const [, i, d = 3.2] = where.split(' '), s = HURT_SPOTS[id][+i], [x, nx] = [s.at[0] * side, s.n[0] * side]; cam = [[x + nx * d * 0.75 + Math.sign(x || 1) * d * 0.25, s.at[1] + s.n[1] * d * 0.75 + d * 0.1, s.at[2] + d * 0.75], [x, s.at[1], s.at[2] + d * 0.12], 42]; }
  if (!cam) { const [a, b, f] = where.split(';'); cam = [a.split(',').map(Number), b.split(',').map(Number), +f || 45]; }
  const C = new THREE.PerspectiveCamera(cam[2], W / H, 0.1, 200); C.position.set(...cam[0]); C.lookAt(...cam[1]); C.updateMatrixWorld(); const VP = C.projectionMatrix.clone().multiply(C.matrixWorldInverse);
  const paint = (what.paint ?? '#8a9095').match(/\w\w/g).map(h => (parseInt(h, 16) / 255) ** 2.2);
  fs.writeFileSync(at('m.vert'), `#version 300 es\nlayout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec2 u; layout(location=3) in float k; out vec3 vHurtAt; out vec3 vN; out vec2 vNormalMapUv; flat out float vKind;
    void main() { vHurtAt = p; vN = n; vNormalMapUv = u; vKind = k; gl_Position = mat4(${num(VP.elements)}) * vec4(p, 1.0); }`);
  const pars = HURT_PARS.replace(/uniform float uHurt;.*\n.*$/m, `const float uHurt = ${hurt.toFixed(3)}; const vec4 uWound[8] = vec4[8](${U.wounds.value.map(w => `vec4(${num([w.x, w.y, w.z, w.w])})`).join()});`)
    + WORN_PARS.replace(/uniform.*/s, `const vec4 uWorn = vec4(${num([0.3, what.salt ?? 0, what.oil ?? 0, what.frost ?? 0])}); const vec3 uNose = vec3(0.0, 0.0, -1.0); const float uSoak = ${(what.rain ?? 0).toFixed(3)}; const vec4 uCoat = vec4(${num(coatOf(what.coat ?? {}, model.paint))});`); delete what.coat;
  // (the lamps' pools: places from the camera, along the world's own axes)
  let glow = ''; if (what.night) { const G = new SkinGlow(); G.fit(model.anchors, model.parts.lights); const at8 = Array.from({ length: 8 }, (_, i) => G.spots[i]); glow = GLOW_PARS.replace(/uniform[^;]*;/g, '') + `const vec4 uGlowAt[8] = vec4[8](${at8.map(q => (q ? `vec4(${num([q.p.x - cam[0][0], q.p.y - cam[0][1], q.p.z - cam[0][2], q.k])})` : 'vec4(0.0)')).join()}); const vec3 uGlowTo[8] = vec3[8](${at8.map(q => (q ? `vec3(${num([q.to.x, q.to.y, q.to.z])})` : 'vec3(0.0)')).join()}); const vec3 uGlowCol[8] = vec3[8](${G.col.value.map(c => `vec3(${num([c.x, c.y, c.z])})`).join()}); const float uGlowOn = 1.0;`; }
  if (what.sheet) { const k = id + (what.scheme ?? 'grey'); if (!painted[k]) { painted[k] = 1; const q = await sheetsOf(id, what.scheme ?? 'grey'), z = q.nozzle; if (z) for (let y = 0; y < 100; y++) for (let x = 0; x < 512; x++) for (let i = 0; i < 4; i++) q.c[((1660 + y) * 2048 + 1024 + x) * 4 + i] = z.px[(Math.floor(y * z.h / 100) * z.w + Math.floor(x * z.w / 512)) * 4 + i];      // (the pipes' own picture, in an empty corner of the colour sheet)
    for (const n of ['c', 'o', 'n']) fs.writeFileSync(at(k + n + '.raw'), q[n]); } }
  const RAYS = what.sheet ? 20 : 96, skinOf = !what.sheet ? '' : `if (vKind < 0.5) { diffuseColor = texture2D(uMap, vNormalMapUv); vec4 q = texture2D(uOrm, vNormalMapUv); texelRoughness = q; roughnessFactor = q.g * ${(what.rough ?? 1).toFixed(3)}; metalnessFactor = min(1.0, q.b * ${(what.metal ?? 1).toFixed(3)}); float roughness = ${(what.rough ?? 1).toFixed(3)};
      ${piece('SKIN').replace('bool skinFin = vNormalMapUv.y > 0.751;', '').replace(/^vec2 skinAt.*$/m, '').replace(/^float skinPx.*$/m, '')} skinGrime0 = skinGrime; ${after('roughnessmap_fragment')} ${after('metalnessmap_fragment')}
      ${piece('SKIN_NORMAL').split('${WORN_LEAN}')[0].replace('{', '').replace('vec2 lean =', 'lean =').replace(', bay = ', '; vec2 bay = ')} vec3 a = dFdx(vHurtAt), b = dFdy(vHurtAt); vec2 e = dFdx(vNormalMapUv), f = dFdy(vNormalMapUv); vec3 p = cross(b, nonPerturbedNormal), r = cross(nonPerturbedNormal, a), T = p * e.x + r * f.x, B = p * e.y + r * f.y; float det = max(dot(T, T), dot(B, B)), k = det == 0.0 ? 0.0 : inversesqrt(det); laid = (T * lean.x + B * lean.y) * k * (gl_FrontFacing ? 1.0 : -1.0); lean = vec2(0.0); }`;
  fs.writeFileSync(at('m.frag'), `#version 300 es\nprecision highp float; uniform sampler2D uMap, uOrm, uNorm;\n#define normalMap uNorm\nconst vec3 ${what.night ? 'uHorizon = vec3(0.25, 0.32, 0.45), uZenith = vec3(0.08, 0.12, 0.22), uSeaC = vec3(0.02, 0.03, 0.05)' : what.dusk ? 'uHorizon = vec3(1.5, 0.78, 0.42), uZenith = vec3(0.10, 0.14, 0.26), uSeaC = vec3(0.05, 0.05, 0.07)' : 'uHorizon = vec3(0.95, 1.12, 1.3), uZenith = vec3(0.16, 0.30, 0.62), uSeaC = vec3(0.05, 0.11, 0.16)'};\n#define texture2D texture\nin vec3 vHurtAt; in vec3 vN; in vec2 vNormalMapUv; flat in float vKind; out vec4 o; uniform sampler2D uGrain;\n${pars}\n${glow}\n${GEAR_PARS.replace(/varying.*/, '#define vPieceAt vHurtAt\n#define vPiece vNormalMapUv')}\n${TONE}\nvec3 room(vec3 way) {${what.sheet && !what.room ? OUTSIDE : ROOM} }
    void main() { bool skinFin = vNormalMapUv.y > 0.751; vec2 skinAt = skinFin ? vNormalMapUv.yx * vec2(13.5, 23.2) : vNormalMapUv * vec2(28.8, 28.4); float skinPx = max(length(dFdx(skinAt)), length(dFdy(skinAt))), skinGrime = 0.0;
      vec4 skinSheen = texture2D(uGrain, skinAt * vec2(0.21, 0.05)); float skinGrain = texture2D(uGrain, skinAt * vec2(1.9, 1.2)).a - 0.5; vec3 nonPerturbedNormal = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0), eye = normalize(vec3(${num(cam[0])}) - vHurtAt);
      vec4 diffuseColor = vec4(vec3(${num(paint)}) * (1.0 + (skinSheen.r - 0.5) * 0.16 + skinGrain * 0.05), 1.0); float skinSoft = ${Math.min(1, what.rough ?? 1).toFixed(3)}, roughnessFactor = clamp(${(0.4235 * (what.rough ?? 1)).toFixed(4)} + ((skinSheen.g - 0.5) * 0.42 + skinGrain * 0.12) * skinSoft, 0.24 * mix(skinSoft, 1.0, smoothstep(0.02, 0.07, skinPx)), 1.0), metalnessFactor = min(1.0, ${(0.541 * (what.metal ?? 1)).toFixed(4)}); vec2 lean = vec2(0.0); vec3 laid = vec3(0.0); float skinGrime0 = 0.0;
      vec2 bay = fract(skinAt / vec2(0.9, 1.4)), seam = min(bay, 1.0 - bay) * vec2(0.9, 1.4); diffuseColor.rgb *= 1.0 - 0.3 * (1.0 - smoothstep(0.006, 0.012 + skinPx, min(seam.x, seam.y)));
      vec4 texelRoughness = vec4(exp(-bay.y * 1.8) * smoothstep(0.35, 0.7, texture2D(uGrain, vec2(skinAt.x * 0.9, floor(skinAt.y / 1.4) * 0.31)).r), 0.42, 0.5, 1.0);
      diffuseColor.rgb *= 1.0 - 0.34 * uSoak; roughnessFactor = mix(roughnessFactor, 0.13 + 0.22 * skinSheen.g, uSoak);
      ${skinOf}
      if (vKind > 63.5) { float cc = vKind - 64.0; diffuseColor.rgb = vec3(floor(cc / 1024.0), mod(floor(cc / 32.0), 32.0), mod(cc, 32.0)) / 31.0; vec3 vStoreAt = vec3(9.0); ${hung.map(([x, y, z, k]) => `{ vec3 q = (vHurtAt - vec3(${num([x, y, z])})) / vec3(1.0, 1.0, ${k.toFixed(4)}); if (abs(q.x) < abs(vStoreAt.x) && ${k === 1 ? 'vNormalMapUv.x < 29.5' : 'vNormalMapUv.x > 29.5'}) vStoreAt = q; }`).join(' ')} vec2 vStore = vNormalMapUv; ${STORE.replace('STORE_R_SHORT', '0.064').replace('STORE_R_LONG', '0.1')} }
      else if (vKind > 4.5) { ${GEAR} }
      else if (vKind > 2.5 && ${what.sheet ? 'true' : 'false'}) { diffuseColor.rgb = texture2D(uMap, vec2(0.501 + fract(vNormalMapUv.x) * 0.248, 0.8115 + 0.0465 * clamp(vNormalMapUv.y, 0.0, 1.0))).rgb * (vec3(0.80, 0.79, 0.78) + vec3(0.36, 0.38, 0.42) * fract(sin(floor(vNormalMapUv.x * 2.0 + 0.02) * 12.99) * 437.58)); roughnessFactor = clamp(0.72 - 1.25 * diffuseColor.g, 0.36, 0.78); metalnessFactor = 0.7 * smoothstep(0.008, 0.07, diffuseColor.g); if (vKind > 3.5) diffuseColor.rgb *= 0.2; }
      else if (vKind > 0.5) { diffuseColor.rgb = vKind > 2.5 ? vec3(0.09, 0.075, 0.065) : vKind > 1.5 ? vec3(0.02, 0.03, 0.05) : vec3(0.015); metalnessFactor = 0.3; if (vKind < 1.5) { ${DUCT.replaceAll('vDuct', 'vNormalMapUv').replaceAll('uTone', 'vec3(0.32, 0.34, 0.36)')} } }
      else if (vNormalMapUv.x > 0.935 && vNormalMapUv.y > 0.952) diffuseColor.rgb = vec3(0.004);
      if (vKind < 0.5) { ${HURT}
        if (vNormalMapUv.y > 0.952 && vNormalMapUv.x > 0.832 && vNormalMapUv.x < 0.878) diffuseColor.rgb = vec3(0.31, 0.30, 0.25);      // (withRibs)
        ${HURT_ROUGH}\n${HURT_METAL}\n${WORN_LEAN}\n${WORN}\n${what.room && what.pale !== 0 ? PALE_INDOORS.replace('uVeilOn < 0.5', 'true') : ''} }
      vec3 N = normalize(nonPerturbedNormal + laid + vec3(lean.x, 0.0, lean.y) * 0.8), L = normalize(vec3(0.5, 0.8, 0.25)), Hv = normalize(L + eye); float sh = 2.0 / (roughnessFactor * roughnessFactor * roughnessFactor + 0.004), sky = 0.5 + 0.5 * N.y, R = reflect(-eye, N).y;
      vec3 F = mix(vec3(0.04), diffuseColor.rgb, metalnessFactor), D = diffuseColor.rgb * (1.0 - metalnessFactor);
      vec3 c = D * (max(dot(N, L), 0.0) * vec3(1.7, 1.6, 1.45) + mix(vec3(0.16, 0.17, 0.19), vec3(0.42, 0.5, 0.62), sky)) + F * (pow(max(dot(N, Hv), 0.0), sh) * sh * 0.12 + mix(vec3(0.14, 0.17, 0.22), vec3(0.8, 0.95, 1.15), smoothstep(-0.25, 0.3, R)) * (1.0 - 0.3 * roughnessFactor));
      ${what.room || what.sheet ? `{ // the showroom: its surroundings as jet.js makes them, blurred by the roughness, and its key light
        float al = roughnessFactor * roughnessFactor, nv = max(dot(N, eye), 0.02); vec3 T = normalize(cross(abs(N.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0), N)), B = cross(N, T), sp = vec3(0.0), df = vec3(0.0); float w = 0.0;
        for (int i = 0; i < ${RAYS}; i++) { float u = (float(i) + 0.5) / ${RAYS}.0, a = float(i) * 2.399963, ct = sqrt((1.0 - u) / (1.0 + (al * al - 1.0) * u)), st = sqrt(1.0 - ct * ct); vec3 h = (T * cos(a) + B * sin(a)) * st + N * ct, l = reflect(-eye, h); float nl = dot(N, l); if (nl > 0.0) { sp += room(l) * nl; w += nl; }
          df += room((T * cos(a) + B * sin(a)) * sqrt(u) + N * sqrt(1.0 - u)); }
        sp /= max(w, 0.01); df /= ${RAYS}.0; vec4 q = roughnessFactor * vec4(-1.0, -0.0275, -0.572, 0.022) + vec4(1.0, 0.0425, 1.04, -0.04); float a4 = min(q.x * q.x, exp2(-9.28 * nv)) * q.x + q.y; vec2 ab = vec2(-1.04, 1.04) * a4 + q.zw;
        vec3 K = normalize(vec3(${what.sheet && !what.room ? (what.sun ?? [-0.55, 0.62, 0.35]).map(x => (+x).toFixed(3)).join() : '-0.5, 0.86, -0.3'})), Hk = normalize(K + eye), lit = vec3(${what.sheet && !what.room ? (what.night ? '1.6, 1.9, 2.4' : what.dusk ? '7.0, 3.3, 1.3' : '6.6, 6.2, 5.6') : '2.3, 2.2, 2.1'}) * max(dot(N, K), 0.0); float nh = max(dot(N, Hk), 0.0), dd = nh * nh * (al * al - 1.0) + 1.0, G = al * al / (3.1416 * dd * dd) * 0.25 / max(nv * 0.5 + 0.2, 0.2);
        c = D * (lit / 3.1416 + df * ${(1.0375 * Math.max(1, what.shine ?? 1)).toFixed(3)}) + (F * ab.x + ab.y) * sp * ${(1.0375 * (what.shine ?? 1)).toFixed(3)} + F * G * lit; c *= ${what.sheet && !what.room ? (what.night ? '1.3' : '1.15') : '0.5'}; ${what.night ? `if (vKind < 0.5) { vec3 totalEmissiveRadiance = vec3(0.0), normal = N, vViewPosition = vec3(${num(cam[0])}) - vHurtAt; ${GLOW} c += totalEmissiveRadiance * 1.3; }` : ''} }` : ''}
      ${what.room || what.sheet ? 'o = vec4(tonemap(c), 1.0);' : 'o = vec4(pow(c / (c + 0.75) * 1.35, vec3(1.0 / 2.2)), 1.0);'} }`);
  const r = spawnSync(exe, [at('m.vert'), at('m.frag'), W, H, at('noise.raw'), at('m.raw'), at('mesh.raw'), ...(what.sheet ? ['c', 'o', 'n'].map(n => at(id + (what.scheme ?? 'grey') + n + '.raw')) : [])], { encoding: 'utf8' }); if (r.status !== 0) { console.log(r.stdout || r.stderr || r.signal); process.exit(1); }
  const f = at(`m${k}.png`); spawnSync('convert', ['-size', `${W}x${H}`, '-depth', '8', 'rgba:' + at('m.raw'), '-alpha', 'off', '-flip', '-resize', '50%', '-pointsize', '13', '-fill', 'white', '-annotate', '+6+15', `${id} ${where} ${JSON.stringify(what).replace(/["{}]/g, '')}`, f]); files.push(f);
}
spawnSync('montage', [...files, '-tile', COLS + 'x', '-geometry', '+0+0', path.resolve(out)]); for (const f of files) fs.unlinkSync(f);
console.log(out, files.length);
