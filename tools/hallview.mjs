// Pictures of the hangar's hall without a browser: the real shapes, shaders and baked light, a plain grey stand-in skin on the aircraft, an
// exact last pass. node tools/hallview.mjs shots/x.jpg '[{"jet":"sf26","from":[14,3,-20],"at":[0,0.8,0],"fov":40,"sky":"noon","lamps":[1,1]}]' [w] [h] [cols]
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import * as THREE from 'three';
import { GRADES } from '../src/grade.js';
const [out, text = '[{}]', w = '640', h = '296', cols = '2'] = process.argv.slice(2), views = JSON.parse(text), W = +w, H = +h, root = new URL('..', import.meta.url).pathname;
const R = await import('../src/hangar-room.js'), { shell, furnish } = await import('../src/hangar-room-shape.js'), { LIGHT } = await import('../src/hangar-room-light.js'), { Atmosphere } = await import('../src/atmosphere.js'), { SKIES } = await import('../src/sky.js'), { buildAircraft } = await import('../src/aircraft/index.js');
execFileSync('gcc', ['-O2', '-w', '-o', root + 'shots/hallview', root + 'tools/hallview.c', '-l:libEGL.so.1', '-l:libGLESv2.so.2']);
execFileSync('python3', ['-c', `
from PIL import Image
import sys
r='${root}'
Image.open(r+'art/hangar-light-2.webp').convert('RGB').transpose(Image.FLIP_TOP_BOTTOM).save(r+'shots/hv0.ppm')
Image.open(r+'art/corrugated.webp').convert('RGB').resize((512,512),Image.LANCZOS).transpose(Image.FLIP_TOP_BOTTOM).save(r+'shots/hv1.ppm')
Image.open(r+'art/apron.webp').convert('RGB').getchannel(0).transpose(Image.FLIP_TOP_BOTTOM).save(r+'shots/hv2.pgm')
`]);
const ppm = f => { const b = fs.readFileSync(root + 'shots/' + f); let i = 0, t = []; while (t.length < 4) { let s = ''; while (b[i] > 32) s += String.fromCharCode(b[i++]); i++; t.push(s); } return { w: +t[1], h: +t[2], k: t[0] === 'P5' ? 1 : 3, data: b.subarray(i) }; };
const marksOf = () => {      // (painted by the page on a canvas; here by hand on PIL's, from the very same calls)
  const calls = []; const g = new Proxy({}, { get: (o, k) => (k in o ? o[k] : (...a) => { if (k === 'createRadialGradient') { const s = { r: a[5], x: a[0], z: a[1], stops: [] }; s.addColorStop = (at, c) => s.stops.push(c); return s; } calls.push([k, a, o.strokeStyle, o.lineWidth, typeof o.fillStyle === 'object' ? { r: o.fillStyle.r, x: o.fillStyle.x, z: o.fillStyle.z, c: o.fillStyle.stops[0] } : o.fillStyle]); }), set: (o, k, v) => { o[k] = v; return true; } });
  globalThis.document = { createElement: () => ({ getContext: () => g }) }; R.paintMarks?.(1024); fs.writeFileSync(root + 'shots/marks.json', JSON.stringify(calls));
  execFileSync('python3', ['-c', `
import json,re
from PIL import Image,ImageDraw,ImageChops
import numpy as np
S=1024; A=np.zeros((S,S,3),np.float32); X=lambda x:(x+31)/62*S; Z=lambda z:(z+35)/70*S
col=lambda c:[float(v) for v in re.findall(r'[\\d.e-]+',c)]
path=[]
for k,a,ss,lw,fs in json.load(open('${root}shots/marks.json')):
  if k=='moveTo': path=[tuple(a)]
  elif k=='lineTo': path.append(tuple(a))
  elif k=='bezierCurveTo':
    p0=path[-1]; path+= [tuple((1-t)**3*p0[i]+3*(1-t)**2*t*a[i]+3*(1-t)*t*t*a[2+i]+t**3*a[4+i] for i in (0,1)) for t in [q/24 for q in range(1,25)]]
  elif k=='stroke':
    m=Image.new('L',(S,S)); ImageDraw.Draw(m).line([(X(x),Z(z)) for x,z in path],fill=255,width=max(1,round(lw/62*S))); c=col(ss); b=m.getbbox()
    if b: A[b[1]:b[3],b[0]:b[2]]+=np.asarray(m.crop(b),np.float32)[...,None]/255*np.array(c[:3])/255*c[3]
  elif k=='fillRect' and isinstance(fs,dict):
    x0,x1=int(max(0,X(fs['x']-fs['r']))),int(min(S,X(fs['x']+fs['r'])+1)); z0,z1=int(max(0,Z(fs['z']-fs['r']))),int(min(S,Z(fs['z']+fs['r'])+1))
    if x1<=x0 or z1<=z0: continue
    zz,xx=np.mgrid[z0:z1,x0:x1]; d=np.hypot((xx+.5)/S*62-31-fs['x'],(zz+.5)/S*70-35-fs['z'])/fs['r']; c=col(fs['c']); A[z0:z1,x0:x1]+=(np.interp(d,[0,.65,1],[1,.8,0])*c[3])[...,None]*np.array(c[:3])/255
Image.fromarray((np.clip(A,0,1)*255).astype(np.uint8)).save('${root}shots/hv3.ppm')
`]); };
if (!fs.existsSync(root + 'shots/hv3.ppm') || process.env.MARKS) marksOf();
const parts = [], I = (...a) => parts.push(Buffer.from(Int32Array.from(a).buffer)), Fl = a => parts.push(Buffer.from(Float32Array.from(a).buffer)), Str = s => { const b = Buffer.from(s); I(b.length); parts.push(b); };
// one file for each view with a jet of its own would be slow: one jet a call, the first view's
const jetId = views[0].jet ?? 'sf26', model = buildAircraft(jetId), box = model.size.box, gear = model.anchors.gear, low = gear?.length ? Math.min(...gear.map(p => p.y)) : box.min.y - 0.7;
// the shadow from the outline (its own small filling, no canvas)
const { OUTLINES } = await import('../src/hangar-outlines.js'), n = R.SHADE, wide = R.SHADE_WIDE, zc = (box.min.z + box.max.z) / 2, mask = new Float32Array(n * n);
{ const xy = (OUTLINES[jetId] ?? OUTLINES.dl9).match(/-?\d*\.?\d+/g).map(Number), X = xy.filter((_, i) => !(i & 1)), Y = xy.filter((_, i) => i & 1), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), P = X.map((x, i) => [box.min.x + (Y[i] - y0) / (y1 - y0) * (box.max.x - box.min.x), box.max.z - (x - x0) / (x1 - x0) * (box.max.z - box.min.z) - zc]);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (i + 0.5) * wide / n - wide / 2, z = (j + 0.5) * wide / n - wide / 2; let inn = 0; for (let a = 0, b = P.length - 1; a < P.length; b = a++) if ((P[a][1] > z) !== (P[b][1] > z) && x < (P[b][0] - P[a][0]) * (z - P[a][1]) / (P[b][1] - P[a][1]) + P[a][0]) inn ^= 1; mask[j * n + i] = inn; } }
const shade = R.shadeOf(mask), T = [ppm('hv0.ppm'), ppm('hv1.ppm'), ppm('hv2.pgm'), ppm('hv3.ppm')];
// (the sheet photograph is handed over in light, not in sRGB: the page's own texture is unpacked by the card)
T[1].data = Buffer.from(T[1].data.map(v => Math.round(255 * (v / 255) ** 2.2)));
I(6); for (const [i, t] of T.entries()) { I(t.w, t.h, t.k, i ? 1 : 0, i === 1 || i === 2 ? 1 : 0); parts.push(t.data.subarray(0, t.w * t.h * t.k)); } I(n, n, 4, 0, 0); parts.push(Buffer.from(shade)); I(256, 128, 1, 2, 1); const silAt = parts.length; parts.push(null);      // (the aircraft as the low sun sees it: filled in below, once the sky is known)
const room = new R.HangarRoom({ atmo: null }); const raw = Buffer.from(LIGHT, 'base64'); room.has = { lit: new Uint8Array(raw) }; room._build();
const meshes = [], draws = [], progs = [], geoOf = g => { const at = []; for (const [k, a] of Object.entries(g.attributes)) at.push([k, a.itemSize, a.array instanceof Float32Array ? 0 : a.array instanceof Uint8Array ? 1 : 2, a.array]); return { at, count: g.attributes.position.count, idx: g.index ? Uint32Array.from(g.index.array) : null }; };
const es = (s, frag) => '#version 300 es\n' + (frag ? '#define varying in\n#define gl_FragColor fragOut\n' : '#define attribute in\n#define varying out\n') + '#define texture2D texture\n#define textureCube texture\nprecision highp float; precision highp int; precision highp samplerCube;\n' + (frag ? 'out vec4 fragOut; uniform vec3 cameraPosition;\n' : 'uniform mat4 modelMatrix, viewMatrix, projectionMatrix; uniform vec3 cameraPosition; in vec3 position; in vec3 normal; in vec2 uv;\n') + s;
{ const F = R.onFloor(gear?.length >= 3 ? gear.map(p => [p.x, p.z]) : []); room.chocks.geometry = room._things(F, F.lit); }
for (const m of [...room.group.children].sort((a, b) => (a.material.transparent - b.material.transparent) || a.renderOrder - b.renderOrder)) {
  if (m.name === 'hall-floor' ) { // the stand-in aircraft: once, and once more upside down in the floor
    const pos = [], nor = [], dark = []; const put = (g, k, mat) => { if (!g?.isBufferGeometry) return; const q = g.index ? g.toNonIndexed() : g, p = q.attributes.position, nn = q.attributes.normal, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (mat) v.applyMatrix4(mat); pos.push(v.x, v.y - low, v.z); v.fromBufferAttribute(nn, i); if (mat) v.transformDirection(mat); nor.push(v.x, v.y, v.z); dark.push(k); } };
    for (const [k, g] of Object.entries(model.parts)) if (g?.isBufferGeometry) put(g, /glass/i.test(k) ? 0.05 : /dark|tyre|black|nozzle|pipe/i.test(k) ? 0.12 : 0.4); for (const mv of model.movers ?? []) put(mv.geo ?? mv.geometry, 0.35, mv.at ? new THREE.Matrix4().setPosition(mv.at) : null);
    meshes.push({ at: [['position', 3, 0, Float32Array.from(pos)], ['normal', 3, 0, Float32Array.from(nor)], ['aK', 1, 0, Float32Array.from(dark)]], count: pos.length / 3, idx: null });
    const V = flip => es(`uniform mat4 uToStage; varying vec3 vAt, vN; varying float vK; in float aK; void main() { vAt = position; vN = normal; vK = aK; gl_Position = projectionMatrix * viewMatrix * vec4(position * vec3(1.0, ${flip}, 1.0), 1.0); }`), FR = es('uniform vec3 uInner, uWarm, uDay; uniform samplerCube uRoom; varying vec3 vAt, vN; varying float vK; void main() { vec3 n = normalize(vN), v = normalize(vAt - cameraPosition), r = reflect(v, n); if (gl_FragCoord.x < -1.0) discard; vec3 rl = normalize(vec3(-8.2, 5.2, 25.0) - vAt), rh = normalize(rl - v); float rn = max(dot(n, rl), 0.0), f5 = pow(1.0 - max(dot(rl, rh), 0.0), 5.0); vec3 c = vec3(vK) * vec3(0.62, 0.70, 0.80) * (textureLod(uRoom, n, 6.0).rgb * 1.64 + uInner / 2.5 * 1.9 * max(dot(n, normalize(vec3(-0.5, 0.86, -0.3))), 0.0) + uWarm * 0.6 * rn + uInner / 2.5 * vec3(0.72, 0.62, 0.50) / 3.14 * pow(0.5 - 0.5 * n.y, 2.0)) + textureLod(uRoom, r, 3.0).rgb * 1.64 * (0.04 + 0.5 * pow(1.0 - max(-dot(v, n), 0.0), 5.0)) + uWarm * 2.0 * rn * (0.04 + 0.96 * f5) * 2.2 * pow(max(dot(n, rh), 0.0), 26.0); gl_FragColor = vec4(c, 1.0); }', true);
    progs.push(['twin', V('-1.0'), FR], ['jet', V('1.0'), FR]); draws.push([progs.length - 2, meshes.length - 1, 0, 1, 4, 0, 0], [progs.length - 1, meshes.length - 1, 0, 1, 4, 0, 0]);
  }
  meshes.push(geoOf(m.geometry)); const M = m.material; progs.push([m.name, es(M.vertexShader), es(M.fragmentShader, true)]);
  draws.push([progs.length - 1, meshes.length - 1, m.name === 'hall-floor' ? 1 : m.name === 'hall-dust' || m.name === 'hall-beams' ? 2 : 0, M.depthWrite ? 1 : 0, m.isPoints ? 0 : 4, /mirror|dust|beams/.test(m.name) ? 0 : 1, m.isPoints ? 0 : 1]);
}
I(meshes.length); for (const m of meshes) { I(m.at.length, m.count); for (const [k, c, t, a] of m.at) { Str(k); I(c, t, a.byteLength); parts.push(Buffer.from(a.buffer, a.byteOffset, a.byteLength)); } I(m.idx ? m.idx.length : 0); if (m.idx) parts.push(Buffer.from(m.idx.buffer)); }
// (COUNT=1: no picture but what each mesh costs, sums and looks a point of the whole picture, as they are really taken: tools/pixelcost.mjs writes the counting in. The stand-in aircraft hides what it hides and costs nothing)
const COUNT = process.env.COUNT;
if (COUNT) { const all = JSON.parse(execFileSync('node', [root + 'tools/pixelcost.mjs', '--write'], { input: JSON.stringify(progs.map(p => p[2])), encoding: 'utf8', maxBuffer: 1 << 27 }));
  for (const [i, p] of progs.entries()) { const on = p[0] !== 'jet' && p[0] !== 'twin' && (COUNT === '1' || COUNT === p[0]); if (all[i].error && on) console.log(p[0], all[i].error); p[2] = on ? all[i].text : '#version 300 es\nprecision highp float; out vec4 o; void main() { o = vec4(0.0, 0.0, 0.0, 1.0); }'; if (on) console.log(p[0].padEnd(14), 'every branch', Math.round(all[i].most[0]), 'sums', all[i].most[1], 'looks'); } }
I(progs.length); for (const [name, a, b] of progs) { Str(name); Str(a); Str(b); }
I(draws.length); for (const d of draws) I(...d);
const s0 = views[0].sky ?? 'noon', atmo = new Atmosphere({ sunElevationDeg: 1.4, sunAzimuthDeg: 20, mieScale: 1.6, msStrength: 1.5 }); if (SKIES[s0]) atmo.use(s0, SKIES[s0]); (await import('../src/game.js')).game.scenery ??= { sky: s0 }; room.jet = { atmo }; room.day(); const [li, lo] = views[0].lamps ?? [1, 1]; room.lampsAt(li, lo); { const S = await import('../src/hangar-room-sun.js'), t0 = Date.now(), d = S.silhouette(S.piecesOf(model), v => { v.y -= low; }, gear?.length >= 3 ? gear.map(p => [p.x, p.z]) : [], room.sun.aside, room.sun.up); console.log('sun', room.sun.light.map(v => v.toFixed(2)).join(' '), 'up', room.sun.up.toFixed(3), 'its picture', Date.now() - t0, 'ms'); parts[silAt] = Buffer.from(d); if (process.env.SIL) fs.writeFileSync(root + 'shots/sil.pgm', Buffer.concat([Buffer.from('P5 256 128 255\n'), Buffer.from(d)])); }      // (the lamps, and how much of the evening the gate lets in)
 if (views[0].fire) room.fire(...views[0].fire); room.U.uShadeAt.value.set(0, zc, 1 / wide, 1); room.U.uTall.value = H; room.U.uTime.value = 5;
const names = { uLight: 0, uSheet: 1, uGrain: 2, uMarks: 3, uShade: 4, uSil: 5 }, uni = (over = {}) => { const L = []; for (const [k, u] of Object.entries({ ...room.U, ...over })) { const v = u.value; if (k === 'uRoom') continue; if (k in names) L.push([k, 0, [names[k]]]); else if (typeof v === 'number') L.push([k, 1, [v]]); else if (v?.isMatrix4) L.push([k, 16, new THREE.Matrix4().elements]); else if (v?.isVector2) L.push([k, 2, v.toArray()]); else if (v?.isVector3) L.push([k, 3, v.toArray()]); else if (v?.isVector4) L.push([k, 4, v.toArray()]); } L.push(['modelMatrix', 16, new THREE.Matrix4().elements]); return L; };
for (const set of [uni(), [['uLampGlass', 1, [1.2]]]]) { I(set.length); for (const [k, t, v] of set) { Str(k); I(t); Fl([...v, ...Array(16 - v.length).fill(0)]); } }
const S = 256, eye = [0, 1.3, 0]; I(S); Fl(eye); const cam = new THREE.PerspectiveCamera(90, 1, 0.3, 200);
for (const [t, u] of [[[1, 0, 0], [0, -1, 0]], [[-1, 0, 0], [0, -1, 0]], [[0, 1, 0], [0, 0, 1]], [[0, -1, 0], [0, 0, -1]], [[0, 0, 1], [0, -1, 0]], [[0, 0, -1], [0, -1, 0]]]) { cam.up.set(...u); cam.position.set(...eye); cam.lookAt(eye[0] + t[0], eye[1] + t[1], eye[2] + t[2]); cam.updateMatrixWorld(); Fl(cam.projectionMatrix.elements); Fl(cam.matrixWorldInverse.elements); }
I(W, H, views.length); for (const v of views) { const c = new THREE.PerspectiveCamera(v.fov ?? 45, W / H, 0.2, 300); c.position.set(...(v.from ?? [14, 3, -22])); c.lookAt(...(v.at ?? [0, 1.2, 0])); c.updateMatrixWorld(); Fl(c.projectionMatrix.elements); Fl(c.matrixWorldInverse.elements); Fl(c.position.toArray()); }
fs.writeFileSync(root + 'shots/hv.bin', Buffer.concat(parts)); const said = (() => { try { return execFileSync(root + 'shots/hallview', [root + 'shots/hv.bin', root + 'shots/hv.raw'], { encoding: 'utf8' }); } catch (e) { return 'FAILED ' + e.stdout + e.stderr; } })(); if (said) { console.log(said.slice(0, 2500)); process.exit(1); }
if (COUNT) { const a = new Float32Array(fs.readFileSync(root + 'shots/hv.raw').buffer), n = W * H; for (const i of views.keys()) { let c = 0, l = 0, on = 0, top = 0; for (let k = 0; k < n; k++) { const q = (i * n + k) * 4; c += a[q]; l += a[q + 1] + a[q + 2]; if (a[q] > 0) on++; top = Math.max(top, a[q]); } console.log(`view ${i}: ${(c / n).toFixed(0)} sums, ${(l / n).toFixed(2)} looks a point of the whole picture; ${(100 * on / n).toFixed(1)} % of it drawn, there ${(c / on).toFixed(0)} sums and ${(l / on).toFixed(2)} looks, the dearest point ${top}`); } process.exit(0); }
execFileSync('python3', ['-c', `
import numpy as np
from PIL import Image
import sys,json
sys.path.insert(0,'${root}tools'); import gradelab as R
G=json.loads('${JSON.stringify((({ from, ...g }) => ({ ...g, lo: from[0], hi: from[1], finest: 1, meter: 0 }))(GRADES[process.env.GRADE ?? 'hall']))}')
W,H,N,C=${W},${H},${views.length},${cols}
a=np.fromfile('${root}shots/hv.raw',np.float32).reshape(N,H,W,4)[:,::-1,:,:3]
o=Image.new('RGB',(W*C,H*((N+C-1)//C)))
for i in range(N):
  t=(R.render(np.nan_to_num(np.clip(a[i],0,60)).astype(np.float32),G)/255.0)      # (the game's own last pass and its grade for the showroom, done again in numpy: tools/gradelab.py)
  o.paste(Image.fromarray((t*255+0.5).astype(np.uint8)),((i%C)*W,(i//C)*H)); print(i,'middle light',np.round(np.median(a[i].reshape(-1,3),0),3))
o.save('${out}',quality=88)
`], { stdio: ['ignore', 'inherit', 'inherit'] });
