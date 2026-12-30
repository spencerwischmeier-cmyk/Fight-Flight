// The end of the game (act 8, LAND, round 45): a page of old paper with everybody's name on it but one, which he signs himself, with a finger, the mouse, the stick or the keys; and then the good night: Evensong on every frequency, eight evenings going by with their lamps coming on, the names,
// and "Thanks for flying." Fetched only when it is wanted; nothing of it stays behind.
//   import('./goodnight.js').then(m => m.play())      a promise, done when it is over or skipped.  { sign: false }: the good night alone;  { again: true }: he has been here before (the page shows his name, and he may write a new one)
//   signature()                                       what he has written: { a: width for height, s: [[x, y, x, y ...], ...] } (0 to 1), or null
//   drawInto(canvas, sig, colour)                     his name, small, wherever somebody wants it;   endPage(section): what the page at the end of the act has of it (missions.js, showEnd)
// His name is kept in his save as 'signature': four letters a point, 2 KB at most. The other hands on the page are written here with a pen of a few strokes a letter (goodnight-hand.js): no font, no picture.
import { game } from './game.js';
import { write } from './goodnight-hand.js';
import { LINES } from './mission-lines.js';

const KEY = 'signature', MOST = 480, B36 = '0123456789abcdefghijklmnopqrstuvwxyz', two = n => { n = Math.max(0, Math.min(1295, Math.round(n * 1295))); return B36[Math.floor(n / 36)] + B36[n % 36]; }, back = s => parseInt(s, 36) / 1295;
export function pack(sig) { return `1|${sig.a.toFixed(2)}|${sig.s.map(l => { let t = ''; for (const v of l) t += two(v); return t; }).join('.')}`; }
export function unpack(t) { try { const [v, a, s] = String(t).split('|'); if (v !== '1' || !s) return null; return { a: Math.min(8, Math.max(0.5, +a || 3)), s: s.split('.').map(l => l.match(/../g).map(back)).filter(l => l.length >= 4) }; } catch (e) { return null; } }
// fewer points for the same line: whatever lies within `e` of the straight way between two others goes
function thin(l, e, a) { const n = l.length / 2, keep = new Uint8Array(n); keep[0] = keep[n - 1] = 1; const st = [[0, n - 1]]; while (st.length) { const [i, j] = st.pop(); let m = 0, k = -1; const ax = l[i * 2] * a, ay = l[i * 2 + 1], bx = l[j * 2] * a - ax, by = l[j * 2 + 1] - ay, L = Math.hypot(bx, by) || 1e-9; for (let q = i + 1; q < j; q++) { const px = l[q * 2] * a - ax, py = l[q * 2 + 1] - ay, t = Math.max(0, Math.min(1, (px * bx + py * by) / (L * L))), d = Math.hypot(px - bx * t, py - by * t); if (d > m) { m = d; k = q; } } if (m > e) { keep[k] = 1; st.push([i, k], [k, j]); } } const out = []; for (let q = 0; q < n; q++) if (keep[q]) out.push(l[q * 2], l[q * 2 + 1]); return out; }
export function squeeze(sig) { let e = 0.004, s = sig.s; for (let k = 0; k < 14; k++) { s = sig.s.map(l => thin(l, e, sig.a)); if (s.reduce((n, l) => n + l.length / 2, 0) <= MOST) break; e *= 1.5; } return { a: sig.a, s }; }
export const signature = () => { const t = game.store?.get?.(KEY, null); return t ? unpack(t) : null; };
const save = sig => { try { game.store?.set?.(KEY, pack(squeeze(sig))); } catch (e) { /* no room: it stands on the page all the same */ } };

// ---- ink. A stroke is a list of points in the box; the pen is wider where it goes slowly
function ink(g, l, w, h, wide, upto = 1e9) {
  const n = Math.min(l.length / 2, upto); if (n < 1) return; const X = i => l[i * 2] * w, Y = i => l[i * 2 + 1] * h; if (n < 3) { g.beginPath(); g.arc(X(0), Y(0), wide * 0.6, 0, 6.3); g.fill(); return; }
  let was = wide; for (let i = 1; i < n; i++) { const x0 = X(i - 1), y0 = Y(i - 1), x1 = X(i), y1 = Y(i), d = Math.hypot(x1 - x0, y1 - y0), now = wide * Math.max(0.55, Math.min(1.25, 1.30 - d / (wide * 22))), xm = i > 1 ? (X(i - 2) + x0) / 2 : x0, ym = i > 1 ? (Y(i - 2) + y0) / 2 : y0; was += (now - was) * 0.4; g.lineWidth = was; g.beginPath(); g.moveTo(xm, ym); g.quadraticCurveTo(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2); g.stroke(); }
  g.beginPath(); g.moveTo((X(n - 2) + X(n - 1)) / 2, (Y(n - 2) + Y(n - 1)) / 2); g.lineTo(X(n - 1), Y(n - 1)); g.stroke();
}
const pen = (g, c) => { g.strokeStyle = g.fillStyle = c; g.lineCap = g.lineJoin = 'round'; };
const fit = c => { const r = c.getBoundingClientRect(), k = Math.min(2, globalThis.devicePixelRatio ?? 1), w = Math.max(1, Math.round(r.width * k)), h = Math.max(1, Math.round(r.height * k)); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } return { w, h, k }; };
/** a name into a canvas, as large as fits */
export function drawInto(c, sig, colour = '#1b2233', wide = 1) { const { w, h, k } = fit(c), g = c.getContext('2d'); g.clearRect(0, 0, w, h); if (!sig?.s?.length) return; let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const l of sig.s) for (let i = 0; i < l.length; i += 2) { x0 = Math.min(x0, l[i]); x1 = Math.max(x1, l[i]); y0 = Math.min(y0, l[i + 1]); y1 = Math.max(y1, l[i + 1]); }
  const m = 4 * k, sx = Math.max(0.02, x1 - x0) * sig.a, sy = Math.max(0.02, y1 - y0), s = Math.min((w - 2 * m) / sx, (h - 2 * m) / sy), ox = (w - sx * s) / 2, oy = (h - sy * s) / 2; pen(g, colour); g.save(); g.translate(ox, oy); for (const l of sig.s) ink(g, l.map((v, i) => (i % 2 ? (v - y0) * s : (v - x0) * sig.a * s)), 1, 1, wide * k * Math.max(1.1, h / k / 34)); g.restore(); }

const CSS = `
#gn{position:fixed;inset:0;z-index:90;background:#050507;color:#eadfca;font-family:'Saira',system-ui,sans-serif;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;transition:background 1.2s}
#gn .gp{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:max(8px,env(safe-area-inset-top)) max(10px,env(safe-area-inset-right)) max(8px,env(safe-area-inset-bottom)) max(10px,env(safe-area-inset-left));transition:opacity .9s;background:radial-gradient(120% 90% at 50% 20%,#4a3a26 0,#1d150d 62%,#0b0806 100%)}
#gn .paper{position:relative;box-sizing:border-box;width:min(100%,820px);max-height:100%;height:min(100%,420px);padding:16px 22px 12px;color:#2a2219;background-color:#e6d8b8;border-radius:2px;box-shadow:0 18px 50px rgba(0,0,0,.6),inset 0 0 60px rgba(120,82,34,.34);display:grid;grid-template-columns:1fr 1.18fr;grid-template-rows:1fr auto;gap:8px 22px;transform:rotate(-.5deg)}
#gn .paper h1{margin:0 0 6px;font:600 21px/1.18 Georgia,'Times New Roman',serif;letter-spacing:0;text-transform:none;color:#241c13}
#gn .paper p{margin:0;font:400 13.5px/1.35 Georgia,'Times New Roman',serif;color:#43382a}
#gn .hands{display:grid;grid-template-columns:1fr 1fr;gap:2px 12px;margin-top:8px}
#gn .hands div{position:relative}#gn .hands canvas{display:block;width:100%;height:36px}#gn .hands small,#gn .mine small{display:block;border-top:1px solid rgba(60,42,20,.42);font:400 11px/1.3 Georgia,serif;color:#66573f;padding-top:1px}
#gn .mine{display:flex;flex-direction:column;min-height:0}#gn .box{position:relative;flex:1;min-height:92px;cursor:crosshair;border-radius:3px;background:rgba(255,250,232,.30);box-shadow:inset 0 0 0 1px rgba(90,64,30,.22);touch-action:none}#gn .box canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none}
#gn .hint{position:absolute;left:0;right:0;top:50%;transform:translateY(-50%);text-align:center;font:italic 400 15px/1.3 Georgia,serif;color:rgba(80,60,34,.62);pointer-events:none;transition:opacity .3s;padding:0 12px}
#gn .nib{position:absolute;width:18px;height:18px;margin:-9px 0 0 -9px;border-radius:50%;border:2px solid #7a2b1c;box-sizing:border-box;pointer-events:none;display:none}
#gn .row{grid-column:1/-1;display:flex;gap:10px;justify-content:flex-end;align-items:center}
#gn .b{min-width:92px;min-height:44px;padding:0 18px;display:flex;align-items:center;justify-content:center;font:600 15px/1 'Saira',system-ui,sans-serif;border-radius:4px;cursor:pointer;color:#3a2c1a;box-shadow:inset 0 0 0 1.5px rgba(70,48,20,.55);touch-action:manipulation}#gn .b.main{background:#7a2b1c;color:#fbeed6;box-shadow:none}#gn .b.off{opacity:.38;pointer-events:none}#gn .b.quiet{margin-right:auto;box-shadow:none;color:#6a5a42;padding:0 8px;justify-content:flex-start}
#gn .b:focus-visible{outline:3px solid #c98b2b;outline-offset:2px}
#gn .night{position:absolute;inset:0;opacity:0;transition:opacity 1.6s}#gn .pic{position:absolute;inset:-6%;background-size:cover;background-position:center;opacity:0;transition:opacity 2.6s linear;will-change:opacity,transform}
#gn .shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(5,5,8,.30) 0,rgba(5,5,8,0) 30%,rgba(5,5,8,0) 52%,rgba(5,5,8,.82) 100%)}
#gn .said{text-wrap:balance;position:absolute;left:50%;bottom:max(34px,calc(env(safe-area-inset-bottom) + 28px));transform:translateX(-50%);width:min(86%,620px);text-align:center;font:400 19px/1.4 Georgia,'Times New Roman',serif;color:#f4e8d0;text-shadow:0 1px 10px #000,0 0 2px #000;transition:opacity .7s;opacity:0}
#gn .lamp{position:absolute;left:50%;bottom:max(14px,calc(env(safe-area-inset-bottom) + 10px));width:9px;height:9px;margin-left:-4.5px;border-radius:50%;background:#ffb347;box-shadow:0 0 14px 5px rgba(255,150,50,.55);transition:opacity .5s,transform .12s}
#gn .names{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;opacity:0;transition:opacity 1.6s;padding:20px;text-align:center}#gn .names ul{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:4px 18px;justify-content:center;max-width:620px;font:400 15px/1.5 Georgia,serif;color:#d9ccb2}#gn .names h2{margin:8px 0 0;font:400 30px/1.2 Georgia,'Times New Roman',serif;color:#fff2da;letter-spacing:0;text-transform:none}#gn .names canvas{width:min(64vw,300px);height:70px}
#gn .any{position:absolute;right:max(14px,env(safe-area-inset-right));top:max(12px,env(safe-area-inset-top));font:500 13px/1 'Saira',system-ui,sans-serif;color:rgba(244,232,208,.72);opacity:0;transition:opacity .6s;padding:14px;cursor:pointer}
@media (orientation:portrait){#gn .paper{grid-template-columns:1fr;grid-template-rows:auto 1fr auto;height:min(100%,680px);padding:20px 18px 14px}#gn .box{min-height:150px}#gn .paper h1{font-size:23px}#gn .hands canvas{height:36px}#gn .b{min-width:0;flex:1;padding:0 10px}#gn .b.quiet{flex:.6}}
@media (max-height:380px) and (orientation:landscape){#gn .paper{padding:10px 18px 8px}#gn .paper h1{font-size:18px;margin-bottom:3px}#gn .paper p{font-size:12px;line-height:1.28}#gn .hands{margin-top:4px;gap:0 12px}#gn .hands canvas{height:25px}#gn .hands small{font-size:10px}#gn .said{text-wrap:balance;font-size:17px}}
@media (prefers-reduced-motion:reduce){#gn .pic{transition:opacity 1s}}`;
const HANDS = [      // who has signed, and how each of them writes: lean, how round, how wide, how unsteady, how the line runs, the pen, the ink
  ['The Comptroller', 'The Comptroller', { lean: 0.10, wide: 0.92, shake: 0.004, run: 0, pen: 0.85, ink: '#20283c' }], ['Evensong', 'Evensong', { lean: 0.42, wide: 1.12, shake: 0.010, run: -0.05, pen: 1.0, ink: '#1d2a4a' }],
  ['Barley', 'Barley', { lean: 0.02, wide: 1.05, shake: 0.060, run: 0.05, pen: 1.75, ink: '#3b3733' }], ['Tamarisk', 'Tamarisk', { lean: 0.55, wide: 1.30, shake: 0.018, run: -0.08, pen: 1.05, ink: '#182036' }],
  ['Fence Three', 'Fence Three', { lean: -0.12, wide: 0.95, shake: 0.024, run: 0.14, pen: 1.1, ink: '#2a2440' }], ['Sundial', 'Sundial', { lean: 0.26, wide: 1.0, shake: 0.008, run: 0, pen: 1.0, ink: '#1a2233' }],
];
const NIGHTS = ['home', 'north', 'desert', 'delta', 'peaks', 'fire', 'city', 'charter'];
const VOICES = ['v91Night1', 'v91Night2', 'v91Night3', 'v91Night4', 'v91Night5', 'v91Night6', 'v91Night7', 'v91Night8', 'v91Night9'];
export const SAID = {
  a91Witness: { who: 'awacs', text: 'They\'ve all signed. There\'s one line left. It says witness. That\'s you.', how: 'quiet, warm' }, b91Handwriting: { who: 'barley', text: 'Use your good handwriting!', how: 'loud whisper' },
  v91Night1: { who: 'evensong', s: 6.2, text: 'This is Evensong, on every frequency. Theirs, ours, and the farmers\'.', how: 'tired, kind' }, v91Night2: { who: 'evensong', s: 4.1, text: 'It\'s over. Whatever you\'re holding, you can put it down now.', how: 'soft' },
  v91Night3: { who: 'evensong', s: 5.3, text: 'For nine years I told every one of you: turn for home, I\'ll find you one.', how: 'remembering' }, v91Night4: { who: 'evensong', s: 4.3, text: 'I never had one. I said it because you needed somewhere to turn.', how: 'plain' },
  v91Night5: { who: 'evensong', s: 5.0, text: 'Tonight there is one. There\'s one for everybody. I checked the list twice.', how: 'almost smiling' }, v91Night6: { who: 'evensong', s: 6.1, text: 'The lamps are on, the runways are open, and nobody\'s asking whose side you were on.', how: 'slow, warm' },
  v91Night7: { who: 'evensong', s: 4.1, text: 'So turn for home. Fly slow. Mind the geese.', how: 'tender, dry' }, v91Night8: { who: 'evensong', s: 2.8, text: 'I\'ll stay up until the last of you is down.', how: 'very soft' }, v91Night9: { who: 'evensong', s: 4.9, text: 'Good night, Ember One. Good night, everybody. Evensong, signing off.', how: 'a breath before the last words' },
};
Object.assign(LINES, SAID);
const NAMES = ['Sundial', 'Evensong', 'Ember Two', 'Ember Three', 'Drover', 'Tamarisk', 'Stilt', 'Whistler', 'Box Nine', 'Tremor', 'Dispatch', 'Jaybird', 'Magpie', 'Rime', 'Clinker', 'Barley', 'Fence Three', 'The Quartermaster', 'The Broker', 'The Comptroller'];
const speak = (key, wait = 0) => { try { return game.sound?.say?.(key, { pri: 9, wait, ttl: 30, every: 1, text: SAID[key].text, who: SAID[key].who }); } catch (e) { return false; } };
const pads = () => { try { return [...(navigator.getGamepads?.() ?? [])].filter(p => p?.connected); } catch (e) { return []; } };

// old paper: fibres and stains, a picture of 256 points made once
function grain() { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); if (!g) return ''; g.fillStyle = '#e6d8b8'; g.fillRect(0, 0, 256, 256); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 900; i++) { g.strokeStyle = `rgba(${r() < 0.6 ? '110,80,40' : '255,248,225'},${0.03 + 0.07 * r()})`; g.lineWidth = 0.5 + r(); const x = r() * 256, y = r() * 256, a = r() * 6.3, l = 4 + 14 * r(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
 return c.toDataURL(); }

let now = null;
export const playing = () => !!now;
export function play({ sign = true, again = false } = {}) {
  if (now) return now; const el = (t, c, p, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; p?.append(e); return e; };
  const root = document.createElement('section'); root.id = 'gn'; root.setAttribute('data-panel', ''); root.setAttribute('aria-label', 'The end'); const css = el('style', '', root, CSS); void css; document.body.append(root);
  const S = game.sound, scene = S?.scene, ends = [], hear = (t, n, f, o) => { t.addEventListener(n, f, o); ends.push(() => t.removeEventListener(n, f, o)); }; let gone = false, raf = 0; const each = []; const loop = t => { if (gone) return; raf = requestAnimationFrame(loop); for (const f of [...each]) f(t / 1000); }; raf = requestAnimationFrame(loop); const wait = s => new Promise(r => { const t = setTimeout(r, s * 1000); ends.push(() => { clearTimeout(t); r(); }); });
  // (nothing underneath hears a key or a finger meanwhile; the pad's own menu ring finds no button here: padnav.js)
  for (const n of ['keydown', 'keyup']) hear(document, n, e => { e.stopPropagation(); if (/^(Arrow|Space|Enter|Escape|Backspace|Tab)/.test(e.code) && e.code !== 'Tab') e.preventDefault(); }, true);
  const over = () => { if (gone) return; gone = true; cancelAnimationFrame(raf); for (const f of ends) f(); try { S?.hush?.(); } catch (e) { /* no sound */ } try { S?.setMood?.(null); if (scene) S?.setScene?.(scene); } catch (e) { /* no sound */ } root.style.transition = 'opacity .8s'; root.style.opacity = '0'; setTimeout(() => root.remove(), 850); now = null; };
  now = (async () => { try { if (sign) await page({ root, el, hear, each, wait, again, ended: () => gone }); if (!gone) await night({ root, el, hear, each, wait, ended: () => gone }); } catch (e) { console.warn('The good night fell over:', e); } over(); })();
  try { S?.setMood?.('goodnight'); S?.setScene?.('fight'); } catch (e) { /* no sound */ }
  return now;
}

// ---- the page
function page({ root, el, hear, each, wait, again, ended }) {
  return new Promise(done => {
    const st = el('div', 'gp', root), P = el('div', 'paper', st), left = el('div', '', P), right = el('div', 'mine', P), row = el('div', 'row', P); const tex = grain(); if (tex) P.style.backgroundImage = `radial-gradient(circle at 81% 96%,rgba(120,78,30,0) 52px,rgba(120,78,30,.17) 56px,rgba(120,78,30,.05) 61px,rgba(120,78,30,0) 64px),radial-gradient(60% 50% at 8% 100%,rgba(120,80,34,.20),rgba(120,80,34,0)),radial-gradient(50% 40% at 100% 0,rgba(120,80,34,.16),rgba(120,80,34,0)),url(${tex})`; st.style.opacity = '0'; requestAnimationFrame(() => { st.style.opacity = '1'; });
    el('h1', '', left, 'That\'s it. We\'re done. Everybody goes home.'); el('p', '', left, 'The guns stop tonight. The money goes back where it came from. Nobody signs for anybody else, ever again.'); const hands = el('div', 'hands', left);
    const drawn = HANDS.map(([name, text, how]) => { const d = el('div', '', hands), c = el('canvas', '', d); el('small', '', d, name); return [c, write(text, how), how]; }), others = () => { for (const [c, w, how] of drawn) drawInto(c, w, how.ink, how.pen); };
    const box = el('div', 'box', right), c = el('canvas', '', box), hint = el('div', 'hint', box), nib = el('div', 'nib', box); el('small', '', right, 'Witness'); box.setAttribute('role', 'img'); box.setAttribute('aria-label', 'Sign here');
    const btn = (t, cls, f) => { const b = el('div', `b ${cls}`, row, t); b.tabIndex = 0; b.setAttribute('aria-label', t); hear(b, 'click', e => { e.stopPropagation(); f(); }); hear(b, 'keydown', e => { if (e.code === 'Enter' || e.code === 'Space') { e.stopImmediatePropagation(); f(); } }); return b; };
    const skip = btn('Skip', 'quiet', () => finish(false)), redo = btn('Do it over', 'off', () => wipe()), ok = btn('That\'s it', 'main off', () => finish(true)); void skip;
    const had = again ? signature() : null; let s = had ? had.s.map(l => [...l]) : [], line = null, quiet = 0, last = 0, closed = false, auto = null, aspect = 3, nx = 0.12, ny = 0.6, draws = false, padWas = 0, keys = new Set();
    const colour = '#1a2340', wide = () => Math.max(2.0, c.height / Math.min(2, devicePixelRatio || 1) / 46) * Math.min(2, devicePixelRatio || 1);
    const paint = () => { const { w, h } = fit(c), g = c.getContext('2d'); aspect = w / h; g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(70,48,20,.45)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(w * 0.05, h * 0.80); g.lineTo(w * 0.95, h * 0.80); g.stroke(); pen(g, colour); for (const l of s) ink(g, l, w, h, wide()); };
    const said = () => { hint.style.opacity = s.length || line ? '0' : '1'; redo.classList.toggle('off', !s.length); ok.classList.toggle('off', !s.length); };
    const touched = () => { quiet = 0; if (auto) { auto = null; s = []; } }, wipe = () => { touched(); s = []; line = null; paint(); said(); game.sound?.play?.('uiTick'); };
    const at = e => { const r = c.getBoundingClientRect(); return [Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), Math.max(0, Math.min(1, (e.clientY - r.top) / r.height))]; };
    const down = (x, y) => { touched(); line = [x, y]; s.push(line); said(); pensound(); }, move = (x, y) => { if (!line) return; const n = line.length, dx = (x - line[n - 2]) * aspect, dy = y - line[n - 1]; if (dx * dx + dy * dy < 0.00005 || s.reduce((k, l) => k + l.length, 0) > 6000) return; line.push(x, y); paint(); }, up = () => { line = null; said(); };
    let penT = 0; const pensound = () => { const t = performance.now(); if (t - penT > 700) { penT = t; try { game.sound?.play?.('penSigns', { gain: 0.8 }); } catch (e) { /* not there yet */ } } };
    hear(box, 'pointerdown', e => { if (closed) return; e.preventDefault(); e.stopPropagation(); try { box.setPointerCapture(e.pointerId); } catch (err) { /* gone already */ } nib.style.display = 'none'; down(...at(e)); }); hear(box, 'pointermove', e => { if (line && !draws) { for (const q of e.getCoalescedEvents?.() ?? [e]) move(...at(q)); } }); for (const n of ['pointerup', 'pointercancel']) hear(box, n, () => { if (!draws) up(); }); for (const n of ['touchstart', 'touchmove']) hear(box, n, e => e.preventDefault(), { passive: false });
    // the stick or the arrows carry a nib; whoever holds the button (or space) writes
    hear(window, 'keydown', e => { if (closed) return; const k = e.code; if (k === 'Escape') { finish(false); return; } if (k === 'Backspace') { wipe(); return; } if (k === 'Enter' && s.length) { finish(true); return; } if (/^Arrow|^Space$/.test(k)) keys.add(k); }, true); hear(window, 'keyup', e => keys.delete(e.code), true);
    let was = 0; const frame = t => {
      const dt = Math.min(0.05, was ? t - was : 0.016); was = t; if (closed) return; let vx = 0, vy = 0, hold = keys.has('Space'); if (keys.has('ArrowLeft')) vx--; if (keys.has('ArrowRight')) vx++; if (keys.has('ArrowUp')) vy--; if (keys.has('ArrowDown')) vy++; let b = 0;
      for (const p of pads()) { for (const [i, j] of [[0, 1], [2, 3]]) { const x = p.axes[i] || 0, y = p.axes[j] || 0, m = Math.hypot(x, y); if (m > 0.16) { const k = (m - 0.16) / 0.84 / m * Math.min(1, m); vx += x * k; vy += y * k; } } const on = i => !!p.buttons[i]?.pressed; if (on(0) || on(7) || on(6) || on(5)) hold = true; if (on(1)) b |= 1; if (on(2)) b |= 2; if (on(3) || on(9)) b |= 4; }
      const press = b & ~padWas; padWas = b; if (press & 1) { finish(false); return; } if (press & 2) wipe(); if (press & 4 && s.length) { finish(true); return; }
      if (vx || vy || hold) { nib.style.display = 'block'; if (!hint.dataset.pad && pads().length) { hint.dataset.pad = 1; hint.textContent = 'Stick to move, hold Cross to write. Triangle: that\'s it'; } nx = Math.max(0, Math.min(1, nx + vx * dt * 0.62)); ny = Math.max(0, Math.min(1, ny + vy * dt * 0.62 * Math.min(aspect, 3.2))); nib.style.left = `${nx * 100}%`; nib.style.top = `${ny * 100}%`; quiet = 0; if (hold && !draws) { draws = true; down(nx, ny); } else if (hold) move(nx, ny); }
      if (!hold && draws) { draws = false; up(); }
      // (a page nobody touches for twenty seconds signs itself)
      if (!s.length && !auto && (quiet += dt) > 20) { const w = write('Ember One', { lean: 0.32, wide: 1.1, shake: 0.012, run: -0.04 }), k = Math.min(0.84 * aspect / w.a, 0.72); auto = { l: w.s.map(l => l.map((v, i) => (i % 2 ? 0.80 - 0.72 * k + v * k * 0.98 : 0.07 + v * w.a * k / aspect))), n: 0, all: w.s.reduce((n, l) => n + l.length / 2, 0) }; pensound(); }
      if (auto) { auto.n += dt * auto.all / 2.6; let left9 = Math.floor(auto.n); s = []; for (const l of auto.l) { const n = Math.min(l.length / 2, left9); if (n > 0) s.push(l.slice(0, n * 2)); left9 -= n; if (left9 <= 0) break; } hint.style.opacity = '0'; paint(); if (auto.n > auto.all + 40) { s = auto.l; auto = null; finish(true); } }
    }; each.push(frame);
    const size = () => { others(); paint(); }; hear(window, 'resize', size); hint.textContent = 'Sign here, with your finger'; if (matchMedia?.('(pointer: fine)').matches) hint.textContent = 'Sign here'; requestAnimationFrame(() => { size(); said(); }); setTimeout(() => { if (!ended()) size(); }, 350);
    void wait; setTimeout(() => { if (!closed && !ended()) { speak('a91Witness', 0.2); speak('b91Handwriting', 6); } }, 1100);
    // (however it goes: whoever skips the page has still been there)
    function finish(yes) { if (closed) return; closed = true; const i = each.indexOf(frame); if (i >= 0) each.splice(i, 1); if (yes && s.length) save({ a: aspect, s: s.filter(l => l.length >= 2).map(l => (l.length === 2 ? [...l, l[0] + 0.002, l[1]] : l)) }); if (yes) { try { game.sound?.play?.('sealDown', { gain: 0.9 }); } catch (e) { /* not there yet */ } } for (const b of [skip, redo, ok]) b.classList.add('off'); setTimeout(() => { st.style.opacity = '0'; setTimeout(() => { st.remove(); done(); }, 900); }, yes ? 1300 : 60); }
  });
}

// ---- the good night: a radio's lamp in the dark, her voice, eight evenings
const pic = async id => { for (const f of [`art/night-${id}.webp`, game.menus?.actPic?.(id, false), `art/pic2-act-${id}-2.webp`]) { if (!f) continue; const im = new Image(); const ok = await new Promise(r => { im.onload = () => r(true); im.onerror = () => r(false); im.src = f; }); if (ok) { try { await im.decode?.(); } catch (e) { /* drawn all the same */ } return f; } } return null; };
async function night({ root, el, hear, each, wait, ended }) {
  try { game.sound?.hush?.(); } catch (e) { /* no sound */ }          // (whoever still talks about the page stops)
  const N = el('div', 'night', root), any = el('div', 'any', root, 'Skip'); root.style.background = '#030304'; let out = false, leave; const left = new Promise(r => { leave = () => { out = true; r(); }; }), t0 = performance.now(), stop = () => { if (performance.now() - t0 > 1200) leave(); }, over = () => out || ended(), pause = s => Promise.race([wait(s), left]);
  hear(root, 'pointerup', stop); hear(window, 'keydown', stop, true); let padT = 0; each.push(() => { const d = pads().some(p => p.buttons.some(b => b.pressed)) ? 1 : 0; if (d && !padT) stop(); padT = d; }); setTimeout(() => { any.style.opacity = '1'; }, 1200);
  const A = el('div', 'pic', N), B = el('div', 'pic', N); el('div', 'shade', N); const said = el('div', 'said', N), lamp = el('div', 'lamp', N), names = el('div', 'names', N); requestAnimationFrame(() => { N.style.opacity = '1'; }); const calm = matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  // (each picture is asked for while the one before it is seen)
  const EACH = 7.6; let next = pic(NIGHTS[0]), front = A, behind = B; const shows = (async () => { await pause(5.2); for (let i = 0; i < NIGHTS.length && !over(); i++) { const f = await next; next = i + 1 < NIGHTS.length ? pic(NIGHTS[i + 1]) : null; if (over()) return; if (f) { const p = behind, dx = (i % 2 ? -1 : 1) * 1.8; p.style.transition = 'none'; p.style.backgroundImage = `url(${f})`; p.style.transform = calm ? 'none' : `scale(1.02) translate(${-dx}%, 0)`; void p.offsetWidth; p.style.transition = `opacity 2.6s linear, transform ${EACH + 4}s linear`; p.style.opacity = '1'; if (!calm) p.style.transform = `scale(1.09) translate(${dx}%, -0.8%)`; front.style.opacity = '0'; [front, behind] = [p, front]; } await pause(EACH); } })();
  const talk = (async () => { await pause(2.6); for (const k of VOICES) { if (over()) return; const t = SAID[k].text, secs = 0.7 + SAID[k].s; speak(k); said.textContent = t; said.style.opacity = '1'; lamp.dataset.on = 1; await pause(secs); said.style.opacity = '0'; delete lamp.dataset.on; await pause(k === 'v91Night2' || k === 'v91Night5' ? 2.6 : 1.5); } })();
  each.push(t => { lamp.style.transform = lamp.dataset.on ? `scale(${(1 + 0.35 * Math.abs(Math.sin(t * 9.1) * Math.sin(t * 5.3 + 1))).toFixed(2)})` : 'scale(.86)'; });
  await Promise.race([left, Promise.all([shows, talk])]); if (ended()) return;
  if (!out) { // the lamp goes out, the names, the thanks, and his own name under it
    lamp.style.opacity = '0'; try { game.sound?.play?.('radioOff', { gain: 0.9 }); } catch (e) { /* not there yet */ } front.style.transition = 'opacity 3s linear'; front.style.opacity = '0.16'; await pause(1.6); const ul = el('ul', '', names); for (const n of NAMES) el('li', '', ul, n); el('h2', '', names, 'Thanks for flying.'); const sig = signature(), c = sig ? el('canvas', '', names) : null; names.style.opacity = '1'; if (c) requestAnimationFrame(() => drawInto(c, sig, '#f0dfbe')); await pause(11); names.style.opacity = '0'; front.style.opacity = '0'; await pause(1.8); }
}

/** the page at the end of the act (missions.js, showEnd): his name on it, small, and the way back in */
export function endPage(section) {
  let b = section.querySelector('#end-night'); const row = section.querySelector('.btns'), words = section.querySelector('#end-words'); if (!row || !words) return; if (!b) { b = document.createElement('button'); b.className = 'wide'; b.id = 'end-night'; b.textContent = 'The last page'; b.addEventListener('click', () => { play({ again: true }).then(() => endPage(section)); }); row.insertBefore(b, row.lastElementChild); }
  let f = section.querySelector('#end-witness'); const sig = signature(); if (!sig) { f?.remove(); return; } if (!f) { f = document.createElement('div'); f.id = 'end-witness'; f.style.cssText = 'margin-top:10px;max-width:240px'; const c = document.createElement('canvas'); c.style.cssText = 'display:block;width:100%;height:46px'; const s = document.createElement('p'); s.className = 'sub'; s.textContent = 'Witness'; s.style.cssText = 'border-top:1px solid rgba(255,255,255,.28);margin:0;padding-top:3px'; f.append(c, s); words.parentElement.append(f); } requestAnimationFrame(() => drawInto(f.querySelector('canvas'), sig, '#f2e2c4'));
}
/** (from the other acts' pages: none of it) */
export function endPageOff(section) { section.querySelector('#end-night')?.remove(); section.querySelector('#end-witness')?.remove(); }
