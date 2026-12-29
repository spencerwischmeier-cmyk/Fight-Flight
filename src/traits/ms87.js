// MS-87 Marlinspike, SCOPE: held, he looks through the gun's own eye, four times nearer, and his hands go four times as fine; let go, it fires one shell, six kilometres, flat as a rule. Six shells, one back every eight seconds.
import * as THREE from 'three';
import { clamp, smooth, along, farFrom, landOn, blow, ray } from './kit.js';
import { rockBurst, sparks } from '../hits.js';
import { waterColumn } from '../hits-surface.js';
// (zoom; shells: how many; loads: s for one; reach: m; wide: how near its line counts as a hit, m, and `spread` more for each metre of the way: at six kilometres a man's thumb is a wide thing; hit; big: from a part of a great ship at the most; speed: of the shell, m/s)
export const numbers = { whole: 1, lasts: 12, back: 1.6, zoom: 4, shells: 6, loads: 8, reach: 6500, wide: 5, spread: 0.0032, hit: 260, big: 170, speed: 2600, easy: { loads: 6, spread: 0.0055 }, hard: { loads: 11, spread: 0.002, hit: 220 } };
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _d = new THREE.Vector3(), list = [];
export default T => {
  let have = 6, z = 0, was = null, held = 0, kick = 0, stay = 0;          // (stay: s the eye is still open after the shot, to see it strike)
  const shell = { t: -1, far: 0, at: null }, from = new THREE.Vector3(), dir = new THREE.Vector3(), to = new THREE.Vector3(), GUN = [[0, -0.9, -8]];
  function view(on) { const r = T.game.rig; if (!r) return; if (on) { was = r.mode; r.mode = 'nose'; r.started = false; } else if (was) { r.mode = was; r.started = false; was = null; } }
  function fire() {
    const C = T.C; T.at(T.places(GUN)[0], from); dir.copy(T.f.forward); const reach = landOn(C, T.P.pos, dir, T.num('reach', 6500)), W = T.num('wide', 5), V = T.num('spread', 0.0032); let best = null, off = 1e9, least = 1e9; for (const e of along(C, T.P.pos, dir, reach, W + V * reach, list)) { const u = e.spScore, d = farFrom(C, e, _b.copy(T.P.pos).addScaledVector(dir, u)); if (d <= W + V * u && d / u < least) { least = d / u; off = u; best = e; } }
    if (best) dir.subVectors(best.fort ? _b.copy(T.P.pos).addScaledVector(dir, off) : best.pos, from).normalize(); shell.at = best; shell.far = best ? off : reach; shell.t = 0; to.copy(from).addScaledVector(dir, shell.far); have -= 1; kick = 1; T.f.speed = Math.max(90, T.f.speed - 18); T.spend(1); T.pose(0); stay = Math.min(1.9, shell.far / T.num('speed', 2600) + 0.45);
    C._spawn('flash', from, T.P.vel.x, T.P.vel.y, T.P.vel.z, 0.08, 2.4, 7); C._spawn('glare', from, T.P.vel.x, T.P.vel.y, T.P.vel.z, 0.16, 10, 20); T.play('keeperGun', { gain: 0.8, rate: 1.15, dry: true }); T.jolt(0.9, 220); T.game.rig?.punch?.(-0.6);
  }
  function lands() { const C = T.C, e = shell.at; shell.t = -1; if (e?.alive) { _a.copy(e.pos); C.ends.struck.copy(_a); C.ends.struckAt = C.now; sparks(C, _a, e.vel ?? null, 10, 70); C._spawn('flash', _a, 0, 0, 0, 0.08, 5, 15); blow(C, e, e.fort ? Math.min(T.num('big', 170), T.num('hit', 260)) : T.num('hit', 260), 'missile', e.ace ? 0.34 : 1); return; } if (shell.far < T.num('reach', 6500) - 60) { if (C.ground && C.ground(to.x, to.z) > 1) rockBurst(C, to, dir, 0.9); else waterColumn(C, to, 0.9); } }
  function shut() { stay = 0; T.lend(null); T.pose(0); view(false); z = 0; }          // (out of the eye all at once: a slow way back would show him his own tail from close by)
  return {
    get note() { return T.on ? 'Let go' : have < 1 ? `${Math.ceil((1 - have) * T.num('loads', 8))} s` : String(Math.floor(have + 1e-6)); },
    begin() { have = T.num('shells', 6); z = kick = 0; shell.t = -1; was = null; T.pose(0); T.warm('keeperGun', 'markGoal', 'rockHit'); }, end() { view(false); z = stay = 0; shell.t = -1; T.pose(0); },
    press() { if (have < 1) { T.said(`Next shell in ${Math.ceil((1 - have) * T.num('loads', 8))} s`); return false; } held = stay = 0; view(true); T.pose(1); T.lend({ turn: 0.32, roll: 0.45 }); T.play('switch', { gain: 0.8, rate: 1.3 }); },
    stop(why) { if ((why === 'let go' || why === 'time') && held > 0.12) fire(); else shut(); },
    shift(v) { from.add(v); to.add(v); },
    tick(dt, on) { const real = dt / T.slow; have = Math.min(T.num('shells', 6), have + dt / T.num('loads', 8)); if (stay > 0 && !on && (stay -= real) <= 0) shut(); if (on || stay > 0) z += clamp(1 - z, 0, real * 5); if (kick > 0) kick -= real * 3; if (on) held += real; if (shell.t >= 0 && (shell.t += dt) * T.num('speed', 2600) >= shell.far) lands(); },
    camera(camera, on) { const zoom = on || stay > 0 ? 1 + (T.num('zoom', 4) - 1) * smooth(0, 1, z) : 1; if (zoom <= 1.001) return; const D = Math.PI / 360; camera.fov = Math.atan(Math.tan(camera.fov * D) / zoom) / D; camera.updateProjectionMatrix(); },          // (by its angle, which the rig sets anew every frame: the sea and the sky are drawn by that)
    glow(S) { if (shell.t >= 0) { const v = T.num('speed', 2600), u = Math.min(shell.far, shell.t * v), b = Math.max(0, u - 150); _a.copy(from).addScaledVector(dir, u); _d.copy(from).addScaledVector(dir, b); ray(S, _d, _a, 0.16, 20, 12, 5, 3); } },
    hud(hud) {          // the gun's eye: a fine cross, its ticks, a dark rim
      if (z <= 0.02) return; const g = hud.g, x = hud.w / 2, y = hud.h / 2, r = Math.min(hud.w, hud.h) * 0.43; g.save(); g.globalAlpha = z; if (hud.w < 4000) { g.fillStyle = 'rgba(4,8,12,.72)'; g.beginPath(); g.rect(0, 0, hud.w, hud.h); g.moveTo(x + r, y); g.arc(x, y, r, 0, Math.PI * 2, true); g.fill('evenodd'); } g.lineWidth = 1.4; g.strokeStyle = 'rgba(190,240,215,.9)'; g.beginPath(); g.moveTo(x + r, y); g.arc(x, y, r, 0, Math.PI * 2); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(x + a * 9, y + b * 9); g.lineTo(x + a * r * 0.92, y + b * r * 0.92); } for (let i = 1; i < 6; i++) { g.moveTo(x - 5, y + i * r * 0.15); g.lineTo(x + 5, y + i * r * 0.15); } g.stroke(); g.restore();
    },
    get shells() { return have; },
  };
};
