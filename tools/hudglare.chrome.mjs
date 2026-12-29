// The display against white: mist, snow, cloud, the sun, and night to compare with, in the real page (staged stills, no flying).
//   flock -w 300 /tmp/chrome.lock node tools/hudglare.chrome.mjs [scene,scene]     -> shots/glare-<scene>.png, shots/glare-sheet.jpg
// Prints for each what src/glare.js made of it (its four places and the step) beside how bright the finished picture really is there.
import puppeteer from 'puppeteer-core';
import http from 'http'; import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process';
const root = path.resolve(import.meta.dirname, '..'), mime = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
const behind = [{ kind: 'fighter', at: [-1150, 560, 2300] }, { kind: 'fighter', at: [-1500, 470, 2600] }, { kind: 'fighter', at: [150, 60, 1500], choose: 1 }];
const SCENES = {
  mist: { w: 844, h: 390, o: { sky: 'mist', pos: [25600, 137, 38400], hdg: 33, damage: 0 }, toast: ['Winged missile away', 'bad'], foes: behind, guns: true },
  snow: { w: 844, h: 390, north: true, o: { sky: 'overcast', pitch: -8 }, toast: ['Destroyed', 'good'], foes: behind },
  sun: { w: 844, h: 390, o: { sky: 'noon', pos: [25600, 1900, 38400], hdg: -65, pitch: 14 }, toast: ['Two of the four are down', 'info'], foes: behind, marks: true },
  night: { w: 844, h: 390, o: { sky: 'night', pos: [25600, 900, 38400], hdg: -20 }, toast: ['Destroyed', 'good'], foes: behind },
  seat: { w: 844, h: 390, o: { sky: 'mist', pos: [25600, 150, 38400], hdg: 33, cam: 'cockpit' }, foes: behind, guns: true },
  tall: { w: 390, h: 844, north: true, o: { sky: 'noon', pitch: -4 }, toast: ['Destroyed', 'good'], foes: behind },
};
const want = (process.argv[2] || Object.keys(SCENES).join()).split(','), t0 = Date.now();
fs.mkdirSync(path.join(root, 'shots'), { recursive: true });
const server = http.createServer((q, r) => fs.readFile(path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(q.url.split('?')[0])] ?? 'application/octet-stream' }); r.end(d); }));
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
page.on('pageerror', e => console.log('[pageerror]', String(e).slice(0, 300)));
await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 1 });
await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&still=1&q=low`, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForFunction('window.__ready === true', { timeout: 100000 });
await page.addStyleTag({ content: '#toast{animation:none!important}#toast.show{opacity:1!important;visibility:visible!important}.hud,.tools,.pads,.steer{transition:none!important}' });
console.log('ready', Date.now() - t0, 'ms');
const files = [];
for (const name of want) {
  const S = SCENES[name];
  await page.setViewport({ width: S.w, height: S.h, deviceScaleFactor: 1 });
  const out = await page.evaluate(async S => {
    const F = window.__flight, { combat, flight, game, rig, camera } = F, hud = game.hud, $ = id => document.getElementById(id), { emit } = await import('/src/game.js'), { SPOTS } = await import('/src/glare.js');
    const o = { ui: true, w: S.w, h: S.h, speed: 262, aoa: 1.4, g: 1.4, goal: true, q: 'low', pitch: 1, ...S.o };
    if (S.north) { const n = game.scenery.north, a = n.mouth, b = n.head, d = Math.hypot(b.x - a.x, b.z - a.z); o.pos = [a.x + (b.x - a.x) * 0.6, 900, a.z + (b.z - a.z) * 0.6]; o.hdg = Math.atan2(-(b.x - a.x) / d, -(b.z - a.z) / d) * 180 / Math.PI; }
    game.scenery.setSky(o.sky); F.still(o); combat.reset(); combat.enabled = false;
    const V = flight.pos.constructor, local = (x, y, z) => new V(x, y, -z).applyQuaternion(flight.quat).add(flight.pos);
    for (const f of S.foes ?? []) { const [e] = combat.spawn(1, { kind: f.kind, hold: 0 }); if (!e) continue; e.pos.copy(local(...f.at)); e.fwd.copy(flight.forward); e.vel.copy(e.fwd).multiplyScalar(250); e.dist = e.pos.distanceTo(flight.pos); if (f.choose) { combat.target = e; combat.lock = 1; combat.locked = true; } }
    const g = $('objective').querySelector('.goal'); $('objective').hidden = false; g.innerHTML = '<span>Stop the missiles</span> <b>1/3</b>';
    F.sound.onSubtitle('awacs', 'Sundial', 'Winged missile\'s away. It\'s slow and low. Chase it down from behind.');
    $('toast').classList.remove('show'); if (S.toast) game.toast(...S.toast);
    if (S.marks) { const p = local(1050, 640, 3000), q = local(700, 610, 3000); hud.marks = [{ x: p.x, y: p.y, z: p.z }]; hud.base = { x: q.x, y: q.y, z: q.z }; }
    if (S.guns) for (const at of [[-900, 200, -700], [800, -100, -300]]) { combat.foeGunT = 0; combat._foeRound(local(...at), { gunSpread: 0.02, gunSpeed: 900, gunRange: 2000, gunHit: 2 }); }
    F.draw?.();
    await new Promise(r => setTimeout(r, 60));
    const seat = rig.mode === 'cockpit', T = hud.places.seen.find(p => p.sel === '#toast'); if (T?.el && S.toast) { const b = T.el.getBoundingClientRect(); T.r = [b.left, b.top, b.right, b.bottom]; }          // (its animation is off here)
    for (let i = 0; i < 60; i++) { hud.draw(combat, camera, flight, 20 + i * 0.11, seat); emit('hud', hud, camera, 20 + i * 0.11); }
    return { spots: SPOTS, bright: hud.glare.bright.map(v => +v.toFixed(2)), level: hud.glare.level, plates: hud.plates.length };
  }, S);
  const file = path.join(root, `shots/glare-${name}.png`);
  await page.screenshot({ path: file }); files.push(file);
  const real = out.spots.map(([x, y]) => { const s = 60; return (+execFileSync('convert', [file, '-crop', `${s}x${s}+${Math.round(Math.max(0, Math.min(S.w - s, x * S.w - s / 2)))}+${Math.round(Math.max(0, y * S.h - s / 2))}`, '+repage', '-colorspace', 'Gray', '-statistic', 'Median', '25x25', '-resize', '1x1!', '-format', '%[fx:mean]', 'info:'])).toFixed(2); });
  console.log(name.padEnd(6), 'step', out.level, 'thought', out.bright.join(' '), '| real', real.join(' '), '| plates', out.plates, `${Date.now() - t0} ms`);
}
execFileSync('montage', [...files, '-tile', '2x', '-geometry', '+4+4', '-background', '#222', '-quality', '88', path.join(root, 'shots/glare-sheet.jpg')]);
await browser.close(); server.close();
