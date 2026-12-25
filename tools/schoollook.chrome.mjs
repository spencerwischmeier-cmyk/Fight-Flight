// Pictures of flight school's card, its lit controls, the question and How to fly's button: the real page and the real
// styles with the game itself left out (no 3D), so it takes a few seconds. One sheet: shots/school.png
// usage: flock -w 300 /tmp/chrome.lock node tools/schoollook.chrome.mjs [out.png] ['<json list of [w, h, who, cue, name]>']
import puppeteer from 'puppeteer-core';
import http from 'http'; import fs from 'fs'; import path from 'path';
import { execFileSync } from 'child_process';
const root = path.resolve(import.meta.dirname, '..'), out = process.argv[2] || path.join(root, 'shots/school.png'), mime = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png' };
const LIST = JSON.parse(process.argv[3] || 'null') ?? [[844, 390, 'touch', 'turn', 'Turn'], [667, 375, 'touch', 'gun', 'Gun'], [844, 390, 'pad', 'dodge', 'Dodge'], [667, 375, 'touch', 'choose', 'Special weapon'], [844, 390, 'keys', 'gun', 'Gun'], [667, 375, 'pad', 'wing', 'Wingman'],
  [667, 375, 'touch', 'ask', ''], [667, 375, 'touch', 'help', ''], [390, 844, 'touch', 'boost', 'Afterburner'], [390, 844, 'touch', 'map', 'Radar and map'], [390, 844, 'touch', 'end', ''], [390, 844, 'touch', 'help', '']];
const server = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' }); r.end(fs.readFileSync(f)); });
await new Promise(r => server.listen(0, r));
const base = `http://localhost:${server.address().port}`, browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--disable-gpu', '--hide-scrollbars'] }), page = await browser.newPage();
page.on('pageerror', e => console.log('[pageerror]', String(e).slice(0, 300)));
await page.setRequestInterception(true);
page.on('request', q => { const u = q.url(); if (/src\/main\.js/.test(u) || !u.startsWith(base)) q.respond({ status: 200, contentType: 'text/javascript', body: '' }); else q.continue(); });
await page.goto(`${base}/index.html?nosw=1`, { waitUntil: 'domcontentloaded' });
await page.evaluate(async () => {
  document.body.style.background = 'linear-gradient(#5b7fa8,#c9b79a 55%,#3c5566)'; document.getElementById('status').hidden = true;
  const { installFace } = await import('/src/school-card.js');
  const g = window.g = { started: true, controls: { pad: false, on: {} } }, f = window.f = installFace(g);
  f.offer({ offered: () => false, begin() {}, seen() {} }); f.open(() => {});
  for (const id of ['special', 'swap', 'stat']) document.getElementById(id).hidden = false;
  document.getElementById('special').innerHTML = '<span>Quartet</span><b>4</b>'; document.getElementById('swap').textContent = 'Swap'; document.getElementById('swap').hidden = true;
  const o = document.createElement('button'); o.id = 'order'; o.innerHTML = '<span>Wing</span><b>Attack</b>'; document.getElementById('swap').after(o);
  const r = document.getElementById('radio'); r.hidden = false; r.firstChild.textContent = 'Sundial'; r.lastChild.textContent = 'Practice drone ahead. Get in close, nose on the ring. The gun fires by itself.';
});
await page.evaluate(() => Promise.all(['400 20px', '600 20px'].flatMap(f => ['--display', '--body'].map(v => document.fonts.load(f + ' ' + getComputedStyle(document.documentElement).getPropertyValue(v))))).catch(() => {}));          // (the game's own letters, not the stand-ins)
const files = [];
for (const [w, h, who, cue, name, large] of LIST) {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  const over = await page.evaluate((who, cue, name, large) => {
    const $ = id => document.getElementById(id), B = document.body.classList, sheet = ['ask', 'help', 'end'].includes(cue);
    g.controls.pad = who === 'pad'; B.toggle('pad', who === 'pad'); B.toggle('flying', !sheet || cue === 'end'); dispatchEvent(new Event(who === 'keys' ? 'keydown' : 'touchstart')); $('help').hidden = cue !== 'help'; $('school-ask')?.remove(); $('start').hidden = cue !== 'ask';
    $('campaign').hidden = false; B.toggle('big-hud', !!large); $('objective').hidden = false; $('objective').innerHTML = large ? '<p class="goal">Clear the sky over the relay <b>4 of 9</b></p><p class="meta">Time <b>3:12</b> Score <b>1,450</b></p>' : ''; if (cue === 'plain') { f.hide(); $('stat').lastElementChild.hidden = false; $('s-sp').innerHTML = 'Quartet <b>4</b>'; }
    if (cue === 'ask') $('fly').click(); else if (cue === 'end') f.end(() => {}); else if (!sheet && cue !== 'plain') f.show(cue, 3, 11, name, 0.6);
    if (sheet) f.hide();
    const box = e => { const r = e?.getBoundingClientRect(); return r && r.width ? [r.left, r.top, r.right, r.bottom].map(Math.round) : null; }, a = box(document.querySelector('#school .card')), hit = (p, q) => p && q && p[0] < q[2] && q[0] < p[2] && p[1] < q[3] && q[1] < p[3];
    const ob = box($('objective')), ra = box($('radio')), st = box($('stat')); if (large) return JSON.stringify({ readouts: box(document.querySelector('.readouts')), stat: st, radio: ra, goal: ob, tools: box(document.querySelector('.tools')), pads: box(document.querySelector('.pads')) }); const l = box(document.querySelector('#school button')), rd = box(document.querySelector('.readouts')), tl = box(document.querySelector('.tools')), rm = box($('radar-map')), p = document.querySelector('#school p');
    return JSON.stringify({ card: a, leave: l, clash: [hit(a, rd) && 'readouts', hit(l, rd) && 'leave-readouts', hit(l, tl) && 'leave-tools', hit(l, rm) && 'leave-radar'].filter(Boolean), cut: p ? p.scrollWidth > p.clientWidth + 1 : false, help: cue === 'help' ? [document.querySelector('#help .sheet').scrollHeight, innerHeight] : undefined });
  }, who, cue, name, large);
  await new Promise(r => setTimeout(r, 620));
  const f = path.join(root, 'shots', `school-${files.length}.png`); await page.screenshot({ path: f }); files.push(f);
  console.log(w, h, who, cue, over);
}
await browser.close(); server.close();
execFileSync('montage', [...files, '-tile', '4x', '-geometry', '+6+6', '-gravity', 'north', '-background', '#222', out]);
for (const f of files) fs.unlinkSync(f);
console.log('sheet', out);
