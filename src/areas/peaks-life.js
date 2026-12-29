// What goes about between the places of the Highstair (peaks-things.js builds those): the roads with their lorries, the cable lift, hay huts and goats, chamois on their ledges, eagles in the lift of the ridges and jackdaws round the towers, the line of
// four hundred lanterns over Lantern Saddle, and what is heard.
//   game.scenery.road      put(way, { s, v, load, side }) -> a lorry: { way, s, v (metres a second, under 0: back), x, y, z, h, on, stop }, driven by writing into it; drop(l), clear(), own(false): the country's own go home. Ways: WAYS in peaks-roads.js
//   game.scenery.lanterns  src/peaks-lanterns.js      game.scenery.birds  src/peaks-birds.js      game.scenery.heard  { ridge, alp, yard, step, ropeway, blizzard, halt, quarry, walk } 0..1 (audio.js plays the loops of these names)
import { shapes, dice, mul, WARM, SLATE, STONE, LARCH, IRON, DARK, STEELY, PLAIN } from './peaks-kit.js';
import { LEDGE, BELLS, HALT, FOOT, IRON as QUARRY, OVER, trod } from './peaks-things-plan.js';
import { WAYS, wayAt, longOf } from './peaks-roads.js';
import { bridge } from './peaks-things-foot.js';
import { Movers } from '../peaks-moving.js';
import { Birds } from '../peaks-birds.js';
import { Lanterns } from '../peaks-lanterns.js';
import { CarriedLights } from '../peaks-lights.js';
import { SHADERS as PEOPLE, people } from '../delta-people.js';
import { shore } from './peaks-shape.js';
const LAMPS = [1, 0.60, 0.27], FIRE = [1, 0.40, 0.13];
import { MID, wrap, clamp01, smooth } from '../delta-air.js';
import { game } from '../game.js';
export const HEARD = { ridge: 0, alp: 0, yard: 0, step: 0, ropeway: 0, blizzard: 0, halt: 0, quarry: 0, walk: 0 };
const LORRIES = 24, OWN = 9;

export function* life(kit) { yield* roads(kit); yield* lift(kit); yield* meadows(kit); yield* lights(kit); if (kit.land.u) yield* sounds(kit); }

function* roads(kit) {
  const h = kit.heightAt, T = shapes(kit), r = dice(5777), GREY = [0.23, 0.215, 0.19];
  for (const [name, P] of Object.entries(WAYS)) { for (let i = 0; i < P.length - 1; i += 24) { T.road(P.slice(i, i + 25), 3.4, name === 'step' ? mul(GREY, 0.9) : GREY, 0.45); yield; }
    // (where it cannot help going through the river: a bridge)
    for (let i = 1; i < P.length - 1; i++) if (shore(...P[i]) > -4) { let j = i; while (j < P.length - 1 && shore(...P[j]) > -4) j++; const a = P[i - 1], b = P[j]; bridge(T, kit, a, b, 8, Math.max(h(...a), h(...b)) + 1.6, Math.max(1, Math.round(Math.hypot(a[0] - b[0], a[1] - b[1]) / 45))); i = j; } }
  // posts beside it where it runs over a drop, a shrine here and there, milestones
  for (const [name, P] of Object.entries(WAYS)) for (let i = 4; i < P.length; i += 9) { const o = wayAt(name, longOf(name)[i], {}, 6); T.put(o.x, o.z, r()).box(0, 0, -0.5, 1.1, 0.35, 0.25, [0.62, 0.61, 0.58], PLAIN); if (i % 45 === 4) T.put(o.x, o.z, r() * 6, 0).box(2, 0, -0.5, 2.2, 0.9, 0.9, STONE, 12.4, 1).box(2, 0, 2.2, 3.4, 1.0, 1.0, [0.60, 0.58, 0.53], 12.4, 0, null).tower(2, 0, 3.3, 3.5, 1.1, 1.3, { hat: SLATE, over: 0.25 }); } yield;
  yield* T.doneSoft('roads', 6500); yield;
  const M = new Movers(kit, 'lorries', LORRIES, { see: 2800, around: { x: 2500, z: 8000, r: 14000 } }); for (let k = 0; k < LORRIES; k++) M.shape(k, T => lorry(T, k)); yield* M.done();
  const list = Array(LORRIES).fill(null), R = kit.scenery.road = { list, ways: Object.keys(WAYS), long: n => longOf(n).at(-1), homely: true,
    put(way, o = {}) { let k = list.findIndex((l, i) => !l && i >= OWN); if (k < 0) k = list.findIndex(l => !l); if (k < 0) return null; const l = list[k] = { way, s: 0, v: 12, side: 2.4, on: true, stop: false, i: k, x: 0, y: 0, z: 0, h: 0, now: 0, ...o }; l.now = l.stop ? 0 : l.v; set(l); return l; }, drop(l) { if (l && list[l.i] === l) { list[l.i] = null; M.hide(l.i); } }, clear() { for (let k = OWN; k < LORRIES; k++) if (list[k]) R.drop(list[k]); }, own(on) { R.homely = on; for (let k = 0; k < OWN; k++) if (own[k]) own[k].on = on; } };
  const set = l => { const back = l.v < 0; wayAt(l.way, l.s, l, back ? -l.side : l.side); if (back) l.h += Math.PI; const g = h(l.x, l.z), f = 4, y1 = h(l.x - Math.sin(l.h) * f, l.z - Math.cos(l.h) * f), y0 = h(l.x + Math.sin(l.h) * f, l.z + Math.cos(l.h) * f); l.y = Math.max(g, (y0 + y1) / 2) + 0.25; l.tip = Math.atan2(y1 - y0, 2 * f); };
  const own = []; for (let k = 0; k < OWN; k++) { const way = k < 6 ? 'stair' : k < 8 ? 'ladder' : 'step', L = longOf(way).at(-1); own.push(list[k] = { way, i: k, s: L * ((k * 0.618 + 0.1) % 1), v: (k & 1 ? -1 : 1) * (way === 'step' ? 7 : 12 + k % 3), side: 2.4, on: true, ours: true, x: 0, y: 0, z: 0, h: 0, now: 12 }); }
  kit.gleam?.moving(put => { for (const l of list) if (l?.on) for (const e of [-0.8, 0.8]) { const c = Math.cos(l.h), s = Math.sin(l.h); put(l.x - s * 4.6 + c * e, l.y + 1.2, l.z - c * 4.6 - s * e, [1, 0.86, 0.62], 0.55, 1, null); } });
  // (the Stairkeeper drives past with a thousand windows and four fires: the shelf under it, the mist and the rock behind it are lit by them. Round 39)
  kit.gleam?.moving(() => { const F = game.combat?.keeper, L = kit.gleam; if (!F?.up || F.hidden) return; const k = Math.min(1, L.dark * 4); for (let i = 0; i < F.mids.length; i++) { const m = F.mids[i], x = m.x - MID, z = m.z - MID, hot = i % 3 === 1 ? 1 : 0; if (L.see(x, m.y, z, 130, 9000) < 0) continue; L._put(x, m.y + 16, z, hot ? FIRE : LAMPS, 150, k * (hot ? 1.25 : 0.85), 96, 4); if (i & 1 && h(x, z) > m.y - 14) L._put(x, m.y + 1.2, z, LAMPS, 90, k * 1.1, 0, 2); } });
  kit.each((camera, time, dt) => { if (M.q) { const cx = wrap(camera.position.x - MID), cz = wrap(camera.position.z - MID); let near = 1e12; for (const l of list) if (l?.on) near = Math.min(near, (l.x - cx) ** 2 + (l.z - cz) ** 2); M.q.see = near < 6.2e6 ? 4200 : -1e6; }
    for (const l of list) { if (!l) continue; if (!l.on) { M.hide(l.i); continue; } const L = longOf(l.way).at(-1), want = l.stop ? 0 : l.v; l.now += Math.max(-4 * dt, Math.min(4 * dt, want - l.now)); if (l.ours && l.now !== want && Math.abs(want - l.now) < 0.1) l.now = want; l.s += l.now * dt; if (l.ours) { if (l.s > L) { l.s = L; l.v = -Math.abs(l.v); l.now = 0; } if (l.s < 0) { l.s = 0; l.v = Math.abs(l.v); l.now = 0; } } set(l); M.put(l.i, l.x, l.y, l.z, Math.atan2(-Math.cos(l.h), -Math.sin(l.h)), l.tip, 0, l.load === 'empty'); } });
}
function lorry(T, k) {
  const c = [[0.16, 0.20, 0.13], [0.30, 0.09, 0.05], [0.33, 0.31, 0.26], [0.09, 0.15, 0.22]][k % 4], cloth = [[0.25, 0.24, 0.17], [0.17, 0.19, 0.14], [0.30, 0.26, 0.19]][k % 3]; T.box(0.2, 0, 0.7, 1.25, 8.4, 2.2, DARK, STEELY).box(3.5, 0, 1.0, 2.9, 1.9, 2.3, c, STEELY).box(3.65, 0, 1.95, 2.7, 1.65, 2.34, [0.03, 0.035, 0.04], 14.3, 1, null).box(4.8, 0, 1.0, 1.9, 0.9, 2.1, c, STEELY).box(-1.2, 0, 1.25, 1.9, 6.2, 2.4, mul(LARCH, 1.3), 9.4);
  T.solid(-1.2, 1, 0); for (const s of [-1, 1]) T.face([[-4.3, 1.9, s * 1.2], [1.9, 1.9, s * 1.2], [1.9, 3.1, s * 1.1], [-4.3, 3.1, s * 1.1]], cloth, 0, [[0, 0], [6, 0], [6, 1], [0, 1]], 0, 7.4).face([[-4.3, 3.1, s * 1.1], [1.9, 3.1, s * 1.1], [1.9, 3.65, 0], [-4.3, 3.65, 0]], mul(cloth, 1.15), 0, [[0, 0], [6, 0], [6, 1], [0, 1]], 0, 7.4); for (const u of [-4.3, 1.9]) T.face([[u, 1.9, -1.2], [u, 1.9, 1.2], [u, 3.1, 1.1], [u, 3.1, -1.1]], mul(cloth, 0.6), 0, [[0, 0], [2, 0], [2, 1], [0, 1]], 0, 7.4);
  for (const u of [-3.2, -1.9, 3.6]) for (const v of [-1.05, 1.05]) T.box(u, v, 0, 1.05, 1.05, 0.38, [0.02, 0.02, 0.02], PLAIN, 0, null);
}

// the cable lift of Underledge: two cabins that pass each other half way, stand a minute at either end, one lit window each
function* lift(kit) {
  const L = kit.scenery.underledge?.lift; if (!L) return; const pts = [L.a, ...L.mast, L.b], long = [0]; for (let i = 1; i < pts.length; i++) long.push(long[i - 1] + Math.hypot(...pts[i].map((v, k) => v - pts[i - 1][k]))); const all = long.at(-1), a = Math.atan2(L.b[2] - L.a[2], L.b[0] - L.a[0]), M = new Movers(kit, 'Underledge, the lift', 2, { see: 4000, around: { x: (L.a[0] + L.b[0]) / 2, z: (L.a[2] + L.b[2]) / 2, r: 260 } }), P = [[0, 0, 0], [0, 0, 0]];
  for (const k of [0, 1]) M.shape(k, T => T.box(0, 0, -6.6, -5.6, 5, 2.8, [0.36, 0.07, 0.04], STEELY).box(0, 0, -5.6, -4.3, 4.9, 2.7, [0.04, 0.045, 0.05], 14.4, 1, null).box(0, 0, -4.3, -3.8, 5.2, 3, [0.58, 0.56, 0.50], STEELY).bar([0, -3.8, 0], [0, -0.2, 0], 0.16, IRON, STEELY).box(0, 0, -0.4, 0.2, 2.4, 0.4, IRON, STEELY)); yield* M.done();
  const at = (s, o) => { let i = 1; while (i < pts.length - 1 && long[i] < s) i++; const t = (s - long[i - 1]) / (long[i] - long[i - 1] || 1); for (let k = 0; k < 3; k++) o[k] = pts[i - 1][k] + (pts[i][k] - pts[i - 1][k]) * t; return o; };
  kit.each((camera, time) => { const t = (time * 0.0085) % 2, u = smooth(0.1, 0.9, t < 1 ? t : t - 1), s = t < 1 ? u : 1 - u; for (const k of [0, 1]) { const o = at((k ? 1 - s : s) * all, P[k]), e = k ? 3.6 : -3.6; M.put(k, o[0] - Math.sin(a) * e, o[1], o[2] + Math.cos(a) * e, a, 0, 0.03 * Math.sin(time * 0.9 + k)); } });
  kit.gleam?.moving(put => { for (const k of [0, 1]) { const o = P[k], e = k ? 3.6 : -3.6; put(o[0] - Math.sin(a) * e, o[1] - 4.8, o[2] + Math.cos(a) * e, WARM, 0.7, 1, null); } });
}

// hay huts on the meadows, goats, chamois where nobody else can stand, a hut for the herdsman with a lamp
function* meadows(kit) {
  const h = kit.heightAt, r = dice(5031), T = shapes(kit), huts = [], C = [[0.10, 0.07, 0.045], [0.60, 0.57, 0.50], [0.05, 0.045, 0.04], [0.30, 0.17, 0.08]]; const beast = (x, z, big, c) => { T.put(x, z, r() * 6.28).box(0, 0, 0.42 * big, 0.95 * big, 1.05 * big, 0.36 * big, c, PLAIN).box(0.62 * big, 0, 0.85 * big, 1.2 * big, 0.36 * big, 0.2 * big, c, PLAIN); for (const e of [-0.4, 0.38]) T.box(e * big, 0, 0, 0.46 * big, 0.1 * big, 0.28 * big, mul(c, 0.7), PLAIN, 0, null); };
  const spots = [[-2900, 13600], [-300, 13100], [-900, 12200], [600, 10300], [-1700, 1900], [300, 2600], [900, 5400], [-100, -4400], [9350, 700], [8600, 2300], [9900, 3100], [9000, 8600], [9700, 7600], [3000, 16700], [4600, 15900], [-11600, 7600], [-12400, 9300], [-10700, 5400], [-10300, 900], [-9300, -5200], [-3400, 17300], [-400, 18100]];
  for (const [i, [x0, z0]] of spots.entries()) { for (let k = 0, n = 2 + Math.floor(3 * r()); k < n; k++) for (let turn = 0; turn < 6; turn++) { const x = x0 + 260 * (r() - 0.5), z = z0 + 260 * (r() - 0.5), [ex, ez] = kit.lie(x, z, 8); if (Math.hypot(ex, ez) > 0.45 || shore(x, z) > -14 || huts.some(q => Math.hypot(q[0] - x, q[1] - z) < 22)) continue; const near = kit.line ? kit.line.near(x, z, true) : null; if (near !== null) { const p = kit.line.at(near); if (Math.hypot(p.x - x, p.z - z) < 60) continue; } T.home(x, z, r() * 3.14, { w: 6 + 3 * r(), d: 5 + 1.5 * r(), high: 3.4, pitch: 0.8, seed: 0.9 * r() + 0.05, wood: true, wall: LARCH, low: -2, balcony: false, tone: mul(SLATE, 1.6) }); huts.push([x, z]); break; }
    const steep = i % 4 === 3; for (let k = 0; k < 13; k++) { const x = x0 + 70 * (r() + r() - 1), z = z0 + 70 * (r() + r() - 1); if (shore(x, z) < -8) beast(x, z, steep ? 1 : 1.0, C[Math.floor(r() * 4)]); } if (i % 5 === 4) yield; }
  // (and barns that stand about the fields by themselves, all the way up the Stair: nothing tells sooner how large a meadow is)
  const wood = kit.land?.A?.scatter?.[0]?.where; if (wood) for (let k = 0, n = 0; k < 1400 && n < 70; k++) {
    if (k % 24 === 23) yield; const x = -3600 + 5600 * r(), z = -6400 + 25400 * r(); if (shore(x, z) > -45 || trod(x, z) > 0) continue; const [ex, ez] = kit.lie(x, z, 12), s = Math.hypot(ex, ez); if (s > 0.13 || wood(x, z, h(x, z), s) > 0.02 || huts.some(q => Math.hypot(q[0] - x, q[1] - z) < 90)) continue;
    const near = kit.line ? kit.line.near(x, z, true) : null; if (near !== null) { const p = kit.line.at(near); if (Math.hypot(p.x - x, p.z - z) < 70) continue; } n++; huts.push([x, z]); T.home(x, z, r() * 3.14, { w: 7 + 5 * r(), d: 6 + 3 * r(), high: 3.8 + 1.4 * r(), pitch: 0.75, seed: 0.9 * r() + 0.05, wood: true, wall: LARCH, low: -2, balcony: false, tone: mul(SLATE, 1.2 + 0.6 * r()) }); }
  yield;
  // (chamois: on ledges of the great walls, near where he flies: the Door, under the Harp, below Underledge, over the lakes)
  let n = 0; for (const [x0, z0, R] of [[900, 7700, 420], [1900, 8300, 420], [-2300, -200, 500], [-1600, -3700, 420], [600, -5200, 500], [8500, -1500, 420], [9700, -1000, 420], [-9200, -3400, 500], [-6000, -4300, 380]]) for (let k = 0; k < 60 && n < 90; k++) { const x = x0 + R * 2 * (r() - 0.5), z = z0 + R * 2 * (r() - 0.5), [ex, ez] = kit.lie(x, z, 5), s = Math.hypot(ex, ez), [fx, fz] = kit.lie(x, z, 45); if (s < 0.5 && Math.hypot(fx, fz) > 0.8) { n++; beast(x, z, 1.15, [0.17, 0.10, 0.055]); } }
  yield; yield* T.doneSoft('meadows', 3000); yield; if (!kit.land.u) return;
  const Y = BELLS.top; const B = kit.scenery.birds = new Birds(kit, [{ x: BELLS.x, z: BELLS.z, y: Y + 48, r: 60, n: 34, kind: 1 }, { x: BELLS.x + 40, z: BELLS.z + 60, y: Y - 60, r: 110, n: 24, kind: 1 }, { x: LEDGE.x + 60, z: LEDGE.z, y: 1180, r: 90, n: 30, kind: 1 }, { x: -2490, z: 15340, y: 398, r: 45, n: 26, kind: 1 }, { x: 1500, z: 8050, y: 900, r: 120, n: 26, kind: 1 }, { x: 8950, z: -90, y: 1335, r: 50, n: 20, kind: 1 },
    { x: -2700, z: -1200, y: 2150, r: 210, n: 3 }, { x: 900, z: 6500, y: 1750, r: 240, n: 2 }, { x: -6000, z: -4300, y: 2320, r: 190, n: 3 }, { x: -5900, z: 2700, y: 2470, r: 200, n: 2 }, { x: 3400, z: -11700, y: 2650, r: 220, n: 2 }, { x: 8200, z: 2600, y: 1900, r: 230, n: 3 }, { x: -3400, z: 14500, y: 1500, r: 260, n: 2 }, { x: 1100, z: -8900, y: 2700, r: 220, n: 2 }, { x: -11800, z: 6000, y: 1950, r: 240, n: 2 }]); kit.each((c, t, dt) => B.update(c, t, dt)); yield;
}

// the four hundred: a lamp each (src/peaks-lights.js), and somebody who carries it when one is near enough to see
function* lights(kit) {
  const L = kit.scenery.lanterns = new Lanterns(kit.heightAt); yield; if (!kit.land.u) return; const N = 400, W = new CarriedLights(kit, N), [name] = PEOPLE[0], p = { x: 0, y: 0, z: 0, h: 0 }, first = L.path[0], men = Array.from({ length: N }, (_, i) => ({ x: first.x, y: first.y, z: first.z, to: null, col: [[0.045, 0.040, 0.035], [0.07, 0.045, 0.03], [0.03, 0.035, 0.05], [0.09, 0.075, 0.06], [0.06, 0.02, 0.02]][i % 5] }));
  const C = people(kit, 'the four hundred', men, { see: 1600 }), q = kit.list.at(-1), from = C.mesh.geometry.attributes.aFrom, to = C.mesh.geometry.attributes.aTo, was = 'vec3 at = aFrom.xyz + aTo.xyz * f;'; if (!C.mesh.material.vertexShader.includes(was)) console.warn('The four hundred stand still: delta-people.js has changed.'); C.mesh.material.vertexShader = C.mesh.material.vertexShader.replace(was, 'vec3 at = aFrom.xyz; dir = aTo.xz; way1 = aTo.w;'); C.mesh.material.name = name + ', on the way'; const T = kit.THREE; from.setUsage(T.DynamicDrawUsage); to.setUsage(T.DynamicDrawUsage); q.see = -1e6;
  for (const o of L.path) o.lean = kit.lie(o.x, o.z, 8); yield;
  kit.each((camera, time, dt) => {
    L.step(dt); if (!L.on) { q.see = -1e6; if (W.n) { W.n = 0; W.sent(); } return; } const cx = wrap(camera.position.x - MID), cz = wrap(camera.position.z - MID), dark = clamp01((kit.lamps?.value ?? 0) / 4.5) * L.lit * (L.shine ?? 1); let n = 0, near = 1e9, sx = 0, sz = 0, m = 0, at = 0; const A = from.array, B = to.array, P = L.path;
    for (let i = Math.min(N, L.n) - 1; i >= 0; i--) { if (!L.spot(i, p)) continue; const s = L.s - i * L.gap; while (at < P.length - 1 && P[at + 1].s < s) at++; const lean = P[at].lean, o = n * 4, sway = L.lift ? Math.sin(L.time * 3.1 + i * 0.9) * 0.6 * L.lift : 0;
      W.put(n, i, p.x + Math.cos(p.h) * (0.4 + sway), p.y + 0.95 * L.lift, p.z - Math.sin(p.h) * (0.4 + sway), L.out[i] ? 0 : dark, lean[0], lean[1]); A[o] = p.x + MID; A[o + 1] = p.y - 1.05; A[o + 2] = p.z + MID; A[o + 3] = ((i * 0.618034) % 1) * 0.98; B[o] = -Math.sin(p.h); B[o + 1] = 0; B[o + 2] = -Math.cos(p.h); B[o + 3] = L.halt || L.v < 0.1 ? 0 : 1; n++;
      if (i % 16 === 0) { sx += p.x; sz += p.z; m++; const dx = p.x - cx, dz = p.z - cz; near = Math.min(near, dx * dx + dz * dz); } }
    W.n = n; W.sent(); if (m) { q.x = sx / m; q.z = sz / m; q.r = 1700; q.see = near < 1700 * 1700 ? 1e5 : -1e6; } C.mesh.geometry.instanceCount = n; C.share = 1; if (q.see > 0) { from.clearUpdateRanges(); from.addUpdateRange(0, n * 4); from.needsUpdate = true; to.clearUpdateRanges(); to.addUpdateRange(0, n * 4); to.needsUpdate = true; }
  });
}

// ---- what is heard where he is
function* sounds(kit) {
  kit.scenery.heard = HEARD; kit.later(() => { for (const k in HEARD) HEARD[k] = 0; }); const h = kit.heightAt, R = kit.scenery.ropeway, L = kit.scenery.lanterns, o = {}; let next = 0; const near = (x, z, y, X, Z, Y, r) => clamp01(1.15 - Math.hypot(x - X, z - Z, (y - Y) * 1.2) / r);
  kit.each((camera, time) => { if (time < next && time > next - 1) return; next = time + 0.2; const c = camera.position, x = wrap(c.x - MID), z = wrap(c.z - MID), g = h(x, z), up = c.y - g, low = 1 - smooth(60, 520, up), night = kit.night?.() ?? 0, sky = kit.lend.sky?.() ?? '', storm = sky === 'blizzard' ? 1 : sky === 'sleet' ? 0.35 : 0, steam = clamp01(game.scenery?.rain ?? 0);
    HEARD.ridge = smooth(1900, 2500, c.y) * (0.35 + 0.65 * (1 - smooth(60, 700, up))) * (1 - 0.7 * storm); HEARD.alp = low * (1 - night) * smooth(1750, 1450, g) * (1 - storm) * (1 - 0.7 * steam); HEARD.blizzard = storm * (0.45 + 0.55 * smooth(1500, 2300, c.y));
    HEARD.yard = Math.max(near(x, z, c.y, -1920, 15610, FOOT.y, 1100), 0.6 * near(x, z, c.y, LEDGE.yard.x, LEDGE.yard.z, 880, 500)); HEARD.quarry = near(x, z, c.y, QUARRY.x, QUARRY.z, QUARRY.y, 900); HEARD.halt = near(x, z, c.y, HALT.x, HALT.z, HALT.y, 650) * (1 - 0.4 * storm); HEARD.step = 0; for (const [X, Z, Y] of [[9200, -1700, 1330], [9600, 4700, 1100], [8400, 10300, 930]]) HEARD.step = Math.max(HEARD.step, near(x, z, c.y, X, Z, Y, 1000) ** 1.5);
    HEARD.ropeway = 0; if (R && R.torn < 0 && Math.abs(R.now) > 0.5 && x > -11200 && x < -1500 && z > 500 && z < 3600) { let d = 1e9; for (const p of R.pylons) d = Math.min(d, Math.hypot(p.x - x, p.z - z, p.top - c.y)); HEARD.ropeway = clamp01(1.2 - d / 420); } HEARD.walk = 0; if (L?.on && !L.halt) { L.at(Math.max(0, Math.min(L.length, L.s - 0.5 * L.n * L.gap)), o); let d = 1e9; for (let k = 0; k <= 8; k++) { L.at(Math.max(0, Math.min(L.length, L.s - k / 8 * L.n * L.gap)), o); d = Math.min(d, Math.hypot(o.x - x, o.z - z, o.y - c.y)); } HEARD.walk = clamp01(1.2 - d / 380) * (0.4 + 0.6 * clamp01(L.v / 2)); } }); void OVER;
}
