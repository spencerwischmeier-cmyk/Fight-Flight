// Are the pictures sent to the chip ahead (src/send-ahead.js), a few a frame, each once, hidden things' too? three.js's own renderer on a stand-in chip, no browser.
import * as THREE from 'three';
const E = { VERSION: 0x1F02, SCISSOR_BOX: 0x0C10, VIEWPORT: 0x0BA2 }, names = {}; let n = 1000, sent = 0, made = 0, last = null; const taken = new Set();
const soft = () => new Proxy({}, { get: () => () => {} });
const gl = new Proxy({}, { get(_, k) {
  if (typeof k !== 'string') return undefined; if (k in E) return E[k]; if (/^[A-Z][A-Z0-9_]+$/.test(k)) return names[k] ??= ++n;
  if (k === 'texStorage2D' || k === 'texStorage3D') return () => { sent++; }; if (k === 'deleteBuffer') return b => { if (b) taken.add(b); }; if (k === 'createBuffer') return () => { const b = { made: ++made }; last = b; return b; };
  if (k === 'getParameter') return p => (p === E.VERSION ? 'WebGL 2.0' : p === E.SCISSOR_BOX || p === E.VIEWPORT ? [0, 0, 32, 32] : 16);
  if (k === 'getShaderPrecisionFormat') return () => ({ precision: 23, rangeMin: 127, rangeMax: 127 }); if (k === 'getContextAttributes') return () => ({}); if (k === 'getExtension') return x => (/float|aniso/i.test(x) ? soft() : null);
  if (k === 'getSupportedExtensions') return () => []; if (/^create/.test(k)) return () => ({}); return () => {};
} });
const canvas = { width: 32, height: 32, style: {}, addEventListener() {}, removeEventListener() {} }; globalThis.document ??= { createElementNS: () => canvas };
const R = new THREE.WebGLRenderer({ canvas, context: gl }); const { SendAhead } = await import('../src/send-ahead.js');
let fails = 0; const check = (t, ok, more = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', t, more); };
const pic = () => { const t = new THREE.DataTexture(new Uint8Array(64), 4, 4); t.needsUpdate = true; return t; };
const scene = new THREE.Scene(), a = pic(), b = pic(), c = pic(), late = new THREE.Texture(), rt = new THREE.WebGLRenderTarget(4, 4);
const m1 = new THREE.ShaderMaterial({ uniforms: { uA: { value: a }, uB: { value: [b, a] }, uT: { value: rt.texture }, uK: { value: 1 } } }), m2 = new THREE.MeshStandardMaterial({ map: c, normalMap: late });
const x = new THREE.Mesh(new THREE.BoxGeometry(), m1), y = new THREE.Mesh(new THREE.BoxGeometry(), [m2, m1]); y.visible = false; scene.add(x, y);
const S = new SendAhead(R, scene), base = sent; let k = 0; while (S.step() && k < 50) k++;
check('every picture in the scene goes once, a hidden thing\'s and a list\'s too; no target, none that has not come', sent - base === 3 && S.sent === 3, `${sent - base} sent`);
for (let i = 0; i < 200; i++) S.step(); check('and none again', S.sent === 3);
a.needsUpdate = true; const d = pic(); m2.map = d; for (let i = 0; i < 60; i++) S.step(); check('what has changed or come since goes too', S.sent === 5);
const many = Array.from({ length: 12 }, pic); m1.uniforms.uB.value = many; const real = R.initTexture; let most = 0, now = 0; R.initTexture = t => { now++; real(t); };
for (let i = 0; i < 400; i++) { now = 0; S.step(true); most = Math.max(most, now); } check('in flight no more than one a frame', most === 1 && S.sent === 17, `${S.sent - 5} sent`);
// shapes: what came after the warm-up under something hidden goes ahead too, a little a frame, each list once, and nothing is drawn for it
{ let bytes = 0, draws = 0, lists = 0; const real2 = R.getContext(); S.warm = true; const up = a => { a.onUploadCallback = () => { bytes += a.array.byteLength; lists++; }; return a; }, g = new THREE.BufferGeometry(), hid = new THREE.Group(); hid.visible = false; for (const k of ['position', 'normal', 'color', 'aPart']) g.setAttribute(k, up(new THREE.BufferAttribute(new Float32Array(30000), 3))); const small = up(new THREE.BufferAttribute(new Float32Array(9), 3)); g.setAttribute('aTiny', small);
  hid.add(new THREE.Mesh(g, m2)); scene.add(hid); let high = 0; const was = R.info.render.calls; for (let i = 0; i < 700; i++) { bytes = 0; S.step(true); high = Math.max(high, bytes); draws += R.info.render.calls - was; }
  check('a shape that came late goes ahead in lengths, each list once', lists === 4 && high === 120000, `${lists} lists, ${high} bytes at the most`); check('and nothing is drawn for it', draws === 0, `${draws}`); }
// and what is let go of before it was ever drawn comes off the chip: three.js itself listens only to what it has drawn
{ const buf = new Map(), up = v => { const a = new THREE.BufferAttribute(new Float32Array(9000).fill(v), 3); a.onUploadCallback = () => { buf.set(a, last); }; return a; }, gone = a => taken.has(buf.get(a)), shape = o => { const g = new THREE.BufferGeometry(); for (const k in o) g.setAttribute(k, o[k]); return g; };
  const p1 = up(1), n1 = up(2), both = up(3), p2 = up(4), A = new THREE.Mesh(shape({ position: p1, normal: n1, aBoth: both }), m2), B = new THREE.Mesh(shape({ position: p2, aBoth: both }), m2), hid = new THREE.Group(); hid.visible = false; hid.add(A, B); scene.add(hid);
  for (let i = 0; i < 200; i++) S.step(); check('four lists went, none of them drawn', [p1, n1, both, p2].every(a => buf.has(a) && !gone(a))); hid.remove(A); A.geometry.dispose(); S.step();
  check('let go of: its own two are off the chip, the one another shape has too is not', gone(p1) && gone(n1) && !gone(both) && !gone(p2)); B.geometry.dispose(); hid.remove(B); S.step(); check('with the last shape that has it, it goes', gone(both) && gone(p2));
  hid.add(A); for (let i = 0; i < 200; i++) S.step(); check('put back, it is sent again', !gone(p1) && !gone(n1) && !gone(both)); }
console.log(fails ? `${fails} checks FAILED` : 'all checks passed'); process.exit(fails ? 1 : 0);
