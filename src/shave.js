// The last half second (round 22): a missile that loses him only as it arrives goes by him slowly. Time drops to a quarter for a breath, it tears past with
// its fire and its smoke, a crack in the ears and the hands, everything else goes quiet, and the display says by how many metres. Then time is itself again.
//
// It is his to earn, in two ways: the pull across it that he held to the very end, or a flare dropped in the last moment, which always works (combat.js,
// _shaken) and is his again afterwards. Two hooks beside the warning close in on it as the missile does, and turn white when that moment has come (warning.js).
// Never a punishment: whoever drops his flare early is as safe as ever, and sees "Missile evaded" as ever.
//
// combat.js asks lost(m, how) as a missile loses him: true, and it says nothing itself; this says it as the thing goes by. main.js multiplies the frame's time by
// `slow`. News: 'shave' (metres, 'flare' | 'pull', the missile). The check is node tools/shavetest.node.mjs. Nothing here is drawn but a line of words.
import * as THREE from 'three';
import { LATE } from './combat.js';

export const SHAVE = { eta: LATE, near: 110, side: 7, lead: 0.06, rest: 9, slow: 0.25, hold: 0.5, out: 0.5, show: 1.6, pay: 20 };          // s from arriving that it counts; m it may go by at; and never nearer than about this (it is seen to pass, not to fly through him); s before it is level with him that time slows; s between two; how slow; s (his own) of that, and of coming back; s the words stand; credits in free flight
const _r = new THREE.Vector3(), _v = new THREE.Vector3();

export class Shave {
  // o: { news(name, ...), pay(credits) -> the words for it or '' }: may be missing
  constructor(C, o = {}) { this.C = C; this.o = o; this.clear(); }
  clear() { this.m = this.by = null; this.how = ''; this.t = 9; this.last = -99; this.gap = 0; this.words = ''; this.more = ''; this.n = 0; }
  // a missile has lost him this moment. (m.eta: how long it still had to go)
  lost(m, how) {
    if (this.m || !(m.eta < SHAVE.eta) || this.C.player.dead) return false;
    this.m = m; this.how = how; this.age = m.age; this.way = 0; this.side = SHAVE.side + Math.random() * 13; return true;
  }
  // how fast time goes (1: as ever), by his own clock
  get slow() {
    const t = this.t; if (t >= SHAVE.hold + SHAVE.out) return 1;
    const k = t <= SHAVE.hold ? 0 : (t - SHAVE.hold) / SHAVE.out; return SHAVE.slow + (1 - SHAVE.slow) * k * k * (3 - 2 * k);
  }
  step(dt) {
    if (this.t < 9) this.t += dt / this.slow;
    const m = this.m, C = this.C, P = C.player; if (!m) return;
    if (P.dead) { this.m = null; return; }
    if (!m.alive || m.age < this.age) return this._say(1e9);          // (gone before it got here: into the sea, say)
    this.age = m.age;
    _r.subVectors(m.pos, P.pos); _v.copy(m.dir).multiplyScalar(m.speed).sub(P.vel);
    const vv = Math.max(_v.lengthSq(), 1), due = -_r.dot(_v) / vv;          // s until it is as near as it will be, and how near that is
    // (it goes for the flare, or runs wide, and either way past one side of him, a little above: where he sees it)
    _v.multiplyScalar(due).add(_r); const by = _v.length();
    if (due > 0.004) {
      const f = C.flight; this.way ||= _r.dot(f.right) < 0 ? -0.85 : 0.85;
      _v.multiplyScalar(-1).addScaledVector(f.right, this.way * this.side).addScaledVector(f.up, 0.5 * this.side); const off = _v.length();
      if (off > 1) m.dir.addScaledVector(_v, Math.min(due < 0.15 ? 0.1 : 0.045, 0.5 * off / Math.max(m.speed * due, 20)) / off).normalize();
    }
    if (due > SHAVE.lead) return;
    this._say(by);
  }
  _say(d) {
    const C = this.C, m = this.m, P = C.player; this.m = null; this.gap = Math.round(d);
    if (d < SHAVE.near) {
      this.by = m;          // (its fire is drawn larger while it goes by: combat.js)
      const kept = this.how === 'flare' && P.flares < C.up.flareCount; if (kept) P.flares++;
      if (C.now - this.last > SHAVE.rest || C.now < this.last) { this.last = C.now; this.t = 0; }          // (one after another: slow once)
      this.shown = 0; this.n++; this.words = `MISSED BY ${Math.max(1, this.gap)} M`; this.more = [kept ? 'FLARE KEPT' : '', this.o.pay?.(SHAVE.pay) ?? ''].filter(Boolean).join('   ');
      this.o.news?.('shave', this.gap, this.how, m);
    } else C.toast('Missile evaded', 'good');
    C.emit('evaded');
  }
}

// Joins it to the game (the arsenal calls it, after the warning: its words stand where the warning stood).
export function installShave(game, on, emit, { label }) {
  const C = game.combat, S = C.shave = game.shave = new Shave(C, {
    news: emit,
    pay: n => { const K = C.calls; if (!K || game.mode !== 'free' || !C.enabled) return ''; K.near(n); return `BONUS +${n}`; },
  });
  let told = +(game.store?.get?.('shave-told', '0') ?? 0) || 0, breath = 0, seen = 0;
  on('begin', () => S.clear()); on('end', () => S.clear());
  on('landing:begin', () => { S.clear(); breath = seen = 0; });          // (no ticks come while the landing is flown: the slow moment would have lasted all the way down)
  on('tick', dt => {
    const real = dt / S.slow; S.step(dt); if (seen > 0) seen -= real;
    if (breath > 0 && (breath -= real) <= 0) game.sound?.play?.('breath', { gain: 1.5, dry: true });          // (and he breathes out)
  });
  on('shave', (d, how, m) => {
    const k = 1 - d / (SHAVE.near * 1.5), A = game.sound; seen = SHAVE.show;
    A?.play?.('nearMiss', { gain: k, dry: true }) || A?.play?.('sonicBoom', { pos: m.pos, gain: 0.55 * k, rate: 1.7, ref: 500, lag: 0 });          // (a thing at twice the speed of sound going by at arm's length: a crack, and its roar after it: audio.js has that)
    if (A?.ctx) A._fade?.('cockpit', 0.05);          // (the music and the engines step back at once, and come up again by themselves: _duck)
    if (S.t < 0.1) breath = 0.7;
    game.haptics?.pulse?.(k, k, 110); game.rig?.knock?.(0.016 * k); game.rig?.punch?.(0.7 * k);
    // (told twice, to somebody who was missed by a pull with flares still aboard: what a late one does)
    if (told < 2 && how === 'pull' && C.player.flares > 0 && game.mode !== 'school') { told++; game.store?.set?.('shave-told', String(told)); game.toast?.('A flare in the last moment never fails, and you keep it', 'info'); }
  });
  const banner = globalThis.document?.getElementById?.('mission-banner') ?? null;
  on('hud', hud => {
    if (!(seen > 0) || C.player.dead) return;
    const g = hud.g, W = hud.w, H = hud.h, y = hud.warnY ?? H * (H > W ? 0.3 : 0.445), a = Math.min(1, seen * 2.5);
    if (hud.word || (banner?.hidden === false && banner.textContent)) return;          // (something else is up already: that first)
    g.save(); g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '600 16px "Saira", system-ui, sans-serif'; g.fillStyle = '#f6ecda'; label(g, S.words, W / 2, y);
    if (S.more) { g.font = '600 11px "Saira", system-ui, sans-serif'; label(g, S.more, W / 2, y + 17); }
    g.restore();
  });
  return S;
}
