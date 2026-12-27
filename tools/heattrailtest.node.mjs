// The shaking air behind the pipes, by numbers: where the last pass is told to shake the picture, how wide, and which way it streams (Jet.render: uHeat, uHeatWay). The Jet of tools/lookjettest.node.mjs behind its stand-in page.
//   node tools/heattrailtest.node.mjs
import * as THREE from 'three';

// a stand-in page and renderer: they take whatever is done to them
const soft = (base = {}) => new Proxy(base, {
  get(t, k) {
    if (k in t) return t[k];
    if (k === 'createRadialGradient' || k === 'createLinearGradient') return () => ({ addColorStop() {} });
    if (k === 'getImageData' || k === 'createImageData') return (...a) => { const w = a.length > 2 ? a[2] : a[0], h = a.length > 2 ? a[3] : a[1]; return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; };
    return () => {};
  },
  set(t, k, v) { t[k] = v; return true; },
});
const canvas = () => { const c = { width: 0, height: 0, style: {} }, g = soft(); c.getContext = () => g; return c; };
globalThis.document = { createElement: () => canvas() };
const renderer = soft({ capabilities: { getMaxAnisotropy: () => 4, isWebGL2: true }, shadowMap: {}, xr: {}, info: {}, coordinateSystem: THREE.WebGLCoordinateSystem, autoClear: true, toneMapping: THREE.NoToneMapping });
const warned = [];
const warn = console.warn; console.warn = (...a) => { warned.push(a.join(' ')); };

const { game, on } = await import('../src/game.js');
const { Jet } = await import('../src/jet.js');
const { AIRFRAMES } = await import('../src/airframes.js');
const { PAINTS } = await import('../src/paint.js');
const { buildAircraft } = await import('../src/aircraft/index.js');

let fails = 0, passes = 0;
const check = (name, ok, extra = '') => { if (ok) passes++; else { fails++; console.log('FAIL', name, extra); } };

const atmo = { ambSky: [0.2, 0.3, 0.5], ambHorizon: [0.4, 0.4, 0.5], sunIrradiance: () => [3, 2.5, 2], texture: null, sunAz: new THREE.Vector2(1, 0), sunDir: new THREE.Vector3(0.3, 0.5, 0.8).normalize() };
const world = { shared: { uSunDir: { value: atmo.sunDir }, uCamPos: { value: new THREE.Vector3() } }, field: {}, sunAtCamera: [3, 2.5, 2], cloudTexture: null, width: 844, height: 390, cloudRT: { textures: [null, null] }, hdr: null };
const camera = new THREE.PerspectiveCamera(); camera.position.set(0, 3010, 30);
const flight = { pos: new THREE.Vector3(0, 3000, 0), quat: new THREE.Quaternion(), stickX: 0.4, stickY: -0.6, boost: 0.5, turn: 0.9, speed: 300, shift: new THREE.Vector3(), tune: { top: 1 } };

let jet = null, threw = '';
try { jet = new Jet(renderer, world, atmo); } catch (e) { threw = e.stack ?? String(e); }
check('the jet is built', !!jet, threw);
// the shaking air behind the pipes (round 22): a round patch from right behind, a slim trail from the side, along the aircraft's own axis whichever way it flies
{
  const V3 = camera.position.constructor, V4 = class { constructor() { this.x = this.y = this.z = this.w = 0; } set(x, y, z, w) { this.x = x; this.y = y; this.z = z; this.w = w; return this; } }, was = game.post, u = { uHeat: { value: new V4() }, uHeatWay: { value: new V3(0, 1, 1) } }; game.post = { final: { u } };
  const from = (x, y, z) => { jet.update(1 / 60, flight); camera.position.set(x, y, z).applyQuaternion(jet.group.quaternion).add(jet.group.position); camera.up.set(0, 1, 0); camera.lookAt(jet.group.position); camera.updateMatrixWorld(true); jet.render(renderer, camera, world, true, false); return { heat: { ...u.uHeat.value }, way: { ...u.uHeatWay.value } }; };
  const behind = from(0, 1.5, 22), right = from(24, 0, 0), left = from(-24, 0, 0), ahead = from(3, 1, -24);
  check('hot air: from behind a round patch', behind.heat.w > 0 && behind.way.z < 1.8, JSON.stringify(behind));
  check('hot air: from the side a trail along the aircraft, the other way from the other side', right.way.z > 2.5 && left.way.z > 2.5 && Math.abs(right.way.x) > 0.95 && right.way.x * left.way.x < 0, JSON.stringify([right.way, left.way]));
  check('hot air: narrower from the side, and all its numbers are numbers', right.heat.z < behind.heat.z && [behind, right, left, ahead].every(o => Object.values(o.heat).concat(Object.values(o.way)).every(Number.isFinite)), `${right.heat.z} ${behind.heat.z}`);
  game.post = was;
}
console.log(`hot air: ${passes} passed, ${fails} failed${fails ? '' : ' (all passed)'}`); process.exit(fails ? 1 : 0);
