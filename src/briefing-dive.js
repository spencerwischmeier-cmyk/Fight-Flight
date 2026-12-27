// The launch from a briefing: the table comes up once more (or is there already), what stood on it goes out, the ground grows and brightens under an eye that falls into it, a breath of light over the
// whole screen, and behind that light the flight begins and its first pictures are drawn, long ones too; it goes when they stand. The mission's name stands over it as on the menus' card (#go-card, whose
// place it takes when the table has this mission's ground: src/menu-pages.js, `launch`). As long as the card is, and no longer. What the table does meanwhile: `plunge` in src/briefing-table.js.
import { game, on } from './game.js';
import { calm } from './menu-pages.js';
const DOWN = 660, UP = 420;      // (milliseconds: the fall, and the light going out again)
// the light has the sky's own colour: white over a night would be a slap
const LIGHT = { night: '#6d8496', storm: '#9fafb8', front: '#a9b8c0', overcast: '#c3ced4', mist: '#dbe3e6', dusk: '#f0d8bf', dawn: '#f3e2d0' };

export function installDive(table) {
  const D = document, body = D.body, $ = id => D.getElementById(id), light = $('dive'), card = $('go-card'); let busy = false;
  // m: the mission; words: { name, say }; go: begins the flight. False when there is nothing to fall into: then it is as it was without a table.
  function dive(m, words, go) {
    if (busy) return true; if (!light?.animate || !card || calm() || !table.plunge(m, DOWN / 1000)) return false; busy = true;
    $('gc-name').textContent = words.name ?? ''; $('gc-say').textContent = words.say ?? ''; card.className = 'in dive'; card.hidden = false; body.classList.add('dive');
    game.sound?.ui?.('uiLaunch'); game.sound?.ui?.('tableDive', 0.8); if (body.classList.contains('pad')) game.haptics?.pulse?.(0.45, 0.27, 130);
    light.style.background = `radial-gradient(circle at 50% 52%,#fff,${LIGHT[m.sky] ?? '#edf4f6'} 62%)`; light.hidden = false; light.animate([{ opacity: 0 }, { opacity: 0, offset: 0.42, easing: 'cubic-bezier(.5,0,.8,.6)' }, { opacity: 1 }], { duration: DOWN, fill: 'forwards' });
    const away = () => { if (!busy) return; busy = false; light.animate([{ opacity: 1 }, { opacity: 0 }], { duration: UP, easing: 'cubic-bezier(.3,0,.5,1)', fill: 'forwards' }); setTimeout(() => { if (!busy) light.hidden = true; }, UP + 30); };
    setTimeout(() => {
      card.hidden = true; card.className = ''; const from = performance.now(); let n = 0; table.landed(); try { go(); } catch (e) { console.error('The flight did not begin:', e); } body.classList.remove('dive');
      const off = on('frame', () => { if (++n < 4 || performance.now() - from < 160) return; off?.(); away(); }); setTimeout(away, 7000);          // (whatever happens the light does not stay)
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
  return { dive, get busy() { return busy; } };
}
