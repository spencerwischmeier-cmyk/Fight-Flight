// The hologram table a mission is briefed over: the island and the sea of the mission stand on it in light, and what Sundial speaks of comes up as he says it,
// while the eye glides from one place to the next (what, where and when: src/briefing-plan.js; the ground: src/briefing-ground.js; what comes up:
// src/briefing-marks.js; where the eye and the names stand: src/briefing-frame.js).
//
// It is drawn with the game's own renderer INSTEAD of the world behind the menus (main.js calls draw() while `on`), into the world's own
// picture, so the glow is the game's (post.js) and a phone has less to draw than the title gives it, not more.
import * as THREE from 'three';
import { game, on } from './game.js';
import { planOf, linesOf, shownOf } from './briefing-plan.js';
import { missionOf } from './acts.js';
import { areaOf, worldOf } from './areas/areas.js';
import { bringing } from './areas/worn.js';
import { EXTRAS } from './mission-needle.js';
import { DUELS, SPEAKERS } from './mission-rivals.js';
import { LINES as WORDS } from './mission-lines.js';
import { gradeFor } from './grade.js';
import { SFX } from './sounds.js';
import { freeOf, fit, frame, lay, pointsOf } from './briefing-frame.js';
import { BEATS, beatAt } from './briefing-beats.js';
import { FlightLog, reviewOf, pack, unpack } from './briefing-review.js';
import { taleOf, taleWarmers } from './briefing-tale.js';
import { installDive, veil, W as SW, H as SH } from './briefing-dive.js';
import { lightGround } from './briefing-sky.js';
import { TableGround, mat, GLOW, wrap } from './briefing-ground.js';
import { BriefingRoom, twinOf } from './briefing-room.js';
import { stormOf, kindOfStorm, isSky } from './briefing-weather.js';
import { TablePace } from './briefing-pace.js';
import { COLOUR, ribbons, flightOf, domeOf, ringOf, burstOf, lampsOf, siteShape, siteLook, warmers, ease, wayOf, sitesOf, kindOf, greatOf, figuresOf, hangs, facing, spotOf_, fallKind } from './briefing-marks.js';
import { installPlay, playWarmers } from './briefing-play.js';
import { want as wantFigures, work as workFigures, figure, giveBack } from './briefing-figures.js';

// who says a line, as it stands before the words
const WHO = { ...SPEAKERS, awacs: 'Sundial', wing: 'Ember Two', drover: 'Drover One' };
const O2 = [0, 0], V = THREE.Vector3, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), OPENS = 2.3, SHUTS = 0.34;

export function installTable({ renderer, world, post, gov = null, governing = true }) {
  const pace_ = new TablePace({ get: k => game.store?.get?.(k, null) ?? null, set: (k, v) => game.store?.set?.(k, v), flight: gov, still: !governing || !!globalThis.navigator?.webdriver && !/[?&]tablegov/.test(globalThis.location?.search ?? '') });      // (the checks' browsers draw all of it; ?tablegov=1: they too are governed)
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 2, 0.05, 30), T = { value: 0 }, RES = { value: new THREE.Vector2(844, 390) };
  const grade = { ...gradeFor('studio'), exposure: 1, bloom: 0.15, black: 0.004, sat: 1.04, shade: [1, 1, 1], light: [1, 1, 1], corner: 0.72, from: [0.6, 2.4] };
  let plan = null, id = null, cues = [], marks = [], clock = 0, line = -1, at = 0, dur = 1, waited = 0, spoken = false, over = false, shut = 0, seg = null, held = 0, struck = 0;
  let lens_ = 1, lensTo = 1;      // (how much longer than the screen's own its lens is now, and is to be: a foe is looked at through a longer one)
  const hand = { yaw: 0, pitch: 0, zoom: 0, two: 0, still: 9 };
  // the eye, and where it wants to be: each number goes to its place as a heavy camera does, slowly off and slowly on
  const eye = { at: new V(), d: 3, yaw: 0, pitch: 30 }, want = { at: new V(), d: 3, yaw: 0, pitch: 30 }, pace = { x: 0, y: 0, z: 0, d: 0, yaw: 0, pitch: 0, lens: 0 }, tmp = new V(), tmp2 = new V();
  const root = new THREE.Group(); scene.add(root);
  const u = { uT: T, uRes: RES, uGrow: { value: 0 }, uPeak: { value: 400 }, uSpan: { value: 20000 }, uScan: { value: 0 }, uGoal: { value: new V(9, 9, 1) }, uRed: { value: 0 }, uRise: { value: 1 }, uFlash: { value: 0 }, uCloud: { value: 0 }, uCall: { value: new THREE.Vector4() }, uVoice: { value: 0 }, uMelt: { value: 0 }, uSun: { value: new V(-0.6, 0.5, -0.6) }, uDay: { value: new V(1, 1, 1) }, uAir: { value: new V(0.2, 0.3, 0.4) }, uWet: { value: new V(0.01, 0.04, 0.06) }, uRim: { value: new V(0.4, 0.4, 0.4) }, uSky: { value: new THREE.DataTexture(new Uint16Array(SW * SH * 4), SW, SH, THREE.RGBAFormat, THREE.HalfFloatType) }, uPix: { value: new THREE.Vector2(1, 1) }, uSkyK: { value: 0 }, uPx: { value: 0 }, uFrom: { value: new THREE.Vector2() }, uEdge: { value: 0 }, uPlain: { value: 0 } };      // (uPx: how many points a line is wide at least, so that a small picture on a slow phone does not break it up; uFrom: where the ground begins to draw itself, uEdge: how far from there it has come; uPlain: 1 where the waves are to cost nothing)
  u.uSky.value.minFilter = u.uSky.value.magFilter = THREE.LinearFilter; u.uSky.value.needsUpdate = true; const out_ = { uSky: u.uSky, uPix: u.uPix, uSkyK: u.uSkyK };      // (the sky of the flight to come, round the table at the end of the fall: uSkyK how much of it)
  let stormy = false, rang = -9, sky_ = false;

  // ---- the room, and the table in it (src/briefing-room.js: its light, worked out once, and the table as a thing of glass and metal)
  // the bearings round the rim, cut into the metal: a strip of them, read from whichever side one stands
  const strip = document.createElement('canvas'); strip.width = 4096; strip.height = 48; const sg = strip.getContext?.('2d'); if (sg) { sg.fillStyle = '#000'; sg.fillRect(0, 0, 4096, 48); sg.fillStyle = '#fff'; sg.textAlign = 'center'; sg.textBaseline = 'middle';
    for (let a = 0; a < 360; a += 30) { const c = a % 90 === 0; sg.font = `600 ${c ? 42 : 30}px "Saira Extra Condensed", "Helvetica Neue", Arial, sans-serif`; const x = (4096 * (1 - a / 360) + 4096) % 4096; for (const X of a ? [x] : [0, 4096]) sg.fillText(c ? 'NESW'[a / 90] : String(a).padStart(3, '0'), X, 26); } }
  const marksOn = { value: new THREE.CanvasTexture(strip) }; marksOn.value.wrapS = THREE.RepeatWrapping; marksOn.value.generateMipmaps = true; marksOn.value.minFilter = THREE.LinearMipmapLinearFilter; marksOn.value.anisotropy = 4;
  const bay = new BriefingRoom(u, out_, marksOn, renderer), room = bay.group, { wall, floor } = bay; scene.add(room);

  const glass = new THREE.Mesh(new THREE.CircleGeometry(1.013, 96).rotateX(-Math.PI / 2), mat('uniform float uGrow,uSpan;uniform vec2 uFrom;void main(){float r=length(vW.xz),q=length(vW.xz-uFrom);vec2 m=vW.xz*uSpan*.25;vec3 c=vec3(.0016,.0045,.0065)*(1.6-r);float w=fract(uT*.55)*1.5,near=exp(-q*2.4);c+=(vec3(.02,.085,.10)*exp(-abs(q-w)*12.)*(1.-w*.55)+vec3(.026,.115,.138)*max(line(m.x/1000.,.1),line(m.y/1000.,.1))*(near+exp(-abs(q-w)*7.)))*(1.-uGrow);c+=vec3(.03,.13,.155)*smoothstep(.93,1.013,r)*.5;gl_FragColor=vec4(c,1.);}', u));
  glass.position.y = -0.006; room.add(glass);
  const ground = new TableGround(root, u, RES); bay.s.uGrit = u.uGrit;
  const cloud = new THREE.Mesh(new THREE.CircleGeometry(1, 64).rotateX(-Math.PI / 2), mat('uniform sampler2D uGrit;uniform float uCloud,uFlash,uGrow;void main(){float r=length(vW.xz);vec2 p=vW.xz+vec2(uT*.006,uT*.0024);vec4 q=texture2D(uGrit,p*.21);float d=smoothstep(.45,.90,q.a*.62+(texture2D(uGrit,p*.57+(q.rg-.5)*.10+vec2(uT*.002,.3)).a)*.46)*smoothstep(1.,.72,r);float f=uFlash*smoothstep(.32,0.,length(vW.xz-vec2(.1,-.12)));gl_FragColor=vec4((vec3(.04,.10,.125)*(.6+.6*d)+vec3(.9,1.3,1.5)*f)*d*uCloud*uGrow,d*.26*uCloud*uGrow);}', u, { ...GLOW, side: THREE.DoubleSide }));
  cloud.renderOrder = 6; root.add(cloud); [ground.land, ground.sea, glass, bay.body, bay.cables, floor, wall].forEach((m, i) => { m.renderOrder = i - 9; });      // (what lies in front is drawn first: the floor and the glass under the table are never worked out)
  { const w = warmers(u), body = w.children.find(o => o.material.uniforms.uBreak && o.geometry.attributes.nl); w.add(...taleWarmers(u), ...playWarmers(u), ...(body ? [twinOf(body, bay.s)] : [])); root.add(w); }
  const play = installPlay(u, root);      // (the plan flies itself when all has been said: src/briefing-play.js)

  // ---- places on the table
  const K = () => 2 / plan.span, place = (x, z, h = 0, o = new V()) => o.set(wrap(x - plan.centre[0]) * K(), h * K() * u.uRise.value, wrap(z - plan.centre[1]) * K());
  const sky = (x, z, h, o) => { const v = place(x, z, h, o), top = u.uPeak.value * K() * u.uRise.value; v.y = top < 0.3 ? 0.2 * (1 - Math.exp(-v.y / 0.2)) : v.y < top ? v.y : top + 0.1 * (1 - Math.exp((top - v.y) / 0.1)); return v; };      // (among the great mountains as high as they are, or they flew under the ground there)
       // (what flies: the high ones drawn in, or they would stand over everything)
  const flew = (x, z, h) => { const v = sky(x, z, h), g = heightAt(x, z); v.y = Math.max(v.y, g > 0 ? g * K() * u.uRise.value + 0.006 : 0.004); return v; }, floor_ = (x, z) => Math.max(0, ground.ready ? ground.height(x, z) * K() * u.uRise.value : 0);      // (a height above the sea, as it was flown; and the ground under a place on the table)
  // Whose ground lies on the table: a country of its own is asked long before it is made (`areaOf`, src/areas/areas.js: heights, places and an airfield without a page); the home islands and Hoarfell are the scenery's.
  let lie = null;
  const lieOf = m => (m?.area ? areaOf(m.area) : null) ?? game.scenery;
  // Its shape may have to be worked out before the first height can be asked (`shape.making`, a second's work in small steps): a little a frame while the list or the page of acts still stands there, else over the bare glass. True: it is there.
  function shaped(m, ms) {
    // (one over the home islands, asked for while another country is up: that one goes first. At once as a briefing opens; from the list nothing is laid out until then)
    const L = lieOf(m), S = L?.area?.shape; if (!areaOf(m?.area) && worldOf(game.areas?.at ?? 'home') !== 'home') { if (ms > 8) game.areas.go(m?.area ?? 'home').catch(() => {}); return worldOf(game.areas.at) === 'home'; }
    const G = L?.heights; if (!G || G.far && (!S?.making || S.ready || G.whole)) return true; if (!G.whole && bringing(G, ms)) return false;      // (out of a file, if there is one: src/areas/worn.js)
    // (and the wide country round it, which the table reaches into: a fifth of a second)
    const end = performance.now() + ms; do { if (S?.making && !S.ready && !G.whole) S.making().next(); else { L.round ??= G.rimSteps(); if (G.far || L.round.next().done) { L.round = null; return true; } } } while (performance.now() < end); return false;
  }
  const heightAt = (x, z) => (lie ?? game.scenery)?.heightAt?.(((x % 65536) + 65536) % 65536, ((z % 65536) + 65536) % 65536) ?? 0;
  const stand = (x, z, h) => (h > 400 ? sky(x, z, h) : place(x, z, Math.max(0, heightAt(x, z)) + Math.max(h, 8)));      // (a low way goes over the ground it crosses)

  // ---- the page's part of it: the words over the table
  const D = document, page = D.getElementById('mission-brief'), tags = D.getElementById('holo-tags'), tagsHome = tags?.parentElement, cap = D.getElementById('br-cap'), skip = D.getElementById('br-skip'), steps = D.getElementById('br-plan');
  // a name: what it says, its side, and the points it names ({ on: a group, up } or places on the table)
  function name(m, text, points) {
    const b = D.createElement('b'); b.className = m.side || 'word'; b.textContent = text; b.style.opacity = 0; tags?.append(b);
    m.names.push({ el: b, m, points, on: [], w: 0, k: 0, said: -1, sx: 0, sy: 0, was: null, ok: false, far: '' });
  }
  // the thin lines from the names to what they name, and a small ring round it: one drawing, in points of the screen
  const LEADS = 52, lp = new Float32Array(LEADS * 12), le = new Float32Array(LEADS * 16), lc = new Float32Array(LEADS * 12), li = []; for (let i = 0; i < LEADS; i++) li.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3);
  const lg = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', lp, 3], ['e', le, 4], ['c', lc, 3]]) { const b = new THREE.BufferAttribute(a, s); b.setUsage(THREE.DynamicDrawUsage); lg.setAttribute(n, b); } lg.setIndex(li); lg.setDrawRange(0, 0);
  const leads = new THREE.Mesh(lg, new THREE.ShaderMaterial({ vertexShader: 'attribute vec4 e;attribute vec3 c;uniform vec2 uSize;varying vec4 vE;varying vec3 vC;void main(){vE=e;vC=c;gl_Position=vec4(position.x/uSize.x*2.-1.,1.-position.y/uSize.y*2.,0.,1.);}', fragmentShader: 'precision highp float;varying vec4 vE;varying vec3 vC;void main(){float a;if(vE.w<0.){a=1.-smoothstep(.35,1.,abs(vE.x));a*=.75;}else{float r=length(vE.xy)*vE.w;a=(1.-smoothstep(.5,1.2,abs(r-3.6)))+(1.-smoothstep(.6,1.5,r));}gl_FragColor=vec4(vC*a*vE.z,a*vE.z*.6);}', uniforms: { uSize: { value: new THREE.Vector2(844, 390) } }, depthTest: false, side: THREE.DoubleSide, ...GLOW }));
  leads.frustumCulled = false; leads.renderOrder = 20; scene.add(leads); let leadN = 0;
  const quad = (pts, es, c, k) => { if (leadN >= LEADS) return; const v = leadN * 4; for (let i = 0; i < 4; i++) { lp[(v + i) * 3] = pts[i * 2]; lp[(v + i) * 3 + 1] = pts[i * 2 + 1]; lc[(v + i) * 3] = c[0]; lc[(v + i) * 3 + 1] = c[1]; lc[(v + i) * 3 + 2] = c[2]; le[(v + i) * 4] = es[i * 3]; le[(v + i) * 4 + 1] = es[i * 3 + 1]; le[(v + i) * 4 + 2] = k; le[(v + i) * 4 + 3] = es[i * 3 + 2]; } leadN++; };
  const P8 = new Float32Array(8), LINE = [-1, 0, -1, 1, 0, -1, -1, 1, -1, 1, 1, -1], DOT = [-1, -1, 7, 1, -1, 7, -1, 1, 7, 1, 1, 7];
  function lead(ax, ay, bx, by, c, k, w = 1.1) { w = Math.max(w, u.uPx.value); const l = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / l * w, ny = (bx - ax) / l * w; P8[0] = ax - nx; P8[1] = ay - ny; P8[2] = ax + nx; P8[3] = ay + ny; P8[4] = bx - nx; P8[5] = by - ny; P8[6] = bx + nx; P8[7] = by + ny; quad(P8, LINE, c, k); }
  function dot(x, y, c, k, r = 7) { for (let i = 0; i < 4; i++) { P8[i * 2] = x + (i & 1 ? r : -r); P8[i * 2 + 1] = y + (i & 2 ? r : -r); } quad(P8, DOT, c, k); }

  // ---- a cue comes up
  const UNIT = 0.082, pathOf = (P, smooth) => { const c = P.length > 2 && smooth ? new THREE.CatmullRomCurve3(P, false, 'centripetal').getPoints(Math.min(160, P.length * 14)) : P; const long = [0]; for (let i = 1; i < c.length; i++) long.push(long[i - 1] + c[i].distanceTo(c[i - 1])); return { c, long, all: long[long.length - 1] || 1 }; };
  const low_ = (w, h) => { if (h > 400) return w; for (const p of w.c) p.y = Math.max(p.y, land_(p.x, p.z) + Math.max(h * 0.5, 8) * K() * u.uRise.value); w.long[0] = 0; for (let i = 1; i < w.c.length; i++) w.long[i] = w.long[i - 1] + w.c[i].distanceTo(w.c[i - 1]); w.all = w.long.at(-1) || 1; return w; };      // (what rolls, swims and flies low follows the land between two of its points as well)
  // (what flies higher goes over the hills in between, not through them: he climbs in time and comes down behind)
  const over_ = w => { const n = Math.min(64, Math.max(12, w.c.length, Math.ceil(w.all / 0.025))), P = Array.from({ length: n }, (_, i) => along(w, i / (n - 1), new V())), G = P.map(p => land_(p.x, p.z) + 0.035); if (!P.some((p, i) => p.y < G[i])) return w; const s = w.all / (n - 1) * 0.9;
    for (let i = 0; i < n; i++) P[i].y = Math.max(P[i].y, G[i], i ? P[i - 1].y - s : 0); for (let i = n - 2; i >= 0; i--) P[i].y = Math.max(P[i].y, P[i + 1].y - s); for (let k = 0; k < 8; k++) for (let i = 1; i < n - 1; i++) P[i].y = Math.max((P[i - 1].y + P[i].y * 2 + P[i + 1].y) / 4, G[i]); const long = [0]; for (let i = 1; i < n; i++) long.push(long[i - 1] + P[i].distanceTo(P[i - 1])); return { c: P, long, all: long[n - 1] || 1 }; };
  const along = (w, k, o, dir) => { const s = clamp(k, 0, 1) * w.all; let i = 1; while (i < w.c.length - 1 && w.long[i] < s) i++; const a = w.c[i - 1], b = w.c[i], t = (s - w.long[i - 1]) / Math.max(1e-6, w.long[i] - w.long[i - 1]); if (dir) dir.subVectors(b, a); return o.lerpVectors(a, b, t); };
  // Its sounds (src/sounds.js; a name that is not there yet is silent). The hum under them is the sound part's own, for as long as the table is up.
  // No two of them fall within a tenth of a second: the same one again is the same one, another waits its turn (three at the most).
  const GAP = 0.1, heard = new Map(), wait_ = []; let free_ = -9, ticks = 0;
  function chime(n, gain = 1) { if (ticks < (heard.get(n) ?? -9) + GAP || wait_.some(w => w[0] === n)) return; if (ticks < free_) { if (wait_.length < 3) wait_.push([n, gain]); return; } sounds(n, gain); }
  function sounds(n, gain) { heard.set(n, ticks); free_ = ticks + GAP; if (SFX[n]) game.sound?.ui?.(n, gain); else if (/^mark/.test(n)) game.sound?.ui?.('ui-move'); }
  const tagged = new Set(), births = new Map(), flights = new Map();      // (flights that come together keep one clock: `wave`; the first of them)
  function bring(c, still, all) {
    const m = { c, dim: 1, off: 0, age: 0, parts: [], names: [], side: c.side ?? '', line, born: clock }, col = COLOUR[m.side] ?? COLOUR[''], add = (g, set) => { root.add(g); m.parts.push({ g, set }); return g; };
    let way = null;
    if (c.tale) telltale(m, c.tale, add, all); else if (c.told) told(m, c.told, still); else if (c.best) name(m, c.best.text, [flew(c.best.at[0], c.best.at[1], c.best.h)]);
    if (c.path) { const h = c.h ?? 0; way = pathOf([...c.path, ...(c.units?.round ? [c.path[0]] : [])].map(q => stand(q[0], q[1], q[2] ?? h)), true); if (Math.max(...c.path.map(q => q[2] ?? h)) <= 400) low_(way, Math.min(...c.path.map(q => q[2] ?? h))); else if (Math.min(...c.path.map(q => q[2] ?? h)) > 400) way = over_(way); if (c.side === 'me') { const r = wayOf(way.c, way.all, (x, z) => land_(x, z), u); add(r, (k, age) => r.userData.set(k, c.draws ? clamp(age / c.draws, 0, 1) : ease(age / 1.6))); m.run = r.userData.run; seen_(m, c, way); } else { const r = ribbons([way.c], col, u, { w: 1.35, dash: 0.030 }); add(r, (k, age) => { r.material.uniforms.uShow.value = c.draws ? clamp(age / c.draws, 0, 1) : ease(age / 1.6); r.material.uniforms.uOn.value = k * 0.8; }); m.run = r.material.uniforms.uRun; } }
    m.way = way;
    if (c.units) {
      const q = c.units, ship = /ship|cargo|cruiser|sub|escort/.test(q.shape), g = flightOf(q, col, u, UNIT, kindOf(c, mid_())), w = way ?? (q.h > 400 ? over_ : w => w)(low_(pathOf(q.h <= 400 ? Array.from({ length: 12 }, (_, i) => stand(q.at[0] + (q.to[0] - q.at[0]) * i / 11, q.at[1] + (q.to[1] - q.at[1]) * i / 11, q.h)) : [stand(q.at[0], q.at[1], q.h), stand(q.to[0], q.to[1], q.h)]), q.h)), dir = new V(), dir2 = new V(), seed = marks.length, me = q.shape === 'me', stem = g.userData.stem, rolls = /train|coaches|lorry/.test(kindOf(c, mid_()) ?? '');
      // how far along it is, by its own clock or its wave's: it comes, is gone near the end, and comes again; a ship creeps, a swarm mills about its place
      const key = c.wave ? `w${c.wave}` : null, born = key ? births.get(key) ?? (births.set(key, clock), clock) : clock, loop = q.still ? 0 : q.loop ?? (q.round ? 17 : ship ? (rolls ? 26 : 34) : q.shape === 'fort' ? 60 : me ? Math.max(9, 5 + w.all * 5) : 14), reach = q.reach ?? (rolls ? 0.92 : ship || q.shape === 'fort' ? 0.55 : me && way ? 1 : 0.86), goes = q.stay ?? 0.86, first = q.still ? 0 : c.from ?? (/lorry/.test(kindOf(c, mid_()) ?? '') ? clamp((q.n * 1.35 - 0.6) * 1.45 * g.userData.unit / w.all, 0.02, 0.6) : 0.02);      // (a column is on its road, all of it, when it is named)
      if (c.wave && !flights.has(c.wave)) flights.set(c.wave, g); m.fly = { way: w, g, rate: q.round ? 1 / loop : loop ? (reach - first) / (goes * loop) : 0, f: first, show: 0 };
      const bang = q.bang ? burstOf(0.06, col, u) : null; if (bang) { bang.position.copy(w.c[w.c.length - 1]); add(bang, () => {}); }      // (what it does when it gets there)
      add(g, (k, age) => {
        const s = (clock - born - (q.delay ?? 0)) / (loop || 1), t = loop && !q.swarm ? Math.max(0, s) % 1 : 0, f_ = q.round ? (first + Math.max(0, s)) % 1 : q.swarm ? 0.5 + 0.12 * Math.sin(age * 0.17) : Math.max(0, first + (reach - first) * Math.min(1, t / goes) - (q.lag ?? 0)), show_ = (loop && !q.swarm && !q.round ? (1 - ease((t - 0.91) / 0.07)) * (s < 1 && !q.delay ? 1 : ease(t / 0.05)) : 1) * (s < 0 ? 0 : 1);
        const A = m.act, f = A?.f ?? f_, fell = A?.fell ?? 0, show = A ? (A.me ? show_ : 1) * A.k * (fell > 1.35 ? 0 : 1) * (g.userData.falls(fell) ? 1 : 1 - clamp(fell, 0, 1)) : (m.fly.fallen && g.userData.falls(0), show_ * (m.fly.back != null ? clamp((T.value - m.fly.back) / 0.8, 0, 1) : 1)); m.fly.fallen = fell > 0; m.fly.f = f; m.fly.show = show;      // (while the plan plays, it says where this is and how far it has fallen)
        if (q.turns) { g.userData.hue(COLOUR.friend, ease((f - q.turns) / 0.07)); const sd = f > q.turns + 0.04 ? 'friend' : 'foe'; if (m.side !== sd) { m.side = sd; for (const n of m.names) { n.el.className = sd; n.size = -1; } } }
        if (bang) { const a = (t - goes * 0.97) * loop / 1.1; bang.visible = a > 0 && a < 1 && s > 0 && !A; bang.material.uniforms.uAge.value = clamp(a, 0, 1); bang.material.uniforms.uOn.value = bang.visible ? k : 0; }
        along(w, f, g.position, dir); if (dir.x || dir.z) g.rotation.y = Math.atan2(-dir.z, dir.x); if (q.swarm) g.rotation.y = age * 0.14; else if (!ship) g.position.y += Math.sin(age * 0.9 + seed) * 0.002;
        if (!ship) { let lean = 0; if (!q.swarm && (dir.x || dir.z)) { along(w, q.round ? (f + 0.03) % 1 : f + 0.03, tmp3, dir2); const d = Math.atan2(dir2.z, dir2.x) - Math.atan2(dir.z, dir.x); lean = clamp(Math.atan2(Math.sin(d), Math.cos(d)) * 2.4, -0.9, 0.9); } m.lean = (m.lean ?? 0) + (lean - (m.lean ?? 0)) * 0.08; g.userData.fly(clock + seed * 3, m.lean); }
        if (stem) { stem.scale.y = Math.max(0.001, g.position.y - Math.max(0, ground.ready ? ground.height(g.position.x, g.position.z) * K() * u.uRise.value : 0)); }
        g.scale.setScalar((1 + 0.6 * (1 - k) * (1 - k)) * clamp(0.5 + eye.d * 0.45, 0.9, 2) * (1 + 0.22 * (m.big = (m.big ?? 0) + ((m.line === line && !over ? 1 : 0) - (m.big ?? 0)) * 0.05))); if (g.userData.bends && !q.round) { const L = w.all, G = g.scale.x; g.userData.lies((x, o) => { const a = f * L + x, b = clamp(a, 0, L); along(w, b / L, o, dir2); if (a !== b) o.addScaledVector(dir2.normalize(), a - b); }, G, f * L, L); } g.userData.show(k * show);          // (the further off the eye, the larger what flies: from far they were specks)
        g.userData.seen = m.k = show; if (m.run) m.run.value = f * show || -1; });
      if (me && q.name) for (const n of marks) if (n.side === 'me' && n.names[0]?.el.textContent === q.name) { n.names[0].el.remove?.(); n.names.length = 0; }      // (he is in one place: his name goes on to his next way)
      if (q.name) name(m, q.name, [{ g, up: g.userData.unit * 0.22 }]);
    }
    if (c.ring) { const r = c.ring.r * K(), g = ringOf(r, col, u, -1, m.side === 'foe' ? 0.05 : 0.025); place(c.ring.at[0], c.ring.at[1], 0, g.position); g.position.y = 0.004;
      const over = c.ring.on && flights.get(c.ring.on);
      add(g, k => { if (over) { g.position.x = over.position.x; g.position.z = over.position.z; } g.material.uniforms.uOn.value = k; g.scale.setScalar(0.7 + 0.3 * k); if (m.side === 'foe') { u.uRed.value = Math.max(u.uRed.value, k); u.uGoal.value.set(g.position.x, g.position.z, r); } });
      if (c.ring.name) name(m, c.ring.name, [over ? { g, up: 0.004 } : place(c.ring.at[0], c.ring.at[1], heightAt(c.ring.at[0], c.ring.at[1]) + 40)]); }
    if (c.dome) { const r = c.dome.r * K(), g = domeOf(r, col, u, c.dome.beam !== false && m.side === 'foe'), pulse = ringOf(r * 1.02, col, u, 0, m.side === 'foe' ? 0.09 : 0); place(c.dome.at[0], c.dome.at[1], heightAt(c.dome.at[0], c.dome.at[1]) * 0.35, g.position); pulse.position.copy(g.position).setY(0.005); const over = c.dome.on && flights.get(c.dome.on);
      add(g, k => { if (over) { g.position.x = pulse.position.x = over.position.x; g.position.z = pulse.position.z = over.position.z; } g.material.uniforms.uOn.value = k * (c.dome.dies ? 1 - ease(struck) : 1); g.visible = g.material.uniforms.uOn.value > 0.004; }); add(pulse, (k, age) => { pulse.material.uniforms.uPulse.value = Math.min(1, age / 1.8); pulse.material.uniforms.uOn.value = k * (c.dome.dies ? 1 - ease(struck) : 1) * (0.32 + 0.6 * Math.exp(-age)); });
      if (c.dome.name) name(m, c.dome.name, [{ g, up: r * 0.6 }]); }
    // a small light on the water, blinking: a ring goes out from it at every blink
    if (c.beacon) { const at = place(c.beacon.at[0], c.beacon.at[1], 0), pole = ribbons([[new V(0, 0.002, 0), new V(0, 0.075, 0)]], col, u, { w: 1.5 }), ring = ringOf((c.beacon.r ?? 900) * K(), col, u, 0, 0), spark = burstOf(0.045, [3, 2.6, 1.8], u); pole.position.copy(at); ring.position.copy(at).setY(0.005); spark.position.copy(at).setY(0.077); spark.material.uniforms.uAge.value = 0.04;
      add(pole, (k, age) => { const b = Math.max(0, 1 - (age % 1.5) * 1.6); pole.material.uniforms.uOn.value = k * (0.3 + 0.7 * b); ring.material.uniforms.uPulse.value = Math.min(1, (age % 1.5) / 1.4); ring.material.uniforms.uOn.value = k * 0.75; spark.material.uniforms.uOn.value = k * b * b * 0.85; }); add(ring, () => {}); add(spark, () => {}); if (c.beacon.name) name(m, c.beacon.name, [spark.position.clone()]); }
    if (c.lamps) { const L = c.lamps.map(q => { const o = place(q.at[0], q.at[1], q.up ?? 60 + heightAt(q.at[0], q.at[1])); return { x: o.x, y: Math.max(o.y, 0.012), z: o.z, to: q.to, r: q.r * K(), dies: q.dies }; }), g = lampsOf(L, [2.5, 1.25, 0.72], u); add(g, k => { g.material.uniforms.uOn.value = k; g.material.uniforms.uDark.value = ease(struck); }); if (c.name) name(m, c.name, L.map(q => new V(q.x, q.y + 0.01, q.z))); }
    if (c.storm) { const kind = kindOfStorm(last, c), o = place(c.storm.at[0], c.storm.at[1], 0), g = ground.bodies.get(c.storm) ?? stormOf({ ...c.storm, kind, floor: (x, z) => floor_(o.x + x, o.z + z) }, c.storm.r * K(), u); g.position.copy(o); g.position.y = kind === 'storm' ? 0.024 : c.storm.along ? 0 : floor_(o.x, o.z); add(g, (k, age) => { g.material.uniforms.uOn.value = ease(age / 2.2) * k; g.visible = k > 0.01; }); }
    if (c.sites) { const spots = [], P = c.sites.map(q => place(q[1], q[2], heightAt(q[1], q[2]))), near = Math.min(...P.flatMap((p, i) => P.slice(i + 1).map(q => p.distanceTo(q))), 0.06), s = clamp(near * 0.85, 0.028, 0.054), turned = c.sites.map(([, x, z]) => (x * 0.7 + z) % 6.28), dark = c.sites.map(() => 0); let real = null, n = 0;
      // (the plain shapes till the real ones are here: then all of the cue's are one body and one set of edges, and what is left of these remembers where the blow falls)
      c.sites.forEach(([kind], i) => { const g = new THREE.Mesh(siteShape(kind), siteLook(col, u)), at = P[i]; g.position.copy(at); g.rotation.y = turned[i]; g.renderOrder = 4; spots.push(new V(at.x, at.y + s * 0.5, at.z)); m.sites = [...(m.sites ?? []), g];
        add(g, (k, age) => { dark[i] = g.hurt ?? 0; g.visible = !real && !(m.act?.fell > 0.3); if (real) return; g.material.uniforms.uOn.value = k; const q = s * 0.4; g.scale.set(q, q * Math.max(0.02, ease(age * 1.8)), q); if (kind === 'radar') g.rotation.y = T.value * 1.1; g.material.uniforms.uHurt.value = dark[i]; }); });
      add(new THREE.Object3D(), k => { if (!real && n++ % 15 === 0 && (real = sitesOf(c.sites.map(([kind], i) => [kind, P[i], turned[i]]), s, col, u))) { m.parts.at(-1).g.add(real); real.userData.tops.forEach((h, i) => { spots[i].y = P[i].y + h * 0.8; }); } if (real) real.userData.set(k, dark, m.act?.fell ?? 0); });
      if (c.name) name(m, c.name, spots); }
    hang(m, c, col, add);
    if (c.note && c.at && !(hot.test(c.note) && greatOf(plan, mid_())?.stays)) name(m, c.note, [stand(c.at[0], c.at[1], (c.h ?? 0) + (c.h > 400 ? 0 : 60))]);
    if (c.tag) tagged.add(c.tag);
    if (c.strike) strike(m, c.strike, col, add);
    if (!still && (c.side === 'foe' || c.side === 'goal')) u.uCall.value.set(col[0] * 0.8, col[1] * 0.8, col[2] * 0.8, 1);      // (the light round the rim takes its colour for a moment)
    marks.push(m); if (!still && !c.tale && !c.told && !c.best) { const big = c.units || c.ring || c.sites || c.dome || c.beacon || c.lamps; chime(m.side === 'foe' || c.lamps ? 'markFoe' : m.side === 'goal' || c.beacon ? 'markGoal' : 'markFriend', (big ? 1 : c.path || c.storm ? 0.6 : 0.4) * (clock - rang < 0.5 ? 0.45 : 1)); rang = clock; if (c.storm || (c.dome && m.side === 'foe')) chime('tableScan', 0.8); } else if (!still && c.best?.wave) chime('tableScan', 0.45);      // (everything that comes up is heard: a place's name and a way by themselves softly)
  }
  // Where his way first comes within reach of what looks for him or shoots at him: a gate across it, and what it means. (Low ways go under what only sees)
  const land_ = (x, z) => Math.max(0, heightAt(plan.centre[0] + x / K(), plan.centre[1] + z / K())) * K() * u.uRise.value, REACH = { gun: 2600, missile: 4200 };
  function seen_(m, c, way) {
    if (!c.units || telling || marks.some(n => n.gate)) return; const all = plan.lines.flat().filter(o => o.side !== 'me' && o.side !== 'friend'), high = Math.max(c.h ?? 0, ...c.path.map(q => q[2] ?? 0)), R = [...(high > 220 ? all.filter(o => o.dome && !o.dome.on).map(o => [...o.dome.at, o.dome.r, 'They see you from here']) : []), ...all.flatMap(o => (o.sites ?? []).filter(s => REACH[s[0]]).map(s => [s[1], s[2], REACH[s[0]], 'Their guns reach this far']))].map(([x, z, r, t]) => [place(x, z), r * K(), t]);
    let first = null; for (let i = 0; i < way.c.length && !first; i++) for (const [p, r, t] of R) if (Math.hypot(way.c[i].x - p.x, way.c[i].z - p.z) < r) { first = [i, t]; break; } if (!first || first[0] < 3) return;
    const p = way.c[first[0]], g = ringOf(0.030, COLOUR.goal, u, -1, 0.10), t0 = way.long[first[0]] / way.all; m.gate = true; g.position.copy(p); m.parts.push({ g, set: (k, age) => { g.material.uniforms.uOn.value = k * ease((age - (c.draws ?? 1.6) * t0) * 2); } }); root.add(g); const n = { c: { weak: 1 }, dim: 1, off: 0, age: 0, parts: [], names: [], side: 'goal', line: m.line, born: clock }; marks.push(n); name(n, first[1], [p.clone()]);
  }
  // The one it is all about (greatOf, src/briefing-marks.js): large over its place, from the first cue that has it on; a rival's or a great foe's stays, another's goes with the words about it (and comes again when an objective about it is chosen). It comes as soon as its file is here.
  let great = null; const mid_ = () => (telling ? null : id), hot = /gun|engine|radar|plate|furnace|crane|launcher|turret/i;
  const long_ = G => G.size / Math.max(1, figure(G.name)?.wide ?? 1);      // (what is wider than long is measured by its wings)
  function placeOf_(G) { if (G.at) return G.at; const c = G.cues[0], q = spotOf_(c), p = place(q.at[0] + (q.to[0] - q.at[0]) * 0.3, q.at[1] + (q.to[1] - q.at[1]) * 0.3), side = G.stays ? 0 : G.size * 0.62; if (side) { const a = want.yaw * Math.PI / 180, right = p.x * Math.cos(a) - p.z * Math.sin(a) > 0.25 ? -1 : 1; p.x += Math.cos(a) * side * right - Math.sin(a) * 0.05; p.z += -Math.sin(a) * side * right - Math.cos(a) * 0.05; } const r = Math.hypot(p.x, p.z), R = 1 - G.size * 0.42; if (r > R) p.multiplyScalar(R / r); const land = (x, z) => Math.max(0, heightAt(plan.centre[0] + x / K(), plan.centre[1] + z / K())) * K() * u.uRise.value; let low = 0; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) low = Math.max(low, land(p.x + i * G.size * 0.15, p.z + j * G.size * 0.15)); G.low = land(p.x, p.z); return G.at = p.setY(Math.max(low + 0.035, (q.h > 400 ? sky(q.at[0], q.at[1], q.h).y : 0) + 0.05, 0.10)); }
  function hang(m, c, col, add) {
    const G = plan && greatOf(plan, mid_()); if (!G || !G.cues.includes(c) || great || telling) return; const o = new THREE.Object3D(); let g = null, born = 0; great = { G, m, get g() { return g; } };
    const calls = [], begin_ = age => { placeOf_(G); g = hangs(G.name, G.veil ? COLOUR.foe : col, u, { at: G.at, low: G.low, size: long_(G), veil: G.veil, face: G.face ??= want.yaw * Math.PI / 180 }); if (!g) return; born = age; o.add(g); if (G.stays) g.userData.turn.add(great.twin = twinOf(g.userData.turn.children[0], bay.s)); if (G.stays && m.names[0]) { const t = g.userData.crown; m.names[0].main = true; great.home = m.names[0].points; great.top = m.names[0].points = [{ g: t, up: 0 }]; m.names[0].on = []; m.names[0].hi = 0; m.names[0].was = null; }      // (the name is the large one's, not that of the small one under it)
      o.traverse(q => { q.layers.mask = 1; }); for (const w of g.userData.weak) { const n = { c: { weak: 1 }, dim: 1, off: 0, age: 9, parts: [], names: [], side: 'goal', line: m.line, born: clock, k: 0 }; calls.push(n); marks.push(n); name(n, w.name, w.anchors.map(a => ({ g: a, up: 0 }))); n.names[0].weak = true; } };
    add(o, (k, age) => { if (!g) { if (!figure(G.name)) return; begin_(age); if (!g) return; } const stays = G.stays && !(G.veil && over) || !over && m.line === line || !!pick?.set.has(m.c), on_k = k * (stays ? 1 : 0); great.k = (great.k ?? 0) + (on_k - (great.k ?? 0)) * 0.08; const said = !over && line >= 0 && words[line]?.[1] ? { line, f: clamp(at / dur, 0, 1), text: words[line][1] } : null, only = pick ? [...pick.set].map(q => q.note ?? q.units?.name).filter(t => hot.test(t ?? '')).join('|') : '';
      if (G.veil && m.names[0] && great.top) { const P = great.k > 0.3 ? great.top : great.home, n = m.names[0]; if (n.points !== P) { n.points = P; n.on = []; n.hi = 0; n.was = null; n.k = 0; } }      // (gone again, its name is the ring's)
      g.userData.plain = pace_.spare > 1; const now = g.userData.set(great.k, age - born, said, only ? new RegExp(only.replace(/, |: | and | then /g, '|').split('|').map(w => w.trim().replace(/s$/, '')).filter(w => hot.test(w)).join('|') || 'x', 'i') : null, (eye.yaw + hand.yaw) * Math.PI / 180, long_(G) * innerHeight * 0.5 / Math.tan(cam.fov * Math.PI / 360) / Math.max(0.2, cam.position.distanceTo(G.at))); if (pick && only && !pick.great) { pick.great = true; pick.set.add(m.c); } if (now !== great.was && now >= 0 && !over && !shut && great.was !== undefined) chime('markGoal', 0.3); great.was = now; calls.forEach((n, i) => { n.k = i === now ? 1 : 0; n.line = line; }); });
  }
  // the flight just flown: his way draws itself with him at the head of it, his clock beside him; when all is told he flies it again and again, a light running along the line
  let tale = null;
  const clockOf = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  function telltale(m, c, add, still) {
    const t = tale = taleOf(c, u, flew, floor_), g = flightOf({ shape: 'me', n: 1, h: 0 }, COLOUR.me, u, UNIT * 1.35, kindOf({ units: { shape: 'me' } })), dir = new V(), way = t.way, rest_ = 1.12 + (t.rolls() + 1.5) / c.seconds, from = still ? c.seconds * 1.2 : 0; t.kinds = new Map(); t.now = 0; g.rotation.order = 'YZX'; let was = 0, wrote = -9;
    add(g, (k, age) => {
      const now = t.now = (age + from) / c.seconds, again = now > rest_ ? ((now - rest_) / 1.7) % 1 : -1, f = again < 0 ? Math.min(1, now) : again, show = again < 0 ? 1 : ease(again / 0.03) * (1 - ease((again - 0.97) / 0.03));
      t.set(k, Math.min(now, 2), again < 0 ? -1 : f, Math.max(0, Math.min(0.1, age - was))); was = age; along(way, f, g.position, dir); if (dir.x || dir.z) { g.rotation.y = Math.atan2(-dir.z, dir.x); g.rotation.z = Math.atan2(dir.y, Math.hypot(dir.x, dir.z)); } g.userData.show(k * show); m.k = again < 0 ? 1 : 0;      // (his clock only while it is told: flying it again it ran through the other names)
      if (Math.abs(age - wrote) > 0.12) { wrote = age; const s = clockOf(t.secondOf(f)), e = m.names[0].el; if (e.textContent !== s) e.textContent = s; } });
    if (t.old) { const h = new THREE.Object3D(), n = { c: { old: 1 }, dim: 1, off: 0, age: 0, parts: [], names: [], side: 'goal', line, born: clock }; root.add(h); n.parts.push({ g: h, set: () => { h.position.copy(t.old.at(t.w.uRun.value < 0 ? t.now : t.w.uRun.value)); } }); marks.push(n); name(n, 'Your best', [{ g: h, up: 0.004 }]); }
    // (the other one in a duel flies his own line, in his own aircraft, while he lives)
    if (t.foe) { const F = t.foe, h = flightOf({ shape: 'ace', jet: F.jet, n: 1, h: 0 }, COLOUR.foe, u, UNIT * 1.35, `jet-${F.jet}`), n = { c: { tale: 1 }, dim: 1, off: 0, age: 0, parts: [], names: [], side: 'foe', line, born: clock }; root.add(h); h.rotation.order = 'YZX';
      n.parts.push({ g: h, set: k => { const f = t.w.uRun.value < 0 ? Math.min(1, t.now) : t.w.uRun.value, on = f >= F.from && f <= F.to && (t.now < 1 || t.w.uRun.value >= 0) ? 1 : 0; along(F.way, Math.min(f, F.to), h.position, dir); if (dir.x || dir.z) { h.rotation.y = Math.atan2(-dir.z, dir.x); h.rotation.z = Math.atan2(dir.y, Math.hypot(dir.x, dir.z)); } n.k = (n.k ?? 0) + (on - (n.k ?? 0)) * 0.2; h.userData.show(k * n.k); } }); marks.push(n); if (F.name) name(n, F.name, [{ g: h, up: h.userData.unit * 0.22 }]); }
    add(t.g, () => {}); name(m, clockOf(c.whole), [{ g, up: g.userData.unit * 0.22 }]);
  }
  // ...and a thing falls: a burst of light, and its name with how many of them that makes, beside the last of them
  function told(m, q, still) {
    const p = tale?.spots[q.i]; if (!p) return; if (!still) { tale.blow(p, m.side); if (clock - rang > 0.3) { rang = clock; chime('tableHit', 0.4); } } if (!q.text) return;
    const had = tale.kinds.get(q.kind); if (!had) { name(m, q.text, [p]); tale.kinds.set(q.kind, m.names[0]); return; }
    had.m.names.length = 0; had.m = m; m.names.push(had); had.el.textContent = q.text; had.points[0] = p; had.w = had.k = 0; had.ok = false; had.was = null; due = 0;
  }
  // the blow, rehearsed: something goes from where he lets it go to each place in turn, a burst of light, and what stood there is dark for a while
  function strike(m, s, col, add) {
    const from = stand(s.from[0], s.from[1], s.h ?? 1200), each = 1.15, whole = s.at.length * each + 6.5, me = COLOUR.me;
    s.at.forEach((q, i) => { const to = place(q[0], q[1], heightAt(q[0], q[1]) + 20), mid = from.clone().lerp(to, 0.5); mid.y = Math.max(from.y, to.y) + from.distanceTo(to) * 0.16; const arc = new THREE.QuadraticBezierCurve3(from, mid, to).getPoints(28), r = ribbons([arc], me, u, { w: 1.6 }), b = burstOf(0.105, col, u); b.position.copy(to); b.position.y += 0.004;
      let hit = null, heard = false; add(b, () => {}); add(r, (k, age) => { if (play.on) k = 0; const t = Math.max(0, age - 0.6) % whole - i * each, U = r.material.uniforms; U.uShow.value = clamp(t / 0.9, 0, 1); U.uOn.value = t > 0 && t < 1.7 ? k * (1 - ease((t - 0.9) / 0.8)) : 0; const a = (t - 0.88) / 1.5; b.material.uniforms.uAge.value = clamp(a, 0, 1); b.material.uniforms.uOn.value = a > 0 && a < 1 ? k : 0; b.visible = a > 0 && a < 1; if (a > 0 && !heard) { heard = true; if (!over && !shut) chime('tableHit', i ? 0.4 : 0.8); }
        hit ??= marks.flatMap(n => n.sites ?? []).filter(g => Math.hypot(g.position.x - to.x, g.position.z - to.z) < 0.02); const dark = !play.on && a > 0.02 && t < whole - i * each - 1 ? 1 : 0; if (!play.on) for (const g of hit) g.hurt = (g.hurt ?? 0) + (dark - (g.hurt ?? 0)) * 0.12; if (i === s.at.length - 1 && !play.on) struck += (dark - struck) * 0.06; }); });
  }
  function clear() { play.stop(); wait_.length = 0; fall = null; tall = 1; u.uMelt.value = u.uSkyK.value = 0; sky_ = false; if (pick) { pick = null; for (const e of steps?.children ?? []) e.classList.remove('on'); } aimRing.visible = false; for (const m of marks) for (const p of m.parts) { root.remove(p.g); p.g.traverse(o => { if (!o.geometry?.userData.kept) o.geometry?.dispose(); o.material?.dispose?.(); }); } marks = []; births.clear(); flights.clear(); tagged.clear(); if (tags) tags.textContent = ''; u.uRed.value = 0; struck = 0; seg = tale = great = null; u.uGoal.value.set(9, 9, 1); lg.setDrawRange(0, 0); }

  // ---- opening it for a mission, and following the words
  // Where the mission's goal is in the world, or null for one that names its own place.
  function spotOf(m) { const L = lieOf(m), isle = m.goal && (L?.islands?.find?.(i => i.name === m.goal.island)), base = L?.base, s = m.goal?.town ?? (base && (base.island ?? 'Harrow') === m.goal?.island ? base : isle); return s ? { x: s.x, z: s.z } : null; }
  let laid = null;                             // (whose ground lies on the table: asked for while the list still shows it, it is there when the briefing opens)
  function ready_(m) {
    const key = m.id + (m.daily?.key ?? ''); if (laid === key) return plan; const p = planOf(m, spotOf(m)); if (!p) return null;
    plan = p; p.sky = m.sky ?? 'dusk'; p.duel = !!m.rival; laid = key; lie = lieOf(m); lay_(p); wantFigures(figuresOf(p, m.id)); return p;
  }
  function lay_(p) {
    u.uSpan.value = p.span; const g = p.goal ?? p.centre, S = p.span / 2;
    let peak = 60; for (let j = 0; j < 40; j++) for (let i = 0; i < 40; i++) { const x = i / 19.5 - 1, z = j / 19.5 - 1; if (x * x + z * z < 1) peak = Math.max(peak, heightAt(p.centre[0] + x * S, p.centre[1] + z * S)); }
    u.uPeak.value = peak; u.uRise.value = clamp(0.20 / (peak * K()), 1.25, 2.6); ground.begin(p, heightAt, lie ?? game.scenery, [wrap(g[0] - p.centre[0]) * K(), wrap(g[1] - p.centre[1]) * K()]);
  }
  const stand_ = () => { eye.at.set(0, 0.2, 0); eye.d = 3.6 * free.near; eye.yaw = want.yaw - 30; eye.pitch = 8.5; for (const k in pace) pace[k] = 0; box = null; opens = 0; lens_ = 1; u.uFrom.value.set(0, 0); };      // (where the eye stands as it opens: low, across the room)
  // A briefing begins wide: the whole table in its room for a second, while the ground runs out from what is spoken of first (`uFrom`: where that is open water, from the island nearest to it); then the eye goes down to where the first passage wants it.
  let opens = 0;
  function wide_() {
    stand_(); const c = plan.lines[0]?.[0]; if (!c) return; const q = c.ring?.at ?? c.dome?.at ?? c.units?.at ?? c.beacon?.at ?? c.storm?.at ?? c.lamps?.[0]?.at ?? c.at ?? c.look?.at ?? O2, S = plan.span / 2, at = new V(), thing = c.units || c.beacon || c.storm; let x = q[0], z = q[1];
    const about = (X, Z, R) => { let n = 0; for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) if (heightAt(X + i * R / 5, Z + j * R / 5) > 4) n++; return n; };      // (how much land there is about a place)
    if (!thing && about(x, z, S * 0.22) < 4) { let least = 1.25 * S, to = null; for (const i of (lie ?? game.scenery)?.islands ?? []) { const X = plan.centre[0] + wrap(i.x - plan.centre[0]), Z = plan.centre[1] + wrap(i.z - plan.centre[1]), d = Math.hypot(X - x, Z - z); if (d < least && Math.hypot(X - plan.centre[0], Z - plan.centre[1]) < S * 0.86 && about(X, Z, S * 0.2) > 2) { least = d; to = [X, Z]; } } if (to) [x, z] = to; }
    place(x, z, 0, at); const l = Math.hypot(at.x, at.z); if (l > 0.86) at.multiplyScalar(0.86 / l); u.uFrom.value.set(at.x, at.z); opens = 1; eye.at.set(at.x * 0.2, 0.2, at.z * 0.2);
    const l0 = plan.lines[0].find(c => c.look)?.look; if (l0) { place(l0.at[0], l0.at[1], 0, want.at); want.d = l0.d * free.near; want.pitch = tilt(l0, c); want.yaw = l0.yaw ?? want.yaw; eye.yaw = want.yaw - 30; } if (BEATS[id]?.[0].line === 0 && greatOf(plan, id)?.stays) { want.yaw = near180(home_() + BEATS[id][0].yaw, want.yaw); eye.yaw = want.yaw - 30; } bay.turn(eye.yaw + 9);      // (the doors to the apron behind it)
  }
  // How steeply the eye looks at a passage: low, so that what stands on the table stands, and the room behind it; lowest on a foe. Where a hillside would then be in the way, higher until it is not.
  const lone = c => c?.side === 'foe' && c.units && (c.units.n ?? 1) === 1;
  function tilt(l, c) { const p = l.pitch ?? 31, low = lone(c) ? 4 + p * 0.52 : c?.side === 'me' ? 9 + p * 0.6 : 7 + p * 0.6, at = place(l.at[0], l.at[1], heightAt(l.at[0], l.at[1]) + (c?.units?.h ?? 60), new V()); at.y = Math.min(at.y, 0.3); return clear_(at, l.d * free.near, l.yaw ?? want.yaw, low); }
  function clear_(at, d, yaw, low) {
    if (!(plan.span > 0)) return low; let need = low; const a = yaw * Math.PI / 180;
    for (let i = 1; i <= 12; i++) { const s = d * i / 13, x = at.x + Math.sin(a) * s, z = at.z + Math.cos(a) * s; if (x * x + z * z > 1) break; const h = heightAt(plan.centre[0] + x / K(), plan.centre[1] + z / K()) * K() * u.uRise.value - at.y; need = Math.max(need, Math.atan2(h + 0.015, s) * 180 / Math.PI + 1.5); }
    return Math.min(need, Math.max(low, 44));
  }
  function open(m) {
    if (!ready_(m)) return false; wantFigures(figuresOf(plan, m.id)); bay.load(); bay.s.uRain.value = { storm: 1, overcast: 0.7, front: 0.85 }[m.sky] ?? 0; namesIn(tagsHome); id = m.id; last = m; telling = null; clear();
    u.uCloud.value = plan.lines.some(l => l.some(isSky)) ? 0 : { overcast: 0.6, storm: 1.1, mist: 0.45, front: 0.8 }[m.sky] ?? 0; cloud.position.y = clamp((m.sky === 'mist' ? 260 : 3300) * K() * u.uRise.value, 0.03, 0.36); stormy = m.sky === 'storm' || m.place === 'The open sea';
    pace_.open(); extras(m); u.uGrow.value = 0; clock = 0; rang = -9; if (!seen) chime('tableWake'); begin(m); if (seen) { seen = false; next(0); end(); stand_(); } else wide_();
    return true;
  }
  // What the plain sheet says of a rival (his badge, what he flies) or of the day (its rule, the week's strip) stands over the objectives; the week's only where there is room.
  function extras(m) {
    const facts = D.getElementById('br-facts'), from = D.getElementById('br-words'); if (!facts || !from) return; let more = D.getElementById('br-more');
    if (!more) { more = D.createElement('div'); more.id = 'br-more'; facts.prepend(more); } more.textContent = ''; more.hidden = !m.rival && !m.daily; if (more.hidden) return;
    const face = from.querySelector('.m-face'), week = from.querySelector('.m-week'); if (m.rival && face) more.append(face.cloneNode(true)); if (m.daily) { const p = D.createElement('p'); p.className = 'rule'; p.textContent = m.blurb; more.append(p); if (week) { const w = week.cloneNode(true); more.append(w); requestAnimationFrame(() => { w.hidden = facts.scrollHeight > facts.clientHeight + 1; }); } }
  }
  let words = [], lens = [];
  function begin(m) {
    clear(); play.fresh(); dressSteps(); cues = []; words = linesOf(m).map(k => [k, WORDS[k]?.text ?? k, WHO[WORDS[k]?.who] ?? SPEAKERS[WORDS[k]?.who] ?? 'Sundial']); lens = words.map(w => 1.2 + w[1].length / 14.5); line = -1; at = 0; dur = 1; waited = 0; spoken = false; over = false; want.at.set(0, 0, 0); want.d = 3; const f = plan.lines[0]?.find(c => c.look)?.look; want.yaw = (f?.yaw ?? 0) - 6; want.pitch = 27; lensTo = 1;
    hand.yaw = hand.pitch = hand.zoom = 0; said(''); if (skip) skip.textContent = 'Skip'; show(0);
  }
  const said = t => { if (cap && cap.textContent !== t) { cap.textContent = t; const who = words[clamp(line, 0, words.length - 1)]?.[2] ?? 'Sundial'; if (cap.dataset.who !== who) cap.dataset.who = who; } };
  function show(k) { const L = steps?.children ?? []; for (let i = 0; i < L.length; i++) L[i].classList.toggle('wait', k < 0.12 + 0.72 * (i + 1) / L.length && !pick); }
  // what the eye has to hold from this cue to the next one that moves it
  const P3 = (x, z, h) => stand(x, z, h), greatPts = c => { const G = plan && !telling && greatOf(plan, id); if (!G || !(G.cues.includes(c) || (G.stays && c.note && hot.test(c.note))) || !figure(G.name)) return null; const p = placeOf_(G), f = figure(G.name), S = long_(G), y = p.y + f.high * S, out = G.stays ? [] : pointsOf(c, P3, K()), q = facing((G.face ??= want.yaw * Math.PI / 180)); for (const w of [-0.55, 0, 0.55]) for (const [a, b] of [[0.5, 0], [-0.5, 0], [0, 0.5 * f.wide], [0, -0.5 * f.wide]]) { const t = q + w, X = (a * Math.cos(t) + b * Math.sin(t)) * S, Z = (-a * Math.sin(t) + b * Math.cos(t)) * S; out.push(new V(p.x + X, p.y + (y - p.y) * 0.8, p.z + Z), new V(p.x + X, p.y, p.z + Z)); } out.push(new V(p.x, y, p.z)); return out; }, points = list => list.flatMap(c => greatPts(c) ?? (c.tale || c.told || c.best ? (c.tale && tale ? [...tale.heart, ...tale.spots, ...(tale.long ? [tale.long.at] : []), ...(plan.goal ? [place(plan.goal[0], plan.goal[1])] : [])] : []) : [...pointsOf(c, P3, K()), ...(c.ring || c.sites ? summit(c.ring?.at ?? [c.sites[0][1], c.sites[0][2]], c.ring?.r ?? 1500) : [])]));
  // the highest ground about a place that is spoken of: a mountain is not to lose its head over the edge of the screen
  function summit(q, r) { let top = 60, x = 0, z = 0; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const X = q[0] + i * r * 0.32, Z = q[1] + j * r * 0.32, h = heightAt(X, Z); if (h > top) { top = h; x = X; z = Z; } } return top > 60 ? [place(x, z, top)] : []; }
  const round_ = y => { while (y - want.yaw > 180) y -= 360; while (y - want.yaw < -180) y += 360; return want.yaw + clamp(y - want.yaw, -80, 80); };      // (never more than that round at once: where a page of cues asks for the other side, the eye goes part of the way)
  const level_ = P => { let lo = 9, hi = 0; for (const p of P) { lo = Math.min(lo, p.y); hi = Math.max(hi, p.y); } return P.length ? clamp((lo + hi) / 2, 0, 0.55) : 0; };      // (how high the eye aims: among mountains what is spoken of lies half a table's height up)
  // The shots at the great foes, by hand (src/briefing-beats.js): which one now; and each frame where the eye wants to be in it.
  const beat_ = () => { if (telling || over || pick || !id || !BEATS[id] || !plan) return null; const G = greatOf(plan, id); return G?.stays && figure(G.name) ? beatAt(id, line, clamp(at / dur, 0, 1)) : null; };
  // (the line he flies in on, seen from behind him: the shots count from there)
  const ways_ = () => plan.lines.flat().filter(c => c.side === 'me' && c.path).at(-1)?.path, home_ = () => { const G = placeOf_(greatOf(plan, id)), q = ways_()?.[0], p = q ? place(q[0], q[1]) : null; return p && Math.hypot(p.x - G.x, p.z - G.z) > 0.1 ? Math.atan2(p.x - G.x, p.z - G.z) * 180 / Math.PI : plan.lines.flat().find(c => c.look)?.look.yaw ?? 0; };
  const near180 = (y, to) => y - 360 * Math.round((y - to) / 360), shotAt = { at: new V(), d: 2, yaw: 0, pitch: 0 };
  function shoot(b) {
    const G = greatOf(plan, id); G.face ??= home_() + 45; const P = greatPts(G.cues[0]), g = placeOf_(G); if (!P) return; const yaw = near180(home_() + b.yaw, want.yaw);
    if (b.on === 'him') { const W = ways_(); if (W) { const w = W[W.length - 1], a = W[Math.max(0, W.length - 2)], p = stand(w[0] + (a[0] - w[0]) * 0.4, w[1] + (a[1] - w[1]) * 0.4, 0), r = Math.hypot(p.x - g.x, p.z - g.z), s = clamp(r, 0.42, 0.62) / Math.max(r, 1e-3); P.push(new V(g.x + (p.x - g.x) * s, clamp(p.y, 0.05, 0.2), g.z + (p.z - g.z) * s)); } }
    seg = { shot: b, t: 0, yaw, box: P, near: 1, pts: [], age: 0, great: b.on !== 'him' }; lensTo = b.lens ?? 1.1; shotAt.at.copy(want.at); shotAt.d = 1.2 * free.near;
  }
  function shooting(dt) {
    const s = seg, b = s.shot, S = shotAt; s.t += dt; S.yaw = s.yaw + b.turn * 9 * (1 - Math.exp(-s.t / 9)); S.pitch = b.pitch + (b.rise ?? 0) * (1 - Math.exp(-Math.max(0, s.t - (b.hold ?? 0)) / 3.5)); const low_ = S.pitch; S.at.copy(want.at); frame(S, s.box, free, b.fill * (1 + (b.push ?? 0) * Math.min(1.4, s.t / 10)), b.lift ?? 0, s.t <= dt ? 24 : 5);
    // (over the ground, and over the rim and its projectors where it stands outside them; and no hillside in the way)
    { const a = S.yaw * Math.PI / 180, x = S.at.x + Math.sin(a) * S.d, z = S.at.z + Math.cos(a) * S.d, r = Math.hypot(x, z), low = r < 1 ? floor_(x, z) + 0.085 : r < 1.34 ? 0.15 : 0.06; S.pitch = Math.max(low_, Math.asin(clamp((low - S.at.y) / S.d, -0.6, 0.6)) * 180 / Math.PI); S.pitch = clear_(S.at, S.d, S.yaw, S.pitch); }
    want.at.copy(S.at); want.d = S.d; want.yaw = S.yaw; want.pitch = S.pitch;
  }
  function glance(c, rest) {
    if (pick || beat_()) return;      // (he is looking at an objective: the eye goes on with the words when he lets it go)
    { const G = greatOf(plan, mid_()), P = G?.stays && G.cues.includes(c) ? greatPts(c) : null; if (P) { const l = c.look; want.at.copy(placeOf_(G)); want.at.y += figure(G.name).high * long_(G) * 0.4; want.d = 1.05 * free.near; lensTo = 1.26; if (l?.yaw != null) { want.yaw = round_(l.yaw); } want.pitch = clear_(want.at, want.d, want.yaw, clamp((l?.pitch ?? 24) * 0.5, 11, 16)); seg = { near: 0.62, pts: P, age: 0, great: true }; for (let i = 0; i < 14; i++) fit(want, P, free, seg.near); return; } }      // (the great one by itself: as large as the free part takes)
    if (!c.look) { seg ??= { near: 2.6, pts: [], age: 0 }; seg.pts.push(...points([c])); return; }
    const l = c.look, till = rest.findIndex(r => r.look), near_ = q => (l.d < 1 && q.strike ? { ...q, strike: { ...q.strike, from: [0, 1].map(i => q.strike.at[0][i] + (q.strike.from[i] - q.strike.at[0][i]) * 0.3) } } : q), P = points([c, ...(till < 0 ? rest : rest.slice(0, till))].map(near_));      // (looked at from close by: the place, not all the way that the blow comes from)
    place(l.at[0], l.at[1], 0, want.at); want.d = l.d * free.near; want.pitch = tilt(l, c); lensTo = lone(c) ? 1.24 : 1; if (l.yaw != null) { want.yaw = round_(l.yaw); }
    if (great?.G.stays && great.g && !l.on && Math.hypot(great.G.at.x - want.at.x, great.G.at.z - want.at.z) < 0.75) P.push(...greatPts(great.G.cues[0])); want.at.y = level_(P); seg = { near: l.d * 0.86, pts: P, age: 0, on: l.on }; for (let i = 0; i < 6; i++) fit(want, P, free, seg.near);
  }
  // (a passage may ride with a flight: the eye keeps it, and a little round it, in sight; while the flight is out, and begins again, it waits)
  function ride(g) { const p = g.position, w = 0.12; if (g.userData.seen < 0.4) return; for (let i = 0; i < 4; i++) { const o = seg.pts[i] ??= new V(); o.set(p.x + (i === 0 ? w : i === 1 ? -w : 0), p.y, p.z + (i === 2 ? w : i === 3 ? -w : 0)); } seg.pts.length = 4; }
  function next(i) { tour = null; line = i; at = 0; cues = [...(plan.lines[i] ?? [])]; dur = lens[i] ?? 3; }
  const take = (still, all = still) => { const c = cues.shift(); glance(c, cues); if (!marks.some(m => m.c === c)) bring(c, still, all); };      // (still: without a sound; all: everything there at once)
  // One of the objectives in the list, looked at: what it is about comes up if it has not yet, the eye goes there, a ring closes on it and the rest stands back. Again, or left alone, and the eye goes on as before.
  let pick = null; const lists = () => [...(steps?.children ?? [])], aimRing = ringOf(1, COLOUR.goal, u, -1, 0.02); aimRing.visible = false; aimRing.renderOrder = 13; root.add(aimRing);
  function choose(i, from = 'tap') {
    if (!plan || telling || !on_ || shut || !lists()[i]) return; if (pick?.i === i) return; const L = plan.aims?.[i] ?? [], was = line; pick = null; play.stop();
    for (const c of L) if (!marks.some(m => m.c === c)) { line = Math.max(0, plan.lines.findIndex(l => l.includes(c))); bring(c, true, true); } line = was;
    pick = { i, from, age: 0, set: new Set(L), near: 1 }; tour && (tour.t = 0); lists().forEach((e, k) => { e.classList.remove('wait'); e.classList.toggle('on', k === i); e.setAttribute('aria-pressed', String(k === i)); }); hand.yaw *= 0.3; hand.pitch *= 0.3; hand.zoom = 0; chime('tableScan', 0.5);
    const P = points(L); if (!P.length) { seg = { near: 2.1, pts: points(plan.lines.flat()), age: 0 }; return; }
    let x0 = 9, x1 = -9, z0 = 9, z1 = -9; for (const p of P) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); } const l = plan.lines.find(l => l.includes(L[0])), k = l.indexOf(L[0]), look = [...l.slice(0, k + 1)].reverse().find(c => c.look)?.look, r = Math.hypot(x1 - x0, z1 - z0) / 2;
    want.at.set((x0 + x1) / 2, level_(P), (z0 + z1) / 2); want.d = 1; if (look?.yaw != null) { let y = look.yaw; while (y - want.yaw > 180) y -= 360; while (y - want.yaw < -180) y += 360; want.yaw += clamp(y - want.yaw, -80, 80); } want.pitch = clamp(look?.pitch ?? 30, 24, 36); lensTo = 1.12;
    const flies = L.some(c => c.units && !c.units.still), y0 = Math.min(...P.map(p => p.y)); seg = { near: clamp(r * 2.6, flies ? 1.3 : 0.75, 1.6), pts: P, age: 0 }; for (let n = 0; n < 6; n++) fit(want, P, free, seg.near); aimRing.position.set((x0 + x1) / 2, Math.max(0.006, y0), (z0 + z1) / 2); pick.r = !flies && r < 0.13 ? Math.max(r + 0.045, 0.085) : 0; const c = COLOUR[L[0].side] ?? COLOUR.goal; aimRing.material.uniforms.uCol.value.set(...c); u.uCall.value.set(c[0] * 0.8, c[1] * 0.8, c[2] * 0.8, 1);
  }
  function release() {
    if (!pick) return; pick = null; lists().forEach(e => { e.classList.remove('on'); e.setAttribute('aria-pressed', 'false'); }); if (!plan) return; if (tour) { tour.i = -1; tour.t = 0; tour.again = true; tour.fresh = 0; }
    if (over || line < 0) { whole(); return; } const l = plan.lines[line]; let k = l.length - cues.length - 1; while (k > 0 && !l[k].look) k--; if (l[k]?.look) glance(l[k], l.slice(k + 1)); else whole();
  }
  // (a finger on it, and again to let it go; with a controller or the keys the eye follows the ring: along the list left and right go to the next, as up and down do)
  steps?.addEventListener('focusin', e => { const i = lists().indexOf(e.target.closest?.('li')); if (i >= 0 && (e.target.classList.contains('navfocus') || e.target.matches?.(':focus-visible'))) choose(i, 'ring'); });
  steps?.addEventListener('focusout', () => { if (pick?.from === 'ring') setTimeout(() => { if (pick?.from === 'ring' && !steps.contains(D.activeElement)) release(); }, 60); });
  steps?.addEventListener('click', e => { const i = lists().indexOf(e.target.closest?.('li')); if (i < 0) return; game.sound?.click?.(); if (pick?.i === i && pick.age > 0.5) release(); else choose(i); });
  steps?.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { const i = lists().indexOf(e.target); if (i >= 0) { e.preventDefault(); if (pick?.i === i && pick.age > 0.5) release(); else choose(i); } } });
  // the objectives stand as large as all of them fit into the room they have (index.html: four sizes)
  function fitSteps() { const f = D.getElementById('br-facts'); if (!steps?.dataset || !(f?.clientHeight > 40)) return; for (let i = 0; i < 4; i++) { steps.dataset.fit = i; if (f.scrollHeight <= f.clientHeight + 1) break; } }
  function dressSteps() { if (!steps?.dataset) return; steps.dataset.strip = ''; for (const e of lists()) { e.setAttribute('role', 'button'); e.setAttribute('tabindex', '0'); e.setAttribute('aria-pressed', 'false'); } }

  // the end of it: everything there at once, and the eye goes slowly round it all
  function rest() { over = true; if (tale) { const c = COLOUR[against?.won === false ? 'foe' : 'goal']; u.uCall.value.set(c[0], c[1], c[2], 1); chime('tableScan', 0.6);      // (all told: the rim says once how it ended; what he brought down lights up once more, one after another, and his longest shot is named)
      tale.call((i, n) => { if (shut) return; if (n > 0) { chime('tableHit', 0.26); return; } chime('markGoal', 0.7); const m = { c: { tale: 1 }, dim: 1, off: 0, age: 0, parts: [], names: [], side: 'goal', line, born: clock }; marks.push(m); name(m, plan.longest.text, [tale.long.at]); due = 0; }); }
    hand.still = Math.min(hand.still, 9); dressSteps(); show(1); if (skip) skip.textContent = 'Replay'; const every = plan.lines.flat(); tour = { i: -1, t: 0, next: 0, run: 0, fresh: 0, stops: every.flatMap((c, i) => { if (!c.look) return []; const till = every.findIndex((r, k) => k > i && r.look); return [[c, every.slice(i, till < 0 ? undefined : till)]]; }) }; before(); if (!pick) whole(); }
  // (a mission he has won before: his best way through it lies on the table too, thin and amber, when all has been said)
  function before() {
    const b = id && !tale ? unpack(kept()[id]) : null; if (!b) return; const P = [], runs = []; for (const q of b.way) { const v = flew(q[0], q[1], q[2]); if (v.x * v.x + v.z * v.z < 0.93) P.push(v); else if (P.length) runs.push(P.splice(0)); } if (P.length) runs.push(P);
    const longest = runs.filter(r => r.length > 5).sort((a, b) => b.length - a.length)[0]; if (!longest) return; const m = { c: {}, dim: 1, off: 0, age: 0, parts: [], names: [], side: 'goal', line, born: clock }, w = pathOf(longest, true), r = ribbons([w.c], [1.5, 0.82, 0.26], u, { w: 1.1, dash: 0.03 });
    root.add(r); m.parts.push({ g: r, set: (k, age) => { r.material.uniforms.uShow.value = ease(age / 2.5); r.material.uniforms.uOn.value = k * 0.42; } }); marks.push(m); name(m, 'Your best', [along(w, 0.5, new V())]);
  }
  function whole() { seg = { near: tale ? 1.2 : 2.1, pts: points(plan.lines.flat()), age: 0 }; want.pitch = tale ? 38 : 25; want.at.y = tale ? 0 : level_(seg.pts); lensTo = 1; if (!tale) return;
    let x0 = 9, x1 = -9, z0 = 9, z1 = -9; for (const p of seg.pts) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); } want.at.set((x0 + x1) / 2, 0, (z0 + z1) / 2); want.d = seg.near * free.near; }      // (what he flew round in the middle of its room)
  // ...and then, for as long as he sits there and leaves it alone, back to one place after another, and to all of it again
  let tour = null;
  function wander(dt) {
    if (!tour || play.on || pick || pts.size || tale) return; if (tour.fresh != null) { if (!(hand.still > 1.2 && ground.whole && (tour.fresh += dt) > (tour.again ? 1.9 : 1.5))) return; if (plays() === null) return; tour.fresh = null; tour.t = 0; return; }      // (all of it in sight for a moment, and then it plays)
    if (hand.still < 7) return; const few = tour.stops.length < 2; if ((tour.t += dt) < (few ? 16 : tour.i < 0 ? 4.5 : 7.5)) return; tour.t = 0; if (few) { tour.fresh = 0; return; }
    if (tour.run >= 2 || tour.next >= tour.stops.length) { if (tour.next >= tour.stops.length) tour.next = 0; tour.run = 0; tour.i = -1; tour.again = true; tour.fresh = 0; whole(); return; } tour.i = tour.next++; tour.run++; const [c, l] = tour.stops[tour.i], yaw = want.yaw; glance(c, l.slice(1)); if (Math.abs(want.yaw - yaw) > 70) want.yaw = yaw + Math.sign(want.yaw - yaw) * 70;
  }
  // The plan plays: his aircraft, what is hit, and home (src/briefing-play.js); the eye goes with him, nearer than the whole, and the objective he is at lights up in the list.
  function plays() {
    if (!last || telling || fall || shut) return false; const texts = shownOf(last).map(q => String(q.goal ?? q.plan ?? '')), hold = marks, home = texts.findLastIndex?.(t => /home|back to|get out|out to sea|see them out/i.test(t)) ?? -1;
    try { const r = play.start({ u, root, UNIT, K, plan, marks: hold, great, eye, texts, home, kindMe: kindOf({ units: { shape: 'me' } }), floor: floor_, on: (x, z, h) => stand(x, z, h), along, chime, list: i => lists().forEach((e, k) => e.classList.toggle('on', k === i)), back(m) { m.back = clock; }, done() { if (tour) tour.t = 0; whole(); } }); if (!r) return r; } catch (e) { console.error('The plan could not be played:', e); play.stop(); return false; }
    seg = { near: play.script.boss ? 0.8 : 1.12, pts: play.points(), age: 0, play: true, great: !!play.script.boss }; want.pitch = play.script.boss ? 19 : 25; lensTo = 1; return true;
  }
  function end() { while (line < plan.lines.length) { while (cues.length) take(true); if (line >= plan.lines.length - 1) break; next(line + 1); } said(words[words.length - 1]?.[1] ?? ''); rest(); }
  function follow(dt) {
    if (over) { if (words.length) said(words[words.length - 1][1]); return; }
    // the voice leads where there is one; where there is none (no sound, or the radio off) the lines run by themselves
    const cur = game.sound?.radio?.cur, i = cur?.key ? words.findIndex(w => w[0] === cur.key) : -1, wait = game.sound?.radio?.queue?.some?.(q => words.some(w => w[0] === q.key));
    waited += dt; at += dt;
    if (i >= 0 && i !== line) { while (line >= 0 && cues.length) take(true); next(i); spoken = true; }
    if (i >= 0 && i === line) dur = Math.max(2, cur.end - cur.from);
    else if (line < 0) { if (waited > (wait ? 6 : 0.9)) next(0); }
    else if (at > dur + 0.5 && !(wait && at < dur + 6)) { if (line < plan.lines.length - 1) next(line + 1); else rest(); }
    if (line >= 0 && !over) {
      const f = at / dur; while (cues.length && cues[0].t <= f) take(marks.length === 0, false); { const b = beat_(); if (b && seg?.shot !== b) shoot(b); }
      const t = words[line]?.[1] ?? ''; said(t.slice(0, Math.ceil(t.length * clamp(f * 1.12, 0, 1)))); show((line + clamp(f, 0, 1)) / plan.lines.length);
    }
  }
  skip?.addEventListener('click', () => { game.sound?.click?.(); const m = game.missions?.briefed; if (!plan || !m) return; const s = game.sound; if (over) { begin(m); (m.rival || m.daily ? [] : m.brief).forEach((k, i) => s?.say?.(k, { pri: 5, wait: 0.4 + i * 0.1, ttl: 40, every: 0 })); } else { if (Array.isArray(s?.radio?.queue)) s.radio.queue.length = 0; if (s?.radio?.cur) s._cut?.(s.radio); if (line < 0) next(0); end(); } });

  // ---- a finger turns it, two bring it nearer
  const pts = new Map(), spread = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); }, deb = D.getElementById('mission-debrief');
  for (const p_ of [page, deb, D.getElementById('af-path')]) {
    p_?.addEventListener('pointerdown', e => { if (!on_ || e.target.closest(p_ === deb ? 'button,.col,.db-table:not([hidden])' : 'button,li')) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); p_.setPointerCapture?.(e.pointerId); if (pts.size === 2) hand.two = spread(); });
    p_?.addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; hand.still = 0; if (pts.size === 2) { const d = spread(); hand.zoom = clamp(hand.zoom + Math.log(hand.two / Math.max(d, 20)), -1.1, 0.7); hand.two = d; } else { hand.yaw -= dx * 0.32; hand.pitch = clamp(hand.pitch + dy * 0.2, -22, 48); } });
    for (const t of ['pointerup', 'pointercancel']) p_?.addEventListener(t, e => pts.delete(e.pointerId));
    p_?.addEventListener('wheel', e => { if (on_) hand.zoom = clamp(hand.zoom + e.deltaY * 0.001, -1.1, 0.7); }, { passive: true });
  }

  // ---- the flight just flown, told again behind the debrief, where its flat chart would be (`?review=0`: never)
  const log = new FlightLog(); let reviews = !/[?&]review=0/.test(globalThis.location?.search ?? ''), telling = null;
  let duel = null; const foeOf = () => { const E = game.combat?.enemies; if (E) for (let i = 0; i < E.length; i++) if (E[i].alive && (E[i].ace || E[i].kind === 'ace')) return E[i].pos; return null; };      // (a rival: his way is written down beside ours)
  // (free flight is told too, on the page at its end: menu-after.js)
  const FREE = 'free flight', after = D.getElementById('after'); on('begin', o => { const k = o?.mode ?? 'free'; if (k !== 'mission') { log.clear(k === 'free' ? FREE : null); duel = null; } }); on('wave', n => { if (game.started && log.id === FREE) log.wave(n, game.flight?.pos); });
  on('mission:start', m => { log.clear(m?.id ?? null); duel = m?.rival ?? null; });
  on('frame', dt => { if (game.started && log.id && dt > 0 && !game.paused && !game.replay?.on && !game.combat?.player?.dead) log.look(Math.min(dt, 0.1), game.flight.pos, duel ? foeOf() : null); });
  on('tick', () => { if (log.id) log.speed(game.flight?.speed ?? 0); });
  on('kill', (left, how, e) => { if (game.started && log.id) log.fell(e?.pos, e?.kind ?? e?.site ?? null, how === 'friend' ? 'friend' : 'foe', how === 'gun' || how === 'friend' || !e?.pos ? 0 : game.flight.pos.distanceTo(e.pos)); });
  on('down', () => { if (game.started && log.id) log.fell(game.flight?.pos, 'me', 'me'); });
  on('hit', (damage, why, light) => { if (game.started && log.id && !light && damage < 100) log.hit(game.flight?.pos); });
  // his best flight at each mission is kept (a kilobyte each, in the game's own store) and flies beside him the next time it is told
  const BEST = 'ways'; let against = null; const kept = () => { try { return JSON.parse(game.store?.get?.(BEST, '') || '{}') ?? {}; } catch { return {}; } };
  on('mission:end', r => { against = null; if (!r?.id || r.id !== log.id || !storyOf(r.id)) return; const own = !r.daily && !duelOf(r.id), all = own ? kept() : {}, was = all[r.id];      // (not the day's, which is another one tomorrow, nor a duel's, where the rival flies beside him)
    against = { id: r.id, was: unpack(was), won: r.won }; if (own && r.won && !r.resumed && r.score > (was?.s ?? 0)) { const p = pack(log); if (p) { all[r.id] = { ...p, s: r.score }; try { game.store?.set?.(BEST, JSON.stringify(all)); } catch { /* full: no matter */ } } } });
  const namesIn = to => { if (tags && to?.prepend && tags.parentElement !== to) to.prepend(tags); };      // (the names stand in the page that is up)
  function review(from = log, goal = null) {
    lie = lieOf(storyOf(from.id) ?? (game.areas?.at ? { area: game.areas.at } : null));
    const p = reviewOf(from, goal, 0, heightAt, against?.id === from.id ? against.was : null, duelOf(from.id)), key = `review ${from.id} ${from.time}`; if (!p) return false; if (p.goal) { const m = storyOf(from.id); if (m?.place) p.lines[0].splice(1, 0, { t: 0, note: m.place, at: p.goal }); } clear(); plan = p; id = null; wantFigures([...new Set([kindOf({ units: { shape: 'me' } }), ...(duelOf(from.id) ? [`jet-${duelOf(from.id).jet}`] : []), ...p.lines[0][0].tale.falls.map(f => fallKind(f.kind)).filter(Boolean)])]); if (laid !== key || !ground.ready) { laid = key; lay_(p); } telling = key;
    pace_.open(); bay.load(); bay.s.uRain.value = 0; bay.turn(p.lines[0][0].look.yaw + 20); namesIn(from.id === FREE ? after : tagsHome); u.uCloud.value = 0; stormy = false; u.uGrow.value = 0; clock = 0; words = [['', '']]; lens = [p.seconds]; line = -1; at = 0; waited = 0; over = false; cues = []; want.at.set(0, 0, 0); want.d = 3; want.yaw = p.lines[0][0].look.yaw - 20; want.pitch = 40; hand.yaw = hand.pitch = hand.zoom = 0; stand_();
    { const q = p.lines[0][0].tale.way[0], at = flew(q[0], q[1], q[2]); u.uFrom.value.set(at.x, at.z); want.at.set(at.x * 0.5, 0, at.z * 0.5); want.d = 1.15 * free.near; eye.at.set(at.x * 0.45, at.y * 0.4, at.z * 0.45); eye.d = 1.05 * free.near; eye.yaw = want.yaw - 14; eye.pitch = 21; opens = 0.5; }      // (it begins behind him, where his way comes in, with what he flew to ahead, and follows)
    D.body.classList.add('holo'); chime('tableWake', 0.7); return on_ = true;
  }
  // (whose flights it tells: every mission's, the rivals' and the day's too; not where the picture has had to be made small, where the flat chart is the finer of the two)
  const tells = () => reviews && log.n > 8 && !!game.scenery?.heightAt && (game.perf?.step ?? 0) < 6 && (log.id === FREE || !!storyOf(log.id));
  function storyOf(id) { return id === 'daily' ? game.missions?.daily?.mission ?? null : missionOf(id) ?? [...EXTRAS, ...DUELS].find(m => m.id === id) ?? null; }
  const duelOf = id => { const r = DUELS.find(m => m.id === id)?.rival; return r ? { name: r.name, jet: r.aircraft } : null; };
  const goalOf = id => { const m = storyOf(id); return m ? spotOf(m) : null; };
  let bare = false, on_ = false, gone = 0, seen = false, asked = 0, whose = null, has = false;    // (`seen`: come back to from choosing the aircraft, it is all there at once and not read out again)
  // Left, or launched from, while it is still being read out: the voice stops with it (it went on over the list, line after line).
  function quiet() { const s = game.sound, r = s?.radio, own = k => !!k && words.some(w => w[0] === k); if (!r || telling) return; if (Array.isArray(r.queue)) r.queue = r.queue.filter(q => !own(q.key)); if (own(r.cur?.key)) s._cut?.(r); }
  // Is there a table to show now? (asked every frame by main.js; the first yes for a mission sets it up, and for a moment after the last yes it goes out)
  function ready() {
    if (fall) return true;
    const m = !game.started ? game.missions?.briefed : null; if (m && m !== whose) { whose = m; has = !!planOf(m, { x: 0, z: 0 }); }
    const yes = !!m && has && !!game.scenery?.heightAt && D.body.classList.contains('wayin');
    if (yes && (!on_ || id !== m.id) && !shaped(m, 14)) { if (!bare) { bare = true; shut = 0; clear(); telling = null; id = laid = lie = null; plan = { centre: [0, 0], span: 26000, goal: null, lines: [], aims: [] }; ground.bare(); said(''); stand_(); u.uGrow.value = 0; clock = 0; on_ = true; D.body.classList.add('holo'); } return true; }
    if (yes && (!on_ || id !== m.id)) { bare = false; shut = 0; try { on_ = open(m); } catch (e) { console.error('The table would not open:', e); on_ = false; id = m.id; plan = laid = null; } D.body.classList.toggle('holo', on_); }
    else if (!yes && telling && on_ && reviewing()) return true;
    else if (!yes && on_) { quiet(); on_ = false; id = null; telling = null; pts.clear(); for (const n of marks) for (const t of n.names) t.el.style.opacity = 0; D.body.classList.remove('holo'); shut = game.started || game.menus?.picking ? 0 : SHUTS;      /* (to the choice of the aircraft its picture melts into the hall's, src/menu-pages.js: the ground running in again was a white flash over the page) */ gone = performance.now(); if (shut) chime('tableOff'); if (!shut) clear(); }
    if (shut > 0 && performance.now() - gone > 900) { shut = 0; clear(); }      // (it went out under a page that hides it: nobody drew the end of it)
    if (!on_ && !shut && !game.started) { if (reviewing() && tells()) { try { review(log, goalOf(log.id)); } catch (e) { console.error('The flight could not be told:', e); reviews = false; on_ = false; telling = null; clear(); D.body.classList.remove('holo'); } } else ahead(); }
    return on_ || shut > 0;
  }
  const panel = D.getElementById('mission'), reviewing = () => !game.started && !game.replay?.on && (log.id === FREE ? !!after && !after.hidden : !!deb && !deb.hidden && !panel?.hidden && !!deb.offsetParent);
  // while the list stands there, the ground of the mission it shows is laid out, a little a frame
  // (and the shaders are sent to be compiled one a frame, from when the main menu comes up)
  const toCompile = []; scene.traverse(o => { if (o.material) toCompile.push(o); });
  let next_ = null;
  function ahead() {
    bay.hand();
    if (toCompile.length) { const o = toCompile.pop(); try { renderer.setRenderTarget(world.hdr); renderer.compile(o, cam, scene); renderer.setRenderTarget(null); } catch { toCompile.length = 0; } }
    if (++asked % 20 === 0 && game.scenery?.heightAt) { const b = [D.querySelector('#mission-rows .on'), D.querySelector('#ac-go')].find(x => x?.offsetParent), k = b?.dataset.mission ?? b?.dataset.extra; if (k) bay.load(); if (k && k !== laid) { const m = storyOf(k); next_ = m && !shaped(m, 0) ? m : null; if (m && !next_) try { ready_(m); } catch { laid = null; } } }
    if (next_ && shaped(next_, 8)) { asked = 19; next_ = null; }          // (its country's shape first, then its ground)
    if (laid) workFigures(1.5);
    if (laid && !ground.whole) { ground.work(5); const t = ground.sends(); if (t) try { renderer.initTexture?.(t); } catch { /* it goes with the first picture */ } }      // (sent while the list is still up)
    if (laid) ground.bakes(renderer);
  }
  // The launch (src/briefing-dive.js): what stands on the table goes out, the ground grows and brightens, and the eye falls to where he is going. Only where this mission's own ground still lies there.
  let fall = null, last = null, tall = 1;
  // `first`: the light the flight begins in (briefing-sky.js) and its heading: the land under him takes that light on as it comes up, and the eye turns that way as far as it can and levels out
  function plunge(m, secs, first = null) {
    if (!m || !plan || !ground.ready || (telling ? !on_ || log.id !== m.id : laid !== m.id + (m.daily?.key ?? ''))) return false; shut = 0; quiet(); if (pick) release();
    if (!on_) { clear(); id = m.id; u.uGrow.value = 0.3; box = null; measure(); eye.at.set(0, 0, 0); eye.d = 2.5 * free.near; eye.yaw = want.yaw; eye.pitch = 36; hand.yaw = hand.pitch = hand.zoom = 0; on_ = true; D.body.classList.add('holo'); }
    const g = plan.goal ?? plan.centre, to = place(g[0], g[1]), r = Math.hypot(to.x, to.z); if (r > 0.75) to.multiplyScalar(0.75 / r); to.y = Math.max(0, ground.height(to.x, to.z)) * K() * u.uRise.value;
    fall = { t: 0, secs, x: eye.at.x, y: eye.at.y, z: eye.at.z, d: eye.d * Math.exp(hand.zoom), yaw: eye.yaw + hand.yaw, pitch: clamp(eye.pitch + hand.pitch, 9, 84), to, room: { ...free }, turn: 16, level: !!first }; if (first) { const d = first.heading * 180 / Math.PI - fall.yaw; fall.turn = clamp(d - 360 * Math.round(d / 360), -75, 75); lightGround(first.sky, (fall.yaw + fall.turn) * Math.PI / 180 - first.heading, u); } hand.yaw = hand.pitch = hand.zoom = 0; return true;
  }
  function landed() { fall = null; tall = 1; u.uMelt.value = u.uSkyK.value = 0; sky_ = false; }
  function around(plain) { const d = u.uSky.value.image.data, F = THREE.DataUtils.toHalfFloat; for (let i = 0; i < d.length; i++) d[i] = F(Math.min(plain[i], 60000)); u.uSky.value.needsUpdate = true; sky_ = true; }
  function falls(dt) {
    if (!ground.whole) ground.work(6);          // (pressed before all of the ground was done: the rest of it is laid on as he falls)
    fall.t = Math.min(1, fall.t + dt / fall.secs); u.uGrow.value = Math.min(1, u.uGrow.value + dt * 3.5); const t = fall.t,      // (where the hall stood a moment ago the ground runs out from the middle)
      e = t * t * (3 - 2 * t), q = 1 - (1 - t) ** 3, F = fall, W = innerWidth, H = innerHeight; tall = 1 + 0.9 * t * t; u.uMelt.value = F.level ? ease((t - 0.10) / 0.72) : 0.4 * t * t; u.uSkyK.value = F.level && sky_ ? veil(t)[0] : 0; u.uGoal.value.set(F.to.x, F.to.z, u.uGoal.value.z);
    eye.at.set(F.x + (F.to.x - F.x) * q, F.y + (F.to.y * tall - F.y) * q, F.z + (F.to.z - F.z) * q); eye.d = F.d * Math.pow(0.27 / F.d, Math.pow(t, 1.9)); eye.yaw = F.yaw + F.turn * e; eye.pitch = F.pitch + (31 - F.pitch) * e; if (F.level) eye.pitch += (7 - eye.pitch) * ease((t - 0.42) / 0.58);      // (out of the fall and into level flight)
    const R = F.room; free.l = R.l * (1 - q); free.t = R.t * (1 - q); free.r = R.r + (W - R.r) * q; free.b = R.b + (H - R.b) * q;
  }
  // so much time goes by on the table; and the picture of it
  const spring = (v, k, to, now, dt, w, most = 1e9) => { pace[k] = clamp(pace[k] + (w * w * (to - now) - 2 * w * pace[k]) * dt, -most, most); return now + pace[k] * dt; };
  function step(dt) {
    clock += dt; ticks += dt; T.value = (T.value + dt) % 3600; bay.step(dt, T.value); if (wait_.length && ticks >= free_) sounds(...wait_.shift()); if (!plan) return;
    if (shut > 0) { shut -= dt; u.uGrow.value = Math.min(u.uGrow.value, Math.max(0, shut / SHUTS)); if (shut <= 0) { shut = 0; clear(); return; } }
    // (while the glass is still bare the eye stands still: the ground has most of the frame then. Half a second of thirty pictures instead of sixty, where nothing moves)
    else if (workFigures(3), ground.work(ground.ready ? 5 : opens >= 1 && clock < 5 ? 16 : 10)) u.uGrow.value = Math.min(1, u.uGrow.value + dt / OPENS);
    u.uEdge.value = (1 - (1 - u.uGrow.value) ** 1.45) * (1.62 + u.uFrom.value.length()); cloud.visible = u.uCloud.value > 0.01; glass.visible = !ground.ready; { const k = clamp((32 - eye.pitch - hand.pitch) / 7, 0, 1); bay.s.uGlass.value = k * lean_.beams; bay.glass.visible = k * lean_.beams > 0.004 && !(lie?.area && u.uGrow.value >= 1); }      // (from steeply above glass mirrors next to nothing: it is not drawn then)
   
    ground.land.scale.y = ground.lines.scale.y = ground.lamps.scale.y = tall;          // (how it rises out of the table: COMES in briefing-ground.js, point by point behind the light that runs out)
    if (ground.lid) { const q = ground.lid.until, up = telling || q != null && (over || line > q || line === q && at > 2.4) ? 0 : 1, L = u.uLid.value; L.x += clamp(up - L.x, -dt / 3.2, dt / 1.2); }          // (the cloud in the valleys thins out as he speaks of what lies under it)
    u.uScan.value = (T.value * 0.115 % 1.45) * 2.2 - 1.1; u.uFlash.value = stormy && Math.sin(T.value * 1.7) + Math.sin(T.value * 5.3) > 1.72 ? 0.5 + 0.5 * Math.sin(T.value * 60) : u.uFlash.value * 0.8;
    if (clock > 0.5 && !shut && !fall && (!telling || (ground.ready && u.uGrow.value > 0.3))) follow(dt);
    // the eye: to the place spoken of, slowly round it and slowly in, and wherever the hand has turned it
    try { const p = [...(navigator.getGamepads?.() ?? [])].find(g => g?.connected); if (p) { const x = p.axes[2] ?? 0, y = p.axes[3] ?? 0; if (Math.abs(x) + Math.abs(y) > 0.2) hand.still = 0; if (Math.abs(x) > 0.15) hand.yaw += x * dt * 80; if (Math.abs(y) > 0.15) hand.pitch = clamp(hand.pitch - y * dt * 45, -22, 48); } } catch { /* none */ }
    hand.still += dt; if (play.on && (shut || fall)) play.stop(); if (over && !shut) wander(dt); play.step(dt); if (play.on) { struck += ((play.dark ? 1 : 0) - struck) * Math.min(1, dt * 3); if (play.on) { seg.pts = play.points(); want.at.y = level_(seg.pts); } }
    if (!seg?.shot) want.yaw += dt * (over ? 3.4 : 1.9); if (seg?.shot) { seg.age += dt; shooting(dt); } else if (seg) { seg.age += dt; if (tale && !over) tale.window(tale.now, seg.pts); else if (seg.on && flights.has(seg.on)) { if (!seg.own) { seg.own = true; seg.pts = []; } ride(flights.get(seg.on)); } fit(want, seg.pts, free, seg.near * (1 - 0.07 * ease(seg.age / 9))); if (want.d > 1.9 * free.near) seg.far = true; }      // (`far`: what is spoken of takes the whole table, so no longer lens)
   
    for (let left = Math.min(dt, 0.2); left > 1e-6; left -= 0.034) { const d = Math.min(left, 0.034), w = seg?.shot && !play.on ? seg.shot.w * (opens > 0 ? 0.25 + 0.75 * ease((1 - opens) * 2.2) : 1) : play.on ? 1.9 : tour && (tour.i >= 0 || tour.again) ? 1.15 : opens > 0 ? (u.uGrow.value > 0 ? 0.35 + 1.2 * ease((1 - opens) * 2.2) : 0.12) : 1.55;      // (slower still as it wanders, and as it leaves the place it began at)
      eye.at.x = spring(0, 'x', want.at.x, eye.at.x, d, w); if (!fall) eye.at.y = spring(0, 'y', want.at.y, eye.at.y, d, w); eye.at.z = spring(0, 'z', want.at.z, eye.at.z, d, w); eye.d = spring(0, 'd', want.d, eye.d, d, w); eye.yaw = spring(0, 'yaw', want.yaw, eye.yaw, d, w * 0.92, 38); eye.pitch = spring(0, 'pitch', want.pitch, eye.pitch, d, w); lens_ = spring(0, 'lens', fall || seg?.far ? 1 : lensTo, lens_, d, w * 0.8); } free.f = free.f0 * lens_;      // (want.at.y: what hangs over the table is looked at where it hangs)
    if (opens > 0 && u.uGrow.value > 0) opens = Math.max(0, opens - dt / 4.6);
    if (fall) { falls(dt); api.launch?.paint(); }
    // (whoever speaks is to be seen on the rim: small bars of light all round it, as high as the letter he is at is loud)
    { const t = !over && !shut && !telling && line >= 0 ? words[line]?.[1] : null, c = t?.[Math.floor(t.length * clamp(at / dur, 0, 1) * 1.02)], loud = !c ? 0 : /[aeiouy]/i.test(c) ? 1 : /\w/.test(c) ? 0.6 : 0.1; u.uVoice.value += (loud - u.uVoice.value) * Math.min(1, dt * (loud > u.uVoice.value ? 18 : 9)); }
    u.uRed.value *= Math.exp(-dt * 3); u.uCall.value.w *= Math.exp(-dt * 1.5); const out = shut ? shut / SHUTS : fall ? 1 - ease(fall.t * 2.6) : 1;
    for (const m of marks) { m.age += dt; if (m.c.until && tagged.has(m.c.until)) { if (m.off >= 1) continue; m.off = Math.min(1, m.off + dt * 1.4); if (m.off >= 1) for (const p of m.parts) p.g.visible = false; } const k = ease(m.age * 1.7) * out * (1 - ease(m.off)) * (!play.on && m.hush < 1 ? m.hush = Math.min(1, m.hush + dt * 1.3) : m.hush ?? 1) * (m.back != null ? ease((clock - m.back) / 0.9) : 1); if (m.back != null && clock - m.back > 1) m.back = null; for (const p of m.parts) p.set(k, m.age); m.dim += ((pick && pick.set.size && !pick.set.has(m.c) ? 0.45 : seg?.great && !pick && great && m !== great.m && (m.c.units || m.c.path) ? 0.4 : 1) - m.dim) * Math.min(1, dt * 5);      // (while the great one has the eye to itself, what flies about it stands back)
      if (m.dim < 0.985) { let was = null; for (const p of m.parts) p.g.traverse(o => { const U = o.material?.uniforms; if (U?.uOn && U.uOn !== was) { was = U.uOn; (U.uDim ?? U.uOn).value = U.uDim ? m.dim : U.uOn.value * m.dim; } }); } }      // (a body and its edges have one uOn between them)
    if (pick) { pick.age += dt; const k = ease(pick.age * 1.5); aimRing.visible = pick.r > 0; aimRing.scale.setScalar(pick.r * (1.5 - 0.5 * k) || 1); aimRing.material.uniforms.uOn.value = k * 0.55 * out; if (pick.from === 'tap' && pick.age > (over ? 14 : 8) && hand.still > 5) release(); } else if (aimRing.visible && (aimRing.material.uniforms.uOn.value -= dt * 1.6) < 0.02) aimRing.visible = false;
  }
  // the part of the screen the page's words leave free: measured on the page when it has settled, and again when the screen is turned
  let free = { ...freeOf(844, 390) }, box = null, size = 0; free.f0 = free.f; const room_ = [D.getElementById('db-path')?.parentElement, D.getElementById('db-tabs'), D.getElementById('db-flown')], room2_ = [D.getElementById('af-path'), null, D.getElementById('af-flown')];      // (the debrief's own: the side its flat chart stands on; and free flight's)
  function measure() {
    if (fall) return; const W = innerWidth, H = innerHeight, now = W * 10000 + H + (telling ? 0.5 : 0); if (box && now === size && (box.n > 1 || clock < box.t)) return; size = now; free = freeOf(W, H, W < H && !telling ? D.getElementById('br-name')?.getBoundingClientRect?.().bottom || 0 : 0);      // (upright: under the mission's name, wherever the phone's own bar has pushed that)
    box = { n: (box?.n ?? 0) + 1, t: clock + 1 }; if (!telling) fitSteps(); free.f0 = free.f; free.f *= lens_;
    if (telling) { const [r, t, f] = (log.id === FREE ? room2_ : room_).map(e => e?.getBoundingClientRect?.()); if (r?.width > 80) { free.l = r.left; free.r = r.right; free.t = Math.max(r.top, t?.height ? t.bottom : 0) + 2; free.b = f?.height ? f.top - 4 : r.bottom - 26; if (free.b - free.t < 90) free.b = r.bottom; } return; }
    const c = cap?.getBoundingClientRect?.(), s = (D.getElementById('br-next')?.offsetParent ? D.getElementById('br-next') : D.getElementById('br-launch'))?.getBoundingClientRect?.(), f = steps?.getBoundingClientRect?.(); if (c?.height > 0) free.b = Math.min(free.b, c.top - 6); if (s?.width > 0) free.r = Math.min(free.r, s.right); if (W > H && f?.width > 0 && f.right < W * 0.5) free.l = Math.max(W * 0.3, f.right + 10);
  }
  function aim() {
    const W = world.width, H = world.height, sx = W / innerWidth, sy = H / innerHeight;
    let pitch = clamp(eye.pitch + hand.pitch, Math.min(eye.pitch, fall ? 5 : 9), 84) * Math.PI / 180; const yaw = (eye.yaw + hand.yaw) * Math.PI / 180, dist = eye.d * Math.exp(hand.zoom);
    cam.fov = Math.atan(Math.tan(free.fov * Math.PI / 360) / lens_) * 360 / Math.PI; cam.aspect = W / H; cam.setViewOffset(W, H, W / 2 - (free.l + free.r) / 2 * sx, H / 2 - (free.t + free.b) / 2 * sy, W, H); tmp.copy(eye.at);
    const stands = () => cam.position.set(tmp.x + Math.sin(yaw) * Math.cos(pitch) * dist, tmp.y + Math.sin(pitch) * dist, tmp.z + Math.cos(yaw) * Math.cos(pitch) * dist);
    // (never under the ground, nor so near that it cuts it)
    for (let i = 0; i < 90; i++) { stands(); const p = cam.position; if (p.x * p.x + p.z * p.z > 1.1 || !ground.ready || p.y > ground.height(p.x, p.z) * K() * u.uRise.value * tall + (fall ? 0.055 : 0.07)) break; pitch = Math.min(1.45, pitch + 0.0125); }
    cam.lookAt(tmp); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    RES.value.set(W, H).multiplyScalar(0.5 / sx); u.uPix.value.set(1 / W, 1 / H); u.uPx.value = 0.95 / sx; ground.lamps.material.uniforms.uDot.value = 2 * sx;
  }
  // (told to its end and left lying, it turns on at half the pictures a second, and after some minutes a quarter: a phone forgotten on this page is not to grow warm. A touch, and all of them are there)
  let owed = 0, turns = 0;
  // Should a phone not keep up, the table gives up a little at a time (src/briefing-pace.js: its picture's size, which main.js sets; the glow every second picture; from there on what is told here, each going out softly): the
  // glass's mirror, the beams and their dust, then the waves. And gives it back when there is room.
  const lean_ = { beams: 1, waves: 1, twin: 1 };
  function keepUp(dt) {
    const k = pace_.spare, go = (n, to) => { lean_[n] += clamp(to - lean_[n], -dt * 1.6, dt * 1.1); return lean_[n]; }, b = go('beams', k < 2 ? 1 : 0), t = go('twin', k < 1 ? 1 : 0); if (great?.twin) { great.twin.visible = t > 0.5 && bay.glass.visible && (great.k ?? 0) > 0.01; } u.uPlain.value = 1 - go('waves', k < 3 ? 1 : 0);
    bay.s.uBeam.value = b; bay.rays.visible = b > 0; ground.grains.visible = b > 0; ground.grains.geometry.setDrawRange(0, Math.ceil(b * ground.many));
  }
  // took: ms since the last frame began; work: of those, ms of the page's own script
  function draw(dt, took = dt * 1000, work = 0) {
    if (!shut && !fall) pace_.frame(took, work);      // (from the bare glass on)
    owed += dt; const rests = over && !shut && !pick && !play.on && hand.still > 25 && (!tour || tour.stops.length < 2 || tour.t > 4.5) ? (hand.still > 180 ? 4 : 2) : 1; if (++turns % rests) return; dt = owed; owed = 0;
    keepUp(dt); measure(); step(dt); if (!plan) return; ground.bakes(renderer); aim(); label(dt);
    const was = renderer.autoClear; renderer.autoClear = true; renderer.setRenderTarget(world.hdr); renderer.render(scene, cam); renderer.autoClear = false; world.finish?.(); renderer.setRenderTarget(null); renderer.autoClear = was;
    post.look(grade); const f = post.final.u; f.uSunGlare.value.set(0, 0, 0, 0); f.uHeat.value.w = 0; f.uStrain.value = 0; post.render(world.hdr, T.value, 1, pace_.glow > 1 && turns % 2 === 1);
  }
  // The names stand beside what they name, each on the end of a thin line: where, src/briefing-frame.js says a few times a second; in between they go with what they name.
  // (the mission's title and the line over it reach into the free part when they are long: asked of the page once a mission and a size of screen)
  let titled = '', title = []; function titles() { const key = `${id} ${innerWidth} ${box?.n ?? 0}`; if (key === titled || telling || !D.createRange) return telling ? [] : title; titled = key; title = ['br-sub', 'br-name'].flatMap(k => { const e = D.getElementById(k), r = e?.textContent ? D.createRange() : null; if (!r) return []; r.selectNodeContents(e); const q = r.getBoundingClientRect(); return q.width > 0 ? [{ x: q.left, y: q.top - 2, w: q.width + 10, high: q.height + 4, heavy: 900 }] : []; }); return title; }
  let names = [], due = 0, used = 0; const dots = [], blocks = [], spare = [], tmp3 = new V(), onScreen = (p, o) => { if (p.g) { tmp2.setFromMatrixPosition(p.g.matrixWorld); tmp2.y += p.up; } else tmp2.copy(p); tmp2.project(cam); o[0] = (tmp2.x * 0.5 + 0.5) * innerWidth; o[1] = (0.5 - tmp2.y * 0.5) * innerHeight; return o; };
  function label(dt = 0.016) {
    root.updateMatrixWorld(); leadN = 0; used = 0; dots.length = 0; names.length = 0; blocks.length = 0; if (great?.g && great.k > 0.3) { const G = great.g.userData; let n = 0; for (const v of G.spine) { const o = spare[used] ??= [0, 0]; used++; G.turn.localToWorld(tmp3.copy(v)).project(cam); o[0] = (tmp3.x * 0.5 + 0.5) * innerWidth; o[1] = (0.5 - tmp3.y * 0.5) * innerHeight; const c = n++ / 5 | 0; for (const k of [c - 1, c]) if (k >= 0 && k < 8) { const b = blocks[k] ??= { x: 1e9, y: 1e9, X: -1e9, Y: -1e9 }; b.x = Math.min(b.x, o[0]); b.X = Math.max(b.X, o[0]); b.y = Math.min(b.y, o[1]); b.Y = Math.max(b.Y, o[1]); } } for (const b of blocks) { b.w = b.X - b.x; b.high = b.Y - b.y; } } let newest = null; if (!over) for (const m of marks) if (m.line === line && m.names.length && m.k !== 0 && !m.c.weak && (!newest || m.born >= newest.born)) newest = m; const all = over || line < 0, under = innerWidth > innerHeight && page?.dataset?.tab === 'intel' ? 0.25 : 1;      // (under the Intel page they step back, as the names do)
    for (const m of marks) for (const t of m.names) { if (m.c.weak && m.k === 0) { t.gone = true; if (t.k < 0.02) { t.ok = false; names.push(t); continue; } } const size = t.main ? (m.line === line || over ? 2 : 1) : m === newest || (m.c.weak && m.k) || (pick && pick.set.has(m.c)) || play.on && play.names.has(m) ? 2 : over || m.line === line ? 1 : 0; if (size !== t.size) { t.size = size; t.el.classList.toggle('now', size === 2); t.el.classList.toggle('was', size === 0); t.w = 0; t.high = [15, 17, 21][size]; due = 0; } t.w ||= t.el.offsetWidth || 60; while (t.on.length < t.points.length) t.on.push([0, 0]); t.points.forEach((p, i) => { onScreen(p, t.on[i]); dots.push(t.on[i]); if (p.g?.userData.ends && t.m.k !== 0) for (const e of p.g.userData.ends) { const o = spare[used] ??= [0, 0]; used++; p.g.localToWorld(tmp3.copy(e)); onScreen(tmp3, o); dots.push(o); } }); t.gone = play.on ? !(play.names.has(m) || m.c.weak && m.k || t.main && play.script.boss) : pick ? !(pick.set.has(m.c) || pick.great && m.c.weak) : tale ? over && !!(m.c.best || m.c.old) : !all && m.line !== line && !t.main; names.push(t); }
    if ((due -= dt) <= 0) { due = 0.22; const now = names.filter(t => !t.gone && t.m.k !== 0), old = pick || play.on ? [] : names.filter(t => t.gone && t.m.k !== 0).sort((a, b) => (b.m.side === '') - (a.m.side === '') || b.m.line - a.m.line).slice(0, Math.max(0, (tale ? 7 : 4) - now.length));      // (of what was spoken of before, places first, no more than there is quiet for)
      now.sort((a, b) => (b.main ? 3 : b.size ?? 1) - (a.main ? 3 : a.size ?? 1)); blocks.push(...titles()); lay([...now, ...old], dots, free, blocks); now.push(...old); for (const t of names) if (!now.includes(t)) t.ok = false; }
    for (const t of names) {
      // (a new place near by it slides to; for one further off it goes out and comes up there)
      if (t.ok && t.k >= 0.05 && Math.abs(t.dx - t.sx) + Math.abs(t.dy - t.sy) > 40) t.hop = true;
      const h0 = t.on[t.hi ?? 0], fast = h0 && t.hx != null && Math.hypot(h0[0] - t.hx, h0[1] - t.hy) > 400 * dt; if (h0) { t.hx = h0[0]; t.hy = h0[1]; } if (t.ok && h0 && t.k > 0.3) { const X = h0[0] + t.sx, Y = h0[1] + t.sy; if (X < free.l - 18 || X + t.w > free.r + 18 || Y < free.t - 12 || Y + 17 > free.b + 14) t.hop = true; }      // (what it names goes by quickly, or takes it out of the free part: it goes out till that is over)
      const k = t.ok && !shut && !fall && !t.hop && !fast ? ease(t.m.age * 1.8 - 0.25) * (t.m.k ?? 1) * (1 - t.m.off) * (t.gone ? (pick || play.on ? 0 : 0.62) : 1) : 0; t.k += (k - t.k) * Math.min(1, dt * (k < t.k ? 11 : 6)); const h = t.on[t.hi ?? 0];
      if (t.ok && h) { if (t.k < 0.05) { t.sx = t.dx; t.sy = t.dy; t.hop = false; } else { if (t.wasHi !== t.hi && t.on[t.wasHi]) { t.sx += t.on[t.wasHi][0] - h[0]; t.sy += t.on[t.wasHi][1] - h[1]; } const e = t.hop ? 0 : 1 - Math.exp(-dt * 6.5); t.sx += (t.dx - t.sx) * e; t.sy += (t.dy - t.sy) * e; } t.wasHi = t.hi; }
      const o = Math.round(t.k * 25) / 25; if (o !== t.said) { t.said = o; t.el.style.opacity = o; } if (o < 0.02 || !h) continue;
      const x = clamp(h[0] + t.sx, 5, innerWidth - t.w - 5), y = Math.max(3, h[1] + t.sy), s = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; if (s !== t.far) { t.far = s; t.el.style.transform = s; }
      const c = COLOUR[t.m.side] ?? COLOUR[''], left = x + t.w / 2 > h[0], H = t.high ?? 17, [w, b] = [[0.7, 0.42], [0.85, 0.7], [1.25, 1.1]][t.size ?? 1]; if (!t.m.side && t.points[0].y < 0.05 && t.points.length === 1 && !t.m.c.h) { lead(left ? x : x + t.w, y + H, h[0], h[1], c, o * under * 0.35, 0.9); continue; }
      // (one line, to the nearest of what it names; on each of the others a ring)
      const fx = left ? x : x + t.w, fy = y + H; lead(fx, fy, left ? x + t.w : x, fy, c, o * under * 0.6 * b, w); let n = 0; for (const p of t.on) { if (n++ > 7) break; const l = Math.hypot(p[0] - fx, p[1] - fy); if (l > 330 || l < 5) continue; if (p === h) lead(fx, fy, p[0] + (fx - p[0]) * 5 / l, p[1] + (fy - p[1]) * 5 / l, c, o * under * 0.8 * b, w); dot(p[0], p[1], c, o * under * (p === h ? 0.9 : 0.6) * Math.min(1, b), t.weak ? 10.5 + 2 * Math.sin(T.value * 6) : 7); }      // (a weak place: a larger ring that beats)
    }
    leads.material.uniforms.uSize.value.set(innerWidth, innerHeight); for (const n of ['position', 'e', 'c']) lg.attributes[n].needsUpdate = true; lg.setDrawRange(0, leadN * 6);
  }
  on('begin', () => { ready(); clear(); play.drop(); bay.drop(); giveBack(); ground.drop(); laid = null; });      // (the figures, the ground and the room's two pictures are given back: asked for again as the next briefing opens)
  const api = { ready, draw, step, measure, play, plays, get laying() { return on_ && !shut && (bare || clock < 5 && !ground.ready); },      // (its ground is being laid out: main.js leaves the frame to it)
     scene, cam, ground, bay, label, aim, log, review, get reviews() { return reviews; }, set reviews(v) { reviews = !!v; }, again() { seen = true; }, choose, release, get pick() { return pick; }, retell() { if (telling && on_) review(log, goalOf(log.id)); }, get on() { return on_; }, get bare() { return bare && on_; }, get telling() { return !!telling && on_; }, get line() { return line; }, get over() { return over; }, get marks() { return marks.length; }, get names() { return names; }, get seg() { return seg; }, get free() { return free; }, finish: end, eye, want, hand, plunge, landed, around, grade, get pace() { return pace_; }, get lean() { return pace_.step; }, get mission() { return telling && on_ ? storyOf(log.id) : last; } };
  try { api.launch = installDive(api); } catch (e) { console.error('No dive into the table:', e); } return api;
}
