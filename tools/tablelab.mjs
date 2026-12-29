// The hologram table's pictures with no browser and no queue: the real src/briefing-table.js, drawn by the real three.js on this machine's software graphics
// (tools/glrecord.mjs), graded as the game grades it (tools/gradelab.py), with the page's words painted over it where the page has them (Inter for the game's own letters).
// usage: node tools/tablelab.mjs shots/x.png '[{"id":"cold-morning","t":14},{"id":"harrow-watch","end":1}]' [w] [h] [cols]
//   rough: 1 a country's shape not worked out ahead (the bare glass meanwhile)
//   SCALE=2 before it: as sharp as a phone's screen (the words are left out then)
//   eye: [x, z, how far off, yaw, pitch, y] puts the eye there itself; pick: an objective chosen then, and `after` seconds more; review: 1 a flight made up, told again (free: 1 as free flight's last page has it) (src/briefing-review.js), `flown: 1` a real one (tools/tableflights.mjs first); t: seconds after it opens; end: 1 all of it up at once, then `t` more; yaw, pitch, zoom: the hand; bare: 1 without the page's words; jet: his aircraft
import * as THREE from 'three'; import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
import { record, drawnCanvas } from './glrecord.mjs'; import { standScenery, standPage, page, missions, landOf, wordsOf, stepsOf } from './tableworld.mjs';
const [, , outFile, text = '[{}]', W = '844', H = '390', COLS = '2'] = process.argv, views = JSON.parse(text), S = +(process.env.SCALE ?? 1), w = +W * S, h = +H * S, dir = path.resolve('shots/tablelab'); fs.mkdirSync(dir, { recursive: true });
standPage(drawnCanvas); globalThis.innerWidth = +W; globalThis.innerHeight = +H; try { globalThis.navigator ??= {}; } catch { /* has one */ }
const R = record(dir), renderer = new THREE.WebGLRenderer({ canvas: R.canvas, context: R.gl }); renderer.debug.checkShaderErrors = false; renderer.toneMapping = THREE.NoToneMapping;
{ const { readBy } = await import('../src/briefing-figures.js'), zlib = await import('node:zlib'); readBy(f => new Uint8Array(zlib.inflateRawSync(fs.readFileSync(path.resolve(import.meta.dirname, '..', f))))); }
const { game } = await import('../src/game.js'), { installTable } = await import('../src/briefing-table.js');
game.scenery = standScenery(); game.progress = { selected: { jet: 'sf26' } }; game.started = false; game.store = { get: (k, d) => d, set() {} };
const hdr = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: true }), post = { look(g) { post.grade = g; }, final: { u: { uSunGlare: { value: new THREE.Vector4() }, uHeat: { value: new THREE.Vector4() }, uStrain: { value: 0 } } }, render() {} };
const world = { width: w, height: h, hdr }; let briefed = null; game.missions = { get briefed() { return briefed; } };
{ const rect = (l, t, r, b) => () => ({ left: l, top: t, right: r, bottom: b, width: r - l, height: b - t }), w_ = +W, h_ = +H, up = h_ > w_, q = up ? [16, 303, w_ - 16, 672, 350, 645] : [w_ * 0.492, 14, w_ - 16, h_ - 70, 58, h_ - 88], e = id => document.getElementById(id);      // (the debrief's side as the page lays it out)
  try { e('db-path').parentElement = { getBoundingClientRect: rect(...q) }; e('db-tabs').getBoundingClientRect = rect(q[2] - 170, q[1], q[2], q[4]); e('db-flown').getBoundingClientRect = rect(q[0], q[5], q[2], q[5] + 16); } catch { /* as it was */ } }
const Sky = await import('../src/briefing-sky.js'), Dive = await import('../src/briefing-dive.js'), { Atmosphere } = await import('../src/atmosphere.js'), { SKIES, duskFrom } = await import('../src/sky.js'); let atmo = null;
const firstSky = n => { atmo ??= new Atmosphere({ sunElevationDeg: 1.4, sunAzimuthDeg: 20, mieScale: 1.6, msStrength: 1.5 }); atmo.use(n, n === 'dusk' ? duskFrom(atmo) : SKIES[n]); return Sky.skyOf(atmo, n); };
const table = installTable({ renderer, world, post }), done = [];
// (the room's two pictures: no browser here to open them, so python does. ROOM=0: without)
if (process.env.ROOM !== '0') try { const pic = f => { const r = spawnSync('python3', ['-c', "import sys;from PIL import Image;i=Image.open(sys.argv[1]).convert('RGBA').transpose(Image.FLIP_TOP_BOTTOM);sys.stdout.buffer.write(i.size[0].to_bytes(4,'little')+i.size[1].to_bytes(4,'little')+i.tobytes())", path.resolve(import.meta.dirname, '../art', f)], { maxBuffer: 1 << 26 }).stdout, t = new THREE.DataTexture(new Uint8Array(r.subarray(8)), r.readUInt32LE(0), r.readUInt32LE(4)); t.wrapS = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; }, B = table.bay; B.load = async () => {}; B.pics = ['brief-room.webp', 'brief-room-2.webp'].map(pic); B.send = null; B.s.uRoom.value = B.pics[0]; B.s.uRoom2.value = B.pics[1]; B.s.uRoomK.value = 2.1; } catch (e) { console.log('no room:', String(e).slice(0, 200)); }
for (const [i, v] of views.entries()) {
  if (v.again) { table.scene.traverse(o => { if (o.isMesh || o.isPoints) { o.layers.enableAll(); if (v.drop?.includes(o.renderOrder)) o.layers.disableAll(); } }); const T0 = table.scene; void T0; renderer.info.reset(); table.draw(0); const own = String(i).padStart(2, '0'); renderer.setRenderTarget(hdr); R.save(path.join(dir, own), w, h); done.push({ ...done.at(-1), own, name: `again, without ${v.drop}` }); continue; }      // (again: 1: the same moment once more, without what `drop` names)
  briefed = null; table.landed(); table.ready(); for (let k = 0; k < 30; k++) { if (!table.ready()) break; table.step(0.05); } const m = missions.find(m => m.id === (v.id ?? 'cold-morning')); if (!m) { console.log('no mission', v.id); continue; } if (!v.rough) landOf(m); briefed = m; if (v.jet) game.progress.selected.jet = v.jet;
  page.els.get('br-plan').children.length = 0; page.els.get('br-plan').append(...stepsOf(m).map(t => { const e = document.createElement('li'); e.textContent = t; return e; }));
  if (v.review) {      // a flight made up: in from the mission's side, round about over the goal, some things falling on the way
    briefed = null; table.ready(); const L = table.log, g = (landOf(m) ?? game.scenery).islands.find(i => i.name === m.goal?.island) ?? { x: 25000, z: 32000 }; L.clear(m.id); let a = 2.4, x = g.x - 11000, z = g.z + 10000, y = 2500; const deb = document.getElementById('mission-debrief'); if (deb) { deb.hidden = false; deb.offsetParent = deb; }
    for (let k = 0; k < 520; k++) { const to = Math.atan2(g.z - z, g.x - x) + (Math.hypot(g.x - x, g.z - z) < 5200 ? 1.9 : 0.15 * Math.sin(k * 0.13)); a += Math.atan2(Math.sin(to - a), Math.cos(to - a)) * 0.12; x += Math.cos(a) * 115; z += Math.sin(a) * 115; y = Math.max(300, 1900 + 1300 * Math.sin(k * 0.05) * Math.cos(k * 0.023)); L.look(0.5, { x, y, z }); if (k % 61 === 40) L.fell({ x: x + 900 * Math.cos(a), y, z: z + 900 * Math.sin(a) }, ['fighter', 'ace', 'heavy', 'drone'][k % 4]); if (k === 250 || k === 330) L.hit({ x, y, z }); if (k === 440) L.fell({ x, y, z }, 'me', 'me'); }
    if (v.dog) { L.clear(m.id); let a = 2.4, x = g.x - 9000, z = g.z + 8000, y = 2500, w = 0; for (let k = 0; k < v.dog * 2; k++) { const d = Math.hypot(g.x - x, g.z - z), to = Math.atan2(g.z - z, g.x - x); if (k % 14 === 0) w = [0.3, -0.34, 0.1, 0.38, -0.2, 0.02, -0.4][(k * 7 / 14 + (k >> 5)) % 7 | 0]; const turn = d > 5200 ? Math.max(-0.3, Math.min(0.3, Math.atan2(Math.sin(to - a), Math.cos(to - a)))) : w; a += turn; const v_ = 130 - 90 * Math.abs(turn); x += Math.cos(a) * v_; z += Math.sin(a) * v_; y = Math.max(250, Math.min(5200, y + 90 * Math.sin(k * 0.11) + 60 * Math.sin(k * 0.047))); L.look(0.5, { x, y, z }); if (k % 60 === 50) L.fell({ x: x + 1200 * Math.cos(a), y: y + 100, z: z + 1200 * Math.sin(a) }, ['fighter', 'ace', 'fighter', 'drone', 'drone'][(k / 60 | 0) % 5], 'foe', k === 170 ? 3400 : 1900); if (k % 230 === 170) L.hit({ x, y, z }); } }
    if (v.flown) { const F = JSON.parse(fs.readFileSync('shots/flights.json', 'utf8'))[m.id]; L.clear(m.id); L.P.set(F.P); Object.assign(L, { n: F.n, time: F.time, step: F.step }); L.falls.push(...F.falls); if (F.O) { L.two = true; L.O.set(F.O.map(v => v ?? NaN)); } }      // (a real one, from tools/tableflights.mjs)
    { const af = document.getElementById('after'); af.hidden = !v.free; if (v.free) { L.id = 'free flight'; L.waves.length = 0; for (let i = 0; i < 6; i++) { const k = Math.min(L.n - 1, 24 + Math.floor(i * L.n / 6.2)); L.time = k * L.step; L.wave(i + 1, { x: L.P[k * 3], y: L.P[k * 3 + 1], z: L.P[k * 3 + 2] }); } L.time = L.n * L.step; const r = (l, t, R, b) => () => ({ left: l, top: t, right: R, bottom: b, width: R - l, height: b - t }); document.getElementById('af-path').getBoundingClientRect = +W > +H ? r(W * 0.492, 14, W - 16, H - 66) : r(16, H * 0.42, W - 16, H * 0.68); document.getElementById('af-flown').getBoundingClientRect = +W > +H ? r(W * 0.6, H - 86, W - 16, H - 66) : r(60, H * 0.66, W - 16, H * 0.68); } }      // (free: free flight's last page)
    if (v.best) { const { pack } = await import('../src/briefing-review.js'), { FlightLog } = await import('../src/briefing-review.js'), O = new FlightLog(); O.clear(m.id); for (let k = 0; k < L.n; k++) if (k % 9) O.look(0.5, { x: L.P[k * 3] + 700 * Math.sin(k * 0.031), y: L.P[k * 3 + 1] * 0.9 + 100, z: L.P[k * 3 + 2] + 800 * Math.sin(k * 0.023) }); const o = { ...pack(O), s: 1 }; console.log('his best is', JSON.stringify(o).length, 'letters'); game.store.get = (k, d) => (k === 'ways' ? JSON.stringify({ [m.id]: o }) : d); game.emitEnd?.(); const { emit } = await import('../src/game.js'); emit('mission:end', { id: m.id, won: false, score: 0 }); }
    table.review(L, { x: g.x, z: g.z });
  } else if (!table.ready()) { console.log(v.id, 'would not open'); continue; }
  if (v.way) { const { pack, FlightLog } = await import('../src/briefing-review.js'), O = new FlightLog(), g = (landOf(m) ?? game.scenery).islands.find(i => i.name === m.goal?.island) ?? { x: 25000, z: 32000 }; O.clear(m.id); let a = 2.4, x = g.x - 5000, z = g.z + 5000; for (let k = 0; k < 300; k++) { const to = Math.atan2(g.z - z, g.x - x) + (Math.hypot(g.x - x, g.z - z) < 2600 ? 1.9 : 0.4 * Math.sin(k * 0.2)); a += Math.atan2(Math.sin(to - a), Math.cos(to - a)) * 0.16; x += Math.cos(a) * 105; z += Math.sin(a) * 105; O.look(0.5, { x, y: 900 + 500 * Math.sin(k * 0.07), z }); } const o = { ...pack(O), s: 1 }; game.store.get = (k, d) => (k === 'ways' ? JSON.stringify({ [m.id]: o }) : d); }
  let t = v.t ?? 14; const dt = 1 / 30, go = s => { for (let k = 0; k < s / dt; k++) { table.measure(); table.step(dt); if (k % 3 === 0) { table.aim?.(); table.label?.(dt * 3); } } };
  if (v.end) { go(1); table.finish(); } go(t); if (v.pick != null) { table.choose(v.pick); go(v.after ?? 3); } if (v.eye) { const [x, z, d, yaw, pitch] = v.eye; table.eye.at.set(x, v.eye[5] ?? 0, z); Object.assign(table.eye, { d, yaw, pitch }); } Object.assign(table.hand, { yaw: v.yaw ?? 0, pitch: v.pitch ?? 0, zoom: v.zoom ?? 0 });
  if (v.hall) { briefed = null; for (let k = 0; k < 40 && table.ready(); k++) table.step(0.05); }      // (it was put away for choosing the aircraft)
  if (v.fall != null) { const plain = new Float32Array(Dive.W * Dive.H * 4), S = firstSky(m.sky ?? 'dusk'), h = Sky.headingOf(m, S.sun), e = Dive.looks(h, -4.5 * Math.PI / 180, W / H); if (!table.plunge(m, 0.9, { sky: S, heading: h })) console.log('no fall'); v.sky = [...Sky.paintSky(S, e, Dive.W, Dive.H, new Uint8ClampedArray(Dive.W * Dive.H * 4), 0, Dive.H, plain, table.grade)]; table.around(plain); v.veil = Dive.veil(v.fall); v.rim = (0.5 + Math.tan(-4.5 * Math.PI / 180) / e.th / 2); v.size = [Dive.W, Dive.H]; if (v.fall >= 1) console.log('the light over the start of', m.id); for (let k = 0; k < v.fall * 0.9; k += 1 / 60) { table.step(1 / 60); table.aim(); table.label(1 / 60); } }      // (the launch: so much of its fall, 0 to 1)
  if (v.drop) table.scene.traverse(o => { if (o.isMesh && v.drop.includes(o.renderOrder)) o.layers.disableAll(); });      // (drop: [renderOrder, ...] leaves those drawings out: which of them has a point that is no number?)
  renderer.info.reset(); table.draw(1e-4); const c = renderer.info.render; renderer.setRenderTarget(hdr); const own = String(i).padStart(2, '0'); R.save(path.join(dir, own), w, h);
  if (v.debug) console.log(m.id, t, JSON.stringify(table.names.map(n => [n.el.textContent, +n.k.toFixed(2), n.ok, n.gone, n.m.k, n.on.map(p => p.map(Math.round)), n.least])), JSON.stringify(table.free), 'eye', JSON.stringify(table.eye), 'want', JSON.stringify(table.want));
  const tags = page.els.get('holo-tags').children.filter(e => +e.style.opacity > 0.02).map(e => { const p = /translate\(([-\d.]+)px, ?([-\d.]+)px\)/.exec(e.style.transform) ?? [0, 0, 0]; return { t: e.textContent, x: +p[1], y: +p[2], w: e.offsetWidth, o: +e.style.opacity, c: e.className }; });
  done.push({ own, name: `${m.id} ${v.end ? 'end+' : ''}${t}  ${c.calls} draws ${Math.round(c.triangles / 1000)}k`, tags, title: m.name, steps: page.els.get('br-plan').children.filter(e => !e.classList.contains('wait')).map(e => e.textContent), cap: page.els.get('br-cap').textContent, bare: !!v.bare || S > 1 || v.fall != null, sky: v.sky, veil: v.veil, rim: v.rim, size: v.size, rev: !!v.review, S });
}
const n0 = Date.now(); R.play(); const g = post.grade;
fs.writeFileSync(path.join(dir, 'views.json'), JSON.stringify({ done, G: { exposure: g.exposure, bloom: g.bloom, power: g.power, sat: g.sat, grain: g.grain, corner: g.corner, black: g.black, shade: g.shade, light: g.light, lo: g.from[0], hi: g.from[1], sharp: g.sharp, s: g.s } }));
fs.writeFileSync(path.join(dir, 'sheet.py'), `
import sys, json, textwrap; sys.dont_write_bytecode = True; sys.path.insert(0, ${JSON.stringify(path.resolve('tools'))})
import gradelab as g, numpy as np
from PIL import Image, ImageDraw, ImageFont
J = json.load(open(${JSON.stringify(path.join(dir, 'views.json'))})); cols = int(sys.argv[1]); rows = []
F = lambda n, s: ImageFont.truetype(f'/usr/share/fonts/opentype/inter/{n}.otf', s)
B, S, T = F('Inter-SemiBold', 11), F('Inter-Regular', 13), F('InterDisplay-Medium', 34)
COL = {'foe': ((255,179,166),(255,92,77)), 'friend': ((191,227,255),(89,180,255)), 'me': ((201,243,255),(95,214,255)), 'goal': ((255,217,163),(255,176,80))}
for v in J['done']:
    raw = g.load(${JSON.stringify(dir)}, v['own'])[..., :3]; ill = np.argwhere(~np.isfinite(raw).all(-1))
    if len(ill): print(v['name'], 'holds', len(ill), 'points that are no numbers (black blocks through the glow), first at', ill[0][1], ill[0][0])
    im = Image.fromarray(g.render(g.load(${JSON.stringify(dir)}, v['own']), J['G'])).convert('RGBA'); W, H = im.size; wide = W > H
    if v.get('sky'):
        w0, h0 = v['size']; p = Image.fromarray(np.array(v['sky'], np.uint8).reshape(h0, w0, 4)[:, :, :3]).resize((W, H), Image.BILINEAR); im = Image.composite(p.convert('RGBA'), im, Image.new('L', (W, H), int(255 * v['veil'][1])))
    if not v['bare']:
        a = np.zeros((H, W), np.float32); X, Y = np.meshgrid(np.arange(W) / W, np.arange(H) / H)
        if v['rev'] and wide: a = 1 - (1 - np.interp(X, [0, .34, .52], [.9, .66, 0])) * (1 - np.interp(Y, [.7, 1], [0, .8]))
        elif v['rev']: a = np.interp(Y, [0, .42, .56, .78, 1], [.9, .6, 0, 0, .86])
        elif wide: a = 1 - (1 - np.interp(X, [0, .26, .42], [.94, .80, 0])) * (1 - np.interp(Y, [.66, 1], [0, .78]))
        else: a = np.interp(Y, [0, .2, .46, .6], [.66, 0, 0, .86])
        im = Image.composite(Image.new('RGBA', im.size, (5, 8, 12, 255)), im, Image.fromarray((a * 255).astype(np.uint8)))
    over = Image.new('RGBA', im.size); d = ImageDraw.Draw(over)
    if v['S'] > 1: B = F('Inter-SemiBold', int(11 * v['S'])); S = F('Inter-Regular', int(13 * v['S']))
    for t in v['tags']:
        for k in ('x', 'y', 'w'): t[k] *= v['S']
        c, e = COL.get(t['c'].split(' ')[0], ((234,247,250),(159,219,230))); o = int(255 * t['o']); x, y = t['x'], t['y']
        if 'word' in t['c'].split(' '): d.text((x + 4, y), t['t'], font=S, fill=(*c, o))
        else: d.text((x + 5, y + 2), t['t'], font=B, fill=(0,0,0,o)); d.text((x + 4, y + 1), t['t'], font=B, fill=(*c, o))
    if v['rev']: d.text((16, 26), 'MISSION ACCOMPLISHED', font=T, fill=(246,236,218,255)); d.rectangle((16, 80, 108, 172), outline=(255,190,100,255), width=3); d.rectangle((W - 178, H - 61, W - 17, H - 17), outline=(255,190,100,255), width=2)
    elif not v['bare']:
        d.text((16, 26 if wide else 14), v['title'].upper(), font=T, fill=(246,236,218,255))
        if wide:
            y = 136 * H / 390
            for i, s in enumerate(v['steps']):
                for k, l in enumerate(textwrap.wrap(s, int(W * .036))): d.text((38, y), l, font=S, fill=(246,236,218,255)); y += 17
                y += 4
        y = H - 118 if wide else H * .55
        for l in textwrap.wrap('SUNDIAL  ' + v['cap'], int((W - 130) / 6.6)): d.text((16, y), l, font=S, fill=(246,236,218,255)); y += 19
        if wide: d.rectangle((W - 178, H - 61, W - 17, H - 17), outline=(255,190,100,255), width=2); d.rectangle((16, H - 61, 98, H - 17), outline=(120,120,120,255))
    d.text((W - 260, 2), v['name'], font=F('Inter-Regular', 10), fill=(255,255,0,160))
    rows.append(np.asarray(Image.alpha_composite(im, over).convert('RGB')))
while len(rows) % cols: rows.append(np.zeros_like(rows[0]))
Image.fromarray(np.vstack([np.hstack(rows[i:i + cols]) for i in range(0, len(rows), cols)])).save(sys.argv[2])
`);
const r = spawnSync('python3', [path.join(dir, 'sheet.py'), COLS, outFile], { encoding: 'utf8' }); if (r.status) console.log(r.stderr.slice(-1500)); else console.log(r.stdout.trim() ? r.stdout.trim() + '\n' : '', outFile, `drawn in ${((Date.now() - n0) / 1000).toFixed(1)} s;`, done.map(d => d.name).join(' | '));
process.exit(r.status ?? 0);
