// SQ-64 Squall, SALVO: held, everything the nose passes over is marked, one after the other; let go, the doors in its back open and a missile for each goes straight up, turns over and comes down on it.
import * as THREE from 'three';
import { clamp } from './kit.js';
// (most: how many marks; cone: how near the nose, degrees; reach: m; hit: what each takes off; takes: s the nose must be on one)
export const numbers = { tip: 'Hold to mark them, let go to fire', whole: 1, lasts: 8, back: 28, most: 6, cone: 5.5, reach: 6500, hit: 105, takes: 0.16, easy: { back: 22, most: 8, cone: 7.5 }, hard: { back: 36, most: 5, cone: 4.5 } };
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), BACK = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(i => [i % 2 ? -0.7 : 0.7, 0.9, -2 + 0.8 * (i >> 1)]);
export default T => {
  const marks = [], near = new Map(), away = []; let due = 0, shot = 0;
  const most = () => Math.min(12, T.num('most', 6));
  return {
    get note() { return T.on ? `${marks.length} of ${most()}` : undefined; },
    begin() { marks.length = away.length = 0; near.clear(); shot = 0; T.pose(0); T.warm('bayDoor', 'launch', 'markGoal'); }, end() { marks.length = away.length = 0; near.clear(); T.pose(0); },
    press() { marks.length = 0; near.clear(); T.play('switch', { gain: 0.7 }); T.pose(0.35); },
    stop(why) { if ((why !== 'let go' && why !== 'time') || !marks.length) { marks.length = 0; T.pose(0); if (why === 'let go') T.said('Nobody marked'); return; } for (const e of marks) if (e.alive) away.push(e); marks.length = 0; shot = 0; due = 0.18; T.spend(1); T.pose(1); T.play('bayDoor', { gain: 1, rate: 1.3 }); },
    tick(dt, on) {
      const C = T.C, P = T.P; if (on && marks.length < most()) { const cos = Math.cos(T.num('cone', 5.5) / 57.3); for (const e of C.enemies) { if (!e.alive || e.truce || marks.includes(e)) continue; _a.subVectors(e.pos, P.pos); const d = _a.length(); if (d > T.num('reach', 6500) || _a.dot(T.f.forward) / Math.max(d, 1) < cos || C.landBetween?.(P.pos, C._top(e))) { near.delete(e); continue; } const t = (near.get(e) ?? 0) + dt; near.set(e, t); if (t >= T.num('takes', 0.16)) { marks.push(e); T.play('markGoal', { gain: 0.7, dry: true, rate: 0.85 + 0.09 * marks.length }); T.game.haptics?.pulse?.(0.3, 0.3, 45); if (marks.length >= most()) break; } } }
      if (away.length && (due -= dt) <= 0) {
        due = 0.11; const e = away.shift(), L = T.places(BACK); T.at(L[shot % L.length], _b); _a.copy(T.f.up).addScaledVector(T.f.forward, 0.35).normalize(); const m = C._launch(_b, _a, Math.max(200, P.speed), e.alive ? e : null, true);
        if (m) { m.max = 900; m.turn = 2.6; m.seek = -1; m.life = 11; m.dmg = T.num('hit', 105); m.shape = 'long'; m.spoof = true; m.age = -0.15; } shot++; C._spawn('flash', _b, P.vel.x, P.vel.y, P.vel.z, 0.07, 1.5, 4); T.jolt(0.35, 70); if (!away.length) T.pose(0.99);
      } else if (!away.length && !on && T.f.trait > 0 && T.full > 0.08) T.pose(0);
    },
    hud(hud, camera) { if (!marks.length && !T.on) return; const g = hud.g; g.save(); g.lineWidth = 2; g.strokeStyle = g.fillStyle = '#ffb45e'; if (T.on) { g.globalAlpha = 0.6; g.beginPath(); g.arc(hud.w / 2, hud.h / 2, Math.tan(T.num('cone', 5.5) / 57.3) * hud.h * 0.5 * camera.projectionMatrix.elements[5], 0, 7); g.stroke(); g.globalAlpha = 1; } g.font = '600 11px "Saira", system-ui, sans-serif'; marks.forEach((e, i) => { const p = hud._project(T.C._top(e), camera); if (!p.on) return; g.beginPath(); g.moveTo(p.x, p.y - 15); g.lineTo(p.x + 15, p.y); g.lineTo(p.x, p.y + 15); g.lineTo(p.x - 15, p.y); g.closePath(); g.stroke(); g.fillText(String(i + 1), p.x + 14, p.y - 9); }); g.restore(); },
    get marks() { return marks; }, get left() { return away.length; },
  };
};
