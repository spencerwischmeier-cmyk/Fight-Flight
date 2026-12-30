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
const alone = { js: 'G.boss.glimpse = () => false;' };          // (no film: he's in the picture)
const four = (id, step, ...set) => ['', 'b', 'c', 'd'].flatMap((n, i) => [...(i ? [{ pass: step }] : []), ...set, { rest: i ? 100 : 900 }, { pic: id + (n && '-' + n), k: 4 }]);
const L = {
  'rush-hour': [...to('rush-hour', 1), { pass: 1.5 }, { pilot: false }, put([-1530, 150, -1560], [-1490, 168, -3000], -16), eye(26, -10, 4, [-1465, 262, -3000], 56), ...snap('rush-hour', 12)],
  'window-cleaners': [...to('window-cleaners'), { pilot: false }, { pass: 7 }, { js: 'const c = J.climbers[0], p = c.r.e.pos, w = c.w, F = G.flight; F.pos.set(p.x + w.nx * 30 - w.nz * 12, p.y - 64, p.z + w.nz * 30 + w.nx * 12); F.heading = Math.atan2(w.nx, w.nz); F.pitch = 1.25; F.bank = 0.1; F.speed = 45;' }, { cam: '(() => { const c = J.climbers[0], p = c.r.e.pos, w = c.w, q = G.flight.pos; return [[q.x + w.nx * 20 + w.nz * 15, q.y - 22, q.z + w.nz * 20 - w.nx * 15], [p.x + w.nx * 8, p.y - 18, p.z + w.nz * 8], 60]; })()' }, ...snap('window-cleaners', 4)],
  'founders-night': [...to('founders-night', 2), alone, { pilot: true }, { pass: 14 }, { pilot: false }, ...four('founders-night', 2.3, put([-1150, 300, 3250], [-700, 330, 1500], -20), eye(26, -11, 2, [-560, 420, 1500], 60))],
  'extension-cord': [...to('extension-cord'), { pilot: true }, { until: ['J.state === "tow" && J.next >= 2 && J.mastT > 2', 120, 'he tows'] }, eye(30, 24, 13, [-6200, 60, -2130], 58), { rest: 900 }, { pic: 'extension-cord', k: 5 }, { pass: 3 }, eye(24, -30, 15, [-6000, 60, -2300], 58), { pic: 'extension-cord-b', k: 4 }, { pass: 3 }, eye(-10, 44, 16, 'p.toArray()', 60), { pic: 'extension-cord-c', k: 4 }],
  'speed-limit': [...to('speed-limit'), { pilot: true }, { until: ['J.ps > 900 && J.js - J.ps > 45 && J.js - J.ps < 100', 70, 'she is close before him'] }, eye(26, -15, 7, 'J.f.pos.toArray()', 58), { rest: 900 }, { pic: 'speed-limit', k: 5 }],
  'dont-wake-it': [...to('dont-wake-it', 1), { pilot: true }, { until: ['J.i >= 3', 120, 'the third look'] }, { pilot: false }, ...four('dont-wake-it', 1.6, put([-1700, 2765, -2500], [-600, 2720, -2800], 16), eye(26, -11, 4, [-600, 2670, -2800], 60))],
  timber: [...to('timber', 3), alone, { pilot: false }, { pass: 5.5 }, ...four('timber', 0.9, put([1450, 130, 460], [2700, 170, -350], 20), eye(26, -12, 3, [2150, 270, -760], 64))],
  candlepower: [...to('candlepower', 2), alone, { pilot: true }, { pass: 36 }, { pilot: false }, ...four('candlepower', 1.5, put([-560, 800, -4480], [-1560, 700, -2700], 18), eye(26, -12, 3, [-1560, 500, -2700], 62))],
  'wide-load': [...to('wide-load', 2, { sz: -760, leaf: 1, hull: 100 }), { pass: 2 }, { pilot: false }, put([925, 128, -400], [1010, 124, -1100], 14), eye(25, -11, 8, [1035, 48, -900], 60), ...snap('wide-load', 60)],
  'the-crown': [...to('the-crown', 1), { pilot: true }, { pass: 6 }, { pilot: false }, ...four('the-crown', 1, put([-1950, 640, -1050], [-800, 670, -2800], -18), eye(26, -11, 2, [-520, 960, -2800], 64))],
};
export const chosen = only => (!only || only === 'all' ? Object.keys(L) : only.split(',')).flatMap(k => L[k] ?? []);
if (globalThis.process?.argv?.[1]?.endsWith('act7pics.mjs') && process.argv[2] === 'save') {
  const { spawnSync } = await import('node:child_process'), fs = await import('node:fs');
  for (const id of (process.argv[3] ?? Object.keys(L).join()).split(',')) { const f = `shots/${process.env.TAG ?? 'pp'}-${id}.jpg`, name = `${id}${process.env.NEW ?? '-2'}`; if (!fs.existsSync(f)) { console.log('no', f); continue; }
    spawnSync('convert', [f, '-quality', '76', '-define', 'webp:method=6', `art/pic2-${name}.webp`]); spawnSync('convert', [f, '-resize', '1040x520', '-quality', '74', '-define', 'webp:method=6', `art/pic-${name}.webp`]); console.log(name); }
}
