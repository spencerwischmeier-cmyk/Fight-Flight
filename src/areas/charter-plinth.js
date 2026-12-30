// The Plinth in the middle of Signet, the whole act long (src/areas/charter.js asks for it with its other things): a bastion 1,500 m square with a palace on its back, seen from everywhere. It is the Countinghouse, sitting (src/count-shape.js). The same meshes are the fight's (src/count.js takes them
// over: `held`), so nothing is there twice. Two draws from anywhere, one from afar.
//   game.scenery.plinth    { at: Vector3 (its middle on the ground, in the world), show: true, lit: 0 to 1 or null (by the sky: how many of its windows), read: 0 to 1 (its windows go out from left to right like a line being read, and come on again behind it: 0 none, 1 it is through),
//                            tick: 0 to 1 (how loud it ticks, near it), steam: 0 to 1 (out of its joints in the cold), aim: null or a Vector3 its guns look at }
// For whoever looks: its joints are too straight to be joints. In 78 it ticks; in 79, for a moment, its windows go out from left to right. It looks at where he is, very slowly, with its guns.
// It is hit where it is seen: boxes of its own in charter-solid.js under the name 'the Plinth'. In Node, or before the chip's part is there, `theCount()` is null and nobody minds.
import * as THREE from 'three';
import { game } from '../game.js';
import { CountMeshes, Flock, Wave, Tape, Porch } from '../count-look.js';
import { HALF, TOP, PALACE, SPIRES, TOWERS, HIPS, pose } from '../count-shape.js';
import { stands, on as standing } from './charter-solid.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), wrap = v => 65536 * Math.round(v / 65536), MID = 32768;
export const HOME = [9000, -2000], BASE = 17, HEADING = Math.PI / 2, NEAR = 3600;          // (its middle, metres from the country's; how high it stands; it looks west; from how near it is drawn in full)
// a place of its own (x to its right, z behind it) in metres from the country's middle: it looks west, so its right is north
export const placeOf = (x, z) => [HOME[0] + z, HOME[1] - x];
let solid9 = false;
export function layPlinth() {
  if (solid9) return; solid9 = true; const L = [{ x: HOME[0], z: HOME[1], y: 0, h: BASE + TOP, w: 2 * HALF, d: 2 * HALF, taper: 175 }], add = (x, z, o) => { const [X, Z] = placeOf(x, z); L.push({ x: X, z: Z, ...o }); };
  add(0, PALACE.z, { y: BASE + TOP - 4, h: PALACE.step + 8, w: 2 * PALACE.tz + 20, d: 2 * PALACE.tx + 20 }); add(0, PALACE.z, { y: BASE + TOP, h: PALACE.high, w: 2 * PALACE.deep + 10, d: 2 * PALACE.x + 10 });
  for (const [x, z, w, h] of SPIRES) { add(x, PALACE.z + z, { y: BASE + TOP + PALACE.high - 4, h: (h - PALACE.high) * 0.62, r: w * 0.52, taper: w * 0.18 }); add(x, PALACE.z + z, { y: BASE + TOP + PALACE.high + (h - PALACE.high) * 0.6, h: (h - PALACE.high) * 0.4, r: w * 0.26, taper: w * 0.24 }); } for (const [x, z] of TOWERS) add(x, z, { y: BASE + TOP - 4, h: 104, r: 66, taper: 30 }); stands('the Plinth', L);
}
let one = null; export const theCount = () => one;
// its meshes, made once while the country is up: the far shape first; the near one and what is inside it when somebody asks (`W.L.ahead()`, `W.L.hallAhead()`, `W.more()`)
export function wantCount() {
  if (one || !globalThis.document || globalThis.process?.versions?.node || !game.jet?.far || !game.jet.scene) return one; const far = game.jet.far; far.uGrit ??= { value: game.world?.noise ?? null }; const L = new CountMeshes(far); one = { L, far, held: null, body: new THREE.Matrix4(), t: 0, flock: null, wave: null, tape: null };
  one.put = o => { game.jet.scene.add(o.mesh); return o; }; one.more = () => { one.flock ??= one.put(new Flock(far)); one.water ??= one.put(new Flock(far)); one.wave ??= one.put(new Wave(far)); one.tape ??= one.put(new Tape(far)); one.porch ??= one.put(new Porch(far)); return one; }; one.hide = () => { L.hide(); for (const k of ['flock', 'water', 'wave', 'tape', 'porch']) one[k]?.hide(); }; game.jet.scene.add(...L.all); return one;
}
// All of it, in steps, while a briefing is read: its shape near by, its inside, and its shaders ordered
export function* readyCount(hall = false) {
  if (!globalThis.document) return; let n = 0; while (!theCount() && n++ < 1800) { if (game.areas?.up) wantCount(); yield 'wait'; } const W = theCount(); if (!W) return; yield* W.L.ahead(); if (hall) yield* W.L.hallAhead(); if (hall) W.more(); const R = game.renderer, H = game.world, scene = game.jet?.scene; if (W.ordered >= (hall ? 2 : 1) || !R?.compile || !H?.hdr || !game.camera) return; W.ordered = hall ? 2 : 1;
  for (const o of [W.L.hull, ...hall ? [W.L.hall, W.flock.mesh, W.wave.mesh, W.tape.mesh] : []]) { yield; const was = R.getRenderTarget?.() ?? null; try { R.setRenderTarget(H.hdr); R.compile(o, game.camera, scene); } catch (e) { /* then at its first draw */ } finally { R.setRenderTarget(was); } }
}
export function dropCount() { if (!one || one.held) return; one.L.gone(); for (const k of ['flock', 'water', 'wave', 'tape', 'porch']) one[k]?.gone(); one = null; }
// its middle on the ground, in the copy of the world the eye is in
export function middleAt(eye, out) { const x = MID + HOME[0], z = MID + HOME[1]; return out.set(x + wrap(eye.x - x), BASE, z + wrap(eye.z - z)); }
export const tallOf = () => game.world?.height || globalThis.innerHeight || 390;
export const plinthStands = v => standing('the Plinth', v);

const st = { lift: 0, feet: HIPS.map(() => new THREE.Vector3()), knees: HIPS.map(() => new THREE.Vector3()), yaw: [0.9, -0.8, 2.2, -2.4], pitch: [0.30, 0.26, 0.34, 0.24] }, _q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), HEADING), _1 = new THREE.Vector3(1, 1, 1), _a = new THREE.Vector3(), _b = new THREE.Vector3(), turn = a => Math.atan2(Math.sin(a), Math.cos(a));
export function* build(kit) {
  layPlinth(); const O = kit.scenery.plinth = { at: new THREE.Vector3(MID + HOME[0], BASE, MID + HOME[1]), show: true, lit: null, read: 0, tick: 0, steam: 0, aim: null }; kit.later(() => { one?.held?.clear?.(); if (one) one.held = null; dropCount(); plinthStands(true); }); if (!globalThis.document) return; const W = wantCount(); if (!W) return; yield; yield* W.L.farAhead(); let rest = null, near9 = 0;
  kit.each((camera, time, dt) => {
    const V = one, cam = camera?.position; if (!V || !cam) return; V.t += dt || 0; middleAt(cam, O.at); if (V.held) return; const L = V.L, d = cam.distanceTo(O.at), now = V.t % 4000; if (!O.show || !L.farBuilt) { V.hide(); return; }
    // (the near shape is made as he comes near for the first time, a step a frame)
    if (!L.near && d < 9000) { rest ??= readyCount(false); if (rest.next().done) rest = null; }
    // its guns look at whoever flies there: very slowly, like somebody who reads
    const at = O.aim ?? game.combat?.player?.pos; for (let k = 0; k < 4; k++) { let yaw = [0.9, -0.8, 2.2, -2.4][k], up = 0.28; if (at && d < 9000) { _b.set(TOWERS[k][0], TOP + 72, TOWERS[k][1]); _a.subVectors(at, O.at); const x = -_a.z - _b.x, z = _a.x - _b.z, y = _a.y - _b.y; yaw = Math.atan2(-x, -z); up = clamp(Math.atan2(y, Math.hypot(x, z)), 0.05, 1.1); } st.yaw[k] = turn(st.yaw[k] + clamp(turn(yaw - st.yaw[k]), -0.12 * (dt || 0), 0.12 * (dt || 0))); st.pitch[k] += clamp(up - st.pitch[k], -0.06 * (dt || 0), 0.06 * (dt || 0)); }
    const H = kit.scenery.heard ?? game.scenery?.heard; if (H) H.countTick = O.tick * clamp(1.35 - d / 4200); if (O.steam > 0 && d < 4500 && (near9 -= dt || 0) <= 0) { near9 = 0.5 / O.steam; const s = Math.floor(Math.random() * 4), u = (Math.floor(Math.random() * 12) - 6) * 110, y = 60 * Math.ceil(Math.random() * 3), o = HALF - 175 * y / 240 + 8, p = s === 0 ? [u, -o] : s === 1 ? [o, u] : s === 2 ? [u, o] : [-o, u]; _a.set(O.at.x + p[1], O.at.y + y, O.at.z - p[0]); game.combat?._spawn?.('puff', _a, p[1] / 90, 5, -p[0] / 90, 5, 8, 46); }
    if (!L.seen(camera, _a.copy(O.at).setY(O.at.y + 300), 1300)) { V.hide(); return; } pose(L.bones, st); V.body.compose(O.at, _q, _1); const dark = kit.lamps?.value ?? 0.5; L.lit.value.set(O.lit ?? clamp(0.30 + 0.5 * dark, 0, 0.85), O.read > 0 && O.read < 1 ? 48000 * O.read : -1, 12000, now); L.wake.value.set(0, 0, 1, 1); L.out.value.set(0, 0, now, 0); L.life.value.fill(1); L.thin.value = Math.min(0.62, 0.32 / Math.max(1e-9, (game.jet?.far?.uHazeB?.value ?? 0) * d));          // (from far off the air takes a quarter of it and no more: it's the act's horizon)
     L.draw(V.body, d < NEAR, true, 0);
  });
}
