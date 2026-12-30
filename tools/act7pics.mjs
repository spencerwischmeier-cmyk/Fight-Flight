// The photographs behind the pages of act seven (after tools/firepics.mjs), taken in the missions themselves: steps for tools/act7real.chrome.mjs.
//   SHOTS=./act7pics.mjs ONLY=all TAG=pp Q=best DPR=1 node tools/act7real.chrome.mjs 1600 800          -> shots/pp-<id>.jpg
//   node tools/act7pics.mjs save [ids,...]         writes art/pic2-<id>-2.webp (1600 x 800) and art/pic-<id>-2.webp (1040 x 520) out of them (both stand in ART, src/shell.js; TAG=pp; NEW=-3: a picture taken anew has another name)
import { SKIES, flying } from './act7shots.mjs';
export { SKIES };
const M = 32768, js = o => JSON.stringify(o);
// his aircraft at a place of the map (metres from the middle, y over the sea), flying toward another, banked so far (degrees, over 0: to the right)
const put = (at, to, bank = -18) => ({ js: `const F = G.flight, a = ${js(at)}, b = ${js(to)}; F.pos.set(a[0] + ${M}, a[1], a[2] + ${M}); F.heading = Math.atan2(-(b[0] - a[0]), -(b[2] - a[2])); F.pitch = Math.atan2(b[1] - a[1], Math.hypot(b[0] - a[0], b[2] - a[2])); F.bank = ${bank} * Math.PI / 180; F.speed = 210; F._sync?.(); C.player.invuln = 999;` });
// the eye: so far behind him, to his right, over him; it looks at a place of the map (or at a word of js for one in the world); its lens
const eye = (back, side, up, at, fov = 50) => ({ cam: `(() => { const f = G.flight, p = f.pos, h = f.heading, w = [-Math.sin(h), -Math.cos(h)], r = [Math.cos(h), -Math.sin(h)], b = ${typeof at === 'string' ? at : js([at[0] + M, at[1], at[2] + M])}; return [[p.x - w[0] * ${back} + r[0] * ${side}, p.y + ${up}, p.z - w[1] * ${back} + r[1] * ${side}], b, ${fov}]; })()` });
const to = (id, part, kept) => [{ begin: part == null ? [id] : [id, part, kept ?? {}] }, { until: flying }], snap = (n, k = 26) => [{ rest: 900 }, { pic: n, k }];
const L = {
  'rush-hour': [...to('rush-hour', 1), { pass: 1.5 }, { pilot: false }, put([-1530, 150, -700], [-1500, 168, -3000], -16), eye(30, -11, 4, [-1440, 250, -3000], 56), ...snap('rush-hour')],
  'window-cleaners': [...to('window-cleaners'), { pilot: false }, { pass: 7 }, { js: 'const c = J.climbers[0], p = c.r.e.pos, w = c.w, F = G.flight; F.pos.set(p.x + w.nx * 34 - w.nz * 6, p.y - 62, p.z + w.nz * 34 + w.nx * 6); F.heading = Math.atan2(w.nx, w.nz); F.pitch = 1.25; F.bank = 0.1;' }, { cam: '(() => { const c = J.climbers[0], p = c.r.e.pos, w = c.w, q = G.flight.pos; return [[q.x + w.nx * 20 - w.nz * 15, q.y - 24, q.z + w.nz * 20 + w.nx * 15], [p.x + w.nx * 8, p.y - 14, p.z + w.nz * 8], 58]; })()' }, ...snap('window-cleaners', 5)],
  'founders-night': [...to('founders-night', 2), { pilot: true }, { pass: 14 }, { pilot: false }, put([-1250, 330, 3650], [-700, 350, 1500], -20), eye(30, -12, 3, [-500, 420, 1500], 58), ...snap('founders-night', 5)],
  'extension-cord': [...to('extension-cord'), { pilot: true }, { until: ['J.state === "tow" && J.stateT > 9', 90, 'he tows'] }, { pilot: false }, eye(34, -20, 9, [-6200, 80, -2130], 56), ...snap('extension-cord', 5)],
  'speed-limit': [...to('speed-limit'), { pilot: true }, { until: ['J.ps > 900 && J.js - J.ps > 45 && J.js - J.ps < 130', 70, 'she is close before him'] }, eye(27, -9, 4, 'J.f.pos.toArray()', 56), { rest: 900 }, { pic: 'speed-limit', k: 6 }],
  'dont-wake-it': [...to('dont-wake-it', 1), { pilot: true }, { until: ['J.i >= 3', 120, 'the third look'] }, { pilot: false }, eye(30, -12, 5, [-600, 2640, -2800], 60), ...snap('dont-wake-it', 6)],
  timber: [...to('timber', 3), { pilot: false }, { pass: 7.5 }, put([1700, 210, -150], [1500, 220, 1400], 18), { cam: '(() => { const p = G.flight.pos; return [[p.x - 16, p.y + 4, p.z + 34], [p.x + 130, p.y + 40, p.z - 330], 62]; })()' }, ...snap('timber', 3)],
  candlepower: [...to('candlepower', 2), { pilot: true }, { pass: 39 }, { pilot: false }, put([-1900, 640, -900], [-1500, 660, -3000], 18), eye(30, -12, 4, [-1300, 560, -3000], 58), ...snap('candlepower', 5)],
  'wide-load': [...to('wide-load', 2, { sz: -700, leaf: 1, hull: 100 }), { pass: 2 }, { pilot: false }, put([930, 135, -480], [1010, 128, -1100], 14), eye(31, -13, 9, [1040, 40, -900], 60), ...snap('wide-load', 60)],
  'the-crown': [...to('the-crown', 1), { pilot: true }, { pass: 6 }, { pilot: false }, put([-2300, 620, -300], [-900, 640, -2800], -18), eye(31, -12, 3, [-500, 980, -2800], 62), ...snap('the-crown', 6)],
};
export const chosen = only => (!only || only === 'all' ? Object.keys(L) : only.split(',')).flatMap(k => L[k] ?? []);
if (globalThis.process?.argv?.[1]?.endsWith('act7pics.mjs') && process.argv[2] === 'save') {
  const { spawnSync } = await import('node:child_process'), fs = await import('node:fs');
  for (const id of (process.argv[3] ?? Object.keys(L).join()).split(',')) { const f = `shots/${process.env.TAG ?? 'pp'}-${id}.jpg`, name = `${id}${process.env.NEW ?? '-2'}`; if (!fs.existsSync(f)) { console.log('no', f); continue; }
    spawnSync('convert', [f, '-quality', '76', '-define', 'webp:method=6', `art/pic2-${name}.webp`]); spawnSync('convert', [f, '-resize', '1040x520', '-quality', '74', '-define', 'webp:method=6', `art/pic-${name}.webp`]); console.log(name); }
}
