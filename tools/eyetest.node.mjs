// The camera's eye (round 21, Jet._meter in src/jet.js), without a browser or a picture: two dots turn about, each frame's reads the one before; it closes faster than it opens; whoever reads the dot is told which it is.
// usage: node tools/eyetest.node.mjs
globalThis.document ??= { createElement: () => ({ getContext: () => null, style: {} }), addEventListener() {}, body: { classList: { contains: () => false } } }; globalThis.window ??= globalThis; globalThis.addEventListener ??= () => {}; globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} });
import * as THREE from 'three';
const { Jet } = await import('../src/jet.js'), { game } = await import('../src/game.js');
let bad = 0; const check = (name, ok, extra = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : extra); };
const A = { texture: { name: 'a' } }, B = { texture: { name: 'b' } }, clear = { name: 'clear' }, final = { uProbe: { value: A.texture } }; game.post = { final: { u: final } }; game.started = true;
const j = { probe: { u: { uOpen: { value: 1 }, uSeen: { value: null }, uMeter: { value: 0 }, uWas: { value: null }, uWasMist: { value: null }, uEase: { value: new THREE.Vector2() } } }, probeRT: A, probeWas: B, shared: { uProbe: { value: A.texture } }, time: 0, meterKey: 0.4, inHall: false }, u = j.probe.u, world = { hdr: { texture: {} } }, step = (dt, studio = false) => { j.time += dt; Jet.prototype._meter.call(j, world, studio, false); };
step(1 / 60); check('the first look is put there at once', u.uEase.value.x === 1 && u.uEase.value.y === 1 && u.uMeter.value === 0);
let ok = true; for (let i = 0; i < 6; i++) { const was = j.probeRT.texture; step(1 / 60); ok &&= u.uWas.value === was && j.probeRT.texture !== was && j.shared.uProbe.value === j.probeRT.texture && final.uProbe.value === j.probeRT.texture; }
check('it draws one dot and reads the other, and all who look are told', ok);
check('it closes faster than it opens', u.uEase.value.x > 2 * u.uEase.value.y && u.uEase.value.y > 0, u.uEase.value.toArray().join());
// as the shader does it: from cloud into the sun (the eye wants 0.8 and stands at 1.3), and back
const run = (from, to, secs) => { let v = from; for (let i = 0; i < secs * 60; i++) v += (to - v) * (to < v ? u.uEase.value.x : u.uEase.value.y); return (v - from) / (to - from); };
check('into the light: nine tenths of the way in a second', run(1.3, 0.8, 1) > 0.9); check('into the dark: under two thirds of it in a second, all but done in four', run(0.8, 1.3, 1) < 0.65 && run(0.8, 1.3, 4) > 0.95);
j.shared.uProbe.value = clear; step(1 / 60, true); check('the showroom keeps its own clear dot', j.shared.uProbe.value === clear);
step(1 / 60); check('out of the hangar the eye is wide open for a moment', u.uOpen.value === 1.55 && u.uEase.value.x === 1);
console.log(bad ? `${bad} FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
