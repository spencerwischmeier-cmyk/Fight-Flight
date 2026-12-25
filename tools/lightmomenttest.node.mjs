// Light from what happens (src/moment.js), without a browser: who gets the aircraft's one point light, when lightning takes the
// sun's place, and what the sea and the clouds are told. (The shaders themselves: tools/glsltest.node.mjs, tools/skysoft.mjs.)
import * as THREE from 'three';
import { Moment, MOMENT, blastAt } from '../src/moment.js';
let failed = 0; const check = (what, ok, extra = '') => { if (!ok) failed++; console.log(`${ok ? 'PASS' : 'FAIL'} ${what}${extra ? ' (' + extra + ')' : ''}`); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const setup = (h = 50) => {
  const group = new THREE.Group(); group.position.set(1000, h, 2000);
  const jet = { group, atmo: { sunDir: V(0.3, 0.8, 0.5).normalize() }, burn: new THREE.PointLight(0xffffff, 0, 13, 1.6), eye: V(0, 0.9, -5), groundY: 0 };
  const world = { sunAtCamera: [0.5, 0.5, 0.5], cloudPass: { u: { uFlash: { value: new THREE.Vector4(0, 0, 0, 0) } } }, cloudAt: () => 0 };
  const combat = { now: 10, flashT: 0, gunN: 0, gunAt: V(1, 0, -7), parts: Array.from({ length: 8 }, () => ({ alive: false, kind: '', pos: V(0, 0, 0), age: 0, life: 1, s0: 1, seed: Math.random() * 7 })), missiles: [{ alive: false, lit: true, litAt: 0, pos: V(0, 0, 0), dir: V(0, 0, -1), shape: 'short' }] };
  const m = new Moment(), camera = { position: V(1000, h + 5, 2020) };
  const go = (fire = 0, more = {}) => { jet.burn.intensity = fire; jet.burn.position.set(1000, h, 2008); m.update({ jet, world, combat, camera, burnAt: V(1000, h, 2008), fire, inside: false, dt: 1 / 60, ...more }); };
  return { jet, world, combat, m, go };
};
{ let last = 9, down = true; for (let t = 0.0; t < 1.3; t += 0.01) { const k = blastAt(t); if (k > last + 1e-9) down = false; last = k; } check('a blast is brightest at once, fades without a flicker and is gone in 1.1 s', down && blastAt(0) > 1 && blastAt(1.11) === 0); }
{ const s = setup(); s.go(50); check('the burner alone: the point light is left where it was', s.jet.burn.intensity === 50 && s.jet.burn.position.z === 2008 && s.jet.burn.distance === 13); check('...and the sea low under it is told', MOMENT.uMoAc.value.x > 0 && MOMENT.uMoBc.value.x === 0); check('...but no cloud is, in clear air', MOMENT.uMoK.value.x === 0); }
{ const s = setup(2000); s.go(50); check('high up the sea is not asked to work it out', MOMENT.uMoAc.value.x === 0); s.world.cloudAt = () => 0.5; s.m.look = 0; s.go(50); check('inside a cloud the burner lights it', MOMENT.uMoK.value.x > 0 && MOMENT.uMoAc.value.x > 0); }
{ const s = setup(), p = s.combat.parts[3]; Object.assign(p, { alive: true, kind: 'glare', age: 0, s0: 60 }); p.pos.set(1000, 90, 1900); s.go(50);
  const b = s.jet.burn, d2 = p.pos.distanceToSquared(s.jet.group.position); check('a blast a hundred metres off outshines the burner', b.position.z === 1900 && b.distance === 0 && b.intensity / d2 > 0.8, (b.intensity / d2).toFixed(2));
  check('...and the sea under it is lit', MOMENT.uMoBc.value.x > 1000); p.alive = false; s.combat.now += 0.5; s.go(50); check('its fireball glows on after the flash is over', MOMENT.uMoBc.value.x > 200);
  s.combat.now += 1; s.go(50); check('then the point light goes back to the burner', b.position.z === 2008 && b.intensity === 50 && b.distance === 13 && b.decay === 1.6 && Math.abs(b.color.g - 0.56) < 1e-6); check('...and the sea is dark again', MOMENT.uMoBc.value.x === 0);
  s.combat.now = 1; s.go(0); check('a clock put back (a new sortie) lights nothing', MOMENT.uMoBc.value.x === 0); }
{ const s = setup(), p = s.combat.parts[0]; Object.assign(p, { alive: true, kind: 'glare', s0: 60 }); p.pos.set(1000, 50, 1900); s.go(0); const a = s.jet.burn.intensity; s.m.update; s.combat.parts[0].age = 0; s.go(0, { feel: 0 }); check('flashes are calmer for whoever asked for that', s.jet.burn.intensity < a * 0.5); }
{ const s = setup(), q = s.combat.missiles[0]; Object.assign(q, { alive: true, litAt: 9.9 }); q.pos.set(1002, 48, 1996); s.go(24); check("a missile's motor lights the belly it leaves", s.jet.burn.position.y < 49 && s.jet.burn.intensity > 60); q.pos.z -= 600; s.go(24); check('...until it is away', s.jet.burn.position.z === 2008); }
{ const s = setup(); s.combat.flashT = 10.04; s.go(0); const a = s.jet.burn.intensity; check('the gun lights the nose', a > 2); s.combat.flashT = 0; s.go(0); check('...without going dark between two rounds', s.jet.burn.intensity > a * 0.5);
  s.combat.flashT = 10.04; s.go(60); check('from outside a lit burner keeps the point light while the gun fires', s.jet.burn.distance === 13); s.go(60, { inside: true }); check('...from the seat the gun has it, between the pilot and the panel, where it falls on what is seen', s.jet.burn.distance === 0 && (q => q.z < s.jet.eye.z - 0.2 && q.z > s.jet.eye.z - 0.75 && q.y > s.jet.eye.y)(s.jet.group.worldToLocal(s.jet.burn.position.clone()))); }
{ const s = setup(), F = s.world.cloudPass.u.uFlash.value; s.go(0); check('no stroke: the light is the sun', s.m.struck === 0 && s.m.light[0] === 0.5 && s.m.sun.y > 0.7);
  F.set(3500, 2600, 2000, 1); s.go(0); check('a stroke near takes the sun\'s place', s.m.struck > 0 && s.m.light[2] > 2 && s.m.sun.x > 0.5, s.m.light.map(v => v.toFixed(1)).join(' ')); check('...and lays a road on the sea', MOMENT.uMoBc.value.z > 1e7);
  F.set(26000, 2600, 2000, 1); s.go(0); check('one beyond the horizon does not', s.m.struck === 0);
  s.world.sunAtCamera = [9, 9, 9]; F.set(3500, 2600, 2000, 0.3); s.go(0); check('nor does one the sun outshines', s.m.struck === 0); }
{ const s = setup(); s.go(50, { studio: true }); check('none of it in the showroom', s.m.light[0] === 0.5 && MOMENT.uMoAc.value.x === 0 && MOMENT.uMoBc.value.x === 0); }
{ const s = setup(); for (let i = 0; i < 300; i++) s.go(50); const g = globalThis.gc; if (g) g(); const a = process.memoryUsage().heapUsed; const t = performance.now(); for (let i = 0; i < 20000; i++) s.go(50); const us = (performance.now() - t) / 20; console.log(`     (${us.toFixed(1)} thousandths of a millisecond a frame, about ${Math.max(0, (process.memoryUsage().heapUsed - a) / 20000).toFixed(0)} bytes kept)`); }
console.log(failed ? `light moment: ${failed} FAILED` : 'light moment: all passed'); process.exit(failed ? 1 : 0);
