// The northern lights (src/aurora.js) without a browser: where they stand, that no seam shows, and that they cost nothing elsewhere.
import * as THREE from 'three';
import { stand, lightAt, Aurora, SLICES, MAP_H } from '../src/aurora.js';
import { NORTH } from '../src/north.js';
import { SKIES } from '../src/sky.js';
import { makeSkyClouds } from '../src/sky-clouds.js';
let bad = 0; const ok = (name, yes, more = '') => { console.log(`${yes ? 'PASS' : 'FAIL'} ${name}${more ? ` (${more})` : ''}`); if (!yes) bad++; };

const over = stand(NORTH.x, NORTH.z), start = stand(25600, 38400);
ok('full strength over the north', over.k > 0.99, over.k.toFixed(2));
ok('a faint hint from the start, to the north of it', start.k > 0.2 && start.k < 0.6 && start.z > 20, `${start.k.toFixed(2)}, ${start.z.toFixed(0)} km`);
ok('they light the ground there and not at the start', lightAt(over.k, 3) > 0.5 && lightAt(start.k, 3) === 0);
let jump = 0, jumpAt = 0, wrong = 0;
for (let x = 0; x < 65536; x += 4096) {
  let was = stand(x, 0);
  for (let z = 64; z <= 65536; z += 64) {
    const a = stand(x, z), d = Math.abs(a.k - was.k); if (d > jump) { jump = d; jumpAt = z; }
    if (Math.abs(a.z - was.z) > 1 && Math.max(a.k, was.k) > 0.004) wrong++;      // (the curtains may only change places while they are out)
    was = a;
  }
}
ok('strength never jumps', jump < 0.02, `${jump.toFixed(4)} at ${jumpAt}`);
ok('they are out where the nearest north changes sides', wrong === 0);

const drawn = []; let freed = 0;
const renderer = { compileAsync: () => Promise.resolve() }, world = { renderer, noise: null, bgPass: { u: { uNorth: { value: null }, uNorthK: { value: 0 } } } };
const A = new Aurora(world); A.pass.render = (r, rt) => { rt.dispose = () => freed++; drawn.push([rt.scissor.y, rt.scissor.w, rt.texture.generateMipmaps]); };
const eye = new THREE.Vector3(NORTH.x, 1000, NORTH.z), k = () => world.bgPass.u.uNorthK.value;
A.update(eye, 1, 0); ok('nothing drawn by day', drawn.length === 0 && k() === 0 && !A.building);
A.update(eye, 1, 1); ok('nothing until the shader is built', drawn.length === 0 && k() === 0);
await 0; await 0;
A.update(eye, 1, 1); ok('the first picture is whole', drawn.length === 1 && drawn[0][1] === MAP_H && k() > 0);
for (let i = 0; i < SLICES; i++) A.update(eye, 2, 1);
ok('then a slice a frame, its smaller copies once a round', drawn.length === 1 + SLICES && drawn.slice(1).every(d => d[1] === MAP_H / SLICES) && drawn.slice(1).filter(d => d[2]).length === 1 && new Set(drawn.slice(1).map(d => d[0])).size === SLICES);
A.update(eye, 3, 0.5); ok('half a night, half the light', Math.abs(k() - 0.085) < 0.002);
A.update(eye, 4, 0); ok('gone with the night, and its memory given back', k() === 0 && A.light === 0 && freed === 1 && !A.rt);

// the sky over the north is clear on such a night
const N = 512, solid = { cov: new Float32Array(N * N).fill(1), top: new Float32Array(N * N).fill(1), N }, noise = { N: 8, data: new Uint8Array(256).fill(128) };
const m = makeSkyClouds(SKIES.night.cloud, solid, noise), at = (x, z) => m.data[(Math.floor(z / 128) * N + Math.floor(x / 128)) * 4];
ok('no cloud over the north at night', at(NORTH.x, NORTH.z) === 0 && at(NORTH.x - 9000, NORTH.z + 9000) === 0 && at(20000, 45000) > 100);
console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
