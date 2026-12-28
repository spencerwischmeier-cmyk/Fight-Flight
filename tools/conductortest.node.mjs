// The music that follows the fight (round 13): what the conductor asks for (src/conductor.js), and that the decks of src/audio.js do it on a
// bar of the piece that plays. The real sound code on the sound chip in plain Node.   usage: node tools/conductortest.node.mjs
import { spawnSync } from 'node:child_process';
import { Conductor } from '../src/conductor.js';
import { MAP } from '../src/music-map.js';
import { bench, RATE } from './soundchip.mjs';
let fails = 0; const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };

// ---- by itself
{ const C = new Conductor(), look = (o, secs = 1) => { let r = null; for (let i = 0; i < secs * 3; i++) r = C.look(1 / 3, { near: 1e9, busy: false, left: 0, minute: false, heard: 30, more: true, own: false, ...o }) ?? r; return r; };
  look({ near: 3000, left: 4 }, 5); check('a fight: the piece as it is', C.now === 'fight');
  C.event('kill', 3); C.event('kill', 2); C.event('kill', 1); look({ near: 3000, left: 1 }); check('the last of a wave lifts it', C.now === 'lift');
  C.event('kill', 0); C.event('clear'); look({ heard: 30 }, 0.3); check('the wave is down, the piece still young: it rests', C.now === 'rest');
  look({ near: 4000, left: 4, heard: 40 }); check('they are here again: it comes back up', C.now === 'fight' && !C.next);
  C.event('clear'); look({ heard: 80 }, 0.3); check('the wave is down and the piece has been heard: it ends', C.now === 'still');
  look({ heard: 86, busy: true }, 5); check('...some seconds of silence, whatever is still in the air', C.now === 'still'); C.event('wave', 3); C.look(1 / 3, { near: 9000, left: 5, heard: 88, more: true }); check('...and the next wave brings the next piece', C.now === 'fight' && C.next);
  look({ near: 8000, left: 5, heard: 10 }, 30); check('on their way: its beginning is not held down', C.now === 'fight');
  look({ near: 9000, left: 5, heard: 40 }, 20); check('nobody near for long: it rests', C.now === 'rest'); look({ near: 9000, left: 5 }, 70); check('...a minute at most', C.now === 'fight');
  C.reset(); C.event('clear'); look({ heard: 80, more: false }, 0.3); check('a mood with one piece never falls silent', C.now === 'rest');
  C.reset(); look({ minute: true, near: 9e3 }); check('the last minute of a mission lifts it', C.now === 'lift');
  C.reset(); C.event('clear'); look({ own: true, near: 9e9, heard: 90 }, 40); check('a duel keeps its own', C.now === 'fight'); }

if (spawnSync('ffmpeg', ['-version']).status !== 0) { console.log(fails ? `${fails} checks FAILED` : 'all checks passed (the decks left out: no ffmpeg)'); process.exit(fails ? 1 : 0); }
// ---- with the decks
const { s, chip, step } = await bench({ store: { music: '2' }, from: 0 }); s.level.voices = false;
const D = s.deck, all = [D.fight, D.next, D.calm];
chip.run = secs => { chip.frame += Math.round(secs * RATE / 128); for (const d of all) if (d.el.playing && d.el.buf) { d.el.pos += secs * RATE; if (d.el.currentTime >= d.el.duration) { d.el.pos = 0; if (!d.el.loop) { d.el.done = true; d.el.playing = false; for (const f of d.el.on.ended ?? []) f(); } } } };
const v = (x, y, z) => ({ x, y, z }), P = v(0, 1000, 0), cb = { player: { dead: false, pos: P }, enemies: [], friends: [], missiles: [], target: null, now: 0 }, w = { flight: { pos: P, forward: v(0, 0, -1), speed: 250, mach: 0.8, boost: 0, g: 1, agl: 900, floor: 0, highG: 0, aoa: 0 }, combat: cb, camera: { matrixWorld: { elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1000, 0, 1] } }, view: 'chase', started: true, input: null, scenery: {} };
const go = async secs => { for (let i = 0; i < secs * 60; i++) { cb.now = s.clock; await step(1 / 60, w); } };
const foe = (d, n = 1) => Array.from({ length: n }, () => ({ kind: 'fighter', alive: true, pos: v(0, 1000, -d), fwd: v(0, 0, 1), speed: 200 }));
const off = (track, at) => { const m = MAP[track], bar = m[0] > 2.2 ? m[0] / 2 : m[0], k = (at - m[1]) / bar; return Math.abs(k - Math.round(k)) * bar; };      // seconds off a bar line
const wants = d => d.gain.gain.goal ?? d.gain.gain.value, aloud = () => all.filter(d => d.el.playing && d.el.buf && d.gain.gain.value > 0.05).map(d => d.track);
// what happens at each change: how far off the bar the old piece was, and how long nothing was heard
const turns = []; const note = s._note.bind(s); s._note = (k, n) => { note(k, n); if (k === 'bar') { const a = D.next; turns.push({ to: n, of: a.track, off: off(a.track, a.el.currentTime), from: D.fight.el.currentTime, still: a.still }); } };

s.setScene('fight'); await go(3); check('a flight begins with a piece of the fight', D.fight.kind === 'fight' && D.fight.el.playing, D.fight.track);
cb.enemies = foe(3000, 4); await go(3); const first = D.fight.track;
s.setMood('boss'); await go(4); check('a boss: his music comes in on a bar', turns.length === 1 && turns[0].to.startsWith('boss') && turns[0].off < 0.05, JSON.stringify(turns[0]));
check('...and it alone is heard', aloud().join() === 'boss-leviathan', aloud().join());
s.setMood(null); await go(4); check('he is gone: the fight\'s again, on the bar, and not the piece from before', turns.length === 2 && turns[1].off < 0.05 && D.fight.kind === 'fight' && D.fight.track !== first, JSON.stringify(turns[1]));
s.setMood('boss'); await go(0.1); s.setMood(null); await go(4); check('wanted for a tenth of a second: nothing happens', turns.length === 2 && D.fight.kind === 'fight' && !s.turning);

// the end of a piece in the middle of a fight
{ const a = D.fight; a.el.currentTime = MAP[a.track][3] - 4; const n = turns.length; await go(6); const t = turns[n]; check('it ends in the middle of a fight: the next takes over at its last bar, where that one has got going', turns.length === n + 1 && t.off < 0.05 && Math.abs(t.from - MAP[t.to][2]) < 0.1 && t.to !== t.of, JSON.stringify(t)); }
// a wave
{ s.event('wave', 2); for (const l of [3, 2, 1]) { s.event('kill', l, 'missile'); } cb.enemies = foe(3000); await go(4); check('the last of the wave: brighter and fuller', s.tune.heat.gain.value > 1.08 && s.tune.lift.gain.value > 2, s.tune.heat.gain.value.toFixed(2));
  D.fight.el.currentTime = 70; const old = D.fight.track, n = turns.length; cb.enemies = []; s.event('kill', 0, 'missile'); s.event('clear'); await go(6); check('the wave is down: the piece ends', D.fight.still && D.fight.gain.gain.value < 0.08, D.fight.gain.gain.value.toFixed(3));
  s.event('wave', 3); cb.enemies = foe(9000, 5); await go(3); check('the next wave: the next piece, from its own beginning', turns.length === n + 1 && turns[n].from < 0.2 && D.fight.track !== old && D.fight.gain.gain.value > 0.3, JSON.stringify(turns[n])); check('...as loud as it was made', Math.abs(s.tune.heat.gain.value - 1.28) < 0.05 && s.tune.cut.frequency.value > 15000, `${s.tune.heat.gain.value.toFixed(2)} ${Math.round(s.tune.cut.frequency.value)} Hz`); }
// the pause menu in the silence
{ D.fight.el.currentTime = 70; s.event('clear'); cb.enemies = []; await go(5); s.setPaused(true); await go(0.5); s.setPaused(false); await go(1); check('paused in the silence, and back: still silent', D.fight.still && D.fight.gain.gain.value < 0.1); s.event('wave', 4); await go(0.4); s.setPaused(true); for (let i = 0; i < 60; i++) await step(1 / 60, w); s.setPaused(false); await go(3); check('paused as the next piece was due: it is there afterwards', !D.fight.still && D.fight.gain.gain.value > 0.3 && D.fight.el.playing, D.fight.track); }
// the spare may not be started
{ const b = D.next; b.primed = false; D.fight.el.currentTime = 70; const old = D.fight.track; s.event('clear'); await go(5); s.event('wave', 5); await go(3); check('a phone that lets no spare be started: changed in its place', D.fight.track !== old && D.fight.el.playing && D.fight.gain.gain.value > 0.3, D.fight.track); b.primed = true; }
{ const b = D.next, play = b.el.play; b.el.play = () => Promise.reject(new Error('NotAllowed')); D.fight.el.currentTime = 70; const old = D.fight.track; s.event('clear'); await go(5); s.event('wave', 6); await go(3); check('...or that refuses it at the last moment', D.fight.track !== old && D.fight.el.playing && D.fight.gain.gain.value > 0.3, D.fight.track); b.el.play = play; b.primed = true; }
// a storm that outlasts its music, a duel, and a new flight
{ s.setMood('storm'); await go(4); const seen = [D.fight.track]; for (let i = 0; i < 3; i++) { cb.enemies = foe(3000, 3); D.fight.el.currentTime = MAP[D.fight.track][3] - 3; await go(6); seen.push(D.fight.track); } check('a storm longer than its music: never the same piece twice running', seen.every((t, i) => !i || t !== seen[i - 1]) && seen[0].startsWith('storm') && seen[2].startsWith('storm'), seen.join(', ')); }
{ s.setMood('duel'); await go(4); D.fight.el.currentTime = MAP[D.fight.track][3] - 3; const n = turns.length; await go(6); check('a duel plays its own again, from where it has got going', D.fight.track === 'duel-crossfire' && turns.length === n + 1 && turns[n].from > 20, JSON.stringify(turns[n])); s.setMood(null); await go(4); }
{ const old = D.fight.track; s.setScene('debrief'); await go(3); check('on the ground: the calm music alone', aloud().length === 1 && D.calm.el.playing && !D.fight.el.playing, aloud().join()); s.setScene('fight'); await go(3); check('the next flight has a piece of its own, from the beginning', D.fight.track !== old && D.fight.el.currentTime < 4 && aloud().join() === D.fight.track, D.fight.track); }
check('every change in the air was on a bar', turns.filter(t => !t.still).every(t => t.off < 0.05), turns.map(t => t.off.toFixed(3)).join(' '));
console.log(fails ? `${fails} checks FAILED` : 'all checks passed'); process.exit(fails ? 1 : 0);
