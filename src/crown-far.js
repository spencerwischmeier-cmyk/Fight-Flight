// What hangs over Halcyon the whole act long (src/areas/city.js asks for it with its other things): from the first mission on the Halo, a ring of cloud that stands still while all the others go by; and from the end of 66 on the thing that hid in it, the Crown,
// bare, lower and lower. The Halo is one draw; the Crown from afar two and its beam. The same meshes are the fight's (src/crown.js takes them over: `held`), so nothing is there twice.
//   (this file).then(m => m.standCrown(kit))       a generator, in the country's things(kit)
//   game.scenery.crown    { auto: true (which of these it is goes by the mission), show: 'halo' | 'bare' | 'cloud' | 'none' (cloud: the thing itself, inside its cloud: 66), at: Vector3 (its middle, in the world), y: how high, turn (radians), spin (radians a second), fold, open (0 to 1), beam: 0 to 1, cold: how bright its lamps, full: how much light runs in it,
//                           lamps: [{ p, d, long, wide, k }] (cones of light that go round in it: 66),
//                           tear: 0 to 1 (the cloud comes off), thick: how thick the cloud, mist: 0 to 1 (inside a cloud: nothing outside is seen), dense: 1 / metres (how soon it is lost in the mist), hit(p, pad): is a place in it? }
// In Node, or before the chip's part is there, `theCrown()` is null and nobody minds.
import * as THREE from 'three';
import { game, on } from './game.js';
import { CrownMeshes } from './crown-look.js';
import { Halo, Dome, Beam, Threads, Hush, Fallen, Cones } from './crown-light.js';
import { HOME, HALO, BARE, SPIRES, NEEDLES, BONES, pose, makeBones, solid } from './crown-shape.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), wrap = v => 65536 * Math.round(v / 65536), NEAR = 3300;
// (hidden for one picture only: the land asks its group whether it is up before it does anything, so it is shown again before the next)
let hid = null; const unhide = () => { if (hid) { hid.visible = true; hid = null; } }; on('tick', unhide); on('camera', unhide);
let one = null;
export const theCrown = () => one;
// its meshes, made once while the country is up: the far shape first; the fight asks for the rest (`W.L.ahead()`, `W.more()`)
export function wantCrown() {
  if (one || !globalThis.document || !game.jet?.far || !game.jet.scene) return one; const far = game.jet.far; far.uGrit ??= { value: game.world?.noise ?? null };
  const L = new CrownMeshes(far), halo = new Halo(far), beam = new Beam(far); one = { L, halo, beam, dome: null, threads: null, hush: null, fallen: null, held: null, far, body: new THREE.Matrix4(), t: 0 };
  one.put = o => { game.jet.scene.add(o.mesh); return o; }; one.more = () => { one.dome ??= one.put(new Dome(far)); one.threads ??= one.put(new Threads(far)); one.hush ??= one.put(new Hush(far)); one.fallen ??= one.put(new Fallen(far)); one.cones ??= one.put(new Cones(far)); return one; };
  one.hide = () => { L.hide(); for (const k of ['halo', 'beam', 'dome', 'threads', 'hush', 'fallen', 'cones']) one[k]?.hide(); }; game.jet.scene.add(...L.all, halo.mesh, beam.mesh); return one;
}
// All of it, in steps, while a briefing is read: its shape near by, and its shaders ordered
export function* readyCrown() {
  if (!globalThis.document) return; let n = 0; while (!theCrown() && n++ < 1800) { if (game.areas?.up) wantCrown(); yield 'wait'; } const W = theCrown(); if (!W) return; yield* W.L.ahead(); yield; W.more(); const R = game.renderer, H = game.world, scene = game.jet?.scene; if (W.ordered || !R?.compile || !H?.hdr || !game.camera) return; W.ordered = true;
  for (const o of [...W.L.all, W.beam.mesh, W.threads.mesh, W.hush.mesh, W.fallen.mesh, W.halo.mesh, W.dome.mesh, W.cones.mesh]) { yield; const was = R.getRenderTarget?.() ?? null; try { R.setRenderTarget(H.hdr); R.compile(o, game.camera, scene); } catch (e) { /* then at its first draw */ } finally { R.setRenderTarget(was); } }
}
// (whoever was quicker than the briefing: a step a frame in flight. true: all is there)
let rest = null; export function moreCrown() { if (!globalThis.document || one?.L.near && one.ordered) return true; rest ??= readyCrown(); if (rest.next().done) rest = null; return false; }
export function dropCrown() { if (!one || one.held) return; one.L.gone(); for (const k of ['halo', 'beam', 'dome', 'threads', 'hush', 'fallen', 'cones']) one[k]?.gone(); one = null; rest = null; }
// how much of the city burns under it: what lights it from below
export function cityUnder(L = game.scenery?.city?.lights) { return L ? (0.12 + 0.88 * L.night) * (0.6 * L.of('stacks') + 0.25 * L.of('glasshouse') + 0.15 * L.of('oldwater')) * L.all : 0.5; }
// its middle in the copy of the world the eye is in
export function middleAt(eye, y, out) { const x = 32768 + HOME[0], z = 32768 + HOME[1]; return out.set(x + wrap(eye.x - x), y, z + wrap(eye.z - z)); }
// how tall the picture is, in points: what a string is never thinner than
export const tallOf = () => game.world?.height || globalThis.innerHeight || 390;

// who has to do with it only from afar need say nothing: the Halo till 65, and after 66 the thing itself, lower with every mission (`auto`; the two missions that move it themselves switch that off and on again)
const HALOED = { 'rush-hour': 1, 'window-cleaners': 1, 'founders-night': 1, 'extension-cord': 1, 'speed-limit': 1 }, LOWER = { timber: BARE, candlepower: 1580, 'wide-load': 1460, 'the-crown': BARE };
const st = { fold: 0, open: 0, t: 0, needles: new Array(NEEDLES).fill(null), off: new Array(SPIRES).fill(null) }, _a = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _1 = new THREE.Vector3(1, 1, 1), _m = new THREE.Vector4(), INV = makeBones(), M0 = makeBones();
export function* standCrown(kit) {
  const O = kit.scenery.crown = { auto: true, show: 'halo', at: new THREE.Vector3(32768 + HOME[0], HALO, 32768 + HOME[1]), y: HALO, turn: 0, spin: 0.006, fold: 0, open: 0, beam: 0.55, cold: 1, full: 0.25, tear: 0, thick: 1, mist: 0, dense: 0, lens: 0, lamps: null, mistTone: new THREE.Vector3(), solid: true };
  O.hit = (p, pad = 0) => { pose(M0, st); for (let i = 0; i < BONES; i++) INV[i].copy(M0[i]).invert(); const c = Math.cos(O.turn), s = Math.sin(O.turn), x = p.x - O.at.x, z = p.z - O.at.z; return solid(x * c - z * s, p.y - O.at.y, x * s + z * c, pad, INV, st); };          // (its own metres: turned back by `turn`)
  if (!globalThis.document) return; const W = wantCrown(); if (!W) return; yield; yield* W.L.farAhead();
  kit.each((camera, time, dt) => {
    const V = one; if (!V) return; { const t = game.combat?.now ?? 0, d9 = t - (V.now0 ?? t); V.now0 = t; if (d9 > 0 && d9 < 4) dt = Math.max(dt || 0, d9); } V.t += dt || 0; O.turn += O.spin * (dt || 0); const cam = camera?.position; if (!cam) return; if (O.auto && !V.held) { const id = game.missions?.run?.mission?.id, halo = !id || !!HALOED[id]; O.show = halo ? 'halo' : 'bare'; O.y = halo ? HALO : LOWER[id] ?? BARE; O.beam = id === 'candlepower' ? 0.8 : 0.55; O.tear = 0; O.thick = 1; } middleAt(cam, O.y, O.at); if (V.held) return; const L = V.L, d = cam.distanceTo(O.at), show = O.show, now = V.t;
    const thing = show === 'bare' || show === 'cloud', seen = L.seen(camera, O.at); if ((show === 'halo' || show === 'cloud') && seen) V.halo.lay(O.at, 0, O.tear, O.thick * (show === 'cloud' ? 0.9 : 1), now); else V.halo.hide();
    if (!thing || !L.farBuilt) { L.hide(); V.beam.hide(); V.dome?.hide(); V.cones?.hide(); return; }
    if (O.lamps?.length) { V.cones ??= V.put(new Cones(V.far)); O.lamps.forEach((q, i) => V.cones.put(i, q.p, q.d, q.long, q.wide, q.k)); V.cones.lay(O.lamps.length, now); } else V.cones?.hide();
    // (inside its cloud: the light of the sky it is in, a little rosier toward the sun)
    { const S = V.far.uSmokeSun?.value, A = V.far.uSmokeSky?.value; if (S && A) O.mistTone.set(0.30 * S.x + 1.0 * A.x, 0.30 * S.y + 1.0 * A.y, 0.30 * S.z + 1.0 * A.z); L.mist.value.set(O.mistTone.x, O.mistTone.y, O.mistTone.z, O.dense); }
    // (and as nothing of the city is seen from in there, nothing of it is drawn)
    if (O.mist > 0.94 && show === 'cloud' && kit.group.visible) { hid = kit.group; hid.visible = false; }
    if (O.mist > 0.01) { V.dome ??= V.put(new Dome(V.far)); V.dome.lay(cam, _m.set(O.mistTone.x, O.mistTone.y, O.mistTone.z, 1), O.mist, now); } else V.dome?.hide();
    if (!seen) { L.hide(); V.beam.hide(); } else {
      st.fold = O.fold; st.open = O.open; st.t = now; pose(L.bones, st); L.glow.value.set(O.cold, O.full, 0.3 + O.beam, now % 4000); L.heart.value.set(0.7, 0, 1, 0); L.city.value.set(0.7 * cityUnder(kit.scenery.city?.lights), show === 'cloud' ? 0.5 : 1, 0, 0); L.lens.value.fill(O.lens); for (let k = 0; k < 11; k++) L.jar.value[k].set(show === 'cloud' ? 1.9 : 1, -1); for (const h of L.head.value) h.w = 0; L.pull.value.fill(0); L.thin.value = 0.6;
      V.body.compose(O.at, _q.setFromEuler(_e.set(0, O.turn, 0)), _1); L.draw(V.body, d < NEAR && L.near, camera, tallOf());
      L.foot9 ??= new THREE.Vector3(); L.foot9.set(O.at.x, 14, O.at.z); if (O.beam > 0.01) V.beam.lay(_a.copy(O.at).setY(O.at.y - 148), L.foot9, 60, O.beam * 0.8, now); else V.beam.hide();
    }
    // (it is iron: whoever flies into it has flown into it)
    { const C = game.combat, p = C?.player; if (O.solid && p && !p.dead && !(p.invuln > 0) && d < 1250 && game.started && !game.replay?.on && O.hit(p.pos, 1)) { C.emit?.('crash', Math.round(p.speed || 200), 'ship'); C._hurt?.(100, 'crash'); } }
  });
  kit.later(() => { hid = null; if (one?.held) one.held.clear?.(); if (one) one.held = null; dropCrown(); });
}
void clamp;
export { standCrown as build };          // (as the country asks its parts)
