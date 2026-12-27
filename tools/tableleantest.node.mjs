// Does the hologram table give up what is only there for the room when a phone cannot keep up, and only when that helps? No page. usage: node tools/tableleantest.node.mjs
import * as THREE from 'three';
const { standScenery, standPage, page, missions } = await import('./tableworld.mjs'); standPage(); globalThis.innerWidth = 844; globalThis.innerHeight = 390;
const { game } = await import('../src/game.js'), { installTable } = await import('../src/briefing-table.js');
game.scenery = standScenery(); game.progress = { selected: { jet: 'sf26' } }; game.started = false; let briefed = null; game.missions = { get briefed() { return briefed; } };
const mk = () => installTable({ renderer: { autoClear: true, setRenderTarget() {}, render() {}, compile() {} }, world: { width: 844, height: 390, hdr: null }, post: { look() {}, render() {}, final: { u: { uSunGlare: { value: new THREE.Vector4() }, uHeat: { value: new THREE.Vector4() }, uStrain: { value: 0 } } } } });
let bad = 0;
for (const [name, f, want] of [['at sixty all of it stays', () => 1 / 60, '0'], ['at thirty whatever is drawn it is tried once, and all of it comes back', () => 1 / 30, '0 1 0'], ['where each step helps it goes on until it keeps up', l => [0.030, 0.025, 0.020, 0.017][l], '0 1 2']]) { const T = mk(); briefed = missions[5]; const seen = []; for (let t = 0; t < 30;) { const d = f(T.lean); T.ready(); T.draw(d); t += d; if (seen.at(-1) !== T.lean) seen.push(T.lean); } const ok = seen.join(' ') === want; if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : seen.join(' ')); briefed = null; for (let k = 0; k < 60; k++) { T.ready(); T.draw(0.05); } }
console.log(bad ? `${bad} FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
