// Arsenal: the special weapons, the kinds of enemy, and how hard the fight is.
// The numbers and rules are in weapon-data.js and the fighting is done by combat.js; this file is the part the
// player touches: the weapon switch and its buttons, the special weapon's line in the readouts, the extra marks on
// the flat display, the difficulty row in the pause menu, and what the other parts of the game are told.
import { game, on, emit } from './game.js';
import { SPECIALS, KINDS, LEVELS } from './weapon-data.js';

const INK = '#f6ecda', AMBER = '#ffb45e', RED = '#ff5c4d', EDGE = 'rgba(8,12,18,0.5)';
const FONT = '600 11px "Saira", system-ui, sans-serif', SMALL = '600 9px "Saira", system-ui, sans-serif';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

// Called once by main.js when the game has been built, before the title screen shows.
export function install() {
  const { combat, controls, store, params } = game;
  const $ = id => document.getElementById(id);
  const ui = { special: $('special'), swap: $('swap'), fire: $('missile'), line: $('s-sp'), row: $('row-level') };
  const ids = Object.keys(SPECIALS);
  const flying = () => game.started && !game.paused;

  // ---- which special weapon is carried, and which weapon the fire control fires
  // Carry a special weapon. The choice is remembered for next time.
  function select(id) {
    if (!SPECIALS[id]) return false;
    if (combat.special.id !== id) { combat.setSpecial(id); store.set('special', id); }
    refresh();
    return true;
  }
  // Set the fire control to 'standard' (the missile) or 'special'.
  function use(which) { combat.setWeapon(which); refresh(); }
  function say(text) { if (game.started) game.toast(text, 'info'); }

  // the controls: one fire control, a switch between the two weapons, and a way to carry a different special
  controls.on.weapon = () => {
    if (!flying()) return;
    use(combat.weapon === 'special' ? 'standard' : 'special');
    game.sound?.click();
    say(combat.weapon === 'special' ? `${combat.special.name} selected` : 'Missile selected');
  };
  controls.on.swap = () => {
    if (!flying()) return;
    select(ids[(ids.indexOf(combat.special.id) + 1) % ids.length]);
    use('special');
    game.sound?.click();
    say(`${combat.special.name}: ${combat.special.hint}`);            // (short: the notice is one line, and a phone held upright is narrow)
  };
  controls.on.pick = n => {
    if (!flying() || !ids[n]) return;
    select(ids[n]); use('special');
    say(`${combat.special.name} selected`);
  };

  // ---- the buttons and the readout line. Everything here is written only when what it shows has changed.
  ui.special.innerHTML = '<span></span><b></b>';
  ui.special.setAttribute('aria-label', 'Switch between the missile and the special weapon');
  ui.special.setAttribute('aria-pressed', 'false');
  ui.swap.textContent = 'Swap';
  ui.line.innerHTML = '<span></span> <b></b><i class="rail"></i>';
  const el = { name: ui.special.firstChild, count: ui.special.lastChild, lineName: ui.line.firstChild, lineCount: ui.line.querySelector('b'), rail: ui.line.querySelector('i') };
  controls.bind?.(ui.special, 'weapon');
  controls.bind?.(ui.swap, 'swap');
  ui.special.hidden = false; ui.swap.hidden = false; ui.line.hidden = false;

  // (called every frame while flying: it only compares a few values, and touches the page when one has changed)
  const shown = { id: '', which: '', ammo: -1, fill: -1, state: '' };
  function refresh() {
    const W = combat.special, S = combat.sp, ammo = combat.rounds[W.id], special = combat.weapon === 'special';
    const news = shown.id !== W.id || shown.which !== combat.weapon || shown.ammo !== ammo;
    if (shown.id !== W.id || shown.which !== combat.weapon) {
      shown.id = W.id; shown.which = combat.weapon;
      el.name.textContent = W.name; el.lineName.textContent = W.name;
      ui.fire.textContent = special ? W.name : 'Missile';
      ui.fire.setAttribute('aria-label', special ? `Fire ${W.name}` : 'Fire a missile');
      ui.special.setAttribute('aria-pressed', String(special));
      document.body.classList.toggle('sp-on', special);
    }
    if (shown.ammo !== ammo) { shown.ammo = ammo; el.count.textContent = ammo; el.lineCount.textContent = ammo; }
    // how far through its reload it is, in twentieths so the bar is not rewritten every frame
    const fill = ammo > 0 ? Math.round(clamp(1 - (S.ready - combat.now) / W.reload, 0, 1) * 20) / 20 : 0;
    if (shown.fill !== fill) { shown.fill = fill; el.rail.style.setProperty('--f', fill); }
    // what the fire button should look like while the special weapon is selected
    const state = ammo <= 0 ? 'empty' : fill < 1 || S.burst > 0 ? 'wait' : (W.lock === 'multi' ? S.locks > 0 : W.lock === 'single' && combat.locked) ? 'lock' : 'ready';
    if (shown.state !== state) { shown.state = state; ui.fire.dataset.sp = state; }
    // tell the other parts: a different weapon, the other one selected, or rounds used or refilled
    if (news) emit('weapon:change', { id: W.id, name: W.name, ammo, selected: combat.weapon });
  }
  // With a controller the pad of buttons is hidden, so nothing shows that the D-pad works the weapons:
  // say so a few seconds into each of the first few sorties.
  let hintAt = 0;
  on('tick', (dt, input, time) => {
    refresh();
    if (hintAt && time > hintAt) {
      hintAt = 0;
      if (controls.pad && combat.weapon === 'standard') { game.toast('D-pad right: special. Left: swap', 'info'); store.set('pad-hint', String(+store.get('pad-hint', '0') + 1)); }
    }
  });
  on('begin', () => { refresh(); hintAt = +store.get('pad-hint', '0') < 3 ? game.time + 8 : 0; });
  on('end', refresh);

  // a rising pip as each jet of a multi-target lock is caught
  on('multilock', n => game.sound?.beep(1500 + n * 180, 0.05, 0.14));

  // ---- extra marks on the flat display: what kind each enemy is, how much armour a big one has left, the other
  // boxes of a multi-target lock, and where to put the nose for rockets
  const lead = combat.player.pos.clone();
  function label(g, t, x, y) {
    g.strokeStyle = EDGE; g.lineWidth = 3; g.lineJoin = 'round'; g.strokeText(t, x, y);
    g.lineWidth = 1.5; g.lineJoin = 'miter'; g.fillText(t, x, y);
  }
  function line(g, col) { g.strokeStyle = EDGE; g.lineWidth = 3.5; g.stroke(); g.strokeStyle = col; g.lineWidth = 1.5; g.stroke(); }
  on('hud', (hud, camera) => {
    const g = hud.g, W = combat.special, special = combat.weapon === 'special', P = combat.player;
    g.textBaseline = 'middle'; g.font = SMALL;
    for (const e of combat.enemies) {
      if (!e.alive || !e.on) continue;
      const mine = e === combat.target, s = mine ? 15 : 10;
      // (on the left of the box, clear of the gun ring's own word; one drone in a swarm is named, not all of them)
      if (e.k.tag && (mine || e.kind !== 'drone')) { g.textAlign = 'right'; g.fillStyle = e.kind === 'ace' ? RED : INK; label(g, e.k.tag, e.sx - s - 5, e.sy); }
      if (e.maxHp > 150 && e.hp < e.maxHp) {
        const w = 26, f = clamp(e.hp / e.maxHp, 0, 1);
        g.fillStyle = EDGE; g.fillRect(e.sx - w / 2 - 1, e.sy - s - 7, w + 2, 5);
        g.fillStyle = f > 0.4 ? INK : RED; g.fillRect(e.sx - w / 2, e.sy - s - 6, w * f, 3);
      }
      if (special && W.lock === 'multi' && !mine && e.spLock > 0) {
        g.beginPath();
        if (e.spLock >= 1) g.rect(e.sx - 6, e.sy - 6, 12, 12);
        else g.arc(e.sx, e.sy, s + 7, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * e.spLock);
        line(g, e.spLock >= 1 ? RED : AMBER);
      }
    }
    // rockets: a small diamond ahead of the target, set where the burst would meet it
    const t = combat.target;
    if (special && W.lock === 'none' && t && t.alive && !P.dead) {
      const d = t.pos.distanceTo(P.pos);
      if (d < W.range) {
        const p = hud._project(lead.copy(t.pos).addScaledVector(t.vel, (d + 140) / W.speed), camera);
        if (p.on) {
          g.beginPath(); g.moveTo(p.x, p.y - 7); g.lineTo(p.x + 7, p.y); g.lineTo(p.x, p.y + 7); g.lineTo(p.x - 7, p.y); g.closePath();
          line(g, AMBER);
        }
      }
    }
    g.font = FONT; g.textAlign = 'center';
  });

  // ---- difficulty: the row in the pause menu
  function setLevel(id, keep = true) {
    if (!LEVELS[id]) return false;
    combat.setLevel(id);
    if (keep) store.set('level', id);
    for (const b of ui.row.querySelectorAll('[data-level]')) b.setAttribute('aria-pressed', String(b.dataset.level === id));
    emit('level:change', id);
    return true;
  }
  for (const b of ui.row.querySelectorAll('[data-level]')) b.addEventListener('click', () => setLevel(b.dataset.level));
  ui.row.hidden = false;

  // ---- what the other parts of the game can see and do
  const weapons = Object.values(SPECIALS), kinds = Object.keys(KINDS);
  Object.assign(weapons, SPECIALS);          // the list, and each weapon by its id as well
  Object.assign(kinds, KINDS);               // the names (what combat.spawn(n, { kind }) takes), and each kind's numbers by name
  game.arsenal = {
    weapons, kinds, levels: LEVELS,
    get current() { return combat.special; },                 // the special weapon carried
    get selected() { return combat.weapon; },                 // 'standard' or 'special': what the fire control fires
    get ammo() { return combat.rounds[combat.special.id]; },  // rounds left for the special weapon carried
    get level() { return combat.level.id; },
    get lastKill() { return combat.lastKill; },               // { kind, score, how } of the jet the latest 'kill' news was about
    select, use, setLevel,
  };

  // start as the player left things (the page address can say otherwise, for testing: ?level=hard&special=cinder)
  const saved = store.get('special', 'quartet');
  combat.setSpecial(SPECIALS[params.get('special')] ? params.get('special') : SPECIALS[saved] ? saved : 'quartet');
  combat.sp.ready = 0;
  if (!setLevel(params.get('level'), false)) setLevel(LEVELS[store.get('level', 'normal')] ? store.get('level', 'normal') : 'normal', false);
  refresh();
}
