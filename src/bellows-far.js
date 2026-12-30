// What is seen of the Bellows from all over Smokeholm, the whole act long: its scaffolding, its cranes and the bow of its neck over the Hearth's rim, in smoke, with one slow breath a minute that glows in it. Two draws of iron and lattice, two of scaffolding, one of smoke.
// The same meshes are the fight's (src/bellows.js takes them over: `held`), so nothing is there twice. The country fetches it with its other things:
//   import('../bellows-far.js').then(m => m.standBellows(kit))       a generator, in fire.js's things(kit)
//   game.scenery.bellows      { aim: { h, t } or null (where its head points when it is awake, radians: 59), gather: 0 to 1 (it draws in and the fire climbs), climb, flash: 1 to 0 (it has just fired), at: Vector3 (its foot, in the world), more: 0 to 1 (how much of it is out of the smoke: a little more each mission), breath: 0 to 1 now, wake: 0 to 1 (it lifts its neck: 59), hide: true }
// In Node, or before the chip's part is there, `theBellows()` is null and nobody minds.
import * as THREE from 'three';
import { game } from './game.js';
import { BellowsMeshes } from './bellows-look.js';
import { RINGS, SLEEP, HEARTH, FLOOR, ROOT, STEP, makeBones, pose, bend, solid } from './bellows-shape.js';

const smooth9 = t => { t = Math.min(1, Math.max(0, (t - 0.3) / 0.5)); return t * t * (3 - 2 * t); }, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = t => t * t * (3 - 2 * t), PUFFS = 26, wrap = v => 65536 * Math.round(v / 65536);
// one breath out of its sleep, s seconds in a round of sixty: it fills for eleven seconds, holds for three, lets go in five, and waits
export const sigh = s => { const t = ((s % 60) + 60) % 60; return t < 11 ? ease(t / 11) : t < 14 ? 1 : t < 19 ? 1 - ease((t - 14) / 5) : 0; };

// The smoke it stands in: soft cards that drift round it and rise, lit by its fire from inside; `pull`: all of it leans toward the mouth and is drawn into it. One draw
const SMOKE_V = `attribute vec4 aAt, aHow; uniform vec4 uMouth, uSmoke; uniform vec3 uFoot; uniform float uClock; varying vec2 vQ; varying vec4 vS; varying vec3 vP;
  void main() { float life = fract(aAt.w + uClock * aHow.y), a = aAt.x + uClock * aHow.z + 0.6 * life, r = aAt.y * (0.82 + 0.5 * life); vec3 p = uFoot + vec3(sin(a) * r, aAt.z + 250.0 * life, cos(a) * r) + vec3(90.0, 0.0, -34.0) * life * (0.6 + aHow.x); float size = (120.0 + 130.0 * aHow.x) * (0.62 + 0.75 * life) * uSmoke.y;
    float k = clamp(uSmoke.x, 0.0, 1.0); k = k * (0.35 + 0.65 * aHow.w); vec3 to = uMouth.xyz - p; float d = length(to); p += to * k * 0.72; size *= 1.0 - 0.62 * k;
    vec3 eye = cameraPosition - p; float far = length(eye); float near = smoothstep(size * 1.1, size * 2.6, far); vec3 f = eye / far, x = normalize(cross(vec3(0.0, 1.0, 0.0), f)), y = cross(f, x); vec2 q = position.xy; float ca = cos(aHow.w * 6.3 + life * 0.5), sa = sin(aHow.w * 6.3 + life * 0.5); q = vec2(q.x * ca - q.y * sa, q.x * sa + q.y * ca);
    if (k > 0.05) { vec3 v = normalize(to); vec2 s = vec2(dot(v, x), dot(v, y)); q += s * dot(q, s) * k * 1.7; }
    vP = p + (x * q.x + y * q.y) * size; vQ = position.xy; vS = vec4(sin(life * 3.1416) * near * uSmoke.z, aHow.w, clamp(1.0 - length(p - uFoot - vec3(0.0, 380.0, 0.0)) / 620.0, 0.0, 1.0), k); if (vS.x < 0.004) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`;
const SMOKE_F = `uniform sampler2D uGrit; uniform vec4 uSmoke, uFireOf; uniform vec3 uHaze; uniform float uClock; varying vec2 vQ; varying vec4 vS; varying vec3 vP;
  void main() { float r = length(vQ); if (r > 1.0) discard; vec2 u = vQ * 0.23 + vS.y * 7.3 + vec2(uClock * 0.006, -uClock * 0.011); vec4 n = texture2D(uGrit, u), m = texture2D(uGrit, u * 2.7 + 0.3); float body = n.r * 0.62 + m.g * 0.38, a = smoothstep(0.20, 0.66, body + 0.42 * (1.0 - r) - 0.16) * (1.0 - smoothstep(0.55, 1.0, r)) * vS.x * 0.52; if (a < 0.004) discard;
    float in9 = vS.z * (0.35 + 0.65 * smoothstep(0.7, 0.35, body)); vec3 c = uHaze * (0.42 + 0.62 * body) + vec3(0.018, 0.013, 0.011) + vec3(1.0, 0.27, 0.05) * in9 * uFireOf.x + vec3(1.0, 0.34, 0.07) * vS.w * uFireOf.y * body; gl_FragColor = vec4(c, a); }`;
export class Smoke {
  constructor(far) {
    const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(Float32Array.of(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0), 3)); g.setIndex(new THREE.BufferAttribute(Uint16Array.of(0, 1, 2, 0, 2, 3), 1)); const A = new Float32Array(PUFFS * 4), H = new Float32Array(PUFFS * 4); let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; r(); r();
    for (let i = 0; i < PUFFS; i++) { A.set([i / PUFFS * 6.2832 * 3 + r(), 250 + 330 * r(), 210 + 470 * r(), r()], i * 4); H.set([r(), 0.018 + 0.014 * r(), 0.010 + 0.012 * r(), r()], i * 4); } g.setAttribute('aAt', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('aHow', new THREE.InstancedBufferAttribute(H, 4)); g.instanceCount = PUFFS;
    // smoke: [drawn to the mouth, how large its puffs, how thick, -]; fire: [how bright from inside, how bright what is drawn in]
    const v = (...a) => ({ value: new THREE.Vector4(...a) }), U = this.u = { uMouth: v(0, 700, 0, 0), uSmoke: v(0, 1, 1, 0), uFireOf: v(0.05, 0, 0, 0), uFoot: { value: new THREE.Vector3() }, uClock: { value: 0 }, uGrit: far.uGrit, uHaze: far.uHaze };
    const m = this.mesh = new THREE.Mesh(g, this.mat = new THREE.ShaderMaterial({ name: 'bellows-smoke', uniforms: U, vertexShader: SMOKE_V, fragmentShader: SMOKE_F, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = 7; m.visible = false; m.name = 'bellows-smoke';
  }
  gone() { this.mesh.parent?.remove(this.mesh); this.g.dispose(); this.mat.dispose(); }
}

let one = null;
export const theBellows = () => one;
// its meshes, made once while the country is up: the far shape first; the fight asks for the rest (`L.ahead()`)
export function wantBellows() {
  if (one || !globalThis.document || !game.jet?.far || !game.jet.scene) return one; const far = game.jet.far; far.uGrit ??= { value: game.world?.noise ?? null };
  const L = new BellowsMeshes(far), S = new Smoke(far); one = { L, S, held: null, at: new THREE.Vector3(), t: 0 }; game.jet.scene.add(...L.all, S.mesh); return one;
}
export function dropBellows() { if (!one || one.held) return; one.give?.(); one.L.gone(); one.S.gone(); one = null; }

const st = { h: new Array(RINGS).fill(0), tilt: new Array(RINGS).fill(0), jaw: 0, t: 0, beat: 0, look: null, crane: null, aim: null, gone: null }, P = Array.from({ length: RINGS + 1 }, () => new THREE.Vector3());
// its foot in the copy of the world the eye is in
export function footAt(eye, out) { const x = 32768 + HEARTH[0], z = 32768 + HEARTH[1]; return out.set(x + wrap(eye.x - x), FLOOR, z + wrap(eye.z - z)); }
export function* standBellows(kit) {
  const O = kit.scenery.bellows = { at: new THREE.Vector3(32768 + HEARTH[0], FLOOR, 32768 + HEARTH[1]), more: 0.3, breath: 0, wake: 0, hide: false, mouth: new THREE.Vector3(), aim: null, gather: 0, climb: 0, flash: 0 }; if (!globalThis.document) return; const W = wantBellows(); if (!W) return; yield; yield* W.L.farAhead();
  kit.each((camera, time, dt) => {
    const V = one; if (!V) return; { const t = game.combat?.now ?? 0, d9 = t - (V.now0 ?? t); V.now0 = t; if (d9 > 0 && d9 < 4) dt = Math.max(dt || 0, d9); } V.t += dt || 0; const cam = camera?.position; if (cam) footAt(cam, O.at); if (V.held) return; const L = V.L, S = V.S; if (O.hide || !cam || !L.farBuilt) { L.hide(); S.mesh.visible = false; return; }
    const g = clamp(O.gather || 0), b = O.breath = Math.max(sigh(V.t), ease(clamp(g * 1.6))), d = cam.distanceTo(O.at), w = O.wakeNow = (O.wakeNow ?? O.wake) + clamp(O.wake - (O.wakeNow ?? O.wake), -dt * 0.35, dt * 0.17), up = ease(clamp(w)), A = O.aim, kick = (O.flash || 0) * 0.10; for (let i = 0; i < RINGS; i++) { const s = SLEEP.tilt(i), T = A ? bend(i, A.t, 0.35 + 0.65 * smooth9(g)) : s * 0.12; st.h[i] = A ? SLEEP.h + Math.atan2(Math.sin(A.h - SLEEP.h), Math.cos(A.h - SLEEP.h)) * up : SLEEP.h; st.tilt[i] = s + (T - s) * up + 0.012 * Math.sin(V.t * 0.4 + i * 0.5) - kick * Math.sin(i * 0.5); } st.jaw = up * (0.05 + 0.55 * g); st.t = V.t; pose(L.bones, P, st); O.mouth.copy(P[RINGS]).add(O.at);
    for (const q of L.lung.value) q.set(0.10 + 0.62 * b, 0.12 + 0.75 * b, -1, 0); { const u = clamp((g - 0.45) / 0.55), f = O.flash || 0; L.glow.value.set(f > 0 ? 1 : u, f > 0 ? f * 1.2 : u > 0 ? 0.35 + 0.8 * u : 0, 0.20 + 0.35 * b, V.t % 1000); } L.heat.value.set(0.45 + 0.5 * b, 0.35, 0.2, 1); L.fall.value.x = -1; L.fall.value.z = kit.scenery.sky === 'ashglow' ? 0.32 : 1; L.floor.value.w = 1; L.lights.value = 1; L.thin.value = 0.62;
    // (it is iron, asleep as well: whoever flies into it has flown into it)
    { const C = game.combat, p = C?.player; if (p && !p.dead && !(p.invuln > 0) && d < 1500 && game.started && !game.replay?.on && solid(p.pos.x - O.at.x, p.pos.y - O.at.y, p.pos.z - O.at.z, 1, P, st)) { C.emit?.('crash', Math.round(p.speed || 200), 'ship'); C._hurt?.(100, 'crash'); } }
    { const H = kit.scenery.heard; if (H) H.bellows = clamp(1.15 - d / 3000) * (0.18 + 0.5 * b * clamp(w * 2 + 0.3) + 0.4 * (O.gather || 0)); }
    if (!L.seen(camera, O.at, 760)) { L.hide(); S.mesh.visible = false; return; } L.draw(O.at, 0, d < 2900 && L.near, d < 15000); S.mesh.visible = d < 26000; S.g.instanceCount = d > 9000 ? 13 : PUFFS; const u = S.u; u.uClock.value = V.t % 4000; u.uFoot.value.copy(O.at); if (w > 0.3) u.uMouth.value.set(O.mouth.x, O.mouth.y, O.mouth.z, 0); else u.uMouth.value.set(O.at.x, O.at.y + 520, O.at.z, 0); u.uSmoke.value.set(Math.max(0.16 * b, 0.8 * g, 0.5 * clamp(O.pull || 0)), 1.35 - 0.25 * clamp(O.more), 1.15 - 0.45 * clamp(O.more), 0); u.uFireOf.value.set(0.10 + 0.42 * b + 0.5 * (O.flash || 0), 0.4 * g, 0, 0);
  });
  kit.later(() => { if (one?.held) one.held.clear?.(); if (one) one.held = null; dropBellows(); });
}
void ROOT; void STEP; void makeBones;
export { standBellows as build };          // (as fire.js asks its parts)
