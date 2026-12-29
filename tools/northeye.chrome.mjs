// The north (act 2) as he sees it out of his aircraft, in the ten hours of its missions: real page, the player's camera, no display, 844 x 390 at two points each (NORTH, round 37; the survey's way of looking).
//   node tools/northeye.chrome.mjs <out folder> [names, a part of a name is enough: wall,bay]      then a sheet: <out>/sheet.jpg
// A look: what it looks at (metres from the middle of Hoarfell), from which side (degrees: 0 from the north), how far off, how high (over the ground there; `sea`: over the water), how far down he looks, and in whose light: a mission's id, or a sky's name.
import puppeteer from 'puppeteer-core'; import http from 'http'; import fs from 'fs'; import path from 'path'; import { spawnSync } from 'child_process';
export const LOOKS = [
  { name: '01-wall-noon', at: [-2700, -1900], from: 268, off: 2100, y: 420, down: 1, in: 'the-cornice' },
  { name: '02-wall-near', at: [-2700, -1900], from: 285, off: 900, y: 460, down: 3, in: 'the-cornice' },
  { name: '03-snow-near', at: [-3215, -1300], from: 240, off: 420, over: 55, down: 9, in: 'the-cornice' },
  { name: '04-thole', at: [-3215, -1740], from: 215, off: 420, over: 70, down: 11, in: 'the-cornice' },
  { name: '05-swell-dawn', at: [-1500, 200], from: 235, off: 6500, y: 260, down: 1, in: 'long-swell' },
  { name: '06-tower-dawn', at: [0, 0], from: 160, off: 5200, over: 700, down: 9, in: 'dawn' },
  { name: '07-sound-blue', at: [450, 100], from: 226, off: 2300, y: 190, down: 2, in: 'under-the-ice' },
  { name: '08-front-blue', at: [2300, -1250], from: 214, off: 1150, y: 95, down: 2, in: 'under-the-ice' },
  { name: '09-bay-night', at: [-2190, 2890], from: 330, off: 760, y: 130, down: 7, in: 'candle-bay' },
  { name: '10-bay-dawn', at: [-2190, 2890], from: 300, off: 640, y: 170, down: 12, in: 'dawn' },
  { name: '11-bay-noon', at: [-2190, 2890], from: 345, off: 380, y: 90, down: 11, in: 'the-cornice' },
  { name: '11b-sound-noon', at: [-1700, 2300], from: 225, off: 1400, y: 140, down: 4, in: 'the-cornice' },
  { name: '12-floes-dusk', at: [-3900, 3300], from: 250, off: 2100, y: 210, down: 6, in: 'icebreaker' },
  { name: '13-night-high', at: [-500, 500], from: 215, off: 5200, y: 900, down: 8, in: 'evensong' },
  { name: '14-harbour', at: [4500, 700], from: 80, off: 2600, y: 220, down: 1, in: 'lights-out' },
  { name: '15-silence', at: [1500, -2400], from: 150, off: 1900, over: 330, down: 7, in: 'white-silence' },
  { name: '16-overcast', at: [-1000, 1500], from: 225, off: 3200, y: 260, down: 2, in: 'overcast' },
  { name: '17-high-noon', at: [0, 0], from: 215, off: 7000, y: 2300, down: 16, in: 'the-cornice' },
  { name: '19-berg-noon', at: [-4500, 2150], from: 215, off: 560, y: 75, down: 5, in: 'the-cornice' },
  { name: '20-berg-swell', at: [-3180, 4350], from: 250, off: 620, y: 60, down: 3, in: 'long-swell' },
  { name: '21-front-noon', at: [2300, -1250], from: 214, off: 760, y: 80, down: 2, in: 'the-cornice' },
  { name: '22-bay-low', at: [-2150, 2960], from: 335, off: 330, y: 62, down: 12, in: 'the-cornice' },
  { name: '23-tamed-light', at: [0, 0], from: 250, off: 3400, over: 120, down: 4, in: 'dawn' },
  { name: '27-watch-noon', at: [960, 480], from: 250, off: 420, y: 150, down: 9, in: 'the-cornice' },
  { name: '28-watch-night', at: [960, 480], from: 230, off: 620, y: 170, down: 6, in: 'candle-bay' },
  { name: '29-coast-dawn', at: [-3300, 900], from: 240, off: 1300, y: 160, down: 5, in: 'long-swell' },
  { name: '30-mist', at: [-3180, 4350], from: 200, off: 2300, y: 330, down: 3, in: 'small-light' },
  { name: '31-storm', at: [-1000, 1500], from: 225, off: 3200, y: 260, down: 2, in: 'storm' },
  { name: '32-dusk', at: [-500, 500], from: 250, off: 4300, y: 620, down: 6, in: 'dusk' },
  { name: '33-low-noon', at: [-2600, -800], from: 200, off: 700, over: 32, down: 4, in: 'noon' },
  { name: '34-low-rock', at: [-1092, -1680], from: 255, off: 800, y: 700, down: 5, in: 'dawn' },
  { name: '24-ridge-dusk', at: [-756, -1932], from: 330, off: 1500, y: 1380, down: 3, in: 'icebreaker' },
  { name: '25-ridge-noon', at: [-588, -504], from: 150, off: 1700, y: 1250, down: 2, in: 'the-cornice' },
  { name: '26-bay-dusk', at: [-2190, 2890], from: 320, off: 420, y: 80, down: 9, in: 'icebreaker' },
  // act 1's land, low down (round 38; `world`: the world's own metres)
  { name: 'h01-harrow-fields', world: [34750, 29900], from: 140, off: 900, over: 90, down: 6, in: 'noon' },
  { name: 'h02-harrow-hill', world: [35600, 28700], from: 200, off: 1300, over: 80, down: 3, in: 'noon' },
  { name: 'h03-harrow-heath', world: [37600, 28200], from: 90, off: 1500, over: 60, down: 5, in: 'noon' },
  { name: 'h04-harrow-crag', world: [36200, 28400], from: 270, off: 1700, over: 250, down: 4, in: 'noon' },
  { name: 'h05-harrow-coast', world: [33400, 27200], from: 285, off: 1500, y: 110, down: 4, in: 'noon' },
  { name: 'h06-harrow-600', world: [36200, 29600], from: 170, off: 2600, y: 600, down: 12, in: 'noon' },
  { name: 'h07-harrow-dusk', world: [35600, 28700], from: 200, off: 1700, over: 120, down: 3, in: 'dusk' },
  { name: 'h08-harrow-night', world: [34750, 29900], from: 140, off: 1300, over: 160, down: 6, in: 'night' },
  { name: 'h09-stonewake-low', world: [25000, 12700], from: 120, off: 1300, over: 70, down: 4, in: 'noon' },
  { name: 'h10-stonewake-cliff', world: [25350, 12750], from: 20, off: 2700, y: 130, down: 1, in: 'noon' },
  { name: 'h11-stonewake-dawn', world: [25000, 12700], from: 220, off: 1500, over: 150, down: 5, in: 'dawn' },
  { name: 'h12-cleftmoor-top', world: [51500, 46000], from: 200, off: 1500, over: 90, down: 5, in: 'noon' },
  { name: 'h13-cleftmoor-wall', world: [51500, 46000], from: 250, off: 5200, y: 220, down: 1, in: 'noon' },
  { name: 'h14-lantern', world: [20700, 31300], from: 60, off: 1500, y: 130, down: 7, in: 'noon' },
  { name: 'h15-kiln-dusk', world: [19000, 47800], from: 40, off: 1900, y: 150, down: 2, in: 'dusk' },
  { name: 'h16-kiln-top', world: [19000, 47800], from: 160, off: 700, over: 60, down: 6, in: 'noon' },
  { name: '35-bay-side', at: [-2190, 2890], from: 60, off: 400, y: 75, down: 8, in: 'the-cornice' },
  { name: '36-bay-over', at: [-2190, 2890], from: 330, off: 520, y: 300, down: 24, in: 'the-cornice' },
  { name: '37-bay-west', at: [-2190, 2890], from: 285, off: 300, y: 60, down: 7, in: 'the-cornice' },
  { name: '38-watch-near', at: [857, 353], from: 285, off: 330, y: 125, down: 9, in: 'the-cornice' },
  { name: '39-watch-dawn', at: [857, 353], from: 150, off: 380, y: 150, down: 11, in: 'dawn' },
  { name: '40-thole-low', at: [-3215, -1770], from: 250, off: 230, over: 45, down: 9, in: 'the-cornice' },
  { name: 'h17-harrow-shore', world: [35200, 31400], from: 200, off: 900, y: 80, down: 4, in: 'noon' },
  { name: 'h18-stonewake-shore', world: [23900, 13500], from: 250, off: 1300, y: 90, down: 4, in: 'noon' },
  { name: 'h19-harrow-east', world: [38900, 29500], from: 100, off: 1700, y: 150, down: 3, in: 'dawn' },
  { name: 'h20-cleft-in', world: [51500, 46000], from: 20, off: 1900, over: 130, down: 6, in: 'dusk' },
  { name: 'h21-harrow-moor', world: [36900, 26600], from: 320, off: 1500, over: 70, down: 5, in: 'overcast' },
  { name: '41-berg-near', at: [-3720, 4080], from: 250, off: 330, y: 45, down: 1, in: 'the-cornice' },
  { name: '42-front-near', at: [2400, -1300], from: 214, off: 420, y: 70, down: 1, in: 'the-cornice' },
  { name: 'h22-cliff-near', world: [25350, 10900], from: 10, off: 900, y: 110, down: 0, in: 'noon' },
  { name: 'h23-field-low', world: [34149, 30200], from: 100, off: 2600, y: 45, down: 3, in: 'noon' },
  { name: 'h24-gorge-in', world: [51700, 46900], from: 180, off: 1500, y: 140, down: 1, in: 'noon' },
  { name: 'h25-atoll-low', world: [19600, 31000], from: 40, off: 420, y: 55, down: 7, in: 'noon' },
  { name: 'h26-stonewake-top', world: [25700, 12600], from: 320, off: 700, over: 55, down: 6, in: 'dawn' },
  { name: 'h27-harrow-gully', world: [37300, 29300], from: 140, off: 1200, over: 110, down: 4, in: 'dusk' },
  { name: 'h28-fields-low', world: [34600, 29700], from: 100, off: 520, over: 45, down: 6, in: 'noon' },
  { name: 'h29-farms-low', world: [24000, 13250], from: 40, off: 520, over: 45, down: 6, in: 'noon' },
  { name: 'h30-moor-low', world: [37000, 27200], from: 250, off: 500, over: 45, down: 5, in: 'noon' },
  { name: 'h31-quay-low', world: [34149, 30523], from: 205, off: 430, y: 60, down: 5, in: 'noon' },
  { name: 'h32-hamlet-low', world: [35540, 31460], from: 150, off: 420, y: 55, down: 5, in: 'dawn' },
  { name: 'h33-kiln-low', world: [19300, 47500], from: 60, off: 520, over: 45, down: 5, in: 'noon' },
  { name: '43-bay-night-near', at: [-2150, 2960], from: 335, off: 300, y: 60, down: 10, in: 'candle-bay' },
  { name: '44-bay-night-side', at: [-2190, 2890], from: 60, off: 330, y: 70, down: 9, in: 'candle-bay' },
  { name: '45-thole-dusk', at: [-3215, -1770], from: 250, off: 260, over: 55, down: 10, in: 'icebreaker' },
  { name: '46-watch-close', at: [857, 353], from: 200, off: 260, y: 120, down: 12, in: 'evensong' },
  // the towns of act 1 from low over the roofs, by day and by night (round 39)
  { name: 'q01-quay-noon', world: [34149, 30523], from: 214, off: 520, y: 110, down: 9, in: 'noon' },
  { name: 'q02-quay-roofs', world: [34230, 30400], from: 160, off: 300, y: 80, down: 11, in: 'noon' },
  { name: 'q03-quay-side', world: [34149, 30523], from: 290, off: 420, y: 70, down: 8, in: 'noon' },
  { name: 'q04-quay-dusk', world: [34149, 30523], from: 230, off: 420, y: 90, down: 9, in: 'dusk' },
  { name: 'q05-quay-night', world: [34149, 30523], from: 214, off: 480, y: 100, down: 9, in: 'night' },
  { name: 'q06-roofs-night', world: [34230, 30400], from: 150, off: 330, y: 110, down: 13, in: 'night' },
  { name: 'q07-stone-noon', world: [23411, 12886], from: 236, off: 480, y: 100, down: 9, in: 'noon' },
  { name: 'q08-stone-roofs', world: [23500, 12830], from: 170, off: 330, y: 90, down: 10, in: 'noon' },
  { name: 'q09-stone-night', world: [23411, 12886], from: 250, off: 450, y: 90, down: 9, in: 'night' },
  { name: 'q10-stone-dawn', world: [23411, 12886], from: 210, off: 700, y: 180, down: 12, in: 'dawn' },
  { name: 'q11-cleft-landing', world: [50420, 49050], from: 200, off: 330, y: 70, down: 9, in: 'noon' },
  { name: 'q12-lower-stone', world: [24245, 13405], from: 150, off: 330, y: 70, down: 9, in: 'noon' },
  { name: 'q13-huts', world: [21815, 31320], from: 130, off: 300, y: 60, down: 9, in: 'noon' },
  { name: 'q14-field-day', world: [37000, 32100], from: 200, off: 900, y: 120, down: 7, in: 'noon' },
  { name: 'q15-field-night', world: [37000, 32100], from: 200, off: 900, y: 140, down: 8, in: 'night' },
  { name: 'q16-quay-high', world: [34230, 30400], from: 190, off: 900, y: 420, down: 24, in: 'noon' },
  { name: 'q17-quay-storm', world: [34149, 30523], from: 214, off: 520, y: 110, down: 9, in: 'storm' },
  // (the airfield as one comes in from the sea, or `back`: from the hill)
  { name: 'r1-in-noon', field: 1, off: 1250, y: 95, down: 5, in: 'noon' },
  { name: 'r2-in-dusk', field: 1, off: 1250, y: 95, down: 5, in: 'dusk' },
  { name: 'r3-in-night', field: 1, off: 1250, y: 95, down: 5, in: 'night' },
  { name: 'r4-side-night', field: 1, turn: 70, off: 560, y: 110, down: 9, in: 'night' },
  { name: 'r5-side-noon', field: 1, turn: 70, off: 560, y: 110, down: 9, in: 'noon' },
  { name: 'r6-in-storm', field: 1, off: 1250, y: 95, down: 5, in: 'storm' },
  { name: '18-glacier', at: [1400, -2600], from: 120, off: 1500, over: 160, down: 7, in: 'dawn' },
];
if (process.argv[1]?.endsWith('northeye.chrome.mjs')) {
  const [out, pick] = process.argv.slice(2), root = path.resolve(import.meta.dirname, '..'), jobs = LOOKS.filter(j => !pick || pick.split(',').some(n => j.name.includes(n))), mime = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg' }; fs.mkdirSync(out, { recursive: true });
  const s = http.createServer((q, r) => fs.readFile(path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(new URL(q.url, 'http://x').pathname)] ?? 'application/octet-stream' }); r.end(d); })); await new Promise(r => s.listen(0, r));
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: true, protocolTimeout: 120000, args: ['--no-sandbox', '--mute-audio', '--disable-dev-shm-usage'] }), files = [];
  const [W, H] = (process.env.SIZE ?? '844x390').split('x').map(Number);      // (SIZE=390x844: upright; CAM=cockpit: from his seat; Q=smooth, RUNG=6: what a phone that has to save draws)
  try {
    const p = await b.newPage(); await p.setViewport({ width: W, height: H, deviceScaleFactor: 2 }); p.on('pageerror', e => console.log('ERROR', String(e).slice(0, 300))); p.on('console', m => { const t = m.text(); if (m.type() === 'error' && !/404|GPU stall/.test(t)) console.log('SAID', t.slice(0, 900)); });
    await p.goto(`http://localhost:${s.address().port}/index.html?nosw=1&still=1&gov=0&q=${process.env.Q ?? 'best'}&rough=5`, { waitUntil: 'load' }); await p.waitForFunction('window.__ready === true', { timeout: 90000, polling: 300 });
    for (const j0 of jobs) for (const sky of (process.env.SKY ?? j0.in).split(',')) {      // (SKY=mist,front in front: the same looks under those skies)
      const j = { ...j0, in: sky, name: process.env.SKY ? `${j0.name}-${sky}` : j0.name };
      const said = await p.evaluate(async (j, w, h, cam, rung) => {
        const F = window.__flight, G = F.game, S = G.scenery, { ACT_TWO } = await import('./src/mission-act2.js'), m = ACT_TWO.find(m => m.id === j.in), rest = ms => new Promise(r => setTimeout(r, ms));
        S.light(m ?? null); S.setSky(m?.sky ?? j.in, true, true); if (j.world) for (const i of S.islands) if (Math.hypot(i.x - j.world[0], i.z - j.world[1]) < i.radius * 1.5) S.pictures?.want?.(i.name); await rest(j.world || j.field ? 900 : 300); if ((j.world || j.field) && !window.__beenHome) { window.__beenHome = true; await rest(3000); } if (!j.world && !j.field && !window.__beenNorth) { window.__beenNorth = true; F.still({ w: 844, h: 390, pos: [57000, 900, 13000], hdg: 45, pitch: -5, cam: 'chase', frames: 3, t: 20 }); await rest(3500); }      // (its picture of the slopes comes when somebody is near: the first look had none)
        if (j.field) { const B = S.base; j.world = [B.x, B.z]; j.from = Math.atan2(-Math.cos(B.heading), Math.sin(B.heading)) * 180 / Math.PI + (j.turn ?? 0); }
        const X0 = j.world?.[0] ?? 60480 + j.at[0], Z0 = j.world?.[1] ?? 9980 + j.at[1], a = j.from * Math.PI / 180, X = X0 + Math.sin(a) * j.off, Z = Z0 - Math.cos(a) * j.off, g = Math.max(0, S.heightAt(X, Z)), y = j.y ?? g + j.over, to = Math.atan2(-(X0 - X), -(Z0 - Z)) * 180 / Math.PI, o = { w, h, pos: [X, Math.max(y, g + 25), Z], hdg: to, pitch: -j.down, cam, frames: 10, t: 20, ...(rung ? { rung: +rung } : {}) };
        F.still({ ...o, frames: 3 }); await rest(1000); for (let k = 0; k < 4; k++) { F.still(o); await rest(200); } const I = (G.renderer ?? window.__game?.renderer)?.info; let c = '', n = ''; if (I) { I.autoReset = false; I.reset(); F.still({ ...o, frames: 1 }); c = I.render.calls + ' draws'; n = I.render.triangles + ' triangles'; I.autoReset = true; } return [S.sky, Math.round(g), Math.round(y), c, n];
      }, j, W, H, process.env.CAM ?? 'chase', process.env.RUNG ?? '');
      const f = `${out}/${j.name}.jpg`; await p.screenshot({ path: f, type: 'jpeg', quality: 92 }); files.push(f); console.log(j.name, said.join(' '));
    }
  } catch (e) { console.log('FAILED', String(e).slice(0, 400)); } await b.close(); s.close();
  if (files.length) spawnSync('montage', ['-label', '%t', ...files, '-tile', `${Math.min(files.length, 3)}x`, '-geometry', '844x390+2+2', '-quality', '88', `${out}/sheet.jpg`]);
}
