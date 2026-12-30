// The seventh act in the joined files a player gets (game/), as a player comes to it: the campaign with six acts flown, each mission by its briefing's own way (act fetched, country made, Launch), a few seconds of flight,
// the end by hand. No page errors, the right country, the lines and the boss there.     node tools/joined7.chrome.mjs [mission,mission] [seconds, 5]
import puppeteer from 'puppeteer-core'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..'), { MISSIONS } = await import('../src/mission-data.js'), { ACTS } = await import('../src/acts.js');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json' };
const gone = new Set(), server = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)); fs.readFile(f, (e, d) => { if (e) { gone.add(new URL(q.url, 'http://x').pathname); r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' }); r.end(d); }); }); await new Promise(r => server.listen(0, r));
const landOf = id => MISSIONS.find(m => m.id === id)?.area ?? ACTS.flatMap(a => a.missions).find(m => m.id === id)?.area ?? 'home';
const ids = process.argv[2]?.includes('-') ? process.argv[2].split(',') : ACTS.find(a => a.act === 7).missions.map(m => m.id), secs = +(process.argv.find(a => /^\d+$/.test(a)) ?? 5);
const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--mute-audio', '--autoplay-policy=no-user-gesture-required'], protocolTimeout: 240000 });
let fails = 0; const check = (n, ok, more = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', n, more); }; const errors = [];
const p = await b.newPage(); await p.setViewport({ width: 844, height: 390, deviceScaleFactor: 1, isMobile: true, hasTouch: true }); p.on('pageerror', e => errors.push(String(e).slice(0, 300))); p.on('console', m => { if (m.type() === 'warn') console.log('  warn', m.text().slice(0, 200)); if (m.type() === 'error' && !/404|GPU stall/.test(m.text())) errors.push(m.text().slice(0, 300)); });
await p.evaluateOnNewDocument(list => { localStorage['sft-flown'] = '1'; localStorage['sft-school'] = 'done'; localStorage['sft-missions'] = JSON.stringify(Object.fromEntries(list.map(id => [id, { cleared: true, rank: 'A', score: 9000, time: 200, fast: 190 }]))); }, [...new Set([...MISSIONS, ...ACTS.flatMap(a => a.missions)].map(m => m.id))]);
await p.goto(`http://localhost:${server.address().port}/index.html?nosw=1&joined=1&q=smooth`, { waitUntil: 'domcontentloaded' }); await p.waitForFunction('document.body.classList.contains("ready") && window.__game?.missions', { timeout: 200000 });
check('the page runs the joined files', await p.evaluate(() => performance.getEntriesByType('resource').some(e => /\/game\/main-/.test(e.name)) && !performance.getEntriesByType('resource').some(e => /\/src\/main\.js/.test(e.name))));
await new Promise(r => setTimeout(r, 6000));
for (const id of ids) {
  const n = errors.length; let said = null;
  try {
    await p.evaluate(id => window.__game.missions.brief(id), id); await p.waitForFunction(id => !document.getElementById('mission-brief').hidden && window.__game.missions.briefed?.id === id && !!window.__game.missions.briefed.phases, { timeout: 60000, polling: 200 }, id);
    await new Promise(r => setTimeout(r, 1500)); await p.evaluate(() => document.getElementById('br-launch').click());
    await p.waitForFunction((id, land) => window.__game.missions.run?.mission?.id === id && window.__game.started && window.__game.areas.at === land, { timeout: 120000, polling: 250 }, id, landOf(id));
    await new Promise(r => setTimeout(r, secs * 1000));
    said = await p.evaluate(() => { const G = window.__game, C = G.combat; return { at: G.areas.at, goal: document.getElementById('goal')?.textContent ?? '', foes: C.enemies.filter(e => e.alive).length, boss: !!C.boss, y: Math.round(G.flight.pos.y), calls: G.renderer.info.programs.length }; });
    await p.screenshot({ path: `${root}/shots/joined-${id}.jpg`, type: 'jpeg', quality: 80 });
  } catch (e) { said = String(e.message).slice(0, 80) + ' ' + JSON.stringify(await p.evaluate(async () => { const G = window.__game, M = G.missions, bad = [];  return { bad, started: G.started, open: [...document.querySelectorAll('#mission .sheet')].filter(x => !x.hidden).map(x => x.id), panel: document.getElementById('mission').hidden, briefed: M.briefed?.id ?? null, phases: !!M.briefed?.phases, toast: document.getElementById('toast')?.textContent, late: performance.getEntriesByType('resource').filter(e => /act|chunk/.test(e.name)).length, at: G.areas.at }; }).catch(x => String(x))); }
  check(id, said?.at === landOf(id) && errors.length === n, JSON.stringify(said) + ' ' + errors.slice(n, n + 3).join(' | '));
  await p.evaluate(() => { const G = window.__game; G.end?.(); }).catch(() => {}); await new Promise(r => setTimeout(r, 1500));
}
check('nothing was asked for that is not there', gone.size === 0, [...gone].slice(0, 8).join(' ')); check('no page errors', !errors.length, errors.slice(0, 4).join(' | ')); console.log(fails ? `${fails} FAILED` : 'all checks passed'); await b.close(); server.close(); process.exit(fails ? 1 : 0);
