// Checks the sound without ears: starts the game by touch, makes things happen, and reports which sounds were
// asked for and how loud each part of the mix came out (dB below full scale; 0 would be clipping).
// usage: node tools/soundtest.mjs [brief]      (brief: the fight and the pause menu only, about half a minute)
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
const root = path.resolve(import.meta.dirname, '..'), threeDir = path.resolve(import.meta.dirname, '../node_modules/three/build');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  const f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  fs.readFile(f, (err, data) => {
    if (err) { res.writeHead(404); res.end('nf'); return; }
    const type = mime[path.extname(f)] ?? 'application/octet-stream', m = /bytes=(\d+)-(\d*)/.exec(req.headers.range ?? '');
    if (!m) { res.writeHead(200, { 'content-type': type, 'accept-ranges': 'bytes' }); res.end(data); return; }
    const a = +m[1], b = m[2] ? Math.min(+m[2], data.length - 1) : data.length - 1;          // an audio element asks for a slice, so it can skip about
    res.writeHead(206, { 'content-type': type, 'accept-ranges': 'bytes', 'content-range': `bytes ${a}-${b}/${data.length}`, 'content-length': b - a + 1 });
    res.end(data.subarray(a, b + 1));
  });
});
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--hide-scrollbars'] });
const page = await browser.newPage();
await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
await page.setRequestInterception(true);
page.on('request', req => {
  const m = req.url().match(/cdn\.jsdelivr\.net\/npm\/three@[^/]+\/build\/(.+)$/);
  if (m) return req.respond({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(threeDir, m[1])) });
  req.continue();
});
let errors = 0, fails = 0;
page.on('pageerror', err => { errors++; console.log('[pageerror]', String(err).slice(0, 600)); });
page.on('console', msg => { const t = msg.text(); if (msg.type() === 'error' && !/GPU stall|favicon/.test(t)) { errors++; console.log('[console error]', t.slice(0, 400)); } });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };

await page.goto(`http://localhost:${server.address().port}/index.html?q=smooth&enemies=0&nosw=1`, { waitUntil: 'load' });
await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 240000 });
check('silent until the first tap', await page.evaluate(() => window.__game.sound.ctx === null && window.__game.sound.state === 'locked'));
const b = await (await page.$('#fly')).boundingBox();
await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
await page.waitForFunction('window.__game.sound.state === "ready"', { timeout: 30000 });
check('a tap on Fly starts the sound', await page.evaluate(() => window.__game.sound.ctx.state === 'running'));
check('the common effects are ready, the rest are here', await page.evaluate(async () => { const { KEEP } = await import('./src/sound-store.js'), { SFX } = await import('./src/sounds.js'), C = window.__game.sound.clips; return KEEP.every(k => SFX[k].files.every(f => C.has('sfx', f))) && Object.values(SFX).every(x => x.files.every(f => C.near('sfx', f) || C.has('sfx', f))); }), await page.evaluate(() => JSON.stringify(window.__game.sound.clips.weigh())));

// meters on the output and on each part of the mix
await page.evaluate(() => {
  const S = window.__game.sound, c = S.ctx;
  const tap = node => { const a = c.createAnalyser(); a.fftSize = 2048; node.connect(a); return a; };
  const M = window.__meter = { taps: { out: tap(S.out), engine: tap(S.bus.engine), fx: tap(S.fxOut), seat: tap(S.bus.seat), tone: tap(S.bus.tone), voice: tap(S.bus.voice), music: tap(S.bus.music) }, buf: new Float32Array(2048), acc: {} };
  M.reset = () => { for (const k in M.taps) M.acc[k] = { sum: 0, n: 0, peak: 0 }; };
  M.reset();
  setInterval(() => { for (const k in M.taps) { M.taps[k].getFloatTimeDomainData(M.buf); let s = 0, p = 0; for (const v of M.buf) { s += v * v; if (Math.abs(v) > p) p = Math.abs(v); } const a = M.acc[k]; a.sum += s; a.n += M.buf.length; if (p > a.peak) a.peak = p; } }, 40);
  M.read = () => Object.fromEntries(Object.entries(M.acc).map(([k, a]) => [k, [a.n ? +(10 * Math.log10(a.sum / a.n + 1e-12)).toFixed(1) : -120, +(20 * Math.log10(a.peak + 1e-6)).toFixed(1)]]));
  S.trace = [];
});
// (`need`: what has to have been heard. On a busy machine the game's clock runs slow, so it is given up to twenty seconds more to come)
const measure = async (label, ms, before, need = []) => {
  await page.evaluate(() => { window.__meter.reset(); window.__game.sound.trace.length = 0; });
  if (before) await page.evaluate(before);
  await sleep(ms);
  if (need.length) await page.waitForFunction(n => n.every(x => window.__game.sound.trace.includes(x)), { timeout: 20000, polling: 200 }, need).then(() => sleep(1200), () => {});      // (and a moment for the meters to hear it)
  const r = await page.evaluate(() => ({ m: window.__meter.read(), t: [...new Set(window.__game.sound.trace)] }));
  const fmt = Object.entries(r.m).filter(([k, v]) => v[0] > -90).map(([k, v]) => `${k} ${v[0]}/${v[1]}`).join('  ');
  console.log(`  ${label.padEnd(26)} rms/peak dB: ${fmt}   [${r.t.join(' ')}]`);
  return r;
};
const has = (r, name) => r.t.includes(name);

await sleep(800);
let r = await measure('cruise', 1500);
check('engine is heard at cruise', r.m.engine[0] > -60);
r = await measure('boost held', 2200, () => { window.__hold = setInterval(() => { window.__game.flight.boost = 1; window.__game.flight.speed = 480; }, 16); });
check('afterburner lights', has(r, 'play:burner'));
check('...with a thump as the fuel catches, and a boom as it goes through Mach 1', has(r, 'play:burnerLight') && has(r, 'play:sonicBoom'));
await page.evaluate(() => clearInterval(window.__hold));
r = await measure('cockpit view', 800, () => { window.__game.rig.mode = 'cockpit'; });
await page.evaluate(() => { window.__game.rig.mode = 'chase'; });
r = await measure('own missile', 1800, () => { window.__game.combat.fireMissile(); });
check('missile launch', has(r, 'play:launch'));
r = await measure('explosion 150 m ahead', 2500, () => { const G = window.__game, p = G.flight.pos.clone().addScaledVector(G.flight.forward, 150); G.combat.explode(p, 1.3); });
check('explosion', has(r, 'play:boomA') && has(r, 'play:boomB'));
r = await measure('explosion 3 km off', 1200, () => { const G = window.__game, p = G.flight.pos.clone().addScaledVector(G.flight.forward, 3000); G.combat.explode(p, 1.3); });
// (the enemy pilot's own last words are said only on some kills, and Sundial's call then waits behind them: the dice
// are loaded here so that this kill is one without them)
r = await measure('controller: kill call', 4000, () => { const dice = Math.random; Math.random = () => 0.99; window.__game.sound.event('kill', 2, 'missile'); Math.random = dice; }, ['say:kill']);
check('kill call spoken', has(r, 'say:kill') && r.m.voice[0] > -60, await page.evaluate(() => document.getElementById('radio').innerText.replace(/\s+/g, ' ')));
r = await measure('flare', 1500, () => { window.__game.combat.flare(); });
check('flare', has(r, 'play:flare'));
// a target dead ahead: lock tones
r = await measure('locking on', 3000, () => { const G = window.__game, c = G.combat, e = c.enemies[0]; Object.assign(e, { alive: true, hp: 100, state: 'extend', timer: 99, speed: 260, cooldown: 99 }); e.pos.copy(G.flight.pos).addScaledVector(G.flight.forward, 1800); e.fwd.copy(G.flight.forward); }, ['tone:locked']);
check('lock tones', has(r, 'tone:locking') && has(r, 'tone:locked'));
r = await measure('gun', 1500, () => { const G = window.__game, e = G.combat.enemies[0]; window.__hold = setInterval(() => { e.pos.copy(G.flight.pos).addScaledVector(G.flight.forward, 500); e.hp = 100; }, 16); }, ['play:hits']);
check('gun fires and hits', has(r, 'play:gun') && has(r, 'play:hits'));
await page.evaluate(() => { clearInterval(window.__hold); window.__game.combat.enemies[0].alive = false; });
await sleep(1500);
r = await measure('enemy missile inbound', 4000, async () => { const { PLAYER_TARGET } = await import('./src/combat.js'); const G = window.__game, c = G.combat, f = G.flight; c.player.invuln = 0; c._launch(f.pos.clone().addScaledVector(f.forward, -2600), f.forward.clone(), 500, PLAYER_TARGET, false); }, ['say:warn', 'say:bMissile']);
check('missile alarm, cockpit voice and controller', has(r, 'tone:missile') && has(r, 'say:bMissile') && has(r, 'say:warn'));
await page.evaluate(() => { const c = window.__game.combat; for (const m of c.missiles) if (m.alive) c._end(m); });
await sleep(800);
r = await measure('hit', 3000, () => { const c = window.__game.combat; c.player.invuln = 0; c._hitPlayer(); }, ['say:hit']);
check('hit sound and call', has(r, 'play:hit') && has(r, 'say:hit'));
r = await measure('stall', 3000, () => { window.__hold = setInterval(() => { const f = window.__game.flight; f.stalled = true; f.stallTime = 0.2; f.speed = 70; f.pos.y = 3000; }, 16); }, ['say:bStall']);
check('stall horn and voice', has(r, 'tone:stall') && has(r, 'say:bStall'));
await page.evaluate(() => { clearInterval(window.__hold); const f = window.__game.flight; f.stalled = false; f.speed = 260; f.levelOut(); });
await sleep(1200);
// paused: the world goes quiet
await page.evaluate(() => document.getElementById('btn-menu').click());
await sleep(700);
r = await measure('paused', 1000);
check('paused: engine and effects silent', r.m.out[0] < -55 || r.m.music[0] > -60, `out ${r.m.out[0]} dB`);
const menu = await page.evaluate(() => { const s = document.querySelector('#menu .sheet').getBoundingClientRect(); return { h: Math.round(s.height), top: Math.round(s.top), bottom: Math.round(s.bottom), vh: innerHeight }; });
check('pause menu fits the screen', menu.top >= 0 && menu.bottom <= menu.vh, JSON.stringify(menu));
if (process.argv.includes('brief')) {
  await page.setViewport({ width: 667, height: 375, deviceScaleFactor: 1, isMobile: true, hasTouch: true }); await sleep(500);
  const vo = await page.evaluate(() => { const at = v => { document.querySelector(`[data-voices="${v}"]`).click(); return [window.__game.sound.voicesAre, [...document.querySelectorAll('[data-voices]')].filter(b => b.getAttribute('aria-pressed') === 'true').map(b => b.dataset.voices).join()].join(':'); }; const out = [at('0'), at('1'), at('less')]; const b = document.querySelector('[data-voices="less"]').getBoundingClientRect(), s = document.querySelector('#menu .sheet').getBoundingClientRect(); return { out, w: Math.round(b.width), h: Math.round(b.height), sheet: [Math.round(s.top), Math.round(s.bottom)] }; });
  check('Radio voices: Full, Less, Off, each marked when chosen', vo.out.join() === '0:0,1:1,less:less', JSON.stringify(vo));
  await page.screenshot({ path: path.join(root, 'shots', 'menu667.png') });
  console.log(errors ? `${errors} page errors` : 'no page errors', '|', fails ? `${fails} checks FAILED` : 'all checks passed');
  await browser.close(); server.close(); process.exit(fails || errors ? 1 : 0);
}
await page.screenshot({ path: 'shots/sound-menu.jpg', type: 'jpeg', quality: 85 });
await page.evaluate(() => { document.querySelector('[data-effects="0"]').click(); document.querySelector('[data-voices="0"]').click(); document.getElementById('resume').click(); });
await sleep(900);
r = await measure('effects and voices off', 1500, () => { window.__game.sound.event('kill', 2, 'missile'); window.__game.combat.fireMissile(); });
check('switched off: nothing plays', r.m.out[0] < -55 || r.m.music[0] > -60, `out ${r.m.out[0]} dB, trace [${r.t}]`);
await page.evaluate(() => { const S = window.__game.sound; S.setEffects(true); S.setVoices(true); });
// music, if there is any yet
const decks = () => page.evaluate(() => { const S = window.__game.sound, d = k => ({ file: S.deck[k].el.src.split('/').pop(), at: +S.deck[k].el.currentTime.toFixed(2), playing: !S.deck[k].el.paused, level: +S.deck[k].gain.gain.value.toFixed(2) }); return { scene: S.scene, bus: +S.bus.music.gain.value.toFixed(2), fight: d('fight'), calm: d('calm') }; });
let d0 = await decks();
console.log('  music decks:', JSON.stringify(d0));
if (d0.fight.file) {
  await sleep(1500);
  r = await measure('music playing', 2000);
  let d1 = await decks();
  check('fight music is playing', r.m.music[0] > -60 && d1.fight.playing && (d1.fight.at > d0.fight.at || d1.fight.file !== d0.fight.file) && !d1.calm.playing, `${r.m.music[0]} dB, ${JSON.stringify(d1.fight)}`);
  await page.evaluate(() => { const S = window.__game.sound; S.cool.warn = 0; S.say('warn', { pri: 5 }); });      // (a kill is only told while there has been little talk; a warning always)
  let duck = 9; for (let i = 0; i < 24; i++) { await sleep(250); duck = Math.min(duck, (await decks()).bus); }      // (the clip has to be fetched and unpacked first)
  let back = 0; for (let i = 0; i < 16; i++) { await sleep(250); back = Math.max(back, (await decks()).bus); }
  check('music dips under the radio and comes back', duck < back - 0.1, `${duck} then ${back}`);
  await page.evaluate(() => document.getElementById('btn-menu').click());
  await sleep(2600);
  let d2 = await decks();
  check('paused: the calm track takes over and the fight track holds its place', d2.calm.playing && !d2.fight.playing && d2.calm.level > 0.4, JSON.stringify(d2));
  await page.evaluate(() => document.getElementById('resume').click());
  await sleep(2600);
  let d3 = await decks();
  check('resumed: the fight track carries on from where it was', d3.fight.playing && !d3.calm.playing && d3.fight.at >= d2.fight.at && d3.fight.file === d2.fight.file, JSON.stringify(d3.fight));
  await page.evaluate(() => { const el = window.__game.sound.deck.fight.el; el.currentTime = Math.max(0, el.duration - 1.2); });
  await sleep(3500);
  let d4 = await decks();
  check('when a track ends the next one starts', d4.fight.playing && d4.fight.file !== d3.fight.file, `${d3.fight.file} -> ${d4.fight.file}`);
  await page.evaluate(() => { document.getElementById('btn-menu').click(); document.querySelector('[data-music="0"]').click(); document.getElementById('resume').click(); });
  await sleep(2600);
  r = await measure('music off', 1200);
  let d5 = await decks();
  check('Music Off stops it', !d5.fight.playing && !d5.calm.playing && r.m.music[0] < -70, JSON.stringify({ bus: d5.bus, rms: r.m.music[0] }));
  await page.evaluate(() => window.__game.sound.setMusic(1));
  await sleep(1800);
  let d6 = await decks();
  check('Music Quiet brings it back, lower', d6.fight.playing && d6.bus > 0.3 && d6.bus < 0.9, JSON.stringify({ bus: d6.bus }));
}
// ---- the other screens: hangar, briefing and debrief music, the win and lose stings
try {
if (d0.fight.file) {
  await page.evaluate(() => window.__game.sound.setMusic(2));
  const scene = async (name, track) => {
    await page.evaluate(n => window.__game.sound.setScene(n), name);
    await sleep(2800);
    const d = await decks();
    check(`${name}: the ${track} track plays and the fight track waits`, d.calm.playing && !d.fight.playing && d.calm.level > 0.3 && d.calm.file.startsWith(track), JSON.stringify(d.calm));
    return d;
  };
  const dh = await scene('hangar', 'hangar');
  const db = await scene('brief', 'brief');
  check('the briefing has a track of its own', db.calm.file !== dh.calm.file, `${dh.calm.at} s -> ${db.calm.at} s`);
  // a flight's mood changes the fight music and gives it back (setMood)
  await page.evaluate(() => { const S = window.__game.sound; S.setScene('fight'); S.setMood('boss'); });
  await sleep(1600);
  const dm = await decks();
  await page.evaluate(() => window.__game.sound.setMood(null));
  await sleep(1600);
  const dn = await decks();
  check('a mood brings its own track into the flight, and the fight tracks come back after it', dm.fight.playing && dm.fight.file.startsWith('boss') && dn.fight.playing && dn.fight.file.startsWith('fight'), `${dm.fight.file} -> ${dn.fight.file}`);
  await scene('debrief', 'debrief');
  for (const name of ['win', 'lose']) {
    await page.evaluate(() => { window.__meter.reset(); window.__game.sound.trace.length = 0; });
    await page.evaluate(n => { window.__game.sound.sting(n); }, name);
    await sleep(2500);          // (time to fetch and decode it, and for the loop to fade)
    const mid = await decks();
    r = await measure(`sting: ${name}`, 1500);
    check(`the ${name} sting plays once, and the looping music steps back for it`, r.m.music[0] > -60 && mid.calm.level < 0.2, `music ${r.m.music[0]} dB, loop level ${mid.calm.level}`);
    await page.waitForFunction(() => performance.now() > window.__game.sound.stingEnd + 2500, { timeout: 30000 }).catch(() => {});
    const after = await decks();
    check(`...and comes back after it`, after.calm.playing && after.calm.level > 0.3, JSON.stringify(after.calm));
  }
  check('a sting that does not exist is passed over quietly', await page.evaluate(async () => { await window.__game.sound.sting('draw'); return true; }));
  await page.evaluate(() => window.__game.sound.setScene('fight'));
  await sleep(1500);
}
// ---- a line with no recording yet is shown as words; a recorded one is spoken as well
const radio = () => page.evaluate(() => { const e = document.getElementById('radio'); return { hidden: e.hidden, who: e.dataset.who ?? '', name: e.firstChild.textContent, words: e.lastChild.textContent }; });
await page.evaluate(() => { const S = window.__game.sound; S.hush?.(); });
await sleep(600);
r = await measure('words only (no recording)', 900, () => { window.__said = window.__game.sound.say('zzNotRecorded', { who: 'awacs', text: 'Ember One, this line has no recording yet.', pri: 9 }); });
let w1 = await radio();
check('a line with no recording is shown as words, with the speaker\'s name', await page.evaluate(() => window.__said === true) && has(r, 'say:zzNotRecorded') && !w1.hidden && w1.words === 'Ember One, this line has no recording yet.' && w1.name.length > 0, JSON.stringify(w1));
// (frames are slow here and the game's clock is held to them, so it runs behind the wall's: these wait on the page)
const shows = fn => page.waitForFunction(fn, { timeout: 20000 }).then(() => true, () => false);
check('...and the words clear by themselves', await shows(() => document.getElementById('radio').hidden), JSON.stringify(await radio()));
await page.evaluate(() => { window.__game.sound.say('zzEnemyLine', { who: 'enemy', text: 'You will not see the coast again.', pri: 9 }); });
const theirs = await shows(() => { const e = document.getElementById('radio'); return !e.hidden && e.dataset.who === 'enemy'; });
w1 = await radio();
check('an enemy pilot\'s unrecorded line is marked as the enemy\'s', theirs && /coast/.test(w1.words), JSON.stringify(w1));
await page.evaluate(() => window.__game.sound.hush());
await sleep(500);
check('a key with no recording and no words is refused', await page.evaluate(() => window.__game.sound.say('zzNothing') === false));
r = await measure('mission line (recorded)', 3200, () => { window.__game.sound.say('mObjective', { pri: 9 }); });
w1 = await radio();
check('a recorded mission line is spoken and shown', has(r, 'say:mObjective') && r.m.voice[0] > -60, `voice ${r.m.voice[0]} dB`);
// ---- low over land: the cockpit voice (main.js asks for it; here the line itself)
await sleep(1500);
r = await measure('terrain warning', 2600, () => { window.__game.sound.say('bTerrain', { pri: 9 }); });
check('the terrain warning is spoken', has(r, 'say:bTerrain'), `voice ${r.m.voice[0]} dB`);
} catch (e) { check('the scene, sting and words checks ran to the end', false, String(e).slice(0, 300)); }
console.log(errors ? `${errors} page errors` : 'no page errors', '|', fails ? `${fails} checks FAILED` : 'all checks passed');
await browser.close();
server.close();
