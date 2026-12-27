// The launch from a briefing: the table comes up once more (or is there already), what stood on it goes out, the ground grows under an eye that falls into it and turns from light to land, lit by the sun of
// the flight to come; the eye levels out, that flight's own sky comes over the table and then its sea, in the colours and with the horizon of its first picture (src/briefing-sky.js), and behind that soft
// picture the flight begins and its first pictures are drawn, long ones too; it goes when they stand, and is hardly seen to. The mission's name stands over it as on the menus' card (#go-card, whose
// place it takes when the table has this mission's ground: src/menu-pages.js, `launch`). As long as the card is, and no longer. What the table does meanwhile: `plunge` in src/briefing-table.js.
import { game, on } from './game.js';
import { calm } from './menu-pages.js';
import { skyOf, paintSky, headingOf } from './briefing-sky.js';
const DOWN = 750, UP = 420;      // (milliseconds: the fall, and the light going out again)
// How much of that sky stands round the table instead of the room (it is drawn there by the room itself: uSkyK), and then how much of the picture lies over all of it, `t` of the way down.
const soft = (a, b, t) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
export const veil = t => [soft(0.32, 0.66, t), soft(0.62, 0.97, t)];
export const W = 40, H = 23, DEG = Math.PI / 180;
// The eye that picture is seen with: `h` the heading, `p` how far it looks up, th: half its height at one metre.
export function looks(h, p, wide, y = 300, out = {}) {
  const s = Math.sin(h), c = Math.cos(h), q = Math.sin(p), k = Math.cos(p), base = Math.tan(25 * DEG) * Math.pow(Math.max(1, 1.55 / wide), 0.82);      // (as the camera of src/flight.js has it: wider on a tall screen)
  return Object.assign(out, { forward: [-s * k, q, -c * k], right: [c, 0, -s], up: [s * q, k, c * q], th: base, wide, y, h, p, rims: null });
}
// (without a sky to paint, a plain light in its colour: white over a night would be a slap)
const LIGHT = { night: '#6d8496', storm: '#9fafb8', front: '#a9b8c0', overcast: '#c3ced4', mist: '#dbe3e6', dusk: '#f0d8bf', dawn: '#f3e2d0' };

export function installDive(table) {
  const D = document, body = D.body, $ = id => D.getElementById(id), light = $('dive'), card = $('go-card'); let busy = false, parts = null, rows = 0, view = null, S = null, runs = [];
  function screen() {
    if (parts) return parts; const c = D.createElement('canvas'), g = c.getContext?.('2d'); c.width = W; c.height = H; c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;opacity:0;will-change:opacity'; light.append(c);
    return parts = g?.createImageData && g.putImageData ? { c, g, I: g.createImageData(W, H), plain: new Float32Array(W * H * 4) } : { c };
  }
  // so many of its rows (5 ms of sums for all 23 cold, 1 warm: they are spread over the first pictures of the fall)
  function paint(n) {
    const P = parts, to = Math.min(H, rows + n); if (!S || !P?.I?.data || rows >= H) return; paintSky(S, view, W, H, P.I.data, rows, to, P.plain, table.grade); rows = to; if (rows < H) return;
    P.g.putImageData(P.I, 0, 0); table.around(P.plain);
  }
  // the camera of the flight itself, as soon as there is one: the picture goes over to what it sees (a part of the way each time, so that nothing jumps)
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  function follow() {
    const c = game.camera, m = c?.matrixWorld?.elements; if (!S || !m || !view) return; const h = Math.atan2(m[8], m[10]), p = Math.asin(Math.max(-1, Math.min(1, -m[9]))), to = Math.tan((c.fov ?? 50) * DEG / 2); S = seen(game.scenery?.sky) ?? S;
    const dh = wrap(h - view.h), dp = p - view.p; if (Math.abs(dh) + Math.abs(dp) < 0.004 && rows >= H) return; looks(view.h + dh * 0.5, view.p + dp * 0.5, innerWidth / innerHeight, c.position?.y ?? 300, view); view.th += (to - view.th) * 0.5; rows = 0; paint(H);
  }
  const seen = name => name && skyOf(game.atmo, name, game.scenery?.sky) || null, stop = () => { for (const r of runs) r?.cancel?.(); runs = []; };
  // m: the mission; words: { name, say }; go: begins the flight. False when there is nothing to fall into: then it is as it was without a table.
  function dive(m, words, go) {
    if (busy) return true; if (!light?.animate || !card || calm()) return false; S = seen(m.sky ?? 'dusk'); const h = headingOf(m, S?.sun); if (!table.plunge(m, DOWN / 1000, S && { sky: S, heading: h })) return false; busy = true;
    $('gc-name').textContent = words.name ?? ''; $('gc-say').textContent = words.say ?? ''; card.className = 'in dive'; card.hidden = false; body.classList.add('dive');
    game.sound?.ui?.('uiLaunch'); setTimeout(() => game.sound?.ui?.('tableDive', 0.9), 130); if (body.classList.contains('pad')) game.haptics?.pulse?.(0.45, 0.27, 130);
    light.getAnimations?.().forEach(x => x.cancel()); stop(); light.hidden = false; const P = screen(); if (!P.I?.data) S = null;
    if (S) { light.style.background = 'none'; light.style.opacity = 1; view = looks(h, -4.5 * DEG, innerWidth / innerHeight); rows = 0; runs.push(P.c.animate([0, 0.62, 0.7, 0.78, 0.86, 0.93, 1].map(t => ({ offset: t, opacity: veil(t)[1] })), { duration: DOWN, fill: 'forwards' })); }
    else { light.style.background = `radial-gradient(circle at 50% 52%,#fff,${LIGHT[m.sky] ?? '#edf4f6'} 62%)`; light.animate([{ opacity: 0 }, { opacity: 0, offset: 0.42, easing: 'cubic-bezier(.5,0,.8,.6)' }, { opacity: 1 }], { duration: DOWN, fill: 'forwards' }); }
    const away = () => { if (!busy) return; busy = false; light.animate([{ opacity: 1 }, { opacity: 0 }], { duration: UP, easing: 'cubic-bezier(.3,0,.5,1)', fill: 'forwards' }); setTimeout(() => { if (busy) return; light.hidden = true; stop(); light.getAnimations?.().forEach(x => x.cancel()); light.style.opacity = 0; S = view = null; }, UP + 30); };
    setTimeout(() => {
      card.hidden = true; card.className = ''; const from = performance.now(); let n = 0; table.landed(); try { go(); } catch (e) { console.error('The flight did not begin:', e); } body.classList.remove('dive');
      const off = on('frame', () => { follow(); if (++n < 4 || performance.now() - from < 160) return; off?.(); away(); }); setTimeout(away, 7000);          // (whatever happens the light does not stay)
    }, DOWN + 20);
    return true;
  }
  // nothing is pressed while it falls
  addEventListener('click', e => { if (busy) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  const pages = game.menus?.pages, plain = pages?.launch;
  // from the briefing itself ("Launch"; it begins what the button itself begins). A duel has a card of its own, the two aircraft nose to nose: MENUS' `launch` knows a rival by his name
  addEventListener('click', e => {
    const b = e.target?.closest?.('#br-launch'), m = b && !busy ? game.missions?.briefed : null; if (!m || !table.on) return;
    const go = () => game.missions.start(m.id), said = { name: m.name, say: m.place ?? '' }; if (m.rival ? plain && !calm() && (plain(said, go), true) : dive(m, said, go)) { e.stopImmediatePropagation(); e.preventDefault(); }
  }, true);
  // ...and from choosing the aircraft after it, or from the debrief ("Fly again": into the ground he has just flown over): the card asks here first
  if (plain) pages.launch = (o = {}, go) => { const m = game.menus?.picking || table.telling ? table.mission : null; if (busy || !(m && !m.rival && m.name === o.name && dive(m, o, go))) plain(o, go); };
  // (for pictures: the fall held at `f` of its way, with all that lies over it; let go of with `hold(null)`)
  function hold(m, f = 0) {
    if (!m) { table.landed(); light.hidden = true; light.style.opacity = 0; if (parts) parts.c.style.opacity = 0; S = view = null; return true; } S = seen(m.sky ?? 'dusk'); const h = headingOf(m, S?.sun); if (!table.plunge(m, 1e6, S && { sky: S, heading: h })) return false;
    const P = screen(); view = looks(h, -4.5 * DEG, innerWidth / innerHeight); rows = 0; paint(H); table.step(f * 1e6); table.aim(); light.hidden = false; light.style.background = 'none'; light.style.opacity = 1; P.c.style.opacity = S ? veil(f)[1] : 0; return !!S;
  }
  return { dive, hold, paint: () => { if (busy) paint(5); }, get busy() { return busy; }, get view() { return view; } };
}
