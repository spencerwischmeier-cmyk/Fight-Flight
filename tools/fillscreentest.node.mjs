// The installed page on an iPhone held upright is laid out one status bar too short (src/shell.js, fillScreen): is it told its true height there, and nowhere else?
//   node tools/fillscreentest.node.mjs
import fs from 'fs';
let bad = 0; const ok = (what, a, b) => { const good = a === b; if (!good) bad++; console.log(`${good ? 'ok  ' : 'FAIL'} ${what}${good ? '' : `: ${a}, wanted ${b}`}`); };
const src = fs.readFileSync(new URL('../src/shell.js', import.meta.url), 'utf8').replace(/^export /gm, '').replace(/^import \{ WORN \}.*$/m, 'const WORN = {};');
function phone({ ua = 'iPhone', standalone = true, w = 393, h = 793, screen = [393, 852], bar = 59 }) {
  const cls = new Set(), on = {}, vars = {}, size = { w, h, bar };
  const win = { get self() { return win; }, get top() { return win; } }; Object.defineProperty(win, 'innerHeight', { configurable: true, get() { return size.h; } });
  const root = { classList: { toggle: (c, v) => { if (v) cls.add(c); else cls.delete(c); }, contains: c => cls.has(c) }, style: { setProperty: (k, v) => { vars[k] = v; } }, appendChild() {} };
  const make = new Function('window', 'navigator', 'screen', 'document', 'matchMedia', 'addEventListener', 'globalThis', 'setTimeout', 'g', `with (g) { ${src}; return new Shell(); }`);
  make(win, { userAgent: ua, standalone, maxTouchPoints: 5, platform: ua }, { width: screen[0], height: screen[1] }, { documentElement: root, addEventListener() {}, createElement: () => ({ style: {}, getBoundingClientRect: () => ({ height: size.bar }), remove() {} }) }, () => ({ matches: false }),
    (n, f) => (on[n] ??= []).push(f), win, f => f(), { get innerWidth() { return size.w; } });
  return { cls, vars, win, turn(w, h, bar) { Object.assign(size, { w, h, bar }); for (const n of ['resize', 'orientationchange']) for (const f of on[n] ?? []) f(); } };
}
{ const p = phone({}); ok('Spencer\u2019s phone, upright: the page is as high as the glass', p.vars['--tall'], '852px'); ok('and marked so', p.cls.has('tall'), true); ok('and innerHeight says it', p.win.innerHeight, 852);
  p.turn(393, 852, 59); ok('the page\u2019s own height comes right: it stays (no going to and fro)', p.cls.has('tall') && p.win.innerHeight === 852, true);
  p.turn(852, 393, 0); ok('turned on its side: let go', p.cls.has('tall'), false); ok('and innerHeight is the page\u2019s own again', p.win.innerHeight, 393);
  p.turn(393, 793, 59); ok('and upright again: as before', p.win.innerHeight, 852); }
ok('one laid out at its full height is left alone', phone({ h: 852 }).cls.has('tall'), false);
ok('one that starts under the phone\u2019s bar is left alone', phone({ bar: 0 }).cls.has('tall'), false);
ok('in Safari: left alone', phone({ standalone: false, h: 740 }).cls.has('tall'), false);
ok('on another phone: left alone', phone({ ua: 'Android' }).cls.has('tall'), false);
console.log(bad ? `${bad} FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
