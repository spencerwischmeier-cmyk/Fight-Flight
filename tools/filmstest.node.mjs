// In the films the picture stands alone (index.html, "The films"): that the rule names every film and all of the display, that a landing puts
// the page in and out of its two (`rolling`, `wreck`), and that a medal won by the landing is told on its card. Plain Node:  node tools/filmstest.node.mjs
import * as THREE from 'three';
import fs from 'fs';
let fails = 0; const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const css = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8'), at = css.indexOf('/* The films'), rule = css.slice(css.indexOf('*/', at), css.indexOf('body.rolling .tools{', at));
check('the rule names the films and the display', at > 0 && ['film', 'killcam', 'rolling', 'wreck'].every(k => rule.includes(`body.${k}`)) && ['.hud', '#hudc', '#objective', '#school', '#toast', '.pads', '.steer', '.tools'].every(k => rule.includes(k)));
const el = () => { const set = new Set(); return { hidden: true, textContent: '', dataset: {}, style: {}, classList: { add: (...a) => a.forEach(k => set.add(k)), remove: (...a) => a.forEach(k => set.delete(k)), contains: k => set.has(k), toggle() {} }, addEventListener() {} }; };
const page = {}, body = el(); globalThis.document = { hidden: false, body, getElementById: id => (id.startsWith('land') ? page[id] ??= el() : null), addEventListener() {} };
Object.defineProperty(globalThis, 'navigator', { value: { getGamepads: () => [] }, configurable: true, writable: true });
const { Flight } = await import('../src/flight.js'), { game, emit } = await import('../src/game.js'), { AIRFRAMES } = await import('../src/airframes.js'), { buildAircraft } = await import('../src/aircraft/index.js');
const { LAND, flare, makeLanding } = await import('../src/landing.js');
const flight = new Flight({ pos: [30000, 2000, 30000] }), combat = { player: { dead: false, invuln: 0 }, missiles: [], level: { id: 'normal' }, now: 0, alive: 0, waveTimer: 6, reset() {}, _spawn() {}, groundBlast() {} };
Object.assign(game, { flight, combat, started: true, paused: false, mode: 'mission', scenery: { base: { x: 0, y: 30, z: 0, heading: 0, length: 1600 }, heightAt: (x, z) => (Math.abs(x) < 900 && Math.abs(z) < 900 ? 30 : 0) }, toast() {}, progress: { earn() {} }, end() {} });
const L = makeLanding({ game, flight, camera: new THREE.PerspectiveCamera(), jet: { model: buildAircraft(AIRFRAMES[0].id), scene: new THREE.Scene(), inputs: { gearNow() {} } }, combat, world: {}, sound: {}, controls: { on: {} }, rig: { mode: 'chase' } });
const D = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, targetHold: false }, has = k => body.classList.contains(k);
const pilot = A => ({ ...still, x: clamp((clamp(-A.v / 380, -0.25, 0.25) - A.psi) * 5 - A.bank, -1, 1), y: clamp(((A.h < 13 ? flare(A.h) : -LAND.slope - clamp(A.off, -3, 4) * D) - A.gam) * 12, -1, 1), brake: A.spd > A.ref + 5 ? 0.6 : 0 });
const run = (hands, until) => { for (let i = 0; i < 9000 && L.on && !until(L.run); i++) L.step(1 / 60, hands(L.run)); };
check('a landing begins', L.offer({ why: 'mission' }) && L.begin() && has('landing') && !has('rolling'));
run(pilot, A => A.phase === 'roll' && A.since > 0.3); const rows = page['land-rows'].textContent; check('on the runway the display goes, the card comes', has('rolling') && !page['land-card'].hidden && /Speed/.test(rows), rows);
emit('medal', { name: 'Home again' }); emit('medal', { name: 'Dead level' }); check('its medals are on the card, on a line of their own', page['land-rows'].textContent === `${rows}\nMedal: Home again, Dead level`, JSON.stringify(page['land-rows'].textContent));
run(pilot, () => false); check('all of it back afterwards', !L.on && !has('landing') && !has('rolling') && !has('wreck') && page['land-card'].hidden);
emit('medal', { name: 'Another' }); check('a medal won in the air is not', !page['land-rows'].textContent.includes('Another'));
L.offer({ why: 'mission' }); L.begin(); run(() => ({ ...still, y: -1 }), A => A.phase === 'crash'); check('a wreck: the display goes at once', L.on && has('wreck')); run(() => still, () => false); check('...and is back after it', !L.on && !has('wreck'));
console.log(fails ? `${fails} FAILED` : 'all passed'); process.exit(fails ? 1 : 0);
