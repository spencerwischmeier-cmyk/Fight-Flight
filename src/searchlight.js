// Searchlights that matter: the hideout's four (src/hideout.js) and the cruiser's two (src/cruiser.js). After dark a jet
// caught in a beam is shot at straighter by everything that stands with the lamp; one that is not caught is harder to hit
// than by day; and a lamp can be shot out: with none left the gunners are guessing. By day they are off and change nothing.
//
// News: 'light' (true as a beam finds the jet, false as the last one loses it), 'light:out' (how many of that yard's or ship's still burn).
import * as THREE from 'three';
import { game } from './game.js';

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), _d = new THREE.Vector3(), _s = new THREE.Vector3();
export const LIT = 0.62, DARK = 1.15, OUT = 1.6;          // what each does to how wide a gun shoots: caught in a beam; lamps burning but not on it; every lamp shot out
export const REACH = 1150, EDGE = 0.062, HOLD = 0.14;      // how far a beam finds a jet (m), how near its middle the jet must be to be lit, and to be followed (radians)
const HIT = 7;                                             // how near a round must pass (m): a lamp is 2 m across, and this is a game

export class Searchlights {
  // n: how many; slew: how fast they turn (radians a second)
  constructor(combat, n, slew = 0.9) { this.C = combat; this.lamps = Array.from({ length: n }, () => ({ h: 0, v: 0, out: false, on: false, near: false })); this.slew = slew; this.burning = false; this.caught = false; this.t = 0; this.sayT = 0; }
  begin() { for (const l of this.lamps) { l.out = l.on = l.near = false; } this.caught = false; this.burning = false; }
  get left() { let n = 0; for (const l of this.lamps) if (!l.out) n++; return n; }
  // Is it dark enough for them to be lit? (asked by whoever owns them, once a frame)
  dark() { return this.C.lights !== false && (game.scenery ? !/noon|dawn|overcast|mist|rainbow/.test(game.scenery.sky ?? '') : true); }
  // Lamp i at `at`, which rests looking along (h, v) (radians: 0 toward -z, up): it sweeps about that, and one that comes across the jet stays with it
  step(i, at, h, v, dt) {
    const L = this.lamps[i], P = this.C.player; if (L.out) { L.on = L.near = false; return; }
    _d.subVectors(P.pos, at); const d = _d.length(), wh = Math.atan2(-_d.x, -_d.z), wv = Math.asin(clamp(_d.y / Math.max(d, 1), -1, 1)), a = Math.abs(wrap(wh - L.h)) * Math.cos(wv), b = Math.abs(wv - L.v), up = !P.dead && d < REACH;
    L.near = up && a < HOLD && b < HOLD; L.on = up && a < EDGE && b < EDGE;
    L.h = wrap(L.h + clamp(wrap((L.near ? wh : h) - L.h), -this.slew * dt, this.slew * dt)); L.v += clamp((L.near ? wv : v) - L.v, -0.7 * this.slew * dt, 0.7 * this.slew * dt);
  }
  // Once a frame, when every lamp has been stepped: is the jet in any of them?
  end(dt) {
    const C = this.C; let on = false; for (const l of this.lamps) if (l.on) on = true; this.t = on ? 0.5 : this.t - dt; const is = on || (this.caught && this.t > 0);
    if (is === this.caught) return;
    this.caught = is; C.emit('light', is); if (is && C.now >= this.sayT) { this.sayT = C.now + 14; C.toast('In the searchlight: break out of it', 'bad'); }
  }
  // How much wider (or closer) than usual the guns that stand with them shoot now
  get wide() { return !this.burning ? 1 : this.caught ? LIT : this.left ? DARK : OUT; }
  // One of the player's rounds: has it hit lamp i, standing at `at`?
  struck(i, at, t) {
    const L = this.lamps[i]; if (L.out || !this.burning) return false;
    _s.subVectors(t.pos, t.prev); const l2 = _s.lengthSq(), u = l2 > 0 ? clamp(_d.subVectors(at, t.prev).dot(_s) / l2, 0, 1) : 0; if (_d.copy(t.prev).addScaledVector(_s, u).distanceToSquared(at) > HIT * HIT) return false;
    this.douse(i, at); return true;
  }
  douse(i, at) {
    const C = this.C, L = this.lamps[i]; if (L.out) return; L.out = true; L.on = L.near = false; C.player.score += 40;
    for (let k = 0; k < 5; k++) C._spawn('glint', at, (Math.random() - 0.5) * 60, Math.random() * 30, (Math.random() - 0.5) * 60, 0.7, 0.5, 0.2); C._spawn('flash', at, 0, 0, 0, 0.14, 4, 12); C._spawn('smoke', at, 0, 5, 0, 2, 2, 12);
    C.toast(this.left ? 'Searchlight out' : 'Searchlights out: their guns are guessing', 'good'); C.emit('light:out', this.left);
  }
}
// A gun's numbers with its spread changed by the lights: three copies a gun, made once, so nothing is made while it fires
const kept = new WeakMap();
export function lamplit(k, wide) {
  if (wide === 1) return k; let m = kept.get(k); if (!m) kept.set(k, m = {});
  return m[wide < 1 ? 'lit' : wide > 1.3 ? 'out' : 'dark'] ??= { ...k, gunSpread: k.gunSpread * wide, flakEvery: k.flakEvery * (wide < 1 ? 0.85 : wide > 1.3 ? 1.35 : 1) };
}
