// The beginning of an act: before its first mission is flown the first time, eight seconds over its country with its name ("Act three", "The Cinnabar"). Any press ends it.
// It is a plan for the take-off film (src/takeoff.js: the flight model stands still, nothing of the flight to come moves on, what was there is given back as it was), so the game knows only one
// kind of film: `game.actFilm(mode, opts)` gives the plan, or null, main.js starts it as a flight begins, and the take-off comes after it where there is one.
// The aircraft itself goes with the eye, behind it and out of the picture, so that the land is drawn as fine as where one flies; in the last picture it comes over us and away.
import * as THREE from 'three';
import { game, on } from './game.js';
import { actOf, inWords } from './acts.js';
import { ARCH, CANYON } from './areas/desert.js';
import { COURSES, height } from './areas/delta-shape.js';

const DEG = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
// A point on a smooth way through all of `pts` ([x, y, z] each), k from 0 to 1. Pure.
export function along(pts, k, out = [0, 0, 0]) {
  const n = pts.length - 1, f = clamp(k, 0, 1) * n, i = Math.min(n - 1, Math.floor(f)), t = f - i, a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(n, i + 2)];
  for (let q = 0; q < 3; q++) out[q] = 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t); return out;
}

// What is seen of each country: up to four pictures, in the world's metres. way: where the eye goes; see: what it looks at, the same way; secs, fov (the lens on a wide screen); by: 1 where his own aircraft comes over us from behind.
// `S`: game.scenery (its places, its ground). A country with no pictures here has those worked out from its places (`plain`).
const isle = (S, name) => S.islands?.find?.(i => i.name === name) ?? null;
const FILMS = {
  home(S) {
    const h = isle(S, 'Harrow'), t = isle(S, 'The Tines'); if (!h || !t) return null;
    return [
      { secs: 3, fov: 34, way: [[h.x - 12500, 70, h.z + 6200], [h.x - 11700, 60, h.z + 5700]], see: [[h.x - 900, 430, h.z + 900], [h.x - 900, 470, h.z + 700]] },
      { secs: 2.8, fov: 46, way: [[t.x - 1700, 120, t.z + 900], [t.x - 1050, 95, t.z + 620]], see: [[t.x + 200, 90, t.z - 100], [t.x + 500, 80, t.z - 150]] },
      { secs: 3.4, fov: 42, by: 1, way: [[h.x - 5200, 190, h.z + 5200], [h.x - 4700, 200, h.z + 4700]], see: [[h.x - 1500, 420, h.z + 1500], [h.x - 900, 640, h.z + 700]] },
    ];
  },
  north(S) {
    const N = S.north, L = N?.sound; if (!L?.length || !N.mouth) return null; const q = i => L[clamp(i, 0, L.length - 1)], up = (i, y) => [q(i).x, y, q(i).z], e = L.length - 1, m = N.mouth, ux = -Math.sin(m.heading ?? 0.7), uz = -Math.cos(m.heading ?? 0.7);
    return [
      { secs: 3, fov: 38, way: [[m.x - ux * 5200 + uz * 900, 60, m.z - uz * 5200 - ux * 900], [m.x - ux * 4500 + uz * 700, 70, m.z - uz * 4500 - ux * 700]], see: [[m.x + ux * 1500, 420, m.z + uz * 1500], [m.x + ux * 1700, 430, m.z + uz * 1700]] },
      { secs: 3, fov: 56, way: [up(Math.round(e * 0.40), 70), up(Math.round(e * 0.46), 62), up(Math.round(e * 0.52), 58)], see: [up(Math.round(e * 0.62), 120), up(Math.round(e * 0.68), 130), up(Math.round(e * 0.74), 140)] },
      { secs: 3.4, fov: 48, by: 1, way: [up(Math.round(e * 0.84), 80), up(Math.round(e * 0.87), 96)], see: [up(e, 210), [q(e).x + (q(e).x - q(e - 4).x) * 3, 420, q(e).z + (q(e).z - q(e - 4).z) * 3]] },
    ];
  },
  // over the dunes with the sun low, up the canyon to its arch, and among the pillars of the Organ
  desert() {
    const w = (x, y, z) => [x + 32768, y, z + 32768], L = CANYON.line; let n = 0, best = 1e9; L.forEach((p, i) => { const d = (p[0] - ARCH.x) ** 2 + (p[1] - ARCH.z) ** 2; if (d < best) { best = d; n = i; } }); const run = (back, up) => { const p = L[Math.max(0, n - back)]; return w(p[0], p[4] + up, p[1]); };
    return [
      { secs: 2.9, fov: 44, way: [w(9900, 255, -6900), w(10700, 250, -7300)], see: [w(14500, 170, -9500), w(15300, 165, -9900)] },
      { secs: 3.1, fov: 54, way: [run(34, 120), run(28, 112), run(22, 108), run(17, 104)], see: [run(16, 130), run(9, 130), run(2, 135), run(-3, 140)] },
      { secs: 3.4, fov: 46, by: 1, way: [w(7600, 330, -11700), w(7200, 335, -12200)], see: [w(4200, 330, -14700), w(3900, 350, -14900)] },
    ];
  },
  // in from the sea to the brown mouths, up the Amber between its walls of trees, and to the white wall it comes down from
  delta() {
    const w = (x, y, z) => [x + 32768, y, z + 32768], L = COURSES.find(c => c.name === 'The Amber').points, on = (i, up) => w(L[i][0], height(L[i][0], L[i][1]) + up, L[i][1]);
    return [
      { secs: 2.9, fov: 50, way: [w(6900, 330, 19300), w(6500, 300, 18650)], see: [w(4700, 0, 15200), w(4400, 0, 14300)] },
      { secs: 3.1, fov: 56, way: [on(151, 27), on(148, 25), on(145, 24), on(142, 24)], see: [on(143, 30), on(139, 31), on(136, 33), on(133, 36)] },
      { secs: 3.4, fov: 48, by: 1, way: [w(-4560, 175, -8900), w(-4700, 185, -9250)], see: [w(-5200, 215, -11150), w(-5220, 290, -11250)] },
    ];
  },
  // the peaks out of their sea of cloud in the first light; the highest station and signal box nine on the pass, above it all; and over a ridge toward the Elder
  peaks(S) {
    const w = (x, y, z) => [x + 32768, y, z + 32768], b = S?.halt?.box ?? { x: 3180, z: -12258 }, at = [b.x + 32768, b.z + 32768], y = S?.heightAt?.(...at) ?? 2349;
    return [
      { secs: 3.1, fov: 46, way: [w(-3600, 1990, 19400), w(-3300, 1930, 18300)], see: [w(900, 2150, 5200), w(1500, 2250, 3200)] },
      { secs: 3.1, fov: 50, way: [[at[0] - 66, y + 26, at[1] + 84], [at[0] - 50, y + 24, at[1] + 70]], see: [[at[0] + 6, y + 6, at[1] - 4], [at[0] + 12, y + 9, at[1] - 10]] },
      { secs: 3.4, fov: 50, by: 1, way: [w(-3400, 3260, -7000), w(-3230, 3290, -7600)], see: [w(-1500, 3300, -13400), w(-1450, 3440, -13400)] },
    ];
  },
  // low over the black sand to where the fire runs into the surf; the Red Fall, near; and up the mountain with its smoke over it
  fire() {
    const w = (x, y, z) => [x + 32768, y, z + 32768];
    return [
      { secs: 3.1, fov: 46, way: [w(-8750, 34, 2380), w(-8350, 27, 2200)], see: [w(-7050, 26, 1500), w(-6900, 70, 1000)] },
      { secs: 3.1, fov: 44, way: [w(-880, 560, -4120), w(-1010, 580, -4240)], see: [w(-1470, 640, -4650), w(-1500, 660, -4700)] },
      { secs: 3.4, fov: 50, by: 1, way: [w(-6300, 1240, -2700), w(-6100, 1300, -3200)], see: [w(-3900, 1900, -7600), w(-3800, 2250, -7600)] },
    ];
  },
  // under the Long One with the towers in gold haze behind it; up Founders' Avenue between the glass, to the Spire; and over the Wheel and the roofs of the old town, downtown before us
  city() {
    const w = (x, y, z) => [x + 32768, y, z + 32768];
    return [
      { secs: 3.3, fov: 44, way: [w(700, 34, 4950), w(560, 31, 4250)], see: [w(-500, 190, -1500), w(-700, 230, -2200)] },
      { secs: 3.1, fov: 52, way: [w(-1500, 95, -760), w(-1500, 118, -1420)], see: [w(-1500, 330, -3000), w(-1500, 560, -3000)] },
      { secs: 3.4, fov: 48, by: 1, way: [w(-5350, 300, 1150), w(-4950, 318, 700)], see: [w(-2100, 330, -2300), w(-1800, 400, -2700)] },
    ];
  },
  // out of the mist over the red forest, toward the one beam of sun and what stands in it; the poplar road to a village that has its shutters open; and up to the Great Gate with the Plinth over it
  charter() {
    const w = (x, y, z) => [x + 32768, y, z + 32768];
    return [
      { secs: 3.4, fov: 40, way: [w(-16900, 330, -3600), w(-16100, 322, -3500)], see: [w(4000, 420, -2300), w(5200, 470, -2200)] },
      { secs: 3.1, fov: 50, way: [w(-4900, 120, 5300), w(-5250, 96, 4750)], see: [w(-6700, 40, 3250), w(-6850, 52, 3050)] },
      { secs: 3.6, fov: 46, by: 1, way: [w(1500, 190, -640), w(2150, 205, -780)], see: [w(8900, 330, -2000), w(8950, 430, -2000)] },
    ];
  },
};
// For a country nobody has made pictures for: three of its places, each come up to from the side, higher over high ground.
function plain(S) {
  const list = [...S.islands ?? []].filter(i => i.kind !== 'sea').sort((a, b) => (b.peak ?? 0) - (a.peak ?? 0)).slice(0, 3); if (!list.length) return null;
  return list.map((p, i) => { const a = 0.8 + i * 2.1, r = Math.max(2600, (p.radius ?? 2000) * 1.3), y = d => { const x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d; return [x, Math.max(120, (S.heightAt?.(x, z) ?? 0) + 160), z]; }, top = S.heightAt?.(p.x, p.z) ?? 0; return { secs: 2.9, fov: 46, by: i === list.length - 1 ? 1 : 0, way: [y(r), y(r * 0.82)], see: [[p.x, top + 60, p.z], [p.x, top + 80, p.z]] }; });
}
export const shotsOf = (id, S) => { try { return (FILMS[id]?.(S) ?? plain(S)); } catch (e) { console.warn('No pictures of this country:', e?.message ?? e); return null; } };

// The plan takeoff.js runs: where the aircraft is at t, where the eye is, and nothing to leave behind. `H`: the ground (the eye never goes into it).
export function filmPlan(shots, H = null) {
  const start = [], E = [0, 0, 0], A = [0, 0, 0], at = new THREE.Vector3(); let end = 0; for (const s of shots) { start.push(end); end += s.secs; }
  const eye = (s, k, out) => { along(s.way, k, out); if (H) { const g = H(out[0], out[2]); if (Number.isFinite(g)) out[1] = Math.max(out[1], g + 24); } return out; };
  const plan = {
    ship: true, act: true, end, gearUp: Infinity, go: Infinity, ux: 0, uz: 1, ground: 0, acc: 0, take: 0, shot: 0, k: 0,
    at(t, out = {}) {
      t = clamp(t, 0, end); let i = shots.length - 1; while (i && t < start[i]) i--; const s = shots[i], k = (t - start[i]) / s.secs; plan.shot = i; plan.k = k; eye(s, k, E); along(s.see, k, A);
      const dx = A[0] - E[0], dy = A[1] - E[1], dz = A[2] - E[2], l = Math.hypot(dx, dy, dz) || 1, f = Math.hypot(dx, dz) || 1, ux = dx / f, uz = dz / f; plan.ux = ux; plan.uz = uz;
      let back = -70, side = 0, high = -8, climb = Math.asin(dy / l);          // (behind the eye, out of the picture)
      if (s.by) { back = -64 + 62 * (k * s.secs); side = 17 - 9 * k; high = 11 + 5 * k * k; climb = 0.05 + 0.10 * ease(k * 1.4); }          // (over us and away)
      out.t = t; out.x = E[0] + ux * back - uz * side; out.z = E[2] + uz * back + ux * side; out.y = E[1] + high + (s.by ? Math.max(0, back) * 0.10 : 0); if (H) out.y = Math.max(out.y, H(out.x, out.z) + 12);
      out.heading = Math.atan2(-ux, -uz); out.climb = climb; out.pitch = climb + 0.05; out.speed = 250; out.spool = 0.9; out.boost = s.by ? ease((k - 0.12) * 5) : 0; out.gear = 0; out.stick = 0; out.squat = 0; out.fold = 0; out.accel = 0; out.phase = 'act'; out.shot = i; out.done = t >= end; plan.ground = 0;
      return out;
    },
    view: () => 'chase',
    look(camera, p, aspect = 2) {
      const s = shots[plan.shot], wide = 1 / Math.min(1, aspect / 1.5), t = p.t; camera.position.set(E[0], E[1], E[2]);
      at.set(A[0], A[1], A[2]);          // (an eye that is carried: it is never quite still)
      const d = camera.position.distanceTo(at); at.y += d * 0.0016 * Math.sin(1.4 * t + 0.6); at.x += d * 0.0013 * Math.sin(1.05 * t); camera.up.set(0, 1, 0); camera.lookAt(at);
      const fov = clamp(s.fov * Math.min(1.5, wide), 20, 80); if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); } camera.updateMatrixWorld();
    },
    leave() { cardDown(); },          // (what it moved is given back by the film itself)
  };
  return plan;
}

// ---- the name over it
const $ = id => globalThis.document?.getElementById?.(id); let off = 0;
function cardUp(a, secs) {
  const c = $('act-card'); if (!c) return; clearTimeout(off); $('at-no').textContent = `Act ${inWords(a.act)}`; $('at-name').textContent = a.name; const w = $('at-where'); w.textContent = a.country === a.name ? '' : a.country; w.hidden = !w.textContent;
  c.style.setProperty('--long', `${secs}s`); c.classList.remove('go'); c.hidden = false; void c.offsetWidth; c.classList.add('go');
}
function cardDown() { const c = $('act-card'); if (!c || c.hidden) return; c.classList.add('gone'); clearTimeout(off); off = setTimeout(() => { c.hidden = true; c.classList.remove('gone', 'go'); }, 320); }

// Which act begins with this mission, and is still to begin: its first, not yet won, from the start, and not shown since the game was opened. Pure but for `seen`.
const seen = new Set();
export function beginning(id, { cleared = false, from = null } = {}) { const a = actOf(id); return a && !from && !cleared && a.missions[0].id === id && !seen.has(a.act) ? a : null; }

export function installActFilm({ wanted = () => true } = {}) {
  let opts = null; on('begin', o => { opts = o; }); on('end', () => { cardDown(); });
  game.actFilm = mode => {
    if (mode !== 'mission' || !wanted()) return null; const id = opts?.mission, forced = game.params?.get?.('act'), row = game.missions?.list?.find(x => x.id === id), a = forced === '1' ? (seen.clear(), beginning(id, {})) : beginning(id, { cleared: row?.cleared, from: opts?.from }); if (!a) return null;
    const up = game.areas?.at ?? 'home', same = k => (k === 'north' ? 'home' : k); if (same(up) !== same(a.id)) return null;          // (its country is not there to be seen)
    const S = game.scenery, shots = S && shotsOf(a.id, S); if (!shots?.length) return null; seen.add(a.act); const plan = filmPlan(shots, S.heightAt ? (x, z) => S.heightAt(x, z) : null); cardUp(a, plan.end); return plan;
  };
  return game.actFilm;
}
