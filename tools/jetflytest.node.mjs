// Every aircraft on the player's real jet (src/jet.js) behind a stand-in page, flown for a second each: parked, slow, cruising, in full
// burner at top speed, in a hard pull. Nothing may throw, nothing may go to a place that is no number, and each has the flames, the blur, the
// mist and the sweep its shape asks for. Plain Node.   node tools/jetflytest.node.mjs [id ...]
import * as THREE from 'three';
import { IDS } from './ids.mjs';
import { airframeById } from '../src/airframes.js';
let good = 0, bad = 0;
const ok = (c, what, more = '') => { if (c) good++; else { bad++; console.log('FAIL', what, more); } };

// a stand-in page
const soft = (base = {}) => new Proxy(base, {
  get(t, k) {
    if (k in t) return t[k];
    if (k === 'createRadialGradient' || k === 'createLinearGradient') return () => ({ addColorStop() {} });
    if (k === 'getImageData' || k === 'createImageData') return (...a) => { const [w, h] = a.length > 2 ? a.slice(2) : a; return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; };
    return () => {};
  },
  set(t, k, v) { t[k] = v; return true; },
});
const canvas = () => { const g = soft(), c = { width: 64, height: 64, style: {}, addEventListener() {}, removeEventListener() {}, getContext: () => g }; return c; };
globalThis.document = { createElement: canvas, createElementNS: canvas };
globalThis.self ??= globalThis;
const warn = console.warn; console.warn = () => {};

const { Jet } = await import('../src/jet.js'), { game } = await import('../src/game.js');
const plain = soft({ capabilities: { getMaxAnisotropy: () => 4, isWebGL2: true }, shadowMap: {}, xr: {}, info: {}, coordinateSystem: THREE.WebGLCoordinateSystem, autoClear: true, toneMapping: THREE.NoToneMapping });
const atmo = { ambSky: [0.2, 0.3, 0.5], ambHorizon: [0.4, 0.4, 0.5], sunIrradiance: () => [3, 2.5, 2], texture: null, sunAz: new THREE.Vector2(1, 0), sunDir: new THREE.Vector3(0.3, 0.5, 0.8).normalize() };
const world = { shared: { uSunDir: { value: atmo.sunDir }, uCamPos: { value: new THREE.Vector3() } }, field: {}, sunAtCamera: [3, 2.5, 2], cloudTexture: null, width: 844, height: 390, cloudRT: { textures: [null, null] }, hdr: null };
const jet = new Jet(plain, world, atmo);


const V = (...a) => new THREE.Vector3(...a);
const flight = { pos: V(0, 900, 0), quat: new THREE.Quaternion(), shift: V(0, 0, 0), stickX: 0, stickY: 0, yawIn: 0, brake: 0, boost: 0, spool: 0, speed: 0, gear: 0, hook: 0, squat: 0, bar: 0, g: 1, aoa: 0, turn: 0, mach: 0, supersonic: false, tune: {} };
for (const id of IDS) {
  const top = 525 * (airframeById(id).fly?.top ?? 1), t = `${id}:`; let threw = null, worst = '';
  const go = (o, frames) => { Object.assign(flight, { stickX: 0, stickY: 0, brake: 0, gear: 0, g: 1, tune: airframeById(id).fly ?? {} }, o, { mach: (o.speed ?? 0) / 336, supersonic: (o.speed ?? 0) > 336 }); for (let i = 0; i < frames; i++) jet.update(1 / 60, flight); jet.group.updateMatrixWorld(true); jet.group.traverse(m => { if (m.visible && !m.matrixWorld.elements.every(Number.isFinite)) worst = m.name; }); };
  try {
    jet.setAirframe(id); jet.paintNow?.();
    const A = jet.model.anchors, lit = () => jet.flames.filter(f => f.visible).length;
    go({ speed: 0, spool: 0, gear: 1 }, 30);
    if (jet.ringed) ok(jet.mats.blur.visible === false && jet.rings.uFast.value === 0, `${t} standing, its blades can be counted`);
    go({ speed: 260, spool: 0.4 }, 60);
    ok(lit() === (A.flameless ? 0 : A.flames.length), `${t} a plume for every pipe that burns`, `${lit()} of ${A.flames.length}`);
    ok(jet.mats.blur.visible === !!jet.ringed, `${t} a blur only behind a pusher`);
    go({ speed: top, spool: 1, boost: 1 }, 240);
    const f = jet.flames[0]?.scale; if (lit()) ok(f.x > 0.1 && f.x < 1.5 && f.y / f.x > 0.15 && f.y / f.x < 2, `${t} its flame has a believable size`, `${f.x.toFixed(2)} x ${f.y.toFixed(2)}`);
    if (jet.model.movers.some(m => m.by.sweep)) ok(jet.inputs.now.sweep > 0.9, `${t} swept at its top speed`, jet.inputs.now.sweep.toFixed(2));
    go({ speed: 260, g: 7.5, stickY: 1, spool: 0.8 }, 60);
    const P = jet.vapour.geometry.attributes.position; ok(jet.vapour.visible && P.count >= 126 && P.array.every(Number.isFinite), `${t} mist over the wings in a hard pull`, `${jet.vapour.visible} ${P?.count}`);
    // (wings that fold: down before the catapult and up after the wire, one sound each time, and none for anybody else's)
    { const heard = [], was = game.sound; game.sound = { play: n => heard.push(n) }; const turn = () => { const m = jet.model.movers.find(q => q.by.fold); return m ? Math.abs(jet.pose[m.name]) : 0; };
      const slow = jet.model.size.folds ? 420 : 20; go({ speed: 0, gear: 1, fold: 1 }, slow); const up = turn(); for (let i = 60; i >= 0; i--) go({ speed: 0, gear: 1, fold: i / 60 }, 1); go({ speed: 0, gear: 1, fold: 0 }, slow); const down = turn(); flight.fold = 0; game.sound = was;
      const n = heard.filter(h => h === 'wingFold').length, folds = !!jet.model.size.folds; ok(n === (folds ? 1 : 0) && (folds ? up > 1.2 : up === 0) && down < 0.03, `${t} its wings come down with one sound`, `${n} sounds, ${up.toFixed(2)} to ${down.toFixed(3)}`); }
    const size = jet.model.size; ok(P.array.every((v, i) => (i % 3 === 0 ? Math.abs(v) < size.span / 2 + 0.5 : i % 3 === 1 ? v > size.box.min.y - 0.5 && v < size.box.max.y + 1 : v > size.box.min.z - 1 && v < size.box.max.z + 3)), `${t} ...and it lies on this aircraft`);
  } catch (e) { threw = e.stack?.split('\n').slice(0, 4).join(' ') ?? String(e); }
  ok(!threw, `${t} flies`, threw ?? ''); ok(!worst, `${t} every piece is somewhere`, worst);
}
console.log(`jets flown: ${good} passed, ${bad} failed`);
process.exit(bad ? 1 : 0);
