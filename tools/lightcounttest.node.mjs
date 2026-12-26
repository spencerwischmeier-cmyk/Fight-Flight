// Every shader is built for a certain number of lamps: from behind, from the seat, with the aircraft gone and in the warm-up's frame (everything shown) there must be the
// same number, or the warm-up builds the wrong ones and the right ones are built in flight, a jerk each. And the cockpit's lamp must be where the cockpit is. No browser.
import * as THREE from 'three';
const soft = (base = {}) => new Proxy(base, { get(t, k) { if (k in t) return t[k]; if (/create(Radial|Linear)Gradient/.test(String(k))) return () => ({ addColorStop() {} });
  if (k === 'getImageData' || k === 'createImageData') return (...a) => { const w = a.length > 2 ? a[2] : a[0], h = a.length > 2 ? a[3] : a[1]; return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; }; return () => {}; }, set(t, k, v) { t[k] = v; return true; } });
globalThis.document = { createElement: () => { const c = { width: 0, height: 0, style: {} }, g = soft(); c.getContext = () => g; return c; } };
let count = null; const lamps = (scene, all) => { const n = {}; (all ? scene.traverse : scene.traverseVisible).call(scene, o => { if (o.isLight) n[o.type] = (n[o.type] ?? 0) + 1; }); return JSON.stringify(n); };
const renderer = soft({ capabilities: { getMaxAnisotropy: () => 4, isWebGL2: true }, shadowMap: {}, xr: {}, info: {}, coordinateSystem: THREE.WebGLCoordinateSystem, autoClear: true, toneMapping: THREE.NoToneMapping });
const { Jet } = await import('../src/jet.js'); let fails = 0; const check = (n, ok, more = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', n, more); };
const atmo = { ambSky: [0.2, 0.3, 0.5], ambHorizon: [0.4, 0.4, 0.5], sunIrradiance: () => [3, 2.5, 2], texture: null, sunAz: new THREE.Vector2(1, 0), sunDir: new THREE.Vector3(0.3, 0.5, 0.8).normalize() };
const world = { shared: { uSunDir: { value: atmo.sunDir }, uCamPos: { value: new THREE.Vector3() } }, field: {}, sunAtCamera: [3, 2.5, 2], cloudTexture: null, width: 844, height: 390, cloudRT: { textures: [null, null] }, hdr: {}, cloudAt: () => 0, cloudBetween: () => 0 };
const camera = new THREE.PerspectiveCamera(); camera.position.set(0, 3010, 30); const flight = { pos: new THREE.Vector3(900, 3000, -400), quat: new THREE.Quaternion().setFromEuler(new THREE.Euler(0.3, 1, -0.4)), stickX: 0, stickY: 0, boost: 0.5, turn: 0, speed: 300, shift: new THREE.Vector3(), tune: { top: 1 } };
const jet = new Jet(renderer, world, atmo); renderer.render = s => { if (s === jet.scene) count = lamps(s); };
const see = (shown, inside) => { jet.update(1 / 60, flight); jet.render(renderer, camera, world, shown, inside); return count; };
const behind = see(true, false), seat = see(true, true), gone = see(false, false), all = lamps(jet.scene, true);
check('the same lamps from behind, from the seat, with the aircraft gone, and when everything is shown', behind === seat && seat === gone && gone === all, [behind, seat, gone, all].join(' '));
see(true, true); jet.scene.updateMatrixWorld(true); const F = jet.cockpit.flood, at = new THREE.Vector3().setFromMatrixPosition(F.matrixWorld), want = F.position.clone().applyMatrix4(jet.cockpit.group.matrixWorld);
check('the cockpit\'s lamp hangs in the cockpit, and is lit there', at.distanceTo(want) < 1e-3 && at.distanceTo(flight.pos) < 12 && F.intensity > 0, `${at.distanceTo(want).toFixed(5)} m off, ${F.intensity.toFixed(2)}`);
jet.hoodUp = true; const open = see(true, false); jet.hoodUp = false; check('nor another with the canopy open in the hangar', open === behind && F.intensity === 0, open);
see(true, false); check('and dark from outside', F.intensity === 0);
console.log(fails ? `${fails} checks FAILED` : 'all checks passed'); process.exit(fails ? 1 : 0);
