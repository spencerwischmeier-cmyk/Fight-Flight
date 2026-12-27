// The clouds' picture while the view holds still, and after a cut (World._still, _cloudTargets). node tools/skystilltest.node.mjs
import * as THREE from 'three';
import { Atmosphere } from '../src/atmosphere.js';
import { World } from '../src/world.js';
let bad = 0;
const ok = (name, yes, more = '') => { if (!yes) bad++; console.log(yes ? 'PASS' : 'FAIL', name, more); };
const nothing = new Proxy({}, { get: (_, k) => k === 'readRenderTargetPixels' ? () => {} : () => null });
const W = new World(nothing, new Atmosphere({ sunElevationDeg: 1.4, sunAzimuthDeg: 20, mieScale: 1.6, msStrength: 1.5 }), {});
const cam = new THREE.PerspectiveCamera(50, 2, 1, 1e5);
W.backdrop = { parent: 1 };
for (const p of [W.cloudPass, W.accumPass, W.aurora.pass]) if (p) p.render = () => {};
W.resize(1200, 600);
let t = 0, n = 0;
const go = (frames, speed) => { for (let i = 0; i < frames; i++) { t += 1 / 60; cam.position.x += speed / 60; W.render(cam, t, n++); } };
const u = W.cloudPass.u, a = W.accumPass.u, b = W.bgPass.u;

go(120, 0);
ok('standing on the runway the view counts as still', W.still === 1 && u.uShake.value.z > 0.8 && b.uSoft.value > 0.5);
const near = u.uMarch.value.x; let sx = 0, sy = 0;
for (let i = 0; i < 16; i++) { go(1, 0); sx += u.uShake.value.x * W.cloudRT.width; sy += u.uShake.value.y * W.cloudRT.height; }
ok('its sixteen places in a pixel have the pixel\'s middle as their middle', Math.abs(sx / 16) < 0.07 && Math.abs(sy / 16) < 0.07, `${(sx / 16).toFixed(3)} ${(sy / 16).toFixed(3)}`);
go(240, 260);
ok('in the fight all of it is off, and the strides are the governor\'s own', W.still === 0 && u.uShake.value.length() === 0 && b.uSoft.value === 0.75 && Math.abs(u.uMarch.value.x - 0.022 * (W.q.stride ?? 1)) < 1e-9 && near < u.uMarch.value.x && a.uFresh.value === 0.08 && a.uEven.value === 0.5);
W.reset = true; cam.position.x += 9000; go(1, 0);
ok('a cut is no movement', W.still === 0 && a.uReset.value === 1);
go(1, 0); const second = a.uFresh.value; go(1, 0);
ok('after it the first frames count alike', second === 0.5 && Math.abs(a.uFresh.value - 1 / 3) < 1e-9);

// the governor's step and the picture's size change before one frame is drawn: what is remembered is the last finished picture
const last = W.accum[W.accIdx];
W.setCost({ ...W.q, cloudScale: 4 }); W.resize(900, 450);
ok('two changes of size at once: the finished picture is the memory, not the empty one between', W.old === last);
go(1, 0);
ok('and it is given back after a frame', W.old === null);
console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
