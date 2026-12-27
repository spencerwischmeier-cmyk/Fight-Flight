// How bright the picture is behind the readouts, so that they can be read on white cloud, on snow and in the sun's glare,
// and stay as soft as they were at night (the display's part; src/hud.js draws by it, index.html's `data-glare` rules too).
//
// Nothing is read back from the picture (a phone would stop to wait for it): the sky's own table says how bright it is
// that way, the cloud map whether there is cloud there, the ground whether it is snow. One place in the picture is asked
// about every tenth of a second, by turns: four of them, where the words are. The answer is one of four steps, 0 to 3; it
// goes up quickly and comes down slowly, and the page is touched only when it changes.
import * as THREE from 'three';
import { on } from './game.js';

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const LUMA = c => c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722;
// where the words are, as shares of the picture: the speeds, the radio, the goal, the warnings
export const SPOTS = [[0.13, 0.16], [0.14, 0.44], [0.70, 0.07], [0.50, 0.24]];
export const EVERY = 0.1, HOLD = 2.5;          // seconds between two looks; and how long it must have been darker before a step down
const WHITE = 0.42;          // how much of the light on it a cloud or a snowfield gives back to the eye, after pi

// How bright so much light comes out on the screen, 0 (black) to 1 (white): the last pass's own curve (src/post.js), for greys.
export function tone(x) {
  const t = Math.min(1, Math.max(0, (Math.log2(Math.max(x, 1e-6)) + 12.47393) / 16.5)), t2 = t * t, t4 = t2 * t2;
  const y = 15.5 * t4 * t2 - 40.14 * t4 * t + 31.96 * t4 - 6.868 * t2 * t + 0.4298 * t2 + 0.1191 * t - 0.00232;
  return Math.min(1, Math.max(0, (y - 0.05) / 0.95));
}
// The step for a brightness: 0 leave everything as it is, 3 as dark an edge as there is.
export const stepOf = b => (b < 0.47 ? 0 : b < 0.55 ? 1 : b < 0.62 ? 2 : 3);

// What the display draws with at each step. These are live: whoever imports AMBER or EDGE has the one that suits the light at the
// moment (so never keep one from one frame to the next to compare with). Step 0 is the display as it always was.
//   EDGE   the dark line round every line and word; LINE how much wider it is than the line in it; WORD how wide round a word
//   HALO   the same on the cockpit's glass; DIM the quiet lines (ladder, nose marker): not so quiet on white
const AMBERS = ['#ffb45e', '#ffad4e', '#ffa53c', '#ff9d2e'], EDGES = ['rgba(8,12,18,0.52)', 'rgba(8,12,18,0.62)', 'rgba(8,12,18,0.74)', 'rgba(8,12,18,0.84)'];
const HALOS = ['rgba(24,104,58,0.55)', 'rgba(20,86,48,0.66)', 'rgba(12,64,36,0.8)', 'rgba(8,48,28,0.9)'], DIMS = ['rgba(246,236,218,0.6)', 'rgba(246,236,218,0.7)', 'rgba(248,240,226,0.84)', 'rgba(250,244,232,0.95)'];
const WORDS = [2.4, 2.6, 2.8, 3], LINES = [1.5, 1.6, 1.8, 2];          // (thin, as sharp as the figures themselves: half as wide again they looked like a cartoon's)
export let AMBER = AMBERS[0], EDGE = EDGES[0], HALO = HALOS[0], DIM = DIMS[0], WORD = WORDS[0], LINE = LINES[0];
export function inkFor(level) {
  AMBER = AMBERS[level]; EDGE = EDGES[level]; HALO = HALOS[level]; DIM = DIMS[level]; WORD = WORDS[level]; LINE = LINES[level];
}
// Every word and every line on the flat display is drawn by these two, so that all of it is one hand's work.
export function wordAt(g, t, x, y) {
  g.lineJoin = 'round'; g.strokeStyle = EDGE; g.lineWidth = WORD; g.strokeText(t, x, y); g.lineJoin = 'miter'; g.fillText(t, x, y);
}
export function lineOf(g, col, w) {
  g.strokeStyle = EDGE; g.lineWidth = w + LINE; g.stroke(); g.strokeStyle = col; g.lineWidth = w; g.stroke();
}

export class Glare {
  constructor(game) {
    this.game = game; this.level = 0; this.bright = [0, 0, 0, 0]; this.i = 0; this.t = 0; this.low = 0; this.fixed = null;
    // (while a landing is flown the display is not drawn, and the landing's own signs and words want the same edge)
    on('camera', camera => { if (!game.landing?.on || !game.hud) return; inkFor(this.look(camera, performance.now() / 1000)); game.hud.lit(); });
    this._d = new THREE.Vector3(); this._o = [0, 0, 0]; this._l = [0, 0, 0];
  }

  // How bright the picture is at a place in it (shares of its width and height).
  at(camera, sx, sy) {
    const G = this.game, atmo = G.atmo, S = G.scenery, P = camera.projectionMatrix.elements, d = this._d, p = camera.position;
    if (!atmo?.sample) return 0;
    const k = G.post?.final?.u?.uExposure?.value ?? 0.5;
    d.set((sx * 2 - 1) / P[0], (1 - sy * 2) / P[5], -1).normalize().applyQuaternion(camera.quaternion);
    // the light on something white out there: the sun's and the sky's
    const sun = LUMA(atmo.sunIrradiance(1.4, this._l)), high = Math.max(0.05, atmo.sunDir?.y ?? 0.3), sky = LUMA(atmo.ambSky);
    const cloud = WHITE * (sun * 0.32 + sky);
    // what is seen that way with no cloud in it
    let light;
    if (d.y > -0.02) light = LUMA(atmo.sample(d.x, d.y, d.z, this._o));
    else {
      light = 0;
      const far = Math.min(14000, Math.max(0, p.y) / -d.y), haze = 1 - Math.exp(-far / 42000 * 2.2);
      const N = S?.north, L = S?.heightAt;
      if (N?.mouth && L && near(p, N)) {
        // up in the north: is it snow? Four looks along the way down to the water
        for (let j = 1; j <= 4 && !light; j++) { const s = far * j / 4, h = L(p.x + d.x * s, p.z + d.z * s); if (h > 25 && h > p.y + d.y * s - 40) light = WHITE * (sun * (0.15 + 0.85 * high) + sky); }
      }
      if (!light) light = 0.25 * sky;
      if (haze > 0.05) light += (LUMA(atmo.sample(d.x, 0.02, d.z, this._o)) - light) * haze;
    }
    // near the sun the picture glows (the last pass's bloom)
    const c = atmo.sunDir ? d.dot(atmo.sunDir) : 0; if (c > 0.95 && d.y > -0.02) light += 0.6 * smooth(0.95, 1, c);
    // cloud in the way (or round us)
    const W = G.world;
    if (W?.cloudAt) {
      let tau = 0;
      for (let j = 0, s = 30; j < 10 && tau < 2.5; j++, s *= 1.75) tau += W.cloudAt(p.x + d.x * s, p.y + d.y * s, p.z + d.z * s) * 0.05 * s * 0.6;
      light += (Math.max(cloud, light) - light) * (1 - Math.exp(-tau));
    }
    return tone(light * k);
  }

  // Called with each frame the display draws. Returns the step.
  look(camera, now) {
    if (this.fixed !== null) return this.level = this.fixed;
    if (now >= this.t && now - this.t < EVERY) return this.level;
    this.t = now;
    const j = this.i = (this.i + 1) % SPOTS.length;
    this.bright[j] = (this.game.atmo?.E0 ?? 9) < 4 ? 0 : this.at(camera, SPOTS[j][0], SPOTS[j][1]);          // (by night: as it always was)
    const to = stepOf(Math.max(this.bright[0], this.bright[1], this.bright[2], this.bright[3]));
    if (to >= this.level) { this.level = to; this.low = now; }
    else if (now - this.low > HOLD || now < this.low) { this.level--; this.low = now; }
    return this.level;
  }
}
const near = (p, N) => { const a = N.mouth, b = N.head ?? a, x = (a.x + b.x) / 2, z = (a.z + b.z) / 2; return Math.hypot(p.x - x, p.z - z) < Math.hypot(a.x - b.x, a.z - b.z) / 2 + 7000; };
