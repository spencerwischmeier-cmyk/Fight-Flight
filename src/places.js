// Where one is: the name of an island, or of the Long Sound, comes up for a few seconds under the warnings' place as the jet gets there
// (once a flight for each), and on the big map the two lands furthest off are named on its rim, with how far they are, so that
// they can be found in free flight. Drawn on the flat display; nothing is drawn, and nothing worked out but twice a second, the rest of the time.
import { game, on } from './game.js';

const LONG = 4.2, AGAIN = 600, NM = 1852;                    // seconds a name stays; and before the same one may come up again
const INK = '#f6ecda', DIM = 'rgba(246,236,218,0.7)';
const lap = d => d - 65536 * Math.round(d / 65536);

// Which place a point is in: its name, or null. The Sound comes before the land it is cut into.
export function placeAt(S, x, y, z) {
  if (!S || y > 3500) return null;
  const line = S.north?.sound;
  if (line && y < 900) for (let i = 4; i < line.length; i += 2) { const q = line[i], w = q.width / 2 + 60, a = lap(x - q.x), b = lap(z - q.z); if (a * a + b * b < w * w) return line.name; }
  for (const s of S.islands ?? []) { const a = lap(x - s.x), b = lap(z - s.z), r = s.land + 900; if (a * a + b * b < r * r) return s.name; }
  return null;
}

export function installPlaces() {
  const told = new Map();
  let name = '', from = -99, look = 0, hooked = false;
  on('begin', () => { told.clear(); name = ''; look = 0; });
  // (after everybody else's drawing has been put on the list, so that the map does not cover its own rim's names)
  on('frame', () => { if (!hooked) { hooked = true; on('hud', draw); } });
  function draw(hud, camera, t) {
    const S = game.scenery, P = game.flight?.pos, g = hud?.g;
    if (!S || !P || !g) return;
    if (t < look - 1) { told.clear(); look = 0; from = -99; }           // (the flight's clock has begun again)
    // (while a boss has the stage, and in the half minute before it, there is one name on the display: his. A place he gets to meanwhile counts as told)
    const B = game.boss, his = !!B && (B.on && !B.lesser || !!B.film || B.omenK > 0 || B.peace > 0); if (his) from = -99;
    if (t >= look) {
      look = t + 0.5;
      const n = placeAt(S, P.x, P.y, P.z);
      if (n && !his && !(t - told.get(n) < AGAIN)) { if (t - from > LONG) { name = n.toUpperCase(); from = t; told.set(n, t); } } else if (n) told.set(n, t);
    }
    const age = t - from;
    if (age >= 0 && age < LONG && !hud.word && !hud.mapUp && !game.combat?.player?.dead) {
      const x = hud.w / 2, rows = globalThis.document?.body?.classList, y = (hud.warnY ?? hud.h * 0.22) + 24 + (hud.w > hud.h && hud.h < 500 ? (rows?.contains?.('fourthrow') ? 34 : rows?.contains?.('thirdrow') ? 18 : 0) : 0);          // (the notice stands lower where the objective has a third or fourth row: index.html)
      if (hud.room?.(x, y, name.length * 15, 24) ?? true) {
        g.save(); g.globalAlpha = Math.min(1, age / 0.5, (LONG - age) / 0.9); g.textAlign = 'center'; g.textBaseline = 'middle';
        g.font = '600 20px "Saira", system-ui, sans-serif'; g.fillStyle = INK; hud._text(name, x, y); g.restore();
      }
    }
    if (hud.mapUp && game.mode === 'free' && hud._place && S.islands) for (const s of S.islands) {
      if (s.kind !== 'north' && s.kind !== 'gorge') continue;
      const p = hud._place(s);
      if (!p.rim) continue;
      const x = p.x + (p.rx - p.x) * 0.24, y = p.y + (p.ry - p.y) * 0.12, d = Math.round(Math.hypot(lap(s.x - P.x), lap(s.z - P.z)) / NM);
      if (s.off !== d) { s.off = d; s.offText = `${s.name.toUpperCase()} ${d}`; }
      g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 10px "Saira", system-ui, sans-serif'; g.fillStyle = DIM;
      if (hud.room(x, y, s.offText.length * 7, 13)) hud._text(s.offText, x, y);
      g.restore();
    }
  }
  return draw;
}
