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
let made = 0, freed = 0; const jet = { scene, studio: false, far: { uCloudTex: u(null), uCloudDist: u(null), uVeilRes: u(new THREE.Vector2(320, 180)) }, skyChanged() { made++; return this.scene.environment = this.skyEnv = { userData: { free: () => freed++ } }; }, group: new THREE.Group() };
Object.assign(game, { renderer: chip, world, atmo, jet, flight: { pos: new THREE.Vector3(25600, 3000, 38400) }, params: new URLSearchParams(''), started: true, paused: false, mode: 'free', combat: { enemies: [], friends: [] } });
let bad = 0; const check = (name, ok) => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', name); };
const S = (await import('../src/scenery.js')); S.install(); const G = game.scenery, cam = new THREE.PerspectiveCamera(60, 16 / 9, 1, 80000); cam.position.set(25600, 3000, 38400);
let t = 1; const news = []; (await import('../src/game.js')).on('sky:change', n => news.push(n));
const frames = n => { for (let i = 0; i < n; i++) { t += 1 / 60; emit('frame', 1 / 60, t); world.render(cam, t, i); } };
for (const n of G.skies) { G.setSky(n); frames(3); check(`${n} goes up and is flown under`, G.sky === n && Number.isFinite(world.cloudPass.u.uSunE.value.x) && world.cloudPass.u.uCeiling.value >= 200); }
G.setSky('noon'); news.length = 0; check('the weather can be asked to turn', G.changeSky('storm', 4)); for (let i = 0; i < 20 && !game.scenery.front; i++) frames(30); frames(30);      // (its sky is laid out first, a piece a frame)

const F = game.scenery.front, joined = !!world.meet && !!G.storm.front && G.storm.on; let rain = 0, dry = 0;
for (let i = 0; i < 180; i++) { frames(1); const sh = F.share(cam.position.x, cam.position.z); if (G.front && sh < 0.02) dry = Math.max(dry, G.rain); } cam.position.y = 600; frames(120); rain = G.rain;
check(`and turns along a front (rain ${dry.toFixed(2)} before it, ${rain.toFixed(2)} after), the storm is up, told once (${news})`, joined && dry < 0.05 && rain > 0.3 && G.sky === 'storm' && G.storm.on && !G.storm.front && G.storm.share === 1 && !world.meet && world.cloudDense === 1 && news.join() === 'storm');
cam.position.y = 600; news.length = 0; G.changeSky('rainbow', 4); frames(30); const still = G.rain; check('a second change waits for the first', G.changeSky('noon', 3)); frames(500);
check(`the rain goes out with the front (${still.toFixed(2)}, then ${G.rain}), and the sky after that comes too (${news})`, still > 0.3 && G.rain === 0 && !G.storm.on && G.sky === 'noon' && news.join() === 'rainbow,noon');
// the front that stands comes out to its line as its sky comes up, and goes back from it: nothing at once; dry in the clear, rain under it
{ const wall = () => world.bgPass.u.uFront.value.z; G.setSky('noon'); cam.position.set(25600, 600, 38400); frames(5); G.changeSky('front', 4); for (let i = 0; i < 150 && !(world.wallIn > 0.02 && world.wallIn < 0.98); i++) frames(5); const half = world.wallIn; frames(200); const up = G.sky === 'front' && G.storm.on && !!G.storm.front?.stands && world.wallIn === 1, clear = G.rain, calm = wall() <= 0;
  cam.position.set(37600, 600, 33000); frames(240); check(`the front stands (half way ${half.toFixed(2)}): dry in the clear (${clear}), rain under it (${G.rain.toFixed(2)}), ${G.storm.curtains.geometry.instanceCount} curtains`, up && half < 0.6 && clear === 0 && calm && G.rain > 0.4 && wall() > 0.8);
  G.changeSky('dusk', 4); for (let i = 0; i < 100 && world.wallIn === 1; i++) frames(5); frames(30); const going = world.wallIn; frames(300); check(`and goes with its sky (${going.toFixed(2)} of it left after a quarter)`, going > 0 && going < 1 && G.sky === 'dusk' && !G.storm.on && !G.storm.front && G.rain === 0 && wall() === 0 && (!G.storm.curtains.visible || G.storm.nearby.every(p => p.fair))); }
// from a storm to a front that stands, and back: the rain where he flies goes and comes over seconds, never from one frame to the next
{ cam.position.set(37600, 600, 33000); for (const [from, to] of [['storm', 'front'], ['front', 'storm']]) { G.setSky(from); frames(240); const had = G.rain; let step = 0, least = 9, was = G.rain, thick = -1, jump = 0; G.changeSky(to, 8);
  for (let i = 0; i < 700; i++) { frames(1); step = Math.max(step, Math.abs(G.rain - was)); was = G.rain; least = Math.min(least, G.rain); const k = Math.max(0, ...G.storm.nearby.map(p => p.k)); if (thick >= 0 && G.front) jump = Math.max(jump, Math.abs(k - thick)); thick = k; }
  check(`${from} to ${to}: rain ${had.toFixed(2)}, ${least.toFixed(2)} half way, ${G.rain.toFixed(2)} after; at most ${step.toFixed(3)} from one frame to the next, a curtain ${jump.toFixed(2)}`, had > 0.3 && least < 0.12 && G.rain > 0.3 && step < 0.12 && jump < 0.45 && G.sky === to); }
  G.setSky('dusk'); frames(5); cam.position.set(25600, 600, 38400); }
cam.position.y = 3000; G.changeSky('dawn', 6); frames(90); emit('end'); check('a flight that ends half way goes back to its own sky', G.sky === G.homeSky && world.cloudDense === 1); frames(120); check('and stays there', G.sky === G.homeSky);
cam.position.set(25600, 1900, 38400); let wet = 0; G.setSky('overcast'); for (let i = 0; i < 40; i++) { cam.position.x += 400; frames(6); wet = Math.max(wet, G.wet); } check(`through the overcast deck the glass gets wet (${wet.toFixed(2)})`, wet > 0.2 && G.rain === 0);
// two layers at two heights: the land looks through the lower one all the while, its shadows come down slowly, a storm's rain keeps to the storm's own base
{ const T = game.scenery.trees?.u ?? null, u = T ?? {}; G.setSky('mist'); frames(3); G.changeSky('dawn', 4); frames(200); const a = [u.uCloudLow?.value, u.uShadeLow?.value, !!world.meet?.split]; frames(200);
  G.setSky('dawn'); frames(3); G.changeSky('storm', 4); frames(180); const b = G.storm.low; frames(200);
  check(`mist gives way to dawn along a front (land veiled from ${a[0]} m, shadows from ${Math.round(a[1])} m), and dawn to the storm, whose rain falls from ${b} m`, a[2] && (!T || a[0] === 25 && a[1] > 25 && a[1] < 4000) && b === 950 && G.sky === 'storm' && !world.meet); }
// reflections: only the home sky's, the one that is up and (while a flight lasts) those the weather turned to are kept
emit('end'); frames(2); for (const n of G.skies) { G.setSky(n); frames(1); } check(`every sky's reflections but two are given back (${made} made, ${freed} freed)`, made - freed <= 2 && made > 6);
// the cold north: snow under an overcast and in a storm, none elsewhere; the northern lights on a clear night
const N = G.north, over = (n, x, z, y = 600) => { cam.position.set(x, y, z); G.setSky(n, true); frames(150); };
over('overcast', N.x, N.z); check(`an overcast lets snow fall over the north (${G.snow.toFixed(2)}), and no rain`, G.snow > 0.25 && G.rain === 0 && G.gust.k === 0 && G.storm.drops.visible && G.storm.curtains.visible && world.haze.value > 1.5e-4);
frames(1); cam.position.set(25600, 600, 38400); frames(900); check('and not far from it, where the air is clear again', G.snow === 0 && world.haze.value === 4.6e-5 && world.field.uMurk.value.w === 0 && !G.storm.curtains.visible);
over('storm', N.x, N.z); check(`a storm's rain is snow there (${G.snow.toFixed(2)}, rain ${G.rain.toFixed(2)})`, G.snow > 0.25 && G.rain < 0.01 && G.storm.on);
over('storm', 25600, 38400); frames(700); check('and rain at the start', G.rain > 0.3 && G.snow < 0.01 && world.haze.value < 5e-5);
over('noon', N.x, N.z); check('no snow under a clear sky', G.snow === 0 && world.haze.value === 4.6e-5);
const plain = () => G.storm && atmo.ambSky[1]; let land = null; scene.traverse(o => { if (!land && o.material?.uniforms?.uAmbK) land = o.material.uniforms; });
over('night', N.x, N.z); check(`the northern lights colour the snow (${(land.uAmbSky.value.y / plain()).toFixed(1)} times as green)`, world.bgPass.u.uNorthK.value > 0.1 && land.uAmbSky.value.y > 1.5 * plain());
over('night', 25600, 38400); check('and not the land at the start', world.bgPass.u.uNorthK.value > 0.02 && Math.abs(land.uAmbSky.value.y - plain()) < 1e-6);
over('dusk', N.x, N.z); check('and are gone by day', world.bgPass.u.uNorthK.value === 0 && !world.aurora.rt);
console.log(bad ? `${bad} checks FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
