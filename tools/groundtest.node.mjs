// The ground of the airfield (src/base-ground.js, base-lamps.js): what it costs, whether the red and white boxes tell the truth about the
// way down the landing asks for, the wet, the jet's shadow. Plain Node.   usage: node tools/groundtest.node.mjs
import * as THREE from 'three';
import fs from 'node:fs';
import { FIELD, SLOPE_LAMPS, approachBars, layoutBase, builder, fieldLamps } from '../src/base.js';
import { GROUND, stepGround } from '../src/base-ground.js';
import { GRASS, FieldGround, lampJobs } from '../src/base-lamps.js';
import { LAND } from '../src/landing.js';
let fails = 0;
const check = (ok, what) => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', what); };
const field = layoutBase({ x: 38000, z: 31280, height: 27, heading: -0.785 }), ground = () => 27;

// the boxes: on the way down two are white and two red; a degree too high all white, a degree too low all red
const seen = deg => SLOPE_LAMPS.map(([u, , a]) => { const far = 2000, up = far * Math.tan(deg * Math.PI / 180), aim = -FIELD.runL + LAND.aim; return Math.atan2(up, far + u - aim) * 180 / Math.PI > a; });
const slope = LAND.slope * 180 / Math.PI, white = d => seen(d).filter(Boolean).length;
check(white(slope) === 2 && white(slope + 0.9) === 4 && white(slope - 0.9) === 0 && white(slope + 0.3) === 3 && white(slope - 0.3) === 1, `red and white boxes: ${white(slope)} white on the way down of ${slope.toFixed(1)} degrees, ${white(slope + 0.3)} a little high, ${white(slope - 0.3)} a little low`);
check(SLOPE_LAMPS.every(([u, v]) => v < -FIELD.runW - 8 && v > FIELD.taxiV + FIELD.taxiW), 'they stand on the grass between runway and taxiway');
const list = fieldLamps(field, ground), boxes = list.filter(l => l[7] < 0);
check(boxes.length === 4 && list.filter(l => l[8] >= 20).length > 30, `${list.length} lamps, 4 of them boxes, ${list.filter(l => l[8] >= 10).length} that look along the runway`);

// what the lamps' shapes cost, and that none stands where wheels go
const b = builder(); let longest = 0; for (const j of lampJobs(b, field, ground)) { const t = process.cpuUsage(); j(); const c = process.cpuUsage(t); longest = Math.max(longest, (c.user + c.system) / 1000); }
const grass = GRASS.boxes.reduce((s, x) => s + x[1], 0) * GRASS.blades * 3, tris = b.idx.length / 3;
check(tris < 17000 && grass < 55000 && b.pos.length / 3 < 65536, `lamps ${tris} triangles, grass ${grass}; the longest piece took ${longest.toFixed(1)} ms of processor time`);
let on = 0; for (let i = 0; i < b.pos.length; i += 3) { const x = b.pos[i] - field.x, z = b.pos[i + 2] - field.z, u = x * field.ax + z * field.az, v = z * field.ax - x * field.az; if (Math.abs(u) < FIELD.runL && Math.abs(v) < FIELD.runW + 1) on++; }
check(on === 0 && b.pos.every(Number.isFinite), 'none of it stands on the runway');
check(approachBars().every(([, y], i, a) => i === 0 || Math.abs(y - a[i - 1][1]) < 0.3), 'the approach lights stand level, one bar with the next');

// it gets wet, stays wet, dries; and the jet's shadow is where the jet is
const say = { field, sun: new THREE.Vector3(0.6, 0.5, 0.2).normalize(), smooth: false, flying: true, combat: null, renderer: null, size: { length: 16, span: 11 } };
const flight = { pos: new THREE.Vector3(field.at(-300, 2).x, 27 + 12.1, field.at(-300, 2).z), quat: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.785 - Math.PI / 2, 0)), path: new THREE.Vector3(1, 0, 0), speed: 70, gear: 1, pitch: 0 };
let t = 0; const run = (sky, s) => { for (let k = 0; k < s * 30; k++) stepGround({ ...say, time: (t += 1 / 30), sky, rain: 1, flight }); return GROUND.uWetGround.value; };
stepGround({ ...say, time: 0, sky: 'storm', rain: 1, flight, flying: false });
check(GROUND.uWetGround.value === 1 && GROUND.uRainHere.value > 0.3, 'behind the title a storm is wet at once');
const later = run('noon', 60), dry = run('noon', 130), half = run('storm', 10);
check(later > 0.5 && later < 0.8 && dry === 0 && half > 0.2 && half < 0.5, `after rain it dries in three minutes (${later.toFixed(2)} after one), and is wet again in half a minute (${half.toFixed(2)} after ten seconds)`);
const J = GROUND.uJetAt.value, W = GROUND.uJetWay.value;
check(Math.abs(J.x + 300) < 0.01 && Math.abs(J.y - 2) < 0.01 && Math.abs(J.z - 10) < 0.01 && J.w === 1 && W.x > 0.99, `the shadow is under the jet (${J.x.toFixed(1)}, ${J.y.toFixed(1)}, ${J.z.toFixed(1)} m up), pointing along the runway`);
flight.pos.y = 2000; run('noon', 0.1); check(J.w === 0, 'and gone when it is high');
flight.pos.y = 29.1; run('storm', 30); let puffs = 0; say.combat = { _spawn(kind, p) { if (kind === 'puff' && Number.isFinite(p.x + p.y + p.z)) puffs++; } }; flight.gearNow = 1;
for (let k = 0; k < 60; k++) stepGround({ ...say, time: (t += 1 / 60), sky: 'storm', rain: 1, flight, gear: GEAR() });
function GEAR() { return GEAR.g ??= [{ x: 0, y: -2.1, z: -5 }, { x: -1.6, y: -2.1, z: 1.4 }, { x: 1.6, y: -2.1, z: 1.4 }]; }
check(puffs > 20 && puffs < 80, `wheels on a wet runway throw up ${puffs} puffs of spray a second`);

// the meshes, with a stand-in scene: nothing on "Smoothest" but the lamps
const u = v => ({ value: v }), shared = Object.fromEntries(['uSunDir', 'uSunLow', 'uAmbSky', 'uTime', 'uSunK', 'uAmbK', 'uFill'].map(k => [k, u(1)]));
const G = new FieldGround({ scene: new THREE.Scene(), field, ground, material: new THREE.ShaderMaterial(), shared }); for (const j of G.tasks) j(); G.shade(1, 1);
const cam = new THREE.PerspectiveCamera(50, 2, 1, 1000), at = field.at(-200, 27); cam.position.set(at.x, 29.1, at.z);
G.update(cam, field.x - at.x, field.z - at.z, true, false, 'noon'); const near = G.grass.visible && G.lamps.visible && Math.abs(G.u.uCam.value.x + 200) < 0.01 && Math.abs(G.u.uCam.value.z - 27) < 0.01;
G.update(cam, field.x - at.x, field.z - at.z, true, true, 'noon'); const smooth = !G.grass.visible && G.lamps.visible; cam.position.y = 80; G.update(cam, field.x - at.x, field.z - at.z, true, false, 'noon');
check(near && smooth && !G.grass.visible, 'grass only near the ground, and never on "Smoothest"');
for (const f of ['runway', 'apron', 'grass', 'gravel']) if (!fs.existsSync(new URL(`../art/${f}.webp`, import.meta.url))) check(false, `art/${f}.webp is there`);
console.log(fails ? `${fails} FAILED` : 'all passed'); process.exit(fails ? 1 : 0);
