// Seen or not seen over the edge of the trees (src/unseen.js), over the real delta: under the edge nobody has him, over it they do, a little over it slowly; herons; an eye that follows somebody; words.   usage: node tools/mouthsunseen.node.mjs
import * as THREE from 'three';
import { Unseen, EDGE } from '../src/unseen.js';
import { it, MID } from './mouthsland.mjs';
let bad = 0; const check = (n, ok, more = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', n, ok ? '' : more); }, dt = 1 / 60;
const said = [], C = { player: { pos: new THREE.Vector3(), dead: false }, now: 0, landBetween: it.landBetween }, J = level => ({ C, level, mid: [0, 0], goal: { x: MID, z: MID }, tell: { toast: t => said.push(t), beep() {} }, here: (x, z, y = 0, out = new THREE.Vector3()) => out.set(MID + x, y, MID + z), land: (x, z) => it.heightAt(x, z), thing: () => null });
const river = [-3300, 2100], bank = [-3000, 3000], tower = { x: -4400, z: 2600, name: 'Tower' }, at = (x, z, up) => { C.player.pos.set(MID + x, it.heightAt(MID + x, MID + z) + up, MID + z); };
const secs = (E, most = 60) => { let t = 0, by = null; while (t < most && !(by = E.update(dt))) { t += dt; C.now += dt; } return by ? t : Infinity; };
for (const lv of ['easy', 'normal', 'hard']) {
  const E = new Unseen(J(lv), { eyes: [tower] }); at(...river, 22); check(`${lv}: twenty-two metres over the river nobody ever sees him`, secs(E, 60) === Infinity && E.under && E.word === 'Under the trees', E.over);
  at(...river, 300); const high = secs(E), F = new Unseen(J(lv), { eyes: [tower] }); at(...river, 78 + (lv === 'easy' ? 12 : 0)); const low = secs(F); check(`${lv}: high over the trees he is found in ${high.toFixed(1)} s, just over them in ${low.toFixed(1)} s`, high > 1.5 && high < 5.5 && low > high * 1.5, `${high} ${low}`);
}
{ const E = new Unseen(J('normal'), { eyes: [tower] }); at(...river, 300); secs(E); check('once found he has some seconds, and it begins again from nothing', E.m === 0 && E.rest > EDGE.rest - 1); at(...river, 300); let t = 0; while (E.m < 0.6 && t < 30) { E.update(dt); t += dt; } at(...river, 20); let u = 0; while (E.m > 0 && u < 30) { E.update(dt); u += dt; } check(`down again they forget him (${u.toFixed(1)} s)`, u < 6); }
{ const E = new Unseen(J('normal'), { eyes: [tower], herons: [{ x: river[0] + 40, z: river[1] }] }); at(...river, 20); for (let i = 0; i < 300; i++) E.update(dt); check('herons go up from under him, and everybody looks', E.herons[0].up && E.m >= 0 && said.some(t => /Herons/.test(t))); const m = Math.max(...said.map(t => t.length)); check('its notices fit', m <= 36, said.join(' | ')); }
{ const e = { alive: true, pos: new THREE.Vector3(MID + river[0] + 700, 400, MID + river[1]), mood: null }, E = new Unseen(J('normal'), { eyes: [{ e, name: 'Patrol', reach: 2300 }] }); at(...river, 260); check('a patrol sees him where it is', secs(E) < 6); e.alive = false; E.update(dt); check('and is gone when it is down', E.eyes.length === 0); }
{ const E = new Unseen(J('normal'), { eyes: [{ x: river[0], z: river[1] + 350, h: 12, low: 600, name: 'Boat' }] }); at(...river, 20); const t = secs(E); check(`a boat near by sees him under the edge as well (${t.toFixed(1)} s)`, t < 12); }
void bank; console.log(bad ? `${bad} FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
