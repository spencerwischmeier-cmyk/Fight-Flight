// HL-12 Hemlock, UNSEEN: by itself. Each foe has an eye: shut as long as he has not noticed this aircraft. Whoever is hit with it shut takes three times as much, once; then he, and whoever flies close to him, looks up. Out of their sight for a while, the eyes fall shut again.
import * as THREE from 'three';
import { clamp } from './kit.js';
// (times: how many times as hard; sees: how far ahead of him a foe sees this aircraft, m; near: how near he hears it from any side; needs: s it must be in his sight; forgets: s out of it until his eye falls shut; burst: s that the gun's first burst counts)
export const numbers = { tip: 'Unseen, your first shot hits hard', times: 3, sees: 2300, near: 520, needs: 1.3, forgets: 9, burst: 0.7, easy: { sees: 1700, needs: 1.8, forgets: 6 }, hard: { sees: 2900, needs: 0.9, forgets: 14, near: 700 } };
const _a = new THREE.Vector3();
export default T => {
  const eyes = new Map(), sent = new Map(); let shut = 0, all = 0, i0 = 0, dark = 1;          // eyes: foe -> { k: 0 shut to 1 open, seen, lost, first: when the gun first struck him }; sent: missile -> the foe it was sent at with his eye shut
  const eye = e => { let x = eyes.get(e); if (!x) eyes.set(e, x = { k: 0, open: false, seen: 0, lost: 0, first: -1, near: 0 }); return x; };
  const open = (e, x = eye(e)) => { if (!x.open) { x.open = true; x.lost = 0; x.seen = 9; } };
  function wake(e) { open(e); for (const o of T.C.enemies) if (o.alive && o !== e && o.pos.distanceToSquared(e.pos) < 900 * 900) { const x = eye(o); x.seen = Math.max(x.seen, T.num('needs', 1.3) * 0.6); } }
  return {
    get fill() { return all ? shut / all : 1; }, get state() { return all && !shut ? 'back' : 'ready'; }, get note() { return !all ? 'Ready' : shut ? `${shut} of ${all}` : 'Seen'; },
    begin() { eyes.clear(); sent.clear(); shut = all = 0; }, end() { eyes.clear(); sent.clear(); shut = all = 0; },
    launched(m) { if (m?.mine && !m.by && m.target && !eye(m.target).open) sent.set(m, m.target); else sent.delete(m); },
    struck() { const e = T.C.threat?.by; if (e) open(e); },
    worth(e, how) {
      const x = eye(e), C = T.C; if (e.truce) return 1;
      const times = e.fort || e.ace ? 1.5 : T.num('times', 3);
      if (how === 'gun') { if (x.open && !(x.first >= 0 && C.now - x.first < T.num('burst', 0.7))) return 1; if (!x.open) { x.first = C.now; wake(e); T.play('killTick', { gain: 0.5, rate: 0.7, dry: true }); } return times; }
      let sure = !x.open; if (!sure) for (const [m, t] of sent) if (t === e && (!m.alive || m.pos.distanceToSquared(e.pos) < 14400)) { sure = true; sent.delete(m); break; }          // (he may have seen it coming at the last: it was sent unseen)
      wake(e); if (!sure) return 1; T.said('He never saw you', 'good'); T.play('killTick', { gain: 0.8, rate: 0.7, dry: true }); return times;
    },
    tick(dt) {
      const C = T.C, P = T.P, E = C.enemies, cloud = C.inCloud?.(P.pos), low = P.pos.y - Math.max(0, C.ground?.(P.pos.x, P.pos.z) ?? 0) < 130; dark = (T.game.scenery?.sky === 'night' ? 0.62 : 1) * (cloud ? 0.3 : 1) * (low ? 0.7 : 1);
      const sees = T.num('sees', 2300) * dark, near = T.num('near', 520) * (cloud ? 0.5 : 1); shut = all = 0;
      for (let i = 0; i < E.length; i++) {
        const e = E[i]; if (!e.alive) { if (eyes.has(e)) eyes.delete(e); continue; } if (e.fort && !e.on) continue;
        const x = eye(e); _a.subVectors(P.pos, e.pos); const d = _a.length(), R = e.site || e.ship ? sees * 1.25 : sees, ahead = e.ship ? 1 : _a.dot(e.fwd) / Math.max(d, 1);
        const sight = P.dead ? false : C.threat?.by === e || d < near || (d < R && ahead > 0.45);
        if (sight) { x.seen += dt * (d < near ? 3 : 1); x.lost = 0; if (x.seen >= T.num('needs', 1.3)) open(e, x); } else { x.seen = Math.max(0, x.seen - dt * 0.5); if (x.open && (x.lost += dt) > T.num('forgets', 9)) { x.open = false; x.seen = 0; x.first = -1; } }
        const to = x.open ? 1 : clamp(x.seen / T.num('needs', 1.3), 0, 1) * 0.55; x.k += clamp(to - x.k, -dt * 3, dt * 5); if (d < 9000) { all++; if (!x.open) shut++; }
      }
      if (sent.size && ++i0 % 60 === 0) for (const m of sent.keys()) if (!m.alive) sent.delete(m);
    },
    hud(hud) {
      const g = hud.g; let n = 0; g.save(); g.lineWidth = 1.5; g.lineCap = 'round';
      for (const e of T.C.enemies) {
        if (!e.alive || !e.on || e.dist > 7000 || (e.kind === 'drone' && e !== T.C.target)) continue; const x = eyes.get(e); if (!x) continue; if (hud.faint?.(e.sx, e.sy - 24, 9, 6)) continue; if (++n > 10) break;
        const px = e.sx, py = e.sy - (e === T.C.target ? 42 : 21), w = 7.5, h = 4.6 * x.k; g.strokeStyle = g.fillStyle = x.open ? '#ff8a5c' : x.k > 0.08 ? '#ffd27a' : '#8ce2be';
        g.beginPath(); g.moveTo(px - w, py); if (x.k < 0.08) { g.quadraticCurveTo(px, py + 5, px + w, py); for (const q of [-4.5, 0, 4.5]) { g.moveTo(px + q, py + 2.4 - Math.abs(q) * 0.2); g.lineTo(px + q * 1.25, py + 5.4 - Math.abs(q) * 0.25); } g.stroke(); }          // (shut, with its lashes)
        else { g.quadraticCurveTo(px, py - h * 2, px + w, py); g.quadraticCurveTo(px, py + h * 2, px - w, py); g.stroke(); g.beginPath(); g.arc(px, py, Math.min(2, h * 0.7), 0, 7); g.fill(); }
      }
      g.restore();
    },
    isOpen: e => !!eyes.get(e)?.open,
  };
};
