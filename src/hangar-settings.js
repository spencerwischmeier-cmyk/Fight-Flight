// Settings, from the title screen: the pause menu's own sheet, sorted into three groups with a tab each (Flying, Sound,
// Picture), so every row has room, says what it does, and nothing scrolls on the smallest phone. The rows themselves
// are wired where they always were (main.js, arsenal.js): this only sorts them, words them, and puts them back to
// standard. The pause menu in a flight has the same groups (body.wayin; a page that a test drives keeps its one sheet with every row).
import { game, on } from './game.js';

// Each row: what finds it, its group, its place in the group (the few that matter first), what it does in a few words.
const ROWS = [
  ['[data-assist]', 'flying', 1, 'Expert: no help with the turn'],
  ['[data-level]', 'flying', 2, 'How many hits, how keen they are'],
  ['[data-invert]', 'flying', 3, 'Off: push up to climb'],
  ['[data-rumble]', 'flying', 4, 'Hits, guns and hard turns'],
  ['[data-enemies]', 'flying', 5, 'In free flight'],
  ['[data-takeoff]', 'flying', 6, 'The film as a flight begins'],
  ['[data-wing]', 'flying', 7, 'A friend in free flight'],
  ['[data-music]', 'sound', 1, ''],
  ['[data-effects]', 'sound', 2, 'Engines, guns, warnings'],
  ['[data-voices]', 'sound', 3, 'The words still show when off'],
  ['#killcam-next', 'picture', 6, 'A look at the end of your best shots'],
  ['[data-quality]', 'picture', 1, 'Auto keeps it smooth'],
  ['[data-comfort]', 'picture', 2, 'Less, if it makes you queasy'],
  ['#sky-next', 'picture', 3, 'Tap for the next one'],
  ['[data-rate]', 'picture', 4, 'A line of figures in flight'],
  ['[data-size]', 'picture', 5, 'Figures and words in flight'],
];
// How the game comes: the button of each row that is pressed for a player who has changed nothing.
export const STANDARD = ['[data-assist="1"]', '[data-level="normal"]', '[data-invert="0"]', '[data-rumble="1"]', '[data-enemies="1"]', '[data-takeoff="1"]',
  '[data-music="2"]', '[data-effects="1"]', '[data-voices="1"]', '[data-quality="auto"]', '[data-comfort="full"]', '[data-rate="0"]', '[data-size="normal"]'];

export function installSettings() {
  const menu = document.getElementById('menu'), tabs = document.getElementById('set-tabs'), reset = document.getElementById('set-reset');
  const buttons = [...(tabs?.querySelectorAll?.('[data-set-tab]') ?? [])];
  if (!menu || !reset || !buttons.length) return;
  for (const [find, group, place, words] of ROWS) {
    const row = menu.querySelector(find)?.closest('.row'), name = row?.querySelector('span');
    if (!row) continue;
    row.dataset.set = group; row.style.setProperty('--o', place);
    if (words && name) name.dataset.say = words;      // (shown by the styles, in Settings only)
  }
  const isUp = () => !menu.hidden && menu.classList.contains('settings'), sorted = () => !menu.hidden && (isUp() || document.body.classList.contains('wayin'));
  function show(group) {
    menu.dataset.group = group;
    for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.setTab === group));
  }
  for (const b of buttons) b.addEventListener('click', () => show(b.dataset.setTab));

  // ---- back to standard: pressed twice, so that a thumb gone astray changes nothing. It presses the rows' own buttons.
  // (and the row that is one button, on or off: the game comes with it off)
  const changed = () => [...STANDARD.map(s => menu.querySelector(s)).filter(b => b && b.getAttribute('aria-pressed') !== 'true'), ...['#killcam-next'].map(s => menu.querySelector(s)).filter(b => b?.getAttribute('aria-pressed') === 'true')];
  let sure = 0;
  function word() {
    const n = changed().length, text = !n ? 'All as standard' : sure ? 'Press again to reset' : 'Reset to standard';
    if (reset.textContent !== text) reset.textContent = text;
    if (reset.disabled !== !n) reset.disabled = !n;
  }
  const calm = () => { clearTimeout(sure); sure = 0; word(); };
  reset.addEventListener('click', () => {
    if (!sure) { sure = setTimeout(calm, 4000); word(); return; }
    for (const b of changed()) b.click();
    calm();
    document.getElementById('resume')?.focus({ preventScroll: true });      // (the button has just gone grey under the ring)
  });
  menu.addEventListener('click', e => { if (isUp() && e.target !== reset) calm(); });
  // how much the copy for playing without a connection takes on this device: sounds, music and pictures (it grows between flights; nothing is said when there is none)
  const kept = async () => {
    try {
      const all = navigator.serviceWorker?.controller && await navigator.storage?.estimate?.(), mb = Math.round((all?.usage ?? 0) / 1048576), name = menu.querySelector('[data-music]')?.closest('.row')?.querySelector('span');
      if (name && mb > 0) name.dataset.say = `Kept offline: ${mb} MB`;
    } catch (e) { /* (a browser that will not say) */ }
  };
  new MutationObserver(() => { if (isUp()) { show('flying'); calm(); kept(); } }).observe(menu, { attributes: true, attributeFilter: ['hidden'] });
  show('flying');

  // ---- the shoulder buttons step from group to group, as they do from tab to tab in the hangar
  let held = true;
  on('frame', () => {
    if (!sorted()) { held = true; return; }
    let by = 0;
    try { for (const gp of navigator.getGamepads ? navigator.getGamepads() : []) if (gp && gp.connected) { by = (gp.buttons[5]?.pressed ? 1 : 0) - (gp.buttons[4]?.pressed ? 1 : 0); break; } } catch (err) { /* blocked inside some embedded viewers */ }
    if (by && !held) {
      const b = buttons[(buttons.findIndex(x => x.dataset.setTab === menu.dataset.group) + by + buttons.length) % buttons.length];
      show(b.dataset.setTab); b.focus({ preventScroll: true }); game.sound?.ui?.('uiNext');
    }
    held = !!by;
  });
}
