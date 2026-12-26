// The debrief of a lost mission at its fullest, five buttons and the longest words, at three sizes of phone: the page's own markup and
// styles with every script held back, so it takes a few seconds and not a game. Pictures: shots/sheet-lost-*.jpg.
// usage: flock -w 300 /tmp/chrome.lock timeout 60 node tools/missionsheettest.chrome.mjs
import puppeteer from 'puppeteer-core';
import fs from 'fs';
import path from 'path';
fs.mkdirSync('shots', { recursive: true });
const root = path.resolve(import.meta.dirname, '..');
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--hide-scrollbars', '--disable-dev-shm-usage'] });
let failed = 0;
const check = (name, ok, extra = '') => { if (!ok) failed++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
try {
  const page = await browser.newPage();
  await page.setJavaScriptEnabled(false);          // (nothing on the page but its markup and styles)
  await page.setViewport({ width: 667, height: 375, deviceScaleFactor: 2, isMobile: true, hasTouch: true });          // (before the page: changing to a phone loads it afresh)
  await page.setRequestInterception(true);
  page.on('request', q => {
    const u = new URL(q.url()), f = path.join(root, decodeURIComponent(u.pathname));
    if (u.hostname !== 'game.test' || /\.m?js$/.test(f) || !fs.existsSync(f)) return q.abort();
    q.respond({ status: 200, contentType: { '.html': 'text/html', '.css': 'text/css', '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png' }[path.extname(f)] ?? 'application/octet-stream', body: fs.readFileSync(f) });
  });
  await page.goto('http://game.test/index.html', { waitUntil: 'load' });
  await page.evaluate(() => {
    const $ = id => document.getElementById(id), put = (id, t) => { $(id).textContent = t; $(id).hidden = false; };
    for (const s of document.querySelectorAll('.sheet')) s.hidden = true;
    for (const e of document.body.children) if (!e.contains($('mission-debrief')) && !/SCRIPT|STYLE/.test(e.tagName)) e.style.visibility = 'hidden';
    for (let e = $('mission-debrief'); e && e !== document.body; e = e.parentElement) e.hidden = false;
    put('db-sub', 'Mission 4 · Midnight Hold · TL-2 Test Light'); put('db-title', 'Mission failed'); $('db-title').classList.add('lost'); $('db-rank').classList.add('lost');
    put('db-letter', 'Lost'); put('db-rank-label', 'Shot down too often'); put('db-total', '6,790 points'); put('db-best', 'Your best: B, 9,010 points.');
    put('db-note', 'Come in low and keep turning: flak is set for where you will be. Fuel tanks first, for what stands beside them. The checkpoint: part 3 of 4. Flown from there, the best rank is an A.');
    put('db-earned', '1,250 credits earned. Medals earned: First light, Low and quick, Steady hands and 2 more.');
    for (const [a, b, c] of [['Fighters shot down', '12', '+6,000'], ['Ground targets destroyed', '8', '+2,900'], ['Transports saved', '3', '+900'], ['Damage taken', '268%', '−536'], ['Jets lost', '5', '−2,500'], ['Seen by radar', '2', '−800'], ['Score', '', '6,790']]) for (const t of [a, b, c]) { const s = document.createElement('span'); s.textContent = t; if (a === 'Score') s.className = 'sum'; $('db-table').append(s); }
    put('db-replay', 'Watch the replay'); put('db-easier', 'Fly it on Normal'); put('db-again', 'From the start'); put('db-from', 'From the checkpoint'); $('db-again').classList.remove('main'); $('db-from').classList.add('main'); $('db-hangar').hidden = $('db-next').hidden = true;
  });
  await new Promise(r => setTimeout(r, 500));          // (the fonts)
  for (const [name, w, h] of [['smallest', 667, 375], ['sideways', 844, 390], ['upright', 390, 844], ['narrow', 375, 667]]) {
    await page.setViewport({ width: w, height: h, deviceScaleFactor: 2, isMobile: true, hasTouch: true }); await new Promise(r => setTimeout(r, 200));
    const m = await page.evaluate(() => { const s = document.getElementById('mission-debrief'), r = s.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right), w: innerWidth, h: innerHeight, b: [...s.querySelectorAll('.btns button')].filter(b => !b.hidden).map(b => { const q = b.getBoundingClientRect(), g = document.createRange(); g.selectNodeContents(b); const t = g.getBoundingClientRect(); return { is: b.textContent, w: Math.round(q.width), h: Math.round(q.height), words: `${Math.round(t.width)}x${Math.round(t.height)}`, ok: q.left >= 0 && q.right <= innerWidth && q.bottom <= innerHeight && q.height >= 44 && t.width <= q.width - 6 && t.height <= q.height - 2 }; }) }; });
    check(`the lost screen fits, ${name} ${w}x${h}`, m.bottom - m.top > 100 && m.top >= 0 && m.bottom <= m.h && m.left >= 0 && m.right <= m.w, `${m.top}..${m.bottom} of ${m.h}`);
    check(`its five buttons, ${name}`, m.b.length === 5 && m.b.every(b => b.ok), m.b.map(b => `${b.ok ? '' : '!! '}${b.is} ${b.w}x${b.h} (${b.words})`).join(', '));
    await page.screenshot({ path: `shots/sheet-lost-${name}.jpg`, type: 'jpeg', quality: 86 });
  }
} catch (e) { failed++; console.log('FAIL', String(e).slice(0, 400)); }
await browser.close(); console.log(failed ? `${failed} failed` : 'all passed'); process.exit(failed ? 1 : 0);
