// Arsenal: the special weapons, the kinds of enemy, and how hard the fight is.
// The numbers and rules are in weapon-data.js and the fighting is done by combat.js; this file is the part the
// player touches: the weapon switch and its buttons, the special weapon's line in the readouts, the extra marks on
// the flat display, the difficulty row in the pause menu, and what the other parts of the game are told.
import { buildPlume } from './plume.js';
import { game, on, emit } from './game.js';
import { installCalls } from './calls.js';
import { SPECIALS, KINDS, LEVELS, SHIPS, SITES, LINES, waveMix, upgradeInfo } from './weapon-data.js';
import { installMarks } from './weapon-marks.js';
import { installJam } from './jam-show.js';
import { installWarning } from './warning.js';
import { installSpots } from './spots.js';
import { installMap } from './bigmap.js';
import { installSchool } from './school.js';
import { installPartMarks } from './marks.js';
import { installSize } from './hud-size.js';
import { AMBER, EDGE, Glare, wordAt, lineOf } from './glare.js';          // (they change with the light behind the display)
import { installPlates } from './plates.js';
import { installHurt } from './hurt-show.js';
import { installShave } from './shave.js';
import { installTraits } from './traits.js';
import { FREE_SITES } from './sites.js';
import { archAt, SITE as GORGE } from './gorge.js';
import { SFX, VOICE, WHO } from './sounds.js';     // (only to ask which recordings exist yet, and to name a speaker of our own)

const INK = '#f6ecda', RED = '#ff5c4d';
const BLUE = '#7fd0ff';          // a friend's mark: a blue ring, never a box
const FONT = '600 11px "Saira", system-ui, sans-serif', SMALL = FONT;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

// Called once by main.js when the game has been built, before the title screen shows.
export function install() {
  const { combat, controls, store, params } = game;
  const $ = id => document.getElementById(id);
  const ui = { special: $('special'), swap: $('swap'), fire: $('missile'), line: $('s-sp'), row: $('row-level') };
  const ids = Object.keys(SPECIALS);
  const flying = () => game.started && !game.paused;
  const say = (key, opts) => game.sound?.say?.(key, opts);          // a recorded radio or cockpit line, when there is sound
  const play = (name, opts) => game.sound?.play?.(name, opts);
  // an effect that may not be recorded yet: play it if it is there, or the stand-in (if any) until it is
  const fx = (name, standIn, opts) => { const n = SFX[name] ? name : standIn; return n ? play(n, opts) : null; };
  // one of the arsenal's own radio lines (LINES in weapon-data.js): the recording if there is one; if not, Sundial's
  // and the enemy's are shown as words alone, and the cockpit voice stays silent (a notice says the same thing)
  function radio(key, opts) {
    if (VOICE[key]) return say(key, opts);
    const l = LINES[key];
    if (!l || l[0] === 'jet') return false;
    opts.who = l[0]; opts.text = l[1];
    return say(key, opts);
  }

  installCalls();          // (what there is between the waves of free flight: calls.js)

  // ---- the land, for the fight: enemy jets, missiles and gun rounds keep out of it, and it blocks a lock
  combat.ground = (x, z, y) => game.scenery?.heightAt?.(x, z, y) ?? 0;      // (with a height, the gorge's arches count too)
  combat.tops = (x, z) => game.scenery?.tops?.(x, z) ?? game.scenery?.heightAt?.(x, z) ?? 0;      // (with a city's roofs: whoever flies there flies over them. `e.street`: one who knows his way between them)
  combat.archNear = (x, z) => game.scenery?.archNear?.(x, z) ?? 0;
  combat.landBetween = (a, b) => game.scenery?.landBetween?.(a, b) ?? false;
  // (the natural arches in the gorge stand on nothing, so the ground's height does not know them: src/gorge.js does)
  const round = d => d - 65536 * Math.round(d / 65536);
  combat.arch = (x, y, z) => y < 50 && !!game.scenery?.stoneAt?.(x, y, z) || y < 700 && !!game.scenery?.gorge && Math.abs(round(x - GORGE.x)) < 5000 && !!archAt(round(x - GORGE.x), y, round(z - GORGE.z), 1);
  // enemy aircraft show their lights under every sky but a clear noon (night's moon stands too high to go by the sun)
  const fitLights = () => { const sky = game.scenery?.sky; combat.lights = typeof sky === 'string' ? sky !== 'noon' : null; };
  on('sky:change', fitLights); on('begin', fitLights); on('scenery:ready', fitLights);
  fitLights();

  installHurt(game, on, emit);          // the player's own jet when it is hurt, and the feel of a hit
  game.buildPlume = buildPlume;
  // PLUME: the burners of enemy and friendly aircraft are the LOOK part's own plumes when it hands over its maker
  // (buildPlume in src/plume.js) as game.buildPlume; without it, soft puffs as before
  const fitPlume = () => { if (!combat.plume && typeof game.buildPlume === 'function') combat.setPlume(game.buildPlume({ kind: 'classic', count: 24 })); };
  fitPlume(); on('begin', fitPlume);

  // main.js hands on two details with each piece of the fight's news. Some news now carries a third (the enemy
  // or ship a 'kill' is about), so that news is handed on from here, all three details of it.
  const handOn = combat.onEvent, three = (handOn?.length ?? 0) >= 4;          // main.js hands on all three details of the fight's news now
  combat.onEvent = (name, a, b, c) => {
    // a graze from a gun or flak is a rattle, not the bang of a missile: the sound's own 'hit' is not told of it
    if (name === 'hit' && c === true) { fx('graze', 'hits', { gain: 0.9 }); emit(name, a, b, c); return; }
    if (c === undefined || three) { handOn?.(name, a, b, c); return; }
    game.sound?.event?.(name, a, b, c); emit(name, a, b, c);          // (whoever was listening before hands on two details only)
  };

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
  function note(text) { if (game.started) game.toast(text, 'info'); }

  // the controls: one fire control, a switch between the two weapons, and a way to carry a different special
  controls.on.weapon = () => {
    if (!flying()) return;
    use(combat.weapon === 'special' ? 'standard' : 'special');
    play('switch');
    note(combat.weapon === 'special' ? `${combat.special.name} selected` : 'Missile selected');
    if (combat.weapon === 'special' && combat.specialAmmo > 0) say('bSpecial', { pri: 3, every: 25, ttl: 2 });
  };
  // (the hangar sells the special weapons: one that has not been bought cannot be swapped to. No hangar: all three.)
  const owned = id => game.progress?.owns?.('weapon', id) !== false;
  controls.on.swap = () => {
    if (!flying()) return;
    let next = ids.indexOf(combat.special.id);
    for (let i = 0; i < ids.length; i++) { next = (next + 1) % ids.length; if (owned(ids[next])) break; }
    if (ids[next] === combat.special.id) { use('special'); note(`${combat.special.name}: no other bought`); return; }
    select(ids[next]);
    use('special');
    play('switch');
    note(`${combat.special.name}: ${combat.special.hint}`);            // (short: the notice is one line, and a phone held upright is narrow)
  };
  controls.on.pick = n => {
    if (!flying() || !ids[n]) return;
    if (!owned(ids[n])) { note(`${SPECIALS[ids[n]].name}: not bought yet`); return; }
    select(ids[n]); use('special');
    play('switch');
    note(`${combat.special.name} selected`);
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
  // Swap is only worth a button when there is another special weapon to swap to (the hangar sells them)
  function fitSwap() { const none = ids.filter(owned).length < 2; if (ui.swap.hidden !== none) ui.swap.hidden = none; }
  on('progress:change', fitSwap);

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
    // (a beam's bar is how cold it is)
    const fill = ammo > 0 || combat.beam.left > 0 ? Math.round(clamp(W.lock === 'beam' ? 1 - combat.beam.heat : 1 - (S.ready - combat.now) / W.reload, 0, 1) * 20) / 20 : 0;
    if (shown.fill !== fill) { shown.fill = fill; el.rail.style.setProperty('--f', fill); }
    // what the fire button should look like while the special weapon is selected
    const state = combat.beam.left > 0 ? 'lock' : ammo <= 0 ? 'empty' : fill < 1 || S.burst > 0 ? 'wait' : (W.lock === 'multi' ? S.locks > 0 : W.lock === 'ground' ? combat.drop.target : W.lock === 'beam' ? combat.beam.near : W.lock === 'single' && combat.locked) ? 'lock' : 'ready';
    if (shown.state !== state) { shown.state = state; ui.fire.dataset.sp = state; }
    // tell the other parts: a different weapon, the other one selected, or rounds used or refilled
    if (news) emit('weapon:change', { id: W.id, name: W.name, ammo, selected: combat.weapon });
  }
  // With a controller the pad of buttons is hidden, so nothing shows that the D-pad works the weapons:
  // say so a few seconds into each of the first few sorties.
  let hintAt = 0, gunVoice = null, heavyVoice = null, heavyNext = 0;
  // (the heavy gun's burst is cut short as the firing stops, the way audio.js cuts its own)
  function stopHeavy() {
    const v = heavyVoice, c = game.sound?.ctx;
    heavyVoice = null; heavyNext = 0;
    if (!v) return;
    try { if (c) v.gain.gain.setTargetAtTime(0, c.currentTime, 0.03); v.src.stop((c?.currentTime ?? 0) + 0.2); } catch (err) { /* ended already */ }
  }
  on('end', stopHeavy); on('pause', stopHeavy);
  on('tick', (dt, input, time) => {
    refresh();
    // A bigger gun sounds it: each burst of the gun's sound is played lower and slower, and a little louder, by the
    // gun's weight (the sound itself is audio.js's: this only turns down the speed of the burst it has just begun).
    // A big gun (the aircraft's `gun` 1.5 or more: the AJ-8) has a sound of its own, 'gunHeavy': two or three heavy
    // rounds, 0.3 s, played again and again for as long as rounds are going out. audio.js's own burst is kept from
    // starting while such a gun is fitted (its `gun.next` is held far off: it only starts one when that time has come).
    const G = game.sound?.gun, heavy = !!G && (combat.up.gun ?? 1) >= 1.5 && !!SFX.gunHeavy;
    if (heavy) {
      G.next = 1e12;
      if (combat.gunT != null && combat.now - combat.gunT < 0.11 && !combat.player.dead) {
        if (time >= heavyNext) { heavyVoice = play('gunHeavy', { gain: 1, vary: 0.03 }); heavyNext = time + 0.3; }
      } else if (heavyNext) stopHeavy();
    } else {
      if (heavyNext || (G && G.next >= 1e11)) { stopHeavy(); if (G) G.next = 0; }
      const gv = G?.voice;
      if (gv && gv !== gunVoice) {
        gunVoice = gv;
        if (combat.gunWeight > 1.1 && gv.src?.playbackRate) { gv.src.playbackRate.value *= 1 / combat.gunWeight; if (gv.gain?.gain) gv.gain.gain.value *= 1.15; }
      }
    }
    fitOrder();
    if (hintAt && time > hintAt) {
      hintAt = 0;
      if (controls.pad && combat.weapon === 'standard') { game.toast('D-pad right: special. Left: swap', 'info'); store.set('pad-hint', String(+store.get('pad-hint', '0') + 1)); }
    }
  });
  on('begin', opts => {
    // the hangar's upgrades: the fight looks after armour, missiles and flares (the hangar does engine and agility).
    // And the aircraft itself (game.progress.airframe): its armour, the missiles it carries, how much its special
    // weapons and its gun are worth, how many engines. The fight fits these itself, once, and marks combat.up.airframe.
    const a = game.progress?.airframe;
    combat.setUpgrades(game.progress?.upgrades ?? null, a ? { id: a.id, armour: a.armour ?? 1, missiles: a.missiles ?? 60, special: a.special ?? 1, gun: a.gun ?? 1, engines: a.engines ?? 1, quiet: a.quiet ?? 1, eyes: a.eyes ?? 1 } : null);
    fitSwap();
    met.clear();
    // free flight has things on the islands to attack, and Sundial says so once the first wave has been met
    if ((opts?.mode ?? 'free') === 'free' && combat.enabled && freeSites().length) radio('mSites', { pri: 3, every: 240, wait: 24, ttl: 15 });
    if (params.get('ships')) {
      // (for testing: ?ships=1 puts a small convoy just ahead as flying starts)
      const f = game.flight, h = Math.atan2(-f.forward.x, -f.forward.z) * 180 / Math.PI;
      combat.spawnShips(['escort', 'cargo', 'cargo'].map((kind, i) => ({ kind, x: f.pos.x + f.forward.x * (2600 + i * 350) + f.forward.z * (i - 1) * 300, z: f.pos.z + f.forward.z * (2600 + i * 350) - f.forward.x * (i - 1) * 300, heading: h + 70 })));
    }
    refresh(); hintAt = +store.get('pad-hint', '0') < 3 ? game.time + 8 : 0;
  });
  on('end', refresh);

  // a rising pip as each jet of a multi-target lock is caught
  on('multilock', n => { game.sound?.beep(1500 + n * 180, 0.05, 0.14); if (n >= 2) say('bMulti', { pri: 3, every: 20, ttl: 2 }); });

  // ---- sounds and radio lines for the weapons, the kinds of enemy and the ships (each held back so it does not nag)
  on('special', id => { if (id === 'cinder') play('rockets'); else if (id === 'sunlance') play('launchBig'); else if (id === 'millstone') { play('switch'); fx('bombDrop', null, { gain: 0.8 }); } });
  installMarks(game, { label, line, play, fx });          // (src/weapon-marks.js: the bomb's circle and the beam's ring, and their sounds)
  on('empty', () => say('bEmpty', { pri: 4, every: 8, ttl: 3 }));
  on('range', () => say('bRange', { pri: 3, every: 10, ttl: 2 }));
  on('crash', () => say('bTerrain', { pri: 6, every: 8, ttl: 2 }));
  on('flak', pos => {
    fx('flak', 'boomB', { pos, gain: SFX.flak ? 0.9 : 0.5, ref: 700 });
    if (pos.distanceToSquared(combat.player.pos) < 350 * 350) radio('mFlak', { pri: 4, every: 45, wait: 0.6, ttl: 4 });
  });
  // the snap turn (flight.js; hurt-show.js sends the news): the air tearing off the wings and the airframe complaining. (A sound of its own, 'snapTurn', is asked for)
  on('snap', () => { if (SFX.snapTurn) fx('snapTurn', null, { gain: 1 }); else { fx('brakeOut', null, { gain: 1.2, rate: 0.72 }); fx('creak', null, { gain: 1, delay: 0.18 }); } });
  on('cloud:in', k => fx('cloudIn', null, { gain: 0.5 + 0.5 * k }));          // (hurt-show.js looks for it)
  // riding behind a missile: its motor, close to; the strike is heard by itself, for the ear is where the eye is. And free flight's calls (calls.js): two offered, one taken or met, answered, lost
  on('ride', () => { if (!fx('burnerLight', 'motorLight', { gain: 0.8, rate: 1.2, dry: true })) fx('launch', null, { gain: 0.5, rate: 0.8 }); });
  // (a duel has its own music from the moment it is taken up, and the usual comes back when it is over: on a bar, as for a mission's)
  let own = false; const mood = m => { if (!!m !== own) { own = !!m; game.sound?.setMood?.(m); } };
  on('begin', () => mood(null)); on('end', () => mood(null));
  on('call', (kind, how) => {
    if (kind === 'duel') mood(how === 'met' || (how === 'on' && combat.calls?.on) ? 'duel' : null);
    if (how === 'two' || how === 'met') fx(how === 'two' ? 'markGoal' : 'markFoe', 'switch', { gain: 0.8, dry: true });
    else if (how === 'done' || how === 'low') { game.sound?.beep?.(660, 0.09, 0.09, 'sine', 0.35); game.sound?.beep?.(880, 0.09, 0.09, 'sine', 0.46); game.sound?.beep?.(1320, 0.2, 0.1, 'sine', 0.57); }
    else if (how === 'lost') { game.sound?.beep?.(392, 0.16, 0.09, 'triangle'); game.sound?.beep?.(294, 0.3, 0.09, 'triangle', 0.17); }
  });
  on('snap:past', e => { if (stranger(e)) radio('eStopped', { pri: 3, every: 45, wait: 0.5, ttl: 2.5 }); });
  on('friend:roll', f => { radio('wRoll', { pri: 2, every: 60, wait: 0.3, ttl: 5 }); fx('flyby', null, { pos: f.pos, gain: 0.7, ref: 200 }); });
  on('snap:seen', () => radio('wSnap', { pri: 1, every: 400, wait: 1.6, ttl: 4 }));
  on('enemy:rattled', e => { if (stranger(e)) radio('eRattled', { pri: 2, every: 35, wait: 0.2, ttl: 1.8 }); });
  on('enemy:last', () => { if (stranger()) radio('eLast', { pri: 3, every: 90, wait: 2.6, ttl: 5 }); });
  on('chain', n => fx('killTick', null, { gain: 0.8, dry: true, delay: 0.17, rate: 1 + 0.11 * Math.min(n - 1, 5) }));          // (after the tick that marks each: a second, higher with every one)
  // the way the camera looks, for the target button: look at a jet and press (circling round the jet it says nothing, and the nose stands for it)
  on('camera', (camera, dt, rig) => { const s = combat.sight ??= combat.player.pos.clone(); if (rig?.mode === 'orbit' || !camera?.quaternion) s.copy(combat.player.fwd); else s.set(0, 0, -1).applyQuaternion(camera.quaternion); });
  on('foeGun', pos => fx('shipGun', 'gun', { pos, gain: SFX.shipGun ? 0.8 : 0.5, ref: 500 }));
  on('skim', () => fx('skim', null, { gain: 0.8 }));
  // (two effects asked for in round 4, silent until they are recorded: a jet coming apart, and the clunk and
  // rush of the player's own missile lighting under the wing)
  on('breakup', e => fx('breakUp', null, { pos: e?.pos, gain: 1, ref: 1200 }));
  on('splash', (pos, k) => { if (k > 0.45) fx('skim', null, { pos, gain: Math.min(1, 0.5 + 0.4 * k), ref: 500 }); });          // (a piece of one, or the whole of it, meeting the sea)
  on('light', m => { if (m?.mine && !m.bomb) fx('motorLight', null, { gain: 0.7 }); });
  on('lockLost', () => radio('bLockLost', { pri: 3, every: 6, ttl: 1.5 }));
  // (the recorded ace is a stranger: he says nothing while a named one is about, who has a voice of his own)
  const stranger = e => !e?.ace && !combat.enemies.some(x => x.ace && (x.alive || x.fall > 0));
  on('enemyMove', (e, move) => { if (e.kind === 'ace' && e.trick === move && stranger(e)) radio('eAceBreak', { pri: 2, every: 40, wait: 0.3, ttl: 2 }); });          // (an ace at its favourite trick)
  on('lockBroken', () => { if (stranger()) radio('eAceBreak', { pri: 3, every: 20, wait: 0.4, ttl: 3 }); radio('bLockLost', { pri: 3, every: 6, ttl: 1.5 }); });
  on('hit', (damage, why) => { if (why === 'gun' && damage < 100) radio('bFire', { pri: 5, every: 12, ttl: 2 }); });
  // free flight: Sundial calls each kind of enemy the first time it turns up in a sortie, and an ace has a word too
  const FIRST = { ace: 'mAces', heavy: 'mHeavy', drone: 'mDrones' }, met = new Set();
  on('wave', wave => {
    for (const [kind] of waveMix(wave)) {
      if (kind === 'gunship' && !met.has(kind)) { met.add(kind); radio('mGunship', { pri: 5, every: 90, wait: 3, ttl: 9 }); }
      if (!FIRST[kind] || met.has(kind)) continue;
      met.add(kind);
      say(FIRST[kind], { pri: 5, every: 90, wait: 3, ttl: 9 });
      if (kind === 'ace' && stranger()) say('eAce', { pri: 3, every: 90, wait: 9, ttl: 9 });
    }
  });
  on('skimmer', () => radio('mSkimmer', { pri: 5, every: 90, wait: 3, ttl: 9 }));
  on('ships', n => { if (VOICE.mConvoy && n === 3) say('mConvoy', { pri: 5, every: 90, wait: 5, ttl: 10 }); else say('mShips', { pri: 5, every: 90, wait: 5, ttl: 10 }); });
  on('kill', (left, how, e) => {
    // (a friend's kill says 'friend' whatever it was, so what went down is read from the thing itself)
    if (e?.site) how = 'site'; else if (e?.ship) how = 'ship';
    if (e?.kind === 'ace') { if (stranger(e)) say('eAceDown', { pri: 4, every: 12, wait: 0.5, ttl: 3 }); }
    else if (how === 'ship') { fx('shipSink', null, { pos: e?.pos, gain: 1, ref: 1500 }); radio('mSunk', { pri: 5, every: 15, wait: 1.4, ttl: 5 }); }
    else if (how === 'site') {
      if (e?.kind === 'fuel') fx('fuelBlast', null, { pos: e.pos, gain: 1, ref: 1400 });          // the tanks going up
      radio('mSiteDown', { pri: 4, every: 25, wait: 1.4, ttl: 5 });
    }
  });

  // ---- free flight: a few things on the islands to attack (a mission places its own with combat.spawnSites)
  // (none on the home island: the player takes off there; the places are sites.js, FREE_SITES). They hold their fire until the
  // jet comes close or hits one. One whose ground is not where it was noted is left out.
  function freeSites() {
    const G = game.scenery?.heightAt;
    if (!game.scenery?.islands || !G || params.get('sites') === '0') return [];
    return combat.spawnSites(FREE_SITES.filter(([, x, z, h]) => Math.abs(G(x, z) - h) < 6).map(([kind, x, z]) => ({ kind, x, z, calm: true })));
  }

  // ---- extra marks on the flat display: what kind each enemy is, how much armour a big one has left, the other
  // boxes of a multi-target lock, and where to put the nose for rockets
  const lead = combat.player.pos.clone();
  function label(g, t, x, y) {
    wordAt(g, t, x, y); g.lineWidth = 1.5;
  }
  function line(g, col) { lineOf(g, col, 1.4); g.lineWidth = 1.5; }
  on('hud', (hud, camera) => {
    const g = hud.g, W = combat.special, special = combat.weapon === 'special', P = combat.player;
    g.textBaseline = 'middle'; g.font = SMALL;
    for (const e of combat.enemies) {
      if (!e.alive || !e.on) continue;
      const mine = e === combat.target, s = mine ? 15 : 10, under = !!hud.faint?.(e.sx, e.sy, s, s);          // (under: behind the page's own words, where it is a ghost with nothing written by it)
      // (on the left of the box, clear of the gun ring's own word; one drone in a swarm is named, not all of them)
      // a hill between the jet and its target: no lock, and the box says why (as it does for cloud)
      if (mine && combat.targetLand && !under) { g.font = FONT; g.textAlign = 'center'; g.fillStyle = AMBER; g.globalAlpha = 0.75; label(g, 'LAND', e.sx, e.sy - s - 9); g.globalAlpha = 1; g.font = SMALL; }
      // (a courier among the waves: locked only from near: calls.js)
      if (mine && combat.targetJammed && e.k.close > 0 && !combat.jammer && !under) { g.font = FONT; g.textAlign = 'center'; g.fillStyle = AMBER; label(g, 'GET CLOSER', e.sx, e.sy + 34); g.font = SMALL; }
      // (and a far-off site is not named until it is chosen; nor one a mission marks `plain`: the range's far targets)
      if (!under && e.k.tag && !e.k.jam && (mine || (!(hud.tight > 0.5) && e.kind !== 'drone' && !e.plain && !(e.site && e.dist > 7000) && (hud.room?.(e.sx - s - 26, e.sy, 46, 11) ?? true)))) { g.textAlign = e.fort ? 'left' : 'right'; g.fillStyle = mine && hud.glass && hud.onPlate?.(e.sx, e.sy) ? '#a8ffc8' : e.kind === 'ace' ? RED : INK; label(g, e.k.tag, e.fort ? e.sx + s + 12 : e.sx - s - 5, e.sy); }          // (a part of a great ship at the right: the ship's other names are at the left, src/marks.js; on the head-up glass everything is its green)
      if (!under && e.maxHp > 150 && e.hp < e.maxHp) {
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
    // Friends: a blue ring with the name under it on the display, and a hollow blue ring on the radar (worked out
    // as hud.js lays its radar out). An enemy is a box and a solid blip, so the two never read alike. If the
    // display learns to draw friends itself (they carry friend: true), it sets hud.drawsFriends and this stands aside.
    if (!hud.drawsFriends && combat.friendsAlive > 0) {
      const w = hud.w, h = hud.h, radar = hud.view !== 'cockpit', fl = game.flight;
      const rr = Math.min(42, h * 0.11), tall = h > w, rx = tall ? w - rr - 18 : w / 2, ry = tall ? 92 + rr : h - rr - 16;
      const fx = -Math.sin(fl.heading), fz = -Math.cos(fl.heading);
      g.font = SMALL; g.textAlign = 'center';
      for (const f of combat.friends) {
        f.on = false;
        if (!f.alive) continue;
        const p = hud._project?.(f.pos, camera);
        if (p?.on) {
          f.on = true; f.sx = p.x; f.sy = p.y;
          // (one flying close alongside needs no mark: the ring would only hide it)
          if (f.dist > 130) {
            g.beginPath(); g.arc(p.x, p.y, 9, 0, 7); line(g, BLUE);
            g.fillStyle = BLUE; label(g, f.home && hurt(f) ? (f.tagHit ??= `${f.name} (hit)`.toUpperCase()) : (f.tag ??= f.name.toUpperCase()), p.x, p.y + 18);          // (the words are made once, not every frame)
          }
        }
        if (!radar) continue;
        const dx = f.pos.x - fl.pos.x, dz = f.pos.z - fl.pos.z;
        let x = (dx * -fz + dz * fx) / 9000, y = -(dx * fx + dz * fz) / 9000;
        const l = Math.hypot(x, y);
        if (l > 0.94) { x *= 0.94 / l; y *= 0.94 / l; }
        g.beginPath(); g.arc(rx + x * rr, ry + y * rr, 3.2, 0, 7); g.strokeStyle = BLUE; g.lineWidth = 1.5; g.stroke();
      }
    }
    // an order, said on the display for two seconds as it is given and as it ends, in the friends' blue. On a wide
    // screen it is written at the right, over the Wing button that gives it (the radio has the left): the middle of the picture holds the
    // pitch ladder, the radio's line (the wingman's answer comes up there at the same moment), a mission's goal
    // and the target itself. Upright, or with no readout row to go by, it is one line over the middle.
    if (orderSay.text && game.time < orderSay.until && game.time >= orderSay.until - 2) {
      const side = hud.w > hud.h && orderSay.x >= 0, sx = hud.w - 20, sy = Math.round(hud.h * 0.34);
      g.font = FONT; g.textAlign = side ? 'right' : 'center'; g.fillStyle = BLUE;
      if (side) { label(g, orderSay.text, sx, sy); if (orderSay.more) label(g, orderSay.more, sx, sy + 14); }
      else label(g, orderSay.more ? (orderSay.both ??= `${orderSay.text} (${orderSay.more})`) : orderSay.text, hud.w / 2, Math.round(hud.h * (hud.h > hud.w ? 0.22 : 0.3)));
    }
    g.font = FONT; g.textAlign = 'center';
  });
  installJam(game, { label, radio });          // (src/jam-show.js: a jammer's noise, and which one to hit)
  installSpots(game, { label }); installMap(game, { label }); installSchool(game); installPartMarks(game, { label }); installSize(game); if (game.hud) { game.hud.glare = new Glare(game); game.hud.places = installPlates(game.hud); }          // (src/spots.js: a hit and a kill said where they happen; src/bigmap.js: the big map; src/school.js: flight school; src/marks.js: great ships' parts, a wingman's target, the hideout's gates; src/hud-size.js: Display size)
  installShave(game, on, emit, { label });          // (a missile that misses him by a hair: src/shave.js)
  installTraits(game, on, emit);          // (what this aircraft alone can do: src/traits.js)
  const warning = installWarning(game, { label, radio });          // (src/warning.js: a lock, a missile, no flares, and the lesson)
  const orderSay = { text: '', more: '', both: null, until: 0, x: -1, y: 0 };
  // (more: a second thing to say, on a line of its own under the first. Where the readout row is on the page is
  // measured once, as the order is said: never while drawing)
  const sayOrder = (who, words, more = '') => {
    orderSay.text = `${who ?? WHO.wing}: ${words}`.toUpperCase(); orderSay.more = more.toUpperCase(); orderSay.both = null; orderSay.until = (game.time ?? 0) + 2;
    const r = ui.line.getBoundingClientRect?.();
    if (r && r.width > 0) { orderSay.x = Math.round(r.left); orderSay.y = Math.round(r.bottom) + 15; } else orderSay.x = -1;
  };

  // ---- friends: a wingman for free flight (a switch in the pause menu, off until asked for), and what they say
  // The row is made here, after the difficulty row and in its likeness.
  WHO.wing ??= 'Ember Two';
  // (a page with no such row to copy, as the tests' stand-in pages are, simply has no switch: the rest still works)
  const wingRow = typeof ui.row?.cloneNode === 'function' && typeof ui.row.after === 'function' ? ui.row.cloneNode(false) : null;
  if (wingRow) {
    wingRow.id = 'row-wingman'; wingRow.hidden = false;
    wingRow.innerHTML = '<span>Wingman</span><div class="seg"><button data-wing="off" aria-pressed="true">Off</button><button data-wing="on" aria-pressed="false">On</button></div>';
    ui.row.after(wingRow);
  }
  const wingButtons = wingRow ? [...wingRow.querySelectorAll('[data-wing]')] : [];
  let wingman = false, wing = null, sortie = 'free';          // (sortie: what the latest 'begin' said it was)
  const freeNow = () => game.started && sortie === 'free';
  // bring the sky into line with the switch: one wingman while it is on in free flight, none of ours when it is off
  function fitWingman(arriving = false) {
    if (wingman && freeNow()) {
      if (combat.friendsAlive > 0) return;
      // (as flying starts it is already on the wing; one that comes later flies in from behind)
      wing = combat.spawnFriends(1, arriving ? { bearing: 170, distance: 2600 } : {})[0] ?? null;
      if (wing) radio(arriving ? 'wBack' : 'wJoin', { pri: 3, every: 8, wait: arriving ? 6 : 2.5, ttl: 12 });
    } else if (wing) { if (wing.alive) combat.removeFriend(wing); wing = null; }
  }
  function setWingman(v, keep = true) {
    wingman = !!v;
    if (keep) store.set('wingman', wingman ? '1' : '0');
    for (const b of wingButtons) b.setAttribute('aria-pressed', String((b.dataset.wing === 'on') === wingman));
    fitWingman(game.time > 2);
    emit('wingman:change', wingman);
    return wingman;
  }
  for (const b of wingButtons) b.addEventListener('click', () => { game.sound?.click?.(); setWingman(b.dataset.wing === 'on'); });
  // One that is shot down or sent home is replaced half a minute later; one cleared away with the rest of the sky
  // (the Enemies switch does that) is back at once.
  let wingAt = 0;
  on('begin', opts => { sortie = opts?.mode ?? 'free'; wing = null; wingAt = 0; fitWingman(false); });
  on('friend:down', () => { wingAt = game.time + 30; });
  on('eject', who => { if (who?.friend) radio('mChute', { pri: 3, every: 20, wait: 2.5, ttl: 8 }); });
  on('friend:gone', () => { wingAt = game.time + 30; });
  on('tick', (dt, input, time) => { if (wingman && time >= wingAt && sortie === 'free' && combat.friendsAlive === 0) fitWingman(true); });
  // (a friend's missile, or one sent after a friend, is heard from where it is: never the player's own launch or a warning)
  on('friend:launch', m => { if (m?.pos) play('launch', { pos: m.pos, gain: 0.8, ref: 900 }); if (m?.by) radio('wFox', { pri: 2, every: 16, ttl: 2 }); });
  on('friend:kill', (f, e) => { if (!e?.ship) radio('wKill', { pri: 4, every: 7, wait: 0.8, ttl: 4 }); });          // ("Bandit down" is for a jet: a ship or a site has Sundial's own line)
  // (one sent home by a mission, combat.sendHome, is not hit: it says so only if it is hurt, down to half its
  // armour or less. Sent home whole, it says nothing: the mission's own line covers it.)
  const hurt = f => !!f && f.hp <= f.maxHp * 0.5;
  on('friend:home', (f, why) => { if (why === undefined || (why === 'sent' && hurt(f))) radio('wHit', { pri: 5, every: 5, wait: 0.5, ttl: 5 }); });
  // it breaks away from a missile or from flak, and says so; back in its place on the wing, it says that
  on('friend:break', (f, why) => radio(why === 'flak' ? 'wFlak' : 'wBreak', { pri: 3, every: 14, ttl: 2 }));
  on('friend:back', () => { if (game.time > 20) radio('wBack', { pri: 2, every: 40, wait: 0.4, ttl: 3 }); });
  on('friend:down', () => radio('wDown', { pri: 5, every: 5, wait: 1.2, ttl: 6 }));

  // ---- orders for a wingman: "Attack my target" and "Cover me". On the keyboard B and N; on a touch screen one
  // small button in the pad's free corner, shown only while a friend flies, that gives one order and then the other
  // (it says which a press will give); on a controller the touchpad's click or the Create button does what that
  // button does. (Until round 7 the left stick's click was "Attack my target": a hard push on the stick clicks it,
  // and the order went unasked. Round 8: on an iPhone a double press of Create is the phone's screenshot, so the
  // words never ask for one press straight after another, and src/controls.js ignores a second press within 0.6 s.)
  // The names of the controls, in plain words, for "How to fly" and the hints:
  const orderKeys = {
    attack: { pad: 'Touchpad or Create', key: 'B', touch: 'Wing button' },
    cover: { pad: 'one more press a moment later', key: 'N', touch: 'Wing button again' },
  };
  const orderBtn = typeof document.createElement === 'function' && typeof ui.swap?.after === 'function' ? document.createElement('button') : null;
  if (orderBtn) {
    orderBtn.id = 'order'; orderBtn.hidden = true; orderBtn.innerHTML = '<span>Wing</span><b>Attack</b>';
    orderBtn.setAttribute('aria-label', 'Order your wingman to attack your target');
    ui.swap.after(orderBtn);
    controls.bind?.(orderBtn, 'order');
  }
  const orderShown = { on: false, next: 'attack' };
  // what a press of the one button will order: attack, unless that is what they are doing or there is nothing chosen
  const nextOrder = () => combat.ordered === 'attack' || !combat.target?.alive ? 'cover' : 'attack';
  function fitOrder() {
    if (!orderBtn) return;
    const show = combat.friendsAlive > 0 && !combat.friends[0].pilot, next = nextOrder();          // (transports, src/mission-convoy.js, take no orders)
    if (orderShown.on !== show) { orderShown.on = show; orderBtn.hidden = !show; }
    if (show && orderShown.next !== next) {
      orderShown.next = next; orderBtn.lastChild.textContent = next === 'attack' ? 'Attack' : 'Cover';
      orderBtn.setAttribute('aria-label', next === 'attack' ? 'Order your wingman to attack your target' : 'Order your wingman to cover you');
    }
  }
  function order(kind) {
    if (!flying() || combat.friendsAlive === 0) return false;
    if (kind === 'attack' && !combat.target?.alive) { note('No target chosen for your wingman'); return false; }
    const ok = combat.order(kind);
    if (ok) game.sound?.click?.();
    fitOrder();
    return ok;
  }
  controls.on.attack = () => order('attack');
  controls.on.cover = () => order('cover');
  // (the one button: with no target chosen its first press is "Cover me", and the display says why)
  controls.on.order = () => {
    const none = combat.ordered !== 'attack' && !combat.target?.alive;
    const ok = order(nextOrder());
    if (ok && none) sayOrder(firstFriend()?.name, 'covering you', 'no target chosen');
    return ok;
  };
  // the wingman answers (words on the radio line until the lines are recorded; a notice if the radio is off)
  // (and the order is on the display for two seconds as it is given, and again as it ends)
  const firstFriend = () => combat.friends.find(f => f.alive && !f.home);
  on('order', kind => {
    if (kind === 'attack') { sayOrder(firstFriend()?.name, 'on your target'); if (!radio('wAttack', { pri: 4, every: 3, ttl: 4 })) note('Wingman: attacking your target'); }
    else if (kind === 'cover') { sayOrder(firstFriend()?.name, 'covering you'); if (!radio('wCover', { pri: 4, every: 3, ttl: 4 })) note('Wingman: covering you'); }
    else if (orderSay.text) sayOrder(firstFriend()?.name, 'back on your wing');
  });
  on('order:done', f => { if (!combat.ordered) sayOrder(f?.name, 'back on your wing'); });
  on('begin', () => { orderSay.until = 0; });
  on('end', fitOrder);
  // with a controller nothing on the screen says how to give an order: say so as a wingman joins, the first few times
  on('friends', () => {
    if (!controls.pad || +store.get('order-hint', '0') >= 3) return;
    store.set('order-hint', String(+store.get('order-hint', '0') + 1));
    game.toast?.(`Wingman orders: ${orderKeys.attack.pad}`, 'info');          // (what a press gives is said on the display each time; short enough for an upright phone)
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
  const weapons = Object.values(SPECIALS), kinds = Object.keys(KINDS), ships = Object.keys(SHIPS), sites = Object.keys(SITES);
  Object.assign(sites, SITES);               // and for ground targets (what combat.spawnSites([{ kind }]) takes)
  Object.assign(weapons, SPECIALS);          // the list, and each weapon by its id as well
  Object.assign(kinds, KINDS);               // the names (what combat.spawn(n, { kind }) takes), and each kind's numbers by name
  Object.assign(ships, SHIPS);               // the same for ships (what combat.spawnShips([{ kind }]) takes)
  game.arsenal = {
    weapons, kinds, ships, sites, levels: LEVELS,
    spawnShips: list => combat.spawnShips(list),              // [{ kind: 'escort' | 'cargo', x, z, heading, speed }] -> the ship objects
    spawnFriends: (n, opts) => combat.spawnFriends(n, opts),  // (n, { aircraft, bearing, distance, height, hold, after, spread }) -> the friend objects (friend: true); after: 'jets' | 'ships' | 'sites'; spread: metres between them (160)
    removeFriend: f => combat.removeFriend(f),                // take one out of the sky with no news (all of them, with nothing given)
    get lesson() { return warning.known; },                   // the missile lesson: { shown, beaten, now, line }
    get friends() { return combat.friends.filter(f => f.alive); },
    get wingman() { return wingman; }, setWingman,            // free flight's wingman switch
    order,                                                    // ('attack' | 'cover' | null) -> true if a friend took the order (attack: the player's chosen target)
    orderKeys,                                                // { attack: { pad, key, touch }, cover: { pad, key, touch } }: the controls' names in plain words, for the menus
    sendHome: (who, opts) => combat.sendHome(who, opts),      // (a friend | 'all', { quiet }) -> how many went: 'friend:home' (friend, 'sent' | 'quiet'), then 'friend:gone'
    get ordered() { return combat.ordered; },                 // the order the friends are under: 'attack', 'cover' or null
    spawnSites: list => combat.spawnSites(list),              // [{ kind: 'gun' | 'missile' | 'radar' | 'fuel', x, z }] -> the site objects
    freeSites,                                                // put free flight's own sites on the islands (it does this itself as flying starts)
    upgradeInfo,                                              // (line, level) -> what that level of 'armour', 'missiles' or 'flares' does, in plain words
    lines: LINES,                                             // the arsenal's own radio lines: key -> [speaker, words]
    get upgrades() { return combat.up; },                     // what the hangar's upgrades and the aircraft itself are doing for this jet (airframe, special, gun, engines too)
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
  fitSwap();
  setWingman(params.get('wingman') != null ? params.get('wingman') !== '0' : store.get('wingman', '0') === '1', false);
  if (!setLevel(params.get('level'), false)) setLevel(LEVELS[store.get('level', 'normal')] ? store.get('level', 'normal') : 'normal', false);
  refresh();
}
