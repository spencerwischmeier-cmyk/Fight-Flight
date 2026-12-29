// CL-29 Celandine, FOCUS: the world goes slow, he does not. Everything runs at `pace` of its speed; his turning, his gun and his lock make most of that good. Each one he brings down in it gives him a little more.
import { smooth } from './kit.js';
// (pace: how fast the world goes; more: s that each one brought down gives back)
export const numbers = { lasts: 3, back: 18, pace: 0.35, more: 0.5, easy: { back: 14, lasts: 3.5 }, hard: { back: 24 } };
export default T => {
  let k = 0, veil = null, beat = 0, lock = 0, tired = 0;          // k: 0 as ever, 1 all the way in
  const pace = () => T.num('pace', 0.35);
  return {
    get slow() { return 1 - (1 - pace()) * k; }, get slowing() { return k > 0; },
    build() { const d = globalThis.document; if (typeof d?.createElement !== 'function' || !d.body?.append) return; veil = d.createElement('div'); veil.className = 'trait-veil'; veil.dataset && (veil.dataset.kind = 'focus'); d.body.append(veil); },
    gone() { veil?.remove?.(); veil = null; },
    begin() { k = 0; beat = 0; T.warm('breath', 'breathCalm', 'cloudIn'); },
    end() { k = 0; veil?.classList?.remove('show'); },
    press() { beat = 0; tired = T.f.strain ?? 0; veil?.classList?.add('show'); T.play('cloudIn', { gain: 0.9, rate: 0.7, dry: true }); T.play('breath', { gain: 1.1, dry: true }); if (T.game.sound?.ctx) T.game.sound._fade?.('cockpit', 0.25); T.jolt(0.3, 90); },
    stop() { veil?.classList?.remove('show'); T.play('breathCalm', { gain: 1.2, dry: true }); T.lend(null); },
    kill() { if (T.on) { T.left = Math.min(T.lasts, T.left + T.num('more', 0.5)); T.play('killTick', { gain: 0.6, dry: true, rate: 0.8 }); } },
    tick(dt, on) {
      const real = dt / this.slow, to = on ? 1 : 0; k += Math.sign(to - k) * Math.min(Math.abs(to - k), real / (on ? 0.16 : 0.4));
      if (!on) { lock = T.C.lock; if (k > 0 && k < 0.02) k = 0; return; }
      const s = this.slow, own = 1 + (1 / s - 1) * 0.8;          // (his hands: not quite as quick as ever, or the nose would jump about)
      T.lend({ turn: own, roll: own, drag: 0.6 }); if (T.f.strain > tired + 0.08) T.f.strain = tired + 0.08;          // (a turn at his own pace in slow air reads as twice the G it is)
      T.C.gunHeat = Math.max(0, T.C.gunHeat - dt * (1 / s - 1) * 0.8);
      if (T.C.lock > lock && T.C.lock < 1) T.C.lock = Math.min(1, T.C.lock + (T.C.lock - lock) * (1 / s - 1)); lock = T.C.lock;
      if ((beat -= real) <= 0) { beat = 0.82; T.game.haptics?.pulse?.(0.22, 0.05, 60); T.play('killTick', { gain: 0.35, dry: true, rate: 0.45 }); }          // (his heart)
    },
    hud(hud) {          // what is left of it, round the middle of the picture
      if (!T.on) return; const g = hud.g, x = hud.w / 2, y = hud.h / 2, r = Math.min(hud.w, hud.h) * 0.27, a = Math.PI * 0.5 * smooth(0, 1, T.left / Math.max(T.lasts, 0.1));
      g.save(); g.lineWidth = 2; g.strokeStyle = 'rgba(214,238,255,.8)'; for (const m of [0, Math.PI]) { g.beginPath(); g.arc(x, y, r, m - a / 2, m + a / 2); g.stroke(); } g.restore();
    },
  };
};
