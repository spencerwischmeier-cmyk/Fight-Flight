// What the display shows for the two weapons that find their own target (the ARSENAL part's; how they work:
// new-weapons.js), and what they sound like: the glide bomb's circle laid on the ground or the sea ahead, with a box
// round what it would go for; and the beam's ring round the nose, which fills round the target as the beam bites.
import * as THREE from 'three';
import { on } from './game.js';
import { AMBER } from './glare.js';

const RED = '#ff5a4a';
const AROUND = 20;                       // points round the circle on the ground

export function installMarks(game, { label, line, play, fx }) {
  const { combat } = game, v = new THREE.Vector3();
  let hum = 0, bite = 0;
  on('hud', (hud, camera) => {
    const g = hud.g, D = combat.drop, B = combat.beam, W = combat.special;
    if (combat.player.dead) return;
    g.font = '600 11px "Saira", system-ui, sans-serif'; g.textBaseline = 'middle';
    if (D.on) {
      const G = combat.ground, col = D.target ? RED : AMBER;
      let last = false, any = false, mx = 0, my = 0, n = 0;
      g.beginPath();
      for (let i = 0; i <= AROUND; i++) {
        const a = i / AROUND * Math.PI * 2, x = D.x + Math.cos(a) * W.circle, z = D.z + Math.sin(a) * W.circle;
        const p = hud._project(v.set(x, Math.max(0, G ? G(x, z) : 0) + 4, z), camera);
        if (!p.on) { last = false; continue; }
        if (last) g.lineTo(p.x, p.y); else g.moveTo(p.x, p.y);
        last = any = true; mx += p.x; my = Math.max(my, p.y); n++;
      }
      if (any) line(g, col);
      const m = hud._project(v.set(D.x, D.y + 4, D.z), camera);
      if (m.on) { g.beginPath(); g.moveTo(m.x - 5, m.y); g.lineTo(m.x + 5, m.y); g.moveTo(m.x, m.y - 5); g.lineTo(m.x, m.y + 5); line(g, col); }
      const t = D.target;
      if (t && t.on) {
        g.beginPath(); g.moveTo(t.sx, t.sy - 13); g.lineTo(t.sx + 13, t.sy); g.lineTo(t.sx, t.sy + 13); g.lineTo(t.sx - 13, t.sy); g.closePath(); line(g, RED);
      }
      if (n) { g.textAlign = 'center'; g.fillStyle = col; label(g, t ? 'RELEASE' : 'NO TARGET IN CIRCLE', mx / n, Math.min(my + 14, hud.h - 18)); }
    }
    if (W.lock === 'beam' && (combat.weapon === 'special' || B.left > 0)) {
      // the ring its cone makes round the nose; and round the one it is on, how far through it is
      const f = game.flight, p = hud._project(v.copy(f.pos).addScaledVector(f.forward, 1500), camera), t = B.near, k = hud.h / 2 / Math.tan((camera.fov ?? 60) * Math.PI / 360);
      if (p.on) { g.globalAlpha = B.heat > 0 && B.left <= 0 ? 0.35 : 0.8; g.beginPath(); g.arc(p.x, p.y, Math.tan(W.cone) * k, 0, 7); line(g, B.left > 0 ? RED : AMBER); g.globalAlpha = 1; }
      if (t && t.alive && t.on) {
        g.beginPath(); g.arc(t.sx, t.sy, 21, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (B.left > 0 ? Math.min(1, B.held / W.through) : 1)); line(g, B.left > 0 ? RED : AMBER);
      }
    }
  });
  // sounds: made of what there is. A rising hum of tones while it burns (quicker and higher as it bites), a clap as it
  // goes through, and the big blast for the bomb. ('beamStart' and 'bombDrop' take over when they are recorded.)
  on('beam', lit => { if (lit) { fx('beamStart', 'motorLight', { gain: 0.6 }); hum = 0; } });
  on('beam:through', e => fx('fuelBlast', 'boomB', { pos: e?.pos, gain: 0.8, ref: 900 }));
  on('bomb', pos => fx('bigBoom', 'boomA', { pos, gain: 1, ref: 1600 }));
  on('tick', () => {
    const B = combat.beam;
    if (B.left <= 0 || combat.now < hum) return;
    bite = B.on ? Math.min(1, B.held / combat.special.through) : 0;
    hum = combat.now + 0.11 - 0.05 * bite;
    game.sound?.beep?.(220 + 500 * bite, 0.12, 0.05 + 0.05 * bite, 'sawtooth');
  });
}
