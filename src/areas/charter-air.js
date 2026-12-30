// The air of the Charterlands (SKIES, round 45): the wind's clock, the leaves that run past him low down, the shafts of light that stand under a hole in the cloud, the Fences' bursts and what is heard and seen of them, the tornado.
// The country calls build(kit) as it builds its things.   docs/CHARTER-SKY.md
//   game.scenery.leaves = { k, high }     how thick they fly (null: by itself: over the forest, low down); how high over the ground they still reach
//   game.scenery.beams                    the shafts: .k (null: the sky's own)
//   game.scenery.wind                     WIND (src/wind.js)
import { game, on } from '../game.js';
import { SKY } from './charter-sky.js';
import { WIND } from '../wind.js';
import { SOFT_PARS, softMesh } from './charter-soft.js';
import { BurstLook } from '../fence-look.js';

const MID = 32768, near = d => d - 65536 * Math.round(d / 65536), clamp = (x, a, b) => (x < a ? a : x > b ? b : x), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ---- shafts of light: bands that stand in the air between a hole in the cloud and the ground, turned to the eye, brighter toward the sun, gone when one is in them
const N = 17;
export const BEAM_VERT = SOFT_PARS + /* glsl */`
attribute vec4 aOne; uniform vec4 uTop, uFoot; uniform float uWide; varying vec2 vUv; varying vec3 vCol; varying float vSeed;      // aOne: where among them (-1 to 1), two dice, how wide
void main() {
  float s = position.y; vUv = position.xy; vSeed = aOne.y; vec3 top = uTop.xyz + vec3((aOne.y - 0.5) * uWide * 0.30, (aOne.z - 0.5) * 700.0, aOne.x * uWide * 0.40), foot = uFoot.xyz + vec3((aOne.y - 0.5) * uWide * 0.35, 0.0, aOne.x * uWide * 0.55), at = mix(foot, top, s), from = fromEye(at); float far = length(from);
  vec3 axis = normalize(top - foot), side = normalize(cross(axis, normalize(from))); float w = uWide * aOne.w * mix(0.085, 0.060, s); from += side * position.x * w;
  float toSun = max(dot(normalize(from), uSunDir), 0.0); vCol = uSunLow * (0.35 + 0.9 * toSun * toSun) * uTop.w * smoothstep(1200.0, 5200.0, far) * exp(-far * 1.6e-5) * (0.45 + 0.55 * aOne.z);
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * from, 1.0); gl_Position.z = min(gl_Position.z, gl_Position.w * 0.9999995);
}`;
export const BEAM_FRAG = /* glsl */`
precision highp float; uniform sampler2D uNoise; uniform float uTime; uniform vec4 uFoot; varying vec2 vUv; varying vec3 vCol; varying float vSeed;
void main() { float v = 1.0 - vUv.x * vUv.x, n = texture2D(uNoise, vec2(vUv.x * 0.09 + vSeed * 3.0 + uTime * 0.0016, vSeed)).r, d = texture2D(uNoise, vec2(vSeed * 5.0, vUv.y * 0.30 - uTime * 0.004)).g; float a = v * v * smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.45, vUv.y) * smoothstep(0.30, 0.72, n) * (0.6 + 0.8 * d) * uFoot.w; gl_FragColor = vec4(vCol * a, 0.0); }`;

// ---- leaves: 260 of them in a box round the eye that goes along with it; each tumbles down the wind, and is drawn out along the way he flies
const LEAVES = 260, BOX = 84;
export const LEAF_VERT = SOFT_PARS + /* glsl */`
attribute vec4 aLeaf; attribute float aHue; uniform vec4 uLeaf; uniform vec3 uRun; uniform float uFine; varying vec2 vUv; varying vec3 vCol; varying float vPlank;      // aLeaf: its place in the box, its dice; uLeaf: how thick they fly, 0 to 1, the shutter's time, the box
void main() {
  vUv = position.xy; vPlank = 0.0; vCol = vec3(0.0); gl_Position = vec4(2.0, 2.0, 2.0, 1.0); if (aLeaf.w > uLeaf.x) return;
  float t = uWind.w, b = uLeaf.z; vec3 run = vec3(uWind.x, 0.0, uWind.y) * (1.1 + aLeaf.w * 1.1) + vec3(0.0, -0.9 - 0.8 * aHue, 0.0);
  vec3 at = aLeaf.xyz * b + run * t + vec3(sin(t * 1.9 + aLeaf.w * 40.0), 1.3 * sin(t * 2.6 + aHue * 30.0), cos(t * 1.6 + aLeaf.w * 70.0)) * 1.2, from = mod(at - vec3(uEye.x, cameraPosition.y, uEye.z) + 0.5 * b, b) - 0.5 * b; float far = length(from); if (far < 2.0) return;
  float turn = t * (3.0 + 5.0 * aLeaf.w) + aHue * 20.0, size = uFine * (0.13 + 0.12 * aHue) * mix(1.0, aLeaf.w > 0.52 ? 2.6 : 0.34 + 0.5 * aHue, uLeaf.w); vec3 v = mat3(viewMatrix) * from, along = mat3(viewMatrix) * (uRun - run) * uLeaf.y * (1.0 - 0.6 * uLeaf.w); vec2 way = along.xy - v.xy * along.z / min(v.z, -1.0); float pull = min(length(way), 5.0); vec2 u = pull > 0.02 ? way / max(length(way), 1e-3) : vec2(cos(turn), sin(turn)); vec2 w = vec2(-u.y, u.x);
  float plank = uLeaf.w * step(0.52, aLeaf.w); if (plank > 0.5) { if (far < 26.0) return; pull = min(pull, 0.4); u = vec2(cos(turn * 0.6), sin(turn * 0.6)); w = vec2(-u.y, u.x); }          // (every other one a stalk, a leaf; a few of them a board, turning, never close by)
  v.xy += u * position.x * (size + (0.5 - 0.3 * uLeaf.w) * pull) + w * position.y * size * (plank > 0.5 ? 0.16 : mix(1.0, 0.4, uLeaf.w) * (0.35 + 0.65 * abs(sin(turn)))); vPlank = plank;
  vec3 hue = mix(mix(vec3(0.62, 0.30, 0.05), vec3(0.44, 0.10, 0.03), smoothstep(0.35, 0.6, aHue)), vec3(0.70, 0.50, 0.12), smoothstep(0.72, 0.9, aHue)); hue = mix(hue, mix(vec3(0.20, 0.13, 0.055), vec3(0.34, 0.24, 0.085), aHue), uLeaf.w); vCol = hue * (sunWhite() * 0.30 + skyWhite() * 0.22) * (0.6 + 0.6 * abs(cos(turn)));
  float thin = min(1.0, size / (size + 0.4 * pull)) ; vCol *= uFine; vUv.x *= 1.0; if (v.z > -1.5) return; gl_Position = projectionMatrix * vec4(v, 1.0);
}`;
export const LEAF_FRAG = 'precision highp float; varying vec2 vUv; varying vec3 vCol; varying float vPlank; void main() { if (vPlank > 0.5) { gl_FragColor = vec4(vCol, 1.0); return; } float r = vUv.x * vUv.x + vUv.y * vUv.y * (1.0 + 1.2 * abs(vUv.x)); if (r > 1.0) discard; float a = smoothstep(1.0, 0.6, r); gl_FragColor = vec4(vCol * a, a * 0.92); }';
// ---- the harvest moon: a card at the end of the world with the old gray seas on it, redder at its foot, a little flattened, a soft glow about it
export const MOON_VERT = SOFT_PARS + /* glsl */`
uniform vec4 uMoon; varying vec2 vUv; varying vec3 vAir;
void main() { vUv = position.xy * 2.6; float far = 60000.0; vec4 mv = vec4(mat3(viewMatrix) * (uSunDir * far), 1.0); mv.xy += (mat3(viewMatrix) * vec3(0.0, 1.0, 0.0)).xy * vUv.y * far * uMoon.x * 0.95 + (mat3(viewMatrix) * normalize(cross(uSunDir, vec3(0.0, 1.0, 0.0)))).xy * vUv.x * far * uMoon.x; vec3 low = normalize(uSunDir - vec3(0.0, uMoon.x * 0.8, 0.0)); vAir = skyLow(low.xz, max(low.y, 0.004)); gl_Position = projectionMatrix * mv; gl_Position.z = gl_Position.w * 0.9999990; }`;
export const MOON_FRAG = /* glsl */`
precision highp float; uniform sampler2D uNoise; uniform vec4 uMoon; varying vec2 vUv; varying vec3 vAir;
float sea(vec2 q, float x, float y, float a, float b) { vec2 d = (q - vec2(x, y)) / vec2(a, b); return smoothstep(1.25, 0.55, length(d)); }
void main() {
  float r = length(vUv); if (r > 2.6) discard; float disc = smoothstep(1.0, 0.988, r), z = sqrt(max(0.0, 1.0 - r * r)); vec2 q = vUv + 0.10 * (vec2(texture2D(uNoise, vUv * 0.21).r, texture2D(uNoise, vUv * 0.21 + 0.5).g) - 0.5);
  // (the seas where everybody knows them: rain, serenity, tranquility, crises, storms, clouds)
  float seas = max(max(max(sea(q, -0.30, 0.48, 0.30, 0.25), sea(q, 0.18, 0.40, 0.19, 0.18)), max(sea(q, 0.36, 0.12, 0.23, 0.19), sea(q, 0.70, 0.27, 0.09, 0.12))), max(max(sea(q, -0.60, 0.12, 0.24, 0.42), sea(q, -0.22, -0.38, 0.22, 0.16)), max(sea(q, 0.58, -0.08, 0.13, 0.20), sea(q, -0.10, 0.20, 0.28, 0.10))));
  float c = texture2D(uNoise, vUv * 0.55 + 0.4).b, b = texture2D(uNoise, vUv * 0.17 + 0.1).g; seas = clamp(seas * (0.75 + 0.6 * b), 0.0, 1.0); float ray = smoothstep(0.30, 0.0, length(vUv - vec2(-0.08, -0.68))) + 0.5 * smoothstep(0.14, 0.0, length(vUv - vec2(-0.34, 0.10)));
  float shade = (1.0 - 0.24 * seas) * (0.93 + 0.22 * (c - 0.5) + 0.10 * ray) * (0.78 + 0.26 * z), foot = smoothstep(-0.95, 0.70, vUv.y); vec3 hue = mix(vec3(1.0, 0.40, 0.13), vec3(1.0, 0.76, 0.44), foot);
  float glow = 0.20 * exp(-max(r - 1.0, 0.0) * 3.2) * smoothstep(2.6, 1.4, r); gl_FragColor = vec4((hue * shade * uMoon.y * mix(0.66, 1.0, foot) + vAir * 0.25) * disc + vec3(1.0, 0.62, 0.30) * glow * uMoon.y * (1.0 - disc), disc); }`;
// ---- light going off far behind the clouds: a soft patch low in the sky, for a tenth of a second, somewhere else each time (80, now and then)
export const FAR_VERT = SOFT_PARS + 'uniform vec4 uFar; varying vec2 vUv; void main() { vUv = position.xy; float far = 60000.0; vec3 dir = vec3(sin(uFar.x), 0.13, -cos(uFar.x)); vec4 mv = vec4(mat3(viewMatrix) * (dir * far), 1.0); mv.xy += position.xy * vec2(far * 0.55, far * 0.17); gl_Position = projectionMatrix * mv; gl_Position.z = gl_Position.w * 0.9999990; }';
export const FAR_FRAG = 'precision highp float; uniform sampler2D uNoise; uniform vec4 uFar; varying vec2 vUv; void main() { float r = length(vUv); if (r > 1.0) discard; float n = texture2D(uNoise, vUv * 0.22 + uFar.z).r, m = texture2D(uNoise, vUv * 0.7 + uFar.z * 3.0).g, a = smoothstep(1.0, 0.0, r) * smoothstep(0.34, 0.72, 0.65 * n + 0.35 * m) * uFar.y; gl_FragColor = vec4(vec3(0.72, 0.80, 1.0) * a, 0.0); }';
export const SHADERS = [['light far off', FAR_VERT, FAR_FRAG], ['the harvest moon', MOON_VERT, MOON_FRAG], ['beams', BEAM_VERT, BEAM_FRAG], ['leaves', LEAF_VERT, LEAF_FRAG]];

// ---- He flies round it with the picture turned toward it: the chase camera goes round his jet to the side the funnel is on (as far as it takes to have it in the picture, seventy degrees at the most), and stands upright, whatever his bank
// is: so he sees what he's flying round, and who it takes. Only the picture; from the seat, in a film, with his own look: not at all. Asked right after the camera is set ('camera', main.js).
function gazer(T, W1) {
  const q0 = new T.Quaternion(), M = new T.Matrix4(), at = new T.Vector3(), to = new T.Vector3(), up = new T.Vector3(), UP = new T.Vector3(0, 1, 0), p1 = new T.Vector3(); let g = 0, gv = 0, k = 0; const turn = a => Math.atan2(Math.sin(a), Math.cos(a));
  return (camera, dt) => {
    const f = game.flight, P = game.combat?.player, rig = game.rig; let N = null; for (const n of W1.list) if (n.touch && n.k > 0.3 && (!N || n.d < N.d)) N = n; const y0 = f.pos.y - (N?.ground() ?? 0), on = N && game.started && !P?.dead && rig?.mode === 'chase' && !(rig.lookIn > 0.02) && !game.takeoff?.on && !game.boss?.film && N.d < 2100 && y0 < 1500 && (f.forward?.y ?? 0) < 0.8 && (f.forward?.y ?? 0) > -0.7; let want = 0;
    if (on) { const a = N.at(Math.min(900, Math.max(80, y0)), {}), dx = near(a.x + MID - f.pos.x), dz = near(a.z + MID - f.pos.z), rel = turn(Math.atan2(-dx, -dz) - Math.atan2(-(f.path ?? f.forward).x, -(f.path ?? f.forward).z)), m = Math.abs(rel); if (m > 0.35 && m < 2.5) want = Math.sign(rel) * clamp(m - (camera.aspect < 1 ? 0.10 : 0.32), 0, camera.aspect < 1 ? 1.5 : 1.30) * smooth(2100, 1500, N.d); }
    gv += clamp((want - g) * 2.4 - gv, -4 * dt, 4 * dt); g += clamp(gv, -1.4, 1.4) * dt; k += clamp((on && Math.abs(want) > 0.05 ? 1 : 0) - k, -dt * 0.8, dt * 0.8); if (k < 0.004) { if (!on) g = gv = 0; return; }
    const e = smooth(0, 1, k), h = Math.atan2(-(f.path ?? f.forward).x, -(f.path ?? f.forward).z) + g, pitch = clamp(Math.asin(clamp(f.forward.y, -1, 1)) * 0.55, -0.4, 0.4), d = Math.max(20, camera.position.distanceTo(f.pos)); to.set(-Math.sin(h) * Math.cos(pitch), Math.sin(pitch), -Math.cos(h) * Math.cos(pitch)); p1.copy(f.pos).addScaledVector(to, -(camera.aspect < 1 ? 2.3 : 1.55) * d); p1.y += (camera.aspect < 1 ? 0.55 : 0.36) * d; { const side = clamp(g / 0.8, -1, 1) * (camera.aspect < 1 ? -0.10 : 0.42) * d; p1.x += Math.cos(h) * side; p1.z -= Math.sin(h) * side; }          // (further off, and aside: the funnel on the one side, his jet a little on the same side of the middle)
    up.set(0, 1, 0).applyQuaternion(camera.quaternion).lerp(UP, 0.86).normalize(); camera.position.lerp(p1, e); at.copy(p1).addScaledVector(to, 60); M.lookAt(p1, at, up); q0.setFromRotationMatrix(M); camera.quaternion.slerp(q0, e); camera.updateMatrixWorld();
  };
}
export function* build(kit) {
  if (!kit.land.u) return; const T = kit.THREE, u = kit.land.u, S = kit.scenery, own = t => { kit.later(() => t.dispose()); return t; }, hang = q => { own(q.geo); own(q.mesh.material); kit.group.add(q.mesh); return q; };
  WIND.uWind.value = Object.assign(new T.Vector4(), { x: WIND.x, y: WIND.z, z: WIND.gust, w: WIND.t }); S.wind = WIND;
  const bu = { ...u, uWind: WIND.uWind, uTop: { value: new T.Vector4() }, uFoot: { value: new T.Vector4() }, uWide: { value: 5000 } }, one = new Float32Array(N * 4); let s = 77; const die = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < N; i++) one.set([-1 + 2 * (i + 0.2 + 0.6 * die()) / N, die(), die(), 0.55 + 0.9 * die()], i * 4);
  const beams = hang(softMesh({ T, u: bu, name: 'beams', vert: BEAM_VERT, frag: BEAM_FRAG, count: N, attrs: { aOne: [one, 4] }, order: 5, add: true, corners: { pos: Float32Array.of(-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0), idx: Uint16Array.of(0, 1, 2, 0, 2, 3) } })); yield;
  const mu = { ...u, uWind: WIND.uWind, uMoon: { value: new T.Vector4(0.05, 1.15, 0, 0) } }, moon = hang(softMesh({ T, u: mu, name: 'the harvest moon', vert: MOON_VERT, frag: MOON_FRAG, count: 1, order: -20 }));
  const fu = { ...u, uWind: WIND.uWind, uFar: { value: new T.Vector4() } }, farLight = hang(softMesh({ T, u: fu, name: 'light far off', vert: FAR_VERT, frag: FAR_FRAG, count: 1, order: 4, add: true })); let farT = 3, farK = 0;
  const lu = { ...u, uWind: WIND.uWind, uLeaf: { value: new T.Vector4(0, 0.016, BOX, 0) }, uRun: { value: new T.Vector3() }, uFine: { value: 1 } }, leaf = new Float32Array(LEAVES * 4), hue = new Float32Array(LEAVES); for (let i = 0; i < LEAVES; i++) { leaf.set([die(), die(), die(), (i + 0.5) / LEAVES], i * 4); hue[i] = die(); }
  const leaves = hang(softMesh({ T, u: lu, name: 'leaves', vert: LEAF_VERT, frag: LEAF_FRAG, count: LEAVES, attrs: { aLeaf: [leaf, 4], aHue: [hue, 1] }, order: 9 })); yield;
  const flak = new BurstLook({ T, land: kit.land, group: kit.group, own, wind: WIND.uWind }); S.beams = { k: null, now: 0 }; S.leaves = { k: null, high: 130, now: 0 }; yield;
  // the tornado (src/tornado.js): whoever makes one puts it into game.scenery.twister.list; the cloud it hangs from: .storm = { x, z, k, y } (metres from the middle). Its picture is fetched with the first
  const W1 = S.twister = { list: [], storm: null, barn: null, flash: null }; let twist = null, askedT = false; kit.later(on('camera', gazer(T, W1)) ?? (() => {})); kit.later(on('end', () => { W1.list.length = 0; W1.storm = W1.barn = null; }) ?? (() => {}));
  // the small clouds of 73 run with the wind, and turn with it (world.js asks `blows` where they are)
  { const W9 = game.world, b = { x: 0, z: 0, t: -1 }; if (W9) { const f = (o, time) => { if ((kit.lend.sky?.() ?? game.scenery?.sky) !== 'breezy') { b.t = -1; return null; } if (b.t < 0) { b.x = time * 70 * 0.92; b.z = time * 70 * 0.39; } else { const d = Math.max(0, Math.min(0.2, time - b.t)); b.x += WIND.x * 7.5 * d; b.z += WIND.z * 7.5 * d; } b.t = time; o.x = b.x % 65536; o.z = b.z % 65536; o.u = -o.x * 12 / 65536; o.v = -o.z * 12 / 65536; return o; }; W9.blows = f; kit.later(() => { if (W9.blows === f) W9.blows = null; }); } }
  const booms = []; let F0 = null, roar = 0, skyWas = null; const hear = (b, d) => { if (d < 5200) { roar = Math.min(1, roar + 0.10 * (1 - d / 5200)); if (d < 420 || (d < 1500 && Math.random() < 0.35)) booms.push({ at: b.at + Math.min(3, d / 640), x: b.x, y: b.y, z: b.z, d }); } };
  // (the towers and the guns: LAND's list may call them as well; they stand there once)
  { let f = null; yield import('./charter-fences.js').then(m => { f = m; }, e => console.warn('The Fences did not come:', e.message)); if (f) yield* f.build(kit); }
  import('../fence-show.js').catch(e => console.warn('The Fences\' display did not come:', e.message));
  kit.later(on('end', () => { booms.length = 0; roar = 0; S.leaves.k = S.beams.k = null; }) ?? (() => {}));
  kit.each((camera, time, dt) => {
    const name = kit.lend.sky?.() ?? game.scenery?.sky, sky = SKY[name], C = game.combat, F = C?.fence ?? null, c = camera.position; const fresh = name !== skyWas; if (fresh) { skyWas = name; WIND.at(name); } if (!game.paused) WIND.update(dt); if (WIND.uWind.value.set) WIND.uWind.value.set(WIND.x, WIND.z, WIND.gust, WIND.t);
    // the shafts
    const B = sky?.beams, bk = S.beams.k ?? (B ? B.k : 0), was = S.beams.now; S.beams.now += clamp(bk - was, -dt / 5, dt / 5); if (fresh) S.beams.now = bk; const b1 = B ?? S.beams.at; if (S.beams.now > 0.01 && b1) { S.beams.at = b1; beams.mesh.visible = true; bu.uFoot.value.set(b1.x, 20, b1.z, 1); bu.uTop.value.set(b1.x + b1.lean[0], b1.top, b1.z + b1.lean[1], 0.075 * S.beams.now); bu.uWide.value = b1.wide; } else beams.mesh.visible = false;
    if (name === 'laststorm' || farK > 0.01) { if ((farT -= dt) <= 0) { const again = Math.random() < 0.5; farT = again ? 0.10 + 0.12 * Math.random() : 2.5 + 6 * Math.random(); farK = 0.5 + 0.7 * Math.random(); if (!again) { fu.uFar.value.x = Math.PI * (0.15 + 1.1 * Math.random()); fu.uFar.value.z = Math.random(); if (Math.random() < 0.6) game.sound?.play?.('thunderFar', { gain: 0.22 + 0.25 * Math.random() }); } } farK *= Math.exp(-dt * 8); fu.uFar.value.y = farK * 1.5; } farLight.mesh.visible = farK > 0.02;
    moon.mesh.visible = !!sky?.moon; if (sky?.moon) mu.uMoon.value.x = sky.moon * 0.00873;
    // the leaves
    const x = near(c.x - MID), z = near(c.z - MID), h = c.y - Math.max(0, kit.heightAt(x, z)), wood = smooth(-8200, -10500, x), L = S.leaves, want = (L.k ?? (0.22 + 0.70 * wood) * (name === 'firstfrost' ? 0.15 : name === 'breezy' || name === 'greensky' ? 1.3 : name === 'laststorm' ? 0.35 : 1) * (game.boss?.film ? 0 : 1)) * smooth(L.high, L.high * 0.35, h); L.now += (want - L.now) * Math.min(1, 3 * dt);
    lu.uFine.value = name === 'laststorm' ? 0.4 : 1; leaves.mesh.visible = L.now > 0.01; if (leaves.mesh.visible) { lu.uLeaf.value.x = Math.min(1, L.now); const f = game.flight, v = game.started && !game.takeoff?.on ? f?.speed ?? 0 : 0; lu.uRun.value.set((f?.path?.x ?? f?.forward?.x ?? 0) * v, (f?.path?.y ?? 0) * v, (f?.path?.z ?? f?.forward?.z ?? 0) * v); }
    // the tornado
    if (!askedT && (W1.list.length || W1.storm || W1.barn)) { askedT = true; import('../tornado-look.js').then(m => { if (kit.land.u) { twist = new m.TornadoLook({ T, land: kit.land, group: kit.group, own, wind: WIND.uWind }); twist.flash = k => { if (k > 0.8) game.sound?.play?.('thunderFar', { gain: 0.35 * k }); }; } }).catch(e => console.warn('The tornado did not come:', e)); }
    twist?.see(W1.list, W1.storm, camera, dt, W1.barn);
    // (hay and straw instead of leaves in its wind)
    { let wild = 0; for (const N of W1.list) wild = Math.max(wild, N.near ?? 0); lu.uLeaf.value.w += (wild - lu.uLeaf.value.w) * Math.min(1, 2 * dt); if (wild > 0.02) { L.now = Math.max(L.now, Math.min(0.62, wild * 0.9)); leaves.mesh.visible = true; lu.uLeaf.value.x = Math.min(1, L.now); } }
    // the Fences
    flak.see(F); if (F !== F0) { F0 = F; booms.length = 0; } if (F && F.ear !== hear) F.ear = hear;
    for (let i = booms.length - 1; i >= 0; i--) if (F && F.t >= booms[i].at) { const b = booms[i]; booms.splice(i, 1); game.sound?.play?.(b.d < 420 ? 'flakNear' : 'flakOff', { pos: b, gain: b.d < 420 ? 0.55 + 0.45 * (1 - b.d / 420) : 0.35 * (1 - b.d / 1700), ref: 700 }); }
    roar = Math.max(0, roar - 0.22 * dt); const H = game.scenery?.heard; if (H) { H.flakFar = F ? roar : 0; H.autumn = smooth(260, 40, h) * 0.8; let near1 = 0; for (const N of W1.list) near1 = Math.max(near1, N.k * smooth(5200, 250, Math.hypot(N.x - x, N.z - z))); H.tornado = near1; }
  });
  yield;
}
