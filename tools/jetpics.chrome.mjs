// The small photographs of the aircraft in the hangar's list and on the page of choosing: each of them taken in the real hall, from one and the same place, then all twenty laid on one sheet of 5 by 4.
//   /home/claude/run/shot.sh 290 node tools/jetpics.chrome.mjs [only these, with commas]     takes those not taken yet (shots/jetpics/<id>.png; delete one to take it again): run it until none is missing
//   node tools/jetpics.chrome.mjs join jets-1                                                 lays them on art/jets-1.webp (a NEW name every time: phones keep the old one) and writes src/jet-pics.js
// (then the name goes into `ART` in src/shell.js, and `node tools/preload.mjs`)
import http from 'http';
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
const root = path.resolve(import.meta.dirname, '..'), dir = path.join(root, 'shots/jetpics'), COLS = 5, W = 320, H = 200; fs.mkdirSync(dir, { recursive: true });
const ids = [...fs.readFileSync(path.join(root, 'src/hangar-outlines.js'), 'utf8').matchAll(/^ {2}(\w+): 'M/gm)].map(m => m[1]);
if (process.argv[2] === 'join') {
  const name = process.argv[3] ?? 'jets-1', rows = Math.ceil(ids.length / COLS);
  execFileSync('python3', ['-c', `import sys, os
from PIL import Image, ImageEnhance
d,out,ids=sys.argv[1],sys.argv[2],sys.argv[3].split(',')
S=Image.new('RGB',(${COLS * W},${rows * H}))
for n,i in enumerate(ids):
    if not os.path.exists(f'{d}/{i}.png'): print('none of', i); continue
    p=Image.open(f'{d}/{i}.png').convert('RGB').resize((${W},${H}),Image.LANCZOS)
    p=ImageEnhance.Brightness(p).enhance(float(os.environ.get('LIFT','1.28')))
    S.paste(p,(n%${COLS}*${W},n//${COLS}*${H}))
S.save(out,quality=80,method=6)`, dir, path.join(root, `art/${name}.webp`), ids.join()]);
  fs.writeFileSync(path.join(root, 'src/jet-pics.js'), `// Where each aircraft's small photograph lies on the one sheet of them. Written by tools/jetpics.chrome.mjs: do not edit it, run that again when an aircraft looks different.\nconst COLS = ${COLS}, ROWS = ${rows}, IDS = '${ids.join(' ')}'.split(' ');\nexport const SHEET = 'art/${name}.webp';\n// an element that shows it: its background, by two sizes in hundredths, whatever its own size is (as long as it is about 8 by 5)\nexport function jetPic(el, id) {\n  const n = IDS.indexOf(id); if (!el?.style || n < 0) return false;\n  el.style.setProperty('background-image', \`url(\${SHEET})\`); el.style.setProperty('background-size', \`\${COLS * 100}% \${ROWS * 100}%\`);\n  el.style.setProperty('background-position', \`\${(n % COLS) * 100 / (COLS - 1)}% \${Math.floor(n / COLS) * 100 / (ROWS - 1)}%\`); return true;\n}\n`);
  console.log(name, fs.statSync(path.join(root, `art/${name}.webp`)).size, 'bytes'); process.exit(0);
}
const THIRD = fs.readdirSync(path.join(root, 'src')).filter(f => /^airframe-\w+\.js$/.test(f)).map(f => f.slice(9, -3)).filter(i => /trait:/.test(fs.readFileSync(path.join(root, `src/airframe-${i}.js`), 'utf8')));
const puppeteer = (await import('puppeteer-core')).default, only = process.argv[2]?.split(','), todo = ids.filter(i => (only ? only.includes(i) : !fs.existsSync(`${dir}/${i}.png`))), t0 = Date.now(), secs = () => ((Date.now() - t0) / 1000).toFixed(0) + ' s';
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.json': 'application/json', '.png': 'image/png', '.mp3': 'audio/mpeg' };
const server = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' }); r.end(d); }); }); await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, protocolTimeout: 120000, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--disable-dev-shm-usage'] });
try {
  const page = await browser.newPage(); await page.setViewport({ width: 2 * W, height: 2 * H, deviceScaleFactor: 1, isMobile: true, hasTouch: true }); page.on('pageerror', e => console.log('[pageerror]', String(e).slice(0, 300)));
  await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&q=best&nowarm=1`, { waitUntil: 'load' }); await page.waitForFunction('document.body.classList.contains("ready") && window.__game?.landing', { timeout: 150000 });
  await page.evaluate(async () => { await window.__game.hangar.works.fetchHall(); }); console.log('the hall', secs());
  for (const id of todo) {
    await page.evaluate(async (id, orbit, tilt, back) => {
      window.__back = back;
      const G = window.__game, H = G.hangar, P = G.progress; if (!document.getElementById('bare')) { const q = document.createElement('style'); q.id = 'bare'; q.textContent = '#pick,#hangar,#toast,#title,#hud{visibility:hidden!important}#pick *,#hangar *{visibility:hidden!important}'; document.head.append(q); }
      if (!P.record.owned.jets.includes(id)) P.record.owned.jets.push(id); P.select?.('jet', id);
      if (!H.isOpen) G.menus.pick({ name: 'x', say: 'x', launch: 'x', go() {}, back() {} });
      H.showJet(id); for (let n = 0; n < 900 && (H.waiting || G.jet.airframe !== id); n++) { G.ahead.step(); await new Promise(r => setTimeout(r, 4)); } G.jet.paintNow?.();
      if (!window.__held) { window.__held = 1; const f = () => { G.rig.orbit = orbit; Object.assign(H.view, { cx: 0.49, cy: 0.385, fill: 0.86, back: window.__back, tilt }); requestAnimationFrame(f); }; f(); }
      await new Promise(r => { let k = 0; const f = () => (++k > 9 ? r() : requestAnimationFrame(f)); f(); });
    }, id, +(process.env.ORBIT ?? 2.5), +(process.env.TILT ?? 0.1), +(process.env.BACK ?? (THIRD.includes(id) ? 1.24 : 1.08)));          // (the third lot are long and wide: from a little farther off)
    await page.screenshot({ path: `${dir}/${id}.png` }); console.log(id, secs());
  }
} catch (e) { console.log('FAIL', String(e).slice(0, 300)); }
const left = ids.filter(i => !fs.existsSync(`${dir}/${i}.png`)); console.log(left.length ? `still to take: ${left}` : 'all taken'); await Promise.race([browser.close(), new Promise(r => setTimeout(r, 3000))]); process.exit(0);
