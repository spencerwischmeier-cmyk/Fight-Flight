// Time that passes (src/sky-hours.js), in the real scenery.js, world and atmosphere behind stand-ins for the graphics chip and the jet:
// ten minutes are flown under each low sun, and nothing may be seen to move. usage: node tools/skyhourstest.node.mjs
import * as THREE from 'three';
globalThis.window ??= globalThis; globalThis.location ??= { search: '' };
const { game, emit } = await import('../src/game.js'), { Atmosphere } = await import('../src/atmosphere.js'), { World } = await import('../src/world.js');
const { LATE, LONG, keyOf } = await import('../src/sky-hours.js');
const chip = new Proxy({}, { get: (_, k) => (k === 'capabilities' ? { maxTextureSize: 4096, getMaxAnisotropy: () => 1 } : () => null) }), u = value => ({ value });
const atmo = new Atmosphere({ sunElevationDeg: 1.4, sunAzimuthDeg: 20, mieScale: 1.6 }), world = new World(chip, atmo, { shapeSize: 4 }), scene = new THREE.Scene();
scene.environment = {}; world.shapeData.fill(200); world.cloudsOn = false; world.resize(320, 180); world.backdrop = { parent: 1 };
const jet = { scene, studio: false, far: { uCloudTex: u(null), uCloudDist: u(null), uVeilRes: u(new THREE.Vector2(320, 180)) }, skyChanged: () => ({}), group: new THREE.Group() };
Object.assign(game, { renderer: chip, world, atmo, jet, flight: { pos: new THREE.Vector3(25600, 3000, 38400) }, params: new URLSearchParams(''), started: true, paused: false, mode: 'free', combat: { enemies: [], friends: [] } });
let bad = 0; const check = (name, ok) => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', name); };
(await import('../src/scenery.js')).install(); const G = game.scenery, H = G.hours, cam = new THREE.PerspectiveCamera(60, 16 / 9, 1, 80000); cam.position.set(25600, 3000, 38400);
let t = 1, DT = 0.5, whole = false; const frame = () => { t += DT; emit('frame', DT, t); if (whole) world.render(cam, t, 0); else world.onRender(cam, t); }, lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
world.render(cam, t, 0);
const land = scene.children.filter(m => m.geometry?.attributes?.aShade), sum = () => land.map(m => { const a = m.geometry.attributes.aShade.array; let s = 0; for (let i = 0; i < a.length; i += 2) s += a[i]; return s; });
const now = () => ({ el: Math.asin(atmo.sunDir.y) * 180 / Math.PI, sun: lum(atmo.sunIrradiance(0.03)), amb: lum(atmo.ambSky), lut: Float32Array.from(atmo.half, h => THREE.DataUtils.fromHalfFloat(h)), env: scene.environmentIntensity });
const jump = (a, b) => { let m = 0; for (let i = 0; i < a.lut.length; i++) if (i % 4 < 3) m = Math.max(m, Math.abs(a.lut[i] - b.lut[i]) / (a.lut[i] + 0.02)); return { el: Math.abs(a.el - b.el), sun: Math.abs(b.sun / a.sun - 1), amb: Math.abs(b.amb / a.amb - 1), lut: m }; };

for (const name in LATE) {
  G.setSky(name); G.prepareSky(name); emit('begin'); t += 5; DT = 0.02; for (let i = 0; i < 900; i++) frame(); DT = 0.5;      // (fifteen seconds of a flight's frames: the later hour is worked out in small pieces, one a frame, since round 23)
  let was = now(); const first = was, shades = sum(), most = { el: 0, sun: 0, amb: 0, lut: 0 };
  for (let i = 0; i < (LONG + 15) / DT; i++) { frame(); if (i % 2 === 1) { const n = now(), j = jump(was, n); for (const k in most) most[k] = Math.max(most[k], j[k]); was = n; } }
  const end = now(), other = sum(), L = atmo.kept.get(keyOf(name)), moved = shades.filter((s, i) => Math.abs(s - other[i]) > 50).length;
  check(`${name}: the sun goes from ${first.el.toFixed(2)} to ${end.el.toFixed(2)} degrees in ten minutes, at most ${most.el.toFixed(4)} in a second`, Math.abs(end.el - G.hours.o.skies[name].el - LATE[name].up) < 0.01 && most.el < 0.012);
  check(`${name}: light on the land ${(end.sun / first.sun).toFixed(2)} of what it was, sky light ${(end.amb / first.amb).toFixed(2)}, reflections ${(end.env / first.env).toFixed(2)}; in a second at most ${(most.sun * 100).toFixed(2)}%, ${(most.amb * 100).toFixed(2)}%; the sky's colours ${(most.lut * 100).toFixed(2)}% at once`, end.sun / first.sun > 0.6 && end.amb / first.amb > 0.85 && most.sun < 0.005 && most.amb < 0.004 && most.lut < 0.02);
  check(`${name}: the table ends at the later hour's own`, end.lut.every((v, i) => i % 4 === 3 || Math.abs(v - L.lut[i]) <= 0.003 * Math.abs(L.lut[i]) + 1e-3));
  check(`${name}: the hills' shadows have moved on ${moved} of ${land.length} things that bear them`, moved >= Math.min(4, land.length));
}
// what holds the clock, what starts it again, and weather that turns in the middle of it
G.setSky('dusk'); emit('begin'); for (let i = 0; i < 600; i++) frame(); const half = H.k; for (let i = 0; i < 50; i++) world.render(cam, t, 0);
check(`a pause holds it (${half.toFixed(2)} of the way after five minutes)`, Math.abs(half - 0.5) < 0.02 && H.k === half);
const el = now().el; G.setSky('noon'); frame(); check('noon stands still', H.k === 0 && atmo.sunElevation * 57.2958 > 39.9); G.setSky('dusk'); check('back under a sky after photo mode: the hour it was', Math.abs(now().el - el) < 0.01);
DT = 0.1; whole = true; const before = now(); G.changeSky('storm', 20); let worst = 0, was = before; for (let i = 0; i < 260 && G.change.k < 0.05; i++) { frame(); const n = now(); worst = Math.max(worst, jump(was, n).lut, Math.abs(n.el - was.el) / 10); was = n; }
check(`a change of weather begins at the hour it is (${(worst * 100).toFixed(1)}% at most in a frame)`, G.change.k > 0.02 && worst < 0.04);      // (of a frame of a tenth of a second, in the shortest change there is: six tenths of a hundredth in one of a sixtieth. 0.03 until round 39 made the storm's sky a third paler)
for (let i = 0; i < 400; i++) frame(); check('and ends in its own sky', G.sky === 'storm' && !G.change.to && H.k === 0);
DT = 0.5; whole = false; G.setSky('dawn'); for (let i = 0; i < 200; i++) frame(); const k = H.k; emit('end'); game.started = false; check(`a flight that ends puts the sky back (from ${k.toFixed(2)})`, k > 0.05 && H.k === 0 && G.sky === G.homeSky && now().el < 1.5);
G.setSky('dusk', true); game.started = true; emit('begin'); for (let i = 0; i < 200; i++) frame(); emit('begin'); check('a flight begun again begins at the beginning', H.k === 0 && Math.abs(now().el - 1.4) < 0.01);
// what it costs, in processor time
const cost = (n, f) => { const c = process.cpuUsage(); for (let i = 0; i < n; i++) f(i); return process.cpuUsage(c).user / 1000 / n; };
const table = cost(60, i => H._put(0.3 + i / 1000, true)), plain = cost(400, i => H._put(0.3 + i / 1000, false)), parts = []; for (let p = 0; p < H.o.parts; p++) parts.push(cost(12, i => H.o.shade(p, 'dusk', 0.3 + i / 100)));
check(`costs once a second ${plain.toFixed(2)} ms of script, every fifth second ${table.toFixed(2)}, every other second the shadows on one thing, ${Math.max(...parts).toFixed(2)} at most (${(parts.reduce((x, y) => x + y, 0) / parts.length).toFixed(2)} as a rule)`, table < 2.5 && Math.max(...parts) < 4);
console.log(bad ? `${bad} checks FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
