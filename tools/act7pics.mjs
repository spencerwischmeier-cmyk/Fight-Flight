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
// the same, but behind him as seen from what it looks at: he's in the picture however he flies
const view = (back, side, up, at, fov = 50) => ({ cam: `(() => { const f = G.flight, p = f.pos, b = ${typeof at === 'string' ? at : js([at[0] + M, at[1], at[2] + M])}, l = Math.hypot(b[0] - p.x, b[2] - p.z), w = [(b[0] - p.x) / l, (b[2] - p.z) / l], r = [-w[1], w[0]]; return [[p.x - w[0] * ${back} + r[0] * ${side}, p.y + ${up}, p.z - w[1] * ${back} + r[1] * ${side}], b, ${fov}]; })()` });
const to = (id, part, kept) => [{ begin: part == null ? [id] : [id, part, kept ?? {}] }, { until: flying }], snap = (n, k = 26) => [{ rest: 900 }, { pic: n, k }];
const alone = { js: 'G.boss.glimpse = () => false;' };          // (no film: he's in the picture)
const four = (id, step, ...set) => ['', 'b', 'c', 'd', 'e', 'f'].flatMap((n, i) => [...(i ? [{ pass: step }] : []), ...set, { rest: i ? 100 : 900 }, { pic: id + (n && '-' + n), k: 4 }]);
const L = {
  'rush-hour': [...to('rush-hour', 1), { pass: 1.5 }, { pilot: false }, put([-1530, 150, -1560], [-1490, 168, -3000], -16), eye(26, -10, 4, [-1465, 262, -3000], 56), ...snap('rush-hour', 12)],
  'window-cleaners': [...to('window-cleaners'), { pilot: false }, { until: ['J.climbers[0].r.e.pos.y > 175', 80, 'it is high up'] }, { js: 'const c = J.climbers[0], p = c.r.e.pos, w = c.w, F = G.flight; F.pos.set(p.x + w.nx * 30 - w.nz * 12, p.y - 64, p.z + w.nz * 30 + w.nx * 12); F.heading = Math.atan2(w.nx, w.nz); F.pitch = 1.25; F.bank = 0.1; F.speed = 45; F._sync?.();' }, { cam: '(() => { const c = J.climbers[0], p = c.r.e.pos, w = c.w, q = G.flight.pos; return [[q.x + w.nx * 25 + w.nz * 14, q.y - 20, q.z + w.nz * 25 - w.nx * 14], [p.x + w.nx * 8, p.y - 26, p.z + w.nz * 8], 62]; })()' }, { rest: 900 }, { js: 'const c = J.climbers[0], p = c.r.e.pos, w = c.w, F = G.flight; F.pos.set(p.x + w.nx * 30 - w.nz * 12, p.y - 52, p.z + w.nz * 30 + w.nx * 12); F.heading = Math.atan2(w.nx, w.nz); F.pitch = 1.25; F.bank = 0.1; F.speed = 60; F._sync?.();' }, { pic: 'window-cleaners', k: 2 }],
  'founders-night': [...to('founders-night', 2), alone, { pilot: true }, { pass: 14 }, { pilot: false }, ...four('founders-night', 1.2, put([-1150, 300, 2950], [-700, 330, 1300], -20), eye(24, -10, 2, [-560, 440, 1500], 64))],
  'extension-cord': [...to('extension-cord', 0), { pilot: true }, { until: ['J.state === "tow" && J.next >= 1', 120, 'he tows'] }, ...four('extension-cord', 3, eye(-9, -30, 6, '[p.x - w[0] * 26, p.y - 5, p.z - w[1] * 26]', 60))],
  'speed-limit': [...to('speed-limit'), { pilot: true }, { until: ['J.ps > 900 && J.js - J.ps > 45 && J.js - J.ps < 110', 70, 'she is close before him'] }, ...four('speed-limit', 0.35, eye(26, -13, 6, 'J.f.pos.toArray()', 57))],
  'dont-wake-it': [...to('dont-wake-it', 1), { pilot: true }, { until: ['J.i >= 3', 120, 'the third look'] }, { pilot: false }, ...four('dont-wake-it', 1.6, put([-1700, 2765, -2500], [-600, 2720, -2800], 16), eye(26, -11, 4, [-600, 2670, -2800], 60))],
  timber: [...to('timber', 3), alone, { pilot: false }, { pass: 5.2 }, ...four('timber', 0.7, put([1800, 150, -60], [2800, 200, -170], 24), view(25, -10, -2, [2230, 330, -760], 64))],
  candlepower: [...to('candlepower', 2), alone, { pilot: true }, { pass: 36 }, { pilot: false }, ...four('candlepower', 1.5, put([-560, 800, -4480], [-1560, 700, -2700], 18), eye(26, -12, 3, [-1560, 500, -2700], 62))],
  'wide-load': [...to('wide-load', 2, { sz: -760, leaf: 1, hull: 100 }), { pass: 2 }, { pilot: false }, ...[[925, 128, -420, 40], [985, 112, -380, 50], [905, 150, -470, 30]].flatMap(([x, y, z, at], i) => { const p = put([x, y, z], [1010, y - 5, -1100], 14), n = 'wide-load' + (i ? '-' + 'bc'[i - 1] : ''); return [p, eye(25, -11, 7, [1035, at, -940], 60), { rest: 900 }, { pic: 'x', k: 90 }, p, { pic: n, k: 4 }]; })],
  'the-crown': [...to('the-crown', 1), { pilot: true }, { pass: 6 }, { pilot: false }, ...four('the-crown', 1, put([-1950, 640, -1050], [-800, 670, -2800], -18), eye(26, -11, 2, [-520, 960, -2800], 64))],
};
export const chosen = only => (!only || only === 'all' ? Object.keys(L) : only.split(',')).flatMap(k => L[k] ?? []);
if (globalThis.process?.argv?.[1]?.endsWith('act7pics.mjs') && process.argv[2] === 'save') {
  const { spawnSync } = await import('node:child_process'), fs = await import('node:fs');
  for (const id of (process.argv[3] ?? Object.keys(L).join()).split(',')) { const f = `shots/${process.env.TAG ?? 'pp'}-${id}.jpg`, name = `${id}${process.env.NEW ?? '-2'}`; if (!fs.existsSync(f)) { console.log('no', f); continue; }
    spawnSync('convert', [f, '-quality', '76', '-define', 'webp:method=6', `art/pic2-${name}.webp`]); spawnSync('convert', [f, '-resize', '1040x520', '-quality', '74', '-define', 'webp:method=6', `art/pic-${name}.webp`]); console.log(name); }
}
