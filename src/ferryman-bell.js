// The bell in the Ferryman's iron church: before each of his great blows it tolls. Made here, out of eight partials that die away each at its own pace, as a great bell's do (the hum an octave below, the minor third that makes
// it mournful); there is no recording of it and none is fetched.
import { game } from './game.js';
const PART = [[0.5, 0.55, 7.5], [1, 0.8, 5.2], [1.2, 0.62, 4.0], [1.5, 0.30, 3.0], [2, 0.55, 2.4], [2.52, 0.24, 1.5], [3.01, 0.18, 1.1], [4.1, 0.13, 0.6]];          // times the note, how loud, seconds
// d: how far off he is, metres; note: of its strike (Hz); gain
export function toll(d = 1000, gain = 1, note = 98) {
  const S = game.sound, c = S?.ctx, to = S?.bus?.fx; if (!c?.createOscillator || !to || !S.level?.effects || S.paused || c.state !== 'running') return false;
  try {
    const t = c.currentTime + Math.min(1.2, d / 1800), all = c.createGain(); all.gain.value = 0.30 * gain / (1 + Math.pow(d / 3800, 1.25)); all.connect(to); let last = null;
    for (const [k, a, s] of PART) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = note * k * (1 + (Math.random() - 0.5) * 0.002); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, t + s); o.connect(g); g.connect(all); o.start(t); o.stop(t + s + 0.05); if (!last) last = o; }
    last.onended = () => all.disconnect(); return true;
  } catch (e) { return false; }
}
