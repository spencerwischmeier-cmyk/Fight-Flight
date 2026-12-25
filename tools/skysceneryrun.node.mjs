// The real scenery.js with the real world and atmosphere, behind stand-ins for the graphics chip and the jet: every sky is put up, one is
// turned slowly into another, a flight ends half way through. Slow (a minute on a busy machine), so not one of the quick checks.
// usage: node tools/skysceneryrun.node.mjs
import * as THREE from 'three';
globalThis.window ??= globalThis; globalThis.location ??= { search: '' };
const { game, emit } = await import('../src/game.js'), { Atmosphere } = await import('../src/atmosphere.js'), { World } = await import('../src/world.js');
const chip = new Proxy({}, { get: (_, k) => (k === 'capabilities' ? { maxTextureSize: 4096, getMaxAnisotropy: () => 1 } : () => null) }), u = value => ({ value });
const atmo = new Atmosphere({ sunElevationDeg: 1.4, sunAzimuthDeg: 20, mieScale: 1.6 }), world = new World(chip, atmo, { shapeSize: 4 }), scene = new THREE.Scene();
scene.environment = {}; world.shapeData.fill(200);      // (the stand-in draws no noise: clouds solid all through)
world.cloudsOn = false; world.resize(320, 180); world.backdrop = { parent: 1 };
const jet = { scene, studio: false, far: { uCloudTex: u(null), uCloudDist: u(null), uVeilRes: u(new THREE.Vector2(320, 180)) }, skyChanged: () => ({}), group: new THREE.Group() };
Object.assign(game, { renderer: chip, world, atmo, jet, flight: { pos: new THREE.Vector3(25600, 3000, 38400) }, params: new URLSearchParams(''), started: true, paused: false, mode: 'free', combat: { enemies: [], friends: [] } });
let bad = 0; const check = (name, ok) => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', name); };
const S = (await import('../src/scenery.js')); S.install(); const G = game.scenery, cam = new THREE.PerspectiveCamera(60, 16 / 9, 1, 80000); cam.position.set(25600, 3000, 38400);
let t = 1; const news = []; (await import('../src/game.js')).on('sky:change', n => news.push(n));
const frames = n => { for (let i = 0; i < n; i++) { t += 1 / 60; emit('frame', 1 / 60, t); world.render(cam, t, i); } };
for (const n of G.skies) { G.setSky(n); frames(3); check(`${n} goes up and is flown under`, G.sky === n && Number.isFinite(world.cloudPass.u.uSunE.value.x) && world.cloudPass.u.uCeiling.value >= 200); }
G.setSky('noon'); news.length = 0; check('the weather can be asked to turn', G.changeSky('storm', 4)); frames(60);
const F = game.scenery.front, joined = !!world.meet && !!G.storm.front && G.storm.on; let rain = 0, dry = 0;
for (let i = 0; i < 180; i++) { frames(1); const sh = F.share(cam.position.x, cam.position.z); if (G.front && sh < 0.02) dry = Math.max(dry, G.rain); } cam.position.y = 600; frames(120); rain = G.rain;
check(`and turns along a front (rain ${dry.toFixed(2)} before it, ${rain.toFixed(2)} after), the storm is up, told once (${news})`, joined && dry < 0.05 && rain > 0.3 && G.sky === 'storm' && G.storm.on && !G.storm.front && G.storm.share === 1 && !world.meet && world.cloudDense === 1 && news.join() === 'storm');
cam.position.y = 600; news.length = 0; G.changeSky('rainbow', 4); frames(30); const still = G.rain; check('a second change waits for the first', G.changeSky('noon', 3)); frames(500);
check(`the rain goes out with the front (${still.toFixed(2)}, then ${G.rain}), and the sky after that comes too (${news})`, still > 0.3 && G.rain === 0 && !G.storm.on && G.sky === 'noon' && news.join() === 'rainbow,noon');
cam.position.y = 3000; G.changeSky('dawn', 6); frames(90); emit('end'); check('a flight that ends half way goes back to its own sky', G.sky === G.homeSky && world.cloudDense === 1); frames(120); check('and stays there', G.sky === G.homeSky);
cam.position.set(25600, 1900, 38400); let wet = 0; G.setSky('overcast'); for (let i = 0; i < 40; i++) { cam.position.x += 400; frames(6); wet = Math.max(wet, G.wet); } check(`through the overcast deck the glass gets wet (${wet.toFixed(2)})`, wet > 0.2 && G.rain === 0);
console.log(bad ? `${bad} checks FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
