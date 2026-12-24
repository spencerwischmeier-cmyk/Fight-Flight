// Hangar: the jets and paint to choose from, upgrades, medals and the pilot's saved record.
//
// The thinking is in three plain files with no page in them: progress.js (the saved record), paint.js (the paint
// schemes) and medals.js. This file joins them to the game: it passes the news on to the record, puts the chosen
// paint on the jet, and runs the hangar screen (the #hangar section in index.html), which sits over the live
// picture with the jet circling behind it.
import * as THREE from 'three';
import { game, on, emit } from './game.js';
import { Progress, KEY } from './progress.js';
import { PAINTS, paintById } from './paint.js';
import { MEDALS, medalById } from './medals.js';

const $ = id => document.getElementById(id);
const num = n => Math.round(n).toLocaleString('en-US');
const clock = s => {
  s = Math.floor(s);
  const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, ss = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
};
// write to the page only when the words have changed
const say = (el, text) => { if (el.textContent !== text) el.textContent = text; };
const mark = (el, name, value) => { if (el.getAttribute(name) !== value) el.setAttribute(name, value); };

// Called once by main.js when the game has been built, before the title screen shows.
export function install() {
  const progress = new Progress({
    load: () => game.store.get(KEY, null), save: text => game.store.set(KEY, text),
    clock: () => game.time, announce: emit,
  });
  game.progress = progress;

  // ---- the news from the fight and the missions goes into the record
  let clearAway = () => {};                  // closes the hangar screen, once there is one (set further down)
  on('begin', () => { clearAway(); progress.begin(); });
  on('end', () => progress.end());
  on('kill', (left, how) => progress.kill(left, how));
  on('hit', damage => progress.hit(damage));
  on('respawn', () => progress.respawn());
  on('wave', () => progress.wave());
  on('clear', () => progress.clear());
  on('mission:end', result => progress.missionEnd(result));
  // the phone is put away mid-flight: keep the time flown so far
  document.addEventListener('visibilitychange', () => { if (document.hidden) progress.keep(); });

  // ---- medals: a notice when one is earned. The fight has its own notices ("Destroyed", "Wave cleared") at the
  // same moment, so ours wait their turn.
  const earned = [];
  let noticeTimer = 0;
  const notice = () => {
    noticeTimer = 0;
    const m = earned.shift();
    if (!m) return;
    const text = `Medal earned: ${m.name}`;
    game.toast(text, 'good');
    if (!m.again) {                            // two rising notes, made from the game's own beeps
      const snd = game.sound;
      snd?.beep?.(988, 0.09, 0.09, 'sine', 0, 0, snd.master); snd?.beep?.(1319, 0.22, 0.09, 'sine', 0.1, 0, snd.master);
    }
    // if the fight talks over it straight away, say it once more a little later
    if (!m.again) setTimeout(() => {
      if (game.ui.toast.textContent === text) return;
      m.again = true; earned.push(m);
      if (!noticeTimer) noticeTimer = setTimeout(notice, 1600);
    }, 800);
    if (earned.length) noticeTimer = setTimeout(notice, 2100);
  };
  on('medal', m => { earned.push({ name: m.name, again: false }); if (!noticeTimer) noticeTimer = setTimeout(notice, 1900); });

  // ---- paint: the chosen scheme goes on at start-up
  const wear = id => game.jet?.setPaint?.(paintById(id) ?? PAINTS[0]);
  wear(progress.selected.paint);

  // ---- the hangar screen
  const el = $('hangar'), openBtn = $('hangar-open');
  let isOpen = false, tab = 'paint';
  let look = progress.selected.paint;          // the scheme being looked at (it may not be owned yet)
  let lookMedal = null;                        // the medal whose words are showing
  if (!el || !openBtn || !$('hg-swatches')) { game.hangar = { open() {}, close() {}, get isOpen() { return false; } }; return; }

  const ui = {
    panel: el.querySelector('.sheet'), credits: $('hg-credits'), swatches: $('hg-swatches'), name: $('hg-paint-name'), state: $('hg-paint-state'),
    about: $('hg-paint-about'), buy: $('hg-buy'), stats: $('hg-stats'), medals: $('hg-medals'), info: $('hg-medal-info'), back: $('hg-back'),
    bodies: { paint: $('hg-paint'), record: $('hg-record') }, tabs: [...el.querySelectorAll('[data-hg-tab]')],
  };

  // one button a scheme, showing its three main colours
  const swatches = PAINTS.map(p => {
    const b = document.createElement('button');
    b.dataset.paint = p.id;
    b.style.setProperty('--a', p.swatch[0]); b.style.setProperty('--b', p.swatch[1]); b.style.setProperty('--c', p.swatch[2]);
    b.addEventListener('focus', () => preview(p.id));            // moving the focus along the row tries each one on
    b.addEventListener('click', () => { preview(p.id); if (progress.owns('paint', p.id)) progress.select('paint', p.id); render(); });
    ui.swatches.appendChild(b);
    return b;
  });
  const STATS = [
    ['Missile kills', s => num(s.missileKills)], ['Gun kills', s => num(s.gunKills)], ['Shot down', s => num(s.shotDown)],
    ['Sorties', s => num(s.sorties)], ['Time flown', s => clock(s.time)],
    ['Missions', s => num(s.missionsCleared) + (progress.bestRank ? ` · best ${progress.bestRank}` : '')],
  ].map(([label, value]) => {
    const d = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd');
    dt.textContent = label; d.append(dt, dd); ui.stats.appendChild(d);
    return { dd, value };
  });
  const badges = MEDALS.map(m => {
    const b = document.createElement('button');
    b.dataset.medal = m.id; b.textContent = m.mark;
    const show = () => { lookMedal = m.id; render(); };
    b.addEventListener('focus', show); b.addEventListener('click', show);
    ui.medals.appendChild(b);
    return b;
  });

  function preview(id) {
    if (look === id && game.jet?.paintId === id) return;
    look = id;
    wear(id);
    render();
  }

  function render() {
    const mine = progress.selected.paint;
    say(ui.credits, num(progress.credits));
    // paint
    for (const b of swatches) {
      const p = paintById(b.dataset.paint), owned = progress.owns('paint', p.id);
      mark(b, 'data-state', p.id === mine ? 'on' : owned ? 'owned' : 'locked');
      mark(b, 'aria-pressed', String(p.id === look));
      mark(b, 'aria-label', `${p.name}: ${p.id === mine ? 'in use' : owned ? 'owned' : num(p.price) + ' credits'}`);
    }
    const p = paintById(look) ?? PAINTS[0], owned = progress.owns('paint', p.id), short = p.price - progress.credits;
    say(ui.name, p.name);
    say(ui.state, p.id === mine ? 'In use' : owned ? 'Owned' : `${num(p.price)} credits`);
    say(ui.about, p.about);
    if (ui.buy.hidden !== owned) ui.buy.hidden = owned;
    if (!owned) {
      if (ui.buy.disabled !== short > 0) ui.buy.disabled = short > 0;
      say(ui.buy, short > 0 ? `Need ${num(short)} more` : `Buy for ${num(p.price)}`);
    }
    // record
    for (const s of STATS) say(s.dd, s.value(progress.stats));
    let have = 0;
    for (const b of badges) {
      const got = !!progress.medals[b.dataset.medal], m = medalById(b.dataset.medal);
      if (got) have++;
      mark(b, 'data-earned', got ? '1' : '0');
      mark(b, 'aria-pressed', String(b.dataset.medal === lookMedal));
      mark(b, 'aria-label', `${m.name}: ${m.how} ${got ? 'Earned.' : 'Not yet earned.'}`);
    }
    const m = medalById(lookMedal);
    say(ui.info, m ? `${m.name}. ${m.how} ${progress.medals[m.id] ? 'Earned.' : 'Not yet.'}` : `${have} of ${MEDALS.length} medals earned. Pick one to see how it is won.`);
  }

  function showTab(name) {
    tab = name;
    for (const b of ui.tabs) mark(b, 'aria-pressed', String(b.dataset.hgTab === name));
    for (const k in ui.bodies) ui.bodies[k].hidden = k !== name;
  }

  // ---- where the jet sits on screen. The title screen's camera circles the jet and looks straight at it, which
  // would put the jet behind the panel. So while the hangar is up the camera is turned a little after the rig
  // has placed it (and brought a touch closer): the jet then shows in the space beside the panel, or above it on
  // a tall screen. It is the real camera that turns, so the sea, the sky and everything else stay in step.
  const view = { k: 0, cx: 0.5, cy: 0.5, closer: 0.1 };          // k: 0 the rig's own view, 1 fully turned
  const turnE = new THREE.Euler(0, 0, 0, 'YXZ'), turnQ = new THREE.Quaternion();
  function measure() {
    const r = ui.panel.getBoundingClientRect(), W = innerWidth || 1, H = innerHeight || 1;
    if (r.width > W * 0.7) { view.cx = 0.5; view.cy = (64 + r.top) / 2 / H; }       // panel along the bottom
    else { view.cx = r.left / 2 / W; view.cy = 0.5; }                                // panel down the right-hand side
  }
  const slide = k => { view.k = k; };
  const rig = game.rig, rigUpdate = rig.update;
  rig.update = function (dt, flight, input, aspect) {
    rigUpdate.apply(this, arguments);
    if (view.k <= 0 || this.mode !== 'orbit') return;
    const cam = game.camera, k = view.k, th = Math.tan(cam.fov * Math.PI / 360);      // half the picture's height, a metre out
    cam.position.lerp(flight.pos, view.closer * k);
    // turn right to move the jet left on screen, look down to move it up
    turnE.set(-Math.atan((0.5 - view.cy) * 2 * th) * k, -Math.atan((0.5 - view.cx) * 2 * th * aspect) * k, 0);
    cam.quaternion.multiply(turnQ.setFromEuler(turnE));
  };

  function open(opts = {}) {
    if (isOpen) return;
    if (game.started) game.end();              // a key or controller press that also started a flight: come back
    isOpen = true;
    look = progress.selected.paint; lookMedal = null;
    el.hidden = false;
    game.ui.start.hidden = true;
    showTab(opts.tab ?? 'paint');
    render();
    measure();
    if (opts.snap) slide(1);
    (swatches.find(b => b.dataset.paint === look) ?? ui.back).focus({ preventScroll: true });
  }
  // `quiet` is for when flying starts: the title screen is not coming back
  function shut(quiet = false) {
    if (!isOpen) { if (quiet) slide(0); return; }
    isOpen = false; drag.id = null; spin = 0;
    el.hidden = true;
    look = progress.selected.paint;
    wear(look);                                // a scheme tried on but not bought comes off again
    if (quiet) { slide(0); return; }
    game.ui.start.hidden = false;
    openBtn.focus({ preventScroll: true });
  }

  openBtn.hidden = false;
  openBtn.addEventListener('click', () => open());
  // Enter on the button opens the hangar; without this the same key press would also start a flight (controls.js)
  openBtn.addEventListener('keydown', e => { if (e.code === 'Enter') e.stopPropagation(); });
  ui.back.addEventListener('click', () => shut());
  for (const b of ui.tabs) b.addEventListener('click', () => { showTab(b.dataset.hgTab); render(); });
  ui.buy.addEventListener('click', () => {
    const p = paintById(look);
    if (!p || progress.buy('paint', p.id) !== 'ok') { render(); return; }
    game.toast(`${p.name} is yours`, 'good');
    render();
    swatches.find(b => b.dataset.paint === p.id)?.focus({ preventScroll: true });      // the Buy button has gone
  });
  el.addEventListener('click', e => { if (e.target.closest('button')) game.sound?.click?.(); });
  on('progress:change', () => { if (isOpen) render(); });
  addEventListener('resize', () => { if (isOpen) { measure(); if (view.k >= 1) slide(1); } });

  // ---- turning the jet round: a finger dragged across the picture, the right stick, or Q and E
  const drag = { id: null, x: 0 };
  let spin = 0;
  el.addEventListener('pointerdown', e => {
    if (e.target.closest('.sheet') || drag.id !== null) return;
    drag.id = e.pointerId; drag.x = e.clientX;
    try { el.setPointerCapture(e.pointerId); } catch (err) { /* the pointer has already gone */ }
  });
  el.addEventListener('pointermove', e => {
    if (e.pointerId !== drag.id) return;
    game.rig.orbit -= (e.clientX - drag.x) * 0.011;
    drag.x = e.clientX;
  });
  const drop = e => { if (e.pointerId === drag.id) drag.id = null; };
  el.addEventListener('pointerup', drop); el.addEventListener('pointercancel', drop);
  addEventListener('keydown', e => {
    if (!isOpen) return;
    if (e.code === 'Escape') { e.preventDefault(); shut(); }
    else if (e.code === 'KeyQ') spin = -1;
    else if (e.code === 'KeyE') spin = 1;
  });
  addEventListener('keyup', e => { if (e.code === 'KeyQ' || e.code === 'KeyE') spin = 0; });

  on('frame', dt => {
    if (!isOpen && view.k <= 0) return;
    // ease the picture across as the hangar opens and closes
    const want = isOpen ? 1 : 0;
    if (view.k !== want) {
      let k = view.k + (want - view.k) * Math.min(1, dt * 7);
      if (Math.abs(want - k) < 0.004) k = want;
      slide(k);
    }
    if (!isOpen) return;
    let turn = spin;
    try {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      for (const gp of pads) if (gp && gp.connected) { const x = gp.axes[2] ?? 0; if (Math.abs(x) > 0.15) turn += x; break; }
    } catch (err) { /* blocked inside some embedded viewers */ }
    const rig = game.rig;
    if (turn) rig.orbit += turn * dt * 2.2;
    if (turn || drag.id !== null) rig.orbit -= dt * 0.16;          // while it is being turned by hand it does not drift on by itself
  });

  clearAway = () => shut(true);
  game.hangar = { open, close: () => shut(), get isOpen() { return isOpen; }, get turned() { return view.k; } };
  emit('progress:change', progress.record);
}
