// EB-70 Eyebright, SEE: by itself. Its two eyes see through cloud, smoke, leaves and rock: whoever hides glows warm on the glass where he is, and is locked through cloud and leaves as if they were not there (through rock he is seen, not locked).
import * as THREE from 'three';
import { clamp } from './kit.js';
// (far: how far they see, m)
export const numbers = { tip: 'You see right through clouds', far: 9000, easy: { far: 11000 }, hard: { far: 7500 } };
const _a = new THREE.Vector3();
export default T => {
  const hid = new Map(); let turn = 0, n = 0, told = -99;          // hid: foe -> 0 in plain sight, 1 behind cloud, 2 behind rock or leaves
  return {
    sees: true, get fill() { return 1; }, get note() { return n ? `${n} hidden` : 'Clear'; },
    begin() { hid.clear(); n = 0; told = -99; T.pose(1); T.warm('tableScan'); }, end() { hid.clear(); n = 0; T.pose(0); },
    tick() {          // (four of them looked at a step: a look at cloud or land is not free)
      const C = T.C, E = C.enemies, far = T.num('far', 9000); for (let i = 0, k = 0; i < E.length && k < 4; i++) {
        const e = E[turn = (turn + 1) % E.length]; if (!e.alive || (e.fort && !e.own?.up)) { hid.delete(e); continue; } k++; const d = e.pos.distanceTo(T.P.pos); if (d > far) { hid.delete(e); continue; }
        _a.copy(e.pos); _a.y += e.site ? 26 : e.ship ? 14 : 0; const was = hid.get(e) ?? 0, is = C.landBetween?.(T.P.pos, _a) ? 2 : C.world.cloudBetween(T.P.pos, _a) > 0.7 || (e.k.shy && d > 600) ? 1 : 0; hid.set(e, is); if (is && !was && T.now > told + 14) { told = T.now; T.play('tableScan', { gain: 0.5, dry: true }); }
      }
      n = 0; for (const [e, h] of hid) if (!e.alive) hid.delete(e); else if (h) n++;
    },
    hud(hud, camera) {
      const g = hud.g, now = T.now; g.save(); for (const [e, h] of hid) {
        if (!h || !e.alive) continue; const p = hud._project(_a.copy(e.pos), camera); if (!p.on) continue; const d = e.pos.distanceTo(T.P.pos), L = e.k.length ?? e.anchors?.length ?? 15 * (e.size || 1), r = clamp(L * hud.h * 1.5 / Math.max(d, 60), 8, 60), k = 0.75 + 0.25 * Math.sin(now * 5 + e.orbit), x = p.x, y = p.y;
        // (a warm body: hot in its middle, red at its edge, longer than it is high, tilted as it banks)
        g.save(); g.translate(x, y); g.rotate(e.ship || e.site ? 0 : clamp(e.bank ?? 0, -1.2, 1.2)); for (const [s, c, a] of [[1.7, '#ff3b1f', 0.2], [1.15, '#ff7a2e', 0.34], [0.62, '#ffd68a', 0.75]]) { g.globalAlpha = a * k * (h === 2 ? 0.75 : 1); g.fillStyle = c; g.beginPath(); g.ellipse?.(0, 0, r * s, r * s * (e.site ? 0.7 : 0.36), 0, 0, 7); g.fill(); } g.restore();
      } g.restore();
    },
    hidden: e => hid.get(e) ?? 0,
  };
};
