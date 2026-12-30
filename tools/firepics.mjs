// The photographs behind the pages of act six (after tools/peakspics.mjs), taken in the missions themselves: a list of steps for tools/act6real.chrome.mjs. Each brings a mission to its moment, sets his aircraft before it, and the
// eye beside him; what it is about stands right of the middle, in the upper two thirds.
//   SHOTS=./firepics.mjs ONLY=all TAG=pp Q=best DPR=1 COLS=2 OUT=shots/firepics.jpg node tools/act6real.chrome.mjs 1600 800          -> shots/pp-<id>.jpg
//   node tools/firepics.mjs save [ids,...]         writes art/pic2-<id>-2.webp (1600 x 800) and art/pic-<id>-2.webp (1040 x 520) out of them (both stand in ART, src/shell.js; NEW=-3: a picture taken anew has another name)
import { SKIES, flying } from './act6shots.mjs';
export { SKIES };
const M = 32768, js = o => JSON.stringify(o);
// his aircraft at a place of the map (metres from the middle, y over the sea), flying toward another, banked so far (degrees, over 0: to the right)
const put = (at, to, bank = -18) => ({ js: `const F = G.flight, a = ${js(at)}, b = ${js(to)}; F.pos.set(a[0] + ${M}, a[1], a[2] + ${M}); F.heading = Math.atan2(-(b[0] - a[0]), -(b[2] - a[2])); F.pitch = Math.atan2(b[1] - a[1], Math.hypot(b[0] - a[0], b[2] - a[2])); F.bank = ${bank} * Math.PI / 180; F.speed = 210; F._sync?.(); C.player.invuln = 999;` });
// the eye: so far behind him, to his right, over him; it looks at a place of the map; its lens
const eye = (back, side, up, at, fov = 50) => ({ cam: `(() => { const f = G.flight, p = f.pos, h = f.heading, w = [-Math.sin(h), -Math.cos(h)], r = [Math.cos(h), -Math.sin(h)]; return [[p.x - w[0] * ${back} + r[0] * ${side}, p.y + ${up}, p.z - w[1] * ${back} + r[1] * ${side}], [${at[0] + M}, ${at[1]}, ${at[2] + M}], ${fov}]; })()` });
const to = (id, part, kept) => [{ begin: part == null ? [id] : [id, part, kept ?? {}] }, { until: flying }], snap = (n, k = 26) => [{ rest: 900 }, { pic: n, k }];
const L = {
  'black-sand': [...to('black-sand'), { pass: 1.5 }, { pilot: false }, put([5200, 330, 5400], [3400, 380, 1200]), eye(30, -12, 5, [2300, 620, -3800], 52), ...snap('black-sand')],
  'house-call': [...to('house-call', 1, { done: [0] }), { pass: 1 }, { pilot: false }, put([-9500, 210, -3650], [-8250, 120, -2800], 12), eye(31, -10, 7, [-8000, 100, -2640], 56), ...snap('house-call')],
  'the-red-burn': [...to('the-red-burn'), { pass: 3 }, { pilot: false }, put([-250, 560, -1250], [900, 330, -2500]), eye(31, -12, 6, [1350, 330, -2950], 54), ...snap('the-red-burn')],
  'follow-my-lights': [...to('follow-my-lights'), { pilot: true }, { pass: 24 }, { pilot: false }, eye(-46, -17, 4, [-12100, 60, 12900], 44), ...snap('follow-my-lights')],
  'born-at-noon': [...to('born-at-noon', 1, { sunk: 2, at: 1 }), { pilot: true }, { until: ['J.phase === 2 && J.riseT > 3.4', 120, 'it rises'] }, { pilot: false }, put([9900, 330, 12300], [11500, 260, 10800], -14), eye(31, -11, 5, [11650, 260, 10650], 50), ...snap('born-at-noon', 8)],
  'on-the-hour': [...to('on-the-hour'), { pilot: true }, { until: ['J.blows > 0', 160, 'it blows'] }, { pass: 7 }, { pilot: false }, put([-6900, 1500, -2100], [-9500, 1700, -4600], 24), eye(-32, 14, 1, [-4300, 3300, -7600], 56), ...snap('on-the-hour', 10)],
  'the-curtain': [...to('the-curtain'), { pilot: true }, { pass: 13 }, { pilot: false }, put([-9500, 320, -1150], [-8400, 170, -2500], 16), eye(31, -11, 6, [-7900, 260, -2750], 54), ...snap('the-curtain', 16)],
  'dry-lightning': [...to('dry-lightning'), { pilot: true }, { pass: 9 }, { until: ['J.t - J.flashT < 0.10', 30, 'a flash'] }, { cam: "(() => { const f = G.flight, p = f.pos, h = f.heading, w = [-Math.sin(h), -Math.cos(h)], r = [Math.cos(h), -Math.sin(h)]; return [[p.x - w[0] * 31 - r[0] * 12, p.y + 5, p.z - w[1] * 31 - r[1] * 12], [p.x + w[0] * 900 + r[0] * 60, p.y + 60, p.z + w[1] * 900 + r[1] * 60], 54]; })()" }, { pic: 'dry-lightning', k: 2 }],
  'falling-weather': [...to('falling-weather'), { pilot: false }, { pass: 5 }, { js: 'const q = J.rocks[0].q.pos, F = G.flight; F.pos.set(q.x + 330, q.y - 120, q.z + 420); F.heading = Math.atan2(-(q.x - F.pos.x), -(q.z - F.pos.z)); F.pitch = 0.12; F.bank = -0.3; F._sync?.(); C.player.invuln = 999;' }, { cam: "(() => { const q = J.rocks[0].q.pos, f = G.flight, p = f.pos, h = f.heading, w = [-Math.sin(h), -Math.cos(h)], r = [Math.cos(h), -Math.sin(h)]; return [[p.x - w[0] * 30 - r[0] * 13, p.y + 3, p.z - w[1] * 30 - r[1] * 13], [q.x, q.y - 10, q.z], 50]; })()" }, ...snap('falling-weather', 8)],
  'the-bellows': [...to('the-bellows', 2), { pilot: true }, { pass: 5 }, { pilot: false }, put([4300, 420, -4700], [5600, 560, -6200], -16), eye(31, -12, 3, [5760, 640, -6200], 58), ...snap('the-bellows', 14)],
};
export const chosen = only => (!only || only === 'all' ? Object.keys(L) : only.split(',')).flatMap(k => L[k] ?? []);
if (globalThis.process?.argv?.[1]?.endsWith('firepics.mjs') && process.argv[2] === 'save') {
  const { spawnSync } = await import('node:child_process'), fs = await import('node:fs');
  for (const id of (process.argv[3] ?? Object.keys(L).join()).split(',')) { const f = `shots/${process.env.TAG ?? 'pp'}-${id}.jpg`, name = `${id}${process.env.NEW ?? '-2'}`; if (!fs.existsSync(f)) { console.log('no', f); continue; }
    spawnSync('convert', [f, '-quality', '76', '-define', 'webp:method=6', `art/pic2-${name}.webp`]); spawnSync('convert', [f, '-resize', '1040x520', '-quality', '74', '-define', 'webp:method=6', `art/pic-${name}.webp`]); console.log(name); }
}
