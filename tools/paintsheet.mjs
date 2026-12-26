// Pictures of the paint itself, without the game or WebGL: each scheme's colour sheet (the top half and a fin), the badges
// in large, how long each way of painting takes, and how far the paint shop's quick way is from the whole one.
// usage: flock -w 300 /tmp/chrome.lock node tools/paintsheet.mjs shots/paint.png [aircraft] ['["saltpan","3.2.19.1.1.7.2.1"]']
//   (a scheme is an id from src/paint.js or a design's code from src/paint-own.js; default: every scheme)
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
const root = path.resolve(import.meta.dirname, '..'), [, , out = 'shots/paint.png', jet = 'sf26', list = 'null'] = process.argv;
fs.mkdirSync(path.join(root, 'shots'), { recursive: true });
const PAGE = '<!doctype html><script type="importmap">' + fs.readFileSync(path.join(root, 'index.html'), 'utf8').match(/<script type="importmap">([\s\S]*?)<\/script>/)[1] + '</script><body style="margin:0;background:#222"><canvas id="o"></canvas>';
const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/sheet') { res.writeHead(200, { 'content-type': 'text/html' }); res.end(PAGE); return; }
  fs.readFile(path.join(root, decodeURIComponent(u.pathname)), (e, d) => { res.writeHead(e ? 404 : 200, { 'content-type': 'text/javascript' }); res.end(d); });
});
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
try {
  const page = await browser.newPage();
  page.on('pageerror', e => console.log('PAGE ERROR', e.message)); page.on('console', m => { if (m.type() !== 'log') console.log(m.type(), m.text()); });
  await page.goto(`http://127.0.0.1:${server.address().port}/sheet`);
  const said = await page.evaluate(async (jet, list) => {
    const { paintJet, SHEET } = await import('/src/jet-paint.js'), { PAINTS, paintById } = await import('/src/paint.js');
    const { decode, schemeOf } = await import('/src/paint-own.js'), { drawBadge, BADGES } = await import('/src/paint-patterns.js'), { buildAircraft, wantShape } = await import('/src/aircraft/index.js'); await wantShape(jet);
    const model = buildAircraft(jet), P = { ...model.paint, gun: model.anchors.gun ? [model.anchors.gun.x, model.anchors.gun.z] : null };
    const all = (list ?? PAINTS.filter(p => p.own === undefined).map(p => p.id).concat('3.2.19.1.1.7.2.1')).map(s => paintById(s) ?? schemeOf(decode(s)));
    const cols = 6, w = 300, h = 520, o = document.getElementById('o'), g = o.getContext('2d');
    o.width = cols * w; o.height = Math.ceil(all.length / cols) * h + 100; g.fillStyle = '#5a6a78'; g.fillRect(0, 0, o.width, o.height);
    const mk = () => { const c = document.createElement('canvas'); c.width = c.height = SHEET; return c; }, c = mk(), times = [];
    const tim = f => { const t = performance.now(); f(); c.getContext('2d').getImageData(0, 0, 1, 1); return Math.round(performance.now() - t); };
    all.forEach((s, i) => {
      times.push(tim(() => paintJet({}, s, c, P)));
      const x = (i % cols) * w, y = Math.floor(i / cols) * h;
      g.drawImage(c, 0, 0, SHEET / 2, SHEET * 0.75, x, y, w - 4, 444 * (w - 4) / 296); g.save(); g.translate(x + 150, y + h - 4); g.scale(1, -1); g.drawImage(c, 0, SHEET * 0.752, SHEET / 4, SHEET * 0.248, 0, 0, 146, 72); g.restore();
      g.drawImage(c, SHEET / 2, 0, SHEET / 2, SHEET * 0.75, x, y + h - 76, 50, 74);
      g.fillStyle = '#fff'; g.font = '14px sans-serif'; g.fillText(s.name.slice(0, 14), x + 54, y + h - 40);
    });
    BADGES.forEach((b, i) => { drawBadge(g, b, 60 + i * 95, o.height - 50, 40, '#f4ead8'); });
    // the quick way against the whole one
    const s = schemeOf(decode('3.2.19.1.1.7.2.1')), wear = mk(), q = mk();
    paintJet({}, s, c, P); const a = c.getContext('2d').getImageData(0, 0, SHEET, SHEET).data;
    const slow = tim(() => paintJet({}, { ...s, layer: 'wear' }, wear, P)), quick = [0, 1, 2].map(() => tim(() => paintJet({}, { ...s, layer: 'coat', wear }, q, P)));
    const b = q.getContext('2d').getImageData(0, 0, SHEET, SHEET).data; let sum = 0, big = 0, worst = 0;
    for (let i = 0; i < a.length; i += 4) for (let k = 0; k < 4; k++) { const d = Math.abs(a[i + k] - b[i + k]); sum += d; if (d > 12) big++; if (d > worst) worst = d; }
    return { whole: times.join(' '), wear: slow, quick: quick.join(' '), apart: (sum / a.length).toFixed(2), 'over 12': big, worst };
  }, jet, JSON.parse(list));
  console.log(said);
  await (await page.$('#o')).screenshot({ path: path.join(root, out) });
} finally { await browser.close(); server.close(); }
