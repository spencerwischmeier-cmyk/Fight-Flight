// Staged pictures for round 9, for tools/shot.mjs: explosions at several moments and skies, an enemy's burner, the
// words about a missile from outside, from the seat and upright, the wingman in a hard turn and a loop, the red of a hit.
//   flock -w 300 /tmp/chrome.lock node tools/shot.mjs '' "$(node tools/weaponfairshots.mjs)"     (pictures land in shots/r9b-*.png)
const boot = `if (!window.__r9) { window.__r9 = true; const c = window.__flight.game.combat, up = c.update.bind(c); c.update = (dt, i, t) => { const S = window.__s9 || {}; if (S.wing && !c.friendsAlive) c.spawnFriends(1); up(dt, i, t); if (S.threat) c.threat = { by: c.enemies[S.by || 0], t: S.t || 1.2, lost: 0, fed: true, seeT: 9, hid: false }; else c.threat = null; if (S.flares != null) c.player.flares = S.flares; if (S.burn != null) for (const e of c.enemies) if (e.alive) e.burn = S.burn; if (S.lit) c.now = 0.1; }; }`;
const s9 = o => boot + `window.__s9 = ${JSON.stringify(o)}; { const c = window.__flight.game.combat; c.removeFriend?.(); for (const m of c.missiles) m.alive = false; for (const e of c.enemies) e.alive = false; window.__flight.game.arsenal.lesson.shown = ${o.lesson ? 0 : 9}; const F = document.getElementById('flash'); F.style.animation = ''; F.style.opacity = ''; }`;
const sky = n => `window.__flight.game.scenery.setSky('${n}');`;
const boom = (out, secs, n, w = 844, h = 390) => ({ out, w, h, advance: true, skip: Math.max(0, Math.round(secs * 60) - 1), explode: [14, 5, 110 + 260 * secs], explodeAt: 0, eval: s9({}) + sky(n) });
const hud = { w: 844, h: 390, ui: true, advance: true };
const out = n => `shots/r9b-${n}.png`;
console.log(JSON.stringify([
  boom(out('a'), 0.18, 'noon'), boom(out('b'), 0.5, 'noon'), boom(out('c'), 1.1, 'noon'), boom(out('d'), 0.3, 'night'),
  { w: 844, h: 390, out: out('e'), advance: true, skip: 20, boostIn: 0, enemies: [[9, 5, 60, 8]], eval: s9({ burn: 1 }) + sky('dusk') },
  { ...hud, out: out('f'), skip: 40, incoming: [300, 60, -1500, 1], eval: s9({ lesson: 1 }) + sky('noon') },
  { ...hud, out: out('g'), skip: 40, cam: 'cockpit', incoming: [200, 90, 2300, -1], eval: s9({ flares: 0 }) },
  { ...hud, out: out('h'), skip: 150, x: 1, y: -0.3, eval: s9({ wing: 1 }) },
  { ...hud, out: out('i'), skip: 200, y: 1, boostIn: 1, eval: s9({ wing: 1 }) },
  { ...hud, out: out('j'), skip: 2, eval: s9({}) + `{ const F = document.getElementById('flash'); F.classList.add('from'); F.style.setProperty('--hx', '88%'); F.style.setProperty('--hy', '40%'); F.style.animation = 'none'; F.style.opacity = 0.9; }` },
  { ...hud, w: 390, h: 844, out: out('k'), skip: 40, incoming: [300, 60, -1500, 1], eval: s9({ lesson: 1 }) + `document.getElementById('flash').classList.remove('from');` },
]));
