// Are the shaders ordered ahead behind the title (order() in src/main.js, by three.js's compile) the ones the drawing then asks for? three.js's own renderer on a stand-in
// chip that says yes to everything, the real aircraft and fight in the scene: ordered first, then drawn with everything shown as the warm-up does. No browser.
import * as THREE from 'three';
const soft = (base = {}) => new Proxy(base, { get(t, k) { if (k in t) return t[k]; if (/create(Radial|Linear)Gradient/.test(String(k))) return () => ({ addColorStop() {} });
  if (k === 'getImageData' || k === 'createImageData') return (...a) => { const w = a.length > 2 ? a[2] : a[0], h = a.length > 2 ? a[3] : a[1]; return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; }; return () => {}; }, set(t, k, v) { t[k] = v; return true; } });
const page = () => { const c = { width: 0, height: 0, style: {}, addEventListener() {}, removeEventListener() {} }, g = soft(); c.getContext = () => g; return c; };
globalThis.document = { createElement: page, createElementNS: page }; globalThis.self ??= globalThis;
const E = { VERSION: 0x1F02, SCISSOR_BOX: 0x0C10, VIEWPORT: 0x0BA2 }, names = {}; let n = 1000;
const gl = new Proxy({}, { get(_, k) {
  if (typeof k !== 'string') return undefined; if (k in E) return E[k]; if (/^[A-Z][A-Z0-9_]+$/.test(k)) return names[k] ??= ++n;
  if (k === 'getParameter') return p => (p === E.VERSION ? 'WebGL 2.0' : p === E.SCISSOR_BOX || p === E.VIEWPORT ? [0, 0, 320, 148] : 16);
  if (k === 'getShaderPrecisionFormat') return () => ({ precision: 23, rangeMin: 127, rangeMax: 127 }); if (k === 'getContextAttributes') return () => ({}); if (k === 'getExtension') return x => (/parallel|float|aniso/i.test(x) ? soft() : null);
  if (k === 'getSupportedExtensions') return () => []; if (k === 'getProgramParameter') return (p, w) => (w === names.ACTIVE_UNIFORMS || w === names.ACTIVE_ATTRIBUTES ? 0 : true); if (k === 'getShaderParameter') return () => true;
  if (/InfoLog$/.test(k)) return () => ''; if (/^create/.test(k)) return () => ({}); if (k === 'checkFramebufferStatus') return () => names.FRAMEBUFFER_COMPLETE; if (k === 'getAttribLocation' || k === 'getUniformBlockIndex') return () => 0; if (k === 'isContextLost') return () => false; return () => {};
} });
const canvas = page(); canvas.width = 320; canvas.height = 148; const R = new THREE.WebGLRenderer({ canvas, context: gl }); R.shadowMap.enabled = true; R.debug.checkShaderErrors = false;
let fails = 0; const check = (t, ok, more = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', t, more); };
const { Jet } = await import('../src/jet.js'), { Combat } = await import('../src/combat.js'), { Flight } = await import('../src/flight.js');
const atmo = { ambSky: [0.2, 0.3, 0.5], ambHorizon: [0.4, 0.4, 0.5], sunIrradiance: () => [3, 2.5, 2], texture: null, sunAz: new THREE.Vector2(1, 0), sunDir: new THREE.Vector3(0.3, 0.5, 0.8).normalize() };
const hdr = new THREE.WebGLRenderTarget(320, 148, { type: THREE.HalfFloatType });
const world = { shared: { uSunDir: { value: atmo.sunDir }, uCamPos: { value: new THREE.Vector3() } }, field: {}, sunAtCamera: [3, 2.5, 2], cloudTexture: null, width: 320, height: 148, cloudRT: { textures: [null, null] }, hdr, cloudAt: () => 0, cloudBetween: () => 0, noise: null };
const camera = new THREE.PerspectiveCamera(); camera.position.set(0, 3010, 30); camera.updateMatrixWorld(); const flight = new Flight({ pitch: 0 }); flight.pos.set(0, 3000, 0); flight.tune ??= { top: 1 };
const jet = new Jet(R, world, atmo), combat = new Combat({ jet, world, flight }), S = jet.scene, programs = () => R.info.programs.length;
jet.update(1 / 60, flight); jet.render(R, camera, world, true, false); combat.prepare?.(camera); const start = programs();
const list = [], seen = new Set(); S.traverse(o => { if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && o.material) for (const m of [o.material].flat()) { const k = `${m.id} ${o.isInstancedMesh ? 1 : 0}${o.instanceColor ? 1 : 0}${o.receiveShadow ? 1 : 0} ${Object.keys(o.geometry?.attributes ?? {}).join()}`; if (!seen.has(k)) { seen.add(k); list.push(o); break; } } });
R.setRenderTarget(hdr); for (const o of list) R.compile(o, camera, S); const ordered = programs();
const was = []; S.traverse(o => { if (!o.isLight) { was.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; } });
const before = new Set(R.info.programs); R.render(S, camera); const more = R.info.programs.filter(p => !before.has(p)), late = more.filter(p => !/depth|distance/i.test(p.name + p.type));
for (const [o, v, f] of was) { o.visible = v; o.frustumCulled = f; }
check('nearly all that the drawing asks for was ordered (the shadows\' own are built as they are drawn)', ordered - start > 15 && late.length <= 2, `${start} after a first picture, ${ordered} ordered, ${programs()} after everything was drawn; not ordered: ${more.map(p => p.type + ' ' + p.name).join(', ') || 'none'}`);
const kept = new Set(R.info.programs); jet.render(R, camera, world, true, true); const seat = programs(); jet.render(R, camera, world, true, false); const fresh = R.info.programs.filter(p => !kept.has(p));
check('and going to the seat and back builds next to nothing', fresh.length <= 1, `${programs()} (${seat} there) ${fresh.map(p => p.type + ' ' + p.name).join(', ')}`);
console.log(fails ? `${fails} checks FAILED` : 'all checks passed'); process.exit(fails ? 1 : 0);
